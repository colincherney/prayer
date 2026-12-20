// The verse "Hide it in your heart" is offering today, kept in one place so the game and the Quests page agree.
//
// How the verse is drawn: each phone has an order of its own through the whole bank (a random number picked the
// first time, kept on the phone), a new day moves one step along it, and "A different verse" moves one more. So the
// verse is random, different on every phone, and none comes back until every other one has been offered
// (src/experiments/verses/pick.ts). A verse already started or kept is passed over.
//
// Only the rules here: no storage and no screen, so the tests can load it beside the bank and the picker.

import { MEMORY_BANK } from './bank';
import { turnFor, type Turn } from './pick';

export type Verse = { ref: string; text: string };

/** The verses short enough to learn by heart. */
export const VERSES: readonly Verse[] = MEMORY_BANK;
/** Clean rounds before a verse is kept. */
export const STAGES = 3;
/** How far each verse has got, by reference. */
export const PROGRESS_KEY = 'saint.labs.verses';
/** Where this phone is in the bank. */
export const TURN_KEY = 'saint.labs.verses.turn';
/** The verse worked on today and how far it got, for the Quests page. */
export const TODAY_KEY = 'saint.labs.verses.today';

/** The verse offered as new: the first one from this turn on that has not been started or kept. */
export function offered(turn: Turn, progress: Record<string, number>): Verse {
  for (let k = 0; k < VERSES.length; k++) {
    const v = VERSES[turnFor(turn.step + k, VERSES.length, turn.seed)];
    if (!(progress[v.ref] > 0)) return v;
  }
  return VERSES[turnFor(turn.step, VERSES.length, turn.seed)];
}

/** What was done on a verse on one day. */
export type TodayMark = { day: string; ref: string; rounds: number };

/** A saved mark read back safely: only a mark for `today` counts. */
export function readMark(raw: unknown, today: string): TodayMark | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as { day?: unknown; ref?: unknown; rounds?: unknown };
  if (r.day !== today || typeof r.ref !== 'string' || typeof r.rounds !== 'number' || !Number.isFinite(r.rounds)) return null;
  if (!VERSES.some(v => v.ref === r.ref)) return null;
  return { day: today, ref: r.ref, rounds: Math.max(0, Math.min(STAGES, Math.floor(r.rounds))) };
}

/**
 * What the Quests page shows: the verse you have been learning today if there is one, or else the verse on offer,
 * with how many of its rounds are done.
 */
export function verseOfDay(turn: Turn, progress: Record<string, number>, mark: TodayMark | null): { verse: Verse; rounds: number; begun: boolean } {
  const marked = mark ? VERSES.find(v => v.ref === mark.ref) : undefined;
  if (marked) return { verse: marked, rounds: Math.min(STAGES, Math.max(mark!.rounds, progress[marked.ref] ?? 0)), begun: true };
  return { verse: offered(turn, progress), rounds: 0, begun: false };
}
