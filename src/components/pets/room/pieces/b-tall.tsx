'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The collection, what stands tall: the lamp, the clock, the bookcase, the blanket ladder, the pillar with its ivy, the
// seven-branch candelabra, the birdcage and the easel. What grows is in b-plants.tsx, what you sit on in b-seats.tsx.

import React from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { spot } from '@/games/scenes/brush';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';
import { Flames, IVY, many, RoundFoot } from './b-kit';

/* ------------------------------ the reading lamp ------------------------------ */

function FloorLamp({ lit }: { lit?: boolean }) {
  return (
    <>
      <RoundFoot rx={29} edge={4} light={P.ironLight} face={P.iron} shade={P.ironShade} />
      <Path d="M-3 -14 V-176 H3 V-14 Q0 -12 -3 -14 Z" fill={P.iron} />
      <Path d="M0.800 -13 V-176 H3 V-14 Q2 -13.200 0.800 -13 Z" fill={P.ironShade} />
      <Path d="M-5.500 -18 C-5.500 -23 5.500 -23 5.500 -18 C5.500 -13.500 -5.500 -13.500 -5.500 -18 Z M-4.500 -98 H4.500 V-91 H-4.500 Z" fill={P.ironLight} />
      {/* the little chain everybody pulls once too often */}
      <Path d="M25 -170 V-139" stroke={P.brass} strokeWidth={1.900} strokeDasharray="0.100 3.600" strokeLinecap="round" />
      <Path d="M25 -139 C28.500 -135 28.500 -129.500 25 -129.500 C21.500 -129.500 21.500 -135 25 -139 Z" fill={P.brassLight} />
      {/* the shade: you look down into it */}
      <Ellipse cx={0} cy={-238} rx={26} ry={7} fill={lit ? '#FFF0C4' : P.linenShade} />
      <Path d="M-26 -238 A26 7 0 0 0 26 -238 L45 -174 C40 -160 -40 -160 -45 -174 Z" fill={lit ? '#FFE3A0' : P.linen} />
      <Path d="M13 -232 C18 -233 24 -235 26 -238 L45 -174 C43.2 -169.1 32.3 -165.9 18.6 -164.4 C23 -187 20.5 -210 13 -232 Z" fill={lit ? '#F7CD82' : P.linenShade} />
      <Path d="M-17 -230 L-29 -169 M-6 -229 L-9.500 -165 M5 -229 L9 -165" stroke={lit ? '#F3C876' : P.linenShade} strokeWidth={1.700} strokeLinecap="round" opacity={0.7} />
      <Path d="M-45 -174 C-40 -160 40 -160 45 -174 L43.700 -178.500 C38 -165.500 -38 -165.500 -43.700 -178.500 Z M-26 -238 A26 7 0 0 0 26 -238 L27 -234.500 A27 7.400 0 0 1 -27 -234.500 Z" fill={P.sage} />
    </>
  );
}

/* ------------------------------ the grandfather clock ------------------------------ */

const CHERRY = { top: '#CB946F', face: '#A56C4A', shade: '#8A5638' };
const HOURS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * 2 * Math.PI;
  const at = (r: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r - 205).toFixed(1)}`;
  return `M${at(i % 3 ? 19.5 : 17.5)}L${at(21.5)}`;
}).join('');
function ClockFront() {
  return (
    <>
      {/* the top, and the hood with the face in it */}
      <Path d="M-39 -270 H39 Q41.500 -270 42 -268 L46 -246 H-46 L-42 -268 Q-41.500 -270 -39 -270 Z" fill={CHERRY.top} />
      <Path d="M-46 -248 H46 V-241 Q46 -237 42 -237 H-42 Q-46 -237 -46 -241 Z" fill={CHERRY.face} />
      <Path d="M28 -248 H46 V-241 Q46 -237 42 -237 H22 C27 -240 29 -244 28 -248 Z" fill={CHERRY.shade} />
      <Path d="M-41 -238 H41 V-172 H-41 Z" fill={CHERRY.face} />
      <Path d="M31 -238 H41 V-172 H24 C32 -190 34 -216 31 -238 Z M-41 -238 H31 V-233 Q0 -229 -41 -233 Z" fill={CHERRY.shade} />
      <Circle cx={0} cy={-205} r={29} fill={P.brassShade} />
      <Circle cx={-0.800} cy={-206} r={28.500} fill={P.brass} />
      <Circle cx={0} cy={-205} r={24.500} fill={P.linenLight} />
      <Path d="M10 -227.400 A24.500 24.500 0 0 1 -6 -181.200 C8 -184 16 -194 16 -206 C16 -214 14 -221 10 -227.400 Z" fill={P.linen} />
      <Path d={HOURS} stroke={P.walnut} strokeWidth={2} strokeLinecap="round" />
      {/* ten past ten, as in every shop window */}
      <Path d="M0 -205 L-9.500 -212" stroke={P.ink} strokeWidth={3.200} strokeLinecap="round" />
      <Path d="M0 -205 L14.500 -213.500" stroke={P.ink} strokeWidth={2.200} strokeLinecap="round" />
      <Circle cx={0} cy={-205} r={2.600} fill={P.brass} />
      {/* the long body, with the pendulum behind its glass */}
      <Path d="M-45 -175 H45 V-168 Q45 -165 42 -165 H-42 Q-45 -165 -45 -168 Z" fill={CHERRY.top} />
      <Path d="M-34 -165 H34 V-36 H-34 Z" fill={CHERRY.face} />
      <Path d="M25 -165 H34 V-36 H16 C26 -70 28 -126 25 -165 Z M-34 -165 H34 V-160 Q0 -156 -34 -160 Z" fill={CHERRY.shade} />
      <Path d="M-21 -148 C-21 -158 21 -158 21 -148 V-56 Q21 -52 17 -52 H-17 Q-21 -52 -21 -56 Z" fill={P.hole} />
      <Path d="M-12 -153 V-112 M12 -153 V-102" stroke={P.brassShade} strokeWidth={1.300} />
      <Path d="M-15.500 -112 H-8.500 V-92 Q-12 -90 -15.500 -92 Z M8.500 -102 H15.500 V-82 Q12 -80 8.500 -82 Z" fill={P.brass} />
      <Path d="M0 -154 V-78" stroke={P.brassLight} strokeWidth={2.200} />
      <Circle cx={0} cy={-72} r={10} fill={P.brassShade} />
      <Circle cx={-0.800} cy={-72.800} r={9.400} fill={P.brass} />
      <Path d="M-6.500 -75 C-5.500 -78 -3 -79.500 -0.500 -79.300" stroke={P.brassLight} strokeWidth={2.200} strokeLinecap="round" fill="none" />
      <Path d="M-16 -132 L-5 -147 M-16 -120 L-2 -139" stroke={P.pane} strokeWidth={2.600} strokeLinecap="round" opacity={0.28} />
      {/* the foot of it, and who lives there */}
      <Path d="M-45 -42 H45 V-3 Q45 0 42 0 H33 Q30 0 30 -3 V-5 H-30 V-3 Q-30 0 -33 0 H-42 Q-45 0 -45 -3 Z" fill={CHERRY.face} />
      <Path d="M32 -42 H45 V-3 Q45 0 42 0 H36 C40 -14 39 -30 32 -42 Z" fill={CHERRY.shade} />
      <Path d="M-45 -46 H45 V-40 H-45 Z" fill={CHERRY.top} />
      <Path d="M-27 -33 H8 V-12 H-27 Z" fill="none" stroke={CHERRY.shade} strokeWidth={1.800} />
      <Path d="M15 -5 V-14 C15 -23 30 -23 30 -14 V-5 Z" fill={P.hole} />
      <Path d="M17 -5 C16.500 -12 20 -15 23 -15 C26.500 -15 28.500 -11 28 -5 Z" fill="#A39182" />
      <Circle cx={18.800} cy={-14.200} r={2.500} fill="#A39182" />
      <Circle cx={26.800} cy={-14.200} r={2.500} fill="#A39182" />
      <Circle cx={18.800} cy={-14.200} r={1.300} fill="#EDBCAB" />
      <Circle cx={26.800} cy={-14.200} r={1.300} fill="#EDBCAB" />
      <Path d={spot(20.600, -10.400, 1) + spot(25, -10.400, 1)} fill={P.ink} />
      <Circle cx={22.800} cy={-8} r={1} fill={P.coral} />
    </>
  );
}
function ClockSide() {
  return (
    <>
      <Path d="M-24 -284 H24 Q26.500 -284 27 -282 L30 -246 H-30 L-27 -282 Q-26.500 -284 -24 -284 Z" fill={CHERRY.top} />
      <Path d="M-30 -248 H30 V-241 Q30 -237 26 -237 H-26 Q-30 -237 -30 -241 Z" fill={CHERRY.face} />
      <Path d="M-26 -238 H26 V-172 H-26 Z M-21 -166 H21 V-36 H-21 Z" fill={CHERRY.face} />
      <Path d="M-26 -238 H26 V-233 Q0 -229 -26 -233 Z M-21 -166 H21 V-160 Q0 -157 -21 -160 Z M16 -248 H30 V-241 Q30 -237 26 -237 V-172 H17 C21 -200 21 -226 16 -248 Z M14 -166 H21 V-36 H9 C15 -76 16 -126 14 -166 Z" fill={CHERRY.shade} />
      <Path d="M-29 -175 H29 V-168 Q29 -165 26 -165 H-26 Q-29 -165 -29 -168 Z" fill={CHERRY.top} />
      <Path d="M-17 -226 H9 V-184 H-17 Z M-13 -146 H6 V-58 H-13 Z" fill="none" stroke={CHERRY.shade} strokeWidth={1.800} />
      <Path d="M-29 -42 H29 V-3 Q29 0 26 0 H20 Q17 0 17 -3 V-5 H-17 V-3 Q-17 0 -20 0 H-26 Q-29 0 -29 -3 Z" fill={CHERRY.face} />
      <Path d="M18 -42 H29 V-3 Q29 0 26 0 H22 C26 -14 25 -30 18 -42 Z" fill={CHERRY.shade} />
      <Path d="M-29 -46 H29 V-40 H-29 Z" fill={CHERRY.top} />
    </>
  );
}

/* ------------------------------ the bookcase ------------------------------ */

type Book = readonly [width: number, height: number, color: string, band?: string];
/** Books side by side from `x`, standing on `y`. Their shade sides are one shape, and so are their bands. */
function Books({ x, y, list }: { x: number; y: number; list: readonly Book[] }) {
  const places = list.map((_, i) => list.slice(0, i).reduce((sum, [w]) => sum + w + 1, x));
  return (
    <>
      {list.map(([w, h, color], i) => <Rect key={i} x={places[i]} y={y - h} width={w} height={h} rx={1.800} fill={color} />)}
      <Path d={list.map(([w, h], i) => `M${places[i] + w - 3} ${y - h + 0.300}H${places[i] + w - 1}V${y}H${places[i] + w - 3}Z`).join('')} fill={P.ink} opacity={0.15} />
      <Path d={list.map(([w, h, , band], i) => (band ? `M${places[i]} ${y - h + 7.500}H${places[i] + w}M${places[i]} ${y - 9}H${places[i] + w}` : '')).join('')} stroke={P.brassLight} strokeWidth={2} />
    </>
  );
}
const SHELF_1: readonly Book[] = [[12, 44, P.redCloth, 'y'], [10, 39, P.linenShade], [13, 46, P.blue, 'y'], [9, 41, P.sage], [11, 44, P.plumLight, 'y'], [10, 38, P.rose]];
const SHELF_2: readonly Book[] = [[13, 46, P.sageShade, 'y'], [11, 42, P.clay], [12, 45, P.linenShade, 'y'], [10, 40, P.blueShade]];
const SHELF_3: readonly Book[] = [[12, 45, P.plum, 'y'], [14, 48, P.redShade, 'y'], [10, 41, P.sage]];
const CaseTop = () => (
  <>
    <Path d="M-69 -260 H69 Q72 -260 72.500 -258 L79 -237 Q79 -233 75 -233 H-75 Q-79 -233 -79 -237 L-72.500 -258 Q-72 -260 -69 -260 Z" fill={P.walnutLight} />
    <Path d="M-52 -252 H-16 M10 -249 H50 M-64 -243 H-34 M24 -241 H60" stroke={P.walnut} strokeWidth={1.500} strokeLinecap="round" opacity={0.5} />
    <Path d="M-79 -236 H79 V-226 H-79 Z" fill={P.walnut} />
  </>
);
function CaseFront() {
  return (
    <>
      <CaseTop />
      <Path d="M-75 -227 H75 V-4 Q75 0 71 0 H59 Q55 0 55 -4 V-8 H-55 V-4 Q-55 0 -59 0 H-71 Q-75 0 -75 -4 Z" fill={P.walnut} />
      <Path d="M58 -236 H79 V-226 H75 V-4 Q75 0 71 0 H64 C70 -70 70 -170 58 -236 Z" fill={P.walnutShade} />
      <Path d="M-64 -214 Q-64 -218 -60 -218 H60 Q64 -218 64 -214 V-158 H-64 Z M-64 -150 H64 V-92 H-64 Z M-64 -84 H64 V-26 Q64 -22 60 -22 H-60 Q-64 -22 -64 -26 Z" fill={P.hole} />
      <Path d="M-64 -158 H64 V-155 H-64 Z M-64 -92 H64 V-89 H-64 Z M-64 -22 H64 V-19 H-64 Z" fill={P.walnutLight} />
      <Books x={-60} y={-158} list={SHELF_1} />
      {/* a lamb, for company */}
      <Path d="M27 -158 V-166 M33 -158 V-166 M42 -158 V-166 M47 -158 V-166" stroke={P.hoof} strokeWidth={2.600} strokeLinecap="round" />
      <Path d={spot(30, -174, 8, 8) + spot(38, -178, 9, 8) + spot(46, -174, 8, 8) + spot(38, -170, 12, 7)} fill={P.cream} />
      <Path d="M21 -184 C26 -187 31 -184 31 -178 C31 -172 27 -169.500 23.500 -170.500 C20 -172 18 -181 21 -184 Z" fill="#F1E2CC" />
      <Path d="M29 -183 C33 -185 36 -182 35 -178.500 C32 -178 30 -180 29 -183 Z" fill="#E9D3BA" />
      <Path d={spot(24, -178.500, 1.200)} fill={P.ink} />
      {/* rolled scrolls, one on two */}
      <Path d="M-60 -103 H-22 V-92 H-60 Z M-57 -114 H-19 V-103 H-57 Z" fill={P.linen} />
      <Path d="M-60 -95.500 H-22 V-92 H-60 Z M-57 -106.500 H-19 V-103 H-57 Z" fill={P.linenShade} />
      <Path d={spot(-22, -97.500, 3, 5.500) + spot(-19, -108.500, 3, 5.500)} fill={P.boardLight} />
      <Path d="M-42 -103 V-92 M-39 -114 V-103" stroke={P.redCloth} strokeWidth={3.400} />
      <Books x={-10} y={-92} list={SHELF_2} />
      <G transform="translate(49 -92) rotate(-14)"><Books x={-5} y={0} list={[[10, 43, P.brass]]} /></G>
      <Books x={-60} y={-22} list={SHELF_3} />
      {/* a round box, and an apple for later */}
      <Path d="M-12 -52 H30 V-28 C30 -22 -12 -22 -12 -28 Z" fill={P.rose} />
      <Path d="M18 -52 H30 V-28 C30 -25 22 -23.500 13 -23.500 C18 -30 20 -42 18 -52 Z" fill={P.roseShade} />
      <Path d="M-14 -59 H32 V-51 C32 -46 -14 -46 -14 -51 Z" fill={P.roseLight} />
      <Ellipse cx={9} cy={-59} rx={23} ry={5} fill={P.linen} />
      <Path d="M47 -37 C41 -41 36 -37 36.500 -31 C37 -25 42 -21 47 -22.500 C52 -21 57 -25 57.500 -31 C58 -37 53 -41 47 -37 Z" fill={P.redCloth} />
      <Path d="M52 -38.600 C56 -38 57.800 -35 57.500 -31 C57 -25 52 -21 47 -22.500 C53 -26 55 -32 52 -38.600 Z" fill={P.redShade} />
      <Path d="M47 -36 C46.500 -39 47.500 -41 49 -42.500" stroke={P.trunkShade} strokeWidth={1.800} strokeLinecap="round" fill="none" />
    </>
  );
}
function CaseSide() {
  return (
    <>
      <Path d="M-23 -300 H23 Q26 -300 26.500 -297 L31 -238 Q31 -233 27 -233 H-27 Q-31 -233 -31 -238 L-26.500 -297 Q-26 -300 -23 -300 Z" fill={P.walnutLight} />
      <Path d="M-13 -288 C-14 -274 -15 -262 -16 -250 M6 -292 V-264 M16 -276 C17 -266 18 -256 18.500 -246" stroke={P.walnut} strokeWidth={1.500} strokeLinecap="round" opacity={0.5} fill="none" />
      <Path d="M-31 -236 H31 V-226 H-31 Z M-28 -228 H28 V-4 Q28 0 24 0 H17 Q13 0 13 -4 V-8 H-13 V-4 Q-13 0 -17 0 H-24 Q-28 0 -28 -4 Z" fill={P.walnut} />
      <Path d="M15 -236 H31 V-226 H28 V-4 Q28 0 24 0 H19 C23 -80 23 -180 15 -236 Z" fill={P.walnutShade} />
      <Path d="M-16 -206 C-17 -160 -15 -120 -17 -70 M-3 -212 C-1 -170 -3 -140 -2 -110 M-6 -84 C-5 -66 -7 -50 -6 -32" stroke={P.walnutShade} strokeWidth={1.700} strokeLinecap="round" fill="none" />
    </>
  );
}
function CaseBack() {
  return (
    <>
      <CaseTop />
      <Path d="M-75 -227 H75 V-4 Q75 0 71 0 H59 Q55 0 55 -4 V-8 H-55 V-4 Q-55 0 -59 0 H-71 Q-75 0 -75 -4 Z" fill={P.walnut} />
      <Path d="M-63 -216 H63 V-16 H-63 Z" fill={P.walnutShade} />
      <Path d="M-32 -214 V-18 M0 -214 V-18 M32 -214 V-18" stroke={P.walnutLine} strokeWidth={1.800} opacity={0.6} />
      <Path d="M58 -236 H79 V-226 H75 V-4 Q75 0 71 0 H66 C71 -70 71 -170 58 -236 Z" fill={P.walnutShade} />
    </>
  );
}

/* ------------------------------ the blanket ladder ------------------------------ */

const FRINGE = (x0: number, x1: number, y: number) => Array.from({ length: Math.round((x1 - x0) / 5) + 1 }, (_, i) => `M${(x0 + i * 5).toFixed(1)} ${y}v6`).join('');
function Ladder() {
  return (
    <>
      <Path d="M-46 -38 H46 V-30 H-46 Z M-43 -86 H43 V-78 H-43 Z M-41 -134 H41 V-126 H-41 Z M-38 -182 H38 V-174 H-38 Z" fill={P.woodShade} />
      <Path d="M-46 -38 H46 V-34.500 H-46 Z M-43 -86 H43 V-82.500 H-43 Z M-41 -134 H41 V-130.500 H-41 Z M-38 -182 H38 V-178.500 H-38 Z" fill={P.woodLight} />
      <Path d="M-53 -3 L-41 -232 Q-40.500 -236 -36.500 -236 Q-32.500 -236 -32.700 -232 L-43 -3 Q-43 0 -46 0 H-50 Q-53 0 -53 -3 Z M53 -3 L41 -232 Q40.500 -236 36.500 -236 Q32.500 -236 32.700 -232 L43 -3 Q43 0 46 0 H50 Q53 0 53 -3 Z" fill={P.wood} />
      <Path d="M53 -3 L41 -232 Q40.500 -236 36.500 -236 L47 0 H50 Q53 0 53 -3 Z M-36.500 -236 Q-32.500 -236 -32.700 -232 L-43 -3 Q-43 0 -46 0 H-46.500 Z" fill={P.woodShade} />
      {/* a striped one, folded over the top */}
      <Path d="M-30 -183 C-30 -189 30 -189 30 -183 L33 -116 C14 -111 -14 -111 -33 -116 Z" fill={P.linen} />
      <Path d="M-31 -166 C-12 -161.500 12 -161.500 31 -166 V-157 C12 -152.500 -12 -152.500 -31.300 -157 Z M-32 -142 C-12 -137.500 12 -137.500 32 -142 L32.300 -133 C12 -128.500 -12 -128.500 -32.500 -133 Z" fill={P.redCloth} />
      <Path d="M-31 -153 C-12 -148.500 12 -148.500 31.500 -153 M-32.500 -128.500 C-12 -124 12 -124 32.500 -128.500" stroke={P.blue} strokeWidth={2.400} fill="none" />
      <Path d="M15 -186.800 C24 -186 30 -185 30 -183 L33 -116 C27 -114.300 20 -113.300 13 -112.700 C18 -136 18 -164 15 -186.800 Z" fill={P.ink} opacity={0.09} />
      <Path d={FRINGE(-31, 31, -115)} stroke={P.linen} strokeWidth={2} strokeLinecap="round" />
      {/* a knitted one, further down */}
      <Path d="M-37 -87 C-37 -93 29 -93 29 -87 L31 -40 C12 -35 -20 -35 -39 -40 Z" fill={P.blue} />
      <Path d="M15 -91 C24 -90.300 29 -89 29 -87 L31 -40 C26 -38.700 20 -37.700 14 -37 C19 -54 18 -74 15 -91 Z" fill={P.blueShade} />
      <Path d="M-31 -82 L-27 -78 L-23 -82 L-19 -78 L-15 -82 L-11 -78 L-7 -82 L-3 -78 L1 -82 L5 -78 L9 -82 M-32 -68 L-28 -64 L-24 -68 L-20 -64 L-16 -68 L-12 -64 L-8 -68 L-4 -64 L0 -68 L4 -64 L8 -68 M-33 -54 L-29 -50 L-25 -54 L-21 -50 L-17 -54 L-13 -50 L-9 -54 L-5 -50 L-1 -54 L3 -50 L7 -54" stroke={P.blueLight} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M-38.500 -44 C-20 -39 12 -39 30.800 -44 L31 -40 C12 -35 -20 -35 -39 -40 Z" fill={P.blueLight} />
    </>
  );
}

/* ------------------------------ the pillar ------------------------------ */

function Pillar() {
  return (
    <>
      {/* its foot */}
      <Path d="M-42 -30 H42 L46 -16 H-46 Z" fill="#E4DCCD" />
      <Path d="M-46 -17 H46 V-3 Q46 0 43 0 H-43 Q-46 0 -46 -3 Z" fill={P.stone} />
      <Path d="M30 -17 H46 V-3 Q46 0 43 0 H22 C29 -5 32 -11 30 -17 Z" fill={P.stoneShade} />
      <Path d="M-37 -28 C-37 -34 37 -34 37 -28 C37 -18 -37 -18 -37 -28 Z" fill={P.stone} />
      <Path d="M17 -32 C29 -31.300 37 -30 37 -28 C37 -23 25 -20.600 10 -20.300 C18 -23 20 -28 17 -32 Z" fill={P.stoneShade} />
      {/* the shaft */}
      <Path d="M-29 -190 H29 L32 -29 C20 -24 -20 -24 -32 -29 Z" fill={P.stone} />
      <Path d="M12 -190 H29 L32 -29 C27 -27 19 -25.700 10 -25.300 C18 -70 18 -140 12 -190 Z" fill={P.stoneShade} />
      <Path d="M-20 -184 L-22 -34 M-9 -184 L-9.500 -31 M3 -184 L3 -31" stroke={P.stoneShade} strokeWidth={2.600} strokeLinecap="round" opacity={0.85} />
      <Path d="M21 -184 L23 -33" stroke="#9F957F" strokeWidth={2.600} strokeLinecap="round" opacity={0.7} />
      {/* its head, and the flat stone on it */}
      <Path d="M-29 -190 H29 C30 -196 35 -199 41 -200 H-41 C-35 -199 -30 -196 -29 -190 Z" fill="#E4DCCD" />
      <Path d="M12 -190 H29 C30 -196 35 -199 41 -200 H16 C17 -196 15 -193 12 -190 Z M-31 -192 H31 V-187 C20 -183 -20 -183 -31 -187 Z" fill={P.stoneShade} />
      <Path d="M-46 -213 H46 V-203 Q46 -199.500 42.500 -199.500 H-37 L-41 -203 L-46 -202 Z" fill={P.stone} />
      <Path d="M30 -213 H46 V-203 Q46 -199.500 42.500 -199.500 H24 C30 -203 32 -208 30 -213 Z" fill={P.stoneShade} />
      <Path d="M-40 -240 H40 Q42.500 -240 43 -238 L46 -212 Q46 -210 44 -210 H-44 Q-46 -210 -46 -212 L-43 -238 Q-42.500 -240 -40 -240 Z" fill="#E9E2D4" />
      <Path d="M-26 -230 C-16 -233 -8 -229 2 -231 M14 -219 C22 -222 28 -218 34 -220" stroke={P.stoneShade} strokeWidth={1.700} strokeLinecap="round" fill="none" opacity={0.8} />
      {/* the ivy goes round it once and a half */}
      <Path d="M-38 -4 C-34 -18 -38 -28 -28 -42 C-12 -62 18 -60 31 -82" stroke={P.trunk} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M-31 -112 C-18 -130 10 -128 29 -152 M-28 -168 C-20 -178 -12 -184 -6 -198" stroke={P.trunk} strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <Path d={many(IVY, [[-37, -10, -60, 0.85], [-30, -32, 70, 0.95], [-18, -50, -24, 1.05], [2, -60, 150, 0.8], [14, -64, -10, 1], [30, -78, 40, 0.95], [-30, -114, -60, 0.95], [-4, -130, 170, 0.8], [6, -134, -6, 0.95], [27, -148, 50, 0.85], [-25, -172, -50, 0.75], [-8, -194, 24, 0.7]])} fill={P.leafShade} />
      <Path d={many(IVY, [[-36, -20, -100, 0.75], [-24, -44, -70, 0.85], [-8, -56, 20, 0.85], [22, -70, -40, 0.8], [-20, -124, -20, 0.95], [17, -142, -30, 0.8], [-16, -182, 50, 0.7], [-5, -200, -30, 0.6]])} fill={P.leaf} />
    </>
  );
}

/* ------------------------------ the seven branches ------------------------------ */

const ARMS = [68, 45, 22.5];
const CUPS = [-68, -45, -22.5, 0, 22.5, 45, 68];
const CUP_Y = -186;
const arm = (r: number, from: number, to: number) => {
  const at = (a: number, k = 1) => `${(Math.cos(a) * r * k).toFixed(1)} ${(CUP_Y + Math.sin(a) * r * 0.98 * k).toFixed(1)}`;
  return `M${at(from)}A${r} ${(r * 0.98).toFixed(1)} 0 0 0 ${at(to)}`;
};
function Candelabra({ lit }: { lit?: boolean }) {
  return (
    <>
      <RoundFoot rx={33} edge={5} light={P.brassLight} face={P.brass} shade={P.brassShade} />
      <Path d="M-19 -18 C-12 -20 -7 -26 -5 -38 H5 C7 -26 12 -20 19 -18 C14 -12 -14 -12 -19 -18 Z" fill={P.brass} />
      <Path d="M2 -38 H5 C7 -26 12 -20 19 -18 C15.500 -14 6 -13 -2 -13.400 C4 -20 3 -30 2 -38 Z" fill={P.brassShade} />
      <Path d={ARMS.map(r => arm(r, Math.PI, 0)).join('')} stroke={P.brass} strokeWidth={6.500} strokeLinecap="round" fill="none" />
      <Path d={ARMS.map(r => arm(r, Math.PI * 0.42, 0)).join('')} stroke={P.brassShade} strokeWidth={6.500} strokeLinecap="round" fill="none" />
      <Path d={ARMS.map(r => arm(r - 1.700, Math.PI * 0.98, Math.PI * 0.62)).join('')} stroke={P.brassLight} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M-3.600 -36 V-188 H3.600 V-36 Z" fill={P.brass} />
      <Path d="M1 -36 V-188 H3.600 V-36 Z" fill={P.brassShade} />
      {/* a knob and a flower under each pair, as it was told */}
      <Path d={[-46, -113, -138, -161].map(y => spot(0, y, 7.500, 5.500)).join('')} fill={P.brass} />
      <Path d={[-46, -113, -138, -161].map(y => `M1 ${y - 5.400}C10 ${y - 4} 10 ${y + 4} 1 ${y + 5.400}C5 ${y + 2} 5 ${y - 2} 1 ${y - 5.400}Z`).join('')} fill={P.brassShade} />
      <Path d={[-46, -113, -138, -161].map(y => `M-4 ${y - 2}Q-2.500 ${y - 3.600} -0.500 ${y - 3.400}`).join('')} stroke={P.brassLight} strokeWidth={1.800} strokeLinecap="round" fill="none" />
      <Path d={CUPS.map(x => `M${x - 3.400} ${CUP_Y - 11}V${CUP_Y - 2}H${x + 3.400}V${CUP_Y - 11}Z`).join('')} fill={P.wax} />
      <Path d={CUPS.map(x => `M${x} ${CUP_Y - 10}V${CUP_Y - 14}`).join('')} stroke={P.iron} strokeWidth={1.500} strokeLinecap="round" />
      <Path d={CUPS.map(x => `M${x - 8} ${CUP_Y - 4}H${x + 8}C${x + 8} ${CUP_Y + 3} ${x + 4} ${CUP_Y + 6} ${x} ${CUP_Y + 6}C${x - 4} ${CUP_Y + 6} ${x - 8} ${CUP_Y + 3} ${x - 8} ${CUP_Y - 4}Z`).join('')} fill={P.brassLight} />
      <Path d={CUPS.map(x => `M${x + 2.500} ${CUP_Y - 4}H${x + 8}C${x + 8} ${CUP_Y + 3} ${x + 4} ${CUP_Y + 6} ${x} ${CUP_Y + 6}C${x + 3} ${CUP_Y + 3} ${x + 3.500} ${CUP_Y} ${x + 2.500} ${CUP_Y - 4}Z`).join('')} fill={P.brass} />
      {lit ? <Flames at={CUPS} y={CUP_Y - 13} s={0.9} /> : null}
    </>
  );
}

/* ------------------------------ the songbird's cage ------------------------------ */

/** The wires, from the floor of the cage up and over to the top. `k`: how far round each stands. */
const wires = (list: readonly number[], foot: number) => list.map(k => `M${(k * 45).toFixed(1)} ${(-118 + foot * Math.sqrt(1 - k * k)).toFixed(1)}V-176C${(k * 45).toFixed(1)} ${(-206 - 6 * (1 - Math.abs(k))).toFixed(1)} ${(k * 26).toFixed(1)} -226 0 -229`).join('');
function BirdCage() {
  return (
    <>
      <RoundFoot rx={36} edge={4} light={P.brassLight} face={P.brass} shade={P.brassShade} />
      <Path d="M-15 -17 C-9 -19 -5 -25 -4 -34 H4 C5 -25 9 -19 15 -17 C11 -12 -11 -12 -15 -17 Z" fill={P.brass} />
      <Path d="M-3.200 -32 V-112 H3.200 V-32 Z" fill={P.brass} />
      <Path d="M0.800 -32 V-112 H3.200 V-32 C5 -25 9 -19 15 -17 C12 -13.500 5 -12.800 -1 -13.200 C3 -19 1.500 -26 0.800 -32 Z" fill={P.brassShade} />
      {/* the floor of it */}
      <Path d="M-47 -118 V-112 C-47 -94 47 -94 47 -112 V-118 Z" fill={P.brass} />
      <Path d="M22 -100.500 C36 -103 47 -107 47 -112 V-118 H28 C29 -111 27 -105 22 -100.500 Z" fill={P.brassShade} />
      <Ellipse cx={0} cy={-118} rx={47} ry={15} fill={P.brassLight} />
      <Ellipse cx={0} cy={-118} rx={41} ry={12} fill={P.boardShade} />
      <Path d={wires([-0.800, -0.400, 0, 0.400, 0.800], -13)} stroke={P.brassShade} strokeWidth={1.600} fill="none" opacity={0.7} />
      {/* a swing, and who sits on it */}
      <Path d="M-17 -219 L-17 -152 M19 -218 L19 -152" stroke={P.brassShade} strokeWidth={1.300} opacity={0.8} />
      <Path d="M-23 -151 H25" stroke={P.wood} strokeWidth={4} strokeLinecap="round" />
      <Path d="M17 -158 L33 -147 L29 -143.500 L12 -153 Z" fill="#D99F3E" />
      <Path d="M-9 -176 C-9 -184 -1 -187 4 -183 C9 -180 9 -175 13 -170 C19 -163 17 -154 8 -153 C-3 -152 -11 -158 -11 -167 C-11 -170 -9 -173 -9 -176 Z" fill={P.gold} />
      <Path d="M0 -170 C8 -172 17 -165 17 -158.500 C13 -153 4 -155 1 -160 C-1 -163 -1.500 -167 0 -170 Z" fill="#DDA742" />
      <Path d="M-9 -178.500 L-16 -175.500 L-9.500 -173.500 Z" fill={P.beak} />
      <Circle cx={-3.500} cy={-178.500} r={1.700} fill={P.ink} />
      <Path d="M0 -153 V-149.500 M5 -153 V-149.500" stroke={P.beak} strokeWidth={1.700} strokeLinecap="round" />
      {/* the front of the cage. The door is open: it stays because it likes it here */}
      <Path d={wires([-1, 0.34, 0.6, 0.82, 1], 14)} stroke={P.brass} strokeWidth={2.300} strokeLinecap="round" fill="none" />
      <Path d="M-45 -176 C-30 -170 30 -170 45 -176 M0 -229 C-10 -227 -17 -219 -21 -204 V-106" stroke={P.brass} strokeWidth={2.300} strokeLinecap="round" fill="none" />
      <Path d="M-22 -170 L-55 -160 V-104 L-22 -106 Z" fill={P.brassLight} opacity={0.2} />
      <Path d="M-22 -170 L-55 -160 V-104 L-22 -106 Z M-33 -166.500 V-105.500 M-44 -163 V-105 M-22 -138 L-55 -132" fill="none" stroke={P.brassLight} strokeWidth={2.300} strokeLinejoin="round" strokeLinecap="round" />
      <Path d="M-4 -229 C-4 -233 4 -233 4 -229 Z" fill={P.brass} />
      <Circle cx={0} cy={-237.500} r={5} fill="none" stroke={P.brass} strokeWidth={2.600} />
    </>
  );
}

/* ------------------------------ the easel ------------------------------ */

function Easel() {
  return (
    <>
      <Path d="M-4 -196 H4 L3.500 -36 Q3.500 -33 0.500 -33 H-0.500 Q-3.500 -33 -3.500 -36 Z" fill={P.woodLine} />
      <Path d="M-13 -206 Q-12 -211 -8 -210.500 Q-4 -210 -5 -205 L-43 -3 Q-43.500 0 -46.500 0 H-50 Q-53 0 -52.500 -3 Z M13 -206 Q12 -211 8 -210.500 Q4 -210 5 -205 L43 -3 Q43.500 0 46.500 0 H50 Q53 0 52.500 -3 Z" fill={P.wood} />
      <Path d="M13 -206 Q12 -211 8 -210.500 L48 0 H50 Q53 0 52.500 -3 Z M-5 -205 L-43 -3 Q-43.500 0 -46.500 0 L-47 0 L-7 -210 Q-4.300 -209 -5 -205 Z" fill={P.woodShade} />
      <Path d="M-37 -50 H37 V-43 H-37 Z" fill={P.woodShade} />
      {/* the canvas */}
      <Path d="M-53 -182 Q-53 -184 -51 -184 H51 Q53 -184 53 -182 V-88 H-53 Z" fill={P.linenShade} />
      <Path d="M-53 -182 Q-53 -184 -51 -184 H48 V-88 H-53 Z" fill={P.linenLight} />
      <Path d="M-47 -178 H42 V-141 C28 -146 10 -142 -4 -138 C-20 -134 -34 -136 -47 -140 Z" fill="#CBE3E8" />
      <Circle cx={-26} cy={-162} r={8.500} fill={P.light} />
      <Path d="M-47 -142 C-34 -152 -18 -150 -4 -140 C4 -134 10 -130 16 -129 V-94 H-47 Z" fill={P.leafLight} />
      <Path d="M-47 -122 C-30 -130 -10 -126 4 -112 C8 -108 10 -102 11 -94 H-47 Z" fill={P.leaf} />
      <Path d={spot(-24, -116, 5, 3.600) + spot(-28.500, -118, 2.400) + spot(-10, -106, 4.400, 3.200) + spot(-14, -108, 2.100)} fill={P.cream} />
      {/* not finished: the other half is still pencil */}
      <Path d="M16 -129 C24 -134 34 -136 42 -134 M11 -106 C20 -114 32 -116 42 -113 M26 -134 V-145 M26 -145 C19 -146 19 -156 26 -157 C33 -156 33 -146 26 -145 Z" stroke={P.stoneShade} strokeWidth={1.500} strokeLinecap="round" fill="none" />
      <Path d="M-12 -190 H12 V-182 H-12 Z" fill={P.wood} />
      <Path d="M4 -190 H12 V-182 H2 Z" fill={P.woodShade} />
      {/* the ledge, with a brush laid down for a moment */}
      <Path d="M-57 -93 H57 L60 -84 H-60 Z" fill={P.woodLight} />
      <Path d="M-60 -85 H60 V-79 Q60 -76 57 -76 H-57 Q-60 -76 -60 -79 Z" fill={P.wood} />
      <Path d="M42 -85 H60 V-79 Q60 -76 57 -76 H34 C40 -78 43 -81 42 -85 Z" fill={P.woodShade} />
      <Path d="M4 -88.500 H32" stroke={P.redCloth} strokeWidth={2.600} strokeLinecap="round" />
      <Path d="M32 -88.500 H37" stroke={P.silver} strokeWidth={3.400} />
      <Path d="M37 -90.300 C41 -91 45 -89.500 47 -88 C44 -86.500 40 -86 37 -86.700 Z" fill={P.blue} />
    </>
  );
}

markArt(FloorLamp, ClockFront, ClockSide, Books, CaseTop, CaseFront, CaseSide, CaseBack, Ladder, Pillar, Candelabra, BirdCage, Easel);

export const TALL: Record<string, PieceArt> = {
  floorlamp: { front: FloorLamp },
  clock: { front: ClockFront, side: ClockSide },
  bookcase: { front: CaseFront, side: CaseSide, back: CaseBack },
  ladder: { front: Ladder },
  pillar: { front: Pillar },
  candelabra: { front: Candelabra },
  birdcage: { front: BirdCage },
  easel: { front: Easel },
};
