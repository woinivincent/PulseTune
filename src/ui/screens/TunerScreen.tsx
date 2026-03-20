/**
 * TunerScreen.tsx
 *
 * Real-time pitch detection.
 * Uses RealPitchEngine on device, MockPitchEngine on simulator.
 *
 * Permission flow:
 *   undetermined → show "Enable Microphone" prompt
 *   denied       → show "Open Settings" link
 *   granted      → show tuner UI with LISTEN button
 *
 * ⚠️  PLATFORM NOTES:
 *   iOS:     full pitch detection works.
 *   Android: expo-av does not output WAV → engine shows no signal.
 *            A native module is required for real Android pitch detection.
 *            The UI works, mock mode is the fallback.
 *
 * ⚠️  HUMAN VALIDATION REQUIRED:
 *   - Test on real iOS device. Simulator microphone does not capture real audio.
 *   - Switch IS_SIMULATOR to false to use RealPitchEngine on device.
 *   - Verify latency is acceptable (target: display updates within 300ms of note).
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Linking,
  Platform,
} from 'react-native';

import { createPitchEngine, PitchEngineInterface } from '@/engines/PitchEngine';
import { MicrophoneCapture, PermissionStatus } from '@/engines/MicrophoneCapture';
import { PitchResult } from '@/engines/PitchTypes';
import { useTunerStore } from '@/store/tunerStore';
import { useSubscription } from '@/subscription/SubscriptionProvider';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';
import { CentOffsetBar } from '@/ui/components/CentOffsetBar';
import { NoteDisplay } from '@/ui/components/NoteDisplay';
import { FeatureGateOverlay } from '@/ui/components/FeatureGateOverlay';

/**
 * Set to false when running on a real device to activate RealPitchEngine.
 * ⚠️  Keep true on simulator — mic capture will fail/crash on simulator.
 */
const USE_MOCK = true; // ← change to false on real device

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

  const engineRef    = useRef<PitchEngineInterface | null>(null);
  const captureRef   = useRef(new MicrophoneCapture());
  const canSeeStability = isAllowed('TUNER_STABILITY_INDICATOR');

  const [permission, setPermission] = useState<PermissionStatus>('undetermined');
  const [engineMode, setEngineMode] = useState<'mock' | 'real' | 'fallback'>('mock');

  // ── Mount ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    hydrate();
    // Check existing permission without prompting
    captureRef.current.checkPermission().then(setPermission);
    return () => {
      engineRef.current?.stop().catch(() => {});
    };
  }, []);

  // ── Permission request ────────────────────────────────────────────────────────
  const requestPermission = useCallback(async () => {
    const status = await captureRef.current.requestPermission();
    setPermission(status);
  }, []);

  // ── Pitch callback ────────────────────────────────────────────────────────────
  const onResult = useCallback(
    (r: PitchResult) => setPitchResult(r),
    [setPitchResult],
  );

  // ── Listen toggle ─────────────────────────────────────────────────────────────
  const toggleListening = useCallback(async () => {
    if (isListening) {
      await engineRef.current?.stop();
      engineRef.current = null;
      setIsListening(false);
      return;
    }

    // Decide engine based on platform + permission + flag
    const useMock = USE_MOCK || permission !== 'granted';
    const engine  = createPitchEngine(useMock);
    setEngineMode(useMock ? (USE_MOCK ? 'mock' : 'fallback') : 'real');

    engine.setTuningReference(tuningReference);
    engineRef.current = engine;

    try {
      await engine.start(onResult);
      setIsListening(true);
    } catch {
      engineRef.current = null;
      setIsListening(false);
    }
  }, [isListening, permission, tuningReference, onResult, setIsListening]);

  // Sync tuning reference to running engine
  useEffect(() => {
    engineRef.current?.setTuningReference(tuningReference);
  }, [tuningReference]);

  // ── Derived display values ────────────────────────────────────────────────────
  const hz       = latestPitch?.frequencyHz;
  const note     = latestPitch?.note;
  const cents    = latestPitch?.centsOffset ?? 0;
  const isStable = latestPitch?.isStable ?? false;
  const hasSignal = hz !== null && hz !== undefined;

  // ── Render: permission not granted ───────────────────────────────────────────
  if (permission === 'undetermined') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permTitle}>MICROPHONE ACCESS</Text>
          <Text style={styles.permBody}>
            PulseTune needs your microphone to detect pitch in real time.
          </Text>
          <TouchableOpacity style={styles.permButton} onPress={requestPermission}>
            <Text style={styles.permButtonText}>ENABLE MICROPHONE</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.skipButton} onPress={() => setPermission('denied')}>
            <Text style={styles.skipText}>Use demo mode instead</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (permission === 'denied') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.permissionContainer}>
          <Text style={styles.permTitle}>MICROPHONE BLOCKED</Text>
          <Text style={styles.permBody}>
            Microphone access was denied. Open Settings to re-enable it, or use demo mode.
          </Text>
          <TouchableOpacity
            style={styles.permButton}
            onPress={() => Linking.openSettings()}
          >
            <Text style={styles.permButtonText}>OPEN SETTINGS</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.skipButton}
            onPress={() => {
              // Force mock mode — show tuner UI without real mic
              setPermission('granted');
            }}
          >
            <Text style={styles.skipText}>Continue in demo mode</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // ── Render: tuner UI ──────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.screenTitle}>TUNER</Text>
          <View style={styles.headerRight}>
            <Text style={styles.refLabel}>A4 = {tuningReference.a4Hz} Hz</Text>
            {engineMode !== 'mock' && (
              <View style={styles.realDot} />
            )}
          </View>
        </View>

        {/* Note ring */}
        <NoteDisplay
          note={note}
          isActive={isListening && hasSignal}
          isStable={isStable && canSeeStability}
        />

        {/* Hz */}
        <View style={styles.hzRow}>
          {hasSignal ? (
            <Text style={styles.hzText}>{hz?.toFixed(1)} Hz</Text>
          ) : (
            <Text style={styles.hzNoSignal}>
              {isListening ? 'Listening...' : '— Hz'}
            </Text>
          )}
        </View>

        {/* Cent bar */}
        <CentOffsetBar cents={cents} isActive={isListening && hasSignal} />

        {/* Cents readout */}
        <Text style={[
          styles.centsText,
          cents < -5 ? styles.flat : cents > 5 ? styles.sharp : styles.inTune,
        ]}>
          {cents > 0 ? `+${cents.toFixed(1)}` : cents.toFixed(1)} ¢
        </Text>

        {/* Stability badge */}
        {canSeeStability ? (
          <View style={[styles.stabilityBadge, isStable && styles.stabilityBadgeActive]}>
            <Text style={[styles.stabilityText, isStable && styles.stabilityTextActive]}>
              {isStable ? 'STABLE' : 'UNSTABLE'}
            </Text>
          </View>
        ) : (
          <FeatureGateOverlay featureKey="TUNER_STABILITY_INDICATOR" compact />
        )}

        {/* Platform note on Android */}
        {Platform.OS === 'android' && engineMode === 'real' && (
          <Text style={styles.androidNote}>
            Android: pitch detection requires a native module
          </Text>
        )}

        {/* Listen button */}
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

// ── Styles ────────────────────────────────────────────────────────────────────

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
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  refLabel:    { ...TYPOGRAPHY.caption, color: COLORS.textDisabled },
  realDot: {
    width: 6, height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
    marginLeft: SPACING.xs,
  },

  hzRow: { marginTop: SPACING.sm, marginBottom: SPACING.xl },
  hzText:     { ...TYPOGRAPHY.pitchHz, color: COLORS.textPrimary },
  hzNoSignal: { ...TYPOGRAPHY.pitchHz, color: COLORS.textDisabled },

  centsText: { ...TYPOGRAPHY.pitchCents, marginTop: SPACING.md },
  flat:    { color: COLORS.warning },
  sharp:   { color: COLORS.danger },
  inTune:  { color: COLORS.accent },

  stabilityBadge: {
    marginTop: SPACING.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceElevated,
  },
  stabilityBadgeActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentSubtle },
  stabilityText:        { ...TYPOGRAPHY.label, color: COLORS.textDisabled },
  stabilityTextActive:  { color: COLORS.accent },

  androidNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textDisabled,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },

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
  listenButtonActive: { backgroundColor: COLORS.accentSubtle, borderColor: COLORS.accent },
  listenButtonText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    letterSpacing: 3,
    fontSize: 14,
  },

  // ── Permission screens ──
  permissionContainer: {
    flex: 1,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.lg,
  },
  permTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    letterSpacing: 3,
    fontSize: 16,
    textAlign: 'center',
  },
  permBody: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  permButton: {
    width: '100%',
    backgroundColor: COLORS.accentSubtle,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  permButtonText: { ...TYPOGRAPHY.label, color: COLORS.accent, letterSpacing: 3, fontSize: 14 },
  skipButton: { paddingVertical: SPACING.sm },
  skipText:   { ...TYPOGRAPHY.bodySmall, color: COLORS.textDisabled },
});
