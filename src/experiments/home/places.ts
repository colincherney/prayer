// Island home (flag islandHome): what stands on the island, where, and where each place leads.
// The island is a 7 by 7 checkerboard seen from its corner. Places stand on the even tiles, two apart, so each has
// room to be tapped; the odd tiles are paths, flowers and the ground your companion walks on.
// This file is plain data and arithmetic (no React), so it can be tested by itself.

export const N = 7;
export const TILE_W = 52;
export const TILE_H = 26;
export const DEPTH = 18;
/** The island's own drawing box. Everything about it is measured in this box, then scaled to the screen. */
export const VIEW_W = 400;
export const VIEW_H = 322;
/** How far down the back corner's tile sits, leaving room above it for the tallest building and its name. */
const TOP = 98;

/** Buildings are drawn this much larger than the prayer island's pieces, so each fills its plot. */
export const BUILD_SCALE = 1.25;

export type Pt = { x: number; y: number };

/** The middle of a tile's top face. */
export function tileXY(r: number, c: number): Pt {
  return { x: VIEW_W / 2 + ((c - r) * TILE_W) / 2, y: TOP + ((c + r) * TILE_H) / 2 };
}

/** Things nearer the front are drawn over things behind them. */
export const depthOf = (r: number, c: number) => (r + c) * 2;

export type PlaceId =
  | 'chapel'
  | 'others'
  | 'share'
  | 'bible'
  | 'groups'
  | 'quests'
  | 'journal'
  | 'pals'
  | 'nook'
  | 'bell'
  | 'well'
  | 'fire'
  | 'garden'
  | 'stars'
  | 'camp'
  | 'candles';

export type Place = {
  id: PlaceId;
  r: number;
  c: number;
  name: string;
  /** One plain line on what happens there. */
  line: string;
  /** The app's own screen for it. */
  route: string;
  /** Labs experiments this place belongs to. It stands on the island only when one of them is switched on. */
  flags?: string[];
  /** How tall the building stands in the drawing box (as drawn, at BUILD_SCALE), for the name above it and the area that takes a tap. */
  tall: number;
  /** What grows on the tile while the place is not there. */
  lot: string;
};

export const PLACES: Place[] = [
  // The chapel is the tallest building, so it stands at the back corner where it hides nothing.
  { id: 'chapel', r: 0, c: 0, name: 'Pray right now', line: 'Be paired with someone and pray together. No names.', route: '/pair', tall: 88, lot: '' },
  { id: 'camp', r: 2, c: 0, name: 'Morning offering', line: 'Open the day with God, or close it.', route: '/labs/morning', flags: ['morningOffering', 'nightPrayer'], tall: 42, lot: 'cypress' },
  { id: 'bell', r: 0, c: 2, name: 'Hill bell', line: 'Ring it morning, noon and evening.', route: '/labs/bells', flags: ['hillBell'], tall: 78, lot: 'tallolive' },
  { id: 'garden', r: 4, c: 0, name: 'Prayer garden', line: 'Your prayers, growing.', route: '/labs/garden', flags: ['prayerGarden'], tall: 32, lot: 'rose' },
  { id: 'candles', r: 2, c: 2, name: 'Candle wall', line: 'Light a candle and say why.', route: '/labs/candles', flags: ['candleWall'], tall: 40, lot: 'rose' },
  { id: 'stars', r: 0, c: 4, name: 'Night sky', line: 'A shape is hidden in tonight’s stars.', route: '/labs/sky', flags: ['nightSky'], tall: 50, lot: 'treeR' },
  { id: 'well', r: 6, c: 0, name: 'The well', line: 'Set a worry down and let it go.', route: '/labs/well', flags: ['theWell'], tall: 55, lot: 'lily' },
  { id: 'groups', r: 4, c: 2, name: 'Groups', line: 'Pray with the circles you belong to.', route: '/groups', tall: 45, lot: '' },
  { id: 'nook', r: 2, c: 4, name: 'Prayer Nook', line: 'Your companion’s room, arranged your way.', route: '/customization', tall: 58, lot: '' },
  { id: 'fire', r: 0, c: 6, name: 'Streak fire', line: 'Each day you pray keeps it lit.', route: '/labs/fire', flags: ['streakFire'], tall: 38, lot: 'sunflowers' },
  { id: 'journal', r: 6, c: 2, name: 'Journal', line: 'Write to God, and look back on what you wrote.', route: '/biography', tall: 38, lot: '' },
  { id: 'bible', r: 4, c: 4, name: 'Bible', line: 'Open the Scriptures.', route: '/bible', tall: 40, lot: '' },
  { id: 'pals', r: 2, c: 6, name: 'Prayer pals', line: 'Meet the companions and choose who walks with you.', route: '/pets', tall: 42, lot: '' },
  { id: 'share', r: 6, c: 4, name: 'Share a request', line: 'Ask for prayer. No name goes with it.', route: '/prayerRequest', tall: 45, lot: '' },
  { id: 'others', r: 4, c: 6, name: 'Pray for others', line: 'Requests are waiting for someone to pray.', route: '/explore', tall: 50, lot: '' },
  { id: 'quests', r: 6, c: 6, name: 'Quests', line: 'Four small things to do with God today.', route: '/quests', tall: 50, lot: '' },
];

export const PLACE: Record<PlaceId, Place> = Object.fromEntries(PLACES.map(p => [p.id, p])) as Record<PlaceId, Place>;

/** Is the place standing? The app's own screens always are; a Labs one when its flag is on, or when everything is being shown. */
export function standing(place: Place, flags: Record<string, boolean>, showAll: boolean): boolean {
  return !place.flags || showAll || place.flags.some(f => !!flags[f]);
}

/** Tiles your companion walks between: odd tiles through the middle, clear of every building. */
export const WALK: { r: number; c: number }[] = [
  { r: 3, c: 3 },
  { r: 3, c: 5 },
  { r: 5, c: 3 },
  { r: 3, c: 1 },
  { r: 1, c: 3 },
  { r: 5, c: 5 },
  { r: 1, c: 1 },
];

/** Small things on the odd tiles that are always there: lamps along the path, flowers, a bench. Never on a walking tile. */
export const SCENERY: { r: number; c: number; piece: string }[] = [
  { r: 1, c: 0, piece: 'treeR' },
  { r: 0, c: 5, piece: 'cypress' },
  { r: 3, c: 0, piece: 'tallolive' },
  { r: 1, c: 5, piece: 'bench' },
  { r: 1, c: 6, piece: 'plant' },
  { r: 5, c: 1, piece: 'lily' },
  { r: 5, c: 2, piece: 'lantern' },
  { r: 4, c: 5, piece: 'lantern' },
  { r: 6, c: 1, piece: 'plant' },
  { r: 6, c: 3, piece: 'sunflowers' },
  { r: 5, c: 6, piece: 'rose' },
];

/** The area of the drawing box that takes a tap for a place: its building, a little wider than a tile is deep. */
export function hitBox(place: Place): { left: number; top: number; width: number; height: number } {
  const { x, y } = tileXY(place.r, place.c);
  return { left: x - 26, top: y - place.tall, width: 52, height: place.tall + 13 };
}

export function greeting(hour: number): string {
  if (hour >= 4 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** The camp is the morning offering by day and night prayer after dark, whichever of the two is switched on. */
export function campFor(hour: number, flags: Record<string, boolean>, showAll: boolean): { name: string; line: string; route: string } {
  const morning = showAll || !!flags.morningOffering;
  const night = showAll || !!flags.nightPrayer;
  const dark = hour >= 17 || hour < 4;
  if ((dark && night) || !morning) return { name: 'Night prayer', line: 'Five quiet minutes before sleep.', route: '/labs/night' };
  return { name: 'Morning offering', line: 'Open the shutters and give God the day.', route: '/labs/morning' };
}

/**
 * The one place the island points you to right now: the morning offering early, night prayer late, the quests while
 * any are left, and otherwise someone waiting for prayer.
 */
export function suggest(hour: number, questsDone: number, flags: Record<string, boolean>, showAll: boolean): PlaceId {
  const has = (id: PlaceId) => standing(PLACE[id], flags, showAll);
  if (has('camp')) {
    const morning = showAll || !!flags.morningOffering;
    const night = showAll || !!flags.nightPrayer;
    if (hour >= 4 && hour < 10 && morning) return 'camp';
    if ((hour >= 21 || hour < 4) && night) return 'camp';
  }
  if (questsDone < 4) return 'quests';
  return 'others';
}
