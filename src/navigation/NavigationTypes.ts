/**
 * NavigationTypes.ts
 * Typed route params for end-to-end navigation type safety.
 */

import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { StackScreenProps } from '@react-navigation/stack';
import type { CompositeScreenProps } from '@react-navigation/native';

// ─── Root ────────────────────────────────────────────────────────────────────

export type RootParamList = {
  MainTabs: undefined;
  Subscription: undefined;
};

// ─── Main bottom tabs ────────────────────────────────────────────────────────

export type MainTabParamList = {
  Metronome: undefined;
  Tuner: undefined;
  Coach: undefined;
  Profile: undefined;
};

// ─── Coach stack ─────────────────────────────────────────────────────────────

export type CoachStackParamList = {
  CoachHome: undefined;
  SessionHistory: undefined;
  SessionDetail: { sessionId: string };
};

// ─── Screen prop helpers ──────────────────────────────────────────────────────

export type MetronomeScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Metronome'>,
  BottomTabScreenProps<MainTabParamList>
>;

export type TunerScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Tuner'>,
  BottomTabScreenProps<MainTabParamList>
>;

export type CoachScreenProps = StackScreenProps<CoachStackParamList, 'CoachHome'>;
export type SessionHistoryScreenProps = StackScreenProps<CoachStackParamList, 'SessionHistory'>;
export type SessionDetailScreenProps = StackScreenProps<CoachStackParamList, 'SessionDetail'>;
