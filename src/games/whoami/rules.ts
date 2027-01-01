// Who Am I?: how the game goes, with nothing of the screen in it, so that the tests can run it as it is.
//
// Somebody stands under a cloth. They have five clues to tell, the hardest first, and the first is out from the start.
// A wrong name brings out the next clue, and so does asking for one. Once all five are out a wrong name is only crossed
// out: guessing is free, also for somebody who reads every clue first. It ends when they are named, or when theirs is the
// only name left, and then you are told. That is Medium. On Easy two clues are out from the start, and there are four
// names and not six. On Hard there is one guess: clues may be asked for, but the first wrong name ends it.

import { isDay, isRecord } from '@/experiments/saved';
import { findBibleReference, parseBibleReference } from '@/lib/bibleReferences';

import { dayNumber, mixed, stream, turnFor } from '../day';
import { LEVEL_NAMES, LEVELS, levelWord, type Level, readLevel } from '../level';
import type { WhoItem } from '../types';

/** How many clues each person has. */
export const CLUES = 5;

export type Play = {
  /** The whole person, kept with the game, so that a game half played is the same one when you come back to it. */
  who: WhoItem;
  /** How many clues are out, from 1 to 5. */
  out: number;
  /** The names tapped that were not the one, in the order they were tapped. */
  missed: string[];
  /** How it ended. named: you got it. told: it was somebody else, and there was no guess left. */
  end?: 'named' | 'told';
  /** Left out for Medium, which is how everybody played before there was a choice. */
  level?: 'easy' | 'hard';
  /** Easy: the names that have been taken away. */
  away?: string[];
};

export const levelOf = (play: Play): Level => play.level ?? 'medium';
/** How many clues are out from the start. */
const startOf = (level: Level): number => (level === 'easy' ? 2 : 1);
/** What each level means, short enough for one row on the smallest phone. */
export const SAYS: Readonly<Record<Level, string>> = {
  easy: 'Two clues to start, and four names.',
  medium: 'A wrong name brings the next clue.',
  hard: 'One guess only. Clues are free.',
};

/** Whether two puzzles are the same one: the same person, telling the same clues. */
export const samePerson = (a: WhoItem, b: WhoItem): boolean => a.name === b.name && a.clues[0] === b.clues[0];

/** A number that is always the same for the same words. */
export function seedOf(words: string): number {
  let h = 2166136261;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The six names to choose from. They stand in a mixed-up order that is always the same for the same person. */
export function namesFor(who: WhoItem): string[] {
  const all = [who.name, ...who.wrong].sort();
  return mixed(all, stream(seedOf(`${all.join('|')}|${who.clues[0]}`)));
}
/** The names there are in a game: the six, less the ones that have been taken away. */
export const namesIn = (play: Play): string[] => namesFor(play.who).filter(n => !play.away?.includes(n));

/** Two names that are not the one, to take away: the same two for everybody. One wrong name that can be tapped stays. */
function awayFrom(who: WhoItem, missed: readonly string[]): string[] {
  const open = mixed([...who.wrong].sort(), stream(seedOf(`easy|${who.name}|${who.clues[0]}`))).filter(n => !missed.includes(n));
  return open.slice(0, Math.min(2, open.length - 1));
}

export function begin(who: WhoItem, level: Level = 'medium'): Play {
  const play: Play = { who, out: startOf(level), missed: [] };
  return level === 'medium' ? play : level === 'easy' ? { ...play, level, away: awayFrom(who, []) } : { ...play, level };
}

/** Whether anything has been done yet: a name tapped, or another clue asked for. */
export const isBegun = (play: Play): boolean => !!play.end || play.missed.length > 0 || play.out > startOf(levelOf(play));

/**
 * The same person at another level. Before anything has been done it simply begins again. Once it has begun it can only
 * get easier: what is out stays out, what is crossed out stays crossed out, and two of the other names are taken away.
 */
export function atLevel(play: Play, level: Level): Play {
  const now = levelOf(play);
  if (level === now || play.end) return play;
  if (!isBegun(play)) return begin(play.who, level);
  if (LEVELS.indexOf(level) > LEVELS.indexOf(now)) return play;
  const { who, out, missed } = play;
  return level === 'easy' ? { who, out: Math.max(out, startOf(level)), missed, level, away: awayFrom(who, missed) } : { who, out, missed };
}
/** The level that would help somebody in the middle of this game, or null when none would. */
export function easier(play: Play): Level | null {
  if (play.end || play.level === 'easy') return null;
  if (play.level === 'hard') return 'medium';
  return awayFrom(play.who, play.missed).length ? 'easy' : null;
}

/** One more clue, without naming anybody. */
export const another = (play: Play): Play => (play.end || play.out >= CLUES ? play : { ...play, out: play.out + 1 });

/** Somebody is named. A name that is not there, or is crossed out already, changes nothing. The fifth wrong name leaves only theirs. */
export function guess(play: Play, name: string): Play {
  if (play.end) return play;
  if (name === play.who.name) return { ...play, end: 'named' };
  if (!play.who.wrong.includes(name) || play.missed.includes(name) || play.away?.includes(name)) return play;
  const missed = [...play.missed, name];
  const told = play.level === 'hard' || missed.length >= play.who.wrong.length;
  return told ? { ...play, missed, end: 'told' } : { ...play, missed, out: Math.min(CLUES, play.out + 1) };
}

/** The clue they were named on, from 1 to 5: the lower the better. 0 when you were told. */
export const score = (play: Play): number => (play.end === 'named' ? play.out : 0);

/* ------------------------------ everybody, or only the Bible ------------------------------ */

/**
 * Whether somebody is in the Bible. A saint from after it has a feast day ("4 October") where the others have a verse.
 * Nothing but those two is let in (who, in content/check.ts), so this holds for the people the app's AI adds as well.
 */
export const inTheBible = (who: Pick<WhoItem, 'ref'>): boolean => parseBibleReference(who.ref) !== null;

/** Who may come: everybody, or only the people in the Bible. */
export const whoMayCome = (people: readonly WhoItem[], only: boolean): readonly WhoItem[] => (only ? people.filter(inTheBible) : people);

/** The order in which the people who come with the app take their turns, one a day (builtInFor, in content/store.ts). */
const inTurn = (people: readonly WhoItem[], step: number): WhoItem => people[turnFor(step, people.length, 'who'.length)];

/**
 * Who comes in the place of each saint for those who want only the Bible, by the saint's place in the turn. It is the one
 * whose own days are the furthest off, and a day they stand in for somebody is one of them from then on. So nobody is met
 * twice within a few weeks, and it comes out the same on every phone.
 */
export function standIns(people: readonly WhoItem[]): ReadonlyMap<number, WhoItem> {
  const round = people.length;
  const turn = people.map((_, step) => inTurn(people, step));
  const days = new Map<WhoItem, number[]>();
  turn.forEach((who, step) => inTheBible(who) && days.set(who, [step]));
  const apart = (a: number, b: number) => Math.min(Math.abs(a - b), round - Math.abs(a - b));
  const out = new Map<number, WhoItem>();
  turn.forEach((who, step) => {
    if (inTheBible(who)) return;
    let best: WhoItem | null = null;
    let far = -1;
    for (const [one, theirs] of days) {
      const near = Math.min(...theirs.map(d => apart(d, step)));
      if (near > far) [best, far] = [one, near];
    }
    if (!best) return;
    days.get(best)!.push(step);
    out.set(step, best);
  });
  return out;
}

/** The guest of a day for those who want only the Bible: the day's own, or somebody from the Bible in a saint's place. */
export function bibleGuest(day: string, guest: WhoItem, people: readonly WhoItem[]): WhoItem {
  if (inTheBible(guest) || !people.length) return guest;
  const step = dayNumber(day);
  // (a saint that was written for this day takes the turn of somebody who comes with the app, and may be from the Bible)
  const own = inTurn(people, step);
  return inTheBible(own) ? own : (standIns(people).get(((step % people.length) + people.length) % people.length) ?? guest);
}

/**
 * In how many days each of the people who come with the app is the guest of the day (0 is today), for everybody or for
 * those who want only the Bible. Somebody who was written later, by the app's AI, is not in here: they have had their day.
 */
export function daysUntil(day: string, people: readonly WhoItem[], only: boolean): ReadonlyMap<string, number> {
  const round = people.length;
  const today = dayNumber(day) % round;
  const instead = only ? standIns(people) : null;
  const out = new Map<string, number>();
  // (from the furthest day to the nearest, so that the nearest one stays for somebody who has two)
  for (let n = round - 1; n >= 0; n--) {
    const step = (today + n + round) % round;
    out.set((instead?.get(step) ?? inTurn(people, step)).name, n);
  }
  return out;
}

/** The two who can be today's guest. They are mostly the same one. */
export type Guests = { everybody: WhoItem; bible: WhoItem };

/**
 * Today's game, out of the one that was begun (if one was) and the two who can be today's guest. The choice decides who
 * it is until the first name has been tapped. After that today's guest stays, and the choice counts from the next one on.
 */
export function todaysPlay(begun: Play | null, guests: Guests | null, only: boolean, level: Level = 'medium'): Play | null {
  if (!guests) return begun;
  const now = only ? guests.bible : guests.everybody;
  // (A puzzle can be taken back in the middle of its day. Whoever had finished it has finished it.)
  if (begun?.end) return begun;
  if (begun && isBegun(begun) && samePerson(begun.who, now)) return begun;
  if (begun?.missed.length && (samePerson(begun.who, guests.everybody) || samePerson(begun.who, guests.bible))) return begun;
  return begin(now, level);
}

/* ------------------------------ what is said ------------------------------ */

// (1 Samuel 17:40 and 49, John 11:17, Jonah 1:17 and Genesis 7:9, for anybody who wonders about the numbers.)
const ENDS: readonly (readonly string[])[] = [
  ['This one hid well. Now you two have met.', 'No harm done. They were glad you asked.'],
  // (whoever knows their Bible is here three days out of four)
  ['First clue. Were you there?', 'One clue. David only needed one stone, too.', 'First clue. Your pal was still reading it.', 'One clue. They were just getting comfortable.'],
  ['Two clues. The animals came in twos, too.', 'Two clues. You two must go way back.'],
  ['Three clues. Jonah needed three days.', 'Three clues. You had a feeling, didn\u2019t you?'],
  ['Four clues. Lazarus waited four days, and look at him.', 'Four clues. Slow and steady, like a camel.'],
  ['All five clues. David packed five stones, just in case.', 'The very last clue. That was close.'],
];

/** The line at the end: one for each number of clues. It never talks about the very person who was under the cloth. */
export function endLine(play: Play): string {
  const lines = ENDS[score(play)];
  const first = seedOf(play.who.name) % lines.length;
  const names = play.who.name.split(/[^A-Za-z]+/).filter(w => w.length > 3);
  return [...lines.slice(first), ...lines.slice(0, first)].find(l => !names.some(n => l.includes(n))) ?? lines[0];
}

/** What is said when a clue comes out. `missed` is the name that was just tapped, when one was. */
export function clueLine(out: number, missed?: string): string {
  if (missed) return `Not ${missed}. Here is ${out >= CLUES ? 'the last clue' : 'another clue'}.`;
  if (out >= CLUES) return 'That was the last clue. Who is it?';
  return out === CLUES - 1 ? 'One more clue after this one.' : out === 2 ? 'A little more light.' : 'Any ideas yet?';
}

/** What is said when a wrong name was tapped and there is no clue left to bring. */
export const noClueLine = (missed: string): string => `Not ${missed}. Have another look.`;

/** What is said while the cloth comes off. `tapped` is the last name that was tapped. */
export const lastLine = (play: Play, tapped: string): string => (play.end === 'named' ? 'That is the one.' : `Not ${tapped}. Off comes the cloth.`);

/** What is said before anything has been done. `first`: to somebody who has never played. `short`: where there is room for one row only. `known`: this one has been under the cloth for them before. */
export function helloLine(level: Level, first: boolean, short: boolean, known = false): string {
  if (level === 'hard') return first && !short ? 'Ask for clues, then name them.\nYou have one guess.' : 'You have one guess.';
  if (known) return 'You two have met before.';
  // Nobody tells the shy ones: a wrong name brings the next clue, just as asking for it does.
  if (first) return short ? 'Tap a name. Guessing is free.' : `Read the ${level === 'easy' ? 'clues' : 'clue'}, then tap a name.\nGuessing is free.`;
  return 'Somebody is under the cloth.';
}

/** What is said when somebody has chosen who may come. */
export const choiceLine = (only: boolean): string => (only ? 'Only people from the Bible now.' : 'The saints come too now.');
/** What is said when it has been made easier in the middle. */
export function easierLine({ level, away }: Play): string {
  if (level !== 'easy') return 'Medium now. A wrong name only costs a clue.';
  return `Easy now. ${away?.length === 1 ? 'One name has gone home.' : 'Two names have gone home.'}`;
}

/** Tapping the cloth does not lift it. (Your pal hops at the third.) */
export const PEEKS: readonly string[] = ['No peeking.', 'Hee hee. That tickles.', 'Now your pal wants to peek too.', 'The cloth stays on. Rules are rules.'];

/**
 * What goes out when somebody shares how it went: a lit candle for each clue it took. It must never hold the name or a
 * clue, or it would spoil the day for whoever reads it. `number` is the day's, and is left out for an extra person.
 */
export function shareText(play: Play, number: number | null, link: string): string {
  const level = levelOf(play);
  const word = number !== null ? ` ${number}${levelWord(level)}` : level === 'medium' ? '' : ` ${LEVEL_NAMES[level]}`;
  return [
    `Who Am I?${word}`,
    play.end === 'named' ? `Got it on clue ${play.out} of ${CLUES}` : play.out < CLUES ? `One guess, on clue ${play.out}, and it was somebody else` : `Took all ${CLUES} clues and still had to be told`,
    '\u{1F56F}\uFE0F'.repeat(play.out) + '\u25AB\uFE0F'.repeat(CLUES - play.out),
    link,
  ].join('\n');
}

/** Where to read on. A place in the Bible can be opened; a saint from after the Bible has a day of the year instead. */
export function readOn(ref: string): { open: string } | { say: string } {
  const place = findBibleReference(ref);
  if (place) return { open: place };
  return { say: /^\d{1,2} [A-Z][a-z]+$/.test(ref) ? `Remembered every year on ${ref}` : ref };
}

/* ------------------------------ the people you have met ------------------------------ */

export type Met = {
  name: string;
  about: string;
  ref: string;
  /** The fewest clues you have named them in, or 0 when you have only ever been told. */
  on: number;
};

/** More than anybody will meet in years of playing, and still a small thing to keep on a phone. */
const MET_MOST = 2000;

/** Adds the person whose game has just ended, at the front. Somebody met before moves to the front. */
export function meet(met: readonly Met[], play: Play): Met[] {
  if (!play.end) return [...met];
  const { name, about, ref } = play.who;
  const before = met.find(m => m.name === name)?.on ?? 0;
  const now = score(play);
  return [{ name, about, ref, on: before && now ? Math.min(before, now) : before || now }, ...met.filter(m => m.name !== name)].slice(0, MET_MOST);
}

/** How many people you have met, in a few words. */
export function metLine(met: readonly Met[]): string {
  const named = met.filter(m => m.on > 0).length;
  if (!named) return `${met.length} so far.`;
  const atOnce = met.filter(m => m.on === 1).length;
  return `${met.length} so far. You named ${named === met.length ? 'every one of them' : `${named} of them yourself`}${atOnce ? `, ${atOnce} on the very first clue` : ''}.`;
}

/** Somebody whose own day is as near as this is kept for it. */
const SOON = 14;
/** Of the others, somebody new is drawn from so many of those who have the longest to wait. */
const FURTHEST = 12;

/**
 * Who comes next: somebody not met yet, picked at random. Once everybody has been met, whoever was met longest ago,
 * so that nobody comes again before everybody else has. Null when there is nobody but the person just met.
 *
 * `days` (daysUntil, above) keeps the guests of the coming days out of it. Without it, somebody who likes to play a few more
 * would soon find a person from last week under today's cloth, telling the very same clues.
 */
export function nextPerson(people: readonly WhoItem[], met: readonly Met[], random: () => number, days?: ReadonlyMap<string, number>): WhoItem | null {
  const seen = new Map(met.map((m, i) => [m.name, i]));
  const pick = (from: readonly WhoItem[]) => from[Math.min(from.length - 1, Math.floor(random() * from.length))] ?? null;
  const wait = (p: WhoItem) => days?.get(p.name) ?? Infinity;
  const far = people.filter(p => wait(p) >= SOON);
  const from = far.length > 1 ? far : people;
  const fresh = from.filter(p => !seen.has(p.name));
  if (fresh.length) {
    const one = pick(fresh);
    if (!one || wait(one) === Infinity) return one;
    return pick(fresh.filter(p => wait(p) < Infinity).sort((a, b) => wait(b) - wait(a)).slice(0, FURTHEST));
  }
  const longest = Math.max(-1, ...from.map(p => seen.get(p.name)!));
  return longest > 0 ? pick(from.filter(p => seen.get(p.name) === longest)) : null;
}

/* ------------------------------ what is kept on the phone ------------------------------ */

export type Saved = {
  /** Today's person, and the day they are for. */
  today: { day: string; play: Play } | null;
  /** The person being played after today's. */
  more: Play | null;
};

const isWords = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '' && v.length <= 400;
const fiveOf = (v: unknown): v is string[] => Array.isArray(v) && v.length === 5 && v.every(isWords);

function readWho(v: unknown): WhoItem | null {
  if (!isRecord(v) || !isWords(v.name) || !isWords(v.about) || !isWords(v.ref) || !fiveOf(v.clues) || !fiveOf(v.wrong)) return null;
  // six different names, or the right one could be crossed out
  if (new Set([v.name, ...v.wrong]).size !== 6) return null;
  return { name: v.name, clues: v.clues as WhoItem['clues'], wrong: v.wrong as WhoItem['wrong'], about: v.about, ref: v.ref };
}

/** A game read back. Anything that does not add up (more names crossed out than clues out, say) is set right. */
function readPlay(v: unknown): Play | null {
  if (!isRecord(v)) return null;
  const who = readWho(v.who);
  if (!who) return null;
  const missed = [...new Set(Array.isArray(v.missed) ? v.missed.filter((m): m is string => who.wrong.includes(m as string)) : [])];
  const level = readLevel(v.level);
  const out = typeof v.out === 'number' && Number.isInteger(v.out) ? Math.min(CLUES, Math.max(startOf(level), v.out)) : startOf(level);
  if (level === 'hard') {
    // (one wrong name, and it is over)
    const end = v.end === 'named' ? 'named' : v.end === 'told' || missed.length ? 'told' : null;
    return { who, out, missed: end === 'named' ? [] : missed.slice(0, 1), ...(end ? { end } : {}), level };
  }
  const were = Array.isArray(v.away) ? [...new Set(v.away.filter((n): n is string => who.wrong.includes(n as string) && !missed.includes(n as string)))] : [];
  const easy = level === 'easy' ? { level, away: were.length && were.length <= 2 ? were : awayFrom(who, missed) } : {};
  if (v.end === 'named') return { who, out: Math.min(CLUES, Math.max(out, missed.length + 1)), missed, end: 'named', ...easy };
  if (v.end === 'told' || missed.length >= CLUES) return { who, out: CLUES, missed, end: 'told', ...easy };
  return { who, out: Math.max(out, missed.length + 1), missed, ...easy };
}

/** The games in progress, from whatever is in the phone's storage. */
export function readSaved(raw: unknown): Saved {
  const v = isRecord(raw) ? raw : {};
  const play = isRecord(v.today) && isDay(v.today.day) ? readPlay(v.today.play) : null;
  return { today: play ? { day: (v.today as { day: string }).day, play } : null, more: readPlay(v.more) };
}

/** The people met so far, newest first, from whatever is in the phone's storage. */
export function readMet(raw: unknown): Met[] {
  const seen = new Set<string>();
  const out: Met[] = [];
  for (const v of Array.isArray(raw) ? raw : []) {
    if (!isRecord(v) || !isWords(v.name) || !isWords(v.about) || seen.has(v.name)) continue;
    seen.add(v.name);
    out.push({ name: v.name, about: v.about, ref: isWords(v.ref) ? v.ref : '', on: typeof v.on === 'number' && Number.isInteger(v.on) && v.on >= 0 && v.on <= CLUES ? v.on : 0 });
  }
  return out.slice(0, MET_MOST);
}
