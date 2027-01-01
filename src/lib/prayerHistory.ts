import { supabase } from './supabase';

export type UpdateKind = 'progress' | 'answered' | 'setback' | 'note';
export type UpdateVisibility = 'public' | 'private';
export type PrayerStatus = 'active' | 'progress' | 'answered' | 'setback';
export type PrayerFilter = 'all' | 'ongoing' | 'answered';

export type Reflection = {
  id: string;
  content: string;
  createdAt: string;
};

export type PrayerUpdate = {
  id: string;
  kind: UpdateKind;
  note: string;
  visibility: UpdateVisibility;
  createdAt: string;
};

export type MyPrayer = {
  id: string;
  text: string;
  createdAt: string;
  status: PrayerStatus;
  prayedCount: number;
  reflections: Reflection[];
  updates: PrayerUpdate[];
  groupName: string | null;
};

export type PrayerStats = {
  offered: number;
  offeredThisWeek: number;
  shared: number;
  answered: number;
  prayersReceived: number;
  notesSent: number;
  notesReceived: number;
};

export const PRAYER_PAGE_SIZE = 20;

export function fetchOfferedPrayerHistory(userId: string) {
  return supabase.from('prayer_interactions')
    .select('prayer_id, created_at')
    .eq('user_id', userId)
    .eq('action', 'prayed')
    .order('created_at', { ascending: false })
    .limit(5000);
}

export async function fetchPrayerStats(userId: string): Promise<PrayerStats> {
  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - 6);
  // Exact counts stay independent of the currently loaded history page.
  // "Offered" uses the same definition as the Me page: each saved prayed action.
  const results = await Promise.all([
    supabase.from('prayer_interactions').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).eq('action', 'prayed'),
    supabase.from('prayer_interactions').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).eq('action', 'prayed').gte('created_at', weekStart.toISOString()),
    supabase.from('prayers').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('prayers').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).eq('status', 'answered'),
    supabase.from('prayer_interactions').select('id, prayers!inner(user_id)', { count: 'exact', head: true })
      .eq('prayers.user_id', userId).eq('action', 'prayed'),
    supabase.from('reflections').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('reflections').select('id, prayers!inner(user_id)', { count: 'exact', head: true })
      .eq('prayers.user_id', userId),
  ]);
  for (const result of results) {
    if (result.error) throw result.error;
  }
  const [offered, offeredThisWeek, shared, answered, prayersReceived, notesSent, notesReceived] =
    results.map(result => result.count ?? 0);
  return { offered, offeredThisWeek, shared, answered, prayersReceived, notesSent, notesReceived };
}

export async function fetchPrayerHistory({
  userId,
  search = '',
  filter = 'all',
  oldestFirst = false,
  offset = 0,
}: {
  userId: string;
  search?: string;
  filter?: PrayerFilter;
  oldestFirst?: boolean;
  offset?: number;
}): Promise<{ prayers: MyPrayer[]; total: number }> {
  let query = supabase.from('prayers').select(
    'id, body, created_at, status, groups(name), prayer_interactions(count), reflections(id, content, created_at), prayer_updates(id, kind, note, visibility, created_at)',
    { count: 'exact' },
  ).eq('user_id', userId).eq('prayer_interactions.action', 'prayed');
  if (search.trim()) {
    // A literal search: percent and underscore in a prayer aren't wildcards.
    const literal = search.trim().replace(/[\\%_]/g, '\\$&');
    query = query.ilike('body', `%${literal}%`);
  }
  if (filter === 'ongoing') query = query.or('status.neq.answered,status.is.null');
  if (filter === 'answered') query = query.eq('status', 'answered');
  const { data, count, error } = await query
    .order('created_at', { ascending: oldestFirst })
    .order('id', { ascending: oldestFirst })
    .range(offset, offset + PRAYER_PAGE_SIZE - 1);
  if (error) throw error;
  const prayers: MyPrayer[] = (data ?? []).map(p => {
    const group = p.groups as unknown as { name: string } | { name: string }[] | null;
    return {
    id: p.id as string,
    text: (p.body as string) ?? '',
    createdAt: p.created_at as string,
    status: (p.status as PrayerStatus) ?? 'active',
    groupName: (Array.isArray(group) ? group[0]?.name : group?.name) ?? null,
    prayedCount: (p.prayer_interactions as { count: number }[] | null)?.[0]?.count ?? 0,
    reflections: ((p.reflections ?? []) as { id: string; content: string; created_at: string }[])
      .map(r => ({ id: r.id, content: r.content, createdAt: r.created_at }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    updates: ((p.prayer_updates ?? []) as {
      id: string; kind: UpdateKind; note: string; visibility: UpdateVisibility; created_at: string;
    }[]).map(u => ({ id: u.id, kind: u.kind, note: u.note, visibility: u.visibility, createdAt: u.created_at }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  });
  return { prayers, total: count ?? 0 };
}

/* -------------------- Taking something back -------------------- */
// What you wrote is yours to take away again, one piece at a time and without deleting your whole account. The database lets
// you delete only what is your own, and says which row went, so nothing is called deleted that is still there.

async function deleteOwn(table: 'prayers' | 'reflections', id: string): Promise<boolean> {
  const { data, error } = await supabase.from(table).delete().eq('id', id).select('id');
  return !error && (data?.length ?? 0) > 0;
}
/** Deletes a prayer of yours for everyone, with the candles, notes and updates on it. False when that did not work. */
export const deletePrayer = (id: string): Promise<boolean> => deleteOwn('prayers', id);
/** Takes back a note of encouragement that you sent. False when that did not work. */
export const deleteNote = (id: string): Promise<boolean> => deleteOwn('reflections', id);

/* -------------------- The care you've given -------------------- */
// Every prayer you have lit a candle for or sent a note of encouragement to, most recent first.

export type GivenPrayer = {
  id: string;
  text: string;
  category: string;
  status: PrayerStatus;
  groupName: string | null;
  /** The last time you prayed for it or wrote to it. */
  lastAt: string;
  /** How many times you have prayed for it. */
  times: number;
  /** The notes of encouragement you sent, newest first. */
  notes: Reflection[];
};

/** One prayer you gave to, before its words are fetched. */
export type GivenEntry = { id: string; lastAt: string; times: number; notes: Reflection[] };

export const GIVEN_PAGE_SIZE = 20;

/** The whole list of what you have given (ids, dates, your notes), newest first. The prayers' words come a page at a time. */
export async function fetchGivenIndex(userId: string): Promise<GivenEntry[]> {
  const [prayed, notes] = await Promise.all([
    fetchOfferedPrayerHistory(userId),
    supabase.from('reflections')
      .select('id, prayer_id, content, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(2000),
  ]);
  if (prayed.error) throw prayed.error;
  if (notes.error) throw notes.error;
  const byId = new Map<string, GivenEntry>();
  const entry = (id: string, at: string) => {
    let e = byId.get(id);
    if (!e) {
      e = { id, lastAt: at, times: 0, notes: [] };
      byId.set(id, e);
    } else if (at > e.lastAt) e.lastAt = at;
    return e;
  };
  for (const row of prayed.data ?? []) entry(row.prayer_id as string, row.created_at as string).times += 1;
  for (const row of notes.data ?? []) {
    entry(row.prayer_id as string, row.created_at as string).notes.push({
      id: row.id as string, content: (row.content as string) ?? '', createdAt: row.created_at as string,
    });
  }
  return [...byId.values()].sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

/** The words of one page of those prayers. Ones that are gone (deleted, taken down, a group you left) are left out. */
export async function fetchGivenPage(entries: GivenEntry[]): Promise<GivenPrayer[]> {
  if (entries.length === 0) return [];
  const { data, error } = await supabase.from('prayers')
    .select('id, body, category, status, groups(name)')
    .in('id', entries.map(e => e.id))
    .eq('approved', 'y');
  if (error) throw error;
  const rows = new Map((data ?? []).map(row => [row.id as string, row]));
  const out: GivenPrayer[] = [];
  for (const e of entries) {
    const row = rows.get(e.id);
    if (!row) continue;
    const group = row.groups as unknown as { name: string } | { name: string }[] | null;
    out.push({
      ...e,
      text: (row.body as string | null) ?? '',
      category: (row.category as string | null) ?? 'Other',
      status: (row.status as PrayerStatus | null) ?? 'active',
      groupName: (Array.isArray(group) ? group[0]?.name : group?.name) ?? null,
    });
  }
  return out;
}
