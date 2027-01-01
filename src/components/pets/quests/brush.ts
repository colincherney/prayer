// The Quests page: a few brushes. Shapes that are worked out once, when the file loads, and then drawn as one path.
// (After src/games/scenes/brush.ts and foliage.ts, so that the trees here are of the same kind as the ones there.)
// Plain functions: nothing here is drawn or moves.

import { stream } from '@/games/day';

const n1 = (v: number) => Math.round(v * 10) / 10;

/** A flat round spot. */
export const spot = (x: number, y: number, rx: number, ry = rx): string => `M${n1(x - rx)} ${n1(y)}a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(2 * rx)} 0a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-2 * rx)} 0Z`;

/** The same shape somewhere else: turned by `deg`, `s` times as big, and moved to (x, y). Only for M, L, C and Q. */
export function moved(d: string, x: number, y: number, deg = 0, s = 1): string {
  const a = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a) * s, Math.sin(a) * s];
  return d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, px, py) => `${n1(x + px * cos - py * sin)} ${n1(y + px * sin + py * cos)}`);
}

/** Round masses: across, down, and how big. */
export type Masses = readonly (readonly [number, number, number])[];
export const masses = (list: Masses, dx = 0, dy = 0, k = 1): string => list.map(([x, y, r]) => spot(x + dx, y + dy, r * k)).join('');

const LEAF = 'M-3 0Q0 2 3 0Q0 -2.6 -3 0Z';
/** Single leaves over the edge of each mass, `each` of them, between two angles (0 is the right, and then clockwise). */
export function leaves(list: Masses, seed: number, each: number, from = 0, to = 6.283, size = 1): string {
  const next = stream(seed);
  let d = '';
  for (const [x, y, r] of list) {
    for (let i = 0; i < each; i++) {
      const a = from + (to - from) * ((i + next()) / each);
      const out = r * (0.92 + next() * 0.2);
      d += moved(LEAF, n1(x + Math.cos(a) * out), n1(y + Math.sin(a) * out), Math.round((a * 180) / Math.PI + 60 + next() * 60), (0.85 + next() * 0.5) * size);
    }
  }
  return d;
}

/** Where the light falls on each mass: a crescent along its upper left. */
export const caps = (list: Masses, k = 0.8): string =>
  list
    .map(([x, y, r]) => {
      const q = n1(r * k);
      const [from, to] = [Math.PI * 0.97, Math.PI * 1.68].map(t => `${n1(x + Math.cos(t) * q)} ${n1(y + Math.sin(t) * q)}`);
      return `M${from}A${q} ${q} 0 0 1 ${to}A${n1(q * 1.5)} ${n1(q * 1.5)} 0 0 0 ${from}Z`;
    })
    .join('');
