/**
 * TunerScreen.tsx
 *
 * Real-time pitch detection display.
 * Uses MockPitchEngine by default — swap to RealPitchEngine for device testing.
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - Switch createPitchEngine(false) and test on a real device with a microphone.
 *   - Verify latency is acceptable (target: < 100ms display lag for held notes).
 *   - Stability indicator requires STABILITY_WINDOW frames — may take ~640ms at 12fps.
 *   - Request microphone permission before calling engine.start().
 */

import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';

import { createPitchEngine, PitchEngineInterface } from '@/engines/PitchEngine';
import { PitchResult } from '@/engines/PitchTypes';
import { useTunerStore } from '@/store/tunerStore';
import { useSubscription } from '@/subscription/SubscriptionProvider';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';
import { CentOffsetBar } from '@/ui/components/CentOffsetBar';
import { NoteDisplay } from '@/ui/components/NoteDisplay';
import { FeatureGateOverlay } from '@/ui/components/FeatureGateOverlay';

export function TunerScreen() {
  const {
    isListening,
    latestPitch,
    tuningReference,
    setIsListening,
    setPitchResult,
    hydrate,
  } = useTunerStore();

  const { isAllowed } = useSubscription();
  const engineRef = useRef<PitchEngineInterface | null>(null);
  const canSeeStability = isAllowed('TUNER_STABILITY_INDICATOR');

  useEffect(() => {
    hydrate();
    return () => {
      engineRef.current?.stop().catch(() => {});
    };
  }, []);

  const onResult = useCallback(
    (r: PitchResult) => setPitchResult(r),
    [setPitchResult],
  );

  const toggleListening = useCallback(async () => {
    if (isListening) {
      await engineRef.current?.stop();
      engineRef.current = null;
      setIsListening(false);
    } else {
      const engine = createPitchEngine(true); // ← set false for real device
      engine.setTuningReference(tuningReference);
      engineRef.current = engine;
      await engine.start(onResult);
      setIsListening(true);
    }
  }, [isListening, tuningReference, onResult, setIsListening]);

  // Re-apply tuning reference when it changes
  useEffect(() => {
    engineRef.current?.setTuningReference(tuningReference);
  }, [tuningReference]);

  const hz = latestPitch?.frequencyHz;
  const note = latestPitch?.note;
  const cents = latestPitch?.centsOffset ?? 0;
  const isStable = latestPitch?.isStable ?? false;
  const hasSignal = hz !== null && hz !== undefined;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.screenTitle}>TUNER</Text>
          <Text style={styles.refLabel}>A4 = {tuningReference.a4Hz} Hz</Text>
        </View>

        {/* Note name */}
        <NoteDisplay
          note={note}
          isActive={isListening && hasSignal}
          isStable={isStable && canSeeStability}
        />

        {/* Hz display */}
        <View style={styles.hzRow}>
          {hasSignal ? (
            <Text style={styles.hzText}>{hz?.toFixed(1)} Hz</Text>
          ) : (
            <Text style={styles.hzNoSignal}>
              {isListening ? 'Listening...' : '— Hz'}
            </Text>
          )}
        </View>

        {/* Cent offset bar */}
        <CentOffsetBar cents={cents} isActive={isListening && hasSignal} />

        {/* Cents numeric readout */}
        <Text style={[
          styles.centsText,
          cents < -5 ? styles.flat : cents > 5 ? styles.sharp : styles.inTune,
        ]}>
          {cents > 0 ? `+${cents.toFixed(1)}` : cents.toFixed(1)} ¢
        </Text>

        {/* Stability badge — gated */}
        {canSeeStability ? (
          <View style={[styles.stabilityBadge, isStable && styles.stabilityBadgeActive]}>
            <Text style={[styles.stabilityText, isStable && styles.stabilityTextActive]}>
              {isStable ? 'STABLE' : 'UNSTABLE'}
            </Text>
          </View>
        ) : (
          <FeatureGateOverlay featureKey="TUNER_STABILITY_INDICATOR" compact />
        )}

        {/* Listen toggle */}
        <TouchableOpacity
          style={[styles.listenButton, isListening && styles.listenButtonActive]}
          onPress={toggleListening}
          activeOpacity={0.8}
        >
          <Text style={styles.listenButtonText}>
            {isListening ? 'STOP' : 'LISTEN'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: SPACING.lg, alignItems: 'center' },
  header: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xxl,
  },
  screenTitle: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, letterSpacing: 3 },
  refLabel: { ...TYPOGRAPHY.caption, color: COLORS.textDisabled },

  hzRow: { marginTop: SPACING.sm, marginBottom: SPACING.xl },
  hzText: { ...TYPOGRAPHY.pitchHz, color: COLORS.textPrimary },
  hzNoSignal: { ...TYPOGRAPHY.pitchHz, color: COLORS.textDisabled },

  centsText: { ...TYPOGRAPHY.pitchCents, marginTop: SPACING.md },
  flat: { color: COLORS.warning },
  sharp: { color: COLORS.danger },
  inTune: { color: COLORS.accent },

  stabilityBadge: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
  },
  stabilityBadgeActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentSubtle,
  },
  stabilityText: { ...TYPOGRAPHY.label, color: COLORS.textDisabled },
  stabilityTextActive: { color: COLORS.accent },

  listenButton: {
    position: 'absolute',
    bottom: SPACING.xl,
    left: SPACING.lg,
    right: SPACING.lg,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  listenButtonActive: {
    backgroundColor: COLORS.accentSubtle,
    borderColor: COLORS.accent,
  },
  listenButtonText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    letterSpacing: 3,
    fontSize: 14,
  },
});
