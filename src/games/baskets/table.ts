// The table while a puzzle is being played: which loaves are picked, what was said last, what has to shake or hop. Each
// thing a player can do is a small function from one table to the next, so that the screen only has to draw it.
// No React here: the tests run this file as it is (tests/games-baskets.test.cjs).

import type { Level } from '../level';
import type { BasketsItem } from '../types';
import { basketOf, easier, type Game, isBegun, isOver, namedIn, putIn, shuffled, SPILLS, unfilled, type Verdict } from './rules';
import { FOUR_PICKED, lookFor, sayAfter, sayEasier, TAP_FOUR, TOO_MANY } from './words';

export type Table = {
  game: Game;
  /** The loaves that are picked, in the order they were tapped. */
  picked: number[];
  /** What was said last. It is forgotten at the next tap. */
  said: string | null;
  /** The loaves that shake, and a number that goes up each time some do. */
  shake: { turn: number; loaves: number[] };
  /** The basket that was filled last, and how the cloth lay just before: its loaves hop from there. */
  hop: { basket: number; before: number[]; picked: boolean } | null;
  /** How many baskets have filled themselves so far, after the last spill. */
  sorted: number;
};

/** When only four are left there is nothing to choose, so they are picked already. */
const lastFour = (game: Game): number[] => (game.cloth.length === 4 ? [...game.cloth] : []);

export const layTable = (game: Game): Table => ({ game, picked: lastFour(game), said: null, shake: { turn: 0, loaves: [] }, hop: null, sorted: 0 });

/** Nothing has been tried and nothing is picked: the level can be chosen. */
export const isFresh = (t: Table): boolean => !isBegun(t.game) && !t.picked.length;

/**
 * The line under the title: what was said last or, when that is over, what to do. On Easy it also gives the name of a
 * basket. There can be two ways of putting it, the longer one first.
 */
export function linesOn(t: Table, item: BasketsItem): string[] {
  const named = namedIn(t.game);
  if (!t.said && t.picked.length === 4) return [FOUR_PICKED];
  if (named === null) return [t.said ?? TAP_FOUR];
  // (what has to be heard is said by itself: with the name after it there would be no room for it)
  const last = t.game.spilled.length === SPILLS[t.game.level] - 1;
  if (t.said && t.shake.loaves.length && (t.said === TOO_MANY || last)) return [t.said];
  return lookFor(item.baskets[named].name, t.said ?? (isFresh(t) ? 'Tap four.' : null));
}

/** Another level, before the first pick. */
export const atLevel = (t: Table, level: Level): Table => (isBegun(t.game) ? t : { ...t, game: { ...t.game, level } });

/** "Make it easier", in the middle of a game. */
export function ease(t: Table): Table {
  const game = easier(t.game);
  return game ? { ...t, game, said: sayEasier(game), shake: { ...t.shake, loaves: [] }, hop: null } : t;
}

/** A loaf is tapped: it is picked, or put back. A fifth one only shakes its head. */
export function tap(t: Table, at: number): Table {
  if (isOver(t.game) || !t.game.cloth.includes(at)) return t;
  if (t.picked.includes(at)) return { ...t, said: null, shake: { ...t.shake, loaves: [] }, picked: t.picked.filter(p => p !== at) };
  if (t.picked.length >= 4) return { ...t, said: TOO_MANY, shake: { turn: t.shake.turn + 1, loaves: [at] } };
  return { ...t, said: null, shake: { ...t.shake, loaves: [] }, picked: [...t.picked, at] };
}

/** "Put them back". */
export const putBack = (t: Table): Table => ({ ...t, picked: [], said: null, shake: { ...t.shake, loaves: [] } });

/** "Shuffle". What is picked stays picked. */
export function shuffle(t: Table, item: BasketsItem, seed: number): Table {
  if (isOver(t.game)) return t;
  return { ...t, shake: { ...t.shake, loaves: [] }, game: { ...t.game, cloth: shuffled(item, t.game.cloth, seed) } };
}

/** "Into the basket". */
export function intoBasket(t: Table): { table: Table; verdict: Verdict } {
  const { game, verdict } = putIn(t.game, t.picked);
  if (verdict.is === 'nothing') return { table: t, verdict };
  const said = sayAfter(verdict, game);
  if (verdict.is === 'basket') {
    return { verdict, table: { ...t, game, said, picked: lastFour(game), shake: { ...t.shake, loaves: [] }, hop: { basket: verdict.basket, before: t.game.cloth, picked: true } } };
  }
  return { verdict, table: { ...t, game, said, picked: [], shake: { turn: t.shake.turn + 1, loaves: t.picked } } };
}

/** The baskets that are full as they stand on the table, first to last: the player's, then those that filled themselves. */
export const fullOn = (t: Table): number[] => [...t.game.filled, ...(isOver(t.game) ? unfilled(t.game).slice(0, t.sorted) : [])];
/** The loaves still on the cloth. */
export const clothOn = (t: Table): number[] => {
  const full = fullOn(t);
  return t.game.cloth.filter(at => !full.includes(basketOf(at)));
};

/** After the last spill: the next basket fills itself. */
export function sortNext(t: Table): Table {
  const basket = isOver(t.game) ? unfilled(t.game)[t.sorted] : undefined;
  if (basket === undefined) return t;
  return { ...t, sorted: t.sorted + 1, hop: { basket, before: clothOn(t), picked: false } };
}
