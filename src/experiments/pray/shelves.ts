// Pray shelves (flag prayShelves): what goes where when the Pray tab is laid out as shelves of everything there is
// to do. The four ways of praying come first; the Labs features that are switched on are sorted onto three shelves
// by what they are for; the things that are always there (Bible, journal, pals, Nook) make the last one.
// No imports: the tests load this file on its own.

export type Flags = Record<string, boolean | undefined>;

/** A picture is either an experiment's Labs picture or one of the island home's buildings. */
export type Picture = { kind: 'lab'; id: string } | { kind: 'place'; id: string };
export type Tile = { key: string; name: string; route: string; picture: Picture };
export type ShelfId = 'today' | 'quiet' | 'tend' | 'hand';
export type Shelf = { id: ShelfId; title: string; tiles: Tile[] };
/** As much of an experiment as this page needs (src/experiments/flags.ts has the rest). */
export type Feature = { id: string; name: string; route: string };

/** The four ways of praying the app is for. The first is the big one. `xp` names what it earns, where it earns. */
export type MainId = 'chapel' | 'others' | 'share' | 'groups';
export const MAIN: { id: MainId; name: string; line: string; xp: 'prayed' | 'share' | null }[] = [
  { id: 'chapel', name: 'Pray right now', line: 'Be paired with someone and pray together. No names.', xp: null },
  { id: 'others', name: 'Pray for others', line: 'Requests are waiting for someone to pray.', xp: 'prayed' },
  { id: 'share', name: 'Share a request', line: 'Ask for prayer. No name goes with it.', xp: 'share' },
  { id: 'groups', name: 'Pray with group', line: 'Pray with the circles you belong to.', xp: null },
];

export const SHELF_TITLE: Record<ShelfId, string> = {
  today: 'Today',
  quiet: 'Quiet places',
  tend: 'Yours to tend',
  hand: 'Close at hand',
};
export const SHELF_ORDER: ShelfId[] = ['today', 'quiet', 'tend', 'hand'];

/** Which shelf a Labs feature sits on, in the order it sits there. */
export const ON_SHELF: Record<Exclude<ShelfId, 'hand'>, string[]> = {
  // things with a day in them: you do them once today
  today: ['morningOffering', 'nightPrayer', 'streakFire', 'adventCalendar', 'gratitudeJar'],
  // somewhere to be still for a few minutes
  quiet: ['slowReading', 'theWell', 'candleWall', 'stainedGlass', 'hourglass', 'breathPrayer', 'prayerBeads', 'hillBell'],
  // things that fill up or grow the more you pray
  tend: ['prayerIsland', 'prayerGarden', 'nightSky', 'verseMemory', 'postcards'],
};

/** Labs features that are not a tile here, and why: each changes where something else leads, or is a page layout. */
export const ELSEWHERE: Record<string, string> = {
  islandTab: 'the island in the Story tab',
  prayShelves: 'a layout of the Pray tab',
  prayDrawer: 'a layout of the Pray tab',
  islandHome: 'a layout of the Home tab',
  hoursHome: 'a layout of the Home tab',
  pilgrimMap: 'where Quests leads',
  lanternLake: 'where Pray for others leads',
  letterShare: 'where Share a request leads',
  groupVillage: 'where Pray with group leads',
  curioCabinet: 'where the keepsake shelf on the Me tab leads',
};

/** The parts of the app that are always there. */
export const AT_HAND: Tile[] = [
  { key: 'bible', name: 'Bible', route: '/bible', picture: { kind: 'place', id: 'bible' } },
  { key: 'journal', name: 'Journal', route: '/biography', picture: { kind: 'place', id: 'journal' } },
  { key: 'pals', name: 'Prayer pals', route: '/pets', picture: { kind: 'place', id: 'pals' } },
  { key: 'nook', name: 'Prayer Nook', route: '/customization', picture: { kind: 'place', id: 'nook' } },
];

/** After dark the night prayer goes to the front of Today; the rest of the day the morning offering does. */
export function afterDark(hour: number): boolean {
  return hour >= 17 || hour < 4;
}

/**
 * The shelves to show, top to bottom. A Labs feature is on its shelf when its flag is on (or always, in the Labs
 * preview). A shelf with nothing on it is left out, so with no flags on there is only "Close at hand".
 */
export function shelvesFor(features: Feature[], flags: Flags, showAll: boolean, hour: number): Shelf[] {
  const byId = new Map(features.map(f => [f.id, f]));
  const out: Shelf[] = [];
  for (const id of SHELF_ORDER) {
    let tiles: Tile[];
    if (id === 'hand') tiles = AT_HAND;
    else {
      let ids = ON_SHELF[id].filter(x => byId.has(x) && (showAll || !!flags[x]));
      if (id === 'today' && afterDark(hour) && ids.includes('nightPrayer')) ids = ['nightPrayer', ...ids.filter(x => x !== 'nightPrayer')];
      tiles = ids.map(x => {
        const f = byId.get(x) as Feature;
        return { key: f.id, name: f.name, route: f.route, picture: { kind: 'lab', id: f.id } };
      });
    }
    if (tiles.length) out.push({ id, title: SHELF_TITLE[id], tiles });
  }
  return out;
}

/**
 * Pray drawer (flag prayDrawer): where everything sits for a screen of this size. Your companion has the room
 * above the drawer; the drawer shows its handle and the row of four when shut, and slides up by `travel` to open.
 */
export function drawerLayout(screen: { w: number; h: number; top: number; bottom: number; preview: boolean }) {
  const side = 18;
  const gap = 10;
  const tabBar = 92;
  /** One of the four pictures across the drawer. */
  const col = (screen.w - side * 2 - gap * 3) / 4;
  const handle = 46;
  /** The row of four: a picture and two lines of name under it. */
  const row = col + 6 + 36;
  const bottomPad = screen.preview ? screen.bottom + 10 : tabBar;
  const peek = handle + row + 10;
  /** The back button (Labs only), then the title, which stays showing above the open drawer. */
  const titleBottom = screen.top + 10 + (screen.preview ? 50 : 0) + 36;
  const sheetTop = titleBottom + 8;
  const sheetH = screen.h - sheetTop;
  const travel = sheetH - peek - bottomPad;
  /** Under the title: one more line, then the quests and the event. */
  const zoneTop = titleBottom + 21 + 10 + 38 + 8;
  const zoneH = screen.h - zoneTop - peek - bottomPad;
  /**
   * Your companion, as big as the room allows, with its name and level under it (92 tall; the pet's own box is
   * 1.08 of its size). On a short phone there is no room to stack them, so the name and level go beside it.
   */
  const stacked = Math.min(screen.w * 0.62, 250, (zoneH - 96) / 1.08);
  const beside = stacked < 140;
  const pet = Math.round(beside ? Math.min((zoneH - 8) / 1.08, screen.w * 0.4) : stacked);
  return { side, gap, col, handle, row, bottomPad, peek, sheetTop, sheetH, travel, zoneTop, zoneH, pet, beside };
}

/** "2 of 4 today", or that the day's quests are finished. */
export function questsLine(done: number): string {
  return done >= 4 ? 'All four done' : `${Math.max(0, done)} of 4 today`;
}
