/**
 * FrequencyMath.ts
 * Pure utility functions for pitch/frequency conversions.
 * No side effects, fully unit-testable.
 */

import { NoteDetection, TuningReference, STANDARD_TUNING } from './PitchTypes';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

/**
 * Convert a frequency in Hz to MIDI note number.
 * A4 (440 Hz) = MIDI 69.
 */
export function freqToMidi(
  hz: number,
  ref: TuningReference = STANDARD_TUNING,
): number {
  return 69 + 12 * Math.log2(hz / ref.a4Hz);
}

/**
 * Convert MIDI note number to frequency in Hz.
 */
export function midiToFreq(
  midi: number,
  ref: TuningReference = STANDARD_TUNING,
): number {
  return ref.a4Hz * Math.pow(2, (midi - 69) / 12);
}

/**
 * Round a fractional MIDI note to the nearest semitone and return note metadata.
 */
export function midiToNoteDetection(midiFloat: number): NoteDetection {
  const midiNote = Math.round(midiFloat);
  const noteIndex = ((midiNote % 12) + 12) % 12;
  const octave = Math.floor(midiNote / 12) - 1;
  const noteName = `${NOTE_NAMES[noteIndex] ?? 'A'}${octave}`;
  return { midiNote, noteName, octave };
}

/**
 * Cents deviation of a raw frequency from the nearest equal-tempered note.
 * Returns a value in [-50, 50].
 */
export function centsOffset(
  hz: number,
  ref: TuningReference = STANDARD_TUNING,
): number {
  const midiFloat = freqToMidi(hz, ref);
  const midiRounded = Math.round(midiFloat);
  return (midiFloat - midiRounded) * 100;
}

/**
 * Full detection from raw Hz: nearest note + cents offset.
 */
export function detectNote(
  hz: number,
  ref: TuningReference = STANDARD_TUNING,
): { note: NoteDetection; cents: number } {
  const midiFloat = freqToMidi(hz, ref);
  const note = midiToNoteDetection(midiFloat);
  const cents = (midiFloat - note.midiNote) * 100;
  return { note, cents };
}

/**
 * Standard deviation of a number array.
 */
export function stdDev(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance);
}

/**
 * Build the full equal-temperament frequency table from MIDI 0 to 127.
 */
export function buildFrequencyTable(
  ref: TuningReference = STANDARD_TUNING,
): Record<number, number> {
  const table: Record<number, number> = {};
  for (let midi = 0; midi <= 127; midi++) {
    table[midi] = midiToFreq(midi, ref);
  }
  return table;
}
