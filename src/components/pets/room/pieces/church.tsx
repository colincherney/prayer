'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The quiet things: the prayer rug, the stand with the Scriptures, the incense, coloured glass, the Alpha and Omega, and
// the three pieces that are made of prayers (the prayer web, the great web that grows with them, the prayer lights).

import React from 'react';
import { Circle, G, Path } from 'react-native-svg';

import { spot } from '@/games/scenes/brush';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';

const n1 = (v: number) => Math.round(v * 10) / 10;
/** A point this far from the middle, in a direction (0 is up, and then clockwise). */
const way = (deg: number, r: number, cx = 0, cy = 0): [number, number] => [n1(cx + Math.sin((deg * Math.PI) / 180) * r), n1(cy - Math.cos((deg * Math.PI) / 180) * r)];
const at = (deg: number, r: number, cx = 0, cy = 0) => way(deg, r, cx, cy).join(' ');

/* ------------------------------ the prayer rug ------------------------------ */

/** Across the rug from -1 to 1, and from its far edge (-1) to its near one (1): it is a little narrower far away. */
const on = (u: number, v: number) => `${n1(u * (128 + v * 5))} ${n1(v * 36)}`;
const band = (u: number, v: number) => `M${on(-u, -v)}L${on(u, -v)}L${on(u, v)}L${on(-u, v)}Z`;
const diamond = (u: number, v: number, du: number, dv: number) => `M${on(u, v - dv)}L${on(u + du, v)}L${on(u, v + dv)}L${on(u - du, v)}Z`;
const FRINGE = Array.from({ length: 9 }, (_, i) => -0.92 + i * 0.23).map(v => `M${on(-1, v)}l-8 1.500M${on(1, v)}l8 1.500`).join('');
const SIDES = [-0.64, -0.46, 0.46, 0.64];
function PrayerRug() {
  return (
    <>
      <Path d={FRINGE} stroke={P.linen} strokeWidth={3} strokeLinecap="round" />
      <Path d={band(1, 1)} fill={P.clayDeep} transform="translate(0 3)" />
      <Path d={band(1, 1)} fill={P.redShade} />
      <Path d={band(0.93, 0.84)} fill={P.linen} />
      <Path d={band(0.915, 0.79)} fill={P.redCloth} />
      <Path d={band(0.8, 0.6)} fill="none" stroke={P.brassLight} strokeWidth={2} />
      {/* the same diamond, large in the middle and small to both sides */}
      <Path d={diamond(0, 0, 0.3, 0.5)} fill={P.linen} />
      <Path d={diamond(0, 0, 0.245, 0.41)} fill={P.redShade} />
      <Path d={diamond(0, 0, 0.13, 0.22)} fill={P.brassLight} />
      <Path d={SIDES.map(u => diamond(u, 0, 0.07, 0.24)).join('')} fill={P.linen} />
      <Path d={SIDES.map(u => diamond(u, 0, 0.03, 0.11)).join('')} fill={P.redShade} />
      <Path d={[-0.72, -0.36, 0, 0.36, 0.72].map(u => diamond(u, -0.7, 0.03, 0.06) + diamond(u, 0.7, 0.03, 0.06)).join('')} fill={P.brassLight} />
    </>
  );
}

/* ------------------------------ the stand with the Scriptures ------------------------------ */

function StandFront() {
  return (
    <>
      <Path d="M-30 -8 C-30 -14 -12 -16 0 -16 C12 -16 30 -14 30 -8 L32 -3 Q32 0 28 0 H-28 Q-32 0 -32 -3 Z" fill={P.walnut} />
      <Path d="M-27 -16 C-16 -21 16 -21 27 -16 C31 -12 31 -9 30 -8 H-30 C-31 -9 -31 -12 -27 -16 Z" fill={P.walnutLight} />
      <Path d="M16 -7 H31 L32 -3 Q32 0 28 0 H10 C14 -2 16 -4 16 -7 Z" fill={P.walnutShade} />
      <Path d="M-7 -14 L-5 -74 H5 L7 -14 Q0 -11 -7 -14 Z" fill={P.walnut} />
      <Path d="M1 -74 H5 L7 -14 Q4 -12.500 1.500 -12.500 Z" fill={P.walnutShade} />
      <Path d="M-9 -44 H9 V-37 H-9 Z" fill={P.walnutLight} />
      {/* the board it lies on, leaning towards whoever reads */}
      <Path d="M-31 -119 H31 L37 -76 Q37 -71 32 -71 H-32 Q-37 -71 -37 -76 Z" fill={P.walnutShade} />
      <Path d="M-37 -79 H37 V-74 Q37 -69 32 -69 H-32 Q-37 -69 -37 -74 Z" fill={P.walnut} />
      {/* the book, open in the middle */}
      <Path d="M-31 -82 L-27 -120 C-18 -124 -8 -123 0 -118 C8 -123 18 -124 27 -120 L31 -82 C20 -86 8 -85 0 -80 C-8 -85 -20 -86 -31 -82 Z" fill={P.clayDeep} />
      <Path d="M-28.500 -85 L-25 -121 C-17 -125 -8 -124 0 -119 C8 -124 17 -125 25 -121 L28.500 -85 C19 -88.500 8 -87.500 0 -83 C-8 -87.500 -19 -88.500 -28.500 -85 Z" fill={P.linenLight} />
      <Path d="M0 -119 C8 -124 17 -125 25 -121 L28.500 -85 C19 -88.500 8 -87.500 0 -83 C3 -95 3 -108 0 -119 Z" fill={P.linen} />
      <Path d="M-20 -115 C-15 -116.500 -9 -116 -5 -114 M-21 -108 C-15 -110 -9 -109 -5 -107 M-21.500 -101 C-15 -103 -9 -102 -4.500 -100 M-22 -94 C-15 -96 -9 -95 -4.500 -93 M15 -114.500 C17 -115 18.500 -115.200 20 -115 M15.500 -107.500 C17.500 -108.300 19.500 -108.500 21 -108 M16 -100.500 C18 -101.300 20 -101.500 21.500 -101 M16 -93.500 C18 -94.300 20 -94.600 22 -94" stroke={P.waxShade} strokeWidth={1.700} strokeLinecap="round" fill="none" />
      {/* where somebody stopped reading last night */}
      <Path d="M6 -121 C8 -106 9 -96 9 -84 V-62 L12 -66 L15 -62 V-85 C15 -97 13.500 -108 11 -122.500 Z" fill={P.redCloth} />
    </>
  );
}
/** Turned, its front to the right: the board leans that way. */
function StandSide() {
  return (
    <>
      <Path d="M-25 -25 H25 L29 -8 H-29 Z" fill={P.walnutLight} />
      <Path d="M-29 -9 H29 V-4 Q29 0 25 0 H-25 Q-29 0 -29 -4 Z" fill={P.walnut} />
      <Path d="M15 -9 H29 V-4 Q29 0 25 0 H9 C14 -2 16 -5 15 -9 Z" fill={P.walnutShade} />
      <Path d="M-8 -16 L-6 -86 H6 L7 -16 Q0 -13 -8 -16 Z" fill={P.walnut} />
      <Path d="M1.500 -86 H6 L7 -16 Q4 -14.500 2 -14.500 Z" fill={P.walnutShade} />
      {/* the book first, and the board under it from its edge */}
      <Path d="M-21 -118 C-16 -128 -6 -127 0 -118 C10 -120 22 -108 29 -86 L25 -78 Z" fill={P.linenLight} />
      <Path d="M0 -118 C10 -120 22 -108 29 -86 L25 -78 L6 -94.500 C9 -103 7 -111 0 -118 Z" fill={P.linen} />
      <Path d="M-23 -120 L27 -76.500 L25 -73.500 L-25 -117 Z" fill={P.clayDeep} />
      <Path d="M-26 -117.500 Q-25 -119 -23 -117.500 L27 -74 Q30 -71 28 -68 Q25.500 -66 22.500 -68 L-26 -110 Q-29 -114 -26 -117.500 Z" fill={P.walnut} />
      <Path d="M27 -74 Q30 -71 28 -68 Q25.500 -66 22.500 -68 L-26 -110 Q-27.500 -112 -27 -114 L22 -72 Q25 -70.500 27 -74 Z" fill={P.walnutShade} />
      <Path d="M12 -90 L17 -60 L12 -63.500 L8 -58.500 L5 -96 Z" fill={P.redCloth} />
    </>
  );
}

/* ------------------------------ incense ------------------------------ */

const COALS = ([[-10, -45], [-2, -48], [6, -46], [-5, -41], [3, -41]] as const).map(([x, y]) => spot(x, y, 1.7)).join('');
function Incense({ lit }: { lit?: boolean }) {
  return (
    <>
      {lit ? <Path d="M-2 -61 C-10 -69 4 -74 -3 -84 C-6 -88 -5 -92 -2 -95 M6 -60 C12 -66 3 -71 8 -79" stroke={P.linenLight} strokeWidth={3.600} strokeLinecap="round" fill="none" opacity={0.6} /> : null}
      <Path d="M-15 -4 C-15 -9 15 -9 15 -4 C15 2 -15 2 -15 -4 Z" fill={P.silverShade} />
      <Path d="M-15 -6 C-15 -11 15 -11 15 -6 C15 -1 -15 -1 -15 -6 Z" fill={P.silver} />
      <Path d="M-3.500 -8 C-2 -13 -2 -15 -4 -19 H4 C2 -15 2 -13 3.500 -8 Z" fill={P.silverShade} />
      <Path d="M-20 -37 H20 C20 -24 11 -16 0 -16 C-11 -16 -20 -24 -20 -37 Z" fill={P.silver} />
      <Path d="M8 -37 H20 C20 -24 11 -16 0 -16 C7 -20 10 -28 8 -37 Z" fill={P.silverShade} />
      <Path d="M-20 -38 C-20 -50 -10 -56 0 -56 C10 -56 20 -50 20 -38 C12 -34.500 -12 -34.500 -20 -38 Z" fill={P.silverLight} />
      <Path d="M7 -55 C14 -52.500 20 -47 20 -38 C16 -36.300 11 -35.600 6 -35.400 C10 -42 10 -49 7 -55 Z" fill={P.silver} />
      <Path d={COALS} fill={lit ? P.ember : P.ironShade} />
      <Path d="M-20.500 -38 C-12 -34 12 -34 20.500 -38" stroke={P.brass} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Circle cx={0} cy={-58} r={3.600} fill={P.brassLight} />
      <Path d="M-13 -31 C-11 -25 -8 -22 -5 -20" stroke={P.silverLight} strokeWidth={2.400} strokeLinecap="round" fill="none" />
    </>
  );
}

/* ------------------------------ coloured glass ------------------------------ */

const LEAD = '#6A5646';
const PETALS = ['#E5897A', '#F0C568', '#7FA9CC', '#8FC0A4'];
const petal = (deg: number) => `M${at(deg - 15, 24)}L${at(deg - 17, 47)}A13.500 13.500 0 0 1 ${at(deg + 17, 47)}L${at(deg + 15, 24)}Z`;
const BETWEEN = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(d => `M${at(d, 62)}L${at(d - 9, 51)}L${at(d + 9, 51)}Z`).join('');
function RoseWindow() {
  return (
    <>
      <Circle cx={5} cy={6} r={79} fill={P.ink} opacity={0.1} />
      <Circle r={79} fill={P.stone} />
      <Path d="M56 -56 A79 79 0 0 1 -56 56 A70 70 0 0 0 56 -56 Z" fill={P.stoneShade} />
      <Circle r={66} fill={LEAD} />
      <Circle r={63} fill="#CBDDE6" />
      {/* between the petals the glass is pale */}
      <Path d={BETWEEN} fill="#F8E7BC" stroke={LEAD} strokeWidth={2} strokeLinejoin="round" />
      {PETALS.map((c, i) => <Path key={c} d={petal(i * 45) + petal(i * 45 + 180)} fill={c} stroke={LEAD} strokeWidth={3} strokeLinejoin="round" />)}
      <Circle r={22} fill={LEAD} />
      <Circle r={19} fill="#FBF0CF" />
      <Path d="M-2.800 -14 H2.800 V-2.800 H14 V2.800 H2.800 V14 H-2.800 V2.800 H-14 V-2.800 H-2.800 Z" fill="#E0AE4E" />
      <Path d="M-50 -38 A63 63 0 0 1 -18 -60" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.5} />
    </>
  );
}

const arch = (w: number, top: number, foot: number) => `M${-w} ${foot}V${top + w * 1.25}C${-w} ${top + w * 0.5} ${-w * 0.45} ${top + w * 0.16} 0 ${top}C${w * 0.45} ${top + w * 0.16} ${w} ${top + w * 0.5} ${w} ${top + w * 1.25}V${foot}Z`;
const ray = (deg: number) => `M${at(180 + deg - 7, 26, 0, -56)}L${at(180 + deg - 9, 150, 0, -56)}L${at(180 + deg + 9, 150, 0, -56)}L${at(180 + deg + 7, 26, 0, -56)}Z`;
/** A dove coming down, with the light it brings. */
function StainedGlass() {
  return (
    <>
      <Path d={arch(94, -140, 142)} fill={P.ink} opacity={0.1} transform="translate(5 6)" />
      <Path d={arch(94, -145, 145)} fill={P.stone} />
      <Path d="M94 -28 V145 H78 V-20 C78 -66 42 -98 0 -118 V-145 C42 -130 94 -98 94 -28 Z" fill={P.stoneShade} />
      <Path d={arch(80, -126, 132)} fill={LEAD} />
      <Path d={arch(76, -120, 128)} fill="#8DB4D6" />
      <Path d="M-76 -26 V60 C-60 68 -44 62 -30 58 L-58 -62 C-70 -50 -76 -40 -76 -26 Z M76 -26 V60 C60 54 44 58 30 64 L58 -62 C70 -50 76 -40 76 -26 Z" fill="#A9C6E8" />
      <Path d="M-18.400 -37.600 L-76 15 V70 H-70 L-13.400 -33.700 Z M18.400 -37.600 L76 15 V70 H70 L13.400 -33.700 Z" fill="#F3D48F" />
      <Path d={ray(-14) + ray(14)} fill="#FBEFC8" />
      <Path d="M-76 60 C-50 74 -30 50 0 62 C30 74 50 46 76 60 V90 C50 98 26 84 0 90 C-26 96 -50 78 -76 88 Z" fill="#7BA98E" />
      <Path d="M-76 88 C-50 78 -26 96 0 90 C26 84 50 98 76 88 V128 H-76 Z" fill="#6795B8" />
      <Path d="M-76 60 C-50 74 -30 50 0 62 C30 74 50 46 76 60 M-76 88 C-50 78 -26 96 0 90 C26 84 50 98 76 88 M-58 -62 L-28 56 M58 -62 L28 62 M-76 14 H-40 M76 14 H40 M0 90 V128 M-40 86 V128 M40 90 V128" stroke={LEAD} strokeWidth={3} strokeLinejoin="round" fill="none" />
      <Circle cx={0} cy={-56} r={35} fill={LEAD} />
      <Circle cx={0} cy={-56} r={32} fill="#FBE3A0" />
      <Path d="M0 -34 C-5 -40 -5 -46 -3 -52 C-14 -48 -26 -52 -31 -64 C-20 -62 -10 -66 -4 -72 C-3 -77 3 -77 4 -72 C10 -66 20 -62 31 -64 C26 -52 14 -48 3 -52 C5 -46 5 -40 0 -34 Z" fill="#FFFFFF" />
      <Path d="M0 -34 C5 -40 5 -46 3 -52 C14 -48 26 -52 31 -64 C22 -57 12 -56 3 -59 C1 -52 1 -42 0 -34 Z" fill="#DFE6EA" />
      <Path d="M-64 -14 V46 M-52 -58 C-46 -70 -38 -78 -28 -86" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.42} />
    </>
  );
}

/* ------------------------------ Alpha and Omega ------------------------------ */

function AlphaOmega() {
  return (
    <>
      <Path d="M-44 -70 H54 V70 L49 86 L41 74 L32 87 L23 74 L14 88 L5 75 L-4 88 L-13 74 L-22 87 L-31 74 L-39 86 L-44 72 Z" fill={P.ink} opacity={0.1} />
      <Path d="M0 -93 L-46 -76 M0 -93 L46 -76" stroke={P.brassShade} strokeWidth={2.200} strokeLinecap="round" />
      <Path d="M-49 -75 H49 V66 L44 80 L36 68 L27 81 L18 68 L9 82 L0 69 L-9 82 L-18 68 L-27 81 L-36 68 L-44 80 L-49 66 Z" fill={P.plum} />
      <Path d="M32 -75 H49 V66 L44 80 L36 68 L31 75 C36 20 36 -30 32 -75 Z" fill={P.plumShade} />
      <Path d="M-41 -64 H41 V56 H-41 Z" fill="none" stroke={P.brassLight} strokeWidth={2.400} />
      {/* the first letter and the last */}
      <Path d="M-4.500 -56 H4.500 L21 -12 H27 V-6 H7 V-12 H12.500 L9.500 -21 H-10.500 L-13.500 -12 H-8 V-6 H-27 V-12 H-21 Z M-8.200 -28 H7.200 L-0.500 -49 Z" fill={P.brassLight} fillRule="evenodd" />
      <Path d="M-25 48 V36 H-20 C-19 41 -17 42 -13 42 C-22 37 -27 29 -27 21 C-27 9 -15 1 0 1 C15 1 27 9 27 21 C27 29 22 37 13 42 C17 42 19 41 20 36 H25 V48 H4 V41 C13 37 18 29 18 21 C18 12 11 6.500 0 6.500 C-11 6.500 -18 12 -18 21 C-18 29 -13 37 -4 41 V48 Z" fill={P.brassLight} />
      <Path d="M-44 80 v7 M-27 81 v8 M-9 82 v8 M9 82 v8 M27 81 v8 M44 80 v7" stroke={P.brassLight} strokeWidth={3.400} strokeLinecap="round" />
      <Path d="M-52 -77 H52" stroke={P.walnutShade} strokeWidth={8} strokeLinecap="round" />
      <Path d="M-52 -79 H52" stroke={P.walnutLight} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={-53} cy={-77} r={6} fill={P.brass} />
      <Circle cx={53} cy={-77} r={6} fill={P.brass} />
    </>
  );
}

/* ------------------------------ what is made of prayers ------------------------------ */

/** A web: threads out from the middle, rings that sag a little between them, and the knots where they meet. */
function web(spokes: number, rings: readonly number[], turn = 0) {
  const step = 360 / spokes;
  const dirs = Array.from({ length: spokes }, (_, i) => i * step + turn);
  return {
    rings: rings.map(r => `M${at(dirs[0], r)}${dirs.map(d => `Q${at(d + step / 2, r * 0.82)} ${at(d + step, r)}`).join('')}Z`),
    knots: rings.map(r => dirs.map(d => spot(...way(d, r), 2.4)).join('')),
    threads: (reach: number) => dirs.map(d => `M0 0L${at(d, reach)}`).join(''),
  };
}
const HOOP = web(8, [16, 31], 22.5);
const HOOP_LINES = HOOP.threads(44) + HOOP.rings.join('');
/** A small web in a hoop, with what it has caught: drops of light. */
function PrayerHoop() {
  return (
    <>
      <G transform="translate(0 56)">
        <Path d={HOOP_LINES} stroke="#9DBFAE" strokeWidth={1.800} strokeLinejoin="round" fill="none" />
        <Path d={HOOP.knots[1]} fill={P.brass} />
        <Circle r={4.400} fill={P.gold} />
        <Circle r={46} fill="none" stroke={P.walnutShade} strokeWidth={8} />
        <Path d="M-46 0 A46 46 0 0 1 46 0" stroke={P.walnutLight} strokeWidth={6.500} fill="none" />
        <Path d="M-46 0 A46 46 0 0 0 46 0" stroke={P.walnut} strokeWidth={6.500} fill="none" />
        <Path d="M-26 42 V58 M0 50 V70 M26 42 V54" stroke="#B9A88A" strokeWidth={1.700} strokeLinecap="round" />
        <Path d="M0 88 C-5 82 -5 76 0 70 C5 76 5 82 0 88 Z" fill={P.mint} />
        <Path d="M-26 74 C-30 69 -30 64 -26 59 C-22 64 -22 69 -26 74 Z M26 70 C22 65 22 60 26 55 C30 60 30 65 26 70 Z" fill={P.brassLight} />
      </G>
      <Path d="M-5 9 C-8 3 8 3 5 9" stroke={P.walnutShade} strokeWidth={3} strokeLinecap="round" fill="none" />
    </>
  );
}

const RINGS = [34, 64, 97, 132] as const;
const SIX = [0, 60, 120, 180, 240, 300];
const GREAT = web(12, RINGS);
const GROWN = ([1, 2, 3, 4] as const).map(level => {
  const rings = Math.min(4, level + 1);
  return {
    threads: GREAT.threads([102, 136, 160, 164][level - 1]),
    rings: GREAT.rings.slice(0, rings).join(''),
    knots: GREAT.knots.slice(0, rings).join(''),
    dew: SIX.map(d => spot(...way(d + 30, RINGS[rings - 1]), 4.6)).join(''),
    gold: level === 4 ? SIX.map(d => spot(...way(d, RINGS[2]), 4) + spot(...way(d, 164), 5)).join('') : '',
  };
});
/** The great web on the wall: a ring more for every step of prayers offered, and gold in it for the long faithful. */
function GreatWeb({ web: level = 1 }: { web?: 1 | 2 | 3 | 4 }) {
  const w = GROWN[level - 1];
  return (
    <>
      <Path d={w.threads + w.rings} stroke={P.ink} strokeWidth={2.200} strokeLinejoin="round" fill="none" opacity={0.08} transform="translate(4 5)" />
      <Path d={w.threads} stroke="#8DB9A4" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d={w.rings} stroke="#8DB9A4" strokeWidth={2.300} strokeLinejoin="round" fill="none" />
      <Path d={w.knots} fill="#6FA48B" />
      <Path d={w.dew} fill={level >= 3 ? P.gold : '#CFE6DA'} />
      {w.gold ? <Path d={w.gold} fill={P.gold} /> : null}
      <Circle r={9} fill={P.brass} />
      <Circle r={6} fill={P.brassLight} />
    </>
  );
}

const STRANDS = ([[-108, 132], [-74, 204], [-38, 158], [0, 248], [36, 176], [72, 222], [108, 142]] as const).map(([x, long], i) => ({ x, long, lights: Array.from({ length: 2 + (i % 3) }, (_, k) => long - k * 44) }));
const DROPS = STRANDS.flatMap(s => s.lights.map(y => [s.x, y] as const));
const LIGHTS = {
  threads: STRANDS.map(s => `M${s.x} 4V${s.long}`).join(''),
  around: DROPS.map(([x, y]) => spot(x, y, 11)).join(''),
  drops: DROPS.map(([x, y]) => `M${x} ${y - 9}C${x + 7} ${y - 2} ${x + 7} ${y + 7} ${x} ${y + 7}C${x - 7} ${y + 7} ${x - 7} ${y - 2} ${x} ${y - 9}Z`).join(''),
  hearts: DROPS.map(([x, y]) => spot(x - 1, y + 2, 2.4)).join(''),
};
/** Small lights on threads, as if somebody had hung up the evening: one for every prayer that is on its way. */
function PrayerLights({ lit }: { lit?: boolean }) {
  return (
    <>
      <Path d="M-116 3 H116" stroke={P.walnut} strokeWidth={6} strokeLinecap="round" />
      <Path d="M-116 1.500 H116" stroke={P.walnutLight} strokeWidth={2.600} strokeLinecap="round" />
      <Path d={LIGHTS.threads} stroke="#B9A88A" strokeWidth={1.500} strokeLinecap="round" />
      {lit ? <Path d={LIGHTS.around} fill="#FFD98A" opacity={0.26} /> : null}
      <Path d={LIGHTS.drops} fill={lit ? '#FFD37A' : P.linenShade} />
      <Path d={LIGHTS.hearts} fill={lit ? '#FFF6DC' : P.linen} />
    </>
  );
}

markArt(PrayerRug, StandFront, StandSide, Incense, RoseWindow, StainedGlass, AlphaOmega, PrayerHoop, GreatWeb, PrayerLights);

export const CHURCH_ART: Record<string, PieceArt> = {
  rug: { front: PrayerRug },
  scripture: { front: StandFront, side: StandSide },
  censer: { front: Incense },
  rose: { front: RoseWindow },
  glass: { front: StainedGlass },
  tapestry: { front: AlphaOmega },
  prayerweb: { front: PrayerHoop },
  greatweb: { front: GreatWeb },
  prayerlights: { front: PrayerLights },
};
