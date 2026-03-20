/**
 * CoachScreen.tsx
 *
 * Coach home: plan selection → session execution → step evaluation → summary.
 *
 * Architecture note: The TempoPlanEngine instance lives in a ref.
 * The MetronomeEngine for the session is a separate instance from the
 * standalone Metronome tab — they do NOT share state.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { TempoPlanEngine } from '@/engines/TempoPlanEngine';
import { MetronomeEngine } from '@/engines/MetronomeEngine';
import { ClickSynthesiser } from '@/engines/ClickSynthesiser';
import { BeatEvent } from '@/engines/MetronomeTypes';
import { BUILTIN_PLANS, TempoPlan } from '@/data/models/TempoPlan';
import { useCoachStore } from '@/store/coachStore';
import { useSessionStore } from '@/store/sessionStore';
import { useTunerStore } from '@/store/tunerStore';
import { useSubscription } from '@/subscription/SubscriptionProvider';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';
import { BeatIndicator } from '@/ui/components/BeatIndicator';
import { FeatureGateOverlay } from '@/ui/components/FeatureGateOverlay';
import type { CoachStackParamList } from '@/navigation/NavigationTypes';
import type { StackNavigationProp } from '@react-navigation/stack';

const coachClickSynth = new ClickSynthesiser();

type CoachNavProp = StackNavigationProp<CoachStackParamList, 'CoachHome'>;

export function CoachScreen() {
  const navigation = useNavigation<CoachNavProp>();

  const { selectedPlan, phase, planState, selectPlan, startSession, submitStepMetric, forceAdvance, endSession } =
    useCoachStore();
  const { activeProfileId, startSession: startSess, appendStepMetric, endSession: endSess } = useSessionStore();
  const { isAllowed } = useSubscription();

  const planEngineRef = useRef<TempoPlanEngine | null>(null);
  const metroEngineRef = useRef<MetronomeEngine | null>(null);
  const stepStartRef = useRef<number>(0);
  const [lastBeat, setLastBeat] = useState<BeatEvent | null>(null);
  const [stepElapsed, setStepElapsed] = useState(0);

  useEffect(() => {
    coachClickSynth.load().catch(() => {});
  }, []);

  // Step timer
  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => {
      setStepElapsed(Math.floor((Date.now() - stepStartRef.current) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [phase]);

  const handleBeat = useCallback((e: BeatEvent) => setLastBeat(e), []);

  const startCoachSession = useCallback(() => {
    const engine = startSession();
    planEngineRef.current = engine;

    const currentStep = engine.getCurrentStep();
    if (!currentStep) return;

    startSess(activeProfileId, selectedPlan);
    stepStartRef.current = Date.now();
    setStepElapsed(0);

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
    const metro = metroEngineRef.current;
    if (!planEngine || !metro) return;

    metro.stop();
    const duration = (Date.now() - stepStartRef.current) / 1000;
    const metric = {
      bpm: planEngine.getCurrentStep()?.bpm ?? selectedPlan.startBpm,
      durationSeconds: duration,
      timingAccuracy: 0.85, // TODO: wire TimingEngine
      passed: true,
      startedAt: stepStartRef.current,
    };

    appendStepMetric(metric);
    submitStepMetric(planEngine, metric);

    const state = planEngine.getState();
    if (!state.isComplete) {
      const nextStep = planEngine.getCurrentStep();
      if (nextStep) {
        metro.updateConfig({ bpm: nextStep.bpm } as any);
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
    planEngineRef.current = null;
    endSess().catch(() => {});
    endSession();
  }, [endSess, endSession]);

  const currentStep = planEngineRef.current?.getCurrentStep();
  const stepTarget = currentStep?.bpm ?? selectedPlan.startBpm;
  const totalSteps = TempoPlanEngine.totalSteps(selectedPlan);

  const canUseAccuracyPlans = isAllowed('ACCURACY_BASED_ADVANCEMENT');
  const canUseCustomPlans = isAllowed('CUSTOM_TEMPO_PLANS');

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.screenTitle}>COACH</Text>
          <TouchableOpacity onPress={() => navigation.navigate('SessionHistory')}>
            <Text style={styles.historyLink}>HISTORY</Text>
          </TouchableOpacity>
        </View>

        {phase === 'idle' && (
          <>
            {/* Plan selector */}
            <Text style={styles.sectionLabel}>SELECT PLAN</Text>
            <FlatList
              data={BUILTIN_PLANS}
              keyExtractor={(p) => p.id}
              style={styles.planList}
              renderItem={({ item }) => {
                const isAccuracy = item.rule.type === 'accuracy';
                const locked = isAccuracy && !canUseAccuracyPlans;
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
                    {item.description ? (
                      <Text style={styles.planDesc}>{item.description}</Text>
                    ) : null}
                    <Text style={styles.planMeta}>
                      {item.startBpm} → {item.targetBpm} BPM · {TempoPlanEngine.totalSteps(item)} steps
                    </Text>
                    {locked && (
                      <Text style={styles.lockedLabel}>PRO</Text>
                    )}
                  </TouchableOpacity>
                );
              }}
            />
            <TouchableOpacity
              style={styles.startButton}
              onPress={startCoachSession}
            >
              <Text style={styles.startButtonText}>START SESSION</Text>
            </TouchableOpacity>
          </>
        )}

        {(phase === 'running' || phase === 'stepComplete') && (
          <View style={styles.session}>
            <BeatIndicator lastBeat={lastBeat} isPlaying />

            <View style={styles.stepInfo}>
              <Text style={styles.stepBpm}>{stepTarget}</Text>
              <Text style={styles.stepBpmLabel}>BPM</Text>
              <Text style={styles.stepProgress}>
                STEP {(planState?.currentStepIndex ?? 0) + 1} / {totalSteps}
              </Text>
              <Text style={styles.stepElapsed}>{stepElapsed}s</Text>
            </View>

            <TouchableOpacity style={styles.advanceButton} onPress={completeStep}>
              <Text style={styles.advanceText}>NEXT STEP</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.stopButton} onPress={stopSession}>
              <Text style={styles.stopText}>END SESSION</Text>
            </TouchableOpacity>
          </View>
        )}

        {phase === 'sessionComplete' && (
          <View style={styles.complete}>
            <Text style={styles.completeTitle}>SESSION COMPLETE</Text>
            <Text style={styles.completeSub}>
              Best BPM: {planEngineRef.current?.bestAchievedBpm() ?? selectedPlan.targetBpm}
            </Text>
            <TouchableOpacity
              style={styles.startButton}
              onPress={() => { endSession(); }}
            >
              <Text style={styles.startButtonText}>DONE</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  container: { flex: 1, padding: SPACING.lg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  screenTitle: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, letterSpacing: 3 },
  historyLink: { ...TYPOGRAPHY.label, color: COLORS.accent, letterSpacing: 2, fontSize: 11 },
  sectionLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.sm },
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
  planName: { ...TYPOGRAPHY.body, color: COLORS.textPrimary, fontWeight: '600' },
  planDesc: { ...TYPOGRAPHY.bodySmall, color: COLORS.textSecondary, marginTop: 2 },
  planMeta: { ...TYPOGRAPHY.caption, color: COLORS.textDisabled, marginTop: SPACING.xs },
  lockedLabel: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    ...TYPOGRAPHY.label,
    color: COLORS.tierPro,
    fontSize: 10,
  },
  startButton: {
    backgroundColor: COLORS.accentSubtle,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  startButtonText: { ...TYPOGRAPHY.label, color: COLORS.accent, letterSpacing: 3, fontSize: 14 },
  session: { flex: 1, alignItems: 'center', justifyContent: 'space-around' },
  stepInfo: { alignItems: 'center' },
  stepBpm: { ...TYPOGRAPHY.bpmLarge, color: COLORS.textPrimary },
  stepBpmLabel: { ...TYPOGRAPHY.bpmLabel, color: COLORS.textSecondary },
  stepProgress: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginTop: SPACING.sm },
  stepElapsed: { ...TYPOGRAPHY.body, color: COLORS.textDisabled, marginTop: SPACING.xs },
  advanceButton: {
    width: '100%',
    backgroundColor: COLORS.accentSubtle,
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: RADII.md,
    paddingVertical: SPACING.md,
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
    marginTop: SPACING.sm,
  },
  stopText: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, letterSpacing: 2 },
  complete: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.lg },
  completeTitle: { ...TYPOGRAPHY.bpmLarge, color: COLORS.accent, fontSize: 36 },
  completeSub: { ...TYPOGRAPHY.body, color: COLORS.textSecondary },
});
