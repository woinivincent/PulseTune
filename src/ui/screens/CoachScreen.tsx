/**
 * CoachScreen.tsx
 *
 * Coach: plan selection → session execution → step evaluation → summary.
 *
 * TimingEngine wiring:
 *   - MetronomeEngine emits BeatEvent on each main beat (accent/normal)
 *   - Each beat's scheduledAt is registered with TimingEngine as an expected beat
 *   - User taps the TAP button → TimingEngine evaluates deviation from nearest beat
 *   - Accuracy is shown live; real mean is written to StepMetric on step completion
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { TempoPlanEngine } from '@/engines/TempoPlanEngine';
import { MetronomeEngine } from '@/engines/MetronomeEngine';
import { ClickSynthesiser } from '@/engines/ClickSynthesiser';
import { TimingEngine, TapEvaluation } from '@/engines/TimingEngine';
import { BeatEvent } from '@/engines/MetronomeTypes';
import { BUILTIN_PLANS } from '@/data/models/TempoPlan';
import { useCoachStore } from '@/store/coachStore';
import { useSessionStore } from '@/store/sessionStore';
import { useSubscription } from '@/subscription/SubscriptionProvider';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';
import { BeatIndicator } from '@/ui/components/BeatIndicator';
import { FeatureGateOverlay } from '@/ui/components/FeatureGateOverlay';
import type { CoachStackParamList } from '@/navigation/NavigationTypes';
import type { StackNavigationProp } from '@react-navigation/stack';

const coachClickSynth = new ClickSynthesiser();

type CoachNavProp = StackNavigationProp<CoachStackParamList, 'CoachHome'>;

// Feedback label derived from deviation
function deviationLabel(eval_: TapEvaluation | null): { text: string; color: string } {
  if (!eval_) return { text: '', color: COLORS.textDisabled };
  const ms = Math.round(eval_.deviationMs);
  const abs = Math.abs(ms);
  if (abs <= 15)  return { text: 'ON BEAT',           color: COLORS.accent };
  if (ms < 0)     return { text: `${abs}ms EARLY`,    color: COLORS.warning };
  return           { text: `${ms}ms LATE`,             color: COLORS.danger };
}

export function CoachScreen() {
  const navigation = useNavigation<CoachNavProp>();

  const {
    selectedPlan, phase, planState,
    selectPlan, startSession, submitStepMetric, forceAdvance, endSession,
  } = useCoachStore();
  const { activeProfileId, startSession: startSess, appendStepMetric, endSession: endSess } =
    useSessionStore();
  const { isAllowed } = useSubscription();

  // ── Engine refs (not in Zustand — not serialisable) ───────────────────────
  const planEngineRef   = useRef<TempoPlanEngine | null>(null);
  const metroEngineRef  = useRef<MetronomeEngine | null>(null);
  const timingEngineRef = useRef<TimingEngine>(new TimingEngine());

  // ── UI state ──────────────────────────────────────────────────────────────
  const [lastBeat,       setLastBeat]       = useState<BeatEvent | null>(null);
  const [stepElapsed,    setStepElapsed]    = useState(0);
  const [liveAccuracy,   setLiveAccuracy]   = useState<number | null>(null);
  const [lastEval,       setLastEval]       = useState<TapEvaluation | null>(null);
  const [tapCount,       setTapCount]       = useState(0);

  const stepStartRef = useRef<number>(0);

  // Tap button pulse animation
  const tapScale = useRef(new Animated.Value(1)).current;

  // ── Audio preload ──────────────────────────────────────────────────────────
  useEffect(() => {
    coachClickSynth.load().catch(() => {});
  }, []);

  // ── Step elapsed timer ────────────────────────────────────────────────────
  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => {
      setStepElapsed(Math.floor((Date.now() - stepStartRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [phase]);

  // ── Beat handler — feeds TimingEngine ────────────────────────────────────
  const handleBeat = useCallback((e: BeatEvent) => {
    setLastBeat(e);
    // Only register main beats (not subdivisions) as timing targets
    if (e.type === 'accent' || e.type === 'normal') {
      timingEngineRef.current.registerExpectedBeat(e.scheduledAt);
    }
  }, []);

  // ── TAP handler ───────────────────────────────────────────────────────────
  const handleTap = useCallback(() => {
    const evaluation = timingEngineRef.current.registerTap(Date.now());

    // Animate tap button
    Animated.sequence([
      Animated.timing(tapScale, { toValue: 0.93, duration: 60, useNativeDriver: true }),
      Animated.timing(tapScale, { toValue: 1,    duration: 100, useNativeDriver: true }),
    ]).start();

    if (evaluation) {
      setLastEval(evaluation);
      setLiveAccuracy(timingEngineRef.current.meanAccuracy());
      setTapCount((n) => n + 1);
    }
  }, [tapScale]);

  // ── Session control ───────────────────────────────────────────────────────
  const startCoachSession = useCallback(() => {
    const planEngine = startSession();
    planEngineRef.current = planEngine;

    const currentStep = planEngine.getCurrentStep();
    if (!currentStep) return;

    startSess(activeProfileId, selectedPlan);
    stepStartRef.current = Date.now();
    setStepElapsed(0);
    setLiveAccuracy(null);
    setLastEval(null);
    setTapCount(0);
    timingEngineRef.current.reset();

    const metro = new MetronomeEngine(
      {
        bpm: currentStep.bpm,
        timeSignature: { numerator: 4, denominator: 4 },
        subdivision: 'quarter',
        accentedBeats: [0],
        dropProbability: 0,
      },
      coachClickSynth,
    );
    metro.addListener(handleBeat);
    metro.start();
    metroEngineRef.current = metro;
  }, [startSession, startSess, activeProfileId, selectedPlan, handleBeat]);

  const completeStep = useCallback(() => {
    const planEngine = planEngineRef.current;
    const metro      = metroEngineRef.current;
    if (!planEngine || !metro) return;

    metro.stop();

    const timing = timingEngineRef.current;
    const accuracy = timing.getEvaluations().length > 0
      ? timing.meanAccuracy()
      : 0;

    const metric = {
      bpm:             planEngine.getCurrentStep()?.bpm ?? selectedPlan.startBpm,
      durationSeconds: (Date.now() - stepStartRef.current) / 1000,
      timingAccuracy:  accuracy,   // ← real measured accuracy
      passed:          true,
      startedAt:       stepStartRef.current,
    };

    appendStepMetric(metric);
    submitStepMetric(planEngine, metric);

    // Reset timing for next step
    timingEngineRef.current.reset();
    setLiveAccuracy(null);
    setLastEval(null);
    setTapCount(0);

    const state = planEngine.getState();
    if (!state.isComplete) {
      const nextStep = planEngine.getCurrentStep();
      if (nextStep) {
        metro.updateConfig({
          ...metro.getCurrentConfig(),
          bpm: nextStep.bpm,
        });
        metro.start();
        stepStartRef.current = Date.now();
        setStepElapsed(0);
      }
    } else {
      endSess().catch(() => {});
    }
  }, [selectedPlan, appendStepMetric, submitStepMetric, endSess]);

  const stopSession = useCallback(() => {
    metroEngineRef.current?.stop();
    metroEngineRef.current = null;
    planEngineRef.current  = null;
    timingEngineRef.current.reset();
    endSess().catch(() => {});
    endSession();
  }, [endSess, endSession]);

  // ── Derived display values ────────────────────────────────────────────────
  const currentStep = planEngineRef.current?.getCurrentStep();
  const stepBpm     = currentStep?.bpm ?? selectedPlan.startBpm;
  const totalSteps  = TempoPlanEngine.totalSteps(selectedPlan);
  const accuracyPct = liveAccuracy !== null ? Math.round(liveAccuracy * 100) : null;
  const feedback    = deviationLabel(lastEval);
  const canUseAccuracyPlans = isAllowed('ACCURACY_BASED_ADVANCEMENT');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <Text style={styles.screenTitle}>COACH</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SessionHistory')}>
            <Text style={styles.historyLink}>HISTORY</Text>
          </TouchableOpacity>
        </View>

        {/* ── IDLE: plan selector ── */}
        {phase === 'idle' && (
          <>
            <Text style={styles.sectionLabel}>SELECT PLAN</Text>
            <FlatList
              data={BUILTIN_PLANS}
              keyExtractor={(p) => p.id}
              style={styles.planList}
              renderItem={({ item }) => {
                const isAccuracy = item.rule.type === 'accuracy';
                const locked     = isAccuracy && !canUseAccuracyPlans;
                return (
                  <TouchableOpacity
                    style={[
                      styles.planCard,
                      selectedPlan.id === item.id && styles.planCardActive,
                      locked && styles.planCardLocked,
                    ]}
                    onPress={() => !locked && selectPlan(item)}
                    disabled={locked}
                  >
                    <Text style={styles.planName}>{item.name}</Text>
                    {item.description
                      ? <Text style={styles.planDesc}>{item.description}</Text>
                      : null}
                    <Text style={styles.planMeta}>
                      {item.startBpm} → {item.targetBpm} BPM · {TempoPlanEngine.totalSteps(item)} steps
                    </Text>
                    {locked && <Text style={styles.lockedLabel}>PRO</Text>}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity style={styles.primaryButton} onPress={startCoachSession}>
              <Text style={styles.primaryButtonText}>START SESSION</Text>
            </TouchableOpacity>
          </>
        )}

        {/* ── RUNNING ── */}
        {(phase === 'running' || phase === 'stepComplete') && (
          <View style={styles.session}>

            {/* Beat flash */}
            <BeatIndicator lastBeat={lastBeat} isPlaying />

            {/* Step info row */}
            <View style={styles.stepInfo}>
              <Text style={styles.stepBpm}>{stepBpm}</Text>
              <Text style={styles.stepBpmLabel}>BPM</Text>
              <Text style={styles.stepProgress}>
                STEP {(planState?.currentStepIndex ?? 0) + 1} / {totalSteps}
              </Text>
              <Text style={styles.stepElapsed}>{stepElapsed}s</Text>
            </View>

            {/* Accuracy display */}
            <View style={styles.accuracyBlock}>
              <Text style={styles.accuracyValue}>
                {accuracyPct !== null ? `${accuracyPct}%` : '—'}
              </Text>
              <Text style={styles.accuracyLabel}>TIMING ACCURACY</Text>
              <Text style={styles.tapCountLabel}>
                {tapCount > 0 ? `${tapCount} tap${tapCount === 1 ? '' : 's'}` : 'Tap along with the beat'}
              </Text>
            </View>

            {/* Tap feedback */}
            <View style={styles.feedbackRow}>
              {lastEval ? (
                <Text style={[styles.feedbackText, { color: feedback.color }]}>
                  {feedback.text}
                </Text>
              ) : (
                <Text style={styles.feedbackPlaceholder}>· · ·</Text>
              )}
            </View>

            {/* TAP BUTTON — main interaction */}
            <Animated.View style={{ transform: [{ scale: tapScale }], width: '100%' }}>
              <TouchableOpacity
                style={styles.tapButton}
                onPress={handleTap}
                activeOpacity={0.85}
              >
                <Text style={styles.tapButtonText}>TAP</Text>
              </TouchableOpacity>
            </Animated.View>

            {/* Step actions */}
            <TouchableOpacity style={styles.advanceButton} onPress={completeStep}>
              <Text style={styles.advanceText}>NEXT STEP</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.stopButton} onPress={stopSession}>
              <Text style={styles.stopText}>END SESSION</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── COMPLETE ── */}
        {phase === 'sessionComplete' && (
          <View style={styles.complete}>
            <Text style={styles.completeTitle}>SESSION COMPLETE</Text>
            <Text style={styles.completeSub}>
              Best BPM: {planEngineRef.current?.bestAchievedBpm() ?? selectedPlan.targetBpm}
            </Text>
            <TouchableOpacity style={styles.primaryButton} onPress={endSession}>
              <Text style={styles.primaryButtonText}>DONE</Text>
            </TouchableOpacity>
          </View>
        )}

      </View>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: SPACING.lg },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  screenTitle:  { ...TYPOGRAPHY.label, color: COLORS.textSecondary, letterSpacing: 3 },
  historyLink:  { ...TYPOGRAPHY.label, color: COLORS.accent, letterSpacing: 2, fontSize: 11 },
  sectionLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.sm },

  // ── Plan list ──
  planList: { flex: 1, marginBottom: SPACING.md },
  planCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  planCardActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentSubtle },
  planCardLocked: { opacity: 0.5 },
  planName:  { ...TYPOGRAPHY.body, color: COLORS.textPrimary, fontWeight: '600' },
  planDesc:  { ...TYPOGRAPHY.bodySmall, color: COLORS.textSecondary, marginTop: 2 },
  planMeta:  { ...TYPOGRAPHY.caption, color: COLORS.textDisabled, marginTop: SPACING.xs },
  lockedLabel: {
    position: 'absolute', top: SPACING.sm, right: SPACING.sm,
    ...TYPOGRAPHY.label, color: COLORS.tierPro, fontSize: 10,
  },

  // ── Buttons ──
  primaryButton: {
    backgroundColor: COLORS.accentSubtle,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  primaryButtonText: { ...TYPOGRAPHY.label, color: COLORS.accent, letterSpacing: 3, fontSize: 14 },

  // ── Session layout ──
  session: { flex: 1, alignItems: 'center', justifyContent: 'space-between', paddingBottom: SPACING.md },

  stepInfo: { alignItems: 'center' },
  stepBpm:      { ...TYPOGRAPHY.bpmLarge, color: COLORS.textPrimary },
  stepBpmLabel: { ...TYPOGRAPHY.bpmLabel, color: COLORS.textSecondary },
  stepProgress: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginTop: SPACING.sm },
  stepElapsed:  { ...TYPOGRAPHY.body, color: COLORS.textDisabled, marginTop: SPACING.xs },

  // ── Accuracy ──
  accuracyBlock: { alignItems: 'center' },
  accuracyValue: { fontSize: 48, fontWeight: '800', color: COLORS.accent, letterSpacing: -1 },
  accuracyLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginTop: 2 },
  tapCountLabel: { ...TYPOGRAPHY.caption, color: COLORS.textDisabled, marginTop: SPACING.xs },

  // ── Tap feedback ──
  feedbackRow: { height: 24, justifyContent: 'center', alignItems: 'center' },
  feedbackText:        { ...TYPOGRAPHY.label, fontSize: 13, letterSpacing: 1 },
  feedbackPlaceholder: { ...TYPOGRAPHY.label, color: COLORS.textDisabled, fontSize: 13 },

  // ── TAP button — large, impossible to miss ──
  tapButton: {
    width: '100%',
    height: 80,
    backgroundColor: COLORS.surface,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: RADII.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapButtonText: { fontSize: 22, fontWeight: '800', color: COLORS.textPrimary, letterSpacing: 4 },

  advanceButton: {
    width: '100%',
    backgroundColor: COLORS.accentSubtle,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADII.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  advanceText: { ...TYPOGRAPHY.label, color: COLORS.accent, letterSpacing: 3 },

  stopButton: {
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  stopText: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, letterSpacing: 2 },

  // ── Complete ──
  complete: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.lg },
  completeTitle: { ...TYPOGRAPHY.bpmLarge, color: COLORS.accent, fontSize: 36 },
  completeSub:   { ...TYPOGRAPHY.body, color: COLORS.textSecondary },
});
