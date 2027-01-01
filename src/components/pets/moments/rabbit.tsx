'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Path } from 'react-native-svg';

import { dots } from '../lyingParts';
import { Bit, led, love, note, puff, swings, together, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Mochi the rabbit. Curious, soft, and ruled by her ears. Her drawing is RabbitLying in lyingMonthly.tsx: body, head,
// earL (the one that stands up), earR (the one that lies back), nose, mouth, eyes, pawL, pawR; tail once she is out of
// her teacup, cup while she is in it (stage 1), and the moon she grew up to have (stage 3).

const CAKE = '#F7C3D2';
const CAKE_LIGHT = '#FDE3EA';
const LEAF = '#8DAA62';
const BLUSH = '#F0A0A8';

/** In the teacup everything of her is five higher. */
const lift = (stage: number) => (stage === 1 ? 5 : 0);
const paws = (stage: number): [[number, number], [number, number]] => (stage === 1 ? [[57, 78], [70, 80]] : [[36, 92], [62, 92]]);

/** The moon as the two younger ones see it, or would have. */
const MOON = (
  <>
    <Circle cx={118} cy={16} r={24} fill="#F4EED8" opacity={0.16} />
    <Circle cx={118} cy={16} r={17} fill="#F4EED8" />
    <Path d={dots([112, 11, 3.4], [124, 19, 2.6], [115, 23, 2])} fill="#DDD3B4" />
  </>
);

export const RABBIT: PalMoments = {
  habit: {
    says: 'Hears something far away, and it is her own tummy',
    ms: 3000,
    frames: [660, 1560, 2260],
    scene: ({ stage }) => {
      const up = lift(stage);
      const [, right] = paws(stage);
      const rumble = swings(1400, 42, 11, 1.7);
      const shake: Track = { at: rumble.at, tx: rumble.v };
      return {
        looks: [[0, 'rest'], [220, 'wide'], [540, 'left'], [980, 'right'], [1400, 'wide'], [1740, 'down'], [2080, 'glad'], [2560, 'up'], [2860, 'rest']],
        parts: {
          earL: { at: [0, 260, 340, 460, 620, 880, 1100, 1360, 1460, 1700, 1960, 2120, 2240, 2560, 2760, 2920], rot: [0, -22, -16, -18, -42, -40, 10, 12, 44, 40, 58, 74, 68, 68, -8, 0] },
          earR: { at: [0, 260, 340, 460, 620, 880, 1100, 1360, 1460, 1700, 1960, 2120, 2240, 2560, 2760, 2920], rot: [0, -54, -46, -50, -66, -64, -22, -20, 12, 8, 26, 34, 30, 30, -10, 0] },
          head: { at: [0, 240, 440, 620, 880, 1100, 1360, 1480, 1740, 2080, 2240, 2560, 2760, 2940], rot: [0, 0, 0, -7, -7, 7, 7, 2, 5, 4, 5, 4, -3, 0], ty: [0, -3, -2, -1, -1, -1, -1, -3, 2, 3, 4, 3, 0, 0] },
          body: shake,
          cup: shake,
          nose: { at: [0, 500, 560, 620, 680, 940, 1000, 1060, 1120], s: [1, 1, 1.3, 0.9, 1, 1, 1.3, 0.9, 1] },
          // oh
          pawR: led(right, 1900, [[2120, 53, 78 - up], [2200, 52, 76 - up], [2520, 52, 77 - up]], 2740),
          tail: { at: [0, 1400, 1480, 1580, 1680], rot: [0, 0, 16, -10, 0] },
        },
        onHead: (
          <Bit ox={48} oy={70 - up} t={{ at: [0, 1900, 2160, 2560, 2860], o: [0, 0, 0.85, 0.85, 0], s: [0.8, 0.8, 1.08, 1.02, 1] }}>
            <Path d={dots([31.4, 70.3 - up, 6.4], [64.6, 70.3 - up, 6.4])} fill={BLUSH} />
          </Bit>
        ),
        front: (
          // (it comes from in there)
          <Bit ox={104} oy={78} t={{ at: [0, 1399, 1400, 1480, 1560, 1640, 1720, 1800, 1980], o: [0, 0, 1, 1, 1, 1, 1, 1, 0], s: [0.7, 0.7, 0.7, 1.1, 0.9, 1.12, 0.92, 1.1, 1.2] }}>
            <Path d="M88 70 q-5 8 0 16 M80 66 q-8 12 0 24 M120 70 q5 8 0 16 M128 66 q8 12 0 24" stroke="#D98FA0" strokeWidth={2.8} fill="none" strokeLinecap="round" />
            <Path d="M96 78 l4 -4 l4 7 l4 -7 l4 4" stroke="#D98FA0" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Bit>
        ),
      };
    },
  },

  sleep: {
    says: 'Stays up to see the moon, and misses it by a minute',
    ms: 3200,
    frames: [420, 1380, 2320],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [140, 'up'], [760, 'half'], [960, 'up'], [1280, 'half'], [1540, 'shut'], [3060, 'rest']],
      parts: {
        head: { at: [0, 260, 620, 860, 980, 1180, 1420, 1640, 1900, 2300, 2700, 2920, 3120], ty: [0, -3, -2, 2, -3, -1, 4, 7, 6, 7.5, 6, 7, 0], rot: [0, 4, 4, 0, 5, 3, -1, -3, -3, -4, -3, -3, 0] },
        earL: { at: [0, 260, 620, 860, 980, 1180, 1460, 1640, 1760, 2900, 3140], rot: [0, -16, -14, 8, -18, -10, 34, 64, 58, 58, 0] },
        earR: { at: [0, 260, 620, 860, 980, 1280, 1560, 1760, 1880, 2900, 3140], rot: [0, -44, -42, -26, -46, -34, 4, 16, 12, 12, 0] },
        body: { at: [0, 1640, 1980, 2320, 2660, 3000], sy: [1, 1, 1.06, 1, 1.06, 1], sx: [1, 1, 1.01, 1, 1.01, 1] },
        nose: { at: [0, 1640, 1980, 2320, 2660, 3000], s: [1, 1, 1.25, 1, 1.25, 1] },
        // (the grown one has a moon of her own: it goes down, and comes up again when nobody looks)
        moon: { at: [0, 80, 460, 1720, 2000, 2340], o: [1, 1, 0, 0, 0.9, 1], ty: [0, 0, 46, 46, 16, 0], ease: ['hold', 'in', 'hold', 'line', 'out'] },
      },
      behind: stage === 3 ? null : (
        <Bit ox={118} oy={16} t={{ at: [0, 1719, 1720, 2280, 2420, 2640, 3080, 3081], o: [0, 0, 1, 1, 1, 1, 1, 0], ty: [62, 62, 62, -3, 0, 0, 64, 64], ease: ['hold', 'hold', 'out', 'soft', 'line', 'in', 'hold'] }}>
          {MOON}
        </Bit>
      ),
      front: <>{zzz(74, 30 - lift(stage), 1640, 3080, { many: 3, ink: '#D8CEF2' })}</>,
    }),
  },

  play: {
    says: 'Bites into a rice cake that will not let go',
    ms: 3200,
    frames: [1020, 1470, 1860],
    scene: ({ stage }) => {
      const up = lift(stage);
      const [left, right] = paws(stage);
      const [x, y] = stage === 1 ? [60, 84] : [49, 90];
      // how far her head comes up at each tug, and how long the cake has to be to reach it
      const tug = [6, 2, 9, 6, 16];
      const full = y - (72 - up) + 16;
      const long = (k: number) => (y - (72 - up) + k) / full;
      return {
        looks: [[0, 'rest'], [120, 'down'], [380, 'glad'], [560, 'shut'], [1160, 'tight'], [1520, 'wide'], [1620, 'tight'], [1800, 'nose'], [2120, 'glad'], [3060, 'rest']],
        parts: {
          head: {
            at: [0, 380, 540, 640, 800, 900, 1060, 1180, 1460, 1500, 1580, 1700, 1860, 2020, 2180, 2340, 2500, 2660, 2860],
            ty: [0, -1, 9, 8, -tug[0], -tug[1], -tug[2], -tug[3], -tug[4], -tug[4], 3, 0, 1.5, 0, 1.5, 0, 1.5, 0, 0],
            tx: [0, 0, x - 48, x - 48, 2, 0, 3, 1, 5, 5, -2, 0, 0, 0, 0, 0, 0, 0, 0],
            rot: [0, 0, 0, 0, 3, 1, 5, 3, 9, 9, -10, 0, 0, 0, 0, 0, 0, 0, 0],
            ease: ['soft', 'soft', 'soft', 'out', 'soft', 'out', 'soft', 'out', 'line', 'in', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft'],
          },
          earL: { at: [0, 560, 800, 900, 1060, 1180, 1460, 1500, 1580, 1720, 1860, 2020], rot: [0, 0, 16, 6, 22, 12, 30, 30, -38, 12, -4, 0] },
          earR: { at: [0, 560, 800, 900, 1060, 1180, 1460, 1500, 1580, 1720, 1860, 2020], rot: [0, 0, 8, 3, 12, 6, 16, 16, -50, 10, -4, 0] },
          pawL: led(left, 60, [[260, x - 13, y + 1], [1480, x - 13, y + 1], [1560, x - 15, y + 2]], 1900),
          pawR: led(right, 60, [[260, x + 13, y + 1], [1480, x + 13, y + 1], [1560, x + 15, y + 2]], 1900),
          mouth: { at: [0, 560, 1640, 2000, 2080, 2160, 2240, 2320, 2400, 2480, 2560, 2640], o: [1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], tx: [0, 0, 0, 0, -3, 3, -3, 3, -3, 3, -2, 0], ease: ['hold', 'hold', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft'] },
          tail: { at: [0, 1500, 1580, 1700, 2100, 2200, 2300, 2400, 2500], rot: [0, 0, 18, 0, 0, 14, -12, 12, 0] },
        },
        onHead: (
          // and when it does let go, all of it is on her nose
          <Bit ox={48} oy={72 - up} t={{ at: [0, 1499, 1500, 1580, 1700, 2000, 2120, 2300, 2420, 2600, 2700], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0], s: [0.3, 0.3, 0.5, 1.2, 1, 1, 0.74, 0.74, 0.48, 0.48, 0.1], ease: ['hold', 'hold', 'out', 'soft', 'line', 'soft', 'line', 'soft', 'line', 'in'] }}>
            <Path d={`M36 ${67 - up} Q40 ${60 - up} 48 ${63 - up} Q57 ${60 - up} 60 ${68 - up} Q66 ${75 - up} 58 ${79 - up} Q54 ${86 - up} 47 ${81 - up} Q38 ${84 - up} 37 ${77 - up} Q31 ${73 - up} 36 ${67 - up} Z`} fill={CAKE} />
            <Path d={`M41 ${67.6 - up} Q46 ${64.6 - up} 52 ${67 - up}`} stroke={CAKE_LIGHT} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          </Bit>
        ),
        front: (
          <Bit ox={x} oy={y + 4} t={{ at: [0, 60, 280, 1500, 1560, 1561], s: [0, 0, 1, 1, 1, 1], o: [1, 1, 1, 1, 1, 0], ease: ['hold', 'back', 'line', 'line', 'hold'] }}>
            {/* one end in her teeth, the other between her paws */}
            <Bit ox={x} oy={y} t={{ at: [0, 620, 621, 800, 900, 1060, 1180, 1460, 1499, 1500, 1501], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0], sy: [0.1, 0.1, 0.16, long(tug[0]), long(tug[1]), long(tug[2]), long(tug[3]), long(tug[4]), long(tug[4]), 0.5, 0.5], rot: [0, 0, 0, 1, 0, 3, 1, 5, 5, 5, 5], ease: ['hold', 'hold', 'out', 'soft', 'out', 'soft', 'out', 'line', 'line', 'hold'] }}>
              <Path d={`M${x - 9} ${y} C${x - 4} ${y - full * 0.25} ${x - 2.6} ${y - full * 0.5} ${x - 5} ${y - full} H${x + 5} C${x + 2.6} ${y - full * 0.5} ${x + 4} ${y - full * 0.25} ${x + 9} ${y} Z`} fill={CAKE} />
              <Path d={`M${x - 1} ${y - 6} V${y - full + 5}`} stroke={CAKE_LIGHT} strokeWidth={2} strokeLinecap="round" />
            </Bit>
            <Path d={`M${x - 12} ${y + 3} Q${x - 13} ${y - 7} ${x} ${y - 7.6} Q${x + 13} ${y - 7} ${x + 12} ${y + 3} Q${x} ${y + 8} ${x - 12} ${y + 3} Z`} fill={CAKE} />
            <Path d={`M${x - 15} ${y + 2} Q${x} ${y - 1} ${x + 15} ${y + 2} Q${x} ${y + 12} ${x - 15} ${y + 2} Z`} fill={LEAF} />
          </Bit>
        ),
      };
    },
  },

  joy: {
    says: 'Jumps for joy with a twist in it, and her ears come down last',
    ms: 2300,
    frames: [420, 1180, 1400],
    scene: ({ stage }) => {
      const small = stage === 1;
      // out of the cup and into it again; or, once she is out of it for good, right round in the air
      const jump: Track = small
        ? { at: [0, 170, 420, 680, 820, 1180, 1500, 1640], ty: [0, 2, -13, 0, 1, -16, 0, 0], rot: [0, 0, -5, 0, 0, 6, 0, 0], from: [86, 97], ease: ['soft', 'out', 'in', 'soft', 'out', 'in', 'soft'] }
        : {
          at: [0, 170, 420, 680, 820, 1010, 1180, 1350, 1520, 1640, 1800],
          ty: [0, 2, -26, 0, 1, -32, -40, -32, 0, 0, 0],
          rot: [0, 0, -6, 0, 0, 0, 0, 0, 0, 0, 0],
          sx: [1, 1.05, 0.97, 1.05, 1.06, 1, -1, 1, 1.06, 0.98, 1],
          sy: [1, 0.86, 1.07, 0.9, 0.86, 1.06, 1.06, 1.06, 0.88, 1.03, 1],
          ease: ['soft', 'out', 'in', 'soft', 'out', 'soft', 'soft', 'in', 'soft', 'soft'],
        };
      return {
        looks: [[0, 'rest'], [120, 'glad'], [2140, 'rest']],
        parts: {
          ...(small
            ? { ...together(['body', 'pawL', 'pawR', 'head'], jump), cup: { at: [0, 680, 760, 860, 960, 1500, 1580, 1680, 1800, 1920], rot: [0, 0, 5, -4, 0, 0, -6, 5, -2, 0] } }
            : { all: jump, shadow: { at: [0, 170, 420, 680, 820, 1180, 1520], s: [1, 1.02, 0.74, 1, 1.02, 0.6, 1], ease: ['soft', 'out', 'in', 'soft', 'out', 'in'] } }),
          // up she goes and they stay behind; down she comes, and they are still up there
          earL: { at: [0, 180, 360, 520, 700, 840, 1040, 1260, 1520, 1700, 1860, 2040], rot: [0, -8, 46, -30, -34, 20, 52, -36, -40, 26, -8, 0] },
          earR: { at: [0, 180, 360, 520, 700, 840, 1040, 1260, 1520, 1700, 1860, 2040], rot: [0, 6, 22, -56, -60, 10, 24, -64, -68, 14, -6, 0] },
          tail: { at: [0, 700, 800, 900, 1000, 1100, 1560, 1660, 1760, 1860, 1960, 2080], rot: [0, 0, -16, 16, -16, 0, 0, -18, 18, -14, 10, 0] },
        },
        front: (
          <>
            {small ? null : puff(44, 96, 680, -18, -6, '#F4F7FA', 0.9)}
            {small ? null : puff(128, 96, 1500, 20, -6, '#F4F7FA', 1)}
            {love(20, 20, 620, 1, '#F2A9A0', -6)}
            {note(112, 14 - lift(stage), 1120, '#D8CEF2', 7)}
          </>
        ),
      };
    },
  },
};
