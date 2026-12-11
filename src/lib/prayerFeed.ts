import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from './supabase';

export type PrayerRequest = {
  id: string;
  category: string;
  prayedCount: number;
  text: string;
};

type PrayerFeedCursor = {
  start: string;
  after?: string;
  wrapped: boolean;
};

const PAGE_SIZE = 10;

export function startPrayerFeed(): PrayerFeedCursor {
  // Prayer IDs are randomly generated UUIDs. Starting at a random point in the
  // ID index lets every eligible request surface, regardless of its age.
  const hex = Array.from({ length: 4 }, () =>
    Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, '0'),
  ).join('');
  const start = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return { start, wrapped: false };
}

async function fetchRange(cursor: PrayerFeedCursor, userId: string | undefined, limit: number, signal: AbortSignal) {
  let query = supabase
    .from('prayers')
    .select('id, body, category, prayer_interactions(count), prayed_by_me:prayer_interactions()')
    .eq('approved', 'y')
    .is('group_id', null)
    .or('status.neq.answered,status.is.null')
    .eq('prayer_interactions.action', 'prayed')
    .order('id')
    .limit(limit)
    .abortSignal(signal);

  if (userId) {
    query = query.neq('user_id', userId)
      .eq('prayed_by_me.user_id', userId)
      .eq('prayed_by_me.action', 'prayed')
      .is('prayed_by_me', null);
  }
  if (cursor.wrapped) query = query.lt('id', cursor.start);
  if (cursor.after) query = query.gt('id', cursor.after);
  else if (!cursor.wrapped) query = query.gte('id', cursor.start);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchPrayerFeedPage(
  cursor: PrayerFeedCursor,
  userId: string | undefined,
  signal: AbortSignal,
): Promise<{ requests: PrayerRequest[]; next: PrayerFeedCursor | null }> {
  let range = cursor;
  const rows = await fetchRange(range, userId, PAGE_SIZE, signal);
  if (!range.wrapped && rows.length < PAGE_SIZE) {
    range = { start: cursor.start, wrapped: true };
    rows.push(...await fetchRange(range, userId, PAGE_SIZE - rows.length, signal));
  }

  const requests: PrayerRequest[] = rows.map(row => ({
    id: row.id as string,
    text: (row.body as string | null) ?? '',
    category: (row.category as string | null) ?? 'Other',
    prayedCount: (row.prayer_interactions as { count: number }[] | null)?.[0]?.count ?? 0,
  }));
  const next = requests.length === PAGE_SIZE ? { ...range, after: requests[requests.length - 1].id } : null;
  // Keep the cursor in index order, but shuffle the displayed batch.
  for (let index = requests.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [requests[index], requests[other]] = [requests[other], requests[index]];
  }
  return { requests, next };
}

/* -------------------- Vigil history -------------------- */
// Prayers you've already seen in the vigil, so you can walk back to them later:
// the ones you swiped past live on this device, the ones you prayed for come from the server.

const HISTORY_LIMIT = 60;
const SEEN_LIMIT = 200;
type SeenEntry = { id: string; at: number };
const seenKey = (userId: string) => `vigil_seen_v1:${userId}`;

async function loadSeen(userId: string): Promise<SeenEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(seenKey(userId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(e => e && typeof e.id === 'string' && typeof e.at === 'number') : [];
  } catch {
    return [];
  }
}

let seenWrite: Promise<void> = Promise.resolve();

/** Remember that this prayer was shown in the vigil (newest first, capped). */
export function recordSeenPrayer(userId: string, prayerId: string) {
  seenWrite = seenWrite.then(async () => {
    const seen = await loadSeen(userId);
    const next = [{ id: prayerId, at: Date.now() }, ...seen.filter(e => e.id !== prayerId)].slice(0, SEEN_LIMIT);
    await AsyncStorage.setItem(seenKey(userId), JSON.stringify(next));
  }).catch(() => {});
}

/** Prayers you've prayed for or swiped past, most recent first. */
export async function fetchVigilHistory(
  userId: string,
  signal: AbortSignal,
): Promise<{ requests: PrayerRequest[]; prayedIds: Set<string> }> {
  const [seen, prayedRes] = await Promise.all([
    loadSeen(userId),
    supabase.from('prayer_interactions')
      .select('prayer_id, created_at')
      .eq('user_id', userId)
      .eq('action', 'prayed')
      .order('created_at', { ascending: false })
      .limit(HISTORY_LIMIT)
      .abortSignal(signal),
  ]);
  if (prayedRes.error) throw new Error(prayedRes.error.message);

  const prayedIds = new Set<string>();
  const latest = new Map<string, number>();
  for (const row of prayedRes.data ?? []) {
    const id = row.prayer_id as string;
    prayedIds.add(id);
    const at = Date.parse(row.created_at as string) || 0;
    if (at > (latest.get(id) ?? -1)) latest.set(id, at);
  }
  for (const e of seen) if (e.at > (latest.get(e.id) ?? -1)) latest.set(e.id, e.at);

  const ids = [...latest.entries()].sort((a, b) => b[1] - a[1]).slice(0, HISTORY_LIMIT).map(([id]) => id);
  if (ids.length === 0) return { requests: [], prayedIds };

  const { data, error } = await supabase
    .from('prayers')
    .select('id, body, category, prayer_interactions(count)')
    .in('id', ids)
    .eq('approved', 'y')
    .is('group_id', null)
    .eq('prayer_interactions.action', 'prayed')
    .neq('user_id', userId)
    .abortSignal(signal);
  if (error) throw new Error(error.message);

  const byId = new Map((data ?? []).map(row => [row.id as string, row]));
  const requests: PrayerRequest[] = [];
  for (const id of ids) {
    const row = byId.get(id);
    if (!row) continue; // deleted, unapproved, or a group prayer
    requests.push({
      id,
      text: (row.body as string | null) ?? '',
      category: (row.category as string | null) ?? 'Other',
      prayedCount: (row.prayer_interactions as { count: number }[] | null)?.[0]?.count ?? 0,
    });
  }
  return { requests, prayedIds };
}
