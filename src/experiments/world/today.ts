// Island tab (flag islandTab): what is waiting on the island today, and what has been done.
// Seven places keep a day: the quests, the hill bell, the camp (morning offering by day, night prayer after dark),
// the gratitude jar, the Advent calendar, slow reading and the postcards. Each shows a gold mark by its name while
// it waits and a small tick once it is done, the district names carry a dot while anything in them waits, and your
// companion stands beside the first thing waiting where you are looking.
// The day begins at four in the morning, as it does at the camp: nothing new waits in the small hours.
// Plain arithmetic over what the phone has saved (no React), so it is tested by itself.

import { type PlaceId, type Status, statusOf, type Today } from '@/experiments/home/places';

import { type DistrictId, DISTRICTS, districtStand, MARKED, nearestStand, PLACE, PLACES, rowOf } from './map';

/** What this phone knows about today. `month` is 0 to 11 and `date` 1 to 31. */
export type Day = Today & {
  month: number;
  date: number;
  /** Gratitude stars folded today. */
  stars: number;
  /** Whether today's Advent door has been opened. */
  doorOpen: boolean;
  /** Whether a passage has been read slowly today. */
  read: boolean;
  /** Whether today's postcard has been collected. */
  postcard: boolean;
};

/** A day on which nothing has been done yet, at an hour. */
export function emptyDay(day: string, hour: number): Day {
  const [, m, d] = day.split('-').map(Number);
  return { day, hour, month: (m || 1) - 1, date: d || 1, questsDone: 0, mornings: [], nights: [], bellHour: null, bellRung: false, stars: 0, doorOpen: false, read: false, postcard: false };
}

/**
 * Today's state of a place: waiting (with a count, for the quests) or done, and the line for its card. Null for a
 * place that keeps no day, or one with nothing to say at this hour.
 */
export function markOf(id: string, t: Day): Status | null {
  if (!MARKED.includes(id)) return null;
  if (id === 'quests' || id === 'bell' || id === 'camp') return statusOf(id as PlaceId, t, {}, true);
  const begun = t.hour >= 4;
  if (id === 'jar') {
    if (t.stars > 0) return { waiting: false, line: t.stars > 1 ? `${t.stars} stars folded today.` : 'One star folded today.' };
    // gratitude looks back on a day, so the jar waits from midday
    return t.hour >= 12 ? { waiting: true, line: 'One small thing from today.' } : null;
  }
  if (id === 'advent') {
    // the doors run from the first of December to Christmas Day
    if (t.month !== 11 || t.date > 25) return null;
    if (t.doorOpen) return { waiting: false, line: `Door ${t.date} is open.` };
    return begun ? { waiting: true, line: `Door ${t.date} is waiting.` } : null;
  }
  if (id === 'reading') {
    if (t.read) return { waiting: false, line: 'Read today. Carry your line with you.' };
    return begun ? { waiting: true, line: 'Today’s passage is waiting.' } : null;
  }
  if (id === 'postcards') {
    if (t.postcard) return { waiting: false, line: 'Today’s card has come.' };
    return begun ? { waiting: true, line: 'Something came for you today.' } : null;
  }
  return null;
}

/** The places in a district where something is waiting, from the top of the island down. */
export function waitingIn(district: DistrictId, t: Day): string[] {
  const d = DISTRICTS.find(x => x.id === district) ?? DISTRICTS[0];
  return PLACES.filter(p => rowOf(p) >= d.from && rowOf(p) <= d.to && markOf(p.id, t)?.waiting)
    .sort((a, b) => rowOf(a) - rowOf(b))
    .map(p => p.id);
}

/** Where your companion stands in a district: beside the first thing waiting there, or at its usual spot. */
export function standFor(district: DistrictId, t: Day): number {
  const first = waitingIn(district, t)[0];
  return first ? nearestStand(PLACE[first]) : districtStand(district);
}

/** Of the places that have something to say today, how many are done. */
export function tally(t: Day): { done: number; of: number } {
  const marks = MARKED.map(id => markOf(id, t)).filter((s): s is Status => s !== null);
  return { done: marks.filter(s => !s.waiting).length, of: marks.length };
}
