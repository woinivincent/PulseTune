/**
 * SubdivisionPicker.tsx
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SubdivisionType, SUBDIVISION_MULTIPLIERS } from '@/engines/MetronomeTypes';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';

const OPTIONS: { key: SubdivisionType; label: string }[] = [
  { key: 'quarter', label: '♩' },
  { key: 'eighth', label: '♪♪' },
  { key: 'sixteenth', label: '4×' },
  { key: 'triplet', label: '3÷' },
];

interface Props {
  subdivision: SubdivisionType;
  onChange: (sub: SubdivisionType) => void;
}

export function SubdivisionPicker({ subdivision, onChange }: Props) {
  return (
    <View style={styles.row}>
      {OPTIONS.map(({ key, label }) => (
        <TouchableOpacity
          key={key}
          style={[styles.chip, subdivision === key && styles.chipActive]}
          onPress={() => onChange(key)}
          activeOpacity={0.7}
        >
          <Text style={[styles.chipLabel, subdivision === key && styles.chipLabelActive]}>
            {label}
          </Text>
          <Text style={styles.chipSub}>×{SUBDIVISION_MULTIPLIERS[key]}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACING.sm },
  chip: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADII.sm,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.accentSubtle, borderColor: COLORS.accent },
  chipLabel: { fontSize: 18, color: COLORS.textSecondary },
  chipLabelActive: { color: COLORS.accent },
  chipSub: { ...TYPOGRAPHY.caption, color: COLORS.textDisabled, marginTop: 2 },
});
