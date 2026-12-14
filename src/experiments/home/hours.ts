// The day home (flag hoursHome): what belongs to each part of the day, and what has been done today.
// The Home tab shows the sky as it is now and only the few things that suit the hour; the other parts of the day
// are one tap away. The screen: src/experiments/home/HoursHome.tsx.
// No imports that run: the tests load this file on its own.

import type { DayPart } from '@/experiments/morning/offering';

/** The four parts of the day, with the same hours as the window in the morning offering. */
export type Part = DayPart;
export const PARTS: Part[] = ['dawn', 'day', 'dusk', 'night'];
export const PART_NAME: Record<Part, string> = { dawn: 'Morning', day: 'Midday', dusk: 'Evening', night: 'Night' };

export function partAt(hour: number): Part {
  if (hour >= 4 && hour < 11) return 'dawn';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'dusk';
  return 'night';
}

/** Whether a part of today is behind you, here, or still to come. After midnight it is night and the rest is ahead. */
export function when(part: Part, hour: number): 'past' | 'now' | 'later' {
  const now = partAt(hour);
  if (part === now) return 'now';
  if (hour < 4) return 'later';
  return PARTS.indexOf(part) < PARTS.indexOf(now) ? 'past' : 'later';
}

/** The two lines over the sky: a greeting for the part it is now, and plain words for a part you are looking at. */
export function heading(part: Part, hour: number): { title: string; line: string } {
  const w = when(part, hour);
  if (w === 'now') {
    if (part === 'dawn') return { title: 'Good morning', line: 'The day is still new.' };
    if (part === 'day') return { title: 'Good afternoon', line: 'Pause in the middle of it.' };
    if (part === 'dusk') return { title: 'Good evening', line: 'The light is going. Slow down with it.' };
    return { title: 'The day is done', line: 'Hand it back before you sleep.' };
  }
  const title = part === 'dawn' ? 'This morning' : part === 'day' ? 'Around midday' : part === 'dusk' ? 'This evening' : 'Tonight';
  return { title, line: w === 'past' ? 'Earlier today.' : 'Still to come.' };
}

export type Flags = Record<string, boolean | undefined>;
export type Feature = { id: string; name: string; route: string };
export type Picture = { kind: 'lab'; id: string } | { kind: 'place'; id: string };
/** One thing to do. `done` is true or false for what the phone keeps track of, and null for everything else. */
export type Row = { key: string; name: string; line: string; route: string; picture: Picture; done: boolean | null };

export type BellHour = 'morning' | 'midday' | 'evening';

/** What this phone knows about today. Days are written 'YYYY-MM-DD'; `month` is 0 to 11 and `date` 1 to 31. */
export type DayState = {
  day: string;
  hour: number;
  month: number;
  date: number;
  questsDone: number;
  streak: number;
  mornings: string[];
  nights: string[];
  /** When each of today's bells was rung. */
  bells: Partial<Record<BellHour, number>>;
  /** The bell that can be rung now; none before five in the morning. */
  bellOpen: BellHour | null;
  /** Gratitude stars folded today. */
  stars: number;
  /** Whether today's Advent door has been opened. */
  doorOpen: boolean;
};

/** Where the app's own pages lead (they change when a Labs redesign is switched on). */
export type Routes = { quests: string; share: string; groups: string };

/**
 * What goes where. A name is either a Labs feature's flag, 'bell' (the hill bell, at that part's hour) or one of
 * the app's own pages. The order is the order on screen. "Pray right now" and "Pray for others" are not here:
 * they are the two buttons at the foot of the page, whatever the hour.
 */
export const PLAN: Record<Part, string[]> = {
  dawn: ['morningOffering', 'bell', 'quests', 'adventCalendar', 'slowReading', 'bible', 'verseMemory', 'postcards'],
  day: ['bell', 'share', 'breathPrayer', 'hourglass', 'prayerBeads', 'groups'],
  dusk: ['bell', 'gratitudeJar', 'candleWall', 'theWell', 'prayerGarden', 'stainedGlass', 'journal'],
  night: ['nightPrayer', 'nightSky', 'streakFire', 'prayerIsland', 'nook'],
};

/** Labs experiments that are not a row in the day, and where each one is found instead. */
export const ELSEWHERE: Record<string, string> = {
  islandTab: 'the island in the Story tab',
  hoursHome: 'a layout of the Home tab',
  islandHome: 'a layout of the Home tab',
  prayShelves: 'a layout of the Pray tab',
  prayDrawer: 'a layout of the Pray tab',
  pilgrimMap: 'where Today’s quests leads',
  lanternLake: 'where the Pray for others button leads',
  letterShare: 'where Share a request leads',
  groupVillage: 'where Pray with a group leads',
  curioCabinet: 'where the keepsake shelf on the Me tab leads',
};

/** The app's own pages: the name, the line under it, the picture, and where it leads when that is fixed. */
export const OWN: Record<string, { name: string; line: string; place: string; route?: string }> = {
  quests: { name: 'Today’s quests', line: 'Four small things for today.', place: 'quests' },
  share: { name: 'Share a request', line: 'Ask for prayer. No name goes on it.', place: 'share' },
  groups: { name: 'Pray with a group', line: 'Pray with your circle.', place: 'groups' },
  bible: { name: 'Bible', line: 'Read a psalm before the day fills up.', place: 'bible', route: '/bible' },
  journal: { name: 'Journal', line: 'Write to God about today.', place: 'journal', route: '/biography' },
  nook: { name: 'Prayer Nook', line: 'Say goodnight to your companion.', place: 'nook', route: '/customization' },
};

/** The line under a Labs feature that has nothing to keep track of. */
const LINES: Record<string, string> = {
  slowReading: 'One short passage, read slowly.',
  verseMemory: 'A verse to carry with you.',
  postcards: 'Something came for you today.',
  breathPrayer: 'One line, breathed slowly.',
  hourglass: 'A few quiet minutes. No words needed.',
  prayerBeads: 'One bead at a time.',
  candleWall: 'Light a candle for someone.',
  theWell: 'Set a worry down before night.',
  prayerGarden: 'See what your prayers have grown.',
  stainedGlass: 'A piece of glass for each prayer.',
  nightSky: 'A shape is hidden in tonight’s stars.',
  prayerIsland: 'Tend your island.',
};

const BELL: Record<Exclude<Part, 'night'>, BellHour> = { dawn: 'morning', day: 'midday', dusk: 'evening' };
const BELL_ORDER: BellHour[] = ['morning', 'midday', 'evening'];

/** A time of day as it is said: 7:05 am, 12:30 pm. */
export function clock(at: number): string {
  const d = new Date(at);
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** The rows for one part of the day: the Labs features that are switched on (all of them in Labs), and the app's own. */
export function rowsFor(part: Part, features: Feature[], flags: Flags, showAll: boolean, t: DayState, routes: Routes): Row[] {
  const on = (id: string) => showAll || !!flags[id];
  const feature = (id: string) => features.find(f => f.id === id);
  const w = when(part, t.hour);
  const rows: Row[] = [];
  for (const key of PLAN[part]) {
    if (key in OWN) {
      const o = OWN[key];
      const route = o.route ?? routes[key as keyof Routes];
      let line = o.line;
      let done: boolean | null = null;
      if (key === 'quests') {
        done = t.questsDone >= 4;
        line = done ? 'All four done today.' : t.questsDone > 0 ? `${t.questsDone} of 4 done today.` : o.line;
      }
      rows.push({ key, name: o.name, line, route, picture: { kind: 'place', id: o.place }, done });
      continue;
    }
    if (key === 'bell') {
      const f = feature('hillBell');
      if (part === 'night' || !f || !on('hillBell')) continue;
      const hour = BELL[part];
      const rung = t.bells[hour];
      const open = t.bellOpen;
      const line =
        rung != null
          ? `Rung at ${clock(rung)}.`
          : open === hour
            ? 'Ring it three times, then pray.'
            : open && BELL_ORDER.indexOf(hour) < BELL_ORDER.indexOf(open)
              ? 'Not rung today.'
              : 'It rings later today.';
      rows.push({ key: `bell-${hour}`, name: `The ${hour} bell`, line, route: f.route, picture: { kind: 'lab', id: 'hillBell' }, done: rung != null });
      continue;
    }
    const f = feature(key);
    if (!f || !on(key)) continue;
    let line = LINES[key] ?? '';
    let done: boolean | null = null;
    if (key === 'morningOffering') {
      done = t.mornings.includes(t.day);
      line = done ? 'Given this morning.' : w === 'past' ? 'Not given yet. It still can be.' : 'Give God the day before it starts.';
    } else if (key === 'nightPrayer') {
      done = t.nights.includes(t.day);
      line = done ? 'Said tonight. Rest well.' : 'Five quiet minutes before sleep.';
    } else if (key === 'gratitudeJar') {
      done = t.stars > 0;
      line = t.stars > 1 ? `${t.stars} stars folded today.` : t.stars === 1 ? 'One star folded today.' : 'One small thing from today.';
    } else if (key === 'adventCalendar') {
      // The doors run from the first of December to Christmas Day.
      if (t.month !== 11 || t.date > 25) continue;
      done = t.doorOpen;
      line = done ? `Door ${t.date} is open.` : `Door ${t.date} is waiting.`;
    } else if (key === 'streakFire') {
      line = t.streak > 0 ? `${t.streak}-day fire. Keep it lit.` : 'Pray for someone and it catches.';
    }
    rows.push({ key, name: f.name, line, route: f.route, picture: { kind: 'lab', id: key }, done });
  }
  return rows;
}

/** How many of a part's rows the phone keeps track of, and how many of those are done. */
export function tally(rows: Row[]): { done: number; of: number } {
  const tracked = rows.filter(r => r.done !== null);
  return { done: tracked.filter(r => r.done).length, of: tracked.length };
}

/**
 * The sizes of the page for a screen: the sky, the companion standing in it, and the room left for the rows.
 * `preview` is the page opened from Labs (no tab bar under it). Short phones get a lower sky, so two rows still
 * show under it, and a greeting of one line (`compact`), so the companion still has room to stand.
 */
export function hoursLayout(screen: { w: number; h: number; top: number; bottom: number; preview: boolean }) {
  const { w, h, top, bottom, preview } = screen;
  const bottomPad = preview ? bottom + 12 : 92;
  const overlap = 22;
  const tabsH = 66;
  const buttonsH = 62;
  const rowH = 70;
  const compact = h < 640;
  // where the greeting ends: the status bar, the row of numbers, then one or two lines
  const headH = top + 8 + 44 + 8 + (compact ? 34 : 56);
  // The sky takes two fifths of the screen, but always leaves room for two rows under it.
  const most = h + overlap - tabsH - buttonsH - bottomPad - rowH * 2;
  const sceneH = Math.round(Math.max(headH + 88, Math.min(h * 0.42, most)));
  // The companion's feet are on the near hill, just above where the sheet begins.
  const feetY = Math.round(sceneH * 0.87 - overlap * 0.4);
  // A companion drawn at `size` stands about 0.95 of that tall.
  const pet = Math.round(Math.max(72, Math.min(132, (feetY - headH) / 0.95, w * 0.34)));
  const listH = h - sceneH + overlap - tabsH - buttonsH - bottomPad;
  // The companion stands left of the middle: the chapel is on its right, and the event's button under that.
  const petX = Math.round(w * 0.36);
  return { bottomPad, overlap, tabsH, buttonsH, rowH, compact, headH, sceneH, feetY, pet, petX, listH };
}
