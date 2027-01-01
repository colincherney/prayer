// The rules of Ark Stack, with no drawing and no clock: how far off the middle a pal lands goes in, and how the pile
// stands afterwards comes out. The same drops always make the same pile.
// Lengths are in the game's own units (see world.ts). The functions are marked 'worklet' because the game is played on
// the UI thread, so that a pal drops from exactly where it was seen.

import { type Level, LEVELS } from '../level';

/** What a level changes, next to the game as it always was, which is Medium: every number there is 1, and there is no wind. */
export type Feel = {
  /** How long the dove takes to cross. */
  slow: number;
  /** How far off the middle still holds. */
  room: number;
  /** How much the pile leans after a landing that was a bit off. */
  lean: number;
  /** A gust of wind about every so many seconds, or 0. It rocks the pile, and never throws anybody off. */
  gusts: number;
  /** With a screen reader: how many times the dove can move over with the same pal, or 0 for as often as you like. */
  moves: number;
};
export const FEEL: Readonly<Record<Level, Feel>> = {
  easy: { slow: 1.3, room: 1.22, lean: 0.8, gusts: 0, moves: 0 },
  medium: { slow: 1, room: 1, lean: 1, gusts: 0, moves: 0 },
  hard: { slow: 0.82, room: 0.84, lean: 1.2, gusts: 6, moves: 3 },
};

export type Pile = {
  /** How many are aboard. This is the score. */
  aboard: number;
  /** How many have gone for a swim. */
  swimming: number;
  /** How far the pile leans: 0 is upright, 1 is so far to the right (and -1 to the left) that it goes over. */
  lean: number;
  /** How much it rocks all by itself: 0 is still, 1 is as bad as it gets. */
  sway: number;
  /** Snug landings one after another. */
  run: number;
  /** How many seconds the dove takes to cross and come back. */
  pace: number;
  /** Why the game is over, once it is: three in the water, or the pile went. */
  over: '' | 'swim' | 'topple';
};

/** snug: dead centre. held: a bit off, but aboard. slid: too far off, and into the water. */
export type Landing = { how: 'snug' | 'held' | 'slid'; side: -1 | 0 | 1; pile: Pile };

/** This many in the water, and everybody swims. */
export const SWIMMERS = 3;

/** The best stack so far at each level. */
export type Bests = Readonly<Record<Level, number>>;
const count = (raw: unknown): number => (typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0);
/** From whatever was saved. Before there were levels it was one number: that was Medium. */
export const readBests = (raw: unknown): Bests => {
  const of = (level: Level) => count(raw !== null && typeof raw === 'object' ? (raw as Record<string, unknown>)[level] : level === 'medium' ? raw : 0);
  return { easy: of('easy'), medium: of('medium'), hard: of('hard') };
};
/** The best stack at any level. (The little ark on the Me tab is as tall as this.) */
export const readBest = (raw: unknown): number => Math.max(...LEVELS.map(level => readBests(raw)[level]));

const SLOWEST = 4.4;
const FASTEST = 2.2;

/** The dove hurries a little more with each one aboard, but never past a speed a person can follow. */
export function paceAt(aboard: number): number {
  'worklet';
  return FASTEST + (SLOWEST - FASTEST) * Math.exp(-aboard / 18);
}

/**
 * How far off the middle still holds, for a body this wide (half its width) on top of one this wide. The first few hold
 * nearly anywhere. After that it tightens slowly, and stops while there is still room enough.
 */
export function reachFor(below: number, above: number, aboard: number, level: Level = 'medium'): number {
  'worklet';
  const grip = (0.75 + 0.25 * Math.exp(-aboard / 30)) * (1 + 0.4 * Math.exp(-aboard / 6));
  return (11 + 0.3 * (Math.min(below, 46) + Math.min(above, 46))) * grip * FEEL[level].room;
}

/** How near the middle counts as snug. */
export function snugFor(reach: number): number {
  'worklet';
  return Math.max(5, reach * 0.3);
}

/** A tall pile is never quite still. */
function restless(aboard: number): number {
  'worklet';
  return Math.min(0.3, aboard * 0.008);
}

export function newPile(level: Level = 'medium'): Pile {
  'worklet';
  return { aboard: 0, swimming: 0, lean: 0, sway: 0, run: 0, pace: paceAt(0) * FEEL[level].slow, over: '' };
}

/** One pal comes down `off` from the middle of the one below (to the right is more than 0), where `reach` still holds. */
export function land(pile: Pile, off: number, reach: number, level: Level = 'medium'): Landing {
  'worklet';
  const feel = FEEL[level];
  const side = off > 0 ? 1 : off < 0 ? -1 : 0;
  const far = Math.abs(off) / reach;
  const next: Pile = { ...pile };

  if (far > 1) {
    // It knocks the pile a little on its way past.
    next.swimming += 1;
    next.run = 0;
    next.lean += side * 0.06;
    next.sway += 0.1;
  } else if (Math.abs(off) <= snugFor(reach)) {
    // Dead centre: everybody under it finds their balance again.
    next.aboard += 1;
    next.run += 1;
    next.lean *= 0.5;
    next.sway *= 0.55;
  } else {
    // A bit off: it leans that way, and a lean gets worse by itself. Three pals high, there is not much to lean.
    next.aboard += 1;
    next.run = 0;
    next.lean = next.lean * 1.15 + side * far * 0.6 * feel.lean * Math.min(1, 0.55 + pile.aboard * 0.06);
    next.sway = next.sway * 0.94 + far * 0.16;
  }

  next.sway = Math.min(1, Math.max(restless(next.aboard), next.sway));
  // (each one in the water also slows the dove down a little: kind to whoever needs it, and nobody has to be told)
  next.pace = paceAt(next.aboard) * feel.slow * (1 + 0.15 * next.swimming);
  if (next.swimming >= SWIMMERS) next.over = 'swim';
  else if (Math.abs(next.lean) >= 1) next.over = 'topple';
  next.lean = Math.min(1, Math.max(-1, next.lean));
  return { how: far > 1 ? 'slid' : Math.abs(off) <= snugFor(reach) ? 'snug' : 'held', side, pile: next };
}
