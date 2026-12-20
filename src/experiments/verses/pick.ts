// One rule for everything that hands out a verse, a postcard or a breath line: go round the whole list, in a mixed-up
// order, before anything comes a second time. So with 500 verses the same one is 500 turns away, never next door.
// Nothing here needs more than a step count to remember where it is.

/** A stream of numbers from 0 up to 1 that is the same every time for the same seed. */
function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const orders = new Map<string, number[]>();

/** The numbers 0 to n-1 in a mixed-up order that only depends on `n` and `salt`. */
function orderOf(n: number, salt: number): number[] {
  const key = `${n}:${salt}`;
  const kept = orders.get(key);
  if (kept) return kept;
  const next = stream(Math.imul(n, 2654435761) + Math.imul(salt | 0, 40503) + 97);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // a handful of lists are ever in use at once; this only stops the map growing without end
  if (orders.size >= 12) orders.clear();
  orders.set(key, order);
  return order;
}

/**
 * Which of `n` things comes at `step` (a day number, or a count of "another one" presses). Every one comes once in
 * each `n` steps, so two steps less than `n` apart never give the same thing. `salt` gives a different order, so two
 * features drawing on the same list, or two phones, don't walk it in step.
 */
export function turnFor(step: number, n: number, salt = 0): number {
  const size = Math.floor(n);
  if (!(size > 1)) return 0;
  const s = Number.isFinite(step) ? Math.floor(step) : 0;
  return orderOf(size, Number.isFinite(salt) ? Math.floor(salt) : 0)[((s % size) + size) % size];
}

/** Days since 1970 for a 'YYYY-MM-DD' day, so consecutive days get consecutive numbers. A broken day counts as 0. */
export function dayNumber(day: string): number {
  const [y, m, d] = String(day).split('-').map(Number);
  const at = Date.UTC(y, (m || 1) - 1, d || 1);
  return Number.isFinite(at) ? Math.floor(at / 86400000) : 0;
}

/**
 * Where one phone has got to in a list: its own order (`seed`), how far along (`step`), and the day it last moved
 * on by itself. Small enough to keep in the phone's storage as it is.
 */
export type Turn = { seed: number; step: number; day: string };

const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** A saved turn read back safely. Anything unexpected is no turn at all. */
export function readTurn(raw: unknown): Turn | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as { seed?: unknown; step?: unknown; day?: unknown };
  if (typeof r.seed !== 'number' || !Number.isInteger(r.seed) || r.seed < 0 || r.seed > 0xffffff) return null;
  if (typeof r.step !== 'number' || !Number.isInteger(r.step) || r.step < 0 || r.step > 1e9) return null;
  if (!isDay(r.day)) return null;
  return { seed: r.seed, step: r.step, day: r.day };
}

/** The turn for today: a new phone gets an order of its own, and each new day moves one step on. */
export function turnToday(saved: Turn | null, today: string, random: () => number = Math.random): Turn {
  if (!saved) return { seed: Math.floor(random() * 0xffffff), step: 0, day: today };
  if (saved.day === today) return saved;
  return { ...saved, step: saved.step + 1, day: today };
}

/** "Another one": the next step. */
export const stepOn = (turn: Turn): Turn => ({ ...turn, step: turn.step + 1 });

/** Which of `n` things this turn is on. */
export const turnIndex = (turn: Turn, n: number): number => turnFor(turn.step, n, turn.seed);
