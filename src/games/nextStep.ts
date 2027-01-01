// What to offer somebody who has just finished a daily puzzle: one clear next step, and the rest quietly.
//
// With a verse lit up in front of them, that step is to pray with it. Once it has been prayed with today, it is the next
// of today's three. When all three are done the day is complete, and what is left to do with it is to pray with its
// verse, if that has not been done yet.
// Plain TypeScript with no React, so that the tests can run it as it is (tests/games-after.test.cjs).

import type { GameId } from './list';

/** The games with a new puzzle every day. */
export type DailyGame = Extract<GameId, 'manna' | 'crossword' | 'whoami'>;
export type Step = 'pray' | DailyGame;

export type Plan = {
  /** The filled button. None when there is nothing more to do, or when the game's own "another one" comes first. */
  main: Step | null;
  /** The quiet ones beside it. */
  also: Step[];
  /** All of today's three are done. */
  complete: boolean;
};

export function nextStep({
  verseHere,
  verseToday,
  prayed,
  left,
  extra = false,
}: {
  /** There is a verse on this page (Manna's ending). */
  verseHere: boolean;
  /** Today's verse is known: today's Manna is finished. */
  verseToday: boolean;
  /** A verse has been prayed with today. */
  prayed: boolean;
  /** Which of today's three are still to play, in order. */
  left: readonly DailyGame[];
  /** One more after today's, or one of a day gone by: it has a verse, but it is not the end of anything. */
  extra?: boolean;
}): Plan {
  if (extra) return { main: null, also: verseHere ? ['pray'] : [], complete: false };
  const verse = verseHere || verseToday;
  if (!left.length) {
    if (verse && !prayed) return { main: 'pray', also: [], complete: true };
    return { main: null, also: verseHere ? ['pray'] : [], complete: true };
  }
  const next = left[0];
  if (verseHere) return prayed ? { main: next, also: ['pray'], complete: false } : { main: 'pray', also: [next], complete: false };
  return { main: next, also: verse && !prayed ? ['pray'] : [], complete: false };
}

/** What the buttons say. */
export const NEXT: Readonly<Record<DailyGame, string>> = {
  manna: 'Next: today\u2019s Manna',
  crossword: 'Next: today\u2019s crossword',
  whoami: 'Next: Who Am I?',
};
export const prayWords = (verseHere: boolean, again: boolean): string => `Pray with ${verseHere ? (again ? 'it again' : 'this verse') : 'today\u2019s verse'}`;
