// Prayer island (flag prayerIsland): the rules of the island, with nothing drawn here. It follows the "Prayer Island
// v2" design: a small isometric island that takes the same pieces as the Prayer Nook. Standing pieces go on a tile and
// the companion walks around them, flat pieces lie on the grass, sky pieces hang over the whole island, and keepsakes
// stand on stone pedestals. The island is 5 by 5 and grows to 6 by 6 and 7 by 7 as a companion levels up.

export const TILE_W = 48;
export const TILE_H = 24;
export const DEPTH = 16;
/** The scene is drawn in a 360 x 300 box, like the design. */
export const VIEW_W = 360;
export const VIEW_H = 300;

export const MIN_SIZE = 5;
export const MAX_SIZE = 7;
/** [island size, companion level that opens it] */
export const GROWTH: [number, number][] = [
  [6, 5],
  [7, 10],
];

export function sizeForLevel(level: number): number {
  let n = MIN_SIZE;
  for (const [size, at] of GROWTH) if (level >= at) n = size;
  return n;
}

/** The next size and the level it opens at, or null when the island is full size. */
export function nextGrowth(level: number): { size: number; level: number } | null {
  const next = GROWTH.find(([, at]) => level < at);
  return next ? { size: next[0], level: next[1] } : null;
}

export type Role = 'tile' | 'flat' | 'sky';
/**
 * Who may use a piece. 'nook': the nook piece with the same id decides (free ones are free here too, bought ones
 * come along). 'island': it comes with the island. A number: it comes when the island reaches that size.
 */
export type Gate = 'nook' | 'island' | number;
export type IslandItem = { id: string; role: Role; name: string; gate: Gate };

export const ITEMS: IslandItem[] = [
  { id: 'candles', role: 'tile', name: 'Candles', gate: 'nook' },
  { id: 'lantern', role: 'tile', name: 'Lantern', gate: 'nook' },
  { id: 'cross', role: 'tile', name: 'Cross', gate: 'nook' },
  { id: 'chapel', role: 'tile', name: 'Chapel', gate: 'island' },
  { id: 'lily', role: 'tile', name: 'Lilies', gate: 'nook' },
  { id: 'plant', role: 'tile', name: 'Plant', gate: 'nook' },
  { id: 'treeR', role: 'tile', name: 'Tree', gate: 'nook' },
  { id: 'tallolive', role: 'tile', name: 'Olive', gate: 'nook' },
  { id: 'cypress', role: 'tile', name: 'Cypress', gate: 'nook' },
  { id: 'palm', role: 'tile', name: 'Palm', gate: 'nook' },
  { id: 'rose', role: 'tile', name: 'Roses', gate: 'nook' },
  { id: 'sunflowers', role: 'tile', name: 'Sunflowers', gate: 'nook' },
  { id: 'bench', role: 'tile', name: 'Bench', gate: 'nook' },
  { id: 'kneeler', role: 'tile', name: 'Kneeler', gate: 'nook' },
  { id: 'pillar', role: 'tile', name: 'Pillar', gate: 'nook' },
  { id: 'hay', role: 'tile', name: 'Hay', gate: 'nook' },
  { id: 'firepit', role: 'tile', name: 'Fire pit', gate: 'nook' },
  { id: 'dove', role: 'tile', name: 'Dove', gate: 'nook' },
  { id: 'fountain', role: 'tile', name: 'Fountain', gate: 7 },
  { id: 'bluerug', role: 'flat', name: 'Blue rug', gate: 'nook' },
  { id: 'starrug', role: 'flat', name: 'Star rug', gate: 'nook' },
  { id: 'reedmat', role: 'flat', name: 'Reed mat', gate: 'nook' },
  { id: 'mossbed', role: 'flat', name: 'Moss bed', gate: 'nook' },
  { id: 'flagstones', role: 'flat', name: 'Flagstones', gate: 'nook' },
  { id: 'lights', role: 'sky', name: 'Lights', gate: 'nook' },
  { id: 'prayerweb', role: 'sky', name: 'Prayer web', gate: 'nook' },
  { id: 'fireflies', role: 'sky', name: 'Fireflies', gate: 'nook' },
  { id: 'snowfall', role: 'sky', name: 'Snowfall', gate: 'nook' },
  { id: 'mist', role: 'sky', name: 'Mist', gate: 'nook' },
  { id: 'petals', role: 'sky', name: 'Petals', gate: 'nook' },
  { id: 'driedgarland', role: 'sky', name: 'Garland', gate: 'nook' },
  { id: 'flagbunting', role: 'sky', name: 'Bunting', gate: 'nook' },
  { id: 'shooting', role: 'sky', name: 'Shooting stars', gate: 'nook' },
];
export const ITEM: Record<string, IslandItem> = Object.fromEntries(ITEMS.map(it => [it.id, it]));

export type Ground = 'grass' | 'snow' | 'sand';
export type Sky = {
  id: string;
  name: string;
  sky: string;
  sea: string;
  ground: Ground;
  moon?: boolean;
  stars?: boolean;
  rain?: boolean;
  /** The color of the northern lights, when the scene has them. */
  aurora?: string;
};
const SEA = '#1b2c45';
/** One sky for each nook scene the island knows. The first eight are the design's; the rest fill in the other nook scenes. */
export const SKIES: Sky[] = [
  { id: 'night', name: 'Night', sky: '#141b2e', sea: SEA, ground: 'grass', moon: true, stars: true },
  { id: 'chapel', name: 'Chapel', sky: '#1a1830', sea: SEA, ground: 'grass', moon: true, stars: true },
  { id: 'grove', name: 'Grove', sky: '#15231f', sea: '#1c3338', ground: 'grass', moon: true, stars: true },
  { id: 'desert', name: 'Desert', sky: '#2b2140', sea: '#2a3050', ground: 'sand', moon: true, stars: true },
  { id: 'meadow', name: 'Meadow', sky: '#12272a', sea: '#1c3a44', ground: 'grass', stars: true },
  { id: 'aurora', name: 'Aurora', sky: '#0f1a2a', sea: SEA, ground: 'grass', stars: true, aurora: '#5fd3a8' },
  { id: 'advent', name: 'Advent', sky: '#161a33', sea: SEA, ground: 'snow', moon: true, stars: true },
  { id: 'easter', name: 'Easter dawn', sky: '#3a2c48', sea: '#3c3a60', ground: 'grass', stars: true },
  { id: 'harvest', name: 'Harvest', sky: '#1d1633', sea: '#26244a', ground: 'grass', moon: true, stars: true },
  { id: 'alpine', name: 'Alpine', sky: '#1b2a3d', sea: '#1d3346', ground: 'snow', stars: true },
  { id: 'cabin', name: 'Cabin', sky: '#1a2233', sea: '#1c2d40', ground: 'snow', moon: true, stars: true },
  { id: 'northernlights', name: 'Northern lights', sky: '#111a30', sea: SEA, ground: 'snow', stars: true, aurora: '#9c84e8' },
  { id: 'galilee', name: 'Galilee', sky: '#2a2d4f', sea: '#24406a', ground: 'grass', moon: true, stars: true },
  { id: 'heaven', name: 'Heaven', sky: '#3b3a5c', sea: '#4a5a86', ground: 'grass', stars: true },
  { id: 'rainy', name: 'Rainy', sky: '#1e2633', sea: '#22303f', ground: 'grass', rain: true },
];
export const skyFor = (id: string): Sky => SKIES.find(s => s.id === id) ?? SKIES[0];

export type Spot = { r: number; c: number };
export type Island = {
  scene: string;
  /** Standing and flat pieces, by tile ("row,column"). */
  tiles: Record<string, string>;
  /** Keepsakes on pedestals, by tile. Each keepsake stands in one place only. */
  trinkets: Record<string, string>;
  /** Sky pieces that are switched on. */
  sky: string[];
  pet: Spot;
};

export const tileKey = (r: number, c: number) => `${r},${c}`;
export const spotOf = (key: string): Spot => {
  const [r, c] = key.split(',').map(Number);
  return { r, c };
};
const inside = (n: number, r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n;

/** The middle of a tile's top face, in the scene's 360 x 300 box. */
export function pos(n: number, r: number, c: number): { x: number; y: number } {
  return { x: VIEW_W / 2 + ((c - r) * TILE_W) / 2, y: VIEW_H / 2 - ((n - 1) * TILE_H) / 2 + ((c + r) * TILE_H) / 2 };
}

/** The tile under a point of the scene, or null when the point is off the island. */
export function tileAt(n: number, x: number, y: number): Spot | null {
  const u = (x - VIEW_W / 2) / (TILE_W / 2);
  const v = (y - (VIEW_H / 2 - ((n - 1) * TILE_H) / 2)) / (TILE_H / 2);
  // "+ 0" turns a rounded -0 into 0.
  const c = Math.round((u + v) / 2) + 0;
  const r = Math.round((v - u) / 2) + 0;
  return inside(n, r, c) ? { r, c } : null;
}

/** True when something stands on the tile, so the companion can't. */
export function blocked(island: Island, r: number, c: number): boolean {
  const k = tileKey(r, c);
  const it = island.tiles[k];
  return !!island.trinkets[k] || (!!it && ITEM[it]?.role === 'tile');
}

const STEPS: [number, number][] = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];
/** The tiles the companion could step to from where it stands. */
export function petMoves(island: Island, n: number): Spot[] {
  return STEPS.map(([a, b]) => ({ r: island.pet.r + a, c: island.pet.c + b })).filter(s => inside(n, s.r, s.c) && !blocked(island, s.r, s.c));
}

/** One step of the companion's wander. `roll` is a number from 0 up to 1. Returns null when it is boxed in. */
export function stepPet(island: Island, n: number, roll: number): { pet: Spot; left: boolean } | null {
  const moves = petMoves(island, n);
  if (!moves.length) return null;
  const to = moves[Math.min(moves.length - 1, Math.floor(roll * moves.length))];
  // On screen a step moves right when the column grows or the row shrinks.
  return { pet: to, left: to.c - island.pet.c - (to.r - island.pet.r) < 0 };
}

/** Puts the companion on a free tile inside the island: where it is if that works, or the nearest one that does. */
export function settlePet(island: Island, n: number): Island {
  const { r, c } = island.pet;
  if (inside(n, r, c) && !blocked(island, r, c)) return island;
  let best: Spot | null = null;
  let bestD = Infinity;
  for (let rr = 0; rr < n; rr++) {
    for (let cc = 0; cc < n; cc++) {
      const d = Math.abs(rr - r) + Math.abs(cc - c);
      if (d < bestD && !blocked(island, rr, cc)) {
        best = { r: rr, c: cc };
        bestD = d;
      }
    }
  }
  return best ? { ...island, pet: best } : island;
}

/** What is in the hand: a piece's id, a keepsake as "t:<id>", or 'erase'. */
export type Tool = string;
export const trinketTool = (id: string): Tool => `t:${id}`;
export type PlaceResult = { island: Island; result: 'placed' | 'removed' | 'empty' | 'petInTheWay' };

/** Uses the tool on a tile. Standing pieces nudge the companion aside; if it has nowhere to go, nothing changes. */
export function applyTool(island: Island, n: number, tool: Tool, r: number, c: number): PlaceResult {
  const k = tileKey(r, c);
  const tiles = { ...island.tiles };
  const trinkets = { ...island.trinkets };
  if (tool === 'erase') {
    if (!tiles[k] && !trinkets[k]) return { island, result: 'empty' };
    delete tiles[k];
    delete trinkets[k];
    return { island: { ...island, tiles, trinkets }, result: 'removed' };
  }
  const isTrinket = tool.startsWith('t:');
  if (!isTrinket && !ITEM[tool]) return { island, result: 'empty' };
  if (isTrinket) {
    const id = tool.slice(2);
    for (const kk of Object.keys(trinkets)) if (trinkets[kk] === id) delete trinkets[kk];
    delete tiles[k];
    trinkets[k] = id;
  } else {
    delete trinkets[k];
    tiles[k] = tool;
  }
  let next: Island = { ...island, tiles, trinkets };
  const stands = isTrinket || ITEM[tool].role === 'tile';
  if (stands && island.pet.r === r && island.pet.c === c) {
    const moves = petMoves(next, n);
    if (!moves.length) return { island, result: 'petInTheWay' };
    next = { ...next, pet: moves[0] };
  }
  return { island: next, result: 'placed' };
}

export function toggleSky(island: Island, id: string): Island {
  const on = island.sky.includes(id);
  return { ...island, sky: on ? island.sky.filter(s => s !== id) : [...island.sky, id] };
}

export type Standing = { key: string; r: number; c: number; item?: string; trinket?: string };
/** Everything standing on the island that fits its size, back to front. `has` leaves out pieces the person no longer has. */
export function standing(island: Island, n: number, has: (id: string) => boolean, hasTrinket: (id: string) => boolean): Standing[] {
  const out: Standing[] = [];
  for (let d = 0; d <= 2 * (n - 1); d++) {
    for (let r = 0; r < n; r++) {
      const c = d - r;
      if (c < 0 || c >= n) continue;
      const key = tileKey(r, c);
      const it = island.tiles[key];
      const tr = island.trinkets[key];
      if (tr && hasTrinket(tr)) out.push({ key, r, c, trinket: tr });
      else if (it && ITEM[it]?.role === 'tile' && has(it)) out.push({ key, r, c, item: it });
    }
  }
  return out;
}

/** The flat pieces lying on the grass, for the size of the island. */
export function flats(island: Island, n: number, has: (id: string) => boolean): Standing[] {
  return Object.entries(island.tiles)
    .map(([key, item]) => ({ key, ...spotOf(key), item }))
    .filter(f => inside(n, f.r, f.c) && ITEM[f.item]?.role === 'flat' && has(f.item));
}

/** The design's starting island, with only the pieces this person has. */
export function startIsland(has: (id: string) => boolean, hasTrinket: (id: string) => boolean, scene = 'night'): Island {
  const tiles: Record<string, string> = {
    '0,0': 'treeR',
    '0,1': 'tallolive',
    '0,4': 'chapel',
    '1,1': 'candles',
    '1,3': 'cross',
    '2,1': 'flagstones',
    '2,3': 'bluerug',
    '3,0': 'lily',
    '4,4': 'lantern',
    '3,4': 'bench',
    '4,0': 'firepit',
  };
  const trinkets: Record<string, string> = { '1,4': 'firstLightCandle', '4,2': 'shepherdLambPlush' };
  for (const k of Object.keys(tiles)) if (!has(tiles[k])) delete tiles[k];
  for (const k of Object.keys(trinkets)) if (!hasTrinket(trinkets[k])) delete trinkets[k];
  return { scene: SKIES.some(s => s.id === scene) ? scene : 'night', tiles, trinkets, sky: has('lights') ? ['lights'] : [], pet: { r: 2, c: 2 } };
}

/** Reads a saved island, dropping anything that isn't in the right shape. Returns null when there is nothing to keep. */
export function readIsland(raw: unknown): Island | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const good = (k: string) => /^\d,\d$/.test(k) && inside(MAX_SIZE, ...(k.split(',').map(Number) as [number, number]));
  const pick = (v: unknown, ok: (id: string) => boolean) => {
    const out: Record<string, string> = {};
    if (v && typeof v === 'object') {
      for (const [k, id] of Object.entries(v as Record<string, unknown>)) if (good(k) && typeof id === 'string' && ok(id)) out[k] = id;
    }
    return out;
  };
  const tiles = pick(o.tiles, id => !!ITEM[id] && ITEM[id].role !== 'sky');
  const trinkets = pick(o.trinkets, id => id.length > 0 && id.length < 64);
  for (const k of Object.keys(trinkets)) delete tiles[k];
  const sky = Array.isArray(o.sky) ? [...new Set(o.sky.filter((s): s is string => typeof s === 'string' && ITEM[s]?.role === 'sky'))] : [];
  const p = o.pet as Partial<Spot> | undefined;
  const pet = p && Number.isInteger(p.r) && Number.isInteger(p.c) && inside(MAX_SIZE, p.r as number, p.c as number) ? { r: p.r as number, c: p.c as number } : { r: 2, c: 2 };
  const scene = typeof o.scene === 'string' && SKIES.some(s => s.id === o.scene) ? o.scene : 'night';
  return { scene, tiles, trinkets, sky, pet };
}
