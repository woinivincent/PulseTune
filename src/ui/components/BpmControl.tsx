/**
 * BpmControl.tsx
 *
 * BPM adjustment: tap +/- buttons and a large tap-tempo button.
 * PanResponder drag-dial can be added later without changing the interface.
 */

import React, { useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { MetronomeEngine } from '@/engines/MetronomeEngine';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';

interface Props {
  bpm: number;
  onBpmChange: (bpm: number) => void;
  style?: ViewStyle;
}

const TAP_WINDOW_MS = 3000;
const MIN_TAPS = 2;

export function BpmControl({ bpm, onBpmChange, style }: Props) {
  const taps = useRef<number[]>([]);

  const adjust = useCallback(
    (delta: number) => onBpmChange(MetronomeEngine.clampBpm(bpm + delta)),
    [bpm, onBpmChange],
  );

  const handleTapTempo = useCallback(() => {
    const now = Date.now();
    taps.current = [...taps.current, now].filter((t) => now - t < TAP_WINDOW_MS);

    if (taps.current.length >= MIN_TAPS) {
      const intervals: number[] = [];
      for (let i = 1; i < taps.current.length; i++) {
        intervals.push(taps.current[i]! - taps.current[i - 1]!);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const detected = MetronomeEngine.clampBpm(Math.round(60_000 / avgInterval));
      onBpmChange(detected);
    }
  }, [onBpmChange]);

  return (
    <View style={[styles.container, style]}>
      {/* Coarse adjust */}
      <View style={styles.adjustRow}>
        <AdjustButton label="−10" onPress={() => adjust(-10)} />
        <AdjustButton label="−1" onPress={() => adjust(-1)} />
        <AdjustButton label="+1" onPress={() => adjust(1)} />
        <AdjustButton label="+10" onPress={() => adjust(10)} />
      </View>

      {/* Tap tempo */}
      <TouchableOpacity style={styles.tapButton} onPress={handleTapTempo} activeOpacity={0.7}>
        <Text style={styles.tapText}>TAP TEMPO</Text>
      </TouchableOpacity>
    </View>
  );
}

function AdjustButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.adjustBtn} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.adjustText}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.sm },
  adjustRow: { flexDirection: 'row', gap: SPACING.sm },
  adjustBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADII.sm,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  adjustText: { ...TYPOGRAPHY.body, color: COLORS.textPrimary, fontWeight: '600' },
  tapButton: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tapText: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, letterSpacing: 2 },
});
