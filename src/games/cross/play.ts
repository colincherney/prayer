// The rules of the crossword once there is a puzzle: where the cursor goes, which words are finished, what Help does,
// and how a saved game is read back. Plain code: the drawing is in Board.tsx and Panels.tsx.
//
// A word is finished when every letter in it is right. It then settles, and its letters can no longer be changed, so a
// slip of the thumb never undoes one.
//
// That is Medium. The puzzle is the same at every level, and only what it tells you is different. On Easy the first
// letter of every word is in from the start, and each letter tells you by itself: a right one settles, a wrong one is
// crossed out. On Hard nothing is told, and there is no help, until the last square is filled.

import { type Level, LEVELS, levelWord, readLevel } from '../level';
import type { CrossItem } from '../types';
import { problem } from './grid';

export type Way = 'across' | 'down';

/** One answer of a puzzle, and the squares it stands in (counted row by row, from 0). */
export type Clue = { i: number; way: Way; n: number; answer: string; clue: string; ref?: string; squares: readonly number[] };

export type Play = {
  cross: CrossItem;
  /** What it was begun at, or has been made since: only ever easier. */
  level: Level;
  /** What stands in each square, row by row: a letter, a space for a square that is still empty, '.' for no square. */
  letters: string;
  /** The square that is being written in, and which way the writing goes. */
  at: number;
  way: Way;
  /** Squares that Check has marked. Each stays marked until it is changed. */
  wrong: readonly number[];
  /** Squares that Help has filled in. */
  shown: readonly number[];
  /** How many times Help has shown something. */
  peeks: number;
  /** Letters that were there already and that the cursor has just jumped over: see `type`. Not read back. */
  over?: string;
};

const WAYS: readonly Way[] = ['across', 'down'];
const other = (way: Way): Way => (way === 'across' ? 'down' : 'across');

/* ------------------------------ the puzzle ------------------------------ */

const known = new WeakMap<CrossItem, readonly Clue[]>();
/** Every answer of a puzzle: those across, then those down. The same list each time for the same puzzle. */
export function cluesOf(cross: CrossItem): readonly Clue[] {
  const before = known.get(cross);
  if (before) return before;
  const wide = cross.rows[0].length;
  const list = WAYS.flatMap(way => cross[way].map(w => ({ ...w, way }))).map(
    ({ way, n, r, c, answer, clue, ref }, i): Clue => ({
      i,
      way,
      n,
      answer,
      clue,
      ...(ref ? { ref } : null),
      squares: Array.from({ length: answer.length }, (_, k) => (way === 'across' ? r * wide + c + k : (r + k) * wide + c)),
    }),
  );
  known.set(cross, list);
  return list;
}

/** The right letter for a square ('.' where there is none). */
const rightAt = (cross: CrossItem, at: number): string => {
  const wide = cross.rows[0].length;
  return cross.rows[Math.floor(at / wide)]?.[at % wide] ?? '.';
};
const isSquare = (cross: CrossItem, at: number): boolean => Number.isInteger(at) && at >= 0 && rightAt(cross, at) !== '.';

/** The answer that runs through a square one way, if there is one. */
export const clueAt = (cross: CrossItem, at: number, way: Way): Clue | undefined => cluesOf(cross).find(c => c.way === way && c.squares.includes(at));
/** The answer that is being written. */
export const currentClue = (p: Play): Clue => clueAt(p.cross, p.at, p.way) ?? clueAt(p.cross, p.at, other(p.way)) ?? cluesOf(p.cross)[0];

/** How much there is to an answer: a short word first, a verse with a blank in it later, across a little before down. */
const weight = (c: Clue): number => c.answer.length + (c.clue.includes('_') ? 3 : 0) + (c.way === 'down' ? 0.5 : 0);
/** A new game, at the easiest answer there is, so that the first word is in within a few seconds. */
export function startPlay(cross: CrossItem, level: Level = 'medium'): Play {
  const first = cluesOf(cross).reduce((best, c) => (weight(c) < weight(best) ? c : best));
  const fresh: Play = { cross, level, letters: cross.rows.join('').replace(/[A-Z]/g, ' '), at: first.squares[0], way: first.way, wrong: [], shown: [], peeks: 0 };
  return level === 'easy' ? goTo(withFirsts(fresh), first) : fresh;
}
/** With the first letter of every answer in its place. */
function withFirsts(p: Play): Play {
  const firsts = new Set(cluesOf(p.cross).map(c => c.squares[0]));
  return { ...p, letters: [...p.letters].map((letter, at) => (firsts.has(at) ? rightAt(p.cross, at) : letter)).join('') };
}

/* ------------------------------ how it stands ------------------------------ */

const isRight = (p: Play, at: number): boolean => p.letters[at] === rightAt(p.cross, at);
/** Whether the whole puzzle is right. */
export const isDone = (p: Play): boolean => p.letters === p.cross.rows.join('');
/** Whether an answer is right, as far as the game lets on: on Hard nothing is, until all of it is. */
export const isFinished = (p: Play, clue: Clue): boolean => (p.level === 'hard' ? isDone(p) : clue.squares.every(at => isRight(p, at)));
/** The answers that are finished, by their place in cluesOf. */
export const finishedClues = (p: Play): ReadonlySet<number> => new Set(cluesOf(p.cross).filter(c => isFinished(p, c)).map(c => c.i));
/** Whether the letter in a square is there to stay: it belongs to a finished word, or Help put it there, or (on Easy) it is right. */
export const isSettled = (p: Play, at: number): boolean =>
  p.shown.includes(at) || (p.level === 'easy' && isRight(p, at)) || cluesOf(p.cross).some(c => c.squares.includes(at) && isFinished(p, c));
/** Every square whose letter is there to stay. */
export function settledSquares(p: Play): ReadonlySet<number> {
  const right = p.level === 'easy' ? [...p.letters].flatMap((letter, at) => (letter !== '.' && isRight(p, at) ? [at] : [])) : [];
  return new Set([...p.shown, ...right, ...cluesOf(p.cross).filter(c => isFinished(p, c)).flatMap(c => c.squares)]);
}
/** Whether no square is empty. */
export const isFull = (p: Play): boolean => !p.letters.includes(' ');
/** Whether anything has been written yet. (The letters that Easy begins with were not written by anybody.) */
export const isBegun = (p: Play): boolean => p.letters !== startPlay(p.cross, p.level).letters;

/* ------------------------------ moving about ------------------------------ */

const moved = (p: Play, at: number, way: Way, over = ''): Play => (p.at === at && p.way === way && !p.over && !over ? p : { ...p, at, way, over });
const lettersIn = (p: Play, squares: readonly number[]): string => squares.map(at => p.letters[at]).join('');
/** What is written for an answer so far, to be read out: "empty, E, empty". Nothing at all when nothing is. */
export function soFar(p: Play, clue: Clue): string {
  const there = clue.squares.map(at => p.letters[at]);
  return there.some(letter => letter !== ' ') ? there.map(letter => (letter === ' ' ? 'empty' : letter)).join(', ') : '';
}
/** Runs of letters with a space between them, leaving out empty ones. */
const joined = (...runs: (string | undefined)[]): string => runs.filter(Boolean).join(' ');

/** With the letters that stand before the cursor in its word let go by, for somebody who types the whole word (see `type`). */
const fromHere = (p: Play): Play => {
  const { squares } = currentClue(p);
  return { ...p, over: lettersIn(p, squares.slice(0, squares.indexOf(p.at))).trim() };
};

/** To an answer: its first empty square, or, when it is full, the first one that may still be changed. */
export function goTo(p: Play, clue: Clue): Play {
  const empty = clue.squares.findIndex(at => p.letters[at] === ' ');
  const k = Math.max(0, empty < 0 ? clue.squares.findIndex(at => !isSettled(p, at)) : empty);
  return moved(p, clue.squares[k], clue.way, lettersIn(p, clue.squares.slice(0, k)));
}

/**
 * The answer after this one (or before it, with -1), going round. Finished ones are passed by while others are left. (On
 * Hard it is the full ones, right or wrong, and once all are full none of them.)
 */
export function nextClue(p: Play, by: 1 | -1): Clue {
  const all = cluesOf(p.cross);
  const from = currentClue(p).i;
  const open = isDone(p) || (p.level === 'hard' && isFull(p)) ? () => true : (c: Clue) => (p.level === 'hard' ? hasRoom(p, c) : !isFinished(p, c));
  for (let k = 1; k <= all.length; k++) {
    const c = all[(from + by * k + all.length * k) % all.length];
    if (open(c)) return c;
  }
  return all[from];
}
export const step = (p: Play, by: 1 | -1): Play => goTo(p, nextClue(p, by));

const hasRoom = (p: Play, c: Clue): boolean => c.squares.some(at => p.letters[at] === ' ');
/**
 * Where to go from a word that is finished: to one that crosses it, so that each word gives a start on the next. The
 * one with the most of its letters in comes first, and then the shortest. When none that crosses it has an empty
 * square, any other by the same rule; and when no other has a letter yet, the next in the list.
 */
function leadsTo(p: Play, clue: Clue): Clue {
  const share = (c: Clue) => c.squares.filter(at => p.letters[at] !== ' ').length / c.squares.length;
  const open = cluesOf(p.cross).filter(c => hasRoom(p, c) && share(c) > 0);
  const crossing = open.filter(c => c.squares.some(at => clue.squares.includes(at)));
  const [best] = (crossing.length ? crossing : open).sort((a, b) => share(b) - share(a) || a.squares.length - b.squares.length || a.i - b.i);
  return best ?? nextClue(p, 1);
}

/** The other answer through the same square, if there is one. */
const turn = (p: Play): Play => (clueAt(p.cross, p.at, other(p.way)) ? moved(p, p.at, other(p.way)) : p);

/**
 * A tap on a square goes there, going the same way as before if it can, unless that word is finished and the other one
 * is not. A tap on the square you are in turns.
 */
export function tap(p: Play, at: number): Play {
  if (!isSquare(p.cross, at)) return p;
  if (at === p.at) return turn(p);
  const [same, cross] = [clueAt(p.cross, at, p.way), clueAt(p.cross, at, other(p.way))];
  return moved(p, at, !same || (cross && isFinished(p, same) && !isFinished(p, cross)) ? other(p.way) : p.way);
}

/** One square up, down, left or right, over any gap: for the arrow keys of a real keyboard. */
export function arrow(p: Play, by: 'up' | 'down' | 'left' | 'right'): Play {
  const way: Way = by === 'left' || by === 'right' ? 'across' : 'down';
  // the first press turns, if there is a word that way
  if (way !== p.way && clueAt(p.cross, p.at, way)) return moved(p, p.at, way);
  const wide = p.cross.rows[0].length;
  const add = by === 'left' || by === 'up' ? -1 : 1;
  let r = Math.floor(p.at / wide);
  let c = p.at % wide;
  for (;;) {
    if (way === 'across') c += add;
    else r += add;
    if (r < 0 || c < 0 || c >= wide || r >= p.cross.rows.length) return p;
    const at = r * wide + c;
    if (isSquare(p.cross, at)) return moved(p, at, clueAt(p.cross, at, way) ? way : other(way));
  }
}

/* ------------------------------ writing ------------------------------ */

const without = (list: readonly number[], at: number): readonly number[] => (list.includes(at) ? list.filter(x => x !== at) : list);
const written = (p: Play, at: number, letter: string): Play => ({ ...p, letters: p.letters.slice(0, at) + letter + p.letters.slice(at + 1), wrong: without(p.wrong, at), over: '' });

/**
 * Where the cursor goes once a square of this answer has been filled: the next empty square of it, then any other
 * empty square of it. Once the word is finished, on to another (leadsTo); if it is full and not right, back to its
 * start, to have another go. (On Hard that would give it away, so it is on to another either way.) `along` is for writing over what was there: then it is simply the next square that may be
 * changed, so that a wrong word can be written over from end to end.
 */
function onward(p: Play, clue: Clue, along: boolean, over = ''): Play {
  const from = clue.squares.indexOf(p.at) + 1;
  const after = clue.squares.slice(from);
  const empty = (at: number) => p.letters[at] === ' ';
  const to = (along ? after.find(at => !isSettled(p, at)) : undefined) ?? after.find(empty) ?? clue.squares.find(empty);
  if (to === undefined) {
    if (isDone(p)) return p;
    const next = goTo(p, p.level === 'hard' || isFinished(p, clue) ? leadsTo(p, clue) : clue);
    return { ...next, over: joined(over, lettersIn(p, after), next.over) };
  }
  const k = clue.squares.indexOf(to);
  return moved(p, to, clue.way, k < from ? '' : joined(over, lettersIn(p, clue.squares.slice(from, k))));
}

/**
 * A letter typed: it goes in the square you are in, and the cursor moves on to the next empty one.
 *
 * Some people type only the letters that are missing, and some type the whole word. Both work: a letter that was
 * there already, and that the cursor has just jumped over or left behind (`over`), is let go by when it is typed all
 * the same. Unless it belongs in this square too, like the second N of MANNA. Then it is put in, and the next N is the
 * one that is let go by.
 */
export function type(p: Play, typed: string): Play {
  const letter = typed.toUpperCase();
  const clue = currentClue(p);
  if (!/^[A-Z]$/.test(letter) || isFinished(p, clue)) return p;
  // (`over` may hold several runs: the end of the last word, the start of this one. Any of them may be passed over.)
  const over = p.over ?? '';
  const k = ` ${over}`.indexOf(` ${letter}`);
  if (k >= 0 && rightAt(p.cross, p.at) !== letter) return { ...p, over: over.slice(k + 1).trim() };
  if (isSettled(p, p.at)) {
    // this one stays as it is; another letter than the one that stands here is meant for the next square
    const next = onward({ ...p, over: '' }, clue, true);
    return p.letters[p.at] === letter || currentClue(next).i !== clue.i || isSettled(next, next.at) ? next : type(next, letter);
  }
  const had = p.letters[p.at];
  const put = written(p, p.at, letter);
  // on Easy a wrong one is crossed out there and then
  const told = p.level === 'easy' && !isRight(put, p.at) ? { ...put, wrong: [...put.wrong, p.at] } : put;
  return onward(told, clue, had !== ' ', k < 0 ? '' : joined(over.slice(k + 1).trim(), letter));
}

/**
 * The words that were filled by what has just been written and are not right, for them to shake their heads. Also one
 * that was full already, when it has been written over to its end and is still not right. None on Easy, where the letter
 * itself has said so, and none on Hard, which keeps quiet.
 */
export function notQuite(before: Play, after: Play): readonly Clue[] {
  if (after.level !== 'medium') return [];
  const here = currentClue(before).i;
  return cluesOf(after.cross).filter(c => {
    if (hasRoom(after, c) || isFinished(after, c)) return false;
    return hasRoom(before, c) || (c.i === here && currentClue(after).i === here && c.squares.indexOf(after.at) <= c.squares.indexOf(before.at));
  });
}

/** Delete: empties the square you are in, or, when it is empty already, goes back one and empties that. */
export function erase(p: Play): Play {
  if (isDone(p)) return p;
  if (p.letters[p.at] !== ' ' && !isSettled(p, p.at)) return written(p, p.at, ' ');
  const { squares, way } = currentClue(p);
  const back = squares.slice(0, squares.indexOf(p.at)).reverse().find(at => !isSettled(p, at));
  return back === undefined ? p : moved(written(p, back, ' '), back, way);
}

/* ------------------------------ easier, or harder ------------------------------ */

/** The levels a puzzle can still go to: all three before anything is written, and after that only an easier one. */
export const levelsFor = (p: Play): readonly Level[] => (isBegun(p) ? LEVELS.slice(0, LEVELS.indexOf(p.level) + 1) : LEVELS);
/** The same puzzle at another level, if it can go there. What has been written stays. */
export function atLevel(p: Play, level: Level): Play {
  if (level === p.level || isDone(p) || !levelsFor(p).includes(level)) return p;
  if (!isBegun(p)) return startPlay(p.cross, level);
  const out = level === 'easy' ? check(withFirsts({ ...p, level })) : { ...p, level };
  // (the square that was being written in may hold a letter now that is there to stay)
  const clue = currentClue(out);
  return isDone(out) ? out : isSettled(out, out.at) ? goTo(out, isFinished(out, clue) ? leadsTo(out, clue) : clue) : fromHere(out);
}

/* ------------------------------ help ------------------------------ */

/** Marks every letter that is not right. */
export function check(p: Play): Play {
  const wrong = [...p.letters].flatMap((letter, at) => (/[A-Z]/.test(letter) && !isRight(p, at) ? [at] : []));
  return { ...p, wrong };
}

/** Puts some letters in, and counts one peek if that changed anything. */
function reveal(p: Play, squares: readonly number[]): Play {
  const fresh = squares.filter(at => !isRight(p, at));
  if (!fresh.length) return p;
  let out = p;
  for (const at of fresh) out = written(out, at, rightAt(p.cross, at));
  return { ...out, shown: [...p.shown, ...fresh], peeks: p.peeks + 1 };
}
/** The square that "Show this letter" fills: the one you are in, or the next one in the word that is not right yet. */
function square(p: Play): number | undefined {
  const { squares } = currentClue(p);
  const k = squares.indexOf(p.at);
  return [...squares.slice(k), ...squares.slice(0, k)].find(at => !isRight(p, at));
}
export function showLetter(p: Play): Play {
  const at = square(p);
  if (at === undefined) return p;
  const clue = currentClue(p);
  return onward({ ...reveal(p, [at]), at, way: clue.way }, clue, false);
}
export function showWord(p: Play): Play {
  const clue = currentClue(p);
  const out = reveal(p, clue.squares);
  return out === p || isDone(out) ? out : goTo(out, leadsTo(out, clue));
}

/* ------------------------------ afterwards ------------------------------ */

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
/** "three", and plain figures past twelve. */
const inWords = (n: number): string => COUNT[n] ?? String(n);
/** Peeks are counted up to this many. Past it, nobody is counting. */
const COUNTED = 3;

const capital = (s: string): string => s[0].toUpperCase() + s.slice(1);
const PRAISE = [
  'Every word in its place.',
  'The last one. Lovely work.',
  'Filled right to the corners.',
  'Neat as a fresh scroll.',
  'Not one square left over.',
  'Well done. Ink suits you.',
  'The sheep are impressed.',
];
/** The line that greets a finished puzzle: always the same one for the same puzzle. */
export const praise = (cross: CrossItem): string => PRAISE[[...cross.rows.join('')].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % PRAISE.length];
/** And what is said of the peeks. */
export function onPeeks(peeks: number, level: Level = 'medium'): string {
  if (level === 'hard') return 'On Hard, with no help at all.';
  if (peeks < 1) return 'And not a single peek.';
  if (peeks === 1) return 'One little peek. Nobody minds.';
  return peeks <= COUNTED ? `${capital(inWords(peeks))} peeks. That\u2019s what help is for.` : 'With a little help, like most good things.';
}
/** What Check found. */
export function onCheck(p: Play): string {
  const n = p.wrong.length;
  if (n) return n === 1 ? 'One letter isn\u2019t right yet. It\u2019s crossed out.' : `${capital(inWords(n))} letters aren\u2019t right yet. They\u2019re crossed out.`;
  return isBegun(p) ? 'All right so far.' : 'Nothing to check yet.';
}

/** What is said when every square is full and it is not right: at each level, where to go from here. */
export function onFull(level: Level): string {
  if (level === 'easy') return 'Every square is full. Only the crossed out letters aren\u2019t right yet.';
  if (level === 'hard') return 'All full, but something isn\u2019t right yet. Stuck? Tap \u201CHard\u201D for an easier way.';
  return 'Every square is full, but something isn\u2019t right yet. Help can find it.';
}

/** What is shared. It says nothing about the puzzle. `number` is null for one that is not the day's. */
export function boast(number: number | null, peeks: number, level: Level = 'medium'): string {
  const how = level === 'hard' ? 'with no help at all' : peeks < 1 ? 'no peeking' : peeks === 1 ? 'with one peek' : peeks <= COUNTED ? `with ${inWords(peeks)} peeks` : 'with a little help';
  return `${number === null ? 'A little crossword' : `Little Crossword ${number}`}${level === 'medium' ? '' : `${levelWord(level)}:`} done, ${how}.`;
}

/** Up to three answers that came from a verse, each from another book where there are enough, for reading afterwards. */
export function versesOf(cross: CrossItem, most = 3): { ref: string; answer: string }[] {
  const all = cluesOf(cross).flatMap(({ ref, answer }) => (ref ? [{ ref, answer }] : []));
  const book = (ref: string) => ref.replace(/ \d+(:.*)?$/, '');
  const out: { ref: string; answer: string }[] = [];
  for (const sameBook of [false, true]) {
    for (const v of all) {
      if (out.length >= most) return out;
      if (!out.some(o => o.ref === v.ref || (!sameBook && book(o.ref) === book(v.ref)))) out.push(v);
    }
  }
  return out;
}

/* ------------------------------ what is saved ------------------------------ */

/** The crosswords as the phone keeps them. */
export type Saved = {
  /** The day's own, and its day. */
  today: { day: string; play: Play } | null;
  /** The last "Another one". */
  more: Play | null;
  /** Which of the two was open last. */
  on: 'today' | 'more';
  /** The answers of the last puzzles, the newest last, so that the next one is made of others. */
  used: readonly string[];
  /** How many have been finished in all. (The shelf on the Me tab shows them, so it reads this too.) */
  done: number;
};
export const EMPTY: Saved = { today: null, more: null, on: 'today', used: [], done: 0 };
/** A game that was begun and left in the middle, or null. */
const left = (p: Play | null | undefined): Play | null => (p && isBegun(p) && !isDone(p) ? p : null);

/**
 * With a game put back in its place after a change. On a new day yesterday's makes room for today's. If it was left in
 * the middle it is not lost: it is what "Another one" opens next (unless there is one waiting there already).
 */
export function put(s: Saved, on: Saved['on'], day: string, play: Play): Saved {
  const was = on === 'more' ? s.more : s.today?.day === day ? s.today.play : null;
  const done = s.done + (isDone(play) && !(was && isDone(was)) ? 1 : 0); // counted once, when its last letter goes in
  if (on === 'more') return { ...s, on, more: play, done };
  const old = s.today && s.today.day !== day ? s.today.play : null;
  return { ...s, on, today: { day, play }, more: left(s.more) ?? left(old), used: old ? usedUp(s.used, old.cross) : s.used, done };
}
/** The one that "Another one" takes up again, if there is one. */
export const waiting = (s: Saved): Play | null => left(s.more);
/** How many answers are remembered: about the last fifteen puzzles. */
const USED = 160;
/** The answers of this puzzle have now been used. */
export const usedUp = (used: readonly string[], cross: CrossItem): string[] => {
  const now = cluesOf(cross).map(c => c.answer);
  return [...used.filter(a => !now.includes(a)), ...now].slice(-USED);
};

/** For how many days a clue has a rest. The day's puzzles see to it themselves: each takes its clues from a quarter of its own (gridPick, in grid.ts). */
const REST = 4;
/** So many clues still make a good puzzle. With fewer, its words hang together by less. */
const LEAST = 60;
/** The answers of about the last nine puzzles: the ones somebody would remember. */
const RECENT = 99;
/**
 * The clues that an extra puzzle is made of. Not the ones of the last puzzles, and none that the next three days take
 * theirs from, or tomorrow's would be half done already. When that leaves too few, the ones that matter least come back
 * in: those of long ago, then those of the day that is furthest off.
 * `own`: the clues that come with the app, which are the ones the day's puzzles are made of.
 */
export function choiceOf<T extends { answer: string }>(pool: readonly T[], own: readonly { answer: string }[], day: number, used: readonly string[]): readonly T[] {
  const days = Math.max(1, Math.min(REST, Math.floor(own.length / 100)));
  const ahead: string[] = [];
  for (let k = days - 1; k > 0; k--) own.forEach((c, i) => i % days === (day + k) % days && ahead.push(c.answer));
  const there = new Set(pool.map(c => c.answer));
  const resting = new Set<string>();
  for (const answer of [...used.slice(0, -RECENT), ...ahead, ...used.slice(-RECENT)]) {
    resting.delete(answer); // (one that is named twice stands where it matters most)
    if (there.has(answer)) resting.add(answer);
  }
  const back = Math.max(0, resting.size - Math.max(0, pool.length - LEAST));
  const out = new Set([...resting].slice(back));
  return pool.filter(c => !out.has(c.answer));
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const numbers = (v: unknown, ok: (n: number) => boolean): number[] => (Array.isArray(v) ? [...new Set(v.filter((n): n is number => typeof n === 'number' && ok(n)))] : []);

/** One saved game, or null when it cannot be played: the puzzle is not sound, or the letters do not belong to it. */
export function readPlay(raw: unknown): Play | null {
  if (!isObject(raw) || problem(raw.cross)) return null;
  const cross = raw.cross as CrossItem;
  const fresh = startPlay(cross, readLevel(raw.level)); // (saved before there were levels: Medium)
  const { letters } = raw;
  if (typeof letters !== 'string' || letters.replace(/[A-Z]/g, ' ') !== cross.rows.join('').replace(/[A-Z]/g, ' ')) return fresh;
  const read: Play = { ...fresh, letters };
  const at = typeof raw.at === 'number' && isSquare(cross, raw.at) ? raw.at : fresh.at;
  const wanted: Way = raw.way === 'down' ? 'down' : 'across';
  const shown = numbers(raw.shown, n => isSquare(cross, n) && isRight(read, n));
  return fromHere({
    ...read,
    at,
    way: clueAt(cross, at, wanted) ? wanted : other(wanted),
    wrong: numbers(raw.wrong, n => isSquare(cross, n) && letters[n] !== ' ' && !isRight(read, n)),
    shown,
    peeks: typeof raw.peeks === 'number' && Number.isInteger(raw.peeks) && raw.peeks >= 0 ? Math.min(raw.peeks, 99) : shown.length ? 1 : 0,
  });
}

/** All of it, from whatever was saved. A part that cannot be read is as if it had never been. */
export function readSaved(raw: unknown): Saved {
  if (!isObject(raw)) return EMPTY;
  const day = isObject(raw.today) && typeof raw.today.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.today.day) ? raw.today.day : null;
  const play = day && isObject(raw.today) ? readPlay(raw.today.play) : null;
  const extra = readPlay(raw.more);
  const more = extra && !isDone(extra) ? extra : null; // a finished one is over and done with
  return {
    today: day && play ? { day, play } : null,
    more,
    on: raw.on === 'more' && more ? 'more' : 'today',
    used: Array.isArray(raw.used) ? raw.used.filter((a): a is string => typeof a === 'string' && /^[A-Z]{3,9}$/.test(a)).slice(-USED) : [],
    done: Math.max(typeof raw.done === 'number' && Number.isInteger(raw.done) && raw.done >= 0 ? raw.done : 0, play && isDone(play) ? 1 : 0),
  };
}
