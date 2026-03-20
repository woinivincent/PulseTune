/**
 * CentOffsetBar.tsx
 * Horizontal bar showing cents deviation from -50 to +50.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, SPACING, RADII } from '@/ui/theme';

interface Props {
  cents: number; // -50 to 50
  isActive: boolean;
}

const BAR_WIDTH = 280;
const INDICATOR_WIDTH = 6;

export function CentOffsetBar({ cents, isActive }: Props) {
  // Map -50..50 to 0..1
  const ratio = Math.max(0, Math.min(1, (cents + 50) / 100));
  const indicatorLeft = ratio * (BAR_WIDTH - INDICATOR_WIDTH);

  const indicatorColor = !isActive ? COLORS.textDisabled
    : Math.abs(cents) < 5 ? COLORS.accent
    : Math.abs(cents) < 20 ? COLORS.warning
    : COLORS.danger;

  return (
    <View style={styles.track}>
      {/* Centre line */}
      <View style={styles.centreLine} />
      {/* Moving indicator */}
      {isActive && (
        <View
          style={[
            styles.indicator,
            { left: indicatorLeft, backgroundColor: indicatorColor },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: BAR_WIDTH,
    height: 24,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADII.full,
    marginVertical: SPACING.md,
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  centreLine: {
    position: 'absolute',
    left: BAR_WIDTH / 2 - 1,
    top: 4,
    bottom: 4,
    width: 2,
    backgroundColor: COLORS.textDisabled,
    borderRadius: 1,
  },
  indicator: {
    position: 'absolute',
    width: INDICATOR_WIDTH,
    top: 3,
    bottom: 3,
    borderRadius: RADII.full,
  },
});
