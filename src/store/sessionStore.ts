/**
 * sessionStore.ts
 * Manages the active session lifecycle and history.
 *
 * ⚠️  DATA POLICY: Sessions are appended, never deleted.
 *     historyLimit is applied at the READ layer (UI), not here.
 */

import { create } from 'zustand';
import { Session, createSession } from '@/data/models/Session';
import { StepMetric } from '@/data/models/StepMetric';
import { TempoPlan } from '@/data/models/TempoPlan';
import { scoreSession } from '@/engines/SessionScorer';
import { loadSessions, saveSession, updateSession } from '@/data/storage/SessionStorage';

interface SessionStore {
  /** Currently active session, null if not in a session */
  currentSession: Session | null;
  /** All past sessions (includes current once ended) */
  history: Session[];

  startSession: (profileId: string, plan: TempoPlan) => Session;
  appendStepMetric: (metric: StepMetric) => void;
  endSession: () => Promise<void>;
  loadHistory: () => Promise<void>;
}

export const useSessionStore = create<SessionStore>((set, get) => ({
  currentSession: null,
  history: [],

  startSession: (profileId, plan) => {
    const session = createSession({
      instrumentProfileId: profileId,
      tempoPlanSnapshot: plan,
    });
    set({ currentSession: session });
    return session;
  },

  appendStepMetric: (metric) => {
    const { currentSession } = get();
    if (!currentSession) return;
    const updated: Session = {
      ...currentSession,
      stepMetrics: [...currentSession.stepMetrics, metric],
    };
    set({ currentSession: updated });
  },

  endSession: async () => {
    const { currentSession, history } = get();
    if (!currentSession) return;

    const score = scoreSession(currentSession);
    const closed: Session = {
      ...currentSession,
      endedAt: Date.now(),
      summary: {
        bestStableBpm: score.bestStableBpm,
        timingAccuracy: score.timingAccuracy,
        pitchAccuracy: score.pitchAccuracy,
        passedSteps: score.passedSteps,
        totalSteps: score.totalSteps,
      },
    };

    await saveSession(closed);
    set({
      currentSession: null,
      history: [closed, ...history.filter((s) => s.id !== closed.id)],
    });
  },

  loadHistory: async () => {
    const sessions = await loadSessions();
    set({ history: sessions });
  },
}));
