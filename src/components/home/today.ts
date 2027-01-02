// What the Home page knows about today. None of it is needed to draw the page: until something is known (signed out, no
// connection, the first day) each line says what is true anyway (words.ts).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

import { parseSaved } from '@/experiments/saved';
import { localDay } from '@/games/day';
import { homeLine, type HomeLine } from '@/games/homeLine';
import { KEEP, readRound, type Round } from '@/games/manna/rules';
import { usePlayed } from '@/games/saved';
import { useAuth } from '@/lib/auth';
import { BIBLE_BOOKS } from '@/lib/bibleBooks';
import { isFresh, type Load, startLoad } from '@/lib/freshness';
import { afterLaunch } from '@/lib/launch';
import { LOCAL_KEYS, readForUser, readLocal, writeForUser } from '@/lib/localCache';
import { supabase } from '@/lib/supabase';

import type { Door } from './Ledge';
import { type Done, doorsFor, isKept } from './words';

/** Today's Manna, as the phone has it. `now` is new each time the page is come back to. */
function useManna(now: Date): HomeLine {
  const played = usePlayed();
  const [kept, setKept] = useState<Round | null>(null);
  const read = useRef<string | null>(null);
  useEffect(() => {
    let here = true;
    AsyncStorage.getItem(KEEP.today).catch(() => null).then(raw => {
      // (the same as last time, and the page is not drawn again for it)
      if (!here || raw === read.current) return;
      read.current = raw;
      setKept(readRound(parseSaved(raw)));
    });
    return () => {
      here = false;
    };
  }, [now]);
  return homeLine(played, kept, localDay(now));
}

/* ------------------------------ what was done today ------------------------------ */

type OfDay = Done & { day: string };
const nothingKnown = (day: string): OfDay => ({ day, lit: null, prayed: null, wrote: null });
/** The last answer, which is kept on the phone so that the page opens with it. Not another day's, nor another person's. */
function keptFor(who: string | undefined, now: Date): OfDay {
  const kept = who ? readForUser<OfDay>(LOCAL_KEYS.homeToday, who) : undefined;
  return kept?.day === localDay(now) ? kept : nothingKnown(localDay(now));
}

let last: Load | null = null;
/** Who it is asked for, and on which day: an answer is not good for another one of either. */
const askedFor = (who: string) => `${who} ${localDay()}`;

/** Asks the server for the three counts, and for no rows. What could not be asked stays as it was. */
async function ask(who: string): Promise<OfDay | null> {
  const opening = !last;
  const load = (last = startLoad(askedFor(who)));
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const day = localDay(midnight);
  const ofMine = (table: string) => supabase.from(table).select('id', { count: 'exact', head: true }).eq('user_id', who);
  const [lit, prayed, wrote] = await Promise.all([
    ofMine('quest_completions').eq('day', day).eq('tier', 'n').neq('category', 'journey'),
    ofMine('prayer_interactions').eq('action', 'prayed').gte('created_at', midnight.toISOString()),
    // (as the app opens, what was known when it was closed will do)
    opening ? null : ofMine('biography_entries').gte('created_at', midnight.toISOString()),
  ]);
  if (last !== load) return null; // it has been asked again since
  if (lit.error || prayed.error || wrote?.error) last = null;
  const was = keptFor(who, midnight);
  const today = { day, lit: lit.count ?? was.lit, prayed: prayed.count ?? was.prayed, wrote: wrote?.count ?? was.wrote };
  writeForUser(LOCAL_KEYS.homeToday, who, today);
  return today;
}

/** Coming back within a minute asks for nothing, unless something was saved in the meantime (freshness.ts). */
function useDone(now: Date): Done {
  const { session } = useAuth();
  const who = session?.user.id;
  const [told, setTold] = useState<{ who: string; today: OfDay } | null>(null);
  useEffect(() => {
    if (!who) return;
    return afterLaunch(() => {
      if (isFresh(last, askedFor(who))) return;
      ask(who).then(today => today && setTold({ who, today })).catch(() => (last = null));
    });
  }, [who, now]);
  return told && told.who === who && told.today.day === localDay(now) ? told.today : keptFor(who, now);
}

/** Where the Bible was last open on this phone. `now` is only there so that it is read again when you come back. */
function lastPlace(now: Date): string | null {
  const place = now && readLocal<{ book: number; chapter: number }>(LOCAL_KEYS.bibleLastRead);
  const book = place && BIBLE_BOOKS[place.book];
  return book ? `${book.name.replace(/^Psalms$/, 'Psalm')} ${place.chapter}` : null;
}

export type Day = {
  doors: readonly Door[];
  /** How the crumbs of Manna lie, and how many of the quests' candles burn. */
  crumbs: number | 'heap';
  lit: number;
  /** For how many people you have prayed, where that is known. */
  prayed: number | null;
  /** All of it is done. */
  kept: boolean;
};
/** What the page shows of today. `now` is new each time the page is come back to. */
export function useDay(now: Date): Day {
  const manna = useManna(now);
  const done = useDone(now);
  return { doors: doorsFor(manna, done, lastPlace(now)), crumbs: manna.crumbs, lit: done.lit ?? 0, prayed: done.prayed, kept: isKept(manna, done) };
}
