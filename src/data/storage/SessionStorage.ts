/**
 * SessionStorage.ts
 *
 * Persists sessions to AsyncStorage.
 *
 * ⚠️  DATA POLICY: Sessions are NEVER deleted.
 *     Visibility is controlled by the subscription tier in the UI layer.
 */

import { z } from 'zod';
import { Session, SessionSchema } from '../models/Session';
import { getItem, setItem } from './StorageService';
import { STORAGE_KEYS } from './StorageKeys';

const SessionHistorySchema = z.array(SessionSchema);

export async function loadSessions(): Promise<Session[]> {
  const raw = await getItem<unknown[]>(STORAGE_KEYS.SESSION_HISTORY);
  if (!raw) return [];
  const parsed = SessionHistorySchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

export async function saveSession(session: Session): Promise<void> {
  const existing = await loadSessions();
  const updated = existing.filter((s) => s.id !== session.id);
  updated.push(session);
  // Sort descending by startedAt so newest is first
  updated.sort((a, b) => b.startedAt - a.startedAt);
  await setItem(STORAGE_KEYS.SESSION_HISTORY, updated);
}

export async function updateSession(id: string, patch: Partial<Session>): Promise<void> {
  const sessions = await loadSessions();
  const updated = sessions.map((s) => (s.id === id ? { ...s, ...patch } : s));
  await setItem(STORAGE_KEYS.SESSION_HISTORY, updated);
}
