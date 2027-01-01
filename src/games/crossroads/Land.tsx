// Crossroads: the land the road runs through, drawn once. Flat shapes in two tones, like the rest of the app's art.
// Everything stands on its (x, y), and is drawn smaller the farther up the picture it stands.
// Where things stand was settled by hand, clear of every way the road could ever take (tests/games-crossroads.test.cjs
// checks that). Only the grass is scattered by numbers.

import React, { memo } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { mixColors } from '@/components/saint/theme';

import { stream } from '../day';
import type { Paint } from './colors';
import { FIRST_ROAD, LAND_H, LAND_W, near, PLACES, ROADS_ON, type Pt, type Turn } from './road';

type At = { x: number; y: number; p: Paint; s?: number; flip?: boolean };
const put = ({ x, y, s = 1, flip }: { x: number; y: number; s?: number; flip?: boolean }) => {
  const k = s * near(y);
  return `translate(${x} ${y}) scale(${flip ? -k : k} ${k})`;
};

function Tree({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={2} cy={0} rx={17} ry={4} fill={p.shadow} />
      <Path d="M-2.6 0 L-1.8 -16 H1.8 L2.8 0 Z" fill={p.trunk} />
      <Path d="M-15 -19 C-20 -27 -13 -35 -8 -34 C-7 -43 8 -45 10 -35 C17 -35 20 -25 14 -19 C10 -13 -10 -13 -15 -19 Z" fill={p.leaf} />
      <Path d="M3 -42 C8 -41.5 10 -38.5 10 -35 C17 -35 20 -25 14 -19 C11 -15 3 -14 -3 -14.6 C6 -18 11 -27 3 -42 Z" fill={p.leafDark} />
    </G>
  );
}

function Olive({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={1} cy={0} rx={18} ry={4} fill={p.shadow} />
      <Path d="M-4 0 C-1 -6 -6 -10 -2 -18 L3 -18 C0 -11 6 -7 4 0 Z" fill={p.trunk} />
      <Ellipse cx={-10} cy={-22} rx={11} ry={8} fill={p.olive} />
      <Ellipse cx={9} cy={-23} rx={12} ry={8.5} fill={p.oliveDark} />
      <Ellipse cx={-1} cy={-28} rx={12} ry={8.5} fill={p.olive} />
    </G>
  );
}

function Cypress({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={1} cy={0} rx={9} ry={2.6} fill={p.shadow} />
      <Rect x={-1.4} y={-6} width={2.8} height={6} fill={p.trunk} />
      <Path d="M0 -50 C7 -36 9 -14 0 -4 C-9 -14 -7 -36 0 -50 Z" fill={p.leaf} />
      <Path d="M0 -50 C7 -36 9 -14 0 -4 C4 -16 4 -34 0 -50 Z" fill={p.leafDark} />
    </G>
  );
}

function Bush({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={1} cy={0} rx={15} ry={3} fill={p.shadow} />
      <Path d="M-14 0 C-17 -7 -10 -12 -6 -10 C-4 -16 6 -16 7 -10 C12 -12 17 -6 14 0 Z" fill={p.leaf} />
      <Path d="M3 -14.4 C6 -13.5 7 -12 7 -10 C12 -12 17 -6 14 0 H1 C6 -3 7 -9 3 -14.4 Z" fill={p.leafDark} />
    </G>
  );
}

/** They are in every story, and they have opinions about all of it. */
function Sheep({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={0} cy={0} rx={13} ry={2.8} fill={p.shadow} />
      <Path d="M-5.5 -6 V-0.5 M-2 -5 V0 M4 -5 V0 M7 -6 V-0.5" stroke={p.face} strokeWidth={2} strokeLinecap="round" />
      <Path d="M-9 -7 C-14 -9 -12 -16 -7 -15 C-6 -20 1 -20 2 -17 C6 -20 12 -17 10.5 -13 C15 -11 12 -5 8 -6 C6 -2 0 -3 -1 -4.6 C-4 -2.6 -8 -3.6 -9 -7 Z" fill={p.wool} />
      <Path d="M8 -16.8 C11 -16.4 11.4 -14.4 10.5 -13 C15 -11 12 -5 8 -6 C6 -2 0 -3 -1 -4.6 C5 -6 9 -10 8 -16.8 Z" fill={p.woolShade} />
      <Path d="M-15 -14 C-15 -18 -9 -18.6 -8.4 -14.4 C-8 -10.6 -9.4 -7.6 -11.8 -7.6 C-14 -7.6 -15.2 -10.6 -15 -14 Z" fill={p.face} />
      <Path d="M-8.8 -15 C-6.4 -16 -5 -14.6 -5.4 -13.2 C-6.6 -12.6 -8 -13 -8.8 -15 Z" fill={p.face} />
      <Path d="M-14.6 -16 C-14.6 -20 -8.4 -20.6 -8 -16.4 C-10 -17.6 -12.6 -17.4 -14.6 -16 Z" fill={p.wool} />
      <Circle cx={-12.8} cy={-12.9} r={0.85} fill={p.wool} />
    </G>
  );
}

/** Where the road begins: a little flat-roofed house with steps up to the roof. */
function House({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={4} cy={0} rx={42} ry={6} fill={p.shadow} />
      <Path d="M-30 0 V-36 H22 V0 Z" fill={p.wall} />
      <Path d="M6 -36 H22 V0 H6 Z" fill={p.wallDark} />
      <Path d="M-32 -39 H24 V-34 H-32 Z" fill={p.wallDark} />
      <Path d="M22 0 V-34 L28 -34 V-27 H33 V-20 H38 V-12 H43 V0 Z" fill={p.wallDark} />
      <Path d="M22 -34 H28 V-31.6 H22 Z M28 -27 H33 V-24.6 H28 Z M33 -20 H38 V-17.6 H33 Z M38 -12 H43 V-9.6 H38 Z" fill={p.wall} />
      <Path d="M-15 0 V-16 C-15 -23 -3 -23 -3 -16 V0 Z" fill={p.opening} />
      <Path d="M9 -15 V-22 C9 -25.6 15 -25.6 15 -22 V-15 Z" fill={p.opening} />
      <Path d="M-20 -24 H2 L5 -18 H-23 Z" fill={p.cloth} />
      <Path d="M-15.5 -24 H-11 L-10 -18 H-15.5 Z M-6.6 -24 H-2 L0 -18 H-5.6 Z" fill={p.page} opacity={0.75} />
      <Path d="M-27 0 C-30 -4 -29 -9 -26.5 -10 H-22 C-19.5 -9 -18.5 -4 -21.5 0 Z" fill={p.cloth} />
      <Rect x={-27} y={-12} width={5.5} height={2.4} rx={1} fill={p.trunk} />
    </G>
  );
}

function Well({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={2} cy={0} rx={19} ry={4.4} fill={p.shadow} />
      <Path d="M-11 -11 V-31 M11 -11 V-31" stroke={p.trunk} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M-17 -29 L0 -40 L17 -29 Z" fill={p.cloth} />
      <Path d="M0 -40 L17 -29 H3 Z" fill={p.trunk} opacity={0.35} />
      <Path d="M0 -29 V-19" stroke={p.trunk} strokeWidth={1.2} />
      <Path d="M-3.6 -20 H3.6 L2.6 -13.6 H-2.6 Z" fill={p.trunk} />
      <Path d="M-14 -12 H14 V-3 C14 2 -14 2 -14 -3 Z" fill={p.stone} />
      <Path d="M4 -12 H14 V-3 C14 -0.6 8 0.7 2 0.8 C6 -3 6 -8 4 -12 Z" fill={p.stoneDark} />
      <Ellipse cx={0} cy={-12} rx={14} ry={3.6} fill={p.stoneDark} />
      <Ellipse cx={0} cy={-12} rx={10.6} ry={2.3} fill={p.water} />
    </G>
  );
}

function Pond({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Path d="M-46 1 C-50 -10 -26 -17 -4 -15 C20 -19 50 -13 47 0 C46 12 16 15 -6 13 C-28 16 -44 11 -46 1 Z" fill={p.seam} />
      <Path d="M-43 1 C-46 -8 -25 -14 -4 -12 C19 -16 46 -11 43.500 0 C43 10 15 12 -6 10.400 C-26 13 -41 9 -43 1 Z" fill={p.water} />
      <Path d="M-26 -3 C-20 -5 -14 -5 -8 -3 M4 3 C11 1 18 1 25 3 M-16 6 C-12 5 -7 5 -3 6" stroke={p.waterLight} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Path d="M35 7 C34 -2 35 -9 37 -15 M39 7 C39 0 41 -5 43 -10 M31 8 C30 2 29 -3 27 -7" stroke={p.leafDark} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Ellipse cx={37.200} cy={-16} rx={1.700} ry={3.800} fill={p.trunk} />
      <Ellipse cx={26.800} cy={-8} rx={1.600} ry={3.400} fill={p.trunk} />
    </G>
  );
}

function Stones({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Path d="M-9 0 C-11 -5 -6 -9 -2 -7.500 C2 -9 5 -5 4 0 Z" fill={p.stone} />
      <Path d="M-2 -7.500 C2 -9 5 -5 4 0 H-1 C2 -3 1 -6 -2 -7.500 Z" fill={p.stoneDark} />
      <Path d="M5 0 C4 -3.400 7 -5.400 9.400 -4.200 C12 -4 12.400 -1.600 11.600 0 Z" fill={p.stone} />
    </G>
  );
}

/** Where the road ends: the book, open on a stone. */
export function Book({ p, ...at }: At) {
  return (
    <G transform={put(at)}>
      <Ellipse cx={1} cy={1} rx={30} ry={5} fill={p.shadow} />
      <Path d="M-22 1 L-17 -13 H17 L23 1 Z" fill={p.stone} />
      <Path d="M5 -13 H17 L23 1 H8 Z" fill={p.stoneDark} />
      <Path d="M0 -14 C-9 -18 -20 -18 -28 -15 V-33 C-20 -36 -9 -36 0 -32 C9 -36 20 -36 28 -33 V-15 C20 -18 9 -18 0 -14 Z" fill={p.cover} />
      <Path d="M0 -16.500 C-8 -20.500 -18 -20.500 -25.500 -18 V-35 C-18 -37.500 -8 -37.500 0 -33.500 Z" fill={p.page} />
      <Path d="M0 -16.500 C8 -20.500 18 -20.500 25.500 -18 V-35 C18 -37.500 8 -37.500 0 -33.500 Z" fill={p.pageDark} />
      <Path
        d="M-21 -31.500 C-15 -33 -9 -32.400 -4 -30.400 M-21 -27.500 C-15 -29 -9 -28.400 -4 -26.400 M-21 -23.500 C-15 -25 -11 -24.600 -8 -23.600 M21 -31.500 C15 -33 9 -32.400 4 -30.400 M21 -27.500 C15 -29 9 -28.400 4 -26.400 M21 -23.500 C15 -25 9 -24.400 4 -22.400"
        stroke={p.letters}
        strokeWidth={1.300}
        fill="none"
        strokeLinecap="round"
      />
      <Path d="M9 -35.800 C10 -30 10.600 -24 9.600 -14 L12 -16.400 L14 -13.800 C14.600 -24 13.600 -30 12.400 -36 Z" fill={p.cloth} />
    </G>
  );
}

/**
 * The post at a crossroads, with a small board for each way. Once a way has been taken (`taken`), only its board is
 * still as bright as it was. The ones in `shut` have been tried, and led back here.
 */
export function Signpost({ p, turns, taken, shut, ...at }: At & { turns: readonly Turn[]; taken?: number; shut?: readonly number[] }) {
  const faint = (i: number) => ((taken === undefined ? !shut?.includes(i) : taken === i) ? 1 : 0.4);
  // the first board is the highest one, as on the big signs below the picture
  const top = -36;
  return (
    <G transform={put(at)}>
      <Ellipse cx={1} cy={0} rx={8} ry={2.4} fill={p.shadow} />
      <Path d={`M-1.9 0 L-1.5 ${top - 5} H1.6 L2 0 Z`} fill={p.post} />
      <Path d={`M0.3 0 L0.4 ${top - 5} H1.6 L2 0 Z`} fill={p.postDark} />
      {turns.map((turn, i) => {
        const y = top + i * 10.5;
        const d =
          turn === 'left'
            ? `M-15 ${y} L-10 ${y - 4.2} L10 ${y - 3.8} V${y + 4} L-10 ${y + 4.3} Z`
            : turn === 'right'
              ? `M15 ${y} L10 ${y - 4.3} L-10 ${y - 3.8} V${y + 4.1} L10 ${y + 4.2} Z`
              : `M-10.500 ${y + 4} V${y - 3.400} L-2.600 ${y - 3.600} L0 ${y - 7} L2.800 ${y - 3.600} L10.500 ${y - 3.800} V${y + 3.800} Z`;
        return (
          <G key={turn} opacity={faint(i)}>
            <Path d={d} fill={p.board} />
            <Path d={`M-6 ${y - 0.800} H5 M-4 ${y + 1.600} H7`} stroke={p.boardDark} strokeWidth={1} strokeLinecap="round" />
          </G>
        );
      })}
    </G>
  );
}

/* ------------------------------ where everything stands ------------------------------ */

type Thing = { Art: (at: At) => React.ReactElement; x: number; y: number; s?: number; flip?: boolean };
export const THINGS: readonly Thing[] = [
  // the back
  { Art: Cypress, x: 92, y: 168, s: 0.9 },
  { Art: Cypress, x: 112, y: 176 },
  { Art: Tree, x: 62, y: 192 },
  { Art: Olive, x: 606, y: 170, s: 0.9 },
  { Art: Sheep, x: 168, y: 186, s: 0.9, flip: true },
  // the middle
  { Art: Tree, x: 30, y: 262, s: 1.1 },
  { Art: Olive, x: 590, y: 262 },
  { Art: Tree, x: 618, y: 292, s: 1.1 },
  { Art: Sheep, x: 548, y: 284 },
  { Art: Well, x: 546, y: 330 },
  { Art: Bush, x: 40, y: 352 },
  { Art: Sheep, x: 76, y: 372, flip: true },
  { Art: Olive, x: 120, y: 384, s: 1.1 },
  { Art: Stones, x: 190, y: 486 },
  // the front
  { Art: Tree, x: 24, y: 470, s: 1.25 },
  { Art: Cypress, x: 612, y: 424, s: 1.1 },
  { Art: Tree, x: 586, y: 448, s: 1.2 },
  { Art: Bush, x: 262, y: 476 },
  { Art: Sheep, x: 300, y: 474 },
  { Art: Pond, x: 540, y: 520 },
  { Art: Sheep, x: 464, y: 536, s: 1.1, flip: true },
  { Art: Bush, x: 622, y: 566, s: 1.2 },
  { Art: Stones, x: 246, y: 560, s: 1.1 },
  { Art: Bush, x: 30, y: 566, s: 1.2 },
];

/** Every place a road could ever run, for keeping the grass off it. */
const everyRoad = (): number[][] => [FIRST_ROAD.mid, ...ROADS_ON.flatMap(r => [r.left.mid, r.on.mid, r.right.mid])];
export function offTheRoad(at: Pt, by: number): boolean {
  return everyRoad().every(mid => {
    for (let i = 0; i < mid.length; i += 2) if (Math.hypot(mid[i] - at.x, (mid[i + 1] - at.y) * 1.25) < by) return false;
    return true;
  });
}

type Blade = Pt & { kind: 'grass' | 'flower'; color: number };
const clear = (at: Pt): boolean =>
  at.x > 8 && at.x < LAND_W - 8 && at.y > 162 && at.y < LAND_H - 6 && offTheRoad(at, 24) && !THINGS.some(t => Math.hypot(t.x - at.x, (t.y - 8 - at.y) * 1.4) < 30) && Math.hypot(PLACES[0].x - at.x, PLACES[0].y - 22 - at.y) >= 56;
/** Grass and flowers, where no road and no thing is. They grow in little groups, with open meadow in between. */
function scatter(seed: number): Blade[] {
  const next = stream(seed);
  const out: Blade[] = [];
  const middles: Pt[] = [];
  for (let tries = 0; tries < 260 && middles.length < 19; tries++) {
    const middle = { x: 8 + next() * (LAND_W - 16), y: 166 + next() * (LAND_H - 176) };
    if (!clear(middle) || middles.some(m => Math.hypot(m.x - middle.x, (m.y - middle.y) * 1.3) < 74)) continue;
    middles.push(middle);
    const many = 3 + Math.floor(next() * 3);
    const color = Math.floor(next() * 4);
    for (let i = 0; i < many; i++) {
      const turn = (i / many + next() * 0.12) * Math.PI * 2;
      const far = (i ? 13 + next() * 9 : 0) * near(middle.y);
      const at = { x: Math.round(middle.x + Math.cos(turn) * far), y: Math.round(middle.y + Math.sin(turn) * far * 0.62) };
      // (flowers of one colour stand together)
      if (clear(at)) out.push({ ...at, kind: next() < 0.34 ? 'flower' : 'grass', color });
    }
  }
  return out.sort((a, b) => a.y - b.y);
}
const GRASS = scatter(7);

function Blades({ p }: { p: Paint }) {
  const tufts = GRASS.filter(g => g.kind === 'grass')
    .map(g => {
      // (a good deal larger toward the front)
      const k = near(g.y) ** 1.6 * 1.12;
      const r = (n: number) => Math.round(n * k * 10) / 10;
      return `M${g.x - r(3.6)} ${g.y} l${r(-1.6)} ${r(-5)} M${g.x} ${g.y} l${r(0.4)} ${r(-7.4)} M${g.x + r(3.4)} ${g.y} l${r(2)} ${r(-4.6)}`;
    })
    .join(' ');
  return (
    <G>
      <Path d={tufts} stroke={p.tuft} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      {GRASS.filter(g => g.kind === 'flower').map(g => (
        <G key={`${g.x}.${g.y}`} transform={put(g)}>
          <Path d="M0 0 V-6 M0 -1.500 L3 -4" stroke={p.tuft} strokeWidth={1.500} strokeLinecap="round" />
          <Circle cx={0} cy={-8} r={2.900} fill={p.flowers[g.color]} />
          <Circle cx={0} cy={-8} r={1.100} fill={g.color === 2 ? p.cloth : p.sun} />
        </G>
      ))}
    </G>
  );
}

/** The top edge of each field, from the back to the front: they roll down toward you, and each has a lip that catches the light. */
const FIELDS = [
  'M0 158 C90 140 170 150 252 142 C340 134 470 154 640 140',
  'M0 214 C120 196 210 222 330 206 C450 192 540 214 640 200',
  'M0 292 C90 306 200 276 320 290 C440 304 560 280 640 296',
  'M0 356 C130 340 240 372 372 352 C480 338 560 362 640 348',
  'M0 430 C110 446 250 416 380 434 C490 448 580 424 640 438',
  'M0 506 C120 490 260 520 390 502 C500 490 580 512 640 500',
];

export const Land = memo(function Land({ p, night }: { p: Paint; night: boolean }) {
  return (
    <G>
      <Defs>
        <LinearGradient id="roadSky" x1={0} y1={0} x2={0} y2={150} gradientUnits="userSpaceOnUse">
          <Stop offset={0} stopColor={p.sky} />
          <Stop offset={1} stopColor={p.skyLow} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={LAND_W} height={200} fill="url(#roadSky)" />
      {night ? (
        <G fill={p.star}>
          {[[40, 40, 1.3], [92, 74, 1], [150, 30, 1.6], [196, 92, 1], [330, 36, 1.4], [372, 82, 1], [424, 54, 1.7], [486, 28, 1.1], [520, 88, 1.3], [580, 50, 1.5], [618, 96, 1], [66, 110, 1.1], [456, 104, 1]].map(([x, y, r]) => (
            <Circle key={x} cx={x} cy={y} r={r} />
          ))}
        </G>
      ) : null}
      <Circle cx={252} cy={106} r={53} fill={p.glow} opacity={night ? 0.1 : 0.3} />
      <Circle cx={252} cy={106} r={33} fill={p.sun} />
      <Path d="M0 140 C60 104 120 108 176 132 C210 146 300 146 350 128 C420 102 500 96 560 120 C600 132 620 130 640 122 V200 H0 Z" fill={p.farther} />
      <Path d="M0 158 C70 132 130 138 190 150 C250 160 330 150 390 138 C470 124 560 136 640 148 V210 H0 Z" fill={p.far} />
      {FIELDS.map((d, i) => (
        <G key={d}>
          <Path d={`${d} V${LAND_H} H0 Z`} fill={p.fields[i]} />
          <Path d={d} stroke={mixColors(i ? p.fields[i - 1] : p.far, '#FFFFFF', night ? 0.16 : 0.33)} strokeWidth={3} fill="none" opacity={0.5} />
        </G>
      ))}
      <Blades p={p} />
      <House x={PLACES[0].x + 10} y={PLACES[0].y - 1} s={1.15} p={p} />
      {THINGS.map(({ Art, x, y, s, flip }) => (
        <Art key={`${x}.${y}`} x={x} y={y} s={s} flip={flip} p={p} />
      ))}
    </G>
  );
});

/** The land by itself, at a scale. */
export function LandPicture({ p, night, scale }: { p: Paint; night: boolean; scale: number }) {
  return (
    <Svg width={LAND_W * scale} height={LAND_H * scale} viewBox={`0 0 ${LAND_W} ${LAND_H}`}>
      <Land p={p} night={night} />
    </Svg>
  );
}
