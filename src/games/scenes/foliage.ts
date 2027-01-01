// Trees, bushes and clouds as a painter does them: a few round masses in their shade, the same masses again a little
// smaller and nearer the light, a cap of light on each, and single leaves over the edges. Each layer is one path, worked
// out once, when the file loads.

import { stream } from '../day';
import { put, spot } from './brush';

const n1 = (v: number) => Math.round(v * 10) / 10;

/** Round masses: across, down, and how big. */
export type Masses = readonly (readonly [number, number, number])[];
export const masses = (list: Masses, dx = 0, dy = 0, k = 1): string => list.map(([x, y, r]) => spot(x + dx, y + dy, r * k)).join('');

export const LEAF = 'M-3 0 Q0 2 3 0 Q0 -2.6 -3 0 Z';
/** Single leaves over the edge of each mass, `each` of them, between two angles (0 is the right, and then clockwise). */
export function leaves(list: Masses, seed: number, each: number, from = 0, to = 6.283): string {
  const next = stream(seed);
  let d = '';
  for (const [x, y, r] of list) {
    for (let i = 0; i < each; i++) {
      const a = from + (to - from) * ((i + next()) / each);
      const out = r * (0.92 + next() * 0.2);
      d += put(LEAF, n1(x + Math.cos(a) * out), n1(y + Math.sin(a) * out), Math.round((a * 180) / Math.PI + 60 + next() * 60), 0.85 + next() * 0.5);
    }
  }
  return d;
}

/** Where the light falls on each mass: a crescent along its upper left. Draw it with a thin round line of its own colour. */
export const caps = (list: Masses, k = 0.8): string =>
  list
    .map(([x, y, r]) => {
      const q = n1(r * k);
      const [a, b] = [Math.PI * 0.97, Math.PI * 1.68];
      const [from, to] = [a, b].map(t => `${n1(x + Math.cos(t) * q)} ${n1(y + Math.sin(t) * q)}`);
      return `M${from}A${q} ${q} 0 0 1 ${to}A${n1(q * 1.5)} ${n1(q * 1.5)} 0 0 0 ${from}Z`;
    })
    .join('');

/** A shape made of M, L, C and Q with its numbers in pairs, looking the other way. */
export const mirrored = (d: string): string => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${n1(-Number(x))} ${y}`);
