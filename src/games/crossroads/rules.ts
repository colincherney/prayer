// Crossroads: what happens in the game, with nothing drawn here. Choosing a way, the story so far as it is read, easy,
// medium and hard, which story comes next, what is kept on the phone, what is shared, and how a room's votes are read.
// Plain TypeScript with no React: the tests run it as it is.

import { isRecord, savedStrings } from '@/experiments/saved';

import { forLevel, knownOf, LEVELS, levelWord, readLevel, type Level } from '../level';
import type { Room } from '../party/types';
import type { RoadItem } from '../types';
import { AT_BOOK, FORKS, POST_TOP, turnsFor } from './road';
import { trueWay } from './truth';

/* ------------------------------ the story ------------------------------ */

/** A story's name in what is kept on the phone. */
export const idOf = (item: Pick<RoadItem, 'title' | 'ref'>): string => `${item.title}|${item.ref}`;

/** One stretch of the story, from one crossroads to the next, in the order it is read. */
export type Stretch = {
  /** The sign that was followed to get here. */
  sign?: string;
  /** Which of the signs it was, and how many there were. */
  taken?: number;
  ways?: number;
  /** How the story begins, or what came of the last choice. */
  text: string;
  /** On Hard, when that sign led back to the crossroads: a word about it. */
  back?: string;
  /** What is asked at the end of it. Left out after the last turn. */
  ask?: string;
};

/** What is said of a sign that leads back. (Never that it is all wrong: David did try the armor on.) */
const LED_BACK = ['That is not quite how it went. Back to the crossroads.', 'A good story, but not quite this one. Back to the crossroads.', 'Close, or maybe not so close. Back to the crossroads.'] as const;

/** The story as far as it has been chosen. `strays` are the signs at each crossroads that led back there. */
export function storySoFar(item: RoadItem, picks: readonly number[], strays: Strays = []): Stretch[] {
  const out: Stretch[] = [{ text: item.start, ask: item.steps[0]?.ask }];
  let wrong = 0;
  item.steps.slice(0, picks.length + 1).forEach(({ options, ask }, i) => {
    const follow = (option: number): Stretch => ({ sign: options[option].say, taken: option, ways: options.length, text: options[option].then });
    for (const option of strays[i] ?? []) if (options[option]) out.push({ ...follow(option), back: LED_BACK[wrong++ % LED_BACK.length], ask });
    if (i < picks.length) out.push({ ...follow(picks[i]), ask: item.steps[i + 1]?.ask });
  });
  return out;
}

/** Whether these could be the ways taken in this story. (The story may have been written anew since they were saved.) */
export const fits = (item: RoadItem, picks: readonly number[]): boolean => picks.length <= item.steps.length && picks.every((pick, i) => item.steps[i].options[pick] !== undefined);

/** The ways taken after one more choice. A tap on a way that is not there, or after the last turn, changes nothing. */
export function choose(item: RoadItem, picks: readonly number[], option: number): readonly number[] {
  const next = [...picks, option];
  return picks.length < item.steps.length && Number.isInteger(option) && option >= 0 && fits(item, next) ? next : picks;
}

export const isOver = (item: RoadItem, picks: readonly number[]): boolean => picks.length >= item.steps.length;

/* ------------------------------ easy, medium and hard ------------------------------ */

/** What each one means: the line under the choice at the door. */
export const SAYS: Readonly<Record<Level, string>> = {
  easy: 'Two signs at every crossroads.',
  medium: 'All the signs are up. Go wherever you like.',
  hard: 'One sign tells the truth. The rest lead back.',
};

/** With fewer stories than this it does not matter how well known they are: everybody gets all of them. */
const ENOUGH = 8;

/**
 * The stories for a level, in the order they come. Easy begins with the ones nearly everybody knows, and Hard with the
 * ones fewer people do. Both are only for stories of which the true way is known.
 */
export function storiesFor(items: readonly RoadItem[], level: Level): readonly RoadItem[] {
  if (level === 'medium') return items;
  const sure = items.filter(item => trueWay(item) !== null);
  if (!sure.length) return items;
  const first = level === 'easy' ? 1 : -1;
  return [...forLevel(sure, level, ENOUGH)].sort((a, b) => first * (knownOf(a) - knownOf(b)));
}

/** The level a story can be walked at: nobody can look for the true way where it is not known. */
export const levelFor = (item: RoadItem, level: Level): Level => (level === 'hard' && trueWay(item) === null ? 'medium' : level);

/**
 * A story as it is walked at a level. On Easy one sign that was made up is taken away at each crossroads, from the
 * crossroads `from` on: the ones before that have been passed already, with all their signs.
 */
export function walkable(item: RoadItem, level: Level, from = 0): RoadItem {
  if (level !== 'easy') return item;
  const way = trueWay(item);
  const steps = item.steps.map((step, i) => {
    if (i < from || step.options.length < 3) return step;
    const spare = step.options.filter((_, k) => k !== way?.[i]);
    const gone = spare[(item.title.length + i) % spare.length];
    return { ...step, options: step.options.filter(o => o !== gone) };
  });
  // (a story that says its own true way says it by number, and the numbers move when a sign goes)
  const moved = item.way && way ? { way: way.map((n, i) => steps[i].options.indexOf(item.steps[i].options[n])) } : null;
  return { ...item, steps: steps as RoadItem['steps'], ...moved };
}

/* ------------------------------ which story, and what is kept ------------------------------ */

/** For each crossroads, the signs there that led back to it. */
export type Strays = readonly (readonly number[])[];
const none = (): number[][] => Array.from({ length: FORKS }, () => []);

export type UnderWay = {
  id: string;
  /** The ways taken so far. */
  picks: readonly number[];
  /** Every way ever tried at each crossroads, this time and the times before, for walking it again. */
  tried: readonly (readonly number[])[];
  /** It has been told how the story really went, so this one is finished. */
  told: boolean;
  /** It keeps the level it began with, unless somebody makes it easier on the way. */
  level: Level;
  /** Easy: the first crossroads with only two signs. */
  from: number;
  /** Hard: what led back, on this walk. */
  strays: Strays;
};
export type Saved = {
  /** The stories read to the end, the longest ago first. */
  read: readonly string[];
  now: UnderWay | null;
};

/** More than there will ever be at once. It only keeps the list from growing for years. */
const MOST_KEPT = 600;

const wholeNumbers = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 12) : []);

/** What was saved, whatever it may be. */
export function readSaved(raw: unknown): Saved {
  const r = isRecord(raw) ? raw : {};
  const read = [...new Set(savedStrings(r.read))].slice(-MOST_KEPT);
  const n = r.now;
  if (!isRecord(n) || typeof n.id !== 'string' || !n.id || !Array.isArray(n.picks)) return { read, now: null };
  const picks = wholeNumbers(n.picks);
  // one that cannot be read means that none of them can be trusted
  if (picks.length !== n.picks.length || picks.length > FORKS) return { read, now: null };
  const each = (lists: unknown) => Array.from({ length: FORKS }, (_, i) => [...new Set(wholeNumbers(Array.isArray(lists) ? lists[i] : null))]);
  // (one that was begun before there were levels is a Medium one)
  const level = readLevel(n.level);
  const from = level === 'easy' ? Math.min(FORKS, wholeNumbers([n.from])[0] ?? 0) : 0;
  return { read, now: { id: n.id, picks, tried: each(n.tried), told: n.told === true, level, from, strays: each(n.strays) } };
}

/** The story that was left in the middle, as it was being walked, if it is still there to be read. */
export function underWay(items: readonly RoadItem[], saved: Saved): RoadItem | null {
  const { now } = saved;
  if (!now || now.told) return null;
  const found = items.find(x => idOf(x) === now.id);
  const item = found ? walkable(found, now.level, now.from) : null;
  return item && fits(item, now.picks) ? item : null;
}

/** The next story: the first one not read yet. When all have been read, the one read longest ago. */
export function nextStory(items: readonly RoadItem[], read: readonly string[]): RoadItem | null {
  const fresh = items.find(x => !read.includes(idOf(x)));
  if (fresh) return fresh;
  return [...items].sort((a, b) => read.lastIndexOf(idOf(a)) - read.lastIndexOf(idOf(b)))[0] ?? null;
}

export const allRead = (items: readonly RoadItem[], read: readonly string[]): boolean => items.length > 0 && items.every(x => read.includes(idOf(x)));

/** Sets off on a story, or on the same one again: then the ways tried before are remembered. */
export function setOff(saved: Saved, item: RoadItem, level: Level = 'medium'): Saved {
  const id = idOf(item);
  const { now } = saved;
  // (on Easy there are other signs, so what was tried there says nothing about them here)
  const same = now?.id === id && (now.level === level || (now.level !== 'easy' && level !== 'easy')) && now.from === 0;
  return { ...saved, now: { id, picks: [], tried: Array.from({ length: FORKS }, (_, i) => (same && now ? (now.tried[i] ?? []) : [])), told: false, level, from: 0, strays: none() } };
}

/** Whether a sign leads back to the crossroads: on Hard all of them do but one, if it is known which one that is. */
export function leadsBack(saved: Saved, item: RoadItem, option: number): boolean {
  const { now } = saved;
  const way = now?.level === 'hard' && now.id === idOf(item) ? trueWay(item) : null;
  return !!now && !!way && now.picks.length < way.length && way[now.picks.length] !== option;
}

/** A sign is followed: on to the next crossroads, or (on Hard) back to this one. */
export function take(saved: Saved, item: RoadItem, option: number): Saved {
  const { now } = saved;
  if (!now || now.id !== idOf(item)) return saved;
  const picks = choose(item, now.picks, option);
  if (picks === now.picks) return saved;
  const at = picks.length - 1;
  const add = (lists: readonly (readonly number[])[]) => lists.map((list, i) => (i === at && !list.includes(option) ? [...list, option] : list));
  return { ...saved, now: { ...now, tried: add(now.tried), ...(leadsBack(saved, item, option) ? { strays: add(now.strays) } : { picks }) } };
}

/** How many wrong turns there were on this walk. */
export const strayed = (saved: Saved): number => saved.now?.strays.reduce((n, list) => n + list.length, 0) ?? 0;

/** Whether a sign has been followed yet on the walk that is under way. */
const isBegun = (now: UnderWay): boolean => now.picks.length > 0 || now.strays.some(list => list.length > 0);

/** The levels that the story under way cannot be changed to any more: it may get easier, and never harder. */
export const shutLevels = (saved: Saved): readonly Level[] => {
  const { now } = saved;
  return now && !now.told && isBegun(now) ? LEVELS.filter(l => LEVELS.indexOf(l) > LEVELS.indexOf(now.level)) : [];
};

/**
 * Another level for the story that is under way. As long as no sign has been followed it may be any of them. After that
 * it gets easier from where you stand, and what has been walked stays as it was.
 */
export function changeLevel(saved: Saved, item: RoadItem, level: Level): Saved {
  const { now } = saved;
  if (!now || now.told || now.level === level || shutLevels(saved).includes(level)) return saved;
  // (a story of which the true way is not known makes room for one of which it is)
  if (!isBegun(now)) return level !== 'medium' && !trueWay(item) ? { ...saved, now: null } : setOff(saved, item, level);
  const at = now.picks.length;
  const behind = (lists: readonly (readonly number[])[]) => lists.map((list, i) => (i < at ? list : []));
  return { ...saved, now: { ...now, level, ...(level === 'easy' ? { from: at, tried: behind(now.tried), strays: behind(now.strays) } : null) } };
}

const COUNTED = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
/** At the end of a walk on Hard. */
export function strayWords(wrong: number): string {
  if (wrong === 0) return 'Not one wrong turn. You know this story.';
  if (wrong === 1) return 'One wrong turn, and you got there.';
  return wrong < 4 ? `${COUNTED[wrong]} wrong turns, and you got there.` : `${COUNTED[wrong] ?? wrong} wrong turns. You saw a lot of the country.`;
}

/** It has been told how it really went: the story is read. */
export function tell(saved: Saved): Saved {
  const { now } = saved;
  if (!now || now.told) return saved;
  return { read: [...saved.read.filter(id => id !== now.id), now.id].slice(-MOST_KEPT), now: { ...now, told: true } };
}

/* ------------------------------ turning the page ------------------------------ */

/** How far the page may go: until the words are at the top, until the question is, or as far as it takes. */
export type Reach = 'words' | 'ask' | 'end';

/**
 * How far the page goes up from the top of the newest stretch, so that what has come at its end can be seen. `over` is
 * how much of it does not fit, `words` is where the paragraph begins and `wordy` how tall it is. The page only stops
 * where a line begins: at the sign that was followed (or the title), at the paragraph, or at the question. Never in the
 * middle of something, unless there is nothing else for it.
 */
export function pageTo(over: number, words: number, wordy: number, first: boolean, reach: Reach): number {
  const top = first ? 0 : 3;
  if (over <= 0) return top;
  const stops = [words + (first ? 0 : 6), words + wordy + 4].slice(0, reach === 'words' ? 1 : 2);
  const clean = stops.find(stop => stop >= over);
  return Math.max(top, clean ?? (reach === 'end' ? over : stops[stops.length - 1]));
}

/* ------------------------------ how far down the picture goes ------------------------------ */

/** The screen, what of it is behind the clock and the home bar, and how much larger than usual its owner likes words. */
export type Phone = { width: number; height: number; top: number; bottom: number; fontScale: number };

/** About how many lines so many letters fill, each of them `each` wide. */
const linesOf = (words: string, each: number, wide: number): number => Math.max(1, Math.ceil((words.length * each) / wide));

/** What the game is, in one line, at the door. On the shortest phones there is no room for it. */
export const LINE = 'You say what happens next. At the end you find out what really did.';
export const isShort = (height: number): boolean => height < 640;

/**
 * At the door: as far as the words and both buttons leave free, so that everything there is can be seen at once.
 * `column` is how wide the words are.
 */
export function doorSky(phone: Phone, column: number, title: string, words: string): number {
  const grown = Math.min(1.3, Math.max(1, phone.fontScale));
  const card = column - 36;
  const says = Math.max(...LEVELS.map(l => linesOf(SAYS[l], 7.3 * grown, column)));
  const line = isShort(phone.height) ? 0 : linesOf(LINE, 7.3 * grown, column);
  const written = (50 + 22 * line + 28 * linesOf(title, 9.9 * grown, card) + (words ? 22 * linesOf(words, 7.3 * grown, card) : 0) + 21 * says) * grown;
  // (the gaps, the room inside the card, the three levels, and the buttons)
  const free = phone.height - phone.top - phone.bottom - written - 298;
  // (lower than that, and the pal would stand in the grass at its foot)
  return phone.top + Math.floor(Math.min(phone.height * 0.47, Math.max(130, free)));
}

/**
 * At the last stop, where there is little left to read: down to the sign that was tapped, which can stay where it is
 * (`sign` is where that was on the screen), or as far as what came of it and the button leave free. Never less than
 * `least`.
 */
export function lastSky(phone: Phone, column: number, stretch: Stretch, least: number, sign: number | null): number {
  const grown = Math.min(1.6, Math.max(1, phone.fontScale));
  const narrow = phone.width < 350;
  const board = Math.max(56, 30 + 23 * Math.min(1.35, grown) * linesOf(stretch.sign ?? '', 8.9 * Math.min(1.35, grown), column - 68));
  const words = (narrow ? 26.5 : 29) * grown * linesOf(stretch.text, (narrow ? 8.2 : 8.7) * grown, column);
  const free = phone.height - phone.bottom - (POST_TOP + board + 18 + words + 24 + 50 + 16);
  const most = Math.min(free, phone.height * 0.66);
  return Math.floor(Math.max(least, sign === null ? most : Math.min(most, sign - POST_TOP)));
}

/* ------------------------------ sharing ------------------------------ */

const PROUD = ['I stand by it.', 'I have no regrets.', 'I would do it again.', 'It seemed like a good idea at the time.'] as const;

/** The question itself, at the end of what is asked: "Nineveh is one way. What does Jonah do?" gives "What does Jonah do?" */
export function questionIn(ask: string): string | null {
  const last = /(?:^|[.!?\u2026\u201D]\s+)([^.!?\u2026\u201C\u201D]+\?)$/.exec(ask.trim());
  return last && last[1].length <= 70 ? last[1] : null;
}

/** One question and what was answered to it, as a little scene. */
function sceneAt(step: RoadItem['steps'][number] | undefined, option: number): string | null {
  const said = step?.options[option]?.say.replace(/[.!]+$/, '');
  const asked = step ? questionIn(step.ask) : null;
  return said ? [asked && `\u201C${asked}\u201D`, `\u201C${said}.\u201D`].filter(Boolean).join('\n') : null;
}

/**
 * What is sent to a friend: the story's name and one thing that was chosen in it, as a little scene. Never how it
 * really went: on Hard the scene is a wrong turn, if there was one. The same story walked the same way always gives the
 * same words.
 */
export function shareText(item: RoadItem, picks: readonly number[], url: string, level: Level = 'medium', strays: Strays = []): string {
  const seed = picks.reduce((n, pick, i) => n + (pick + 1) * (i + 2), item.title.length);
  const word = levelWord(level);
  const last = `${word ? `Crossroads${word}. ` : ''}Your turn, on Saint Central: ${url}`;
  if (level === 'hard') {
    const wrong = strays.flatMap((list, i) => list.map(option => ({ i, option })));
    const one = wrong[seed % Math.max(1, wrong.length)];
    const scene = one ? sceneAt(item.steps[one.i], one.option) : null;
    if (!scene) return [`I found the true way through \u201C${item.title}\u201D without one wrong turn.`, last].join('\n\n');
    return [`I went looking for the true way through \u201C${item.title}\u201D, and took ${wrong.length === 1 ? 'one wrong turn' : `${wrong.length} wrong turns`}.`, scene, 'It was not that.', last].join('\n\n');
  }
  const at = picks.length ? seed % picks.length : 0;
  const scene = sceneAt(item.steps[at], picks[at]);
  return [`I got to say what happens in \u201C${item.title}\u201D.`, ...(scene ? [scene, PROUD[seed % PROUD.length]] : []), last].join('\n\n');
}

/* ------------------------------ in a room ------------------------------ */

/** How many people chose each way. */
export function votesFor(picks: Readonly<Record<string, number>>, ways: number): number[] {
  const out = Array.from({ length: ways }, () => 0);
  for (const pick of Object.values(picks)) if (out[pick] !== undefined) out[pick]++;
  return out;
}

/** What settled it: the votes, or a coin, because two ways had as many votes or because nobody had chosen at all. */
export function settledBy(picks: Readonly<Record<string, number>>, ways: number): 'votes' | 'tie' | 'nobody' {
  const votes = votesFor(picks, ways);
  const most = Math.max(0, ...votes);
  if (!most) return 'nobody';
  return votes.filter(n => n === most).length > 1 ? 'tie' : 'votes';
}

/**
 * What this phone has seen of the road in a room. The room itself only says where it is now, and on the last page not
 * even that, so each phone remembers the turns it was there for.
 */
export type Seen = { game: string; turns: readonly ({ ask: string; ways: number; taken: number | null; say?: string } | null)[] };

/** The same object comes back when there is nothing new, so that it can be asked on every draw. */
export function remember(seen: Seen | null, room: Room): Seen {
  const game = `${room.code}|${room.title ?? ''}`;
  const { stage, round } = room;
  const old = seen && seen.game === game ? seen : null;
  const keep = old ?? { game, turns: [] };
  if ((stage.at !== 'ask' && stage.at !== 'shown') || round < 1 || round > FORKS) return keep;
  const taken = stage.at === 'shown' ? (stage.chosen ?? null) : null;
  const was = keep.turns[round - 1];
  // the same story from the beginning again is a new walk
  const anew = stage.at === 'ask' && round === 1 && (keep.turns.length > 1 || was?.taken != null);
  const before = anew ? [] : keep.turns;
  if (!anew && was && was.ask === stage.ask.text && was.taken === taken) return keep;
  const turns = Array.from({ length: Math.max(round, before.length) }, (_, i) => before[i] ?? null);
  turns[round - 1] = { ask: stage.ask.text, ways: stage.ask.options.length, taken, say: taken === null ? undefined : stage.ask.options[taken] };
  return { game, turns };
}

/** The story so far in a room, from what the room says and what this phone remembers of it. */
export function roomStory(room: Room, seen: Seen): Stretch[] {
  const { stage } = room;
  if (stage.at !== 'ask' && stage.at !== 'shown') return [];
  const { lines = [], text } = stage.ask;
  const out = lines.map((line, i): Stretch => {
    const came = i > 0 ? seen.turns[i - 1] : null;
    return { text: line, ask: i === lines.length - 1 ? text : seen.turns[i]?.ask, ...(came?.say !== undefined && came.taken !== null ? { sign: came.say, taken: came.taken, ways: came.ways } : null) };
  });
  return out.length ? out : [{ text: '', ask: text }];
}

/* ------------------------------ the picture, in words ------------------------------ */

const PLACE = ['first', 'second', 'third'] as const;
const WAY = { left: 'left', on: 'straight on', right: 'right' } as const;

/** What the picture shows, for somebody who cannot see it. `who` is "Your pal" or "Everyone". */
export function inWords(who: string, at: number, ways: readonly number[], taken: readonly (number | null)[], whole: boolean): string {
  const went = ways.flatMap((n, i) => {
    const turn = turnsFor(n)[taken[i] ?? -1];
    return turn && n > 1 ? [WAY[turn]] : [];
  });
  if (whole) return `The whole road, from the house to the open book.${went.length ? ` The turns: ${went.join(', then ')}.` : ''}`;
  if (at <= 0) return `${who} in front of a little house, where the road begins.`;
  if (at >= AT_BOOK) return `${who} at the end of the road, by an open book.`;
  const n = ways[at - 1] ?? 0;
  return `${who} at the ${PLACE[at - 1]} crossroads.${n > 1 ? ` ${n === 2 ? 'Two' : 'Three'} ways go on from here.` : ''}`;
}
