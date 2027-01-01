'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The collection, what stands low on the floor: the prayer kneeler, the pillow pile, the moss with its mushrooms, the old
// books, the candle table and the little fire pit.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { spot } from '@/games/scenes/brush';

import { Fx } from '../../Fx';
import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';
import { Flame, many, Wax } from './b-kit';

/* ------------------------------ the kneeler ------------------------------ */

/** The prayer book that lies open on it, flat in front of you: (0, 0) is the middle of its near edge. */
function OpenBook() {
  return (
    <>
      <Path d="M-27 0 L-23 -18 H23 L27 0 Q27 2.5 24 2.5 H-24 Q-27 2.5 -27 0 Z" fill={P.blueShade} />
      <Path d="M0 -1 C-7 -4 -17 -4 -24.5 -1.500 L-21 -18 C-15 -20 -6 -20 0 -17.500 Z" fill={P.linenLight} />
      <Path d="M0 -1 C7 -4 17 -4 24.5 -1.500 L21 -18 C15 -20 6 -20 0 -17.500 Z" fill={P.linen} />
      <Path d="M-18 -14.500 L-5 -14.500 M-18.800 -10.500 L-5 -10.500 M-19.600 -6.500 L-9 -6.500 M5 -14.500 H17.500 M5 -10.500 H18.300 M5 -6.500 H15" stroke={P.linenShade} strokeWidth={1.300} strokeLinecap="round" />
      <Path d="M6 -18 C7 -10 5.500 -4 7 2 L6 8 L9 6.500 L11 9 L10.500 1 C9.500 -5 10.500 -12 9.500 -18.500 Z" fill={P.redCloth} />
    </>
  );
}
function KneelerFront() {
  return (
    <>
      {/* the desk, further back: two posts, a board with a cross, and the sloping top */}
      <Path d="M-50 -112 H-38 V-26 H-50 Z M38 -112 H50 V-26 H38 Z" fill={P.walnut} />
      <Path d="M-40 -108 H40 V-34 H-40 Z" fill={P.walnutLight} />
      <Path d="M22 -108 H40 V-34 H12 C22 -52 26 -84 22 -108 Z" fill={P.walnut} />
      <Path d="M-40 -108 H40 V-98 Q0 -92 -40 -98 Z M45 -112 H50 V-26 H45 Z" fill={P.walnutShade} />
      <Path d="M-4 -92 H4 V-80 H14 V-72.500 H4 V-51 H-4 V-72.500 H-14 V-80 H-4 Z" fill={P.brass} />
      <Path d="M1.500 -92 H4 V-80 H14 V-72.500 H4 V-51 H1.500 V-75.500 H-14 V-72.500 H-4 V-75.500 Z" fill={P.brassShade} opacity={0.75} />
      <Path d="M-56 -113 H56 V-107 Q56 -103 52 -103 H-52 Q-56 -103 -56 -107 Z" fill={P.walnut} />
      <Path d="M38 -113 H56 V-107 Q56 -103 52 -103 H30 C36 -105 39 -108 38 -113 Z" fill={P.walnutShade} />
      <Path d="M-49 -132 H49 Q51.500 -132 52 -130 L56 -113 Q56 -110 53 -110 H-53 Q-56 -110 -56 -113 L-52 -130 Q-51.500 -132 -49 -132 Z" fill="#C99C73" />
      <G transform="translate(0 -112.5)"><OpenBook /></G>
      {/* where the knees go */}
      <Path d="M-52 -20 H52 V-3 Q52 0 49 0 H42 Q39 0 39 -3 V-7 H-39 V-3 Q-39 0 -42 0 H-49 Q-52 0 -52 -3 Z" fill={P.walnut} />
      <Path d="M34 -20 H52 V-3 Q52 0 49 0 H46 C48 -8 44 -14 34 -20 Z" fill={P.walnutShade} />
      <Path d="M-46 -46 C-20 -49 20 -49 46 -46 C50 -42 54 -32 54 -25 C30 -19 -30 -19 -54 -25 C-54 -32 -50 -42 -46 -46 Z" fill={P.redLight} />
      <Path d="M-54 -26 C-30 -20 30 -20 54 -26 C57 -21 56 -15 52 -13 C30 -9 -30 -9 -52 -13 C-56 -15 -57 -21 -54 -26 Z" fill={P.redCloth} />
      <Path d="M54 -26 C57 -21 56 -15 52 -13 C42 -11 32 -10.300 22 -10 C34 -13 42 -18 44 -24 C48 -24.600 51 -25.300 54 -26 Z" fill={P.redShade} />
      {/* two hollows: somebody comes here every day */}
      <Ellipse cx={-18} cy={-36} rx={13} ry={4.600} fill={P.redCloth} opacity={0.6} />
      <Ellipse cx={18} cy={-36} rx={13} ry={4.600} fill={P.redCloth} opacity={0.6} />
    </>
  );
}
/** Its front, where you kneel, to the right. */
function KneelerSide() {
  return (
    <>
      <Path d="M-34 -130 H-10 V-60 H-34 Z" fill={P.walnutLine} />
      {/* the cushion, seen along its length */}
      <Path d="M-20 -64 C-6 -66 18 -66 32 -64 C36 -60 40 -34 39 -26 C26 -22 -8 -22 -22 -26 C-23 -36 -22 -58 -20 -64 Z" fill={P.redLight} />
      <Ellipse cx={8} cy={-52} rx={12} ry={5} fill={P.redCloth} opacity={0.6} />
      <Ellipse cx={9} cy={-37} rx={13} ry={5.500} fill={P.redCloth} opacity={0.6} />
      <Path d="M-22 -27 C-8 -22 26 -22 39 -27 C42 -22 41 -16 38 -14 C26 -10 -8 -10 -22 -14 Z" fill={P.redCloth} />
      <Path d="M39 -27 C42 -22 41 -16 38 -14 C32 -12 26 -11.400 20 -11.200 C28 -14 32 -20 32 -25.400 C35 -25.900 37 -26.400 39 -27 Z" fill={P.redShade} />
      <Path d="M-30 -17 H38 V-3 Q38 0 35 0 H30 Q27 0 27 -3 V-7 H-30 Z" fill={P.walnut} />
      <Path d="M26 -17 H38 V-3 Q38 0 35 0 H33 C34 -8 32 -13 26 -17 Z" fill={P.walnutShade} />
      {/* the sloping top, its far end higher up the picture */}
      <Path d="M-37 -146 L-2 -137 Q0 -136.500 0.500 -134 L2 -92 L-40 -103 L-39.500 -144 Q-39.400 -146.600 -37 -146 Z" fill="#C99C73" />
      <Path d="M-31 -138 L-9 -132 L-8 -104 L-31.500 -110 Z" fill={P.blueShade} />
      <Path d="M-29.500 -136 L-10.500 -131 L-9.500 -107 L-30 -112.500 Z" fill={P.linenLight} />
      <Path d="M-30 -125 L-10 -119.500" stroke={P.linenShade} strokeWidth={1.600} />
      <Path d="M-41 -105 L2 -94 V-88 Q2 -85.500 -0.500 -86 L-38.500 -95.500 Q-41 -96 -41 -99 Z" fill={P.walnut} />
      {/* its side: one board, sawn in a curve */}
      <Path d="M-38 -96 L-2 -87 C-3 -70 -17 -64 -17 -42 C-17 -30 -12 -22 -12 -14 V-3 Q-12 0 -15 0 H-35 Q-38 0 -38 -3 Z" fill={P.walnut} />
      <Path d="M-12 -89.500 L-2 -87 C-3 -70 -17 -64 -17 -42 C-17 -30 -12 -22 -12 -14 V-3 Q-12 0 -15 0 H-21 C-19 -14 -25 -28 -25 -44 C-25 -64 -13 -72 -12 -89.500 Z" fill={P.walnutShade} />
      <Path d="M-31 -84 C-32 -60 -32 -36 -31 -14" stroke={P.walnutShade} strokeWidth={1.600} strokeLinecap="round" fill="none" opacity={0.7} />
    </>
  );
}
function KneelerBack() {
  return (
    <>
      <Path d="M-50 -117 H50 L53 -101 H-53 Z" fill="#C99C73" />
      <Path d="M-55 -104 H55 V-96 Q55 -93 52 -93 H-52 Q-55 -93 -55 -96 Z" fill={P.walnut} />
      <Path d="M36 -104 H55 V-96 Q55 -93 52 -93 H29 C35 -96 37 -100 36 -104 Z" fill={P.walnutShade} />
      <Path d="M-42 -94 H42 V-8 H-42 Z" fill={P.walnutLight} />
      <Path d="M-42 -94 H42 V-86 Q0 -81 -42 -86 Z" fill={P.walnut} />
      <Path d="M-14 -84 V-10 M14 -84 V-10" stroke={P.walnut} strokeWidth={1.800} opacity={0.7} />
      <Path d="M-50 -94 H-38 V-3 Q-38 0 -41 0 H-47 Q-50 0 -50 -3 Z M38 -94 H50 V-3 Q50 0 47 0 H41 Q38 0 38 -3 Z" fill={P.walnut} />
      <Path d="M45 -94 H50 V-3 Q50 0 47 0 H43 C45.500 -30 45.500 -64 45 -94 Z M-41 -94 H-38 V-3 Q-38 0 -41 0 C-40 -30 -40 -64 -41 -94 Z" fill={P.walnutShade} />
      <Path d="M-38 -16 H38 V-8 H-38 Z" fill={P.walnut} />
    </>
  );
}

/* ------------------------------ the pillow pile ------------------------------ */

const MUSTARD = { light: '#F0CF8E', face: '#DFB365', shade: '#C4954A' };
/** The front of the one on top: it comes up before the belly of whoever lies there. */
function PillowEdge() {
  return (
    <>
      <Path d="M-55 -54 C-30 -46 30 -46 55 -54 C61 -49 60 -37 54 -33.500 C30 -27 -30 -27 -54 -33.500 C-60 -37 -61 -49 -55 -54 Z" fill={MUSTARD.face} />
      <Path d="M55 -54 C61 -49 60 -37 54 -33.500 C43 -30.500 30 -29 16 -28.700 C32 -33 42 -41 44 -51.200 C48 -52 52 -53 55 -54 Z" fill={MUSTARD.shade} />
      <Path d="M-55 -54 C-30 -46 30 -46 55 -54" stroke={P.linenLight} strokeWidth={2.400} strokeLinecap="round" fill="none" />
    </>
  );
}
function PillowPile() {
  return (
    <>
      {/* the two at the bottom */}
      <Path d="M-60 -40 C-44 -46 -18 -46 -2 -40 C4 -34 5 -10 0 -4 C-16 1 -46 1 -62 -4 C-68 -10 -67 -34 -60 -40 Z" fill={P.plum} />
      <Path d="M-2 -40 C4 -34 5 -10 0 -4 C-10 -1 -22 0 -34 -0.200 C-16 -6 -8 -18 -10 -42 C-7 -41.500 -4.500 -41 -2 -40 Z" fill={P.plumShade} />
      <Path d="M-58 -40 C-42 -46 -18 -46 -3 -40 C1 -36 2 -31 1 -28 C-16 -22 -46 -22 -63 -28 C-64 -33 -62 -37 -58 -40 Z" fill={P.plumLight} />
      <Path d="M4 -38 C20 -44 46 -44 61 -38 C67 -32 67 -10 62 -4 C46 1 18 1 2 -4 C-3 -10 -3 -32 4 -38 Z" fill={P.blue} />
      <Path d="M61 -38 C67 -32 67 -10 62 -4 C52 -1 40 0 28 -0.200 C46 -6 54 -18 53 -40 C56 -39.600 58.500 -39 61 -38 Z" fill={P.blueShade} />
      <Path d="M5 -38 C20 -44 46 -44 60 -38 C64 -34 65 -29 64 -26 C47 -20 17 -20 0 -26 C-1 -31 1 -35 5 -38 Z" fill={P.blueLight} />
      <Path d="M-46 -12 C-36 -9 -28 -9 -20 -11 M14 -11 C24 -8 34 -8 42 -10" stroke={P.ink} strokeWidth={1.700} strokeLinecap="round" fill="none" opacity={0.16} />
      {/* the one on top */}
      <Path d="M-46 -84 C-20 -90 20 -90 46 -84 C54 -76 60 -60 55 -52 C30 -42 -30 -42 -55 -52 C-60 -60 -54 -76 -46 -84 Z" fill={MUSTARD.light} />
      <Path d="M-40 -78 C-30 -73 -18 -70 -6 -69 M40 -78 C30 -73 18 -70 6 -69 M-46 -58 C-32 -60 -18 -64 -6 -67 M46 -58 C32 -60 18 -64 6 -67" stroke={MUSTARD.face} strokeWidth={2.200} strokeLinecap="round" fill="none" />
      <Ellipse cx={0} cy={-68} rx={4.600} ry={3} fill={MUSTARD.shade} />
      {/* it has been mended once */}
      <Path d="M20 -66 L36 -68 L39 -57 L23 -54.500 Z" fill={P.rose} />
      <Path d="M21.500 -64.600 L35 -66.300 M37 -65.500 L37.800 -58 M36 -57 L24.200 -55.500 M21.300 -62.500 L22.800 -57" stroke={P.linenLight} strokeWidth={1.500} strokeDasharray="2.600 2.400" strokeLinecap="round" />
      <PillowEdge />
    </>
  );
}

/* ------------------------------ moss and mushrooms ------------------------------ */

const MOSS = { light: '#B0C283', face: '#96AE68', shade: '#7A954F' };
const bumps = (rx: number, ry: number, y: number, n: number, r: number) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI;
  return spot(Math.cos(a) * rx, y + Math.sin(a) * ry, r * (1 + 0.25 * Math.sin(i * 2.4)), r * 0.8);
}).join('');
const MOSS_EDGE = bumps(57, 12, -20, 22, 9);
const MOSS_TOP = bumps(44, 10, -27, 16, 9);
function Toadstool({ x, y, s, lean = 0, cap, under }: { x: number; y: number; s: number; lean?: number; cap: string; under: string }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${lean}) scale(${s})`}>
      <Path d="M-4 -18 C-3.500 -10 -5 -4 -6.500 0 C-3 2.500 3 2.500 6.500 0 C5 -4 3.500 -10 4 -18 Z" fill={P.linenLight} />
      <Path d="M1 -18 C1.500 -10 1.500 -4 1 1.800 C3 1.800 5 1.200 6.500 0 C5 -4 3.500 -10 4 -18 Z" fill={P.linenShade} />
      <Ellipse cx={0} cy={-17} rx={15} ry={4.600} fill={P.linenShade} />
      <Path d="M-17 -17 C-17 -28 -8 -35 0 -35 C8 -35 17 -28 17 -17 C17 -14.500 -17 -14.500 -17 -17 Z" fill={cap} />
      <Path d="M5 -34.300 C12 -32 17 -25.500 17 -17 C17 -15.800 9 -15.200 0 -15.200 C8 -20 9 -28 5 -34.300 Z" fill={under} />
      <Path d={spot(-7, -24, 3, 2.600) + spot(1.500, -29.500, 2.600, 2) + spot(8, -22, 2.500, 2.400) + spot(-1, -19.500, 2, 1.400)} fill={P.linenLight} />
    </G>
  );
}
function MossBed() {
  return (
    <>
      <Ellipse cx={0} cy={-16} rx={60} ry={16} fill={MOSS.shade} />
      <Path d={MOSS_EDGE} fill={MOSS.shade} />
      <Ellipse cx={-3} cy={-21} rx={56} ry={15} fill={MOSS.face} />
      <Path d={bumps(50, 12, -21, 18, 9)} fill={MOSS.face} />
      <Path d={MOSS_TOP} fill={MOSS.light} />
      <Ellipse cx={-4} cy={-28} rx={46} ry={11} fill={MOSS.light} />
      <Path d={many('M-3 0 Q0 -3.600 3 0', [[-44, -12], [-30, -7], [-12, -5], [8, -6], [26, -8], [42, -13], [-22, -18], [2, -16], [22, -19], [-40, -24], [-10, -28], [36, -25]])} stroke={MOSS.shade} strokeWidth={1.700} strokeLinecap="round" fill="none" />
      <Toadstool x={-30} y={-24} s={0.78} lean={-7} cap={P.redCloth} under={P.redShade} />
      <Toadstool x={12} y={-27} s={1} lean={3} cap={P.redCloth} under={P.redShade} />
      <Toadstool x={36} y={-19} s={0.6} lean={9} cap="#E3A65A" under="#C98A42" />
      {/* an acorn somebody is keeping for later */}
      <Path d="M-8 -14 C-8 -8 -4 -4 -1 -3 C2 -4 6 -8 6 -14 Z" fill={P.woodLight} />
      <Path d="M-10 -14 C-10 -19 8 -19 8 -14 C8 -12 -10 -12 -10 -14 Z M-1.800 -17 H0.200 V-21 H-1.800 Z" fill={P.trunk} />
    </>
  );
}

/* ------------------------------ old books ------------------------------ */

type Lying = { y: number; h: number; x0: number; x1: number; cover: string; top: string; shade: string; pages?: boolean };
/** A book lying down: what you see of its cover from above, and its spine or its pages in front. */
function LyingBook({ y, h, x0, x1, cover, top, shade, pages }: Lying) {
  const t = y - h;
  return (
    <>
      <Path d={`M${x0 + 4} ${t - 24} H${x1 - 4} Q${x1 - 2} ${t - 24} ${x1 - 1.5} ${t - 22} L${x1} ${t + 2} H${x0} L${x0 + 1.5} ${t - 22} Q${x0 + 2} ${t - 24} ${x0 + 4} ${t - 24} Z`} fill={top} />
      {pages ? (
        <>
          <Path d={`M${x0 + 3} ${t + 2} H${x1 - 3} V${y - 2} H${x0 + 3} Z`} fill={P.linen} />
          <Path d={`M${x1 - 16} ${t + 2} H${x1 - 3} V${y - 2} H${x1 - 22} C${x1 - 16} ${y - 6} ${x1 - 15} ${t + 7} ${x1 - 16} ${t + 2} Z`} fill={P.linenShade} />
          <Path d={`M${x0 + 8} ${t + h * 0.38} H${x1 - 30} M${x0 + 20} ${t + h * 0.56} H${x1 - 10} M${x0 + 8} ${t + h * 0.74} H${x1 - 44}`} stroke={P.linenShade} strokeWidth={1.3} strokeLinecap="round" />
          <Path d={`M${x0} ${t} H${x1} V${t + 3.5} H${x0} Z M${x0} ${y - 3.5} H${x1} V${y - 1.5} Q${x1} ${y} ${x1 - 1.5} ${y} H${x0 + 1.5} Q${x0} ${y} ${x0} ${y - 1.5} Z`} fill={cover} />
        </>
      ) : (
        <>
          <Path d={`M${x0 + 3} ${t} H${x1 - 3} Q${x1 + 1} ${(t + y) / 2} ${x1 - 3} ${y} H${x0 + 3} Q${x0 - 1} ${(t + y) / 2} ${x0 + 3} ${y} Z`} fill={cover} />
          <Path d={`M${x1 - 18} ${t} H${x1 - 3} Q${x1 + 1} ${(t + y) / 2} ${x1 - 3} ${y} H${x1 - 26} C${x1 - 18} ${y - 5} ${x1 - 16} ${t + 6} ${x1 - 18} ${t} Z`} fill={shade} />
          <Path d={`M${x0 + 12} ${t} V${y} M${x1 - 12} ${t} V${y}`} stroke={P.brassLight} strokeWidth={2.2} />
          <Path d={`M${(x0 + x1) / 2 - 13} ${(t + y) / 2} H${(x0 + x1) / 2 + 13}`} stroke={P.brassLight} strokeWidth={2.2} strokeLinecap="round" opacity={0.9} />
        </>
      )}
    </>
  );
}
function BookPile() {
  return (
    <>
      <LyingBook y={0} h={22} x0={-44} x1={43} cover={P.blueShade} top={P.blue} shade="#3F6380" />
      <LyingBook y={-22} h={18} x0={-37} x1={41} cover={P.redCloth} top={P.redLight} shade={P.redShade} pages />
      <LyingBook y={-40} h={21} x0={-41} x1={36} cover={P.sageShade} top={P.sage} shade="#6B8255" />
      <LyingBook y={-61} h={18} x0={-31} x1={34} cover="#B5793F" top="#D9A467" shade="#96612F" pages />
      {/* worn corners, and the page somebody stopped at */}
      <Path d="M-27 -101 L-21 -102.800 L-28 -96 Z M30.500 -101 L24 -102.800 L32 -95 Z" fill={P.brassLight} />
      <Path d="M8 -63 C9 -56 7 -50 9 -44 C10 -40 8 -36 9 -31 L12.500 -34.500 L16 -31.500 C15.500 -37 16 -41 15 -45 C13.500 -51 15 -57 14 -63 Z" fill={P.redCloth} />
      <Path d="M12 -63 H14 C15 -57 13.500 -51 15 -45 C16 -41 15.500 -37 16 -31.500 L13.800 -33.300 C14 -38 13.500 -42 12.500 -46 C11.500 -52 13 -57 12 -63 Z" fill={P.redShade} />
    </>
  );
}

/* ------------------------------ the candle table ------------------------------ */

const CANDLES = [[-43, -79, 25], [-15, -81, 35], [14, -80, 20], [42, -78, 30]] as const;
function CandleTable({ lit }: { lit?: boolean }) {
  return (
    <>
      <Path d="M-52 -56 H-42 L-43 -31 Q-43 -28 -46 -28 H-47 Q-50 -28 -50 -31 Z M42 -56 H52 L50 -31 Q50 -28 47 -28 H46 Q43 -28 43 -31 Z" fill={P.walnutLine} />
      <Path d="M-52 -52 H52 V-38 Q0 -32 -52 -38 Z" fill={P.walnutShade} />
      <Path d="M-63 -54 H-47 L-50 -3 Q-50 0 -53 0 H-57 Q-60 0 -60 -3 Z M47 -54 H63 L60 -3 Q60 0 57 0 H53 Q50 0 50 -3 Z" fill={P.walnut} />
      <Path d="M-51 -50 H-47 L-50 -3 Q-50 0 -53 0 C-51 -16 -51 -34 -51 -50 Z M57 -50 H63 L60 -3 Q60 0 57 0 H55.500 C58 -16 58 -34 57 -50 Z" fill={P.walnutShade} />
      <Path d="M-65 -61 H65 V-52 Q65 -48 61 -48 H-61 Q-65 -48 -65 -52 Z" fill={P.walnut} />
      <Path d="M44 -61 H65 V-52 Q65 -48 61 -48 H36 C42 -51 45 -56 44 -61 Z" fill={P.walnutShade} />
      <Path d="M-56 -93 H56 Q59 -93 60 -90.500 L65 -62 Q65 -58 62 -58 H-62 Q-65 -58 -65 -62 L-60 -90.500 Q-59 -93 -56 -93 Z" fill={P.walnutLight} />
      {/* a runner over it, and what has dripped on it */}
      <Path d="M-27 -93 H27 L30 -59 V-40 L24.500 -36 L19 -40 L13.500 -36 L8 -40 L2.500 -36 L-3 -40 L-8.500 -36 L-14 -40 L-19.500 -36 L-25 -40 L-30 -37 V-59 Z" fill={P.linen} />
      <Path d="M-30 -59 H30 V-40 L24.500 -36 L19 -40 L13.500 -36 L8 -40 L2.500 -36 L-3 -40 L-8.500 -36 L-14 -40 L-19.500 -36 L-25 -40 L-30 -37 Z" fill={P.linenShade} />
      <Path d="M-28.500 -52 H28.500 M-28.500 -47.500 H28.500" stroke={P.redCloth} strokeWidth={1.900} opacity={0.85} />
      <Path d={spot(-5, -68, 5.500, 2.200) + spot(1.500, -66.500, 2.600, 1.200)} fill={P.wax} />
      {CANDLES.map(([x, y]) => <Ellipse key={x} cx={x} cy={y - 1} rx={11.500} ry={4} fill={P.brass} />)}
      {CANDLES.map(([x, y]) => <Ellipse key={x} cx={x} cy={y - 2.200} rx={11.500} ry={4} fill={P.brassLight} />)}
      {CANDLES.map(([x, y, h]) => <Wax key={x} x={x} y={y - 2} h={h} w={11.500} />)}
      {lit ? CANDLES.map(([x, y, h]) => <Flame key={x} x={x} y={y - h - 3.500} s={0.82} />) : null}
    </>
  );
}

/* ------------------------------ the little fire pit ------------------------------ */

const ROCK = [['#D2C9B8', '#AFA592'], ['#C6BDAB', '#A39986'], ['#DAD2C3', '#B6AC98']] as const;
/** Round the back, and round the front: where each stone lies, how wide and how high it is. */
const ROCKS_BACK = [[-46, -32, 24, 17], [-22, -38, 27, 17], [7, -39, 29, 18], [35, -36, 26, 17], [54, -28, 20, 16]] as const;
const ROCKS_FRONT = [[-57, -13, 20, 21], [-37, -4, 29, 21], [-7, 0, 33, 22], [25, -1, 31, 21], [50, -9, 25, 21]] as const;
function Rocks({ list, from }: { list: readonly (readonly [number, number, number, number])[]; from: number }) {
  return list.map(([x, y, w, h], i) => {
    const [face, shade] = ROCK[(i + from) % 3];
    return (
      <G key={x} transform={`translate(${x} ${y})`}>
        <Path d={`M${-w / 2} ${-h * 0.4} C${-w / 2} ${-h} ${w / 2} ${-h * 1.1} ${w / 2} ${-h * 0.45} C${w / 2 + 1} 0 ${w * 0.3} 0 0 0 C${-w * 0.36} 0 ${-w / 2 - 1} ${-h * 0.05} ${-w / 2} ${-h * 0.4} Z`} fill={shade} />
        <Path d={`M${-w / 2} ${-h * 0.45} C${-w / 2} ${-h} ${w * 0.42} ${-h * 1.1} ${w * 0.4} ${-h * 0.55} C${w * 0.36} ${-h * 0.25} ${-w / 2 + 1} ${-h * 0.1} ${-w / 2} ${-h * 0.45} Z`} fill={face} />
      </G>
    );
  });
}
function FirePit({ lit }: { lit?: boolean }) {
  return (
    <>
      <Ellipse cx={0} cy={-23} rx={58} ry={19} fill="#6B5A4C" />
      <Rocks list={ROCKS_BACK} from={1} />
      <Ellipse cx={0} cy={-22} rx={47} ry={13} fill={P.hole} />
      <Ellipse cx={0} cy={-19} rx={38} ry={8.500} fill={lit ? '#8A4A30' : '#8C8076'} />
      <Path d="M28 -37 L-31 -22" stroke={P.trunkShade} strokeWidth={13} strokeLinecap="round" />
      <Path d="M-28 -38 L31 -21" stroke={P.trunk} strokeWidth={13} strokeLinecap="round" />
      <Path d="M-27 -41.500 L8 -31.500 M14 -29.800 L24 -27" stroke={P.woodLight} strokeWidth={2} strokeLinecap="round" opacity={0.55} />
      {lit ? (
        <>
          <Path d="M-26 -19 C-18 -23 -8 -23 0 -20 C8 -23 18 -23 26 -19 C18 -14 -18 -14 -26 -19 Z" fill={P.ember} />
          <Fx kind="artFlicker" ox={0} oy={-24}>
            <Path d="M2 -103 C6 -88 24 -76 27 -56 C30 -50 32 -56 32 -64 C40 -48 36 -28 20 -22 C8 -18 -10 -18 -21 -23 C-36 -30 -38 -46 -30 -60 C-29 -54 -27 -51 -24 -52 C-22 -70 -6 -80 2 -103 Z" fill={P.ember} />
            <Path d="M2 -82 C6 -70 20 -62 20 -46 C20 -34 12 -24 0 -23 C-14 -23 -21 -34 -19 -46 C-17 -52 -14 -54 -12 -60 C-8 -54 -6 -56 -5 -62 C-3 -70 0 -74 2 -82 Z" fill={P.flame} />
          </Fx>
          <Fx kind="artFlicker" delay={300} ox={0} oy={-22}>
            <Path d="M1 -56 C4 -48 11 -44 10.500 -34 C10 -26 5 -23 0 -23 C-6 -23 -11 -27 -10.500 -34 C-10 -41 -2 -46 1 -56 Z" fill={P.flameHeart} />
          </Fx>
        </>
      ) : null}
      <Circle cx={32} cy={-21} r={6.500} fill={P.woodLight} />
      <Circle cx={32} cy={-21} r={3.400} fill="none" stroke={P.woodShade} strokeWidth={1.400} />
      <Circle cx={-32} cy={-22} r={6.500} fill={P.boardShade} />
      <Circle cx={-32} cy={-22} r={3.400} fill="none" stroke={P.woodShade} strokeWidth={1.400} />
      <Rocks list={ROCKS_FRONT} from={0} />
    </>
  );
}

markArt(OpenBook, KneelerFront, KneelerSide, KneelerBack, PillowEdge, PillowPile, Toadstool, MossBed, LyingBook, BookPile, CandleTable, Rocks, FirePit);

export const LOW: Record<string, PieceArt> = {
  kneeler: { front: KneelerFront, side: KneelerSide, back: KneelerBack },
  pillowpile: { front: PillowPile, over: PillowEdge },
  mossbed: { front: MossBed },
  bookpile: { front: BookPile },
  candletable: { front: CandleTable },
  firepit: { front: FirePit },
};
