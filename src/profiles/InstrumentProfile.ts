/**
 * InstrumentProfile.ts
 *
 * Defines the capability matrix for each instrument.
 * All engine and UI decisions derive from this — never hardcode per-instrument.
 *
 * Adding a new instrument = add one entry here. No other code changes needed.
 */

import { z } from 'zod';
import { TuningReference, STANDARD_TUNING } from '@/engines/PitchTypes';

export const InstrumentProfileSchema = z.object({
  id: z.string(),
  displayName: z.string(),
  category: z.enum(['string', 'wind', 'percussion', 'keyboard', 'voice', 'other']),

  capabilities: z.object({
    /** Whether pitch detection is relevant for this instrument */
    pitchEnabled: z.boolean(),
    /** Whether timing accuracy tracking is relevant */
    timingEnabled: z.boolean(),
    /**
     * Whether onset/attack detection should be used for timing
     * (as opposed to continuous tone for pitch instruments)
     * ⚠️  FUTURE: requires native onset detection module
     */
    onsetDetection: z.boolean(),
  }),

  tuning: z.object({
    reference: z.object({ a4Hz: z.number() }).default(STANDARD_TUNING),
    /** Standard open strings or reference pitches (MIDI note numbers) */
    openStrings: z.array(z.number()).optional(),
  }),

  ui: z.object({
    /** Show the tuner needle by default when this instrument is active */
    showTunerByDefault: z.boolean(),
    /** Primary colour accent for this instrument in the UI */
    accentHex: z.string().optional(),
  }),
});

export type InstrumentProfile = z.infer<typeof InstrumentProfileSchema>;

// ─── Built-in instrument profiles ─────────────────────────────────────────────

export const INSTRUMENT_PROFILES: InstrumentProfile[] = [
  {
    id: 'guitar-standard',
    displayName: 'Guitar (Standard)',
    category: 'string',
    capabilities: { pitchEnabled: true, timingEnabled: true, onsetDetection: false },
    tuning: {
      reference: STANDARD_TUNING,
      openStrings: [40, 45, 50, 55, 59, 64], // E2 A2 D3 G3 B3 E4
    },
    ui: { showTunerByDefault: true },
  },
  {
    id: 'bass-standard',
    displayName: 'Bass Guitar (Standard)',
    category: 'string',
    capabilities: { pitchEnabled: true, timingEnabled: true, onsetDetection: false },
    tuning: {
      reference: STANDARD_TUNING,
      openStrings: [28, 33, 38, 43], // E1 A1 D2 G2
    },
    ui: { showTunerByDefault: true },
  },
  {
    id: 'violin-standard',
    displayName: 'Violin',
    category: 'string',
    capabilities: { pitchEnabled: true, timingEnabled: true, onsetDetection: false },
    tuning: {
      reference: STANDARD_TUNING,
      openStrings: [55, 62, 69, 76], // G3 D4 A4 E5
    },
    ui: { showTunerByDefault: true },
  },
  {
    id: 'drums',
    displayName: 'Drums / Percussion',
    category: 'percussion',
    capabilities: { pitchEnabled: false, timingEnabled: true, onsetDetection: true },
    tuning: { reference: STANDARD_TUNING },
    ui: { showTunerByDefault: false },
  },
  {
    id: 'voice',
    displayName: 'Voice / Vocals',
    category: 'voice',
    capabilities: { pitchEnabled: true, timingEnabled: false, onsetDetection: false },
    tuning: { reference: STANDARD_TUNING },
    ui: { showTunerByDefault: true },
  },
  {
    id: 'generic',
    displayName: 'Generic / Other',
    category: 'other',
    capabilities: { pitchEnabled: false, timingEnabled: true, onsetDetection: false },
    tuning: { reference: STANDARD_TUNING },
    ui: { showTunerByDefault: false },
  },
];

export const DEFAULT_PROFILE_ID = 'guitar-standard';

export function getProfileById(id: string): InstrumentProfile {
  return INSTRUMENT_PROFILES.find((p) => p.id === id) ?? INSTRUMENT_PROFILES[0]!;
}
