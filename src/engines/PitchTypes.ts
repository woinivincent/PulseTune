/**
 * PitchTypes.ts
 * All type contracts for pitch detection.
 */

export interface NoteDetection {
  /** MIDI note number (e.g. 69 = A4) */
  midiNote: number;
  /** Human-readable note name e.g. "A4", "C#3" */
  noteName: string;
  /** Octave number */
  octave: number;
}

export interface PitchResult {
  /** Detected fundamental frequency in Hz, null if no clear pitch */
  frequencyHz: number | null;
  /** Closest note, null if no pitch detected */
  note: NoteDetection | null;
  /** Cents deviation from nearest note (-50 to +50) */
  centsOffset: number;
  /** 0–1 confidence score of the detection */
  confidence: number;
  /** Whether the pitch is considered stable (low variance over recent frames) */
  isStable: boolean;
  /** Timestamp of this detection (Date.now()) */
  timestamp: number;
}

export interface TuningReference {
  /** Reference frequency for A4 in Hz. Standard = 440 */
  a4Hz: number;
}

export const STANDARD_TUNING: TuningReference = { a4Hz: 440 };

/** Number of recent frames used for stability detection */
export const STABILITY_WINDOW = 8;

/** Max std-dev in cents to be considered stable */
export const STABILITY_THRESHOLD_CENTS = 5;
