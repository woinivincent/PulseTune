/**
 * SessionScorer.ts
 *
 * Computes final session metrics from a collection of StepMetrics.
 * Pure functions — no side effects, fully testable.
 */

import { StepMetric } from '@/data/models/StepMetric';
import { Session } from '@/data/models/Session';

export interface SessionScore {
  /** Number of steps attempted */
  totalSteps: number;
  /** Number of steps that passed */
  passedSteps: number;
  /** Pass rate 0–1 */
  passRate: number;
  /** Highest BPM that was passed */
  bestStableBpm: number;
  /** Mean timing accuracy across all steps (0–1) */
  timingAccuracy: number;
  /** Mean pitch accuracy across steps that have pitch data (0–1 or null) */
  pitchAccuracy: number | null;
  /** Duration of the session in seconds */
  durationSeconds: number;
}

export function scoreSession(session: Session): SessionScore {
  const metrics = session.stepMetrics;

  if (metrics.length === 0) {
    return {
      totalSteps: 0,
      passedSteps: 0,
      passRate: 0,
      bestStableBpm: session.tempoPlanSnapshot.startBpm,
      timingAccuracy: 0,
      pitchAccuracy: null,
      durationSeconds: computeDuration(session),
    };
  }

  const passed = metrics.filter((m) => m.passed);
  const passRate = passed.length / metrics.length;
  const bestStableBpm = passed.length > 0
    ? Math.max(...passed.map((m) => m.bpm))
    : session.tempoPlanSnapshot.startBpm;

  const timingAccuracy = mean(metrics.map((m) => m.timingAccuracy));

  const pitchMetrics = metrics
    .map((m) => m.pitchAccuracy)
    .filter((v): v is number => v !== undefined && v !== null);

  const pitchAccuracy = pitchMetrics.length > 0 ? mean(pitchMetrics) : null;

  return {
    totalSteps: metrics.length,
    passedSteps: passed.length,
    passRate,
    bestStableBpm,
    timingAccuracy,
    pitchAccuracy,
    durationSeconds: computeDuration(session),
  };
}

export function computeDuration(session: Session): number {
  if (!session.endedAt) return 0;
  return (session.endedAt - session.startedAt) / 1000;
}

/** Aggregate multiple session scores into a summary (e.g. for history charts) */
export function aggregateScores(scores: SessionScore[]): {
  avgTimingAccuracy: number;
  avgPitchAccuracy: number | null;
  bestBpm: number;
  totalSessions: number;
} {
  if (scores.length === 0) {
    return { avgTimingAccuracy: 0, avgPitchAccuracy: null, bestBpm: 0, totalSessions: 0 };
  }

  const avgTimingAccuracy = mean(scores.map((s) => s.timingAccuracy));

  const pitchValues = scores
    .map((s) => s.pitchAccuracy)
    .filter((v): v is number => v !== null);
  const avgPitchAccuracy = pitchValues.length > 0 ? mean(pitchValues) : null;

  const bestBpm = Math.max(...scores.map((s) => s.bestStableBpm));

  return {
    avgTimingAccuracy,
    avgPitchAccuracy,
    bestBpm,
    totalSessions: scores.length,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}
