// The nook as a little box you look into. Where its floor and walls are, where the light hangs, and the shadow each
// thing throws are all worked out here, from one point you look from and one light, so that they agree with each other.
// Plain numbers in the nook's own 342x440 units: no React, no drawing (that is NookBox.tsx), and nothing that is saved.

import { ITEM_META, isRug, placementForItem, type ItemPlacement, type Lighting, type NookState, type SceneId } from './nookData';

/** Where you look from. Every line that runs away from you points here. */
export const EYE = { x: 171, y: 204 };
/** The one light: up under the top of the arch, a little to the left, and a little behind what stands in the box. So shadows fall towards you, and outwards. */
export const LIGHT = { x: 140, y: -30 };
/** How wide each side wall looks from the front. */
export const DEEP = 20;
type Far = { scale: number; y: number };
/**
 * The scene is the far end of the box, so it is drawn a little smaller and higher up. That brings the ground up to where
 * things stand: side pieces stand at 350, and the ground of most scenes began at 368, so they stood in the sky.
 */
const FAR: Far = { scale: 0.91, y: -12 };
/** With a star in a top corner: smaller still, or the star would be behind the ceiling. */
const FAR_STAR: Far = { scale: 0.8, y: 27 };
/** Where a scene is drawn. */
export const farOf = (floor: Floor) => {
  const { scale, y } = floor.far ?? FAR;
  return { scale, x: +(EYE.x * (1 - scale)).toFixed(2), y };
};

/** What can be seen of the nook, in its own units: an arch on the Me tab, the whole screen while decorating. `round`: the corners at the top. */
export type Opening = { x: number; y: number; w: number; h: number; round: number };
export const WHOLE: Opening = { x: 0, y: 0, w: 342, h: 440, round: 28 };

/**
 * The size of a picture of all that is seen, painted at half size. On a phone a drawing is a whole number of points wide and
 * high, and what is over is cut off: so it goes up to the next whole one, and as much more of the nook is in it.
 */
export function halfSize(o: Opening, px: number) {
  const width = Math.ceil((o.w * px) / 2 - 0.01);
  const height = Math.ceil((o.h * px) / 2 - 0.01);
  return { width, height, viewBox: `${o.x} ${o.y} ${(width * 2) / px} ${(height * 2) / px}` };
}

/** How much smaller the far end of the box is than its front. */
export const farEnd = (o: Opening) => 1 - DEEP / (o.w / 2);
/** Where the ceiling meets the far end. What is higher up in the scene is behind it, and isn't painted. */
export const ceilingOf = (o: Opening) => EYE.y + (o.y - EYE.y) * farEnd(o);

/* ------------------------------ the floors ------------------------------ */

/** What lies on the floor: lines that all run to one point (boards, slabs), the soft swells of ground, closer together further away, or nothing, where the scene has such lines of its own. */
export type FloorKind = 'boards' | 'slabs' | 'ground' | 'sand' | 'own';
export type Floor = {
  kind: FloorKind;
  /** Where the floor meets the walls, down the picture. Side pieces stand at 350. */
  back: number;
  /** The colour of the scene's ground, for what lies under the foot of its drawing. */
  ground: string;
  far?: Far;
  /** There is a wall at the far end, for what hangs to throw its shade on. The others are open to the sky. */
  wall?: true;
  /** Scenes without a floor of their own get this one laid from `back` on. */
  laid?: true;
  /** The colour of the light on it. */
  light: string;
  /** What shade looks like here: near black at night, blue on snow. */
  shade: string;
  /** How dark a shadow is. Less where the scene is bright. */
  dark: number;
};

const night = { light: '#FFE2A8', shade: '#05040C', dark: 0.5 };
const day = { light: '#FFF6DA', dark: 0.3 };
const FLOORS: Record<string, Floor> = {
  night: { ...night, kind: 'ground', back: 322, ground: '#202C54', light: '#C9D6FF' },
  chapel: { ...night, kind: 'slabs', wall: true, back: 322, ground: '#3A2C20' },
  grove: { ...night, kind: 'ground', back: 322, ground: '#2B4234' },
  desert: { ...night, kind: 'sand', far: FAR_STAR, back: 316, ground: '#5E3E4A' },
  meadow: { ...night, kind: 'ground', back: 318, ground: '#173A2E' },
  aurora: { ...night, kind: 'ground', back: 318, ground: '#1B3048', laid: true, light: '#A8F0D4' },
  advent: { ...night, kind: 'boards', wall: true, back: 316, ground: '#24180F' },
  easter: { ...night, kind: 'ground', back: 318, ground: '#3A2E48', light: '#FFE7B0' },
  harvest: { ...night, kind: 'ground', back: 314, ground: '#22162F', light: '#FFE0A0' },
  autumn: { ...day, kind: 'ground', back: 308, ground: '#8E4A26', shade: '#2C0F05', dark: 0.36 },
  rainy: { ...night, kind: 'boards', wall: true, back: 291, ground: '#5A3E2A' },
  shepherds: { ...night, kind: 'ground', far: FAR_STAR, back: 316, ground: '#26483A' },
  cabin: { ...night, kind: 'boards', wall: true, back: 291, ground: '#4A3220' },
  northernlights: { ...day, kind: 'sand', back: 308, ground: '#EEF3FA', light: '#FFFFFF', shade: '#141E3A', dark: 0.34 },
  alpine: { ...day, kind: 'sand', back: 308, ground: '#F7FAFF', light: '#FFFFFF', shade: '#1D3050' },
  cathedral: { ...night, kind: 'own', wall: true, back: 291, ground: '#3A322C' },
  lilymeadow: { ...day, kind: 'ground', back: 304, ground: '#7FB560', shade: '#0F2612' },
  jordan: { ...day, kind: 'sand', back: 304, ground: '#C9B88A', shade: '#2A200E' },
  blossom: { ...day, kind: 'ground', back: 304, ground: '#8FC08A', shade: '#143022' },
  galilee: { ...day, kind: 'sand', back: 304, ground: '#D9C29A', shade: '#33230F' },
  lighthouse: { ...night, kind: 'ground', back: 304, ground: '#3A3A44' },
  oasis: { ...day, kind: 'sand', back: 308, ground: '#D9A06A', shade: '#321809' },
  rooftop: { ...night, kind: 'own', back: 280, ground: '#6A5A6A' },
  heaven: { ...day, kind: 'sand', back: 322, ground: '#FFFFFF', shade: '#33240B', dark: 0.34 },
};
export const floorOf = (scene: SceneId): Floor => FLOORS[scene] ?? FLOORS.grove;

/** Where a point `away` from the front of the floor (0 at the picture's foot) is down the picture. Equal steps get closer together. */
export const rowAt = (away: number, front = 440) => EYE.y + (front - EYE.y) / (1 + away);

/** How strong the pools of light under what burns are: a candle does little by day. */
export const LAMPS: Record<Lighting, number> = { morning: 0.5, afternoon: 0.45, sunset: 0.8, night: 1 };

/* ------------------------------ the shadows ------------------------------ */

/** One soft oval of shade: its middle, its two half-widths, how far it is turned, and how dark it is (1: as dark as the floor's own). */
export type Shade = { x: number; y: number; rx: number; ry: number; turn: number; o: number };

/** Where a standing thing touches the ground: left, right and foot, in hundredths of its grab box. */
const FEET: Record<string, [number, number, number]> = {
  candles: [24, 76, 94], lily: [27, 73, 90], hay: [2, 98, 95],
  treeL: [43, 55, 99], lantern: [9, 22, 97], censer: [11, 89, 100], jackolantern: [6, 92, 89], pilgrimlantern: [0, 38, 100],
  treeR: [45, 57, 99], bench: [8, 92, 91], plant: [28, 76, 98], scripture: [14, 78, 100], wheat: [15, 76, 99],
  kneeler: [5, 95, 92], pillowpile: [4, 96, 88], mossbed: [5, 95, 98], bookpile: [3, 97, 93], candletable: [6, 94, 91], firepit: [6, 94, 90],
  tallolive: [17, 75, 100], floorlamp: [19, 81, 96], clock: [8, 92, 94], pillar: [4, 96, 96], birdcage: [15, 60, 96], cypress: [36, 62, 96],
  rocker: [6, 88, 97], bookcase: [6, 94, 94], palm: [31, 64, 100], ladder: [3, 97, 96], candelabra: [28, 70, 91], sunflowers: [21, 69, 100],
  chair: [7, 93, 98], easel: [14, 86, 98],
};
/** The collection's own drawings already have the dark line right under them. */
const GROUNDED = new Set(['kneeler', 'pillowpile', 'mossbed', 'bookpile', 'candletable', 'firepit', 'floorlamp', 'clock', 'pillar', 'birdcage', 'cypress', 'rocker', 'bookcase', 'ladder', 'candelabra', 'chair', 'easel']);

/** What lies on the floor, for others to stand and lie on. */
const lies = (id: string) => isRug(id) || id === 'cushion' || id === 'wreath';

/** What a thing on the wall looks like from the front, and how much of its box that fills, where it isn't all of it: left, top, right, bottom in hundredths. */
const FLAT_ON: Record<string, { shape: 'cross' | 'oval' | 'ring' | 'block' | 'arch'; fills?: [number, number, number, number] }> = {
  cross: { shape: 'cross' }, rose: { shape: 'oval', fills: [4, 4, 96, 96] }, moonwindow: { shape: 'oval' }, wallclock: { shape: 'oval' }, mirror: { shape: 'oval', fills: [0, 8, 100, 100] },
  autumnwreath: { shape: 'ring' }, lancet: { shape: 'arch', fills: [3, 0, 97, 100] }, tapestry: { shape: 'block', fills: [13, 8, 87, 90] }, sampler: { shape: 'block' }, landscape: { shape: 'block' },
  banner: { shape: 'block', fills: [13, 4, 92, 88] }, map: { shape: 'block', fills: [5, 10, 95, 97] }, quilt: { shape: 'block', fills: [3, 4, 97, 98] }, noteboard: { shape: 'block' },
};
/** What hangs in the air, and how much of its box it fills: left, top, right, bottom in hundredths. */
const IN_THE_AIR: Record<string, [number, number, number, number]> = {
  lamp: [19, 20, 91, 66], mobile: [6, 20, 94, 93], chimes: [6, 4, 94, 93], dove: [11, 60, 89, 94], lanterntrio: [0, 20, 100, 100],
  macrame: [10, 20, 90, 100], chandelier: [0, 20, 100, 76], plantshelf: [0, 20, 100, 70],
};
/** What burns, where its flame is in its box, in hundredths, and how far it reaches. It lays a warm pool on the floor. */
const BURNS: Record<string, { at: [number, number]; r: number }> = {
  candles: { at: [50, 20], r: 46 }, lantern: { at: [55, 18], r: 78 }, pilgrimlantern: { at: [62, 45], r: 62 }, jackolantern: { at: [50, 50], r: 56 },
  lamp: { at: [85, 25], r: 70 }, candletable: { at: [50, 12], r: 84 }, firepit: { at: [50, 40], r: 104 }, floorlamp: { at: [50, 15], r: 84 },
  candelabra: { at: [50, 6], r: 92 }, chandelier: { at: [50, 40], r: 110 }, lanterntrio: { at: [50, 60], r: 90 }, scripture: { at: [50, 20], r: 40 },
};

export type Cast =
  | ({ kind: 'soft' } & Shade)
  | { kind: 'warm'; x: number; y: number; rx: number; ry: number; o: number }
  | { kind: 'oval' | 'ring' | 'block' | 'cross' | 'arch'; x: number; y: number; w: number; h: number; o: number };

const round = (v: number) => Math.round(v * 10) / 10;

/**
 * The shade of something standing on the floor, `tall` high, its foot from `x0` to `x1` at `y`: a long soft one that falls away from the
 * light, and a small dark one right under it, which is what makes it stand there.
 */
export function standing(x0: number, x1: number, y: number, tall: number, grounded = false): Cast[] {
  const cx = (x0 + x1) / 2;
  const wide = x1 - x0;
  // the light is high up, so what is taller throws its shadow further, but never right across the room
  const far = Math.min(0.5, tall / Math.max(60, y - LIGHT.y - tall));
  const dx = (cx - LIGHT.x) * far;
  const dy = 36 * far + 1.5;
  const long = Math.hypot(dx, dy);
  const turn = (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI * (dx < 0 ? -1 : 1);
  return [
    { kind: 'soft', x: round(cx + dx / 2), y: round(y + dy / 2), rx: round(long / 2 + wide * 0.62 + 4), ry: round(4 + wide * 0.13 + dy * 0.3), turn: round(turn), o: 0.7 },
    { kind: 'soft', x: round(cx), y: round(y - 0.6), rx: round(wide * 0.58 + 3), ry: round(2.4 + wide * 0.07), turn: 0, o: grounded ? 0.5 : 1 },
  ];
}

/** Every shade a placed piece throws, and the light it gives, from where it is and what it is. */
export function castOf(id: string, at: ItemPlacement, floor: Floor): Cast[] {
  const { hit } = ITEM_META[id];
  const w = hit.w * at.scale;
  const h = hit.h * at.scale;
  const X = (share: number) => at.x + (w * share) / 100;
  const Y = (share: number) => at.y + (h * share) / 100;
  const cx = at.x + w / 2;
  const out: Cast[] = [];
  const burns = BURNS[id];
  if (burns) {
    const fx = X(burns.at[0]);
    const fy = Math.min(432, Math.max(floor.back + 12, Y(FEET[id]?.[2] ?? 100) + (FEET[id] ? 3 : 190)));
    out.push({ kind: 'warm', x: round(fx), y: round(fy), rx: round(burns.r), ry: round(burns.r * 0.34), o: 1 });
  }
  // what is up in the air where there is no wall throws no shade: there is only the sky behind it
  const sky = !floor.wall;
  const feet = FEET[id];
  if (feet) {
    const y = Y(feet[2]);
    if (y >= floor.back - 8) return [...out, ...standing(X(feet[0]), X(feet[1]), y, y - at.y, GROUNDED.has(id))];
    // put up on the wall, as free placing allows: then it throws its shade on the wall
    if (!sky) out.push({ kind: 'soft', x: round(cx + 3), y: round(at.y + h / 2 + 8), rx: round(w * 0.56), ry: round(h * 0.54), turn: 0, o: 0.55 });
    return out;
  }
  if (lies(id)) {
    if (sky && at.y + h / 2 < floor.back - 8) return out;
    const thick = id === 'cushion' ? 5 : 3;
    const box = id === 'reedmat' ? 'soft' : id === 'cushion' ? 'block' : id === 'flagstones' ? 'soft' : 'oval';
    if (box !== 'soft') out.push({ kind: box, x: round(cx + 0.8), y: round(at.y + h / 2 + thick), w: round(w * (id === 'cushion' ? 0.97 : 0.965)), h: round(h * (isRug(id) ? 0.92 : 0.84)), o: 0.7 });
    out.push({ kind: 'soft', x: round(cx + 2), y: round(at.y + h * 0.56 + thick), rx: round(w * 0.58), ry: round(h * 0.66), turn: 0, o: 0.5 });
    return out;
  }
  const air = IN_THE_AIR[id];
  if (air) {
    if (!sky) out.push({ kind: 'soft', x: round((X(air[0]) + X(air[2])) / 2 + 5), y: round((Y(air[1]) + Y(air[3])) / 2 + 16), rx: round((w * (air[2] - air[0])) / 170), ry: round((h * (air[3] - air[1])) / 190 + 3), turn: 0, o: 0.42 });
    return out;
  }
  const flat = FLAT_ON[id];
  if (flat && !sky) {
    const { shape: kind, fills: [l, t, r, b] = [0, 0, 100, 100] } = flat;
    const mid = { x: X((l + r) / 2), y: Y((t + b) / 2) };
    const size = { w: (w * (r - l)) / 100, h: (h * (b - t)) / 100 };
    const dx = (mid.x - LIGHT.x) * 0.03 + 2;
    out.push({ kind, x: round(mid.x + dx * 1.9), y: round(mid.y + 8.5), w: round(size.w * 1.02), h: round(size.h), o: 0.24 });
    out.push({ kind, x: round(mid.x + dx), y: round(mid.y + 4.5), w: round(size.w * 0.98), h: round(size.h * 0.98), o: 0.42 });
  }
  return out;
}

/** The pal lies on the rug with its feet at 342. `size` is the box it lives in, in the nook's units; lying down, all pals are about as wide. */
export function palCast(size: number, floor: Floor): Cast[] {
  const k = (size * 1.1) / 182;
  const feet = 348 - size * 0.035;
  const [long, under] = standing(EYE.x - 60 * k, EYE.x + 66 * k, feet, 58);
  return [
    // a white lamb in the snow, or on a cloud: a little shade behind it, so it stands out
    ...(floor.dark < 0.4 ? [{ kind: 'soft', x: EYE.x + 4, y: round(feet - 30 * k), rx: round(92 * k), ry: round(50 * k), turn: 0, o: 0.3 } as const] : []),
    { ...long, o: 0.5 } as Cast,
    { ...under, o: 0.85 } as Cast,
  ];
}

/**
 * The shadows of a whole nook, in as few pictures as they fit in. `placed`: its pieces, back to front.
 *   under   falls on the floor and the walls: painted into the picture of the box itself, so it costs nothing more
 *   onRug   falls on what lies there, so it is a picture of its own that comes right after `lastRug`
 * Where pieces can be moved (`apart`) each of them has its own shadow along instead, and only the pal's is here.
 */
export function shadowsOf(n: NookState, placed: readonly string[], floor: Floor, pal: number, apart: boolean): { under: Cast[]; onRug: Cast[]; lastRug?: string } {
  const last = placed.reduce((at, id, i) => (lies(id) ? i : at), -1);
  const rugs = placed.slice(0, last + 1).filter(lies).map(id => {
    const at = placementForItem(n, id);
    const { hit } = ITEM_META[id];
    return { x: at.x + (hit.w * at.scale) / 2, y: at.y + (hit.h * at.scale) / 2, rx: (hit.w * at.scale) / 2, ry: (hit.h * at.scale) / 2 };
  });
  const under: Cast[] = [];
  const onRug: Cast[] = [];
  if (!apart) placed.forEach((id, i) => {
    const casts = castOf(id, placementForItem(n, id), floor);
    const reaches = i > last && casts.some(c => c.y > floor.back - 8 && rugs.some(r => ((c.x - r.x) / r.rx) ** 2 + ((c.y - r.y) / r.ry) ** 2 < 1));
    (reaches ? onRug : under).push(...casts);
  });
  (last < 0 && !apart ? under : onRug).push(...palCast(pal, floor));
  return { under, onRug, lastRug: placed[last] };
}

/** The room a piece's shadows take. */
export function castBounds(casts: readonly Cast[]): { x: number; y: number; w: number; h: number } {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of casts) {
    let rx: number, ry: number;
    if (c.kind === 'soft') {
      const a = (c.turn * Math.PI) / 180;
      rx = Math.hypot(c.rx * Math.cos(a), c.ry * Math.sin(a));
      ry = Math.hypot(c.rx * Math.sin(a), c.ry * Math.cos(a));
    } else if (c.kind === 'warm') [rx, ry] = [c.rx, c.ry];
    else [rx, ry] = [c.w / 2, c.h / 2];
    x0 = Math.min(x0, c.x - rx);
    y0 = Math.min(y0, c.y - ry);
    x1 = Math.max(x1, c.x + rx);
    y1 = Math.max(y1, c.y + ry);
  }
  [x0, y0] = [Math.floor(x0) - 1, Math.floor(y0) - 1];
  return { x: x0, y: y0, w: Math.ceil(x1) + 1 - x0, h: Math.ceil(y1) + 1 - y0 };
}
