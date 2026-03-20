/**
 * SubscriptionProvider.tsx
 *
 * Loads the persisted subscription tier on mount and exposes it via context.
 *
 * ⚠️  MONETIZATION HOOK:
 *   - Replace the stub purchase/restore handlers with RevenueCat or
 *     expo-in-app-purchases calls.
 *   - After a successful purchase, call setRecord() with the validated receipt.
 *   - Server-side receipt validation should write to a backend — this client
 *     record is only for UI gating.
 */

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { FREE_SUBSCRIPTION, SubscriptionRecord, Tier } from './SubscriptionState';
import { FeatureKey, isFeatureAllowed } from './FeatureGate';
import { loadSubscription, saveSubscription } from '@/data/storage/SubscriptionStorage';

interface SubscriptionContextValue {
  tier: Tier;
  record: SubscriptionRecord;
  isAllowed: (feature: FeatureKey) => boolean;
  /** Stub — replace with real purchase flow */
  purchase: (productId: string) => Promise<void>;
  /** Stub — replace with real restore flow */
  restore: () => Promise<void>;
  isLoading: boolean;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const [record, setRecord] = useState<SubscriptionRecord>(FREE_SUBSCRIPTION);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSubscription()
      .then((stored) => {
        if (stored) setRecord(stored);
      })
      .catch(() => {
        // Silently fall back to FREE on storage error
      })
      .finally(() => setIsLoading(false));
  }, []);

  const isAllowed = useCallback(
    (feature: FeatureKey) => isFeatureAllowed(record.tier, feature),
    [record.tier],
  );

  // ⚠️  STUB — wire to RevenueCat / expo-in-app-purchases
  const purchase = useCallback(async (_productId: string): Promise<void> => {
    console.warn('[SubscriptionProvider] purchase() stub called — not implemented');
  }, []);

  // ⚠️  STUB — wire to payment provider's restore API
  const restore = useCallback(async (): Promise<void> => {
    console.warn('[SubscriptionProvider] restore() stub called — not implemented');
  }, []);

  const value: SubscriptionContextValue = {
    tier: record.tier,
    record,
    isAllowed,
    purchase,
    restore,
    isLoading,
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription(): SubscriptionContextValue {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error('useSubscription must be used within SubscriptionProvider');
  }
  return ctx;
}
