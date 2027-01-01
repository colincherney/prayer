// Finishing a daily puzzle feeds your pal: Manna, Crosswords and Who Am I? give a little XP each, once a day each,
// solved or not. What it is worth is decided by the server (public.complete_game(), see supabase/SQL_CHANGES.md). The
// phone only says that a puzzle is finished, and never shows XP that was not really given.
//
// A finished puzzle is written down first and sent after that. So with no connection, or while the server cannot do
// this yet, it waits and goes out the next time a game is opened. The server takes it until the day after; then the
// phone lets it go.
//
// saved.ts calls this file (useSaved, markPlayed), so this one imports nothing from there.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { isDay, parseSaved, savedList } from '@/experiments/saved';
import { useAuth } from '@/lib/auth';
import { onForget } from '@/lib/forget';
import { refreshXpSoon, usePetChoice } from '@/lib/pet';
import { supabase } from '@/lib/supabase';

import { dayNumber, localDay } from './day';
import { type GameId, gameOf } from './list';

/** A finished puzzle, and what the server gave for it: null until it has answered. */
type Meal = {
  /** The account it is for. Empty until that is known. */
  who: string;
  game: GameId;
  day: string;
  solved: boolean;
  xp: number | null;
};

const KEY = 'saint.games.fed';
/** An answer that takes longer than this is not waited for. */
const SLOW_MS = 15_000;

/** The games that feed your pal: the ones with a new puzzle every day. */
const feeds = (game: unknown): game is GameId => typeof game === 'string' && !!gameOf(game)?.daily;
/** Yesterday's, today's and (after a flight west) tomorrow's. The server takes no others, so no others are kept. */
const recent = (meal: Meal): boolean => Math.abs(dayNumber(localDay()) - dayNumber(meal.day)) <= 1;

/* ------------------------------ what is written down ------------------------------ */

let meals: readonly Meal[] = [];
let reading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const listen = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
onForget(() => {
  meals = [];
  reading = null;
  listeners.forEach(f => f());
});

function read(): Promise<void> {
  reading ??= AsyncStorage.getItem(KEY)
    .catch(() => null)
    .then(raw => {
      const kept = savedList<Meal>(
        parseSaved(raw),
        m => typeof m.who === 'string' && feeds(m.game) && isDay(m.day) && typeof m.solved === 'boolean' && (m.xp === null || Number.isInteger(m.xp)),
      ).filter(recent);
      if (!kept.length) return;
      meals = kept;
      listeners.forEach(f => f());
    });
  return reading;
}

function keep(next: readonly Meal[]) {
  meals = next;
  listeners.forEach(f => f());
  AsyncStorage.setItem(KEY, JSON.stringify(meals)).catch(() => {});
}

/** Puts a name on what was written down before it was known whose it was. (One that is there already is not doubled.) */
function sign(who: string) {
  if (meals.every(m => m.who)) return;
  const had = (one: Meal) => meals.some(m => m.who === who && m.game === one.game && m.day === one.day);
  keep(meals.filter(m => m.who || !had(m)).map(m => (m.who ? m : { ...m, who })));
}

/* ------------------------------ sending it ------------------------------ */

/** Who is signed in (guests are, too). Empty when that cannot be told now: a login to renew, and no connection. */
async function whoIsIn(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? '';
}

/** What the server gives for one: 'no' when it will never take it, and null when there was no answer. */
async function ask({ game, day, solved }: Meal): Promise<number | 'no' | null> {
  let late: ReturnType<typeof setTimeout> | undefined;
  const slow = new Promise<null>(done => {
    late = setTimeout(() => done(null), SLOW_MS);
  });
  try {
    const answer = await Promise.race([supabase.rpc('complete_game', { p_game: game, p_day: day, p_solved: solved }), slow]);
    if (answer?.error) return /bad_(day|game)/.test(answer.error.message) ? 'no' : null;
    return typeof answer?.data === 'number' ? answer.data : null;
  } finally {
    clearTimeout(late);
  }
}

async function send(): Promise<void> {
  let fed = false;
  try {
    await read();
    if (meals.every(m => m.xp !== null)) return; // the usual case: nothing is waiting
    const who = await whoIsIn();
    if (!who) return;
    for (;;) {
      sign(who);
      const mine = meals.filter(m => m.who === who && m.xp === null);
      const meal = mine[mine.length - 1]; // the newest first: somebody is looking at its last page
      if (!meal) return;
      const xp = await ask(meal);
      if (xp === null) return; // no connection, or the server cannot do this yet: the others would fare no better
      keep(xp === 'no' ? meals.filter(m => m !== meal) : meals.map(m => (m === meal ? { ...m, xp } : m)));
      fed ||= xp !== 'no';
    }
  } catch {
    // it waits for the next time
  } finally {
    sending = null;
    if (fed) refreshXpSoon();
  }
}

let sending: Promise<void> | null = null;
/**
 * Sends whatever is still waiting. Called when a game is opened; does nothing when nothing is. Only one goes round at a
 * time, and it takes along what is finished meanwhile.
 */
export function feedWaiting(): Promise<void> {
  sending ??= send();
  return sending;
}

/**
 * Call when a game's puzzle for a day is finished, solved or not. Only the daily games count, and each only once a day.
 * `xp` is what your pal was given for it: 0 when nothing was, or not yet.
 */
export async function finishedToday(game: GameId, solved: boolean, day = localDay()): Promise<{ xp: number }> {
  if (!feeds(game)) return { xp: 0 };
  await read();
  const same = (m: Meal) => m.game === game && m.day === day;
  // Written down before anything is asked: finding out who is signed in can take a while with no connection.
  if (!meals.some(m => same(m) && !m.who)) keep([...meals.filter(recent), { who: '', game, day, solved, xp: null }]);
  await feedWaiting();
  return { xp: meals.filter(same).pop()?.xp ?? 0 };
}

/* ------------------------------ telling you ------------------------------ */

/** What your pal did meanwhile. */
const SOME = (pal: string) => `${pal} had some too.`;
const ATE: Partial<Record<GameId, (pal: string) => string>> = {
  crossword: pal => `${pal} ate the leftover letters.`,
  whoami: pal => `${pal} had a snack while you guessed.`,
};
/** The third of the day is the last one that feeds anybody. */
const FULL = (pal: string) => `Three puzzles, and ${pal} is full.`;

export type Fed = {
  xp: number;
  /** "Pip had some too. +5 XP", with your own pal's name in it: for your own screen only, never for sharing. */
  line: string;
};

/**
 * For the page after a daily puzzle: what your pal got out of it, or null while nothing has been given (not finished,
 * no connection, done on another phone already). `day` is the day the puzzle is for, when that is not today.
 */
export function useFed(game: GameId, day = localDay()): Fed | null {
  const who = useAuth().session?.user.id ?? '';
  const { name } = usePetChoice();
  const all = useSyncExternalStore(listen, () => meals, () => meals);
  useEffect(() => {
    feedWaiting();
  }, []);
  return useMemo(() => {
    const given = all.filter(m => m.who === who && m.day === day && m.xp);
    const at = given.findIndex(m => m.game === game);
    if (at < 0) return null;
    const xp = given[at].xp ?? 0;
    const says = at === 2 ? FULL : (ATE[game] ?? SOME);
    return { xp, line: `${says(name)} +${xp}\u00A0XP` };
  }, [all, who, game, day, name]);
}
