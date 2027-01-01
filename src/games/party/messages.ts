// What the phones in a room say to each other, and the door it all has to come through. A room's channel is open to
// anyone who has its code, so a message may be broken, out of date, or made up by somebody unkind. Everything that
// arrives is read here into a fresh copy of the right shape and a sensible size, or it is thrown away. Nothing that is
// not listed here gets through.
//
//   room   the host, to everyone     the whole room as they may see it (`seen` in engine.ts)
//   bye    the host, to everyone     the room is closed
//   act    a guest, to the host      what they tapped: numbers, their id and which pal they are, never any words
//   here   a guest, to the host      "I am still here"
//   who    anyone, to the host       "is there a room with this code?"
//
// The words in a room come from the host's puzzles. A guest's phone does not take that on trust: it shows a page only when
// every line on it is in the puzzles that are built into its own copy of the app (linesOf in decks.ts). So nobody can write
// anything here that somebody else will see, not even with an app that they have changed. (Rules about words are not
// enough for that: "hurt yourself" is made of plain ones.) It also puts each page back into the puzzle it came from, which
// has to be whole and of the right size (../content/check.ts).
//
// Plain TypeScript: the tests run it as it is.

import type { PetId } from '@/components/pets/registry';

import { problem } from '../content/check';
import { LEVELS } from '../level';
import type { RoadStep } from '../types';
import { HAPPENED, WHO } from './decks';
import { HAND, HOPS } from './engine';
import { SPOKEN } from './letters';
import { isKey, randomNumber, type Seal } from './seal';
import { ROOM_MAX, TINTS, type Act, type Ask, type PartyGame, type Player, type Room, type Stage } from './types';

/* ------------------------------ codes ------------------------------ */

/** What a code is made of: no vowels, so that it cannot be a word, and nothing that looks like something else. */
export const CODE_LETTERS = 'BCDFGHJKLMNPRSTWXZ';
/** Even with no vowels some letters make you think of a word nobody wants to read out. Codes with these in are not given. */
const UNKIND = /BB|BCH|BTCH|BJ|CK|CLT|CM|CNT|CRP|DCX|DK|DM|FC|FG|FK|FX|GD|HJ|HLL|HM|HR|HTLR|JZ|KK|KLL|KMS|LSB|MF|NG|NZ|PN|PRN|PSS|PZ|RP|RTR|SCK|SHT|SHZ|SL|SS|STN|SX|THT|TT|TW|WHR|WR|WTF|XX/;

/** What a new code is made from: the letters that have a word of their own, for reading the code out (letters.ts). */
const GIVEN = [...CODE_LETTERS].filter(c => SPOKEN[c]);

/** A new code. `next` gives numbers from 0 up to 1. */
export function newCode(next: () => number = randomNumber): string {
  let code = '';
  // (about one in three has to be drawn again)
  for (let i = 0; i < 100 && (!code || UNKIND.test(code)); i++) code = Array.from({ length: 4 }, () => GIVEN[Math.floor(next() * GIVEN.length)]).join('');
  return code;
}

/** A code as somebody typed it ("k t r w"), or null when it cannot be one. */
export function cleanCode(typed: string): string | null {
  const code = String(typed).replace(/[\s-]/g, '').toUpperCase();
  return code.length === 4 && [...code].every(c => CODE_LETTERS.includes(c)) ? code : null;
}

/* ------------------------------ pieces ------------------------------ */

/** Every pal there is. (The type makes sure that none is missing.) */
const PALS: Readonly<Record<PetId, true>> = {
  lamb: true,
  dove: true,
  lion: true,
  ember: true,
  dragon: true,
  pumpkin: true,
  turkey: true,
  donkey: true,
  rat: true,
  ox: true,
  tiger: true,
  rabbit: true,
  loong: true,
  snake: true,
  horse: true,
  goat: true,
  monkey: true,
  rooster: true,
  dog: true,
  pig: true,
  frostLord: true,
  vesper: true,
  beloved: true,
  gladi: true,
};
const has = (o: object, key: string): boolean => Object.prototype.hasOwnProperty.call(o, key);
/** A pal this phone knows. One from a newer app, or nonsense, is a lamb. */
export const knownPal = (x: unknown): PetId => (typeof x === 'string' && has(PALS, x) ? (x as PetId) : 'lamb');

const isObject = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const isCount = (x: unknown, most: number, least = 0): x is number => typeof x === 'number' && Number.isInteger(x) && x >= least && x <= most;
const isText = (x: unknown): x is string => typeof x === 'string';
/** A person's id is the start of their chain of keys (seal.ts). A pal that plays along is "pal3". */
const isId = (x: unknown): x is string => isKey(x) || (isText(x) && /^pal\d{1,4}$/.test(x));

/** A list of things that all pass, or null. */
function readList<T>(x: unknown, least: number, most: number, ok: (item: unknown) => item is T): T[] | null {
  return Array.isArray(x) && x.length >= least && x.length <= most && x.every(ok) ? [...x] : null;
}
/** Who did what: an id and a number for each. */
function readNumbers(x: unknown, most: number): Record<string, number> | null {
  if (!isObject(x)) return null;
  const entries = Object.entries(x);
  if (entries.length > ROOM_MAX || !entries.every(([id, n]) => isId(id) && isCount(n, most))) return null;
  return Object.fromEntries(entries) as Record<string, number>;
}

/* ------------------------------ from a guest ------------------------------ */

/** What a guest may do, and nothing else: no more than numbers, an id and a pal. */
export function readAct(x: unknown): Extract<Act, { id: string; do: 'join' | 'leave' | 'hop' | 'pick' | 'lay' | 'vote' }> | null {
  if (!isObject(x) || !isKey(x.id)) return null;
  const { id } = x;
  if (x.do === 'join') return { do: 'join', id, pal: knownPal(x.pal) };
  if (x.do === 'leave') return { do: 'leave', id };
  if (x.do === 'hop') return { do: 'hop', id };
  if (!isCount(x.round, 99, 1)) return null;
  const { round } = x;
  if (x.do === 'pick' && isCount(x.option, 9)) return { do: 'pick', id, round, option: x.option };
  if (x.do === 'lay' && isCount(x.card, HAND)) return { do: 'lay', id, round, card: x.card };
  if (x.do === 'vote' && isCount(x.table, ROOM_MAX)) return { do: 'vote', id, round, table: x.table };
  return null;
}

export const readSeal = (x: unknown): Seal | null => (isObject(x) && isCount(x.n, 1e6, 1) && isKey(x.key) ? { n: x.n, key: x.key } : null);

/* ------------------------------ the words in a room ------------------------------ */

/**
 * What stands in for the part of a puzzle that is not out yet. Nobody ever sees it. None of it is a word, so that it can
 * never clash with what is there (a clue that says "nobody" gives away somebody who is called Nobody).
 */
const UNSAID = {
  name: 'Qxo',
  names: ['Qxa', 'Qxb', 'Qxc', 'Qxd', 'Qxe'],
  line: 'Qxo.',
  lines: ['Qxa.', 'Qxb.', 'Qxc.', 'Qxd.', 'Qxe.'],
  ref: 'Genesis 1:1',
  step: (): RoadStep => ({ ask: 'Qxo?', options: [{ say: 'Qxa', then: 'Qxa.' }, { say: 'Qxb', then: 'Qxb.' }] }),
};
const isCard = (x: unknown): x is string => problem('potcard', { card: x }) === null;
const isBlank = (x: unknown): x is string => problem('potline', { line: x }) === null;

/** A question from a quiz, or null when the puzzle it belongs to would not pass. */
function readQuiz(ask: Ask): Ask | null {
  const { show, text, lines = [], options, answer } = ask;
  const why = ask.why ?? UNSAID.line;
  const ref = ask.ref ?? UNSAID.ref;
  // until the answer is out, any of them will do for the right one
  const rest = options.filter((_, i) => i !== (answer ?? 0));
  if (show === 'words') return options.length === 2 && problem('fact', { say: text, yes: answer !== 1, why, ref }) === null ? { ...ask, options: [...HAPPENED] } : null;
  if (show === 'emoji') {
    // a story has three wrong titles. Easy shows one less, and Hard two more, so they are looked at three at a time.
    if (new Set(options).size < options.length) return null;
    for (let i = 0; i < rest.length; i += 3) {
      const wrong = [...rest.slice(i, i + 3), ...UNSAID.names].slice(0, 3);
      if (problem('emoji', { emoji: text, title: options[answer ?? 0], wrong, line: why, ref }) !== null) return null;
    }
    return ask;
  }
  if (lines.length < 1 || lines.length > 5 || options.length > 5) return null;
  const name = answer === undefined ? UNSAID.name : options[answer];
  const wrong = [...(answer === undefined ? options : rest), ...UNSAID.names].slice(0, 5);
  return problem('who', { name, clues: [...lines, ...UNSAID.lines.slice(lines.length)], wrong, about: why, ref }) === null ? { ...ask, text: WHO } : null;
}

/** What is known of the story in Crossroads, or false when it would not pass. */
function isRoad({ title, lines = [], ask, truth, ref }: { title?: string; lines?: readonly string[]; ask?: Ask; truth?: string; ref?: string }): boolean {
  const steps = [UNSAID.step(), UNSAID.step(), UNSAID.step()];
  if (ask) steps[0] = { ask: ask.text, options: ask.options.map((say, i) => ({ say, then: ask.then?.[i] ?? UNSAID.line })) };
  // the story so far is how it starts, and what came of each way that was chosen
  const [start = UNSAID.line, ...came] = lines;
  if (came.length > 2) return false;
  came.forEach((then, i) => (steps[1].options[i].then = then));
  return problem('road', { title: title ?? UNSAID.name, ref: ref ?? UNSAID.ref, start, steps, truth: truth ?? UNSAID.line }) === null;
}

/* ------------------------------ from the host ------------------------------ */

function readPlayer(x: unknown): Player | null {
  if (!isObject(x) || !isId(x.id) || !isCount(x.tint, TINTS.length - 1) || !isCount(x.score, 1e6) || typeof x.here !== 'boolean') return null;
  return { id: x.id, pal: knownPal(x.pal), tint: x.tint, score: x.score, here: x.here, ...(x.bot === true ? { bot: true as const } : null), ...(isCount(x.hops, HOPS, 1) ? { hops: x.hops } : null) };
}

/** A question. `out`: the answer is out, so it may hold what was held back while people were choosing. */
function readAsk(x: unknown, out: boolean, title: string | undefined): Ask | null {
  if (!isObject(x) || !isText(x.text)) return null;
  const { show } = x;
  if (show !== 'words' && show !== 'emoji' && show !== 'clues' && show !== 'story') return null;
  const options = readList(x.options, 2, 6, isText);
  if (!options) return null;
  const ask: Ask = { show, text: x.text, options };
  if (x.lines !== undefined) {
    const lines = readList(x.lines, 0, 5, isText);
    if (!lines) return null;
    ask.lines = lines;
  }
  if (out && x.answer !== undefined) {
    if (!isCount(x.answer, options.length - 1)) return null;
    ask.answer = x.answer;
  }
  if (out && x.then !== undefined) {
    const then = readList(x.then, options.length, options.length, isText);
    if (!then) return null;
    ask.then = then;
  }
  if (out && isText(x.why)) ask.why = x.why;
  if (out && isText(x.ref)) ask.ref = x.ref;
  return show === 'story' ? (isRoad({ title, lines: ask.lines, ask }) ? ask : null) : readQuiz(ask);
}

/** The cards on the table. Whose they are is known only once the votes are in. */
function readTable(x: unknown, named: boolean): { card: string; by: string }[] | null {
  if (!Array.isArray(x) || x.length > ROOM_MAX) return null;
  const out: { card: string; by: string }[] = [];
  for (const t of x) {
    if (!isObject(t) || !isCard(t.card) || (named && !isId(t.by))) return null;
    out.push({ card: t.card, by: named ? (t.by as string) : '' });
  }
  return out;
}

function readStage(x: unknown, title: string | undefined): Stage | null {
  if (!isObject(x)) return null;
  const seconds = isCount(x.seconds, 600, 1) ? x.seconds : 0;
  switch (x.at) {
    case 'lobby':
      return { at: 'lobby' };
    case 'ask':
    case 'shown': {
      const ask = readAsk(x.ask, x.at === 'shown', title);
      const picks = ask && readNumbers(x.picks, ask.options.length - 1);
      if (!ask || !picks) return null;
      if (x.at === 'ask') return seconds ? { at: 'ask', ask, picks, seconds } : null;
      const gained = readNumbers(x.gained, 1e4);
      if (!gained || (x.chosen !== undefined && !isCount(x.chosen, ask.options.length - 1))) return null;
      return { at: 'shown', ask, picks, gained, ...(x.chosen === undefined ? null : { chosen: x.chosen as number }) };
    }
    case 'lay': {
      const laid = readList(x.laid, 0, ROOM_MAX, isId);
      return laid && seconds && isBlank(x.line) ? { at: 'lay', line: x.line, laid, seconds } : null;
    }
    case 'vote':
    case 'won': {
      const table = readTable(x.table, x.at === 'won');
      const votes = table && readNumbers(x.votes, table.length - 1);
      if (!table || !votes || !isBlank(x.line)) return null;
      if (x.at === 'vote') return seconds ? { at: 'vote', line: x.line, table, votes, seconds } : null;
      const winners = readList(x.winners, 0, ROOM_MAX, (i: unknown): i is number => isCount(i, table.length - 1));
      const gained = readNumbers(x.gained, 1e4);
      return winners && gained ? { at: 'won', line: x.line, table, votes, winners, gained } : null;
    }
    case 'end': {
      const { truth, ref } = x;
      if (truth === undefined) return { at: 'end' };
      return isText(truth) && isText(ref) && isRoad({ title, truth, ref }) ? { at: 'end', truth, ref } : null;
    }
    default:
      return null;
  }
}

/** What each game asks its questions with. Potluck has none. */
const ASKS: Readonly<Record<PartyGame, Ask['show'] | null>> = { potluck: null, crossroads: 'story', whoami: 'clues', happened: 'words', emoji: 'emoji' };
/** Whether that page belongs to that game. */
function belongs(stage: Stage, game: PartyGame): boolean {
  if (stage.at === 'ask' || stage.at === 'shown') return stage.ask.show === ASKS[game];
  return stage.at === 'lobby' || stage.at === 'end' || game === 'potluck';
}

/** Every line that somebody would read on this page. */
function linesOn({ title, hands, stage }: Room): string[] {
  const all: (string | undefined)[] = [title, ...Object.values(hands ?? {}).flat()];
  if (stage.at === 'ask' || stage.at === 'shown') {
    const { text, lines, options, then, why, ref } = stage.ask;
    all.push(text, ...(lines ?? []), ...options, ...(then ?? []), why, ref);
  } else if (stage.at === 'lay') all.push(stage.line);
  else if (stage.at === 'vote' || stage.at === 'won') all.push(stage.line, ...stage.table.map(t => t.card));
  else if (stage.at === 'end') all.push(stage.truth, stage.ref);
  return all.filter(isText);
}

/**
 * The room in a message from the host, or null when it is not one. `me`: only this person's cards are kept. `ours`: whether
 * a line is in the puzzles on this phone. When one is not, the page is 'newer', with no words in it at all.
 */
export function readRoom(x: unknown, code: string, me: string, ours: (line: string) => boolean): Room | null {
  if (!isObject(x) || x.code !== code || !isCount(x.v, 1e9) || !isText(x.game) || !has(ASKS, x.game)) return null;
  const players = Array.isArray(x.players) && x.players.length <= ROOM_MAX ? x.players.map(readPlayer) : [];
  if (!players.every((p): p is Player => !!p) || new Set(players.map(p => p.id)).size < players.length) return null;
  if (!isKey(x.host) || !players.some(p => p.id === x.host)) return null;
  if (!isCount(x.rounds, 99, 1) || !isCount(x.round, x.rounds, 1)) return null;
  const title = isText(x.title) ? x.title : undefined;
  if (title !== undefined && !isRoad({ title })) return null;
  const game = x.game as PartyGame;
  const stage = readStage(x.stage, title);
  if (!stage || !belongs(stage, game)) return null;
  const room: Room = { v: x.v, code, game, host: x.host, players, round: x.round, rounds: x.rounds, stage };
  if (title !== undefined) room.title = title;
  const level = LEVELS.find(l => l === x.level);
  if (level && level !== 'medium') room.level = level;
  if (x.hands !== undefined) {
    const mine = !isObject(x.hands) ? null : has(x.hands, me) ? readList(x.hands[me], 0, HAND, isCard) : [];
    if (!mine) return null;
    room.hands = { [me]: mine };
  }
  if (linesOn(room).every(ours)) return room;
  const { title: _title, hands: _hands, ...rest } = room;
  return { ...rest, stage: { at: 'newer' } };
}

/** The room with nobody's cards but this person's in it: what goes to a screen. */
export const forScreen = (room: Room, me: string): Room => (room.hands ? { ...room, hands: { [me]: room.hands[me] ?? [] } } : room);
