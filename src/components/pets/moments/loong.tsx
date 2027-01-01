'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Path } from 'react-native-svg';

import { dots, sparkle } from '../lyingParts';
import { Bit, led, note, swings, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Long the dragon. A rain dragon with a fierce brow and no fierceness in him. His drawing is LoongLying in
// lyingMonthly.tsx: tail, body, head, mane, browL, browR, mouth, whiskerL, whiskerR, eyes, pawL, pawR; shell and cap
// while he is still in the egg (stage 1), feet and his pearl after it, and two more pearls at the end (stage 3).
// (Parts inside his head count in the numbers of his standing art; his nose is at (48, 70) of the lying one.)

const CLOUD = '#E4ECF2';
const RAIN = '#9CCFE8';
const PEARL = '#F7F2E8';
const GOLD = '#F2C462';
const RED = '#E8735F';

/** Where his pearl floats, once he has one. */
const pearlAt = (stage: number): [number, number] => (stage === 3 ? [98, 26] : [104, 30]);

/** Up and down on every beat: `n` hops of `h`, `each` ms apart, the first at `from`. */
function hops(from: number, each: number, n: number, h: number) {
  const at = [0, from];
  const v = [0, 0];
  for (let i = 0; i < n; i++) {
    at.push(from + each * i + each * 0.45, from + each * (i + 1));
    v.push(-h, 0);
  }
  return { at, v, ease: ['hold', ...Array.from({ length: n }, () => ['out', 'in'] as const).flat()] as Track['ease'] };
}

export const LOONG: PalMoments = {
  habit: {
    says: 'Sneezes a very small cloud, and it rains on him',
    ms: 3000,
    frames: [640, 1120, 1700],
    scene: () => {
      const tickle = swings(120, 90, 5, 6);
      return {
        looks: [[0, 'rest'], [180, 'half'], [600, 'tight'], [980, 'wide'], [1220, 'up'], [1700, 'tight'], [1860, 'up'], [2120, 'tight'], [2320, 'glad'], [2880, 'rest']],
        parts: {
          head: {
            at: [0, 300, 640, 770, 920, 1120, 1500, 1700, 1800, 2120, 2220, 2700, 2900],
            rot: [0, -3, -9, 8, 2, 0, -4, -4, -2, -4, -2, 0, 0],
            ty: [0, -1, -3, 4, 1, 0, -1, 1, -1, 1, -1, 0, 0],
            ease: ['soft', 'soft', 'in', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft'],
          },
          whiskerL: { at: [...tickle.at, 770, 900, 1040, 1180], rot: [...tickle.v, 28, -8, 4, 0] },
          whiskerR: { at: [...tickle.at, 770, 900, 1040, 1180], rot: [...tickle.v.map(v => -v), -28, 8, -4, 0] },
          browL: { at: [0, 300, 640, 770, 1000, 1220, 2300, 2500], ty: [0, -2, -4, 2, 0, -3, -3, 0] },
          browR: { at: [0, 300, 640, 770, 1000, 1220, 2300, 2500], ty: [0, -2, -4, 2, 0, -3, -3, 0] },
          body: { at: [0, 640, 770, 940, 1100], sy: [1, 1.07, 0.94, 1.02, 1] },
          tail: { at: [0, 700, 800, 920, 1040], rot: [0, 0, -26, 10, 0] },
          cap: { at: [0, 770, 890, 1040, 1100], ty: [0, 0, -9, 0, 0], rot: [0, 0, 8, 0, 0], ease: ['hold', 'out', 'in', 'soft'] },
          shell: { at: [0, 770, 860, 960, 1060], rot: [0, 0, 3, -2, 0] },
          pearl: { at: [0, 770, 880, 1020, 1120], ty: [0, 0, -7, 1, 0] },
          pearls: { at: [0, 800, 910, 1050, 1150], ty: [0, 0, -5, 1, 0] },
        },
        front: (
          <>
            {/* out of his nose, and up to where rain comes from */}
            <Bit ox={46} oy={4} t={{ at: [0, 769, 770, 1120, 1300, 2560, 2860], o: [0, 0, 1, 1, 1, 1, 0], s: [0.2, 0.2, 0.25, 1.1, 1, 1, 1.15], ty: [66, 66, 66, -2, 0, 0, -5], ease: ['hold', 'hold', 'out', 'soft', 'line', 'line'] }}>
              <Path d={dots([35, 5, 7], [46, 1, 9.4], [57, 5, 7]) + 'M29 8 H63 Q63 13 58 13 H34 Q29 13 29 8 Z'} fill={CLOUD} />
              <Path d="M39 0 Q45 -5 52 -2" stroke="#FFFFFF" strokeWidth={2} fill="none" strokeLinecap="round" />
            </Bit>
            {[1400, 1820, 2180].map((at, i) => (
              <Bit key={at} t={{ at: [0, at - 1, at, at + 300, at + 301], o: [0, 0, 1, 1, 0], ty: [0, 0, 0, 40 + i * 4, 40 + i * 4], ease: ['hold', 'hold', 'in', 'hold'] }}>
                <Path d={i === 1 ? 'M41 15 v4 M51 17 v4' : 'M37 16 v4 M46 14 v4 M55 17 v4'} stroke={RAIN} strokeWidth={2.4} strokeLinecap="round" />
              </Bit>
            ))}
          </>
        ),
      };
    },
  },

  sleep: {
    says: 'Counts his own whiskers, and is asleep before the second one',
    ms: 3200,
    frames: [520, 1260, 2300],
    scene: () => ({
      looks: [[0, 'rest'], [160, 'left'], [900, 'right'], [1320, 'half'], [1660, 'shut'], [3080, 'rest']],
      parts: {
        // one: up it goes, and gets a good look
        whiskerL: { at: [0, 240, 420, 520, 620, 720, 900, 1700, 2000, 2350, 2700, 3000], rot: [0, 0, 24, 16, 24, 16, 0, 0, -5, 0, -5, 0] },
        // two: up it... goes...
        whiskerR: { at: [0, 940, 1300, 1480, 1760, 2000, 2350, 2700, 3000], rot: [0, 0, -16, -12, 9, 5, 9, 5, 0] },
        head: { at: [0, 240, 520, 900, 1100, 1320, 1480, 1760, 2000, 2350, 2700, 2960, 3140], rot: [0, -4, -4, 0, 4, 4, 2, 5, 5, 6, 5, 5, 0], ty: [0, -1, -1, 0, -1, 0, 3, 6, 5, 6.5, 5, 6, 0] },
        browL: { at: [0, 240, 900, 1320, 1760, 2960, 3140], ty: [0, -3, -2, 0, 2, 2, 0] },
        browR: { at: [0, 240, 900, 1320, 1760, 2960, 3140], ty: [0, -1, -3, 0, 2, 2, 0] },
        body: { at: [0, 1760, 2060, 2400, 2720, 3040], sy: [1, 1, 1.06, 1, 1.06, 1] },
        tail: { at: [0, 1500, 1800, 2960, 3140], rot: [0, 0, 12, 12, 0] },
        pearl: { at: [0, 1500, 1900, 2900, 3140], ty: [0, 0, 7, 7, 0], s: [1, 1, 0.86, 0.86, 1] },
      },
      front: (
        <>
          {/* that is one */}
          <Bit ox={3} oy={56} t={{ at: [0, 419, 420, 560, 820, 900], o: [0, 0, 1, 1, 1, 0], s: [0.3, 0.3, 0.3, 1.2, 1, 0.6], ease: ['hold', 'hold', 'out', 'soft', 'line'] }}>
            <Path d={sparkle(3, 56, 5)} fill={GOLD} />
          </Bit>
          {zzz(74, 34, 1760, 3080, { many: 3, ink: '#F7DFA0' })}
        </>
      ),
    }),
  },

  play: {
    says: 'Bats his pearl up with his tail, and catches it on his nose',
    ms: 3200,
    frames: [500, 1300, 2480],
    scene: ({ stage }) => {
      const small = stage === 1;
      const home: [number, number] = small ? [112, 74] : pearlAt(stage);
      // down to his tail, up and over, onto his nose, and off it again with a nod
      const way: Track = {
        ...led(home, 100, [[380, 152, 44], [470, 154, 47], [780, 104, -22], [1140, 48, 66], [1230, 48, 61], [1320, 48, 66.5], [2280, 48, 66.5], [2360, 48, 70], [2520, 50, 40]], 2960),
        ease: ['hold', 'soft', 'soft', 'out', 'in', 'out', 'in', 'hold', 'soft', 'out', 'soft'],
      };
      const shiver = swings(1400, 60, 13, 2.4);
      return {
        looks: [[0, 'rest'], [160, 'right'], [520, 'up'], [1000, 'wide'], [1140, 'nose'], [2290, 'tight'], [2460, 'up'], [2800, 'glad'], [3120, 'rest']],
        parts: {
          pearl: way,
          tail: { at: [0, 200, 400, 480, 620, 760, 2500, 2640, 2800], rot: [0, 0, 22, -34, 8, 0, 0, -14, 0], ease: ['hold', 'soft', 'out', 'soft', 'soft', 'hold', 'soft', 'soft'] },
          head: {
            at: [0, 300, 560, 900, 1140, 1230, 1320, 2280, 2360, 2460, 2640, 2900],
            rot: [0, 5, 0, -3, 0, 0, 0, 0, 0, 0, 0, 0],
            ty: [0, 0, -1, -2, 2.5, 0, 0.5, 0.5, 4, -3, 0, 0],
            ease: ['soft', 'soft', 'soft', 'in', 'out', 'soft', 'hold', 'soft', 'out', 'soft', 'soft'],
          },
          // not a breath, not a whisker
          whiskerL: { at: [...shiver.at, 2460, 2620, 2780], rot: [...shiver.v, 20, -6, 0] },
          whiskerR: { at: [...shiver.at, 2460, 2620, 2780], rot: [...shiver.v, -20, 6, 0] },
          browL: { at: [0, 1140, 1320, 2300, 2500], ty: [0, 0, -4, -4, 0] },
          browR: { at: [0, 1140, 1320, 2300, 2500], ty: [0, 0, -4, -4, 0] },
          cap: { at: [0, 1140, 1230, 1340], ty: [0, 0, -3, 0] },
          shell: { at: [0, 60, 160, 260, 360], rot: [0, 3, -3, 2, 0] },
          pearls: { at: [0, 780, 1140, 1320, 2300, 2700], ty: [0, 0, 5, 4, 4, 0] },
        },
        front: small ? (
          // (the one in the egg borrows his: it comes out of the shell and goes back into it)
          <Bit ox={112} oy={74} t={{ ...way, o: way.at.map((_, i) => (i === 0 || i === way.at.length - 1 ? 0 : 1)) }}>
            <Circle cx={112} cy={74} r={10.5} fill={GOLD} opacity={0.35} />
            <Circle cx={112} cy={74} r={6.4} fill={PEARL} />
          </Bit>
        ) : null,
      };
    },
  },

  joy: {
    says: 'Dances the whole dragon dance alone, and is both ends of it',
    ms: 2800,
    frames: [480, 1040, 1880],
    scene: ({ stage }) => {
      const beat = 280;
      const sway = swings(200, beat, 7, 10);
      const hop = hops(200, beat, 8, 5);
      const drum = (late: number): Track => {
        const h = hops(200 + late, beat * 2, 4, 7);
        return { at: h.at, ty: h.v, ease: h.ease };
      };
      const pops: [number, number, number, string][] = [[14, 14, 480, GOLD], [128, 4, 1040, RED], [70, -22, 1600, GOLD], [6, 40, 1880, RED]];
      return {
        looks: [[0, 'rest'], [140, 'glad'], [2600, 'rest']],
        parts: {
          all: { at: hop.at, ty: hop.v, ease: hop.ease },
          shadow: { at: hop.at, s: hop.v.map(v => (v ? 0.9 : 1)), ease: hop.ease },
          head: { at: sway.at, rot: sway.v },
          whiskerL: { at: sway.at, rot: sway.v.map(v => v * 2) },
          whiskerR: { at: sway.at, rot: sway.v.map(v => v * 2) },
          tail: { at: sway.at, rot: sway.v.map(v => -v * 2.6) },
          pawL: drum(0),
          pawR: drum(beat),
          feet: drum(beat),
          cap: { at: hop.at, ty: hop.v.map(v => v * 0.8), ease: hop.ease },
          pearl: stage === 1 ? { at: [0, 1], ty: [0, 0] } : { at: sway.at, tx: sway.v.map(v => v * 1.4), ty: sway.v.map(v => -Math.abs(v) * 0.6) },
          pearls: { at: sway.at, ty: sway.v.map(v => v * 0.4) },
        },
        front: (
          <>
            {pops.map(([x, y, at, fill]) => (
              <Bit key={at} ox={x} oy={y} t={{ at: [0, at - 1, at, at + 140, at + 420, at + 560], o: [0, 0, 1, 1, 1, 0], s: [0.2, 0.2, 0.2, 1.3, 1, 1.25], rot: [0, 0, 0, 30, 45, 60], ease: ['hold', 'hold', 'out', 'soft', 'line'] }}>
                <Path d={sparkle(x, y, 8)} fill={fill} />
                <Path d={dots([x - 10, y - 8, 1.5], [x + 11, y - 6, 1.5], [x + 7, y + 10, 1.5], [x - 9, y + 9, 1.5])} fill={fill} />
              </Bit>
            ))}
            {note(150, 34, 760, '#F7DFA0', 6)}
          </>
        ),
      };
    },
  },
};
