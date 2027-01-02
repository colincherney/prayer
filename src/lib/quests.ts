import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/lib/auth';
import {
  ADDED_KEY,
  ADDED_MAX,
  type AddedStore,
  dueOn,
  type KeptPicks,
  keptKey,
  mergeAdded,
  NO_ADDED,
  PICKS_KEY,
  readAdded,
  readKept,
  topOf,
} from '@/lib/questAdditionRules';
import { addedQuest, countIn, Quest, questAt, QuestCategory } from '@/lib/questPool';
import { saveToCloud } from '@/lib/cloudProgress';
import { isFresh, type Load, startLoad } from '@/lib/freshness';
import { supabase } from '@/lib/supabase';

// Daily quests from the guide, the week's journey, and the spiritual rhythm rings. Finished quests are saved through
// public.complete_quest(), which sets the XP and the daily limits; everything else here is picked on the phone.
//
// The quests come from two places: the ones built into the app (src/lib/questPool.ts) and the ones the app's AI adds,
// up to 30 a day (table public.quest_additions; the rules for the phone's copy are in src/lib/questAdditionRules.ts).
// The added ones are fetched once a day and kept on the phone, so quests still show with no connection. A quest that
// has been handed out today stays today's quest, whatever arrives later in the day.

export const CATEGORIES: QuestCategory[] = ['prayer', 'scripture', 'service', 'daily'];

export const CATEGORY_INFO: Record<QuestCategory, { ring: string; label: string; color: string; tint: string }> = {
  // Mid-tone colors so they read on both the light and the dark themes.
  prayer: { ring: 'Prayer', label: 'Prayer & worship', color: '#D9A441', tint: 'rgba(217,164,65,0.16)' },
  scripture: { ring: 'Scripture', label: 'Scripture & learning', color: '#4F9C7A', tint: 'rgba(79,156,122,0.16)' },
  service: { ring: 'Service', label: 'Love & service', color: '#D9735F', tint: 'rgba(217,115,95,0.16)' },
  daily: { ring: 'Daily faith', label: 'Faith & daily life', color: '#7C86D6', tint: 'rgba(124,134,214,0.16)' },
};

export const QUEST_XP = { n: 10, A: 30, S: 60 } as const;

/* ------------------------------ dates ------------------------------ */

const pad = (n: number) => String(n).padStart(2, '0');
/** The phone's local date as YYYY-MM-DD. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Monday of this week, local. */
function weekStart(d = new Date()): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  out.setDate(out.getDate() - ((out.getDay() + 6) % 7));
  return out;
}

/** ISO week id, e.g. "2026-W43". */
export function isoWeek(d = new Date()): string {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${pad(week)}`;
}

/* ------------------------------ picking ------------------------------ */

/** Small stable hash, so everyone gets their own quests and they stay the same all day. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export type DailyQuest = Quest & { slot: QuestCategory | 'bonus' };

/**
 * Today's four quests (one per category) and a bonus challenge. Asking the guide for "another path" bumps that slot's
 * reroll count, which picks a different quest from the same pool.
 * `added` are the AI's quests that are due (they join the regular pools; with none, the picks are exactly what they
 * were before there were any). `kept` are the quests already handed out today: a slot that has one keeps it.
 */
export function pickDaily(
  seed: string,
  day: string,
  rerolls: Partial<Record<QuestCategory | 'bonus', number>>,
  added: readonly Quest[] = [],
  kept: KeptPicks = {},
): DailyQuest[] {
  const regular = CATEGORIES.map(cat => {
    const swaps = rerolls[cat] ?? 0;
    const had = kept[keptKey(cat, swaps)];
    if (had) return { ...had, slot: cat };
    const extra = added.filter(q => q.category === cat && q.tier === 'n');
    // (the built-in ones first, then the added ones, as one long list)
    const own = countIn(cat, 'n');
    const at = hash(`${seed}|${day}|${cat}|${swaps}`) % (own + extra.length);
    const q = at < own ? questAt(cat, 'n', at) : extra[at - own];
    return { ...q, slot: cat };
  });
  const hadBonus = kept[keptKey('bonus', rerolls.bonus ?? 0)];
  if (hadBonus) return [...regular, { ...hadBonus, slot: 'bonus' }];
  // The bonus rotates through the categories; Sundays bring a special (S) challenge.
  const date = new Date(`${day}T12:00:00`);
  const cat = CATEGORIES[(date.getDay() + hash(seed)) % CATEGORIES.length];
  const preferred = date.getDay() === 0 ? 'S' : 'A';
  const from = countIn(cat, preferred) ? preferred : 'bonus';
  const bonus = questAt(cat, from, hash(`${seed}|${day}|bonus|${rerolls.bonus ?? 0}`) % countIn(cat, from));
  return [...regular, { ...bonus, slot: 'bonus' }];
}

/* ------------------------------ the added quests ------------------------------ */

/** The phone's copy of the added quests. */
async function loadAdded(): Promise<AddedStore> {
  try {
    return readAdded(await AsyncStorage.getItem(ADDED_KEY));
  } catch {
    return NO_ADDED;
  }
}

/** The day a fetch has been started for, so the several screens that show quests do not each fetch. */
let fetchedFor = '';

/**
 * Once a day, fetches the quests added since the last fetch (the first time: the newest thousand) and the numbers of
 * any that have been switched off, and saves the phone's copy. Nothing on screen changes: it is read the next time
 * quests are loaded. Quietly does nothing with no connection, or before the table exists.
 */
async function refreshAdded(store: AddedStore, day: string): Promise<void> {
  if (store.day === day || fetchedFor === day) return;
  fetchedFor = day;
  try {
    const top = topOf(store);
    let fresh = supabase.from('quest_additions').select('n, category, text, live_on').eq('live', true);
    if (top) fresh = fresh.gt('n', top);
    const [rows, off] = await Promise.all([
      fresh.order('n', { ascending: false }).limit(ADDED_MAX),
      store.list.length
        ? supabase.from('quest_additions').select('n').eq('live', false).gte('n', store.list[0].n).limit(ADDED_MAX)
        : Promise.resolve({ data: [] as { n: number }[], error: null }),
    ]);
    if (rows.error || off.error) throw rows.error ?? off.error;
    const next = mergeAdded(store, rows.data ?? [], (off.data ?? []).map(r => r.n), day);
    await AsyncStorage.setItem(ADDED_KEY, JSON.stringify(next));
  } catch {
    // try again the next time quests are opened
    fetchedFor = '';
  }
}

/* ------------------------------ the quests handed out today ------------------------------ */

const NO_PICKS: KeptPicks = {};

/** One at a time: the several screens that show quests all write to the same place. */
let savingPicks: Promise<unknown> = Promise.resolve();

/**
 * Writes down the quests a screen has handed out today. A slot that already has a quest written down keeps that
 * one, so whichever screen got there first decides and the others take its answer: what comes back is what stands.
 */
export function keepPicks(day: string, who: string, mine: KeptPicks): Promise<KeptPicks> {
  const job = savingPicks.then(async () => {
    const [store, raw] = await Promise.all([loadAdded(), AsyncStorage.getItem(PICKS_KEY).catch(() => null)]);
    const saved = readKept(raw, day, store.off, who);
    const all = { ...mine, ...saved };
    if (Object.keys(all).length > Object.keys(saved).length) {
      await AsyncStorage.setItem(PICKS_KEY, JSON.stringify({ day, who, picks: all }));
    }
    return all;
  });
  savingPicks = job.catch(() => {});
  return job;
}

/* ------------------------------ weekly journeys ------------------------------ */

export type Journey = { title: string; blurb: string; ref: string; prompts: [string, string, string, string, string] };

export const JOURNEYS: Journey[] = [
  {
    title: 'The Road to Emmaus',
    blurb: 'Five evenings of noticing where God walked beside you.',
    ref: 'Luke 24:13–35',
    prompts: [
      'Where did you see God today?',
      'When did your heart feel warm today?',
      'Who walked beside you today, even quietly?',
      'What did you understand today that you missed before?',
      'Who could you tell about what you have seen?',
    ],
  },
  {
    title: 'Songs of Ascent',
    blurb: 'Climb toward God one psalm a night, the way pilgrims did on the road to Jerusalem.',
    ref: 'Psalms 120–134',
    prompts: [
      'Read Psalm 121. Where do you need help tonight?',
      'Read Psalm 122. What made you glad today?',
      'Read Psalm 126. What would joy after sorrow look like?',
      'Read Psalm 130. What are you waiting on God for?',
      'Read Psalm 133. Where did you see unity today?',
    ],
  },
  {
    title: 'Fruit of the Spirit',
    blurb: 'Each evening, look for one fruit growing in your day.',
    ref: 'Galatians 5:22–23',
    prompts: [
      'Where did love show up in your day?',
      'What gave you joy, even a small one?',
      'When did you choose peace over worry?',
      'Where were you patient, or wish you had been?',
      'What kindness did you give or receive?',
    ],
  },
  {
    title: 'Lost and Found',
    blurb: 'Three parables of things that were lost, and the joy of finding them.',
    ref: 'Luke 15',
    prompts: [
      'Read about the lost sheep (Luke 15:3–7). Who might feel left out right now?',
      'Read about the lost coin (Luke 15:8–10). What small thing did God care about today?',
      'Read about the son who left (Luke 15:11–24). Where do you need to come home?',
      'Read about the older brother (Luke 15:25–32). Where is it hard to celebrate others?',
      'Thank God for one way He found you.',
    ],
  },
  {
    title: 'Salt and Light',
    blurb: 'Five evenings with the Sermon on the Mount.',
    ref: 'Matthew 5–7',
    prompts: [
      'Read Matthew 5:13–16. Where did you shine today?',
      'Read Matthew 6:9–13. Pray it slowly, one line at a time.',
      'Read Matthew 6:25–34. Hand one worry to God.',
      'Read Matthew 7:7–12. What are you asking God for?',
      'Read Matthew 7:24–27. What is your life built on?',
    ],
  },
  {
    title: 'Where You Go',
    blurb: 'Walk with Ruth: loyalty, kindness, and a home made new.',
    ref: 'Ruth 1–4',
    prompts: [
      'Read Ruth 1. Who has stayed beside you?',
      'Read Ruth 2. Where did you find kindness today?',
      'Read Ruth 3. What step of faith is in front of you?',
      'Read Ruth 4. How has God restored something for you?',
      'Who could you be faithful to this week?',
    ],
  },
];

export function journeyForWeek(week: string): Journey {
  return JOURNEYS[hash(week) % JOURNEYS.length];
}

/* ------------------------------ the hook ------------------------------ */

type Completion = { quest_id: string; category: QuestCategory | 'journey'; tier: string; xp: number; day: string };

export type QuestStatus = 'new' | 'active' | 'done';
export type CompleteResult = { ok: true; xp: number; journeySteps: number; rewarded: boolean } | { ok: false; message: string };

const acceptedKey = (day: string) => `quests.accepted.${day}`;
const rerollKey = (day: string) => `quests.rerolls.${day}`;
const OF_A_DAY = /^quests\.(?:accepted|rerolls)\.(\d{4}-\d{2}-\d{2})$/;
let sweptFor = '';
/**
 * Each day's choices have names of their own on the phone, and nothing ever took them away again: a few more lines every
 * day in the one file the phone reads at the start, and writes out again, for everything the app remembers. So once a
 * day the ones from before yesterday go.
 */
async function sweepOldDays(today: string): Promise<void> {
  if (sweptFor === today) return;
  sweptFor = today;
  const from = localDay(new Date(Date.parse(`${today}T12:00:00`) - 24 * 60 * 60 * 1000));
  try {
    const old = (await AsyncStorage.getAllKeys()).filter(key => (OF_A_DAY.exec(key)?.[1] ?? from) < from);
    if (old.length) await AsyncStorage.multiRemove(old);
  } catch {
    // (another day, then)
  }
}
/** How many times a day the guide will offer another path for one slot. */
export const MAX_REROLLS = 2;

const ERRORS: Record<string, string> = {
  already_done_today: 'You already finished one of these today. A new path opens tomorrow.',
  journey_complete: 'You walked the whole road this week.',
  not_signed_in: 'Sign in to keep your quests.',
};

/** Today's quests, what you have finished this week, and the actions to accept, finish or swap a quest. */
export function useQuests() {
  const { session } = useAuth();
  const seed = session?.user.id ?? 'guest';
  // The day and the week as of the last load. They are read again each time the quests are loaded, never while
  // drawing: a tab stays open for days, and the day it was first drawn on is not today for ever.
  const [day, setDay] = useState(() => localDay());
  const [week, setWeek] = useState(() => isoWeek());

  const [completions, setCompletions] = useState<Completion[]>([]);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [rerolls, setRerolls] = useState<Partial<Record<QuestCategory | 'bonus', number>>>({});
  // The AI's quests that are due today, and the quests already handed out today (read from the phone).
  const [added, setAdded] = useState<Quest[]>([]);
  // Whose they are and which day they are for is kept with them: another account's or another day's are not used.
  const [keptFor, setKeptFor] = useState<{ who: string; day: string; picks: KeptPicks }>({ who: '', day: '', picks: NO_PICKS });
  const settled = keptFor.who === seed && keptFor.day === day;
  const kept = settled ? keptFor.picks : NO_PICKS;
  const [loaded, setLoaded] = useState(false);
  const loadId = useRef(0);
  const onScreen = useRef(false);
  /** The last time the server was asked, and the day it was asked about. */
  const asked = useRef<(Load & { day: string }) | null>(null);

  const load = useCallback(async () => {
    const id = ++loadId.current;
    const today = localDay();
    const thisWeek = isoWeek();
    const [store, picks, acc, rr] = await Promise.all([
      loadAdded(),
      AsyncStorage.getItem(PICKS_KEY).catch(() => null),
      AsyncStorage.getItem(acceptedKey(today)).catch(() => null),
      AsyncStorage.getItem(rerollKey(today)).catch(() => null),
    ]);
    if (id !== loadId.current) return;
    // Everything that depends on the day changes together, so a new day never shows with yesterday's choices.
    setDay(today);
    setWeek(thisWeek);
    setAdded(dueOn(store, today).map(q => addedQuest(q.n, q.category, q.text)));
    setKeptFor({ who: seed, day: today, picks: readKept(picks, today, store.off, seed) });
    try {
      setAccepted(acc ? JSON.parse(acc) : []);
      setRerolls(rr ? JSON.parse(rr) : {});
    } catch {
      setAccepted([]);
      setRerolls({});
    }
    refreshAdded(store, today);
    sweepOldDays(today);
    // Without a session the quests still show; they just can't be saved yet.
    if (!session) {
      setLoaded(true);
      return;
    }
    // Back within a minute, with nothing saved since: the answer is still the same one.
    if (asked.current?.day === today && isFresh(asked.current, session.user.id)) {
      setLoaded(true);
      return;
    }
    const asking = { ...startLoad(session.user.id), day: today };
    const since = localDay(weekStart());
    const { data, error } = await supabase
      .from('quest_completions')
      .select('quest_id, category, tier, xp, day')
      .eq('user_id', session.user.id)
      .or(`day.gte.${since},quest_id.eq.j:${thisWeek}`);
    if (id !== loadId.current) return;
    // With no connection, what is already shown stays: a finished quest does not go back to "not done".
    if (!error) {
      setCompletions((data ?? []) as Completion[]);
      asked.current = asking;
    }
    setLoaded(true);
  }, [session, seed]);

  useFocusEffect(
    useCallback(() => {
      onScreen.current = true;
      load();
      return () => {
        onScreen.current = false;
        loadId.current += 1;
      };
    }, [load]),
  );

  // Coming back to the app on a later day with this screen still showing: nothing focuses it again, so it is loaded
  // again here.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active' && onScreen.current && localDay() !== day) load();
    });
    return () => sub.remove();
  }, [load, day]);

  const quests = useMemo(() => pickDaily(seed, day, rerolls, added, kept), [seed, day, rerolls, added, kept]);

  // What has been handed out today is written down, so it is still today's quest after new ones arrive. The several
  // screens that show quests agree through what is written: this one takes back whatever now stands.
  useEffect(() => {
    if (!loaded || !settled) return;
    const mine: KeptPicks = { ...kept };
    let grew = false;
    for (const { slot, ...quest } of quests) {
      const key = keptKey(slot, rerolls[slot] ?? 0);
      if (mine[key]) continue;
      mine[key] = quest;
      grew = true;
    }
    if (!grew) return;
    let live = true;
    keepPicks(day, seed, mine)
      .then(picks => {
        if (live) setKeptFor({ who: seed, day, picks });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [loaded, settled, quests, kept, rerolls, day, seed]);

  const today = useMemo(() => completions.filter(c => c.day === day), [completions, day]);
  const statusOf = useCallback(
    (q: DailyQuest): QuestStatus => {
      const done =
        q.slot === 'bonus'
          ? today.some(c => c.tier !== 'n' && c.category !== 'journey')
          : today.some(c => c.category === q.slot && c.tier === 'n');
      if (done) return 'done';
      return accepted.includes(q.id) ? 'active' : 'new';
    },
    [today, accepted],
  );

  /** Days this week (out of 7) with a finished quest in each category. Only ever grows during the week. */
  const rings = useMemo(() => {
    const since = localDay(weekStart());
    const out = {} as Record<QuestCategory, number>;
    for (const cat of CATEGORIES) {
      out[cat] = new Set(completions.filter(c => c.category === cat && c.day >= since).map(c => c.day)).size;
    }
    return out;
  }, [completions]);

  const journey = journeyForWeek(week);
  const journeySteps = completions.filter(c => c.quest_id === `j:${week}`).length;
  const reflectedToday = today.some(c => c.category === 'journey');

  const accept = useCallback(
    async (q: DailyQuest) => {
      const next = Array.from(new Set([...accepted, q.id]));
      setAccepted(next);
      try {
        await AsyncStorage.setItem(acceptedKey(day), JSON.stringify(next));
      } catch {}
      saveToCloud('quest_day', { day, accepted: next, rerolls });
    },
    [accepted, day, rerolls],
  );

  const reroll = useCallback(
    async (q: DailyQuest) => {
      const n = (rerolls[q.slot] ?? 0) + 1;
      if (n > MAX_REROLLS) return false;
      const next = { ...rerolls, [q.slot]: n };
      setRerolls(next);
      try {
        await AsyncStorage.setItem(rerollKey(day), JSON.stringify(next));
      } catch {}
      saveToCloud('quest_day', { day, accepted, rerolls: next });
      return true;
    },
    [rerolls, day, accepted],
  );

  const record = useCallback(
    async (questId: string, category: QuestCategory | 'journey', tier: string): Promise<CompleteResult> => {
      const { data, error } = await supabase.rpc('complete_quest', {
        p_quest_id: questId,
        p_category: category,
        p_tier: tier,
        p_day: day,
      });
      if (error) {
        // (it may have been finished on another phone: ask again the next time, however soon that is)
        asked.current = null;
        const code = Object.keys(ERRORS).find(k => error.message.includes(k));
        return { ok: false, message: code ? ERRORS[code] : 'Could not save that. Please try again.' };
      }
      const res = data as { xp: number; journey_steps: number; rewarded: boolean };
      setCompletions(prev => [...prev, { quest_id: questId, category, tier, xp: res.xp, day }]);
      return { ok: true, xp: res.xp, journeySteps: res.journey_steps, rewarded: res.rewarded };
    },
    [day],
  );

  const complete = useCallback(
    (q: DailyQuest) => record(q.id, q.slot === 'bonus' ? q.category : q.slot, q.tier),
    [record],
  );
  const reflect = useCallback(() => record(`j:${week}`, 'journey', 'n'), [record, week]);

  return {
    loaded,
    /** The day all of this is for, and the quests taken on it, in the order they were taken. */
    day,
    accepted,
    quests,
    statusOf,
    rings,
    rerolls,
    journey,
    journeySteps,
    reflectedToday,
    accept,
    reroll,
    complete,
    reflect,
  };
}
