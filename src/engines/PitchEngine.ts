/**
 * PitchEngine.ts
 *
 * Defines the PitchEngineInterface contract and provides a MockPitchEngine
 * for development. Swap in RealPitchEngine (DSP) without touching any UI code.
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - The RealPitchEngine will need a native module for real-time PCM access.
 *   - expo-av recording + JS FFT (e.g. fft.js) may introduce 50–200 ms latency.
 *   - For < 20 ms latency, use a JSI/Turbo Module with direct AudioUnit (iOS)
 *     or Oboe (Android) callbacks and run the YIN algorithm in C++.
 *   - Autocorrelation in pure JS is viable for learning apps; professionals
 *     will notice the lag on guitar/bass lower strings.
 *
 * ⚠️  PERFORMANCE NOTE:
 *   - Do NOT run FFT on the JS thread at > 30 fps. Use a worklet or native thread.
 *   - Stability smoothing should be done inside the engine, not in the UI.
 */

import { PitchResult, TuningReference, STANDARD_TUNING, STABILITY_WINDOW, STABILITY_THRESHOLD_CENTS } from './PitchTypes';
import { detectNote, stdDev } from './FrequencyMath';

// ─── Interface ────────────────────────────────────────────────────────────────

export interface PitchEngineInterface {
  start(onResult: (result: PitchResult) => void): Promise<void>;
  stop(): Promise<void>;
  setTuningReference(ref: TuningReference): void;
  isActive(): boolean;
}

// ─── Mock implementation (no audio) ──────────────────────────────────────────

export class MockPitchEngine implements PitchEngineInterface {
  private tuningRef: TuningReference = STANDARD_TUNING;
  private running = false;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private recentCents: number[] = [];

  async start(onResult: (result: PitchResult) => void): Promise<void> {
    if (this.running) return;
    this.running = true;

    this.intervalId = setInterval(() => {
      const result = this.generateMockResult();
      onResult(result);
    }, 80); // ~12 fps, realistic for pitch display
  }

  async stop(): Promise<void> {
    this.running = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.recentCents = [];
  }

  setTuningReference(ref: TuningReference): void {
    this.tuningRef = ref;
  }

  isActive(): boolean {
    return this.running;
  }

  // Generates plausible mock pitch data centred around A4 with drift
  private generateMockResult(): PitchResult {
    const now = Date.now();
    // Simulate a held A4 note with ±15 cents drift and occasional silence
    const silenceChance = Math.random() < 0.1;
    if (silenceChance) {
      return { frequencyHz: null, note: null, centsOffset: 0, confidence: 0, isStable: false, timestamp: now };
    }

    const baseCents = 10 * Math.sin(now / 3000); // slow wobble
    const noiseCents = (Math.random() - 0.5) * 8;
    const totalCents = baseCents + noiseCents;

    // A4 = 440 Hz adjusted by cents offset
    const hz = this.tuningRef.a4Hz * Math.pow(2, totalCents / 1200);
    const { note, cents } = detectNote(hz, this.tuningRef);
    const confidence = 0.7 + Math.random() * 0.3;

    this.recentCents = [...this.recentCents.slice(-(STABILITY_WINDOW - 1)), cents];
    const isStable =
      this.recentCents.length === STABILITY_WINDOW &&
      stdDev(this.recentCents) < STABILITY_THRESHOLD_CENTS;

    return {
      frequencyHz: Math.round(hz * 100) / 100,
      note,
      centsOffset: Math.round(cents * 10) / 10,
      confidence,
      isStable,
      timestamp: now,
    };
  }
}

// ─── Real implementation placeholder ────────────────────────────────────────

/**
 * ⚠️  HUMAN VALIDATION REQUIRED:
 * Replace this stub with a real YIN/autocorrelation implementation.
 * The class must satisfy PitchEngineInterface — the contract tests in
 * __tests__/engines/PitchEngine.test.ts will verify this.
 */
export class RealPitchEngine implements PitchEngineInterface {
  private tuningRef: TuningReference = STANDARD_TUNING;
  private running = false;

  async start(_onResult: (result: PitchResult) => void): Promise<void> {
    this.running = true;
    throw new Error(
      'RealPitchEngine is not yet implemented. Use MockPitchEngine for development. ' +
      'Implement microphone capture + YIN algorithm + smoothing here.',
    );
  }

  async stop(): Promise<void> {
    this.running = false;
  }

  setTuningReference(ref: TuningReference): void {
    this.tuningRef = ref;
  }

  isActive(): boolean {
    return this.running;
  }
}

// ─── Factory ─────────────────────────────────────────────────────────────────

export function createPitchEngine(mock = true): PitchEngineInterface {
  return mock ? new MockPitchEngine() : new RealPitchEngine();
}
