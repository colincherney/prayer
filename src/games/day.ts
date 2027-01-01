// The day a daily puzzle is for, and how something is picked for it. The phone's own date, so a new one comes at
// midnight wherever you are.

import { dayNumber, turnFor } from '@/experiments/verses/pick';
import { localDay } from '@/lib/quests';

export { dayNumber, localDay, turnFor };

/** The first day the games were out: puzzle number 1. */
export const FIRST_DAY = '2027-01-01';
/** "Manna 12": how many days the games have been out, counting today. Never less than 1. */
export const puzzleNumber = (day: string): number => Math.max(1, dayNumber(day) - dayNumber(FIRST_DAY) + 1);

/** A stream of numbers from 0 up to 1 that is the same every time for the same seed. */
export function stream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A copy of the list in a mixed-up order, from a stream of numbers. */
export function mixed<T>(list: readonly T[], next: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
