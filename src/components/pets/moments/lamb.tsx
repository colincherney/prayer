'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';

import { dots } from '../lyingParts';
import { Bit, love, note, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Pip the lamb. It is hungry, it is woolly, and it has never once been worried. This file is the example for the others:
// its drawing is LambLying in LyingPets.tsx, whose parts are tail, body, wing, head, earL, earR, eyes, mouth, bell,
// halo, daisy, pawL and pawR.

const WOOL = '#F7F2E8';
const STRAND = '#CFC3AC';
const FACE = '#F1E2CC';
const HOOF = '#4A3F3A';

/** Round and round goes the mouth, as a lamb's does: `n` chews from `from` on, each taking `each` ms. */
const chews = (from: number, each: number, n: number): Track => {
  const at = [0, from];
  const tx = [0, 0];
  const sy = [1, 1];
  for (let i = 0; i < n; i++) {
    at.push(from + each * (i + 0.3), from + each * (i + 0.65), from + each * (i + 1));
    tx.push(-2.6, 2.6, 0);
    sy.push(0.5, 1.6, 1);
  }
  return { at, tx, sy };
};

/** A tuft in the dream: each bite takes one blade. */
const blade = (d: string, bite: number, x: number) => (
  <Bit key={d} ox={x} oy={11} t={{ at: [0, 560, 760, bite, bite + 130], sy: [0, 0, 1, 1, 0], o: [0, 1, 1, 1, 0], ease: ['hold', 'back', 'line', 'in'] }}>
    <Path d={d} stroke="#7FA35A" strokeWidth={3} fill="none" strokeLinecap="round" />
  </Bit>
);

/** The sheep that gets counted: a very small Pip, jumping. */
const SHEEP = (
  <>
    <Path d="M-5 5 L-7.5 9 M4 5 L7 8.5" stroke={HOOF} strokeWidth={2.2} strokeLinecap="round" />
    <Path d={dots([-4, 0, 5.4], [1.5, -2, 6], [6, 1, 5])} fill={WOOL} />
    <Ellipse cx={10} cy={-3.4} rx={4.2} ry={4} fill={FACE} />
    <Path d={dots([8.6, -7, 2.6], [11.4, -7.2, 2.4])} fill={WOOL} />
    <Path d={dots([9.4, -3.6, 0.8], [12, -3.6, 0.8])} fill="#2B2420" />
  </>
);

export const LAMB: PalMoments = {
  habit: {
    says: 'Chews a dream of grass, blade by blade',
    ms: 3000,
    frames: [820, 1480, 2450],
    scene: () => ({
      looks: [[0, 'rest'], [200, 'shut'], [2380, 'glad'], [2860, 'rest']],
      parts: {
        mouth: chews(900, 380, 4),
        head: { at: [0, 250, 900, 1100, 1280, 1480, 1660, 1860, 2040, 2240, 2420, 2700, 2900], rot: [0, 3, 3, 4, 3, 4, 3, 4, 3, 4, -3, -3, 0] },
        earL: { at: [0, 2380, 2480, 2600, 2720, 2860], rot: [0, 0, -18, 4, -10, 0] },
        earR: { at: [0, 2380, 2480, 2600, 2720, 2860], rot: [0, 0, 18, -4, 10, 0] },
      },
      front: (
        <>
          <Bit ox={76} oy={27} t={{ at: [0, 200, 400, 2420, 2560], s: [0, 0, 1, 1, 0], ease: ['hold', 'back', 'line', 'in'] }}>
            <Circle cx={76} cy={27} r={2.4} fill="#F4F7FA" />
          </Bit>
          <Bit ox={83} oy={18} t={{ at: [0, 300, 500, 2460, 2620], s: [0, 0, 1, 1, 0], ease: ['hold', 'back', 'line', 'in'] }}>
            <Circle cx={83} cy={18} r={3.8} fill="#F4F7FA" />
          </Bit>
          <Bit ox={92} oy={8} t={{ at: [0, 400, 680, 1540, 2500, 2740], s: [0, 0, 1, 1.03, 1, 0], ease: ['hold', 'back', 'soft', 'soft', 'in'] }}>
            <Path d={dots([96, -2, 12], [109, -11, 14], [124, -8, 13], [132, 3, 11], [116, 6, 14], [101, 7, 10])} fill="#F4F7FA" />
            <Path d="M101 11 Q115 7 129 11" stroke="#A9C38A" strokeWidth={3} fill="none" strokeLinecap="round" />
          </Bit>
          {blade('M106 11 Q105 2 100 -3', 1120, 106)}
          {blade('M112 11 Q112 -2 110 -8', 1500, 112)}
          {blade('M118 11 Q119 0 123 -7', 1880, 118)}
          {blade('M124 11 Q126 4 130 0', 2240, 124)}
        </>
      ),
    }),
  },

  sleep: {
    says: 'Counts sheep, and never gets past one',
    ms: 3200,
    frames: [780, 1450, 2600],
    scene: () => ({
      looks: [[0, 'rest'], [120, 'left'], [620, 'up'], [1060, 'right'], [1480, 'half'], [1960, 'shut'], [3120, 'rest']],
      parts: {
        head: { at: [0, 300, 760, 1240, 1480, 1900, 2080, 2250, 2950, 3180], rot: [0, -5, 0, 5, 3, 7, 5, 6, 6, 0], ty: [0, 0, -1, 0, 0, 4, 3, 3.5, 3.5, 0] },
        body: { at: [0, 1900, 2400, 2900, 3180], sx: [1, 1, 1.02, 1, 1], sy: [1, 1, 1.07, 1, 1] },
        earL: { at: [0, 1480, 1960, 2900, 3180], rot: [0, 0, -16, -16, 0] },
        earR: { at: [0, 1480, 1960, 2900, 3180], rot: [0, 0, 16, 16, 0] },
      },
      front: (
        <>
          <Bit t={{ at: [0, 120, 260, 780, 1300, 1440], o: [0, 0, 1, 1, 1, 0], tx: [0, 0, 8, 50, 92, 100], ease: ['hold', 'line', 'line', 'line', 'line'] }}>
            <Bit t={{ at: [0, 120, 780, 1440], ty: [44, 44, -4, 44], ease: ['hold', 'out', 'in'] }}>
              <Bit t={{ at: [0, 120, 780, 1440], rot: [-24, -24, 0, 26], ease: 'line' }}>{SHEEP}</Bit>
            </Bit>
          </Bit>
          <Bit ox={104} oy={4} t={{ at: [0, 1180, 1420, 2200, 2500], o: [0, 0, 1, 1, 0], s: [0.3, 0.3, 1, 1, 1], ty: [0, 0, 0, 0, -8], ease: ['hold', 'back', 'line', 'line'] }}>
            <Path d="M100 -1 L105 -5 V11 M100 11 H110" stroke="#F2E9D8" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Bit>
          {zzz(76, 24, 1980, 3180, { many: 2 })}
        </>
      ),
    }),
  },

  play: {
    says: 'Tosses a ball of wool, which lands where the rest of the wool is',
    ms: 3100,
    frames: [560, 1180, 2150],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [120, 'left'], [560, 'down'], [820, 'up'], [1660, 'wide'], [1960, 'left'], [2240, 'right'], [2520, 'glad'], [2980, 'rest']],
      parts: {
        pawL: { at: [0, 560, 700, 840, 1000], ty: [0, 0, 1, -9, 0], rot: [0, 0, 0, -22, 0], ease: ['hold', 'soft', 'out', 'in'] },
        head: { at: [0, 300, 700, 900, 1560, 1640, 1780, 1960, 2100, 2240, 2380, 2600, 2900], rot: [0, -5, -4, 0, 0, 0, 0, -5, -5, 5, 5, 0, 0], ty: [0, 0, 1, -2, -2, 3, 0, 0, 0, 0, 0, 0, 0] },
        earL: { at: [0, 1620, 1740, 1900, 2050], rot: [0, 0, -24, 8, 0] },
        earR: { at: [0, 1620, 1740, 1900, 2050], rot: [0, 0, 24, -8, 0] },
        tail: { at: [0, 2500, 2600, 2700, 2800, 2900], rot: [0, 0, -14, 14, -10, 0] },
        halo: { at: [0, 1500, 1660, 1900, 2700, 2900], ty: [0, 0, -7, -5, -5, 0] },
      },
      onHead: (
        // along the floor, up in the air, and down on top of its head
        <Bit t={{ at: [0, 60, 600, 820, 1300, 1660, 2600, 2960], tx: [-44, -44, -6, -6, 22, 34, 34, 34], s: [1, 1, 1, 1, 1, 1, 1, 0.7], o: [0, 1, 1, 1, 1, 1, 1, 1], ease: ['hold', 'out', 'line', 'line', 'line', 'line', 'in'] }} ox={16} oy={33}>
          <Bit t={{ at: [0, 820, 1260, 1660, 1740, 1840, 2600, 2960], ty: [58, 58, stage === 3 ? -24 : -30, 0, 3, 0, 0, 7], ease: ['line', 'out', 'in', 'out', 'soft', 'line', 'in'] }}>
            <Bit ox={16} oy={27} t={{ at: [0, 60, 600, 820, 1660], rot: [-320, -320, 0, 0, 400], ease: ['hold', 'out', 'line', 'line'] }}>
              <Circle cx={16} cy={27} r={8.4} fill={stage === 3 ? '#FFFBF2' : WOOL} />
              <Bit t={{ at: [0, 1660, 2050], o: [1, 1, 0] }}>
                <Path d="M9.5 23 Q16 19 22.5 24 M8.6 28 Q16 23 23.4 29 M11.5 33 Q17 28 21.5 32.5 M13 19.6 Q9.6 27 13.6 34.6" stroke={STRAND} strokeWidth={1.3} fill="none" strokeLinecap="round" />
                <Path d="M22 32 Q28 35 27 29" stroke={WOOL} strokeWidth={1.6} fill="none" strokeLinecap="round" />
              </Bit>
            </Bit>
          </Bit>
        </Bit>
      ),
    }),
  },

  joy: {
    says: 'Leaps with all four feet at once, twice',
    ms: 2000,
    frames: [150, 450, 1120],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [120, 'glad'], [1820, 'rest']],
      parts: {
        all: {
          at: [0, 150, 440, 700, 860, 1120, 1360, 1480, 1640],
          ty: [0, 2, -24, 0, 1, -15, 0, 0, 0],
          rot: [0, 0, -5, 0, 0, 5, 0, 0, 0],
          sx: [1, 1.07, 0.96, 1.07, 1.03, 0.97, 1.05, 0.99, 1],
          sy: [1, 0.88, 1.06, 0.9, 0.95, 1.05, 0.93, 1.02, 1],
          ease: ['soft', 'out', 'in', 'soft', 'out', 'in', 'soft', 'soft'],
        },
        shadow: { at: [0, 150, 440, 700, 860, 1120, 1360], s: [1, 1, 0.76, 1, 1, 0.84, 1], ease: ['soft', 'out', 'in', 'soft', 'out', 'in'] },
        earL: { at: [0, 150, 360, 560, 740, 900, 1060, 1260, 1420, 1640], rot: [0, -8, -30, 30, -14, 0, -24, 24, -8, 0] },
        earR: { at: [0, 150, 360, 560, 740, 900, 1060, 1260, 1420, 1640], rot: [0, 8, 30, -30, 14, 0, 24, -24, 8, 0] },
        tail: { at: [0, 200, 320, 440, 560, 680, 800, 920, 1040, 1160, 1300], rot: [0, -20, 20, -20, 20, -20, 20, -18, 14, -8, 0] },
        wing: { at: [0, 150, 300, 440, 580, 720, 980, 1120, 1260, 1400], rot: [0, 14, -26, 14, -24, 8, -22, 10, -12, 0] },
        halo: { at: [0, 150, 480, 760, 900], ty: [0, 3, -9, 3, 0] },
      },
      front: (
        <>
          {love(20, 24, 430, 1.1, '#F2A9A0', -7)}
          {love(84, 14, 640, stage === 1 ? 0.8 : 1, stage === 1 ? '#F2A9A0' : '#F7DFA0', 7)}
          {stage === 1 ? null : note(112, 34, 860)}
        </>
      ),
    }),
  },
};
