// The shelf on the Me tab, where what you gather in the games has a home: what can stand on it, how far each thing has
// grown, and what it says. Every number is the game's own, read from the phone with the game's own reader, so that
// nothing is understood in two ways. Things only ever grow. There are no streaks here, no ranks and no empty places,
// and for somebody who has never played there is no shelf at all.
// No React: the tests run this file as it is (tests/games-shelf.test.cjs). The drawings are in things.tsx.

import { isRecord } from '@/experiments/saved';

import { readBest } from '../ark/rules';
import { isDone, readSaved } from '../cross/play';
import { KEEP, readBasket } from '../manna/rules';
import { readPlay, STAGES, TOP } from '../mustard/rules';
import { keyOf } from '../saved';
import { readMet } from '../whoami/rules';

/** From left to right. Each is the name of the game it comes from. */
export const THINGS = ['manna', 'crossword', 'mustard', 'whoami', 'ark'] as const;
export type Thing = (typeof THINGS)[number];

/** Where each game keeps what is needed here. The shelf only ever reads them. */
export const KEYS: Readonly<Record<Thing, string>> = {
  manna: KEEP.basket,
  crossword: keyOf('crossword'),
  mustard: keyOf('mustard'),
  whoami: keyOf('whoami', 'met'),
  ark: keyOf('ark'),
};

export type Counts = Readonly<Record<Thing, number>>;
export type Gathered = {
  /** Words gathered, crosswords finished, the furthest stage ever grown, people met, the tallest stack. 0 is not yet. */
  n: Counts;
  /** The shape of today's crossword once it is finished, a row at a time, '.' where there is no square. */
  grid: readonly string[] | null;
  /** The person met last. */
  who: string | null;
};

/** More than anybody could have. A number like that was never counted: something went wrong when it was saved. */
const TOO_MANY = 100_000;
const real = (n: number): number => (Number.isInteger(n) && n > 0 && n < TOO_MANY ? n : 0);
/** One game's trouble must not take the others off the shelf. */
function or<T>(none: T, read: () => T): T {
  try {
    return read();
  } catch {
    return none;
  }
}

/** All of it, from whatever the games had saved (as values, not as text). Copes with anything at all. */
export function readGathered(saved: Partial<Readonly<Record<Thing, unknown>>>): Gathered {
  const cross = or(null, () => readSaved(saved.crossword));
  const met = or([], () => readMet(saved.whoami));
  return {
    n: {
      manna: or(0, () => real(readBasket(saved.manna).gathered)),
      crossword: real(cross?.done ?? 0),
      // (Medium's garden also knows what was grown at the other levels, where that is bigger)
      mustard: or(0, () => {
        const { best, ever = 0 } = readPlay(saved.mustard);
        return real(Math.max(best, ever));
      }),
      whoami: real(met.length),
      ark: or(0, () => real(readBest(saved.ark))),
    },
    grid: cross?.today && isDone(cross.today.play) ? cross.today.play.cross.rows : null,
    who: met[0]?.name ?? null,
  };
}

/** What stands on the shelf: only what there is. */
export const standing = ({ n }: Gathered): Thing[] => THINGS.filter(t => n[t] > 0);

/* ------------------------------ what has grown ------------------------------ */

/** What stood here at the last look, kept on the phone: whatever has grown since then gives a little hop. */
export const SEEN = keyOf('played', 'shelf');
export type Seen = {
  n: Counts;
  /** What grew last. It is the one the board speaks of. */
  last: Thing | null;
};
export function readSeen(raw: unknown): Seen | null {
  if (!isRecord(raw) || !isRecord(raw.n)) return null;
  const was = raw.n;
  const count = (t: Thing) => (typeof was[t] === 'number' ? real(was[t] as number) : 0);
  return {
    n: { manna: count('manna'), crossword: count('crossword'), mustard: count('mustard'), whoami: count('whoami'), ark: count('ark') },
    last: THINGS.find(t => t === raw.last) ?? null,
  };
}

/** A look at the shelf: what has grown since the last one, and which of the things the board speaks of. */
export function look(seen: Seen | null, now: Gathered): { grew: Thing[]; says: Thing } | null {
  const up = standing(now);
  if (!up.length) return null;
  // (the very first look has nothing to go by, so nothing hops)
  const grew = seen ? up.filter(t => now.n[t] > seen.n[t]) : [];
  return { grew, says: grew[0] ?? up.find(t => t === seen?.last) ?? up[0] };
}

/* ------------------------------ what it says ------------------------------ */

/** What each thing is, for somebody who cannot see it. */
const NAMES: Readonly<Record<Thing, string>> = {
  manna: 'A jar of manna',
  crossword: 'A bundle of crosswords',
  mustard: 'A mustard plant',
  whoami: 'A book of people',
  ark: 'A little ark',
};

const many = (n: number, one: string, more: string): string => (n === 1 ? `One ${one}` : `${n.toLocaleString('en-US')} ${more}`);
const SAYS: Readonly<Record<Thing, (n: number) => string>> = {
  manna: n => many(n, 'word gathered', 'words gathered'),
  crossword: n => many(n, 'crossword finished', 'crosswords finished'),
  // (the last stage is as far as it goes)
  mustard: n => `${STAGES[Math.min(n, TOP)].a.replace(/^a/, 'A')}${n < TOP ? ' so far' : ''}`,
  whoami: n => many(n, 'person met', 'people met'),
  ark: n => many(n, 'pal aboard', 'pals in one stack'),
};
/** "42 words gathered". */
export const sayOf = (thing: Thing, n: number): string => SAYS[thing](n);

/** The whole shelf in words: "Your shelf from the games. A jar of manna: 42 words gathered. ..." */
export const tell = (g: Gathered): string => ['Your shelf from the games', ...standing(g).map(t => `${NAMES[t]}: ${sayOf(t, g.n[t])}`)].join('. ') + '.';

/* ------------------------------ how big each thing is ------------------------------ */

/** A number that goes up by one each time `n` passes the next of these. */
const stepsIn = (n: number, at: readonly number[]): number => at.filter(a => n >= a).length;

/** How many crumbs the jar holds, and how many words fill it. Up to EACH, every crumb is a word of its own. */
export const CRUMBS = 29;
export const FULL_AT = 100;
export const EACH = 9;
export function crumbsOf(words: number): number {
  if (words <= EACH) return Math.max(0, words);
  return Math.min(CRUMBS, EACH + Math.round(((words - EACH) * (CRUMBS - EACH)) / (FULL_AT - EACH)));
}

/** How many sheets lie behind the one in front. */
export const sheetsOf = (finished: number): number => stepsIn(finished, [2, 3, 4, 6, 9, 13, 18, 25, 35, 50]);

/** How thick the book is on the side that has been read, and how many ribbons hang out of it. */
export const leavesOf = (met: number): number => stepsIn(met, [1, 4, 9, 18, 32, 55]);
export const ribbonsOf = (met: number): number => stepsIn(met, [5, 20, 50]);

/** The most pals there is room for. Up to here there is one for everybody in the stack. */
export const ABOARD = 22;
/** The first ones stand one on top of another, as in the game; then there is a crowd. */
const FEW: readonly (readonly number[])[] = [[], [1], [1, 1], [1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1], [2, 2, 1, 1], [3, 2, 1, 1], [3, 2, 2, 1], [4, 2, 2, 1]];
/** How many pals stand in each row, from the deck up. Never more than four rows, and always the widest at the foot. */
export function rowsOf(stack: number): readonly number[] {
  const n = Math.min(ABOARD, Math.max(0, stack));
  if (n < FEW.length) return FEW[n];
  const wide = 4 + Math.floor((n - 10) / 4);
  return [0, 1, 2, 3].map(row => wide - row + (row < (n - 10) % 4 ? 1 : 0));
}

/* ------------------------------ where it all stands ------------------------------ */

/** The drawings are made in units. From the top of the tallest one to where it stands, and how wide each one is. */
export const TALL = 62;
export const WIDE: Readonly<Record<Thing, number>> = { manna: 50, crossword: 60, mustard: 60, whoami: 60, ark: 90 };
/** How much of the top of the board can be seen, in points. Things stand in the middle of it. */
export const LEDGE = 6;
/** How far from the ends of the board the first and the last one stay. */
const INSET = 3;
/** The words on the board, and how far they grow with the phone's text. */
export const WORDS = { size: 15, line: 20, most: 1.4 } as const;

/** The shelf on a page this wide: how many points a unit is, where the board begins, how high its face is, and the whole. */
export function fit(width: number, fontScale = 1): { k: number; board: number; face: number; height: number } {
  const k = Math.min(1, Math.max(0.78, width / 402));
  const board = Math.round(TALL * k - LEDGE / 2);
  const face = Math.round(WORDS.line * Math.min(WORDS.most, Math.max(1, fontScale))) + 5;
  return { k, board, face, height: board + LEDGE + face };
}

/** Where each thing begins, from the left: from one end to the other when there are many, in the middle when there are few. */
export function placesOf(up: readonly Thing[], width: number, k: number): number[] {
  const sum = up.reduce((all, t) => all + WIDE[t] * k, 0);
  const gap = up.length > 3 ? (width - INSET * 2 - sum) / (up.length - 1) : 20 * k;
  let x = (width - sum - gap * (up.length - 1)) / 2;
  return up.map(t => {
    const at = x;
    x += WIDE[t] * k + gap;
    return at;
  });
}

/** The least that the nook keeps of its height. */
export const NOOK_KEEPS = 0.8;
/**
 * How high the nook above may be (it would have `full`, with `room` left on the screen) when this shelf is under it.
 * It gives up a little so that all of the shelf is on the screen. Where a little is not enough it gives up nothing,
 * and the page scrolls down to the shelf instead: the nook comes first.
 */
export function nookAbove(full: number, room: number, shelf: number): number {
  const left = room - shelf;
  return left >= full * NOOK_KEEPS ? Math.min(full, left) : full;
}
