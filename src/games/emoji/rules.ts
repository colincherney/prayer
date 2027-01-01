// The rules of Emoji Stories: which stories come next, what an answer is worth, what is said about it, and what is kept
// on the phone. No React here: the tests run this file as it is (tests/games-emoji.test.cjs).

import { isRecord, savedStrings } from '@/experiments/saved';

import { mixed, stream } from '../day';
import { forLevel, LEVELS, levelWord, readLevel, type Level } from '../level';
import type { EmojiItem } from '../types';
import { split } from './split';

/** How many stories are in a round. Fewer only when there are not that many in the world yet. */
export const ROUND = 8;
/** How many stories back the phone remembers. Far more than there are, so this only stops the list growing for ever. */
const MEMORY = 1500;
/**
 * The stories come in the order of how well they are known (src/games/packs/emoji.ts), with any added later at the end.
 * Somebody who is new here begins with the ones nearly everybody knows: how many of them are in play, by how many
 * stories they have had.
 */
const inPlay = (had: number): number => (had === 0 ? 24 : had < 24 ? 56 : Infinity);

/**
 * Easy, Medium and Hard. On Easy all the pictures come out together, and one of the wrong titles stays away. On Hard the
 * last two pictures, which are often the ones that give it away, hide until the story has been named.
 */
export const HIDING = 2;
/** What the choice says about each of them. `still`: with reduced motion the pictures do not come out one by one. */
export const levelSays = (still: boolean): Readonly<Record<Level, string>> => ({
  easy: 'All the pictures at once, and three titles.',
  medium: still ? 'All the pictures at once, and four titles.' : 'One picture at a time, and four titles.',
  hard: 'Two pictures hide until you answer.',
});

/** What somebody said a story was, and how many of its pictures were out when they said it. `of`: how many would have come, when some were hiding. */
export type Answer = { pick: string; out: number; of?: number };

export type Round = {
  /** The stories of this round, kept whole: there may be different ones in the app by the time it is finished. */
  items: EmojiItem[];
  /** Puts the four titles in an order, always the same one. */
  seed: number;
  /** Which story is on the stage. */
  at: number;
  /** How many of its pictures have come out. */
  out: number;
  /** One for each story so far. The story on the stage has one as soon as it is named. */
  answers: Answer[];
  /** It keeps the level it began with, or an easier one. */
  level: Level;
};

/** What is kept on the phone. */
export type Kept = {
  /** The stories this phone has had, the longest ago first. */
  seen: string[];
  /** The round being played, if there is one. */
  round: Round | null;
  /** The first story that was ever named early: there the little extra is said in words, and after that it is only +1. */
  first: string;
};

/* ------------------------------ the stories ------------------------------ */

const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** A story by its name alone, so that two ways of telling it count as one story. */
export const storyKey = (title: string): string => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const pictures = (item: EmojiItem): string[] => split(item.emoji);
/** How many of its pictures come out before it has been named. */
export const coming = (item: EmojiItem, level: Level): number => (level === 'hard' ? Math.max(1, pictures(item).length - HIDING) : pictures(item).length);

/** Whether this can be put on the stage at all. Anything that cannot is passed over, never shown half-broken. */
export function playable(v: unknown): v is EmojiItem {
  if (!isRecord(v) || !isText(v.emoji) || !isText(v.title) || !isText(v.line) || !isText(v.ref)) return false;
  const n = split(v.emoji).length;
  if (n < 2 || n > 6) return false;
  if (!Array.isArray(v.wrong) || v.wrong.length !== 3 || !v.wrong.every(isText)) return false;
  return new Set([v.title, ...v.wrong].map(storyKey)).size === 4;
}

/** How many stories a round will have. */
export const roundSize = (pool: readonly EmojiItem[]): number => Math.min(ROUND, new Set(pool.filter(playable).map(i => storyKey(i.title))).size);

/** The stories that suit a level. On Hard there have to be some pictures left once two are hiding. */
function suits(pool: readonly EmojiItem[], level: Level): readonly EmojiItem[] {
  const fit = forLevel(pool.filter(playable), level);
  const long = level === 'hard' ? fit.filter(i => pictures(i).length >= HIDING * 2) : fit;
  return roundSize(long) === ROUND ? long : fit;
}

/* ------------------------------ dealing ------------------------------ */

/**
 * A new round, and what has been seen once it has been played. Stories this phone has never had come first, the better
 * known before the less known, so that the show gets harder as it goes. After them come the ones it had longest ago, so
 * nothing comes back until everything else has been on the stage. (When there are too few to fill a round, all of them
 * are in every round, in a new order each time.)
 * Null when there is nothing to play with.
 */
export function deal(pool: readonly EmojiItem[], seen: readonly string[], seed: number, level: Level = 'medium'): { round: Round; seen: string[] } | null {
  const next = stream(seed);
  const stories = new Map<string, EmojiItem[]>();
  for (const item of suits(pool, level)) {
    const key = storyKey(item.title);
    stories.set(key, [...(stories.get(key) ?? []), item]);
  }
  if (!stories.size) return null;

  const had = new Set(seen);
  const old = seen.filter(k => stories.has(k));
  const all = [...stories.keys()];
  // (nobody picks Hard to begin with the ones that everybody knows)
  const fresh = mixed(all.slice(0, level === 'hard' ? Infinity : inPlay(old.length)).filter(k => !had.has(k)), next).slice(0, ROUND);
  let keys = [...all.filter(k => fresh.includes(k)), ...old].slice(0, ROUND);
  if (stories.size <= ROUND) {
    keys = mixed(keys, next);
    // not the very story the last round ended on
    if (keys.length > 1 && keys[0] === old[old.length - 1]) keys = [...keys.slice(1), keys[0]];
  }

  const dealt = new Set(keys);
  const items = keys.map(k => {
    const ways = stories.get(k)!;
    return ways[Math.floor(next() * ways.length)];
  });
  return {
    round: { items, seed, at: 0, out: 0, answers: [], level },
    // a story that is not in the app today is still remembered: it may be back tomorrow
    seen: [...seen.filter(k => !dealt.has(k)), ...keys].slice(-MEMORY),
  };
}

/* ------------------------------ playing ------------------------------ */

export const storyNow = (r: Round): EmojiItem => r.items[r.at];
export const answerNow = (r: Round): Answer | undefined => r.answers[r.at];
export const isLast = (r: Round): boolean => r.at >= r.items.length - 1;
/** Every story has been named. */
export const isOver = (r: Round): boolean => r.answers.length >= r.items.length;

/**
 * The titles to choose from, in an order that never changes for this round. On Easy one of the wrong ones is left out,
 * and the others stand as they did: so it can be made easier with a story on the stage.
 */
export function titlesOf({ title, wrong }: EmojiItem, seed: number, at: number, level: Level = 'medium'): string[] {
  const next = stream(seed + Math.imul(at + 1, 7919));
  const four = mixed([title, ...wrong], next);
  if (level !== 'easy') return four;
  const away = wrong[Math.floor(next() * wrong.length)];
  return four.filter(t => t !== away);
}
export const titles = (r: Round): string[] => titlesOf(storyNow(r), r.seed, r.at, r.level);

/** One more picture comes out. On Easy all of them do. */
export function popOut(r: Round): Round {
  const most = coming(storyNow(r), r.level);
  return answerNow(r) || r.out >= most ? r : { ...r, out: r.level === 'easy' ? most : r.out + 1 };
}

/** Says which story it is. `out` is how many pictures they could see. A second try changes nothing. */
export function guess(r: Round, pick: string, out = r.out): Round {
  if (answerNow(r)) return r;
  const all = pictures(storyNow(r)).length;
  const of = coming(storyNow(r), r.level);
  return { ...r, out, answers: [...r.answers, of < all ? { pick, out, of } : { pick, out }] };
}

/** The same round at an easier level. It never gets harder, what has been named already counts as it did, and once every story has been named it stays what it was. */
export const eased = (r: Round, level: Level): Round => (!isOver(r) && LEVELS.indexOf(level) < LEVELS.indexOf(r.level) ? { ...r, level } : r);
/** The level under this one, or null when there is none. */
export const easier = (level: Level): Level | null => LEVELS[LEVELS.indexOf(level) - 1] ?? null;
/** Two in a row got away, and there are more to come: now is the moment to offer an easier level. */
export function couldBeEasier(r: Round): boolean {
  return r.level !== 'easy' && !isLast(r) && r.answers.length >= 2 && marks(r).slice(0, r.answers.length).slice(-2).every(m => m === 'wrong');
}

/** On to the next story. The last one stays where it is. */
export function onward(r: Round): Round {
  return !answerNow(r) || isLast(r) ? r : { ...r, at: r.at + 1, out: 0 };
}

/* ------------------------------ what it is worth ------------------------------ */

/** early: right, before the last picture was out (the last one that was going to come, that is). */
export type Mark = 'early' | 'right' | 'wrong';

export function markOf(item: EmojiItem, a: Answer): Mark {
  if (a.pick !== item.title) return 'wrong';
  return a.out < (a.of ?? pictures(item).length) ? 'early' : 'right';
}

/** How each story went, and null for the ones still to come. */
export const marks = (r: Round): (Mark | null)[] => r.items.map((item, i) => (r.answers[i] ? markOf(item, r.answers[i]) : null));

/** One for each story named, and a little extra for each one named early. */
export function score(r: Round): { right: number; of: number; extra: number } {
  const all = marks(r);
  return { right: all.filter(m => m === 'right' || m === 'early').length, of: r.items.length, extra: all.filter(m => m === 'early').length };
}

/* ------------------------------ what is said ------------------------------ */

const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const YES = ['That is the one.', 'Yes, that is it.', 'Right you are.', 'You know this one.'];
const NO = ['A good guess. It was this one.', 'So close. It was this one.', 'Easy to mix up. It was this one.', 'Not quite. It was this one.'];

/** A few words as soon as a story is named. `turn` keeps them from being the same each time. */
export function wordsFor(item: EmojiItem, a: Answer, turn: number): string {
  const mark = markOf(item, a);
  if (mark === 'wrong') return NO[turn % NO.length];
  if (mark === 'right') return YES[turn % YES.length];
  return a.out < 1 ? 'No pictures at all. What a guess.' : `You only needed ${COUNT[a.out] ?? a.out}.`;
}

/** All of it in one breath, for a screen reader: how it went, which story it was, and the story. */
export const aloud = (item: EmojiItem, a: Answer, turn: number): string => `${wordsFor(item, a, turn)}${markOf(item, a) === 'early' ? ' One extra.' : ''} ${item.title}. ${item.line}`;

/** Under the curtain of a round that is waiting: how much of it is left. */
export function leftOver(r: Round): string {
  const left = r.items.length - r.answers.length;
  const n = COUNT[left] ?? String(left);
  return left < 1 ? 'Only the bow is left.' : `${n[0].toUpperCase()}${n.slice(1)} ${left === 1 ? 'story' : 'stories'} to go.`;
}

const NONE = 'None this time. That is all right: the disciples had to ask what the story meant, too.';
/**
 * One sentence for each score out of eight. What they say is so: the disciples ask (Luke 8:9), a party for one found
 * sheep (Luke 15:6), two are better than one (Ecclesiastes 4:9), the gifts (Matthew 2:11), four men and a roof
 * (Mark 2:3-4), five loaves and two fishes (Matthew 14:17-21), rest on the seventh day (Genesis 2:2), and the seventh
 * time around Jericho (Joshua 6:16-20).
 */
const OF_EIGHT = [
  NONE,
  'In Luke 15, finding just one is a good enough reason for a party.',
  'Two are better than one. It says so in Ecclesiastes.',
  'Three, like the gifts of the wise men. A fine thing to turn up with.',
  'Four friends once got a man through a roof. Four stories is good going, too.',
  'Five loaves and two fish once fed a whole crowd. Five stories is a feast, too.',
  'One more and it would have been time to rest.',
  'Seven times around is when the walls of Jericho came down, too.',
  'Even the sheep in the back row are standing up to clap.',
];

/** What the last page says about a score. */
export function verdict({ right, of }: { right: number; of: number }): string {
  if (of === ROUND) return OF_EIGHT[Math.max(0, Math.min(ROUND, right))];
  if (right <= 0) return NONE;
  return right >= of ? OF_EIGHT[ROUND] : 'You found some, and the rest are still hiding. They will turn up.';
}

/**
 * What goes to a friend: one row of pictures to guess at, the score, and where to get the app. It never says what any
 * of the stories are. The row is one they got right, if there is one, so that they know the answer when asked.
 */
export function shareText(r: Round, url: string): string {
  const all = marks(r);
  const got = r.items.filter((_, i) => all[i] === 'right' || all[i] === 'early');
  const from = got.length ? got : r.items;
  const row = pictures(from[Math.floor(stream(r.seed + 1)() * from.length)]).join('');
  const { right, of } = score(r);
  return `${row} ... can you name it?\n\nI got ${right} of ${of} in Emoji Stories${levelWord(r.level)}${right ? '' : ', so I need your help'}.\n${url}`;
}

/* ------------------------------ what is kept ------------------------------ */

const isWhole = (v: unknown, from: number, to: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= from && v <= to;

function readRound(raw: unknown): Round | null {
  if (!isRecord(raw)) return null;
  const { items, seed, at, out, answers } = raw;
  if (!Array.isArray(items) || items.length < 1 || items.length > ROUND || !items.every(playable)) return null;
  if (!isWhole(seed, 0, 0xffffffff) || !isWhole(at, 0, items.length - 1) || !isWhole(out, 0, pictures(items[at]).length)) return null;
  // every story before this one has an answer, and this one may have
  if (!Array.isArray(answers) || (answers.length !== at && answers.length !== at + 1)) return null;
  const given: Answer[] = [];
  for (const [i, a] of answers.entries()) {
    const item = items[i];
    if (!isRecord(a) || typeof a.pick !== 'string' || ![item.title, ...item.wrong].includes(a.pick) || !isWhole(a.out, 0, pictures(item).length)) return null;
    if (a.of !== undefined && !isWhole(a.of, 1, pictures(item).length)) return null;
    given.push(a.of === undefined ? { pick: a.pick, out: a.out } : { pick: a.pick, out: a.out, of: a.of });
  }
  // (a round from before there were levels is a Medium one)
  return { items, seed, at, out, answers: given, level: readLevel(raw.level) };
}

/** What was saved, or as much of it as makes sense. A round with anything odd about it is dropped and a new one begins. */
export function readKept(raw: unknown): Kept {
  const v = isRecord(raw) ? raw : {};
  return { seen: [...new Set(savedStrings(v.seen))].slice(-MEMORY), round: readRound(v.round), first: typeof v.first === 'string' ? v.first : '' };
}
