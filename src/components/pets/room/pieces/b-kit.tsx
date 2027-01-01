'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// What the drawings of the collection share: flames (a whole row of them for the price of one), a candle of any height,
// books, and a few brushes. Drawings: b-*.tsx. How to draw: design/nook/PLAN.md, part 2.

import React from 'react';
import { Ellipse, Path } from 'react-native-svg';

import { put } from '@/games/scenes/brush';

import { Fx, FxLoop, type Preset } from '../../Fx';
import { markArt } from '../../svgSplit';
import { P } from '../paint';

const n1 = (v: number) => Math.round(v * 10) / 10;

/** A shape with straight sides and soft corners. `r`: how soft. */
export function soft(points: readonly (readonly [number, number])[], r = 3): string {
  const n = points.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const [ax, ay] = points[(i + n - 1) % n];
    const [x, y] = points[i];
    const [bx, by] = points[(i + 1) % n];
    const near = (qx: number, qy: number) => {
      const far = Math.hypot(qx - x, qy - y) || 1;
      const k = Math.min(r, far / 2) / far;
      return `${n1(x + (qx - x) * k)} ${n1(y + (qy - y) * k)}`;
    };
    d += `${i ? 'L' : 'M'}${near(ax, ay)}Q${n1(x)} ${n1(y)} ${near(bx, by)}`;
  }
  return `${d}Z`;
}

/** The same small shape in many places: [across, down, turned by, how big]. Its path may hold only M, L, C, Q and Z. */
export const many = (d: string, at: readonly (readonly [number, number, number?, number?])[]): string => at.map(([x, y, turn = 0, s = 1]) => put(d, x, y, turn, s)).join('');

/** A leaf of ivy: its stalk at (0, 0), its point up. */
export const IVY = 'M0 0 C-4 1.5 -8 0 -9 -4 C-12.500 -5 -13 -9 -9.500 -11 C-8 -13.500 -5.500 -13.500 -4.200 -12.500 C-3.500 -16 -1.500 -18.500 0 -20 C1.500 -18.500 3.500 -16 4.200 -12.500 C5.500 -13.500 8 -13.500 9.500 -11 C13 -9 12.500 -5 9 -4 C8 0 4 1.500 0 0 Z';

/* ------------------------------ fire ------------------------------ */

/** A flame that stands on (0, 0), 19 high, and the bright part of it. */
export const FLAME = 'M0 -19 C6 -11 7.5 -7 6 -3.5 C4.5 0 -4.5 0 -6 -3.5 C-7.5 -7 -4 -11 0 -19 Z';
export const FLAME_HEART = 'M0.5 -11 C3.5 -7 3.5 -4.5 2.5 -2.8 C1.5 -1.4 -1.5 -1.4 -2.5 -2.8 C-3.5 -4.5 -1.5 -7 0.5 -11 Z';
export function Flame({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <Fx kind="artFlicker" ox={x} oy={y}>
      <Path d={put(FLAME, x, y, 0, s)} fill={P.flame} />
      <Path d={put(FLAME_HEART, x, y, 0, s)} fill={P.flameHeart} />
    </Fx>
  );
}
/** Up and down only, so that flames side by side can do it together, each on its own wick. */
const IN_STEP: Preset = { dur: 1300, stops: [0, 0.3, 0.6, 1], poses: [{ sy: 1 }, { sy: 1.1 }, { sy: 0.94 }, { sy: 1 }], rest: 0 };
/** Flames in a row, at the same height: one thing that moves, however many they are. */
export function Flames({ at, y, s = 1, delay = 0 }: { at: readonly number[]; y: number; s?: number; delay?: number }) {
  return (
    <FxLoop preset={IN_STEP} delay={delay} ox={0} oy={y}>
      <Path d={at.map(x => put(FLAME, x, y, 0, s)).join('')} fill={P.flame} />
      <Path d={at.map(x => put(FLAME_HEART, x, y, 0, s)).join('')} fill={P.flameHeart} />
    </FxLoop>
  );
}

/** A candle on (x, y), without its flame: `h` high, `w` wide, with what has run down it. The wick ends 4 above it. */
export function Wax({ x, y, h, w = 12 }: { x: number; y: number; h: number; w?: number }) {
  const r = w / 2;
  const top = y - h;
  return (
    <>
      <Path d={`M${x - r} ${top + 2} Q${x - r} ${top - 1} ${x - r + 3} ${top - 1} H${x + r - 3} Q${x + r} ${top - 1} ${x + r} ${top + 2} V${y - 2} Q${x + r} ${y + 1.5} ${x} ${y + 1.5} Q${x - r} ${y + 1.5} ${x - r} ${y - 2} Z`} fill={P.wax} />
      <Path d={`M${x + r * 0.3} ${top - 1} H${x + r - 3} Q${x + r} ${top - 1} ${x + r} ${top + 2} V${y - 2} Q${x + r} ${y + 1.5} ${x} ${y + 1.5} C${x + r * 0.6} ${y - h * 0.3} ${x + r * 0.6} ${y - h * 0.7} ${x + r * 0.3} ${top - 1} Z`} fill={P.waxShade} />
      <Path d={`M${x - r} ${top + 2} Q${x} ${top - 3} ${x + r} ${top + 2} C${x + r} ${top + 7} ${x + r * 0.5} ${top + 6} ${x + r * 0.4} ${top + 3.5} C${x} ${top + 3} ${x} ${top + 9} ${x - r * 0.4} ${top + 8} C${x - r * 0.7} ${top + 7} ${x - r * 0.5} ${top + 4} ${x - r} ${top + 2} Z`} fill={P.linenLight} />
      <Path d={`M${x} ${top} V${top - 4}`} stroke={P.iron} strokeWidth={1.6} strokeLinecap="round" />
    </>
  );
}

/** What a brass or iron thing stands on: a round foot seen from above, `rx` wide, with an edge. */
export function RoundFoot({ rx, edge = 5, light, face, shade }: { rx: number; edge?: number; light: string; face: string; shade: string }) {
  const ry = rx * 0.34;
  return (
    <>
      <Ellipse cx={0} cy={-ry} rx={rx} ry={ry} fill={shade} />
      <Path d={`M${-rx} ${-ry - edge} H${rx} V${-ry} H${-rx} Z`} fill={shade} />
      <Path d={`M${-rx} ${-ry - edge} H${rx * 0.3} V${-ry * 0.1} C${-rx * 0.4} ${ry * 0.06} ${-rx} ${-ry * 0.5} ${-rx} ${-ry} Z`} fill={face} />
      <Ellipse cx={0} cy={-ry - edge} rx={rx} ry={ry} fill={light} />
    </>
  );
}

markArt(Flame, Flames, Wax, RoundFoot);
