'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// What hangs: the pilgrim's lantern on its crook, and from the beam the string lights, the dove, the stars and the chimes.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { put, spot } from '@/games/scenes/brush';

import { Fx } from '../../Fx';
import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';

const n1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ the pilgrim's lantern ------------------------------ */

/** Round stones, heaped up the way people mark a path: what you see of each from the front, and from above. */
const STONES = ([[6, -7, 14, 11], [-13, -2, 15, 13], [13, 0, 12, 10.5], [-1, 0, 10, 9]] as const).map(([x, y, a, h]) => ({
  front: `M${x - a} ${n1(y - h * 0.34)} C${x - a} ${n1(y - h * 0.84)} ${n1(x - a * 0.6)} ${y - h} ${x} ${y - h} C${n1(x + a * 0.6)} ${y - h} ${x + a} ${n1(y - h * 0.84)} ${x + a} ${n1(y - h * 0.34)} C${x + a} ${y} ${n1(x + a * 0.6)} ${y} ${x} ${y} C${n1(x - a * 0.6)} ${y} ${x - a} ${y} ${x - a} ${n1(y - h * 0.34)} Z`,
  top: spot(x - a * 0.06, y - h * 0.66, a * 0.84, h * 0.3),
}));
function Cairn({ from, to }: { from: number; to: number }) {
  return STONES.slice(from, to).map(({ front, top }, i) => (
    <G key={i}>
      <Path d={front} fill={(from + i) % 2 ? '#A99E89' : P.stoneShade} />
      <Path d={top} fill={(from + i) % 2 ? '#C9BEA8' : P.stone} />
    </G>
  ));
}
function PilgrimLantern({ lit }: { lit?: boolean }) {
  return (
    <>
      <Cairn from={0} to={1} />
      {/* the crook, cut from a crooked branch */}
      <Path d="M-4 -6 C-5 -38 -11 -70 -10 -102 C-10 -125 1 -134 12 -131.500 C22 -129 25 -119 19.500 -113 C17 -110.500 13.500 -112 14 -115.500" stroke={P.walnutShade} strokeWidth={7.400} strokeLinecap="round" fill="none" />
      <Path d="M-5 -6 C-6 -38 -12 -70 -11 -102 C-11 -124 0 -133 11 -131 C19 -129.500 22.500 -122.500 20.500 -117" stroke={P.walnutLight} strokeWidth={3.800} strokeLinecap="round" fill="none" />
      <Path d="M-9 -86 C-10.500 -82 -9.500 -79 -8 -77 M-7 -48 C-7.500 -42 -5.500 -38 -6 -33" stroke={P.walnutLine} strokeWidth={1.500} strokeLinecap="round" fill="none" opacity={0.5} />
      <Cairn from={1} to={4} />
      <Path d="M-27 -1 C-28 -6 -31 -9 -33 -10 C-29 -11 -26 -8 -25.500 -4 C-25.500 -9 -24 -13 -21 -15 C-20.500 -10 -21.500 -5 -22.500 -1 Z" fill={P.leafShade} />
      {/* the shell that everybody carries who has walked to the end */}
      <Path d="M-12.500 -73 L-4 -70.500 M-12 -69.500 L-4.500 -73.500 M-9 -70 L-11.500 -62" stroke={P.redCloth} strokeWidth={1.900} strokeLinecap="round" />
      <G transform="translate(-12 -53) rotate(5)">
        <Path d="M0 -9.500 C-4 -8 -9.500 -2 -9.500 2.500 Q-8 6.500 -5.600 5.600 Q-4 9 -2 7.400 Q0 10 2 7.400 Q4 9 5.600 5.600 Q8 6.500 9.500 2.500 C9.500 -2 4 -8 0 -9.500 Z M-3.800 -10.500 H3.800 L2.800 -7 H-2.800 Z" fill={P.linenLight} />
        <Path d="M0 -9.500 C4 -8 9.500 -2 9.500 2.500 Q8 6.500 5.600 5.600 Q4 9 2 7.400 C4 2 3 -4 0 -9.500 Z" fill={P.linenShade} />
        <Path d="M-1 -6 L-5.800 3 M-0.400 -6 L-2.200 5 M0.400 -6 L2.400 5 M1 -6 L6 3" stroke="#CBB48F" strokeWidth={1.200} strokeLinecap="round" />
      </G>
      {/* the lantern */}
      <Circle cx={19} cy={-106} r={3.600} fill="none" stroke={P.brassShade} strokeWidth={2} />
      <Path d="M8.500 -90 C8.500 -98.500 13 -103 19 -103 C25 -103 29.500 -98.500 29.500 -90 Z" fill={P.brass} />
      <Path d="M21.500 -102.800 C26.500 -101.800 29.500 -97.500 29.500 -90 H23 C24.300 -95 24 -99.500 21.500 -102.800 Z" fill={P.brassShade} />
      <Path d="M17.800 -100.500 H20.200 V-98 H22.700 V-95.700 H20.200 V-92.300 H17.800 V-95.700 H15.300 V-98 H17.800 Z" fill={lit ? '#FFE9A8' : P.walnutLine} />
      <Path d="M8.500 -88 H29.500 L28.300 -61 H9.700 Z" fill={lit ? '#FFE3A0' : P.pane} />
      <Path d="M22.500 -88 H29.500 L28.300 -61 H21 C23.500 -69 24 -79 22.500 -88 Z" fill={lit ? '#F6C877' : P.paneShade} />
      <Path d="M15.400 -61 V-68 Q19 -70.500 22.600 -68 V-61 Z" fill={P.wax} />
      <Path d="M19 -69 V-71.500" stroke={P.iron} strokeWidth={1.600} strokeLinecap="round" />
      <Path d="M8.500 -88 L9.700 -61 M29.500 -88 L28.300 -61" stroke={P.brassShade} strokeWidth={2.400} strokeLinecap="round" />
      <Path d="M6.500 -91 H31.500 Q33 -91 33 -89.200 Q33 -87.200 31.500 -87.200 H6.500 Q5 -87.200 5 -89.200 Q5 -91 6.500 -91 Z" fill={P.brassLight} />
      <Path d="M7 -62 H31 Q33 -62 33 -59 Q33 -55.500 30 -55.500 H8 Q5 -55.500 5 -59 Q5 -62 7 -62 Z" fill={P.brass} />
      <Path d="M24.500 -62 H31 Q33 -62 33 -59 Q33 -55.500 30 -55.500 H21 C24 -57 25 -59.500 24.500 -62 Z" fill={P.brassShade} />
      {/* (last, so that all the rest is one picture) */}
      {lit ? (
        <Fx kind="artFlicker" ox={19} oy={-70.500}>
          <Path d="M19 -84.500 C23.300 -78.600 24.500 -75.800 23.400 -73.200 C22.300 -70.600 15.700 -70.600 14.600 -73.200 C13.500 -75.800 14.700 -78.600 19 -84.500 Z" fill={P.flame} />
          <Path d="M19.300 -78.500 C21.500 -75.600 21.600 -74 20.800 -72.700 C20.100 -71.700 17.900 -71.700 17.200 -72.700 C16.400 -74 17.700 -75.600 19.300 -78.500 Z" fill={P.flameHeart} />
        </Fx>
      ) : null}
    </>
  );
}

/* ------------------------------ the string lights ------------------------------ */

/** Two loops of wire, from one end of the beam to a nail in the middle and on to the other end. */
const ENDS = [-236, 2, 236];
const DROOP = 52;
const BULBS = [0, 1].flatMap(i =>
  [0.09, 0.255, 0.42, 0.58, 0.745, 0.91].map(u => ({ x: n1(ENDS[i] + (ENDS[i + 1] - ENDS[i]) * u), y: n1(DROOP * 4 * u * (1 - u)) })),
);
/** One of them has never worked. Nobody minds. */
const DEAD = 8;
const KINDS = ['gold', 'rose', 'blue'] as const;
const GLASS = { gold: ['#FFCF74', '#DDBE84'], rose: ['#F8B09F', '#D9AEA2'], blue: ['#A6D2EC', '#A9C2D0'] } as const;
/** Where a lit bulb is brightest: its own colour, lighter. (White in there makes a ring of it.) */
const HEART = { gold: '#FFE2A2', rose: '#FCCDC1', blue: '#C9E5F6' } as const;
const bulbs = (d: string, which: (i: number) => boolean) => BULBS.map(({ x, y }, i) => (which(i) ? put(d, x, y) : '')).join('');
const BULB = 'M-3 6.500 C-4.500 9.500 -8.500 12 -8.500 17.500 C-8.500 22.500 -4.700 25.800 0 25.800 C4.700 25.800 8.500 22.500 8.500 17.500 C8.500 12 4.500 9.500 3 6.500 Z';
const STRING = {
  wire: `M${ENDS[0]} 0 Q${(ENDS[0] + ENDS[1]) / 2} ${DROOP * 2} ${ENDS[1]} 0 Q${(ENDS[1] + ENDS[2]) / 2} ${DROOP * 2} ${ENDS[2]} 0`,
  caps: bulbs('M-3.700 0.500 C-3.700 -1.800 3.700 -1.800 3.700 0.500 L3.300 8 L-3.300 8 Z', () => true),
  glass: KINDS.map((kind, k) => ({
    kind,
    on: bulbs(BULB, i => i % 3 === k && i !== DEAD),
    off: bulbs(BULB, i => i % 3 === k),
    hearts: BULBS.map(({ x, y }, i) => (i % 3 === k && i !== DEAD ? spot(x, y + 17.5, 4.6, 5) : '')).join(''),
  })),
  dead: put(BULB, BULBS[DEAD].x, BULBS[DEAD].y),
  shine: (which: (i: number) => boolean) => bulbs('M-5 18 C-5 15 -4 13 -2.500 11.500', which),
};
const SHINE = { all: STRING.shine(() => true), dead: STRING.shine(i => i === DEAD) };
function StringLights({ lit }: { lit?: boolean }) {
  return (
    <>
      <Path d={STRING.wire} stroke="#5C5748" strokeWidth={2.400} strokeLinecap="round" fill="none" />
      {STRING.glass.map(({ kind, on, off }) => <Path key={kind} d={lit ? on : off} fill={GLASS[kind][lit ? 0 : 1]} />)}
      {lit ? <Path d={STRING.dead} fill={GLASS[KINDS[DEAD % 3]][1]} /> : null}
      {lit ? STRING.glass.map(({ kind, hearts }) => <Path key={kind} d={hearts} fill={HEART[kind]} />) : null}
      <Path d={lit ? SHINE.dead : SHINE.all} stroke={P.linenLight} strokeWidth={1.900} strokeLinecap="round" fill="none" opacity={0.75} />
      <Path d={STRING.caps} fill="#4A4639" />
      <Path d={ENDS.map(x => spot(x, 1, 3.4)).join('')} fill={P.iron} />
    </>
  );
}

/* ------------------------------ the dove ------------------------------ */

/** A feather of thin wood, `long` from where they are all held together to its round end. */
const feather = (long: number, wide: number) => `M0 0 C${n1(-wide * 0.3)} ${n1(-long * 0.3)} ${n1(-wide * 0.62)} ${n1(-long * 0.55)} ${n1(-wide * 0.5)} ${n1(-long + wide * 0.45)} C${n1(-wide * 0.42)} ${-long} ${n1(wide * 0.42)} ${-long} ${n1(wide * 0.5)} ${n1(-long + wide * 0.45)} C${n1(wide * 0.62)} ${n1(-long * 0.55)} ${n1(wide * 0.3)} ${n1(-long * 0.3)} 0 0 Z`;
type Feathers = readonly (readonly [turn: number, long: number, wide: number])[];
/** Opened like a fan: every second one a tone darker and lying under the others, so that you can count them. */
const fan = (x: number, y: number, list: Feathers) => ({
  even: list.filter((_, i) => i % 2 === 0).map(([t, l, w]) => put(feather(l, w), x, y, t)).join(''),
  odd: list.filter((_, i) => i % 2 === 1).map(([t, l, w]) => put(feather(l, w), x, y, t)).join(''),
});
const FAR = fan(-12, 42, [[-64, 30, 6.6], [-54, 33.500, 9], [-44, 36, 6.8], [-34, 38, 9.5], [-24, 39.500, 7], [-14, 40.500, 9.5], [-4, 41, 7]]);
const NEAR = fan(-3, 47, [[4, 45, 7.6], [14, 46.500, 10.500], [24, 47, 7.8], [34, 46, 10.500], [44, 43.500, 7.6], [54, 40, 10], [64, 35.500, 7]]);
const TAIL = fan(17, 48, [[68, 27, 6.6], [79, 30, 9.5], [90, 31.500, 7.2], [101, 30.500, 9.5], [112, 27.500, 6.6]]);
/** Cut from one piece of wood and fanned out, as they hang in old kitchens. It brings a twig of olive. */
function HangingDove() {
  return (
    <>
      <Path d={FAR.odd} fill="#BFBBB8" />
      <Path d={FAR.even} fill="#D3CFCA" />
      <Path d="M0 0 C-1 10 -2 22 -3 36" stroke="#B9A88A" strokeWidth={1.700} strokeLinecap="round" fill="none" />
      <Path d={TAIL.odd} fill="#DDD7CE" />
      <Path d={TAIL.even} fill="#FFFDF8" />
      <Path d="M-40 36 C-40 28 -32 24 -25 27.500 C-18 31 -9 35 4 37 C14 38.500 22 42 28 47 C22 58 9 66 -7 65 C-23 64 -35 54 -39 44 C-40 41.500 -40.300 39 -40 36 Z" fill="#FFFDF8" />
      <Path d="M28 47 C22 58 9 66 -7 65 C-18 64.300 -27 59.500 -33 53 C-18 58.500 8 57.500 28 47 Z" fill="#DFD9CF" />
      <Path d={NEAR.odd} fill="#E0DBD3" />
      <Path d={NEAR.even} fill="#FFFFFF" />
      {/* held together by a peg */}
      <Path d="M-3 36 C4 36 10 39 13 45 C8 49 0 50 -6 48 C-7 43 -6 39 -3 36 Z" fill="#FFFDF8" />
      <Circle cx={0.500} cy={43.500} r={2.100} fill="#CBB48F" />
      <Path d="M-40 35.500 C-43 35.500 -46.500 37 -48 39.500 C-45 41.500 -41.500 41.500 -39.200 41 Z" fill={P.beak} />
      <Circle cx={-32.500} cy={34.500} r={2.300} fill={P.ink} />
      <Path d="M-46.500 40 C-47 46 -45 52 -41 57" stroke={P.leafShade} strokeWidth={1.900} strokeLinecap="round" fill="none" />
      <Path d="M-46.500 45 C-51 43 -54 45 -55 49 C-51 50.500 -47.500 49 -46.500 45 Z M-45 50 C-41.500 46.500 -37.500 47 -35.500 50 C-38.500 53 -42.500 53.500 -45 50 Z M-43.500 53.500 C-48 53 -50.500 55.500 -50.500 59.500 C-46.500 60 -43.500 57.500 -43.500 53.500 Z" fill={P.leaf} />
    </>
  );
}

/* ------------------------------ the star mobile ------------------------------ */

/** A star folded from paper: each of its ten sides is light, plain or dark, by how it is turned to the light. */
function star(cx: number, cy: number, r: number, turn = 0) {
  const at = (i: number) => {
    const a = ((i * 36 + turn - 90) * Math.PI) / 180;
    const d = i % 2 ? r * 0.5 : r;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d] as const;
  };
  const sides = { light: '', plain: '', dark: '' };
  for (let i = 0; i < 10; i++) {
    const [[ax, ay], [bx, by]] = [at(i), at((i + 1) % 10)];
    const [ux, uy] = [by - ay, ax - bx]; // outwards, across its edge
    const lit = (ux * -0.55 + uy * -0.83) / Math.hypot(ux, uy);
    sides[lit > 0.3 ? 'light' : lit > -0.35 ? 'plain' : 'dark'] += `M${n1(cx)} ${n1(cy)} L${n1(ax)} ${n1(ay)} L${n1(bx)} ${n1(by)} Z`;
  }
  return sides;
}
const GOLD_STARS = [star(-42, 46, 14, -8), star(42, 39, 12.5, 10)];
const PALE_STAR = star(0, 66, 16, 4);
const facets = (list: ReturnType<typeof star>[], side: 'light' | 'plain' | 'dark') => list.map(s => s[side]).join('');
function StarMobile() {
  return (
    <>
      <Path d="M-42 15 V34 M42 15 V28 M0 6 V52" stroke="#B9A88A" strokeWidth={1.600} strokeLinecap="round" />
      <Path d="M-50 18 Q0 1 50 18" stroke={P.walnutShade} strokeWidth={5.600} strokeLinecap="round" fill="none" />
      <Path d="M-50 16.800 Q0 -0.200 50 16.800" stroke={P.walnutLight} strokeWidth={2.600} strokeLinecap="round" fill="none" />
      <Circle cx={0} cy={5} r={4.600} fill={P.brass} />
      <Path d={spot(-42, 26, 3) + spot(42, 22, 3) + spot(0, 30, 3)} fill={P.rose} />
      <Path d={spot(0, 37, 2.4)} fill={P.blue} />
      {/* a rim in their own colour makes the points round */}
      <Path d={facets(GOLD_STARS, 'plain') + facets(GOLD_STARS, 'light') + facets(GOLD_STARS, 'dark')} fill="#E0AC47" stroke="#E0AC47" strokeWidth={2.600} strokeLinejoin="round" />
      <Path d={facets(GOLD_STARS, 'light')} fill="#FBDC93" />
      <Path d={facets(GOLD_STARS, 'plain')} fill={P.gold} />
      <Path d={facets(GOLD_STARS, 'dark')} fill="#DDA53E" />
      <Path d={facets([PALE_STAR], 'plain') + facets([PALE_STAR], 'light') + facets([PALE_STAR], 'dark')} fill="#EAD6AE" stroke="#EAD6AE" strokeWidth={2.600} strokeLinejoin="round" />
      <Path d={facets([PALE_STAR], 'light')} fill="#FFF8E8" />
      <Path d={facets([PALE_STAR], 'plain')} fill="#F7E8C6" />
      <Path d={facets([PALE_STAR], 'dark')} fill="#DFC797" />
    </>
  );
}

/* ------------------------------ the chimes ------------------------------ */

const MINT = { light: '#CBE9DA', face: '#9DD0B8', shade: '#74AE93' };
const TUBES = [[-20, 33, 34], [-8.5, 37, 42], [8.5, 37, 36], [20, 33, 27]] as const;
const TUBE = {
  strings: TUBES.map(([x, y]) => `M${x} ${y - 8} V${y + 2}`).join(' '),
  face: TUBES.map(([x, y, long]) => `M${x - 3.6} ${y} H${x + 3.6} V${y + long - 2} Q${x + 3.6} ${y + long} ${x} ${y + long} Q${x - 3.6} ${y + long} ${x - 3.6} ${y + long - 2} Z`).join(' '),
  shade: TUBES.map(([x, y, long]) => `M${x + 1} ${y} H${x + 3.6} V${y + long - 2} Q${x + 3.6} ${y + long} ${x + 0.4} ${y + long} Q${x + 1.4} ${y + long - 6} ${x + 1} ${y} Z`).join(' '),
  tops: TUBES.map(([x, y]) => spot(x, y, 3.6, 1.5)).join(''),
  shine: TUBES.map(([x, y, long]) => `M${x - 1.700} ${y + 5} V${y + long * 0.55}`).join(' '),
};
function Chimes() {
  return (
    <>
      <Path d="M0 24 V80" stroke="#B9A88A" strokeWidth={1.600} strokeLinecap="round" />
      <Path d={TUBE.strings} stroke="#B9A88A" strokeWidth={1.600} strokeLinecap="round" />
      <Path d={TUBE.face} fill={MINT.face} />
      <Path d={TUBE.shade} fill={MINT.shade} />
      <Path d={TUBE.tops} fill={MINT.light} />
      <Path d={TUBE.shine} stroke={MINT.light} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M0 1 L-24 18 M0 1 L24 18 M0 1 V21" stroke={P.brassShade} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M-28 19 H28 V23 C28 34 -28 34 -28 23 Z" fill={P.walnut} />
      <Path d="M11 22 H28 V23 C28 27 19 30.300 8 31 C11.500 29 12.500 25.500 11 22 Z" fill={P.walnutShade} />
      <Ellipse cx={0} cy={19} rx={28} ry={8.400} fill={P.walnutLight} />
      <Circle cx={0} cy={3} r={3.400} fill={P.brass} />
      <Circle cx={0} cy={56} r={5.800} fill={P.brass} />
      <Path d="M3 51 A5.800 5.800 0 1 1 -4.600 59.500 A7 7 0 0 0 3 51 Z" fill={P.brassShade} />
      {/* a small fish, to catch the wind */}
      <Path d="M-11 84 C-7 78.500 2 78 7 82.500 L12 79 C11 82 11 86 12 89 L7 85.500 C2 90 -7 89.500 -11 84 Z" fill={P.walnut} />
      <Path d="M-11 84 C-7 89.500 2 90 7 85.500 L12 89 C11.300 87 11 85.500 11 84 C4 86.500 -4 86.500 -11 84 Z" fill={P.walnutShade} />
      <Circle cx={-6} cy={83} r={1.200} fill={P.walnutLine} />
    </>
  );
}

markArt(Cairn, PilgrimLantern, StringLights, HangingDove, StarMobile, Chimes);

export const AIR_ART: Record<string, PieceArt> = {
  pilgrimlantern: { front: PilgrimLantern },
  lights: { front: StringLights },
  dove: { front: HangingDove },
  mobile: { front: StarMobile },
  chimes: { front: Chimes },
};
