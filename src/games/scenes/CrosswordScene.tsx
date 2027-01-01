// Crosswords: a desk under a small deep window. Parchment with a half-filled grid of letters, a quill in its pot, an olive
// branch in a cup, a candle on the sill, and hills outside. In the evening the candle lights the whole niche. Won: every
// square is filled, the candle burns tall, and a bird has landed on the sill to have a look.
// The desk begins to the right of the page's title, so that the words lie on plain wall, whatever the height.

import React, { memo } from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { BRIGHT, paintFor, type Paint } from '../paint';
import { put, spot } from './brush';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  skyTop: '#F8DDA8',
  skyFoot: '#FDF1D6',
  far: '#CBD3B2',
  hill: '#B9C78F',
  near: '#9FB375',
  cypress: '#76944F',
  house: '#FFF8E8',
  houseShade: '#E0D0B3',
  road: '#EBD8AF',
  ring: '#E2CFAC',
  joint: '#F4E6CC',
  reveal: '#E6D2AD',
  dim: '#CDB48B',
  lit: '#FFF7E4',
  sill: '#FBF0DA',
  sillEdge: '#D5BE95',
  desk: '#DDB27A',
  deskLit: '#EBC896',
  seam: '#C1905A',
  front: '#B98149',
  drawer: '#C99459',
  leg: '#A8743A',
  under: '#DCC59E',
  floor: '#E4CDA4',
  brick: '#EBDAB9',
  sheet: '#FFF8E8',
  sheetShade: '#E6D0A6',
  cell: '#FFFEFA',
  rule: '#C9A878',
};
const NIGHT: typeof DAY = {
  skyTop: '#16224A',
  skyFoot: '#34467F',
  far: '#2A3B6B',
  hill: '#223560',
  near: '#1B2C50',
  cypress: '#16284A',
  house: '#8089AE',
  houseShade: '#5E6893',
  road: '#3D4F80',
  ring: '#38436E',
  joint: '#232F57',
  reveal: '#3D4570',
  dim: '#2B3460',
  lit: '#6F6479',
  sill: '#62597A',
  sillEdge: '#39406B',
  desk: '#5A4650',
  deskLit: '#7A5A52',
  seam: '#453644',
  front: '#3F3242',
  drawer: '#4C3C4A',
  leg: '#32283A',
  under: '#1A2347',
  floor: '#202B54',
  brick: '#2C3766',
  sheet: '#E3D0AC',
  sheetShade: '#A98B66',
  cell: '#F4E6C6',
  rule: '#A07C52',
};

/* ------------------------------ the parchment ------------------------------ */

// It lies on the desk, so its far side is shorter than its near side.
const SHEET = { top: 171, foot: 222, tl: 250, tr: 308, bl: 228, br: 330 };
const COLS = 7;
const ROWS = 5;
/** A point on the sheet (squares across and down) as it is seen from the chair. */
function seen(across: number, down: number): string {
  const u = 0.06 + (across / COLS) * 0.88;
  const v = 0.15 + (down / ROWS) * 0.76;
  // (what is farther off looks shorter, too)
  const k = v * (0.8 + 0.2 * v);
  const l = SHEET.tl + (SHEET.bl - SHEET.tl) * k;
  const r = SHEET.tr + (SHEET.br - SHEET.tr) * k;
  return `${(l + (r - l) * u).toFixed(1)} ${(SHEET.top + (SHEET.foot - SHEET.top) * k).toFixed(1)}`;
}
/** Each letter as strokes in its square: across and down, from 0 to 1. */
const LETTERS: Record<string, readonly (readonly number[])[]> = {
  L: [[0.32, 0.2, 0.32, 0.8, 0.7, 0.8]],
  I: [[0.5, 0.2, 0.5, 0.8]],
  G: [[0.7, 0.28, 0.5, 0.2, 0.3, 0.5, 0.5, 0.8, 0.7, 0.72, 0.7, 0.54, 0.54, 0.54]],
  H: [[0.3, 0.2, 0.3, 0.8], [0.7, 0.2, 0.7, 0.8], [0.3, 0.5, 0.7, 0.5]],
  T: [[0.26, 0.22, 0.74, 0.22], [0.5, 0.22, 0.5, 0.8]],
  V: [[0.28, 0.2, 0.5, 0.8, 0.72, 0.2]],
  N: [[0.3, 0.8, 0.3, 0.2, 0.7, 0.8, 0.7, 0.2]],
  E: [[0.7, 0.2, 0.32, 0.2, 0.32, 0.8, 0.7, 0.8], [0.32, 0.5, 0.62, 0.5]],
  R: [[0.32, 0.8, 0.32, 0.2, 0.68, 0.28, 0.64, 0.48, 0.32, 0.52, 0.7, 0.8]],
};
/** What is written on it: light, vine and tree, crossing. The ones marked with a 1 are only filled in at the end. */
const WRITTEN = [['L', 1, 1, 0], ['I', 2, 1, 0], ['G', 3, 1, 0], ['H', 4, 1, 1], ['T', 5, 1, 1], ['V', 2, 0, 0], ['N', 2, 2, 1], ['E', 2, 3, 1], ['R', 5, 2, 0], ['E', 5, 3, 1], ['E', 5, 4, 1]] as const;
const CELLS = WRITTEN.map(([, c, r]) => `M${seen(c + 0.05, r + 0.05)}L${seen(c + 0.95, r + 0.05)}L${seen(c + 0.95, r + 0.95)}L${seen(c + 0.05, r + 0.95)}Z`).join('');
const write = (late: 0 | 1) =>
  WRITTEN.filter(w => w[3] === late)
    .map(([l, c, r]) => LETTERS[l].map(line => line.map((_, i) => (i % 2 ? '' : `${i ? 'L' : 'M'}${seen(c + line[i], r + line[i + 1])}`)).join('')).join(''))
    .join('');
const INK = write(0);
const INK_LATE = write(1);

/* ------------------------------ the olive branch ------------------------------ */

const LEAF = 'M0 0 C3 -3.3 9.5 -3.6 14 -0.4 C14.6 0 14.6 0.4 14 0.6 C9.5 3.4 3 3 0 0 Z';
/** Across, down, which way it points, and how big. The ones behind show their dull side. */
const BEHIND = [[303, 112, -160, 0.85], [301, 100, 172, 0.9], [303, 88, -168, 0.85], [315, 105, 24, 0.85], [322, 94, 12, 0.85], [309, 77, -150, 0.75]] as const;
const BEFORE = [[304, 116, -34, 0.85], [301, 105, -24, 0.9], [301, 94, -40, 0.95], [305, 82, -10, 0.9], [311, 74, -62, 0.9], [318, 99, -58, 0.85], [327, 88, -66, 0.85], [328, 88, -8, 0.85], [302, 92, -142, 0.8]] as const;
const leaves = (list: readonly (readonly [number, number, number, number])[]) => list.map(([x, y, a, s]) => put(LEAF, x, y, a, s)).join('');
const OLIVE_BEHIND = leaves(BEHIND);
const OLIVE_BEFORE = leaves(BEFORE);
const OLIVES = spot(297.5, 106, 2.3, 2.8) + spot(312, 90.5, 2.3, 2.8) + spot(320.5, 103.5, 2.2, 2.7);

/** A clay jar with rolled-up scrolls in it, standing on the floor. */
function Scrolls({ x, y, c, p }: { x: number; y: number; c: typeof DAY; p: Paint }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Ellipse cx={1} cy={0} rx={19} ry={3.6} fill={p.shadow} />
      <Path d={put(ROLL, -6, -40, -98, 1) + put(ROLL, 7, -40, -76, 0.95)} fill={c.sheetShade} />
      <Path d={spot(-10.2, -70, 4.5, 2.4) + spot(14, -67.6, 4.3, 2.4)} fill={c.sheet} />
      <Path d={put(ROLL, 0, -40, -87, 1.2)} fill={c.sheet} />
      <Path d={put(ROLL_SHADE, 0, -40, -87, 1.2)} fill={c.sheetShade} />
      <Path d="M-4 -56 C-2 -54.5 4.5 -54.5 6.6 -55.5" stroke={BRIGHT.red} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Path d={spot(1.9, -76, 5.4, 2.8)} fill={c.cell} />
      <Path d="M-0.6 -76 a2.5 1.2 0 0 1 5 0 a1.7 0.8 0 0 1 -3.4 0.2 M-12.3 -70 a2.1 1 0 0 1 4.2 0 M12 -67.6 a2.1 1 0 0 1 4.2 0" stroke={c.rule} strokeWidth={0.9} strokeLinecap="round" fill="none" />
      <Path d="M-14 -44 H14 C12.5 -40 13 -37 16 -33 C21 -26 20 -12 14 -3 Q12 0 8 0 H-8 Q-12 0 -14 -3 C-20 -12 -21 -26 -16 -33 C-13 -37 -12.5 -40 -14 -44 Z" fill={p.roof} />
      <Path d="M5 -44 H14 C12.5 -40 13 -37 16 -33 C21 -26 20 -12 14 -3 Q12 0 8 0 H0 C8 -5 11.5 -14 9.5 -24 C8 -32 3 -36 5 -44 Z" fill={p.roofShade} />
      <Path d="M-15 -46.5 H15 a2.5 2.5 0 0 1 0 5 H-15 a2.5 2.5 0 0 1 0 -5 Z" fill={p.roofLight} />
      <Path d="M-18.6 -22 C-10 -18.5 10 -18.5 18.6 -22 M-18.8 -17.5 C-10 -14 10 -14 18.4 -17.5" stroke={p.wall} strokeWidth={1.5} strokeLinecap="round" fill="none" />
      <Path d="M-13.5 -13 C-13 -9.5 -12 -7 -10.5 -5" stroke={p.roofLight} strokeWidth={2} strokeLinecap="round" fill="none" />
    </G>
  );
}
// (lying on its side, pointing to the right)
const ROLL = 'M0 -4.5 L30 -4.5 L30 4.5 L0 4.5 Z';
const ROLL_SHADE = 'M0 1.5 L30 1.5 L30 4.5 L0 4.5 Z';

/** Bricks looking out where the plaster has come off: across, down, how long. */
const BRICKS = ([[172, 44, 13], [188, 44, 14], [179, 51.5, 14], [364, 52, 14], [381, 52, 12], [357, 59.5, 12], [372, 59.5, 15], [362, 128, 14], [369, 135.5, 15]] as const)
  .map(([x, y, w]) => `M${x + 1.6} ${y} H${x + w - 1.6} a1.6 1.6 0 0 1 1.6 1.6 V${y + 4.2} a1.6 1.6 0 0 1 -1.6 1.6 H${x + 1.6} a1.6 1.6 0 0 1 -1.6 -1.6 V${y + 1.6} a1.6 1.6 0 0 1 1.6 -1.6 Z`)
  .join('');

/** Across, down and how big. */
const STARS = [[262, 62, 1.1], [282, 58, 1.3], [298, 72, 1], [284, 78, 0.9], [305, 88, 1.1], [246, 92, 1], [270, 96, 0.9], [292, 92, 0.8]] as const;

export const CrosswordScene = memo(function CrosswordScene({ height = 300, mood = 'play' }: SceneProps) {
  const won = mood === 'won';
  return (
    <SceneFrame name="crossword" height={height} day={['#F2E1C4', '#F8EDD8']} night={['#19234A', '#252F58']} fade={0.3} most={1.4}>
      {({ dark }) => {
        const c = dark ? NIGHT : DAY;
        const p = paintFor(dark);
        const dy = (height - 300) * 0.44;
        return (
          <>
            <Defs>
              <LinearGradient id="crossword-out" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.skyTop} />
                <Stop offset="0.8" stopColor={c.skyFoot} />
              </LinearGradient>
              <RadialGradient id="crossword-candle" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFC76B" stopOpacity={dark ? 0.85 : 0.5} />
                <Stop offset="0.3" stopColor="#F2A04C" stopOpacity={dark ? 0.45 : 0.18} />
                <Stop offset="0.65" stopColor="#F2A04C" stopOpacity={dark ? 0.12 : 0.04} />
                <Stop offset="1" stopColor="#F2A04C" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <G transform={`translate(0 ${dy})`}>
              <Path d={BRICKS} fill={c.brick} />
              {/* stones round the arch, and the thickness of the wall: the far side of it catches the light */}
              <Path d="M217 149 V86 A63 63 0 0 1 343 86 V149" stroke={c.ring} strokeWidth={12} fill="none" />
              <Path d="M210 130 H223 M210 109 H223 M211.5 86 H223 M215 62 L227 66.5 M228.5 42 L238 50.5 M248 28.5 L253 40 M279 23 V35 M310 27.5 L305.5 39 M331 42 L321.5 50.5 M345 62 L333 66.5 M348.5 88 H337 M350 107 H337 M350 131 H337" stroke={c.joint} strokeWidth={2} strokeLinecap="round" />
              <Path d="M223 150 V86 A57 57 0 0 1 337 86 V150 Z" fill={c.reveal} />
              <Path d="M223 150 V86 A57 57 0 0 1 239.7 45.7 L247 61 A38 38 0 0 0 236 88 V134 Z" fill={c.dim} />
              <Path d="M337 150 V86 A57 57 0 0 0 320.3 45.7 L301 61 A38 38 0 0 1 312 88 V134 Z" fill={c.lit} />
              <Path d="M236 134 H312 L337 150 H223 Z" fill={c.sill} />
              {/* candlelight on all of that, but not on what is outside */}
              <Ellipse cx={254} cy={118} rx={dark ? 128 : 40} ry={dark ? 112 : 40} fill="url(#crossword-candle)" />

              {/* out of the window: a road going up through the hills to a village */}
              <Path d="M236 134 V88 A38 38 0 0 1 312 88 V134 Z" fill="url(#crossword-out)" />
              {dark ? (
                <>
                  <Path d={STARS.map(([x, y, r]) => spot(x, y, r)).join('')} fill={p.star} opacity={0.85} />
                  <Path d="M262.5 68 A10.5 10.5 0 1 0 271 86 A9 9 0 0 1 262.5 68 Z" fill={p.light} />
                </>
              ) : (
                <>
                  <Circle cx={266} cy={82} r={13.5} fill={p.light} opacity={0.3} />
                  <Circle cx={266} cy={82} r={8.5} fill={p.light} />
                </>
              )}
              <Path d="M236 111 C246 103 258 100 270 105 C284 110.5 296 102 312 105 V134 H236 Z" fill={c.far} />
              <Path d="M277 106 V99.5 H283 V95 H290 V98.5 H296 V106 Z" fill={c.house} />
              <Path d="M280.5 107 V99.5 H283 V107 Z M287.3 107 V95 H290 V107 Z M293.5 107 V98.5 H296 V107 Z" fill={c.houseShade} />
              {dark ? <Path d={spot(286, 101.5, 0.9) + spot(279, 103, 0.8) + spot(292.3, 102.6, 0.8)} fill={p.window} /> : null}
              <Path d="M236 121 C250 111 264 114 280 118.5 C292 122 302 115 312 116 V134 H236 Z" fill={c.hill} />
              <Path d="M262 134 C265 129 283 128.5 279.5 123 C276.5 118.5 285 116 287 106 L289.5 106 C288.5 116 282 118.5 285.5 123.5 C289 129 281 131 281 134 Z" fill={c.road} />
              <Path d="M236 129 C247 123 259 126 267 134 H236 Z M281 134 C289 127 300 125 312 126 V134 Z" fill={c.near} />
              <Path d="M243 127 C239.5 119 240 110 243 104.5 C246 110 246.5 119 243 127 Z M249.5 128 C247 122 247.3 115 249.5 110.5 C251.7 115 252 122 249.5 128 Z M304 128 C301.5 122 301.8 115 304 110.5 C306.2 115 306.5 122 304 128 Z" fill={c.cypress} />
              <Path d="M219 149 H341 a3 3 0 0 1 0 6.5 H219 a3 3 0 0 1 0 -6.5 Z" fill={c.sillEdge} />

              {/* the floor, a jar full of scrolls, and the desk */}
              <Path d="M-10 290 H400 V520 H-10 Z" fill={c.floor} />
              <Path d="M214 250 H400 V290 H214 Z" fill={c.under} />
              {/* (in a short picture the jar would stand among the squares of the game) */}
              {height < 290 ? null : <Scrolls x={166} y={296} c={c} p={p} />}
              <Path d="M208 250 H222 V520 H208 Z" fill={c.leg} />
              <Path d="M207 158.5 H400 V238 H201 Z" fill={c.desk} />
              {dark ? null : <Path d="M238 158.5 H326 L378 238 H270 Z" fill={c.deskLit} />}
              <Path d="M240.5 164 L239.5 236 M276 164 L288 236 M318 164 L344 236 M360 164 L398 232" stroke={c.seam} strokeWidth={1.5} strokeLinecap="round" opacity={0.7} />
              {dark ? <Ellipse cx={256} cy={166} rx={120} ry={62} fill="url(#crossword-candle)" opacity={0.7} /> : null}
              <Path d="M200 238 H400 V260 H204 a4 4 0 0 1 -4 -4 Z" fill={c.front} />
              <Path d="M262 243 H338 a3 3 0 0 1 3 3 V254 a3 3 0 0 1 -3 3 H262 a3 3 0 0 1 -3 -3 V246 a3 3 0 0 1 3 -3 Z" fill={c.drawer} />
              <Circle cx={300} cy={250} r={2.6} fill={BRIGHT.gold} />
              <Path d="M198.5 235 H400 V240.5 H198.5 a2.75 2.75 0 0 1 0 -5.5 Z" fill={dark ? c.desk : p.woodLight} />

              {/* the parchment */}
              <Path d={`M${SHEET.tl} ${SHEET.top} H${SHEET.tr} L${SHEET.br} ${SHEET.foot} C${SHEET.br - 30} ${SHEET.foot + 4} ${SHEET.bl + 34} ${SHEET.foot - 3} ${SHEET.bl} ${SHEET.foot} Z`} fill={c.sheet} />
              <Path d={`M${SHEET.tl - 2} ${SHEET.top - 3.5} H${SHEET.tr + 2} a3.8 3.8 0 0 1 0 7.6 H${SHEET.tl - 2} a3.8 3.8 0 0 1 0 -7.6 Z`} fill={c.sheetShade} />
              <Path d={CELLS} fill={c.cell} stroke={c.rule} strokeWidth={0.9} strokeLinejoin="round" />
              <Path d={won ? INK + INK_LATE : INK} stroke={BRIGHT.ink} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />

              {/* the candle */}
              <Ellipse cx={254} cy={147.5} rx={12} ry={2.2} fill={p.shadow} />
              <Path d="M244.5 142.5 H263.5 C263 145.5 261 147.5 258 147.5 H250 C247 147.5 245 145.5 244.5 142.5 Z" fill={p.roof} />
              <Path d="M249 143 V123.5 a2 2 0 0 1 2 -2 H257 a2 2 0 0 1 2 2 V143 Z" fill="#F0D7A2" />
              <Path d="M255 121.5 H257 a2 2 0 0 1 2 2 V143 H255 Z" fill="#DDBB7B" />
              <Path d="M254 122 V117.5" stroke="#5C4A3F" strokeWidth={1.3} strokeLinecap="round" />
              <G transform={`translate(254 119) scale(${won ? 1.2 : 0.78} ${won ? 1.75 : 0.78})`}>
                <Path d="M0 -13.5 C4.5 -7 6 -3.5 6 0 A6 6 0 0 1 -6 0 C-6 -3.5 -4.5 -7 0 -13.5 Z" fill="#F2A33C" />
                <Path d="M0 -6 C2.2 -3 3 -1.2 3 0.8 A3 3.2 0 0 1 -3 0.8 C-3 -1.2 -2.2 -3 0 -6 Z" fill="#FFF1C9" />
              </G>

              {/* an olive branch in a cup */}
              <Path d={OLIVE_BEHIND} fill={p.leafShade} />
              <Path d="M306 130 C304 120 300 108 301 96 C302 86 306 79 313 72 M306.5 128 C309 115 315 104 328 88" stroke={p.trunk} strokeWidth={1.5} strokeLinecap="round" fill="none" />
              <Path d={OLIVE_BEFORE} fill={p.leaf} />
              <Path d={OLIVES} fill="#7A6386" />
              <Ellipse cx={307} cy={147.5} rx={11} ry={2.2} fill={p.shadow} />
              <Path d="M297.5 128.5 H315.5 C315.5 134 314.5 141 312.5 145 Q311.5 147.5 308.5 147.5 H304.5 Q301.5 147.5 300.5 145 C298.5 141 297.5 134 297.5 128.5 Z" fill={p.roof} />
              <Path d="M309 128.5 H315.5 C315.5 134 314.5 141 312.5 145 Q311.5 147.5 308.5 147.5 H305.5 C309.5 143 310.5 135 309 128.5 Z" fill={p.roofShade} />
              <Path d="M298.2 134 C303 135.8 310 135.8 314.8 134" stroke={p.wall} strokeWidth={1.4} fill="none" strokeLinecap="round" />

              {/* the quill in its pot */}
              <Ellipse cx={224} cy={176} rx={14} ry={2.8} fill={p.shadow} />
              <Path d="M223.5 166 C224 146 227 124 236 104" stroke={p.woodLine} strokeWidth={1.4} strokeLinecap="round" fill="none" />
              <Path d="M225 148 C219 132 224 106 241 90 C243.5 108 240 130 227 148 Z" fill={BRIGHT.cream} />
              <Path d="M241 90 C243.5 108 240 130 227 148 L225 148 C226.5 128 231 108 241 90 Z" fill={BRIGHT.creamShade} />
              <Path d="M217.5 161.5 H230.5 V164.5 C235 166 236.5 169.5 235.5 172.5 C234.7 175.3 232 176 230 176 H218 C216 176 213.3 175.3 212.5 172.5 C211.5 169.5 213 166 217.5 164.5 Z" fill="#4F9C7A" />
              <Path d="M225 161.5 H230.5 V164.5 C235 166 236.5 169.5 235.5 172.5 C234.7 175.3 232 176 230 176 H222 C228 173 229 167 225 164.5 Z" fill="#3D7F62" />
              <Path d="M216.5 168 C216 169.5 216 170.7 216.6 172" stroke="#8FC6A9" strokeWidth={1.6} strokeLinecap="round" fill="none" />

              {/* somebody has come to look */}
              {won ? (
                <G transform="translate(280 147.5)">
                  <Ellipse cx={1} cy={0} rx={10} ry={2} fill={p.shadow} />
                  <Path d="M-2.5 -3 V0 M2 -3 V0" stroke={BRIGHT.beak} strokeWidth={1.3} strokeLinecap="round" />
                  <Path d="M-15.5 -5 C-11 -8 -9.5 -14 -3.5 -16 C-3 -21.5 5.5 -22.5 7.5 -17.5 C9 -12 7.5 -4.5 1.5 -2.5 C-4.5 -1 -11 -2.5 -15.5 -5 Z" fill="#FFFFFF" />
                  <Path d="M-15.5 -5 C-11.5 -6 -7 -12 -0.5 -12.5 C2.5 -9 -0.5 -4 -4.5 -2.9 C-9 -2 -12.5 -3.4 -15.5 -5 Z" fill="#DED7CA" />
                  <Path d="M7.3 -18 L11.5 -16.2 L7.8 -14.8 Z" fill={BRIGHT.beak} />
                  <Circle cx={4} cy={-17.2} r={1.15} fill={BRIGHT.ink} />
                  <Circle cx={2.6} cy={-14.4} r={1.4} fill={BRIGHT.coral} opacity={0.6} />
                </G>
              ) : null}
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
});
