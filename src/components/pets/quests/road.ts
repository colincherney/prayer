// The Quests page: where the road runs. Nothing is drawn here.
// The page is a column of places. In each of them the road comes in at the top on one side, crosses over in the open
// land above the board, and goes down past the board on the other side to the next place. It always crosses from one
// place to the next in the same spot and straight down, so the pieces fit, however tall each of them turns out to be.
// (After Crossroads, whose road is one picture: src/games/crossroads/road.ts.)
// Plain TypeScript with no React: the tests run it as it is.

import { stream } from '@/games/day';

export type Pt = { x: number; y: number };
export type Side = 'left' | 'right';
export const across = (side: Side): Side => (side === 'left' ? 'right' : 'left');

/** The road, and the boards beside it, are never spread wider than this. */
const COLUMN = 520;

/** Everything on the page that depends on how wide the phone is. */
export type Frame = {
  w: number;
  /** On a tablet the road keeps to the middle: how much land there is on each side of it. */
  aside: number;
  /** The middle of the road on each side. */
  rail: Record<Side, number>;
  /** Half as wide as the road is. */
  half: number;
  /** The open land above a board, where the road crosses over. */
  band: number;
  /** How wide a board is, and how far it stands from the edge of the page. */
  board: number;
  margin: number;
  /** How far past the board an arrow that is nailed to the post may stick out, toward the road. */
  reach: number;
  /** The pal's picture (its feet are on the road; the figure itself is about two thirds of it). */
  pal: number;
  /** How large the pictures at each place are drawn. */
  art: number;
};

export function frameFor(w: number): Frame {
  const small = w < 350;
  const aside = Math.max(0, Math.round((w - COLUMN) / 2));
  const column = w - aside * 2;
  // (the middle of the road from the edge of the page, a board from the other edge, and what has to stay free between them)
  const off = small ? 49 : w < 410 ? 57 : 62;
  const near = small ? 10 : 14;
  const board = column - off - near - (small ? 41 : 49);
  const half = small ? 14.5 : 17;
  return {
    w,
    aside,
    rail: { left: aside + off, right: w - aside - off },
    half,
    band: small ? 116 : 134,
    board,
    margin: aside + near,
    reach: column - off - half - 5 - near - board,
    pal: small ? 112 : 130,
    art: small ? 0.86 : Math.min(1.15, w / 390),
  };
}

/** The points along a road are this far apart, so that a place on it can be looked up straight away. */
export const STEP = 4;

/** A smooth line through all the points (Catmull-Rom), as points `STEP` apart: x, y, x, y and so on. The first and the last point only say which way it comes and goes. */
export function smooth(p: readonly Pt[]): number[] {
  const fine: Pt[] = [p[1]];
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
  // the very last point is where the next piece begins
  const end = p[p.length - 2];
  if (Math.hypot(out[out.length - 2] - end.x, out[out.length - 1] - end.y) < STEP / 2) out.splice(-2, 2, end.x, end.y);
  else out.push(end.x, end.y);
  return out;
}

const n1 = (n: number): number => Math.round(n * 10) / 10;

/** A road with a width: its middle, its two edges, a little uneven as if drawn by hand, and the paler strip down the middle where everybody walks. */
export type Path = { mid: number[]; left: number[]; right: number[]; worn: { left: number[]; right: number[] } };

/** `near` makes it narrower where it is farther off: how much of its width is left at each point. */
export function widen(mid: number[], width: number, seed: number, near?: (i: number) => number): Path {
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
    const half = near ? width * near(i) : width;
    // (where two pieces meet they are both exactly as wide as the road is)
    const free = Math.min(1, Math.min(i, n - 1 - i) / 9);
    const l = half * (1 + free * (0.1 * Math.sin(i * 0.17 + a) + 0.05 * Math.sin(i * 0.43 + b)));
    const r = half * (1 + free * (0.1 * Math.sin(i * 0.15 + c) + 0.05 * Math.sin(i * 0.47 + d)));
    // seen from a little way up, so a road is not as wide from top to bottom as it is from side to side
    left.push(n1(mid[i * 2] + (dy / long) * l), n1(mid[i * 2 + 1] - (dx / long) * l * 0.82));
    right.push(n1(mid[i * 2] - (dy / long) * r), n1(mid[i * 2 + 1] + (dx / long) * r * 0.82));
    const w = half * (0.5 + free * 0.1 * Math.sin(i * 0.13 + c));
    worn.left.push(n1(mid[i * 2] + (dy / long) * w), n1(mid[i * 2 + 1] - (dx / long) * w * 0.82));
    worn.right.push(n1(mid[i * 2] - (dy / long) * w), n1(mid[i * 2 + 1] + (dx / long) * w * 0.82));
  }
  return { mid, left, right, worn };
}

/** The outline of a road, closed. */
export function shapeOf(left: readonly number[], right: readonly number[]): string {
  let d = `M${left[0]} ${left[1]}`;
  for (let i = 2; i < left.length; i += 2) d += `L${left[i]} ${left[i + 1]}`;
  for (let i = right.length - 2; i >= 0; i -= 2) d += `L${right[i]} ${right[i + 1]}`;
  return `${d}Z`;
}

/** One short line after another down the middle: the way that has been walked. */
export function stitches(mid: readonly number[]): string {
  let d = '';
  const n = mid.length / 2;
  for (let i = 1; i + 2 < n; i += 4) d += `M${n1(mid[i * 2])} ${n1(mid[i * 2 + 1])}L${n1(mid[i * 2 + 4])} ${n1(mid[i * 2 + 5])}`;
  return d;
}

/* ------------------------------ one place ------------------------------ */

// (Where two places meet the road goes straight down in both: the first point and the last one, which are not on the road
// themselves, see to that by standing right above and below the second next one.)
/**
 * The middle of the road through a place `h` tall with its board on `side`: in on the board's own side, over in the
 * open land, and down past the board.
 */
export function throughPlace(f: Frame, h: number, side: Side): number[] {
  const [from, to] = [f.rail[side], f.rail[across(side)]];
  const at = (t: number) => from + (to - from) * t;
  const b = f.band;
  // (below the pal it does not run down like a ruler, but a little toward the edge of the page and back)
  const sway = (to > from ? 1 : -1) * (f.w < 350 ? 4 : 7);
  return smooth([
    { x: at(0.12), y: -50 },
    { x: from, y: 0 },
    { x: at(0.12), y: b * 0.2 },
    { x: at(0.48), y: b * 0.33 },
    { x: at(0.86), y: b * 0.5 },
    { x: to, y: b * 0.9 },
    { x: to, y: feetAt(f) + 4 },
    { x: to + sway, y: b + 52 + (h - b - 52) * 0.52 },
    { x: to, y: h },
    { x: to + sway, y: h + 60 },
  ]);
}

/** Where the pal stands at a place: on the road beside the board, its feet a little below the top of it. */
export const feetAt = (f: Frame): number => f.band + 52;

/** How far along a road a height is first reached. */
export function farAt(mid: readonly number[], y: number): number {
  for (let i = 1; i < mid.length; i += 2) if (mid[i] >= y) return ((i - 1) / 2) * STEP;
  return (mid.length / 2 - 1) * STEP;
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
