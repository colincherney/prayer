// Crossroads: where the road runs. Nothing is drawn here.
// The land is one picture, 640 by 580, seen from a little way up. The road starts at a house at the bottom left, comes
// to three crossroads and ends at the top, where the book lies open. At each crossroads two or three ways go off: to
// the left, straight on, or to the right. Each of them, if it is taken, winds its own way to the next crossroads, so
// the whole road, seen at the end, has the shape of what was chosen. Farther off (higher up) everything is smaller.
// Plain TypeScript with no React: the tests run it as it is.

import { stream } from '../day';

export type Pt = { x: number; y: number };
export const LAND_W = 640;
export const LAND_H = 580;
/** How many crossroads a story has. */
export const FORKS = 3;
/** From the picture (or from the words) down to the first of the big signs below it. */
export const POST_TOP = 16;

/** Which way a road goes off, as you stand at the crossroads and look up the page. */
export type Turn = 'left' | 'on' | 'right';
/** The ways at a crossroads with so many of them, in the order of the signs. */
export const turnsFor = (ways: number): readonly Turn[] => (ways >= 3 ? ['left', 'on', 'right'] : ways === 2 ? ['left', 'right'] : ['on']);

/** How big a thing that stands at this height in the picture is drawn. 1 at the front. */
export function near(y: number): number {
  'worklet';
  const t = (y - 130) / 390;
  return 0.74 + 0.26 * (t < 0 ? 0 : t > 1 ? 1 : t);
}

/** The door of the house, the three crossroads, and the stone where the book lies. */
export const PLACES: readonly Pt[] = [
  { x: 88, y: 498 },
  { x: 424, y: 450 },
  { x: 204, y: 338 },
  { x: 440, y: 238 },
  { x: 252, y: 146 },
];

// The points each way goes through, between one place and the next. Every way comes up to the next place from below, so
// that the three ways on from there always open out in the same manner.
const FIRST: readonly Pt[] = [{ x: 102, y: 524 }, { x: 156, y: 540 }, { x: 236, y: 532 }, { x: 322, y: 526 }, { x: 396, y: 514 }, { x: 424, y: 482 }];
const WAYS: readonly Record<Turn, readonly Pt[]>[] = [
  {
    left: [{ x: 352, y: 430 }, { x: 276, y: 424 }, { x: 222, y: 402 }, { x: 204, y: 368 }],
    on: [{ x: 422, y: 408 }, { x: 392, y: 378 }, { x: 318, y: 378 }, { x: 242, y: 384 }, { x: 205, y: 364 }],
    right: [{ x: 496, y: 434 }, { x: 550, y: 402 }, { x: 530, y: 364 }, { x: 452, y: 350 }, { x: 350, y: 362 }, { x: 250, y: 384 }, { x: 206, y: 364 }],
  },
  {
    left: [{ x: 138, y: 324 }, { x: 90, y: 292 }, { x: 116, y: 256 }, { x: 196, y: 244 }, { x: 300, y: 260 }, { x: 396, y: 282 }, { x: 438, y: 263 }],
    on: [{ x: 207, y: 302 }, { x: 240, y: 274 }, { x: 320, y: 274 }, { x: 398, y: 283 }, { x: 438, y: 263 }],
    right: [{ x: 272, y: 322 }, { x: 348, y: 318 }, { x: 420, y: 298 }, { x: 440, y: 266 }],
  },
  {
    left: [{ x: 376, y: 222 }, { x: 310, y: 216 }, { x: 264, y: 198 }, { x: 252, y: 168 }],
    on: [{ x: 438, y: 206 }, { x: 408, y: 180 }, { x: 340, y: 180 }, { x: 280, y: 187 }, { x: 253, y: 168 }],
    right: [{ x: 504, y: 224 }, { x: 548, y: 198 }, { x: 524, y: 168 }, { x: 446, y: 162 }, { x: 352, y: 174 }, { x: 284, y: 188 }, { x: 253, y: 168 }],
  },
];

/** The points along a road are this far apart, so that a place on it can be looked up straight away. */
export const STEP = 4;

/** A smooth line through all the points (Catmull-Rom), as points `STEP` apart: x, y, x, y and so on. */
export function smooth(points: readonly Pt[]): number[] {
  const p = [points[0], ...points, points[points.length - 1]];
  const fine: Pt[] = [points[0]];
  for (let i = 1; i < p.length - 2; i++) {
    const [a, b, c, d] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const at = (t: number, k: 'x' | 'y') => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    for (let n = 1; n <= 24; n++) fine.push({ x: at(n / 24, 'x'), y: at(n / 24, 'y') });
  }
  const out = [fine[0].x, fine[0].y];
  let carried = 0;
  for (let i = 1; i < fine.length; i++) {
    const [a, b] = [fine[i - 1], fine[i]];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    for (let s = STEP - carried; s <= long; s += STEP) out.push(a.x + ((b.x - a.x) * s) / long, a.y + ((b.y - a.y) * s) / long);
    carried = (carried + long) % STEP;
  }
  // the very last point is where the next road begins
  const end = points[points.length - 1];
  if (Math.hypot(out[out.length - 2] - end.x, out[out.length - 1] - end.y) < STEP / 2) out.splice(-2, 2, end.x, end.y);
  else out.push(end.x, end.y);
  return out;
}

const round = (n: number): number => Math.round(n * 10) / 10;

/**
 * A road with a width: its middle, and its two edges, a little uneven as if drawn by hand. `worn` is the paler strip
 * down the middle where everybody walks.
 */
export type Path = { mid: number[]; left: number[]; right: number[]; worn: { left: number[]; right: number[] } };

/** Half as wide as a road is, at the front. */
export const HALF = 14.5;
function widen(mid: number[], seed: number): Path {
  const next = stream(seed);
  const [a, b, c, d] = [next() * 7, next() * 7, next() * 7, next() * 7];
  const left: number[] = [];
  const right: number[] = [];
  const worn: Path['worn'] = { left: [], right: [] };
  const n = mid.length / 2;
  for (let i = 0; i < n; i++) {
    const [p, q] = [Math.max(0, i - 1), Math.min(n - 1, i + 1)];
    const dx = mid[q * 2] - mid[p * 2];
    const dy = mid[q * 2 + 1] - mid[p * 2 + 1];
    const long = Math.hypot(dx, dy) || 1;
    const half = HALF * near(mid[i * 2 + 1]);
    const l = half * (1 + 0.09 * Math.sin(i * 0.41 + a) + 0.05 * Math.sin(i * 1.13 + b));
    const r = half * (1 + 0.09 * Math.sin(i * 0.37 + c) + 0.05 * Math.sin(i * 1.07 + d));
    // seen from a little way up, so a road is not as wide from top to bottom as it is from side to side
    left.push(round(mid[i * 2] + (dy / long) * l), round(mid[i * 2 + 1] - (dx / long) * l * 0.8));
    right.push(round(mid[i * 2] - (dy / long) * r), round(mid[i * 2 + 1] + (dx / long) * r * 0.8));
    const w = half * (0.5 + 0.1 * Math.sin(i * 0.29 + c));
    worn.left.push(round(mid[i * 2] + (dy / long) * w), round(mid[i * 2 + 1] - (dx / long) * w * 0.8));
    worn.right.push(round(mid[i * 2] - (dy / long) * w), round(mid[i * 2 + 1] + (dx / long) * w * 0.8));
  }
  return { mid, left, right, worn };
}

/** From the house to the first crossroads. */
export const FIRST_ROAD: Path = widen(smooth([PLACES[0], ...FIRST, PLACES[1]]), 5);

/** The way on from crossroads `fork` (0, 1 or 2) for each turn. */
export const ROADS_ON: readonly Record<Turn, Path>[] = WAYS.map((w, k) => {
  const road = (turn: Turn, seed: number) => widen(smooth([PLACES[k + 1], ...w[turn], PLACES[k + 2]]), seed);
  return { left: road('left', 11 + k), on: road('on', 23 + k), right: road('right', 37 + k) };
});

/** The box a road fits in, in the land's units, with room for its edge. */
export type Box = { x: number; y: number; w: number; h: number };
export function boxOf(...lists: readonly (readonly number[])[]): Box {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const list of lists) {
    for (let i = 0; i < list.length; i += 2) {
      x0 = Math.min(x0, list[i]);
      x1 = Math.max(x1, list[i]);
      y0 = Math.min(y0, list[i + 1]);
      y1 = Math.max(y1, list[i + 1]);
    }
  }
  const [x, y] = [Math.floor(x0) - 5, Math.floor(y0) - 5];
  return { x, y, w: Math.ceil(x1) + 5 - x, h: Math.ceil(y1) + 5 - y };
}

/* ------------------------------ walking it ------------------------------ */

/**
 * Where everybody is, as one number: 0 at the house, 1, 2 and 3 at the crossroads, 4 at the book, and anything between
 * while they walk. The road that grows, the signposts that come into sight and the eye that follows are all worked out
 * from it, so that nothing can get out of step.
 */
export const AT_BOOK = FORKS + 1;

/** 0 up to `from`, 1 after `to`, and evenly between. */
export function ramp(v: number, from: number, to: number): number {
  'worklet';
  return v <= from ? 0 : v >= to ? 1 : (v - from) / (to - from);
}

/** How long a way is, in the land's units. */
export const longOf = (way: Path): number => (way.mid.length / 2 - 1) * STEP;

export type Walk = {
  /** The middle of the whole road so far. */
  mid: number[];
  /** How far along it each place is where they stop: by the house, short of each crossroads, short of the book. */
  stops: number[];
  /** The stretches it is made of, and how far along it each of them begins. */
  legs: { mid: number[]; from: number }[];
};
/** How far short of a place they stop, so that they don't stand on what they came to see. At the front. */
const SHORT = 36;
/** The road as it has been chosen so far. A turn nobody knows of (-1) is walked as if the road just went on. */
export function walkFor(turns: readonly (Turn | null)[]): Walk {
  const mid = [...FIRST_ROAD.mid];
  const legs = [{ mid: FIRST_ROAD.mid, from: 0 }];
  const stops = [62];
  const arrive = (y: number, short: number) => stops.push((mid.length / 2 - 1) * STEP - short * near(y));
  arrive(PLACES[1].y, SHORT);
  turns.slice(0, FORKS).forEach((turn, k) => {
    const way = ROADS_ON[k][turn ?? 'on'].mid;
    legs.push({ mid: way, from: (mid.length / 2 - 1) * STEP });
    mid.push(...way.slice(2));
    arrive(PLACES[k + 2].y, k + 2 === AT_BOOK ? SHORT * 1.35 : SHORT);
  });
  return { mid, stops, legs };
}

/** How far along the road they are at `p`. */
export function farAt(stops: readonly number[], p: number): number {
  'worklet';
  const last = stops.length - 1;
  const k = p <= 0 ? 0 : p >= last ? last : Math.floor(p);
  return k === last ? stops[last] : stops[k] + (stops[k + 1] - stops[k]) * (p - k);
}

/** The point so far along a road. */
export function pointAt(mid: readonly number[], far: number): [number, number] {
  'worklet';
  const n = mid.length / 2;
  const at = far <= 0 ? 0 : far / STEP;
  const i = Math.min(n - 2, Math.floor(at));
  const t = Math.min(1, at - i);
  return [mid[i * 2] + (mid[i * 2 + 2] - mid[i * 2]) * t, mid[i * 2 + 1] + (mid[i * 2 + 3] - mid[i * 2 + 1]) * t];
}

/** Each pal sets off a little after the one before. */
export const LAG = 0.06;
/** Where the pal who is `place` in a line of `of` has got to, when the first one is at `p`'s beginning and the last at its end. */
export function ownPace(p: number, place: number, of: number): number {
  'worklet';
  const k = Math.floor(p);
  const all = 1 + LAG * (of - 1);
  const f = (p - k) * all - LAG * place;
  return k + (f <= 0 ? 0 : f >= 1 ? 1 : f);
}

/** Room for one pal among others. */
const ELBOWS = 41;
/** A row of pals, from the middle outward, so that whoever leads is in the middle. */
const row = (count: number, y: number, aside = 0): Pt[] =>
  Array.from({ length: count }, (_, i) => ({ x: ((i % 2 ? -1 : 1) * Math.ceil(i / 2) + (count % 2 ? 0 : 0.5) + aside) * ELBOWS, y }));

/** Where each of `n` pals stands when they have stopped, from the place where one pal would stand alone. */
export function crowd(n: number): Pt[] {
  if (n <= 1) return [{ x: 0, y: 0 }];
  if (n <= 4) return row(n, 0).map((p, i) => ({ ...p, y: i % 2 ? 5 : 0 }));
  const back = Math.floor(n / 2);
  const front = n - back;
  // two rows, and nobody right in front of anybody else
  const aside = back === front ? 0.25 : 0;
  return [...row(back, -17, -aside), ...row(front, 9, aside)];
}

/* ------------------------------ looking at it ------------------------------ */

/** What is in the middle of the picture at each place. */
const FOCUS: readonly Pt[] = [{ x: 236, y: 480 }, PLACES[1], PLACES[2], PLACES[3], { x: 252, y: 160 }];
const ZOOM = 1.12;
/** How far down the picture a crossroads is (of what can be seen of it), and in the low one of a room. */
export const LEVEL = 0.54;
export const LEVEL_LOW = 0.36;
/** In a low picture the eye steps back this much at the end of the road: otherwise the book would be above the edge. */
export const BACK_AT_BOOK = 0.66;
/** Everything a little smaller on a small phone and in a low picture, and larger on a tablet. */
export const fitOf = (width: number, low = false): number => (low ? (width < 350 ? 0.86 : 0.92) : width < 350 ? 0.9 : 1) * Math.max(1, width / 440);
/** At the house the picture is this much of the land wide: as far as the first signpost. */
const DOORSTEP = 486;
/** From the book where the road ends down to the grass at the very front. */
const BOOK_TO_GRASS = LAND_H - 104;
/** How close the eye is at the house: near enough for the pal, unless a step back shows the book at the end of the road. */
export function atHome(w: number, h: number, top: number): number {
  const all = (h - top) / BOOK_TO_GRASS;
  return all >= w / LAND_W ? Math.min(all, w / DOORSTEP) : w / DOORSTEP;
}

/**
 * How the land lies behind its window of `w` by `h`: how far it is moved, and how large it is. `top` is what is hidden
 * under the phone's own bar, `level` is how far down the rest of it a crossroads is, `fit` makes everything larger on a
 * large screen, and `pal` is where the first pal is, so that it never walks out of the picture. `home` is how large it
 * is at the house, and `end` how much smaller than elsewhere at the book. With `whole` at 1 all of the land is seen.
 */
export function lookAt(p: number, whole: number, w: number, h: number, top: number, level: number, fit: number, palX: number, palY: number, home = w / DOORSTEP, end = 1): [number, number, number] {
  'worklet';
  const wide = w / LAND_W;
  const k = p <= 0 ? 0 : p >= AT_BOOK ? AT_BOOK - 1 : Math.floor(p);
  const f = (p < 0 ? 0 : p > AT_BOOK ? AT_BOOK : p) - k;
  const middle = top + (h - top) * level;
  const a = FOCUS[k];
  const b = FOCUS[k + 1];
  const za = k === 0 ? home : Math.max(wide, (ZOOM * fit) / near(a.y));
  const zb = Math.max(wide, ((ZOOM * fit) / near(b.y)) * (k + 1 === AT_BOOK ? end : 1));
  // a step back while they walk, and an eye on the one in front
  const away = Math.sin(Math.PI * f);
  const z = Math.max(wide, (za + (zb - za) * f) * (1 - 0.12 * away));
  let x = w / 2 - (a.x + (b.x - a.x) * f) * z;
  let y = middle - (a.y + (b.y - a.y) * f) * z;
  x += (w / 2 - (x + palX * z)) * 0.7 * away;
  y += (middle - (y + palY * z)) * 0.7 * away;
  // never past the edge of the land
  x = Math.min(0, Math.max(w - LAND_W * z, x));
  y = Math.min(0, Math.max(h - LAND_H * z, y));
  // (the window may still be taller than that while it draws back: the sky stays at the top of it)
  return [x + (0 - x) * whole, Math.min(0, y + (h - LAND_H * wide - y) * whole), z + (wide - z) * whole];
}

/**
 * The road as an SVG shape, as far as `part` of its length (0 to 1).
 * It is called on every frame while a road is growing, so it only puts numbers together.
 */
export function shapeOf(left: readonly number[], right: readonly number[], part: number): string {
  'worklet';
  const n = left.length / 2;
  const last = Math.min(n - 1, Math.floor(part * (n - 1)));
  if (last < 1) return 'M0 0';
  let d = `M${left[0]} ${left[1]}`;
  for (let i = 1; i <= last; i++) d += `L${left[i * 2]} ${left[i * 2 + 1]}`;
  for (let i = last; i >= 0; i--) d += `L${right[i * 2]} ${right[i * 2 + 1]}`;
  return `${d}Z`;
}

/** From one stitch of the trail to the next, in points of the road. */
export const STITCH = 4;
/** The trail of stitches that is left behind them: one short line after another, as many as have been walked. */
export function stitches(mid: readonly number[]): string[] {
  const out: string[] = [];
  const n = mid.length / 2;
  for (let i = 2; i + 2 < n; i += STITCH) out.push(`M${round(mid[i * 2])} ${round(mid[i * 2 + 1])}L${round(mid[i * 2 + 4])} ${round(mid[i * 2 + 5])}`);
  return out;
}
