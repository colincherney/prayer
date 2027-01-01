'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Path } from 'react-native-svg';

import { dots } from '../lyingParts';
import { Bit, led, note, swings, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Nib the rat. Small, clean, and busy from the moment he wakes. His drawing is RatLying in lyingMonthly.tsx: tail, body,
// head, earL, earR, nose, whiskers, eyes, pawL, pawR; the Lantern Keeper (stage 3) has a post with a lantern and its glow.
// (Parts inside his head count in the numbers of his standing art: his face is round (100, 92).)

const FUR = '#B9B4C2';
const SEAM = '#9D97A9';
const PINK = '#E8A9B4';
const CHEESE = '#F7D25C';
const RIND = '#DDA13A';
const RED = '#C9433A';
const GOLD = '#F2C462';

/** Where his paws lie: on the floor, or on the edge of the nutshell. */
const paws = (stage: number): [[number, number], [number, number]] => (stage === 1 ? [[58, 82], [72, 84]] : [[34, 94], [60, 94]]);

/** One of his ears once more, in front of his face. */
const flap = (x: number, t: Track) => (
  <Bit ox={x} oy={38.4} t={t}>
    <Circle cx={x} cy={38.4} r={14.4} fill={SEAM} />
    <Circle cx={x} cy={38.4} r={13.2} fill={FUR} />
    <Circle cx={x} cy={38.4} r={8.6} fill={PINK} />
  </Bit>
);

/** A slice of cheese with one big hole to look through (the middle of it is (48, 74)) and three small ones. */
const SLICE = 'M27 65 Q27 61 31 61.4 L66 65 Q70 65.6 70 69 L69 85 Q69 88.6 65 88.6 L31 88 Q27 88 27 84 Z M40.8 74 a7.2 7.2 0 1 0 14.4 0 a7.2 7.2 0 1 0 -14.4 0 Z';

export const RAT: PalMoments = {
  habit: {
    says: 'Washes behind his ears, and lets go of them one at a time',
    ms: 2900,
    frames: [600, 1440, 2060],
    scene: ({ stage }) => {
      const [left, right] = paws(stage);
      return {
        looks: [[0, 'rest'], [160, 'shut'], [1560, 'wide'], [1740, 'shut'], [2180, 'wide'], [2380, 'glad'], [2800, 'rest']],
        parts: {
          // both paws round and round on his nose, and then each has an ear to do
          pawL: led(left, 110, [[280, 40, 78], [400, 37, 70], [510, 43, 79], [620, 37, 70], [730, 43, 79], [840, 38, 71], [1020, 24, 62], [1160, 19, 36], [1440, 25, 60], [1520, 27, 72], [1680, 40, 78], [2160, 40, 78]], 2380),
          pawR: led(right, 110, [[280, 56, 78], [400, 59, 70], [510, 53, 79], [620, 59, 70], [730, 53, 79], [840, 58, 71], [1020, 55, 78], [1540, 55, 78], [1660, 70, 62], [1800, 77, 36], [2060, 71, 60], [2140, 69, 72]], 2380),
          earL: { at: [0, 1120, 1420, 1500, 1580, 1680, 1780, 1880], sy: [1, 1, 0.34, 0.34, 1.24, 0.88, 1.07, 1], rot: [0, 0, -16, -16, 10, -5, 2, 0], ease: ['hold', 'soft', 'hold', 'out', 'soft', 'soft', 'soft'] },
          earR: { at: [0, 1760, 2040, 2120, 2200, 2300, 2400, 2500], sy: [1, 1, 0.34, 0.34, 1.24, 0.88, 1.07, 1], rot: [0, 0, 16, 16, -10, 5, -2, 0], ease: ['hold', 'soft', 'hold', 'out', 'soft', 'soft', 'soft'] },
          head: {
            at: [0, 180, 290, 400, 510, 620, 730, 840, 1020, 1440, 1560, 1700, 2060, 2180, 2400, 2640],
            ty: [0, -1, 4, 2, 5, 2, 5, 3, 2, 4, 0, 2, 4, 0, -1, 0],
            rot: [0, 0, 0, -2, 2, -2, 2, 0, -4, -9, 2, 2, 9, -2, 0, 0],
          },
          nose: { at: [0, 2400, 2480, 2560, 2640, 2720], s: [1, 1, 1.35, 0.95, 1.3, 1] },
          whiskers: { at: [0, 2400, 2480, 2560, 2640, 2720], sx: [1, 1, 1.08, 0.97, 1.06, 1] },
        },
      };
    },
  },

  sleep: {
    says: 'Pulls his ears down over his eyes, and one of them will not stay',
    ms: 3200,
    frames: [680, 1400, 2200],
    scene: ({ stage }) => {
      const [left, right] = paws(stage);
      return {
        looks: [[0, 'rest'], [140, 'half'], [520, 'up'], [860, 'shut'], [2040, 'wink'], [2500, 'shut'], [3060, 'rest']],
        parts: {
          // (they are in front of his face meanwhile)
          earL: { at: [0, 640, 3080], o: [1, 0, 1], ease: 'hold' },
          earR: { at: [0, 640, 3080], o: [1, 0, 1], ease: 'hold' },
          pawL: led(left, 260, [[560, 17, 46], [660, 17, 45], [900, 29, 69], [980, 30, 66], [1060, 29, 68], [2820, 29, 68]], 3100),
          pawR: led(right, 300, [[560, 79, 46], [660, 79, 45], [900, 67, 69], [980, 66, 66], [1060, 67, 68], [2020, 67, 68], [2180, 67, 72], [2340, 79, 47], [2520, 67, 69], [2820, 67, 68]], 3100),
          head: {
            at: [0, 260, 560, 660, 900, 1060, 1500, 1960, 2040, 2200, 2520, 2640, 2860, 3120],
            ty: [0, 1, -2, -2, 5, 4, 2.5, 5, 0, 1, 5, 4, 3, 0],
            rot: [0, 0, 0, 0, 0, 2, 3, 3, -3, -2, 2, 3, 2, 0],
          },
          body: { at: [0, 1060, 1500, 1960, 2100, 2640, 3000], sy: [1, 1, 1.06, 1, 1.02, 1.04, 1], sx: [1, 1, 1.015, 1, 1, 1.01, 1] },
          nose: { at: [0, 1100, 1500, 1960, 2100], s: [1, 1, 1.2, 1, 1] },
          lantern: { at: [0, 200, 420, 640, 900], rot: [0, 8, -6, 3, 0] },
          glow: { at: [0, 120, 360, 900, 2900, 3100], s: [1, 1, 1.25, 0.9, 0.9, 1] },
        },
        onHead: (
          <>
            {flap(23.5, { at: [0, 639, 640, 660, 900, 990, 1070, 2840, 3040, 3080, 3081], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0], tx: [0, 0, 0, 0, 11, 11, 11, 11, 0, 0, 0], ty: [0, 0, 0, 0, 17.4, 14.6, 16, 16, -2, 0, 0], ease: ['hold', 'hold', 'line', 'soft', 'soft', 'soft', 'line', 'soft', 'soft', 'hold'] })}
            {flap(72.5, { at: [0, 639, 640, 660, 900, 990, 1070, 2020, 2110, 2200, 2290, 2350, 2530, 2610, 2840, 3040, 3080, 3081], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], tx: [0, 0, 0, 0, -11, -11, -11, -11, 1, -0.6, 0, 0, -11, -11, -11, 0, 0, 0], ty: [0, 0, 0, 0, 17.4, 14.6, 16, 16, -5, 2, 0, 0, 17.4, 15.6, 16, -2, 0, 0], ease: ['hold', 'hold', 'line', 'soft', 'soft', 'soft', 'line', 'out', 'soft', 'soft', 'line', 'soft', 'soft', 'line', 'soft', 'soft', 'hold'] })}
          </>
        ),
        front: (
          <>
            {zzz(82, 24, 1160, 2040, { many: 2, ink: '#F7DFA0' })}
            {zzz(82, 24, 2540, 3060, { many: 1, ink: '#F7DFA0' })}
          </>
        ),
      };
    },
  },

  play: {
    says: 'Nibbles a hole in the cheese, to look at you through it',
    ms: 3200,
    frames: [780, 1980, 2760],
    scene: ({ stage }) => {
      const [left, right] = paws(stage);
      return {
        looks: [[0, 'rest'], [80, 'left'], [420, 'down'], [620, 'shut'], [1160, 'wide'], [1360, 'down'], [1560, 'wink'], [2460, 'shut'], [2860, 'glad'], [3100, 'rest']],
        parts: {
          pawL: led(left, 60, [[300, 12, 92], [520, 28, 82], [1180, 28, 82], [1300, 28, 88], [1560, 38, 68], [1900, 38, 68], [2100, 38, 69], [2380, 30, 80], [2700, 38, 78]], 2900),
          pawR: led(right, 200, [[520, 68, 82], [1180, 68, 82], [1300, 68, 88], [1560, 78, 68], [1900, 78, 68], [2100, 78, 69], [2380, 66, 80], [2700, 58, 78]], 2900),
          head: {
            at: [0, 260, 540, 640, 710, 780, 850, 920, 990, 1060, 1130, 1200, 1340, 1580, 1780, 2060, 2300, 2420, 2500, 2580, 2660, 2740, 2900, 3100],
            ty: [0, 1, 1, 0, 3, 0, 3, 0, 3, 0, 3, 0, 2, -1, -2, -2, 0, 0, 3, 0, 3, 0, -1, 0],
            rot: [0, -5, 0, 0, 2, 0, -2, 0, 2, 0, -2, 0, 2, 3, 6, -5, 0, 0, 1, 0, -1, 0, 0, 0],
          },
          earL: { at: [0, 1160, 1260, 1380, 2860, 2960, 3080], rot: [0, 0, -14, 0, 0, -10, 0] },
          earR: { at: [0, 1160, 1260, 1380, 2860, 2960, 3080], rot: [0, 0, 14, 0, 0, 10, 0] },
          tail: { at: [0, 2780, 2900, 3040, 3160], rot: [0, 0, -12, 8, 0] },
        },
        onHead: (
          // along the floor, up to his teeth, a look at it, up to his eye, and all of it gone in three bites
          <Bit ox={48} oy={74} t={{ at: [0, 30, 300, 520, 1180, 1300, 1560, 2100, 2380, 2460, 2500, 2540, 2580, 2620, 2660, 2700], o: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], tx: [-64, -64, -16, 0, 0, 0, 10.2, 10.2, 0, 0, 0, 0, 0, 0, 0, 0], ty: [18, 18, 17, 0, 0, 7, -15.4, -15.4, 0, 0, 0, 0, 0, 0, 2, 2], s: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.72, 0.72, 0.44, 0.44, 0.2, 0.1], ease: ['hold', 'out', 'soft', 'line', 'soft', 'soft', 'line', 'soft', 'line', 'out', 'line', 'out', 'line', 'out', 'line'] }}>
            <Path d={SLICE} fill={CHEESE} fillRule="evenodd" />
            <Path d={dots([34, 79, 2.6], [61, 70.4, 2.2], [60, 83, 2.8], [34.6, 67.4, 1.8])} fill={RIND} />
            <Path d="M30.6 88 H66" stroke={RIND} strokeWidth={2.6} strokeLinecap="round" />
            {/* the piece that has to go first */}
            <Bit ox={48} oy={74} t={{ at: [0, 709, 710, 850, 851, 990, 991, 1130, 1131], s: [1, 1, 0.8, 0.8, 0.56, 0.56, 0.3, 0.3, 0], ease: 'hold' }}>
              <Circle cx={48} cy={74} r={7.8} fill={CHEESE} />
            </Bit>
          </Bit>
        ),
        front: (
          <>
            {[710, 990].map((at, i) => (
              <Bit key={at} t={{ at: [0, at, at + 60, at + 420, at + 520], o: [0, 0, 1, 1, 0], ty: [0, 0, 2, 22, 24], tx: [0, 0, 0, i ? 4 : -4, i ? 4 : -4], ease: ['hold', 'line', 'in', 'line'] }}>
                <Path d={dots([44, 82, 1.5], [52, 81, 1.2], [49, 84, 1.3])} fill={CHEESE} />
              </Bit>
            ))}
          </>
        ),
      };
    },
  },

  joy: {
    says: 'Blows a party horn, and it bops him on the nose',
    ms: 2700,
    frames: [420, 1560, 2120],
    scene: ({ stage }) => {
      const [left] = paws(stage);
      // out and back, out and back, and then as far as it goes
      const beats = [0, 300, 400, 560, 680, 800, 900, 1040, 1160, 1320, 1440, 1900, 2010];
      const out = [0.1, 0.1, 0.62, 0.6, 0.1, 0.1, 0.66, 0.64, 0.1, 0.1, 1, 0.98, 0.1];
      const shake = swings(1440, 46, 9, 1.2, -1.2);
      return {
        looks: [[0, 'rest'], [120, 'down'], [280, 'tight'], [620, 'glad'], [800, 'tight'], [1100, 'glad'], [1320, 'tight'], [1960, 'nose'], [2040, 'tight'], [2260, 'glad'], [2600, 'rest']],
        parts: {
          all: {
            at: [0, 260, 400, 520, 780, 900, 1020, 1280, 1460, 1640, 1740, 1900],
            ty: [0, 1.5, -4, 0, 1.5, -4.5, 0, 2, -10, 0, 0, 0],
            rot: stage === 1 ? [0, 2, -5, 0, 2, -5, 0, 3, -8, 3, -1, 0] : [0, 0, 0, 0, 0, 0, 0, 0, -2, 0, 0, 0],
            sy: [1, 0.96, 1.03, 1, 0.96, 1.03, 1, 0.93, 1.05, 0.95, 1.02, 1],
            ease: ['soft', 'out', 'in', 'soft', 'out', 'in', 'soft', 'out', 'in', 'soft', 'soft'],
          },
          shadow: { at: [0, 1280, 1460, 1640], s: [1, 1, 0.9, 1] },
          head: { at: [0, 260, 400, 560, 780, 900, 1040, 1280, 1440, 1900, 2000, 2070, 2200, 2360, 2500], rot: [0, 4, -5, 0, 4, -5, 0, 6, -7, -6, -3, 9, 3, 0, 0], ty: [0, 2, -2, 0, 2, -2, 0, 3, -3, -3, -1, 1, 0, 0, 0] },
          earL: { at: [0, 1160, 1300, 1440, 1900, 2060, 2180, 2300], rot: [0, 0, 10, -20, -20, 18, -6, 0] },
          earR: { at: [0, 1160, 1300, 1440, 1900, 2060, 2180, 2300], rot: [0, 0, -10, 20, 20, -18, 6, 0] },
          nose: { at: [0, 2020, 2080, 2200, 2300, 2420], s: [1, 1, 1.7, 1.15, 1.35, 1] },
          tail: { at: [0, 1160, 1320, 1460, 1620, 1780, 1940], rot: [0, 0, 10, -20, -8, -18, 0] },
          pawL: led(left, 90, [[260, 39, 82], [1960, 39, 82], [2040, 36, 86]], 2260),
          // (his lamp post stays where it stands)
          post: { at: [0, 1280, 1460, 1640], ty: [0, 0, 10, 0], ease: ['hold', 'out', 'in'] },
          lantern: { at: [0, 1320, 1600, 1900, 2200, 2480], rot: [0, 0, -12, 9, -5, 0] },
          glow: { at: [0, 1320, 1460, 1900, 2300], s: [1, 1, 1.3, 1.25, 1] },
        },
        onHead: (
          <>
            {/* both cheeks full */}
            <Bit ox={48} oy={72} t={{ at: [0, 279, 280, 400, 580, 800, 900, 1060, 1320, 1440, 1900, 2000], o: [0, 0, 0.7, 0.7, 0, 0, 0.7, 0, 0, 0.8, 0.8, 0], s: [0.8, 0.8, 0.86, 1.05, 0.9, 0.86, 1.05, 0.9, 0.86, 1.1, 1.06, 0.9] }}>
              <Path d={dots([31, 71, 5.6], [65, 71, 5.6])} fill="#E8998A" />
            </Bit>
            <Bit ox={40} oy={77} t={{ at: shake.at, rot: shake.v }}>
              <Bit ox={40} oy={77} t={{ at: [0, 90, 240, 2080, 2240], s: [0, 0, 1, 1, 0], rot: [0, 0, 0, 0, -50], ease: ['hold', 'back', 'line', 'in'] }}>
                <Bit ox={36} oy={77} t={{ at: beats, sx: out, ease: 'out' }}>
                  <Path d="M36 73 H-1 Q-5 73 -5 77 Q-5 81 -1 81 H36 Z" fill={RED} />
                  <Path d="M29 73 H23 V81 H29 Z M17 73 H11 V81 H17 Z M5 73 H-1 V81 H5 Z" fill={GOLD} />
                </Bit>
                <Bit ox={36} oy={75} t={{ at: beats, tx: out.map(v => -41 * (v - 0.1) - 4), s: out.map(v => 1.1 - v * 0.62), rot: out.map(v => -260 * v), ease: 'out' }}>
                  <Circle cx={36} cy={75} r={7.4} fill={RED} />
                  <Path d="M36 75 q2.6 -2.4 3.4 0.8 q0 4 -4 3.8 q-5 -0.8 -4.6 -5.4 q1 -4.6 6 -4.4" stroke={GOLD} strokeWidth={1.8} fill="none" strokeLinecap="round" />
                </Bit>
                <Path d="M43 74.4 L35 73 V81 L43 79.6 Z" fill={GOLD} />
              </Bit>
            </Bit>
          </>
        ),
        front: (
          <>
            {note(4, 50, 860, '#F7DFA0', -5)}
            {/* paper, red and gold, and it takes its time coming down */}
            <Bit ox={70} oy={10} t={{ at: [0, 1420, 1421, 1700, 2100, 2500, 2660], o: [0, 0, 1, 1, 1, 1, 0], s: [0.3, 0.3, 0.3, 1, 1, 1, 1], ty: [24, 24, 24, -12, 10, 46, 60], tx: [0, 0, 0, -4, 4, -3, -4], rot: [0, 0, 0, -6, 5, -6, -6], ease: ['hold', 'hold', 'out', 'soft', 'line', 'line'] }}>
              <Path d="M18 -18 l5 2 l-2 4 l-5 -2 Z M62 -32 l2 5 l-4 2 l-2 -5 Z M108 -16 l5 -2 l2 4 l-5 2 Z M92 2 l4 3 l-3 4 l-4 -3 Z M44 -4 l5 -1 l1 4 l-5 1 Z" fill={GOLD} />
              <Path d="M38 -26 l4 3 l-3 4 l-4 -3 Z M84 -24 l5 -1 l1 4 l-5 1 Z M6 2 l5 -2 l2 4 l-5 2 Z M126 0 l3 4 l-4 3 l-3 -4 Z M70 -8 l3 4 l-4 3 l-3 -4 Z" fill="#E8735F" />
            </Bit>
          </>
        ),
      };
    },
  },
};
