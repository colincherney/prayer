'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// What grows: a young fig in its pot, and a wreath of leaves and lilies for the floor.

import React from 'react';
import { Ellipse, G, Path } from 'react-native-svg';

import { stream } from '@/games/day';
import { put } from '@/games/scenes/brush';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';

/* ------------------------------ the fig ------------------------------ */

/** A fig leaf: five round fingers. It stands on (0, 0) and is some 38 high. Its left half, its right half, its veins. */
const FIG = {
  left: 'M0 0 C-3 -3.500 -8 -4 -12 -2.500 C-17 -0.500 -20.500 -5 -17.500 -9.500 C-16 -12 -13.500 -13 -11.500 -13.200 C-16 -16 -18.500 -22.500 -14.500 -26 C-11 -29 -7.500 -26 -6.300 -21.500 C-7.500 -29 -5 -37 0 -38',
  right: 'L0 -38 C5 -37 7.500 -29 6.300 -21.500 C7.500 -26 11 -29 14.500 -26 C18.500 -22.500 16 -16 11.500 -13.200 C13.500 -13 16 -12 17.500 -9.500 C20.500 -5 17 -0.500 12 -2.500 C8 -4 3 -3.500 0 0 Z',
  veins: 'M0 4 C0.500 -8 0.500 -20 0 -31 M0 -4 C-4 -9 -8 -15 -11.500 -22 M0 -4 C4 -9 8 -15 11.500 -22 M0 -2.500 C-5 -5 -10 -6.500 -14.500 -6.500 M0 -2.500 C5 -5 10 -6.500 14.500 -6.500',
};
type FigLeaf = readonly [x: number, y: number, turn: number, s: number];
const figLeaf = (list: readonly FigLeaf[]) => ({
  all: list.map(([x, y, turn, s]) => put(`${FIG.left} ${FIG.right}`, x, y, turn, s)).join(''),
  /** The half that looks right and down. */
  dark: list.map(([x, y, turn, s]) => put(Math.cos((turn * Math.PI) / 180) + Math.sin((turn * Math.PI) / 180) > 0 ? `M0 0 ${FIG.right}` : `${FIG.left} Z`, x, y, turn, s)).join(''),
  veins: list.map(([x, y, turn, s]) => put(FIG.veins, x, y, turn, s)).join(''),
});
const LEAVES = {
  back: figLeaf([[-5, -76, -33, 0.96], [9, -78, 31, 0.94]]),
  middle: figLeaf([[-7, -67, -80, 0.92], [11, -67, 77, 0.9], [2, -83, -2, 0.94]]),
  front: figLeaf([[9, -60, 116, 0.62]]),
};
const TONES = { back: ['#7C9A54', '#698647', '#8FAC66'], middle: ['#8FAE66', '#7A9852', '#A6C07E'], front: ['#A3BF78', '#8BA862', '#BBD293'] } as const;
function FigLeaves({ row }: { row: keyof typeof LEAVES }) {
  const { all, dark, veins } = LEAVES[row];
  return (
    <>
      <Path d={all} fill={TONES[row][0]} />
      <Path d={dark} fill={TONES[row][1]} />
      <Path d={veins} stroke={TONES[row][2]} strokeWidth={1.500} strokeLinecap="round" fill="none" />
    </>
  );
}
const FRUIT = 'M0 0 C-1.500 2.500 -3.500 4.500 -5 7.500 C-7.500 12 -4.500 16.500 0 16.500 C4.500 16.500 7.500 12 5 7.500 C3.500 4.500 1.500 2.500 0 0 Z';
const FRUIT_SHADE = 'M0 0 C1.500 2.500 3.500 4.500 5 7.500 C7.500 12 4.500 16.500 0 16.500 C-1.500 16.500 -2.800 16.100 -3.800 15.400 C2 13.500 2.500 6 0 0 Z';
/** A clay pot that was dipped in blue glaze, and the glaze ran. */
function FigPlant() {
  return (
    <>
      <Path d="M-25 -38 C-25 -14 -19 0 -13 0 H13 C19 0 25 -14 25 -38 Z" fill={P.clay} />
      <Path d="M-25 -38 C-25 -30 -24.400 -23 -23.300 -17 C-20 -13 -17 -18 -13 -17 C-9 -16 -9 -9 -5 -10 C-1 -11 -2 -19 3 -19 C8 -19 8 -13 12 -14 C17 -15.500 19 -21 23.600 -19 C24.500 -24.500 25 -31 25 -38 Z" fill={P.blue} />
      <Path d="M13 -38 H25 C25 -14 19 0 13 0 H8 C15 -10 16 -26 13 -38 Z" fill={P.ink} opacity={0.15} />
      <Ellipse cx={0} cy={-38} rx={25} ry={8.500} fill={P.blueLight} />
      <Ellipse cx={0} cy={-38} rx={20} ry={6} fill={P.soilShade} />
      <Path d="M-18.500 -27 C-18 -22.500 -17.300 -20 -16.500 -18" stroke={P.linenLight} strokeWidth={2.600} strokeLinecap="round" fill="none" opacity={0.75} />
      {/* the little stem, and where it forks */}
      <Path d="M-4.500 -35.500 C-1.500 -43 -3.500 -52 -3 -60 L-8 -73 L-4 -75 L1 -65 L2 -84 L5 -84 L5.500 -64 L10 -76 L13.500 -74.500 L7 -59 C5.500 -51 3.500 -43 6 -35.500 C3 -34 -2 -34 -4.500 -35.500 Z" fill={P.trunk} />
      <Path d="M1.500 -35 C0.500 -44 2.500 -52 3 -62 L5.500 -64 L10 -76 L13.500 -74.500 L7 -59 C5.500 -51 3.500 -43 6 -35.500 C4.500 -34.800 3 -34.800 1.500 -35 Z" fill={P.trunkShade} />
      <FigLeaves row="back" />
      <FigLeaves row="middle" />
      <FigLeaves row="front" />
      {/* one fig is ripe, and the other wants another week */}
      <G transform="translate(-6 -66) rotate(10)"><Path d={FRUIT} fill="#85648F" /><Path d={FRUIT_SHADE} fill="#694C77" /></G>
      <G transform="translate(-15 -65) rotate(16) scale(0.76)"><Path d={FRUIT} fill="#BFC683" /><Path d={FRUIT_SHADE} fill="#A0A964" /></G>
    </>
  );
}

/* ------------------------------ the lily wreath ------------------------------ */

const n1 = (v: number) => Math.round(v * 10) / 10;
const rad = (deg: number) => (deg * Math.PI) / 180;
/** The wreath lies on the floor: a round thing there is this much as tall as it is wide. */
const FLAT = 0.4;
const RING = 86;
/** From a place on the floor (an angle and how far from the middle) to the picture. `up`: a little above the floor. */
const lie = (deg: number, r: number, up = 0): [number, number] => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r * FLAT - up];
type Blade = { from: [number, number]; to: [number, number]; wide: number };
/** A leaf from here to there: all of it, and its lower half. */
function blade({ from: [x0, y0], to: [x1, y1], wide }: Blade) {
  const [mx, my] = [x0 + (x1 - x0) * 0.46, y0 + (y1 - y0) * 0.46];
  const long = Math.hypot(x1 - x0, y1 - y0);
  let [nx, ny] = [-(y1 - y0) / long, (x1 - x0) / long];
  if (nx * 0.6 + ny < 0) [nx, ny] = [-nx, -ny];
  const low = `${n1(mx + nx * wide)} ${n1(my + ny * wide)}`;
  const high = `${n1(mx - nx * wide)} ${n1(my - ny * wide)}`;
  const [a, b] = [`${n1(x0)} ${n1(y0)}`, `${n1(x1)} ${n1(y1)}`];
  return { all: `M${a} Q${high} ${b} Q${low} ${a} Z`, dark: `M${a} L${b} Q${low} ${a} Z` };
}
/** Leaves all round, each leaning on with the ring: outwards, inwards, or along the top of it. */
const garland = (seed: number, n: number, r0: number, r1: number, on: number, up0: number, up1: number, wide: number) => {
  const next = stream(seed);
  const list = Array.from({ length: n }, (_, i) => {
    const at = (i * 360) / n + next() * 8;
    return blade({ from: lie(at, r0, up0), to: lie(at + on + next() * 5, r1 + next() * 6 - 3, up1 + next() * 2), wide: wide * (0.9 + next() * 0.25) });
  });
  return { all: list.map(b => b.all).join(''), dark: list.map(b => b.dark).join('') };
};
const GREENS = {
  under: garland(5, 34, RING - 3, 105, 12, 2, 0, 6.2),
  inner: garland(9, 30, RING + 2, 65, 12, 4, 2, 5.6),
  top: garland(14, 26, RING - 7, 98, 14, 5, 7, 6),
};

/** A lily from above and a little from the front: three petals behind, three before them. */
const LILY_PETAL = 'M0 0 C-5.500 -4 -7 -11 -2 -19 Q0 -21.500 2 -19 C7 -11 5.500 -4 0 0 Z';
const LILIES = [[30, 1.05], [88, 1.12], [152, 1], [214, 0.84], [270, 0.8], [328, 0.86]].map(([deg, s], i) => {
  const [x, y] = lie(deg, RING, 7);
  return { x: n1(x), y: n1(y), s, turn: [10, -6, 22, 4, 30, -12][i] };
});
const petals = (from: number) => LILIES.map(({ x, y, s, turn }) => [0, 120, 240].map(a => squash(put(LILY_PETAL, 0, 0, a + from + turn, s * 0.94), x, y)).join('')).join('');
/** Seen at a slant: only so high, and moved to its place. */
function squash(d: string, x: number, y: number): string {
  return d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, px, py) => `${n1(x + Number(px))} ${n1(y + Number(py) * 0.72)}`);
}
const LILY = {
  behind: petals(60),
  before: petals(0),
  folds: LILIES.map(({ x, y, s, turn }) => [0, 60, 120, 180, 240, 300].map(a => squash(put('M0 -7 L0 -14', 0, 0, a + turn, s), x, y)).join('')).join(''),
  threads: LILIES.map(({ x, y, s, turn }) => [20, 92, 164, 236, 308].map(a => squash(put('M0 0 L0 -7.500', 0, 0, a + turn, s), x, y - 1)).join('')).join(''),
};
function LilyWreath() {
  return (
    <>
      <Ellipse cx={1.500} cy={2} rx={RING} ry={RING * FLAT} fill="none" stroke={P.ink} strokeWidth={15} opacity={0.12} />
      {/* one petal has come down already */}
      <Path d="M-34 9 C-29 4 -20 3 -15 7 C-20 12 -29 13 -34 9 Z" fill={P.linenLight} />
      <Path d="M-34 9 C-28 9 -21 8 -15 7 C-20 12 -29 13 -34 9 Z" fill="#E8DCC6" />
      <Path d={GREENS.under.all} fill={P.leafShade} />
      <Path d={GREENS.under.dark} fill="#64803F" />
      <Ellipse cx={0} cy={-3} rx={RING} ry={RING * FLAT} fill="none" stroke={P.leafShade} strokeWidth={8} />
      <Path d={GREENS.inner.all} fill={P.leafShade} />
      <Path d={GREENS.inner.dark} fill="#64803F" />
      <Path d={GREENS.top.all} fill="#9DB973" />
      <Path d={GREENS.top.dark} fill={P.leaf} />
      <Path d={LILY.behind} fill="#E8DCC6" />
      <Path d={LILY.before} fill={P.linenLight} />
      <Path d={LILY.folds} stroke="#DCCDB2" strokeWidth={1.400} strokeLinecap="round" />
      <Path d={LILY.threads} stroke={P.gold} strokeWidth={1.800} strokeLinecap="round" />
    </>
  );
}

markArt(FigLeaves, FigPlant, LilyWreath);

export const GREEN_ART: Record<string, PieceArt> = {
  plant: { front: FigPlant },
  wreath: { front: LilyWreath },
};
