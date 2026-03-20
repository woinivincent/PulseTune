/**
 * coachStore.ts
 * Manages active Coach session state: plan, current step, engine refs.
 */

import { create } from 'zustand';
import { TempoPlan, BUILTIN_PLANS } from '@/data/models/TempoPlan';
import { TempoPlanEngine, PlanState } from '@/engines/TempoPlanEngine';
import { StepMetric } from '@/data/models/StepMetric';

type CoachPhase = 'idle' | 'countdown' | 'running' | 'stepComplete' | 'sessionComplete';

interface CoachStore {
  selectedPlan: TempoPlan;
  phase: CoachPhase;
  planState: PlanState | null;

  selectPlan: (plan: TempoPlan) => void;
  startSession: () => TempoPlanEngine;
  submitStepMetric: (engine: TempoPlanEngine, metric: StepMetric) => void;
  forceAdvance: (engine: TempoPlanEngine) => void;
  endSession: () => void;
}

export const useCoachStore = create<CoachStore>((set, get) => ({
  selectedPlan: BUILTIN_PLANS[0]!,
  phase: 'idle',
  planState: null,

  selectPlan: (plan) => set({ selectedPlan: plan }),

  startSession: () => {
    const engine = new TempoPlanEngine(get().selectedPlan);
    set({ phase: 'running', planState: engine.getState() as PlanState });
    return engine;
  },

  submitStepMetric: (engine, metric) => {
    const result = engine.submitStepMetric(metric);
    const planState = engine.getState() as PlanState;
    set({
      planState,
      phase: result.isComplete ? 'sessionComplete' : 'stepComplete',
    });
  },

  forceAdvance: (engine) => {
    engine.forceAdvance();
    const planState = engine.getState() as PlanState;
    set({
      planState,
      phase: planState.isComplete ? 'sessionComplete' : 'running',
    });
  },

  endSession: () => set({ phase: 'idle', planState: null }),
}));
