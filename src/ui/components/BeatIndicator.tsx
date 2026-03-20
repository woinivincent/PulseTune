/**
 * BeatIndicator.tsx
 *
 * Visual beat flash. Pulses on each beat event.
 * Uses a simple opacity approach — no Reanimated dependency for now.
 *
 * ⚠️  PERFORMANCE NOTE:
 *   - Avoid setState inside a high-frequency beat callback when Reanimated is available.
 *   - Upgrade to useSharedValue + withTiming for zero JS thread overhead.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { BeatEvent } from '@/engines/MetronomeTypes';
import { COLORS, SPACING } from '@/ui/theme';

interface Props {
  lastBeat: BeatEvent | null;
  isPlaying: boolean;
}

const ACCENT_COLOR = COLORS.beatAccent;
const NORMAL_COLOR = COLORS.beatNormal;
const SUB_COLOR = COLORS.beatSubdivision;

export function BeatIndicator({ lastBeat, isPlaying }: Props) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!lastBeat || lastBeat.type === 'dropped') return;

    // Flash intensity based on beat type
    const toValue = lastBeat.type === 'accent' ? 1
      : lastBeat.type === 'normal' ? 0.7
      : 0.3;

    opacity.setValue(toValue);
    Animated.timing(opacity, {
      toValue: 0,
      duration: lastBeat.type === 'subdivision' ? 80 : 200,
      useNativeDriver: true,
    }).start();
  }, [lastBeat]);

  useEffect(() => {
    if (!isPlaying) opacity.setValue(0);
  }, [isPlaying]);

  const beatColor = lastBeat?.type === 'accent' ? ACCENT_COLOR
    : lastBeat?.type === 'normal' ? NORMAL_COLOR
    : SUB_COLOR;

  return (
    <View style={styles.wrapper}>
      <Animated.View
        style={[
          styles.indicator,
          { backgroundColor: beatColor, opacity },
        ]}
      />
      <View style={styles.ring} />
    </View>
  );
}

const SIZE = 80;

const styles = StyleSheet.create({
  wrapper: {
    width: SIZE,
    height: SIZE,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.xl,
  },
  indicator: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
  },
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
});
