// What the four small doors on the Home page know about today. None of it is needed to draw them: until something is known
// (signed out, no connection, the first day) each of them says what is true anyway.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

import { parseSaved } from '@/experiments/saved';
import { localDay } from '@/games/day';
import { homeLine, type HomeLine } from '@/games/homeLine';
import { KEEP, readRound, type Round } from '@/games/manna/rules';
import { usePlayed } from '@/games/saved';
import { useAuth } from '@/lib/auth';
import { BIBLE_BOOKS } from '@/lib/bibleBooks';
import { isFresh, type Load, startLoad } from '@/lib/freshness';
import { afterLaunch } from '@/lib/launch';
import { LOCAL_KEYS, readLocal } from '@/lib/localCache';
import { supabase } from '@/lib/supabase';

import type { Door } from './Ledge';

/** Today's Manna, or the next of today's games once it is over (src/games/homeLine.ts). `now` is new each time the page is come back to. */
export function useManna(now: Date): HomeLine {
  const played = usePlayed();
  const [kept, setKept] = useState<Round | null>(null);
  useEffect(() => {
    let here = true;
    AsyncStorage.getItem(KEEP.today).catch(() => null).then(raw => {
      if (here) setKept(readRound(parseSaved(raw)));
    });
    return () => {
      here = false;
    };
  }, [now]);
  return homeLine(played, kept, localDay(now));
}

/** The name on the door, and the few words under it. */
export function mannaWords({ route, crumbs, few }: HomeLine): { name: string; line: string } {
  if (route === '/games') return { name: 'Games', line: 'Done today' };
  if (route !== '/games/manna') return { name: few.replace(/\?$/, ''), line: 'Also today' };
  const left = 6 - (crumbs === 'heap' ? 6 : crumbs);
  return { name: 'Manna', line: left === 6 ? 'New today' : left === 1 ? '1 try left' : `${left} tries left` };
}

/* ------------------------------ how many of the day's four quests are done ------------------------------ */

type Lit = { who: string; day: string; lit: number };
let known: Lit | null = null;
let last: Load | null = null;
const watching = new Set<() => void>();
const watch = (fn: () => void) => {
  watching.add(fn);
  return () => void watching.delete(fn);
};

/** Monday of this week: the same few rows as the Quests page asks for (src/lib/quests.ts). */
function monday(now: Date): string {
  return localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7)));
}

async function count(who: string) {
  const load = startLoad(who);
  const now = new Date();
  const day = localDay(now);
  const { data, error } = await supabase
    .from('quest_completions')
    .select('quest_id, category, tier, xp, day')
    .eq('user_id', who)
    .gte('day', monday(now));
  // with no connection, what is known stays
  if (error) return;
  const done = (data ?? []) as { category: string; tier: string; day: string }[];
  const kinds = new Set(done.filter(c => c.day === day && c.tier === 'n' && c.category !== 'journey').map(c => c.category));
  last = load;
  known = { who, day, lit: Math.min(4, kinds.size) };
  watching.forEach(fn => fn());
}

/** Of today's four, or null while that is not known. Opening Home again within a minute asks for nothing (freshness.ts). */
export function useLit(now: Date): number | null {
  const { session } = useAuth();
  const who = session?.user.id;
  const snap = useSyncExternalStore(watch, () => known, () => known);
  useFocusEffect(
    useCallback(() => {
      if (!who) return;
      return afterLaunch(() => {
        if (!isFresh(last, who) || known?.day !== localDay()) void count(who).catch(() => {});
      });
    }, [who]),
  );
  return snap && snap.who === who && snap.day === localDay(now) ? snap.lit : null;
}

export function questWords(lit: number | null): string {
  if (!lit) return 'Four today';
  return lit >= 4 ? 'All done' : `${lit} of 4 done`;
}

/* ------------------------------ the Bible ------------------------------ */

/** Where the Bible was last open on this phone. `now` is only there so that it is read again when you come back. */
export function lastPlace(now: Date): string | null {
  const place = now && readLocal<{ book: number; chapter: number }>(LOCAL_KEYS.bibleLastRead);
  const book = place && BIBLE_BOOKS[place.book];
  return book ? `${book.name.replace(/^Psalms$/, 'Psalm')} ${place.chapter}` : null;
}
/** Names longer than this ("2 Thessalonians 3") would not fit on the door. */
const DOOR = 13;
export const bibleWords = (place: string | null): string => (!place ? 'Open it' : place.length <= DOOR ? place : 'Read on');

/* ------------------------------ all of it ------------------------------ */

export type Day = { doors: readonly Door[]; crumbs: number | 'heap'; lit: number };
/** What the page shows of today. `now` is new each time the page is come back to. */
export function useDay(now: Date): Day {
  const manna = useManna(now);
  const lit = useLit(now);
  const place = lastPlace(now);
  return {
    doors: [
      { ...mannaWords(manna), said: manna.say, route: manna.route as '/games/manna', art: 'manna' },
      { name: 'Quests', line: questWords(lit), said: `Quests. ${questWords(lit)}.`, route: '/quests', art: 'quests' },
      { name: 'Bible', line: bibleWords(place), said: place ? `Bible. Read on from ${place}.` : 'Bible. Open it.', route: '/bible', art: 'bible' },
      { name: 'Journal', line: 'Write', said: 'Journal. Write something down.', route: '/biography', art: 'journal' },
    ],
    crumbs: manna.crumbs,
    lit: lit ?? 0,
  };
}
