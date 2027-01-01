// The "More" menu on the Pray tab: the few extra features that earn a place there, in one drop-down list. Everything
// else in Labs is still on the Labs page, just not here. The list starts right under its heading: there is no empty
// space above the first row or under the last (it used to be a picker wheel, which left a gap there). When the
// screen is too short to show every row, it scrolls, and the rows at an edge with more beyond it tip away.
// Two of its rows lead to the games (src/games): today's Manna, where the old verse game used to be (that one is still
// there, behind "Learn this verse by heart" at the end of Manna), and the page with all of them.
// Here: what is on it, in what order, the few words under each name, and how many rows fit.
// No imports: the tests load this file on its own.

/** As much of an experiment as the wheel needs (src/experiments/flags.ts has the rest). */
export type Feature = { id: string; name: string; route: string };
export type WheelItem = Feature & { line: string };

/** Height of one row of the wheel. */
export const ROW = 48;

/** The games' two rows, written the way an experiment is. The names and routes are those of src/games/list.ts. */
export const GAME_ROWS: Feature[] = [
  { id: 'manna', name: 'Manna', route: '/games/manna' },
  { id: 'games', name: 'Games', route: '/games' },
];

/**
 * What is on the wheel, in order: ways to pray, things to keep, the postcards, then the games. These are things you
 * open and do on their own. Left off on purpose: other pictures of the same progress (garden, sky, lake, map, glass, fire),
 * switches that swap a whole page for another layout, and the ones that replace a button the Pray tab already has.
 */
export const WHEEL_ORDER: string[] = [
  'prayerBeads', 'breathPrayer', 'slowReading',
  'candleWall', 'gratitudeJar', 'postcards',
  'manna', 'games',
];

/** On the wheel only in these months (0 is January). Nothing is seasonal at the moment, so this is empty. */
export const WHEEL_MONTHS: Record<string, number[]> = {};

/** A few words under each name, so you can tell what it is without opening it. */
export const WHEEL_LINE: Record<string, string> = {
  prayerBeads: 'One prayer for each bead',
  breathPrayer: 'A quiet minute of Scripture',
  slowReading: 'One passage, read slowly',
  candleWall: 'A new candle every day',
  gratitudeJar: 'A paper star for each thanks',
  postcards: 'Mail from your companion',
  manna: 'A new Bible word every day',
  games: 'On your own or with friends',
};

/** The features on the wheel this month, in the wheel’s order. Anything not in WHEEL_ORDER is left off. */
export function wheelItems(features: Feature[], month: number): WheelItem[] {
  const items: WheelItem[] = [];
  for (const id of WHEEL_ORDER) {
    const months = WHEEL_MONTHS[id];
    if (months && !months.includes(month)) continue;
    const f = features.find(x => x.id === id);
    if (f) items.push({ id: f.id, name: f.name, route: f.route, line: WHEEL_LINE[id] ?? '' });
  }
  return items;
}

/**
 * How many rows show for the room there is, how tall that makes the list, and whether it has to scroll. Every row
 * shows when they all fit; otherwise as many whole rows as do, and never fewer than three.
 */
export function wheelLayout(room: number, count: number): { rows: number; height: number; scrolls: boolean } {
  const fit = Math.max(3, Math.floor((Number.isFinite(room) ? room : 0) / ROW));
  const rows = Math.max(1, Math.min(count > 0 ? Math.floor(count) : 1, fit));
  return { rows, height: rows * ROW, scrolls: count > rows };
}

/** The row at the top of the list when it has been scrolled by `y`. */
export function rowAt(y: number, count: number): number {
  if (!(count > 0) || !Number.isFinite(y)) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(y / ROW)));
}

/**
 * The row at the top when the list opens: where it was left, and never so far down that empty space would show
 * under the last row. The first time, and whenever every row fits, that is the first row.
 */
export function startRow(left: number | null, rows: number, count: number): number {
  const most = Math.max(0, count - rows);
  if (left === null || !Number.isFinite(left)) return 0;
  return Math.min(most, Math.max(0, Math.round(left)));
}
