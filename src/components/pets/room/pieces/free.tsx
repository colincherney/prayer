'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The free pieces every room starts with in its basket: a bed for the pal, a wall shelf, a chair, a low bookcase and a
// curtain (the sixth, the table, is in model.tsx). Drawn by the art director.

import React from 'react';
import { Ellipse, G, Path, Rect } from 'react-native-svg';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';

/* ------------------------------ the bed ------------------------------ */

const WICKER = { light: '#E2BB7F', face: '#CB9853', shade: '#B27F40', line: '#96682F' };
/** The rim in front, and the basket under it: what hides the feet of whoever lies inside. */
function BedRim() {
  return (
    <>
      <Path d="M-107 -66 C-106 -18 -60 0 0 0 C60 0 106 -18 107 -66 A107 40 0 0 1 -107 -66 Z" fill={WICKER.face} />
      <Path d="M107 -66 C106 -18 60 0 0 0 C36 -4 66 -14 78 -38 C88 -46 104 -54 107 -66 Z" fill={WICKER.shade} />
      {/* woven: short strokes, one row set off from the other */}
      <Path d="M-92 -40 q8 7 17 10 M-66 -27 q10 5 21 7 M-36 -17 q12 3 24 3 M-4 -14 q12 1 24 -1 M28 -17 q12 -3 22 -7 M58 -28 q9 -5 16 -11 M-80 -27 q9 7 19 10 M-52 -14 q11 4 23 5 M-20 -8 q12 1.500 25 1 M14 -8 q12 -1 23 -4 M44 -15 q11 -4 19 -9" stroke={WICKER.line} strokeWidth={2.200} strokeLinecap="round" fill="none" opacity={0.7} />
      <Path d="M-104 -68 A104 38 0 0 0 104 -68" stroke={WICKER.light} strokeWidth={13} strokeLinecap="round" fill="none" />
      <Path d="M-86 -50 l7 9 M-64 -41 l6 10 M-38 -35 l4 11 M-12 -32 l2 11 M14 -32 l-2 11 M40 -35 l-4 11 M66 -41 l-6 10 M88 -50 l-7 9" stroke={WICKER.face} strokeWidth={2.200} strokeLinecap="round" />
      {/* somebody tied a ribbon to it */}
      <Path d="M-2 -25 C-10 -35 -20 -33 -19 -26 C-18 -19 -9 -20 -2 -25 C5 -35 17 -34 16 -26 C15 -19 5 -20 -2 -25 Z M-4 -24 L-13 -10 L-6 -12 L-3 -6 L0 -23 Z M0 -24 L10 -11 L3.500 -11.500 L2 -5 L-3 -23 Z" fill={P.rose} />
      <Ellipse cx={-1.500} cy={-25} rx={4} ry={3.600} fill={P.roseShade} />
    </>
  );
}
function Bed() {
  return (
    <>
      <Ellipse cx={0} cy={-68} rx={107} ry={41} fill={WICKER.shade} />
      <Ellipse cx={0} cy={-64} rx={95} ry={33} fill={P.hole} />
      <Ellipse cx={0} cy={-60} rx={95} ry={34} fill={P.linenShade} />
      <Ellipse cx={0} cy={-64} rx={93} ry={32} fill={P.linen} />
      <Path d="M-58 -72 C-40 -78 -24 -78 -10 -75 M20 -56 C36 -56 50 -59 62 -65 M-70 -58 C-62 -52 -52 -48 -42 -46" stroke={P.linenShade} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      {/* a blanket over the back of it */}
      <Path d="M22 -106 C48 -104 78 -96 94 -82 C98 -74 92 -66 84 -62 C70 -76 48 -84 24 -86 C16 -92 16 -102 22 -106 Z" fill={P.sage} />
      <Path d="M30 -103 C52 -100 76 -93 91 -80 M27 -94 C50 -92 72 -85 88 -71" stroke={P.linenLight} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.85} />
      <Path d="M-100 -78 A104 38 0 0 1 20 -105" stroke={WICKER.light} strokeWidth={13} strokeLinecap="round" fill="none" />
      <Path d="M-84 -92 l6 8 M-60 -101 l5 9 M-34 -107 l3 10 M-6 -110 l1 10" stroke={WICKER.face} strokeWidth={2.200} strokeLinecap="round" />
      <BedRim />
    </>
  );
}

/* ------------------------------ the wall shelf ------------------------------ */

function Shelf() {
  return (
    <>
      <Path d="M-82 2 H90 V13 H76 V27 L66 13 H-44 V27 L-54 13 H-82 Z" fill={P.ink} opacity={0.1} />
      <Path d="M-66 6 H-54 C-55 14 -58 20 -66 23 Z M54 6 H66 V23 C58 20 55 14 54 6 Z" fill={P.woodLine} />
      <Path d="M-79 -17 H79 Q81 -17 82 -15 L87 -3 Q87 0 84 0 H-84 Q-87 0 -87 -3 L-82 -15 Q-81 -17 -79 -17 Z" fill={P.woodLight} />
      <Path d="M-87 -2 H87 V6 Q87 9 84 9 H-84 Q-87 9 -87 6 Z" fill={P.wood} />
      <Path d="M62 -2 H87 V6 Q87 9 84 9 H54 C60 6 63 3 62 -2 Z" fill={P.woodShade} />
      <Path d="M-60 -10 H-26 M6 -9 H48 M-10 -5 H18" stroke={P.wood} strokeWidth={1.500} strokeLinecap="round" opacity={0.45} />
    </>
  );
}

/* ------------------------------ the chair ------------------------------ */

/** Two posts and three bars between them, from the seat up. */
function ChairBack({ foot }: { foot: number }) {
  return (
    <>
      <Path d={`M-45 ${foot} L-42 -152 Q-41 -158 -36 -158 Q-31 -158 -31 -152 L-34 ${foot} Z M45 ${foot} L42 -152 Q41 -158 36 -158 Q31 -158 31 -152 L34 ${foot} Z`} fill={P.walnut} />
      <Path d={`M45 ${foot} L42 -152 Q41 -158 36 -158 C38 -130 39 -110 38 ${foot} Z`} fill={P.walnutShade} />
    </>
  );
}
function ChairBars() {
  return (
    <>
      <Path d="M-35 -150 Q0 -162 35 -150 V-136 Q0 -147 -35 -136 Z M-35 -128 Q0 -138 35 -128 V-117 Q0 -126 -35 -117 Z" fill={P.walnutLight} />
      <Path d="M14 -155.500 Q26 -153.500 35 -150 V-136 Q24 -140.500 12 -142 C14 -146 15 -151 14 -155.500 Z M16 -133 Q27 -131 35 -128 V-117 Q25 -120.500 14 -122 C16 -125 17 -129 16 -133 Z" fill={P.walnut} />
    </>
  );
}
function ChairFront() {
  return (
    <>
      <Path d="M-36 -62 H-27 L-28 -33 Q-28 -30 -31 -30 Q-34 -30 -34 -33 Z M27 -62 H36 L34 -33 Q34 -30 31 -30 Q28 -30 28 -33 Z" fill={P.walnutLine} />
      <ChairBack foot={-84} />
      <ChairBars />
      {/* the heart everybody puts a finger in */}
      <Path d="M0 -142 C-4 -147 -9 -144.500 -7.500 -140.500 C-6.500 -137.500 -2.500 -135.500 0 -133.500 C2.500 -135.500 6.500 -137.500 7.500 -140.500 C9 -144.500 4 -147 0 -142 Z" fill={P.walnutShade} />
      <Path d="M-46 -60 H-34 L-37 -3 Q-37 0 -40 0 H-42 Q-45 0 -45 -3 Z M34 -60 H46 L45 -3 Q45 0 42 0 H40 Q37 0 37 -3 Z" fill={P.walnut} />
      <Path d="M-38 -58 H-34 L-37 -3 Q-37 0 -40 0 C-38 -20 -38 -40 -38 -58 Z M41 -58 H46 L45 -3 Q45 0 42 0 C42.500 -20 42 -40 41 -58 Z" fill={P.walnutShade} />
      <Path d="M-46 -64 H46 V-50 Q0 -45 -46 -50 Z" fill={P.walnutShade} />
      <Path d="M-38 -98 H38 Q42 -98 43 -95 L50 -68 Q51 -60 45 -60 H-45 Q-51 -60 -50 -68 L-43 -95 Q-42 -98 -38 -98 Z" fill={P.walnut} />
      {/* its cushion */}
      <Path d="M-36 -101 C-16 -105 16 -105 36 -101 C41 -98 47 -78 48 -72 C48 -66 42 -64 36 -64 C12 -61 -12 -61 -36 -64 C-42 -64 -48 -66 -48 -72 C-47 -78 -41 -98 -36 -101 Z" fill={P.sageShade} />
      <Path d="M-36 -104 C-16 -108 16 -108 36 -104 C41 -101 46 -82 47 -76 C46 -71 41 -70 36 -70 C12 -67 -12 -67 -36 -70 C-41 -70 -46 -71 -47 -76 C-46 -82 -41 -101 -36 -104 Z" fill={P.sageLight} />
      <Path d="M-30 -94 C-12 -97 10 -97 26 -95 M-34 -82 C-14 -79 16 -79 34 -82" stroke={P.sage} strokeWidth={2} strokeLinecap="round" fill="none" />
    </>
  );
}
/** Its front to the right: the back of it stands on the left, seen from its edge. */
function ChairSide() {
  return (
    <>
      <Path d="M24 -62 H33 L32 -43 Q32 -40 29 -40 Q26 -40 26 -43 Z" fill={P.walnutLine} />
      <Path d="M-38 -62 H-29 L-29 -43 Q-29 -40 -32 -40 Q-35 -40 -35 -43 Z" fill={P.walnutLine} />
      <Path d="M-42 -64 H42 V-50 Q0 -45 -42 -50 Z" fill={P.walnutShade} />
      <Path d="M30 -60 H42 L41 -3 Q41 0 38 0 H35 Q32 0 32 -3 Z" fill={P.walnut} />
      <Path d="M37 -58 H42 L41 -3 Q41 0 38 0 C38.500 -20 38 -40 37 -58 Z" fill={P.walnutShade} />
      <Path d="M-30 -106 H30 Q34 -106 35 -103 L43 -68 Q44 -60 38 -60 H-36 Q-42 -60 -42 -66 L-34 -103 Q-33 -106 -30 -106 Z" fill={P.walnut} />
      <Path d="M-26 -109 C-8 -113 14 -113 29 -109 C34 -106 40 -80 41 -73 C41 -66 35 -64 30 -64 C8 -61 -12 -61 -30 -64 C-35 -64 -38 -67 -37 -73 C-36 -80 -31 -106 -26 -109 Z" fill={P.sageShade} />
      <Path d="M-26 -112 C-8 -116 14 -116 29 -112 C34 -109 39 -84 40 -77 C39 -71 34 -70 30 -70 C8 -67 -12 -67 -30 -70 C-34 -70 -37 -72 -36 -77 C-35 -84 -31 -109 -26 -112 Z" fill={P.sageLight} />
      <Path d="M-20 -102 C-6 -105 12 -105 24 -103 M-26 -86 C-8 -83 14 -83 30 -86" stroke={P.sage} strokeWidth={2} strokeLinecap="round" fill="none" />
      {/* the back: two posts, one behind the other, and the top bar from one to the other */}
      <Path d="M-38 -160 Q-38 -166 -33 -166 Q-28 -166 -28 -160 V-120 H-38 Z" fill={P.walnut} />
      <Path d="M-37 -157 H-29 L-31 -128 H-41 Z" fill={P.walnutLight} />
      <Path d="M-43 -128 Q-42 -134 -36 -134 Q-30 -134 -30 -128 L-31 -3 Q-31 0 -34 0 H-38 Q-41 0 -41 -3 Z" fill={P.walnut} />
      <Path d="M-36 -134 Q-30 -134 -30 -128 L-31 -3 Q-31 0 -34 0 H-35 C-34 -40 -34 -90 -36 -134 Z" fill={P.walnutShade} />
    </>
  );
}
function ChairBackSide() {
  return (
    <>
      <Path d="M-37 -58 H-28 L-29 -33 Q-29 -30 -32 -30 Q-35 -30 -35 -33 Z M28 -58 H37 L35 -33 Q35 -30 32 -30 Q29 -30 29 -33 Z" fill={P.walnutLine} />
      <Path d="M-36 -98 H36 L44 -62 Q44 -58 40 -58 H-40 Q-44 -58 -44 -62 Z" fill={P.sageShade} />
      <Path d="M-36 -101 C-14 -105 14 -105 36 -101 L43 -72 H-43 Z" fill={P.sageLight} />
      <Path d="M-42 -66 H42 V-48 Q0 -43 -42 -48 Z" fill={P.walnutShade} />
      <G transform="translate(0 30)"><ChairBars /></G>
      <Path d="M-47 -124 Q-46 -130 -41 -130 Q-35 -130 -35 -124 L-37 -3 Q-37 0 -40 0 H-43 Q-46 0 -46 -3 Z M47 -124 Q46 -130 41 -130 Q35 -130 35 -124 L37 -3 Q37 0 40 0 H43 Q46 0 46 -3 Z" fill={P.walnut} />
      <Path d="M47 -124 Q46 -130 41 -130 C42 -90 43 -40 41 0 H43 Q46 0 46 -3 Z M-35 -124 Q-36 -129 -39 -130 C-38 -90 -39 -40 -41 0 H-40 Q-37 0 -37 -3 Z" fill={P.walnutShade} />
    </>
  );
}

/* ------------------------------ the low bookcase ------------------------------ */

type Book = readonly [width: number, height: number, color: string, band?: string];
/** Books side by side on a board, from `x`, standing on `y`. */
function Books({ x, y, list }: { x: number; y: number; list: readonly Book[] }) {
  let at = x;
  return list.map(([w, h, color, band], i) => {
    const l = at;
    at += w + 1.2;
    return (
      <G key={i}>
        <Rect x={l} y={y - h} width={w} height={h} rx={2} fill={color} />
        <Path d={`M${l + w - 3} ${y - h} Q${l + w} ${y - h} ${l + w} ${y - h + 2} V${y} H${l + w - 3} Z`} fill={P.ink} opacity={0.14} />
        {band ? <Path d={`M${l} ${y - h + 8} H${l + w} M${l} ${y - 9} H${l + w}`} stroke={band} strokeWidth={2.200} /> : null}
      </G>
    );
  });
}
const UPPER: readonly Book[] = [[12, 46, P.blue, P.linen], [10, 42, P.rose], [14, 48, P.sageShade, P.brassLight], [9, 40, P.linenShade], [12, 45, P.clay], [10, 43, P.plumLight, P.linen]];
const LOWER: readonly Book[] = [[14, 48, P.clayShade, P.brassLight], [11, 44, P.linenShade], [11, 47, P.blueShade], [13, 42, P.sage, P.linen]];
function CaseFront() {
  return (
    <>
      <Path d="M-74 -176 H74 Q77 -176 78 -174 L86 -153 Q87 -149 83 -149 H-83 Q-87 -149 -86 -153 L-78 -174 Q-77 -176 -74 -176 Z" fill={P.woodLight} />
      <Path d="M-46 -167 H-8 M18 -164 H56 M-62 -157 H-30" stroke={P.wood} strokeWidth={1.500} strokeLinecap="round" opacity={0.45} />
      <Path d="M-86 -152 H86 V-142 H-86 Z" fill={P.wood} />
      <Path d="M-82 -144 H82 V-4 Q82 0 78 0 H66 Q62 0 62 -4 V-8 H-62 V-4 Q-62 0 -66 0 H-78 Q-82 0 -82 -4 Z" fill={P.wood} />
      <Path d="M62 -152 H86 V-142 H82 V-4 Q82 0 78 0 H70 C74 -40 74 -110 62 -152 Z" fill={P.woodShade} />
      <Rect x={-71} y={-136} width={142} height={56} rx={4} fill={P.hole} />
      <Rect x={-71} y={-72} width={142} height={56} rx={4} fill={P.hole} />
      <Books x={-66} y={-80} list={UPPER} />
      {/* one has fallen asleep */}
      <G transform="translate(24 -80) rotate(-17)"><Books x={-11} y={0} list={[[11, 42, P.redCloth, P.linen]]} /></G>
      {/* a small pot with something green */}
      <Path d="M44 -98 H64 L61 -81 Q61 -80 59 -80 H49 Q47 -80 47 -81 Z" fill={P.clay} />
      <Path d="M57 -98 H64 L61 -81 Q61 -80 59 -80 H54 C57 -86 58 -92 57 -98 Z" fill={P.clayShade} />
      <Path d="M54 -98 C46 -100 42 -108 45 -115 C52 -113 55 -106 54 -98 Z M54 -98 C54 -108 58 -115 66 -117 C68 -109 62 -101 54 -98 Z M54 -98 C50 -107 51 -116 55 -122 C60 -116 59 -106 54 -98 Z" fill={P.leaf} />
      <Path d="M54 -98 C54 -108 58 -115 66 -117 C64 -109 60 -103 54 -98 Z" fill={P.leafShade} />
      <Books x={-66} y={-16} list={LOWER} />
      {/* folded cloths, and a basket for everything else */}
      <Path d="M-8 -28 H22 Q25 -28 25 -25 V-19 Q25 -16 22 -16 H-8 Q-11 -16 -11 -19 V-25 Q-11 -28 -8 -28 Z" fill={P.linen} />
      <Path d="M-7 -40 H21 Q24 -40 24 -37 V-31 Q24 -28 21 -28 H-7 Q-10 -28 -10 -31 V-37 Q-10 -40 -7 -40 Z" fill={P.roseLight} />
      <Path d="M14 -28 H22 Q25 -28 25 -25 V-19 Q25 -16 22 -16 H10 C14 -19 15 -24 14 -28 Z" fill={P.linenShade} />
      <Path d="M13 -40 H21 Q24 -40 24 -37 V-31 Q24 -28 21 -28 H9 C13 -31 14 -36 13 -40 Z" fill={P.rose} />
      <Path d="M32 -42 H67 L64 -19 Q63.500 -16 60 -16 H39 Q35.500 -16 35 -19 Z" fill={P.boardShade} />
      <Path d="M56 -42 H67 L64 -19 Q63.500 -16 60 -16 H50 C55 -22 57 -32 56 -42 Z" fill={P.woodShade} />
      <Path d="M35 -34 H65 M36 -26 H64 M43 -40 L44 -18 M54 -40 L53.500 -18" stroke={P.woodLine} strokeWidth={1.500} strokeLinecap="round" opacity={0.6} />
      <Path d="M31 -44 H68" stroke={P.boardLight} strokeWidth={4} strokeLinecap="round" />
    </>
  );
}
function CaseSide() {
  return (
    <>
      <Path d="M-24 -220 H24 Q27 -220 28 -217 L31 -154 Q31 -149 27 -149 H-27 Q-31 -149 -31 -154 L-28 -217 Q-27 -220 -24 -220 Z" fill={P.woodLight} />
      <Path d="M-14 -208 C-15 -194 -16 -182 -17 -170 M6 -212 V-184 M17 -196 C18 -186 18.500 -176 19 -166" stroke={P.wood} strokeWidth={1.500} strokeLinecap="round" opacity={0.45} fill="none" />
      <Path d="M-31 -152 H31 V-142 H-31 Z" fill={P.wood} />
      <Path d="M-28 -144 H28 V-4 Q28 0 24 0 H17 Q13 0 13 -4 V-8 H-13 V-4 Q-13 0 -17 0 H-24 Q-28 0 -28 -4 Z" fill={P.wood} />
      <Path d="M15 -152 H31 V-142 H28 V-4 Q28 0 24 0 H19 C22 -50 22 -110 15 -152 Z" fill={P.woodShade} />
      <Path d="M-16 -124 C-17 -94 -16 -60 -17 -34 M-2 -128 C-1 -104 -3 -84 -2 -66" stroke={P.woodShade} strokeWidth={1.700} strokeLinecap="round" fill="none" />
    </>
  );
}
function CaseBack() {
  return (
    <>
      <Path d="M-74 -176 H74 Q77 -176 78 -174 L86 -153 Q87 -149 83 -149 H-83 Q-87 -149 -86 -153 L-78 -174 Q-77 -176 -74 -176 Z" fill={P.woodLight} />
      <Path d="M-86 -152 H86 V-142 H-86 Z" fill={P.wood} />
      <Path d="M-82 -144 H82 V-4 Q82 0 78 0 H66 Q62 0 62 -4 V-8 H-62 V-4 Q-62 0 -66 0 H-78 Q-82 0 -82 -4 Z" fill={P.wood} />
      <Rect x={-70} y={-134} width={140} height={120} rx={4} fill={P.woodShade} />
      <Path d="M-35 -132 V-16 M0 -132 V-16 M35 -132 V-16" stroke={P.woodLine} strokeWidth={1.800} opacity={0.6} />
      <Path d="M62 -152 H86 V-142 H82 V-4 Q82 0 78 0 H70 C74 -40 74 -110 62 -152 Z" fill={P.woodShade} />
    </>
  );
}

/* ------------------------------ the curtain ------------------------------ */

const CURTAIN = 'M-159 -168 H-82 C-84 -110 -92 -40 -118 44 C-122 56 -122 62 -119 72 C-112 104 -108 140 -106 180 C-122 186 -144 186 -161 180 C-162 60 -161 -60 -159 -168 Z';
const CURTAIN_SHADE = 'M-98 -168 H-82 C-84 -110 -92 -40 -118 44 C-122 56 -122 62 -119 72 C-112 104 -108 140 -106 180 C-112 182 -118 183 -124 184 C-124 140 -128 100 -134 66 C-112 0 -101 -90 -98 -168 Z';
const CURTAIN_FOLDS = 'M-142 -160 C-144 -80 -148 -10 -150 40 M-122 -160 C-124 -90 -132 -20 -142 38 M-146 76 C-144 110 -143 146 -142 176';
function CurtainHalf() {
  return (
    <>
      <Path d={CURTAIN} fill={P.sage} />
      <Path d={CURTAIN_SHADE} fill={P.sageShade} />
      <Path d={CURTAIN_FOLDS} stroke={P.sageShade} strokeWidth={2.400} strokeLinecap="round" fill="none" opacity={0.75} />
      {/* tied back with a cord */}
      <Path d="M-164 50 C-150 60 -134 62 -116 54" stroke={P.brassLight} strokeWidth={6} strokeLinecap="round" fill="none" />
      <Path d="M-120 56 C-118 66 -119 74 -122 82 M-117 55 C-113 64 -112 71 -113 79" stroke={P.brass} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M-161 168 C-144 174 -122 174 -106.500 168 L-106 180 C-122 186 -144 186 -161 180 Z" fill={P.sageLight} />
    </>
  );
}
function Curtain() {
  return (
    <>
      <CurtainHalf />
      <G transform="scale(-1 1)"><CurtainHalf /></G>
      <Path d="M-158 -172 H158" stroke={P.woodLine} strokeWidth={8} strokeLinecap="round" />
      <Path d="M-158 -174 H158" stroke={P.wood} strokeWidth={5} strokeLinecap="round" />
      <Ellipse cx={-160} cy={-173} rx={8} ry={8} fill={P.woodLight} />
      <Ellipse cx={160} cy={-173} rx={8} ry={8} fill={P.wood} />
      <Path d="M-148 -179 V-166 M-130 -179 V-166 M-112 -179 V-166 M-94 -179 V-166 M94 -179 V-166 M112 -179 V-166 M130 -179 V-166 M148 -179 V-166" stroke={P.brassLight} strokeWidth={4} strokeLinecap="round" />
    </>
  );
}

markArt(BedRim, Bed, Shelf, ChairBack, ChairBars, ChairFront, ChairSide, ChairBackSide, Books, CaseFront, CaseSide, CaseBack, CurtainHalf, Curtain);

export const FREE_ART: Record<string, PieceArt> = {
  palbed: { front: Bed, over: BedRim },
  shelf: { front: Shelf },
  stool: { front: ChairFront, side: ChairSide, back: ChairBackSide },
  lowcase: { front: CaseFront, side: CaseSide, back: CaseBack },
  curtain: { front: Curtain },
};
