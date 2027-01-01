// Mustard Seed: a walled kitchen garden in the morning. Pots along the foot of the wall, beans on their poles, a can of
// water, a lizard getting warm on the stones, and a gate to the hill, where somebody's very small seed grew up a long
// time ago. In the evening the lamp on the gatepost is lit. Won: the birds of the air have come, and nearly all of them
// have found a branch.
//
// On the page the bed covers the foot of the wall, and it is green where your pal stands in front of it. `ground` is how
// far down that foot is, for a page that knows; a little under the top of the bed is right. Where there is less room, the
// hill sinks behind the wall, so that the whole tree can still be seen.

import React from 'react';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { stream } from '../day';
import { BRIGHT, paintFor, type Paint } from '../paint';
import { put, spot } from './brush';
import { caps, LEAF, leaves, masses, mirrored, type Masses } from './foliage';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  low: '#FBD79A',
  haze: '#EFE3C2',
  far: '#DDE0BC',
  hill: '#CBD6A3',
  hillLight: '#D8DFB2',
  hillShade: '#B7C78B',
  path: '#F0E0B8',
  joint: '#B9AC92',
  stoneA: '#DAD0BC',
  stoneB: '#CFC3AB',
  stoneC: '#E4DBC9',
  cope: '#EBE3D2',
  copeShade: '#C6BAA2',
  lawn: '#C2CE9A',
  cane: '#C79D68',
  tin: '#7FB3B5',
  tinShade: '#5F9698',
  tinLight: '#B9DCDA',
  lizard: '#5E9F7B',
  lizardLight: '#9CCBA2',
  lizardShade: '#4A8464',
  hollow: '#5B4130',
  flock: '#8A7F74',
  bed: '#C4A583',
};
const NIGHT: typeof DAY = {
  low: '#46598F',
  haze: '#26365F',
  far: '#22345A',
  hill: '#264459',
  hillLight: '#2D4D61',
  hillShade: '#1E394D',
  path: '#4A5A76',
  joint: '#2E3854',
  stoneA: '#566079',
  stoneB: '#4B5570',
  stoneC: '#626C86',
  cope: '#6E7893',
  copeShade: '#3F4964',
  lawn: '#21405A',
  cane: '#8A6A48',
  tin: '#4F7F8C',
  tinShade: '#3A6472',
  tinLight: '#7FA9B3',
  lizard: '#4B8A78',
  lizardLight: '#7BB09A',
  lizardShade: '#376A5E',
  hollow: '#1F1A24',
  flock: '#8C97B8',
  bed: '#2F3650',
};
type Tones = typeof DAY;

const n1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ the great tree ------------------------------ */

// It stands on (0, 0). First the whole crown in its shade, then every mass of leaves again, smaller and toward the light.
const CROWN: Masses = [[-66, -60, 25], [-44, -84, 28], [-14, -99, 31], [22, -98, 31], [52, -80, 29], [70, -56, 24], [2, -66, 38], [-32, -56, 27], [38, -52, 27], [-80, -46, 15], [84, -40, 14]];
const FACE: Masses = [[-69, -65, 20], [-48, -89, 23], [-18, -105, 25], [17, -104, 25], [46, -87, 23], [64, -64, 18], [-10, -74, 24], [25, -70, 20], [-40, -62, 18]];
const TREE = {
  shade: masses(CROWN) + leaves(CROWN, 4, 6, 0, 4.4),
  face: masses(FACE) + leaves(FACE, 8, 7, 0, 3.6),
  light: caps(FACE) + leaves(FACE, 15, 3, 3.2, 5),
};

function GreatTree({ c, p, won }: { c: Tones; p: Paint; won: boolean }) {
  return (
    <>
      <Ellipse cx={8} cy={3} rx={74} ry={7} fill={p.shadow} />
      <Path d={TREE.shade} fill={p.leafShade} />
      {/* a trunk that took its time */}
      <Path d="M-34 5 C-22 2 -15 -5 -13 -16 C-12 -24 -16 -31 -26 -36 C-36 -41 -46 -44 -54 -52 L-50 -56 C-42 -50 -32 -48 -23 -44 C-22 -52 -26 -62 -33 -70 L-28 -73 C-19 -66 -14 -56 -11 -45 C-7 -55 -5 -68 -6 -82 L1 -83 C4 -70 5 -58 5 -46 C11 -54 20 -62 32 -68 L35 -63 C26 -57 18 -49 15 -40 C26 -45 40 -47 54 -54 L57 -49 C44 -41 30 -38 20 -31 C14 -26 14 -18 16 -11 C19 -3 27 3 40 5 C30 8 22 7 15 4 C10 8 3 8 -2 5 C-10 9 -24 8 -34 5 Z" fill={p.trunk} />
      <Path d="M5 -46 C11 -54 20 -62 32 -68 L35 -63 C26 -57 18 -49 15 -40 C26 -45 40 -47 54 -54 L57 -49 C44 -41 30 -38 20 -31 C14 -26 14 -18 16 -11 C19 -3 27 3 40 5 C30 8 22 7 15 4 C10 8 3 8 -2 5 C5 0 8 -8 7 -18 C6 -28 2 -36 5 -46 Z" fill={p.trunkShade} />
      <Path d="M-8 -12 C-7 -20 -9 -27 -13 -33 M-2 -4 C0 -14 -1 -24 -4 -32" stroke={p.trunkShade} strokeWidth={1.500} strokeLinecap="round" fill="none" />
      <Path d="M-2.500 -20 C-2.500 -26 6 -26 6.500 -20 C7 -14 -2 -13.500 -2.500 -20 Z" fill={c.hollow} />
      {/* somebody hung a swing on it */}
      <Path d="M-52 -50 L-51 -11 M-42 -46 L-41 -11" stroke={p.boardShade} strokeWidth={1.300} />
      <Path d="M-54 -11.500 H-38 V-8.500 H-54 Z" fill={p.woodLight} stroke={p.woodLight} strokeWidth={1} strokeLinejoin="round" />
      <Path d={TREE.face} fill={p.leaf} />
      <Path d={TREE.light} fill={p.leafLight} stroke={p.leafLight} strokeWidth={1.200} strokeLinejoin="round" />
      {won ? <Path d="M-31 -40 C-31 -33 -15 -33 -15 -40 C-20 -38 -26 -38 -31 -40 Z" fill={p.woodLine} /> : null}
    </>
  );
}

/* ------------------------------ the birds of the air ------------------------------ */

const BIRD = {
  coat: 'M-10.400 -2.800 L-4.800 -5.600 C-3.600 -8 -1.200 -8.600 0.400 -9.400 C1 -12.200 4 -13.400 6.300 -12.200 C8.500 -11 8.700 -8.200 7.200 -6 C5.600 -2.400 2.800 -0.400 -0.600 -0.400 C-3 -0.400 -4.800 -1 -5.800 -2.200 L-9.400 -0.800 Z',
  wing: 'M-4.600 -3.800 C-2.600 -7.200 1.600 -7.400 3.400 -5.200 C1.800 -2 -1.800 -1.200 -5.200 -2.400 Z',
  beak: 'M7.900 -10 L11 -8.700 L7.800 -7.700 Z',
  eye: 'M4.400 -9.800 C4.400 -10.900 6 -10.900 6 -9.800 C6 -8.700 4.400 -8.700 4.400 -9.800 Z',
};
/** In the air: its two wings up, its tail behind it. */
const FLYING = {
  coat: 'M-10 1 L-4.600 -1.600 C-2 -4 3 -5 5.800 -3.800 C8 -5.400 11 -3.800 10.800 -1.200 C10.400 2.600 4 4.600 -0.600 3 L-5 1.800 L-9.400 3.200 Z',
  wing: 'M-2.600 -1.400 C-5 -7 -3.400 -12.600 0.800 -15.400 C4 -11.600 5 -5.400 3.200 -1 C1.400 0.400 -1.200 0.200 -2.600 -1.400 Z',
  beak: 'M10.400 -2.600 L13.600 -1.400 L10.400 -0.400 Z',
  eye: 'M7.200 -2.200 C7.200 -3.300 8.800 -3.300 8.800 -2.200 C8.800 -1.100 7.200 -1.100 7.200 -2.200 Z',
};
const COATS = [['#4F93C4', '#3A76A4'], ['#D9735F', '#B9573F'], ['#FFFBF2', '#DED7CA'], ['#F2C462', '#D39B36'], ['#8A6BB0', '#6D5192']] as const;
type Bird = readonly [coat: number, x: number, y: number, size: number, look: 1 | -1, flying?: 1];
/** Where they sit: along the top, on the two big limbs, on the swing. The last three are still on their way. */
const BIRDS: readonly Bird[] = [
  [0, -60, -101, 1, 1], [2, -30, -126, 1.050, 1], [1, 4, -126, 1, -1], [3, 34, -112, 0.950, -1], [4, 62, -89, 0.950, -1], [2, 66, -58, 0.950, -1],
  [3, -88, -62, 0.950, 1], [1, -46, -55, 0.900, 1], [0, 44, -52, 0.950, -1], [4, -20, -74, 0.950, 1], [0, 14, -84, 0.900, -1], [1, -66, -76, 0.850, -1], [2, 40, -76, 0.900, 1], [3, -46, -12, 0.900, 1],
  [2, -22, -41, 0.800, 1],
  [1, -186, -86, 1, 1, 1], [3, -160, -60, 0.900, 1, 1],
];
function flock(part: keyof typeof BIRD, coat?: number): string {
  return BIRDS.filter(b => coat === undefined || b[0] === coat)
    .map(([, x, y, size, look, flying]) => {
      const d = (flying ? FLYING : BIRD)[part];
      return put(look < 0 ? mirrored(d) : d, x, y, flying ? -12 : 0, size);
    })
    .join('');
}
const FLOCK = { coats: COATS.map((_, i) => flock('coat', i)), wings: COATS.map((_, i) => flock('wing', i)), beaks: flock('beak'), eyes: flock('eye') };

/* ------------------------------ the wall ------------------------------ */

/** How far down the top of the wall is, and its foot. It climbs a little, as the hill does; the gate is from 205 to 245. */
const wallTop = (x: number) => (x < 225 ? 207 - x * 0.05 : 196 - (x - 225) * 0.1);
const wallFoot = (x: number) => 238 - x * 0.02;
/** Stones in rows, none quite like the next, in three tones, and the flat ones along the top. */
function masonry(x0: number, x1: number, seed: number) {
  const next = stream(seed);
  const out = { a: '', b: '', c: '', cope: '', under: '' };
  const tones = ['a', 'b', 'a', 'c', 'b', 'a'] as const;
  const row = 9.4;
  for (let r = 0; r < 6; r++) {
    for (let x = x0 - next() * 10; x < x1; ) {
      const w = 11 + next() * 15;
      const [l, e] = [Math.max(x0, x) + 0.7, Math.min(x1, x + w) - 0.7];
      x += w;
      const y = wallTop((l + e) / 2) + 3.4 + r * row;
      if (e - l < 4 || y > wallFoot(l) - 3) continue;
      const h = Math.min(row - 1.4, wallFoot(l) - y);
      const lean = (next() - 0.5) * 1.6;
      const q = Math.min(3, h / 2.4);
      out[tones[Math.floor(next() * 6)]] += `M${n1(l + q)} ${n1(y)}L${n1(e - q)} ${n1(y + lean * 0.3)}Q${n1(e)} ${n1(y)} ${n1(e)} ${n1(y + q)}L${n1(e - 0.4)} ${n1(y + h - q)}Q${n1(e)} ${n1(y + h)} ${n1(e - q)} ${n1(y + h)}L${n1(l + q)} ${n1(y + h)}Q${n1(l)} ${n1(y + h)} ${n1(l)} ${n1(y + h - q)}L${n1(l + 0.3)} ${n1(y + q)}Q${n1(l)} ${n1(y)} ${n1(l + q)} ${n1(y)}Z`;
    }
  }
  for (let x = x0; x < x1 - 4; ) {
    const e = Math.min(x1, x + 20 + next() * 14);
    const [y, z] = [wallTop(x) - 2 + next() * 0.8, wallTop(e) - 2];
    out.cope += `M${n1(x + 1.6)} ${n1(y - 1.6)}L${n1(e - 2)} ${n1(z - 1.6)}Q${n1(e - 0.4)} ${n1(z - 1.2)} ${n1(e - 0.4)} ${n1(z + 0.6)}Q${n1(e - 0.4)} ${n1(z + 3)} ${n1(e - 2)} ${n1(z + 3)}L${n1(x + 1.6)} ${n1(y + 3)}Q${n1(x + 0.2)} ${n1(y + 3)} ${n1(x + 0.2)} ${n1(y + 0.8)}Q${n1(x + 0.2)} ${n1(y - 1.4)} ${n1(x + 1.6)} ${n1(y - 1.6)}Z`;
    x = e;
  }
  out.under = `M${x0} ${n1(wallTop(x0) + 1)}L${x1} ${n1(wallTop(x1) + 1)}V${n1(wallTop(x1) + 4)}L${x0} ${n1(wallTop(x0) + 4)}Z`;
  return out;
}
const WEST = masonry(-12, 200, 21);
const EAST = masonry(250, 404, 5);
const WALL = { body: `M-12 ${n1(wallTop(-12))}L200 ${n1(wallTop(200))}V${n1(wallFoot(200))}L-12 ${n1(wallFoot(-12))}ZM250 ${n1(wallTop(250))}L404 ${n1(wallTop(404))}V${n1(wallFoot(404))}L250 ${n1(wallFoot(250))}Z`, a: WEST.a + EAST.a, b: WEST.b + EAST.b, c: WEST.c + EAST.c, cope: WEST.cope + EAST.cope, under: WEST.under + EAST.under };

/** A vine on the wall, where your pal stands in front of it. */
const VINE: Masses = [[274, 208, 11], [288, 197, 14], [307, 190, 17], [328, 192, 17], [345, 203, 14], [318, 208, 20], [296, 216, 16], [342, 219, 14], [270, 223, 12], [314, 224, 18]];
const VINE_FACE: Masses = [[286, 193, 10], [304, 186, 12.500], [325, 188, 12.500], [343, 199, 10], [272, 205, 7.500], [314, 203, 13], [294, 211, 11]];
const VINES = { shade: masses(VINE) + leaves(VINE, 31, 5), face: masses(VINE_FACE) + leaves(VINE_FACE, 33, 7, 0, 3.8), light: caps(VINE_FACE) + leaves(VINE_FACE, 37, 2, 3.2, 5) };

/* ------------------------------ what stands along it ------------------------------ */

type At = { x: number; y: number; s?: number };
const at = ({ x, y, s = 1 }: At) => `translate(${x} ${y}) scale(${s})`;

/** A clay pot, about 20 wide, with something coming up in it. */
function Pot({ kind, p, ...place }: At & { kind: 'sprout' | 'herb' | 'flower'; p: Paint }) {
  return (
    <G transform={at(place)}>
      {kind === 'sprout' ? (
        <>
          <Path d="M0 -17 C0 -21 0.500 -24 0 -27" stroke={p.leafShade} strokeWidth={1.800} strokeLinecap="round" fill="none" />
          <Path d="M0 -25 C-5 -25 -8.500 -28 -8.500 -32.500 C-3.500 -32.500 0 -29.500 0 -25 Z" fill={p.leaf} />
          <Path d="M0 -25 C0.500 -30 4 -33 9 -33 C9 -28 5 -25 0 -25 Z" fill={p.leafLight} />
        </>
      ) : kind === 'herb' ? (
        <>
          <Path d="M-9 -16 C-13 -20 -11 -26 -6 -26 C-6 -31 2 -33 4 -28.500 C9 -30 13 -25 10 -20.500 C12 -18 10 -15.500 8 -15.500 Z" fill={p.leafShade} />
          <Path d="M-8.500 -19 C-11 -22 -9 -25 -5.500 -24.600 C-5 -29 1 -30.500 2.500 -26.500 C0 -26 -1.500 -24 -1 -21.500 C-4 -22.500 -7 -21.500 -8.500 -19 Z" fill={p.leafLight} />
        </>
      ) : (
        <>
          <Path d="M-3 -16 C-4 -22 -6 -25 -7 -28 M1 -16 C1 -23 1 -28 1.500 -32 M4 -16 C5 -21 7 -24 8.500 -26" stroke={p.leafShade} strokeWidth={1.600} strokeLinecap="round" fill="none" />
          <Path d={spot(-7.200, -29.500, 3.200) + spot(1.600, -33.500, 3.600) + spot(9, -27.500, 3)} fill={BRIGHT.gold} />
          <Path d={spot(-7.200, -29.500, 1.100) + spot(1.600, -33.500, 1.300) + spot(9, -27.500, 1)} fill={p.woodShade} />
        </>
      )}
      <Path d="M-9 -14 H9 L6.800 -2 Q6.500 0 4.500 0 H-4.500 Q-6.500 0 -6.800 -2 Z" fill={p.roof} />
      <Path d="M3.500 -14 H9 L6.800 -2 Q6.500 0 4.500 0 H-1.500 C2.500 -3 4.200 -8 3.500 -14 Z" fill={p.roofShade} />
      <Path d="M-10.500 -18 H10.500 Q11.300 -18 11.200 -17 L10.700 -14 Q10.500 -13 9.500 -13 H-9.500 Q-10.500 -13 -10.700 -14 L-11.200 -17 Q-11.300 -18 -10.500 -18 Z" fill={p.roofLight} />
    </G>
  );
}

function WateringCan({ c, p, ...place }: At & { c: Tones; p: Paint }) {
  return (
    <G transform={at(place)}>
      <Ellipse cx={0} cy={0} rx={17} ry={3} fill={p.shadow} />
      <Path d="M-8 -17 C-8 -29 8 -29 8.500 -17" stroke={c.tinShade} strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <Path d="M9.500 -14 C17 -16 18 -5 9.500 -4.500" stroke={c.tinShade} strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <Path d="M-9 -5 L-21 -18.500 L-18.500 -20.500 L-9 -11.500 Z" fill={c.tinShade} />
      <Path d="M-24 -17 L-17 -23 L-15.800 -21.400 L-22.600 -15.400 Z" fill={c.tinLight} stroke={c.tinLight} strokeWidth={1.600} strokeLinejoin="round" />
      <Path d="M-10 -17 H10 V-3 Q10 0 7 0 H-7 Q-10 0 -10 -3 Z" fill={c.tin} />
      <Path d="M4.500 -17 H10 V-3 Q10 0 7 0 H-2 C3 -3 5 -9 4.500 -17 Z" fill={c.tinShade} />
      <Path d="M-11 -18.500 H11 V-15.500 H-11 Z" fill={c.tinLight} stroke={c.tinLight} strokeWidth={1} strokeLinejoin="round" />
      <Path d="M-6.500 -12 V-5" stroke={c.tinLight} strokeWidth={1.800} strokeLinecap="round" />
    </G>
  );
}

/** Four canes tied at the top, and beans that have nearly reached it. It stands on (0, 0). */
const BEAN = 'M0 0 C-4 -1 -7 -4.500 -6.500 -9 C-2 -9 1.500 -5 0 0 Z';
const BEANS = {
  back: [[-9, -24, -30], [4, -34, 40], [-2, -56, -20], [10, -18, 60], [1, -74, 30]].map(([x, y, a]) => put(BEAN, x, y, a, 1.050)).join(''),
  front: [[-13, -10, -10], [-11, -32, 50], [-7, -46, -40], [-4, -64, 20], [13, -12, 10], [9, -42, 80], [5, -60, 70], [2, -84, -10], [0, -22, 20], [15, -28, 30]].map(([x, y, a]) => put(BEAN, x, y, a, 1)).join(''),
  pods: 'M-15 -20C-16 -16 -16 -13 -14.500 -10M8 -34C7.500 -30 8 -27 9.500 -24M-3 -40C-4 -36 -4 -33 -2.500 -30M12 -46C12.500 -42 12 -40 11 -37',
};
function Beanpoles({ c, p, ...place }: At & { c: Tones; p: Paint }) {
  return (
    <G transform={at(place)}>
      <Ellipse cx={0} cy={0} rx={24} ry={3.600} fill={p.shadow} />
      <Path d="M7 -2L-3 -104M-8 -3L4 -104" stroke={p.woodShade} strokeWidth={2} strokeLinecap="round" />
      <Path d={BEANS.back} fill={p.leafShade} />
      <Path d="M-19 0L4 -106M19 0L-4 -106" stroke={c.cane} strokeWidth={2.600} strokeLinecap="round" />
      <Path d="M-17 -2C-8 -14 -12 -24 -8 -34C-2 -48 -8 -58 -2 -70C1 -78 0 -86 1 -94M17 -2C10 -14 16 -24 11 -38C6 -52 8 -62 3 -76" stroke={p.leafShade} strokeWidth={1.500} strokeLinecap="round" fill="none" />
      <Path d="M-4 -95L4 -92M-4 -92L4 -95" stroke={p.boardLight} strokeWidth={2} strokeLinecap="round" />
      <Path d={BEANS.front} fill={p.leaf} />
      <Path d={BEANS.pods} stroke={p.leafLight} strokeWidth={2.200} strokeLinecap="round" fill="none" />
      <Path d={spot(-9, -52, 2.200) + spot(7, -68, 2.200) + spot(-15, -28, 2) + spot(3, -44, 2) + spot(16, -20, 2)} fill={BRIGHT.red} />
    </G>
  );
}

/** Flat on the warm stones, looking left, with nowhere to be. */
function Lizard({ c, ...place }: At & { c: Tones }) {
  return (
    <G transform={`${at(place)} rotate(-8)`}>
      <Path d="M-7 -2C-8 -6 -11 -6.500 -13 -8M-6 2.500C-7 6 -10 6.500 -12 8.500M4 -2C4 -6 7 -7 7.500 -9.500M4 2.500C4 6 6.500 7 6.500 9.500" stroke={c.lizardShade} strokeWidth={1.900} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M-17.500 0C-17.500 -3.600 -12 -4.600 -9 -2.600C-4 -4 3 -3.800 7 -2.200C14 -1.500 19 -3 23 -6.500C25 -8 26.500 -6.500 25 -5C20 0.500 14 2.600 8 2.400C3 4.200 -4 4.400 -9 2.800C-12 4.600 -17.500 3.600 -17.500 0Z" fill={c.lizard} />
      <Path d="M-8 0H6C11 0.300 16 -0.700 20 -3.500" stroke={c.lizardLight} strokeWidth={1.500} strokeLinecap="round" fill="none" />
      <Path d={spot(-13.500, -2, 1) + spot(-13.500, 2, 1)} fill={BRIGHT.ink} />
    </G>
  );
}

/** A wooden gate between two posts of stone, with the hill behind it, and a lamp on one of them. */
function Gate({ c, p, dark, lamp }: { c: Tones; p: Paint; dark: boolean; lamp: boolean }) {
  return (
    <>
      <Path d="M208 236V191C213 185 219 182.500 225 182.500C231 182.500 237 185 242 191V236Z" fill={p.wood} />
      <Path d="M236.500 186C238.500 187.300 240.500 189 242 191V236H236.500Z" fill={p.woodShade} />
      <Path d="M214.700 187V236M221.500 184V236M228.500 184V236M235.300 187V236" stroke={p.woodLine} strokeWidth={1.300} />
      <Path d="M208 200H242M208 226H242M209.500 225L240.500 201" stroke={p.woodLight} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={212.500} cy={213} r={1.700} fill={p.woodLine} />
      <Path d="M197 238V184H208V238ZM243 237.500V181H254V237.500Z" fill={c.stoneA} />
      <Path d="M204 238V184H208V238ZM250 237.500V181H254V237.500Z" fill={c.stoneB} />
      <Path d="M197 196H203M201 208H208M197 220H204M243 194H249M247 206H254M243 218H250" stroke={c.joint} strokeWidth={1.300} strokeLinecap="round" />
      <Path d="M195.500 180H209.500V184.500H195.500ZM241.500 177H255.500V181.500H241.500Z" fill={c.cope} stroke={c.cope} strokeWidth={1.600} strokeLinejoin="round" />
      {lamp ? (
        <>
          <Path d="M245 174.500H252L251 165.500H246Z" fill={dark ? '#FFD98A' : '#FBF0D4'} />
          {dark ? <Path d="M248.500 167C250.300 169.300 250.800 170.500 250.800 171.600A2.300 2.300 0 0 1 246.200 171.600C246.200 170.500 246.700 169.300 248.500 167Z" fill="#FFF6DC" /> : null}
          <Path d="M244.500 165.700L248.500 161.500L252.500 165.700ZM244.500 174H252.500V176.500H244.500Z" fill={p.trunkShade} stroke={p.trunkShade} strokeWidth={0.800} strokeLinejoin="round" />
        </>
      ) : null}
    </>
  );
}

/** Rows of green in the two beds on this side of the path. They fade into the page. */
const ROWS = (() => {
  let d = '';
  [252, 264, 279].forEach((y, r) => {
    const step = 15 + r * 4;
    for (let x = 6 + r * 3; x < 385; x += step) {
      if (Math.abs(x - 226) < 34 + r * 9) continue;
      d += put(LEAF, x - 3 - r * 0.4, y, 30, 1.100 + r * 0.250) + put(LEAF, x + 3 + r * 0.4, y, -30, 1.100 + r * 0.250);
    }
  });
  return d;
})();

const STARS = [[24, 30, 1.100], [92, 24, 1.200], [134, 46, 1], [168, 20, 1.100], [232, 24, 1], [258, 12, 0.900], [378, 18, 1.100], [84, 72, 0.900], [18, 84, 1], [140, 92, 1], [176, 104, 0.900], [226, 96, 0.900]] as const;

export const MustardScene = React.memo(function MustardScene({ height = 300, mood = 'play', ground }: SceneProps & { ground?: number }) {
  const won = mood === 'won';
  return (
    <SceneFrame name="mustard" height={height} day={['#F6E3C0', '#FBEFD6']} night={['#141F3D', '#22305A']}>
      {({ dark }) => {
        const c = dark ? NIGHT : DAY;
        const p = paintFor(dark);
        const dy = ground === undefined ? (height - 300) * 0.44 : ground - 232;
        const sink = Math.max(0, Math.min(26, -dy * 0.4));
        const sunY = n1(Math.max(62, 36 - dy));
        // (on the smallest phones the title is where the lamp would be)
        const lamp = dy > -48;
        return (
          <>
            <Defs>
              <RadialGradient id="mustard-low" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.low} stopOpacity={dark ? 0.65 : 0.8} />
                <Stop offset="1" stopColor={c.low} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="mustard-lamp" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFC873" stopOpacity={0.8} />
                <Stop offset="0.400" stopColor="#F2A04C" stopOpacity={0.300} />
                <Stop offset="1" stopColor="#F2A04C" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {dark ? <Path d={STARS.map(([x, y, r]) => spot(x, y + dy * 0.5, r)).join('')} fill={p.star} opacity={0.85} /> : null}
            <G transform={`translate(0 ${n1(dy)})`}>
              <Ellipse cx={170} cy={156} rx={230} ry={86} fill="url(#mustard-low)" />
              {dark ? null : <Circle cx={200} cy={sunY} r={25} fill={p.light} opacity={0.300} />}
              {dark ? <Path transform={`translate(200 ${sunY})`} d="M4 -14.500A15 15 0 1 0 13.500 6.500A12.500 12.500 0 0 1 4 -14.500Z" fill={p.light} /> : <Circle cx={200} cy={sunY} r={15.500} fill={p.light} />}
              {/* two or three who have heard about it */}
              {won ? null : <Path d="M134 92q4 -4.500 7 0q3 -4.500 7 0M152 83q3.500 -4 6 0q2.500 -4 6 0M160 97q3 -3.500 5 0q2 -3.500 5 0" stroke={c.flock} strokeWidth={1.600} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
              {/* hills beyond hills */}
              <Path d="M-10 520V150C24 136 62 132 96 142C130 152 160 142 196 136C250 128 330 140 400 128V520Z" fill={c.haze} />
              <Path d="M-10 520V172C40 158 92 156 140 164C190 172 240 158 400 150V520Z" fill={c.far} />
              <G transform={`translate(0 ${n1(sink)})`}>
                <Path d="M-10 520V198C60 194 130 190 184 176C234 162 276 152 322 151C356 151 380 156 400 163V520Z" fill={c.hill} />
                <Path d="M184 176C234 162 276 152 322 151C296 158 262 168 246 184C240 190 238 200 240 212H120C140 204 164 190 184 176Z" fill={c.hillLight} />
                <Path d="M330 151C360 152 382 157 400 163V212H282C318 200 352 186 352 168C352 160 343 154 330 151Z" fill={c.hillShade} />
                <Path d="M213 240C214 214 222 200 240 190C256 181 282 178 290 170C295 165 296 160 304 156L309 156.500C304 161 304 167 298 173C288 182 264 186 252 195C240 204 238 218 240 240Z" fill={c.path} />
              </G>
              <G transform={`translate(320 ${n1(153 + sink)}) scale(${n1((0.92 - sink * 0.006) * 100) / 100})`}>
                <GreatTree c={c} p={p} won={won} />
                {won ? (
                  <>
                    {COATS.map(([coat, wing], i) => (
                      <React.Fragment key={coat}>
                        <Path d={FLOCK.coats[i]} fill={coat} />
                        <Path d={FLOCK.wings[i]} fill={wing} />
                      </React.Fragment>
                    ))}
                    <Path d={FLOCK.beaks} fill={BRIGHT.beak} />
                    <Path d={FLOCK.eyes} fill={BRIGHT.ink} />
                  </>
                ) : null}
              </G>
              {/* the wall, and this side of it */}
              <Path d="M-10 520V236C120 230 280 230 400 228V520Z" fill={c.lawn} />
              <Path d={WALL.body} fill={c.joint} />
              <Path d={WALL.a} fill={c.stoneA} />
              <Path d={WALL.b} fill={c.stoneB} />
              <Path d={WALL.c} fill={c.stoneC} />
              <Path d={WALL.under} fill={c.copeShade} />
              <Path d={WALL.cope} fill={c.cope} />
              <Path d="M212 237H240C246 262 256 290 268 320L330 520H120L182 320C196 290 206 262 212 237Z" fill={c.path} />
              <Path d="M-10 246H196C188 266 176 292 162 320L90 520H-10ZM256 246H400V520H360L290 320C276 292 264 266 256 246Z" fill={c.bed} />
              <Path d={ROWS} fill={p.leaf} />
              <Gate c={c} p={p} dark={dark} lamp={lamp} />
              <Path d={VINES.shade} fill={p.leafShade} />
              <Path d={VINES.face} fill={p.leaf} />
              <Path d={VINES.light} fill={p.leafLight} stroke={p.leafLight} strokeWidth={1.100} strokeLinejoin="round" />
              <Path d={spot(283, 204, 2.300) + spot(304, 197, 2.400) + spot(337, 193, 2.300) + spot(350, 211, 2.200) + spot(277, 218, 2.200)} fill={BRIGHT.red} />
              {dark && lamp ? <Ellipse cx={248} cy={176} rx={110} ry={66} fill="url(#mustard-lamp)" /> : null}
              <Lizard x={175} y={213} s={0.78} c={c} />
              <WateringCan x={52} y={238} c={c} p={p} />
              <Pot x={85} y={238} kind="sprout" p={p} />
              <Pot x={109} y={239} s={1.1} kind="herb" p={p} />
              <Pot x={134} y={238} s={0.9} kind="flower" p={p} />
              <Beanpoles x={372} y={236} c={c} p={p} />
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
});
