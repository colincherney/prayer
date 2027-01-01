// The rules of Four Baskets. Sixteen words lie on a cloth; four at a time go into the basket where they belong.
// Each wrong four is a spill, and after five spills the baskets that are left fill themselves.
// Easy: eight spills, and there is always the name of one basket to look for. Hard: three, and nobody says "so close".
// The idea comes from the twelve baskets that were left over after the loaves and fishes (John 6:13).
// No React here: the tests run this file as it is (tests/games-baskets.test.cjs).

import { isRecord, savedNumbers, savedStrings } from '@/experiments/saved';

import { mixed, stream } from '../day';
import { forLevel, type Level, LEVELS, readLevel } from '../level';
import type { BasketsItem } from '../types';
import { onTwo, widest } from './letters';

/** This many wrong fours, and the rest sort themselves. */
export const SPILLS: Readonly<Record<Level, number>> = { easy: 8, medium: 5, hard: 3 };

// A word is known by its place in the puzzle: 0 to 3 belong in the first basket, 4 to 7 in the second, and so on.
export const basketOf = (at: number): number => Math.floor(at / 4);
export const wordAt = (item: BasketsItem, at: number): string => item.baskets[basketOf(at)].words[at % 4];

/** One puzzle, as far as it has been played. */
export type Game = {
  /** Which puzzle it is (idOf). */
  id: string;
  /** How hard it is played. Chosen before the first pick; after that it can only get easier. */
  level: Level;
  /** The words still on the cloth, in the order they lie there. */
  cloth: number[];
  /** The baskets filled so far, in the order they were filled. */
  filled: number[];
  /** Each wrong four that was tried, once ("1.4.9.12"). */
  spilled: string[];
};

/** What the phone keeps: the puzzles already played, oldest first, and the one on the table. */
export type Kept = { played: string[]; now: Game | null };

/**
 * A short name for a puzzle, made from its words. The puzzles come from the app and from the server, in any order, so
 * their place in the list cannot be used. A puzzle whose words are changed later counts as a new one.
 */
export function idOf(item: BasketsItem): string {
  let h = 0x811c9dc5;
  for (const c of item.baskets.map(b => b.words.join('|')).join('/')) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return (h >>> 0).toString(36);
}

/* ------------------------------ the cloth ------------------------------ */

/** Whether a whole row of four is one basket, which would give it away. (The last four always are.) */
function givesAway(cloth: readonly number[]): boolean {
  if (cloth.length <= 4) return false;
  for (let r = 0; r + 4 <= cloth.length; r += 4) {
    const row = cloth.slice(r, r + 4).map(basketOf);
    if (row.every(b => b === row[0])) return true;
  }
  return false;
}

/** This much writing, in letter sizes, fits in one row of four on a small phone and can still be read with ease. */
const ROW_HOLDS = 18;
/** How much too much writing there is in the fullest row. */
function crowding(item: BasketsItem, cloth: readonly number[]): number {
  let most = 0;
  for (let r = 0; r < cloth.length; r += 4) {
    const row = cloth.slice(r, r + 4).reduce((sum, at) => sum + widest(onTwo(wordAt(item, at))), 0);
    most = Math.max(most, row - ROW_HOLDS);
  }
  return most;
}

/**
 * The words that are left in another order. It is never the one they lie in now, never has a whole basket in one row,
 * and long words are spread over the rows so that each has room.
 */
export function shuffled(item: BasketsItem, cloth: readonly number[], seed: number): number[] {
  const next = stream(seed);
  let best = mixed(cloth, next);
  let least = Infinity;
  for (let tries = 0; tries < 40 && least > 0; tries++) {
    const out = tries ? mixed(cloth, next) : best;
    const wrong = givesAway(out) || (cloth.length > 1 && out.every((at, i) => at === cloth[i]));
    const score = crowding(item, out) + (wrong ? 100 : 0);
    if (score < least) [best, least] = [out, score];
  }
  return best;
}

const SIXTEEN: readonly number[] = Array.from({ length: 16 }, (_, at) => at);

export const newGame = (item: BasketsItem, seed: number, level: Level = 'medium'): Game => ({ id: idOf(item), level, cloth: shuffled(item, SIXTEEN, seed), filled: [], spilled: [] });

/* ------------------------------ a pick ------------------------------ */

export type Verdict =
  | { is: 'basket'; basket: number }
  /** Three of the four belong together. */
  | { is: 'close' }
  | { is: 'no' }
  /** These four have been tried. It is not counted again. */
  | { is: 'again' }
  /** Not four different words from the cloth: nothing happens. */
  | { is: 'nothing' };

const fourAs = (pick: readonly number[]): string => [...pick].sort((a, b) => a - b).join('.');

export function check(game: Game, pick: readonly number[]): Verdict {
  if (isOver(game) || pick.length !== 4 || new Set(pick).size !== 4 || !pick.every(at => game.cloth.includes(at))) return { is: 'nothing' };
  const counts = [0, 0, 0, 0];
  for (const at of pick) counts[basketOf(at)]++;
  const most = Math.max(...counts);
  if (most === 4) return { is: 'basket', basket: counts.indexOf(4) };
  if (game.spilled.includes(fourAs(pick))) return { is: 'again' };
  return { is: most === 3 ? 'close' : 'no' };
}

/** The game once those four have been put in the basket, and what came of it. */
export function putIn(game: Game, pick: readonly number[]): { game: Game; verdict: Verdict } {
  const verdict = check(game, pick);
  if (verdict.is === 'basket') {
    return { verdict, game: { ...game, cloth: game.cloth.filter(at => basketOf(at) !== verdict.basket), filled: [...game.filled, verdict.basket] } };
  }
  if (verdict.is === 'close' || verdict.is === 'no') return { verdict, game: { ...game, spilled: [...game.spilled, fourAs(pick)] } };
  return { verdict, game };
}

export const isWon = (game: Game): boolean => game.filled.length === 4;
export const isOver = (game: Game): boolean => isWon(game) || game.spilled.length >= SPILLS[game.level];
/** The baskets nobody has filled, the easiest first. After the last spill they fill themselves, in this order. */
export const unfilled = (game: Game): number[] => [0, 1, 2, 3].filter(b => !game.filled.includes(b));

/* ------------------------------ easy, medium, hard ------------------------------ */

/** Whether any four have been tried. Until then the level can still be chosen freely. */
export const isBegun = (game: Game): boolean => game.filled.length + game.spilled.length > 0;

/** The basket whose name is given, on Easy: the easiest that is left. Not for the last four, which are all there is. */
export const namedIn = (game: Game): number | null => (game.level === 'easy' && !isOver(game) && game.filled.length < 3 ? unfilled(game)[0] : null);

/** A game that has begun can be made one step easier, and never harder. Null when there is nothing easier, or no need. */
export function easier(game: Game): Game | null {
  const at = LEVELS.indexOf(game.level);
  return at > 0 && !isOver(game) && game.filled.length < 3 ? { ...game, level: LEVELS[at - 1] } : null;
}

/* ------------------------------ which puzzle ------------------------------ */

/** Far more than there are puzzles. It only stops the list growing for ever. */
const PLAYED_MAX = 3000;

export const addPlayed = (played: readonly string[], id: string): string[] => [...played.filter(p => p !== id), id].slice(-PLAYED_MAX);

export type Deal = { item: BasketsItem; game: Game; played: string[] };

/**
 * A puzzle of this level that has not been played. Once they all have been, they go round again, but not starting with
 * the one that was just finished. Null only when there are no puzzles at all.
 */
export function deal(items: readonly BasketsItem[], played: readonly string[], seed: number, level: Level = 'medium'): Deal | null {
  const suit = forLevel(items, level);
  if (!suit.length) return null;
  let done = [...played];
  let left = suit.filter(p => !done.includes(idOf(p)));
  if (!left.length) {
    // (only these are forgotten: what was played at another level still counts as played)
    const last = done[done.length - 1];
    const round = new Set(suit.map(idOf));
    done = done.filter(id => id === last || !round.has(id));
    left = suit.filter(p => idOf(p) !== last);
    if (!left.length) left = [...suit];
  }
  const item = mixed(left, stream(seed))[0];
  return { item, game: newGame(item, seed, level), played: done };
}

/** Whether a puzzle is one of those that suit a level. */
export const suits = (items: readonly BasketsItem[], item: BasketsItem, level: Level): boolean => forLevel(items, level).includes(item);

/** What is on the table when the game is opened: the puzzle that was left half done, or else a new one. */
export function opening(items: readonly BasketsItem[], kept: Kept, seed: number, level: Level = 'medium'): Deal | null {
  const now = kept.now;
  const item = now && !isOver(now) ? items.find(p => idOf(p) === now.id) : undefined;
  return now && item ? { item, game: now, played: kept.played } : deal(items, kept.played, seed, level);
}

/* ------------------------------ reading what was saved ------------------------------ */

const isPlace = (n: number): boolean => Number.isInteger(n) && n >= 0 && n < 16;

/** A saved game, or null if it does not add up: every word must be on the cloth or in a filled basket, once. */
function readGame(raw: unknown): Game | null {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !raw.id) return null;
  const filled = savedNumbers(raw.filled);
  const cloth = savedNumbers(raw.cloth);
  if (filled.length > 4 || new Set(filled).size !== filled.length || !filled.every(b => isPlace(b) && b < 4)) return null;
  if (cloth.length !== 16 - 4 * filled.length || new Set(cloth).size !== cloth.length) return null;
  if (!cloth.every(at => isPlace(at) && !filled.includes(basketOf(at)))) return null;
  const spilled = new Set<string>();
  for (const four of savedStrings(raw.spilled)) {
    const pick = four.split('.').map(Number);
    if (pick.length === 4 && pick.every(isPlace) && new Set(pick).size === 4 && new Set(pick.map(basketOf)).size > 1) spilled.add(fourAs(pick));
  }
  // (a game from before there were levels is a Medium one)
  const level = readLevel(raw.level);
  return { id: raw.id, level, cloth, filled, spilled: [...spilled].slice(0, SPILLS[level]) };
}

/** What was saved, in the shape wanted. Copes with anything at all. */
export function readKept(raw: unknown): Kept {
  if (!isRecord(raw)) return { played: [], now: null };
  return { played: [...new Set(savedStrings(raw.played))].slice(-PLAYED_MAX), now: readGame(raw.now) };
}
