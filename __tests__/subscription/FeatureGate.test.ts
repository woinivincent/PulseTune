/**
 * FeatureGate.test.ts
 * Table-driven tests for every FeatureKey × Tier combination.
 */

import {
  isFeatureAllowed,
  featuresForTier,
  lockedFeatures,
  historyLimit,
  FEATURE_MATRIX,
  FeatureKey,
} from '../../src/subscription/FeatureGate';
import { Tier } from '../../src/subscription/SubscriptionState';

const ALL_TIERS: Tier[] = ['FREE', 'TRIAL', 'PRO'];
const ALL_FEATURES = Object.keys(FEATURE_MATRIX) as FeatureKey[];

describe('isFeatureAllowed', () => {
  it('PRO tier can access all features', () => {
    ALL_FEATURES.forEach((key) => {
      expect(isFeatureAllowed('PRO', key)).toBe(true);
    });
  });

  it('FREE tier cannot access PRO-only features', () => {
    const proFeatures = ALL_FEATURES.filter((k) => FEATURE_MATRIX[k] === 'PRO');
    proFeatures.forEach((key) => {
      expect(isFeatureAllowed('FREE', key)).toBe(false);
    });
  });

  it('TRIAL tier cannot access PRO-only features', () => {
    const proFeatures = ALL_FEATURES.filter((k) => FEATURE_MATRIX[k] === 'PRO');
    proFeatures.forEach((key) => {
      expect(isFeatureAllowed('TRIAL', key)).toBe(false);
    });
  });

  it('TRIAL tier can access TRIAL features', () => {
    const trialFeatures = ALL_FEATURES.filter((k) => FEATURE_MATRIX[k] === 'TRIAL');
    trialFeatures.forEach((key) => {
      expect(isFeatureAllowed('TRIAL', key)).toBe(true);
    });
  });

  it('FREE tier can access FREE features', () => {
    const freeFeatures = ALL_FEATURES.filter((k) => FEATURE_MATRIX[k] === 'FREE');
    freeFeatures.forEach((key) => {
      expect(isFeatureAllowed('FREE', key)).toBe(true);
    });
  });

  // Specific key checks
  it('accuracy-based advancement requires PRO', () => {
    expect(isFeatureAllowed('FREE', 'ACCURACY_BASED_ADVANCEMENT')).toBe(false);
    expect(isFeatureAllowed('TRIAL', 'ACCURACY_BASED_ADVANCEMENT')).toBe(false);
    expect(isFeatureAllowed('PRO', 'ACCURACY_BASED_ADVANCEMENT')).toBe(true);
  });

  it('drop mode requires TRIAL or above', () => {
    expect(isFeatureAllowed('FREE', 'DROP_MODE')).toBe(false);
    expect(isFeatureAllowed('TRIAL', 'DROP_MODE')).toBe(true);
    expect(isFeatureAllowed('PRO', 'DROP_MODE')).toBe(true);
  });
});

describe('featuresForTier', () => {
  it('PRO has the most features', () => {
    expect(featuresForTier('PRO').length).toBeGreaterThan(featuresForTier('TRIAL').length);
    expect(featuresForTier('TRIAL').length).toBeGreaterThan(featuresForTier('FREE').length);
  });

  it('PRO features are a superset of TRIAL features', () => {
    const trialFeats = new Set(featuresForTier('TRIAL'));
    featuresForTier('TRIAL').forEach((f) => {
      expect(featuresForTier('PRO')).toContain(f);
    });
  });
});

describe('lockedFeatures', () => {
  it('PRO has no locked features', () => {
    expect(lockedFeatures('PRO')).toHaveLength(0);
  });

  it('FREE has the most locked features', () => {
    expect(lockedFeatures('FREE').length).toBeGreaterThan(lockedFeatures('TRIAL').length);
  });

  it('locked + allowed = all features', () => {
    ALL_TIERS.forEach((tier) => {
      const allowed = new Set(featuresForTier(tier));
      const locked = new Set(lockedFeatures(tier));
      expect(allowed.size + locked.size).toBe(ALL_FEATURES.length);
      // No overlap
      allowed.forEach((f) => expect(locked.has(f)).toBe(false));
    });
  });
});

describe('historyLimit', () => {
  it('FREE users are limited to 3 sessions', () => {
    expect(historyLimit('FREE')).toBe(3);
  });

  it('PRO users have no limit (null)', () => {
    expect(historyLimit('PRO')).toBeNull();
  });
});
