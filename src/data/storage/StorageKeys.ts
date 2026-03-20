/**
 * StorageKeys.ts
 * Centralised AsyncStorage key constants. Never use magic strings elsewhere.
 */

export const STORAGE_KEYS = {
  METRONOME_STATE: '@pulsetune/metronome_state',
  TUNER_STATE: '@pulsetune/tuner_state',
  COACH_STATE: '@pulsetune/coach_state',
  SESSION_HISTORY: '@pulsetune/session_history',
  SUBSCRIPTION: '@pulsetune/subscription',
  INSTRUMENT_PROFILES: '@pulsetune/instrument_profiles',
  ACTIVE_PROFILE_ID: '@pulsetune/active_profile_id',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];
