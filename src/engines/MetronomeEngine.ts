/**
 * MetronomeEngine.ts
 *
 * Precision lookahead scheduler for the metronome.
 *
 * DESIGN: Pure JS lookahead scheduling avoids the jitter of raw setInterval.
 * Instead of firing on every beat, a recurring setTimeout checks ahead by
 * LOOKAHEAD_MS and schedules all beats falling within that window.
 * This gives ~1–5 ms precision in JavaScript.
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - Measure actual output jitter on a real device with an oscilloscope or audio analysis.
 *   - On older Android devices, setTimeout may have 10–15 ms floor jitter.
 *   - For sub-millisecond accuracy, replace the JS scheduler with a native Kotlin/Swift
 *     AudioTrack / AVAudioEngine implementation and bridge it via a JSI module.
 *   - The ClickSynthesiser MUST load sounds into memory before playback starts.
 *
 * ⚠️  PERFORMANCE NOTE:
 *   - Keep beat callbacks lightweight — heavy React state updates inside onBeat
 *     will cause UI thread competition and timing drift.
 *   - Emit beat events on a separate ref / event emitter, not directly into Zustand.
 */

import {
  BeatEvent,
  BeatType,
  MetronomeConfig,
  SUBDIVISION_MULTIPLIERS,
  TEMPO_RANGE,
} from './MetronomeTypes';
import { ClickSynthesiser } from './ClickSynthesiser';

const LOOKAHEAD_MS = 100;    // schedule beats this far ahead
const SCHEDULER_TICK_MS = 25; // how often the scheduler runs

type BeatListener = (event: BeatEvent) => void;

export class MetronomeEngine {
  private config: MetronomeConfig;
  private isRunning = false;

  /** Absolute timestamp (Date.now()) of the next beat to schedule */
  private nextBeatTime = 0;
  private beatIndex = 0;
  private subdivisionIndex = 0;

  private schedulerTimer: ReturnType<typeof setInterval> | null = null;
  private listeners: Set<BeatListener> = new Set();
  private clickSynth: ClickSynthesiser;

  constructor(config: MetronomeConfig, clickSynth: ClickSynthesiser) {
    this.config = { ...config };
    this.clickSynth = clickSynth;
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.beatIndex = 0;
    this.subdivisionIndex = 0;
    this.nextBeatTime = Date.now();
    this.schedulerTimer = setInterval(this.tick, SCHEDULER_TICK_MS);
  }

  stop(): void {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.schedulerTimer !== null) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  updateConfig(patch: Partial<MetronomeConfig>): void {
    this.config = { ...this.config, ...patch };
    // If BPM changed while running, recompute next beat time to avoid large jumps
    // (next scheduled beat stays, subsequent beats recompute interval)
  }

  addListener(fn: BeatListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  isActive(): boolean {
    return this.isRunning;
  }

  getCurrentConfig(): MetronomeConfig {
    return { ...this.config };
  }

  async preload(): Promise<void> {
    await this.clickSynth.load();
  }

  // ─── Scheduler ──────────────────────────────────────────────────────────────

  private tick = (): void => {
    const windowEnd = Date.now() + LOOKAHEAD_MS;

    while (this.nextBeatTime < windowEnd) {
      this.scheduleBeat(this.nextBeatTime);
      this.advance();
    }
  };

  private advance(): void {
    const { bpm, timeSignature, subdivision } = this.config;
    const subdivisionsPerBeat = SUBDIVISION_MULTIPLIERS[subdivision];
    const msPerBeat = (60_000 / bpm) / subdivisionsPerBeat;

    this.nextBeatTime += msPerBeat;
    this.beatIndex += 1;

    this.subdivisionIndex =
      (this.subdivisionIndex + 1) % subdivisionsPerBeat;
  }

  private scheduleBeat(scheduledAt: number): void {
    const { timeSignature, subdivision, accentedBeats, dropProbability } = this.config;
    const subdivisionsPerBeat = SUBDIVISION_MULTIPLIERS[subdivision];
    const beatsPerBar = timeSignature.numerator;
    const totalSubdivisionsPerBar = beatsPerBar * subdivisionsPerBeat;

    const beatInBar = Math.floor(
      (this.beatIndex % totalSubdivisionsPerBar) / subdivisionsPerBeat,
    );
    const bar = Math.floor(this.beatIndex / totalSubdivisionsPerBar);
    const isMainBeat = this.subdivisionIndex === 0;

    // Drop mode
    if (dropProbability > 0 && Math.random() < dropProbability) {
      const event = this.makeEvent(scheduledAt, bar, beatInBar, 'dropped');
      this.emit(event);
      return;
    }

    let type: BeatType = 'subdivision';
    if (isMainBeat) {
      type = accentedBeats.includes(beatInBar) ? 'accent' : 'normal';
    }

    const event = this.makeEvent(scheduledAt, bar, beatInBar, type);

    // Schedule audio at the right offset from now
    const delay = Math.max(0, scheduledAt - Date.now());
    setTimeout(() => {
      if (this.isRunning) {
        this.clickSynth.play(type);
      }
    }, delay);

    this.emit(event);
  }

  private makeEvent(
    scheduledAt: number,
    bar: number,
    beatInBar: number,
    type: BeatType,
  ): BeatEvent {
    return {
      beatIndex: this.beatIndex,
      bar,
      beatInBar,
      subdivisionIndex: this.subdivisionIndex,
      type,
      scheduledAt,
    };
  }

  private emit(event: BeatEvent): void {
    this.listeners.forEach((fn) => fn(event));
  }

  // ─── Utilities ───────────────────────────────────────────────────────────────

  static clampBpm(bpm: number): number {
    return Math.max(TEMPO_RANGE.min, Math.min(TEMPO_RANGE.max, Math.round(bpm)));
  }

  static msPerBeat(bpm: number): number {
    return 60_000 / bpm;
  }
}
