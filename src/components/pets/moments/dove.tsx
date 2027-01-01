'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Path } from 'react-native-svg';

import { leaf } from '../lyingParts';
import { Bit, love, note, swings, zzz } from './kit';
import type { PalMoments } from './types';

// Olive the dove. Very tidy, a little vain, and sure that nobody has noticed. Her drawing is DoveLying in LyingPets.tsx:
// tail, body (with the wing in it), head, eyes, beak, twig, halo.

const GREY = '#E9E4DA';
const LINE = '#D8D2C6';
const LEAF = '#8DAA62';
const LEAF_DARK = '#6E8B4E';
const WING = 'M76 66 C96 48 128 52 146 68 C128 80 98 80 76 66 Z';
const WING_LINES = 'M100 62 Q112 66 120 74 M112 58 Q124 64 132 72 M124 58 Q134 64 140 70';

/** The folded wing once more, to lie over her head or to beat behind her. */
const wing = (stage: number, fill = GREY) => (
  <>
    <Path d={WING} fill={fill} stroke={stage === 3 ? '#F2C462' : 'none'} strokeWidth={1.6} />
    <Path d={WING_LINES} stroke={LINE} strokeWidth={1.6} fill="none" strokeLinecap="round" />
  </>
);

export const DOVE: PalMoments = {
  habit: {
    says: 'Puts one feather straight, loses it, and looks the other way',
    ms: 3100,
    frames: [720, 1620, 2500],
    scene: () => ({
      looks: [[0, 'rest'], [200, 'right'], [520, 'shut'], [1180, 'wide'], [1420, 'right'], [1760, 'down'], [2060, 'up'], [2900, 'rest']],
      parts: {
        // over to her own back, three quick nibbles, and up again with a start
        head: {
          at: [0, 160, 480, 600, 700, 800, 900, 1000, 1100, 1240, 1460, 2120, 2300, 2760, 2960],
          tx: [0, -2, 27, 29, 26, 29, 26, 29, 26, 4, 2, 2, -3, -3, 0],
          ty: [0, -1, 6, 9, 6, 9, 6, 9, 6, -4, 0, 1, -1, -1, 0],
          rot: [0, -5, 30, 36, 30, 36, 30, 36, 30, 0, 5, 8, -12, -12, 0],
        },
        wing: { at: [0, 560, 660, 760, 860, 960, 1060, 1180, 1400], sy: [1, 1, 1.14, 0.94, 1.14, 0.94, 1.16, 0.96, 1] },
        twig: { at: [0, 400, 1100, 1300, 1500], rot: [0, -12, -12, 10, 0] },
        tail: { at: [0, 1120, 1240, 1380, 1520], rot: [0, 0, -12, 6, 0] },
      },
      front: (
        <>
          <Bit t={{ at: [0, 1080, 1100, 1340, 1620, 1900, 2180, 2420, 2800], o: [0, 0, 1, 1, 1, 1, 1, 1, 0], ty: [0, 0, 0, -32, -24, -8, 8, 29, 29], tx: [0, 0, 0, 14, 44, 30, 60, 52, 52], ease: ['hold', 'hold', 'out', 'soft', 'soft', 'soft', 'soft', 'line'] }}>
            <Bit ox={104} oy={62} t={{ at: [0, 1100, 1340, 1620, 1900, 2180, 2420], rot: [0, 0, -50, 26, -24, 22, 84] }}>
              <Path d={leaf(97, 66, 17, 7, 25)} fill="#FFFFFF" stroke={LINE} strokeWidth={0.8} />
              <Path d="M94 67.4 L110 60" stroke={LINE} strokeWidth={1.1} strokeLinecap="round" />
            </Bit>
          </Bit>
          {note(18, 46, 1980, '#B5DCC6', -5, 0.8)}
        </>
      ),
    }),
  },

  sleep: {
    says: 'Tucks her head under her wing, and peeks once more',
    ms: 3200,
    frames: [420, 1400, 2240],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [120, 'half'], [620, 'shut'], [1960, 'left'], [2420, 'shut'], [3080, 'rest']],
      parts: {
        head: {
          at: [0, 260, 420, 860, 1860, 2040, 2380, 2560, 2780, 3120],
          tx: [0, 0, 0, 43, 43, 24, 24, 43, 43, 0],
          ty: [0, 4, 2, 11, 11, 10, 10, 11, 11, 0],
          rot: [0, 5, 0, 32, 32, 14, 14, 32, 32, 0],
          s: [1, 1, 1, 0.84, 0.84, 0.88, 0.88, 0.84, 0.84, 1],
        },
        // (the wing over her head is the one in front; this one is put away meanwhile)
        wing: { at: [0, 440, 3060], o: [1, 0, 1], ease: 'hold' },
        twig: { at: [0, 300, 520, 2860, 3120], o: [1, 1, 0, 0, 1] },
        halo: { at: [0, 500, 900, 2760, 3120], tx: [0, 0, -8, -8, 0], ty: [0, 0, 6, 6, 0] },
      },
      front: (
        <>
          <Bit ox={146} oy={74} t={{ at: [0, 440, 441, 640, 920, 1900, 2040, 2400, 2560, 2740, 2860, 3060, 3061], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], rot: [0, 0, 0, 20, 6, 6, 13, 13, 6, 6, 18, 0, 0], sy: [1, 1, 1, 1.3, 1.5, 1.5, 1.45, 1.45, 1.5, 1.5, 1.3, 1, 1] }}>
            {wing(stage)}
          </Bit>
          {zzz(70, 36, 1000, 2000, { many: 2, side: -1 })}
          {zzz(70, 36, 2420, 3140, { many: 1, side: -1 })}
        </>
      ),
    }),
  },

  play: {
    says: 'Loses sight of a leaf that has landed on her head',
    ms: 3200,
    frames: [620, 1500, 2520],
    scene: () => ({
      looks: [[0, 'rest'], [160, 'up'], [1060, 'wide'], [1260, 'left'], [1620, 'right'], [1980, 'left'], [2260, 'up'], [2460, 'tight'], [2780, 'glad'], [3060, 'rest']],
      parts: {
        head: {
          at: [0, 200, 480, 760, 980, 1060, 1180, 1320, 1620, 1700, 1960, 2040, 2240, 2380, 2460, 2540, 2620, 2700, 2780, 2960],
          rot: [0, 0, -7, 7, 0, 0, 0, -12, -12, 12, 12, -10, 0, 0, -13, 13, -12, 10, -5, 0],
          ty: [0, 0, 0, 0, -3, 4, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0],
        },
        twig: { at: [0, 2400, 2500, 2600, 2700, 2900], rot: [0, 0, -16, 16, -10, 0] },
        tail: { at: [0, 1300, 1500, 1700, 1900, 2100], rot: [0, 0, 8, -6, 8, 0] },
        halo: { at: [0, 200, 1060, 2460, 2800, 3050], ty: [0, 0, -12, -12, -4, 0] },
      },
      onHead: (
        <Bit t={{ at: [0, 60, 340, 640, 1040, 2460, 2560, 2760, 2980], o: [0, 1, 1, 1, 1, 1, 1, 1, 0], ty: [-74, -74, -48, -24, 0, 0, -16, -18, 24], ease: ['hold', 'line', 'line', 'line', 'line', 'out', 'line', 'in'] }}>
          <Bit t={{ at: [0, 60, 340, 640, 1040, 2460, 2620, 2980], tx: [-14, -14, 20, -18, 0, 0, -22, -50] }}>
            <Bit ox={48} oy={31} t={{ at: [0, 60, 340, 640, 1040, 1120, 1240, 2460, 2700, 2980], rot: [50, 50, -40, 44, -4, 6, 0, 0, -160, -330] }}>
              <Path d={leaf(35, 35, 29, 13, 12)} fill={LEAF} />
              <Path d="M33 36.5 L60 29.4" stroke={LEAF_DARK} strokeWidth={1.4} strokeLinecap="round" />
            </Bit>
          </Bit>
        </Bit>
      ),
    }),
  },

  joy: {
    says: 'Beats her wings until she floats, and it rains olive leaves',
    ms: 2500,
    frames: [240, 900, 1560],
    scene: ({ stage }) => {
      const flaps = swings(220, 130, 11, -66, 8);
      return {
        looks: [[0, 'rest'], [140, 'glad'], [2320, 'rest']],
        parts: {
          all: {
            at: [0, 180, 620, 900, 1180, 1460, 1900, 2000, 2140],
            ty: [0, 3, -22, -17, -24, -18, 0, 1.5, 0],
            rot: [0, 0, -5, 3, -4, 3, 0, 0, 0],
            sy: [1, 0.93, 1.02, 1, 1, 1, 1, 0.95, 1],
            sx: [1, 1.03, 1, 1, 1, 1, 1, 1.03, 1],
          },
          shadow: { at: [0, 180, 620, 1460, 1900], s: [1, 1.02, 0.72, 0.76, 1] },
          // (the fledgling's nest stays where it is)
          nest: { at: [0, 180, 620, 900, 1180, 1460, 1900, 2000, 2140], ty: [0, 0, 22, 17, 24, 18, 0, 0, 0], rot: [0, 0, 5, -3, 4, -3, 0, 0, 0] },
          wing: { at: flaps.at, rot: flaps.v, from: [84, 69] },
          tail: { at: [0, 300, 600, 900, 1200, 1500], rot: [0, 12, -10, 12, -8, 0] },
          head: { at: [0, 200, 620, 1460, 1900], rot: [0, 4, -7, -5, 0] },
          halo: { at: [0, 180, 640, 900], ty: [0, 2, -6, 0] },
        },
        behind: (
          <Bit ox={84} oy={69} t={{ at: [0, 200, 201, 2000, 2001], o: [0, 0, 1, 1, 0] }}>
            <Bit ox={84} oy={69} t={{ at: flaps.at, rot: flaps.v.map(v => (v < 0 ? v - 22 : v)) }}>{wing(stage, '#D9D3C7')}</Bit>
          </Bit>
        ),
        front: (
          <>
            {[[66, 380, -1], [98, 680, 1]].map(([x, at, side]) => (
              <Bit key={x} t={{ at: [0, at, at + 60, at + 480, at + 900, at + 1320, at + 1500], o: [0, 0, 1, 1, 1, 1, 0], ty: [0, 0, 3, 34, 68, 104, 116], tx: [0, 0, 2 * side, 14 * side, -6 * side, 10 * side, 12 * side], ease: 'line' }}>
                {[[x - 50, 20], [x + 50, -35], [x + 4, 60]].map(([lx, deg], i) => <Path key={lx} d={leaf(lx - 7, -34 - i * 9, 14, 6, deg * side)} fill={i % 2 ? LEAF : '#A9C38A'} />)}
              </Bit>
            ))}
            {love(26, 18, 900, 1, '#F2A9A0', -6)}
          </>
        ),
      };
    },
  },
};
