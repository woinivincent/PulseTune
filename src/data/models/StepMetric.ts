/**
 * StepMetric.ts
 * Records what happened during a single step (BPM level) in a Coach session.
 */

import { z } from 'zod';

export const StepMetricSchema = z.object({
  /** BPM of this step */
  bpm: z.number().min(20).max(300),

  /** Duration the step was practiced in seconds */
  durationSeconds: z.number().min(0),

  /** 0–1 timing accuracy for this step */
  timingAccuracy: z.number().min(0).max(1),

  /**
   * 0–1 pitch accuracy — optional, only present when instrument has pitch tracking.
   * IMPORTANT: Never delete this field even if undefined; use undefined for non-pitch sessions.
   */
  pitchAccuracy: z.number().min(0).max(1).optional(),

  /** Whether this step met the advancement rule criteria */
  passed: z.boolean(),

  /** Unix timestamp when this step started */
  startedAt: z.number(),
});

export type StepMetric = z.infer<typeof StepMetricSchema>;
