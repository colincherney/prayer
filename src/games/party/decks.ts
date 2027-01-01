// What a party game is played with: the puzzles (src/games/types.ts) turned into one game's worth of questions, or of
// lines and cards. The same seed deals the same game. Nothing comes twice in one game, and what earlier games in the
// room have used comes again only when there is nothing else left.
// Plain TypeScript, no React: the tests run it as it is.

import { mixed, stream } from '../day';
import { forLevel, type Level } from '../level';
import type { EmojiItem, FactItem, PotcardItem, PotlineItem, RoadItem, WhoItem } from '../types';
import { ROUNDS, type Deal, type Deck } from './engine';
import type { Ask, PartyGame } from './types';

/** All the puzzles there are to deal from. */
export type Pools = {
  who: readonly WhoItem[];
  fact: readonly FactItem[];
  emoji: readonly EmojiItem[];
  potline: readonly PotlineItem[];
  potcard: readonly PotcardItem[];
  road: readonly RoadItem[];
};

/** Who Am I? offers this many names to choose from: fewer than when you play alone, as everyone is reading at once. */
const NAMES: Readonly<Record<Level, number>> = { easy: 4, medium: 4, hard: 5 };
/** And Emoji Stories this many titles. */
const TITLES: Readonly<Record<Level, number>> = { easy: 3, medium: 4, hard: 6 };
/** Easy and Hard have a part of the puzzles each. They need this many for a few games, or they have all of them. */
const ENOUGH: Readonly<Record<Exclude<PartyGame, 'potluck'>, number>> = { whoami: 15, happened: 24, emoji: 18, crossroads: 4 };
export const WHO = 'Who am I?';
/** The two answers in Did That Happen?, always in this order. */
export const HAPPENED: readonly [string, string] = ['It happened', 'Tall tale'];

type Next = () => number;

/** `n` things out of a list in a mixed order, no two the same, those not used before first. */
function pick<T>(list: readonly T[], n: number, keyOf: (x: T) => string, avoid: ReadonlySet<string>, next: Next): T[] {
  const seen = new Set<string>();
  const each = mixed(list, next).filter(x => {
    const key = keyOf(x);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return [...each.filter(x => !avoid.has(keyOf(x))), ...each.filter(x => avoid.has(keyOf(x)))].slice(0, n);
}

/** The right answer among some wrong ones, mixed up. */
function choices(right: string, wrong: readonly string[], n: number, next: Next): { options: string[]; answer: number } {
  const others = mixed([...new Set(wrong)].filter(w => w !== right), next).slice(0, n - 1);
  const options = mixed([right, ...others], next);
  return { options, answer: options.indexOf(right) };
}

/** True lines and tall tales in about equal number, so that always saying the same thing does not win. */
function facts(list: readonly FactItem[], n: number, avoid: ReadonlySet<string>, next: Next): FactItem[] {
  const key = (x: FactItem) => x.say;
  const wanted = Math.floor(n / 2) - 1 + Math.floor(next() * 3);
  const so = pick(list.filter(x => x.yes), n, key, avoid, next);
  const tall = pick(list.filter(x => !x.yes), n, key, avoid, next);
  const yes = Math.min(so.length, Math.max(wanted, n - tall.length));
  return mixed([...so.slice(0, yes), ...tall.slice(0, n - yes)], next);
}

const whoAsk = (x: WhoItem, n: number, next: Next): Ask => ({ show: 'clues', text: WHO, lines: [...x.clues], ...choices(x.name, x.wrong, n, next), why: x.about, ref: x.ref });
const factAsk = (x: FactItem): Ask => ({ show: 'words', text: x.say, options: [...HAPPENED], answer: x.yes ? 0 : 1, why: x.why, ref: x.ref });
function emojiAsk(x: EmojiItem, n: number, all: readonly EmojiItem[], next: Next): Ask {
  // a story comes with three titles it could be taken for. Any more are those of other stories.
  const more = n - 1 - x.wrong.length;
  const others = more > 0 ? mixed([...new Set(all.map(o => o.title))].filter(t => t !== x.title && !x.wrong.includes(t)), next).slice(0, more) : [];
  return { show: 'emoji', text: x.emoji, ...choices(x.title, [...x.wrong, ...others], n, next), why: x.line, ref: x.ref };
}

/** One game's worth, or null when there is nothing to play it with. */
export function dealFrom(pools: Pools, game: PartyGame, seed: number, avoided: readonly string[] = [], level: Level = 'medium'): Deck | null {
  const next = stream(Math.imul(seed | 0, 48271) + game.length * 131);
  const avoid = new Set(avoided);
  const n = ROUNDS[game];
  const none = { game, asks: [], lines: [], cards: [] };
  if (game === 'whoami') {
    const items = pick(forLevel(pools.who, level, ENOUGH.whoami), n, x => x.name, avoid, next);
    return items.length ? { ...none, asks: items.map(x => whoAsk(x, NAMES[level], next)), used: items.map(x => x.name) } : null;
  }
  if (game === 'happened') {
    const items = facts(forLevel(pools.fact, level, ENOUGH.happened), n, avoid, next);
    return items.length ? { ...none, asks: items.map(factAsk), used: items.map(x => x.say) } : null;
  }
  if (game === 'emoji') {
    const items = pick(forLevel(pools.emoji, level, ENOUGH.emoji), n, x => x.emoji, avoid, next);
    return items.length ? { ...none, asks: items.map(x => emojiAsk(x, TITLES[level], pools.emoji, next)), used: items.map(x => x.emoji) } : null;
  }
  if (game === 'potluck') {
    const lines = pick(pools.potline, n, x => x.line, avoid, next).map(x => x.line);
    // Every card is in the pile. Those of earlier games are at the bottom of it.
    const cards = pick(pools.potcard, pools.potcard.length, x => x.card, avoid, next).map(x => x.card);
    return lines.length && cards.length ? { ...none, lines, cards, used: [...lines, ...cards.slice(0, 60)] } : null;
  }
  const road = pick(forLevel(pools.road, level, ENOUGH.crossroads), 1, x => x.title, avoid, next)[0];
  if (!road) return null;
  const asks = road.steps.map((s): Ask => ({ show: 'story', text: s.ask, options: s.options.map(o => o.say), then: s.options.map(o => o.then) }));
  return { ...none, asks, title: road.title, start: road.start, truth: road.truth, ref: road.ref, used: [road.title] };
}

/** Every line there can be on a page of a game that was dealt from these. A guest's phone shows no others (messages.ts). */
export const linesOf = (p: Pools): ReadonlySet<string> =>
  new Set([
    WHO,
    ...HAPPENED,
    ...p.who.flatMap(x => [x.name, ...x.clues, ...x.wrong, x.about, x.ref]),
    ...p.fact.flatMap(x => [x.say, x.why, x.ref]),
    ...p.emoji.flatMap(x => [x.emoji, x.title, ...x.wrong, x.line, x.ref]),
    ...p.potline.map(x => x.line),
    ...p.potcard.map(x => x.card),
    ...p.road.flatMap(x => [x.title, x.ref, x.start, x.truth, ...x.steps.flatMap(s => [s.ask, ...s.options.flatMap(o => [o.say, o.then])])]),
  ]);

/** A dealer for one room (engine.ts asks it for a deck when a game starts). */
export const dealer = (pools: () => Pools): Deal => (game, seed, avoid, level) => dealFrom(pools(), game, seed, avoid, level);
