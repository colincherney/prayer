'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Path } from 'react-native-svg';

import { dots } from '../lyingParts';
import { Bit, love, puff, swings, zzz } from './kit';
import type { PalMoments } from './types';

// Ribbon the snake. Three neat coils, a round face, and very good manners, mostly. Her drawing is SnakeLying in
// lyingMonthly.tsx: body (with tail, coil1 at the bottom, coil2, coil3 in it), head (with the neck), mouth, eyes; the
// sprout on her head while she is small (stage 1), and the lotus she grew (stage 3).
// (Her face is round (44, 65) of the lying drawing, and her mouth is at (44, 77).)

const TONGUE = '#C9433A';
const BLUSH = '#F0A0A8';
const TICK = '#F7DFA0';

export const SNAKE: PalMoments = {
  habit: {
    says: 'Puts her tongue out at nobody, and catches herself at it',
    ms: 2900,
    frames: [420, 1400, 2200],
    scene: () => ({
      looks: [[0, 'rest'], [160, 'left'], [640, 'right'], [1180, 'up'], [1400, 'nose'], [1820, 'wide'], [2000, 'shut'], [2200, 'glad'], [2780, 'rest']],
      parts: {
        head: {
          at: [0, 200, 420, 640, 860, 1180, 1400, 1800, 1900, 2060, 2300, 2700],
          rot: [0, -5, -5, 4, 4, 0, 0, 0, 3, 5, 3, 0],
          ty: [0, -1, -1, -1, -1, -2, -2, -2, 1, 3, 2, 0],
        },
        mouth: { at: [0, 300, 1820, 2000], o: [1, 0, 0, 1], ease: 'hold' },
        tail: { at: [0, 1820, 1920, 2040, 2160, 2280], rot: [0, 0, -16, 10, -6, 0] },
        sprout: { at: [0, 1820, 1920, 2040, 2160], rot: [0, 0, 14, -8, 0] },
      },
      onHead: (
        <>
          {/* out, in, out, in, and out it stays until she sees it */}
          <Bit ox={44.4} oy={78} t={{ at: [0, 299, 300, 380, 470, 560, 720, 800, 890, 980, 1240, 1340, 1820, 1900, 1901], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], sy: [0.1, 0.1, 0.1, 1, 1, 0.1, 0.1, 1, 1, 0.1, 0.1, 1.15, 1.15, 0.1, 0.1], rot: [0, 0, 0, -10, 10, 0, 0, 10, -10, 0, 0, 0, 0, 0, 0], ease: ['hold', 'hold', 'out', 'soft', 'in', 'hold', 'out', 'soft', 'in', 'hold', 'out', 'hold', 'in', 'hold'] }}>
            <Path d="M44.4 77 V88 L41 92.4 M44.4 88 L47.8 92.4" stroke={TONGUE} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Bit>
          <Path d="M39.4 77 Q44.4 80.6 49.4 77" stroke="#2B2420" strokeWidth={1.7} fill="none" strokeLinecap="round" opacity={0.001} />
          <Bit ox={44} oy={72} t={{ at: [0, 1900, 2100, 2500, 2800], o: [0, 0, 0.9, 0.9, 0], s: [0.8, 0.8, 1.1, 1.04, 1] }}>
            <Path d={dots([26, 72.4, 5.6], [62.8, 72.4, 5.6])} fill={BLUSH} />
          </Bit>
        </>
      ),
    }),
  },

  sleep: {
    says: 'Lets the air out of herself, one coil at a time',
    ms: 3200,
    frames: [520, 1180, 2400],
    scene: () => ({
      looks: [[0, 'rest'], [200, 'half'], [520, 'right'], [820, 'half'], [1500, 'shut'], [3080, 'rest']],
      parts: {
        // (what sinks in a coil sinks in everything on top of it)
        coil3: { at: [0, 420, 640, 720, 860, 1060, 1140, 1300, 1500, 1580, 2960, 3140], sy: [1, 1, 0.66, 0.72, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 1], ty: [0, 0, 0, 0, 0, 5.4, 5, 5, 11, 10.4, 10.4, 0], ease: ['hold', 'in', 'soft', 'soft', 'in', 'soft', 'soft', 'in', 'soft', 'hold', 'soft'] },
        coil2: { at: [0, 860, 1060, 1140, 1300, 1500, 1580, 2960, 3140], sy: [1, 1, 0.7, 0.75, 0.74, 0.74, 0.74, 0.74, 1], ty: [0, 0, 0, 0, 0, 6, 5.4, 5.4, 0], ease: ['hold', 'in', 'soft', 'soft', 'in', 'soft', 'hold', 'soft'] },
        coil1: { at: [0, 1300, 1500, 1580, 2960, 3140], sy: [1, 1, 0.72, 0.76, 0.76, 1], sx: [1, 1, 1.04, 1.03, 1.03, 1], ease: ['hold', 'in', 'soft', 'hold', 'soft'] },
        tail: { at: [0, 640, 760, 1060, 1180, 1500, 1640, 2960, 3140], rot: [0, -10, 0, -10, 0, 14, 10, 10, 0] },
        head: { at: [0, 240, 520, 860, 1300, 1500, 1700, 2100, 2500, 2960, 3140], rot: [0, 0, 5, 2, 2, 6, 7, 6, 7, 6, 0], ty: [0, -1, -1, 1, 2, 6, 7, 6, 7, 6, 0] },
        sprout: { at: [0, 1500, 1800, 2960, 3140], rot: [0, 0, 26, 26, 0] },
        lotus: { at: [0, 1500, 1640, 1800], rot: [0, 0, 6, 0] },
      },
      front: (
        <>
          {puff(134, 52, 520, 14, -10, '#F4F7FA', 0.8)}
          {puff(146, 68, 960, 14, -8, '#F4F7FA', 0.8)}
          {puff(158, 84, 1400, 14, -6, '#F4F7FA', 0.9)}
          {zzz(66, 40, 1700, 3080, { many: 3 })}
        </>
      ),
    }),
  },

  play: {
    says: 'Shakes her tail like a rattle, and makes herself jump',
    ms: 3000,
    frames: [480, 1240, 2300],
    scene: () => {
      const try1 = swings(300, 70, 5, 12, -12);
      const rattle = swings(1000, 52, 11, 24, -20);
      return {
        looks: [[0, 'rest'], [180, 'right'], [760, 'glad'], [1000, 'shut'], [1240, 'wide'], [1700, 'right'], [2100, 'down'], [2300, 'glad'], [2880, 'rest']],
        parts: {
          tail: { at: [...try1.at, ...rattle.at.slice(1), 2300, 2400, 2500, 2600], rot: [...try1.v, ...rattle.v.slice(1), 0, -10, 6, 0] },
          head: {
            at: [0, 200, 700, 1000, 1200, 1290, 1400, 1700, 2100, 2300, 2500, 2800],
            rot: [0, 6, 6, 3, 3, -12, -9, -4, 2, 0, 0, 0],
            tx: [0, 2, 2, 1, 1, -7, -6, -2, 0, 0, 0, 0],
            ty: [0, 0, 0, 1, 1, -9, -5, -1, 2, 0, 0, 0],
            ease: ['soft', 'soft', 'soft', 'hold', 'out', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft'],
          },
          body: { at: [0, 1200, 1290, 1420, 1560], sy: [1, 1, 1.08, 0.97, 1] },
          coil3: { at: [0, 1200, 1290, 1420, 1560, 1660], ty: [0, 0, -7, 1, -1, 0], ease: ['hold', 'out', 'in', 'soft', 'soft'] },
          coil2: { at: [0, 1200, 1290, 1420, 1560], ty: [0, 0, -3, 0.6, 0], ease: ['hold', 'out', 'in', 'soft'] },
          sprout: { at: [0, 1200, 1290, 1420, 1560, 1700], rot: [0, 0, -30, 16, -6, 0] },
          lotus: { at: [0, 1000, 1100, 1200, 1300, 1400, 1500], rot: [0, 0, 5, -5, 5, -4, 0] },
        },
        front: (
          <>
            {/* the noise it makes: a little at first, then a lot */}
            <Bit ox={170} oy={70} t={{ at: [0, 299, 300, 500, 640, 700], o: [0, 0, 0.8, 0.8, 0.8, 0], s: [0.5, 0.5, 0.6, 0.8, 0.7, 0.7], ease: ['hold', 'hold', 'soft', 'soft', 'line'] }}>
              <Path d="M178 64 l5 -3 M180 72 h6" stroke={TICK} strokeWidth={2.2} strokeLinecap="round" />
            </Bit>
            <Bit ox={170} oy={70} t={{ at: [0, 999, 1000, 1120, 1240, 1360, 1480, 1600, 1720], o: [0, 0, 1, 1, 1, 1, 1, 1, 0], s: [0.6, 0.6, 0.8, 1.2, 0.95, 1.2, 0.95, 1.15, 1.2] }}>
              <Path d="M176 58 l6 -6 M181 68 h8 M177 79 l6 5 M162 58 l-3 -7" stroke={TICK} strokeWidth={2.6} strokeLinecap="round" />
            </Bit>
            {/* oh */}
            <Bit ox={30} oy={30} t={{ at: [0, 1239, 1240, 1340, 1620, 1760], o: [0, 0, 1, 1, 1, 0], s: [0.4, 0.4, 0.4, 1.15, 1, 1], ease: ['hold', 'hold', 'out', 'soft', 'line'] }}>
              <Path d="M22 36 l-6 -5 M32 31 v-8 M42 36 l6 -5" stroke={TICK} strokeWidth={2.6} strokeLinecap="round" />
            </Bit>
          </>
        ),
        onHead: (
          <Bit ox={44} oy={72} t={{ at: [0, 2100, 2300, 2600, 2880], o: [0, 0, 0.9, 0.9, 0], s: [0.8, 0.8, 1.1, 1.04, 1] }}>
            <Path d={dots([26, 72.4, 5.6], [62.8, 72.4, 5.6])} fill={BLUSH} />
          </Bit>
        ),
      };
    },
  },

  joy: {
    says: 'Goes up like a jack-in-the-box, and wobbles all the way down',
    ms: 2600,
    frames: [300, 620, 1400],
    scene: () => {
      const wobble = swings(620, 150, 8, 7, -7, 0, true);
      return {
        looks: [[0, 'rest'], [120, 'tight'], [440, 'glad'], [2440, 'rest']],
        parts: {
          // down, down, and up
          body: {
            at: [0, 320, 440, 620, 800, 980, 1160, 1340, 1520, 1700, 1900],
            sy: [1, 0.72, 0.72, 1.5, 1.12, 1.36, 1.08, 1.24, 1.02, 1.1, 1],
            sx: [1, 1.07, 1.07, 0.93, 1, 0.96, 1, 0.98, 1, 0.99, 1],
            ease: ['soft', 'hold', 'out', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft'],
          },
          head: {
            at: [0, 320, 440, 620, 800, 980, 1160, 1340, 1520, 1700, 1900],
            ty: [0, 6, 6, -24, -5, -17, -3, -11, 0, -4, 0],
            tx: [0, 0, 0, 5, 1, 4, 0, 2, 0, 0, 0],
            rot: [0, 0, 0, -8, 5, -6, 4, -4, 2, -2, 0],
            ease: ['soft', 'hold', 'out', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft'],
          },
          coil3: { at: wobble.at, tx: wobble.v },
          coil2: { at: wobble.at, tx: wobble.v.map(v => -v * 0.6) },
          tail: { at: wobble.at, rot: wobble.v.map(v => v * 3) },
          sprout: { at: wobble.at, rot: wobble.v.map(v => -v * 4) },
          lotus: { at: [0, 440, 620, 800, 980, 1160], ty: [0, 0, -8, 0, -3, 0], ease: ['hold', 'out', 'in', 'out', 'in'] },
          shadow: { at: [0, 320, 440, 620, 1700], s: [1, 1.05, 1.05, 0.86, 1] },
        },
        front: (
          <>
            {love(20, 26, 700, 1.1, '#F2A9A0', -6)}
            {love(76, 8, 980, 0.9, '#F7C3D2', 6)}
            {love(140, 24, 1260, 1, '#F2A9A0', 7)}
          </>
        ),
      };
    },
  },
};
