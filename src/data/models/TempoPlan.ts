/**
 * TempoPlan.ts
 * Defines a tempo training programme with progression rules.
 */

import { z } from 'zod';

export const StepRuleSchema = z.discriminatedUnion('type', [
  /**
   * Auto rule: advance after duration regardless of accuracy.
   * Good for beginners or exploratory sessions.
   */
  z.object({
    type: z.literal('auto'),
    /** Seconds at each BPM before auto-advancing */
    durationSeconds: z.number().min(5).max(3600),
  }),
  /**
   * Accuracy rule: advance only when accuracy thresholds are met.
   * ⚠️  PRO FEATURE — gated via FeatureGate.isAllowed('ACCURACY_BASED_ADVANCEMENT')
   */
  z.object({
    type: z.literal('accuracy'),
    /** Seconds at each BPM before evaluating */
    durationSeconds: z.number().min(5).max(3600),
    /** Minimum timing accuracy 0–1 required to pass */
    minTimingAccuracy: z.number().min(0).max(1),
    /** Minimum pitch accuracy 0–1 required to pass (optional) */
    minPitchAccuracy: z.number().min(0).max(1).optional(),
  }),
]);

export type StepRule = z.infer<typeof StepRuleSchema>;

export const TempoPlanSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),

  /** Starting BPM */
  startBpm: z.number().min(20).max(300),
  /** Target (final) BPM */
  targetBpm: z.number().min(20).max(300),
  /** BPM increment between steps */
  stepBpm: z.number().min(1).max(50),

  /** Advancement rule for each step */
  rule: StepRuleSchema,

  /** Unix timestamp of creation */
  createdAt: z.number(),
  /** True if this plan was created by the user (vs built-in) */
  isCustom: z.boolean(),
});

export type TempoPlan = z.infer<typeof TempoPlanSchema>;

// ─── Built-in plans ───────────────────────────────────────────────────────────

export const BUILTIN_PLANS: TempoPlan[] = [
  {
    id: 'beginner-ramp',
    name: 'Beginner Ramp',
    description: 'Gradual BPM increase from 60 to 120, 30 seconds per step.',
    startBpm: 60,
    targetBpm: 120,
    stepBpm: 5,
    rule: { type: 'auto', durationSeconds: 30 },
    createdAt: 0,
    isCustom: false,
  },
  {
    id: 'intermediate-ramp',
    name: 'Intermediate Ramp',
    description: 'From 80 to 160 BPM, 20 seconds per step.',
    startBpm: 80,
    targetBpm: 160,
    stepBpm: 5,
    rule: { type: 'auto', durationSeconds: 20 },
    createdAt: 0,
    isCustom: false,
  },
  {
    id: 'precision-training',
    name: 'Precision Training (PRO)',
    description: 'Accuracy-gated progression. Must achieve 80% timing accuracy to advance.',
    startBpm: 80,
    targetBpm: 140,
    stepBpm: 4,
    rule: { type: 'accuracy', durationSeconds: 30, minTimingAccuracy: 0.8 },
    createdAt: 0,
    isCustom: false,
  },
];
