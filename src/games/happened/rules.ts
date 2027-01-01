// The rules of Did That Happen?: which ten cards come out and in what order, and what is kept on the phone.
// Nothing from React in here, so that the tests can run it as it is (tests/games-happened.test.cjs).

import { isRecord, savedStrings } from '@/experiments/saved';

import { mixed } from '../day';
import { forLevel, type Level, LEVELS, readLevel } from '../level';
import type { FactItem } from '../types';

/** Cards in a round. A round is shorter only when there are not that many cards in the world. */
export const ROUND = 10;
/** At Hard there is no end to the cards: this many that fool you are the end of the round. */
export const MISSES = 3;
/** At Hard, more cards are laid under the stack when it gets this low. */
const LOW = 5;
/** How many cards in a row may have the same answer. */
const IN_A_ROW = 3;
/** How many gone-by cards are remembered: far more than there are, but a limit all the same. */
const REMEMBERED = 4000;

export type Round = {
  /** The cards themselves and not their places in the pool, which change as new ones are added. */
  cards: FactItem[];
  /** What was said to each card so far: true for "It happened". */
  said: boolean[];
  /** Only once the round is over: the best score before this one, or null if there was none. */
  before?: number | null;
  /** What it is played at, when that is not Medium. */
  level?: Level;
};
export const levelOf = (round: Round): Level => round.level ?? 'medium';

/** What the game keeps on the phone. */
export type Kept = {
  /** The round on the table. One that is over is not brought back: the next visit starts with fresh cards. */
  round: Round | null;
  /** The cards that have gone by (cardId), the longest ago first. */
  seen: string[];
  /** The best score in a whole round of ten. The other levels have their own: at Hard it is how far somebody got. */
  best: number | null;
  easy: number | null;
  hard: number | null;
  /** Rounds finished. */
  rounds: number;
};

/** A short name for a card, made from its words: the cards have none of their own. */
export function cardId(card: FactItem): string {
  let a = 0x811c9dc5;
  for (let i = 0; i < card.say.length; i++) a = Math.imul(a ^ card.say.charCodeAt(i), 0x01000193);
  return (a >>> 0).toString(36);
}

const trueOnes = (cards: readonly FactItem[]): number => cards.filter(c => c.yes).length;
const between = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));
/** The pool with no card in it twice. */
const once = (pool: readonly FactItem[]): FactItem[] => [...new Map(pool.map(c => [cardId(c), c])).values()];

/**
 * The cards for the next round, not yet in order. No card comes back until the whole pool has gone by, and true ones
 * and tall tales come about half and half. (In a pool that is nearly all one or the other both cannot be had: then a
 * card of the rarer sort comes back early, so that there is never a long row of the same answer.)
 */
export function deal(pool: readonly FactItem[], seen: readonly string[], next: () => number): FactItem[] {
  const cards = once(pool);
  const gone = new Map(seen.map((id, i) => [id, i]));
  const place = new Map(cards.map(c => [c, gone.get(cardId(c)) ?? -1]));
  const ago = (c: FactItem) => place.get(c) ?? -1;
  // New cards first, mixed. Then the ones from longest ago. (Sorting leaves equals as they were, which is mixed.)
  const due = mixed(cards, next).sort((a, b) => ago(a) - ago(b));
  const fresh = due.filter(c => ago(c) < 0);
  const n = Math.min(ROUND, due.length);

  // With enough new cards only those are dealt. With too few, all of them are, and old ones make up the number.
  const enough = fresh.length >= n;
  const from = enough ? fresh : due;
  const must = enough ? [] : fresh;
  const fewest = Math.max(trueOnes(must), n - (from.length - trueOnes(from)));
  const most = Math.min(n - (must.length - trueOnes(must)), trueOnes(from));

  // True ones are taken by the share they have of what is left, so that both sorts run out at the same time. One more
  // or one less, while there are plenty, so that nobody can count to five and know the rest.
  const share = enough ? trueOnes(fresh) / fresh.length : 0.5;
  const sway = fresh.length > 3 * n ? next() * 2 - 1 : 0;
  const few = Math.max(0, Math.ceil((n - IN_A_ROW) / (IN_A_ROW + 1)));
  const wanted = between(between(Math.round(n * share + sway), fewest, most), few, n - few);
  const yes = between(wanted, n - (due.length - trueOnes(due)), trueOnes(due));
  return [...due.filter(c => c.yes).slice(0, yes), ...due.filter(c => !c.yes).slice(0, n - yes)];
}

/** The same cards in a mixed order, with no more than three in a row that have the same answer. `top` stays on top. */
export function arrange(cards: readonly FactItem[], next: () => number, top?: FactItem): FactItem[] {
  const rest = cards.filter(c => c !== top);
  const piles = [rest.filter(c => !c.yes), rest.filter(c => c.yes)].map(p => mixed(p, next));
  // After `run` of one sort, can `same` more of it and `other` of the rest be laid with no row longer than `most`?
  const fits = (same: number, other: number, run: number, most: number) => run <= most && same <= most - run + most * other && other <= most * (same + 1);
  const out: FactItem[] = top ? [top] : [];
  let last = top ? Number(top.yes) : -1;
  let run = out.length;
  // Three, unless nearly all the cards are alike: then the shortest row there can be.
  const begun = Math.max(0, last);
  let most = IN_A_ROW;
  while (!fits(piles[begun].length, piles[1 - begun].length, run, most)) most++;
  while (out.length < cards.length) {
    const wish = next() * (piles[0].length + piles[1].length) < piles[0].length ? 0 : 1;
    const after = wish === last ? run + 1 : 1;
    const ok = piles[wish].length > 0 && fits(piles[wish].length - 1, piles[1 - wish].length, after, most);
    const pick = ok ? wish : 1 - wish;
    run = pick === last ? run + 1 : 1;
    last = pick;
    out.push(piles[pick].pop()!);
  }
  return out;
}

/** The cards that have gone by, with these as the latest. */
function goneBy(seen: readonly string[], cards: readonly FactItem[]): string[] {
  const ids = new Set(cards.map(cardId));
  return [...seen.filter(id => !ids.has(id)), ...ids].slice(-REMEMBERED);
}

/**
 * Lays out a new round. Somebody's very first one is not left to luck: it is the ten cards the pool opens with, which
 * were put there for that, and the first of them is on top.
 */
export function startRound(kept: Kept, pool: readonly FactItem[], next: () => number, level: Level = 'medium'): Kept {
  const fit = forLevel(pool, level);
  const opening = level === 'medium' && kept.rounds === 0 && !kept.seen.length ? once(pool).slice(0, ROUND) : [];
  // (Unless the pool opens with ten that are nearly all alike.)
  const fair = Math.min(trueOnes(opening), opening.length - trueOnes(opening)) >= 3;
  const cards = fair ? arrange(opening, next, opening[0]) : arrange(deal(fit, kept.seen, next), next);
  if (!cards.length) return kept;
  if (level === 'medium') return { ...kept, round: { cards, said: [] }, seen: goneBy(kept.seen, cards) };
  // (at Hard nobody knows how many of them will be needed, so a card has gone by only once it has been answered)
  return { ...kept, round: { cards, said: [], level }, seen: level === 'hard' ? kept.seen : goneBy(kept.seen, cards) };
}

/** At Hard: more cards under the stack before it runs out. None that is in the round already. */
export function topUp(kept: Kept, pool: readonly FactItem[], next: () => number): Kept {
  const { round } = kept;
  if (!round || round.level !== 'hard' || isOver(round) || round.cards.length - round.said.length > LOW) return kept;
  const laid = new Set(round.cards.map(cardId));
  const more = deal(forLevel(pool, 'hard').filter(c => !laid.has(cardId(c))), kept.seen, next);
  if (!more.length) return kept;
  return { ...kept, round: { ...round, cards: [...round.cards, ...joined(round.cards, more, next)] } };
}
/** `more` in an order that goes on from `cards` without a long row of the same answer where the two meet. */
function joined(cards: readonly FactItem[], more: readonly FactItem[], next: () => number): FactItem[] {
  let best: FactItem[] = [];
  let least = Infinity;
  for (let i = 0; i < 12 && least > IN_A_ROW; i++) {
    const out = arrange(more, next);
    const row = rowOver([...cards.slice(-IN_A_ROW), ...out.slice(0, IN_A_ROW)]);
    if (row < least) [best, least] = [out, row];
  }
  return best;
}
/** The longest row of cards with the same answer. */
function rowOver(cards: readonly FactItem[]): number {
  let most = 0;
  let run = 0;
  cards.forEach((c, i) => {
    run = i && cards[i - 1].yes === c.yes ? run + 1 : 1;
    most = Math.max(most, run);
  });
  return most;
}

/** What a round can be changed to: anything before its first card has been answered, and after that only something easier. */
export const canBecome = (round: Round, level: Level): boolean => !round.said.length || LEVELS.indexOf(level) < LEVELS.indexOf(levelOf(round));
/** A run at Hard that has gone past the ten there are at the other levels. It cannot become one of theirs any more. */
export const isLong = (round: Round): boolean => round.said.length >= ROUND;

/**
 * Somebody asks for another level. Before the first card that is a new deal. In the middle of a round it can only get
 * easier: what was answered stays answered, and the cards still to come are changed for ones that suit. A long run at Hard
 * stays as it is, since how far it got is its score: then the level is for the next round.
 */
export function changeLevel(kept: Kept, level: Level, pool: readonly FactItem[], next: () => number): Kept {
  const { round } = kept;
  if (!round || isOver(round) || level === levelOf(round) || !canBecome(round, level) || isLong(round)) return kept;
  if (!round.said.length) return startRound(atRest(kept), pool, next, level);
  const done = round.cards.slice(0, round.said.length);
  const laid = new Set(done.map(cardId));
  const fresh = deal(forLevel(pool, level).filter(c => !laid.has(cardId(c))), atRest(kept).seen, next);
  // As many as are missing from ten, about half of them true.
  const want = ROUND - done.length;
  const half = Math.min(trueOnes(fresh), Math.max(want - (fresh.length - trueOnes(fresh)), Math.round(want / 2)));
  const rest = [...fresh.filter(c => c.yes).slice(0, half), ...fresh.filter(c => !c.yes).slice(0, want - half)];
  if (!rest.length) return kept;
  const cards = [...done, ...joined(done, rest, next)];
  const changed: Round = { cards, said: round.said };
  if (level !== 'medium') changed.level = level;
  return { ...kept, round: changed, seen: goneBy(atRest(kept).seen, cards) };
}
/** The cards that were laid out but never came up have not gone by. (At Hard they were not counted to begin with.) */
function atRest(kept: Kept): Kept {
  if (!kept.round || kept.round.level === 'hard') return kept;
  const waiting = new Set(kept.round.cards.slice(kept.round.said.length).map(cardId));
  return { ...kept, seen: kept.seen.filter(id => !waiting.has(id)) };
}

export const wasRight = (round: Round, i: number): boolean => round.said[i] === round.cards[i]?.yes;
export const scoreOf = (round: Round): number => round.said.filter((_, i) => wasRight(round, i)).length;
/** How many more can fool you before a round at Hard is over. */
export const missesLeft = (round: Round): number => MISSES - (round.said.length - scoreOf(round));
export const isOver = (round: Round): boolean => round.said.length >= round.cards.length || (round.level === 'hard' && missesLeft(round) <= 0);
/** How many in a row have been right, up to and with card `i`. */
export function rowAt(round: Round, i: number): number {
  let n = 0;
  while (n <= i && wasRight(round, i - n)) n++;
  return n;
}
export const missedIn = (round: Round): FactItem[] => round.cards.filter((_, i) => i < round.said.length && !wasRight(round, i));

/** Says "It happened" (true) or "Tall tale" (false) to the card on top. The last answer also counts the round. */
export function answer(kept: Kept, yes: boolean): Kept {
  if (!kept.round || isOver(kept.round)) return kept;
  const round: Round = { ...kept.round, said: [...kept.round.said, yes] };
  const seen = round.level === 'hard' ? goneBy(kept.seen, [round.cards[round.said.length - 1]]) : kept.seen;
  if (!isOver(round)) return { ...kept, round, seen };
  const own = BEST[levelOf(round)];
  const before = kept[own];
  // A short round (a tiny pool) is not held up against the best out of ten.
  const counts = round.level === 'hard' || round.cards.length === ROUND;
  return { ...kept, round: { ...round, before }, seen, [own]: counts ? Math.max(before ?? 0, scoreOf(round)) : before, rounds: kept.rounds + 1 };
}
/** Where each level's best is kept. */
const BEST: Readonly<Record<Level, 'easy' | 'best' | 'hard'>> = { easy: 'easy', medium: 'best', hard: 'hard' };

/* ------------------------------ reading it back ------------------------------ */

const isText = (v: unknown, most: number): v is string => typeof v === 'string' && v.trim() !== '' && v.length <= most;
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;

function readRound(v: unknown): Round | null {
  if (!isRecord(v) || !Array.isArray(v.cards) || !Array.isArray(v.said)) return null;
  const cards = v.cards.filter((c): c is FactItem => isRecord(c) && isText(c.say, 300) && typeof c.yes === 'boolean' && isText(c.why, 400) && isText(c.ref, 80));
  const said = v.said.filter((s): s is boolean => typeof s === 'boolean');
  const level = readLevel(v.level);
  const round: Round = { cards: cards.map(({ say, yes, why, ref }) => ({ say, yes, why, ref })), said };
  if (level !== 'medium') round.level = level;
  // One bad card, or a round that is over (or longer than its cards), and a new one is dealt instead.
  if (cards.length !== v.cards.length || said.length !== v.said.length || cards.length > (level === 'hard' ? REMEMBERED : ROUND) || isOver(round)) return null;
  return round;
}

/** What was saved, whatever it was: anything that does not make sense is left behind. */
export function readKept(raw: unknown): Kept {
  const v = isRecord(raw) ? raw : {};
  return {
    round: readRound(v.round),
    seen: [...new Set(savedStrings(v.seen).filter(id => id.length <= 12))].slice(-REMEMBERED),
    best: isCount(v.best) && v.best <= ROUND ? v.best : null,
    easy: isCount(v.easy) && v.easy <= ROUND ? v.easy : null,
    hard: isCount(v.hard) ? v.hard : null,
    rounds: isCount(v.rounds) ? v.rounds : 0,
  };
}
