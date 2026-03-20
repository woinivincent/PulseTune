/**
 * TimingEngine.ts
 *
 * Tracks tap timing accuracy against an expected beat grid.
 * Used by the Coach to evaluate player timing precision.
 *
 * Accuracy is measured as deviation in milliseconds and as a 0–1 score.
 */

export interface TapEvaluation {
  /** Deviation from nearest expected beat in ms (negative = early, positive = late) */
  deviationMs: number;
  /** Normalised accuracy score 0–1 (1 = perfect) */
  accuracy: number;
  /** The expected beat timestamp that was matched */
  expectedBeatMs: number;
  /** The actual tap timestamp */
  tapMs: number;
}

/** Window around an expected beat within which a tap is counted as on-beat */
const ON_BEAT_WINDOW_MS = 150;

export class TimingEngine {
  private expectedBeats: number[] = [];
  private evaluations: TapEvaluation[] = [];

  /**
   * Register the next expected beat timestamp (Date.now()-based).
   * Called by the metronome engine on each beat event.
   */
  registerExpectedBeat(timestampMs: number): void {
    this.expectedBeats.push(timestampMs);
    // Keep a rolling buffer — more than 32 un-evaluated beats means the player stopped tapping
    if (this.expectedBeats.length > 32) {
      this.expectedBeats.shift();
    }
  }

  /**
   * Register a tap from the user and evaluate it against the nearest expected beat.
   * Returns null if there is no beat close enough to match.
   */
  registerTap(tapMs: number): TapEvaluation | null {
    if (this.expectedBeats.length === 0) return null;

    let closestBeat = this.expectedBeats[0]!;
    let minDelta = Math.abs(tapMs - closestBeat);

    for (const beat of this.expectedBeats) {
      const delta = Math.abs(tapMs - beat);
      if (delta < minDelta) {
        minDelta = delta;
        closestBeat = beat;
      }
    }

    if (minDelta > ON_BEAT_WINDOW_MS) return null;

    const deviation = tapMs - closestBeat;
    const accuracy = 1 - minDelta / ON_BEAT_WINDOW_MS;

    const evaluation: TapEvaluation = {
      deviationMs: deviation,
      accuracy: Math.max(0, Math.min(1, accuracy)),
      expectedBeatMs: closestBeat,
      tapMs,
    };

    this.evaluations.push(evaluation);
    // Remove matched beat so it can't be matched twice
    this.expectedBeats = this.expectedBeats.filter((b) => b !== closestBeat);

    return evaluation;
  }

  /** Mean accuracy score over all registered evaluations (0–1) */
  meanAccuracy(): number {
    if (this.evaluations.length === 0) return 0;
    const sum = this.evaluations.reduce((acc, e) => acc + e.accuracy, 0);
    return sum / this.evaluations.length;
  }

  /** Mean absolute deviation in ms */
  meanDeviationMs(): number {
    if (this.evaluations.length === 0) return 0;
    const sum = this.evaluations.reduce((acc, e) => acc + Math.abs(e.deviationMs), 0);
    return sum / this.evaluations.length;
  }

  getEvaluations(): readonly TapEvaluation[] {
    return this.evaluations;
  }

  reset(): void {
    this.expectedBeats = [];
    this.evaluations = [];
  }
}
