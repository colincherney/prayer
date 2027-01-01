// Two by Two: the rules. Turn two cards over; if they are the same animal, the pair goes aboard the ark. A round is
// over when everyone is aboard. Turns are counted, never time.
// Plain TypeScript with no React in it, so that the tests run it as it is.

import { isRecord } from '@/experiments/saved';

import { mixed } from '../day';
import type { Level } from '../level';

export const ANIMALS = [
  'elephant',
  'giraffe',
  'zebra',
  'hippo',
  'turtle',
  'penguin',
  'owl',
  'fox',
  'bear',
  'frog',
  'camel',
  'hedgehog',
  'otter',
  'flamingo',
  'snail',
  'sheep',
] as const;
export type AnimalId = (typeof ANIMALS)[number];

/** What two of them are called. */
export const TWO_OF: Record<AnimalId, string> = {
  elephant: 'elephants',
  giraffe: 'giraffes',
  zebra: 'zebras',
  hippo: 'hippos',
  turtle: 'turtles',
  penguin: 'penguins',
  owl: 'owls',
  fox: 'foxes',
  bear: 'bears',
  frog: 'frogs',
  camel: 'camels',
  hedgehog: 'hedgehogs',
  otter: 'otters',
  flamingo: 'flamingos',
  snail: 'snails',
  sheep: 'sheep',
};

/** How many come. That is this game's Easy, Medium and Hard: each keeps a round and a best of its own. */
export type SizeId = 'few' | 'boatload' | 'everybody';
export type Size = { id: SizeId; level: Level; name: string; pairs: number };
export const SIZES: readonly Size[] = [
  { id: 'few', level: 'easy', name: 'A few', pairs: 6 },
  { id: 'boatload', level: 'medium', name: 'A boatload', pairs: 10 },
  { id: 'everybody', level: 'hard', name: 'Everybody', pairs: 15 },
];
export const sizeOf = (id: SizeId): Size => SIZES.find(s => s.id === id) ?? SIZES[0];

export type Round = {
  size: SizeId;
  /** The animal on each card, in the order the cards lie. */
  cards: readonly AnimalId[];
  /** Who is on the ark, in the order they were found. Their cards are gone from the board. */
  aboard: readonly AnimalId[];
  /** The cards turned over at the moment: none, one or two. */
  up: readonly number[];
  /** Two cards turned over make one turn. */
  turns: number;
  /** Turns since somebody last came aboard (or since the start). Noah speaks up when it has been quiet for a while. */
  quiet: number;
};

/** A new round: the animals picked at random, two cards of each, laid out at random. `next` gives numbers from 0 to 1. */
export function deal(size: SizeId, next: () => number): Round {
  const guests = mixed(ANIMALS, next).slice(0, sizeOf(size).pairs);
  return { size, cards: mixed([...guests, ...guests], next), aboard: [], up: [], turns: 0, quiet: 0 };
}

/** Whether this card has left the board, its animal being on the ark. */
export const isGone = (round: Round, i: number): boolean => round.aboard.includes(round.cards[i]);

/** Whether the two cards showing are a pair. */
export const isPair = (round: Round): boolean => round.up.length === 2 && round.cards[round.up[0]] === round.cards[round.up[1]];

/** Somebody has turned a card over in it. */
export const isBegun = (round: Round): boolean => round.turns > 0 || round.up.length > 0;

/** Everyone is aboard. */
export const isDone = (round: Round): boolean => round.aboard.length === sizeOf(round.size).pairs;

/** What comes of two cards showing: a pair goes aboard, anything else is turned back. With fewer showing, nothing. */
export function settle(round: Round): Round {
  if (round.up.length < 2) return round;
  return isPair(round) ? { ...round, aboard: [...round.aboard, round.cards[round.up[0]]], up: [], quiet: 0 } : { ...round, up: [] };
}

/**
 * Turn card `i` over. Hands back the very same round when there is nothing to turn: a card already showing, one that is
 * gone, or one that never was.
 * No more than two ever show. A third card tapped while two are up does not wait for them: they are settled first
 * (aboard, or back over), and then it is turned.
 */
export function turn(round: Round, i: number): Round {
  if (!(i in round.cards) || round.up.includes(i) || isGone(round, i)) return round;
  const now = settle(round);
  const up = [...now.up, i];
  return up.length < 2 ? { ...now, up } : { ...now, up, turns: now.turns + 1, quiet: now.quiet + 1 };
}

/** On the biggest board everybody comes but one pair. That pair got there early: they are on the ark from the start. */
export function early(round: Round): AnimalId | null {
  return round.size === 'everybody' ? (ANIMALS.find(a => !round.cards.includes(a)) ?? null) : null;
}

/* ------------------------------ what is kept on the phone ------------------------------ */

export type Saved = {
  /** The round in progress for each size, if there is one. */
  rounds: Record<SizeId, Round | null>;
  /** The fewest turns a round of each size has taken. */
  best: Record<SizeId, number | null>;
};

/** What is kept, with this round as it stands now. Hands back the very same object when that changes nothing. */
export function keep(saved: Saved, round: Round): Saved {
  const { size } = round;
  // the last pair is as good as aboard the moment it is turned over
  if (!isDone(settle(round))) {
    // (a board nobody has touched is nothing to come back to)
    const now = isBegun(round) ? round : null;
    return saved.rounds[size] === now ? saved : { ...saved, rounds: { ...saved.rounds, [size]: now } };
  }
  const best = saved.best[size];
  const record = best === null || round.turns < best;
  if (!record && saved.rounds[size] === null) return saved;
  return { rounds: { ...saved.rounds, [size]: null }, best: record ? { ...saved.best, [size]: round.turns } : saved.best };
}

const count = (v: unknown): number | null => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null);

/** A saved round, or null for anything that could not be one (or that is over). */
export function readRound(raw: unknown, size: SizeId): Round | null {
  if (!isRecord(raw) || !Array.isArray(raw.cards)) return null;
  const pairs = sizeOf(size).pairs;
  const cards = raw.cards.filter((a): a is AnimalId => (ANIMALS as readonly unknown[]).includes(a));
  if (cards.length !== pairs * 2 || raw.cards.length !== cards.length || cards.some(a => cards.filter(b => b === a).length !== 2)) return null;
  const aboard = Array.isArray(raw.aboard) ? cards.filter((a, i) => cards.indexOf(a) === i && (raw.aboard as unknown[]).includes(a)) : [];
  // in the order they were found, which is the order they stand in on the ark
  if (Array.isArray(raw.aboard)) aboard.sort((a, b) => (raw.aboard as unknown[]).indexOf(a) - (raw.aboard as unknown[]).indexOf(b));
  const turns = Math.max(count(raw.turns) ?? 0, aboard.length);
  const base: Round = { size, cards, aboard, up: [], turns, quiet: Math.min(count(raw.quiet) ?? 0, turns) };
  const up = Array.isArray(raw.up) ? [...new Set(raw.up)].filter((i): i is number => typeof i === 'number' && i in cards && !isGone(base, i)) : [];
  const round = settle({ ...base, up: up.length > 2 ? [] : up });
  return isDone(round) ? null : round;
}

/** Everything this game keeps, from whatever was saved. Copes with anything at all. */
export function readSaved(raw: unknown): Saved {
  const rounds = isRecord(raw) && isRecord(raw.rounds) ? raw.rounds : {};
  const best = isRecord(raw) && isRecord(raw.best) ? raw.best : {};
  // nobody can do it in fewer turns than there are pairs
  const least = (size: Size) => {
    const n = count(best[size.id]);
    return n !== null && n >= size.pairs ? n : null;
  };
  const each = <T,>(f: (s: Size) => T) => Object.fromEntries(SIZES.map(s => [s.id, f(s)])) as Record<SizeId, T>;
  return { rounds: each(s => readRound(rounds[s.id], s.id)), best: each(least) };
}
