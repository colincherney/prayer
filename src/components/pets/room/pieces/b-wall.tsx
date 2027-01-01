'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The collection, what hangs on the wall. Around the middle of each, with its own flat shade on the wall behind it.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { put, spot } from '@/games/scenes/brush';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';
import { IVY, many, soft } from './b-kit';

/** What hangs on the wall lays its own shape on it, a little to the right and down. */
const OnWall = ({ d }: { d: string }) => <Path d={d} fill={P.ink} opacity={0.11} transform="translate(5 6)" />;
const box = (x: number, y: number, r = 5) => `M${-x + r} ${-y}H${x - r}Q${x} ${-y} ${x} ${-y + r}V${y - r}Q${x} ${y} ${x - r} ${y}H${-x + r}Q${-x} ${y} ${-x} ${y - r}V${-y + r}Q${-x} ${-y} ${-x + r} ${-y}Z`;

/** A piece of a round frame, from one angle to the other (0 is up, then clockwise), `b` taller than `a` is wide for an oval. */
const band = (a: number, b: number, t: number, from: number, to: number) => {
  const p = (deg: number, k: number) => `${(Math.sin((deg * Math.PI) / 180) * (a - k)).toFixed(1)} ${(-Math.cos((deg * Math.PI) / 180) * (b - k)).toFixed(1)}`;
  const long = to - from > 180 ? 1 : 0;
  return `M${p(from, 0)}A${a} ${b} 0 ${long} 1 ${p(to, 0)}L${p(to, t)}A${a - t} ${b - t} 0 ${long} 0 ${p(from, t)}Z`;
};

type Wood = { light: string; face: string; shade: string };
const OAK: Wood = { light: P.woodLight, face: P.wood, shade: P.woodShade };
const WALNUT: Wood = { light: P.walnutLight, face: P.walnut, shade: P.walnutShade };
const GILT: Wood = { light: P.brassLight, face: P.brass, shade: P.brassShade };
/** A frame round a picture that is `x` by `y` to each side of its middle: light from above and the left. `t`: how wide the frame is. */
function Frame({ x, y, t, wood }: { x: number; y: number; t: number; wood: Wood }) {
  const [X, Y] = [x + t, y + t];
  return (
    <>
      <Path d={`${box(X, Y)}M${-x} ${-y}V${y}H${x}V${-y}Z`} fill={wood.face} fillRule="evenodd" />
      <Path d={`M${-X + 5} ${-Y}H${X - 5}Q${X} ${-Y} ${X - 1} ${-Y + 1}L${x} ${-y}H${-x}L${-X + 1} ${-Y + 1}Q${-X} ${-Y} ${-X + 5} ${-Y}Z`} fill={wood.light} />
      <Path d={`M${X} ${-Y + 5}V${Y - 5}Q${X} ${Y} ${X - 5} ${Y}H${-X + 5}Q${-X} ${Y} ${-X + 1} ${Y - 1}L${-x} ${y}H${x}V${-y}L${X - 1} ${-Y + 1}Q${X} ${-Y} ${X} ${-Y + 5}Z`} fill={wood.shade} />
      <Path d={`M${-x} ${-y}H${x}V${-y + 3}H${-x + 3}V${y}H${-x}Z`} fill={P.ink} opacity={0.13} />
    </>
  );
}

/* ------------------------------ the sampler ------------------------------ */

/** Cross-stitch: each letter of the pattern is one stitch of that colour. */
function stitched(rows: readonly string[], of: string, x: number, y: number, size: number): string {
  const s = size * 0.84;
  return rows.map((row, j) => [...row].map((c, i) => (c === of ? `M${(x + i * size).toFixed(1)} ${(y + j * size).toFixed(1)}h${s.toFixed(1)}v${s.toFixed(1)}h${(-s).toFixed(1)}Z` : '')).join('')).join('');
}
const TULIP = ['r.r.r', 'rrrrr', 'rrrrr', '.rrr.', 'g.g.g', '.ggg.', '..g..'];
const HEART = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
const EDGE = Array.from({ length: 10 }, (_, i) => `M${(-53.1 + i * 11.1).toFixed(1)} -41L${(-49.9 + i * 11.1).toFixed(1)} -45.5L${(-46.7 + i * 11.1).toFixed(1)} -41`).join('');
/** Be still: written in running stitch. */
const WORDS = 'M-47 7 V-21 C-36 -22.500 -34 -10 -45.500 -8.500 C-32 -9 -31.500 7.500 -47 7 M-26 -1.500 H-14.500 C-14.500 -10 -26 -10 -26 -1.500 C-26 7.500 -17.500 8.500 -13.500 4 M12 -6.500 C8 -11 1 -9 2 -4.500 C3 0 12 -1.500 12 3 C12 8.500 3.500 8.500 0.500 4.500 M20.500 -17 V2.500 C20.500 6.500 23.500 7.500 26 5.500 M15.500 -8.500 H26 M32.500 -8.500 V6.500 M39.500 -21 V2.500 C39.500 5.500 41 6.500 43 6.500 M48 -21 V2.500 C48 5.500 49.500 6.500 51.500 6.500';
function Sampler() {
  return (
    <>
      <OnWall d={box(75, 68)} />
      <Path d="M-64 -57 H64 V57 H-64 Z" fill={P.linenLight} />
      <Path d="M44 -57 H64 V57 H34 C46 18 48 -24 44 -57 Z" fill={P.linen} />
      <Path d={EDGE} stroke={P.rose} strokeWidth={2.400} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={WORDS} stroke={P.blueShade} strokeWidth={3.400} strokeDasharray="5.200 1.500" fill="none" strokeLinejoin="round" />
      <Circle cx={32.500} cy={-16} r={2.100} fill={P.blueShade} />
      <Path d={stitched(TULIP, 'r', -52, 20, 3.600) + stitched(TULIP, 'r', 34, 20, 3.600)} fill={P.redLight} />
      <Path d={stitched(TULIP, 'g', -52, 20, 3.600) + stitched(TULIP, 'g', 34, 20, 3.600)} fill={P.sageShade} />
      <Path d={stitched(HEART, 'r', -12.400, 21, 3.600)} fill={P.redCloth} />
      <Path d="M-28 31 H-18 M17 31 H27" stroke={P.sageShade} strokeWidth={2.400} strokeDasharray="2.600 1.800" />
      {/* the needle is still in it */}
      <Path d="M46 7 C50 12 56 8 55 2" stroke={P.blueShade} strokeWidth={1.300} fill="none" />
      <Path d="M52 5 L61 -7" stroke={P.silverShade} strokeWidth={2} strokeLinecap="round" />
      <Frame x={64} y={57} t={11} wood={OAK} />
    </>
  );
}

/* ------------------------------ the moon window ------------------------------ */

const LEAD = '#3B4260';
function MoonWindow() {
  return (
    <>
      <Circle cx={5} cy={6} r={76} fill={P.ink} opacity={0.11} />
      <Circle cx={0} cy={0} r={76} fill={P.woodShade} />
      <Path d={band(76, 76, 14, -110, 48)} fill={P.wood} />
      <Path d={band(76, 76, 14, -62, 30)} fill={P.woodLight} />
      {/* the night in coloured glass, pane by pane */}
      <Circle cx={0} cy={0} r={63} fill="#4E6FA3" />
      <Path d="M-63 0 A63 63 0 0 1 -20 -59.700 L-8 -22 L-40 10 Z M34 -53 A63 63 0 0 1 62.600 -8 L28 -6 L14 -24 Z" fill="#5F83B6" />
      <Path d="M-20 -59.700 A63 63 0 0 1 34 -53 L14 -24 L-8 -22 Z M62.600 -8 A63 63 0 0 1 56 29 L28 16 L28 -6 Z" fill="#44639A" />
      <Path d="M-63 0 L-40 10 L-46 42.500 A63 63 0 0 1 -63 0 Z" fill="#6E93C2" />
      <Path d="M-60.500 17.500 C-38 4 -14 12 4 28 C22 14 44 12 61 16 A63 63 0 0 1 -60.500 17.500 Z" fill="#6F9A8E" />
      <Path d="M-57.600 25.500 C-34 22 -10 30 4 46 C10 52 14 57 15 61.200 A63 63 0 0 1 -57.600 25.500 Z" fill="#567F78" />
      <Path d="M-20 -59.700 L-8 -22 L-40 10 L-63 0 M34 -53 L14 -24 L-8 -22 M14 -24 L28 -6 L62.600 -8 M28 -6 V14 M-40 10 L-41 12 M-60.500 17.500 C-38 4 -14 12 4 28 C22 14 44 12 61 16 M-57.600 25.500 C-34 22 -10 30 4 46 C10 52 14 57 15 61.200 M4 28 V46" stroke={LEAD} strokeWidth={2.400} strokeLinejoin="round" fill="none" />
      <Path d="M6 -44 C-18 -42 -32 -20 -22 2 C-12 22 14 26 28 8 C12 12 -2 4 -6 -10 C-10 -24 -4 -36 6 -44 Z" fill="#F4E3B5" stroke={LEAD} strokeWidth={2.400} strokeLinejoin="round" />
      <Path d="M-22 2 C-12 22 14 26 28 8 C12 12 -2 4 -6 -10 C-7 -14 -7.200 -18 -6.700 -22 C-14 -14 -18 -6 -22 2 Z" fill="#E9CF92" />
      <Path d={many('M0 -7 C1 -2 2 -1 7 0 C2 1 1 2 0 7 C-1 2 -2 1 -7 0 C-2 -1 -1 -2 0 -7 Z', [[22, -36, 0, 1], [44, -20, 0, 0.8], [-44, -18, 0, 0.9], [-26, -40, 0, 0.7], [44, 4, 0, 0.6]])} fill="#F8EBC6" />
      {/* one small light is on, down there */}
      <Path d="M-24 34 V27.500 L-18.500 23 L-13 27.500 V34 Z" fill={LEAD} />
      <Path d="M-20.300 33.500 V29.500 H-16.700 V33.500 Z" fill={P.gold} />
      <Circle cx={0} cy={0} r={63} fill="none" stroke={P.woodLine} strokeWidth={3} />
      <Path d="M-50 -28 C-45 -38 -38 -45 -30 -50" stroke={P.linenLight} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.4} />
    </>
  );
}

/* ------------------------------ the plant shelf ------------------------------ */

const ROUNDLEAF = 'M0 0 C-7 -1 -10 -7 -8 -13 C-5 -17 4 -17 7 -13 C10 -7 7 -1 0 0 Z';
/** Leaves on both sides of a line of points, turned as they hang. */
const along = (points: readonly (readonly [number, number])[], s: number, side: number) => many(ROUNDLEAF, points.map(([x, y], i) => [x, y, (i % 2 ? 118 : -118) * side + (i * 37) % 24, s * (1 - i * 0.035)]));
const VINE_A = [[-62, 2], [-68, 14], [-71, 26], [-70, 38], [-73, 50], [-71, 62], [-74, 74]] as const;
const VINE_B = [[-44, 4], [-41, 18], [-43, 30], [-39, 42], [-41, 54]] as const;
function PlantShelf() {
  return (
    <>
      <Path d="M-84 24 H92 V38 H66 L62 58 H56 V38 H-46 L-50 58 H-56 V38 H-84 Z" fill={P.ink} opacity={0.11} />
      <Path d="M-60 28 H-52 V54 Q-52 57 -56 57 Q-60 57 -60 54 Z M52 28 H60 V54 Q60 57 56 57 Q52 57 52 54 Z" fill={P.iron} />
      <Path d="M-52 46 C-46 44 -42 38 -41 30 H-46 C-46 36 -48 40 -52 41 Z M52 46 C46 44 42 38 41 30 H46 C46 36 48 40 52 41 Z" fill={P.ironShade} />
      <Path d="M-79 6 H79 Q81 6 82 8 L87 20 Q87 23 84 23 H-84 Q-87 23 -87 20 L-82 8 Q-81 6 -79 6 Z" fill={P.woodLight} />
      <Path d="M-87 21 H87 V28 Q87 32 83 32 H-83 Q-87 32 -87 28 Z" fill={P.wood} />
      <Path d="M62 21 H87 V28 Q87 32 83 32 H54 C60 29 63 26 62 21 Z" fill={P.woodShade} />
      <Path d="M-28 12 H6 M14 17 H34 M-30 18 H-12" stroke={P.wood} strokeWidth={1.500} strokeLinecap="round" opacity={0.45} />
      {/* the one that wants to see what is downstairs */}
      <Path d="M-52 -14 C-60 -12 -64 -4 -66 10 C-72 30 -68 50 -72 76 M-50 -14 C-44 -12 -42 2 -42 16 C-44 34 -38 44 -40 56 M-52 -14 C-54 -24 -60 -30 -66 -32 M-50 -14 C-48 -26 -42 -32 -34 -33" stroke={P.leafShade} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d={along(VINE_A, 0.78, -1) + many(ROUNDLEAF, [[-60, -24, -80, 0.8], [-40, -26, 70, 0.8], [-52, -16, 8, 1], [-32, -32, 96, 0.7]])} fill={P.leafShade} />
      <Path d="M-66 -12 H-36 L-39 13 Q-39.500 16 -43 16 H-59 Q-62.500 16 -63 13 Z" fill={P.clay} />
      <Path d="M-44 -12 H-36 L-39 13 Q-39.500 16 -43 16 H-49 C-44 8 -42 -2 -44 -12 Z" fill={P.clayShade} />
      <Path d="M-69 -18 H-33 V-12 Q-33 -9 -36 -9 H-66 Q-69 -9 -69 -12 Z" fill={P.clay} />
      <Path d="M-69 -18 C-69 -23 -33 -23 -33 -18 C-33 -14 -69 -14 -69 -18 Z" fill={P.clayLight} />
      <Path d="M-64 -18 C-64 -21 -38 -21 -38 -18 C-38 -15.500 -64 -15.500 -64 -18 Z" fill={P.soilShade} />
      <Path d={along(VINE_B, 0.74, 1) + many(ROUNDLEAF, [[-58, -19, -38, 0.85], [-45, -20, 42, 0.85], [-66, -30, -70, 0.7], [-52, -24, 0, 0.8]]) + along(VINE_A.slice(1, 6).map(([x, y]) => [x + 2, y + 5] as const), 0.6, 1)} fill={P.leaf} />
      {/* and the one that wants to see the ceiling */}
      <Path d="M50 -12 C44 -30 34 -42 26 -58 C40 -54 50 -42 53 -22 Z M52 -12 C60 -28 70 -38 82 -44 C80 -28 68 -18 54 -10 Z" fill={P.leafShade} />
      <Path d="M49 -12 C40 -36 46 -62 54 -79 C64 -62 64 -34 54 -12 Z" fill={P.leaf} />
      <Path d="M54 -79 C64 -62 64 -34 54 -12 H52 C55 -34 57 -58 54 -79 Z M49 -12 C40 -20 30 -24 21 -24 C26 -12 38 -6 50 -8 Z" fill="#9DBB73" />
      <Path d="M34 -14 H68 C69 2 65 13 60 16 H42 C37 13 33 2 34 -14 Z" fill={P.blue} />
      <Path d="M58 -14 H68 C69 2 65 13 60 16 H51 C58 8 60 -4 58 -14 Z" fill={P.blueShade} />
      <Path d="M34 -14 C34 -19 68 -19 68 -14 C68 -10 34 -10 34 -14 Z" fill={P.blueLight} />
      <Path d="M38 -14 C38 -17 64 -17 64 -14 C64 -11.500 38 -11.500 38 -14 Z" fill={P.soilShade} />
      <Path d="M39.500 -6 C39.500 -1 40.500 4 42 7" stroke={P.linenLight} strokeWidth={2.800} strokeLinecap="round" fill="none" opacity={0.7} />
    </>
  );
}

/* ------------------------------ green pastures, still waters ------------------------------ */

const SHEEP = spot(0, 0, 7, 5) + spot(-5, -2, 4) + spot(5, -2, 4) + spot(0, -4, 5);
function Landscape() {
  return (
    <>
      <OnWall d={box(93, 68)} />
      <Path d="M-81 -56 H81 V56 H-81 Z" fill="#CFE5E6" />
      <Path d="M-81 -18 H81 V2 H-81 Z" fill="#F1EBD3" />
      <Circle cx={-40} cy={-26} r={12} fill={P.light} />
      <Path d={spot(30, -38, 15, 5) + spot(40, -42, 10, 6) + spot(50, -38, 11, 4)} fill={P.cloud} />
      <Path d="M-81 -6 C-58 -20 -34 -20 -10 -8 C14 -22 48 -28 81 -14 V20 H-81 Z" fill="#B9CBA2" />
      <Path d="M-81 8 C-54 -6 -22 -4 6 6 C34 -6 60 -6 81 0 V56 H-81 Z" fill="#A6BE84" />
      <Path d="M81 12 C50 8 24 12 12 20 C0 28 22 32 12 40 C4 46 -14 48 -22 56 H48 C48 48 60 44 58 36 C56 28 40 26 52 20 C60 16 72 16 81 17 Z" fill={P.water} />
      <Path d="M66 14.500 H74 M24 24 H38 M28 37 H48 M10 50 H30" stroke={P.foam} strokeWidth={1.900} strokeLinecap="round" opacity={0.85} />
      <Path d="M-81 26 C-58 16 -28 18 -8 30 C-2 36 -18 46 -22 56 H-81 Z" fill={P.leaf} />
      <Path d="M58 56 C62 44 70 38 81 36 V56 Z" fill={P.leaf} />
      {/* a tree to lie down under */}
      <Path d="M58 6 C59 -2 58 -8 57 -14 H62 C61 -8 62 -2 64 6 Z" fill={P.trunk} />
      <Path d={spot(50, -20, 10) + spot(60, -28, 12) + spot(70, -19, 10) + spot(60, -16, 11)} fill={P.leafShade} />
      <Path d={spot(48, -22, 7) + spot(57, -31, 8.500) + spot(67, -22, 6.500)} fill="#9DBB73" />
      {[[-52, 30, 1.050], [-30, 38, 1.200], [-62, 44, 1.250]].map(([x, y, s]) => (
        <G key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <Path d="M-3.500 3 V8 M3.500 3 V8" stroke={P.hoof} strokeWidth={1.700} strokeLinecap="round" />
          <Path d={SHEEP} fill={P.cream} />
          <Ellipse cx={-8.500} cy={-2} rx={3.200} ry={3.800} fill="#E9D3BA" />
        </G>
      ))}
      <Frame x={81} y={56} t={12} wood={GILT} />
      <Path d="M-87 -62 H87 V62 H-87 Z" fill="none" stroke={P.brassShade} strokeWidth={1.500} opacity={0.6} />
    </>
  );
}

/* ------------------------------ the clock with the hours of prayer ------------------------------ */

const mark = (i: number, from: number, to: number) => {
  const a = (i / 12) * 2 * Math.PI;
  return `M${(Math.sin(a) * from).toFixed(1)} ${(-Math.cos(a) * from).toFixed(1)}L${(Math.sin(a) * to).toFixed(1)} ${(-Math.cos(a) * to).toFixed(1)}`;
};
function WallClock() {
  return (
    <>
      <Circle cx={5} cy={6} r={65} fill={P.ink} opacity={0.11} />
      <Circle cx={0} cy={0} r={65} fill={P.walnutShade} />
      <Path d={band(65, 65, 12, -125, 75)} fill={P.walnut} />
      <Path d={band(65, 65, 12, -68, 42)} fill={P.walnutLight} />
      <Circle cx={0} cy={0} r={54} fill={P.brass} />
      <Circle cx={0} cy={0} r={51} fill={P.linenLight} />
      <Path d="M28 -42.600 A51 51 0 0 1 -14 49 C16 44 36 22 36 -4 C36 -20 34 -32 28 -42.600 Z" fill={P.linen} />
      <Path d={[1, 2, 4, 5, 7, 8, 10, 11].map(i => mark(i, 42, 45.500)).join('')} stroke={P.walnut} strokeWidth={2.600} strokeLinecap="round" />
      {/* the hours people stop at: the sun coming up, high, going down, and the star */}
      <Path d={spot(0, -41, 5)} fill={P.gold} />
      <Path d="M0 -49 V-48 M-8 -41 H-7 M7 -41 H8 M-5.700 -46.700 L-5 -46 M5.700 -46.700 L5 -46 M-5.700 -35.300 L-5 -36 M5.700 -35.300 L5 -36" stroke={P.gold} strokeWidth={2} strokeLinecap="round" />
      <Path d="M36 3 C36 -4 46 -4 46 3 Z M-46 3 C-46 -4 -36 -4 -36 3 Z" fill={P.redLight} />
      <Path d="M34.500 4.500 H47.500 M-47.500 4.500 H-34.500" stroke={P.redCloth} strokeWidth={2.200} strokeLinecap="round" />
      <Path d="M2 35 C-5 36 -7 45 0 47 C-3 43 -2 38 2 35 Z" fill={P.blueShade} />
      <Path d="M0 0 L0 -30" stroke={P.ink} strokeWidth={3} strokeLinecap="round" />
      <Path d="M0 0 L22 0" stroke={P.ink} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={0} cy={0} r={4} fill={P.brass} />
      <Circle cx={-0.800} cy={-0.800} r={1.600} fill={P.brassLight} />
    </>
  );
}

/* ------------------------------ the lamb on its banner ------------------------------ */

const CLOTH = 'M-51 -80 H51 V76 Q51 79 48.500 77 L2 56 Q0 55 -2 56 L-48.500 77 Q-51 79 -51 76 Z';
function Banner() {
  return (
    <>
      <OnWall d={`${CLOTH}M-61 -88 H61 V-80 H-61 Z`} />
      <Path d={CLOTH} fill="#54719F" />
      <Path d="M30 -80 H51 V76 Q51 79 48.500 77 L26 66.800 C32 20 34 -36 30 -80 Z M-20 -80 H-12 C-14 -30 -14 20 -18 63.200 L-25 66.400 C-20 20 -19 -36 -20 -80 Z" fill="#46608C" />
      <Path d="M-43 -72 H43 V63 L0 43.500 L-43 63 Z" fill="none" stroke={P.brassLight} strokeWidth={3} strokeLinejoin="round" />
      {/* the lamb */}
      <Circle cx={-16} cy={-32} r={19} fill={P.brassLight} />
      <Circle cx={-16} cy={-32} r={14} fill="#54719F" />
      <Path d="M-12 14 V27 M-3 16 V27 M14 16 V27 M22 14 V27" stroke={P.hoof} strokeWidth={4.400} strokeLinecap="round" />
      <Path d={spot(-6, 0, 12) + spot(6, -6, 13) + spot(19, -2, 12) + spot(25, 8, 9) + spot(8, 9, 17, 10) + spot(-10, 8, 9)} fill={P.creamShade} />
      <Path d={spot(-7, -2, 11) + spot(5, -8, 12) + spot(17, -5, 10.500) + spot(5, 4, 15, 9)} fill={P.cream} />
      <Path d="M-27 -36 C-22 -43 -10 -42 -7 -34 C-4 -26 -6 -16 -13 -13 C-20 -11 -26 -15 -28 -22 C-29 -27 -30 -32 -27 -36 Z" fill="#F1E2CC" />
      <Path d="M-9 -34 C-3 -38 4 -35 5 -29 C0 -26 -6 -27 -9 -30 Z M-26 -35 C-31 -38 -36 -35 -37 -30 C-33 -28 -29 -29 -27 -31 Z" fill="#E9D3BA" />
      <Path d={spot(-15, -41, 6) + spot(-21, -39, 5) + spot(-9, -38, 5)} fill={P.cream} />
      <Path d={spot(-22.500, -26, 1.800) + spot(-13, -26, 1.800)} fill={P.ink} />
      <Path d="M-20 -20 Q-17.800 -18 -15.500 -20" stroke={P.ink} strokeWidth={1.500} strokeLinecap="round" fill="none" />
      <Path d={spot(-25, -21, 2.200, 1.700) + spot(-10.500, -21, 2.200, 1.700)} fill={P.coral} opacity={0.6} />
      <Path d="M-33 33 C-20 28 24 28 35 33" stroke={P.sage} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d={many('M0 4 C-3 2 -3 -3 0 -5 C3 -3 3 2 0 4 Z', [[-27, 27, 0, 0.8], [33, 27, 0, 0.8]])} fill={P.linenLight} />
      {/* the rod it hangs on */}
      <Path d="M-58 -84 H58" stroke={P.woodShade} strokeWidth={8} strokeLinecap="round" />
      <Path d="M-58 -85.500 H58" stroke={P.woodLight} strokeWidth={4.500} strokeLinecap="round" />
      <Path d="M-46 -89.500 V-76 M-23 -89.500 V-76 M0 -89.500 V-76 M23 -89.500 V-76 M46 -89.500 V-76" stroke="#6E8CBB" strokeWidth={8} />
      <Circle cx={-60} cy={-84} r={5} fill={P.woodLight} />
      <Circle cx={60} cy={-84} r={5} fill={P.wood} />
    </>
  );
}

/* ------------------------------ ivy ------------------------------ */

const VINES = 'M-76 -82 C-56 -86 -40 -72 -20 -74 C4 -76 22 -60 44 -66 C58 -70 68 -60 76 -50 M-70 -82 C-76 -56 -58 -40 -62 -16 C-66 6 -48 20 -52 44 C-54 60 -44 72 -46 86 M-20 -74 C-16 -56 -26 -42 -20 -24 C-16 -10 -24 2 -18 18 M44 -66 C40 -52 50 -42 46 -26';
const IVY_AT = [
  [-66, -84, 30, 1.1], [-46, -78, 150, 1], [-30, -75, 20, 1.15], [-8, -74, 160, 1], [8, -70, 14, 1.1], [26, -64, 166, 1], [40, -66, 10, 1.05], [60, -66, 40, 1], [74, -52, 110, 0.9],
  [-72, -66, -70, 1], [-64, -46, 80, 1.1], [-60, -26, -76, 1.05], [-64, -6, 86, 1], [-58, 12, -72, 1.1], [-50, 32, 84, 1], [-53, 52, -80, 0.95], [-47, 68, 78, 0.85], [-46, 84, 180, 0.75],
  [-18, -56, 84, 0.95], [-24, -40, -78, 0.9], [-20, -22, 80, 0.9], [-21, -4, -74, 0.8], [-18, 14, 176, 0.75], [43, -50, 82, 0.9], [47, -36, -80, 0.8], [46, -24, 176, 0.7],
] as const;
const IVY_ALL = many(IVY, IVY_AT);
/** One of them thinks it is autumn. */
const TURNED = many(IVY, [IVY_AT[8]]);
const IVY_LIGHT = many(IVY, IVY_AT.filter((_, i) => i % 3 === 0).map(([x, y, turn, s]) => [x - 3, y + 2, turn - 50, s * 0.86]));
const VEINS = IVY_AT.filter((_, i) => i % 3 !== 0).map(([x, y, turn, s]) => put('M0 -2 L0 -13', x, y, turn, s)).join('');
function IvyWall() {
  return (
    <>
      <Path d={IVY_ALL} fill={P.ink} opacity={0.1} transform="translate(5 6)" />
      <Path d={VINES} stroke={P.trunk} strokeWidth={3.200} strokeLinecap="round" fill="none" />
      <Path d={IVY_ALL} fill={P.leafShade} />
      <Path d={VEINS} stroke={P.leaf} strokeWidth={1.500} strokeLinecap="round" />
      <Path d={IVY_LIGHT} fill={P.leaf} />
      <Path d={TURNED} fill="#D2904F" />
    </>
  );
}

/* ------------------------------ the mirror ------------------------------ */

function Mirror() {
  return (
    <>
      <Ellipse cx={5} cy={12} rx={50} ry={67} fill={P.ink} opacity={0.11} />
      <Path d="M-14 -58 C-22 -62 -22 -74 -12 -73 C-6 -72 -6 -66 -10 -65 C-7 -72 -3 -75 0 -75 C3 -75 7 -72 10 -65 C6 -66 6 -72 12 -73 C22 -74 22 -62 14 -58 Z" fill={P.brass} />
      <Ellipse cx={0} cy={6} rx={50} ry={67} fill={P.brassShade} />
      <G transform="translate(0 6)">
        <Path d={band(50, 67, 10, -140, 80)} fill={P.brass} />
        <Path d={band(50, 67, 10, -100, 36)} fill={P.brassLight} />
      </G>
      <Ellipse cx={0} cy={6} rx={41} ry={58} fill={P.pane} />
      <Path d="M26 -39 C35 -28 41 -12 41 6 C41 38 23 64 0 64 C-6 64 -12 62 -17 59 C12 54 30 30 31 0 C31.500 -14 30 -28 26 -39 Z" fill={P.paneShade} />
      <Path d="M-27 -14 L-3 -44 M-30 10 L8 -38" stroke={P.linenLight} strokeWidth={6} strokeLinecap="round" opacity={0.75} />
      <Path d="M-24 24 L-16 14" stroke={P.linenLight} strokeWidth={4} strokeLinecap="round" opacity={0.6} />
      {/* somebody small has looked in it from very near */}
      <Path d={spot(4, 47, 4.500, 3.600) + spot(-1.500, 41.500, 1.700, 2) + spot(2.600, 40, 1.700, 2) + spot(6.800, 40.400, 1.700, 2) + spot(10, 43, 1.600, 1.900)} fill={P.linenLight} opacity={0.8} />
    </>
  );
}

/* ------------------------------ where Paul went ------------------------------ */

/** Degrees east and north, on the cloth. */
const at = ([east, north]: readonly [number, number]) => [(east - 23.5) * 5.5, (37.6 - north) * 7.7] as const;
const land = (list: readonly (readonly [number, number])[], r = 3) => soft(list.map(at), r);
const LANDS = land([[9, 46.2], [9, 44.3], [10.3, 43.5], [11.1, 42.4], [12.3, 41.6], [14, 40.7], [15.4, 39.9], [15.7, 38.1], [16.6, 38.5], [17.1, 39.2], [16.7, 40.3], [18.4, 39.8], [18.2, 40.6], [16, 41.7], [14, 42.6], [13.4, 43.7], [12.3, 44.6], [12.8, 45.6], [13.9, 45.2], [15.2, 44], [17.2, 42.9], [19.3, 41.8], [19.4, 40.2], [20.8, 38.9], [21.4, 37], [22.6, 36.5], [23.2, 37.3], [24, 37.8], [22.9, 39.3], [22.8, 40.3], [24, 40.3], [26, 40.7], [28.9, 41.2], [28, 43], [29.6, 45], [30.5, 46.2]])
  + land([[29.2, 41.1], [27.3, 40.3], [26.2, 39.8], [26.9, 38.4], [27.3, 37.2], [28.4, 36.6], [30.5, 36.5], [32.6, 36], [34.2, 36.4], [36, 36.6], [35.8, 35.2], [35.3, 33.2], [34.6, 31.7], [33, 31], [31, 31.5], [29, 30.8], [25, 31.6], [22.6, 32.8], [20.3, 32.4], [19.5, 30.6], [16, 31.2], [15.2, 32.4], [11.4, 33.2], [10.2, 34.4], [11, 37], [9, 37.3], [9, 29.3], [38, 29.3], [38, 41.1], [35, 41.9], [32, 41.5]])
  + land([[12.5, 38], [15.4, 38.2], [15.1, 36.7], [13.6, 37.1]], 2) + land([[23.5, 35.6], [26.3, 35.3], [26, 34.9], [23.6, 35.2]], 1.5) + land([[32.3, 35], [34.5, 35.7], [33.8, 34.9], [32.6, 34.6]], 2);
const way = (list: readonly (readonly [number, number])[]) => {
  const p = list.map(at);
  return p.slice(1).reduce((d, [x, y], i) => {
    const [ax, ay] = p[i];
    return `${d}Q${((ax + x) / 2 + (y - ay) * 0.16).toFixed(1)} ${((ay + y) / 2 - (x - ax) * 0.16).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }, `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`);
};
/** By land and sea to Greece and back, and the voyage to Rome, with the storm and Malta. */
const TO_GREECE = way([[36.2, 36.2], [32.5, 37.7], [26.3, 39.7], [24.3, 40.9], [23, 40.6], [23.7, 38], [22.9, 37.9], [27.3, 37.9]]);
const TO_ROME = way([[34.9, 32.5], [35.3, 33.6], [30, 36.3], [24.8, 34.9], [14.4, 35.9], [15.3, 37.1], [14.2, 40.8], [12.5, 41.8]]);
const TOWNS = ([[36.2, 36.2], [24.3, 40.9], [23.7, 38], [27.3, 37.9], [34.9, 32.5], [14.4, 35.9]] as const).map(at).map(([x, y]) => spot(x, y, 2.6)).join('');
function JourneysMap() {
  const [rx, ry] = at([12.5, 41.8]);
  return (
    <>
      <OnWall d="M-82 -74 H82 V72 H-82 Z" />
      <Path d="M-81 -72 H81 V70 H-81 Z" fill={P.boardLight} />
      <Path d="M-79.700 -65 H79.700 V61 H-79.700 Z" fill="#A9CDD1" />
      <Path d={LANDS} fill="#C9A873" transform="translate(0.800 1.600)" />
      <Path d={LANDS} fill="#F0DDB0" />
      <Path d="M-81 -72 H81 V-62 H-81 Z M-81 58 H81 V70 H-81 Z M-81 -72 H-75 V70 H-81 Z M75 -72 H81 V70 H75 Z" fill={P.boardLight} />
      <Path d="M-75 -62 H75 V58 H-75 Z" fill="none" stroke={P.woodShade} strokeWidth={1.600} />
      <Path d={TO_GREECE} stroke={P.blueShade} strokeWidth={2} strokeDasharray="4 3.400" strokeLinecap="round" fill="none" />
      <Path d={TO_ROME} stroke={P.redCloth} strokeWidth={2.300} strokeDasharray="4.600 3.600" strokeLinecap="round" fill="none" />
      <Path d={TOWNS} fill={P.boardInk} />
      <Circle cx={rx} cy={ry} r={4} fill={P.redCloth} />
      {/* the ship, before the storm */}
      <Path d="M-27 32 H-9 C-10 37 -13 39 -18 39 C-23 39 -26 37 -27 32 Z" fill={P.woodShade} />
      <Path d="M-18 31 V16" stroke={P.woodLine} strokeWidth={1.600} strokeLinecap="round" />
      <Path d="M-16.500 17 C-9 19 -7 25 -8 30 H-16.500 Z M-19.500 19 C-24 21 -26 26 -26 30 H-19.500 Z" fill={P.linenLight} />
      <Path d="M-31 42 q3 -2.500 6 0 t6 0 t6 0 M52 -50 L55 -56 L58 -50 L55 -52 Z" stroke={P.waterDeep} strokeWidth={1.600} strokeLinecap="round" fill="none" />
      <Path d="M81 -72 V70 H62 C72 30 74 -24 68 -72 Z" fill={P.ink} opacity={0.06} />
      <Path d="M-85 -74 H85 M-85 72 H85" stroke={P.woodShade} strokeWidth={8} strokeLinecap="round" />
      <Path d="M-85 -75.500 H85 M-85 70.500 H85" stroke={P.woodLight} strokeWidth={4.200} strokeLinecap="round" />
    </>
  );
}

/* ------------------------------ the lancet window ------------------------------ */

const LANCET = (x: number, top: number, foot: number, spring: number) => `M${-x} ${foot} V${spring} C${-x} ${spring - (spring - top) * 0.52} ${-x * 0.44} ${top + (spring - top) * 0.2} 0 ${top} C${x * 0.44} ${top + (spring - top) * 0.2} ${x} ${spring - (spring - top) * 0.52} ${x} ${spring} V${foot} Z`;
const PANES = Array.from({ length: 9 }, (_, i) => -14 + i * 12);
function LancetWindow() {
  return (
    <>
      <Path d={LANCET(45, -97, 90, -26)} fill={P.ink} opacity={0.11} transform="translate(5 6)" />
      <Path d={LANCET(45, -97, 90, -26)} fill={P.stoneShade} />
      <Path d="M-45 90 V-26 C-45 -63 -20 -83 0 -97 L0 -84 C-16 -72 -36 -56 -36 -24 V90 Z" fill="#E6DECF" />
      <Path d="M0 -97 C10 -90 21 -82.500 29.500 -72 L22 -65.500 C16 -73 8 -78.500 0 -84 Z" fill={P.stone} />
      {/* the glass: a border of small panes, and what came down over the river */}
      <Path d={LANCET(36, -84, 88, -22)} fill="#5F83B6" />
      <Path d="M-36 88 V-22 C-36 -32 -34 -40 -30 -47 L-22 -40 C-25 -34 -26 -28 -26 -22 V88 Z M36 88 V-22 C36 -32 34 -40 30 -47 L22 -40 C25 -34 26 -28 26 -22 V88 Z" fill="#DE9A86" />
      <Path d={PANES.filter((_, i) => i % 2).map(y => `M-36 ${y}H-26V${Math.min(88, y + 12)}H-36ZM26 ${y}H36V${Math.min(88, y + 12)}H26Z`).join('')} fill="#EFC66E" />
      <Path d="M-26 -22 C-26 -38 -14 -52 0 -64 C14 -52 26 -38 26 -22 V6 L0 -18 L-26 6 Z" fill="#7FA3CF" />
      <Path d="M0 -64 L9 -55.500 L3 -30 L0 -18 L-3 -30 L-9 -55.500 Z M-26 -12 L-3 -30 L0 -18 L-26 6 Z M26 -12 L3 -30 L0 -18 L26 6 Z" fill="#F4DFA0" />
      <Path d="M-26 52 C-14 46 -8 58 4 52 C12 48 20 50 26 53 V88 H-26 Z" fill="#6FA9A0" />
      <Path d="M-26 66 C-14 60 -8 72 4 66 C12 62 20 64 26 67 V88 H-26 Z" fill="#568C88" />
      <Path d={`M-26 88 V-22 C-26 -28 -25 -34 -22 -40 M26 88 V-22 C26 -28 25 -34 22 -40 M-22 -40 L-30 -47 M22 -40 L30 -47 M-22 -40 C-16 -50 -8 -57 0 -64 C8 -57 16 -50 22 -40 M0 -64 V-84 M-9 -55.500 L0 -18 L9 -55.500 M-26 -12 L-3 -30 M26 -12 L3 -30 M-26 6 L0 -18 L26 6 M-26 52 C-14 46 -8 58 4 52 C12 48 20 50 26 53 M-26 66 C-14 60 -8 72 4 66 C12 62 20 64 26 67 M0 34 V52 M-26 26 L-14 20 M26 26 L14 20${PANES.map(y => `M-36 ${y}H-26M26 ${y}H36`).join('')}`} stroke={LEAD} strokeWidth={1.900} strokeLinejoin="round" fill="none" />
      <Path d="M0 34 C-6 30 -6 20 -4 14 C-12 18 -22 16 -24 6 C-16 10 -10 4 -6 -2 C-5 -8 5 -8 6 -2 C10 4 16 10 24 6 C22 16 12 18 4 14 C6 20 6 30 0 34 Z" fill={P.cream} stroke={LEAD} strokeWidth={1.900} strokeLinejoin="round" />
      <Path d="M-2 31 L0 37 L2 31 Z" fill={P.beak} />
      <Path d={LANCET(36, -84, 88, -22)} fill="none" stroke={P.stoneShade} strokeWidth={2.400} />
      <Path d="M-46 86 H46 L49 92 H-49 Z" fill="#E6DECF" />
      <Path d="M-49 91 H49 V95 Q49 98 46 98 H-46 Q-49 98 -49 95 Z" fill={P.stone} />
      <Path d="M32 91 H49 V95 Q49 98 46 98 H26 C31 96 33 94 32 91 Z" fill={P.stoneShade} />
    </>
  );
}

/* ------------------------------ the quilt ------------------------------ */

const DOTS = (x: number, y: number) => [[-14, -14], [0, -14], [14, -14], [-7, -2], [7, -2], [-14, 10], [0, 10], [14, 10]].map(([a, b]) => spot(x + a, y + b + 2, 2.6)).join('');
const STRIPES = (x: number, y: number) => [-16, -6, 4, 14].map(a => `M${x + a} ${y - 24}V${y + 24}`).join('');
const QHEART = 'M0 -6 C-4 -14 -16 -12 -15 -2 C-14 6 -6 11 0 16 C6 11 14 6 15 -2 C16 -12 4 -14 0 -6 Z';
const QSTAR = soft(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI; const r = i % 2 ? 7.5 : 17; return [Math.sin(a) * r, -Math.cos(a) * r] as const; }), 2.5);
const [Q0, Q1, Q2] = [-46, 2, 50];
function Quilt() {
  return (
    <>
      <OnWall d="M-76 -70 H76 V76 H-76 Z" />
      <Path d="M-74 -72 H74 V74 C60 80 44 75 30 78 C14 81 -2 75 -18 78 C-36 81 -56 75 -74 77 Z" fill={P.linen} />
      <Path d={`M-71 ${Q0 - 24}h46v46h-46Z M25 ${Q1 - 22}h46v46h-46Z`} fill={P.rose} />
      <Path d={`M-23 ${Q0 - 24}h46v46h-46Z M-71 ${Q2 - 20}h46v42h-46Z`} fill={P.blue} />
      <Path d={`M25 ${Q0 - 24}h46v46h-46Z M-23 ${Q2 - 20}h46v42h-46Z`} fill={P.sage} />
      <Path d={`M-71 ${Q1 - 22}h46v46h-46Z`} fill={P.brassLight} />
      <Path d={`M25 ${Q2 - 20}h46v42h-46Z`} fill={P.plumLight} />
      <Path d={`M-23 ${Q1 - 22}h46v46h-46Z`} fill={P.linenLight} />
      <Path d={DOTS(0, Q0 - 2) + DOTS(-48, Q2 + 1)} fill={P.linenLight} opacity={0.85} />
      <Path d={STRIPES(48, Q0 - 1)} stroke={P.sageLight} strokeWidth={4} />
      <Path d={put(QHEART, 0, Q1 - 1)} fill={P.redCloth} />
      <Path d={put(QSTAR, -48, Q0)} fill={P.linenLight} />
      <Path d={put(QSTAR, 48, Q2 + 1)} fill={P.linenLight} opacity={0.9} />
      <Path d={`M-66 ${Q1 - 10}H-30 M-66 ${Q1 + 1}H-30 M-66 ${Q1 + 12}H-30`} stroke={P.brass} strokeWidth={3.400} />
      <Path d={put(QHEART, 48, Q1 + 1, 0, 0.55) + put(QHEART, 0, Q2, 0, 0.55)} fill={P.linenLight} />
      {/* sewn by hand, all round every patch */}
      <Path d="M-24 -70 V74 M24 -70 V74 M-72 -23 H72 M-72 27 H72" stroke={P.linenLight} strokeWidth={2} strokeDasharray="4 3.400" strokeLinecap="round" />
      <Path d="M40 -72 H74 V74 C64 78 54 77 44 76.500 C52 30 52 -24 40 -72 Z M-52 -72 H-40 C-44 -24 -44 30 -42 77 L-54 76.500 C-50 30 -50 -24 -52 -72 Z" fill={P.ink} opacity={0.08} />
      <Path d="M-78 -78 H78" stroke={P.woodShade} strokeWidth={8} strokeLinecap="round" />
      <Path d="M-78 -79.500 H78" stroke={P.woodLight} strokeWidth={4.500} strokeLinecap="round" />
      <Path d="M-64 -82 V-66 M-32 -82 V-66 M0 -82 V-66 M32 -82 V-66 M64 -82 V-66" stroke={P.linen} strokeWidth={8} />
      <Path d="M-64 -68 H-63.900 M-32 -68 H-31.900 M0 -68 H0.100 M32 -68 H32.100 M64 -68 H64.100" stroke={P.redCloth} strokeWidth={3.400} strokeLinecap="round" />
    </>
  );
}

/* ------------------------------ the note board ------------------------------ */

const CRUMBS = [[-60, -30], [-38, 34], [-8, -46], [22, 20], [54, 44], [66, -12], [-70, 12], [4, 44], [40, -48], [-26, -6], [70, 30], [-54, 48]].map(([x, y]) => spot(x, y, 2.2, 1.6)).join('');
type Slip = readonly [x: number, y: number, turn: number, w: number, h: number, paper: string, pin: string, lines: number];
const SLIPS: readonly Slip[] = [[-52, -24, -5, 42, 38, P.linenLight, P.redCloth, 3], [2, -27, 4, 44, 34, '#F5D9CF', P.blueShade, 2], [54, -22, -3, 36, 40, '#DDE8D0', P.brass, 3], [-34, 29, 5, 48, 36, '#DCE8EE', P.brass, 2], [26, 29, -6, 38, 38, P.linenLight, P.sageShade, 0]];
function NoteBoard() {
  return (
    <>
      <OnWall d={box(90, 72)} />
      <Path d="M-80 -62 H80 V62 H-80 Z" fill="#D3AB74" />
      <Path d={CRUMBS} fill="#B98E55" />
      {SLIPS.map(([x, y, turn, w, h, paper, pin, lines]) => (
        <G key={x} transform={`translate(${x} ${y}) rotate(${turn})`}>
          <Path d={`M${-w / 2 + 2} ${-h / 2 + 3}H${w / 2 + 2}V${h / 2 + 3}H${-w / 2 + 2}Z`} fill={P.ink} opacity={0.12} />
          <Path d={`M${-w / 2} ${-h / 2}H${w / 2}V${h / 2 - 7}L${w / 2 - 7} ${h / 2}H${-w / 2}Z`} fill={paper} />
          <Path d={`M${w / 2} ${h / 2 - 7}L${w / 2 - 7} ${h / 2}V${h / 2 - 7}Z`} fill={P.ink} opacity={0.14} />
          {lines ? <Path d={Array.from({ length: lines }, (_, i) => `M${-w / 2 + 6} ${-h / 2 + 14 + i * 7.5}H${w / 2 - 6 - ((i * 11 + x) & 7) - (i === lines - 1 ? 9 : 0)}`).join('')} stroke={P.walnut} strokeWidth={1.700} strokeLinecap="round" opacity={0.5} /> : <Path d={put(QHEART, 0, 3, 0, 0.66)} fill={P.redCloth} />}
          <Circle cx={0.800} cy={-h / 2 + 5.200} r={3.400} fill={P.ink} opacity={0.2} />
          <Circle cx={0} cy={-h / 2 + 4} r={3.400} fill={pin} />
        </G>
      ))}
      {/* one of them has been answered: somebody pinned a flower there */}
      <Path d="M62 52 C60 42 64 34 66 24" stroke={P.leafShade} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d={put(ROUNDLEAF, 62, 44, -60, 0.6)} fill={P.leaf} />
      <Path d={[0, 72, 144, 216, 288].map(a => { const t = (a * Math.PI) / 180; return spot(66 + Math.sin(t) * 4.6, 20 - Math.cos(t) * 4.6, 3.4); }).join('')} fill={P.linenLight} />
      <Circle cx={66} cy={20} r={2.600} fill={P.gold} />
      <Frame x={80} y={62} t={11} wood={WALNUT} />
    </>
  );
}

markArt(OnWall, Frame, Sampler, MoonWindow, PlantShelf, Landscape, WallClock, Banner, IvyWall, Mirror, JourneysMap, LancetWindow, Quilt, NoteBoard);

export const WALL: Record<string, PieceArt> = {
  sampler: { front: Sampler },
  moonwindow: { front: MoonWindow },
  plantshelf: { front: PlantShelf },
  landscape: { front: Landscape },
  wallclock: { front: WallClock },
  banner: { front: Banner },
  ivy: { front: IvyWall },
  mirror: { front: Mirror },
  map: { front: JourneysMap },
  lancet: { front: LancetWindow },
  quilt: { front: Quilt },
  noteboard: { front: NoteBoard },
};
