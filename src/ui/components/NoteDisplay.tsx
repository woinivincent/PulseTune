/**
 * NoteDisplay.tsx
 * Large note name with octave and stability ring.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NoteDetection } from '@/engines/PitchTypes';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';

interface Props {
  note: NoteDetection | null;
  isActive: boolean;
  isStable: boolean;
}

export function NoteDisplay({ note, isActive, isStable }: Props) {
  const displayNote = note
    ? note.noteName.replace(/\d+$/, '')   // note letter(s) without octave
    : '—';
  const displayOctave = note ? note.noteName.match(/\d+$/)?.[0] ?? '' : '';

  return (
    <View style={[styles.wrapper, isStable && styles.wrapperStable]}>
      <Text style={[styles.noteName, !isActive && styles.inactive]}>
        {displayNote}
        <Text style={styles.octave}>{displayOctave}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.lg,
  },
  wrapperStable: { borderColor: COLORS.accent, borderWidth: 2 },
  noteName: {
    fontSize: 72,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -2,
    lineHeight: 80,
  },
  octave: { fontSize: 32, fontWeight: '400', color: COLORS.textSecondary },
  inactive: { color: COLORS.textDisabled },
});
