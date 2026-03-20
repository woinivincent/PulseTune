/**
 * FrequencyMath.test.ts
 * Pure unit tests for frequency/note math utilities.
 */

import {
  freqToMidi,
  midiToFreq,
  midiToNoteDetection,
  centsOffset,
  detectNote,
  stdDev,
} from '../../src/engines/FrequencyMath';
import { STANDARD_TUNING } from '../../src/engines/PitchTypes';

describe('freqToMidi', () => {
  it('A4 (440 Hz) = MIDI 69', () => {
    expect(freqToMidi(440, STANDARD_TUNING)).toBeCloseTo(69, 4);
  });

  it('A3 (220 Hz) = MIDI 57', () => {
    expect(freqToMidi(220, STANDARD_TUNING)).toBeCloseTo(57, 4);
  });

  it('C4 (261.63 Hz) ≈ MIDI 60', () => {
    expect(freqToMidi(261.63, STANDARD_TUNING)).toBeCloseTo(60, 1);
  });
});

describe('midiToFreq', () => {
  it('MIDI 69 = 440 Hz', () => {
    expect(midiToFreq(69, STANDARD_TUNING)).toBeCloseTo(440, 4);
  });

  it('MIDI 60 ≈ 261.63 Hz (C4)', () => {
    expect(midiToFreq(60, STANDARD_TUNING)).toBeCloseTo(261.63, 1);
  });

  it('round-trips: midiToFreq(freqToMidi(hz)) ≈ hz', () => {
    const hz = 392.0; // G4
    expect(midiToFreq(freqToMidi(hz, STANDARD_TUNING), STANDARD_TUNING)).toBeCloseTo(hz, 3);
  });
});

describe('midiToNoteDetection', () => {
  it('MIDI 69 = A4', () => {
    const d = midiToNoteDetection(69);
    expect(d.midiNote).toBe(69);
    expect(d.noteName).toBe('A4');
    expect(d.octave).toBe(4);
  });

  it('MIDI 60 = C4', () => {
    const d = midiToNoteDetection(60);
    expect(d.noteName).toBe('C4');
  });

  it('MIDI 70 = A#4 / Bb4', () => {
    const d = midiToNoteDetection(70);
    expect(d.noteName).toBe('A#4');
  });
});

describe('centsOffset', () => {
  it('returns 0 for exactly in-tune A4', () => {
    expect(centsOffset(440, STANDARD_TUNING)).toBeCloseTo(0, 3);
  });

  it('returns positive cents for sharp pitch', () => {
    // Slightly sharp A4
    const sharpA4 = 440 * Math.pow(2, 10 / 1200); // 10 cents sharp
    expect(centsOffset(sharpA4, STANDARD_TUNING)).toBeCloseTo(10, 1);
  });

  it('returns negative cents for flat pitch', () => {
    const flatA4 = 440 * Math.pow(2, -15 / 1200); // 15 cents flat
    expect(centsOffset(flatA4, STANDARD_TUNING)).toBeCloseTo(-15, 1);
  });

  it('stays within ±50', () => {
    for (let cents = -49; cents <= 49; cents++) {
      const hz = 440 * Math.pow(2, cents / 1200);
      expect(Math.abs(centsOffset(hz, STANDARD_TUNING))).toBeLessThanOrEqual(50.1);
    }
  });
});

describe('detectNote', () => {
  it('correctly identifies A4 at 440 Hz', () => {
    const { note, cents } = detectNote(440, STANDARD_TUNING);
    expect(note.noteName).toBe('A4');
    expect(cents).toBeCloseTo(0, 3);
  });

  it('returns nearest note even for out-of-tune pitch', () => {
    const sharpA4 = 440 * Math.pow(2, 20 / 1200);
    const { note, cents } = detectNote(sharpA4, STANDARD_TUNING);
    expect(note.noteName).toBe('A4');
    expect(cents).toBeCloseTo(20, 1);
  });
});

describe('stdDev', () => {
  it('returns 0 for empty array', () => {
    expect(stdDev([])).toBe(0);
  });

  it('returns 0 for single value', () => {
    expect(stdDev([5])).toBe(0);
  });

  it('returns 0 for uniform values', () => {
    expect(stdDev([3, 3, 3, 3])).toBeCloseTo(0, 10);
  });

  it('computes correct std dev', () => {
    // Values: 2, 4, 4, 4, 5, 5, 7, 9 → mean=5, variance=4, stdDev=2
    expect(stdDev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2, 5);
  });
});
