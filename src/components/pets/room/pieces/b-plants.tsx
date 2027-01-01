'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The collection, what grows: the tall olive, the palm, the cypress and the sunflowers. Every leaf is worked out once,
// when the file loads, and all the leaves of one tone are one shape.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { stream } from '@/games/day';
import { put, spot } from '@/games/scenes/brush';
import { masses, type Masses } from '@/games/scenes/foliage';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';
import { many } from './b-kit';

const n1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ the tall olive ------------------------------ */

/** Long narrow leaves, standing off each mass all round and lying across it. `in`: how far towards its middle. */
function sprays(list: Masses, seed: number, each: number, from: number, to: number, size: number): string {
  const next = stream(seed);
  let d = '';
  for (const [x, y, r] of list) {
    for (let i = 0; i < each; i++) {
      const a = ((i + next() * 0.8) / each) * 2 * Math.PI;
      const out = r * (from + next() * (to - from));
      const turn = (a * 180) / Math.PI + (next() - 0.5) * 70;
      d += put('M-7.5 0 C-4 3.2 4 3 7.5 0 C4 -3.4 -4 -3.2 -7.5 0 Z', x + Math.cos(a) * out, y + Math.sin(a) * out, turn, size * (0.85 + next() * 0.4));
    }
  }
  return d;
}
const OLIVE: Masses = [[-37, -158, 19], [27, -152, 20], [-12, -186, 25], [34, -190, 21], [-41, -202, 18], [4, -226, 24], [-22, -234, 15], [32, -226, 15]];
const OLIVE_FACE: Masses = OLIVE.map(([x, y, r]) => [x - r * 0.12, y - r * 0.16, r * 0.78] as const);
const OLIVE_ART = {
  shade: masses(OLIVE) + sprays(OLIVE, 5, 13, 0.95, 1.2, 1.05),
  face: masses(OLIVE_FACE) + sprays(OLIVE_FACE, 9, 9, 0.9, 1.2, 0.95),
  light: sprays(OLIVE_FACE, 31, 5, 0.1, 0.75, 0.95),
  fruit: [[-34, -148], [22, -144], [-2, -176], [38, -184], [-44, -194], [12, -214], [6, -208]].map(([x, y]) => spot(x, y, 3.2, 4.2)).join(''),
};
function TallOlive() {
  return (
    <>
      <Path d="M-7 -58 C-3 -78 -15 -92 -10 -110 C-7 -122 -16 -134 -31 -146 L-27 -151 C-14 -142 -5 -134 -3 -124 C0 -142 10 -152 24 -160 L28 -155 C14 -146 6 -132 6 -116 C6 -98 1 -84 8 -58 Z" fill={P.trunk} />
      <Path d="M2 -58 C-2 -82 3 -98 2 -114 C2 -134 11 -150 26 -157.500 L28 -155 C14 -146 6 -132 6 -116 C6 -98 1 -84 8 -58 Z" fill={P.trunkShade} />
      <Path d={OLIVE_ART.shade} fill="#7C9176" />
      <Path d={OLIVE_ART.face} fill="#9BB092" />
      <Path d={OLIVE_ART.light} fill="#BECDB0" />
      <Path d={OLIVE_ART.fruit} fill="#6B5A6E" />
      {/* a tall pot, dipped in blue and left to drip */}
      <Path d="M-34 -62 C-37 -40 -32 -14 -25 -3 Q-23 0 -20 0 H20 Q23 0 25 -3 C32 -14 37 -40 34 -62 Z" fill={P.linen} />
      <Path d="M16 -62 C20 -38 17 -14 6 0 H20 Q23 0 25 -3 C32 -14 37 -40 34 -62 Z" fill={P.linenShade} />
      <Path d="M-34 -62 C-35.500 -52 -35.300 -43 -34 -34 C-31 -29 -27 -31 -25 -35 C-22 -38 -19 -36 -18 -31 C-17 -24 -12 -23 -11 -30 C-10 -36 -6 -37 -3 -34 C1 -30 5 -32 7 -36 C10 -39 13 -37 14 -31 C15 -25 20 -25 21 -31 C23 -37 28 -35 33.800 -33 C35.500 -43 35.300 -52 34 -62 Z" fill={P.blue} />
      <Path d="M15.500 -62 C17.500 -52 17.800 -43 17 -27 C19 -26.500 20.500 -28.500 21 -31 C23 -37 28 -35 33.800 -33 C35.500 -43 35.300 -52 34 -62 Z" fill={P.blueShade} />
      <Path d="M-27 -52 C-28 -47 -28 -43 -27.500 -40" stroke={P.blueLight} strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <Ellipse cx={0} cy={-62} rx={34} ry={11} fill={P.blueLight} />
      <Ellipse cx={0} cy={-61.500} rx={28} ry={8} fill={P.soilShade} />
      <Path d="M-9 -58 C-6 -63 6 -63 10 -58 C6 -55 -5 -55 -9 -58 Z" fill={P.trunkShade} />
      <Path d={put('M-7.5 0 C-4 3.2 4 3 7.5 0 C4 -3.4 -4 -3.2 -7.5 0 Z', -19, -61, 12, 0.9)} fill="#9BB092" />
    </>
  );
}

/* ------------------------------ the palm ------------------------------ */

type Frond = readonly [cx: number, cy: number, x: number, y: number, long: number, n: number];
const HEART = [3, -170] as const;
/** A frond from the heart of the palm over (cx, cy) to (x, y), and its leaflets: those above the rib, and those below it. */
function frond([cx, cy, x, y, long, n]: Frond): [string, string, string] {
  const sides = ['', ''];
  const [x0, y0] = HEART;
  for (let i = 0; i < n; i++) {
    const t = 0.14 + (0.86 * i) / (n - 1);
    const u = 1 - t;
    const [px, py] = [u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y];
    const along = Math.atan2(2 * u * (cy - y0) + 2 * t * (y - cy), 2 * u * (cx - x0) + 2 * t * (x - cx));
    const reach = long * (0.45 + 0.55 * Math.sin(Math.PI * (0.16 + 0.7 * t)));
    for (const side of [0, 1]) {
      const way = (Math.cos(along) < 0 ? 1 : -1) * (side ? -1 : 1);
      const a = along + way * (1.05 - 0.5 * t);
      const [tx, ty] = [px + Math.cos(a) * reach, py + Math.sin(a) * reach + reach * 0.2];
      const [wx, wy] = [Math.cos(along) * 3.4, Math.sin(along) * 3.4];
      const [mx, my] = [(px + tx) / 2, (py + ty) / 2 - reach * 0.08];
      sides[side] += `M${n1(px - wx)} ${n1(py - wy)}Q${n1(mx - wx)} ${n1(my - wy)} ${n1(tx)} ${n1(ty)}Q${n1(mx + wx)} ${n1(my + wy)} ${n1(px + wx)} ${n1(py + wy)}Z`;
    }
  }
  return [sides[0], sides[1], `M${x0} ${y0}Q${cx} ${cy} ${x} ${y}`];
}
const gather = (list: readonly Frond[]) => list.map(frond).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], ['', '', '']);
const PALM_BACK = gather([[-16, -236, -46, -234, 23, 12], [26, -240, 62, -232, 23, 12], [6, -226, 10, -244, 18, 9]]);
const PALM_SIDES = gather([[-58, -232, -96, -156, 25, 15], [66, -232, 101, -158, 25, 15]]);
const PALM_FRONT = gather([[-62, -186, -76, -112, 23, 13], [66, -188, 84, -116, 23, 13], [-20, -196, -30, -126, 19, 10], [32, -198, 40, -130, 19, 10]]);
const RINGS = Array.from({ length: 8 }, (_, i) => {
  const y = -72 - i * 12;
  const x = -4 + 8 * Math.pow(i / 8, 1.5);
  return `M${n1(x - 7)} ${y}q7 4 14 0`;
}).join('');
function Palm() {
  return (
    <>
      <Path d={PALM_BACK[0]} fill={P.leafShade} />
      <Path d={PALM_BACK[1]} fill="#64823F" />
      <Path d="M-13 -58 C-10 -96 -8 -130 -3 -170 H9 C7 -130 4 -96 9 -58 Z" fill={P.trunk} />
      <Path d="M2 -58 C-1 -96 2 -130 5 -170 H9 C7 -130 4 -96 9 -58 Z" fill={P.trunkShade} />
      <Path d={RINGS} stroke={P.trunkShade} strokeWidth={1.900} strokeLinecap="round" fill="none" opacity={0.75} />
      {[PALM_SIDES, PALM_FRONT].map((f, i) => (
        <G key={i}>
          <Path d={f[1]} fill={P.leafShade} />
          <Path d={f[0]} fill={i ? '#9DBB73' : P.leaf} />
          <Path d={f[2]} stroke={i ? '#B9D08F' : '#9DBB73'} strokeWidth={2.200} strokeLinecap="round" fill="none" />
        </G>
      ))}
      {/* two dates, still green */}
      <Path d={spot(-5, -164, 5, 6) + spot(11, -163, 5, 6) + spot(3, -160, 5.500, 6.500)} fill="#C99A55" />
      {/* a basket for a pot */}
      <Path d="M-36 -60 H36 L30 -4 Q29.500 0 25 0 H-25 Q-29.500 0 -30 -4 Z" fill="#CB9853" />
      <Path d="M19 -60 H36 L30 -4 Q29.500 0 25 0 H8 C17 -16 21 -38 19 -60 Z" fill="#B27F40" />
      <Path d="M-34.500 -46 q6 4 12 0 t12 0 t12 0 t12 0 t12 0 t9 0 M-32.500 -26 q6 4 12 0 t12 0 t12 0 t12 0 t12 0 t5 0 M-31.500 -14 q6 4 12 0 t12 0 t12 0 t12 0 t12 0 t3 0" stroke="#96682F" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.7} />
      <Path d="M-33.800 -41 C-16 -37 16 -37 33.800 -41 L32.800 -31 C16 -27 -16 -27 -32.800 -31 Z" fill={P.linen} />
      <Path d="M19 -38.700 C24 -39.200 29 -39.900 33.800 -41 L32.800 -31 C28 -29.900 23 -29.200 18 -28.700 Z" fill={P.linenShade} />
      <Ellipse cx={0} cy={-60} rx={36} ry={11.500} fill="#E2BB7F" />
      <Ellipse cx={0} cy={-59.500} rx={29.500} ry={8} fill={P.soilShade} />
      <Path d="M-14 -56 C-9 -62 7 -62 11 -56 C6 -53 -8 -53 -14 -56 Z" fill={P.trunkShade} />
      <Path d="M-38 -58 C-44 -50 -42 -40 -34 -40 M38 -58 C44 -50 42 -40 34 -40" stroke="#B27F40" strokeWidth={4} strokeLinecap="round" fill="none" />
    </>
  );
}

/* ------------------------------ the cypress ------------------------------ */

const FIR = { dark: '#587653', face: '#6F9067', light: '#8FAC82' };
/** How wide the tree is at this height, on each side. */
function wide(y: number): number {
  const t = Math.min(1, Math.max(0, (y + 272) / 210));
  return 39 * Math.sin((Math.PI / 2) * t ** 0.94) * (t > 0.72 ? 1 - 0.34 * ((t - 0.72) / 0.28) ** 2 : 1);
}
const TUFT = 'M-4 4 C-5 -3 -2 -9 2 -13 C5 -8 5 0 3 5 Z';
const CYPRESS = (() => {
  const next = stream(12);
  const edge: [number, number, number, number][] = [];
  const inside: [number, number, number, number][] = [];
  const lit: [number, number, number, number][] = [];
  for (let y = -256; y <= -64; y += 8.5) {
    for (const s of [-1, 1]) edge.push([s * (wide(y) - 2.5), y, s * (6 + next() * 14), 0.8 + next() * 0.45]);
  }
  for (let y = -232; y <= -72; y += 15) {
    const w = wide(y) * 0.72;
    for (let x = -w; x <= w; x += 13) (x < w * 0.1 - 2 ? lit : inside).push([x + next() * 5, y + next() * 9, x * 0.45, 0.7 + next() * 0.35]);
  }
  // down one side and up the other, as soft as the points allow
  const down = Array.from({ length: 12 }, (_, i) => -262 + i * 18.4);
  const round = [...down.map(y => [wide(y), y]), ...down.toReversed().map(y => [-wide(y), y])];
  const shape = `M0 -271${round.map(([x, y], i) => { const [bx, by] = round[i + 1] ?? [0, -271]; return `Q${n1(x)} ${n1(y)} ${n1((x + bx) / 2)} ${n1((y + by) / 2)}`; }).join('')}Z`;
  return { shape, edge: many(TUFT, edge), inside: many(TUFT, inside), lit: many(TUFT, lit) };
})();
function Cypress() {
  return (
    <>
      <Path d="M-6 -70 H6 V-50 H-6 Z" fill={P.trunkShade} />
      <Path d={CYPRESS.shape + CYPRESS.edge} fill={FIR.dark} />
      <Path d="M-2 -258 C-16 -224 -35 -176 -35 -124 C-35 -96 -28 -74 -20 -64 C-6 -60 10 -62 15 -74 C22 -112 18 -190 -2 -258 Z" fill={FIR.face} />
      <Path d={CYPRESS.inside} fill={FIR.face} />
      <Path d={CYPRESS.lit} fill={FIR.light} />
      <Path d={spot(-12, -128, 3.800) + spot(12, -168, 3.400) + spot(4, -98, 3.800)} fill="#B08A5B" />
      {/* a square pot: you look down into it */}
      <Path d="M-29 -70 H29 Q31 -70 31.500 -68 L35 -52 H-35 L-31.500 -68 Q-31 -70 -29 -70 Z" fill={P.clayLight} />
      <Path d="M-26 -66 H26 L28.500 -54 H-28.500 Z" fill={P.soilShade} />
      <Path d="M-8 -60 C-5 -64 5 -64 8 -60 V-56 H-8 Z" fill={P.trunkShade} />
      <Path d="M-31 -46 H31 L28 -3 Q27.700 0 24 0 H-24 Q-27.700 0 -28 -3 Z" fill={P.clay} />
      <Path d="M14 -46 H31 L28 -3 Q27.700 0 24 0 H6 C14 -12 17 -30 14 -46 Z" fill={P.clayShade} />
      <Path d="M-35 -54 H35 V-46 Q35 -43 32 -43 H-32 Q-35 -43 -35 -46 Z" fill={P.clay} />
      <Path d="M20 -54 H35 V-46 Q35 -43 32 -43 H15 C19 -46 21 -50 20 -54 Z" fill={P.clayShade} />
      <Path d="M-19 -33 H10 V-12 H-19 Z" fill="none" stroke={P.clayShade} strokeWidth={1.900} />
      <Path d="M-4.500 -28 C-8 -24 -8 -20 -4.500 -17 C-1 -20 -1 -24 -4.500 -28 Z" fill={P.clayLight} />
    </>
  );
}

/* ------------------------------ the sunflowers ------------------------------ */

const ring = (n: number, r0: number, long: number, half: number, by = 0): string => Array.from({ length: n }, (_, i) =>
  put(`M${-half * 0.5} ${-r0} C${-half * 1.3} ${-r0 - long * 0.45} ${-half * 0.5} ${-r0 - long * 0.88} 0 ${-r0 - long} C${half * 0.5} ${-r0 - long * 0.88} ${half * 1.3} ${-r0 - long * 0.45} ${half * 0.5} ${-r0} Z`, 0, 0, ((i + by) * 360) / n)).join('');
const PETALS_BACK = ring(15, 11, 23, 5.4, 0.5);
const PETALS = ring(15, 11, 20.5, 5.2);
const SEEDS = [5, 9].flatMap((r, k) => Array.from({ length: k ? 13 : 7 }, (_, i) => spot(Math.cos((i / (k ? 13 : 7)) * 6.283) * r, Math.sin((i / (k ? 13 : 7)) * 6.283) * r, 1.1))).join('');
function Sunflower({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s} ${s * 0.95})`}>
      <Path d={PETALS_BACK} fill="#D99B3A" />
      <Path d={PETALS} fill={P.gold} />
      <Circle cx={0} cy={0} r={14} fill={P.soilShade} />
      <Circle cx={-1} cy={-1.200} r={12.400} fill={P.soil} />
      <Path d={SEEDS} fill={P.soilLight} />
      <Circle cx={0} cy={0} r={3.400} fill={P.soilShade} />
    </G>
  );
}
const SUNLEAF = 'M0 0 C-6 -3 -15 -12 -14 -24 C-13 -32 -6 -38 0 -44 C6 -38 13 -32 14 -24 C15 -12 6 -3 0 0 Z';
function Sunflowers() {
  return (
    <>
      <Ellipse cx={0} cy={-62} rx={43.5} ry={12.5} fill={P.ironLight} />
      <Path d="M-43.5 -62 A43.5 12.5 0 0 1 43.5 -62" stroke={P.silver} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M-12 -60 C-14 -100 -6 -140 2 -178 M-18 -60 C-24 -88 -38 -104 -44 -128 M14 -60 C18 -92 36 -110 44 -138 M2 -60 C2 -78 4 -86 6 -98" stroke={P.leafShade} strokeWidth={5} strokeLinecap="round" fill="none" />
      <Path d={put(SUNLEAF, -24, -84, -74, 0.95) + put(SUNLEAF, 26, -88, 76, 0.95) + put(SUNLEAF, 2, -130, 62, 0.7)} fill={P.leafShade} />
      <Path d={put(SUNLEAF, -8, -112, -58, 0.8) + put(SUNLEAF, -14, -62, -40, 0.85) + put(SUNLEAF, 18, -62, 42, 0.85)} fill={P.leaf} />
      <Path d="M-27 -86 L-58 -94 M29 -90 L60 -97 M-11 -114 L-34 -128 M-16 -65 L-34 -86 M20 -65 L39 -86" stroke={P.leafLight} strokeWidth={1.600} strokeLinecap="round" />
      <Sunflower x={-46} y={-144} s={0.98} turn={-10} />
      <Sunflower x={47} y={-152} s={1} turn={9} />
      <Sunflower x={3} y={-192} s={1.1} />
      <Sunflower x={4} y={-108} s={0.82} turn={4} />
      {/* somebody is at work */}
      <Path d={put('M0 0 C-3 -6 -9 -7 -10 -3 C-10 0 -4 2 0 0 Z M1 -0.5 C2 -7 8 -9 10 -5 C10 -2 4 1 1 -0.5 Z', 62, -178, 10)} fill={P.pane} />
      <Ellipse cx={62} cy={-175} rx={6.500} ry={4.400} fill={P.brassLight} />
      <Path d="M59.500 -179 C58.500 -176.500 58.500 -173.500 59.500 -171 M63.500 -179.300 C64.700 -176.500 64.700 -173.500 63.500 -170.800" stroke={P.ink} strokeWidth={1.900} />
      {/* an old zinc bucket */}
      <Path d="M-44 -62 A44 12.500 0 0 0 44 -62 L37 -4 Q36.500 0 32 0 H-32 Q-36.500 0 -37 -4 Z" fill={P.silver} />
      <Path d="M22 -51.200 C35 -53.400 44 -57 44 -62 L37 -4 Q36.500 0 32 0 H10 C19 -14 24 -34 22 -51.200 Z" fill={P.silverShade} />
      <Path d="M-41.500 -42 C-20 -37 20 -37 41.500 -42 M-38.500 -16 C-20 -11 20 -11 38.500 -16" stroke={P.silverShade} strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M-34.500 -47 L-34 -38" stroke={P.silverLight} strokeWidth={4} strokeLinecap="round" />
      <Path d="M-43.500 -62 A43.500 12.500 0 0 0 43.500 -62" stroke={P.silverLight} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M-46 -54 H-40 V-45 H-46 Z M40 -54 H46 V-45 H40 Z" fill={P.silverShade} />
      <Path d="M-43 -48 C-54 -26 -50 -10 -38 -8" stroke={P.ironLight} strokeWidth={2.600} strokeLinecap="round" fill="none" />
    </>
  );
}

markArt(TallOlive, Palm, Cypress, Sunflower, Sunflowers);

export const PLANTS: Record<string, PieceArt> = {
  tallolive: { front: TallOlive },
  palm: { front: Palm },
  cypress: { front: Cypress },
  sunflowers: { front: Sunflowers },
};
