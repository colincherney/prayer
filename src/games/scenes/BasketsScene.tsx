// Four Baskets: the hillside above the lake, when everybody has eaten and gone home. The boats are pulled up and the nets
// hung out to dry, there are blankets left folded where people sat down in rows on the green grass, and a boy's little
// bundle, which is where it all began. Won: the sun is low and golden on the water, and the gulls have come for the crumbs.

import React from 'react';
import { useWindowDimensions } from 'react-native';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mixColors } from '@/components/saint/theme';

import { stream } from '../day';
import { BRIGHT, paintFor, type Paint } from '../paint';
import { patch, put, spot } from './brush';
import { SceneFrame, type SceneProps } from './Scene';

// The far hills and the water are kept light by day and deep by night: the page's small words lie on them, and have to be
// readable (4.5 to 1) in every theme.
const DAY = {
  glow: '#FFF3D6',
  farthest: '#CBDAD6',
  far: '#C4D6CC',
  farShade: '#B9CDC1',
  cliff: '#D9CFB0',
  cliffShade: '#C3B793',
  waterFar: '#BFE0E2',
  water: '#A6D3D9',
  waterNear: '#86C1CD',
  glint: '#F4FBF8',
  foam: '#F4FBF8',
  sand: '#EFDDB6',
  sandShade: '#DCC598',
  hill: '#C2CE9A',
  hillLight: '#D3DCAE',
  hillShade: '#AFBF86',
  near: '#B7C68B',
  nearLight: '#C9D5A0',
  blade: '#8CA364',
  tree: '#8FA56C',
  treeShade: '#778E58',
  net: '#9C8460',
  cloud: '#F6FBFA',
  sail: '#FFF7E8',
  sailShade: '#E6D5B4',
};
type Tones = typeof DAY;
const DAY_WON: Tones = {
  ...DAY,
  glow: '#FFD27E',
  farthest: '#E8D3B2',
  far: '#E0D4B2',
  farShade: '#D8CAA6',
  cliff: '#E9CB98',
  cliffShade: '#CFAF80',
  waterFar: '#F0D9A8',
  water: '#C8D7BE',
  waterNear: '#9FC9C4',
  glint: '#FFF4CF',
  sand: '#F6DDA8',
  sandShade: '#DFC088',
  hill: '#CED08F',
  hillLight: '#E2DEA4',
  hillShade: '#B6BC7C',
  near: '#BFC682',
  nearLight: '#D5D796',
  cloud: '#FFF0CF',
};
const NIGHT: Tones = {
  glow: '#4A62A0',
  farthest: '#2A3B68',
  far: '#24335D',
  farShade: '#1E2B52',
  cliff: '#33406C',
  cliffShade: '#29355E',
  waterFar: '#2C586F',
  water: '#264D65',
  waterNear: '#1F435C',
  glint: '#A9CBD3',
  foam: '#8FB3C2',
  sand: '#47506F',
  sandShade: '#363F60',
  hill: '#27465A',
  hillLight: '#32566A',
  hillShade: '#213C50',
  near: '#234055',
  nearLight: '#2D5064',
  blade: '#3D6670',
  tree: '#274C55',
  treeShade: '#1D3B47',
  net: '#8E8AA0',
  cloud: '#2A3D66',
  sail: '#C9C2C0',
  sailShade: '#9690A3',
};
/** The very end of the evening: it is still dark enough to read by. */
const NIGHT_WON: Tones = {
  ...NIGHT,
  glow: '#F0995F',
  farthest: '#5A4A7A',
  far: '#48406F',
  farShade: '#3A3561',
  cliff: '#6A5076',
  cliffShade: '#50416A',
  waterFar: '#654B62',
  water: '#4C4C70',
  waterNear: '#354E6B',
  glint: '#FFD79A',
  sand: '#6A5A74',
  sandShade: '#50476A',
  hill: '#3A5362',
  hillLight: '#4D6669',
  hillShade: '#2D4556',
  cloud: '#5A4674',
};

const n1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ the lake ------------------------------ */

/** Light lying on the water in short flat strokes, closer together far off. */
function glints(seed: number, count: number, x0: number, x1: number, narrow = false): string {
  const next = stream(seed);
  let d = '';
  for (let i = 0; i < count; i++) {
    const t = Math.pow(next(), 1.3);
    const y = 131 + t * 40;
    const long = (4 + next() * 8) * (0.6 + t * 1.5);
    const mid = (x0 + x1) / 2;
    const x = narrow ? mid + (next() - 0.5) * (12 + t * 46) : x0 + next() * (x1 - x0);
    if (x < 236 && y > 132 && y < 160) continue; // (none behind the page's words)
    d += `M${n1(x - long / 2)} ${n1(y)}h${n1(long)}`;
  }
  return d;
}
const GLINTS = glints(6, 54, -6, 396);
/** The road of light under the sun. */
const SUN = 297;
const SUNROAD = glints(17, 26, SUN - 8, SUN + 8, true);

/* ------------------------------ the grass ------------------------------ */

/** Where people sat: the grass is still pressed flat. Across, down, how wide. */
const SEATS = [[46, 205, 30], [136, 209, 34], [224, 205, 30], [306, 204, 34], [92, 234, 42], [196, 240, 46], [300, 238, 44], [380, 222, 30]] as const;
const PRESSED = SEATS.map(([x, y, w], i) => patch(x, y, w, w * 0.19, stream(i + 3), 10)).join('');

/** A round dot of paint, when it is drawn with a round brush: far shorter than writing out a circle. */
const dot = (x: number, y: number) => `M${n1(x)} ${n1(y)}h0.1`;
type Hue = 'red' | 'white' | 'gold' | 'blue';
/** Three sizes, far off to near by: how wide the brush is, and how far the five petals stand from the middle. */
const SIZES = [{ brush: 1.9, reach: 0 }, { brush: 2, reach: 1.15 }, { brush: 2.9, reach: 1.75 }] as const;

/** Small flowers in drifts, as they come up there in the spring: red anemones, white and yellow daisies, blue flax. */
function meadow(seed: number) {
  const next = stream(seed);
  const empty = () => ['', '', ''];
  const petals: Record<Hue, string[]> = { red: empty(), white: empty(), gold: empty(), blue: empty() };
  const out = { petals, eyes: empty(), stem: '', tuft: '' };
  const drifts: [number, number, number, Hue][] = [[14, 196, 30, 'white'], [96, 199, 28, 'red'], [178, 198, 30, 'gold'], [246, 196, 26, 'white'], [350, 192, 34, 'red'], [22, 220, 38, 'red'], [122, 224, 34, 'white'], [244, 222, 36, 'blue'], [330, 216, 36, 'gold'], [60, 250, 54, 'blue'], [150, 262, 50, 'gold'], [240, 258, 50, 'red'], [340, 252, 54, 'white'], [20, 276, 50, 'white'], [300, 284, 70, 'blue'], [120, 292, 70, 'red']];
  for (const [cx, cy, reach, color] of drifts) {
    const near = (cy - 176) / 90;
    for (let i = 0; i < 14; i++) {
      const a = next() * 6.283;
      const d = Math.pow(next(), 0.75) * reach;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d * 0.3;
      const hue = next() < 0.16 ? 'white' : color; // a stray now and then
      if (y < 187) continue; // (none on the sand)
      const size = y < 198 ? (next() < 0.55 ? 0 : 1) : y < 226 ? 1 : 2;
      const { reach: out5 } = SIZES[size];
      if (!size) petals[hue][0] += dot(x, y);
      else {
        for (let k = 0; k < 5; k++) petals[hue][size] += dot(x + Math.cos(k * 1.2566 + a) * out5, y + Math.sin(k * 1.2566 + a) * out5 * 0.78);
        out.eyes[size] += dot(x, y);
        out.stem += `M${n1(x)} ${n1(y + out5)}q${n1((next() - 0.5) * 2)} ${n1(out5 * 1.6)} ${n1((next() - 0.5) * 2)} ${n1(out5 * 3)}`;
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = cx + (next() - 0.5) * reach * 2;
      const y = Math.max(190, cy + (next() - 0.5) * reach * 0.5);
      const s = 2.6 + near * 3.4;
      out.tuft += `M${n1(x)} ${n1(y)}q${n1(-s * 0.2)} ${n1(-s * 0.6)} ${n1(-s * 0.7)} ${n1(-s)}M${n1(x)} ${n1(y)}v${n1(-s * 1.25)}M${n1(x)} ${n1(y)}q${n1(s * 0.2)} ${n1(-s * 0.6)} ${n1(s * 0.7)} ${n1(-s)}`;
    }
  }
  return out;
}
const MEADOW = meadow(8);
/** By day, and by night. */
const FLOWER: Record<Hue, [string, string]> = { white: ['#FFFDF6', '#C3CDDF'], gold: ['#F0BE52', '#C39D4E'], red: ['#DD6F58', '#B45D4E'], blue: ['#8C9AD0', '#7385C2'] };

/* ------------------------------ what is on the shore ------------------------------ */

/** A fishing boat on the sand, its sail rolled up along the yard. It stands on (x, y). */
function Boat({ x, y, s, turn, c, p, sail }: { x: number; y: number; s: number; turn: number; c: Tones; p: Paint; sail: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      {sail ? (
        <>
          <Path d="M4 -82 L-41 -23 M4 -82 L42 -25" stroke={c.net} strokeWidth={0.900} />
          <Path d="M0 -14 L2.500 -84 H5.500 L5 -14 Z" fill={p.wood} />
          <Path d="M3.800 -14 L4.200 -84 H5.500 L5 -14 Z" fill={p.woodShade} />
          <Path d="M-28 -52 L36 -80" stroke={p.woodShade} strokeWidth={2.600} strokeLinecap="round" />
          <Path d="M-25 -52 C-22 -47 -15 -47 -11 -51.500 C-8 -50 -2 -52.500 1 -57 C5 -55.500 11 -58 14 -62.500 C18 -61 25 -66 27 -70.500 C30 -71 33 -74 33 -78.500 L-26 -53 Z" fill={c.sail} />
          <Path d="M-20 -48.300 C-17 -47.500 -13.500 -48.700 -11 -51.500 C-8 -50 -2 -52.500 1 -57 C5 -55.500 11 -58 14 -62.500 C18 -61 25 -66 27 -70.500 C30 -71 33 -74 33 -78.500 C29 -74 23 -71 17 -68 C6 -62 -8 -55 -20 -48.300 Z" fill={c.sailShade} />
          <Path d="M-12 -57.500 L-10.500 -50.800 M0 -62.800 L1.600 -56 M13 -68.500 L14.600 -61.800 M26 -74 L27.400 -69.500" stroke={p.woodLine} strokeWidth={1.500} strokeLinecap="round" />
        </>
      ) : null}
      <Path d="M-46 -20 C-30 -25 30 -26 47 -22 C34 -13 -30 -12 -46 -20 Z" fill={p.hole} />
      <Path d="M-16 -22.800 L-14 -15.300 H-9 L-10.500 -23.200 Z M15 -24 L17 -15.600 H22 L20.500 -24 Z" fill={p.wood} />
      <Path d="M-46 -20 C-30 -12 34 -13 47 -22 C46 -12 39 -1 28 0.500 H-20 C-33 -1 -43 -10 -46 -20 Z" fill={p.wood} />
      <Path d="M14 -14.600 C29 -15.500 41 -17.800 47 -22 C46 -12 39 -1 28 0.500 H2 C11 -3 15 -8.500 14 -14.600 Z" fill={p.woodShade} />
      <Path d="M-43 -12.700 C-26 -6.500 30 -7.500 44.300 -14 M-37.500 -6 C-22 -1.800 26 -2.400 40 -7.300" stroke={p.woodLine} strokeWidth={1.500} strokeLinecap="round" fill="none" />
      <Path d="M-46 -20 C-30 -12 34 -13 47 -22" stroke={p.woodLight} strokeWidth={3.600} strokeLinecap="round" fill="none" />
      <Path d="M-46.500 -18 L-49 -27 M47.500 -20 L50.500 -29" stroke={p.woodShade} strokeWidth={3.400} strokeLinecap="round" />
    </G>
  );
}

/** The net: it hangs from rope to hem between the poles, in two bays. */
const NET = (() => {
  const bays = [[314, 350], [350, 388]] as const;
  const out = { mesh: '', rope: '', hem: '', fill: '', corks: '' };
  for (const [a, b] of bays) {
    const w = b - a;
    const top = (u: number) => 138 + Math.sin(u * Math.PI) * 6;
    const low = (u: number) => 160 + Math.sin(u * Math.PI) * 5 + (1 - Math.sin(u * Math.PI)) * -4;
    const at = (u: number, v: number) => `${n1(a + w * u)} ${n1(top(u) + (low(u) - top(u)) * v)}`;
    const line = (v: number) => [0, 0.25, 0.5, 0.75, 1].map((u, i) => `${i ? 'L' : 'M'}${at(u, v)}`).join('');
    const steps = 9;
    for (let i = -4; i < steps; i++) {
      // each thread runs on a slant; cut at the two poles
      for (const way of [1, -1]) {
        const pts: string[] = [];
        for (let k = 0; k <= 6; k++) {
          const v = k / 6;
          const u = way > 0 ? (i + v * 4) / steps : (steps - i - v * 4) / steps;
          if (u >= -0.001 && u <= 1.001) pts.push(at(u, v));
        }
        if (pts.length > 1) out.mesh += `M${pts.join('L')}`;
      }
    }
    out.rope += line(0);
    out.hem += line(1);
    out.fill += `${line(0)}L${[1, 0.75, 0.5, 0.25, 0].map(u => at(u, 1)).join('L')}Z`;
    for (const u of [0.18, 0.39, 0.61, 0.82]) { const [x, y] = at(u, 0).split(' ').map(Number); out.corks += spot(x, y, 2.2, 1.9); }
  }
  return out;
})();

/** A woven blanket, folded in half and left lying on the grass: soft corners, stripes along it, a fringe at each end. */
function Blanket({ x, y, s = 1, turn = 0, face, shade, stripe, p }: { x: number; y: number; s?: number; turn?: number; face: string; shade: string; stripe: string; p: Paint }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Path d="M-27 -1 C-29 -5 -22 -13 -15 -13 H20 C29 -13 33 -5 28 -0.500 C24 3.500 -23 3.500 -27 -1 Z" fill={p.shadow} />
      <Path d="M-22.500 -3.500 l-5.500 0.800 M-21 -5.700 l-5.500 0.800 M-19.300 -7.900 l-5.300 0.700 M-17.400 -10 l-5 0.600 M19 -3.200 l5.500 1 M20.600 -5.400 l5.500 1 M22 -7.600 l5.300 0.900 M22.600 -9.900 l5 0.800" stroke={stripe} strokeWidth={1.300} strokeLinecap="round" />
      <Path d="M-23.500 -4 C-25.500 -1 -23 1.500 -20 1.500 H15.500 C18.500 1.500 20 0 21 -2 L21.500 -5 H-22 Z" fill={shade} />
      <Path d="M-23 -4.500 L-17.500 -11.500 C-16.800 -12.500 -15.500 -13 -14 -13 C-6 -12 2 -14 10 -13.200 C14 -12.800 18 -13.200 21.500 -12.600 C23.500 -12.200 24 -10.600 23 -9 L19.500 -3.800 C18.700 -2.600 17.500 -2 16 -2 H-21 C-23.300 -2 -24 -3.200 -23 -4.500 Z" fill={face} />
      <Path d="M-21.500 -4.700 C-10 -3.800 6 -5.300 20 -4.500 M-16.500 -11.200 C-8 -10.300 8 -12.200 22.300 -10.800" stroke={stripe} strokeWidth={1.700} strokeLinecap="round" fill="none" />
      <Path d="M-19.700 -7.500 C-9 -6.600 7 -8.400 21.700 -7.400" stroke={shade} strokeWidth={2.200} strokeLinecap="round" fill="none" />
      <Path d="M-21.500 -0.200 C-10 0.300 4 -0.300 17.500 -0.200" stroke={stripe} strokeWidth={1.200} strokeLinecap="round" fill="none" opacity={0.7} />
    </G>
  );
}

/** A boy's dinner in a checked cloth, its corners tied in a knot. Two of the loaves look out, and the tail of a fish. */
function Bundle({ x, y, s = 1, p }: { x: number; y: number; s?: number; p: Paint }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Ellipse cx={3} cy={0} rx={23} ry={3.800} fill={p.shadow} />
      <Path d="M-12 -11 C-14 -15 -17 -17.500 -21 -19 C-18 -20 -15.500 -19.800 -13.600 -18.600 C-13.800 -21 -13 -23.300 -11.200 -25.200 C-9.200 -21 -8 -16 -8 -11 Z" fill="#7FB2CB" />
      <Path d="M-11.200 -25.200 C-9.200 -21 -8 -16 -8 -11 H-10.400 C-10.600 -16 -10.900 -20.500 -11.200 -25.200 Z" fill="#6093AE" />
      <Ellipse cx={10} cy={-14} rx={8.500} ry={6.500} fill="#DDA45E" />
      <Path d="M6 -17.500 l3.800 3.200 M10.600 -19 l3.800 3.200" stroke="#FBE3B6" strokeWidth={1.500} strokeLinecap="round" />
      <Path d="M-18 -7 C-17 -13 -9 -15.500 0 -15.500 C9 -15.500 17 -13 18 -7 C19 -2.500 16 0 11 0 H-11 C-16 0 -19 -2.500 -18 -7 Z" fill={BRIGHT.cream} />
      <Path d="M7 -15 C13 -13.800 17.400 -11.200 18 -7 C19 -2.500 16 0 11 0 H-4 C6 -1.500 11 -7 7 -15 Z" fill={BRIGHT.creamShade} />
      <Path d="M-17.600 -8 C-8 -5.600 8 -5.600 17.700 -8 M-17.800 -3 C-8 -1 8 -1 17.800 -3 M-10.500 -13.600 C-12.500 -9 -12.500 -4 -11 -0.500 M-3.400 -15 C-4.200 -10 -4.200 -5 -3.600 -0.300 M5 -15 C6 -10 6 -5 5.300 -0.300 M12 -13 C14 -9 14 -4 12.300 -0.500" stroke="#6F9FB4" strokeWidth={1.300} strokeLinecap="round" fill="none" opacity={0.8} />
      {/* the knot and its two ends */}
      <Path d="M-1 -15 C-3 -20 -8 -24.500 -12 -23.500 C-12.500 -19.500 -8.500 -14.500 -2 -13 Z" fill={BRIGHT.cream} />
      <Path d="M1 -15 C2 -21 6.500 -26 11 -25.500 C12 -21 8 -15 2 -13 Z" fill={BRIGHT.cream} />
      <Path d="M1 -15 C4 -18.500 7.500 -22.500 11 -25.500 C12 -21 8 -15 2 -13 Z" fill={BRIGHT.creamShade} />
      <Path d="M-4 -14.500 C-4 -17.600 4 -17.600 4 -14.500 C4 -11.600 -4 -11.600 -4 -14.500 Z" fill={BRIGHT.cream} />
      <Path d="M1.500 -16.500 C3 -16.200 4 -15.600 4 -14.500 C4 -12.800 1 -12.100 -1.400 -12.500 C1 -13.300 2 -14.600 1.500 -16.500 Z" fill={BRIGHT.creamShade} />
    </G>
  );
}

/** A gull on the wing. Its wings go up and out from (x, y). */
const Gull = ({ x, y, s, turn = 0 }: { x: number; y: number; s: number; turn?: number }) => (
  <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    <Path d="M-1 1 C-5 -6 -12 -9 -20 -7.500 C-15 -5.500 -11 -1 -4.500 3.500 Z" fill="#FFFFFF" />
    <Path d="M1 0.500 C4 -7 11 -11 19 -10.500 C14.500 -7.500 11 -2 5 3.500 Z" fill="#DED7CA" />
    <Path d="M-20 -7.500 C-17.500 -8 -15.500 -7.900 -14 -7.600 L-15.800 -5.300 C-17 -6.200 -18.300 -7 -20 -7.500 Z M19 -10.500 C16.500 -10.600 14.500 -10.300 13 -9.800 L15 -7.900 C16.300 -9 17.400 -9.800 19 -10.500 Z" fill="#7D7468" />
    <Path d="M-9 4.500 C-5 0 2 -1.500 7 1 C10 0.500 12 2 12 3.800 C9 7 -2 7.500 -9 4.500 Z" fill="#FFFFFF" />
    <Path d="M11.300 2.600 L15 4 L11.500 5 Z" fill={BRIGHT.beak} />
    <Circle cx={9.300} cy={2.700} r={0.700} fill={BRIGHT.ink} />
  </G>
);

const STARS = [[24, 24, 1.1], [70, 44, 0.9], [112, 20, 1.3], [156, 40, 1], [198, 18, 0.9], [238, 42, 1.2], [282, 22, 1], [330, 48, 0.9], [372, 20, 1.2], [44, 76, 0.9], [214, 74, 1], [142, 84, 0.9], [300, 78, 0.9]].map(([x, y, r]) => spot(x, y, r)).join('');
const CLOUD = 'M-46 3 C-38 -1 -30 1 -24 -1 C-20 -9 -8 -11 -1 -5 C6 -13 22 -11 24 -3 C33 -5 40 -2 50 3 C40 6 30 4 20 5 C4 7 -12 4 -24 5 C-32 5.500 -40 5 -46 3 Z';
const CLOUDS = put(CLOUD, 322, 42, 0, 0.9) + put(CLOUD, 226, 24, 0, 0.55) + put(CLOUD, 262, 92, 0, 0.42);

export function BasketsScene({ height = 300, mood = 'play' }: SceneProps) {
  const won = mood === 'won';
  // (a name for each: while one picture fades into the other both are there, and on the web names are shared by the page)
  const name = won ? 'baskets-won' : 'baskets';
  // on a narrow phone the shore moves along a little, so that the boat does not sail into the words beside it
  const over = Math.max(0, Math.min(26, (390 - useWindowDimensions().width) * 0.37));
  return (
    <SceneFrame name={name} height={height} fade={0.28} day={won ? ['#EBDDBE', '#FDE3AC'] : ['#B8DAE8', '#F8EFDC']} night={won ? ['#1D2450', '#6A4B74'] : ['#141F3D', '#22305A']}>
      {({ dark }) => {
        const c = dark ? (won ? NIGHT_WON : NIGHT) : won ? DAY_WON : DAY;
        const p = paintFor(dark);
        const dy = (height - 300) * 0.5;
        // cloth is duller once the light has gone
        const dye = (color: string) => (dark ? mixColors(color, '#223A5C', 0.26) : color);
        return (
          <>
            <Defs>
              <RadialGradient id={`${name}-glow`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.glow} stopOpacity={0.95} />
                <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {dark ? (
              <>
                <Path d={STARS} fill={p.star} opacity={won ? 0.4 : 0.85} />
                {won ? null : <Path d="M168 58 A11 11 0 1 0 179 74 A9.200 9.200 0 0 1 168 58 Z" fill={p.light} transform={`translate(0 ${Math.min(0, dy * 0.8)})`} />}
              </>
            ) : null}
            <G transform={`translate(${over} ${dy})`}>
              <Path d={CLOUDS} fill={c.cloud} opacity={dark ? 0.9 : 0.85} />
              <Ellipse cx={won ? SUN : 190} cy={126} rx={won ? 190 : 210} ry={won ? 92 : 60} fill={`url(#${name}-glow)`} />
              {won ? (
                <>
                  <Circle cx={SUN} cy={111} r={27} fill={dark ? '#F7B77E' : p.light} opacity={0.3} />
                  <Circle cx={SUN} cy={111} r={17} fill={dark ? '#FBC98C' : '#F9C565'} />
                </>
              ) : null}
              {/* the other side of the lake */}
              <Path d="M-10 132 V117 C10 110 34 108 56 112 C80 116 98 108 122 109 C150 110 170 118 198 118 C226 118 240 112 262 113 C290 114 310 120 340 118 C364 116 384 110 400 108 V132 Z" fill={c.farthest} />
              <Path d="M-10 132 V124 C18 117 44 119 70 122 C98 125 118 119 146 121 C170 123 186 128 212 129 V132 Z" fill={c.far} />
              <Path d="M70 122 C98 125 118 119 146 121 C170 123 186 128 212 129 V132 H104 C96 127 84 124 70 122 Z" fill={c.farShade} />
              <Path d="M304 132 C316 129 324 121 334 117 L342 107 C349 103 357 104 363 101 C373 96 388 97 404 95 V134 Z" fill={c.cliff} />
              <Path d="M342 107 C349 103 357 104 363 101 C373 96 388 97 404 95 V134 H350 C357 127 350 120 355 112.500 C351 110 346 110 342 107 Z" fill={c.cliffShade} />
              <Path d="M312 129.500 C320 127 327 122 334 117 C332 123 337 127 335 132 H304 C307 131.300 309 130.500 312 129.500 Z" fill={c.far} />
              {/* the lake, in flat bands */}
              <Rect x={-10} y={130} width={420} height={60} fill={c.waterFar} />
              <Path d="M-10 139.500 C30 137.500 62 140.500 108 139 C160 137.300 204 140.600 262 138.800 C316 137 360 140 400 138 V192 H-10 Z" fill={c.water} />
              <Path d="M-10 163 C34 160.500 78 163.500 128 161 C176 158.600 214 158.500 270 153.500 C320 150 362 153 400 150.500 V192 H-10 Z" fill={c.waterNear} />
              <Path d={GLINTS} stroke={c.glint} strokeWidth={1.300} strokeLinecap="round" opacity={dark ? 0.35 : 0.7} />
              {won && dark ? <Path d="M238 131 C268 129.500 340 130 400 130 V138.500 C356 141 312 139.500 280 138.500 C262 137.500 246 134 238 131 Z" fill="#B97F72" /> : null}
              {won ? <Path d={SUNROAD} stroke={dark ? '#FFC98A' : '#FFE9A8'} strokeWidth={1.900} strokeLinecap="round" /> : null}
              {/* one last boat, on its way home */}
              <G transform="translate(9 145) scale(0.86)">
                <Path d="M-5 -6 C-6 -14 -4 -21 0 -26 C4 -20 6 -13 5.500 -6 Z" fill={c.sail} />
                <Path d="M0 -26 C4 -20 6 -13 5.500 -6 H0.500 Z" fill={c.sailShade} />
                <Path d="M-10 -5 H10 C9 -1.500 6 0 3 0 H-3 C-6 0 -9 -1.500 -10 -5 Z" fill={p.woodShade} />
              </G>
              {/* the shore */}
              <Path d="M-10 181 C40 175 92 176 146 170 C200 164 246 158 300 157 C340 156 372 155 400 152 V520 H-10 Z" fill={c.foam} opacity={0.75} />
              <Path d="M-10 184 C40 178 92 179 146 173 C200 167 246 161 300 160 C340 159 372 158 400 155 V520 H-10 Z" fill={c.sandShade} />
              <Path d="M-10 187 C40 181 92 182 146 176 C200 170 246 164 300 163 C340 162 372 161 400 158 V520 H-10 Z" fill={c.sand} />
              <Boat x={344} y={170} s={0.5} turn={4} c={c} p={p} sail={false} />
              <Path d={NET.fill} fill={c.net} opacity={dark ? 0.16 : 0.14} />
              <Path d={NET.mesh} stroke={c.net} strokeWidth={0.800} fill="none" opacity={0.75} />
              <Path d="M314 176 L313 131 M350 175 L350.500 129 M388 174 L389 130" stroke={p.woodShade} strokeWidth={3} strokeLinecap="round" />
              <Path d={NET.rope} stroke={c.net} strokeWidth={1.600} fill="none" />
              <Path d={NET.hem} stroke={c.net} strokeWidth={1.300} fill="none" />
              <Path d={NET.corks} fill={BRIGHT.red} />
              <Ellipse cx={264} cy={177} rx={44} ry={4.500} fill={p.shadow} />
              <Boat x={260} y={177} s={0.92} turn={-5} c={c} p={p} sail />
              {/* the hillside */}
              <Path d="M-10 196 C30 186 84 190 140 188 C196 186 236 181 292 176 C336 172 372 172 400 170 V520 H-10 Z" fill={c.hill} />
              <Path d="M292 176 C336 172 372 172 400 170 V214 C374 196 334 184 292 176 Z" fill={c.hillShade} />
              <Path d="M-10 220 C40 208 96 212 158 216 C226 220 300 206 400 200 V520 H-10 Z" fill={c.near} />
              <Path d={PRESSED} fill={c.nearLight} opacity={0.8} />
              <Path d={MEADOW.tuft} stroke={c.blade} strokeWidth={1.400} strokeLinecap="round" fill="none" />
              <Path d={MEADOW.stem} stroke={c.blade} strokeWidth={1.100} strokeLinecap="round" fill="none" />
              {SIZES.map(({ brush }, size) => (
                <G key={brush} strokeWidth={brush} strokeLinecap="round">
                  {(Object.keys(FLOWER) as Hue[]).map(hue => <Path key={hue} d={MEADOW.petals[hue][size]} stroke={FLOWER[hue][dark ? 1 : 0]} />)}
                  {MEADOW.eyes[size] ? <Path d={MEADOW.eyes[size]} stroke={dark ? '#54432F' : '#8A6236'} strokeWidth={brush * 0.62} /> : null}
                </G>
              ))}
              <Blanket x={66} y={209} s={0.92} turn={-3} face={dye('#DF8068')} shade={dye('#BF5F4A')} stripe={dye(BRIGHT.cream)} p={p} />
              <Blanket x={292} y={206} s={0.9} turn={3} face={dye('#7FAEC2')} shade={dye('#5A8CA3')} stripe={dye(BRIGHT.cream)} p={p} />
              <Blanket x={346} y={229} s={1.15} turn={-4} face={dye('#EFC665')} shade={dye('#CF9F40')} stripe={dye('#BF5F4A')} p={p} />
              <Bundle x={176} y={224} s={1.1} p={p} />
              {won ? (
                <>
                  <Gull x={258} y={66} s={1.15} turn={4} />
                  <Gull x={196} y={46} s={0.8} turn={-6} />
                  <Gull x={134} y={62} s={0.6} turn={5} />
                  <Gull x={334} y={86} s={0.7} turn={-3} />
                </>
              ) : null}
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
}
