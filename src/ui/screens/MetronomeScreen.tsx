/**
 * MetronomeScreen.tsx
 *
 * Full metronome UI. The MetronomeEngine instance lives in a ref here —
 * it is NOT stored in Zustand (timers/callbacks are not serialisable).
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - Measure real timing output on device (oscilloscope or audio analysis app).
 *   - BeatIndicator flash timing: the event arrives slightly before audio due to
 *     the lookahead schedule — use scheduledAt to compute accurate visual delay.
 *   - On low-end Android, the JS thread may lag; consider running the engine on
 *     a separate thread via react-native-reanimated worklets in v2+.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';

import { MetronomeEngine } from '@/engines/MetronomeEngine';
import { ClickSynthesiser } from '@/engines/ClickSynthesiser';
import { BeatEvent } from '@/engines/MetronomeTypes';
import { useMetronomeStore } from '@/store/metronomeStore';
import { useSubscription } from '@/subscription/SubscriptionProvider';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';
import { BpmControl } from '@/ui/components/BpmControl';
import { BeatIndicator } from '@/ui/components/BeatIndicator';
import { SubdivisionPicker } from '@/ui/components/SubdivisionPicker';
import { TimeSignaturePicker } from '@/ui/components/TimeSignaturePicker';
import { FeatureGateOverlay } from '@/ui/components/FeatureGateOverlay';

const clickSynth = new ClickSynthesiser();

export function MetronomeScreen() {
  const {
    config,
    isPlaying,
    setBpm,
    setTimeSignature,
    setSubdivision,
    setAccentedBeats,
    setDropProbability,
    setIsPlaying,
    hydrate,
  } = useMetronomeStore();

  const { isAllowed } = useSubscription();

  const engineRef = useRef<MetronomeEngine | null>(null);
  const [lastBeat, setLastBeat] = useState<BeatEvent | null>(null);
  const [audioReady, setAudioReady] = useState(false);

  // Hydrate settings on mount
  useEffect(() => {
    hydrate();
    clickSynth.load()
      .then(() => setAudioReady(true))
      .catch(() => setAudioReady(false));
    return () => {
      engineRef.current?.stop();
    };
  }, []);

  const handleBeat = useCallback((event: BeatEvent) => {
    setLastBeat(event);
  }, []);

  const togglePlayback = useCallback(() => {
    if (isPlaying) {
      engineRef.current?.stop();
      engineRef.current = null;
      setIsPlaying(false);
    } else {
      const engine = new MetronomeEngine(config, clickSynth);
      engineRef.current = engine;
      const remove = engine.addListener(handleBeat);
      engine.start();
      setIsPlaying(true);
      // Clean up listener if engine is replaced
      return () => remove();
    }
  }, [isPlaying, config, handleBeat, setIsPlaying]);

  // Keep engine config in sync when store changes while playing
  useEffect(() => {
    engineRef.current?.updateConfig(config);
  }, [config]);

  const canUseDropMode = isAllowed('DROP_MODE');
  const canUseCustomAccents = isAllowed('CUSTOM_ACCENTS');

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.screenTitle}>METRONOME</Text>
          <View style={[styles.audioDot, audioReady && styles.audioDotReady]} />
        </View>

        {/* Beat indicator */}
        <BeatIndicator lastBeat={lastBeat} isPlaying={isPlaying} />

        {/* BPM display + control */}
        <View style={styles.bpmSection}>
          <Text style={styles.bpmValue}>{config.bpm}</Text>
          <Text style={styles.bpmLabel}>BPM</Text>
          <BpmControl
            bpm={config.bpm}
            onBpmChange={setBpm}
            style={styles.bpmControl}
          />
        </View>

        {/* Play/Stop */}
        <TouchableOpacity
          style={[styles.playButton, isPlaying && styles.playButtonActive]}
          onPress={togglePlayback}
          activeOpacity={0.8}
        >
          <Text style={styles.playButtonText}>{isPlaying ? 'STOP' : 'PLAY'}</Text>
        </TouchableOpacity>

        {/* Time signature */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>TIME SIGNATURE</Text>
          <TimeSignaturePicker
            timeSignature={config.timeSignature}
            onChange={setTimeSignature}
          />
        </View>

        {/* Subdivision */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SUBDIVISION</Text>
          <SubdivisionPicker
            subdivision={config.subdivision}
            onChange={setSubdivision}
          />
        </View>

        {/* Drop mode — PRO feature */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>DROP MODE</Text>
          {canUseDropMode ? (
            <View style={styles.dropRow}>
              {[0, 0.25, 0.5, 0.75].map((prob) => (
                <TouchableOpacity
                  key={prob}
                  style={[
                    styles.dropChip,
                    config.dropProbability === prob && styles.dropChipActive,
                  ]}
                  onPress={() => setDropProbability(prob)}
                >
                  <Text style={[
                    styles.dropChipText,
                    config.dropProbability === prob && styles.dropChipTextActive,
                  ]}>
                    {prob === 0 ? 'OFF' : `${prob * 100}%`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <FeatureGateOverlay featureKey="DROP_MODE" compact />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  header: { marginBottom: SPACING.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screenTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textSecondary,
    letterSpacing: 3,
  },
  audioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.textDisabled,
  },
  audioDotReady: {
    backgroundColor: COLORS.accent,
  },
  bpmSection: { alignItems: 'center', marginBottom: SPACING.xl },
  bpmValue: { ...TYPOGRAPHY.bpmLarge, color: COLORS.textPrimary },
  bpmLabel: { ...TYPOGRAPHY.bpmLabel, color: COLORS.textSecondary, marginTop: -8 },
  bpmControl: { marginTop: SPACING.md, width: '100%' },
  playButton: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  playButtonActive: {
    backgroundColor: COLORS.accentSubtle,
    borderColor: COLORS.accent,
  },
  playButtonText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    letterSpacing: 3,
    fontSize: 14,
  },
  section: { marginBottom: SPACING.lg },
  sectionLabel: {
    ...TYPOGRAPHY.label,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  dropRow: { flexDirection: 'row', gap: SPACING.sm },
  dropChip: {
    flex: 1,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADII.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dropChipActive: { backgroundColor: COLORS.accentSubtle, borderColor: COLORS.accent },
  dropChipText: { ...TYPOGRAPHY.bodySmall, color: COLORS.textSecondary },
  dropChipTextActive: { color: COLORS.accent },
});
