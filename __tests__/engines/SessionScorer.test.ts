/**
 * SessionScorer.test.ts
 * Unit tests for session scoring with synthetic session data.
 */

import { scoreSession, computeDuration, aggregateScores } from '../../src/engines/SessionScorer';
import { Session } from '../../src/data/models/Session';
import { TempoPlan } from '../../src/data/models/TempoPlan';

const PLAN: TempoPlan = {
  id: 'test-plan',
  name: 'Test Plan',
  startBpm: 80,
  targetBpm: 120,
  stepBpm: 10,
  rule: { type: 'auto', durationSeconds: 15 },
  createdAt: 0,
  isCustom: false,
};

function makeSession(overrides: Partial<Session> = {}): Session {
  const base: Session = {
    id: 'sess_test',
    instrumentProfileId: 'guitar-standard',
    startedAt: 1_000_000,
    endedAt: 1_060_000,
    tempoPlanSnapshot: PLAN,
    stepMetrics: [
      { bpm: 80,  durationSeconds: 15, timingAccuracy: 0.9,  passed: true,  startedAt: 1_000_000 },
      { bpm: 90,  durationSeconds: 15, timingAccuracy: 0.75, passed: true,  startedAt: 1_015_000 },
      { bpm: 100, durationSeconds: 15, timingAccuracy: 0.5,  passed: false, startedAt: 1_030_000 },
    ],
    summary: null,
  };
  return { ...base, ...overrides };
}

describe('scoreSession', () => {
  it('returns zero score for empty metrics', () => {
    const s = makeSession({ stepMetrics: [], endedAt: 1_060_000 });
    const score = scoreSession(s);
    expect(score.totalSteps).toBe(0);
    expect(score.passedSteps).toBe(0);
    expect(score.timingAccuracy).toBe(0);
    expect(score.pitchAccuracy).toBeNull();
  });

  it('counts passed steps correctly', () => {
    const score = scoreSession(makeSession());
    expect(score.totalSteps).toBe(3);
    expect(score.passedSteps).toBe(2);
    expect(score.passRate).toBeCloseTo(2 / 3);
  });

  it('computes mean timing accuracy', () => {
    const score = scoreSession(makeSession());
    const expected = (0.9 + 0.75 + 0.5) / 3;
    expect(score.timingAccuracy).toBeCloseTo(expected);
  });

  it('returns null pitch accuracy when no pitch metrics', () => {
    const score = scoreSession(makeSession());
    expect(score.pitchAccuracy).toBeNull();
  });

  it('computes pitch accuracy when present', () => {
    const s = makeSession({
      stepMetrics: [
        { bpm: 80, durationSeconds: 10, timingAccuracy: 0.8, pitchAccuracy: 0.9, passed: true, startedAt: 0 },
        { bpm: 90, durationSeconds: 10, timingAccuracy: 0.7, pitchAccuracy: 0.6, passed: true, startedAt: 0 },
      ],
    });
    const score = scoreSession(s);
    expect(score.pitchAccuracy).toBeCloseTo(0.75);
  });

  it('picks highest passed BPM as bestStableBpm', () => {
    const score = scoreSession(makeSession());
    expect(score.bestStableBpm).toBe(90);
  });

  it('falls back to startBpm when no steps passed', () => {
    const s = makeSession({
      stepMetrics: [
        { bpm: 80, durationSeconds: 10, timingAccuracy: 0.3, passed: false, startedAt: 0 },
      ],
    });
    const score = scoreSession(s);
    expect(score.bestStableBpm).toBe(PLAN.startBpm);
  });
});

describe('computeDuration', () => {
  it('returns 0 when endedAt is null', () => {
    const s = makeSession({ endedAt: null });
    expect(computeDuration(s)).toBe(0);
  });

  it('computes correct duration in seconds', () => {
    const s = makeSession({ startedAt: 1_000_000, endedAt: 1_060_000 });
    expect(computeDuration(s)).toBe(60);
  });
});

describe('aggregateScores', () => {
  it('handles empty scores array', () => {
    const agg = aggregateScores([]);
    expect(agg.totalSessions).toBe(0);
    expect(agg.avgTimingAccuracy).toBe(0);
    expect(agg.bestBpm).toBe(0);
  });

  it('aggregates multiple scores correctly', () => {
    const s1 = scoreSession(makeSession());
    const s2 = scoreSession(makeSession({
      stepMetrics: [
        { bpm: 120, durationSeconds: 10, timingAccuracy: 1.0, passed: true, startedAt: 0 },
      ],
    }));
    const agg = aggregateScores([s1, s2]);
    expect(agg.totalSessions).toBe(2);
    expect(agg.bestBpm).toBe(120);
  });
});
