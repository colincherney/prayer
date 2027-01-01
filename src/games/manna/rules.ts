// The rules of Manna: how a guess is marked, what is kept on the phone and how it is read back, which word comes next,
// and the words that are shared. Plain TypeScript with no screen in it, so that the tests can run it as it is
// (tests/games-manna.test.cjs).

import { isDay, isRecord, savedStrings } from '@/experiments/saved';

import { type Level, LEVELS, levelWord, readLevel } from '../level';
import type { WordItem } from '../types';

export const LETTERS = 5;
export const TRIES = 6;
/** How many tries before the hint is offered. */
const NUDGE_AFTER = 3;

/** Where Manna keeps its things: today's word, the extra one being played, and what has been gathered so far. */
export const KEEP = { today: 'saint.games.manna.today', more: 'saint.games.manna.more', basket: 'saint.games.manna' } as const;

const isWord = (v: unknown): v is string => typeof v === 'string' && /^[a-z]{5}$/.test(v);

/* ------------------------------ marking a guess ------------------------------ */

/** right: the right letter in its place. near: in the word, but somewhere else. no: not in it (or not that many times). */
export type Mark = 'right' | 'near' | 'no';

/**
 * How each letter of a guess did. A letter is only marked as many times as the word has it: the ones in their place
 * come first, then the rest from the left. "geese" for "grace" lights the last E alone, because "grace" has one E.
 */
export function score(guess: string, word: string): Mark[] {
  const marks = [...guess].map((letter, i): Mark => (letter === word[i] ? 'right' : 'no'));
  // how many of each letter of the word are still to be found
  const left: Record<string, number> = {};
  [...word].forEach((letter, i) => {
    if (marks[i] !== 'right') left[letter] = (left[letter] ?? 0) + 1;
  });
  return marks.map((mark, i) => {
    if (mark === 'right' || !left[guess[i]]) return mark;
    left[guess[i]] -= 1;
    return 'near';
  });
}

const BEST: Record<Mark, number> = { no: 1, near: 2, right: 3 };

/** What is known about each letter that has been tried: the best it has done in any guess. For the keyboard. */
export function keyMarks(rows: readonly string[], word: string): Record<string, Mark> {
  const best: Record<string, Mark> = {};
  for (const row of rows) {
    score(row, word).forEach((mark, i) => {
      const letter = row[i];
      if (!best[letter] || BEST[mark] > BEST[best[letter]]) best[letter] = mark;
    });
  }
  return best;
}

/** A mark in words, for a screen reader. */
export const SAY: Record<Mark, string> = { right: 'right place', near: 'somewhere else in the word', no: 'not in the word' };
/** "G, right place. S, not in the word." A letter with a twin that was found is one too many, not missing from the word. */
export function sayRow(guess: string, word: string): string {
  const marks = score(guess, word);
  return marks
    .map((mark, i) => {
      const twin = mark === 'no' && marks.some((m, j) => m !== 'no' && guess[j] === guess[i]);
      return `${guess[i].toUpperCase()}, ${twin ? 'one too many' : SAY[mark]}.`;
    })
    .join(' ');
}

/* ------------------------------ one word, from the first letter to the last try ------------------------------ */

export type Round = {
  /** The day whose word it is ('YYYY-MM-DD'), or '' for one gathered after it. */
  day: string;
  /** The whole puzzle, so that a word begun stays the same word whatever arrives later. */
  item: WordItem;
  /** The guesses sent so far. */
  rows: string[];
  /** The letters typed for the next one. */
  typing: string;
  /** Whether the hint has been asked for. */
  nudged: boolean;
  /** How it is played. Once a guess has been sent it can only get easier. */
  level: Level;
};

export const begin = (item: WordItem, day = '', level: Level = 'medium'): Round => ({ day, item, rows: [], typing: '', nudged: false, level });

export const isWon = (r: Round): boolean => r.rows[r.rows.length - 1] === r.item.word;
export const isOver = (r: Round): boolean => r.rows.length >= TRIES || isWon(r);

/** The letter that Easy puts in its place for you. Nothing at the other levels. */
export const given = (r: Round): string => (r.level === 'easy' ? r.item.word[0] : '');
/** The row being typed, as it stands on the board: the given letter, if there is one, and then your own. */
export const rowNow = (r: Round): string => (isOver(r) ? '' : given(r) + r.typing);
/** Five letters are there, and the word can be sent. */
export const isFull = (r: Round): boolean => rowNow(r).length === LETTERS;

/** One more letter. The same round comes back when there is no room for it. */
export function typed(r: Round, letter: string): Round {
  if (isOver(r) || isFull(r) || !/^[a-z]$/.test(letter)) return r;
  return { ...r, typing: r.typing + letter };
}
/** Somebody in Easy who types the whole word anyway: it begins with the letter that is there already. */
export const isThere = (r: Round, letter: string): boolean => r.typing === '' && letter === given(r);

/** One letter less. (The given one stays.) */
export const rubbed = (r: Round): Round => (r.typing ? { ...r, typing: r.typing.slice(0, -1) } : r);

/** Why the typed word can't be sent, or null when it can. None of these costs a try. */
export type Trouble = 'short' | 'again' | 'unknown' | 'owed';
export function trouble(r: Round, knows: (word: string) => boolean): Trouble | null {
  const word = rowNow(r);
  if (word.length < LETTERS) return 'short';
  if (r.rows.includes(word)) return 'again';
  if (word === r.item.word) return null;
  if (!knows(word)) return 'unknown';
  return owed(r) ? 'owed' : null;
}

/** What your pal says about it. */
export const TROUBLE: Record<Exclude<Trouble, 'owed'>, string> = { short: 'Five letters, please', again: 'We tried that one', unknown: 'Not a word I know' };
export function troubleWords(r: Round, wrong: Trouble): string {
  return wrong === 'owed' ? owedWords(owed(r)) : TROUBLE[wrong];
}

/** The round with the typed word sent. */
export const sent = (r: Round): Round => (isOver(r) || !isFull(r) ? r : { ...r, rows: [...r.rows, rowNow(r)], typing: '' });

/**
 * Today's round: the one on the phone when it is today's, or a new one. Once a guess has been sent the word stays as
 * it was; before that, a word that has just come down from the server takes its place and the typed letters stay.
 */
export function roundFor(kept: Round | null, item: WordItem | null, day: string, level: Level = 'medium'): Round | null {
  const mine = kept && kept.day === day ? kept : null;
  if (mine && (mine.rows.length > 0 || !item)) return mine;
  return item ? { ...begin(item, day, level), typing: mine?.level === level ? mine.typing : '' } : null;
}

/**
 * Whether the hint is offered yet: after the third try, or after two in a row that found nothing at all, which is when
 * somebody new gives up.
 */
export function nudgeDue(r: Round): boolean {
  if (!r.item.hint || isOver(r)) return false;
  const nothing = (row: string) => score(row, r.item.word).every(m => m === 'no');
  return r.rows.length >= NUDGE_AFTER || (r.rows.length > 1 && r.rows.slice(-2).every(nothing));
}

/* ------------------------------ easy, medium, hard ------------------------------ */

/**
 * What each level means here: the line under the choice. The word and the six tries are the same in all three, so friends
 * can still talk about it, and every crumb and heart that counts tries stays true.
 */
export const LEVEL_SAYS: Readonly<Record<Level, string>> = {
  easy: 'The first letter, and a nudge at once.',
  medium: 'Six tries, and a nudge if you need one.',
  hard: 'Use every letter you find. No nudges.',
};

/** The levels that can't be picked now: a word that has been guessed at can only get easier. */
export const shutLevels = (r: Round): Level[] => (r.rows.length ? LEVELS.slice(LEVELS.indexOf(r.level) + 1) : []);

/** The same round at another level. What is being typed stays, unless a letter is given (or taken away) now. */
export function atLevel(r: Round, level: Level): Round {
  if (level === r.level || isOver(r) || shutLevels(r).includes(level)) return r;
  return { ...r, level, typing: level === 'easy' || r.level === 'easy' ? '' : r.typing };
}

/**
 * What helps just now: the hint itself (in Easy it is there from the start), the offer of it, or in Hard, which has none,
 * the offer to make the word easier.
 */
export function helpNow(r: Round): 'hint' | 'nudge' | 'easier' | null {
  if (r.item.hint && r.level !== 'hard' && (r.nudged || r.level === 'easy')) return 'hint';
  if (!nudgeDue(r)) return null;
  return r.level === 'hard' ? 'easier' : 'nudge';
}

/** A letter that was found and is missing from the typed word: from its place, or from the word (so many times). */
export type Owed = { letter: string; place: number | null; times: number };
/**
 * In Hard, what has been found has to be used: a letter in its place stays there, and one that belongs somewhere else is
 * somewhere in the word. This is the first thing the typed word leaves out, or null.
 */
export function owed(r: Round): Owed | null {
  if (r.level !== 'hard') return null;
  const word = rowNow(r);
  const seen = r.rows.map(row => ({ row, marks: score(row, r.item.word) }));
  for (const { row, marks } of seen) {
    const place = marks.findIndex((m, i) => m === 'right' && word[i] !== row[i]);
    if (place >= 0) return { letter: row[place], place, times: 1 };
  }
  for (const { row, marks } of seen) {
    const found = [...row].filter((_, i) => marks[i] !== 'no');
    for (const letter of found) {
      const times = found.filter(x => x === letter).length;
      if ([...word].filter(x => x === letter).length < times) return { letter, place: null, times };
    }
  }
  return null;
}
const PLACES = ['first', 'second', 'third', 'fourth', 'last'];
/** "The second letter is R", "It has an E in it". */
function owedWords(o: Owed | null): string {
  if (!o) return '';
  const letter = o.letter.toUpperCase();
  if (o.place !== null) return `The ${PLACES[o.place]} letter is ${letter}`;
  if (o.times > 1) return `It has ${COUNT[o.times].toLowerCase()} ${letter}s in it`;
  return `It has ${/[aefhilmnorsx]/.test(o.letter) ? 'an' : 'a'} ${letter} in it`;
}

/* ------------------------------ what is kept on the phone ------------------------------ */

/** A round read back safely. Anything that is not one is null; anything odd inside one is dropped. */
export function readRound(raw: unknown): Round | null {
  if (!isRecord(raw) || !isRecord(raw.item)) return null;
  const { word, ref, text, hint } = raw.item;
  if (!isWord(word) || typeof ref !== 'string' || !ref || typeof text !== 'string' || !text) return null;
  if (raw.day !== '' && !isDay(raw.day)) return null;
  const rows: string[] = [];
  for (const row of savedStrings(raw.rows)) {
    if (!isWord(row) || rows.length >= TRIES) continue;
    rows.push(row);
    if (row === word) break; // nothing comes after the right one
  }
  // (one from before there were levels is Medium, which is the game as it was)
  const round: Round = { day: raw.day, item: { word, ref, text, hint: typeof hint === 'string' ? hint : '' }, rows, typing: '', nudged: raw.nudged === true, level: readLevel(raw.level) };
  if (isOver(round) || typeof raw.typing !== 'string') return round;
  return { ...round, typing: raw.typing.replace(/[^a-z]/g, '').slice(0, LETTERS - given(round).length) };
}

export type Basket = {
  /** How to play has been shown. */
  seen: boolean;
  /** How many words have been found in all. The only thing counted: there is no streak. */
  gathered: number;
  /** The words played since the pool last began again, so that none of them comes a second time. */
  used: string[];
};

export function readBasket(raw: unknown): Basket {
  const r = isRecord(raw) ? raw : {};
  const n = typeof r.gathered === 'number' && Number.isFinite(r.gathered) ? Math.max(0, Math.floor(r.gathered)) : 0;
  return { seen: r.seen === true, gathered: n, used: [...new Set(savedStrings(r.used).filter(isWord))] };
}

/** The basket once a round is over. */
export function gather(basket: Basket, r: Round): Basket {
  const { word } = r.item;
  return {
    ...basket,
    gathered: basket.gathered + (isWon(r) ? 1 : 0),
    used: basket.used.includes(word) ? basket.used : [...basket.used, word],
  };
}

/* ------------------------------ gather another ------------------------------ */

/**
 * The next word after today's. Never one already played until every other one has been, and then it all begins again.
 * `soon` are words about to come round as a day's word: they are left for their day for as long as there are others.
 * `at` is a number from 0 up to 1 that says which of the ones left. Null when there is no other word at all.
 */
export function nextWord(
  pool: readonly WordItem[],
  used: readonly string[],
  just: string,
  soon: readonly string[],
  at: number,
): { item: WordItem; used: string[] } | null {
  const others = pool.filter(i => isWord(i.word) && i.word !== just);
  if (!others.length) return null;
  const gone = new Set(used);
  const held = new Set(soon);
  const fresh = others.filter(i => !gone.has(i.word));
  const from = fresh.length ? fresh : others; // every one has been played: begin again
  const free = from.filter(i => !held.has(i.word));
  const choice = free.length ? free : from;
  const item = choice[Math.min(choice.length - 1, Math.max(0, Math.floor(at * choice.length)))];
  return { item, used: fresh.length ? [...used] : [just].filter(isWord) };
}

/** The day `n` days after this one. */
export function dayAfter(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** How long it is until the day changes on this phone, in milliseconds. */
export function untilMidnight(now: Date): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime();
}

/* ------------------------------ what is said ------------------------------ */

/** What your pal says about the guess just sent. Most of the time, nothing. */
export function remark(r: Round): string | null {
  const last = r.rows[r.rows.length - 1];
  if (!last || isOver(r)) return null;
  if (last === 'jesus') return 'Always a good answer';
  if (last === 'manna') return 'I thought so too';
  if (r.rows.length === TRIES - 1) return 'Last one. Take your time';
  const marks = score(last, r.item.word);
  if (marks.filter(m => m === 'right').length === LETTERS - 1) return 'So close';
  return marks.every(m => m === 'no') ? 'Well, that is good to know' : null;
}

/** When the word is found: how many tries, and something warm to go with it. */
const HEADS = ['First try.', 'Two tries.', 'Three tries.', 'Four tries.', 'Five tries.', 'Six tries.'];
export const WIN_LINES: readonly (readonly string[])[] = [
  ['The dew is not even dry yet.', 'Did the ravens tell you?', 'One lost sheep, found straight away.', 'Somebody has been reading ahead.'],
  ['You were up before the sun.', 'Two by two, like the ark.', 'You hardly had to bend down.', 'Solomon is taking notes.'],
  ['Sweet as wafers made with honey.', 'Jonah needed three whole days.', 'Straight into the basket.', 'Your pal is telling everybody.'],
  ['A full pot and nothing spilled.', 'Good, steady gathering.', 'Enough for today, and that is plenty.', 'That is breakfast sorted.'],
  ['Five loaves once fed a whole crowd.', 'David took five stones along, just in case.', 'Slow and sure fills the basket.', 'Every crumb counts.'],
  ['Just before the sun melted it.', 'Six days of work, and then a rest.', 'The last one in the basket is the sweetest.', 'Your pal can breathe again.'],
];
/** When it is not. Nobody has done anything wrong. */
export const LOSE_LINES: readonly string[] = [
  'It melted before we got to it. It does that.',
  'Nobody knew what manna was at first, either.',
  'He that gathered little had no lack. (Exodus 16:18)',
  'Your pal missed it too, and is being very quiet.',
  'It was hiding under the dew the whole time.',
  'Plenty more where that came from.',
];

/** What is said about a finished round: `head`, and a warm or funny line. The same round always gets the same one. */
export function verdict(r: Round): { head: string; line: string } {
  const won = isWon(r);
  const lines = won ? WIN_LINES[r.rows.length - 1] : LOSE_LINES;
  const seed = [...`${r.day}${r.item.word}${r.rows.length}`].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const head = won ? HEADS[r.rows.length - 1] : `The word was ${r.item.word.toUpperCase()}.`;
  return { head: won && r.level === 'hard' ? head.replace('.', ', on Hard.') : head, line: lines[seed % lines.length] };
}

/** "12 words gathered so far." Nothing at all before the first one, and something more for that one. */
export function countLine(n: number, won: boolean): string {
  if (n < 1) return '';
  if (n === 1) return won ? 'Your very first word gathered.' : 'One word gathered so far.';
  return `${n.toLocaleString('en-US')} words gathered so far.`;
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
/** Today's card on the Quests page: its one line, its button, and its six marks in words. Null is a word not begun. */
export function cardWords(r: Round | null): { line: string; button: string; marks: string } {
  const used = r?.rows.length ?? 0;
  const marks = `${used} of ${TRIES} tries used`;
  if (r && isOver(r)) return { line: '', button: 'See the verse', marks: isWon(r) ? `Found on try ${used} of ${TRIES}` : marks };
  return {
    line: used ? `${COUNT[used]} ${used === 1 ? 'try' : 'tries'} in. ${COUNT[TRIES - used]} to go.` : 'Today\u2019s five-letter word is ready to gather.',
    button: used || r?.typing ? 'Keep going' : 'Play',
    marks,
  };
}

const HEART: Record<Mark, string> = { right: '\u{1F49B}', near: '\u{1F499}', no: '\u{1F90D}' };
/**
 * What is sent to a friend: how it went in hearts, and where to get the app. Never the word, and never the verse. The
 * words around the hearts are chosen so that none of them can be a day's word (the tests check it).
 */
export function shareText(r: Round, number: number, link: string): string {
  const n = r.rows.length;
  const name = `${r.day ? `Manna ${number}` : 'A second helping of Manna'}${levelWord(r.level)}`;
  const how = isWon(r) ? `in ${n} ${n === 1 ? 'try' : 'tries'}` : 'and it got away';
  const hearts = r.rows.map(row => score(row, r.item.word).map(m => HEART[m]).join(''));
  return [`${name}, ${how}`, ...hearts, '', 'A new Bible word each morning. Can you find it?', link].join('\n');
}

/* ------------------------------ how big ------------------------------ */

/** How big a tile is, and the space between two, so that six rows of five fit in the room there is. */
export function fit(width: number, height: number): { tile: number; gap: number } {
  const gap = Math.min(width, height) < 300 ? 4 : 6;
  const tile = Math.min((height - gap * (TRIES - 1)) / TRIES, (width - gap * (LETTERS - 1)) / LETTERS, 68);
  return { tile: Math.max(20, Math.floor(tile)), gap };
}

/** The picture across the top (src/games/scenes/MannaScene.tsx), on its own board 390 wide and 300 tall: where the roofs of the tents begin, and where the basket and your pal stand. What is added to its height moves both down by this much of it. */
const CAMP = { roofs: 139, ground: 193, moves: 0.44 } as const;
/** How tall the page's head is under the clock, without the title's own line. */
const HEAD = 62;

/**
 * How tall the picture is, so that the title stands in the sky above the tents, however long it gets ("Manna 365"). And
 * how far below the page's head the ground is: that is where the board begins. `top` is the clock's strip, and `grown`
 * how much larger somebody has set their words.
 */
export function camp(width: number, top: number, grown = 1): { height: number; ground: number } {
  const scale = Math.max(1, width / 390);
  const wanted = 300 + ((top + HEAD + 33 * grown) / scale - CAMP.roofs) / CAMP.moves;
  const height = Math.round(Math.min(380, Math.max(220, wanted)));
  return { height, ground: Math.round((CAMP.ground + (height - 300) * CAMP.moves) * scale - top - HEAD - 40 * grown) };
}

/**
 * Where the choice of level lies: over the last empty rows of the board, as many as it takes, until a letter is typed.
 * `needs` is how tall it is.
 */
export function choiceAt(height: number, { tile, gap }: { tile: number; gap: number }, needs: number): { top: number; height: number } {
  const foot = (height - tile * TRIES - gap * (TRIES - 1)) / 2;
  const rows = Math.min(TRIES - 1, Math.ceil((needs - foot) / (tile + gap)));
  const top = foot + (TRIES - rows) * (tile + gap) - gap / 2;
  return { top, height: height - top };
}

/** How far down the room the middle of a row is, with the board in the middle of it. */
export const rowMiddle = (height: number, { tile, gap }: { tile: number; gap: number }, row: number): number =>
  (height - tile * TRIES - gap * (TRIES - 1)) / 2 + row * (tile + gap) + tile / 2;
