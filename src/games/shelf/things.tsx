// What stands on the shelf on the Me tab, drawn at every size it can be (rules.ts says which). Flat shapes, no outlines,
// with the light coming from the left, like the keepsakes above them. The mustard plant and the people in the book are
// the games' own drawings, so that what stands here is the very thing that was grown, or met.
// Everything is drawn in units, standing on the line y = TALL, and `k` is how many points a unit is. Nothing in here
// moves: Shelf.tsx moves whole things about, which the graphics chip does for nothing.

import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { stream } from '../day';
import { flock, GROUND, PLANTS } from '../mustard/plants';
import { TOP } from '../mustard/rules';
import { Drawing } from '../whoami/Drawing';
import { cloth, person } from '../whoami/drawing';
import { lookOf } from '../whoami/looks';
import { crumbsOf, FULL_AT, leavesOf, ribbonsOf, rowsOf, sheetsOf, TALL, WIDE } from './rules';

/** Room under the line for the shadow. */
const UNDER = 3;

type Props = { n: number; k: number; dark: boolean };

function Sheet({ w, k, children }: { w: number; k: number; children: React.ReactNode }) {
  return (
    <Svg width={w * k} height={(TALL + UNDER) * k} viewBox={`0 0 ${w} ${TALL + UNDER}`}>
      {children}
    </Svg>
  );
}

/** Where it touches the board. */
const Shadow = ({ x, r }: { x: number; r: number }) => <Ellipse cx={x} cy={TALL - 0.1} rx={r} ry={2.5} fill="#1E1009" opacity={0.36} />;

const disc = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
/** The same list of numbers every time, for things that should not stand quite straight. */
const wobble = (seed: number, n: number): number[] => {
  const next = stream(seed);
  return Array.from({ length: n }, () => next() * 2 - 1);
};

/* ------------------------------ a jar of manna ------------------------------ */

/** Where the crumbs lie, in the order they fall: each row from its middle outward, and the next one in its gaps. */
const ROWS: readonly (readonly [y: number, ...x: number[]])[] = [
  [55.9, -3.8, 3.8, -11.3, 11.3],
  [50.6, 0, 7.5, -7.5, 14.5, -14.5],
  [45.3, 3.8, -3.8, 11.5, -11.5],
  [40, 0, -7.5, 7.5, 14.8, -14.8],
  [34.7, -3.8, 3.8, -11.5, 11.5],
  [29.5, 3.9, -3.9, 11, -11],
  [24.6, 0, 7.2, -7.2],
];
const SWAY = wobble(16, 60);
const CRUMB_AT = ROWS.flatMap(([y, ...xs]) => xs.map(x => ({ x: 25 + x, y }))).map((c, i) => ({ x: c.x + SWAY[i] * 0.5, y: c.y + SWAY[i + 30] * 0.5, turn: SWAY[i] * 24, pale: i % 5 !== 1 && i % 5 !== 3 }));

const GLASS = 'M13 18 C13 21 11.5 22.5 9 24.5 C5.5 27.2 4 30.5 4 35 V53 C4 59 7.5 62 13.5 62 H36.5 C42.5 62 46 59 46 53 V35 C46 30.5 44.5 27.2 41 24.5 C38.5 22.5 37 21 37 18 Z';

/** It fills with the words that have been found. A full one gets a linen cap, tied with string. */
export const Jar = memo(function Jar({ n, k, dark }: Props) {
  const glass = dark ? { in: '#CFE6EE', o: 0.17, edge: '#D5E9EF', edgeO: 0.62, shine: 0.55 } : { in: '#E3F0F1', o: 0.85, edge: '#8FB0B8', edgeO: 1, shine: 0.95 };
  return (
    <Sheet w={WIDE.manna} k={k}>
      <Shadow x={25} r={20} />
      <Path d={GLASS} fill={glass.in} opacity={glass.o} />
      {CRUMB_AT.slice(0, crumbsOf(n)).map((c, i) => (
        <G key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.turn})`}>
          <Ellipse rx={4.1} ry={3.5} fill={c.pale ? '#DDB469' : '#C98F35'} />
          <Ellipse cx={-0.3} cy={-0.5} rx={3.6} ry={2.9} fill={c.pale ? '#FFF2D6' : '#F2CE86'} />
          <Path d="M-2 -1.1 Q-0.6 -2.3 1.1 -1.9" stroke="#FFFFFF" strokeOpacity={0.75} strokeWidth={0.8} strokeLinecap="round" fill="none" />
        </G>
      ))}
      <Path d={GLASS} fill="none" stroke={glass.edge} strokeOpacity={glass.edgeO} strokeWidth={1.5} />
      <Path d="M8.6 33 V49" stroke="#FFFFFF" strokeOpacity={glass.shine} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M8.9 54 L9.5 55.6" stroke="#FFFFFF" strokeOpacity={glass.shine} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M42.2 36 V46" stroke="#FFFFFF" strokeOpacity={glass.shine * 0.45} strokeWidth={1.5} strokeLinecap="round" />
      <Rect x={10.8} y={10.5} width={28.4} height={7.4} rx={3.6} fill={dark ? '#9DB4C0' : '#C3D8DC'} />
      <Path d="M14.5 13 H24" stroke="#FFFFFF" strokeOpacity={glass.shine} strokeWidth={1.6} strokeLinecap="round" />
      {n >= FULL_AT ? (
        <>
          <Path d="M10 15 C7.6 17.6 6.4 20.4 7.2 23.6 Q10 21.6 12.8 23.8 Q16 21.8 19.2 24.2 Q22 22.2 25 24.2 Q28 22.2 30.8 24.2 Q34 21.8 37.2 23.8 Q40 21.6 42.8 23.6 C43.6 20.4 42.4 17.6 40 15 Z" fill="#E5D2AC" />
          <Path d="M10 15.4 C8.2 8.6 14 4.6 25 4.6 C36 4.6 41.8 8.6 40 15.4 Z" fill="#F6EAD0" />
          <Path d="M31 5.2 C38.8 6.4 41.4 10.2 40 15.4 H33 C34.4 11.6 33.8 8 31 5.2 Z" fill="#DEC89C" />
          <Path d="M14.6 11.4 C15.6 8.8 18.6 7.4 22 7.2" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={1.6} strokeLinecap="round" fill="none" />
          <Path d="M9.6 15.6 Q25 18.4 40.4 15.6" stroke="#C9655A" strokeWidth={2.2} strokeLinecap="round" fill="none" />
          <Bow x={19} y={17} s={0.82} />
        </>
      ) : null}
    </Sheet>
  );
});

/** A little bow of red thread: two loops and two ends. */
function Bow({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M0 0 C-1.4 3.4 -3.6 5.6 -5.6 7 M0 0 C1.2 3.6 3 6 5.4 7.6" stroke="#B5534A" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M0 0 C-2 -4.4 -8.6 -5.2 -8.4 -1 C-8.2 2.4 -3 2 0 0 Z M0 0 C2 -4.4 8.6 -5.2 8.4 -1 C8.2 2.4 3 2 0 0 Z" fill="#D9776B" />
      <Path d="M-2.6 -1 C-4 -2.4 -6.2 -2.6 -6.4 -1 C-6.3 0.3 -4.2 0.2 -2.6 -1 Z M2.6 -1 C4 -2.4 6.2 -2.6 6.4 -1 C6.3 0.3 4.2 0.2 2.6 -1 Z" fill="#B5534A" />
      <Circle r={1.7} fill="#C9655A" />
    </G>
  );
}

/* ------------------------------ a bundle of crosswords ------------------------------ */

/** The shape of a little crossword, for when the phone has no finished one of today. */
const SOME_GRID: readonly string[] = ['XXXXX..', '..X..X.', '..XXXXX', '..X..X.', 'XXXX.X.', '.X...X.', '.XXXXX.'];
const PAPER = { x: 4, y: 20, w: 38, h: 42 } as const;
/** How far each sheet sticks out from behind the one before it. */
const OUT = { x: 1.1, y: 1.15 } as const;

/** One more sheet for each one finished, and string round them from the second on. The pencil leans against them. */
export const Bundle = memo(function Bundle({ n, k, grid }: Props & { grid: readonly string[] | null }) {
  const behind = sheetsOf(n);
  const rows = grid ?? SOME_GRID;
  const wide = rows[0].length;
  const cell = Math.min(31 / wide, 33 / rows.length);
  const left = PAPER.x + (PAPER.w - cell * wide) / 2;
  const top = PAPER.y + (PAPER.h - cell * rows.length) / 2;
  const { x, y, w, h } = PAPER;
  const far = { x: OUT.x * behind, y: -OUT.y * behind };
  return (
    <Sheet w={WIDE.crossword} k={k}>
      <Shadow x={x + w / 2 + far.x / 2 + 2} r={w / 2 + far.x / 2 + 2} />
      <G transform={`translate(${x + w + far.x + 3.4} ${TALL}) rotate(-6)`}>
        <Path d="M-2.3 0 V-33 L0 -39.5 L2.3 -33 V0 Z" fill="#F0DBB4" />
        <Path d="M-0.85 -37.1 L0 -39.5 L0.85 -37.1 Z" fill="#3A2E28" />
        <Path d="M-2.3 -3 V-33 Q-1.5 -31.6 -0.75 -32.8 Q0 -34 0.75 -32.8 Q1.5 -31.6 2.3 -33 V-3 Z" fill="#EFB94A" />
        <Path d="M0.75 -3 V-32.8 Q1.5 -31.6 2.3 -33 V-3 Z" fill="#CC9230" />
        <Rect x={-2.3} y={-5.4} width={4.6} height={2.6} fill="#B9C3CB" />
        <Path d="M-2.3 -2.9 H2.3 V-1.2 Q2.3 0 1.1 0 H-1.1 Q-2.3 0 -2.3 -1.2 Z" fill="#E8998A" />
      </G>
      {Array.from({ length: behind }, (_, i) => behind - i).map(i => (
        <Path key={i} d={`M${x + i * OUT.x + 1.5} ${y - i * OUT.y} H${x + w + i * OUT.x - 1.5} q1.5 0 1.5 1.5 V${TALL - i * 0.25} H${x + i * OUT.x} V${y - i * OUT.y + 1.5} q0 -1.5 1.5 -1.5 Z`} fill={i % 2 ? '#D8C49B' : '#F4E8CD'} />
      ))}
      {/* the one in front, with a corner turned over */}
      <Path d={`M${x + 1.5} ${y} H${x + w - 8} L${x + w} ${y + 8} V${y + h} H${x} V${y + 1.5} q0 -1.5 1.5 -1.5 Z`} fill="#FFFBF1" />
      <Path d={`M${x + w - 8} ${y} L${x + w} ${y + 8} H${x + w - 6.5} q-1.5 0 -1.5 -1.5 Z`} fill="#DFCDA8" />
      {rows.flatMap((row, r) =>
        [...row].map((letter, c) =>
          letter === '.' ? null : (
            <Rect key={`${r} ${c}`} x={left + c * cell + cell * 0.07} y={top + r * cell + cell * 0.07} width={cell * 0.86} height={cell * 0.86} rx={cell * 0.2} fill={(r + c) % 7 === 3 ? '#F2C462' : '#7FC09F'} />
          ),
        ),
      )}
      {behind ? (
        <>
          <Path d={`M30 ${TALL - 0.6} V${y} l${far.x} ${far.y}`} stroke="#C9655A" strokeWidth={1.8} strokeLinejoin="round" fill="none" />
          <Path d={`M${x} 49 H${x + w} l${far.x} ${far.y}`} stroke="#C9655A" strokeWidth={1.8} strokeLinejoin="round" fill="none" />
          <Bow x={30} y={49} s={1} />
        </>
      ) : null}
    </Sheet>
  );
});

/* ------------------------------ the mustard plant ------------------------------ */

/** How big each stage is drawn, where its foot is on the game's own board, and how wide and high its pot is. */
const POTTED: readonly { s: number; foot: number; w: number; h: number; /** Its middle, when that is not the board's. */ mid?: number }[] = [
  { s: 0.62, foot: 49.5, w: 22, h: 15 },
  { s: 0.62, foot: 49.5, w: 22, h: 15 },
  { s: 0.6, foot: 49, w: 22, h: 15 },
  { s: 0.64, foot: 49, w: 22, h: 15 },
  { s: 0.74, foot: 49, w: 23, h: 15.5 },
  { s: 0.68, foot: 51, w: 25, h: 16 },
  { s: 0.72, foot: 51.4, w: 26, h: 16 },
  { s: 0.8, foot: 50, w: 26, h: 16, mid: 33.5 },
  { s: 0.84, foot: 50.6, w: 28, h: 16.5 },
  { s: 0.86, foot: 52.4, w: 30, h: 17 },
  { s: 0.86, foot: 52.6, w: 30, h: 17 },
];
const SOIL = '#5B3E28';

/** The plant from the game, as far as it ever grew, in a clay pot. */
export const Plant = memo(function Plant({ n, k }: Props) {
  const stage = Math.min(n, TOP);
  const { s, foot, w, h, mid = 32 } = POTTED[stage];
  const rim = TALL - h;
  // what is ground in the game is the soil in the pot
  const { edge, hill } = GROUND[stage];
  const paint = (color: string) => (color === edge ? 'none' : color === hill ? SOIL : color);
  const half = w / 2;
  const [l, r] = [30 - half, 30 + half];
  const plant = (
    <G transform={`translate(${30 - mid * s} ${rim + 1.6 - foot * s}) scale(${s})`}>
      {PLANTS[stage](paint)}
      {stage === TOP ? flock(paint) : null}
    </G>
  );
  // a bush hangs over the edge of its pot
  const bushy = stage === 5 || stage === 6;
  return (
    <Sheet w={WIDE.mustard} k={k}>
      <Shadow x={30} r={half} />
      <Ellipse cx={30} cy={rim + 1} rx={half - 1.4} ry={2.6} fill={SOIL} />
      {bushy ? null : plant}
      <Path d={`M${l + 2} ${rim + 5} H${r - 2} L${r - 4.6} ${TALL - 1.6} Q${r - 5} ${TALL} ${r - 6.6} ${TALL} H${l + 6.6} Q${l + 5} ${TALL} ${l + 4.6} ${TALL - 1.6} Z`} fill="#CB7A48" />
      <Path d={`M${r - 8} ${rim + 5} H${r - 2} L${r - 4.6} ${TALL - 1.6} Q${r - 5} ${TALL} ${r - 6.6} ${TALL} H${r - 11} Q${r - 8.4} ${TALL - 5} ${r - 8} ${rim + 5} Z`} fill="#A95F35" />
      <Path d={`M${l} ${rim + 1} Q30 ${rim + 5.2} ${r} ${rim + 1} V${rim + 4.4} Q${r} ${rim + 6.4} ${r - 2} ${rim + 6.6} Q30 ${rim + 9.4} ${l + 2} ${rim + 6.6} Q${l} ${rim + 6.4} ${l} ${rim + 4.4} Z`} fill="#DD905C" />
      <Path d={`M${l + 3} ${rim + 4.4} Q${l + 6} ${rim + 5.6} ${l + 9} ${rim + 6}`} stroke="#F3BC90" strokeWidth={1.5} strokeLinecap="round" fill="none" />
      {bushy ? plant : null}
    </Sheet>
  );
});

/* ------------------------------ a book of people ------------------------------ */

const LEFT = 'M31 19 C26.5 14.4 17 13.4 8.5 15.6 V50.6 C17 48.4 26.5 49.4 31 54 Z';
const RIGHT = 'M31 19 C35.5 14.4 45 13.4 53.5 15.6 V50.6 C45 48.4 35.5 49.4 31 54 Z';
const PERSON = 30;
const RIBBONS = ['#D9776B', '#EFB94A', '#62A585'] as const;

/** On the left the person you met last; on the right, whoever is next, still under their cloth. */
export const Book = memo(function Book({ n, k, who }: Props & { who: string | null }) {
  const leaves = leavesOf(n);
  const ribbons = ribbonsOf(n);
  return (
    <View>
      <Sheet w={WIDE.whoami} k={k}>
        <Shadow x={31} r={24} />
        <Path d={`M31 21.4 C26.5 16.8 16 15.8 ${6.4 - leaves} 18.2 V55 C16 52.6 26.5 53.6 31 58.2 C35.5 53.6 46 52.6 57.6 55 V18.2 C46 15.8 35.5 16.8 31 21.4 Z`} fill="#7C86D6" />
        <Path d="M31 21.4 C35.5 16.8 46 15.8 57.6 18.2 V55 C46 52.6 35.5 53.6 31 58.2 Z" fill="#616BBE" />
        {Array.from({ length: leaves }, (_, i) => leaves - i).map(i => (
          <Path key={i} d={LEFT} transform={`translate(${-i * 0.95} ${i * 0.3})`} fill={i % 2 ? '#DCCBA6' : '#F4E8CD'} />
        ))}
        {[2, 1].map(i => (
          <Path key={i} d={RIGHT} transform={`translate(${i * 0.95} ${i * 0.3})`} fill={i % 2 ? '#CDBB95' : '#E6D8B8'} />
        ))}
        <Path d={LEFT} fill="#FFFAEE" />
        <Path d={RIGHT} fill="#F8EEDA" />
        <Path d="M31 19 C29 17 26.6 15.7 24 15 V49.9 C26.6 50.6 29 51.9 31 54 C33 51.9 35.4 50.6 38 49.9 V15 C35.4 15.7 33 17 31 19 Z" fill="#9A7B4E" opacity={0.16} />
        <Path d="M31 19 V54" stroke="#B79B6C" strokeWidth={0.8} />
        {/* what it stands on */}
        <Path d="M17 57 L14.6 62 H18.6 L20.4 57 Z M45 57 L47.4 62 H43.4 L41.6 57 Z" fill="#6B4228" />
        <Rect x={11} y={54.6} width={40} height={4} rx={2} fill="#9A6844" />
        <Path d="M13 55.9 H36" stroke="#C0895C" strokeWidth={1} strokeLinecap="round" />
        {RIBBONS.slice(0, ribbons).map((color, i) => (
          <Path key={color} d={`M${27.6 + i * 4.4} ${52.4 - i * 0.9} h3 V${61.6 - i * 1.4} l-1.5 -1.5 l-1.5 1.5 Z`} fill={color} />
        ))}
      </Sheet>
      {[
        { at: 19.6, shapes: who ? person(lookOf(who)) : cloth() },
        { at: 42.6, shapes: cloth() },
      ].map(({ at, shapes }) => (
        <View key={at} style={{ position: 'absolute', left: (at - (PERSON * 60) / 158) * k, top: 18.6 * k }}>
          <Drawing shapes={shapes} height={PERSON * k} />
        </View>
      ))}
    </View>
  );
});

/* ------------------------------ a little ark ------------------------------ */

const INK = '#2B2420';
const PINK = '#E8998A';
type Kind = 'lamb' | 'dove' | 'lion' | 'ember' | 'dragon';
const KINDS: readonly Kind[] = ['lamb', 'lion', 'dove', 'dragon', 'ember'];
const eyes = (x: number, y: number, r: number) => <Path d={`${disc(-x, y, r)} ${disc(x, y, r)}`} fill={INK} />;
const cheeks = (x: number, y: number, r = 0.85) => <Path d={`${disc(-x, y, r, r * 0.8)} ${disc(x, y, r, r * 0.8)}`} fill={PINK} opacity={0.85} />;

/** The pals of the app, as small as they come: about eleven units across, with the middle of the face at 0, 0. */
const FACES: Readonly<Record<Kind, React.ReactNode>> = {
  lamb: (
    <>
      <Path d={[[-3.6, -2.4], [0, -4.2], [3.6, -2.4], [4.6, 1.2], [3, 4.2], [-3, 4.2], [-4.6, 1.2]].map(([x, y]) => disc(x, y, 2.3)).join(' ')} fill="#E6DAC3" />
      <Path d={[[-3.2, -2.6], [0, -4.3], [3.2, -2.6], [4, 0.8], [2.6, 3.6], [-2.6, 3.6], [-4, 0.8]].map(([x, y]) => disc(x, y, 2.1)).join(' ')} fill="#FFFBF2" />
      <Ellipse cx={-4.7} cy={-0.2} rx={1.9} ry={1.1} transform="rotate(-24 -4.7 -0.2)" fill="#DDBD98" />
      <Ellipse cx={4.7} cy={-0.2} rx={1.9} ry={1.1} transform="rotate(24 4.7 -0.2)" fill="#DDBD98" />
      <Ellipse cy={0.9} rx={3.5} ry={3.3} fill="#F1E2CC" />
      {eyes(1.5, 0.6, 0.68)}
      {cheeks(2.5, 2)}
    </>
  ),
  lion: (
    <>
      <Circle r={5.7} fill="#B96B2B" />
      <Path d={[[-4, -3.4], [0, -5.2], [4, -3.4], [5.2, 0.6], [3.6, 4.2], [0, 5.2], [-3.6, 4.2], [-5.2, 0.6]].map(([x, y]) => disc(x, y, 1.5)).join(' ')} fill="#CF8136" />
      <Path d={`${disc(-3, -3.2, 1.5)} ${disc(3, -3.2, 1.5)}`} fill="#EDB565" />
      <Circle cy={0.4} r={3.9} fill="#F2C076" />
      {eyes(1.6, 0, 0.68)}
      {cheeks(2.7, 1.6)}
      <Path d="M-0.9 1.2 H0.9 L0 2.3 Z" fill="#6B3F2A" />
    </>
  ),
  dove: (
    <>
      <Circle cx={0.3} cy={0.6} r={5.1} fill="#D8D2C6" />
      <Circle r={5} fill="#FFFFFF" />
      <Path d="M-0.6 -4.6 C-1.8 -6.6 -0.2 -7.2 0.4 -6.2 C1 -7.2 2.4 -6.4 1.2 -4.6 Z" fill="#FFFFFF" />
      {eyes(1.9, -0.5, 0.7)}
      {cheeks(3.1, 1.3)}
      <Path d="M-1.3 0.7 H1.3 L0 2.9 Z" fill="#E8A24B" />
    </>
  ),
  dragon: (
    <>
      <Path d="M-3.4 -3.6 L-4.2 -6.8 L-1.6 -4.8 Z M3.4 -3.6 L4.2 -6.8 L1.6 -4.8 Z" fill="#F2C462" />
      <Circle cy={0.2} r={5.3} fill="#168783" />
      <Circle cx={-0.3} cy={-0.1} r={5} fill="#27A6A0" />
      <Ellipse cy={2.4} rx={3.1} ry={2.1} fill="#8ADAD2" />
      {eyes(1.9, -0.7, 0.85)}
      <Path d={`${disc(-2.2, -1, 0.28)} ${disc(1.6, -1, 0.28)}`} fill="#FFFFFF" />
      {cheeks(3.5, 1, 0.75)}
    </>
  ),
  ember: (
    <>
      <Path d="M0.4 -7.4 C1.4 -4.8 5.3 -3.2 5.3 1 C5.3 4 3 5.6 0 5.6 C-3 5.6 -5.3 4 -5.3 1 C-5.3 -1.4 -3.4 -2.6 -3 -4.8 C-1.8 -4.4 -1.4 -3.6 -1.2 -2.8 C-0.2 -4 0.4 -5.6 0.4 -7.4 Z" fill="#E8832E" />
      <Path d="M0.2 -3.2 C1.2 -1.6 3.6 -0.8 3.6 1.9 C3.6 3.9 2 4.9 0 4.9 C-2 4.9 -3.6 3.9 -3.6 1.9 C-3.6 -0.2 -0.8 -1 0.2 -3.2 Z" fill="#FFDF8C" />
      {eyes(1.5, 1.6, 0.68)}
      {cheeks(2.5, 2.9, 0.75)}
    </>
  ),
};
const TILT = wobble(7, 50);
const PAL = { across: 10.5, up: 8.7, deck: 34.6 } as const;

/** One pal for each in the tallest stack, your own first, for as long as there is room on the boat. */
export const Ark = memo(function Ark({ n, k, dark, pet }: Props & { pet: string }) {
  const rows = rowsOf(n);
  const own = KINDS.find(kind => kind === pet) ?? 'lamb';
  const line = [own, ...KINDS.filter(kind => kind !== own)];
  const pals = rows.map((wide, row) => {
    const first = rows.slice(0, row).reduce((sum, w) => sum + w, 0);
    return Array.from({ length: wide }, (_, i) => {
      const at = first + i;
      // from the middle of the row outward
      const side = (wide % 2 ? Math.ceil(i / 2) : Math.floor(i / 2) + 0.5) * (i % 2 ? 1 : -1);
      return { at, x: 45 + side * PAL.across, y: PAL.deck - row * PAL.up, kind: line[(at + row * 2) % line.length] };
    });
  });
  return (
    <Sheet w={WIDE.ark} k={k}>
      <Shadow x={45} r={33} />
      {n >= 10 ? (
        <>
          <Path d="M82 38 V13" stroke="#8A5938" strokeWidth={1.8} strokeLinecap="round" />
          <Path d={n >= 30 ? 'M82.6 12.6 L90 15 L86.6 17.4 L90 20 L82.6 21.6 Z' : 'M82.6 12.6 L90 16.4 L82.6 20 Z'} fill={n >= 50 ? '#EFB94A' : '#D9776B'} />
        </>
      ) : null}
      {/* the little house: with a crowd aboard, only its roof looks out */}
      <Path d="M27 40 V21 H63 V40 Z" fill="#F0E0BE" />
      <Path d="M52 21 H63 V40 H52 Z" fill="#DCC798" />
      <Path d="M22.6 22.4 L30.4 13.4 Q31.4 12.2 33 12.2 H57 Q58.6 12.2 59.6 13.4 L67.4 22.4 Q68.2 24 66.4 24 H23.6 Q21.8 24 22.6 22.4 Z" fill="#C2604A" />
      <Path d="M57 12.2 Q58.6 12.2 59.6 13.4 L67.4 22.4 Q68.2 24 66.4 24 H55 Q56.6 17.4 52.6 12.2 Z" fill="#A24B39" />
      <Path d="M31.4 15.6 H45" stroke="#DB8A74" strokeWidth={1.4} strokeLinecap="round" />
      <Path d={`${disc(33.4, 31, 3.5)} ${disc(56.6, 31, 3.5)}`} fill="#B98A5E" />
      <Path d={`${disc(33.4, 31, 2.3)} ${disc(56.6, 31, 2.3)}`} fill={dark ? '#FFD27A' : '#5B4130'} />
      {[...pals].reverse().map(row =>
        row.map(({ at, x, y, kind }) => (
          <G key={at} transform={`translate(${x} ${y + TILT[at] * 0.5}) rotate(${TILT[at + 24] * 6})`}>
            {FACES[kind]}
          </G>
        )),
      )}
      <Path d={`${disc(25, 57.2, 4.8)} ${disc(65, 57.2, 4.8)}`} fill="#C98A3A" />
      <Path d="M4.4 37 C9 42 16 43.6 24 43.6 H66 C74 43.6 81 42 85.6 37 C86 48 78 57 66 57 H24 C12 57 4 48 4.4 37 Z" fill="#AD7449" />
      <Path d="M85.6 37 C86 48 78 57 66 57 H52 C66 55 76 50 79.6 41 C82 40.2 84 38.8 85.6 37 Z" fill="#8F5C38" />
      <Path d="M8.4 47.6 C15 51.4 21 52 27 52 H63 C69 52 75 51.4 81.6 47.6" stroke="#F0DFC0" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <Path d="M4.6 37.2 C9 42 16 43.6 24 43.6 H66 C74 43.6 81 42 85.4 37.2" stroke="#D0995F" strokeWidth={4.4} strokeLinecap="round" fill="none" />
      <Path d="M6 36.9 C10 41 16.6 42.6 24 42.6 H46" stroke="#E8BC86" strokeWidth={1.2} strokeLinecap="round" fill="none" />
      <Path d={`${disc(25, 57.2, 4.2)} ${disc(65, 57.2, 4.2)}`} fill="#EFB94A" />
      <Path d={`${disc(25, 57.2, 1.5)} ${disc(65, 57.2, 1.5)}`} fill="#8A5938" />
    </Sheet>
  );
});
