/**
 * ProfileScreen.tsx
 * Instrument profile selection and subscription tier display.
 */

import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';

import { INSTRUMENT_PROFILES } from '@/profiles/InstrumentProfile';
import { useTunerStore } from '@/store/tunerStore';
import { useSubscription } from '@/subscription/SubscriptionProvider';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';

export function ProfileScreen() {
  const { activeProfileId, setActiveProfileId } = useTunerStore();
  const { tier } = useSubscription();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.screenTitle}>PROFILE</Text>
          {/* Tier badge */}
          <View style={[styles.tierBadge, tier === 'PRO' && styles.tierBadgePro, tier === 'TRIAL' && styles.tierBadgeTrial]}>
            <Text style={[styles.tierText, tier === 'PRO' && styles.tierTextPro]}>
              {tier}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>INSTRUMENT</Text>

        <FlatList
          data={INSTRUMENT_PROFILES}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.profileCard,
                activeProfileId === item.id && styles.profileCardActive,
              ]}
              onPress={() => setActiveProfileId(item.id)}
            >
              <Text style={styles.profileName}>{item.displayName}</Text>
              <View style={styles.capRow}>
                {item.capabilities.pitchEnabled && (
                  <View style={styles.cap}>
                    <Text style={styles.capText}>PITCH</Text>
                  </View>
                )}
                {item.capabilities.timingEnabled && (
                  <View style={styles.cap}>
                    <Text style={styles.capText}>TIMING</Text>
                  </View>
                )}
                {item.capabilities.onsetDetection && (
                  <View style={styles.cap}>
                    <Text style={styles.capText}>ONSET</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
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
  tierBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.tierFree,
    backgroundColor: COLORS.surface,
  },
  tierBadgeTrial: { borderColor: COLORS.tierTrial },
  tierBadgePro: { borderColor: COLORS.tierPro, backgroundColor: '#1a1500' },
  tierText: { ...TYPOGRAPHY.label, color: COLORS.tierFree, fontSize: 10 },
  tierTextPro: { color: COLORS.tierPro },
  sectionLabel: { ...TYPOGRAPHY.label, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileCardActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentSubtle },
  profileName: { ...TYPOGRAPHY.body, color: COLORS.textPrimary, fontWeight: '600' },
  capRow: { flexDirection: 'row', gap: SPACING.xs, marginTop: SPACING.xs },
  cap: {
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADII.sm,
  },
  capText: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary, fontSize: 9, letterSpacing: 1 },
});
