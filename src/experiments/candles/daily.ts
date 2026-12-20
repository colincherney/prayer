// The candle of the day, and how the candles on the stand change places.
//
// Every day has one candle that looks like no other day's: its wax, its shape, what it stands in and the small mark
// on its seal are chosen from the day. Light it that day and it is yours to keep. A day that went by unlit is simply
// not there.
//
// No imports but the picker the verses use: the tests load this file on its own.

import { dayNumber, turnFor } from '../verses/pick';

/* ------------------------------ what a day's candle is made of ------------------------------ */

/** Wax: the lit side, the side in shade, and the melted pool on top. */
export const WAXES = [
  { id: 'cream', word: 'Cream', base: '#F6EBD6', shade: '#D8C59F', pool: '#FFF6DE' },
  { id: 'rose', word: 'Rose', base: '#E8998A', shade: '#C97767', pool: '#F6BDB0' },
  { id: 'sage', word: 'Sage', base: '#8FC6A9', shade: '#6BA588', pool: '#B5DCC6' },
  { id: 'honey', word: 'Golden', base: '#E8C27A', shade: '#C9A24B', pool: '#F7E3B5' },
  { id: 'sky', word: 'Sky-blue', base: '#8FB4D9', shade: '#6A90B8', pool: '#B9D3EC' },
  { id: 'lilac', word: 'Lilac', base: '#B9A3D6', shade: '#9580B5', pool: '#D5C6EA' },
  { id: 'red', word: 'Red', base: '#C9544A', shade: '#9E3B34', pool: '#E07F73' },
  { id: 'plum', word: 'Plum', base: '#A06F98', shade: '#7B4F74', pool: '#C196BA' },
] as const;

/** The shape, and what that shape stands in (so a taper has a candlestick and a floating candle a bowl). */
export const SHAPES = [
  { id: 'taper', word: 'taper', stands: 'in', holder: 'candlestick' },
  { id: 'pillar', word: 'pillar', stands: 'on', holder: 'dish' },
  { id: 'votive', word: 'votive glass', stands: 'on', holder: 'saucer' },
  { id: 'honeycomb', word: 'honeycomb candle', stands: 'on', holder: 'dish' },
  { id: 'floating', word: 'floating candle', stands: 'in', holder: 'bowl' },
] as const;

/** What the holder is made of: its body and its lit edge. */
export const METALS = [
  { id: 'brass', word: 'a brass', base: '#C9A24B', hi: '#E8C27A' },
  { id: 'iron', word: 'an iron', base: '#5C4B55', hi: '#7D6A75' },
  { id: 'clay', word: 'a clay', base: '#B5654A', hi: '#D08566' },
  { id: 'silver', word: 'a silver', base: '#AEB6C6', hi: '#E3E8F0' },
] as const;

/** The small mark on the candle's seal. */
export const MARKS = [
  { id: 'cross', word: 'a cross' },
  { id: 'star', word: 'a star' },
  { id: 'dove', word: 'a dove' },
  { id: 'heart', word: 'a heart' },
  { id: 'leaf', word: 'a leaf' },
  { id: 'fish', word: 'a fish' },
] as const;

export type Wax = (typeof WAXES)[number];
export type Shape = (typeof SHAPES)[number];
export type Metal = (typeof METALS)[number];
export type Mark = (typeof MARKS)[number];
export type ShapeId = Shape['id'];
export type MarkId = Mark['id'];

/** How many different candles there are: more than two years of days. */
export const LOOKS = WAXES.length * SHAPES.length * METALS.length * MARKS.length;

export type DayLook = {
  /** 0 to LOOKS - 1. Two candles with the same number are the same candle. */
  id: number;
  wax: Wax;
  shape: Shape;
  metal: Metal;
  mark: Mark;
  /** "Rose taper in a brass candlestick, with a dove" */
  name: string;
};

// Each candle is made once and handed out again, so a drawing of it has nothing new to draw.
const made: DayLook[] = [];

/** The candle with this number. Every number from 0 to LOOKS - 1 is a different mix of the four parts. */
export function lookOf(id: number): DayLook {
  const n = ((Math.floor(Number.isFinite(id) ? id : 0) % LOOKS) + LOOKS) % LOOKS;
  if (made[n]) return made[n];
  const wax = WAXES[n % WAXES.length];
  const shape = SHAPES[Math.floor(n / WAXES.length) % SHAPES.length];
  const metal = METALS[Math.floor(n / (WAXES.length * SHAPES.length)) % METALS.length];
  const mark = MARKS[Math.floor(n / (WAXES.length * SHAPES.length * METALS.length)) % MARKS.length];
  made[n] = { id: n, wax, shape, metal, mark, name: `${wax.word} ${shape.word} ${shape.stands} ${metal.word} ${shape.holder}, with ${mark.word}` };
  return made[n];
}

/* How the days walk through the candles.
 *
 * A plain mixed-up order would do for "never the same twice", but it now and then puts two plum pillars on
 * neighbouring days, and those look like the same candle. So the walk is built instead:
 *
 *   - The days go in rounds of 40, one for every wax in every shape. A round takes them in strides: each day moves a
 *     fixed number of places on, a number that shares no factor with 40, so the round reaches all 40 and no day has
 *     yesterday's wax or yesterday's shape. Each round has its own stride and starting place.
 *   - There are 24 rounds, one for every holder with every mark. A wax-and-shape gets a different one of the 24 in
 *     each round, so after 24 rounds (960 days) every candle has come exactly once.
 *
 * This needs the number of waxes and the number of shapes to share no factor (8 and 5 do not).
 */
const PAIRS = WAXES.length * SHAPES.length;
const REST = METALS.length * MARKS.length;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** The strides that reach every place in a round. One place on, or one back, would be too orderly. */
const STRIDES = Array.from({ length: PAIRS }, (_, i) => i).filter(i => i > 1 && i < PAIRS - 1 && gcd(i, PAIRS) === 1);
/** Whether two places in a round have the same wax or the same shape. */
const alike = (a: number, b: number) => a % WAXES.length === b % WAXES.length || a % SHAPES.length === b % SHAPES.length;

/** Each round's stride and starting place, chosen so a round never starts on what the one before ended on. */
const ROUNDS = (() => {
  const rounds: { stride: number; start: number }[] = [];
  let last = -1;
  for (let r = 0; r < REST; r++) {
    const stride = STRIDES[turnFor(r, STRIDES.length, 41)];
    const end = (start: number) => ((PAIRS - 1) * stride + start) % PAIRS;
    let start = turnFor(r, PAIRS, 43);
    // The last round also has to end on something unlike what the first round starts on, for when the days come round.
    for (let tries = 0; tries < PAIRS; tries++) {
      const clash = (last >= 0 && alike(start, last)) || (r === REST - 1 && alike(end(start), rounds[0].start));
      if (!clash) break;
      start = (start + 1) % PAIRS;
    }
    rounds.push({ stride, start });
    last = end(start);
  }
  return rounds;
})();

/**
 * The candle for a day ('YYYY-MM-DD'). Two days less than LOOKS days apart never share a candle, and a day's candle
 * has neither the wax nor the shape of the day before's.
 */
export function lookFor(day: string): DayLook {
  const at = ((dayNumber(day) % LOOKS) + LOOKS) % LOOKS;
  const round = Math.floor(at / PAIRS);
  const { stride, start } = ROUNDS[round];
  const pair = ((at % PAIRS) * stride + start) % PAIRS;
  // Which holder and mark: a different one of the 24 each round. Five places on each time, so both of them change.
  const rest = (round * 5 + turnFor(pair, REST, 47)) % REST;
  return lookOf((pair % WAXES.length) + WAXES.length * ((pair % SHAPES.length) + SHAPES.length * rest));
}

/* ------------------------------ the days whose candles are yours ------------------------------ */

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`));

/** What was saved, read back safely: real days only, each once, oldest first. */
export function readDays(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter(isDay))].sort();
}

/** The same list with this day's candle on it. Lighting twice on one day still makes one candle. */
export function addDay(days: string[], day: string): string[] {
  return readDays([...days, day]);
}

/* ------------------------------ changing places ------------------------------ */

/** Numbers from 0 up to 1 that are the same every time for the same seed. */
export function dice(seed: number): () => number {
  let a = (Number.isFinite(seed) ? Math.floor(seed) : 0) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mixed<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Up to `max` of the list, picked by chance. With no more than `max` in it, all of it. */
export function pickOut<T>(list: readonly T[], max: number, random: () => number = Math.random): T[] {
  const room = Math.max(0, Math.floor(max));
  return list.length <= room ? [...list] : mixed(list, random).slice(0, room);
}

/** Which seat each candle is in. Seats are numbered from 0; seat 0 is front and centre. */
export type Seats = Record<string, number>;

const seatOk = (s: unknown, seats: number): s is number => typeof s === 'number' && Number.isInteger(s) && s >= 0 && s < seats;

/**
 * Seats for the candles that are on the stand now. A candle that was already there stays where it was, a new one
 * takes a free seat by chance, and a candle that has gone gives its seat up. `pinned` (today's candle) always has
 * seat 0. With more candles than seats, the last ones get none.
 */
export function seatCandles(ids: readonly string[], seats: number, was: Seats, random: () => number = Math.random, pinned?: string): Seats {
  const out: Seats = {};
  const taken = new Set<number>();
  if (pinned !== undefined && ids.includes(pinned) && seats > 0) {
    out[pinned] = 0;
    taken.add(0);
  }
  for (const id of ids) {
    if (id in out) continue;
    const s = was[id];
    if (seatOk(s, seats) && !taken.has(s)) {
      out[id] = s;
      taken.add(s);
    }
  }
  const free = mixed(Array.from({ length: Math.max(0, seats) }, (_, s) => s).filter(s => !taken.has(s)), random);
  for (const id of ids) {
    if (id in out) continue;
    const s = free.pop();
    if (s === undefined) break;
    out[id] = s;
  }
  return out;
}

/**
 * Everyone to a new seat, by chance. `pinned` keeps seat 0. If chance happens to deal the same seats again, the
 * candles are moved one place round instead, so a shuffle always moves something when there is anything to move.
 */
export function shuffleSeats(ids: readonly string[], seats: number, was: Seats, random: () => number = Math.random, pinned?: string): Seats {
  const out: Seats = {};
  const pin = pinned !== undefined && ids.includes(pinned) && seats > 0;
  if (pin) out[pinned as string] = 0;
  const pool = mixed(Array.from({ length: Math.max(0, seats) }, (_, s) => s).filter(s => !(pin && s === 0)), random);
  const movers = ids.filter(id => !(pin && id === pinned)).slice(0, pool.length);
  movers.forEach((id, i) => {
    out[id] = pool[i];
  });
  if (movers.length && movers.every(id => out[id] === was[id])) {
    if (pool.length > movers.length) out[movers[0]] = pool[movers.length];
    else if (movers.length > 1) movers.forEach((id, i) => { out[id] = pool[(i + 1) % movers.length]; });
  }
  return out;
}

/** Whether two seatings are the same. */
export function sameSeats(a: Seats, b: Seats): boolean {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every(k => a[k] === b[k]);
}
