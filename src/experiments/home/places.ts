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

/** In the whole view the island is drawn a little wider than the screen, so its corners come right to the edges. */
export const VISIBLE_W = 372;
/** Close up it is drawn this many times larger than that, and you drag it about to look around. */
export const CLOSE = 1.65;
/** Under the island: the card, and the two buttons. Over the island's foot: a row of small round buttons. */
export const CARD_H = 84;
export const BTN_H = 50;
export const CONTROLS_H = 54;
/** Room kept over the tallest roof for the name of a place you have picked. */
export const TAG_H = 36;

/** Every size on the island page, worked out from the screen. */
export type IslandView = {
  close: boolean;
  /** Whether the screen is tall enough for the greeting. */
  greet: boolean;
  /** Whether the window is tall enough to open close up. On a very short phone it opens on the whole island. */
  roomy: boolean;
  /** How far down the name row and the greeting reach. They lie over the top of the window. */
  headH: number;
  /** The window onto the island: the full width, from the top of the page down to the card. */
  viewH: number;
  /** What is under the window: the card, the two buttons, and the tab bar (or the bottom edge, from Labs). */
  panelH: number;
  bottomPad: number;
  /** The scale of the island's drawing box, and its size on the screen. */
  k: number;
  stageW: number;
  stageH: number;
  /** What the window slides over (the window's own size in the whole view), and where the drawing box sits in it. */
  contentW: number;
  contentH: number;
  stageX: number;
  stageY: number;
};

export function islandView(p: { w: number; h: number; top: number; bottom: number; preview: boolean; close: boolean }): IslandView {
  const bottomPad = p.preview ? p.bottom + 12 : 92;
  const panelH = 10 + CARD_H + 10 + BTN_H + bottomPad;
  const viewH = p.h - panelH;
  const greet = p.h >= 640;
  const headH = p.top + 8 + 44 + (greet ? 60 : 8);
  const whole = { greet, roomy: viewH - headH >= 280, headH, viewH, panelH, bottomPad };
  if (!p.close) {
    // The whole island: as wide as the screen allows, smaller on a short phone. The top 8 of the drawing box is
    // empty (the chapel's cross starts at 10), so that much may run up into the room kept for a name.
    const free = viewH - headH - TAG_H - 8;
    const k = Math.max(0.5, Math.min(p.w / VISIBLE_W, 1.5, free / (VIEW_H - 8)));
    const stageW = VIEW_W * k;
    const stageH = VIEW_H * k;
    const stageY = headH + TAG_H - 8 * k + Math.max(0, (free - (stageH - 8 * k)) / 2);
    return { ...whole, close: false, k, stageW, stageH, contentW: p.w, contentH: viewH, stageX: (p.w - stageW) / 2, stageY };
  }
  // Close up: larger than the window. There is sea to either side, the chapel's roof and its name clear the greeting
  // when the window is at the top, and the front corner can be lifted clear of the small buttons.
  const k = Math.min(2.1, (CLOSE * p.w) / VISIBLE_W);
  const stageW = VIEW_W * k;
  const stageH = VIEW_H * k;
  const stageX = Math.round(30 * k);
  const stageY = headH + TAG_H + 4;
  return {
    ...whole,
    close: true,
    k,
    stageW,
    stageH,
    contentW: Math.max(p.w, Math.ceil(stageW + 2 * stageX)),
    contentH: Math.max(viewH, Math.ceil(stageY + stageH + CONTROLS_H + 14)),
    stageX,
    stageY,
  };
}

/** The middle of a place's building in the drawing box: the point the window is centred on for it. */
export function middleOf(place: Place): Pt {
  const { x, y } = tileXY(place.r, place.c);
  return { x, y: y - place.tall / 2 };
}

/**
 * How far to slide the window so a point of the drawing box sits in the middle of what is in view: between the
 * greeting and the small buttons, and a little low, since a picked place has its name over its roof.
 */
export function centreOn(v: IslandView, w: number, at: Pt): Pt {
  if (!v.close) return { x: 0, y: 0 };
  const within = (n: number, max: number) => Math.round(Math.max(0, Math.min(Math.max(0, max), n)));
  const midY = (v.headH + v.viewH - CONTROLS_H) / 2 + TAG_H / 2;
  return { x: within(v.stageX + at.x * v.k - w / 2, v.contentW - w), y: within(v.stageY + at.y * v.k - midY, v.contentH - v.viewH) };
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

/** What has been done today, as far as this phone knows. Days are written 'YYYY-MM-DD'. */
export type Today = {
  day: string;
  hour: number;
  questsDone: number;
  /** The days the morning offering was given, and the days night prayer was said. */
  mornings: string[];
  nights: string[];
  /** The bell's hour that is open now ('morning', 'midday' or 'evening'; none before five), and whether it has been rung. */
  bellHour: string | null;
  bellRung: boolean;
};

/** How a place stands today: something is waiting there (with how many, for the quests), or it is done. */
export type Status = { waiting: boolean; n?: number; line: string };

/**
 * Today's state of a place, for the mark over its roof and the line on its card. Null for a place with nothing to
 * keep track of, or one that has nothing to say at this hour.
 */
export function statusOf(id: PlaceId, t: Today, flags: Record<string, boolean>, showAll: boolean): Status | null {
  if (!standing(PLACE[id], flags, showAll)) return null;
  if (id === 'quests') {
    const left = Math.max(0, 4 - t.questsDone);
    return left ? { waiting: true, n: left, line: `${t.questsDone} of 4 done today.` } : { waiting: false, line: 'All four done today.' };
  }
  if (id === 'camp') {
    if (campFor(t.hour, flags, showAll).route === '/labs/night') {
      if (t.nights.includes(t.day)) return { waiting: false, line: 'Said tonight. Rest well.' };
      return t.hour >= 19 || t.hour < 4 ? { waiting: true, line: 'Five quiet minutes before sleep.' } : null;
    }
    if (t.mornings.includes(t.day)) return { waiting: false, line: 'You gave today to God this morning.' };
    return t.hour >= 4 && t.hour < 17 ? { waiting: true, line: 'Today has not been given yet.' } : null;
  }
  if (id === 'bell') {
    if (!t.bellHour) return null;
    return t.bellRung ? { waiting: false, line: `The ${t.bellHour} bell is rung.` } : { waiting: true, line: `The ${t.bellHour} bell has not been rung yet.` };
  }
  return null;
}

/**
 * The one place the island points you to right now: the morning offering early, night prayer late (unless today's
 * is already done), the quests while any are left, and otherwise someone waiting for prayer.
 */
export function suggest(hour: number, questsDone: number, flags: Record<string, boolean>, showAll: boolean, today?: Today): PlaceId {
  const has = (id: PlaceId) => standing(PLACE[id], flags, showAll);
  if (has('camp') && (!today || statusOf('camp', today, flags, showAll)?.waiting !== false)) {
    const morning = showAll || !!flags.morningOffering;
    const night = showAll || !!flags.nightPrayer;
    if (hour >= 4 && hour < 10 && morning) return 'camp';
    if ((hour >= 21 || hour < 4) && night) return 'camp';
  }
  if (questsDone < 4) return 'quests';
  return 'others';
}
