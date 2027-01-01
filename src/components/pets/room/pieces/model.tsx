'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The first pieces of the room, drawn by the art director for the furniture artists to copy the manner of: what stands on
// legs and has a top (the table and the bench, from the front and turned), what burns (candle, clay lamp, lantern, lit and
// out), what grows (the olive tree, the lily), what is soft (the cushion, the rug) and what hangs on the wall (the cross).
// Everything else in the room should look as if the same hand had drawn it.
//
// What to look at: the top is the lightest and the front the middle tone; the shade is one curved cut on the right; back
// legs stand higher than front legs; nothing has an outline; each piece has one small thing that only its owner knows.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { put, spot } from '@/games/scenes/brush';
import { caps, leaves, masses, type Masses } from '@/games/scenes/foliage';

import { Fx } from '../../Fx';
import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';

/* ------------------------------ the table ------------------------------ */

function TableFront() {
  return (
    <>
      {/* back legs: shorter to look at, because they stand further back */}
      <Path d="M-66 -84 H-54 L-55 -36 Q-55 -33 -58 -33 H-60 Q-63 -33 -63 -36 Z M54 -84 H66 L63 -36 Q63 -33 60 -33 H58 Q55 -33 55 -36 Z" fill={P.woodLine} />
      <Path d="M-66 -80 H66 V-60 Q0 -54 -66 -60 Z" fill={P.woodShade} />
      <Path d="M-81 -82 H-62 L-65 -3 Q-65 0 -68 0 H-73 Q-76 0 -76 -3 Z M62 -82 H81 L76 -3 Q76 0 73 0 H68 Q65 0 65 -3 Z" fill={P.wood} />
      <Path d="M-67 -76 H-62 L-65 -3 Q-65 0 -68 0 H-70 C-67 -24 -68 -50 -67 -76 Z M75 -76 H81 L76 -3 Q76 0 73 0 H70 C74 -24 75 -50 75 -76 Z" fill={P.woodShade} />
      {/* the top: its front edge, then the face you see from above */}
      <Path d="M-84 -90 H84 V-80 Q84 -75 79 -75 H-79 Q-84 -75 -84 -80 Z" fill={P.wood} />
      <Path d="M56 -90 H84 V-80 Q84 -75 79 -75 H46 C54 -78 57 -83 56 -90 Z" fill={P.woodShade} />
      <Path d="M-72 -122 H72 Q76 -122 77 -119 L84 -91 Q85 -87 81 -87 H-81 Q-85 -87 -84 -91 L-77 -119 Q-76 -122 -72 -122 Z" fill={P.woodLight} />
      <Path d="M-58 -112 H-22 M-4 -109 H34 M-66 -98 H-40 M10 -97 H62" stroke={P.wood} strokeWidth={1.600} strokeLinecap="round" opacity={0.42} />
      {/* where somebody's cup always stands */}
      <Ellipse cx={46} cy={-104} rx={11} ry={4.400} fill="none" stroke={P.wood} strokeWidth={1.600} opacity={0.5} />
    </>
  );
}
/** Turned a quarter: the short end is in front, and the top is long. */
function TableSide() {
  return (
    <>
      <Path d="M-36 -84 H-26 L-27 -66 Q-27 -63 -30 -63 H-31 Q-34 -63 -34 -66 Z M26 -84 H36 L34 -66 Q34 -63 31 -63 H30 Q27 -63 27 -66 Z" fill={P.woodLine} />
      <Path d="M-34 -80 H34 V-60 Q0 -55 -34 -60 Z" fill={P.woodShade} />
      <Path d="M-46 -82 H-28 L-31 -3 Q-31 0 -34 0 H-38 Q-41 0 -41 -3 Z M28 -82 H46 L41 -3 Q41 0 38 0 H34 Q31 0 31 -3 Z" fill={P.wood} />
      <Path d="M-33 -76 H-28 L-31 -3 Q-31 0 -34 0 H-36 C-33 -24 -34 -50 -33 -76 Z M40 -76 H46 L41 -3 Q41 0 38 0 H36 C39 -24 40 -50 40 -76 Z" fill={P.woodShade} />
      <Path d="M-48 -90 H48 V-80 Q48 -75 43 -75 H-43 Q-48 -75 -48 -80 Z" fill={P.wood} />
      <Path d="M30 -90 H48 V-80 Q48 -75 43 -75 H22 C28 -78 31 -83 30 -90 Z" fill={P.woodShade} />
      <Path d="M-37 -152 H37 Q41 -152 42 -149 L48 -91 Q48 -87 44 -87 H-44 Q-48 -87 -48 -91 L-42 -149 Q-41 -152 -37 -152 Z" fill={P.woodLight} />
      <Path d="M-24 -142 C-25 -128 -27 -116 -28 -104 M2 -146 V-120 M4 -108 V-96 M25 -138 C27 -124 28 -114 29 -102" stroke={P.wood} strokeWidth={1.600} strokeLinecap="round" opacity={0.42} fill="none" />
      <Ellipse cx={-12} cy={-112} rx={11} ry={4.400} fill="none" stroke={P.wood} strokeWidth={1.600} opacity={0.5} />
    </>
  );
}

/* ------------------------------ the candle ------------------------------ */

function Candle({ lit }: { lit?: boolean }) {
  return (
    <>
      <Ellipse cx={0} cy={-5} rx={19} ry={6} fill={P.clayShade} />
      <Ellipse cx={0} cy={-7} rx={19} ry={6} fill={P.clay} />
      <Ellipse cx={0} cy={-8} rx={14} ry={4} fill={P.clayDeep} />
      <Path d="M-9 -38 Q-9 -41 -6 -41 H6 Q9 -41 9 -38 V-10 Q9 -6 0 -6 Q-9 -6 -9 -10 Z" fill={P.wax} />
      <Path d="M3 -41 H6 Q9 -41 9 -38 V-10 Q9 -6 0 -6 C5 -14 5 -30 3 -41 Z" fill={P.waxShade} />
      {/* it has been burning for a while */}
      <Path d="M-9 -38 Q-6 -42 0 -41.500 Q7 -42 9 -38 C9 -33 6.500 -34 5.500 -36.500 C4 -38 1 -37.500 0 -33 C-1 -29 -4 -29.500 -4.500 -34 C-5 -37.500 -8 -35 -9 -38 Z" fill={P.linenLight} />
      <Path d="M0 -40 V-45" stroke={P.iron} strokeWidth={1.800} strokeLinecap="round" />
      {lit ? (
        <Fx kind="artFlicker" ox={0} oy={-43}>
          <Path d="M0 -62 C6 -54 7.500 -50 6 -46.500 C4.500 -43 -4.500 -43 -6 -46.500 C-7.500 -50 -4 -54 0 -62 Z" fill={P.flame} />
          <Path d="M0.500 -54 C3.500 -50 3.500 -47.500 2.500 -45.800 C1.500 -44.400 -1.500 -44.400 -2.500 -45.800 C-3.500 -47.500 -1.500 -50 0.500 -54 Z" fill={P.flameHeart} />
        </Fx>
      ) : null}
    </>
  );
}

/* ------------------------------ the olive tree ------------------------------ */

const CROWN: Masses = [[-50, -172, 30], [-20, -206, 38], [24, -214, 40], [54, -180, 32], [6, -166, 38], [-34, -142, 24], [40, -146, 25]];
const FACE: Masses = CROWN.map(([x, y, r]) => [x - r * 0.1, y - r * 0.15, r * 0.82] as const);
const TREE = {
  shade: masses(CROWN) + leaves(CROWN, 11, 9, 0, 4.4),
  face: masses(FACE) + leaves(FACE, 14, 9, 0, 3.6),
  light: caps(FACE, 0.78) + leaves(FACE, 23, 4, 3.2, 5),
  fruit: [[-46, -156], [-38, -150], [-4, -182], [44, -190], [52, -184], [22, -146]].map(([x, y]) => spot(x, y, 3.4, 4.4)).join(''),
};
function OliveTree() {
  return (
    <>
      {/* the trunk took its time */}
      <Path d="M-8 -52 C-4 -70 -12 -84 -9 -100 C-8 -112 -16 -124 -30 -138 L-24 -144 C-12 -134 -4 -124 -1 -114 C2 -128 12 -142 28 -152 L33 -146 C18 -134 9 -120 9 -104 C9 -88 4 -72 10 -52 Z" fill={P.trunk} />
      <Path d="M2 -52 C0 -72 5 -88 4 -104 C5 -124 16 -140 31 -149 L33 -146 C18 -134 9 -120 9 -104 C9 -88 4 -72 10 -52 Z" fill={P.trunkShade} />
      <Path d={TREE.shade} fill="#7F9468" />
      <Path d={TREE.face} fill="#9BAF80" />
      <Path d={TREE.light} fill="#B9C79F" />
      <Path d={TREE.fruit} fill="#6B5A6E" />
      {/* the pot */}
      <Path d="M-33 -50 H33 L27 -4 Q26.500 0 23 0 H-23 Q-26.500 0 -27 -4 Z" fill={P.clay} />
      <Path d="M14 -50 H33 L27 -4 Q26.500 0 23 0 H6 C14 -14 17 -32 14 -50 Z" fill={P.clayShade} />
      <Path d="M-37 -58 H37 V-50 Q37 -45 32 -45 H-32 Q-37 -45 -37 -50 Z" fill={P.clay} />
      <Path d="M16 -58 H37 V-50 Q37 -45 32 -45 H13 Q17 -51 16 -58 Z" fill={P.clayShade} />
      <Ellipse cx={0} cy={-58} rx={37} ry={11} fill={P.clayLight} />
      <Ellipse cx={0} cy={-58} rx={30} ry={8} fill={P.soilShade} />
      <Path d="M-8 -55 C-5 -60 5 -60 10 -55 C6 -52 -4 -52 -8 -55 Z" fill={P.trunkShade} />
      {/* an olive that fell, and one leaf */}
      <Circle cx={19} cy={-58} r={3.200} fill="#6B5A6E" />
      <Path d={put('M-6 0 Q0 4 6 0 Q0 -4.600 -6 0 Z', -18, -57, -14)} fill="#9BAF80" />
      {/* a band somebody painted round it */}
      <Path d="M-31.500 -38 C-16 -33 16 -33 31.500 -38 L30.500 -31 C16 -26 -16 -26 -30.500 -31 Z" fill={P.linen} opacity={0.9} />
      <Path d="M17 -34.600 C22 -35.600 27 -36.600 31.500 -38 L30.500 -31 C26 -29.600 20 -28.600 15.500 -28 Z" fill={P.linenShade} opacity={0.9} />
    </>
  );
}

/* ------------------------------ the woven rug ------------------------------ */

function BlueRug() {
  return (
    <>
      <Ellipse cx={0} cy={3} rx={164} ry={45.500} fill="#3D6079" />
      <Ellipse cx={0} cy={-1} rx={164} ry={45.500} fill={P.blueShade} />
      <Ellipse cx={0} cy={-1} rx={151} ry={41} fill={P.blue} />
      {/* woven round and round */}
      <Path d="M-139 -1 A139 37 0 0 1 20 -37.600 M139 -1 A139 37 0 0 1 -30 35 M-100 -1 A100 26 0 0 1 -20 -26.500 M100 -1 A100 26 0 0 1 16 24.600 M-60 -1 A60 15 0 0 0 30 12 M60 -1 A60 15 0 0 0 -30 -14" stroke={P.blueShade} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.6} />
      <Ellipse cx={0} cy={-1} rx={121} ry={32} fill="none" stroke={P.linen} strokeWidth={3.400} strokeDasharray="13 9" strokeLinecap="round" />
      <Ellipse cx={0} cy={-1} rx={80} ry={20.500} fill="none" stroke={P.blueLight} strokeWidth={2.600} />
    </>
  );
}

/* ------------------------------ the olivewood cross ------------------------------ */

const CROSS = 'M-10 -76 Q-10 -78 -8 -78 H8 Q10 -78 10 -76 V-44 H44 Q46 -44 46 -42 V-26 Q46 -24 44 -24 H10 V76 Q10 78 8 78 H-8 Q-10 78 -10 76 V-24 H-44 Q-46 -24 -46 -26 V-42 Q-46 -44 -44 -44 H-10 Z';
function OlivewoodCross() {
  return (
    <>
      {/* what hangs on the wall lays its own shape on it, a little to the right and down */}
      <Path d={CROSS} fill={P.ink} opacity={0.11} transform="translate(5 6)" />
      <Path d={CROSS} fill={P.walnut} />
      <Path d="M-46 -40 V-42 Q-46 -44 -44 -44 H-10 V-76 Q-10 -78 -8 -78 H-5 V-39 H-46 Z M10 -44 H44 Q46 -44 46 -42 V-39 H10 Z M-10 -24 H-5 V76 C-7 78 -10 78 -10 76 Z" fill={P.walnutLight} />
      <Path d="M5 -78 H8 Q10 -78 10 -76 V-44 H5 Z M10 -29 H46 V-26 Q46 -24 44 -24 H10 V76 Q10 78 8 78 H5 V-29 Z M-46 -29 H-5 V-24 H-44 Q-46 -24 -46 -26 Z" fill={P.walnutShade} />
      <Path d="M0 -66 C1.500 -58 -1.500 -54 0 -48 M0 -12 C-2 4 2 18 0 34 M1 44 C2 54 -1 60 0 68 M-36 -35 H-16 M18 -34 H36" stroke={P.walnutLine} strokeWidth={1.500} strokeLinecap="round" fill="none" opacity={0.55} />
      <Circle cx={0} cy={-34} r={3} fill={P.walnutLine} />
    </>
  );
}

/* ------------------------------ the lily ------------------------------ */

function LilyFlower({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Path d="M-3 0 C-9 -5 -17 -15 -19 -28 C-13 -27 -8 -23 -5 -18 C-5 -26 -3 -33 1 -38 C5 -33 7 -26 7 -18 C10 -23 15 -27 20 -28 C18 -15 10 -5 4 0 Z" fill={P.linenLight} />
      <Path d="M4 0 C10 -5 18 -15 20 -28 C17 -27.500 13 -25 10 -22 C10 -13 7 -5 0 0 Z M-5 -18 C-3 -12 0 -8 1 -4 C2 -9 5 -13 7 -18 C6 -24 4 -30 1 -34 C-2 -30 -4 -24 -5 -18 Z" fill={P.linenShade} opacity={0.7} />
      <Path d="M0 -8 L-3 -20 M1 -8 L1.500 -23 M2 -8 L6 -19" stroke={P.gold} strokeWidth={1.700} strokeLinecap="round" />
    </G>
  );
}
function LilyPot() {
  return (
    <>
      <Path d="M0 -38 C-2 -52 -8 -62 -14 -72 M2 -38 C3 -54 6 -66 8 -80 M4 -38 C8 -48 16 -54 20 -60" stroke={P.leafShade} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M-2 -38 C-14 -40 -26 -48 -29 -62 C-17 -61 -6 -52 -2 -38 Z" fill={P.leaf} />
      <Path d="M4 -38 C12 -36 26 -40 32 -52 C20 -56 8 -50 4 -38 Z" fill={P.leafShade} />
      <Path d="M0 -38 C-6 -48 -7 -58 -3 -68 C4 -60 5 -48 2 -38 Z" fill={P.leafLight} />
      <LilyFlower x={-15} y={-70} s={0.72} turn={-24} />
      <LilyFlower x={20} y={-58} s={0.62} turn={34} />
      <LilyFlower x={8} y={-77} s={0.84} turn={8} />
      <Path d="M-20 -32 H20 L16 -3 Q15.500 0 13 0 H-13 Q-15.500 0 -16 -3 Z" fill={P.clay} />
      <Path d="M9 -32 H20 L16 -3 Q15.500 0 13 0 H4 C8 -9 10 -21 9 -32 Z" fill={P.clayShade} />
      <Path d="M-23 -39 H23 V-33 Q23 -29 19 -29 H-19 Q-23 -29 -23 -33 Z" fill={P.clay} />
      <Path d="M10 -39 H23 V-33 Q23 -29 19 -29 H8 Q10.500 -33 10 -39 Z" fill={P.clayShade} />
      <Path d="M-23 -39 C-23 -44 23 -44 23 -39 C23 -35 -23 -35 -23 -39 Z" fill={P.clayLight} />
      <Path d="M-18 -39 C-18 -42 18 -42 18 -39 C18 -36.500 -18 -36.500 -18 -39 Z" fill={P.soilShade} />
      <Path d="M-18 -18 C-8 -15 8 -15 18 -18" stroke={P.clayLight} strokeWidth={2.400} strokeLinecap="round" fill="none" />
    </>
  );
}

/* ------------------------------ the prayer cushion ------------------------------ */

const NAVY = { light: '#6E8CBB', face: '#54719F', shade: '#415A84' };
/** Its front edge swells up before the knees, or the belly, of whoever is on it. */
function CushionEdge() {
  return (
    <>
      <Path d="M-71 -31 C-40 -22 40 -22 71 -31 C76 -24 75 -10 68 -5 C40 1 -40 1 -68 -5 C-75 -10 -76 -24 -71 -31 Z" fill={NAVY.face} />
      <Path d="M71 -31 C76 -24 75 -10 68 -5 C54 -2 36 -0.500 18 0 C40 -6 54 -15 58 -28.500 C63 -29.300 67 -30 71 -31 Z" fill={NAVY.shade} />
      <Path d="M-71 -31 C-40 -22 40 -22 71 -31" stroke={P.brass} strokeWidth={3.400} strokeLinecap="round" fill="none" />
      <Path d="M-71 -31 C-77 -27 -79 -20 -77 -13 M71 -31 C77 -27 79 -20 77 -13" stroke={P.brass} strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <Path d="M-80 -14 L-75 -14 L-73 -3 H-82 Z M75 -14 L80 -14 L82 -3 H73 Z" fill={P.brassLight} />
      <Circle cx={-77.500} cy={-15} r={3.600} fill={P.brass} />
      <Circle cx={77.500} cy={-15} r={3.600} fill={P.brass} />
    </>
  );
}
function Cushion() {
  return (
    <>
      <Path d="M-60 -72 C-30 -77 30 -77 60 -72 C68 -66 75 -42 72 -28 C40 -18 -40 -18 -72 -28 C-75 -42 -68 -66 -60 -72 Z" fill={NAVY.face} />
      <Path d="M-58 -70 C-30 -75 30 -75 58 -70 C64 -64 70 -46 69 -33 C40 -25 -40 -25 -69 -33 C-70 -46 -64 -64 -58 -70 Z" fill={NAVY.light} />
      {/* worn in the middle, by knees */}
      <Ellipse cx={0} cy={-48} rx={36} ry={11} fill={NAVY.face} opacity={0.55} />
      <Path d="M-52 -62 C-44 -58 -38 -56 -32 -55 M52 -62 C44 -58 38 -56 32 -55 M-56 -38 C-46 -40 -40 -41 -34 -42 M56 -38 C46 -40 40 -41 34 -42" stroke={NAVY.face} strokeWidth={2.200} strokeLinecap="round" fill="none" />
      <Path d="M-3 -58 H3 V-52 H12 V-47.500 H3 V-38 H-3 V-47.500 H-12 V-52 H-3 Z" fill={P.brassLight} />
      <CushionEdge />
    </>
  );
}

/* ------------------------------ the clay lamp ------------------------------ */

/** A flame of a lamp: it stands on (x, y). */
function Flame({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <Fx kind="artFlicker" ox={x} oy={y}>
      <G transform={`translate(${x} ${y}) scale(${s})`}>
        <Path d="M0 -19 C6 -11 7.500 -7 6 -3.500 C4.500 0 -4.500 0 -6 -3.500 C-7.500 -7 -4 -11 0 -19 Z" fill={P.flame} />
        <Path d="M0.500 -11 C3.500 -7 3.500 -4.500 2.500 -2.800 C1.500 -1.400 -1.500 -1.400 -2.500 -2.800 C-3.500 -4.500 -1.500 -7 0.500 -11 Z" fill={P.flameHeart} />
      </G>
    </Fx>
  );
}
function ClayLamp({ lit }: { lit?: boolean }) {
  return (
    <>
      <Path d="M0 2 L-26 33 M0 2 L20 33 M0 2 V30" stroke={P.brassShade} strokeWidth={1.900} strokeLinecap="round" />
      <Circle cx={0} cy={3} r={3.600} fill={P.brass} />
      <Path d="M-31 33 C-31 29 24 29 25 33 C25 37 -31 37 -31 33 Z" fill={P.clayLight} />
      <Path d="M-24 33 C-24 31 17 31 18 33 C18 35.500 -24 35.500 -24 33 Z" fill={P.clayDeep} />
      <Path d="M-31 34 C-20 38.500 14 38.500 24 35 L37 28 C41 27 43 30 41 33 C34 45 18 56 -2 56 C-20 56 -31 46 -31 34 Z" fill={P.clay} />
      <Path d="M41 33 C34 45 18 56 -2 56 C-6 56 -10 55.500 -13 54.500 C6 54 20 46 28 33 L37 28 C41 27 43 30 41 33 Z" fill={P.clayShade} />
      <Path d="M-22 44 C-12 48 2 48.500 14 45" stroke={P.clayLight} strokeWidth={2.200} strokeLinecap="round" fill="none" opacity={0.8} />
      <Path d="M37 29 V25" stroke={P.iron} strokeWidth={2.200} strokeLinecap="round" />
      {lit ? <Flame x={37} y={26.500} /> : null}
    </>
  );
}

/* ------------------------------ the lantern on its post ------------------------------ */

function LanternPost({ lit }: { lit?: boolean }) {
  return (
    <>
      <Ellipse cx={-10} cy={-8} rx={23} ry={8.500} fill={P.stoneShade} />
      <Path d="M-33 -12 C-33 -20 13 -20 13 -12 V-8 C13 0 -33 0 -33 -8 Z" fill={P.stoneShade} />
      <Ellipse cx={-10} cy={-13} rx={23} ry={8} fill={P.stone} />
      <Path d="M-14 -14 L-13.500 -206 C-13 -226 16 -230 18 -212 L18 -206 H12.500 V-211 C11 -219 -6 -219 -7 -204 L-6 -14 Q-10 -11 -14 -14 Z" fill={P.iron} />
      <Path d="M-8.500 -12.500 L-8.500 -204 C-8 -217 5 -222 12 -216 C4 -218 -6.500 -215 -7 -204 L-6 -14 Q-7 -13 -8.500 -12.500 Z" fill={P.ironShade} />
      <Path d="M-15 -60 H-5 V-54 H-15 Z M-15 -150 H-5 V-144 H-15 Z" fill={P.ironLight} />
      {/* the lantern itself */}
      <Path d="M15 -208 V-201" stroke={P.ironShade} strokeWidth={3} strokeLinecap="round" />
      <Path d="M-1 -190 L8 -201 H23 L32 -190 Z" fill={P.iron} />
      <Path d="M18 -201 H23 L32 -190 H22 Z" fill={P.ironShade} />
      <Path d="M1 -190 H30 L27 -158 H4 Z" fill={lit ? '#FFE3A0' : P.pane} />
      <Path d="M21 -190 H30 L27 -158 H19 C22 -168 22 -180 21 -190 Z" fill={lit ? '#F6C877' : P.paneShade} />
      <Path d="M11.500 -158 H19.500 V-168 Q15.500 -171 11.500 -168 Z" fill={P.wax} />
      <Path d="M15.500 -169.500 V-172" stroke={P.iron} strokeWidth={1.600} strokeLinecap="round" />
      {lit ? <Flame x={15.500} y={-170.500} s={0.78} /> : null}
      <Path d="M1 -190 L4 -158 M30 -190 L27 -158" stroke={P.iron} strokeWidth={3} strokeLinecap="round" />
      <Path d="M0 -159 H31 Q33 -159 33 -156.500 Q33 -152 29 -152 H2 Q-2 -152 -2 -156.500 Q-2 -159 0 -159 Z" fill={P.iron} />
    </>
  );
}

/* ------------------------------ the prayer bench ------------------------------ */

function Slats({ foot, top }: { foot: number; top: number }) {
  return (
    <>
      <Path d={`M-76 ${foot} V${top + 6} Q-76 ${top} -71 ${top} Q-66 ${top} -66 ${top + 6} V${foot} Z M66 ${foot} V${top + 6} Q66 ${top} 71 ${top} Q76 ${top} 76 ${top + 6} V${foot} Z`} fill={P.walnut} />
      <Path d={`M72 ${foot} V${top} Q76 ${top + 1} 76 ${top + 6} V${foot} Z`} fill={P.walnutShade} />
      <Path d={`M-66 ${top + 5} Q0 ${top - 5} 66 ${top + 5} V${top + 20} Q0 ${top + 11} -66 ${top + 20} Z M-66 ${top + 27} H66 V${top + 36} H-66 Z`} fill={P.walnutLight} />
      <Path d={`M34 ${top + 1.5} Q52 ${top + 2.500} 66 ${top + 5} V${top + 20} Q50 ${top + 17} 31 ${top + 16} C35 ${top + 11} 36 ${top + 6} 34 ${top + 1.5} Z M36 ${top + 27} H66 V${top + 36} H33 Q37 ${top + 32} 36 ${top + 27} Z`} fill={P.walnut} />
      {/* a small cross, cut through */}
      <Path d={`M-1.800 ${top + 2} H1.800 V${top + 5.500} H5.500 V${top + 8.500} H1.800 V${top + 14.500} H-1.800 V${top + 8.500} H-5.500 V${top + 5.500} H-1.800 Z`} fill={P.walnutLine} />
    </>
  );
}
function BenchFront() {
  return (
    <>
      <Path d="M-66 -46 H-56 L-57 -27 Q-57 -24 -60 -24 H-62 Q-65 -24 -65 -27 Z M56 -46 H66 L65 -27 Q65 -24 62 -24 H60 Q57 -24 57 -27 Z" fill={P.walnutLine} />
      <Slats foot={-60} top={-110} />
      <Path d="M-76 -40 H-62 L-64 -3 Q-64 0 -67 0 H-71 Q-74 0 -74 -3 Z M62 -40 H76 L74 -3 Q74 0 71 0 H67 Q64 0 64 -3 Z" fill={P.walnut} />
      <Path d="M-66 -38 H-62 L-64 -3 Q-64 0 -67 0 C-66 -12 -66 -26 -66 -38 Z M71 -38 H76 L74 -3 Q74 0 71 0 C72 -12 72 -26 71 -38 Z" fill={P.walnutShade} />
      <Path d="M-64 -38 H64 V-28 Q0 -24 -64 -28 Z" fill={P.walnutShade} />
      <Path d="M-80 -47 H80 V-40 Q80 -36 76 -36 H-76 Q-80 -36 -80 -40 Z" fill={P.walnut} />
      <Path d="M58 -47 H80 V-40 Q80 -36 76 -36 H50 C56 -39 59 -43 58 -47 Z" fill={P.walnutShade} />
      <Path d="M-70 -68 H70 Q73 -68 74 -66 L80 -48 Q80 -44 77 -44 H-77 Q-80 -44 -80 -48 L-74 -66 Q-73 -68 -70 -68 Z" fill={P.walnutLight} />
      <Path d="M-50 -60 H-14 M8 -58 H44 M-62 -51 H-30 M14 -50 H62" stroke={P.walnut} strokeWidth={1.500} strokeLinecap="round" opacity={0.55} />
    </>
  );
}
/** Its front to the right, so the back of it is the thin board on the left. */
function BenchSide() {
  return (
    <>
      <Path d="M18 -46 H27 L26 -61 H19 Z" fill={P.walnutLine} />
      <Path d="M-31 -146 Q-31 -150 -27 -150 Q-23 -150 -22 -146 L-19 -86 H-31 Z" fill={P.walnutLight} />
      <Path d="M-18 -108 H22 Q25 -108 26 -106 L31 -48 Q31 -44 28 -44 H-20 V-106 Q-20 -108 -18 -108 Z" fill={P.walnutLight} />
      <Path d="M-8 -98 C-8 -84 -9 -70 -9 -58 M12 -102 C14 -88 15 -76 16 -64" stroke={P.walnut} strokeWidth={1.500} strokeLinecap="round" fill="none" opacity={0.55} />
      <Path d="M16 -40 H29 L27 -3 Q27 0 24 0 H21 Q18 0 18 -3 Z" fill={P.walnut} />
      <Path d="M24 -38 H29 L27 -3 Q27 0 24 0 C25 -12 25 -26 24 -38 Z" fill={P.walnutShade} />
      <Path d="M-20 -38 H18 V-28 Q0 -25 -20 -28 Z" fill={P.walnutShade} />
      <Path d="M-22 -47 H31 V-40 Q31 -36 27 -36 H-22 Z" fill={P.walnut} />
      <Path d="M19 -47 H31 V-40 Q31 -36 27 -36 H14 C18 -39 20 -43 19 -47 Z" fill={P.walnutShade} />
      <Path d="M-31 -84 Q-31 -88 -25 -88 Q-19 -88 -19 -84 L-20 -3 Q-20 0 -23 0 H-27 Q-30 0 -30 -3 Z" fill={P.walnut} />
      <Path d="M-23 -88 Q-19 -87 -19 -84 L-20 -3 Q-20 0 -23 0 C-22 -30 -22 -60 -23 -88 Z" fill={P.walnutShade} />
    </>
  );
}
function BenchBack() {
  return (
    <>
      <Path d="M-68 -68 H68 L74 -46 H-74 Z" fill={P.walnutLight} />
      <Path d="M-76 -47 H76 V-36 H-76 Z" fill={P.walnutShade} />
      <Slats foot={-3} top={-86} />
      <Path d="M-76 -6 V-3 Q-76 0 -73 0 H-69 Q-66 0 -66 -3 V-6 Z M66 -6 V-3 Q66 0 69 0 H73 Q76 0 76 -3 V-6 Z" fill={P.walnut} />
      <Path d="M-66 -18 H66 V-10 H-66 Z" fill={P.walnut} />
      <Path d="M36 -18 H66 V-10 H33 Q37 -14 36 -18 Z" fill={P.walnutShade} />
    </>
  );
}

markArt(TableFront, TableSide, Candle, OliveTree, BlueRug, OlivewoodCross, LilyFlower, LilyPot, CushionEdge, Cushion, Flame, ClayLamp, LanternPost, Slats, BenchFront, BenchSide, BenchBack);

export const MODEL_PIECES: Record<string, PieceArt> = {
  table: { front: TableFront, side: TableSide },
  candles: { front: Candle },
  treeL: { front: OliveTree },
  treeR: { front: OliveTree },
  bluerug: { front: BlueRug },
  cross: { front: OlivewoodCross },
  lily: { front: LilyPot },
  cushion: { front: Cushion, over: CushionEdge },
  lamp: { front: ClayLamp },
  lantern: { front: LanternPost },
  bench: { front: BenchFront, side: BenchSide, back: BenchBack },
};
