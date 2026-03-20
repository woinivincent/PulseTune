/**
 * TempoPlanEngine.ts
 *
 * Manages the tempo progression ladder for Coach sessions.
 *
 * A TempoPlan defines a start BPM, target BPM, step size, and advancement rules.
 * The engine evaluates each step and decides whether to advance, repeat, or complete.
 */

import { TempoPlan, StepRule } from '@/data/models/TempoPlan';
import { StepMetric } from '@/data/models/StepMetric';

export type StepStatus = 'pending' | 'active' | 'passed' | 'failed' | 'complete';

export interface PlanStep {
  index: number;
  bpm: number;
  status: StepStatus;
  metric: StepMetric | null;
}

export interface PlanState {
  plan: TempoPlan;
  steps: PlanStep[];
  currentStepIndex: number;
  isComplete: boolean;
}

export class TempoPlanEngine {
  private state: PlanState;

  constructor(plan: TempoPlan) {
    this.state = {
      plan,
      steps: TempoPlanEngine.buildSteps(plan),
      currentStepIndex: 0,
      isComplete: false,
    };
    if (this.state.steps[0]) {
      this.state.steps[0].status = 'active';
    }
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  getCurrentStep(): PlanStep | null {
    return this.state.steps[this.state.currentStepIndex] ?? null;
  }

  getState(): Readonly<PlanState> {
    return this.state;
  }

  /**
   * Submit a metric for the currently active step.
   * Returns the step result and whether the plan is now complete.
   */
  submitStepMetric(metric: StepMetric): { passed: boolean; isComplete: boolean } {
    const step = this.state.steps[this.state.currentStepIndex];
    if (!step || this.state.isComplete) {
      return { passed: false, isComplete: this.state.isComplete };
    }

    const passed = this.evaluateMetric(metric, this.state.plan.rule);
    step.metric = metric;
    step.status = passed ? 'passed' : 'failed';

    if (passed) {
      this.advance();
    }
    // If failed: step stays at current index, caller should retry or skip

    return { passed, isComplete: this.state.isComplete };
  }

  /**
   * Force-advance to the next step regardless of accuracy.
   * Used for "auto" rule mode or manual skip.
   */
  forceAdvance(): void {
    const step = this.state.steps[this.state.currentStepIndex];
    if (step && step.status === 'active') {
      step.status = 'passed';
    }
    this.advance();
  }

  bestAchievedBpm(): number {
    const passedSteps = this.state.steps.filter((s) => s.status === 'passed');
    if (passedSteps.length === 0) return this.state.plan.startBpm;
    return Math.max(...passedSteps.map((s) => s.bpm));
  }

  // ─── Private ─────────────────────────────────────────────────────────────────

  private advance(): void {
    const next = this.state.currentStepIndex + 1;
    if (next >= this.state.steps.length) {
      this.state.isComplete = true;
      return;
    }
    this.state.currentStepIndex = next;
    const nextStep = this.state.steps[next];
    if (nextStep) {
      nextStep.status = 'active';
    }
  }

  private evaluateMetric(metric: StepMetric, rule: StepRule): boolean {
    if (rule.type === 'auto') return true;

    const { minTimingAccuracy, minPitchAccuracy } = rule;

    if (minTimingAccuracy !== undefined && metric.timingAccuracy < minTimingAccuracy) {
      return false;
    }
    if (minPitchAccuracy !== undefined && metric.pitchAccuracy !== undefined) {
      if (metric.pitchAccuracy < minPitchAccuracy) return false;
    }
    return true;
  }

  // ─── Static builders ─────────────────────────────────────────────────────────

  static buildSteps(plan: TempoPlan): PlanStep[] {
    const steps: PlanStep[] = [];
    let bpm = plan.startBpm;
    let index = 0;

    while (bpm <= plan.targetBpm) {
      steps.push({ index, bpm, status: 'pending', metric: null });
      bpm += plan.stepBpm;
      index++;
    }

    // Ensure target BPM is always the last step
    if (steps.length === 0 || steps[steps.length - 1]!.bpm !== plan.targetBpm) {
      steps.push({ index, bpm: plan.targetBpm, status: 'pending', metric: null });
    }

    return steps;
  }

  static totalSteps(plan: TempoPlan): number {
    return TempoPlanEngine.buildSteps(plan).length;
  }
}
