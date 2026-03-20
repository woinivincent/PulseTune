/**
 * PitchEngine.ts
 *
 * PitchEngineInterface + MockPitchEngine (dev/simulator) + RealPitchEngine (device).
 *
 * RealPitchEngine pipeline:
 *   MicrophoneCapture (WAV recording cycle)
 *     → FrequencyAnalyser (autocorrelation)
 *       → detectNote() + cents offset
 *         → stability smoothing
 *           → PitchResult callback
 *
 * ⚠️  PLATFORM NOTES:
 *   iOS:     fully functional with real audio.
 *   Android: MicrophoneCapture will record but WAV parsing returns null
 *            (Android does not output WAV via expo-av). Engine will produce
 *            no-signal results. Native module required for real Android pitch.
 *            See MicrophoneCapture.ts for details.
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - Run on a real iOS device with a guitar/voice and verify cents accuracy.
 *   - Check that STABILITY_WINDOW frames accumulate correctly (~1.5s at 5fps).
 *   - Pluck low E string (82 Hz) and verify detection — longest period, hardest case.
 */

import {
  PitchResult,
  TuningReference,
  STANDARD_TUNING,
  STABILITY_WINDOW,
  STABILITY_THRESHOLD_CENTS,
} from './PitchTypes';
import { detectNote, stdDev } from './FrequencyMath';
import { detectFrequency } from './FrequencyAnalyser';
import { MicrophoneCapture } from './MicrophoneCapture';

// ─── Interface ────────────────────────────────────────────────────────────────

export interface PitchEngineInterface {
  start(onResult: (result: PitchResult) => void): Promise<void>;
  stop(): Promise<void>;
  setTuningReference(ref: TuningReference): void;
  isActive(): boolean;
}

// ─── Mock implementation (simulator / unit tests) ─────────────────────────────

export class MockPitchEngine implements PitchEngineInterface {
  private tuningRef: TuningReference = STANDARD_TUNING;
  private running = false;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private recentCents: number[] = [];

  async start(onResult: (result: PitchResult) => void): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.intervalId = setInterval(() => onResult(this.mockResult()), 80);
  }

  async stop(): Promise<void> {
    this.running = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.recentCents = [];
  }

  setTuningReference(ref: TuningReference): void { this.tuningRef = ref; }
  isActive(): boolean { return this.running; }

  private mockResult(): PitchResult {
    const now = Date.now();
    if (Math.random() < 0.1) {
      return { frequencyHz: null, note: null, centsOffset: 0, confidence: 0, isStable: false, timestamp: now };
    }
    const drift = 10 * Math.sin(now / 3000) + (Math.random() - 0.5) * 8;
    const hz = this.tuningRef.a4Hz * Math.pow(2, drift / 1200);
    const { note, cents } = detectNote(hz, this.tuningRef);
    this.recentCents = [...this.recentCents.slice(-(STABILITY_WINDOW - 1)), cents];
    const isStable =
      this.recentCents.length === STABILITY_WINDOW &&
      stdDev(this.recentCents) < STABILITY_THRESHOLD_CENTS;
    return {
      frequencyHz: Math.round(hz * 100) / 100,
      note,
      centsOffset: Math.round(cents * 10) / 10,
      confidence: 0.7 + Math.random() * 0.3,
      isStable,
      timestamp: now,
    };
  }
}

// ─── Real implementation ───────────────────────────────────────────────────────

export class RealPitchEngine implements PitchEngineInterface {
  private tuningRef: TuningReference = STANDARD_TUNING;
  private running = false;
  private capture = new MicrophoneCapture();
  private recentCents: number[] = [];
  private onResult: ((r: PitchResult) => void) | null = null;

  async start(onResult: (result: PitchResult) => void): Promise<void> {
    if (this.running) return;
    this.onResult = onResult;
    this.running = true;
    this.recentCents = [];

    await this.capture.start((samples, sampleRate) => {
      this.processSamples(samples, sampleRate);
    });
  }

  async stop(): Promise<void> {
    this.running = false;
    this.onResult = null;
    this.recentCents = [];
    await this.capture.stop();
  }

  setTuningReference(ref: TuningReference): void {
    this.tuningRef = ref;
  }

  isActive(): boolean {
    return this.running;
  }

  private processSamples(samples: Float32Array, sampleRate: number): void {
    if (!this.running || !this.onResult) return;

    const now = Date.now();
    const analysis = detectFrequency(samples, sampleRate);

    if (!analysis) {
      // No pitch detected (silence or noisy signal)
      this.recentCents = [];
      this.onResult({
        frequencyHz: null,
        note: null,
        centsOffset: 0,
        confidence: 0,
        isStable: false,
        timestamp: now,
      });
      return;
    }

    const { note, cents } = detectNote(analysis.frequencyHz, this.tuningRef);

    // Stability: require STABILITY_WINDOW consecutive frames with low cents variance
    this.recentCents = [...this.recentCents.slice(-(STABILITY_WINDOW - 1)), cents];
    const isStable =
      this.recentCents.length === STABILITY_WINDOW &&
      stdDev(this.recentCents) < STABILITY_THRESHOLD_CENTS;

    this.onResult({
      frequencyHz: analysis.frequencyHz,
      note,
      centsOffset: Math.round(cents * 10) / 10,
      confidence: analysis.confidence,
      isStable,
      timestamp: now,
    });
  }
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createPitchEngine(mock = true): PitchEngineInterface {
  return mock ? new MockPitchEngine() : new RealPitchEngine();
}
