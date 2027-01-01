'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';

import { dots } from '../lyingParts';
import { tint } from '../tint';
import { Bit, led, love, puff, swings, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Rory the tiger. Brave, soft-footed, and a cat through and through. His drawing is TigerLying in lyingMonthly.tsx:
// tail, body (with the stripes in it), head, earL, earR, mask (the stripes on his face), eyes, mouth, pawL, pawR; yarn
// when he is small, and a scarf as the Mountain Guardian, who is white all over (stage 3).

const PADS = '#E8998A';
const CREAM = '#FFF3E2';
const LIGHT = '#FFD964';
const coat = (stage: number) => (c: string) => (stage === 3 ? tint('white', c) : c);

/** His stripes, as he wears them: on his back, and (in the numbers of his standing art) on his face. */
const BACK = 'M88 56 L90 68 M102 55 L103 69 M116 56 L114 66 M126 76 L136 74 M126 84 L138 83';
const FACE = 'M90 64 L110 64 M88 72 L112 72 M94 80 L106 80 M100 62 L100 80 M65 86 L76 90 M65 97 L76 97 M135 86 L124 90 M135 97 L124 97';
/** The same once more, for when he is not in them: with a light edge, so that they show on a dark wall. */
const loose = (d: string, stripe: string, size = 1) => (
  <>
    <Path d={d} stroke={CREAM} strokeWidth={3.4 * size + 2.6} strokeLinecap="round" strokeLinejoin="round" transform={size === 1 ? undefined : `translate(${48 - 100 * size} ${60 - 92 * size}) scale(${size})`} />
    <Path d={d} stroke={stripe} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" transform={size === 1 ? undefined : `translate(${48 - 100 * size} ${60 - 92 * size}) scale(${size})`} />
  </>
);

/** A small r of contentment, rising from (x, y). */
const purr = (x: number, y: number, at: number, ink: string) => (
  <Bit key={at} ox={x} oy={y} t={{ at: [0, at, at + 150, at + 420, at + 700, at + 900], o: [0, 0, 1, 1, 1, 0], tx: [0, 0, 2, -1, 5, 5], ty: [0, 0, -5, -14, -24, -31], s: [0.6, 0.6, 0.9, 1, 1.1, 1.1], ease: 'line' }}>
    <Path d={`M${x} ${y} v-6.4 M${x} ${y - 3.4} q1.4 -3.2 4.6 -2.6`} stroke={ink} strokeWidth={1.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </Bit>
);

export const TIGER: PalMoments = {
  habit: {
    says: 'Sneezes himself right out of his stripes',
    ms: 2900,
    frames: [880, 1180, 1620],
    scene: ({ stage }) => {
      const t = coat(stage);
      const stripe = t('#3A2A22');
      const shake = swings(2230, 70, 5, 7, -7, 0, true);
      return {
        looks: [[0, 'rest'], [160, 'half'], [420, 'shut'], [560, 'half'], [700, 'tight'], [1160, 'wide'], [1400, 'up'], [1660, 'right'], [1960, 'wide'], [2240, 'glad'], [2760, 'rest']],
        parts: {
          head: {
            at: [0, 160, 440, 580, 900, 980, 1050, 1200, 1380, 1780, 1860, 1960, ...shake.at.slice(1)],
            tx: [0, 0, 1, 0, 3, 3, -7, -4, 0, 0, 0, 0, ...shake.at.slice(1).map(() => 0)],
            ty: [0, 0, -4, -2, -8, -8, 8, 2, 0, 0, 3, 0, ...shake.at.slice(1).map(() => 0)],
            rot: [0, 0, 6, 3, 11, 11, -13, -5, 0, 0, 0, 0, ...shake.v.slice(1)],
            ease: ['soft', 'soft', 'soft', 'soft', 'line', 'in', 'out', 'soft', 'line', 'out', 'soft', ...shake.at.slice(1).map(() => 'soft' as const)],
          },
          body: { at: [0, 440, 580, 900, 980, 1050, 1200, 1960, 2040, 2160], sy: [1, 1.03, 1.01, 1.07, 1.07, 0.95, 1, 1, 0.94, 1], tx: [0, 0, 0, 1, 1, -5, 0, 0, 0, 0] },
          mask: { at: [0, 1000, 1850], o: [1, 0, 1], ease: 'hold' },
          stripes: { at: [0, 1000, 2030], o: [1, 0, 1], ease: 'hold' },
          earL: { at: [0, 900, 1050, 1200, 1340], rot: [0, 10, -26, 8, 0] },
          earR: { at: [0, 900, 1050, 1200, 1340], rot: [0, 10, -26, 8, 0] },
          mouth: { at: [0, 440, 580, 900, 1050, 1200], s: [1, 0.8, 1, 0.7, 1.3, 1] },
          tail: { at: [0, 900, 1050, 1200, 1360], rot: [0, 10, -28, 8, 0] },
          scarf: { at: [0, 900, 1050, 1220, 1360], rot: [0, 6, -30, 10, 0] },
        },
        onHead: (
          // (the head has gone, and they have not noticed yet)
          <Bit ox={48} oy={48} t={{ at: [0, 999, 1000, 1060, 1300, 1560, 1760, 1850, 1851], o: [0, 0, 1, 1, 1, 1, 1, 1, 0], tx: [0, 0, 0, 9, 8, 5, 4, 0, 0], ty: [0, 0, 0, -20, -27, -24, -27, 0, 0], rot: [0, 0, 0, 12, -8, 7, 0, 0, 0], ease: ['hold', 'hold', 'out', 'soft', 'soft', 'soft', 'in', 'hold'] }}>
            {loose(FACE, stripe, 0.72)}
          </Bit>
        ),
        front: (
          <>
            <Bit ox={112} oy={70} t={{ at: [0, 999, 1000, 1060, 1320, 1620, 1940, 2030, 2031], o: [0, 0, 1, 1, 1, 1, 1, 1, 0], tx: [0, 0, 0, 7, 10, 6, 7, 0, 0], ty: [0, 0, 0, -14, -24, -20, -24, 0, 0], rot: [0, 0, 0, 5, -5, 6, 0, 0, 0], ease: ['hold', 'hold', 'out', 'soft', 'soft', 'soft', 'in', 'hold'] }}>
              {loose(BACK, stripe)}
            </Bit>
            {puff(30, 78, 1020, -30, 4, '#F4F7FA', 1.3)}
          </>
        ),
      };
    },
  },

  sleep: {
    says: 'Kneads the rug until it is soft enough, and purrs himself to sleep',
    ms: 3200,
    frames: [420, 1120, 2480],
    scene: ({ stage }) => {
      // left, right, left, right, and every one a little slower than the last
      const steps = [180, 400, 620, 850, 1100, 1380, 1700];
      const press = (first: number): Track => {
        const at = [0];
        const ty = [0];
        const sx = [1];
        steps.forEach((from, i) => {
          if (i % 2 !== first) return;
          const takes = (steps[i + 1] ?? 2080) - from;
          at.push(from, from + takes * 0.55, from + takes, from + takes * 1.35);
          ty.push(0, -5.4, 0.8, 0);
          sx.push(1, 0.9, 1.14, 1);
        });
        return { at, ty, sx };
      };
      const ink = stage === 3 ? '#CFE6F7' : '#F7DFA0';
      return {
        looks: [[0, 'rest'], [140, 'glad'], [1100, 'half'], [1640, 'shut'], [3080, 'rest']],
        parts: {
          pawL: press(0),
          pawR: press(1),
          yarn: { at: [0, 620, 740, 1100, 1240, 1700, 1900], sy: [1, 0.9, 1, 0.9, 1, 0.9, 1], sx: [1, 1.07, 1, 1.07, 1, 1.07, 1], from: [84, 96] },
          head: {
            at: [0, 180, 400, 620, 850, 1100, 1380, 1700, 2080, 2420, 2760, 2900, 3140],
            rot: [0, -2, 3, -3, 3, -3, 3, -2, 5, 4, 5, 5, 0],
            ty: [0, 0, 1, 0, 1, 1, 2, 2, 7, 5.5, 7, 7, 0],
          },
          tail: { at: [0, 400, 1100, 1700, 2200, 2900, 3160], rot: [0, 10, -6, 14, 26, 26, 0] },
          body: { at: [0, 1700, 2080, 2420, 2760, 3100], sy: [1, 1, 1, 1.06, 1, 1], sx: [1, 1, 1, 1.015, 1, 1] },
        },
        front: (
          <>
            {purr(78, 34, 260, ink)}
            {purr(86, 30, 640, ink)}
            {purr(78, 34, 1020, ink)}
            {zzz(80, 32, 2040, 3120, { many: 2, ink })}
          </>
        ),
      };
    },
  },

  play: {
    says: 'Catches a spot of light. It sits on top of his paw, and then on his nose',
    ms: 3200,
    frames: [1290, 1720, 2660],
    scene: () => {
      const wiggle = swings(1080, 62, 5, 1, -1);
      return {
        looks: [[0, 'rest'], [90, 'right'], [360, 'left'], [680, 'right'], [960, 'down'], [1560, 'glad'], [1800, 'down'], [1960, 'wide'], [2130, 'glad'], [2280, 'down'], [2440, 'nose'], [2900, 'wide'], [3080, 'rest']],
        parts: {
          head: {
            at: [0, 100, 400, 700, 1000, 1120, 1400, 1480, 1540, 1700, 1960, 2040, 2100, 2260, 2420, 2500, 2640, 2900, 3060],
            rot: [0, 5, -7, 6, -3, -4, -4, 3, -2, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0],
            ty: [0, 0, 1, 1, 5, 7, 7, -5, 5, 4, 2, -3, 3, 2, 1, 3, 1, 1, 0],
          },
          // the whole back of him gets ready
          body: { at: wiggle.at, tx: wiggle.v.map(v => v * 1.8) },
          tail: { at: [...wiggle.at, 1540, 1680], rot: [...wiggle.v.map(v => v * 13), -20, 0] },
          pawL: { at: [0, 1380, 1470, 1530, 1590], ty: [0, 0, -16, 0, 0], tx: [0, 0, 3, 0, 0], sx: [1, 1, 0.94, 1.16, 1], ease: ['line', 'out', 'in', 'soft'] },
          pawR: { at: [0, 1940, 2030, 2090, 2150, 2480, 2640], ty: [0, 0, -22, -8.6, -8.6, -8.6, 0], tx: [0, 0, -16, -27, -27, -27, 0], sx: [1, 1, 0.94, 1.14, 1, 1, 1], ease: ['line', 'out', 'in', 'soft', 'line', 'soft'] },
          earL: { at: [0, 1000, 1120, 1480, 1600, 2860, 2960, 3060], rot: [0, 0, -14, -14, 0, 0, -10, 0] },
          earR: { at: [0, 1000, 1120, 1480, 1600, 2860, 2960, 3060], rot: [0, 0, 14, 14, 0, 0, 10, 0] },
          scarf: { at: [0, 1470, 1560, 1700], rot: [0, -14, 10, 0] },
        },
        front: (
          <Bit ox={0} oy={0} t={{ at: [0, 40, 120, 380, 680, 960, 1490, 1540, 2050, 2100, 2330, 2400, 2840, 2960], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], tx: [134, 134, 126, 16, 94, 34, 34, 34, 34, 35, 35, 48, 48, 48], ty: [101, 101, 101, 102, 103, 100, 100, 91, 91, 82, 82, 68, 68, 68], s: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.8, 0.8, 0.3], ease: ['hold', 'soft', 'soft', 'soft', 'soft', 'line', 'out', 'line', 'out', 'line', 'out', 'line', 'in'] }}>
            <Ellipse cx={0} cy={0} rx={16} ry={8} fill={LIGHT} opacity={0.34} />
            <Ellipse cx={0} cy={0} rx={10.6} ry={5} fill={LIGHT} opacity={0.94} />
            <Ellipse cx={0} cy={0} rx={5.6} ry={2.4} fill="#FFFBE8" />
          </Bit>
        ),
      };
    },
  },

  joy: {
    says: 'Gives you a high five, with all his toe beans',
    ms: 2500,
    frames: [520, 1100, 1480],
    scene: ({ stage }) => {
      const t = coat(stage);
      const fur = t('#E8913A');
      const sting = swings(1260, 75, 5, 8, -8, 0, true);
      return {
        looks: [[0, 'rest'], [140, 'glad'], [860, 'open'], [1020, 'tight'], [1240, 'glad'], [2340, 'rest']],
        parts: {
          pawR: { at: [0, 250, 1960], o: [1, 0, 1], ease: 'hold' },
          all: { at: [0, 200, 360, 500, 900, 1040, 1160, 1280, 1900, 2000, 2140], ty: [0, 2, -5, 0, 0, -8, 0, 0, 0, 1, 0], sy: [1, 0.94, 1.03, 1, 0.97, 1.04, 0.97, 1, 1, 0.97, 1], ease: ['soft', 'out', 'in', 'line', 'out', 'in', 'soft', 'line', 'soft', 'soft'] },
          shadow: { at: [0, 900, 1040, 1160], s: [1, 1, 0.93, 1] },
          head: { at: [0, 200, 420, 880, 1040, 1200, 1900, 2100], rot: [0, 3, -7, -7, -11, -6, -4, 0], ty: [0, 3, -1, 0, -2, 0, 0, 0] },
          earL: { at: [0, 940, 1060, 1200, 1340], rot: [0, 0, -20, 8, 0] },
          earR: { at: [0, 940, 1060, 1200, 1340], rot: [0, 0, 20, -8, 0] },
          tail: { at: [0, 300, 500, 700, 900, 1060, 1240, 1420, 1600, 1800], rot: [0, -16, 6, -14, 6, -22, 10, -14, 8, 0] },
          scarf: { at: [0, 300, 460, 620, 1040, 1160, 1300], rot: [0, -16, 8, 0, -16, 8, 0] },
        },
        front: (
          <>
            {/* his arm, his paw, and how close it comes */}
            <Bit ox={79} oy={80} t={{ at: [0, 249, 250, 440, 520, 640, 760, 940, 1040, 1180, 1300, 1800, 1960, 1961], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], s: [0.25, 0.25, 0.25, 1.02, 0.96, 0.98, 0.98, 0.9, 1.16, 1, 1, 0.98, 0.25, 0.25], rot: [-46, -46, -46, 4, 0, 5, -3, 12, -2, 0, 0, 0, -40, -40], ease: ['hold', 'hold', 'out', 'soft', 'soft', 'soft', 'soft', 'in', 'soft', 'line', 'line', 'in', 'hold'] }}>
              <Path d="M79 77 Q89 68 92 50" stroke={fur} strokeWidth={16} fill="none" strokeLinecap="round" />
              <Path d="M84.4 62 L95 66 M86 54 L97.4 56" stroke={t('#3A2A22')} strokeWidth={3.2} strokeLinecap="round" />
              <Bit ox={92} oy={48} t={{ at: sting.at, rot: sting.v }}>
                <Circle cx={94} cy={36} r={17} fill={t(CREAM)} />
                <Path d="M86 42 Q86 36.4 94 36.4 Q102 36.4 102 42 Q102 47.6 97 46.4 Q94 45.4 91 46.4 Q86 47.6 86 42 Z" fill={PADS} />
                <Path d={dots([83, 32.4, 3.2], [90, 26, 3.4], [98.4, 26, 3.4], [105, 32.4, 3.2])} fill={PADS} />
              </Bit>
            </Bit>
            <Bit ox={96} oy={32} t={{ at: [0, 1030, 1031, 1120, 1300], o: [0, 0, 1, 1, 0], s: [0.8, 0.8, 0.8, 1.08, 1.2], ease: ['hold', 'hold', 'out', 'out'] }}>
              <Path d={[-150, -120, -90, -60, -30, 0].map(a => { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `M${(96 + c * 26).toFixed(1)} ${(32 + s * 26).toFixed(1)}L${(96 + c * 35).toFixed(1)} ${(32 + s * 35).toFixed(1)}`; }).join('')} stroke="#FFF1C4" strokeWidth={3} strokeLinecap="round" />
            </Bit>
            {love(128, 26, 1120, 1.1, '#F2A9A0', 7)}
            {stage === 1 ? null : love(16, 34, 1320, 0.9, '#F7DFA0', -6)}
          </>
        ),
      };
    },
  },
};
