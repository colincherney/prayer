// The rules for the phone's own copy of the puzzles that are added every night (table public.game_content): what is kept
// and for how long, which puzzle a day gets, and how the added ones join the ones built into the app.
// The fetching, the saving and the hooks are in store.ts. Nothing here touches the phone, so the tests can run it.

import { dayNumber } from '../day';
import { DAILY, KINDS, type Items, type Kind } from '../types';
import { cleaned, heart, problem } from './check';

/** An added puzzle as the phone keeps it. */
export type Added<K extends Kind = Kind> = {
  /** Its number in the table. */
  n: number;
  /** The first day it may be shown. */
  on: string;
  /** The day it is for, when it is the puzzle of a day. */
  day?: string;
  body: Items[K];
};

/** Everything the phone keeps of them. */
export type Kept = {
  /** The day they were last fetched, by the server's clock. */
  day: string;
  /** The highest number there was then, and the latest day there is a puzzle for. Whatever is past either of them is new. */
  top: number;
  edge: string;
  /** Where this phone is in the big pile, for each kind: a number from 0 to 1. Each fetch takes the next few from there. */
  at: { [K in Kind]?: number };
  /** In the order in which they came. */
  lists: { [K in Kind]?: Added<K>[] };
};
export const NOTHING: Kept = { day: '', top: 0, edge: '', at: {}, lists: {} };

/**
 * How many of each kind are kept. The server has thousands, and sends a small mix of them every day (game_mix() in the
 * migration): the newest first, and then the next ones in the pile. When a list is full, the ones that came first leave.
 * With every list full, which takes the better part of a year, it is about 600 KB (tests/games-content.test.cjs).
 */
export const MOST: Readonly<Record<Kind, number>> = { word: 62, cross: 31, who: 90, clue: 400, fact: 400, emoji: 200, baskets: 150, potline: 250, potcard: 400, road: 50 };

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0 && v < 1e12;
const isPlace = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isDaily = (kind: Kind) => DAILY.includes(kind);
const placesIn = (v: unknown): Kept['at'] => (isRecord(v) ? Object.fromEntries(KINDS.filter(kind => isPlace(v[kind])).map(kind => [kind, v[kind]])) : {});

/** The list of one kind, as it is kept: each number once, where it came first, and the last ones when there are too many. */
function trimmed(kind: Kind, list: readonly Added[]): Added[] {
  const byNumber = new Map<number, Added>();
  for (const a of list) if (!byNumber.has(a.n)) byNumber.set(a.n, a);
  return [...byNumber.values()].slice(-MOST[kind]);
}

/**
 * The phone's copy, from what was saved. Whatever is not what it should be is left out, down to nothing at all, and a
 * copy with something broken in it is fetched afresh. (The puzzles themselves are checked when one is about to be
 * used, by rowFor and poolOf: checking hundreds here would hold up the opening of a game.)
 */
export function readKept(saved: unknown): Kept {
  if (!isRecord(saved) || !isRecord(saved.lists)) return NOTHING;
  const lists: Partial<Record<Kind, Added[]>> = {};
  // (an empty table is fine too: nothing seen, and nothing to keep)
  let whole = isDay(saved.day) && (isNumber(saved.top) ? isDay(saved.edge) || saved.edge === '' : saved.top === 0 && saved.edge === '');
  for (const kind of KINDS) {
    const raw = saved.lists[kind];
    if (raw === undefined) continue;
    const list: Added[] = [];
    for (const a of Array.isArray(raw) ? (raw as unknown[]) : [null]) {
      if (!isRecord(a) || !isNumber(a.n) || !isDay(a.on) || !isRecord(a.body) || (a.day !== undefined && !isDay(a.day))) whole = false;
      else list.push({ n: a.n, on: a.on, ...(a.day === undefined ? {} : { day: a.day }), body: a.body as Items[Kind] });
    }
    if (list.length) lists[kind] = trimmed(kind, list);
  }
  // (where it is in the pile is kept even then, so that it does not begin at the same place again)
  return { ...(whole ? { day: saved.day as string, top: saved.top as number, edge: saved.edge as string } : { day: '', top: 0, edge: '' }), at: placesIn(saved.at), lists: lists as Kept['lists'] };
}

/** One row of the table as the phone keeps it, or null when it is not one this app can show. */
function readRow(row: Record<string, unknown>): { kind: Kind; added: Added } | null {
  const kind = KINDS.find(k => k === row.kind);
  if (!kind || !isNumber(row.n) || !isDay(row.live_on) || problem(kind, row.body)) return null;
  const day = isDaily(kind) && isDay(row.day) ? { day: row.day } : {};
  return { kind, added: { n: row.n, on: row.live_on, ...day, body: cleaned(kind, row.body) } };
}

/**
 * The phone's copy with new rows in it, less the numbers that have been switched off. A row that fails the checks is not
 * kept. `day` is the day they were fetched on.
 */
export function merged(kept: Kept, rows: readonly unknown[], off: readonly unknown[], day: string): Kept {
  let { edge } = kept;
  const fresh = new Map<Kind, Added[]>();
  for (const row of rows) {
    if (!isRecord(row)) continue;
    if (isDay(row.day) && row.day > edge) edge = row.day;
    const read = readRow(row);
    if (read) fresh.set(read.kind, [...(fresh.get(read.kind) ?? []), read.added]);
  }
  const gone = new Set(off.filter(isNumber));
  const lists: Partial<Record<Kind, Added[]>> = { ...kept.lists };
  for (const kind of KINDS) {
    const all = [...(kept.lists[kind] ?? []), ...(fresh.get(kind) ?? [])];
    const left = all.filter(a => !gone.has(a.n));
    // a kind with nothing new and nothing gone is left as it is
    if (left.length === all.length && !fresh.has(kind)) continue;
    if (left.length) lists[kind] = trimmed(kind, left);
    else delete lists[kind];
  }
  return { ...kept, day, edge, lists: lists as Kept['lists'] };
}

/** What the server's answer says besides the rows: how far the collection goes, and where this phone is in the pile now. */
export function moved(kept: Kept, top: unknown, at: unknown): Kept {
  return { ...kept, top: isNumber(top) && top > kept.top ? top : kept.top, at: { ...kept.at, ...placesIn(at) } };
}

/** The phone's copy without one puzzle: somebody has just said that it is wrong, and need not see it again. */
export function without(kept: Kept, kind: Kind, n: number): Kept {
  const left = ((kept.lists[kind] ?? []) as Added[]).filter(a => a.n !== n);
  return { ...kept, lists: { ...kept.lists, [kind]: left } };
}

/**
 * The added puzzle for a day, if there is one. Should there be two, everybody gets the one that was there first, and the
 * phones that saw only one of them still agree.
 */
export function rowFor<K extends Kind>(kept: Kept, kind: K, day: string): Added<K> | null {
  const list = ((kept.lists[kind] ?? []) as Added<K>[]).filter(a => a.day === day && a.on <= day).sort((a, b) => a.n - b.n);
  return list.find(a => !problem(kind, a.body)) ?? null;
}

/** The letters and figures of a line, and nothing else. */
const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const KEY: { [K in Kind]: (x: Items[K]) => string } = {
  word: x => x.word,
  clue: x => x.answer,
  cross: x => x.rows.join('/'),
  who: x => heart(x.name),
  fact: x => bare(x.say),
  emoji: x => heart(x.title),
  baskets: x => x.baskets.flatMap(b => b.words.map(bare)).sort().join('/'),
  potline: x => bare(x.line),
  potcard: x => bare(x.card),
  road: x => heart(x.title),
};
/** What makes two puzzles the same one: the word, the answer, the name, the title, the words of the card. */
export const sameness = <K extends Kind>(kind: K, item: Items[K]): string => KEY[kind](item);

/** An answer has many clues, and a person can be told in many ways. Each day one of them has its turn. */
const TAKES_TURNS: readonly Kind[] = ['clue', 'who'];

/** Everything of a kind there is to play with on a day: the built-in ones, then the added ones that are due, each once. */
export function poolOf<K extends Kind>(builtIn: readonly Items[K][], kept: Kept, kind: K, day: string): readonly Items[K][] {
  const due = ((kept.lists[kind] ?? []) as Added<K>[]).filter(a => a.on <= day && (a.day ?? '') <= day && !problem(kind, a.body));
  if (!due.length) return builtIn;
  const ways = new Map<string, Items[K][]>();
  for (const item of [...builtIn, ...due.map(a => a.body)]) {
    const key = sameness(kind, item);
    const had = ways.get(key);
    if (had) had.push(item);
    else ways.set(key, [item]);
  }
  const turn = TAKES_TURNS.includes(kind) ? dayNumber(day) : 0;
  let i = 0;
  // (not all of them change at once: each answer has its own day to begin with)
  return [...ways.values()].map(list => (list.length > 1 && turn ? list[(turn + i++) % list.length] : list[0]));
}

/** The number in the table of a puzzle on the screen, or 0 when it came with the app (or has left the phone since). */
export function numberOf<K extends Kind>(kept: Kept, kind: K, item: Items[K]): number {
  // (by what it says and not by the object itself: a game keeps its round on the phone, and reads it back as a new one)
  const words = JSON.stringify({ ...cleaned(kind, item), level: undefined });
  return ((kept.lists[kind] ?? []) as Added<K>[]).find(a => JSON.stringify({ ...cleaned(kind, a.body), level: undefined }) === words)?.n ?? 0;
}

// ---------------------------------------------------------------------------------------------------------------------
// what has been handed out today: it stays the day's puzzle, whatever arrives later

/** The puzzle of a day as it was handed out. `n` is 0 for the phone's own; `item` is null for a kind with none built in. */
export type Handed<K extends Kind = Kind> = { day: string; n: number; item: Items[K] | null };
export type Given = { [K in Kind]?: Handed<K> };

export function readGiven(saved: unknown): Given {
  const out: Partial<Record<Kind, Handed>> = {};
  if (!isRecord(saved)) return {};
  for (const kind of KINDS) {
    const g = saved[kind];
    if (!isRecord(g) || !isDay(g.day) || !(g.n === 0 || isNumber(g.n))) continue;
    if (g.item === null ? g.n === 0 : !problem(kind, g.item)) out[kind] = { day: g.day, n: g.n, item: g.item === null ? null : cleaned(kind, g.item) };
  }
  return out as Given;
}

/** What was handed out, less anything that has been switched off since: that one is picked afresh. */
export function stillGiven(given: Given, off: readonly unknown[]): Given {
  const gone = new Set(off.filter(isNumber));
  const pulled = KINDS.filter(kind => gone.has(given[kind]?.n ?? 0));
  if (!pulled.length) return given;
  const out = { ...given };
  for (const kind of pulled) delete out[kind];
  return out;
}
