'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The collection, what lies on the floor: the braided round rug, the star rug, the reed mat and the flagstones. Around
// the middle of each, seen from above and in front: a circle is 0.4 as tall as it is wide.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { spot } from '@/games/scenes/brush';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';
import { many, soft } from './b-kit';

const n1 = (v: number) => Math.round(v * 10) / 10;
/** How much flatter the floor is than it is wide, in these rugs' own boxes. */
const FLAT = 0.39;

/* ------------------------------ the braided rug ------------------------------ */

/** A plait going round: short strokes across it, all leaning the same way. */
function plait(rx: number, ry: number, wide: number, n: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    const b = a + (1.1 * 2 * Math.PI) / n;
    const at = (t: number, out: number) => `${n1(Math.cos(t) * (rx + out))} ${n1(Math.sin(t) * (ry + out * FLAT))}`;
    d += `M${at(a, -wide * 0.38)}Q${at(a, wide * 0.2)} ${at(b, wide * 0.38)}`;
  }
  return d;
}
const ROUNDS = [
  { rx: 131, ry: 50.5, color: '#B9654A', line: '#964C36' },
  { rx: 112, ry: 42.8, color: P.linen, line: '#CDB992' },
  { rx: 93, ry: 35.1, color: P.sage, line: P.sageShade },
  { rx: 74, ry: 27.4, color: P.linen, line: '#CDB992' },
  { rx: 55, ry: 19.7, color: '#B9654A', line: '#964C36' },
  { rx: 36, ry: 12.2, color: P.blue, line: P.blueShade },
].map((r, i, all) => ({ ...r, d: plait(r.rx - 9.5, r.ry - 3.8, 19, [46, 40, 34, 28, 21, 12][i]), last: i === all.length - 1 }));
function RoundRug() {
  return (
    <>
      <Ellipse cx={0} cy={2.5} rx={131} ry={50.5} fill="#7F4230" />
      <G transform="translate(0 -1.5)">
        {ROUNDS.map(r => (
          <G key={r.rx}>
            <Ellipse cx={0} cy={0} rx={r.rx} ry={r.ry} fill={r.color} />
            <Path d={r.d} stroke={r.line} strokeWidth={1.7} strokeLinecap="round" fill="none" opacity={0.62} />
          </G>
        ))}
        <Ellipse cx={0} cy={0} rx={15} ry={5} fill={P.linen} />
        {/* the end of the last plait, sewn down by hand */}
        <Path d="M75 36.5 L81 41.5 M82.5 33.5 L88.5 38.5 M90 30 L96 35" stroke={P.linenLight} strokeWidth={1.8} strokeLinecap="round" />
      </G>
    </>
  );
}

/* ------------------------------ the star of Bethlehem ------------------------------ */

const NIGHT = { rim: '#33466B', edge: '#26365A', face: '#466090' };
/** Rays round (0, 0), each folded down its middle: the halves in the light, or the halves in the shade. */
function rays(tips: readonly (readonly [turn: number, long: number])[], waist: number, lit: boolean): string {
  const gap = Math.PI / tips.length;
  return tips.map(([turn, long]) => {
    const a = (turn * Math.PI) / 180;
    const side = a + (lit ? -gap : gap);
    return `M0 0L${n1(Math.cos(a) * long)} ${n1(Math.sin(a) * long * FLAT)}L${n1(Math.cos(side) * waist)} ${n1(Math.sin(side) * waist * FLAT)}Z`;
  }).join('');
}
const STAR = [[0, 84], [45, 50], [90, 104], [135, 50], [180, 84], [225, 50], [270, 84], [315, 50]] as const;
const STAR_LIGHT = rays(STAR, 23, true);
const STAR_SHADE = rays(STAR, 23, false);
const FAR_STARS = [[-62, -21, 2.6], [58, -22, 2], [-86, 9, 2], [84, 12, 2.8], [-38, 24, 2.2], [44, 25, 2], [30, -29, 1.8], [-24, -28, 2.2]].map(([x, y, r]) => spot(x, y, r, r * 0.6)).join('');
/** Little knots all round the edge. */
const KNOTS = Array.from({ length: 44 }, (_, i) => {
  const a = ((i + 0.5) / 44) * 2 * Math.PI;
  return spot(Math.cos(a) * 127, Math.sin(a) * 48.8 - 1.5, 4.6, 2.9);
}).join('');
function StarRug() {
  return (
    <>
      <Ellipse cx={0} cy={2.5} rx={130} ry={50} fill={NIGHT.edge} />
      <Path d={KNOTS} fill={P.brass} />
      <Ellipse cx={0} cy={-1.5} rx={126} ry={48.4} fill={NIGHT.rim} />
      <Ellipse cx={0} cy={-1.5} rx={113} ry={43} fill={P.brassLight} />
      <Ellipse cx={0} cy={-1.5} rx={110} ry={41.7} fill={NIGHT.face} />
      <Path d={FAR_STARS} fill={P.linen} opacity={0.9} />
      <G transform="translate(0 -4)">
        <Path d={STAR_LIGHT} fill={P.brassLight} />
        <Path d={STAR_SHADE} fill={P.brass} />
      </G>
    </>
  );
}

/* ------------------------------ the reed mat ------------------------------ */

const REED = { light: '#E8CE97', face: '#D9B876', shade: '#BC9650', line: '#A57E3C' };
/** The edge of the mat on both sides, at this height: it is a little narrower at the back. */
const side = (y: number) => n1(133 + (y / 72) * 9);
const REEDS = Array.from({ length: 12 }, (_, i) => -31 + i * 5.3);
const REEDS_LIGHT = REEDS.filter((_, i) => i % 2 === 0).map(y => `M${-side(y)} ${n1(y)}H${side(y)}V${n1(y + 5.3)}H${-side(y)}Z`).join('');
const REED_GAPS = REEDS.slice(1).map((y, i) => `M${n1(-side(y) + 4 + ((i * 53) % 60))} ${n1(y)}H${n1(-20 + ((i * 37) % 70))}M${n1(44 + ((i * 29) % 40))} ${n1(y)}H${n1(side(y) - 6 - ((i * 41) % 34))}`).join('');
/** Cords that hold the reeds: over one, under the next. */
const CORDS = [-84, -28, 28, 84].map(x => REEDS.filter((_, i) => i % 2 === 0).map(y => `M${n1(x * (1 + y / 800))} ${n1(y + 1)}V${n1(y + 5)}`).join('')).join('');
function ReedMat() {
  return (
    <>
      <Path d="M-138 30 H138 V34 Q138 36 136 36 H-136 Q-138 36 -138 34 Z" fill={REED.line} />
      <Path d={`M${-side(-31)} -32 H${side(-31)} L${side(32)} 32.500 H${-side(32)} Z`} fill={REED.face} />
      <Path d={REEDS_LIGHT} fill={REED.light} />
      <Path d={REED_GAPS} stroke={REED.shade} strokeWidth={1.3} strokeLinecap="round" opacity={0.75} />
      <Path d={CORDS} stroke={REED.line} strokeWidth={2.600} strokeLinecap="round" />
      {/* bound in cloth at both ends */}
      <Path d="M-129.500 -34 H-116 L-123 34.500 H-138 Q-140 34.500 -139.500 32 L-132 -32 Q-131.700 -34 -129.500 -34 Z M116 -34 H129.500 Q131.700 -34 132 -32 L139.500 32 Q140 34.500 138 34.500 H123 Z" fill={P.sage} />
      <Path d="M128 -34 H129.500 Q131.700 -34 132 -32 L139.500 32 Q140 34.500 138 34.500 H134 C135 12 131 -12 128 -34 Z M-118 -14 L-116 -34 H-119.500 L-127 34.500 H-123 Z" fill={P.sageShade} />
    </>
  );
}

/* ------------------------------ the flagstones ------------------------------ */

const STONES = ([
  // from the back to the front: where its corners are, and which stone it was cut from
  [[[-120, -24], [-98, -43], [-54, -46], [-38, -28], [-58, -11], [-106, -9]], 0],
  [[[-27, -30], [-14, -48], [38, -49], [54, -33], [34, -15], [-16, -13]], 1],
  [[[64, -34], [80, -46], [116, -41], [130, -22], [104, -9], [68, -12]], 2],
  [[[-151, 10], [-128, -3], [-84, -4], [-68, 15], [-88, 38], [-136, 35]], 1],
  [[[-56, 12], [-42, -6], [20, -8], [36, 12], [20, 40], [-40, 42]], 2],
  [[[48, 10], [64, -4], [112, -3], [148, 12], [138, 36], [62, 42]], 0],
] as const).map(([at, tone]) => ({ d: soft(at, 11), tone, key: at[0].join() }));
const STONE = [['#DCD4C4', '#B9AE99'], ['#CFC6B4', '#AAA08C'], ['#D8CDB8', '#B3A78F']];
const BLADES = 'M-1.6 0 C-3 -5 -6 -8 -9 -9 C-6 -4 -5 -2 -3 0 Z M-1.4 0 C-2 -7 0 -11 1 -14 C2.500 -9 2 -4 1.400 0 Z M1.600 0 C3 -5 6 -7 9.500 -8 C7 -4 5 -2 3 0 Z';
function Flagstones() {
  return (
    <>
      <G transform="translate(0 5)">{STONES.map(s => <Path key={s.key} d={s.d} fill={STONE[s.tone][1]} />)}</G>
      {STONES.map(s => <Path key={s.key} d={s.d} fill={STONE[s.tone][0]} />)}
      <Path d="M-92 -34 C-80 -36 -72 -31 -62 -34 M-4 -38 C8 -40 18 -36 26 -39 M-118 12 C-106 8 -98 12 -88 9 M-22 8 C-10 5 0 9 12 6 M-14 27 C-6 25 0 28 6 26 M84 10 C96 7 108 12 120 9 M86 -32 C94 -34 100 -30 108 -32" stroke="#A89E8A" strokeWidth={1.600} strokeLinecap="round" fill="none" opacity={0.6} />
      {/* what grows between them */}
      <Path d={many(BLADES, [[-32, -8, 0, 0.9], [61, -6, 0, 1], [-62, 30, 0, 1.1], [44, 34, 0, 1], [-132, -7, 0, 0.8], [140, 2, 0, 0.8]])} fill={P.leafShade} />
      <Path d={many(BLADES, [[-28, -6, 8, 0.7], [56, -4, -10, 0.8], [-57, 32, 10, 0.85], [49, 37, 8, 0.8]])} fill={P.leafLight} />
      <Path d={many('M0 -2.600 C2 -5 4 -2 1.800 -0.600 C4.600 0 3.400 3 0.900 1.600 C1.400 4.400 -1.800 4.400 -1.200 1.600 C-3.800 3 -4.800 0 -2 -0.600 C-4 -2.200 -2 -5 0 -2.600 Z', [[-60, 15, 0, 1.15], [52, 19, 20, 1.1], [-35, -22, 30, 1]])} fill={P.linenLight} />
      <Path d={[[-60, 15], [52, 19], [-35, -22]].map(([x, y]) => spot(x, y, 1.500)).join('')} fill={P.gold} />
      {/* somebody is crossing. It will take a while */}
      <Path d="M84 29 C80 30 77 29 75 26 C74 22.500 76 20 78 21 C79.500 22 79 24 80.500 25 L101 25.500 C105 26 107 28.500 108 30 C100 31.500 92 31 84 29 Z" fill="#E6CFA6" />
      <Path d="M76.500 21 L74.500 16 M79 21 L79 15.500" stroke="#E6CFA6" strokeWidth={1.500} strokeLinecap="round" />
      <Circle cx={92} cy={19.500} r={8.800} fill={P.clay} />
      <Path d="M92 19.500 C92 17 95.500 17 95.500 19.800 C95.500 23.500 89 23.800 88.500 19.500 C88.200 14.500 94.500 12.800 98 16" stroke={P.clayLight} strokeWidth={2} strokeLinecap="round" fill="none" />
    </>
  );
}

markArt(RoundRug, StarRug, ReedMat, Flagstones);

export const RUGS: Record<string, PieceArt> = {
  roundrug: { front: RoundRug },
  starrug: { front: StarRug },
  reedmat: { front: ReedMat },
  flagstones: { front: Flagstones },
};
