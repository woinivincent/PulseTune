/**
 * Session.ts
 * Complete record of a single practice session.
 *
 * ⚠️  DATA POLICY: Sessions are NEVER deleted.
 *     Only visibility is restricted per subscription tier.
 *     Older sessions are hidden for FREE users but remain in storage.
 */

import { z } from 'zod';
import { StepMetricSchema } from './StepMetric';
import { TempoPlanSchema } from './TempoPlan';

export const SessionSchema = z.object({
  id: z.string(),

  /** Links to the user's instrument configuration */
  instrumentProfileId: z.string(),

  /** Unix timestamp of session start */
  startedAt: z.number(),

  /** Unix timestamp of session end (null if in-progress or abandoned) */
  endedAt: z.number().nullable(),

  /**
   * Snapshot of the TempoPlan used.
   * Stored inline so that plan changes don't corrupt historical records.
   */
  tempoPlanSnapshot: TempoPlanSchema,

  /** Step-level metrics collected during the session */
  stepMetrics: z.array(StepMetricSchema),

  /** Computed summary fields (populated when session ends) */
  summary: z.object({
    bestStableBpm: z.number(),
    timingAccuracy: z.number().min(0).max(1),
    /** null when instrument has no pitch tracking */
    pitchAccuracy: z.number().min(0).max(1).nullable(),
    passedSteps: z.number().int().min(0),
    totalSteps: z.number().int().min(0),
  }).nullable(),

  /**
   * Notes or tags added post-session.
   * ⚠️  PRO FEATURE — gated for editing, but field always stored.
   */
  notes: z.string().optional(),
});

export type Session = z.infer<typeof SessionSchema>;

export function createSession(params: {
  instrumentProfileId: string;
  tempoPlanSnapshot: Session['tempoPlanSnapshot'];
}): Session {
  return {
    id: `session_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    instrumentProfileId: params.instrumentProfileId,
    startedAt: Date.now(),
    endedAt: null,
    tempoPlanSnapshot: params.tempoPlanSnapshot,
    stepMetrics: [],
    summary: null,
  };
}
