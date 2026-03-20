import { FREE_SUBSCRIPTION, SubscriptionRecord, SubscriptionRecordSchema } from '@/subscription/SubscriptionState';
import { getItem, setItem } from './StorageService';
import { STORAGE_KEYS } from './StorageKeys';

export async function loadSubscription(): Promise<SubscriptionRecord | null> {
  const raw = await getItem<unknown>(STORAGE_KEYS.SUBSCRIPTION);
  if (!raw) return null;
  const parsed = SubscriptionRecordSchema.safeParse(raw);
  return parsed.success ? parsed.data : FREE_SUBSCRIPTION;
}

export async function saveSubscription(record: SubscriptionRecord): Promise<void> {
  await setItem(STORAGE_KEYS.SUBSCRIPTION, record);
}
