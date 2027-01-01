'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';

import { dots, leaf } from '../lyingParts';
import { Bit, puff, swings, zzz } from './kit';
import type { PalMoments } from './types';

// Gourdy the pumpkin. Round, good-natured, and not sure how he is put together. His drawing is PumpkinLying in
// LyingPets.tsx: glow, armL, armR, body, stem (with the leaf in it, and a lid once he is carved), eyes, mouth, and as the
// Harvest Lantern (stage 3) a carved face.

const LIT = '#FFE08A';
const DARK = '#3A2A1E';
const FLOWER = '#F7CF5A';

/** The firefly: a small light with a soft edge. */
const FIREFLY = (
  <>
    <Circle cx={0} cy={0} r={7} fill="#F4F7A8" opacity={0.25} />
    <Circle cx={0} cy={0} r={4.4} fill="#F4F7A8" opacity={0.45} />
    <Circle cx={0} cy={0} r={2.6} fill="#FBFFD0" />
  </>
);

export const PUMPKIN: PalMoments = {
  habit: {
    says: 'Looks for his feet, left and right, and has none',
    ms: 3200,
    frames: [640, 1480, 2420],
    scene: () => ({
      looks: [[0, 'rest'], [140, 'down'], [380, 'left'], [860, 'down'], [1140, 'right'], [1660, 'wide'], [2160, 'up'], [2560, 'glad'], [3060, 'rest']],
      parts: {
        body: {
          at: [0, 140, 520, 760, 1040, 1360, 1600, 1860, 2020, 2160, 2700, 2900],
          rot: [0, 2, -19, -18, 0, 19, 18, -4, 2, 0, 0, 0],
          sy: [1, 1, 1, 1, 0.97, 1, 1, 1.02, 1, 1, 1, 1],
        },
        armL: { at: [0, 300, 520, 900, 2180, 2320, 2620, 2840], rot: [0, 0, -7, 0, 0, 42, 42, 0], ease: ['soft', 'soft', 'soft', 'soft', 'back', 'soft', 'soft'] },
        armR: { at: [0, 1100, 1360, 1800, 2180, 2320, 2620, 2840], rot: [0, 0, 7, 0, 0, -42, -42, 0], ease: ['soft', 'soft', 'soft', 'soft', 'back', 'soft', 'soft'] },
        leaf: { at: [0, 300, 560, 900, 1200, 1420, 1860, 2100, 2320, 2480, 2700], rot: [0, 10, 24, 0, -14, -26, 16, -6, -12, 6, 0] },
        mouth: { at: [0, 1660, 2160], s: [1, 0.5, 1], ease: 'hold' },
      },
    }),
  },

  sleep: {
    says: 'Snores so deep that his top comes off',
    ms: 3200,
    frames: [1500, 1740, 2370],
    scene: ({ stage }) => {
      const hop = stage === 3 ? 1 : 0.8;
      return {
        looks: [[0, 'rest'], [140, 'half'], [560, 'shut'], [3060, 'rest']],
        parts: {
          body: {
            at: [0, 560, 900, 1120, 1500, 1720, 2100, 2340, 2600, 3000],
            sy: [1, 0.99, 1.06, 0.97, 1.08, 0.96, 1.1, 0.95, 1, 1],
            sx: [1, 1.01, 1.02, 1.01, 1.03, 1.02, 1.035, 1.03, 1, 1],
            rot: [0, 2, 2, 2, 2, 2, 2, 2, 2, 0],
          },
          // up with the breath, tipped to one side, and down again
          stem: {
            at: [0, 1020, 1120, 1260, 1380, 1620, 1740, 1920, 2040, 2240, 2380, 2600, 2740, 2860],
            ty: [0, 0, -6 * hop, 0, 0, 0, -10 * hop, 0, 0, 0, -16 * hop, 0, -1.5, 0],
            rot: [0, 0, 9, 0, 0, 0, -12, 0, 0, 0, 20, 0, -3, 0],
            ease: ['soft', 'out', 'in', 'soft', 'soft', 'out', 'in', 'soft', 'soft', 'out', 'in', 'soft', 'soft'],
          },
          glow: { at: [0, 560, 900, 1120, 1500, 1720, 2100, 2340, 2700, 3000], o: [1, 0.55, 0.8, 0.5, 0.85, 0.5, 0.95, 0.5, 0.6, 1] },
          mouth: { at: [0, 560, 900, 1120, 1500, 1720, 2100, 2340, 2700], s: [1, 0.7, 0.9, 0.6, 1, 0.6, 1.05, 0.6, 1] },
          armL: { at: [0, 700, 2900, 3100], rot: [0, -5, -5, 0] },
          armR: { at: [0, 700, 2900, 3100], rot: [0, 5, 5, 0] },
        },
        front: (
          <>
            {puff(100, 30, 1740, 14, -22, '#F4F7FA', 0.9)}
            {puff(96, 28, 2380, -10, -28, '#F4F7FA', 1.1)}
            {zzz(112, 22, 1120, 3050, { many: 3, ink: '#F7DFA0' })}
          </>
        ),
      };
    },
  },

  play: {
    says: 'Swallows a firefly by accident, and lights up',
    ms: 3200,
    frames: [1060, 1620, 2460],
    scene: ({ stage }) => {
      const carved = stage === 3;
      const flicker = [1240, 1400, 1520, 1700, 1860, 2040];
      return {
        looks: [[0, 'rest'], [100, 'right'], [420, 'up'], [760, 'left'], [1120, 'wide'], [1560, 'down'], [1960, 'tight'], [2260, 'wide'], [2560, 'up'], [2860, 'glad'], [3080, 'rest']],
        parts: {
          body: {
            at: [0, 400, 760, 1040, 1120, 1260, 1400, 1900, 2060, 2180, 2240, 2380, 2540],
            rot: [0, 3, -4, 0, 0, 0, 0, -2, 2, 0, 0, 0, 0],
            sy: [1, 1, 1, 1.03, 0.95, 1.04, 1, 1, 0.97, 0.93, 1.08, 0.98, 1],
            sx: [1, 1, 1, 0.99, 1.03, 0.98, 1, 1.01, 1.03, 1.05, 0.96, 1.01, 1],
          },
          mouth: { at: [0, 940, 1200, 1960, 2220, 2620], o: [1, 0, 1, 1, 0, 1], ease: 'hold' },
          stem: { at: [0, 1120, 1240, 1400, 2200, 2280, 2440], ty: [0, 0, -4, 0, 0, -9, 0], rot: [0, 0, 5, 0, 0, -10, 0] },
          leaf: { at: [0, 1120, 1260, 1420, 2200, 2300, 2460, 2600], rot: [0, 0, -18, 0, 0, -26, 10, 0] },
          glow: { at: [0, 1120, 1300, 2100, 2300, 2600], s: [1, 1, 1.25, 1.25, 1, 1], o: [0.8, 0.8, 1, 1, 0.8, 0.8] },
          armL: { at: [0, 2160, 2260, 2460], rot: [0, 0, 18, 0] },
          armR: { at: [0, 2160, 2260, 2460], rot: [0, 0, -18, 0] },
        },
        onHead: (
          <>
            {/* lit from inside: through the skin, or brighter through the cuts */}
            <Bit ox={96} oy={84} t={{ at: [0, 1120, ...flicker, 2180, 2260], o: [0, 0, 0.7, 0.45, 0.75, 0.5, 0.75, 0.6, 0.8, 0], s: [0.7, 0.7, 1, 0.94, 1.03, 0.96, 1.04, 1, 1.05, 1.1] }}>
              <Ellipse cx={96} cy={82} rx={28} ry={13} fill="#FFD46A" opacity={0.5} />
              <Ellipse cx={96} cy={84} rx={19} ry={9} fill={LIT} opacity={0.65} />
            </Bit>
            <Bit ox={96} oy={79} t={{ at: [0, 939, 940, 1060, 1180, 1200, 2219, 2220, 2300, 2460, 2620], o: [0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0], s: [0.5, 0.5, 0.6, 1.15, 0.5, 0.5, 0.5, 0.6, 1, 0.9, 0.5] }}>
              <Ellipse cx={96} cy={79} rx={5.6} ry={6} fill={carved ? LIT : DARK} />
            </Bit>
          </>
        ),
        front: (
          <Bit t={{ at: [0, 60, 200, 440, 760, 1000, 1120, 1121, 2230, 2240, 2460, 2760, 3100], o: [0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0], tx: [168, 168, 150, 120, 62, 82, 96, 96, 96, 96, 112, 138, 172], ty: [6, 6, 2, 20, 26, 58, 79, 79, 78, 78, 30, 8, -22], ease: ['hold', 'soft', 'soft', 'soft', 'soft', 'in', 'hold', 'hold', 'hold', 'out', 'soft', 'soft'] }}>
            {FIREFLY}
          </Bit>
        ),
      };
    },
  },

  joy: {
    says: 'Bursts into flower',
    ms: 2700,
    frames: [380, 1050, 1900],
    scene: ({ stage }) => {
      const wave = swings(760, 170, 6, 46, 24);
      const size = stage === 1 ? 0.85 : 1.05;
      const petals = [0, 72, 144, 216, 288].map(a => leaf(70, 20, 15 * size, 9 * size, 90 - a)).join('');
      return {
        looks: [[0, 'rest'], [160, 'tight'], [660, 'wide'], [960, 'glad'], [2520, 'rest']],
        parts: {
          body: {
            at: [0, 200, 420, 520, 600, 700, 860, 1040, 1220, 1400, 1580, 1760, 1940, 2120],
            sy: [1, 0.92, 0.9, 0.91, 0.89, 1.1, 0.96, 1.03, 0.97, 1.03, 0.97, 1.02, 0.99, 1],
            sx: [1, 1.05, 1.07, 1.06, 1.075, 0.95, 1.02, 0.985, 1.015, 0.985, 1.015, 0.99, 1, 1],
            rot: [0, 0, 0, 0, 0, 0, -4, 0, 4, 0, -4, 0, 2, 0],
          },
          armL: { at: wave.at, rot: wave.v },
          armR: { at: wave.at, rot: wave.v.map(v => -v) },
          leaf: { at: [0, 420, 560, 680, 840, 1000, 2100, 2300], rot: [0, 8, 2, 22, -6, 6, 6, 0] },
          mouth: { at: [0, 660, 960], s: [1, 0.6, 1], ease: 'hold' },
          glow: { at: [0, 420, 720, 1100, 2000, 2500], s: [1, 0.92, 1.3, 1.15, 1.15, 1] },
        },
        onHead: (
          <>
            {/* a stalk pushes up beside the stem, and the bud on it opens */}
            <Bit ox={91} oy={38} t={{ at: [0, 440, 441, 700, 2280, 2460], o: [0, 0, 1, 1, 1, 0], s: [0.1, 0.1, 0.1, 1, 1, 0.6], ease: ['hold', 'hold', 'back', 'line', 'in'] }}>
              <Path d="M92 38 Q86 26 72 21" stroke="#6E8B4E" strokeWidth={2.6} fill="none" strokeLinecap="round" />
            </Bit>
            <Bit ox={70} oy={20} t={{ at: [0, 600, 601, 760, 1040, 1220, 2200, 2460], o: [0, 0, 1, 1, 1, 1, 1, 0], s: [0.1, 0.1, 0.25, 0.4, 1.16, 1, 1, 0.5], rot: [-70, -70, -70, -50, 8, 0, 6, 30], ease: ['hold', 'hold', 'out', 'back', 'soft', 'soft', 'in'] }}>
              <Path d={petals} fill={FLOWER} stroke="#E0A93A" strokeWidth={0.9} />
              <Circle cx={70} cy={20} r={3.8 * size} fill="#E8913A" />
              <Path d={dots([68.8, 19, 0.9], [71.4, 20.6, 0.9], [69.4, 21.8, 0.8])} fill="#FFF1C4" />
            </Bit>
          </>
        ),
        front: (
          <>
            {[[56, 1180, -20], [82, 1420, 14], [66, 1660, -10]].map(([x, at, away]) => (
              <Bit key={at} ox={x} oy={16} t={{ at: [0, at, at + 120, at + 500, at + 900], o: [0, 1, 1, 1, 0], tx: [0, 0, away * 0.2, away * 0.9, away * 0.7], ty: [0, 0, -7, 2, 24], rot: [0, 0, 40, 150, 260], ease: ['hold', 'out', 'soft', 'soft'] }}>
                <Path d={leaf(x - 4, 16, 9, 5, 20)} fill={FLOWER} />
              </Bit>
            ))}
          </>
        ),
      };
    },
  },
};
