// Which crossword is on the screen, and what is written in it: today's (the server's, or, when there is none, one made
// here from the clues that come with the app, the same on every phone), or another one after it. All of it is kept on
// the phone, so leaving and coming back changes nothing.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { BUILT_IN, useDaily, usePool } from '../content/store';
import { dayNumber, puzzleNumber } from '../day';
import { type Level, useLevel } from '../levels';
import { keyOf, useSaved } from '../saved';
import type { CrossItem } from '../types';
import { makeCross, problem } from './grid';
import { atLevel, choiceOf, isDone, type Play, put, readSaved, type Saved, startPlay, usedUp, waiting } from './play';

type Changed = { before: Play; after: Play } | null;
export type Crossword = {
  /** False until it is known what to show. After that, no `play` means that none could be made. */
  ready: boolean;
  play: Play | null;
  on: Saved['on'];
  /** The day the puzzle is for, and its number. */
  day: string;
  number: number;
  /** A new day has begun while this one was being played. */
  late: boolean;
  /** Changes the game. Returns how it was and how it is now, or null when nothing changed. Always the same function. */
  act: (change: (p: Play) => Play) => Changed;
  /** Remembers a level for the puzzles to come, and takes this one there, if it can go (see atLevel). */
  setLevel: (next: Level) => Changed;
  /** Goes on to one after today's: the one that was left in the middle, or a new one. */
  another: () => void;
  /** Puts a new one in the place of the extra one on the screen. */
  swap: () => void;
  /** Leaves a puzzle of a day gone by for today's. */
  catchUp: () => void;
};

export function useCrossword(): Crossword {
  const { value, ready, save } = useSaved(keyOf('crossword'), readSaved);
  const daily = useDaily('cross');
  const pool = usePool('clue');
  const { level, ready: levelReady, setLevel: remember } = useLevel('crossword');

  // Somebody writing when midnight passes keeps the puzzle they are in, until they ask for the new one.
  const [holding, setHolding] = useState<string | null>(null);
  const day = holding && value.today?.day === holding ? holding : daily.day;
  const late = day !== daily.day;

  const kept = value.today?.day === day ? value.today.play : null;
  const sent = useMemo(() => (daily.item && !problem(daily.item) ? daily.item : null), [daily.item]);
  const [made, setMade] = useState<{ day: string; cross: CrossItem | null } | null>(null);
  const own = made?.day === day ? made : null;
  const making = ready && daily.ready && !kept && !sent && !own;
  useEffect(() => {
    if (!making) return;
    // after the page has been drawn: it takes a moment on an old phone
    const t = setTimeout(() => setMade({ day, cross: makeCross(BUILT_IN.clue, dayNumber(day)) }), 0);
    return () => clearTimeout(t);
  }, [making, day]);

  const cross = sent ?? own?.cross ?? null;
  const fresh = useMemo(() => (cross ? startPlay(cross, level) : null), [cross, level]);
  const today = kept ?? fresh;
  // another one only comes after today's
  const on: Saved['on'] = value.on === 'more' && value.more && kept && isDone(kept) ? 'more' : 'today';
  const play = !ready || !levelReady ? null : on === 'more' ? value.more : kept || daily.ready ? today : null;

  // Two quick taps can come before the page is drawn again, and both have to count: this is always the newest.
  const live = useRef<{ play: Play | null; saved: Saved; on: Saved['on']; day: string }>({ play, saved: value, on, day });
  useEffect(() => {
    live.current = { play, saved: value, on, day };
  }, [play, value, on, day]);

  const act = useCallback(
    (change: (p: Play) => Play) => {
      const { play: before, saved, on: which, day: when } = live.current;
      if (!before) return null;
      const after = change(before);
      if (after === before) return null;
      const next = put(saved, which, when, after);
      live.current = { play: after, saved: next, on: which, day: when };
      setHolding(when);
      save(next);
      return { before, after };
    },
    [save],
  );

  const begin = useCallback(() => {
    const { saved, day: when } = live.current;
    const used = saved.today ? usedUp(saved.used, saved.today.play.cross) : saved.used;
    const next = makeCross(choiceOf(pool.items, BUILT_IN.clue, dayNumber(when), used), Math.floor(Math.random() * 4294967296), { avoid: [] });
    if (next) save({ ...saved, more: startPlay(next, level), on: 'more', used: usedUp(used, next) });
  }, [pool.items, save, level]);
  const another = useCallback(() => {
    const { saved } = live.current;
    const left = waiting(saved);
    if (left) save({ ...saved, more: left, on: 'more' });
    else begin();
  }, [begin, save]);
  const catchUp = useCallback(() => setHolding(null), []);
  const setLevel = useCallback(
    (next: Level) => {
      remember(next);
      return act(p => atLevel(p, next));
    },
    [act, remember],
  );

  return {
    ready: ready && levelReady && (!!kept || (daily.ready && !making)),
    play,
    on,
    day,
    number: puzzleNumber(day),
    late,
    act,
    setLevel,
    another,
    swap: begin,
    catchUp,
  };
}
