'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Ellipse, Path } from 'react-native-svg';

import { CHEEK, dots, sparkle } from '../lyingParts';
import { Bit, love, puff, swings, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Judah the lion. King of everything, and the softest heart in the house. His drawing is LionLying in LyingPets.tsx:
// tail, body, head, mane, eyes, mouth, crown, pawL, pawR.

const DARK = '#6B3F2A';
const TONGUE = '#E8837A';
const GOLD = '#F2C462';
const SOUND = '#FFEDC2';

/** His mouth wide open: dark, with a tongue and two small teeth. It opens from just under his nose. */
const jaws = (t: Track) => (
  <Bit ox={50} oy={67} t={t}>
    <Path d="M39 68 Q50 63 61 68 Q62 86 50 87 Q38 86 39 68 Z" fill={DARK} />
    <Path d="M42.5 80 Q50 73 57.5 80 Q55 86.4 50 86.4 Q45 86.4 42.5 80 Z" fill={TONGUE} />
    <Path d="M42 68.4 L45 73 L47.4 67.4 Z M58 68.4 L55 73 L52.6 67.4 Z" fill="#FFF8EC" />
  </Bit>
);

/** The sound of it: arcs going out from his mouth to the left. */
const sound = (at: number, size: number, reach: number) => (
  <Bit key={at} ox={34} oy={70} t={{ at: [0, at, at + 90, at + 330, at + 560], o: [0, 0, 1, 1, 0], s: [0.5, 0.5, 0.8, 0.8 + (size - 0.8) * 0.75, size], tx: [0, 0, -4, -reach * 0.75, -reach], ease: ['hold', 'out', 'out', 'line'] }}>
    <Path d="M24 52 Q12 70 24 88 M33 59 Q25 70 33 81" stroke={SOUND} strokeWidth={3.2} fill="none" strokeLinecap="round" />
  </Bit>
);

export const LION: PalMoments = {
  habit: {
    says: 'Yawns until his mane stands on end',
    ms: 2900,
    frames: [420, 1250, 2350],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [160, 'half'], [620, 'tight'], [1900, 'half'], [2160, 'glad'], [2720, 'rest']],
      parts: {
        head: {
          at: [0, 260, 620, 980, 1500, 1860, 2020, 2200, 2500, 2780],
          rot: [0, 3, -6, -11, -11, 3, 2, -2, 0, 0],
          ty: [0, 2, -3, -6, -6, 3, 1, 0, 0, 0],
        },
        mane: { at: [0, 300, 980, 1120, 1260, 1400, 1540, 1860, 2040, 2220], s: [1, 0.97, 1.13, 1.15, 1.13, 1.15, 1.13, 0.95, 1.03, 1] },
        mouth: { at: [0, 600, 1800, 1930, 2060, 2190, 2320, 2450], o: [1, 0, 1, 1, 1, 1, 1, 1], tx: [0, 0, 0, -2, 2, -2, 2, 0], ease: ['hold', 'hold', 'soft', 'soft', 'soft', 'soft', 'soft'] },
        crown: { at: [0, 300, 980, 1500, 1860, 2040, 2200], ty: [0, 0, -5, -5, 2, -1, 0], rot: [0, 0, 5, 5, -4, 2, 0] },
        pawL: { at: [0, 560, 1000, 1500, 1900], tx: [0, 0, -11, -11, 0], rot: [0, 0, -6, -6, 0] },
        pawR: { at: [0, 640, 1060, 1500, 1900], tx: [0, 0, 7, 7, 0] },
        tail: { at: [0, 500, 1000, 1160, 1320, 1480, 1900], rot: [0, 0, 20, 15, 20, 15, 0] },
      },
      onHead: (
        <>
          {jaws({ at: [0, 599, 600, 980, 1120, 1260, 1400, 1540, 1799, 1800], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 0], sy: [0.15, 0.15, 0.15, 1, 1.05, 1, 1.05, 1, 0.12, 0.12], sx: [0.5, 0.5, 0.5, stage === 1 ? 0.84 : 1, 1, 1, 1, 1, 0.5, 0.5] })}
          <Bit ox={70} oy={60} t={{ at: [0, 1180, 1400, 1800, 2000], s: [0, 0, 1, 1, 1], ty: [0, 0, 0, 7, 10], o: [0, 0, 1, 1, 0] }}>
            <Path d="M70 58 q3.4 4.6 0 7 q-3.4 -2.4 0 -7 Z" fill="#BFE3F2" />
          </Bit>
        </>
      ),
    }),
  },

  sleep: {
    says: 'Is woken by somebody snoring, and it was him',
    ms: 3200,
    frames: [1020, 1900, 2460],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [120, 'half'], [420, 'shut'], [1740, 'wide'], [2060, 'left'], [2400, 'right'], [2760, 'half'], [3060, 'rest']],
      parts: {
        head: {
          at: [0, 420, 720, 1000, 1300, 1640, 1740, 1900, 2060, 2140, 2400, 2480, 2760, 3100],
          ty: [0, 5, 2, 5, 1, 5, -7, 0, 0, 0, 0, 0, 0, 0],
          rot: [0, 6, 4, 6, 3, 7, -3, 0, 0, -8, -8, 8, 2, 0],
        },
        // in, out, in deeper, out: and the one that wakes him
        mane: { at: [0, 420, 720, 1000, 1300, 1640, 1740, 1840, 1940, 2040, 2200], s: [1, 1, 1.05, 1, 1.1, 1, 1.2, 1.12, 1.16, 1.08, 1] },
        body: { at: [0, 420, 720, 1000, 1300, 1640, 1800, 2100], sy: [1, 1, 1.05, 1, 1.09, 1, 1.03, 1], sx: [1, 1, 1.01, 1, 1.02, 1, 1.01, 1] },
        crown: { at: [0, 420, 1640, 1760, 1900, 2000, 2120, 2240, 2500, 3100], ty: [0, 3, 3, -12, 0, -4, 0, 0, 0, 0], rot: [0, 9, 9, -10, 6, -3, 6, 6, 6, 0] },
        tail: { at: [0, 1660, 1760, 1900, 2050, 2200], rot: [0, 0, -26, 12, -6, 0] },
      },
      onHead: (
        <Bit ox={50} oy={70} t={{ at: [0, 560, 720, 1000, 1120, 1300, 1600, 1740, 2040, 2041], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 0], s: [0.3, 0.3, 0.55, 0.25, 0.25, 0.8, 0.25, 0.9, 0.55, 0.3] }}>
          <Ellipse cx={50} cy={74} rx={5.4} ry={6} fill={DARK} />
        </Bit>
      ),
      front: (
        <>
          {zzz(72, 14, 720, 1700, { many: 2, ink: '#F7DFA0' })}
          {sound(1740, stage === 1 ? 0.9 : 1.15, 12)}
        </>
      ),
    }),
  },

  play: {
    says: 'Has a butterfly on his nose, and does not dare to breathe',
    ms: 3200,
    frames: [560, 1620, 2420],
    scene: ({ stage }) => {
      const fly = swings(60, 75, 13, 0.25, 1, 1);
      const rest = [1150, 1400, 1640, 1860, 2060, 2180];
      const away = swings(2300, 70, 9, 0.25, 1, 1);
      const beat = { at: [...fly.at, ...rest, ...away.at.slice(1)], sx: [...fly.v, 1, 0.35, 1, 0.35, 1, 1, ...away.v.slice(1)] };
      return {
        looks: [[0, 'rest'], [100, 'up'], [520, 'right'], [820, 'up'], [1100, 'nose'], [2260, 'tight'], [2620, 'up'], [2900, 'glad'], [3100, 'rest']],
        parts: {
          head: {
            at: [0, 200, 520, 1040, 1100, 1180, 1300, 1700, 1760, 1820, 1880, 1940, 2000, 2060, 2120, 2240, 2360, 2560, 2800],
            rot: [0, -4, 5, 0, 0, 0, 0, 0, -0.9, 0.9, -0.9, 0.9, -1.2, 1.2, 0, 4, -8, 0, 0],
            ty: [0, 0, 0, -1, 1.5, 0, -1, -1.5, -1.5, -1.5, -2, -2, -2, -2, -2, 2, -3, 0, 0],
          },
          mane: { at: [0, 1300, 1700, 2240, 2360, 2560, 2700], s: [1, 1, 1.03, 1.07, 0.92, 1.03, 1] },
          mouth: { at: [0, 2260, 2600], o: [1, 0, 1], ease: 'hold' },
          tail: { at: [0, 300, 600, 900, 1100, 2240, 2400, 2600, 2800], rot: [0, 10, -8, 8, 0, 0, -20, 8, 0] },
          crown: { at: [0, 2240, 2380, 2520, 2680], ty: [0, 0, -6, 1, 0] },
        },
        onHead: (
          <>
            {/* redder and redder */}
            <Bit ox={50} oy={65} t={{ at: [0, 1350, 2200, 2300, 2500], o: [0, 0, 0.75, 0.75, 0], s: [0.8, 0.8, 1.05, 1.05, 1] }}>
              <Path d={dots([34, 65, 7], [66, 65, 7])} fill={CHEEK} />
            </Bit>
            <Bit ox={50} oy={71} t={{ at: [0, 2259, 2260, 2340, 2480, 2600], o: [0, 0, 1, 1, 1, 0], s: [0.5, 0.5, 0.7, 1, 0.8, 0.4] }}>
              <Ellipse cx={50} cy={73} rx={4.6} ry={4.2} fill={DARK} />
            </Bit>
          </>
        ),
        front: (
          <>
            <Bit ox={50} oy={58} t={{ at: [0, 40, 41, 300, 560, 820, 1100, 2280, 2460, 2760, 3040, 3120], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], tx: [104, 104, 104, 66, 74, 24, 0, 0, -20, -36, -58, -64], ty: [-62, -62, -62, -44, -22, -30, 8, 8, -40, -38, -74, -84], s: [1, 1, 1, 1, 1, 0.9, 0.74, 0.74, 0.9, 1, 1, 1] }}>
              <Bit ox={50} oy={58} t={{ at: [0, 300, 560, 820, 1100, 2280, 2460, 2760, 3040], rot: [-20, 24, -24, 20, 0, 0, -50, -10, -36] }}>
                <Bit ox={50} oy={58} t={beat}>
                  <Path d={dots([44, 54, 6.6], [45.5, 61.4, 4.4])} fill="#B9A6F2" />
                  <Path d={dots([56, 54, 6.6], [54.5, 61.4, 4.4])} fill="#9C84E8" />
                  <Path d={dots([43.6, 54, 2.4], [56.4, 54, 2.4])} fill="#E7DEFC" />
                </Bit>
                <Path d="M50 52 V64 M50 52 L47.6 47.6 M50 52 L52.4 47.6" stroke="#4A3F3A" strokeWidth={1.7} strokeLinecap="round" />
              </Bit>
            </Bit>
            {puff(38, 74, 2280, -26, -12, '#F4F7FA', stage === 1 ? 0.9 : 1.2)}
          </>
        ),
      };
    },
  },

  joy: {
    says: 'Roars for joy. The first years it comes out as a squeak',
    ms: 2500,
    frames: [380, 820, 1750],
    scene: ({ stage }) => {
      const big = stage === 1 ? 0.45 : stage === 2 ? 1 : 1.12;
      const shake = swings(620, 55, 11, stage === 1 ? 0.8 : 1.8);
      return {
        looks: [[0, 'rest'], [180, 'shut'], [520, 'tight'], [1320, stage === 1 ? 'wide' : 'glad'], [1800, 'glad'], [2320, 'rest']],
        parts: {
          all: { at: shake.at, tx: shake.v },
          head: {
            at: [0, 220, 420, 560, 700, 1200, 1400, 1560, 1800, 2000, 2250],
            rot: [0, 6, 7, -12, -10, -12, 2, 0, stage === 1 ? 8 : -4, stage === 1 ? 8 : 2, 0],
            ty: [0, 5, 6, -8, -6, -7, 1, 0, 0, 0, 0],
            s: [1, 0.97, 0.96, 1.07, 1.05, 1.06, 1, 1, 1, 1, 1],
          },
          mane: { at: [0, 400, 540, 640, 740, 840, 940, 1040, 1200, 1400, 1560], s: [1, 0.92, 1.17, 1.11, 1.18, 1.12, 1.18, 1.12, 1.15, 0.96, 1] },
          mouth: { at: [0, 480, 1300], o: [1, 0, 1], ease: 'hold' },
          crown: { at: [0, 400, 620, 860, 980, 1100, 1220, 1500, 1640], ty: [0, 3, -17, 0, -6, 0, 0, 1, 0], rot: [0, 0, 14, -6, 4, 0, 0, 0, 0], ease: ['soft', 'out', 'in', 'out', 'in', 'soft', 'soft', 'soft'] },
          tail: { at: [0, 400, 560, 720, 880, 1040, 1200, 1500], rot: [0, 10, -30, -18, -30, -18, -26, 0] },
          pawL: { at: [0, 420, 560, 640, 1200, 1400], ty: [0, 0, -7, 0, 0, 0], rot: [0, 0, -10, 0, 0, 0] },
          body: { at: [0, 420, 560, 1200, 1400], sy: [1, 0.96, 1.07, 1.04, 1], sx: [1, 1.02, 0.99, 1, 1] },
        },
        onHead: jaws({ at: [0, 479, 480, 580, 700, 820, 940, 1060, 1180, 1299, 1300], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0], s: [0.2, 0.2, 0.3, big, big * 0.92, big, big * 0.92, big, big * 0.95, 0.2, 0.2] }),
        front: (
          <>
            {stage === 1 ? (
              <>
                {love(18, 54, 560, 0.8, '#F2A9A0', -9)}
                {love(88, 24, 1340, 1, '#F7DFA0', 7)}
              </>
            ) : (
              <>
                {sound(540, stage === 3 ? 1.5 : 1.25, 22)}
                {sound(760, stage === 3 ? 1.7 : 1.35, 28)}
                {sound(980, stage === 3 ? 1.5 : 1.15, 22)}
                {love(96, 14, 1240, 1.1, '#F2A9A0', 8)}
              </>
            )}
            {stage === 3 ? (
              <Bit ox={112} oy={10} t={{ at: [0, 620, 800, 1100, 1500], s: [0, 0, 1.15, 1, 0], rot: [0, 0, 30, 45, 90] }}>
                <Path d={sparkle(112, 10, 11) + sparkle(134, 28, 7)} fill={GOLD} />
              </Bit>
            ) : null}
          </>
        ),
      };
    },
  },
};
