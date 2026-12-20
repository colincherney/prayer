// The quests the app's AI adds to the built-in ones (table public.quest_additions, written once a day by the Edge
// Function supabase/functions/generate-quests, up to 30 a day).
// Here: the rules for the copy the phone keeps, and for keeping the day's quests the same all day even when new ones
// arrive. The fetching and saving is in src/lib/quests.ts.
// No imports: the tests load this file on its own.

export type AddedCategory = 'prayer' | 'scripture' | 'service' | 'daily';
const CATEGORIES: readonly string[] = ['prayer', 'scripture', 'service', 'daily'];

/** One added quest, as the table gives it. `n` is its number (the app knows it as "g:<n>"); `live_on` is the first day it may be handed out. */
export type AddedQuest = { n: number; category: AddedCategory; text: string; live_on: string };

/**
 * What the phone keeps: the newest added quests, the day they were last fetched, and the numbers of quests that have
 * since been switched off (so a quest already handed out today can be taken back).
 */
export type AddedStore = { day: string; list: AddedQuest[]; off: number[] };

/** Where it is kept. */
export const ADDED_KEY = 'quests.added.v1';
/** The phone keeps the newest thousand: about a month of them, in about 100 KB. Older ones leave the rotation. */
export const ADDED_MAX = 1000;
/** How many switched-off numbers are remembered. */
const OFF_MAX = 300;

export const NO_ADDED: AddedStore = { day: '', list: [], off: [] };

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 1e9;

/** Whether something read from the table or from the phone really is an added quest. */
export function isAdded(v: unknown): v is AddedQuest {
  if (!v || typeof v !== 'object') return false;
  const q = v as Record<string, unknown>;
  return (
    isNumber(q.n) &&
    typeof q.category === 'string' &&
    CATEGORIES.includes(q.category) &&
    typeof q.text === 'string' &&
    q.text.length >= 12 &&
    q.text.length <= 120 &&
    isDay(q.live_on)
  );
}

/** The phone's copy, from what was saved. Anything that is not what it should be is left out. */
export function readAdded(raw: string | null | undefined): AddedStore {
  if (!raw) return NO_ADDED;
  try {
    const saved = JSON.parse(raw) as Partial<AddedStore> | null;
    if (!saved || typeof saved !== 'object') return NO_ADDED;
    const off = Array.isArray(saved.off) ? saved.off.filter(isNumber) : [];
    return tidy(Array.isArray(saved.list) ? saved.list : [], off, isDay(saved.day) ? saved.day : '');
  } catch {
    return NO_ADDED;
  }
}

function tidy(list: unknown[], off: number[], day: string): AddedStore {
  const gone = new Set(off);
  const byNumber = new Map<number, AddedQuest>();
  for (const q of list) {
    if (isAdded(q) && !gone.has(q.n)) byNumber.set(q.n, { n: q.n, category: q.category, text: q.text, live_on: q.live_on });
  }
  const sorted = [...byNumber.values()].sort((a, b) => a.n - b.n);
  return { day, list: sorted.slice(-ADDED_MAX), off: [...gone].sort((a, b) => a - b).slice(-OFF_MAX) };
}

/** The phone's copy after a fetch: what it had, plus the new rows, less anything switched off, newest thousand kept. */
export function mergeAdded(store: AddedStore, fresh: readonly unknown[], offNow: readonly unknown[], day: string): AddedStore {
  return tidy([...store.list, ...fresh], [...store.off, ...offNow.filter(isNumber)], day);
}

/** The highest number the phone has, or 0: the next fetch asks only for quests after it. */
export function topOf(store: AddedStore): number {
  return store.list.length ? store.list[store.list.length - 1].n : 0;
}

/** The added quests that may be handed out on `day` (a local date, YYYY-MM-DD). */
export function dueOn(store: AddedStore, day: string): AddedQuest[] {
  return store.list.filter(q => q.live_on <= day);
}

// ---------------------------------------------------------------------------------------------------------------------
// the day's quests stay the same all day

/** A quest as it was handed out. */
export type KeptQuest = { id: string; category: AddedCategory; tier: 'n' | 'A' | 'S'; text: string; reading?: readonly string[] };
/** The quests handed out today, by slot and by how many times that slot has been swapped. */
export type KeptPicks = Record<string, KeptQuest>;
/** `who` is the account they were handed to: someone else signing in on the same day gets quests of their own. */
export type KeptDay = { day: string; who?: string; picks: KeptPicks };

export const PICKS_KEY = 'quests.picks.v1';
export const keptKey = (slot: string, swaps: number) => `${slot}|${swaps}`;

function isKept(v: unknown): v is KeptQuest {
  if (!v || typeof v !== 'object') return false;
  const q = v as Record<string, unknown>;
  return (
    typeof q.id === 'string' &&
    /^([psfl]:\d{1,3}|g:\d{1,9})$/.test(q.id) &&
    typeof q.category === 'string' &&
    CATEGORIES.includes(q.category) &&
    (q.tier === 'n' || q.tier === 'A' || q.tier === 'S') &&
    typeof q.text === 'string' &&
    q.text.length > 0 &&
    (q.reading === undefined || (Array.isArray(q.reading) && q.reading.every(r => typeof r === 'string')))
  );
}

/**
 * The quests already handed out on `day`, from what was saved. Another day's are dropped, and so is an added quest
 * that has since been switched off (its slot is then picked afresh). With `who` given, another account's are dropped
 * too.
 */
export function readKept(raw: string | null | undefined, day: string, off: readonly number[] = [], who?: string): KeptPicks {
  if (!raw) return {};
  try {
    const saved = JSON.parse(raw) as Partial<KeptDay> | null;
    if (!saved || typeof saved !== 'object' || saved.day !== day || !saved.picks || typeof saved.picks !== 'object') return {};
    if (who !== undefined && saved.who !== who) return {};
    const gone = new Set(off.map(n => `g:${n}`));
    const out: KeptPicks = {};
    for (const [key, q] of Object.entries(saved.picks)) {
      if (/^(prayer|scripture|service|daily|bonus)\|\d{1,2}$/.test(key) && isKept(q) && !gone.has(q.id)) out[key] = q;
    }
    return out;
  } catch {
    return {};
  }
}
