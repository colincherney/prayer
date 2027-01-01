'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Path } from 'react-native-svg';

import { Bit, love, note, swings, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Gobbles the turkey. Thankful for everything, and very attached to his tail. His drawing is TurkeyLying in
// lyingEvent.tsx: fan with the feathers f0 (nearest his head) to f4 or f6 in it, body, head, eyes, beak, wattle.

/** How each feather leans, as it is drawn. */
const LEAN = { 1: [-40, -16, 8, 32, 56], 2: [-58, -38, -18, 2, 22, 42, 62], 3: [-58, -38, -18, 2, 22, 42, 62] } as const;
const feathers = (stage: 1 | 2 | 3, move: (i: number, lean: number, all: readonly number[]) => Track) =>
  Object.fromEntries(LEAN[stage].map((lean, i) => [`f${i}`, move(i, lean, LEAN[stage])]));

/** A maple leaf of autumn with its stalk down, about 22 high, standing on (0, 0). */
const MAPLE = 'M0 0 L0.8 -5 L7.6 -4 L6.4 -7.4 L12 -11.6 L9 -12.8 L9.8 -17 L5.6 -16 L4.6 -18 L2.4 -14.6 L3.4 -21 L0 -24.6 L-3.4 -21 L-2.4 -14.6 L-4.6 -18 L-5.6 -16 L-9.8 -17 L-9 -12.8 L-12 -11.6 L-6.4 -7.4 L-7.6 -4 L-0.8 -5 Z';

export const TURKEY: PalMoments = {
  habit: {
    says: 'Counts his blessings, one feather at a time',
    ms: 3200,
    frames: [620, 1400, 2560],
    scene: ({ stage }) => {
      const n = LEAN[stage].length;
      const step = 1750 / n;
      const when = (i: number) => 420 + i * step;
      const nods = LEAN[stage].flatMap((_, i) => [when(i), when(i) + step * 0.45]);
      return {
        looks: [[0, 'rest'], [220, 'right'], [2180, 'glad'], [3000, 'rest']],
        parts: {
          ...feathers(stage, i => ({ at: [0, when(i), when(i) + 130, when(i) + 330, 2300, 2460, 2720], s: [1, 1, 1.24, 1, 1, 1.1, 1], ease: ['soft', 'out', 'soft', 'soft', 'out', 'soft'] })),
          head: { at: [0, 260, ...nods, 2260, 2460, 2700, 3000], rot: [0, 7, ...nods.map((_, i) => 7 + (i / nods.length) * 5), -6, -5, 0, 0], ty: [0, 0, ...nods.map((_, i) => (i % 2 ? 2.4 : 0)), -1, -2, 0, 0] },
          wattle: { at: [0, ...nods, 2500, 2700], rot: [0, ...nods.map((_, i) => (i % 2 ? 9 : -7)), 6, 0] },
          fan: { at: [0, 2300, 2480, 2760], rot: [0, 0, -2, 0] },
        },
        front: <>{love(20, 30, 2040, 1.1, '#F2A9A0', -5)}</>,
      };
    },
  },

  sleep: {
    says: 'Folds up his feathers for the night. One snore, and they are all out again',
    ms: 3200,
    frames: [760, 1700, 2540],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [160, 'half'], [1060, 'shut'], [2380, 'wide'], [2780, 'half'], [3060, 'rest']],
      parts: {
        // like a hand of cards, closed from the front to the back
        ...feathers(stage, (i, lean, all) => {
          const last = all[all.length - 1];
          const from = 260 + i * 110;
          return { at: [0, from, from + 420, 2340, 2440, 2600, 2760], rot: [0, 0, (last - lean) * 0.94, (last - lean) * 0.94, -lean * 0.08, lean * 0.03, 0], ease: ['soft', 'soft', 'line', 'out', 'soft', 'soft'] };
        }),
        fan: { at: [0, 1000, 1300, 1700, 2100, 2340, 2440, 2600], sy: [1, 0.95, 0.98, 0.94, 0.98, 0.93, 1.12, 1], sx: [1, 1, 1, 1, 1, 1, 1.08, 1] },
        head: { at: [0, 900, 1060, 1300, 1700, 2100, 2340, 2430, 2580, 2780, 3040], ty: [0, 2, 5, 3, 5.5, 3, 6, -6, 0, 0, 0], rot: [0, 2, 5, 4, 5, 4, 6, -5, 0, 2, 0] },
        body: { at: [0, 1060, 1300, 1700, 2100, 2340, 2440, 2640], sy: [1, 1, 1.05, 1, 1.06, 0.98, 1.05, 1] },
        wattle: { at: [0, 2340, 2440, 2560, 2680, 2820], rot: [0, 0, -30, 22, -10, 0] },
        beak: { at: [0, 2340, 2440, 2700], sy: [1, 1, 1.5, 1] },
      },
      front: <>{zzz(70, 26, 1120, 2420, { many: 3, ink: '#F7DFA0' })}</>,
    }),
  },

  play: {
    says: 'Takes a maple leaf for a new feather, and is very proud',
    ms: 3200,
    frames: [820, 1560, 2560],
    scene: ({ stage }) => {
      // stuck in between two feathers, and sticking out over them
      const [x, y, lean] = stage === 1 ? [118, 33, 20] : [116, 15, 12];
      const shake = [1940, 2020, 2100, 2180, 2260, 2340];
      return {
        looks: [[0, 'rest'], [140, 'up'], [700, 'right'], [1060, 'wide'], [1360, 'glad'], [2380, 'wide'], [2600, 'right'], [2760, 'down'], [3060, 'rest']],
        parts: {
          fan: { at: [0, 980, 1060, 1180, 1400, 1600, 1840, ...shake, 2480], rot: [0, 0, 3, -1, 0, 0, 0, -7, 7, -7, 7, -6, 4, 0], s: [1, 1, 0.98, 1.01, 1.07, 1.07, 1.07, 1.06, 1.06, 1.05, 1.04, 1.03, 1.02, 1] },
          head: { at: [0, 300, 700, 1060, 1380, 1640, 1900, 2380, 2620, 2900, 3100], rot: [0, -5, 7, 9, -9, -9, -7, 0, 9, 5, 0], ty: [0, 0, 0, 0, -4, -4.5, -4, 0, 0, 2, 0] },
          body: { at: [0, 1200, 1420, 1900, 2380], sy: [1, 1, 1.05, 1.05, 1], sx: [1, 1, 1.01, 1.01, 1] },
          wattle: { at: [0, 1300, ...shake, 2500], rot: [0, -6, -12, 12, -12, 12, -9, 6, 0] },
        },
        behind: (
          // down from above, into the fan, and out of it again when he shows it off
          <Bit t={{ at: [0, 60, 340, 640, 1000, 1400, 1840, ...shake, 2560, 2900, 3120], tx: [34, 34, 2, 24, 0, 0, 0, -5, 5, -5, 5, -4, 6, 30, 50, 58], o: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], ease: 'soft' }}>
            <Bit t={{ at: [0, 60, 340, 640, 1000, 1080, 2340, 2540, 2900, 3120], ty: [-78, -78, -54, -36, 0, 2, 0, -16, 46, 62], ease: ['hold', 'line', 'line', 'line', 'out', 'line', 'out', 'in', 'line'] }}>
              <Bit ox={x} oy={y - 10} t={{ at: [0, 60, 340, 640, 1000, 2340, 2560, 2900, 3120], rot: [60, 60, -46, 40, lean, lean, 70, 210, 280] }}>
                <Path d={MAPLE} fill="#C9433A" transform={`translate(${x} ${y + 6}) scale(1.15)`} />
                <Path d="M0 2 V-18 M0 -7 L6.6 -10 M0 -7 L-6.6 -10" stroke="#E8913A" strokeWidth={1.1} strokeLinecap="round" transform={`translate(${x} ${y + 6}) scale(1.15)`} />
              </Bit>
            </Bit>
          </Bit>
        ),
      };
    },
  },

  joy: {
    says: 'Shakes his tail like a tambourine',
    ms: 2500,
    frames: [330, 820, 1620],
    scene: ({ stage }) => {
      const rattle = swings(420, 75, 16, -6, 6);
      const big = stage === 1 ? 1.1 : 1.14;
      const n = LEAN[stage].length;
      return {
        looks: [[0, 'rest'], [140, 'shut'], [420, 'glad'], [2300, 'rest']],
        parts: {
          fan: { at: rattle.at, rot: rattle.v, s: rattle.at.map((t, i) => (i < 2 || i === rattle.at.length - 1 ? 1 : big)) },
          // and a wave runs through the feathers, from the front to the back
          ...feathers(stage, i => {
            const a = 700 + (i / n) * 620;
            return { at: [0, a, a + 130, a + 300], s: [1, 1, 1.17, 1] };
          }),
          all: { at: [0, 260, 440, 620, 820, 1020, 1220, 1420, 1620, 1820, 2000], ty: [0, 2, -9, 0, -5, 0, -5, 0, -4, 0, 0], rot: [0, 0, -2, 0, 3, 0, -3, 0, 2, 0, 0], sy: [1, 0.94, 1.03, 0.97, 1.01, 0.98, 1.01, 0.98, 1, 0.99, 1], ease: ['soft', 'out', 'in', 'out', 'in', 'out', 'in', 'out', 'in', 'soft'] },
          head: { at: [0, 260, 460, 660, 860, 1060, 1260, 1460, 1660, 1860, 2100], rot: [0, 5, -8, 6, -8, 6, -8, 6, -6, 3, 0], ty: [0, 3, -3, 0, -3, 0, -3, 0, -2, 0, 0] },
          wattle: { at: [0, 300, 460, 660, 860, 1060, 1260, 1500], rot: [0, 10, -24, 24, -24, 24, -14, 0] },
          beak: { at: [0, 420, 520, 640, 760, 1080, 1180, 1300, 1420], sy: [1, 1, 1.45, 1, 1, 1, 1.45, 1, 1] },
          shadow: { at: [0, 260, 440, 620], s: [1, 1.02, 0.9, 1] },
        },
        front: (
          <>
            {note(18, 34, 560, '#F7DFA0', -6)}
            {note(30, 16, 1080, '#B5DCC6', -5, 0.9)}
            {love(stage === 1 ? 148 : 164, stage === 1 ? 28 : 14, 820, 1, '#F2A9A0', 6)}
            {stage === 3 ? love(74, 0, 1240, 0.9, '#F7DFA0', -4) : null}
          </>
        ),
      };
    },
  },
};
