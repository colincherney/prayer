// Where a game gets its puzzles: the ones built into the app (src/games/packs), and the ones the app's AI adds every
// night (table public.game_content). There are thousands of those. The phone asks once a day for a small mix of them, a few
// kilobytes, and keeps it: the newest, and the next few from its own place in the pile. So everybody always has something
// new, and nobody downloads the whole collection. A game always has something to show, with or without a connection.
//
// - Nothing is read or fetched until a game is opened, and then once for all of them, however many screens ask.
// - Every added puzzle passes the rules in check.ts when it arrives, and again when it is used.
// - What is on screen never changes under the player. The puzzle of the day that somebody has been given stays theirs
//   all day, whatever arrives later, and a screen keeps the list it opened with.
// - Somebody who sees a mistake can say so (sayWrong): it is gone from this phone at once, and goes for everybody when
//   three people say the same.
// - Tomorrow's puzzles come a day ahead, so that the ones everybody shares are on the phone when their day begins. When
//   the phone has nothing for today and has not asked yet, a screen waits a moment for the answer: otherwise somebody
//   new, or back from a week away, would get another word than their friends.
// The rules for what is kept and for how long are in merge.ts.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { parseSaved } from '@/experiments/saved';
import { supabase } from '@/lib/supabase';

import { dayNumber, localDay, turnFor } from '../day';
import { keyOf } from '../saved';
import { type Items, type Kind, KINDS } from '../types';
import { type Given, type Handed, type Kept, merged, moved, NOTHING, numberOf, poolOf, readGiven, readKept, rowFor, stillGiven, without } from './merge';

/* ------------------------------ the built-in ones ------------------------------ */

/* eslint-disable @typescript-eslint/no-require-imports */
// Each pack is only loaded when it is first asked for, so that the app does not start with hundreds of puzzles in hand.
const packs: { [K in Kind]?: readonly Items[K][] } = {};

/** The puzzles that come with the app. (Little crosswords are made from the clues, so there are none to list.) */
export const BUILT_IN: { readonly [K in Kind]: readonly Items[K][] } = {
  get word() {
    return (packs.word ??= (require('../packs/word') as typeof import('../packs/word')).WORDS);
  },
  get clue() {
    return (packs.clue ??= (require('../packs/clue') as typeof import('../packs/clue')).CLUES);
  },
  cross: [],
  get who() {
    return (packs.who ??= (require('../packs/who') as typeof import('../packs/who')).WHO);
  },
  get fact() {
    return (packs.fact ??= (require('../packs/fact') as typeof import('../packs/fact')).FACTS);
  },
  get emoji() {
    return (packs.emoji ??= (require('../packs/emoji') as typeof import('../packs/emoji')).EMOJI);
  },
  get baskets() {
    return (packs.baskets ??= (require('../packs/baskets') as typeof import('../packs/baskets')).BASKETS);
  },
  get potline() {
    return (packs.potline ??= (require('../packs/potluck') as typeof import('../packs/potluck')).POTLINES);
  },
  get potcard() {
    return (packs.potcard ??= (require('../packs/potluck') as typeof import('../packs/potluck')).POTCARDS);
  },
  get road() {
    return (packs.road ??= (require('../packs/road') as typeof import('../packs/road')).ROADS);
  },
};
/* eslint-enable @typescript-eslint/no-require-imports */

/** The one for a day when the server has not sent one: everybody's phone picks the same. */
export function builtInFor<K extends Kind>(kind: K, day: string): Items[K] | null {
  const list = BUILT_IN[kind];
  return list.length ? list[turnFor(dayNumber(day), list.length, kind.length)] : null;
}

/* ------------------------------ the phone's copy ------------------------------ */

const KEPT_KEY = keyOf('content');
const GIVEN_KEY = keyOf('content', 'today');

let kept: Kept = NOTHING;
/** The puzzle of the day that has been handed out, for each kind that has one. */
let given: Given = {};
let isRead = false;
let reading: Promise<void> | null = null;

async function saved(key: string): Promise<unknown> {
  try {
    return parseSaved(await AsyncStorage.getItem(key));
  } catch {
    return null;
  }
}
const keep = (key: string, value: unknown): void => void AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});

/** Reads the phone's copy, the first time a game is opened. */
function read(): Promise<void> {
  reading ??= Promise.all([saved(KEPT_KEY), saved(GIVEN_KEY)]).then(([list, today]) => {
    kept = readKept(list);
    given = readGiven(today);
    isRead = true;
  });
  return reading;
}

/* ------------------------------ the daily fetch ------------------------------ */

/** So many rows are checked at a time, with a breath between: the first time there are a few hundred, and a game is open. */
const SLICE = 60;
/** A fetch that takes this long has failed. */
const SLOW_MS = 15_000;
/** After one that failed, the next game to open tries again, but not within a minute. */
const AGAIN_MS = 60_000;
/** How long a screen with nothing for today waits for one. */
const WAIT_MS = 1_500;

let asking: Promise<void> | null = null;
let lastTry = 0;

const pause = (ms: number) => new Promise<void>(done => setTimeout(done, ms));

/**
 * Gets today's mix, and the numbers of any that were switched off since the last time. Once a day, by the server's clock
 * (UTC): that is when a new day's rows can first be seen. Quietly does nothing with no connection, or before the table
 * exists.
 */
function refresh(): Promise<void> {
  if (asking) return asking;
  const day = new Date().toISOString().slice(0, 10);
  if (kept.day === day || Math.abs(Date.now() - lastTry) < AGAIN_MS) return Promise.resolve();
  lastTry = Date.now();
  asking = ask(day)
    .catch(() => {})
    .then(() => {
      asking = null;
    });
  return asking;
}

async function ask(day: string): Promise<void> {
  const stop = new AbortController();
  const late = setTimeout(() => stop.abort(), SLOW_MS);
  try {
    // Somebody new begins anywhere in the pile, so that two friends do not get the same cards in the same order.
    const start = Math.random();
    const at = Object.fromEntries(KINDS.map(kind => [kind, kept.at[kind] ?? start]));
    const { data, error } = await supabase.rpc('game_mix', { p_top: kept.top, p_edge: kept.edge || null, p_at: at, p_since: kept.day || null }).abortSignal(stop.signal);
    if (error || !data || typeof data !== 'object') return;
    const said = data as { rows?: unknown; off?: unknown; top?: unknown; at?: unknown };
    const list: unknown[] = Array.isArray(said.rows) ? said.rows : [];
    const gone: unknown[] = Array.isArray(said.off) ? said.off : [];
    let next = merged(kept, list.slice(0, SLICE), gone, day);
    for (let i = SLICE; i < list.length; i += SLICE) {
      await pause(0);
      next = merged(next, list.slice(i, i + SLICE), gone, day);
    }
    kept = moved(next, said.top, said.at);
    keep(KEPT_KEY, kept);
    const still = stillGiven(given, gone);
    if (still !== given) {
      given = still;
      keep(GIVEN_KEY, given);
    }
  } finally {
    clearTimeout(late);
  }
}

/* ------------------------------ "this is wrong" ------------------------------ */

/** Whether somebody can say that this one is wrong: only of an added one. The ones in the app are put right with the app. */
export const canSayWrong = <K extends Kind>(kind: K, item: Items[K]): boolean => numberOf(kept, kind, item) > 0;

/**
 * Somebody says that a puzzle is wrong. Nobody can see who, and there are no words in it. It is gone from this phone from the
 * next round on, whether or not the message arrives; when three people say so it is gone for everybody, until somebody has
 * looked at it. Resolves to whether it arrived.
 */
export async function sayWrong<K extends Kind>(kind: K, item: Items[K]): Promise<boolean> {
  const n = numberOf(kept, kind, item);
  if (!n) return false;
  kept = without(kept, kind, n);
  keep(KEPT_KEY, kept);
  try {
    const { data, error } = await supabase.rpc('report_puzzle', { p_n: n });
    return !error && data === true;
  } catch {
    return false;
  }
}

/* ------------------------------ the puzzle of the day ------------------------------ */

type Got<K extends Kind> = { kind: K; day: string; item: Items[K] | null };

/** What has already been handed out for a day, if it has been. */
function givenFor<K extends Kind>(kind: K, day: string): Got<K> | null {
  const had = given[kind] as Handed<K> | undefined;
  return had?.day === day ? { kind, day, item: had.item } : null;
}

/** Waits for an answer, but not for long. */
function soon(answer: Promise<void>): Promise<void> {
  return new Promise(done => {
    const enough = setTimeout(done, WAIT_MS);
    answer.then(() => {
      clearTimeout(enough);
      done();
    });
  });
}

/** The puzzle of a day: the one already handed out, or the server's, or the phone's own. It is written down, and stays. */
async function handOut<K extends Kind>(kind: K, day: string): Promise<Got<K>> {
  await read();
  const answer = refresh();
  if (!givenFor(kind, day) && !rowFor(kept, kind, day)) await soon(answer);
  const had = givenFor(kind, day);
  if (had) return had;
  const row = rowFor(kept, kind, day);
  const one: Handed<K> = { day, n: row?.n ?? 0, item: row ? row.body : builtInFor(kind, day) };
  given = { ...given, [kind]: one };
  keep(GIVEN_KEY, given);
  return { kind, day, item: one.item };
}

/**
 * Today's puzzle of a kind, and the day it is for. `item` is null until `ready`, and after that only for a kind that
 * has none built in. A new day is noticed when the app comes back to the front, or the screen is opened again.
 */
export function useDaily<K extends Kind>(kind: K): { day: string; item: Items[K] | null; ready: boolean } {
  const [day, setDay] = useState(() => localDay());
  const [got, setGot] = useState(() => givenFor(kind, day));

  useFocusEffect(useCallback(() => setDay(localDay()), []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') setDay(localDay());
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    let here = true;
    handOut(kind, day).then(one => {
      if (here) setGot(had => (had && had.kind === kind && had.day === day ? had : one));
    });
    return () => {
      here = false;
    };
  }, [kind, day]);

  const mine = got && got.kind === kind && got.day === day ? got : null;
  return useMemo(() => ({ day, item: mine ? mine.item : null, ready: !!mine }), [day, mine]);
}

/* ------------------------------ everything of a kind ------------------------------ */

/** The lists as they were last put together, until more arrive or the day changes. */
const pools = new Map<Kind, { from: Kept; day: string; items: readonly Items[Kind][] }>();

function poolNow<K extends Kind>(kind: K): { kind: K; items: readonly Items[K][] } {
  const day = localDay();
  let had = pools.get(kind);
  if (!had || had.from !== kept || had.day !== day) {
    had = { from: kept, day, items: poolOf(BUILT_IN[kind], kept, kind, day) };
    pools.set(kind, had);
  }
  return { kind, items: had.items as readonly Items[K][] };
}

/**
 * Everything of a kind there is to play with today, built in and added. Until `ready` it is the built-in ones alone.
 * It stays as it was when the screen opened: what arrives meanwhile is there the next time.
 */
export function usePool<K extends Kind>(kind: K): { items: readonly Items[K][]; ready: boolean } {
  const [got, setGot] = useState(() => (isRead ? poolNow(kind) : null));
  useEffect(() => {
    let here = true;
    read().then(() => {
      refresh();
      if (here) setGot(had => (had && had.kind === kind ? had : poolNow(kind)));
    });
    return () => {
      here = false;
    };
  }, [kind]);
  const mine = got && got.kind === kind ? got : null;
  return useMemo(() => ({ items: mine ? mine.items : BUILT_IN[kind], ready: !!mine }), [kind, mine]);
}
