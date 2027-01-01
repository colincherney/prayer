// What the places outside are made of: the sky at four hours, hills, trees, houses, and everybody who lives there. Each
// thing is drawn around its own foot and put down where a place needs it (places.tsx).

import React, { useContext } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { stream } from '@/games/day';
import { put, spot } from '@/games/scenes/brush';
import { caps, leaves, masses, type Masses } from '@/games/scenes/foliage';

import { useLoop, useMotionEnabled } from '../anim';
import type { Lighting } from '../nookData';
import { PetMotion } from '../petMotion';
import { Band, Put, S, Seen } from './layers';

/* ------------------------------ the hours ------------------------------ */

export type Sky = readonly [string, string, string];
/** Over land, warm at the foot; the blue at the top is what makes a window in a warm wall look like a window. */
export const DAY_SKY: Record<Lighting, Sky> = {
  morning: ['#BFDDE8', '#F3E6CF', '#FBDDB0'],
  afternoon: ['#A9D3E6', '#CFE6EA', '#F2EFD9'],
  sunset: ['#8C86B5', '#E9A58F', '#FBD08C'],
  night: ['#1B2857', '#2A3C74', '#3F5490'],
};
/** Stars: a few dots, placed once. They are plain round views: no picture of a whole sky for thirty dots. */
const STARS = (() => {
  const next = stream(12);
  return Array.from({ length: 46 }, (_, i) => ({ x: Math.round(-400 + ((i * 167.3 + next() * 60) % 800)), y: Math.round(20 + ((i * 97.7 + next() * 40) % 285)), r: [1.1, 1.5, 1.1, 1.9][i % 4], o: 0.55 + next() * 0.45 }));
})();
export const Stars = ({ below = 300 }: { below?: number }) => STARS.filter(s => s.y < below).map(s => <S key={`${s.x} ${s.y}`} x={s.x} y={s.y} w={s.r * 2} h={s.r * 2} r={s.r} color="#F6EFDD" o={s.o} />);

export function Sun({ x, y, r = 19, color = '#FFF0BF', ring = '#FFE9A8' }: { x: number; y: number; r?: number; color?: string; ring?: string }) {
  return (
    <>
      <S x={x - r * 1.65} y={y - r * 1.65} w={r * 3.3} h={r * 3.3} r={r * 1.65} color={ring} o={0.34} />
      <S x={x - r} y={y - r} w={r * 2} h={r * 2} r={r} color={color} />
    </>
  );
}
export const Moon = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <Put x={x} y={y} s={s} box={[-20, -20, 20, 20]}>
    <Path d="M5 -18 A18 18 0 1 0 17 9 A15 15 0 0 1 5 -18 Z" fill="#FFF1CC" />
  </Put>
);
/** What is in the sky over a place that goes by the clock. */
export function Lights({ hour, x = 128, y = 200 }: { hour: Lighting; x?: number; y?: number }) {
  if (hour === 'night') return <><Stars /><Moon x={x} y={y} /></>;
  if (hour === 'sunset') return <Sun x={x - 8} y={y + 74} r={22} color="#FFE0A0" ring="#FFD08A" />;
  return <Sun x={hour === 'morning' ? x - 24 : x} y={hour === 'morning' ? y + 34 : y} />;
}

const PUFF = 'M-30 10 C-42 10 -42 -3 -30 -4 C-28 -15 -14 -19 -7 -11 C-1 -25 23 -23 25 -8 C39 -9 43 10 29 10 Z';
const PUFF_SHADE = 'M-30 10 C-36 10 -39 6.500 -38.600 3 C-26 7 -12 2 -3 5 C10 8.500 26 5 37 1.500 C37.600 6 35 10 29 10 Z';
export function Cloud({ x, y, s = 1, face = '#FBFAF3', shade = '#DFE6E4', o = 1 }: { x: number; y: number; s?: number; face?: string; shade?: string; o?: number }) {
  return (
    <Put x={x} y={y} s={s} box={[-42, -26, 42, 12]}>
      <G opacity={o}>
        <Path d={PUFF} fill={face} />
        <Path d={PUFF_SHADE} fill={shade} />
      </G>
    </Put>
  );
}
export const Clouds = ({ hour }: { hour: Lighting }) => {
  const tone = { morning: ['#FFF6E6', '#F1D9BE'], afternoon: ['#FBFCF8', '#DCE8EA'], sunset: ['#F7C3A4', '#DD9C92'], night: ['#3E4F86', '#34447A'] }[hour];
  return [[-300, 130, 1], [-120, 208, 0.8], [44, 184, 0.9], [224, 228, 0.75], [330, 122, 1.1]].map(([x, y, s]) => <Cloud key={x} x={x} y={y} s={s} face={tone[0]} shade={tone[1]} />);
};

/* ------------------------------ land ------------------------------ */

/** A line of hills: their heights from left to right, evenly spaced, joined softly, and filled down to `foot`. */
function hills(heights: readonly number[], foot: number): string {
  const step = 820 / (heights.length - 1);
  const at = heights.map((y, i) => [Math.round(-410 + i * step), y] as const);
  let d = `M-410 ${foot}L${at[0][0]} ${at[0][1]}`;
  for (let i = 0; i < at.length - 1; i++) {
    const [[x0, y0], [x1, y1]] = [at[i], at[i + 1]];
    const mid = Math.round((x0 + x1) / 2);
    d += `C${mid} ${y0} ${mid} ${y1} ${x1} ${y1}`;
  }
  return `${d}V${foot}Z`;
}
/** Hills in one colour; `lit` is a paler rim along their tops, where the light is. */
export function Hills({ line, foot = 505, color, lit }: { line: readonly number[]; foot?: number; color: string; lit?: string }) {
  const top = Math.min(...line) - 2;
  return (
    <>
      <Band y={top} h={Math.min(foot, Math.max(...line) + 8) - top}>
        {lit ? <Path d={hills(line, foot)} fill={lit} /> : null}
        <Path d={hills(line.map(y => y + (lit ? 4 : 0)), foot)} fill={color} />
      </Band>
      {foot > Math.max(...line) + 7 ? <S y={Math.max(...line) + 7} h={foot - Math.max(...line) - 7} color={color} /> : null}
    </>
  );
}

/* ------------------------------ trees ------------------------------ */

type Crown = { shade: string; face: string; light: string };
/** A crown of round masses: first in its shade, then a little smaller and nearer the light, then the light on each. */
function crown(list: Masses, seed: number, each = 4): Crown {
  const face = list.map(([x, y, r]) => [x - r * 0.1, y - r * 0.14, r * 0.84] as const);
  return { shade: masses(list) + leaves(list, seed, each, 0, 4.4), face: masses(face) + leaves(face, seed + 3, each, 0, 3.6), light: caps(face, 0.78) };
}
const CROWNS = {
  round: crown([[-15, -50, 16], [13, -52, 17], [0, -66, 17], [-20, -38, 11], [20, -38, 12], [0, -44, 16]], 3),
  olive: crown([[-22, -42, 14], [-4, -52, 17], [18, -46, 15], [30, -36, 10], [-32, -34, 9], [4, -38, 14]], 9, 5),
  tall: crown([[0, -84, 15], [-11, -66, 14], [11, -64, 15], [-4, -48, 14], [9, -44, 13], [-14, -48, 9]], 15),
  bush: crown([[-14, -10, 11], [0, -16, 13], [14, -10, 11]], 21, 3),
};
type Green = { shade: string; face: string; light: string; trunk?: string };
export const GREENS = {
  olive: { shade: '#7F9468', face: '#9BAF80', light: '#B9C79F', trunk: '#8C7458' },
  leaf: { shade: '#76944F', face: '#8AA860', light: '#A3B97E', trunk: '#8A5F3C' },
  rust: { shade: '#B5502F', face: '#CF6A3A', light: '#E38C52', trunk: '#6E4630' },
  gold: { shade: '#CF8A2C', face: '#E3A53D', light: '#F2C463', trunk: '#6E4630' },
  red: { shade: '#9E3A33', face: '#BC4B3D', light: '#D56A52', trunk: '#6E4630' },
  pink: { shade: '#DE93A3', face: '#EFB1BC', light: '#F9CFD3', trunk: '#7A5448' },
  rose: { shade: '#E8A9B2', face: '#F6C7CB', light: '#FDE0DF', trunk: '#7A5448' },
  dusk: { shade: '#35506B', face: '#42617A', light: '#55768A', trunk: '#3B3A50' },
} satisfies Record<string, Green>;
type TreeKind = keyof typeof CROWNS;
const TRUNKS: Record<TreeKind, string> = {
  round: 'M-3.500 0 C-2.500 -12 -3 -24 -4 -40 H4 C3 -24 3 -12 4.500 0 Z M-1 -22 C-6 -30 -10 -34 -13 -38 L-10 -40 C-6 -36 -2 -32 1 -27 Z',
  olive: 'M-7 0 C-3 -6 -5 -12 -3 -18 C-6 -24 -12 -28 -17 -33 L-14 -36 C-8 -31 -3 -28 0 -24 C3 -29 8 -33 13 -37 L16 -34 C10 -29 5 -24 4 -17 C4 -11 4 -5 9 0 Z',
  tall: 'M-2.800 0 C-2 -16 -2.500 -30 -3 -46 H3 C2.500 -30 2.500 -14 3.500 0 Z',
  bush: '',
};
const TREE_BOX: Record<TreeKind, readonly [number, number, number, number]> = { round: [-36, -87, 36, 2], olive: [-45, -73, 44, 2], tall: [-28, -103, 29, 2], bush: [-29, -33, 29, 3] };
export function Tree({ kind = 'round', c, ...at }: { x: number; y: number; s?: number; flip?: boolean; kind?: TreeKind; c: Green }) {
  const k = CROWNS[kind];
  return (
    <Put {...at} box={TREE_BOX[kind]}>
      {TRUNKS[kind] ? <Path d={TRUNKS[kind]} fill={c.trunk} /> : null}
      <Path d={k.shade} fill={c.shade} />
      <Path d={k.face} fill={c.face} />
      <Path d={k.light} fill={c.light} />
    </Put>
  );
}
/** A fir: three skirts, each with its own shade. */
export function Fir({ c, snow, ...at }: { x: number; y: number; s?: number; c: [string, string]; snow?: boolean }) {
  return (
    <Put {...at} box={[-24, -78, 24, 2]}>
      <Rect x={-3} y={-10} width={6} height={11} fill="#6E4A2D" />
      {[[-8, 22, 30], [-28, 17, 27], [-46, 12, 29]].map(([y, half, high]) => (
        <G key={y}>
          <Path d={`M0 ${y - high}C${half * 0.3} ${y - high * 0.5} ${half * 0.7} ${y - 6} ${half} ${y}Q0 ${y + 6} ${-half} ${y}C${-half * 0.7} ${y - 6} ${-half * 0.3} ${y - high * 0.5} 0 ${y - high}Z`} fill={c[0]} />
          <Path d={`M0 ${y - high}C${half * 0.3} ${y - high * 0.5} ${half * 0.7} ${y - 6} ${half} ${y}Q${half * 0.5} ${y + 3} 4 ${y + 3}C7 ${y - high * 0.4} 4 ${y - high * 0.7} 0 ${y - high}Z`} fill={c[1]} />
          {snow ? <Path d={`M0 ${y - high}C${half * 0.3} ${y - high * 0.5} ${half * 0.5} ${y - high * 0.3} ${half * 0.56} ${y - 8}Q${half * 0.2} ${y - 13} 0 ${y - 9}Q${-half * 0.2} ${y - 14} ${-half * 0.56} ${y - 8}C${-half * 0.5} ${y - high * 0.3} ${-half * 0.3} ${y - high * 0.5} 0 ${y - high}Z`} fill="#F7FAFC" /> : null}
        </G>
      ))}
    </Put>
  );
}
export function Cypress({ c = ['#5F7F4C', '#4C6A3F'], ...at }: { x: number; y: number; s?: number; c?: [string, string] }) {
  return (
    <Put {...at} box={[-11, -74, 11, 1]}>
      <Rect x={-1.8} y={-8} width={3.6} height={9} fill="#7A543A" />
      <Path d="M0 -73 C7 -56 11 -38 10 -22 C9 -9 4 -5 0 -5 C-4 -5 -9 -9 -10 -22 C-11 -38 -7 -56 0 -73 Z" fill={c[0]} />
      <Path d="M0 -73 C7 -56 11 -38 10 -22 C9 -9 4 -5 0 -5 C6 -18 5 -44 0 -73 Z" fill={c[1]} />
    </Put>
  );
}

/* ------------------------------ things that stand about ------------------------------ */

/** A small house with a pitched roof. `lit`: its window is. */
export function House({ wall = ['#F3E4C6', '#DFCBA3'], roof = ['#C96B4B', '#B25A3D'], door = '#6B4A33', lit, ...at }: { x: number; y: number; s?: number; flip?: boolean; wall?: [string, string]; roof?: [string, string]; door?: string; lit?: string }) {
  return (
    <Put {...at} box={[-27, -42, 27, 4]}>
      <Path d="M-20 -23 H20 V3 H-20 Z" fill={wall[0]} />
      <Path d="M8 -23 H20 V3 H8 Z" fill={wall[1]} />
      <Path d="M-25 -21 L-15 -36 H15 L25 -21 Z" fill={roof[0]} />
      <Path d="M5 -36 H15 L25 -21 H9 Z" fill={roof[1]} />
      <Path d="M-12 3 V-9 Q-7 -15 -2 -9 V3 Z" fill={door} />
      {lit ? <Path d="M10.500 -14 H16.500 V-6 H10.500 Z" fill={lit} /> : null}
    </Put>
  );
}
/** A flat-roofed house of the old towns. */
export function Block({ c, lit, w = 30, h = 26, ...at }: { x: number; y: number; s?: number; w?: number; h?: number; c: [string, string, string]; lit?: string }) {
  return (
    <Put {...at} box={[-w / 2 - 2, -h - 4, w / 2 + 2, 2]}>
      <Path d={`M${-w / 2} ${-h} H${w / 2} V2 H${-w / 2} Z`} fill={c[0]} />
      <Path d={`M${w / 2 - w * 0.3} ${-h} H${w / 2} V2 H${w / 2 - w * 0.3} Z`} fill={c[1]} />
      <Path d={`M${-w / 2 - 1.5} ${-h - 3} H${w / 2 + 1.5} V${-h + 1} H${-w / 2 - 1.5} Z`} fill={c[2]} />
      {lit ? <Path d={`M${-w * 0.28} ${-h * 0.66} h${w * 0.16} v${h * 0.24} h${-w * 0.16} Z M${w * 0.02} ${-h * 0.66} h${w * 0.16} v${h * 0.24} h${-w * 0.16} Z`} fill={lit} /> : null}
    </Put>
  );
}
export function Sheep({ wool = '#FFFBF2', shade = '#DCD3C4', face = '#4A3F3A', ...at }: { x: number; y: number; s?: number; flip?: boolean; wool?: string; shade?: string; face?: string }) {
  return (
    <Put {...at} box={[-14, -17, 13, 1]}>
      <Path d="M-6 -5 V0 M-2 -5 V0 M4 -5 V0 M7.500 -5 V0" stroke={face} strokeWidth={1.700} strokeLinecap="round" />
      <Path d={masses([[-4, -8, 5], [1, -10, 5.400], [6, -8, 5], [2, -6, 4.600]])} fill={shade} />
      <Path d={masses([[-4, -8.600, 4.400], [1, -10.600, 4.700], [5.600, -8.700, 4.200]])} fill={wool} />
      <Path d="M-8 -12.500 C-11.500 -13 -13.500 -10 -12.600 -7.600 C-11.600 -5.800 -8.400 -6.400 -7.400 -8.400 Z" fill={face} />
      <Path d={spot(-7.600, -12.600, 2.600)} fill={wool} />
    </Put>
  );
}
const PALM_LEAF = 'M0 0 C6 -9 18 -12 30 -3 C20 -6 11 -3 3 3 Z';
export function Palm({ c = { leaf: '#7FA05E', shade: '#64854A', trunk: '#A37A4E', bark: '#85603A' }, ...at }: { x: number; y: number; s?: number; flip?: boolean; c?: { leaf: string; shade: string; trunk: string; bark: string } }) {
  return (
    <Put {...at} box={[-36, -92, 42, 2]}>
      <Path d="M-5 0 C-2 -24 -2 -44 4 -66 L9 -65 C5 -44 5 -22 6 0 Z" fill={c.trunk} />
      <Path d="M-2 -12 Q1 -10 5 -12 M-1.500 -24 Q2 -22 5 -24 M-0.500 -36 Q3 -34 5.500 -36 M1.500 -48 Q4 -46 7 -48" stroke={c.bark} strokeWidth={1.600} strokeLinecap="round" fill="none" />
      <Path d={[[8, -2, 1.05], [60, 0, 0.9], [-178, 0, 1], [120, 0, 0.85]].map(([deg, , k]) => put(PALM_LEAF, 6, -66, deg, k)).join('')} fill={c.shade} />
      <Path d={[[-28, 1], [-70, 0.92], [-112, 0.92], [-150, 1.05], [30, 0.95], [152, 0.9]].map(([deg, k]) => put(PALM_LEAF, 6, -67, deg, k)).join('')} fill={c.leaf} />
      <Circle cx={4} cy={-63} r={2.800} fill="#B5733A" />
      <Circle cx={9} cy={-62} r={2.800} fill="#9A5F2E" />
    </Put>
  );
}
export const CAMEL = 'M-7.4 0 L-5.4 0 L-4.8 -7.6 L-3.8 0 L-1.8 0 L-2 -8.4 C0.4 -7.6 3.4 -7.6 5.6 -8.6 L5.8 0 L7.8 0 L8.2 -6.4 L9.4 0 L11.4 0 L10.2 -9.6 C11 -12 10.2 -14.2 8 -15 C7 -18.4 4.6 -21 2.2 -21 C-0.4 -21 -2.4 -18 -3.8 -15 C-6 -13.8 -8 -12.2 -9.4 -13 C-10.8 -13.8 -10 -16.6 -10.2 -19 C-10.6 -21 -13 -21 -14.6 -20 C-16.2 -19.2 -17.4 -18 -16.8 -17 C-16 -16.2 -14.4 -16.8 -13.2 -16.8 C-13.6 -13.4 -13 -10.2 -10.6 -9 C-9.4 -8.4 -8.4 -8.2 -7.8 -8 Z';
/** The great star: four points, and one long one down. */
export const Star = ({ x, y, s = 1, ray }: { x: number; y: number; s?: number; ray?: number }) => (
  <Put x={x} y={y} s={s} box={[-22, -24, 22, 26 + (ray ?? 0)]}>
    {ray ? <Path d={`M0 0 L${-ray * 0.2} ${ray + 20} H${ray * 0.2} Z M0 0 L${-ray * 0.08} ${ray + 20} H${ray * 0.08} Z`} fill="#FFF1C4" opacity={0.15} /> : null}
    <Circle r={15} fill="#FFF1C4" opacity={0.16} />
    <Path d="M0 -21 C1.500 -6 3 -3.500 17 0 C3 3.500 1.500 6 0 24 C-1.500 6 -3 3.500 -17 0 C-3 -3.500 -1.500 -6 0 -21 Z" fill="#FFF3CC" />
  </Put>
);
/** Short strokes of light on water: across, down, how long. */
export const glints = (list: readonly (readonly [number, number, number])[]) => list.map(([x, y, w]) => `M${x - w / 2} ${y}h${w}`).join('');
export const Dove = (at: { x: number; y: number; s?: number; flip?: boolean }) => (
  <Put {...at} box={[-16, -18, 18, 9]}>
    <Path d="M-15 1 C-9 -1 -5 -4 0 -5 C5 -7 10 -7 12 -4 L16 -2.500 L12 -1 C10 5 2 7 -4 5 L-13 7 L-9 3 Z" fill="#FFFFFF" />
    <Path d="M-3 -4 C-7 -10 -6 -15 -2 -18 C3 -13 5 -8 5 -3 C2 0 -1 -1 -3 -4 Z" fill="#E6E2D8" />
  </Put>
);
/** Dots of flowers in one path a colour. */
export function blooms(seed: number, n: number, box: readonly [number, number, number, number], r: number): string {
  const next = stream(seed);
  return Array.from({ length: n }, () => spot(box[0] + next() * (box[2] - box[0]), box[1] + next() * (box[3] - box[1]), r * (0.8 + next() * 0.5))).join('');
}
const LILY = { stem: 'M0 0 C-1 -14 1 -24 0 -36 M0 -12 C-6 -16 -9 -22 -10 -28 M0 -8 C5 -12 8 -17 10 -23', cup: 'M-1 -33 C-7 -36 -10 -43 -9 -50 C-5 -47 -3 -45 -1 -45 C0 -49 1 -51 2 -53 C4 -50 5 -47 5 -45 C7 -46 9 -47 12 -49 C12 -42 8 -36 2 -33 Z' };
export function Lily({ tall, ...at }: { x: number; y: number; s?: number; flip?: boolean; tall?: boolean }) {
  return (
    <Put {...at} box={[-14, -56, 15, 2]}>
      <Path d={LILY.stem} stroke="#7C9C58" strokeWidth={2.200} strokeLinecap="round" fill="none" />
      <Path d={LILY.cup} fill="#FFFDF6" />
      <Path d="M2 -33 C8 -36 12 -42 12 -49 C10 -47.500 8 -46.500 6.500 -45.600 C6 -40 4 -36 0 -33 Z" fill="#E9E3D2" />
      <Path d="M1 -38 L0 -46 M2.500 -38 L4 -45" stroke="#F2C462" strokeWidth={1.400} strokeLinecap="round" />
    </Put>
  );
}
export function Reeds({ c = ['#8FA36A', '#8A5F3C'], ...at }: { x: number; y: number; s?: number; flip?: boolean; c?: [string, string] }) {
  return (
    <Put {...at} box={[-22, -74, 24, 2]}>
      <Path d="M-12 0 C-12 -22 -15 -36 -18 -48 M-5 0 C-5 -26 -4 -42 -6 -60 M3 0 C3 -24 5 -44 8 -66 M10 0 C11 -18 15 -34 20 -44 M-1 0 C-1 -16 -10 -26 -14 -28" stroke={c[0]} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M-6 -56 V-70 M8 -58 V-71 M-18 -46 V-57" stroke={c[1]} strokeWidth={5} strokeLinecap="round" />
    </Put>
  );
}
/** How much of the window something falls through: from 150 to 390 down the picture. */
const FALL = 240;
/**
 * Rain or snow: one picture that slides down for ever, with the same again above it, so that it never ends. `side` is how
 * far it drifts while it falls once. It moves only while the window itself may (PetMotion), and hangs still otherwise.
 */
function Falling(props: { d: string; ms: number; side?: number; pace: 30 | 60; children: (d: string) => React.ReactNode }) {
  return useContext(Seen).flat ? props.children(props.d) : <Fall {...props} />;
}
function Fall({ d, ms, side = 0, pace, children }: React.ComponentProps<typeof Falling>) {
  const { px } = useContext(Seen);
  const p = useLoop(ms, 0, useMotionEnabled(useContext(PetMotion)), 0, pace);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: side * px * p.get() }, { translateY: FALL * px * p.get() }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.pin, style]}>
      <Band y={150 - FALL} h={FALL * 2}>
        {children(d)}
        <G transform={`translate(${-side} ${-FALL})`}>{children(d)}</G>
      </Band>
    </Animated.View>
  );
}
const SNOW_FALL = blooms(91, 64, [-480, 152, 480, 388], 1.7);
const RAIN_FALL = (() => {
  const next = stream(17);
  return Array.from({ length: 74 }, () => {
    const [x, y, l] = [-480 + next() * 960, 150 + next() * (FALL - 20), 10 + next() * 9];
    return `M${Math.round(x)} ${Math.round(y)}l${(-l * 0.22).toFixed(1)} ${l.toFixed(1)}`;
  }).join('');
})();
export const Snowing = () => <Falling d={SNOW_FALL} ms={13000} side={-26} pace={30}>{d => <Path d={d} fill="#F6F9FF" />}</Falling>;
export const Raining = () => <Falling d={RAIN_FALL} ms={900} side={-FALL * 0.22} pace={60}>{d => <Path d={d} stroke="#E4EDF2" strokeWidth={1.500} strokeLinecap="round" opacity={0.62} />}</Falling>;
/** Ribbons of light: each a band that swells and thins. */
const RIBBONS = [
  'M-410 190 C-320 120 -240 220 -140 168 C-50 122 30 206 120 158 C210 112 300 190 410 130 L410 176 C300 236 220 166 126 214 C40 256 -48 176 -136 222 C-236 272 -320 180 -410 244 Z',
  'M-410 130 C-300 92 -230 170 -130 120 C-40 78 50 150 140 110 C230 74 310 140 410 88 L410 118 C310 172 236 110 146 146 C60 180 -36 112 -126 156 C-226 202 -300 130 -410 166 Z',
  'M-410 246 C-310 206 -230 268 -130 232 C-30 198 60 262 150 226 C240 194 320 244 410 206 L410 236 C320 272 246 226 156 256 C66 288 -24 232 -124 262 C-224 292 -310 240 -410 274 Z',
];
export const Ribbons = ({ c }: { c: [string, string, string] }) => (
  <>
    {RIBBONS.map((d, i) => <Band key={d} coarse={4} y={[108, 70, 190][i]} h={[172, 138, 108][i]}><Path d={d} fill={c[i]} opacity={[0.42, 0.3, 0.26][i]} /></Band>)}
  </>
);

/** The windows of a House at (x, y), alight. */
export const LitHouse = (at: { x: number; y: number; s?: number }) => (
  <Put {...at} box={[-18, -22, 22, 6]}>
    <Path d="M-12 3 V-9 Q-7 -15 -2 -9 V3 Z M10.500 -14 H16.500 V-6 H10.500 Z" fill="#FFD27A" />
    <Ellipse cx={-7} cy={4} rx={9} ry={2} fill="#FFD27A" opacity={0.35} />
  </Put>
);
/** Fireflies over the grass. */
export const Fireflies = () => <Band y={318} h={104} coarse={2}><Path d={blooms(44, 26, [-380, 326, 380, 416], 1.8)} fill="#F8EFA0" /><Path d={blooms(44, 26, [-380, 326, 380, 416], 4.2)} fill="#F8EFA0" opacity={0.2} /></Band>;

const styles = StyleSheet.create({ pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] } });
