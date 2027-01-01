// Two by Two: the harbour where the ark is being loaded. Scaffolding with the last of the hay on it, a sack going up on a
// rope, a ramp, and along the far hill everybody who is still on the way, two by two, the tortoises last. Behind them the
// clouds have begun to pile up, in a friendly way. In the evening one lantern is enough to work by. Won: the rain has
// passed. The harbour is gone, the sea is wide and calm, there is a rainbow, and the dove has found a leaf.
//
// The game draws the ark itself, in the middle, so the middle is water. `sea` is how far down its water begins.

import React from 'react';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { BRIGHT, paintFor, type Paint } from '../paint';
import { put, spot } from './brush';
import { caps, masses, mirrored, type Masses } from './foliage';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  hillFar: '#C4D9D5',
  hill: '#AECBB6',
  hillLight: '#BDD5BE',
  near: '#C2CE9A',
  nearShade: '#AEBF86',
  sand: '#EFDDB9',
  queue: '#66897B',
  first: '#55776B',
  cloud: '#F8FCFB',
  cloudBack: '#E9F2F3',
  cloudShade: '#D2E2E8',
  low: '#FBE7C2',
  hay: '#E9C873',
  hayLight: '#F4DC96',
  hayShade: '#CDA24E',
  sack: '#EAD6AE',
  sackShade: '#CDB283',
  rope: '#9A7448',
  isle: '#9DBFC4',
  isleFar: '#BBD5D8',
  track: '#D9DCC0',
  bush: '#8FAE8E',
};
const NIGHT: typeof DAY = {
  hillFar: '#2B3E66',
  hill: '#223858',
  hillLight: '#294263',
  near: '#27465A',
  nearShade: '#1F3A4F',
  sand: '#34496A',
  queue: '#0F1931',
  first: '#0F1931',
  cloud: '#3A4F82',
  cloudBack: '#314474',
  cloudShade: '#283962',
  low: '#4A5F96',
  hay: '#B7934F',
  hayLight: '#D0AE6A',
  hayShade: '#836536',
  sack: '#B9A683',
  sackShade: '#877757',
  rope: '#7A5E4C',
  isle: '#1F3556',
  isleFar: '#293E66',
  track: '#3A5170',
  bush: '#1A3148',
};
type Tones = typeof DAY;

const n1 = (v: number) => Math.round(v * 10) / 10;
/** A line of gentle waves from one side to the other, `len` long and `up` high. */
function waves(y: number, len: number, up: number, from: number): string {
  let d = `M${-from} ${y}`;
  for (let x = -from; x < 400; x += len) d += `q${len / 4} ${-up} ${len / 2} 0t${len / 2} 0`;
  return d;
}
/** Short strokes of light on the water: across, down, how long. */
const strokes = (list: readonly (readonly [number, number, number])[]) => list.map(([x, y, w]) => `M${n1(x - w / 2)} ${y}h${w}`).join('');

/* ------------------------------ everybody who is still on the way ------------------------------ */

/** Each stands on (0, 0) and looks to the left: its shape, and what is too thin to be a shape (horns, tails, legs). */
const WHO = {
  giraffe: ['M-5.6 0 L-4 0 L-3.2 -9.6 L-2.4 0 L-0.8 0 L-1 -10.4 C1 -9.8 3.2 -9.8 4.8 -10.6 L5 0 L6.6 0 L7 -7.6 L8.2 0 L9.8 0 L8.8 -11 C9.4 -14.4 8 -16.8 5 -17.4 C2.2 -18 -0.4 -18.8 -2 -21.4 C-4 -24.8 -5.2 -28 -6.2 -31.6 C-7.4 -33 -9.4 -32.6 -10.6 -31.4 C-12 -30.6 -13.6 -29.8 -14.2 -28.8 C-14.2 -27.4 -12.6 -27 -9.4 -28 C-8.8 -23.4 -7.8 -18.6 -5.8 -14 Z', 'M-7.2 -32 L-7 -34.6 M-8.8 -32.2 L-9 -34.6 M8.6 -14 C10.4 -12.4 10.4 -10 10.2 -8'],
  camel: ['M-7.4 0 L-5.4 0 L-4.8 -7.6 L-3.8 0 L-1.8 0 L-2 -8.4 C0.4 -7.6 3.4 -7.6 5.6 -8.6 L5.8 0 L7.8 0 L8.2 -6.4 L9.4 0 L11.4 0 L10.2 -9.6 C11 -12 10.2 -14.2 8 -15 C7 -18.4 4.6 -21 2.2 -21 C-0.4 -21 -2.4 -18 -3.8 -15 C-6 -13.8 -8 -12.2 -9.4 -13 C-10.8 -13.8 -10 -16.6 -10.2 -19 C-10.6 -21 -13 -21 -14.6 -20 C-16.2 -19.2 -17.4 -18 -16.8 -17 C-16 -16.2 -14.4 -16.8 -13.2 -16.8 C-13.6 -13.4 -13 -10.2 -10.6 -9 C-9.4 -8.4 -8.4 -8.2 -7.8 -8 Z', 'M10.2 -13 C11.8 -11.6 12 -9.6 11.8 -8'],
  ostrich: ['M-1 -7.6 C-3 -9 -4.2 -11 -4.4 -13.6 C-5.8 -16.4 -6 -19.4 -5 -22 C-5.8 -22.2 -7.2 -22 -8.8 -22.2 C-9.2 -23 -8 -23.6 -6.8 -24.2 C-5.4 -25.6 -3 -25.2 -2.6 -23.2 C-2.4 -20.6 -2.8 -18 -1.6 -16 C1 -18.2 5.6 -18 8 -15.8 C9.4 -16.2 10.8 -16 12 -15.2 C11.2 -14.4 11.4 -13.4 10.6 -12.6 C9.4 -9.8 6.4 -7.4 3 -7.2 C1.4 -7.1 0 -7.2 -1 -7.6 Z', 'M1 -8 L-0.6 0 L-2.6 0 M4 -8 L5.4 -4 L4.2 0 L2.4 0'],
  lion: ['M-5 0 L-2.2 0 L-1.6 -5.2 C0.6 -4.8 3.4 -4.8 5.4 -5.6 L6 0 L8.8 0 L9 -6.4 C10.2 -8 9.8 -10.4 7.8 -11 C4.8 -11.8 2.4 -11.4 0 -11.6 C0.2 -14 -1.6 -16.2 -3.6 -16.4 C-4.8 -18.4 -8 -18.6 -9.6 -17 C-11.8 -17.4 -13.8 -15.4 -13.4 -13.2 C-14.6 -12.4 -14.8 -11 -14.4 -10 C-15.8 -9.4 -16.4 -7.8 -15.4 -6.8 C-14.6 -6 -13 -6 -12.2 -6 C-11.6 -4.2 -9.4 -3.4 -7.8 -4.2 C-7 -3.6 -6 -3.6 -5.2 -4.2 Z', 'M8.6 -9.4 C12 -8.6 13.8 -10.8 13.6 -13.6 M13.2 -13.4 L14 -14.2'],
  stag: ['M-5.4 0 L-4 0 L-3.4 -7.6 L-2.4 0 L-1 0 L-1 -8 C1 -7.4 3 -7.4 4.8 -8 L5.2 0 L6.6 0 L7 -6 L8.2 0 L9.6 0 L8.6 -9.4 C9.6 -10.6 10 -12 10 -13.4 C9 -13 8 -13.2 7 -13.2 C3.4 -13.4 0.4 -13 -1.8 -13.6 C-3.2 -14.6 -4 -16 -4.2 -17.8 C-5 -19 -6.6 -18.8 -7.8 -17.8 C-9 -17 -10.2 -16.6 -10 -15.8 C-9.8 -14.8 -8.4 -14.8 -7 -15 C-6.8 -12.6 -6.2 -10.4 -5 -8.8 Z', 'M-5.2 -18 C-4.6 -20.4 -3 -22 -0.8 -23 M-4.4 -20 C-5 -21.6 -4.8 -23 -4.2 -24.2 M-3 -21.6 C-3 -22.8 -2.6 -23.8 -2 -24.6 M-6.4 -18.4 C-7.6 -20 -8.4 -21.6 -8.4 -23.6 M-7.4 -20 C-8.6 -20.4 -9.8 -21.2 -10.4 -22.2'],
  kangaroo: ['M-4 0 L2.6 0 C3 -1.2 1.8 -1.8 0.8 -2 C3.2 -3 4.6 -4.6 5.4 -6.4 C7.4 -3.4 10.4 -1.2 14.6 -0.4 C15.4 -0.4 15.6 -1.6 14.6 -1.8 C10.8 -3.2 8.6 -6.8 6.8 -11 C5.4 -14 2.4 -15 0.2 -15.4 C-0.6 -17.2 -1 -19.4 -2.2 -21.4 C-3.2 -21.6 -3.4 -20 -3.6 -18.8 C-5.4 -18.8 -7.4 -17.6 -8.2 -16.2 C-7.8 -15 -6 -14.8 -4.4 -15 C-4.2 -13 -4.2 -11.6 -6 -10 C-6.2 -9.2 -5.2 -8.6 -4.4 -9 C-3 -9.6 -2 -10.2 -1.2 -11 C-1.8 -8 -2.2 -5 -2 -2.2 C-3.4 -1.8 -4.4 -1 -4 0 Z', ''],
  pig: ['M-5 0 L-2.6 0 L-2.4 -2.8 C0 -2.4 2.4 -2.4 4.2 -2.8 L4.4 0 L6.8 0 L7 -4 C8.4 -6.4 7.6 -9.6 4.8 -10.4 C1.6 -11.2 -2.4 -11 -5 -10 L-7.6 -11.4 L-8 -9 C-9 -8 -9.4 -7.2 -11.4 -7 L-11.4 -4.4 C-10 -3.4 -7.4 -3 -5.6 -3.2 Z', 'M7.4 -8 C9.4 -7.6 9.4 -9.6 8.4 -9.8'],
  rabbit: ['M-4.2 0 L3.6 0 C6 -1 6 -4.6 3.8 -5.8 C2.2 -6.6 0.4 -6.2 -0.8 -5.4 C-0.6 -7 -0.4 -9.6 -1.4 -11.4 C-2.4 -12.2 -3.2 -11 -3.2 -9.6 L-3.2 -7.2 C-5 -6.8 -6.4 -5.4 -6.2 -4 C-6 -3 -4.8 -2.6 -3.8 -2.4 C-4 -1.6 -4.8 -0.8 -4.2 0 Z', ''],
  tortoise: ['M-5.4 0 L-2.8 0 L-2.6 -1.4 L2.6 -1.4 L2.8 0 L5.4 0 L5.6 -1.8 C6.6 -1.8 7.4 -1.2 8.2 -1 C8 -2 7.2 -2.8 6.4 -3.2 C5.8 -6.4 3 -8 0 -8 C-3 -8 -5.4 -6.4 -6 -3.8 C-7.4 -5.2 -9.8 -5.2 -10.4 -3.6 C-10.6 -2 -8.8 -1.4 -5.8 -1.8 Z', ''],
} as const;
type Who = keyof typeof WHO;

/** How high the far hill is at `x`, above the water. The line of animals walks along it. */
const CREST = [[-10, 93], [30, 96], [70, 101], [110, 107], [150, 111.500], [190, 113.500], [230, 113], [270, 110], [310, 105], [350, 100], [400, 95]] as const;
function crest(x: number): number {
  let i = 0;
  while (i < CREST.length - 2 && x > CREST[i + 1][0]) i++;
  const [[x0, y0], [x1, y1]] = [CREST[i], CREST[i + 1]];
  return -(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
}
/** From the front of the line to its end: who, where, and how big. Those at the end still have a long way to come. */
const LINE: readonly (readonly [Who, number, number])[] = [
  ['camel', 78, 0.84], ['camel', 104, 0.84],
  ['lion', 133, 0.8], ['lion', 156, 0.78],
  ['ostrich', 180, 0.74], ['ostrich', 196, 0.72],
  ['stag', 219, 0.7], ['stag', 236, 0.68],
  ['kangaroo', 256, 0.66], ['kangaroo', 272, 0.64],
  ['pig', 293, 0.64], ['pig', 307, 0.62],
  ['rabbit', 322, 0.62], ['rabbit', 330, 0.6],
  ['tortoise', 360, 0.62], ['tortoise', 374, 0.6],
];
const line = (part: 0 | 1) => LINE.map(([who, x, s]) => put(WHO[who][part], x, crest(x) + 0.6, 0, s)).join('');
const QUEUE = { shapes: line(0), thin: line(1) };
/** The first pair is on the ramp already. */
const FIRST = [0, 1].map(i => WHO.giraffe[i]).map(d => put(mirrored(d), 13, -86.500, 0, 1.06) + put(mirrored(d), 41, -75, 0, 1.06));

/* ------------------------------ clouds ------------------------------ */

/** How far across and up from the foot of the cloud, and how big each puff is. */
const BACK: Masses = [[-46, -62, 27], [-16, -86, 29], [18, -99, 27], [48, -84, 30], [78, -58, 28], [0, -58, 40], [42, -48, 40], [104, -32, 26], [-74, -34, 24]];
const FRONT: Masses = [[-112, -12, 15], [-90, -19, 20], [-62, -25, 24], [-30, -31, 28], [6, -29, 30], [42, -36, 32], [80, -27, 28], [112, -15, 22]];
const CLOUD = {
  back: masses(BACK),
  backLight: masses(BACK, -3.500, -4, 0.9),
  front: `${masses(FRONT)}M-120 -14H130V16H-120Z`,
  frontLight: masses(FRONT, -3, -3.500, 0.9),
  /** The side of each puff that looks to the sun. */
  sunny: caps(BACK.slice(0, 5), 0.84),
};

/** A small cloud with a flat foot, 50 wide. */
function Puff({ x, y, s, c }: { x: number; y: number; s: number; c: Tones }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-20 8 C-27 8 -27 -1 -19 -2 C-18 -9 -9 -12 -4 -7 C0 -16 15 -15 16 -5 C25 -6 28 8 19 8 Z" fill={c.cloud} />
      <Path d="M-20 8 C-23.500 8 -25 5.800 -24.800 3.400 C-16 6 -8 2.600 -2 4.400 C6 6.600 16 4 23.600 1.600 C24 5 22.500 8 19 8 Z" fill={c.cloudShade} />
    </G>
  );
}

/* ------------------------------ what is on the quay ------------------------------ */

function Hay({ x, y, s = 1, c }: { x: number; y: number; s?: number; c: Tones }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-15 -14.500 Q-15 -17.500 -12 -17.500 H12 Q15 -17.500 15 -14.500 V-3 Q15 0 12 0 H-12 Q-15 0 -15 -3 Z" fill={c.hay} />
      <Path d="M-15 -12.600 V-14.500 Q-15 -17.500 -12 -17.500 H12 Q15 -17.500 15 -14.500 V-12.600 Z" fill={c.hayLight} />
      <Path d="M10.500 -17.500 H12 Q15 -17.500 15 -14.500 V-3 Q15 0 12 0 H-12 Q-14 0 -14.700 -1.500 C0 -1 10 -3 10.500 -17.500 Z" fill={c.hayShade} opacity={0.6} />
      <Path d="M-11 -8.500 H-8 M-3.500 -5.500 H1 M3 -9.500 H6 M-2 -11 H0.500 M-10 -4 H-8 M15 -9 L17.500 -10.500 M-15 -5 L-17.500 -4 M-6 -17.500 L-7.500 -20 M5 -17.500 L7.500 -19.500" stroke={c.hayShade} strokeWidth={1.2} strokeLinecap="round" />
      <Path d="M-6.500 -17.500 V0 M6.500 -17.500 V0" stroke={c.rope} strokeWidth={1.3} />
    </G>
  );
}

function Sack({ x, y, s = 1, turn = 0, c }: { x: number; y: number; s?: number; turn?: number; c: Tones }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Path d="M-8 0 C-12 -1 -12 -10 -6.500 -14.500 C-8 -17 -6 -19.500 -3.500 -18.500 C-1.500 -20.500 1.500 -20.500 3.500 -18.500 C6 -19.500 8 -17 6.500 -14.500 C12 -10 12 -1 8 0 Z" fill={c.sack} />
      <Path d="M3 -14.500 H6.500 C12 -10 12 -1 8 0 H-5 C4 -1.500 7 -8 3 -14.500 Z" fill={c.sackShade} />
      <Path d="M-6 -14.300 H6" stroke={c.rope} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M-4.500 -10.500 C-5.800 -8.500 -6 -6.500 -5.600 -4.500" stroke={c.sackShade} strokeWidth={1.2} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** Poles lashed together, two floors of planks, and a beam with a pulley. Everything on it is going aboard. */
function Scaffold({ c, p }: { c: Tones; p: Paint }) {
  const poles = 'M322 8V-121M352 8V-164M386 8V-121';
  return (
    <>
      <Path d="M322 -70L352 -108M352 -70L386 -108M322 -2L352 -62M386 -2L352 -62" stroke={p.woodShade} strokeWidth={2.6} strokeLinecap="round" />
      <Path d={poles} stroke={p.woodShade} strokeWidth={5} strokeLinecap="round" />
      <Path d="M321 8V-121M351 8V-164M385 8V-121" stroke={p.wood} strokeWidth={3} strokeLinecap="round" />
      {/* the beam, and what hangs from it */}
      <Path d="M352 -136L332 -155" stroke={p.woodShade} strokeWidth={3.400} strokeLinecap="round" />
      <Path d="M298 -157H360" stroke={p.woodShade} strokeWidth={5.400} strokeLinecap="round" />
      <Path d="M298 -158H360" stroke={p.woodLight} strokeWidth={2.600} strokeLinecap="round" />
      <Path d="M304 -150V-133M304 -150L349 -122" stroke={c.rope} strokeWidth={1.4} fill="none" />
      <Circle cx={304} cy={-151} r={4} fill={p.woodLine} />
      <Circle cx={304} cy={-151} r={1.500} fill={p.woodLight} />
      <Sack x={304} y={-113} s={1.04} c={c} />
      {/* the floors */}
      <Path d="M314 -116H402V-110.500H314Z M314 -73H402V-67.500H314Z" fill={p.woodLight} />
      <Path d="M314 -111.500H402V-108.500H314Z M314 -68.500H402V-65.500H314Z" fill={p.woodShade} />
      <Hay x={369} y={-116} c={c} />
      <Sack x={336} y={-116} s={0.9} c={c} />
      <Path d="M319 -112L325 -118M319 -118L325 -112M349 -112L355 -118M349 -118L355 -112M383 -112L389 -118M383 -118L389 -112M349 -69L355 -75M349 -75L355 -69" stroke={p.boardLight} strokeWidth={1.400} strokeLinecap="round" />
    </>
  );
}

/** One lantern, hung on the pole. */
function Lantern({ p }: { p: Paint }) {
  return (
    <>
      <Path d="M352 -148H342V-143" stroke={p.woodLine} strokeWidth={1.600} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M337.500 -140H346.500L345.500 -129H338.500Z" fill="#FFD98A" />
      <Path d="M342 -137.500C344 -135 344.500 -134 344.500 -132.800A2.500 2.500 0 0 1 339.500 -132.800C339.500 -134 340 -135 342 -137.500Z" fill="#FFF6DC" />
      <Path d="M336 -139.600L342 -144L348 -139.600ZM337 -130H347V-127.500H337Z" fill={p.trunkShade} />
    </>
  );
}

/** The ramp from the shore down to the deck. */
function Ramp({ c, p }: { c: Tones; p: Paint }) {
  return (
    <>
      <Path d="M4 -86V-54M36 -73V-40" stroke={p.woodShade} strokeWidth={4} strokeLinecap="round" />
      <Path d="M-12 -98L74 -63V-57.500L-12 -92.500Z" fill={p.woodLight} />
      <Path d="M-12 -94.500L74 -59.500V-57L-12 -92Z" fill={p.woodShade} />
      <Path d="M0 -92.500V-88.700M12 -87.600V-83.800M24 -82.700V-79M36 -77.800V-74M48 -73V-69.200M60 -68V-64.300" stroke={p.woodLine} strokeWidth={1.400} strokeLinecap="round" opacity={0.700} />
    </>
  );
}

/** Bushes here and there on the slopes: across, up from the water, how big. */
const BUSHES = [[136, 62, 7], [150, 60, 5], [238, 58, 6], [252, 60, 8], [198, 82, 4], [288, 78, 4], [98, 74, 4]]
  .map(([x, y, r]) => `M${n1(x - r * 1.5)} ${-y}C${n1(x - r * 2)} ${n1(-y - r)} ${x - r} ${n1(-y - r * 1.5)} ${n1(x - r * 0.6)} ${n1(-y - r * 1.2)}C${n1(x - r * 0.4)} ${-y - r * 2} ${n1(x + r * 0.6)} ${-y - r * 2} ${n1(x + r * 0.7)} ${n1(-y - r * 1.2)}C${n1(x + r * 1.2)} ${n1(-y - r * 1.5)} ${x + r * 2} ${n1(-y - r)} ${n1(x + r * 1.5)} ${-y}Z`)
  .join('');

/** Across, and down as a share of the sky. None from a quarter to a half of the way down: the words are there. */
const STARS = [[24, 0.16, 1.1], [96, 0.1, 1.2], [116, 0.22, 1], [196, 0.14, 1.3], [224, 0.23, 0.9], [252, 0.1, 1], [330, 0.08, 1.2], [376, 0.2, 1], [112, 0.54, 0.9], [58, 0.56, 1], [14, 0.62, 1.1], [172, 0.53, 0.9], [366, 0.4, 1]] as const;
/** The same colours as the bow in the game, from the outside in. */
const BOW = ['#E58C7C', '#F2C462', '#8FC6A9', '#86B7DD', '#B49BD3'] as const;

export const PairsScene = React.memo(function PairsScene({ height = 300, mood = 'play', sea, fade, bow = true }: SceneProps & { sea?: number; fade?: number; /** Left out when the game draws its own. */ bow?: boolean }) {
  const won = mood === 'won';
  return (
    <SceneFrame name="pairs" height={height} fade={fade} day={['#B8DAE8', '#F8EFDC']} night={['#141F3D', '#22305A']}>
      {({ dark }) => {
        const c = dark ? NIGHT : DAY;
        const p = paintFor(dark);
        const s = sea ?? Math.max(178, Math.round(height * 0.62));
        // how much sky there is over the far hill: the clouds are as tall as it lets them be
        const air = s - 112;
        const k = Math.min(1.25, Math.max(0.5, air / 190));
        const sunY = Math.max(34, s * 0.25);
        return (
          <>
            <Defs>
              <RadialGradient id="pairs-low" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.low} stopOpacity={dark ? 0.7 : 0.95} />
                <Stop offset="1" stopColor={c.low} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="pairs-lantern" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFC873" stopOpacity={0.75} />
                <Stop offset="0.400" stopColor="#F2A04C" stopOpacity={0.26} />
                <Stop offset="1" stopColor="#F2A04C" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {dark ? <Path d={STARS.map(([x, y, r]) => spot(x, y * s, r)).join('')} fill={p.star} opacity={0.85} /> : null}
            <Ellipse cx={150} cy={s - 96} rx={240} ry={92} fill="url(#pairs-low)" />
            {dark || won ? null : <Circle cx={278} cy={sunY} r={27} fill={p.light} opacity={0.3} />}
            {won && !dark ? null : dark ? <Path transform={`translate(${won ? `150 ${Math.max(20, s - 250) + 74}` : `278 ${sunY}`})`} d="M4 -14.500A15 15 0 1 0 13.500 6.500A12.500 12.500 0 0 1 4 -14.500Z" fill={p.light} /> : <Circle cx={278} cy={sunY} r={17} fill={p.light} />}
            {won ? (
              <AfterTheRain s={s} k={k} c={c} p={p} dark={dark} bow={bow} />
            ) : (
              <G transform={`translate(0 ${s})`}>
                <Puff x={176} y={n1(-s * 0.8)} s={0.94} c={c} />
                <G transform={`translate(${n1(338 - 14 * k)} -96) scale(${n1(k * 10) / 10})`}>
                  <Path d={CLOUD.back} fill={c.cloudShade} />
                  <Path d={CLOUD.backLight} fill={c.cloudBack} />
                  <Path d={CLOUD.sunny} fill={c.cloud} stroke={c.cloud} strokeWidth={1.600} strokeLinejoin="round" />
                  <Path d={CLOUD.front} fill={c.cloudShade} />
                  <Path d={CLOUD.frontLight} fill={c.cloud} />
                </G>
                <Path d="M-10 0V-112C30 -128 84 -130 128 -119C176 -107 214 -122 262 -124C312 -126 350 -113 400 -118V0Z" fill={c.hillFar} />
                <Path d="M-10 4V-93C60 -99 110 -107 150 -111.500C200 -116 262 -112 310 -105C346 -100 374 -97 400 -95V4Z" fill={c.hill} />
                <Path d="M400 -93.500C374 -95.500 346 -98.500 310 -103.500C262 -110.500 200 -114.500 150 -110C110 -105.500 60 -97.500 -10 -91.500V-87C60 -92.500 110 -101 150 -106C200 -110.500 262 -107 310 -100.500C346 -96 374 -93.500 400 -92Z" fill={c.track} />
                <Path d={BUSHES} fill={c.bush} />
                <Path d={QUEUE.shapes} fill={c.queue} />
                <Path d={QUEUE.thin} stroke={c.queue} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <Path d="M-10 4V-80C24 -78 60 -66 96 -46C132 -28 176 -18 214 -20C258 -22 300 -44 336 -54C360 -60 380 -60 400 -58V4Z" fill={c.near} />
                <Path d="M-10 4V-12C50 -20 96 -8 150 -6C220 -4 290 -14 400 -12V4Z" fill={c.sand} />
                <Ramp c={c} p={p} />
                <Path d={FIRST[0]} fill={c.first} />
                <Path d={FIRST[1]} stroke={c.first} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                {dark ? <Ellipse cx={342} cy={-132} rx={112} ry={88} fill="url(#pairs-lantern)" /> : null}
                <Scaffold c={c} p={p} />
                {dark ? <Lantern p={p} /> : null}
              </G>
            )}
            {/* the water */}
            <G transform={`translate(0 ${s})`}>
              <Path d={`${waves(-4, 46, won ? 1.500 : 5, 12)}V${height}H0Z`} fill={p.waterFar} />
              <Path d={`${waves(14, 62, won ? 1.500 : 4, 30)}V${height}H0Z`} fill={p.water} />
              <Path d={strokes([[196, 7, 60], [120, 10, 26], [272, 11, 34], [60, 22, 30], [190, 24, 74], [316, 24, 40]])} stroke={p.foam} strokeWidth={1.6} strokeLinecap="round" opacity={dark ? 0.35 : 0.7} />
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
});

/** Wide, calm water, two far hills that are islands now, the bow, and the dove on her way back. */
function AfterTheRain({ s, k, c, p, dark, bow }: { s: number; k: number; c: Tones; p: Paint; dark: boolean; bow: boolean }) {
  const top = Math.max(20, s - 250);
  const foot = s + 12;
  const half = 176;
  const high = foot - top;
  const r = (half * half + high * high) / (2 * high);
  return (
    <>
      {bow ? (
        <G opacity={dark ? 0.6 : 0.85}>
          {BOW.map((color, i) => {
            const q = r - i * 6;
            const reach = Math.sqrt(q * q - (r - high) ** 2);
            return <Path key={color} d={`M${n1(195 - reach)} ${foot}A${n1(q)} ${n1(q)} 0 ${high > r ? 1 : 0} 1 ${n1(195 + reach)} ${foot}`} stroke={color} strokeWidth={6.5} fill="none" />;
          })}
        </G>
      ) : null}
      <G transform={`translate(0 ${s})`}>
        <Path d="M-10 4V-26C20 -34 44 -52 66 -50C92 -48 104 -22 138 -12C150 -8 160 0 170 4ZM250 4C272 -6 296 -12 316 -26C336 -40 352 -42 370 -34C384 -28 392 -26 400 -26V4Z" fill={c.isleFar} />
        <Path d="M-10 4V-12C10 -16 30 -26 52 -24C76 -22 92 -6 112 4ZM300 4C318 -4 334 -16 356 -17C376 -18 388 -12 400 -12V4Z" fill={c.isle} />
        <Puff x={44} y={-s * 0.3} s={1.2 * k + 0.2} c={c} />
        <Puff x={346} y={-s * 0.2} s={1.5 * k + 0.2} c={c} />
      </G>
      <Dove x={262} y={Math.max(48, s - 142)} p={p} />
    </>
  );
}

/** With an olive leaf in her beak. */
function Dove({ x, y, p }: { x: number; y: number; p: Paint }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M8 -3C9 -14 17 -24 28 -26.500Q32 -27.200 31.800 -23C31 -13 25 -3 14 1Z" fill="#DED7CA" />
      <Path d="M-13 -3C-12 -8.500 -5 -9.500 -2 -5.500C4 -7 12 -5 17 -1.500L29 -4Q33.500 -4.500 31.500 -1L30 2L32.500 5Q34 8 30 8C24 8 17 7.500 12 6.500C4 9 -7 6.500 -10 0.500Z" fill="#FFFFFF" />
      <Path d="M-9 1C-4 4 6 4 12 1.500L30 2L32.500 5Q34 8 30 8C24 8 17 7.500 12 6.500C4 9 -6 6.500 -9 1Z" fill="#DED7CA" />
      <Path d="M1 -3C-2 -15 4 -28 15 -33.500Q19.500 -35.500 20 -30.500C21 -19 17 -6 8 0C5 1 2 0 1 -3Z" fill="#FFFFFF" />
      <Path d="M9 -5C13 -12 15.500 -19 16 -26M5.500 -6.500C7.500 -12 9 -16.500 9.500 -21.500" stroke="#DED7CA" strokeWidth={1.300} strokeLinecap="round" fill="none" />
      <Path d="M-12.600 -4.400L-17 -2.200L-12.300 -0.800Z" fill={BRIGHT.beak} />
      <Circle cx={-8.400} cy={-4.200} r={1.200} fill={BRIGHT.ink} />
      <Circle cx={-7} cy={-1} r={1.500} fill={BRIGHT.coral} opacity={0.600} />
      <Path d="M-16.500 -1.800C-20 2 -22 6 -22.500 10" stroke={p.trunk} strokeWidth={1.200} strokeLinecap="round" fill="none" />
      <Path d="M-18.500 1C-24 0 -27 2 -29 5C-25 6.500 -21 5 -18.500 1ZM-20.500 4.500C-16.500 5.500 -14.500 8 -14.500 11C-18.500 11 -20.500 8.500 -20.500 4.500ZM-22 8C-26 8.500 -28 11 -28 14C-24 14 -22 12 -22 8Z" fill={p.leaf} />
    </G>
  );
}
