/**
 * SubscriptionState.ts
 *
 * Local snapshot of the user's subscription tier.
 *
 * ⚠️  MONETIZATION HOOK: When Stripe / RevenueCat / StoreKit is integrated,
 *     this record is written after successful purchase validation.
 *     The app NEVER trusts this value for server-side access control —
 *     it's only used for UI gating.
 */

import { z } from 'zod';

export type Tier = 'FREE' | 'TRIAL' | 'PRO';

export const TIER_ORDER: Record<Tier, number> = {
  FREE: 0,
  TRIAL: 1,
  PRO: 2,
};

export const SubscriptionRecordSchema = z.object({
  tier: z.enum(['FREE', 'TRIAL', 'PRO']),

  /**
   * Unix timestamp when the current tier expires.
   * null for FREE (doesn't expire) or non-expiring PRO lifetime.
   */
  expiresAt: z.number().nullable(),

  /**
   * Opaque receipt token from the payment provider.
   * Stored but not used until payment integration is active.
   */
  receiptToken: z.string().nullable(),

  /** Timestamp when this record was last refreshed from the server */
  lastValidatedAt: z.number().nullable(),
});

export type SubscriptionRecord = z.infer<typeof SubscriptionRecordSchema>;

export const FREE_SUBSCRIPTION: SubscriptionRecord = {
  tier: 'FREE',
  expiresAt: null,
  receiptToken: null,
  lastValidatedAt: null,
};

export function isTierAtLeast(current: Tier, required: Tier): boolean {
  return TIER_ORDER[current] >= TIER_ORDER[required];
}
