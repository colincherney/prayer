'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The harvest things: a bale of hay, a sheaf of wheat and a pumpkin with a candle in it.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { put, spot } from '@/games/scenes/brush';
import { mirrored } from '@/games/scenes/foliage';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';

/* ------------------------------ the bale of hay ------------------------------ */

const STRAW = { light: '#F3DA93', face: '#E2BC62', shade: '#C99C45', line: '#A97E33', twine: '#8A6535', twineLight: '#A87F49' };
const PETAL = 'M-0.800 -1 C-1.300 -4 -2.900 -6.400 -2.900 -9.400 L-1.300 -8.600 L0 -11 L1.300 -8.600 L2.900 -9.400 C2.900 -6.400 1.300 -4 0.800 -1 Z';
const around = (d: string, n: number, turn = 0, s = 1) => Array.from({ length: n }, (_, i) => put(d, 0, 0, (i * 360) / n + turn, s)).join('');
const CORNFLOWER = { petals: around(PETAL, 7), heart: around(PETAL, 6, 20, 0.5) };
/** A cornflower that came in with the harvest. */
function Cornflower({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Path d={CORNFLOWER.petals} fill={P.blue} />
      <Path d={CORNFLOWER.heart} fill={P.blueShade} />
    </G>
  );
}

function HayFront() {
  return (
    <>
      {/* loose straws, round the edges */}
      <Path d="M-54 -90 l-7 -7.500 M-46 -94 l-1.500 -5 M-10 -95 l-7 -4 M5 -95 l4 -5 M41 -94 l8 -4.500 M57 -84 l7 -5.500 M-63 -48 l-6 -4.500 M-64 -20 l-5.500 3 M65 -44 l5 -3.500 M65 -14 l4.500 3.500 M-48 -3 l-7 2" stroke={STRAW.face} strokeWidth={2.100} strokeLinecap="round" />
      <Path d="M-64 -56 L-58 -89 Q-57 -95.500 -50 -96 Q-40 -97 -30.500 -93.500 Q-29.500 -93 -28.500 -93.500 Q0 -98.500 28.500 -93.500 Q29.500 -93 30.500 -93.500 Q40 -97 50 -96 Q57 -95.500 58 -89 L64 -56 Z" fill={STRAW.light} />
      <Path d="M-52 -87 l16 1 M-24 -91 l25 -1.500 M12 -86 l13 1 M37 -90 l14 -1 M-57 -73 l17 -1 M-20 -80 l11 0.800 M-2 -74 l26 -1.500 M36 -79 l21 1.500 M-21 -69 l14 -0.500" stroke={STRAW.face} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M-32 -61 L-29.500 -93 M32 -61 L29.500 -93" stroke={STRAW.twineLight} strokeWidth={3.400} strokeLinecap="round" />
      {/* the twine pulls it in, and the hay swells out between */}
      <Path d="M-65 -54 Q-65 -63 -56 -64 Q-43 -66 -33.500 -60.500 Q-32 -59.500 -30.500 -60.500 Q0 -68.500 30.500 -60.500 Q32 -59.500 33.500 -60.500 Q43 -66 56 -64 Q65 -63 65 -54 Q68.500 -32 65 -8 Q64 -1 56 -0.500 Q43 1 33.500 -3 Q32 -4 30.500 -3 Q0 2 -30.500 -3 Q-32 -4 -33.500 -3 Q-43 1 -56 -0.500 Q-64 -1 -65 -8 Q-68.500 -32 -65 -54 Z" fill={STRAW.face} />
      <Path d="M44 -65 Q50 -64.700 56 -64 Q65 -63 65 -54 Q68.500 -32 65 -8 Q64 -1 56 -0.500 Q43 1 33.500 -3 Q32 -4 30.500 -3 Q0 2 -30.500 -3 Q-32 -4 -33.500 -3 Q-40 -0.200 -48 0 C-10 -5 32 -8 43 -26 C49 -37 49 -51 44 -65 Z" fill={STRAW.shade} />
      <Path d="M-58 -27 l15 1 M-52 -12 l12 -1 M-25 -53 l21 1.300 M-12 -38 l27 -2 M-26 -21 l16 1 M8 -52 l11 1 M-3 -16 l20 1 M37 -33 l7 1" stroke={STRAW.shade} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M-24 -33 l15 -1 M12 -28 l15 1.200 M-4 -58 l13 -0.800 M37 -49 l7 -0.500" stroke={STRAW.light} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M50 -45 l12 1 M46 -24 l16 -1.300 M40 -10 l17 1 M4 -5.500 l18 -1" stroke={STRAW.line} strokeWidth={1.700} strokeLinecap="round" opacity={0.65} />
      <Path d="M-51 -47 C-44 -41 -36 -35 -23 -30 M-41 -39 C-40 -43 -38 -46 -36 -48" stroke={P.leafShade} strokeWidth={2.200} strokeLinecap="round" fill="none" />
      <Path d="M-32 -4 V-60 M32 -4 V-60" stroke={STRAW.twine} strokeWidth={3.400} strokeLinecap="round" />
      <Path d="M32 -55 C25 -63 18 -57 23 -52.500 C26 -50 30 -52 32 -55 C39 -63 46 -57 41 -52.500 C38 -50 34 -52 32 -55 Z M31.500 -54 L26 -42 M32.500 -54 L38.500 -43" stroke={STRAW.twine} strokeWidth={2.200} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Cornflower x={-52} y={-48} s={0.95} turn={-14} />
    </>
  );
}

/** The short side in front, its twine running across. */
function HaySide() {
  return (
    <>
      <Path d="M-32 -114 l-6 -6 M-10 -119 l-4 -5 M14 -119 l5 -5 M33 -112 l7 -5 M-37 -70 l-6 -3 M37 -93 l6 -4 M39 -30 l5 -3 M-38 -18 l-5.500 3" stroke={STRAW.face} strokeWidth={2.100} strokeLinecap="round" />
      <Cornflower x={38} y={-46} s={0.95} turn={10} />
      <Path d="M-38 -58 Q-37.500 -70 -36.500 -75.500 Q-36 -77 -36.500 -78.500 Q-38 -92 -35 -102.500 Q-34.500 -104 -35 -105.500 L-34 -113 Q-33 -119 -27 -119.500 Q0 -122 27 -119.500 Q33 -119 34 -113 L35 -105.500 Q34.500 -104 35 -102.500 Q38 -92 36.500 -78.500 Q36 -77 36.500 -75.500 Q37.500 -70 38 -58 Z" fill={STRAW.light} />
      <Path d="M-22 -114 v9 M-6 -117 v7 M12 -115 l-0.500 8 M-27 -99 l-0.500 14 M-12 -98 l0.500 9 M5 -100 v14 M22 -98 l0.700 10 M-20 -74 v8 M-2 -73 v6 M17 -74 l0.500 8" stroke={STRAW.face} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M-33 -104 Q0 -107 33 -104 M-34.800 -77 Q0 -80 34.800 -77" stroke={STRAW.twineLight} strokeWidth={3.400} strokeLinecap="round" fill="none" />
      <Path d="M-39 -54 Q-39 -64 -30 -65 Q0 -68 30 -65 Q39 -64 39 -54 Q41.500 -32 39 -8 Q38 -1 30 -0.500 Q0 1 -30 -0.500 Q-38 -1 -39 -8 Q-41.500 -32 -39 -54 Z" fill={STRAW.face} />
      <Path d="M20 -66 Q25 -65.700 30 -65 Q39 -64 39 -54 Q41.500 -32 39 -8 Q38 -1 30 -0.500 Q0 1 -24 -0.200 C0 -3 17 -10 22 -28 C25 -41 24 -54 20 -66 Z" fill={STRAW.shade} />
      {/* here the straws end: short, and every which way */}
      <Path d="M-29 -54 l6 1.500 M-16 -57 l5 -2 M-4 -54 l7 1 M9 -58 l6 1 M-31 -41 l5 -2 M-20 -45 l7 1.500 M-6 -41 l5 -2.500 M6 -46 l7 1 M-28 -28 l7 1.500 M-14 -31 l5 -2 M-1 -28 l7 0.500 M12 -33 l5 -2 M-31 -15 l5 -2 M-20 -18 l7 1.500 M-6 -15 l5 -2 M5 -19 l6 1 M-24 -6 l6 -1" stroke={STRAW.shade} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M-23 -49 l5 2 M2 -48 l-4 2.500 M-22 -35 l-5 2 M4 -36 l5 1.500 M-9 -23 l5 1.500 M-14 -10 l6 1" stroke={STRAW.light} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M25 -55 l6 1.500 M29 -41 l5 -2 M25 -30 l6 1 M24 -16 l6 -2 M14 -7 l7 1 M30 -7 l4 -1.500" stroke={STRAW.line} strokeWidth={1.700} strokeLinecap="round" opacity={0.65} />
    </>
  );
}

/* ------------------------------ the sheaf of wheat ------------------------------ */

/** Ripe wheat is redder than hay, so that the two do not melt into each other side by side. */
const RIPE = { light: '#F6CF86', face: '#E5AC57', mid: '#D4943F', shade: '#BC7C34' };
const GRAIN = 'M0 0 C-3.400 -1.800 -3.800 -6.400 -0.600 -10 C2.400 -7.600 2.800 -2.400 0 0 Z';
/** One ear, standing on (0, 0): its left grains, its right ones with the grain at the tip, and its beard. */
const EAR = {
  left: [0, 6.5, 13, 19.5].map(y => put(GRAIN, -0.8, -y, -24)).join(''),
  right: [0, 6.5, 13, 19.5].map(y => put(GRAIN, 0.8, -y, 26)).join('') + put(GRAIN, 0, -25, 0, 1.05),
  beard: 'M-4 -14 L-7 -27 M4 -14 L7 -27 M-2 -26 L-3.600 -38 M2 -26 L3.600 -38 M0 -33 L0 -42',
};
type Ears = readonly (readonly [x: number, y: number, turn: number, size: number])[];
const ears = (list: Ears, part: keyof typeof EAR) => list.map(([x, y, turn, size]) => put(EAR[part], x, y, turn, size)).join('');
const BEHIND: Ears = [[-16, -76, -26, 0.82], [-6, -82, -8, 0.84], [6, -81, 9, 0.84], [16, -75, 27, 0.8]];
const BEFORE: Ears = [[-18.5, -61, -33, 0.84], [18.5, -60, 34, 0.82], [-10, -66, -15, 0.9], [9.5, -65, 15, 0.9], [-0.5, -69, 0, 0.96]];
const WHEAT = {
  behind: ears(BEHIND, 'left') + ears(BEHIND, 'right'),
  beard: ears(BEHIND, 'beard') + ears(BEFORE, 'beard'),
  before: BEFORE.map(e => ({ x: e[0], left: ears([e], 'left'), right: ears([e], 'right') })),
};
function WheatSheaf() {
  return (
    <>
      <Path d={WHEAT.beard} stroke={RIPE.face} strokeWidth={1.300} strokeLinecap="round" />
      <Path d={WHEAT.behind} fill={RIPE.shade} />
      {/* the stalks: held together at the waist, and wide apart above and below */}
      <Path d="M-5 -42 C-7 -54 -11 -64 -15 -74 M-2 -42 C-3 -56 -4 -68 -6 -80 M2 -42 C3 -56 4 -68 6 -80 M5 -42 C7 -54 11 -64 15 -74" stroke={RIPE.shade} strokeWidth={3.600} strokeLinecap="round" fill="none" />
      <Path d="M-6 -42 C-8 -51 -12 -57 -18 -61 M-3.500 -42 C-4 -52 -6 -60 -10 -66 M0 -42 V-70 M3.500 -42 C4 -52 6 -60 9.500 -65 M6 -42 C8 -51 12 -56 18 -60" stroke={RIPE.face} strokeWidth={2.800} strokeLinecap="round" fill="none" />
      <Path d="M6 -42 C8 -27 13 -15 20 -6 M3.500 -42 C4 -27 5 -14 7 -3.600" stroke={RIPE.mid} strokeWidth={6.600} strokeLinecap="round" fill="none" />
      <Path d="M-4.500 -42 C-5 -27 -9 -14 -13.500 -4.200 M0 -42 V-3.400 M5 -42 C6 -27 10 -14 13.500 -4.200" stroke={RIPE.face} strokeWidth={6.600} strokeLinecap="round" fill="none" />
      <Path d="M-6 -42 C-8 -27 -13 -15 -20 -6 M-3.500 -42 C-4 -27 -5 -14 -7 -3.600" stroke={RIPE.light} strokeWidth={6.600} strokeLinecap="round" fill="none" />
      {WHEAT.before.map(({ x, left, right }) => (
        <G key={x}>
          <Path d={right} fill={x > 12 ? RIPE.mid : RIPE.face} />
          <Path d={left} fill={x > 12 ? RIPE.face : RIPE.light} />
        </G>
      ))}
      {/* tied with the ribbon from somebody's Sunday hat */}
      <Path d="M-1 -41 C-5 -32 -9 -26 -14 -22 L-8.500 -21.500 L-7 -16.500 C-3 -23 0 -31 2 -40 Z M1 -41 C4 -32 8 -27 13 -24 L8 -22.500 L7.500 -17 C2 -23 -1 -32 -1 -40 Z" fill={P.redShade} />
      <Path d="M-10 -46 Q0 -42.500 10 -46 L10.400 -39 Q0 -35.500 -10.400 -39 Z" fill={P.redCloth} />
      <Path d="M0 -42 C-6 -52 -17 -53 -17 -45.500 C-17 -38 -7 -36.500 0 -41 C7 -36.500 17 -38 17 -45.500 C17 -53 6 -52 0 -42 Z" fill={P.redCloth} />
      <Path d="M0 -41 C-5 -43 -9 -45.500 -13 -45.500 C-11 -41 -6 -39.500 0 -41 C6 -39.500 11 -41 13 -45.500 C9 -45.500 5 -43 0 -41 Z" fill={P.redShade} />
      <Path d="M-3.800 -45 Q0 -47 3.800 -45 Q5 -41 3.800 -37.500 Q0 -36 -3.800 -37.500 Q-5 -41 -3.800 -45 Z" fill={P.redLight} />
    </>
  );
}

/* ------------------------------ the pumpkin ------------------------------ */

const ORANGE = { light: '#F2A45C', face: '#E8903F', side: '#D9782F', shade: '#C26428', deep: '#9A4A1E' };
/** Somebody cut him a friendly face. */
const FACE = 'M-18.500 -26.500 Q-22 -26.500 -20.400 -29.700 L-15.400 -37.500 Q-13.700 -40 -12 -37.500 L-7.200 -29.700 Q-5.600 -26.500 -9 -26.500 Q-13.700 -28 -18.500 -26.500 Z M18.500 -26.500 Q22 -26.500 20.400 -29.700 L15.400 -37.500 Q13.700 -40 12 -37.500 L7.200 -29.700 Q5.600 -26.500 9 -26.500 Q13.700 -28 18.500 -26.500 Z M-19.500 -20.500 Q-23 -21 -21.600 -17.600 C-18 -9.500 -10 -5.500 0 -5.500 C10 -5.500 18 -9.500 21.600 -17.600 Q23 -21 19.500 -20.500 C8 -14.500 -8 -14.500 -19.500 -20.500 Z';
/** The pumpkin itself. A small one has no leaf left. */
function PumpkinBody({ small }: { small?: boolean }) {
  return (
    <>
      <Path d={spot(0, -33, 21, 23) + spot(-11, -32, 15, 20) + spot(12, -32, 15, 20)} fill={ORANGE.shade} />
      <Path d={spot(-19, -24.5, 14, 23)} fill={ORANGE.face} />
      <Path d={spot(19, -24.5, 14, 23)} fill={ORANGE.shade} />
      <Path d={spot(-11, -25, 14, 25)} fill={ORANGE.light} />
      <Path d={spot(11, -25, 14, 25)} fill={ORANGE.side} />
      <Path d={spot(0, -25.5, 13, 25.5)} fill={ORANGE.face} />
      <Path d="M-8 -48.500 C-4.500 -52 -4.500 -58 -8.300 -65 C-5 -69.500 1 -69.500 3 -66.500 C4 -60 5 -53 9 -48.500 C4 -45.500 -4 -45.500 -8 -48.500 Z" fill="#8B9A58" />
      <Path d="M-2 -68.700 C0.500 -68.700 2.300 -67.700 3 -66.500 C4 -60 5 -53 9 -48.500 C6.500 -47 3.500 -46.300 0.500 -46.200 C2 -53 0.500 -62 -2 -68.700 Z" fill="#6C7B42" />
      {small ? null : (
        <>
          <Path d="M7 -50 C10 -60 20 -64 30 -58 C29 -48 17 -43 7 -50 Z" fill={P.leaf} />
          <Path d="M7 -50 C15 -52 23 -55 30 -58 C29 -48 17 -43 7 -50 Z" fill={P.leafShade} />
          <Path d="M-7 -50 C-13 -58 -21 -57 -21 -51 C-21 -46.500 -15 -46.500 -15.500 -50.500" stroke="#8B9A58" strokeWidth={1.900} strokeLinecap="round" fill="none" />
        </>
      )}
    </>
  );
}
function Pumpkin({ lit }: { lit?: boolean }) {
  return (
    <>
      <PumpkinBody />
      {/* the lid, cut out round the stalk */}
      <Path d="M-18 -45.500 C-12 -40 12 -40 18 -45.500" stroke={lit ? '#FFCF72' : ORANGE.deep} strokeWidth={1.700} strokeLinecap="round" fill="none" />
      <Path d={FACE} fill={lit ? '#F2A12E' : ORANGE.deep} />
      <Path d={FACE} fill={lit ? '#FFE08A' : P.hole} transform="translate(0.800 -0.200) scale(0.955)" />
    </>
  );
}

/* ------------------------------ leaves ------------------------------ */

/** Three kinds of leaves, each standing on (0, 0), some 26 high: all of it, and the half that lies in the shade. */
const MAPLE = {
  left: 'M0 -2 C-3 -3 -6 -2.500 -8.500 -1 C-8.300 -3.500 -9 -5.200 -11 -7 C-9.500 -7.600 -8.800 -8.600 -9 -10 C-11 -11.500 -12.500 -13.500 -13 -16.500 C-10 -16 -8 -16.500 -6.500 -18 C-5.500 -16.800 -4.800 -16.500 -3.800 -16.800 C-4.200 -20 -3 -23 0 -26',
  right: 'L0 -26 C3 -23 4.200 -20 3.800 -16.800 C4.800 -16.500 5.500 -16.800 6.500 -18 C8 -16.500 10 -16 13 -16.500 C12.500 -13.500 11 -11.500 9 -10 C8.800 -8.600 9.500 -7.600 11 -7 C9 -5.200 8.300 -3.500 8.500 -1 C6 -2.500 3 -3 0 -2 Z',
};
const OAK = {
  left: 'M0 0 C-2 -2 -5 -2 -6 -4.500 C-7 -7 -4.500 -8 -5.500 -9.500 C-9 -10 -9.500 -14 -6.500 -15 C-5.500 -15.400 -5.800 -16.500 -6.500 -17.500 C-8 -20.500 -5 -23 -2.800 -21.800 C-2.500 -24 -1.200 -25.500 0 -26',
  right: 'L0 -26 C1.200 -25.500 2.500 -24 2.800 -21.800 C5 -23 8 -20.500 6.500 -17.500 C5.800 -16.500 5.500 -15.400 6.500 -15 C9.500 -14 9 -10 5.500 -9.500 C4.500 -8 7 -7 6 -4.500 C5 -2 2 -2 0 0 Z',
};
const BEECH = {
  left: 'M0 0 C-7 -4 -9 -12 -6 -18 C-4.500 -21.500 -2 -24.500 0 -26',
  right: 'L0 -26 C2 -24.500 4.500 -21.500 6 -18 C9 -12 7 -4 0 0 Z',
};
const KINDS = { maple: MAPLE, oak: OAK, beech: BEECH };
const TINTS = { russet: ['#B87246', '#985933'], gold: ['#F0BF5C', '#D6A03F'], orange: ['#E78F45', '#CB7330'], red: ['#D0604A', '#AE4838'], green: ['#8AA860', '#76944F'] } as const;
type Tint = keyof typeof TINTS;
type Leaf = { kind: keyof typeof KINDS; tint: Tint; x: number; y: number; turn: number; s: number };
const whole = ({ kind, x, y, turn, s }: Leaf) => put(`${KINDS[kind].left} ${KINDS[kind].right}`, x, y, turn, s);
/** Whichever way it points, the half of it that looks to the right and down lies in the shade. */
const shady = ({ kind, x, y, turn, s }: Leaf) => {
  const t = (turn * Math.PI) / 180;
  return put(Math.cos(t) + Math.sin(t) > 0 ? `M0 0 ${KINDS[kind].right}` : `${KINDS[kind].left} Z`, x, y, turn, s);
};
/** All leaves of one colour are one shape: the colours lie over each other in the order of the list above. */
const heap = (list: readonly Leaf[]) =>
  (Object.keys(TINTS) as Tint[]).map(tint => ({ tint, mine: list.filter(l => l.tint === tint) })).filter(h => h.mine.length).map(({ tint, mine }) => ({ tint, all: mine.map(whole).join(''), dark: mine.map(shady).join('') }));
function Leaves({ of }: { of: ReturnType<typeof heap> }) {
  return of.map(({ tint, all, dark }) => (
    <G key={tint}>
      <Path d={all} fill={TINTS[tint][0]} />
      <Path d={dark} fill={TINTS[tint][1]} />
    </G>
  ));
}

/* ------------------------------ the autumn wreath ------------------------------ */

const RING = 36;
/** Round the ring, clockwise from the pumpkin at its foot: where on it, and how far each leaf leans out of it (90: along it). One is still green. */
const WREATH = ([
  ['beech', 'red', 196, 68, 0.86], ['oak', 'gold', 208, 100, 0.9], ['maple', 'orange', 224, 34, 0.96], ['beech', 'russet', 238, 112, 0.86], ['oak', 'red', 252, 52, 0.94], ['beech', 'gold', 268, 104, 0.9], ['maple', 'gold', 282, 34, 0.94],
  ['oak', 'orange', 300, 82, 0.9], ['beech', 'russet', 314, 44, 0.9], ['maple', 'red', 330, 60, 0.96], ['beech', 'gold', 344, 112, 0.84], ['oak', 'gold', 358, 46, 0.94], ['beech', 'orange', 12, 88, 0.9], ['maple', 'russet', 28, 32, 0.92],
  ['beech', 'red', 44, 104, 0.86], ['maple', 'orange', 58, 46, 0.96], ['oak', 'gold', 76, 78, 0.9], ['beech', 'red', 92, 42, 0.88], ['beech', 'green', 104, 108, 0.88], ['oak', 'russet', 116, 60, 0.92], ['maple', 'gold', 132, 42, 0.94], ['oak', 'red', 148, 84, 0.84],
] as const).map(([kind, tint, at, lean, s]) => ({ kind, tint, s, x: Math.sin((at * Math.PI) / 180) * RING, y: -Math.cos((at * Math.PI) / 180) * RING, turn: at + lean }));
const WREATH_HEAP = heap(WREATH);
const WREATH_ALL = WREATH.map(whole).join('');
const BERRIES = [[-37, -20], [-41.5, -14], [-35, -12.5], [30, 24], [36, 21], [35.5, 27.500]] as const;
function AutumnWreath() {
  return (
    <>
      <G opacity={0.1} transform="translate(5 6)">
        <Circle r={RING} fill="none" stroke={P.ink} strokeWidth={9} />
        <Path d={WREATH_ALL} fill={P.ink} />
      </G>
      {/* twigs, wound round each other */}
      <Circle r={RING} fill="none" stroke={P.trunkShade} strokeWidth={7} />
      <Circle cx={-0.500} cy={-1} r={RING - 2} fill="none" stroke={P.trunk} strokeWidth={2.800} />
      <Leaves of={WREATH_HEAP} />
      <Path d={BERRIES.map(([x, y]) => spot(x, y, 3.4)).join('')} fill="#B93F34" />
      <Path d={BERRIES.map(([x, y]) => spot(x - 1, y - 1.1, 1.1)).join('')} fill={P.roseLight} />
      <G transform="translate(0 54) scale(0.52)"><PumpkinBody small /></G>
    </>
  );
}

/* ------------------------------ the spiderweb ------------------------------ */

/** The night creatures are all of one plum, and none of them is black. */
const BAT = { fur: '#75659A', light: '#8B7BB0', wing: '#5B4C7C', dark: '#483B66', ear: '#E8A9A0' };
/** Its threads run out from the upper left corner of the picture, and sag towards it between one and the next. */
const WEB_WAYS = [2, 24, 45, 66, 88];
const webAt = (deg: number, r: number) => `${Math.round((-46 + Math.cos((deg * Math.PI) / 180) * r) * 10) / 10} ${Math.round((-46 + Math.sin((deg * Math.PI) / 180) * r) * 10) / 10}`;
const WEB = {
  threads: WEB_WAYS.map((d, i) => `M-46 -46 L${webAt(d, [90, 96, 104, 95, 90][i])}`).join(' '),
  rounds: [20, 37, 55, 74].map(r => `M${webAt(WEB_WAYS[0], r)} ${WEB_WAYS.slice(1).map((d, i) => `Q${webAt((d + WEB_WAYS[i]) / 2, r * 0.84)} ${webAt(d, r)}`).join(' ')}`).join(' '),
};
/** An old picture of the moon. Nobody had looked at it for a while, so somebody small has moved in. */
function Spiderweb() {
  return (
    <>
      <Path d="M-59 -62 H59 Q62 -62 62 -59 V59 Q62 62 59 62 H-59 Q-62 62 -62 59 V-59 Q-62 -62 -59 -62 Z" fill={P.ink} opacity={0.11} transform="translate(5 6) rotate(-3)" />
      <G transform="rotate(-3)">
        <Path d="M-59 -62 H59 Q62 -62 62 -59 V59 Q62 62 59 62 H-59 Q-62 62 -62 59 V-59 Q-62 -62 -59 -62 Z" fill={P.walnut} />
        <Path d="M-62 59 V-59 Q-62 -62 -59 -62 H59 Q61 -62 61.700 -60.500 L49 -49 H-49 V49 L-60.500 61.700 Q-62 61 -62 59 Z" fill={P.walnutLight} />
        <Path d="M62 -59 V59 Q62 62 59 62 H-59 Q-60 62 -60.500 61.700 L-56 57 H57 V-57 L61.700 -60.500 Q62 -60 62 -59 Z" fill={P.walnutShade} />
        <Path d="M-47 -47 H47 V47 H-47 Z" fill="#565183" />
        <Path d="M-47 30 C-28 18 -12 24 4 30 C20 36 34 28 47 20 V47 H-47 Z" fill="#434070" />
        <Circle cx={15} cy={3} r={25} fill="#F4E3B5" />
        <Path d="M33 -14 A25 25 0 1 1 -8 13 A27 27 0 0 0 33 -14 Z" fill="#E5CF98" />
        <Path d={WEB.threads} stroke="#E4DFF0" strokeWidth={1.700} strokeLinecap="round" />
        <Path d={WEB.rounds} stroke="#E4DFF0" strokeWidth={1.700} strokeLinejoin="round" strokeLinecap="round" fill="none" />
        {/* and here he is */}
        <Path d="M17 -47 V-4" stroke="#8C84AE" strokeWidth={1.500} />
        <Path d="M9 1 C4 -4 1 -3 -2 2 M8 5 C3 2 -1 4 -3 9 M9 9 C5 9 2 11 1 16 M25 1 C30 -4 33 -3 36 2 M26 5 C31 2 35 4 37 9 M25 9 C29 9 32 11 33 16" stroke={BAT.dark} strokeWidth={2.200} strokeLinecap="round" fill="none" />
        <Circle cx={17} cy={5} r={11} fill={BAT.fur} />
        <Path d="M24 -3.500 A11 11 0 1 1 9 12.600 A13 13 0 0 0 24 -3.500 Z" fill={BAT.wing} />
        <Path d={spot(13, 3, 3.6) + spot(21, 3, 3.6)} fill={P.linenLight} />
        <Path d={spot(13.7, 3.6, 1.9) + spot(20.3, 3.6, 1.9)} fill={P.ink} />
        <Path d="M14.300 9.300 Q17 12 19.700 9.300" stroke={P.ink} strokeWidth={1.400} strokeLinecap="round" fill="none" />
      </G>
    </>
  );
}

/* ------------------------------ the friendly bats ------------------------------ */

const WING = 'M4 -2 C10 -14 24 -19 37 -14 C33 -9 32 -3 33 4 C28 0 23 1 20 7 C17 2 11 2 7 8 Z';
// (shapes that are drawn as one must all be walked round the same way, or there is a hole where they meet)
const AWAKE = {
  wings: WING + mirrored(WING),
  fur: 'M-1 -17 L-8 -25 Q-10 -26 -10.500 -24 L-8 -12 Z M8 -12 L10.500 -24 Q10 -26 8 -25 L1 -17 Z' + spot(0, 5, 7.5, 9.5) + spot(0, -8, 10.5),
  white: spot(-4, -8.5, 2.9) + spot(4, -8.5, 2.9),
  eyes: spot(-3.6, -8.1, 1.6) + spot(4.4, -8.1, 1.6),
};
/** One who is awake: round head, large ears, and wings wide open. */
function Bat({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Path d={AWAKE.wings} fill={BAT.wing} />
      <Path d="M10 -6 C16 -9 24 -11 33 -11 M12 -2 C18 -4 23 -3 28 -1 M-10 -6 C-16 -9 -24 -11 -33 -11 M-12 -2 C-18 -4 -23 -3 -28 -1" stroke={BAT.dark} strokeWidth={1.700} strokeLinecap="round" fill="none" />
      <Path d={AWAKE.fur} fill={BAT.fur} />
      <Path d="M-6.500 -14.500 L-8.300 -21.500 L-3 -17 Z M6.500 -14.500 L8.300 -21.500 L3 -17 Z" fill={BAT.ear} />
      <Ellipse cx={0} cy={7.500} rx={4.500} ry={5.600} fill={BAT.light} />
      <Path d={AWAKE.white} fill={P.linenLight} />
      <Path d={AWAKE.eyes} fill={P.ink} />
      <Path d="M-2.800 -3.400 Q0 -1 2.800 -3.400" stroke={P.ink} strokeWidth={1.400} strokeLinecap="round" fill="none" />
    </G>
  );
}
/** And one who sleeps through it all, head down, in his own wings. */
const ASLEEP = 'M-7.500 39 L-9 50 Q-8 52 -6.500 50.500 L-1 43 Z M1 43 L6.500 50.500 Q8 52 9 50 L7.500 39 Z' + spot(0, 34, 9.5);
function SleepingBat() {
  return (
    <>
      <Path d="M-4 0 V6 M4 0 V6" stroke={BAT.dark} strokeWidth={2.200} strokeLinecap="round" />
      <Path d={ASLEEP} fill={BAT.fur} />
      <Path d="M-6 41 L-7.300 47.500 L-2.600 43 Z M6 41 L7.300 47.500 L2.600 43 Z" fill={BAT.ear} />
      <Path d="M-6.500 35 Q-4 32 -1.700 35 M1.700 35 Q4 32 6.500 35" stroke={P.ink} strokeWidth={1.400} strokeLinecap="round" fill="none" />
      <Path d="M0 3 C-6 3 -13 10 -12.500 20 C-12 28 -6 31 0 33 C6 31 12 28 12.500 20 C13 10 6 3 0 3 Z" fill={BAT.wing} />
      <Path d="M0 3 C6 3 13 10 12.500 20 C12 28 6 31 0 33 C-3 24 -3 12 0 3 Z" fill={BAT.dark} />
    </>
  );
}
function FriendlyBats() {
  return (
    <>
      <Path d="M11 7 V46 M48 5 V22" stroke="#B9A88A" strokeWidth={1.600} strokeLinecap="round" />
      <Path d="M-62 15 C-44 8 -22 11 -2 7 C20 3 42 9 62 1" stroke={P.trunkShade} strokeWidth={5} strokeLinecap="round" fill="none" />
      <Path d="M-61 13.500 C-44 7 -22 9.500 -2 5.500 C20 1.500 42 7.500 61 0" stroke={P.trunk} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M-22 9 C-18 4 -14 2 -9 1 M26 5 C29 10 32 13 36 14 M0 0 V5" stroke={P.trunkShade} strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <G transform="translate(-40 11)"><SleepingBat /></G>
      <Bat x={11} y={63} turn={-3} />
      <Bat x={47} y={33} s={0.64} turn={8} />
    </>
  );
}

/* ------------------------------ the candy corn garland ------------------------------ */

/** Three loops along the beam. Where the cord is at a place along it, and how it leans there. */
const LOOPS = [-236, -79, 79, 236];
const DROOP = 29;
const cordAt = (x: number) => {
  const i = x < LOOPS[1] ? 0 : x < LOOPS[2] ? 1 : 2;
  const u = ((x - LOOPS[i]) / (LOOPS[i + 1] - LOOPS[i])) * 2 - 1;
  return { y: DROOP * (1 - u * u), turn: (Math.atan((-4 * DROOP * u) / (LOOPS[i + 1] - LOOPS[i])) * 180) / Math.PI };
};
const CORD = `M${LOOPS[0]} 0 ${LOOPS.slice(1).map((x, i) => `Q${(x + LOOPS[i]) / 2} ${DROOP * 2} ${x} 0`).join(' ')}`;
const SWEETS = LOOPS.slice(1).flatMap((to, i) => [0.16, 0.39, 0.61, 0.84].map(k => LOOPS[i] + (to - LOOPS[i]) * k)).map(x => ({ x, ...cordAt(x) }));
const sweets = (d: string) => SWEETS.map(({ x, y, turn }) => put(d, x, y + 1, turn * 0.7, 1.12)).join('');
const CORN = {
  // felt, filled with wool: yellow above, orange in the middle, and a white tip
  tip: sweets('M-12 1 C-13 -3 -9 -4.500 0 -4.500 C9 -4.500 13 -3 12 1 C11 11 6 25 2.600 29.500 C1 31.500 -1 31.500 -2.600 29.500 C-6 25 -11 11 -12 1 Z'),
  middle: sweets('M-12 1 C-13 -3 -9 -4.500 0 -4.500 C9 -4.500 13 -3 12 1 C11.400 7.500 9.300 14.700 7 20.500 C2.500 22 -2.500 22 -7 20.500 C-9.300 14.700 -11.400 7.500 -12 1 Z'),
  top: sweets('M-12 1 C-13 -3 -9 -4.500 0 -4.500 C9 -4.500 13 -3 12 1 C11.800 4 11.100 7.300 10.200 10.600 C4 12.500 -4 12.500 -10.200 10.600 C-11.100 7.300 -11.800 4 -12 1 Z'),
  shade: sweets('M6 -4.200 C10.500 -3.700 12.700 -2 12 1 C11 11 6 25 2.600 29.500 C1.800 30.600 0.900 31.100 0 31.100 C5 21 8 8 6 -4.200 Z'),
};
const TIED = heap(([[-79, -42], [-79, 38], [79, -34], [79, 44]] as const).flatMap(([x, turn], i) => [{ kind: 'maple' as const, tint: (['red', 'orange', 'orange', 'red'] as const)[i], x, y: 0, turn: 180 + turn, s: 0.86 }]));
function CandyCorn() {
  return (
    <>
      <Path d={CORD} stroke="#8A6A45" strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <Path d={CORN.tip} fill={P.linenLight} />
      <Path d={CORN.middle} fill={ORANGE.face} />
      <Path d={CORN.top} fill={P.gold} />
      <Path d={CORN.shade} fill="#9A4A1E" opacity={0.2} />
      <Leaves of={TIED} />
      <Path d={LOOPS.map(x => spot(x, 1, 3.4)).join('')} fill="#8A6A45" />
    </>
  );
}

markArt(Cornflower, HayFront, HaySide, WheatSheaf, PumpkinBody, Pumpkin, Leaves, AutumnWreath, Spiderweb, Bat, SleepingBat, FriendlyBats, CandyCorn);

export const AUTUMN_ART: Record<string, PieceArt> = {
  hay: { front: HayFront, side: HaySide },
  wheat: { front: WheatSheaf },
  jackolantern: { front: Pumpkin },
  autumnwreath: { front: AutumnWreath },
  web: { front: Spiderweb },
  bats: { front: FriendlyBats },
  garland: { front: CandyCorn },
};
