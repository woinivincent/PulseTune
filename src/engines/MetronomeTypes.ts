/**
 * MetronomeTypes.ts
 * All type contracts for the metronome engine.
 * No UI imports — pure domain types.
 */

export type SubdivisionType = 'quarter' | 'eighth' | 'sixteenth' | 'triplet';

export interface TimeSignature {
  numerator: number;   // beats per bar (1–12)
  denominator: number; // note value (2, 4, 8, 16)
}

export interface MetronomeConfig {
  bpm: number;
  timeSignature: TimeSignature;
  subdivision: SubdivisionType;
  /** Which subdivision indices should receive accent (0-indexed, repeats per bar) */
  accentedBeats: number[];
  /** Drop mode: fraction of beats to silence randomly, 0 = off, 0.5 = half */
  dropProbability: number;
}

export type BeatType = 'accent' | 'normal' | 'subdivision' | 'dropped';

export interface BeatEvent {
  /** Monotonic beat index since engine start */
  beatIndex: number;
  /** Bar number (0-indexed) */
  bar: number;
  /** Beat within bar (0-indexed) */
  beatInBar: number;
  /** Subdivision index within beat (0 = main beat) */
  subdivisionIndex: number;
  type: BeatType;
  /** Scheduled time in ms (Date.now() base) */
  scheduledAt: number;
}

export interface TempoRange {
  min: number; // 20 bpm
  max: number; // 300 bpm
}

export const TEMPO_RANGE: TempoRange = { min: 20, max: 300 };

export const SUBDIVISION_MULTIPLIERS: Record<SubdivisionType, number> = {
  quarter: 1,
  eighth: 2,
  sixteenth: 4,
  triplet: 3,
};

export const DEFAULT_CONFIG: MetronomeConfig = {
  bpm: 120,
  timeSignature: { numerator: 4, denominator: 4 },
  subdivision: 'quarter',
  accentedBeats: [0],
  dropProbability: 0,
};
