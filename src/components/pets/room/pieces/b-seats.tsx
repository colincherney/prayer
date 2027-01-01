'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The collection, what you sit on: the prayer chair with its woven seat, and the rocking chair (the pal likes that one).

import React from 'react';
import { Path } from 'react-native-svg';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';

/* ------------------------------ the prayer chair ------------------------------ */

const RUSH = { light: '#ECD3A0', face: '#DDBE82', shade: '#C39C5C', line: '#A97F42' };
const BOARD = 'M-33 -106 V-148 C-33 -162 -16 -169 0 -171 C16 -169 33 -162 33 -148 V-106 Z';
const CROSS = 'M-3.400 -158 H3.400 V-148 H12 V-141.500 H3.400 V-120 H-3.400 V-141.500 H-12 V-148 H-3.400 Z';
/** The board of its back, with the cross cut through it, from `foot` up. */
const Board = ({ dy = 0 }: { dy?: number }) => (
  <>
    <Path d={BOARD + CROSS} fill={P.woodLight} fillRule="evenodd" transform={`translate(0 ${dy})`} />
    <Path d="M18 -167 C27 -163 33 -157.500 33 -148 V-106 H12 C20 -122 21 -146 18 -167 Z" fill={P.wood} transform={`translate(0 ${dy})`} />
    <Path d="M3.400 -158 V-148 H12 V-141.500 H3.400 V-120 H1.200 V-143.700 H9.800 V-145.800 H1.200 V-158 Z" fill={P.woodLine} transform={`translate(0 ${dy})`} />
  </>
);
function ChairFront() {
  return (
    <>
      <Path d="M-38 -62 H-29 L-30 -36 Q-30 -33 -33 -33 Q-36 -33 -36 -36 Z M29 -62 H38 L36 -36 Q36 -33 33 -33 Q30 -33 30 -36 Z" fill={P.woodLine} />
      <Path d="M-43 -92 L-41 -157 Q-40.500 -163 -36 -163 Q-31.500 -163 -31.500 -157 L-32 -92 Z M43 -92 L41 -157 Q40.500 -163 36 -163 Q31.500 -163 31.500 -157 L32 -92 Z" fill={P.wood} />
      <Path d="M43 -92 L41 -157 Q40.500 -163 36 -163 C38.500 -140 39 -116 38 -92 Z" fill={P.woodShade} />
      <Board />
      <Path d="M-47 -58 H-35 L-38 -3 Q-38 0 -41 0 H-43 Q-46 0 -46 -3 Z M35 -58 H47 L46 -3 Q46 0 43 0 H41 Q38 0 38 -3 Z" fill={P.wood} />
      <Path d="M-39 -56 H-35 L-38 -3 Q-38 0 -41 0 C-39 -20 -39 -38 -39 -56 Z M42 -56 H47 L46 -3 Q46 0 43 0 C43.500 -20 43 -38 42 -56 Z" fill={P.woodShade} />
      <Path d="M-38 -30 H38 V-23 H-38 Z" fill={P.wood} />
      <Path d="M18 -30 H38 V-23 H14 Q18 -26 18 -30 Z" fill={P.woodShade} />
      {/* the seat is woven from the four corners to the middle */}
      <Path d="M-38 -100 H38 Q41.500 -100 42.500 -97 L50 -72 Q51 -62 46 -60 C20 -56 -20 -56 -46 -60 Q-51 -62 -50 -72 L-42.500 -97 Q-41.500 -100 -38 -100 Z" fill={RUSH.shade} />
      <Path d="M-38 -100 H38 Q41.500 -100 42.500 -97 L49.500 -74 C49 -70 46 -69 42 -69 H-42 C-46 -69 -49 -70 -49.500 -74 L-42.500 -97 Q-41.500 -100 -38 -100 Z" fill={RUSH.light} />
      <Path d="M0 -84 L44 -70 C47 -70 49 -71 49.500 -74 L42.500 -97 Q41.800 -99 40 -99.700 Z M0 -84 L-44 -70 C-47 -70 -49 -71 -49.500 -74 L-42.500 -97 Q-41.800 -99 -40 -99.700 Z" fill={RUSH.face} />
      <Path d="M-31 -96.500 H31 M-20 -92 H20 M-9 -88 H9 M-34 -72.500 H34 M-23 -76.500 H23 M-10 -80.500 H10 M-41 -94 L-46 -76 M-31 -91.500 L-34 -77 M-20 -88.500 L-21.500 -80 M41 -94 L46 -76 M31 -91.500 L34 -77 M20 -88.500 L21.500 -80" stroke={RUSH.shade} strokeWidth={1.500} strokeLinecap="round" opacity={0.75} />
      <Path d="M-45 -64 C-20 -60.500 20 -60.500 45 -64" stroke={RUSH.line} strokeWidth={1.600} strokeLinecap="round" fill="none" opacity={0.7} />
      {/* a shawl somebody left over the corner */}
      <Path d="M-49 -157 C-48 -165 -32 -169 -20 -167 C-16 -164 -17 -150 -20 -136 C-28 -131 -42 -131 -51 -135 C-53 -143 -51 -151 -49 -157 Z" fill={P.blue} />
      <Path d="M-27 -167.700 C-24.500 -167.800 -22 -167.500 -20 -167 C-16 -164 -17 -150 -20 -136 C-23 -134 -27 -133 -31 -132.400 C-26 -142 -25 -156 -27 -167.700 Z" fill={P.blueShade} />
      <Path d="M-51 -142.500 C-42 -138.500 -28 -138.500 -19 -143" stroke={P.linen} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M-49 -134 v6 M-44 -133 v6.500 M-39 -132.300 v6.500 M-34 -132.300 v6.500 M-29 -133 v6 M-24 -134.500 v6" stroke={P.blueLight} strokeWidth={2} strokeLinecap="round" />
    </>
  );
}
/** Its front to the right. */
function ChairSide() {
  return (
    <>
      <Path d="M26 -62 H35 L34 -45 Q34 -42 31 -42 Q28 -42 28 -45 Z M-38 -62 H-29 L-29 -45 Q-29 -42 -32 -42 Q-35 -42 -35 -45 Z" fill={P.woodLine} />
      <Path d="M-36 -32 H38 V-25 H-36 Z" fill={P.woodShade} />
      <Path d="M31 -58 H43 L42 -3 Q42 0 39 0 H36 Q33 0 33 -3 Z" fill={P.wood} />
      <Path d="M38 -56 H43 L42 -3 Q42 0 39 0 C39.500 -20 39 -38 38 -56 Z" fill={P.woodShade} />
      <Path d="M-30 -113 H33 Q36.500 -113 37 -110 L45 -72 Q45 -62 41 -60 C18 -56 -16 -56 -38 -60 Q-42 -62 -42 -68 L-34 -110 Q-33.500 -113 -30 -113 Z" fill={RUSH.shade} />
      <Path d="M-30 -113 H33 Q36.500 -113 37 -110 L44.500 -74 C44 -70 42 -69 38 -69 H-36 C-40 -69 -42 -70 -41.500 -74 L-34 -110 Q-33.500 -113 -30 -113 Z" fill={RUSH.face} />
      <Path d="M1 -91 L-32 -112.300 Q-31.300 -113 -30 -113 H33 Q34.500 -113 35.500 -112.300 Z M1 -91 L-39 -69.800 Q-38 -69 -36 -69 H38 Q41 -69 42 -70 Z" fill={RUSH.light} />
      <Path d="M-22 -109 H25 M-14 -103 H18 M-6 -97.500 H9 M-29 -73.500 H32 M-19 -79 H21 M-8 -84.500 H10 M35 -104 L40 -78 M25 -101 L28 -81 M14 -96 L15.500 -86 M-29 -102 L-35 -78 M-20 -99 L-23.500 -81 M-10 -95 L-12 -86" stroke={RUSH.shade} strokeWidth={1.500} strokeLinecap="round" opacity={0.75} />
      <Path d="M-37 -64 C-16 -60.500 18 -60.500 40 -64" stroke={RUSH.line} strokeWidth={1.600} strokeLinecap="round" fill="none" opacity={0.7} />
      {/* its back, seen from the edge: the near post, the board, and the far post behind it */}
      <Path d="M-37 -171 Q-37 -176 -32.500 -176 Q-28 -176 -28 -171 L-30 -112 H-38 Z" fill={P.wood} />
      <Path d="M-37 -168 C-35 -176 -30 -176 -29 -168 L-31 -120 H-41 L-40.500 -140 C-40 -152 -38.500 -160 -37 -168 Z" fill={P.woodLight} />
      <Path d="M-45 -132 Q-44.500 -138 -39 -138 Q-33 -138 -33 -132 L-34 -3 Q-34 0 -37 0 H-41 Q-44 0 -44 -3 Z" fill={P.wood} />
      <Path d="M-38.500 -138 Q-33 -138 -33 -132 L-34 -3 Q-34 0 -37 0 H-38.500 C-37 -40 -37 -94 -38.500 -138 Z" fill={P.woodShade} />
      {/* the shawl, over the near corner */}
      <Path d="M-48 -136 C-48 -143 -44 -147 -38 -150 C-34 -156 -30 -156 -29 -150 L-29 -106 C-35 -102 -43 -102 -49 -105 C-50 -116 -49 -128 -48 -136 Z" fill={P.blue} />
      <Path d="M-35.500 -153 C-32.500 -156 -29.500 -154 -29 -150 L-29 -106 C-31.500 -104.300 -34.500 -103.300 -37.500 -102.900 C-33 -118 -33 -138 -35.500 -153 Z" fill={P.blueShade} />
      <Path d="M-49.300 -112 C-43 -108.500 -35 -108.500 -29 -112" stroke={P.linen} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M-46.500 -104 v6 M-41.500 -103 v6.500 M-36.500 -103 v6.500 M-31.500 -104.500 v6" stroke={P.blueLight} strokeWidth={2} strokeLinecap="round" />
    </>
  );
}
function ChairBack() {
  return (
    <>
      <Path d="M-37 -58 H-28 L-29 -36 Q-29 -33 -32 -33 Q-35 -33 -35 -36 Z M28 -58 H37 L35 -36 Q35 -33 32 -33 Q29 -33 29 -36 Z" fill={P.woodLine} />
      <Path d="M-38 -98 H38 L44 -66 H-44 Z" fill={RUSH.face} />
      <Path d="M-46 -68 H46 V-58 C20 -54 -20 -54 -46 -58 Z" fill={RUSH.shade} />
      <Path d="M-38 -32 H38 V-25 H-38 Z" fill={P.woodShade} />
      <Board dy={30} />
      <Path d="M-48 -126 Q-47.500 -132 -42 -132 Q-36 -132 -36 -126 L-38 -3 Q-38 0 -41 0 H-44 Q-47 0 -47 -3 Z M48 -126 Q47.500 -132 42 -132 Q36 -132 36 -126 L38 -3 Q38 0 41 0 H44 Q47 0 47 -3 Z" fill={P.wood} />
      <Path d="M48 -126 Q47.500 -132 42 -132 C43 -90 44 -40 42.500 0 H44 Q47 0 47 -3 Z M-36 -126 Q-37 -131 -40 -132 C-39 -90 -40 -40 -42 0 H-41 Q-38 0 -38 -3 Z" fill={P.woodShade} />
      <Path d="M49 -128 C48 -138 32 -142 19 -140 C15 -136 16 -118 19 -96 C28 -91 42 -91 51 -95 C53 -107 51 -120 49 -128 Z" fill={P.blue} />
      <Path d="M42 -137 C46 -135 48.600 -132 49 -128 C51 -120 53 -107 51 -95 C47.500 -93.400 43.500 -92.400 39.500 -91.900 C44 -106 44 -122 42 -137 Z" fill={P.blueShade} />
      <Path d="M18.500 -103 C28 -98.500 42 -98.500 51.500 -102.500" stroke={P.linen} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M49 -94 v6 M44 -93 v6.500 M39 -92.300 v6.500 M34 -92.300 v6.500 M29 -93 v6 M24 -94.500 v6" stroke={P.blueLight} strokeWidth={2} strokeLinecap="round" />
    </>
  );
}

/* ------------------------------ the rocking chair ------------------------------ */

/** What is nearer than whoever sits in it: the edge of the cushion, and the two arms. */
function RockerArms() {
  return (
    <>
      <Path d="M-50 -74 C-26 -66 26 -66 50 -74 C55 -69 54 -58 48 -55 C26 -50 -26 -50 -48 -55 C-54 -58 -55 -69 -50 -74 Z" fill={P.plum} />
      <Path d="M50 -74 C55 -69 54 -58 48 -55 C38 -52.700 27 -51.600 15 -51.300 C30 -56 38 -63 40 -71.500 C43.500 -72.200 47 -73 50 -74 Z" fill={P.plumShade} />
      <Path d="M-50 -74 C-26 -66 26 -66 50 -74" stroke={P.plumLight} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M-58 -96 H-49 L-48 -52 H-55 Z M49 -96 H58 L55 -52 H48 Z" fill={P.wood} />
      <Path d="M-52 -96 H-49 L-48 -52 H-50.500 Z M54 -96 H58 L55 -52 H52 Z" fill={P.woodShade} />
      <Path d="M-50 -122 C-54 -122 -56 -119 -57 -114 L-64 -98 Q-65 -90 -58 -90 H-51 Q-46 -90 -46 -97 L-45 -116 C-45 -120 -47 -122 -50 -122 Z M50 -122 C54 -122 56 -119 57 -114 L64 -98 Q65 -90 58 -90 H51 Q46 -90 46 -97 L45 -116 C45 -120 47 -122 50 -122 Z" fill={P.woodLight} />
      <Path d="M-64.300 -97 Q-65 -90 -58 -90 H-51 Q-46 -90 -46 -97 Q-55 -93.500 -64.300 -97 Z M64.300 -97 Q65 -90 58 -90 H51 Q46 -90 46 -97 Q55 -93.500 64.300 -97 Z" fill={P.wood} />
    </>
  );
}
function RockerFront() {
  return (
    <>
      {/* what it rocks on, running away from you */}
      <Path d="M-52 -7 C-52 -2 -50 0 -46.500 0 C-43 0 -41 -2 -41 -7 L-40 -44 C-40 -49 -47 -49 -47 -44 Z M52 -7 C52 -2 50 0 46.500 0 C43 0 41 -2 41 -7 L40 -44 C40 -49 47 -49 47 -44 Z" fill={P.woodShade} />
      <Path d="M-51 -12 C-51 -6 -42 -6 -42 -12 L-41 -42 C-41 -47 -47 -47 -47 -42 Z M51 -12 C51 -6 42 -6 42 -12 L41 -42 C41 -47 47 -47 47 -42 Z" fill={P.woodLight} />
      <Path d="M-40 -62 H-32 L-37 -34 H-43 Z M40 -62 H32 L37 -34 H43 Z" fill={P.woodLine} />
      {/* the back: two posts, five spindles and a top you can hold on to */}
      <Path d="M-45 -92 L-43 -158 H-34 L-35 -92 Z M45 -92 L43 -158 H34 L35 -92 Z" fill={P.wood} />
      <Path d="M45 -92 L43 -158 H39 C40.500 -136 41 -112 40 -92 Z" fill={P.woodShade} />
      <Path d="M-24 -96 V-158 M-12 -96 V-162 M0 -96 V-163 M12 -96 V-162 M24 -96 V-158" stroke={P.woodShade} strokeWidth={4.200} strokeLinecap="round" />
      <Path d="M-48 -160 C-30 -182 30 -182 48 -160 C49 -152 46 -147 42 -147 C26 -157 -26 -157 -42 -147 C-46 -147 -49 -152 -48 -160 Z" fill={P.woodLight} />
      <Path d="M22 -174 C33 -171 42 -167 48 -160 C49 -152 46 -147 42 -147 C35 -151 26 -153.400 17 -154.600 C22 -160 24 -167 22 -174 Z" fill={P.wood} />
      <Path d="M-5 -166 C-9 -171 -14 -168 -12.500 -164 C-11 -161 -7.500 -160 -5 -158 C-2.500 -160 1 -161 2.500 -164 C4 -168 -1 -171 -5 -166 Z" fill={P.wood} transform="translate(5 0)" />
      {/* front legs, and the seat with its cushion */}
      <Path d="M-50 -56 H-39 L-42 -8 H-51 Z M50 -56 H39 L42 -8 H51 Z" fill={P.wood} />
      <Path d="M-43 -56 H-39 L-42 -8 H-45 Z M46 -56 H50 L51 -8 H47 Z" fill={P.woodShade} />
      <Path d="M-42 -30 H42 V-24 H-42 Z" fill={P.woodShade} />
      <Path d="M-52 -60 H52 V-48 Q0 -42 -52 -48 Z" fill={P.woodShade} />
      <Path d="M-42 -106 C-18 -110 18 -110 42 -106 C47 -102 53 -82 50 -73 C26 -62 -26 -62 -50 -73 C-53 -82 -47 -102 -42 -106 Z" fill={P.plumLight} />
      <Path d="M-34 -98 C-22 -94 -12 -92 -4 -91 M34 -98 C22 -94 12 -92 4 -91 M-40 -80 C-26 -82 -14 -86 -5 -88.500 M40 -80 C26 -82 14 -86 5 -88.500" stroke={P.plum} strokeWidth={2.100} strokeLinecap="round" fill="none" />
      <Path d="M-4.500 -90 C-4.500 -93 4.500 -93 4.500 -90 C4.500 -87 -4.500 -87 -4.500 -90 Z" fill={P.plumShade} />
      <RockerArms />
    </>
  );
}
/** Its front to the right. */
function RockerSide() {
  return (
    <>
      <Path d="M-55 -58 C-34 -44 28 -43 54 -56" stroke={P.woodLine} strokeWidth={6} strokeLinecap="round" fill="none" />
      <Path d="M24 -64 H31 L33 -50 H27 Z M-29 -64 H-22 L-25 -48 H-31 Z" fill={P.woodLine} />
      {/* the far side of the back, and the top rail that joins them */}
      <Path d="M-33 -112 L-47 -174 Q-48 -180 -43.500 -181 Q-39 -181.500 -37.500 -176 L-24 -112 Z" fill={P.woodShade} />
      <Path d="M-50 -178 Q-44 -185 -38 -179 L-36 -168 L-46 -128 L-60 -130 Q-63 -136 -60 -142 Z" fill={P.woodLight} />
      <Path d="M24 -142 H31 L31 -104 H25 Z" fill={P.woodShade} />
      <Path d="M-42 -154 C-14 -157 20 -156 36 -152 Q40 -150 39.500 -146 Q39 -142.500 34 -143 C16 -145 -14 -146 -39 -143.500 Z" fill={P.wood} />
      <Path d="M-42 -154 C-14 -157 20 -156 36 -152 Q38.500 -151 39.200 -149 C16 -152 -14 -152.500 -41 -150 Z" fill={P.woodLight} />
      {/* the cushion, seen along its length */}
      <Path d="M-34 -62 H32 V-50 Q0 -45 -34 -50 Z" fill={P.woodShade} />
      <Path d="M-27 -112 C-10 -116 14 -116 29 -112 C34 -106 40 -82 39 -75 C20 -66 -20 -66 -39 -75 C-39 -84 -33 -106 -27 -112 Z" fill={P.plumLight} />
      <Path d="M-18 -102 C-8 -99 -4 -97 0 -95 M20 -102 C12 -99 6 -97 2 -95 M-26 -84 C-14 -87 -6 -90 -1 -92 M28 -84 C16 -87 8 -90 3 -92" stroke={P.plum} strokeWidth={2.100} strokeLinecap="round" fill="none" />
      <Path d="M-39 -76 C-20 -68 20 -68 39 -76 C43 -71 42 -60 37 -57 C20 -52 -20 -52 -37 -57 C-42 -60 -43 -71 -39 -76 Z" fill={P.plum} />
      <Path d="M39 -76 C43 -71 42 -60 37 -57 C29 -54.700 20 -53.600 11 -53.300 C23 -58 29 -65 30 -73.500 C33 -74.200 36 -75 39 -76 Z" fill={P.plumShade} />
      {/* legs, and the runner they stand on */}
      <Path d="M24 -58 H34 L37 -6 H29 Z M-33 -58 H-23 L-28 -4 H-36 Z" fill={P.wood} />
      <Path d="M30 -58 H34 L37 -6 H33.500 Z M-27 -58 H-23 L-28 -4 H-31 Z" fill={P.woodShade} />
      <Path d="M-60 -23.5 C-34 0.5 32 1.5 58 -19.5" stroke={P.woodShade} strokeWidth={9} strokeLinecap="round" fill="none" />
      <Path d="M-60 -26 C-34 -2.5 32 -1.5 58 -22" stroke={P.woodLight} strokeWidth={6} strokeLinecap="round" fill="none" />
      {/* the near post of the back, and the arm */}
      <Path d="M-36 -54 L-60 -132 Q-61 -139 -55.500 -140.500 Q-50 -141.500 -48 -135 L-26 -56 Z" fill={P.wood} />
      <Path d="M-31 -55 L-55 -140.600 Q-50 -141.500 -48 -135 L-26 -56 Z" fill={P.woodShade} />
      <Path d="M24 -98 H32 L33 -56 H26 Z" fill={P.wood} />
      <Path d="M29 -98 H32 L33 -56 H30 Z" fill={P.woodShade} />
      <Path d="M-50 -109 C-20 -113 20 -112 38 -107 Q43 -105 42 -100 Q41 -96 36 -96.500 C16 -99 -18 -100 -46 -97 Z" fill={P.woodLight} />
      <Path d="M42.300 -102 Q42 -96 36 -96.500 C16 -99 -18 -100 -46 -97 L-47.500 -101 C-18 -104 18 -103 42.300 -102 Z" fill={P.wood} />
    </>
  );
}

markArt(Board, ChairFront, ChairSide, ChairBack, RockerArms, RockerFront, RockerSide);

export const SEATS: Record<string, PieceArt> = {
  chair: { front: ChairFront, side: ChairSide, back: ChairBack },
  rocker: { front: RockerFront, side: RockerSide, over: RockerArms },
};
