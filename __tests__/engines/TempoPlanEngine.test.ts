/**
 * TempoPlanEngine.test.ts
 * Unit tests for the tempo progression ladder engine.
 */

import { TempoPlanEngine } from '../../src/engines/TempoPlanEngine';
import { TempoPlan } from '../../src/data/models/TempoPlan';
import { StepMetric } from '../../src/data/models/StepMetric';

const AUTO_PLAN: TempoPlan = {
  id: 'test-auto',
  name: 'Test Auto Plan',
  startBpm: 80,
  targetBpm: 100,
  stepBpm: 10,
  rule: { type: 'auto', durationSeconds: 10 },
  createdAt: 0,
  isCustom: false,
};

const ACCURACY_PLAN: TempoPlan = {
  id: 'test-accuracy',
  name: 'Test Accuracy Plan',
  startBpm: 80,
  targetBpm: 100,
  stepBpm: 10,
  rule: { type: 'accuracy', durationSeconds: 10, minTimingAccuracy: 0.8 },
  createdAt: 0,
  isCustom: false,
};

function makeMetric(overrides: Partial<StepMetric> = {}): StepMetric {
  return {
    bpm: 80,
    durationSeconds: 10,
    timingAccuracy: 0.9,
    passed: true,
    startedAt: Date.now(),
    ...overrides,
  };
}

// ─── Step building ────────────────────────────────────────────────────────────

describe('TempoPlanEngine.buildSteps', () => {
  it('builds correct steps for 80→100 step 10', () => {
    const steps = TempoPlanEngine.buildSteps(AUTO_PLAN);
    expect(steps.map((s) => s.bpm)).toEqual([80, 90, 100]);
  });

  it('always includes target BPM as last step', () => {
    const plan: TempoPlan = { ...AUTO_PLAN, startBpm: 80, targetBpm: 95, stepBpm: 10 };
    const steps = TempoPlanEngine.buildSteps(plan);
    expect(steps[steps.length - 1]?.bpm).toBe(95);
  });

  it('handles single-step plan (start === target)', () => {
    const plan: TempoPlan = { ...AUTO_PLAN, startBpm: 120, targetBpm: 120, stepBpm: 5 };
    const steps = TempoPlanEngine.buildSteps(plan);
    expect(steps.length).toBe(1);
    expect(steps[0]?.bpm).toBe(120);
  });
});

// ─── Auto rule ────────────────────────────────────────────────────────────────

describe('TempoPlanEngine — auto rule', () => {
  it('first step starts active', () => {
    const engine = new TempoPlanEngine(AUTO_PLAN);
    expect(engine.getCurrentStep()?.status).toBe('active');
    expect(engine.getCurrentStep()?.bpm).toBe(80);
  });

  it('always passes in auto mode', () => {
    const engine = new TempoPlanEngine(AUTO_PLAN);
    const result = engine.submitStepMetric(makeMetric({ timingAccuracy: 0.1 }));
    expect(result.passed).toBe(true);
  });

  it('advances to next step after pass', () => {
    const engine = new TempoPlanEngine(AUTO_PLAN);
    engine.submitStepMetric(makeMetric());
    expect(engine.getCurrentStep()?.bpm).toBe(90);
  });

  it('marks session complete after last step', () => {
    const engine = new TempoPlanEngine(AUTO_PLAN);
    engine.submitStepMetric(makeMetric({ bpm: 80 }));
    engine.submitStepMetric(makeMetric({ bpm: 90 }));
    const result = engine.submitStepMetric(makeMetric({ bpm: 100 }));
    expect(result.isComplete).toBe(true);
    expect(engine.getState().isComplete).toBe(true);
  });
});

// ─── Accuracy rule ────────────────────────────────────────────────────────────

describe('TempoPlanEngine — accuracy rule', () => {
  it('passes when accuracy meets threshold', () => {
    const engine = new TempoPlanEngine(ACCURACY_PLAN);
    const result = engine.submitStepMetric(makeMetric({ timingAccuracy: 0.85 }));
    expect(result.passed).toBe(true);
  });

  it('fails when accuracy below threshold', () => {
    const engine = new TempoPlanEngine(ACCURACY_PLAN);
    const result = engine.submitStepMetric(makeMetric({ timingAccuracy: 0.7 }));
    expect(result.passed).toBe(false);
  });

  it('stays on same step after fail', () => {
    const engine = new TempoPlanEngine(ACCURACY_PLAN);
    engine.submitStepMetric(makeMetric({ timingAccuracy: 0.5 }));
    expect(engine.getCurrentStep()?.bpm).toBe(80);
  });

  it('does not complete when mid-session step fails', () => {
    const engine = new TempoPlanEngine(ACCURACY_PLAN);
    const result = engine.submitStepMetric(makeMetric({ timingAccuracy: 0.3 }));
    expect(result.isComplete).toBe(false);
  });
});

// ─── Force advance ────────────────────────────────────────────────────────────

describe('TempoPlanEngine.forceAdvance', () => {
  it('advances regardless of accuracy', () => {
    const engine = new TempoPlanEngine(ACCURACY_PLAN);
    engine.forceAdvance();
    expect(engine.getCurrentStep()?.bpm).toBe(90);
  });

  it('marks plan complete when forced past last step', () => {
    const engine = new TempoPlanEngine(AUTO_PLAN);
    engine.forceAdvance();
    engine.forceAdvance();
    engine.forceAdvance();
    expect(engine.getState().isComplete).toBe(true);
  });
});

// ─── Best BPM ─────────────────────────────────────────────────────────────────

describe('TempoPlanEngine.bestAchievedBpm', () => {
  it('returns startBpm when no steps passed', () => {
    const engine = new TempoPlanEngine(ACCURACY_PLAN);
    engine.submitStepMetric(makeMetric({ timingAccuracy: 0.1 })); // fail
    expect(engine.bestAchievedBpm()).toBe(AUTO_PLAN.startBpm);
  });

  it('returns highest passed BPM', () => {
    const engine = new TempoPlanEngine(AUTO_PLAN);
    engine.submitStepMetric(makeMetric({ bpm: 80 })); // 80 passes
    expect(engine.bestAchievedBpm()).toBe(80);
    engine.submitStepMetric(makeMetric({ bpm: 90 })); // 90 passes
    expect(engine.bestAchievedBpm()).toBe(90);
  });
});
