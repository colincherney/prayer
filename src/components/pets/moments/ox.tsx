'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Path } from 'react-native-svg';

import { leaf } from '../lyingParts';
import { Bit, love, note, puff, swings, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Bao the ox. Strong as an ox, and never in a hurry. His drawing is OxLying in lyingMonthly.tsx: tail, body, head, earL,
// earR, muzzle, ring, eyes; hay and bell in his haystack (stage 1), pawL and pawR once he is out of it, and a crown and
// wheat for the Harvest Ox (stage 3). (Parts inside his head count in the numbers of his standing art.)

const STRAW = '#E8C462';
const STALK = '#C9A24B';

/** A hoop as it flies, and what is seen of it once a horn sticks through it. Its middle is (0, 0). */
const hoop = (rx: number, ry: number) => `M${-rx} 0 A${rx} ${ry} 0 1 1 ${rx} 0 A${rx} ${ry} 0 1 1 ${-rx} 0 Z`;
const worn = (rx: number, ry: number, gap: number) => {
  const up = (ry * Math.sqrt(1 - (gap / rx) ** 2)).toFixed(1);
  return `M${-gap} ${-up} A${rx} ${ry} 0 0 0 ${-rx} 0 A${rx} ${ry} 0 0 0 ${rx} 0 A${rx} ${ry} 0 0 0 ${gap} ${-up}`;
};

type Throw = { at: number; land: number; off: number; fill: string; rx: number; ry: number; gap: number; tip: [number, number]; down: [number, number]; lean: number; away: number };
/** One hoop: thrown from the right, over a horn, and tossed up again with the others. */
const thrown = ({ at, land, off, fill, rx, ry, gap, tip: [x, y], down: [dx, dy], lean, away }: Throw) => {
  const top = at + (land - at) * 0.45;
  const sit = land + 130;
  return (
    <Bit key={at} t={{ at: [0, at, at + 1, land, sit, off, off + 420], o: [0, 0, 1, 1, 1, 1, 0], tx: [150 - x, 150 - x, 150 - x, 0, dx, dx, dx + away], ease: ['hold', 'hold', 'line', 'in', 'line', 'line'] }}>
      <Bit t={{ at: [0, at, top, land, sit, off, off + 420], ty: [-10 - y, -10 - y, -34 - y, 0, dy, dy, dy - 84], ease: ['hold', 'out', 'in', 'in', 'line', 'out'] }}>
        <Bit ox={x} oy={y} t={{ at: [0, at, land, sit, sit + 90, sit + 180, sit + 270, off, off + 420], rot: [26, 26, lean * 0.5, lean, lean - 9, lean + 6, lean, lean, lean + 120] }}>
          <Bit t={{ at: [0, land + 40, land + 41], o: [1, 1, 0] }}>
            <Path d={hoop(rx, ry)} stroke={fill} strokeWidth={3.8} fill="none" transform={`translate(${x} ${y})`} />
          </Bit>
          <Bit t={{ at: [0, land + 40, land + 41], o: [0, 0, 1] }}>
            <Path d={worn(rx, ry, gap)} stroke={fill} strokeWidth={3.8} fill="none" strokeLinecap="round" transform={`translate(${x} ${y})`} />
          </Bit>
        </Bit>
      </Bit>
    </Bit>
  );
};

/** When each hoof comes down, and the two times they come down together. */
const LEFT = [280, 780, 1040, 1480, 1800, 2120];
const RIGHT = [530, 910, 1170, 1480, 1930, 2120];
const BOTH = [1480, 2120];
/** A hoof lifted before each beat. `up` is how far it turns. */
const drum = (beats: readonly number[], up: number): Track => {
  const at = [0];
  const rot = [0];
  const ty = [0];
  for (const beat of beats) {
    const big = BOTH.includes(beat);
    at.push(beat - (big ? 200 : 125), beat - (big ? 70 : 45), beat);
    rot.push(0, up * (big ? 1.25 : 1), 0);
    ty.push(0, big ? -5 : -2.5, 0);
  }
  return { at, rot, ty, ease: beats.flatMap(() => ['line', 'out', 'in'] as const) };
};
/** What a beat does to everything that lies loose: a hop right after it. */
const hops = (beats: readonly number[], high: number, big: number): Track => {
  const at = [0];
  const ty = [0];
  for (const beat of beats) {
    const on = BOTH.includes(beat);
    at.push(beat, beat + (on ? 110 : 60), beat + (on ? 240 : 125));
    ty.push(0, on ? big : high, 0);
  }
  return { at, ty, ease: beats.flatMap(() => ['line', 'out', 'in'] as const) };
};
/** The sound of it, at the foot of a hoof. */
const thump = (all: readonly number[], x: number) => {
  // (not for the quick ones in between)
  const beats = all.filter((b, i) => i === 0 || b - all[i - 1] > 260);
  const at = [0];
  const o = [0];
  const s = [0.6];
  for (const beat of beats) {
    at.push(beat, beat + 1, beat + 170);
    o.push(0, 1, 0);
    s.push(0.6, 0.6, BOTH.includes(beat) ? 1.35 : 1);
  }
  return (
    <Bit key={x} ox={x} oy={98} t={{ at, o, s, ease: beats.flatMap(() => ['hold', 'hold', 'out'] as const) }}>
      <Path d={`M${x - 15} 93 L${x - 21} 88 M${x - 16} 100 L${x - 24} 100.6 M${x + 15} 93 L${x + 21} 88 M${x + 16} 100 L${x + 24} 100.6`} stroke="#F4EAD5" strokeWidth={2.4} strokeLinecap="round" />
    </Bit>
  );
};

/** An ear of wheat that sticks out of his mouth. */
const WHEAT = (
  <>
    <Path d="M52 80 Q68 77 80 66" stroke={STALK} strokeWidth={2.4} fill="none" strokeLinecap="round" />
    <Path d={leaf(78, 68, 11, 5, 42) + leaf(74, 71, 10, 5, 82) + leaf(77, 70, 10, 5, 4) + leaf(70, 74, 9, 4.6, 86) + leaf(73, 73, 9, 4.6, -2)} fill={STRAW} />
  </>
);

export const OX: PalMoments = {
  habit: {
    says: 'Snorts, and has his nose ring on top of his nose',
    ms: 2900,
    frames: [700, 1240, 1960],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [180, 'shut'], [600, 'tight'], [800, 'wide'], [960, 'nose'], [1560, 'shut'], [1880, 'glad'], [2760, 'rest']],
      parts: {
        head: {
          at: [0, 200, 520, 620, 760, 900, 1100, 1340, 1560, 1700, 1790, 1920, 2100, 2400],
          ty: [0, 1, -4, 6, 1, 0, -1, -1, -2, -4, 4, 0, 0, 0],
          rot: [0, 0, 5, -6, -1, 0, 3, -3, 0, 2, -4, 0, 0, 0],
          ease: ['soft', 'soft', 'in', 'out', 'soft', 'soft', 'soft', 'soft', 'soft', 'in', 'out', 'soft', 'soft'],
        },
        body: { at: [0, 200, 520, 640, 900, 1560, 1700, 1800, 2000], sy: [1, 1, 1.07, 0.97, 1, 1, 1.04, 0.98, 1], sx: [1, 1, 1.015, 1.01, 1, 1, 1.01, 1, 1] },
        muzzle: { at: [0, 300, 520, 620, 760, 1560, 1700, 1790, 1900], s: [1, 1, 1.07, 0.96, 1, 1, 1.05, 0.97, 1] },
        // up and over, where it stays until the next snort
        ring: {
          at: [0, 600, 680, 770, 860, 940, 1780, 1860, 1940, 2060, 2200, 2340, 2480, 2640],
          ty: [0, 0, -4, -9, -7, -8, -8, -5, 0, 0, 0, 0, 0, 0],
          sy: [1, 1, 0.1, -1.2, -0.9, -1, -1, 0.1, 1.15, 1, 1, 1, 1, 1],
          rot: [0, 0, 0, 0, 0, 0, 0, 0, 0, 34, -26, 17, -9, 0],
          ease: ['hold', 'line', 'out', 'soft', 'soft', 'line', 'in', 'out', 'soft', 'soft', 'soft', 'soft', 'soft'],
        },
        earL: { at: [0, 600, 690, 820, 1180, 1260, 1340, 1420], rot: [0, 0, -22, 0, 0, 16, -8, 0] },
        earR: { at: [0, 600, 690, 820, 1780, 1870, 2000], rot: [0, 0, 22, 0, 0, 18, 0] },
        tail: { at: [0, 600, 740, 920, 1100], rot: [0, 0, -16, 6, 0] },
        bell: { at: [0, 620, 720, 840, 960], rot: [0, 0, 20, -14, 0] },
        crown: { at: [0, 600, 700, 820], ty: [0, 0, -5, 0] },
      },
      front: (
        <>
          {puff(38, 76, 610, -28, 10, '#F4F7FA', 1.3)}
          {puff(58, 76, 610, 26, 12, '#F4F7FA', 1.3)}
          {puff(38, 77, 1790, -18, 9, '#F4F7FA', 0.9)}
          {note(stage === 1 ? 78 : 82, 66, 1790, '#F7DFA0', 7, 0.9)}
        </>
      ),
    }),
  },

  sleep: {
    says: 'Chews slower and slower, until he is asleep with his mouth full',
    ms: 3200,
    frames: [380, 1260, 2240],
    scene: () => {
      // each bite takes longer than the one before, and then there are three quick ones, as if nothing had been
      const slow = [[240, 200], [440, 240], [680, 310], [990, 430], [1420, 620]];
      const quick = [[2660, 130], [2790, 130], [2920, 130]];
      const bites = (list: number[][], left: number, right: number, between: number) => list.flatMap(() => [between, left, right]);
      const when = (list: number[][]) => list.flatMap(([from, takes]) => [from, from + takes * 0.3, from + takes * 0.68]);
      const all = [...slow, ...quick];
      const chew: Track = { at: [0, ...when(all), 3060], tx: [0, ...bites(all, -4.2, 4.2, 0), 0], sy: [1, ...bites(all, 0.94, 1.06, 1), 1] };
      return {
        looks: [[0, 'rest'], [700, 'half'], [1480, 'shut'], [2600, 'wide'], [2800, 'right'], [3080, 'rest']],
        parts: {
          muzzle: chew,
          ring: chew,
          head: {
            at: [0, 680, 990, 1420, 2040, 2300, 2540, 2610, 2760, 3100],
            ty: [0, 0, 1, 3, 6, 5, 7, -4, 0, 0],
            rot: [0, 0, 2, 4, 8, 7, 8, -2, 0, 0],
          },
          earL: { at: [0, 990, 1420, 2040, 2540, 2620, 2740, 2860], rot: [0, 0, -12, -24, -24, 14, -6, 0] },
          earR: { at: [0, 990, 1420, 2040, 2540, 2620, 2740, 2860], rot: [0, 0, 12, 24, 24, -14, 6, 0] },
          body: { at: [0, 1420, 1900, 2240, 2540, 2640, 2900], sy: [1, 1, 1.05, 1, 1.05, 1, 1], sx: [1, 1, 1.01, 1, 1.01, 1, 1] },
        },
        onHead: (
          // it goes up and down with every bite, hangs when he sleeps, and then it is gone in three
          <Bit ox={52} oy={80} t={{ at: [0, 60, 220, ...when(slow), 2100, 2320, 2560, 2660, 2790, 2920, 3050], rot: [0, 0, 0, ...bites(slow, -11, 9, 0), 16, 8, 22, -6, 6, -6, 0], s: [0, 0, 1, ...slow.flatMap(() => [1, 1, 1]), 1, 1, 1, 1, 0.74, 0.42, 0] }}>
            {WHEAT}
          </Bit>
        ),
        front: <>{zzz(80, 26, 1560, 2640, { many: 2, ink: '#F7DFA0' })}</>,
      };
    },
  },

  play: {
    says: 'Holds very still for a game of ring toss. Full marks',
    ms: 3200,
    frames: [760, 1500, 2280],
    scene: () => ({
      looks: [[0, 'rest'], [160, 'up'], [700, 'left'], [1000, 'up'], [1460, 'right'], [1720, 'up'], [2140, 'wide'], [2360, 'glad'], [3060, 'rest']],
      parts: {
        head: {
          at: [0, 600, 700, 820, 1360, 1460, 1580, 2060, 2170, 2300, 2460, 2560, 2660, 2800, 2960],
          ty: [0, 0, 2.5, 0, 0, 2.5, 0, 0, 5, 0, 0, 5, -6, 0, 0],
          rot: [0, 0, -4, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        },
        earL: { at: [0, 640, 730, 850, 2120, 2220, 2340, 2600, 2700], rot: [0, 0, -24, 0, 0, -26, -12, -12, 0] },
        earR: { at: [0, 1400, 1490, 1610, 2120, 2220, 2340, 2600, 2700], rot: [0, 0, 24, 0, 0, 26, 12, 12, 0] },
        tail: { at: [0, 2300, 2420, 2560, 2700, 2840, 2980], rot: [0, 0, -14, 10, -14, 8, 0] },
        ring: { at: [0, 2140, 2260, 2380, 2500, 2640, 2760, 2880], rot: [0, 0, 20, -14, 0, 24, -14, 0] },
      },
      onHead: (
        <>
          {thrown({ at: 200, land: 640, off: 2600, fill: '#E8735F', rx: 13, ry: 4.8, gap: 5.4, tip: [15, 15], down: [6, 20], lean: -26, away: -34 })}
          {thrown({ at: 960, land: 1400, off: 2600, fill: '#8EC9F0', rx: 13, ry: 4.8, gap: 5.4, tip: [81, 15], down: [-6, 20], lean: 26, away: 34 })}
          {/* and the big one over everything, down to his ears */}
          {thrown({ at: 1680, land: 2040, off: 2600, fill: '#F2C462', rx: 34, ry: 9.4, gap: 27, tip: [48, 12], down: [0, 44], lean: 0, away: 6 })}
        </>
      ),
    }),
  },

  joy: {
    says: 'Drums with both hooves until everything on him hops',
    ms: 2600,
    frames: [490, 1420, 1540],
    scene: ({ stage }) => {
      const beats = [...new Set([...LEFT, ...RIGHT])].sort((a, b) => a - b);
      const nod = swings(280, 250, 8, -5, 5);
      return {
        looks: [[0, 'rest'], [160, 'glad'], [1290, 'shut'], [1480, 'tight'], [1680, 'glad'], [2480, 'rest']],
        parts: {
          pawL: drum(LEFT, 30),
          pawR: drum(RIGHT, -30),
          head: { at: nod.at, rot: nod.v, ty: nod.v.map((_, i) => (i > 1 && i < nod.v.length - 1 ? (i % 2 ? 2 : -2) : 0)) },
          all: { at: [0, 1280, 1400, 1480, 1580, 1720, 1960, 2050, 2120, 2210, 2340], ty: [0, 0, -7, 0, 0, 0, 0, -7, 0, 0, 0], sy: [1, 0.96, 1.03, 0.93, 1.02, 1, 0.97, 1.03, 0.93, 1.02, 1], sx: [1, 1.02, 0.99, 1.03, 1, 1, 1.01, 0.99, 1.03, 1, 1], ease: ['soft', 'out', 'in', 'out', 'soft', 'soft', 'out', 'in', 'out', 'soft'] },
          shadow: { at: [0, 1280, 1400, 1480, 1960, 2050, 2120], s: [1, 1, 0.94, 1, 1, 0.94, 1] },
          ring: { at: nod.at, rot: nod.v.map(v => v * -4) },
          hay: hops(beats, -3, -8),
          bell: hops(beats, -3, -7),
          crown: hops(BOTH, 0, -12),
          // (it stands on the floor, and only shakes)
          wheat: { at: [0, 1280, 1400, 1480, 1600, 1740, 1880, 1960, 2050, 2120, 2240, 2380, 2520], ty: [0, 0, 7, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0], rot: [0, 0, 0, 0, 7, -5, 0, 0, 0, 0, 7, -4, 0], ease: ['soft', 'out', 'in', 'soft', 'soft', 'soft', 'soft', 'out', 'in', 'soft', 'soft', 'soft'] },
          tail: { at: [0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250], rot: [0, -14, 10, -14, 10, -14, 10, -14, 10, 0] },
        },
        front: (
          <>
            {stage === 1 ? null : thump(LEFT, 33)}
            {stage === 1 ? null : thump(RIGHT, 67)}
            {note(14, 30, 560, '#B5DCC6', -5)}
            {love(92, 22, 1400, 1.1, '#F2A9A0', 7)}
          </>
        ),
      };
    },
  },
};
