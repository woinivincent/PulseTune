/**
 * SessionHistoryScreen.tsx
 *
 * Shows past sessions. FREE users see the last 3; PRO users see all.
 * Data is NEVER removed — only the visible slice is restricted.
 */

import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';

import { useSessionStore } from '@/store/sessionStore';
import { useSubscription } from '@/subscription/SubscriptionProvider';
import { historyLimit } from '@/subscription/FeatureGate';
import { Session } from '@/data/models/Session';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';

export function SessionHistoryScreen() {
  const { history, loadHistory } = useSessionStore();
  const { tier } = useSubscription();

  useEffect(() => { loadHistory(); }, []);

  const limit = historyLimit(tier);
  const visible = limit !== null ? history.slice(0, limit) : history;
  const hiddenCount = history.length - visible.length;

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={visible}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No sessions yet.</Text>}
        ListFooterComponent={
          hiddenCount > 0 ? (
            <View style={styles.gateCard}>
              <Text style={styles.gateTitle}>{hiddenCount} older sessions hidden</Text>
              <Text style={styles.gateSub}>Upgrade to PRO to view full history.</Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => <SessionCard session={item} />}
      />
    </SafeAreaView>
  );
}

function SessionCard({ session }: { session: Session }) {
  const date = new Date(session.startedAt);
  const dateStr = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timeStr = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  const summary = session.summary;
  const accuracy = summary ? Math.round(summary.timingAccuracy * 100) : null;
  const bestBpm = summary?.bestStableBpm;
  const duration = session.endedAt
    ? Math.round((session.endedAt - session.startedAt) / 1000)
    : null;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.planName}>{session.tempoPlanSnapshot.name}</Text>
        <Text style={styles.dateText}>{dateStr} {timeStr}</Text>
      </View>
      <View style={styles.statsRow}>
        <Stat label="BEST BPM" value={bestBpm?.toString() ?? '—'} />
        <Stat label="TIMING" value={accuracy !== null ? `${accuracy}%` : '—'} />
        <Stat
          label="STEPS"
          value={summary ? `${summary.passedSteps}/${summary.totalSteps}` : '—'}
        />
        <Stat label="DURATION" value={duration !== null ? `${duration}s` : '—'} />
      </View>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bg },
  list: { padding: SPACING.md },
  empty: { ...TYPOGRAPHY.body, color: COLORS.textDisabled, textAlign: 'center', marginTop: SPACING.xxl },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  planName: { ...TYPOGRAPHY.body, color: COLORS.textPrimary, fontWeight: '600' },
  dateText: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  stat: { alignItems: 'center' },
  statValue: { ...TYPOGRAPHY.body, color: COLORS.accent, fontWeight: '700' },
  statLabel: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, marginTop: 2 },
  gateCard: {
    borderWidth: 1,
    borderColor: COLORS.accentDim,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
    backgroundColor: COLORS.accentSubtle,
    alignItems: 'center',
  },
  gateTitle: { ...TYPOGRAPHY.body, color: COLORS.accent, fontWeight: '600' },
  gateSub: { ...TYPOGRAPHY.bodySmall, color: COLORS.textSecondary, marginTop: 4 },
});
