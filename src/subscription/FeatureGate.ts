/**
 * FeatureGate.ts
 *
 * Single source of truth for what each tier can access.
 * Pure functions — no React, no async, no side effects.
 *
 * ADD NEW FEATURES HERE. All gated UI must call isFeatureAllowed().
 * Data is NEVER deleted — only UI visibility is controlled here.
 */

import { Tier, isTierAtLeast } from './SubscriptionState';

// ─── Feature keys ─────────────────────────────────────────────────────────────

export type FeatureKey =
  // Coach features
  | 'ACCURACY_BASED_ADVANCEMENT'  // accuracy rule in TempoPlan
  | 'CUSTOM_TEMPO_PLANS'          // user-created plans beyond built-ins
  | 'COACH_FULL_HISTORY'          // see all past sessions (FREE = last 3)
  | 'STEP_LEVEL_METRICS'          // per-step timing/pitch breakdown in history

  // Tuner features
  | 'CUSTOM_A4_REFERENCE'         // set A4 != 440 Hz
  | 'TUNER_STABILITY_INDICATOR'   // stability ring on pitch gauge

  // Metronome features
  | 'DROP_MODE'                   // random beat drop / gap-click
  | 'CUSTOM_ACCENTS'              // set arbitrary accent patterns

  // Data features
  | 'SESSION_NOTES'               // add notes to sessions
  | 'EXPORT_DATA';                // export sessions as CSV/JSON

// ─── Feature matrix ───────────────────────────────────────────────────────────

export const FEATURE_MATRIX: Record<FeatureKey, Tier> = {
  // FREE tier gets the core tools
  TUNER_STABILITY_INDICATOR: 'FREE',

  // TRIAL unlocks extended config
  CUSTOM_A4_REFERENCE: 'TRIAL',
  DROP_MODE: 'TRIAL',

  // PRO unlocks everything else
  ACCURACY_BASED_ADVANCEMENT: 'PRO',
  CUSTOM_TEMPO_PLANS: 'PRO',
  COACH_FULL_HISTORY: 'PRO',
  STEP_LEVEL_METRICS: 'PRO',
  CUSTOM_ACCENTS: 'PRO',
  SESSION_NOTES: 'PRO',
  EXPORT_DATA: 'PRO',
};

// ─── Gate functions ───────────────────────────────────────────────────────────

/**
 * Returns true if `tier` is allowed to use `feature`.
 * This is the ONLY function UI components should call for access decisions.
 */
export function isFeatureAllowed(tier: Tier, feature: FeatureKey): boolean {
  const required = FEATURE_MATRIX[feature];
  return isTierAtLeast(tier, required);
}

/**
 * Returns all features available at a given tier (for display in paywall).
 */
export function featuresForTier(tier: Tier): FeatureKey[] {
  return (Object.keys(FEATURE_MATRIX) as FeatureKey[]).filter((key) =>
    isFeatureAllowed(tier, key),
  );
}

/**
 * Returns features locked at the current tier (for upgrade prompts).
 */
export function lockedFeatures(tier: Tier): FeatureKey[] {
  return (Object.keys(FEATURE_MATRIX) as FeatureKey[]).filter(
    (key) => !isFeatureAllowed(tier, key),
  );
}

/** How many history sessions a FREE user can see */
export const FREE_HISTORY_LIMIT = 3;

export function historyLimit(tier: Tier): number | null {
  return isFeatureAllowed(tier, 'COACH_FULL_HISTORY') ? null : FREE_HISTORY_LIMIT;
}
