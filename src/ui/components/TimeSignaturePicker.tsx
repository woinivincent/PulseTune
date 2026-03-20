/**
 * TimeSignaturePicker.tsx
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { TimeSignature } from '@/engines/MetronomeTypes';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';

const NUMERATORS = [2, 3, 4, 5, 6, 7];
const DENOMINATORS = [2, 4, 8, 16];

interface Props {
  timeSignature: TimeSignature;
  onChange: (ts: TimeSignature) => void;
}

export function TimeSignaturePicker({ timeSignature, onChange }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.column}>
        <Text style={styles.partLabel}>BEATS</Text>
        <View style={styles.row}>
          {NUMERATORS.map((n) => (
            <TouchableOpacity
              key={n}
              style={[styles.chip, timeSignature.numerator === n && styles.chipActive]}
              onPress={() => onChange({ ...timeSignature, numerator: n })}
            >
              <Text style={[styles.chipText, timeSignature.numerator === n && styles.chipTextActive]}>
                {n}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.column}>
        <Text style={styles.partLabel}>NOTE VALUE</Text>
        <View style={styles.row}>
          {DENOMINATORS.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, timeSignature.denominator === d && styles.chipActive]}
              onPress={() => onChange({ ...timeSignature, denominator: d })}
            >
              <Text style={[styles.chipText, timeSignature.denominator === d && styles.chipTextActive]}>
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  column: { gap: SPACING.xs },
  partLabel: { ...TYPOGRAPHY.caption, color: COLORS.textDisabled, letterSpacing: 1 },
  row: { flexDirection: 'row', gap: SPACING.xs },
  chip: {
    minWidth: 40,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADII.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.accentSubtle, borderColor: COLORS.accent },
  chipText: { ...TYPOGRAPHY.body, color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.accent, fontWeight: '700' },
});
