// Island tab (flag islandTab): the map of the long island that takes the Story tab's place.
// It runs down the screen in four districts joined by causeways: chapel hill at the back, then the village, the
// garden, and the shore, where the story's ship is moored. Every feature has a place of its own here with its name
// under it and room round it; nothing is behind a "More" button. It is as wide as the phone and only scrolls down.
// The land is a checkerboard seen from its corner, as on the island home, but not a square: each row down the screen
// has its own width. This file is plain data and arithmetic (no React, no imports), so it can be tested by itself.

export const TILE_W = 52;
export const TILE_H = 26;
export const DEPTH = 18;
/** The island's own drawing box. Everything is measured in this box, then scaled to the screen. */
export const VIEW_W = 280;
export const VIEW_H = 1320;
/** Where the back tip's tile sits in the box. */
const X0 = 140;
const TOP = 68;

export type Pt = { x: number; y: number };
export type Tile = { r: number; c: number };

/** The middle of a tile's top face. */
export function tileXY(r: number, c: number): Pt {
  return { x: X0 + ((c - r) * TILE_W) / 2, y: TOP + ((c + r) * TILE_H) / 2 };
}

/**
 * A tile by where it is on the screen: `s` rows down from the back tip, `d` half-tiles right of the middle
 * (left when negative). The two are both odd or both even.
 */
export function at(s: number, d: number): Tile {
  return { r: (s - d) / 2, c: (s + d) / 2 };
}
export const rowOf = (t: Tile) => t.r + t.c;
export const sideOf = (t: Tile) => t.c - t.r;
/** How far down the box a row of tiles is. */
export const rowY = (s: number) => TOP + (s * TILE_H) / 2;

/** Things nearer the front are drawn over things behind them. */
export const depthOf = (r: number, c: number) => (r + c) * 2;

// The land: rows from s to s (inclusive), reaching from `lo` to `hi` half-tiles either side of the middle.
const BANDS: [from: number, to: number, lo: number, hi: number][] = [
  // chapel hill: a point at the back, widening
  [0, 0, 0, 0],
  [1, 1, -1, 1],
  [2, 2, -2, 2],
  [3, 15, -3, 3],
  [16, 16, -2, 2],
  // the causeway down to the village
  [17, 20, -1, 1],
  // the village
  [21, 21, -2, 2],
  [22, 39, -3, 3],
  [40, 40, -2, 2],
  [41, 44, -1, 1],
  // the garden
  [45, 45, -2, 2],
  [46, 63, -3, 3],
  [64, 64, -2, 2],
  // the long causeway to the shore, with the islet off to one side of it
  [65, 70, -1, 1],
  // the shore, narrowing to the tip the jetty leaves from
  [71, 71, -2, 2],
  [72, 83, -3, 3],
  [84, 84, -2, 2],
  [85, 85, -1, 1],
  [86, 86, 0, 0],
];
/** The last row of land. The jetty runs on from it. */
export const LAST_ROW = 86;

export const LAND: Tile[] = [];
for (const [from, to, lo, hi] of BANDS) {
  for (let s = from; s <= to; s++) {
    for (let d = lo; d <= hi; d++) if ((s - d) % 2 === 0) LAND.push(at(s, d));
  }
}
const key = (r: number, c: number) => `${r},${c}`;
const LAND_KEYS = new Set(LAND.map(t => key(t.r, t.c)));
export const isLand = (r: number, c: number) => LAND_KEYS.has(key(r, c));

export type DistrictId = 'hill' | 'village' | 'garden' | 'shore';
export const DISTRICTS: { id: DistrictId; name: string; from: number; to: number }[] = [
  { id: 'hill', name: 'Chapel hill', from: 0, to: 20 },
  { id: 'village', name: 'Village', from: 21, to: 44 },
  { id: 'garden', name: 'Garden', from: 45, to: 66 },
  { id: 'shore', name: 'Shore', from: 67, to: 999 },
];
export function districtAt(s: number) {
  return DISTRICTS.find(x => s >= x.from && s <= x.to) ?? (s < 0 ? DISTRICTS[0] : DISTRICTS[DISTRICTS.length - 1]);
}

export type WorldPlace = {
  id: string;
  r: number;
  c: number;
  name: string;
  /** One plain line on what happens there. */
  line: string;
  /** The app's own screen for it. */
  route: string;
  /** The Labs experiment it is, when it is one. */
  flag?: string;
  /** Drawn by the island home's art when it has this building, otherwise by this island's own. */
  art: 'home' | 'world';
  /** How tall it stands in the drawing box, for the area that takes a tap. */
  tall: number;
  /** Half the width of the area that takes a tap. A tile is 26 either side. */
  half?: number;
};

const place = (id: string, s: number, d: number, rest: Omit<WorldPlace, 'id' | 'r' | 'c'>): WorldPlace => ({ id, ...at(s, d), ...rest });

export const STORY_ROUTE = '/story';

// Places stand three to a band: one on each edge, then one in the middle three rows further down. So every building
// has a clear tile and a half on each side, and the next one in its own column is six rows away, which leaves room
// for its name underneath.
export const PLACES: WorldPlace[] = [
  // chapel hill
  place('chapel', 2, 0, { name: 'Pray right now', line: 'Be paired with someone and pray together. No names.', route: '/pair', art: 'home', tall: 88 }),
  place('window', 5, -3, { name: 'Chapel window', line: 'Each person you pray for sets a piece of glass.', route: '/labs/glass', flag: 'stainedGlass', art: 'world', tall: 56 }),
  place('bell', 5, 3, { name: 'Hill bell', line: 'Ring it morning, noon and evening.', route: '/labs/bells', flag: 'hillBell', art: 'home', tall: 78 }),
  place('candles', 8, 0, { name: 'Candle wall', line: 'Light a candle and say why.', route: '/labs/candles', flag: 'candleWall', art: 'home', tall: 40 }),
  place('bible', 11, -3, { name: 'Bible', line: 'Open the Scriptures.', route: '/bible', art: 'home', tall: 40 }),
  place('verses', 11, 3, { name: 'Learn a verse', line: 'Hide it in your heart, a few words at a time.', route: '/labs/verses', flag: 'verseMemory', art: 'world', tall: 44 }),
  place('beads', 14, 0, { name: 'Prayer beads', line: 'One prayer for each bead.', route: '/labs/beads', flag: 'prayerBeads', art: 'world', tall: 46 }),
  // the village
  place('nook', 25, -3, { name: 'Prayer Nook', line: 'Your companion\u2019s room, arranged your way.', route: '/customization', art: 'home', tall: 58 }),
  place('groups', 25, 3, { name: 'Groups', line: 'Pray with the circles you belong to.', route: '/groups', art: 'home', tall: 45 }),
  place('pals', 28, 0, { name: 'Prayer pals', line: 'Meet the companions and choose who walks with you.', route: '/pets', art: 'home', tall: 42 }),
  place('keepsakes', 31, -3, { name: 'Keepsakes', line: 'What you have earned, kept behind glass.', route: '/trinkets', art: 'world', tall: 46 }),
  place('share', 31, 3, { name: 'Share a request', line: 'Ask for prayer. No name goes with it.', route: '/prayerRequest', art: 'home', tall: 45 }),
  place('postcards', 34, 0, { name: 'Postcards', line: 'Your companion writes from somewhere in Scripture.', route: '/labs/postcards', flag: 'postcards', art: 'world', tall: 44 }),
  place('quests', 37, 3, { name: 'Quests', line: 'Four small things to do with God today.', route: '/quests', art: 'home', tall: 50 }),
  // the garden
  place('well', 49, -3, { name: 'The well', line: 'Set a worry down and let it go.', route: '/labs/well', flag: 'theWell', art: 'home', tall: 55 }),
  place('others', 49, 3, { name: 'Pray for others', line: 'Requests are waiting for someone to pray.', route: '/explore', art: 'home', tall: 50 }),
  place('garden', 52, 0, { name: 'Prayer garden', line: 'Your prayers, growing.', route: '/labs/garden', flag: 'prayerGarden', art: 'home', tall: 32 }),
  place('jar', 55, -3, { name: 'Gratitude jar', line: 'One small thing you are thankful for.', route: '/labs/jar', flag: 'gratitudeJar', art: 'world', tall: 44 }),
  place('journal', 55, 3, { name: 'Journal', line: 'Write to God, and look back on what you wrote.', route: '/biography', art: 'home', tall: 38 }),
  place('pond', 58, 0, { name: 'Breath prayer', line: 'One short line, in and out.', route: '/labs/breath', flag: 'breathPrayer', art: 'world', tall: 24 }),
  place('reading', 61, 3, { name: 'Slow reading', line: 'One short passage a day, read slowly.', route: '/labs/reading', flag: 'slowReading', art: 'world', tall: 52 }),
  place('hourglass', 61, -3, { name: 'Sit with God', line: 'Turn the glass and stay until the sand runs out.', route: '/labs/hourglass', flag: 'hourglass', art: 'world', tall: 50 }),
  // off the long causeway: the island you build yourself
  place('islet', 68, 4, { name: 'Prayer island', line: 'An island of your own to build.', route: '/labs/island', flag: 'prayerIsland', art: 'world', tall: 44 }),
  // the shore
  place('stars', 75, -3, { name: 'Night sky', line: 'A shape is hidden in tonight\u2019s stars.', route: '/labs/sky', flag: 'nightSky', art: 'home', tall: 50 }),
  place('advent', 75, 3, { name: 'Advent', line: 'A door for each day of December.', route: '/labs/advent', flag: 'adventCalendar', art: 'world', tall: 62 }),
  place('fire', 78, 0, { name: 'Streak fire', line: 'Each day you pray keeps it lit.', route: '/labs/fire', flag: 'streakFire', art: 'home', tall: 38 }),
  place('camp', 81, -3, { name: 'Morning offering', line: 'Open the day with God, or close it.', route: '/labs/morning', flag: 'morningOffering', art: 'home', tall: 42 }),
  // at the end of the jetty: the ship to the story
  place('ship', 94, 2, { name: 'The Long Way Home', line: 'The story. Carry on where you left off.', route: STORY_ROUTE, art: 'world', tall: 86, half: 44 }),
];

export const PLACE: Record<string, WorldPlace> = Object.fromEntries(PLACES.map(p => [p.id, p]));

/**
 * Labs experiments that are not a building here, and why. Each one changes where a building leads, or is a layout of
 * a page. (A test keeps this honest: every experiment is a place on the island or is listed here.)
 */
export const ELSEWHERE: Record<string, string> = {
  islandTab: 'this island',
  islandHome: 'a layout of the Home tab',
  hoursHome: 'a layout of the Home tab',
  prayShelves: 'a layout of the Pray tab',
  prayDrawer: 'a layout of the Pray tab',
  nightPrayer: 'the camp, after dark',
  pilgrimMap: 'where Quests leads',
  lanternLake: 'where Pray for others leads',
  letterShare: 'where Share a request leads',
  groupVillage: 'where Groups leads',
  curioCabinet: 'where Keepsakes leads',
};

/** Stepping stones from the chapel door down to the jetty, winding round whatever stands in the middle. */
const stone = (s: number, d: number) => at(s, d);
export const PATH: Tile[] = [
  // chapel hill
  stone(4, 0), stone(5, 1), stone(7, 1), stone(9, 1), stone(10, 0), stone(12, 0), stone(13, -1), stone(15, -1), stone(16, 0),
  stone(17, 1), stone(18, 0), stone(19, -1), stone(20, 0),
  // the village
  stone(21, 1), stone(22, 0), stone(24, 0), stone(26, 0), stone(27, 1), stone(29, 1), stone(30, 0), stone(32, 0), stone(33, -1),
  stone(35, -1), stone(36, 0), stone(38, 0), stone(40, 0), stone(41, 1), stone(42, 0), stone(43, -1), stone(44, 0),
  // the garden
  stone(45, -1), stone(46, 0), stone(48, 0), stone(50, 0), stone(51, 1), stone(53, 1), stone(54, 0), stone(56, 0), stone(57, -1),
  stone(59, -1), stone(60, 0), stone(62, 0), stone(64, 0), stone(65, 1), stone(66, 0), stone(67, -1), stone(68, 0), stone(69, 1), stone(70, 0),
  // the shore
  stone(71, 1), stone(72, 0), stone(74, 0), stone(76, 0), stone(77, -1), stone(79, -1), stone(80, 0), stone(82, 0), stone(84, 0),
  stone(85, -1), stone(86, 0),
];

/** The stepping stone nearest a place, for your companion to walk to when you tap it. */
export function nearestStone(p: Tile): number {
  let best = 0;
  let far = Infinity;
  const b = tileXY(p.r, p.c);
  PATH.forEach((t, i) => {
    const a = tileXY(t.r, t.c);
    const dist = Math.hypot(a.x - b.x, (a.y - b.y) * 2);
    if (dist < far) {
      far = dist;
      best = i;
    }
  });
  return best;
}

/**
 * Small things that are always there. Trees only stand behind the first buildings of a district, so no tree is ever
 * in front of a building or over a name; lower things (flowers, a bench, a fountain) fill the gaps.
 * `w` and `h` are how much room a piece takes in the drawing box, for the test that keeps names clear.
 */
export const PIECE_SIZE: Record<string, { w: number; h: number }> = {
  cypress: { w: 18, h: 56 },
  treeR: { w: 30, h: 56 },
  tallolive: { w: 38, h: 52 },
  palm: { w: 40, h: 52 },
  lantern: { w: 16, h: 56 },
  fountain: { w: 42, h: 24 },
  bench: { w: 30, h: 23 },
  dove: { w: 16, h: 26 },
  hay: { w: 30, h: 18 },
  kneeler: { w: 24, h: 10 },
  plant: { w: 22, h: 20 },
  lily: { w: 28, h: 15 },
  rose: { w: 28, h: 15 },
  sunflowers: { w: 28, h: 15 },
};
const scenery = (piece: string, s: number, d: number) => ({ piece, ...at(s, d) });
export const SCENERY: { piece: string; r: number; c: number }[] = [
  // chapel hill
  scenery('cypress', 3, -3), scenery('cypress', 3, 3), scenery('rose', 8, -2), scenery('lily', 8, 2), scenery('kneeler', 11, -1),
  scenery('lily', 14, -2), scenery('sunflowers', 14, 2),
  // the village
  scenery('lantern', 22, -2), scenery('treeR', 23, -3), scenery('tallolive', 23, 3), scenery('rose', 28, -2), scenery('sunflowers', 28, 2),
  scenery('lily', 31, -1), scenery('rose', 34, -2), scenery('sunflowers', 34, 2), scenery('fountain', 37, -3), scenery('lily', 37, 1),
  // the garden
  scenery('lantern', 46, 2), scenery('treeR', 47, -3), scenery('cypress', 47, 3), scenery('rose', 52, -2), scenery('lily', 52, 2),
  scenery('sunflowers', 55, -1), scenery('lily', 58, -2), scenery('rose', 58, 2), scenery('sunflowers', 61, 1),
  scenery('dove', 63, -1),
  // the shore
  scenery('lantern', 72, -2), scenery('palm', 73, -3), scenery('palm', 81, 3), scenery('hay', 82, 2), scenery('rose', 84, -2),
  scenery('lantern', 85, 1),
];

/** The places that keep a day: a mark stands beside their name while something waits there (see today.ts). */
export const MARKED: string[] = ['quests', 'bell', 'camp', 'jar', 'advent', 'reading', 'postcards'];
/** The room the mark takes beside a name, on each side of its middle. */
const MARK_HALF = 4;

/** Where a place's name is written: just under its building, centred on it. In the drawing box. */
export function nameBox(p: WorldPlace): { left: number; top: number; width: number; height: number } {
  const { x, y } = tileXY(p.r, p.c);
  const half = Math.min(58 + MARK_HALF, 6 + p.name.length * 3.05 + (MARKED.includes(p.id) ? MARK_HALF : 0));
  // a name near the edge of the box is moved in until it fits
  const mid = Math.max(half + 2, Math.min(VIEW_W - half - 2, x));
  return { left: mid - half, top: y + 10, width: half * 2, height: 14 };
}

type Box = { left: number; top: number; width: number; height: number };
const across = (a: Box, b: Box) => Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
const down = (a: Box, b: Box) => Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
const cuts = (a: Box, b: Box) => across(a, b) > 0.5 && down(a, b) > 0.5;

/** The room a building really takes: narrower than its tile, from its top down to its foot. */
export function bodyBox(p: WorldPlace): Box {
  const { x, y } = tileXY(p.r, p.c);
  const half = p.half ?? 21;
  return { left: x - half, top: y - p.tall, width: half * 2, height: p.tall + 5 };
}

/** The room your companion takes, standing on a stepping stone. */
export function petBox(t: Tile): Box {
  const { x, y } = tileXY(t.r, t.c);
  return { left: x - 13, top: y - 34, width: 26, height: 36 };
}

/**
 * The stepping stones your companion may stand on (as places in PATH): the ones where it covers no name and no
 * building, and is not hidden behind one. It walks between these and nowhere else.
 */
export const STANDS: number[] = PATH.map((_, i) => i).filter(i => {
  const pet = petBox(PATH[i]);
  return PLACES.every(p => {
    if (cuts(pet, nameBox(p))) return false;
    const body = bodyBox(p);
    if (!cuts(pet, body)) return true;
    // a building in front may hide a sliver of it; one behind may not be covered at all
    return rowOf(p) > rowOf(PATH[i]) && across(pet, body) <= 10;
  });
});

/** The stone your companion walks to when you tap a place: the nearest one it may stand on. */
export function nearestStand(p: Tile): number {
  let best = STANDS[0] ?? 0;
  let far = Infinity;
  const b = tileXY(p.r, p.c);
  for (const i of STANDS) {
    const a = tileXY(PATH[i].r, PATH[i].c);
    const dist = Math.hypot(a.x - b.x, (a.y - b.y) * 2);
    if (dist < far) {
      far = dist;
      best = i;
    }
  }
  return best;
}

/** Where your companion waits in each district: the first stone it may stand on a little way in. */
export function districtStand(id: DistrictId): number {
  const d = DISTRICTS.find(x => x.id === id) ?? DISTRICTS[0];
  const inside = STANDS.filter(i => rowOf(PATH[i]) >= d.from && rowOf(PATH[i]) <= d.to);
  return inside.find(i => rowOf(PATH[i]) >= d.from + 3) ?? inside[0] ?? STANDS[0] ?? 0;
}

/** The area of the drawing box that takes a tap for a place: its building, about as wide as a tile. */
export function hitBox(p: WorldPlace): { left: number; top: number; width: number; height: number } {
  const { x, y } = tileXY(p.r, p.c);
  const half = p.half ?? 26;
  return { left: x - half, top: y - p.tall, width: half * 2, height: p.tall + 13 };
}

/** The middle of a place's building in the drawing box: the point the window is centred on for it. */
export function middleOf(p: WorldPlace): Pt {
  const { x, y } = tileXY(p.r, p.c);
  return { x, y: y - p.tall / 2 };
}

export const CARD_H = 76;
/** The button that is always at the island's foot: the story. */
export const STORY_H = 58;
/** The row of district names under the title. */
export const TABS_H = 38;

/** Every size on the island page, worked out from the screen. */
export type WorldView = {
  w: number;
  h: number;
  /** How far down the title and the district names reach. They lie over the top of the island. */
  headH: number;
  /** What is kept clear under the story's button: the tab bar, or the bottom edge when opened from Labs. */
  bottomPad: number;
  /** The scale of the drawing box, and its size on the screen. */
  k: number;
  stageW: number;
  stageH: number;
  /** What the page slides over, and where the drawing box sits in it. */
  contentH: number;
  stageX: number;
  stageY: number;
  /** How far the page can slide. */
  maxY: number;
};

export function worldView(p: { w: number; h: number; top: number; bottomPad: number }): WorldView {
  const headH = p.top + 6 + 40 + TABS_H;
  // The land takes the whole width of a phone. On a tablet it stops growing and sits in the middle.
  const k = Math.max(1, Math.min(1.8, p.w / VIEW_W));
  const stageW = VIEW_W * k;
  const stageH = VIEW_H * k;
  const stageX = Math.max(0, Math.round((p.w - stageW) / 2));
  const stageY = headH + 6;
  // room under the ship, so it can be brought up clear of the story's button and of its own card
  const contentH = Math.max(p.h, Math.ceil(stageY + stageH + CARD_H + STORY_H + p.bottomPad + 30));
  return { w: p.w, h: p.h, headH, bottomPad: p.bottomPad, k, stageW, stageH, contentH, stageX, stageY, maxY: contentH - p.h };
}

const within = (n: number, max: number) => Math.round(Math.max(0, Math.min(Math.max(0, max), n)));

/**
 * How far to slide the page so a point of the drawing box sits in the middle of what is in view: between the
 * district names and the card that comes up over the story's button.
 */
export function centreOn(v: WorldView, p: Pt): number {
  const foot = v.h - v.bottomPad - STORY_H - 10 - CARD_H - 10;
  return within(v.stageY + p.y * v.k - (v.headH + foot) / 2, v.maxY);
}

/** How far to slide the page to stand at the top of a district. */
export function districtTop(v: WorldView, id: DistrictId): number {
  const d = DISTRICTS.find(x => x.id === id) ?? DISTRICTS[0];
  if (d.from === 0) return 0;
  return within(v.stageY + (rowY(d.from) - 30) * v.k - v.headH - 10, v.maxY);
}

/** Which district you are looking at when the page has slid `y` down. */
export function districtInView(v: WorldView, y: number) {
  if (y <= 2) return DISTRICTS[0];
  if (y >= v.maxY - 2) return DISTRICTS[DISTRICTS.length - 1];
  const look = v.headH + (v.h - v.headH - v.bottomPad - STORY_H) * 0.4;
  return districtAt(Math.round(((y + look - v.stageY) / v.k - TOP) / (TILE_H / 2)));
}

/** The island's ground is drawn in a few pieces down the page, so no single picture is taller than a screen or two. */
export const CHUNKS: { y0: number; y1: number }[] = Array.from({ length: Math.ceil(VIEW_H / 330) }, (_, i) => ({ y0: i * 330, y1: Math.min(VIEW_H, (i + 1) * 330) }));
