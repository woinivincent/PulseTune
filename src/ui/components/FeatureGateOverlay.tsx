/**
 * FeatureGateOverlay.tsx
 *
 * Rendered in place of locked content.
 * compact=true renders an inline chip; compact=false renders a full overlay.
 *
 * ⚠️  MONETIZATION HOOK: onPress should navigate to SubscriptionScreen
 *     once the paywall screen is wired up.
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { FeatureKey, FEATURE_MATRIX } from '@/subscription/FeatureGate';
import { COLORS, TYPOGRAPHY, SPACING, RADII } from '@/ui/theme';

interface Props {
  featureKey: FeatureKey;
  compact?: boolean;
}

const TIER_LABELS = { FREE: 'FREE', TRIAL: 'TRIAL', PRO: 'PRO' } as const;

export function FeatureGateOverlay({ featureKey, compact = false }: Props) {
  const requiredTier = FEATURE_MATRIX[featureKey];

  if (compact) {
    return (
      <View style={styles.compact}>
        <Text style={styles.compactText}>
          Requires {TIER_LABELS[requiredTier]}
        </Text>
        <View style={styles.tierPill}>
          <Text style={styles.tierPillText}>{TIER_LABELS[requiredTier]}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Text style={styles.lockIcon}>🔒</Text>
        <Text style={styles.title}>{TIER_LABELS[requiredTier]} Feature</Text>
        <Text style={styles.sub}>Upgrade to unlock this feature.</Text>
        <TouchableOpacity style={styles.upgradeButton} onPress={() => {
          // TODO: navigate to SubscriptionScreen
        }}>
          <Text style={styles.upgradeText}>UPGRADE</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingVertical: SPACING.sm,
  },
  compactText: { ...TYPOGRAPHY.bodySmall, color: COLORS.textDisabled },
  tierPill: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    backgroundColor: '#1a1500',
    borderRadius: RADII.full,
    borderWidth: 1,
    borderColor: COLORS.tierPro,
  },
  tierPillText: { ...TYPOGRAPHY.caption, color: COLORS.tierPro, fontSize: 9, letterSpacing: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 10, 10, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  lockIcon: { fontSize: 32 },
  title: { ...TYPOGRAPHY.body, color: COLORS.textPrimary, fontWeight: '700' },
  sub: { ...TYPOGRAPHY.bodySmall, color: COLORS.textSecondary },
  upgradeButton: {
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    backgroundColor: '#1a1500',
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.tierPro,
  },
  upgradeText: { ...TYPOGRAPHY.label, color: COLORS.tierPro, letterSpacing: 2 },
});
