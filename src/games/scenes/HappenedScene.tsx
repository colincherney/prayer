// Did That Happen?: the storyteller's corner of a market street. A patterned rug and a few cushions, a scroll left open on
// the best seat, lamps on a rope, a jar of figs, and a donkey who has put his chin and both front feet over the half-door
// of his stable, because this is the good part. In the evening the lamps are what you see by.
// Won: the donkey is laughing, and all the lamps are lit.

import React from 'react';
import { useWindowDimensions } from 'react-native';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mixColors } from '@/components/saint/theme';

import { stream } from '../day';
import { BRIGHT, paintFor, type Paint } from '../paint';
import { patch, put, spot } from './brush';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  glow: '#FBD38F',
  town: '#F2DDB7',
  townLight: '#F7E6C6',
  townShade: '#E6C99B',
  townDoor: '#D2AC78',
  street: '#EFD9B0',
  streetFar: '#F3E1BE',
  slab: '#F8EAD0',
  slabShade: '#D9BC8C',
  wall: '#F0D5A4',
  wallLight: '#FBEACB',
  wallShade: '#DEBE88',
  brick: '#DDA47C',
  inside: '#5B4130',
  insideLight: '#7D5B41',
  hay: '#B98B4E',
  red: '#D2694F',
  redShade: '#B4503C',
  cream: '#FFF6E4',
  creamShade: '#E8D2AC',
  blue: '#5F93AA',
  blueShade: '#477890',
  gold: '#E9B853',
  goldShade: '#CB9438',
  mint: '#9CC7A8',
  mintShade: '#79A98B',
  rope: '#9A7448',
  orange: '#E2924C',
  palm: '#A9B27E',
  palmShade: '#8F9C68',
};
const NIGHT: typeof DAY = {
  glow: '#4C5C9A',
  town: '#293762',
  townLight: '#324270',
  townShade: '#212D55',
  townDoor: '#F0B45C',
  street: '#2F3B66',
  streetFar: '#2B3761',
  slab: '#3F4B77',
  slabShade: '#232D55',
  wall: '#5D5674',
  wallLight: '#81738A',
  wallShade: '#444061',
  brick: '#8A6468',
  inside: '#2B1F29',
  insideLight: '#6B4332',
  hay: '#8C6338',
  red: '#AE5743',
  redShade: '#853F36',
  cream: '#DCCDB3',
  creamShade: '#A79A8E',
  blue: '#4A7693',
  blueShade: '#355A78',
  gold: '#C99642',
  goldShade: '#94692F',
  mint: '#6E9C8C',
  mintShade: '#4F7B74',
  rope: '#8A6C52',
  orange: '#B5713F',
  palm: '#31505F',
  palmShade: '#274255',
};
type Tones = typeof DAY;
type Dye = 'red' | 'blue' | 'gold' | 'mint';
const shadeOf = (c: Tones, dye: Dye) => c[`${dye}Shade`];

const n1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ awnings and stalls ------------------------------ */

/** A striped awning from the front: its line on the wall, its hem lower down, and how deep the scallops hang. */
function awning(x: number, w: number, y: number, tall: number, out: number, n: number, frill: number) {
  const made = { slope: ['', ''], hem: ['', ''], under: '' };
  const [top, foot] = [w / n, (w + out * 2) / n];
  for (let i = 0; i < n; i++) {
    const a = x + i * top;
    const b = x - out + i * foot;
    made.slope[i % 2] += `M${n1(a)} ${y}H${n1(a + top)}L${n1(b + foot)} ${n1(y + tall)}H${n1(b)}Z`;
    // (its shadow on the wall is the same hem again, a little lower)
    const scallop = (dx: number, dy: number) => `M${n1(b + dx)} ${n1(y + tall - 0.4 + dy)}H${n1(b + foot + dx)}v${n1(frill * 0.4)}a${n1(foot / 2)} ${n1(frill * 0.6)} 0 0 1 ${n1(-foot)} 0Z`;
    made.hem[i % 2] += scallop(0, 0);
    made.under += scallop(3, 5);
  }
  return made;
}

/** The stalls down the left of the street, smaller and paler the farther off they are. They stand on (x, y). */
const STALLS = [
  { x: -14, y: 199, w: 66, s: 1, dye: 'blue' as Dye, air: 0.16, n: 6 },
  { x: 58, y: 193, w: 50, s: 0.78, dye: 'red' as Dye, air: 0.3, n: 5 },
  { x: 113, y: 189, w: 38, s: 0.6, dye: 'gold' as Dye, air: 0.42, n: 5 },
  { x: 155, y: 186.500, w: 27, s: 0.44, dye: 'mint' as Dye, air: 0.52, n: 5 },
].map(({ x, y, w, s, ...rest }) => {
  const top = y - 45 * s;
  const next = stream(Math.round(x + 40));
  const heaps = [0.2, 0.5, 0.8].map(u => [x + w * u, y - 16 * s] as const);
  return {
    ...rest,
    id: x,
    cloth: awning(x + 3 * s, w - 6 * s, n1(top), 11 * s, 3 * s, rest.n, 7 * s),
    posts: `M${n1(x + 2 * s)} ${n1(top + 10 * s)}V${y}M${n1(x + w - 2 * s)} ${n1(top + 10 * s)}V${y}`,
    post: n1(2.4 * s),
    back: `M${n1(x + 2 * s)} ${n1(top + 10 * s)}H${n1(x + w - 2 * s)}V${n1(y - 6 * s)}H${n1(x + 2 * s)}Z`,
    table: `M${n1(x - 1 * s)} ${n1(y - 16 * s)}H${n1(x + w + 1 * s)}L${n1(x + w - 2 * s)} ${n1(y)}H${n1(x + 2 * s)}Z`,
    edge: `M${n1(x - 2 * s)} ${n1(y - 17 * s)}H${n1(x + w + 2 * s)}v${n1(3.4 * s)}H${n1(x - 2 * s)}Z`,
    // fruit in three heaps
    fruit: heaps.map(([fx, fy], h) => [0, 1, 2].map(row => Array.from({ length: 4 - row }, (_, i) => (h === 1 ? '' : spot(fx + (i - (3 - row) / 2) * 4.2 * s, fy - (2.6 + row * 3.4) * s, 2.3 * s))).join('')).join('')).join(''),
    other: [0, 1].map(row => Array.from({ length: 3 - row }, (_, i) => spot(heaps[1][0] + (i - (2 - row) / 2) * 5.6 * s + next() * 0.4, heaps[1][1] - (3 + row * 4.4) * s, 3.1 * s, 2.8 * s)).join('')).join(''),
  };
});

/** The awning over the donkey's wall, big and near. */
const NEAR = awning(284, 120, 12, 20, 10, 8, 10);

/* ------------------------------ the town ------------------------------ */

const TOWN = {
  // flat roofs, a dome, a stair up the outside, and the tower of the gate where the street ends
  far: 'M-10 192 V146 H14 V139 H40 V146 H52 V136 C52 123 80 123 80 136 V142 H98 V150 H118 V134 H142 V143 H160 V150 H176 V192 Z',
  light: 'M-10 146 H14 V150 H-10 Z M14 139 H40 V143 H14 Z M118 134 H142 V138 H118 Z M52 136 C52 123 80 123 80 136 C74 129.500 60 129.500 52 136 Z',
  shade: 'M34 146 H40 V192 H34 Z M73 130 C78 132 80 134 80 136 V192 H73 Z M135 138 H142 V192 H135 Z',
  // (the wall goes on behind the stable)
  wall: 'M176 192 V150 h4 v-3.500 h5 v3.500 h4 v-3.500 h5 v3.500 h60 v-3.500 h5 v3.500 H270 V192 Z',
  gate: 'M192 192 V128 h4.500 v-4 h6 v4 h5 v-4 h6 v4 h5 v-4 h6 v4 h5 v-4 h6 v4 h5 v-4 h6 v4 H248 V192 Z',
  gateShade: 'M236 128 h4 v-4 h3.500 v4 H248 V192 H236 Z',
  gateLight: 'M192 133 H248 V135.500 H192 Z',
  arch: 'M203 192 V172 C203 154 233 154 233 172 V192 Z',
  archRim: 'M199.500 192 V171 C199.500 149.500 236.500 149.500 236.500 171 V192 H233 V172 C233 154 203 154 203 172 V192 Z',
  stones: 'M197 141 h7 v3 h-7 Z M206 146 h6 v3 h-6 Z M224 140 h7 v3 h-7 Z M195.500 158 h5 v3 h-5 Z M238.500 150 h6 v3 h-6 Z M240 166 h5 v3 h-5 Z M182 162 h6 v3 h-6 Z M183 174 h5 v3 h-5 Z',
  windows: 'M20 156 h5 v8 h-5 Z M62 148 h5 v8 h-5 Z M124 148 h5 v7 h-5 Z M146 156 h4.500 v6.500 h-4.500 Z M104 158 h4 v6 h-4 Z',
  slit: 'M216 138 h4 v8 h-4 Z',
};

const LEAF = { right: 'M0 0 C5 -8 15 -10 23 2 C14 -3 7 -2.500 0 0 Z', left: 'M0 0 C-5 -8 -15 -10 -23 2 C-14 -3 -7 -2.500 0 0 Z' };
/** The crown of a palm: the far leaves, and the near ones. */
const crown = (x: number, y: number, s: number) => ({
  far: put(LEAF.right, x, y, -62, s) + put(LEAF.left, x, y, 46, s) + put(LEAF.right, x, y, 44, s),
  near: put(LEAF.right, x, y, -24, s) + put(LEAF.right, x, y, 14, s) + put(LEAF.left, x, y, 18, s) + put(LEAF.left, x, y, -20, s),
});
const PALMS = [crown(171, 117, 1), crown(155, 132, 0.72)];

/** Worn stones in the ground: small far off, bigger near by, and fewer of them where the rug lies. */
function paving(seed: number): { top: string; under: string } {
  const next = stream(seed);
  const out = { top: '', under: '' };
  for (let row = 0, y = 196; y < 300; row++, y += 7 + row * 1.5) {
    const k = (y - 178) / 62;
    for (let x = -24 + next() * 16; x < 400; x += 20 * k + 15 + next() * 20) {
      if (next() < 0.36) continue;
      const rx = (6.5 + next() * 5) * (0.55 + k * 0.72);
      const yy = y + (next() - 0.5) * 2.4;
      const seedHere = Math.floor(x * 31 + y * 7) + 9;
      out.under += patch(x + 0.6, yy + 1.1 + k * 0.5, rx, rx * 0.3, stream(seedHere), 7);
      out.top += patch(x, yy, rx, rx * 0.3, stream(seedHere), 7);
    }
  }
  return out;
}
const PAVING = paving(5);

/* ------------------------------ the rug ------------------------------ */

/** A point on the rug, 0 to 1 across and toward you, as it is seen lying on the ground. */
const RUG = { far: 197, near: 234, fl: 96, fr: 234, nl: 62, nr: 262 };
function on(u: number, v: number): string {
  const k = (v * 1.3) / (1 + v * 0.3);
  const l = RUG.fl + (RUG.nl - RUG.fl) * k;
  const r = RUG.fr + (RUG.nr - RUG.fr) * k;
  return `${n1(l + (r - l) * u)} ${n1(RUG.far + (RUG.near - RUG.far) * k)}`;
}
const four = (u0: number, v0: number, u1: number, v1: number) => `M${on(u0, v0)}L${on(u1, v0)}L${on(u1, v1)}L${on(u0, v1)}Z`;
const diamond = (u: number, v: number, du: number, dv: number) => `M${on(u, v - dv)}L${on(u + du, v)}L${on(u, v + dv)}L${on(u - du, v)}Z`;
const five = [0.2, 0.35, 0.5, 0.65, 0.8];
const teeth = Array.from({ length: 12 }, (_, i) => 0.04 + i * 0.0836);
const RUG_ART = {
  whole: four(0, 0, 1, 1),
  // a band at each end, and small teeth along the two long sides
  ends: four(0.035, 0, 0.065, 1) + four(0.935, 0, 0.965, 1),
  teeth: teeth.map(u => `M${on(u - 0.03, 0.06)}L${on(u + 0.03, 0.06)}L${on(u, 0.17)}ZM${on(u - 0.03, 0.94)}L${on(u + 0.03, 0.94)}L${on(u, 0.83)}Z`).join(''),
  field: four(0.1, 0.21, 0.9, 0.79),
  big: five.map(u => diamond(u, 0.5, 0.07, 0.26)).join(''),
  mid: five.map(u => diamond(u, 0.5, 0.045, 0.165)).join(''),
  small: five.map(u => diamond(u, 0.5, 0.019, 0.07)).join(''),
  between: [0.275, 0.425, 0.575, 0.725].map(u => diamond(u, 0.3, 0.024, 0.065) + diamond(u, 0.7, 0.024, 0.065)).join(''),
  fringe: Array.from({ length: 13 }, (_, i) => {
    const v = 0.02 + i * 0.08;
    const [lx, ly] = on(0, v).split(' ').map(Number);
    const [rx, ry] = on(1, v).split(' ').map(Number);
    return `M${lx} ${ly}l${-4.5 - (i % 2) * 1.2} ${n1(0.7 + i * 0.09)}M${rx} ${ry}l${4.5 + (i % 2) * 1.2} ${n1(0.7 + i * 0.09)}`;
  }).join(''),
};

/* ------------------------------ what is on it ------------------------------ */

function Cushion({ x, y, s = 1, dye, trim, turn = 0, c, p }: { x: number; y: number; s?: number; dye: Dye; trim: string; turn?: number; c: Tones; p: Paint }) {
  const shade = shadeOf(c, dye);
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Ellipse cx={3} cy={2.500} rx={24} ry={4.400} fill={p.shadow} />
      <Path d="M-21 -1 C-25 -9 -19 -15 0 -15 C19 -15 25 -9 21 -1 C18 5 -18 5 -21 -1 Z" fill={c[dye]} />
      <Path d="M10 -14.400 C20 -13.200 24.500 -8 21 -1 C18 5 -18 5 -21 -1 C-10 1.500 8 1 14 -4 C18 -7.500 16 -12 10 -14.400 Z" fill={shade} />
      <Path d="M-21 -1 C-18 5 18 5 21 -1" stroke={trim} strokeWidth={1.600} fill="none" strokeLinecap="round" />
      <Path d="M-2 -9 C-6 -10.500 -10 -10.500 -13 -9.500 M-1 -10 C-3 -12 -3.500 -13 -3.500 -13.600 M2 -9 C6 -10 8 -10 10 -9.500" stroke={shade} strokeWidth={1.400} strokeLinecap="round" fill="none" />
      <Circle cx={0} cy={-9} r={1.900} fill={trim} />
    </G>
  );
}

/** The storyteller's scroll, left open at the good part. */
function Scroll({ x, y, c }: { x: number; y: number; c: Tones }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(-5)`}>
      <Path d="M-14 -5 C-6 -8.500 5 -2.500 14 -6.500 L16.500 3 C8 6.500 -5 0.500 -15.500 4.500 Z" fill={BRIGHT.cream} />
      <Path d="M4 -5 C7.500 -4.700 11 -5.200 14 -6.500 L16.500 3 C13 4.500 9 4.300 5.500 3.600 Z" fill={BRIGHT.creamShade} opacity={0.7} />
      <Path d="M-9.500 -3.800 C-5 -4.800 0 -2.600 6 -2.300 M-10 -1.100 C-5 -2.200 0 0 8.500 0.200 M-10.300 1.600 C-6 0.800 -2 1.600 2 2.300" stroke={c.goldShade} strokeWidth={1.100} strokeLinecap="round" fill="none" />
      <Path d="M-15 -6.800 a2.700 2.700 0 0 1 2.700 2.400 L-13.400 4.600 a2.700 2.700 0 0 1 -5.400 -0.600 L-17.700 -4.800 a2.700 2.700 0 0 1 2.700 -2 Z" fill={BRIGHT.creamShade} />
      <Path d="M14.600 -8.200 a2.700 2.700 0 0 1 2.900 2.100 L19.400 2.600 a2.700 2.700 0 0 1 -5.300 1.200 L12.200 -5 a2.700 2.700 0 0 1 2.400 -3.200 Z" fill={BRIGHT.cream} />
      <Path d="M-15.200 -7 L-15 -9.400 M-16 7 L-16.300 9.200 M14.200 -8.400 L13.700 -10.700 M17 5.800 L17.500 8" stroke={c.rope} strokeWidth={2.400} strokeLinecap="round" />
    </G>
  );
}

function Figs({ x, y, p }: { x: number; y: number; p: Paint }) {
  const fig = (fx: number, fy: number, turn: number, s = 1) => (
    <G key={`${fx}`} transform={`translate(${fx} ${fy}) rotate(${turn}) scale(${s})`}>
      <Path d="M0 -7.500 C1.500 -5 6 -3 6 1.500 C6 5 3.500 6.500 0 6.500 C-3.500 6.500 -6 5 -6 1.500 C-6 -3 -1.500 -5 0 -7.500 Z" fill="#8A5A86" />
      <Path d="M0.600 -6.500 C2 -5 6 -3 6 1.500 C6 5 3.500 6.500 0 6.500 C-1 6.500 -2 6.300 -2.800 6 C2.500 4.500 4 0 0.600 -6.500 Z" fill="#6D4470" />
      <Path d="M0 -6.500 L0.800 -9.500" stroke="#7F9A4C" strokeWidth={2} strokeLinecap="round" />
      <Path d="M-3.600 0.500 C-3.400 -1 -2.800 -2 -2 -2.800" stroke="#B58BB0" strokeWidth={1.400} strokeLinecap="round" fill="none" />
    </G>
  );
  return (
    <G transform={`translate(${x} ${y})`}>
      <Ellipse cx={3} cy={0} rx={19} ry={3.800} fill={p.shadow} />
      {fig(-6, -27, -14)}
      {fig(6, -27.500, 16)}
      {fig(0, -31, 2)}
      <Path d="M-11 -24 H11 C11 -20 15 -18 15 -10.500 C15 -4 11 0 6 0 H-6 C-11 0 -15 -4 -15 -10.500 C-15 -18 -11 -20 -11 -24 Z" fill={p.roof} />
      <Path d="M5 -24 H11 C11 -20 15 -18 15 -10.500 C15 -4 11 0 6 0 H-3 C5 -2 9 -6 8.500 -12 C8 -18 5 -20 5 -24 Z" fill={p.roofShade} />
      <Rect x={-13} y={-26} width={26} height={4.600} rx={2.300} fill={p.roofLight} />
      <Path d="M-14.500 -12.500 C-7 -10 7 -10 14.500 -12.500" stroke={p.wall} strokeWidth={1.700} fill="none" />
      <Path d="M-10.500 -8.500 C-10 -6 -9 -4.600 -7.500 -3.400" stroke={p.roofLight} strokeWidth={2} strokeLinecap="round" fill="none" />
      {fig(22, -4, 74, 0.9)}
    </G>
  );
}

/* ------------------------------ the lamps ------------------------------ */

/** A little glass lamp. It hangs from (x, y). */
function Lamp({ x, y, kind, glass, shade, lit, s = 0.82 }: { x: number; y: number; kind: 0 | 1 | 2; glass: string; shade: string; lit: boolean; s?: number }) {
  const body = [
    'M-4 0 H4 C5 4 10 7 10 13 C10 19 5 21 2 24 H-2 C-5 21 -10 19 -10 13 C-10 7 -5 4 -4 0 Z',
    'M-7 1 H7 L9.500 13 L5 23 H-5 L-9.500 13 Z',
    'M-4 0 H4 C10 3 11.500 8 11.500 11.500 C11.500 18 6 22 0 22 C-6 22 -11.500 18 -11.500 11.500 C-11.500 8 -10 3 -4 0 Z',
  ][kind];
  const dark = [
    'M2 0 H4 C5 4 10 7 10 13 C10 19 5 21 2 24 H-2 C4 19 6 12 2 0 Z',
    'M3 1 H7 L9.500 13 L5 23 H1 L4 13 Z',
    'M2 0 H4 C10 3 11.500 8 11.500 11.500 C11.500 18 6 22 0 22 C-1 22 -2 21.900 -3 21.700 C6 18 7 8 2 0 Z',
  ][kind];
  return (
    <G transform={`translate(${x} ${y})`}>
      {lit ? <Circle cx={0} cy={15} r={34} fill="url(#happened-light)" /> : null}
      <Path d="M0 0 V5" stroke="#8A6A45" strokeWidth={1.200} />
      <G transform={`translate(0 7) scale(${s})`}>
        <Path d={body} fill={lit ? '#FFE3A0' : glass} />
        <Path d={dark} fill={lit ? '#F8C665' : shade} />
        {lit ? <Path d="M0 8 C3 11 4 13.500 4 15.500 C4 18 2 19.500 0 19.500 C-2 19.500 -4 18 -4 15.500 C-4 13.500 -3 11 0 8 Z" fill="#FFF8E0" /> : <Path d="M-5.500 9 C-6 11 -5.800 13 -5 15" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1.800} strokeLinecap="round" fill="none" />}
        <Path d="M-5 1 C-5 -3 5 -3 5 1 Z M-3 23 H3 L0 27 Z" fill="#B98149" />
      </G>
    </G>
  );
}

/* ------------------------------ the donkey ------------------------------ */

const COAT = { face: '#A39182', shade: '#8F7D6F', pale: '#CDBCA8', muzzle: '#EAD8BF', muzzleShade: '#D6BF9F', mane: '#5C4A3F', ear: '#EDBCAB', nose: '#7A6252' };

function Ear({ x, y, turn, shade }: { x: number; y: number; turn: number; shade?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn})`}>
      <Path d="M-7 4 C-12 -14 -11 -34 0 -45 C11 -34 12 -14 7 4 Z" fill={shade ? COAT.shade : COAT.face} />
      <Path d="M-4 0 C-6.500 -14 -6 -28 0.500 -36 C6 -28 6.500 -14 4 0 Z" fill={COAT.ear} />
      <Path d="M-6.500 -36 C-5 -39.800 -2.600 -42.600 0 -45 C2.600 -42.600 5 -39.800 6.500 -36 C3 -37.500 -3 -37.500 -6.500 -36 Z" fill={COAT.mane} />
    </G>
  );
}

/** His head, with the chin at the front: it goes over the door. */
function Head({ laugh }: { laugh: boolean }) {
  return (
    <G transform={`rotate(${laugh ? -9 : 7})`}>
      <Ear x={-13} y={-28} turn={laugh ? -40 : -15} />
      <Ear x={14} y={-28} turn={laugh ? 46 : 27} shade />
      <Path d="M-22 -24 C-17 -37 17 -37 22 -24 C26 -13 25 2 22 14 C21 24 19 32 17 38 H-17 C-19 32 -21 24 -22 14 C-25 2 -26 -13 -22 -24 Z" fill={COAT.face} />
      <Path d="M7 -33.500 C15 -32.500 20 -29.500 22 -24 C26 -13 25 2 22 14 C21 24 19 32 17 38 H8 C14 24 17 6 14 -12 C13 -22 11 -29 7 -33.500 Z" fill={COAT.shade} />
      <Ellipse cx={-12} cy={-2} rx={8} ry={9} fill={COAT.pale} />
      <Ellipse cx={13} cy={-2} rx={7.600} ry={9} fill={COAT.pale} />
      <Path d="M-10 -32 C-12 -42 -5 -49 1 -52 C0 -46 7 -49 12 -47 C8 -42 13 -38 11 -31 C7 -25 3 -19 -1 -15 C-3 -21 -9 -24 -10 -32 Z" fill={COAT.mane} />
      <Ellipse cx={0} cy={31} rx={25} ry={18} fill={COAT.muzzle} />
      <Path d="M12 15.200 C20 18 25 24 25 31 C25 41 14 49 0 49 C-8 49 -15 46.500 -19.500 42.500 C-2 45 18 40 12 15.200 Z" fill={COAT.muzzleShade} />
      {laugh ? (
        <>
          <Path d="M-18 -1 Q-12.500 -8 -7 -1 M8 -1 Q13.500 -8 19 -1" stroke={BRIGHT.ink} strokeWidth={2.800} strokeLinecap="round" fill="none" />
          <Path d="M-16 32 C-8 28.500 8 28.500 16 32 C17 45 10 55 0 55 C-10 55 -17 45 -16 32 Z" fill="#7C3B36" />
          <Path d="M-10 30.200 C-4 29.300 4 29.300 10 30.200 V35 C10 37.500 8 38.500 5 38.500 C2 38.500 0.300 38 0 36.500 C-0.300 38 -2 38.500 -5 38.500 C-8 38.500 -10 37.500 -10 35 Z" fill="#FFFBF2" />
          <Path d="M-8 49.500 C-5 44.500 5 44.500 8 49.500 C6 53.200 3.500 55 0 55 C-3.500 55 -6 53.200 -8 49.500 Z" fill={BRIGHT.coral} />
        </>
      ) : (
        <>
          <Circle cx={-12.500} cy={-1} r={4.900} fill={BRIGHT.ink} />
          <Circle cx={12} cy={-1} r={4.900} fill={BRIGHT.ink} />
          <Circle cx={-10.900} cy={-2.800} r={1.600} fill="#FFFFFF" />
          <Circle cx={13.600} cy={-2.800} r={1.600} fill="#FFFFFF" />
          <Path d="M7.500 -14 Q13 -20.500 19.500 -15" stroke={COAT.mane} strokeWidth={3} strokeLinecap="round" fill="none" />
          {/* a straw he has forgotten to chew */}
          <Path d="M-4 40.500 C-9 46 -13 51 -16.500 57.500 M-16.500 57.500 l-4.800 1.600 M-16.500 57.500 l-0.600 4.800" stroke={BRIGHT.gold} strokeWidth={2.200} strokeLinecap="round" fill="none" />
          <Path d="M-7 38.500 Q0 43.500 8 38" stroke={COAT.nose} strokeWidth={2.400} strokeLinecap="round" fill="none" />
        </>
      )}
      <Ellipse cx={-8.500} cy={23.500} rx={2.600} ry={3.400} fill={COAT.nose} />
      <Ellipse cx={8.500} cy={23.500} rx={2.600} ry={3.400} fill={COAT.nose} />
      <Circle cx={-20} cy={10} r={4.400} fill={BRIGHT.coral} opacity={0.6} />
      <Circle cx={20.500} cy={10} r={4.400} fill={BRIGHT.coral} opacity={0.6} />
    </G>
  );
}

/** A front foot over the top of the door. */
const Foot = ({ x, y }: { x: number; y: number }) => (
  <G transform={`translate(${x} ${y})`}>
    <Path d="M-6.500 2 C-6.500 -5 6.500 -5 6.500 2 V8 H-6.500 Z" fill={COAT.face} />
    <Path d="M2.500 -3 C5 -2.200 6.500 -0.500 6.500 2 V8 H2 Z" fill={COAT.shade} />
    <Path d="M-7 7.500 H7 L7.500 12 C7.500 14 6 15 4.500 15 H-4.500 C-6 15 -7.500 14 -7.500 12 Z" fill={BRIGHT.hoof} />
  </G>
);

/* ------------------------------ the corner ------------------------------ */

/** A braid of garlic by the door: each head is a small onion shape with its point up. */
const BULB = 'M0 -4.500 C0.800 -2.800 3.800 -2 3.800 1 C3.800 3.400 2 4 0 4 C-2 4 -3.800 3.400 -3.800 1 C-3.800 -2 -0.800 -2.800 0 -4.500 Z';
const BULB_SHADE = 'M0.800 -3.200 C2 -2.400 3.800 -1.600 3.800 1 C3.800 3.400 2 4 0 4 C2 2.600 2.200 -0.600 0.800 -3.200 Z';
const BRAID = [[280, 135, -24], [286.500, 138, 24], [279.500, 143.500, -24], [286.800, 146.500, 24], [280, 152, -20], [286, 155, 20], [283, 161, 0]] as const;
const GARLIC = BRAID.map(([x, y, turn]) => put(BULB, x, y, turn)).join('');
const GARLIC_SHADE = BRAID.map(([x, y, turn]) => put(BULB_SHADE, x, y, turn)).join('');

const STARS = [[22, 24, 1.1], [92, 16, 1.3], [134, 30, 0.9], [188, 36, 1.1], [232, 16, 1], [78, 108, 0.9], [14, 104, 1.1], [112, 100, 1], [200, 104, 0.9], [248, 34, 1.2], [44, 44, 0.9], [150, 12, 0.9]].map(([x, y, r]) => spot(x, y, r)).join('');

/**
 * `rope`: how far down its rope of lamps and the moon hang, on the same board as everything else, for a page that has to
 * keep them clear of its title. Left out, they find their own place.
 */
export function HappenedScene({ height = 300, mood = 'play', rope }: SceneProps & { rope?: number }) {
  const won = mood === 'won';
  // on a narrow phone the street moves over a little, so that the donkey's whole face is on the screen
  const over = Math.min(0, (useWindowDimensions().width - 390) * 0.23);
  return (
    <SceneFrame name="happened" height={height} fade={0.25} day={['#F6E3C0', '#FBEFD6']} night={['#141F3D', '#22305A']}>
      {({ dark }) => {
        const c: Tones = dark ? NIGHT : DAY;
        const p = paintFor(dark);
        const dy = (height - 300) * 0.5;
        const air = (color: string, k: number) => mixColors(color, dark ? '#2A3763' : '#F8E8C8', k);
        // the rope stays above the title, however tall the picture is
        const up = rope ?? Math.min(dy, dy * 0.3);
        return (
          <>
            <Defs>
              <RadialGradient id="happened-glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.glow} stopOpacity={0.9} />
                <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="happened-light" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFC873" stopOpacity={dark ? 0.62 : 0.5} />
                <Stop offset="1" stopColor="#FFC873" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {dark ? <Path d={STARS} fill={p.star} opacity={0.85} /> : null}
            <G transform={`translate(${over} ${dy})`}>
              <Ellipse cx={128} cy={178} rx={190} ry={92} fill="url(#happened-glow)" />
              {/* the town, and the gate at the end of the street */}
              <Path d={TOWN.far} fill={air(c.town, 0.2)} />
              <Path d={TOWN.light} fill={air(c.townLight, 0.2)} />
              <Path d={TOWN.shade} fill={air(c.townShade, 0.3)} />
              <Path d="M170 192 C173 166 173 140 170 118 L172.500 117.500 C176.500 140 177 166 175.500 192 Z M157 192 C158.500 174 157 152 154.300 133 L156 132.600 C160 152 162 174 161 192 Z" fill={air(p.trunk, 0.72)} />
              <Path d={PALMS[0].far + PALMS[1].far} fill={air(c.palmShade, 0.62)} />
              <Path d={PALMS[0].near + PALMS[1].near} fill={air(c.palm, 0.55)} />
              <Path d={TOWN.wall} fill={air(c.townShade, 0.45)} />
              <Path d={TOWN.gate} fill={c.town} />
              <Path d={TOWN.gateShade} fill={c.townShade} />
              <Path d={TOWN.gateLight} fill={c.townLight} />
              <Path d={TOWN.stones} fill={c.townShade} opacity={0.6} />
              <Path d={TOWN.arch} fill={dark ? '#A97A56' : '#FFE9BE'} />
              <Path d={TOWN.archRim} fill={c.townShade} />
              <Path d={TOWN.windows} fill={dark ? c.townLight : c.townDoor} opacity={dark ? 0.9 : 0.35} />
              <Path d={TOWN.slit} fill={c.townShade} />
              {/* the street */}
              <Path d="M-10 190 C60 186 140 185 200 186 C260 187 320 190 400 192 V520 H-10 Z" fill={c.streetFar} />
              <Path d="M-10 206 C50 198 130 194 210 194 C280 194 330 198 400 204 V520 H-10 Z" fill={c.street} />
              <Path d={PAVING.under} fill={c.slabShade} opacity={0.55} />
              <Path d={PAVING.top} fill={c.slab} opacity={0.9} />
              {STALLS.slice().reverse().map(s => {
                const t = (color: string) => air(color, s.air);
                return (
                  <G key={s.id}>
                    <Path d={s.back} fill={t(dark ? '#8A5A3C' : c.insideLight)} />
                    <Path d={s.posts} stroke={t(p.woodShade)} strokeWidth={s.post} />
                    <Path d={s.fruit} fill={t(c.orange)} />
                    <Path d={s.other} fill={t(s.dye === 'mint' ? c.gold : c.mintShade)} />
                    <Path d={s.table} fill={t(shadeOf(c, s.dye))} />
                    <Path d={s.edge} fill={t(p.woodLight)} />
                    <Path d={s.cloth.slope[0]} fill={t(c[s.dye])} />
                    <Path d={s.cloth.slope[1]} fill={t(c.cream)} />
                    <Path d={s.cloth.hem[0]} fill={t(shadeOf(c, s.dye))} />
                    <Path d={s.cloth.hem[1]} fill={t(c.creamShade)} />
                  </G>
                );
              })}
              {/* the stable */}
              <Path d={`M264 ${5 - Math.max(0, dy)} H400 V223 H264 Z`} fill={c.wall} />
              <Path d={`M264 ${5 - Math.max(0, dy)} H268 V223 H264 Z`} fill={c.wallLight} />
              <Rect x={259} y={-1 - Math.max(0, dy)} width={150} height={8} rx={3.500} fill={c.wallLight} />
              <Path d={NEAR.under} fill={c.wallShade} />
              <Path d={NEAR.slope[0]} fill={c.red} />
              <Path d={NEAR.slope[1]} fill={c.cream} />
              <Path d={NEAR.hem[0]} fill={c.redShade} />
              <Path d={NEAR.hem[1]} fill={c.creamShade} />
              <Path d="M283 126 V160" stroke={c.rope} strokeWidth={1.500} strokeLinecap="round" />
              <Path d={GARLIC} fill={BRIGHT.cream} opacity={dark ? 0.8 : 1} />
              <Path d={GARLIC_SHADE} fill={c.creamShade} />
              <Path d="M271 196 h9 v4.500 h-9 Z M282 196 h7 v4.500 h-7 Z M275 202.500 h10 v4.500 h-10 Z M287 202.500 h5 v4.500 h-5 Z M271 209 h6 v4.500 h-6 Z M279 209 h9 v4.500 h-9 Z" fill={c.brick} opacity={0.75} />
              <Ellipse cx={336} cy={223.500} rx={74} ry={4} fill={p.shadow} />
              <Path d="M304 76 H378 V220 H304 Z" fill={c.inside} />
              <Path d="M304 176 V150 C312 138 326 142 334 132 C346 120 364 124 378 112 V176 Z" fill={c.hay} opacity={0.55} />
              <Ellipse cx={352} cy={104} rx={44} ry={40} fill="url(#happened-light)" opacity={dark ? 0.9 : 0.35} />
              <Path d="M298 74 H304 V220 H298 Z M378 74 H384 V220 H378 Z" fill={p.wood} />
              <Path d="M293.500 68 H388.500 A1.500 1.500 0 0 1 390 69.500 V74 H292 V69.500 A1.500 1.500 0 0 1 293.500 68 Z" fill={p.woodLight} />
              <Path d="M292 73.500 H390 V75 A1.500 1.500 0 0 1 388.500 76.500 H293.500 A1.500 1.500 0 0 1 292 75 Z" fill={p.woodShade} />
              {/* the donkey and his door */}
              <Path d="M322 150 C330 128 352 118 364 128 C376 142 378 160 378 178 H322 Z" fill={COAT.shade} />
              <Path d="M300 176 H382 V219 H300 Z" fill={p.wood} />
              <Path d="M316.500 181 V219 M333 181 V219 M349.500 181 V219 M366 181 V219" stroke={p.woodLine} strokeWidth={1.600} />
              <Path d="M302 211.500 L379.500 186.500 L380.500 193 L303 218 Z" fill={p.woodShade} />
              <Rect x={296} y={173} width={90} height={8} rx={3} fill={p.woodLight} />
              <Rect x={291} y={218} width={100} height={6.500} rx={3} fill={p.stone} />
              <Path d="M291 221.500 H391 A3 3 0 0 1 388 224.500 H294 A3 3 0 0 1 291 221.500 Z" fill={p.stoneShade} />
              <Foot x={302} y={172} />
              <Foot x={362} y={172} />
              <G transform={`translate(332 ${won ? 140 : 142}) scale(0.88)`}>
                <Head laugh={won} />
              </G>
            </G>
            {/* the rope of lamps */}
            <G transform={`translate(${over} ${up})`}>
              {dark ? <Path d="M158 24 A11 11 0 1 0 169 40 A9.200 9.200 0 0 1 158 24 Z" fill={p.light} /> : null}
              <Path d="M266 48 C224 67 120 74 -10 30" stroke={c.rope} strokeWidth={1.600} fill="none" />
              <Lamp x={212} y={61.500} kind={2} glass={c.red} shade={c.redShade} lit={won} />
              <Lamp x={174} y={63.500} kind={0} glass={c.gold} shade={c.goldShade} lit />
              <Lamp x={136} y={61.500} kind={1} glass={c.mint} shade={c.mintShade} lit={won} />
              <Lamp x={98} y={57} kind={2} glass={c.blue} shade={c.blueShade} lit={won || dark} />
            </G>
            <G transform={`translate(${over} ${dy})`}>
              {/* the storyteller's rug */}
              <Path d={RUG_ART.fringe} stroke={dark ? c.creamShade : c.goldShade} strokeWidth={1.400} strokeLinecap="round" />
              <Path d={RUG_ART.whole} fill={c.red} stroke={c.red} strokeWidth={2} strokeLinejoin="round" />
              <Path d={RUG_ART.ends} fill={c.gold} />
              <Path d={RUG_ART.teeth} fill={c.cream} />
              <Path d={RUG_ART.field} fill={c.redShade} />
              <Path d={RUG_ART.big} fill={c.cream} />
              <Path d={RUG_ART.mid} fill={c.blue} />
              <Path d={RUG_ART.small} fill={c.gold} />
              <Path d={RUG_ART.between} fill={c.gold} />
              {dark ? <Ellipse cx={160} cy={208} rx={110} ry={30} fill="url(#happened-light)" opacity={won ? 0.75 : 0.45} /> : null}
              <Cushion x={165} y={203} s={1.12} dye="gold" trim={c.red} c={c} p={p} />
              <Scroll x={164} y={188} c={c} />
              <Cushion x={112} y={209} s={0.9} dye="mint" trim={c.cream} turn={-3} c={c} p={p} />
              <Cushion x={222} y={210} s={0.9} dye="blue" trim={c.cream} turn={3} c={c} p={p} />
              <Figs x={58} y={222} p={p} />
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
}
