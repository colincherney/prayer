'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Path } from 'react-native-svg';

import { dots, sparkle } from '../lyingParts';
import { Bit, love, note, swings, zzz } from './kit';
import type { Cast, PalMoments, Track } from './types';

// Vesper of the fen, who becomes the Fen Warden and then the Old King. Dark, quiet, and far gentler than he looks; the
// little white dove has known that from the start. His drawing is VesperLying in lyingEvent.tsx: sword, body, head, eyes,
// crown, beads, lily, and the dove with her doveHead and doveWing. His eyes are two lamps, at (40.5, 63) and (55.5, 63).

const FACE = '#1B1424';
const BLUE = '#6FC3FF';

/** Where the dove sits: on his head while he is small, later on his back. */
const PERCH = { 1: [48, 33], 2: [104, 59], 3: [108, 55] } as const;

/** Her wing, beating while she is in the air. */
function flaps(...flights: [from: number, until: number][]): Track {
  const at = [0];
  const rot = [0];
  for (const [from, until] of flights) {
    at.push(from);
    rot.push(0);
    for (let t = from + 65, up = true; t < until - 40; t += 65, up = !up) {
      at.push(t);
      rot.push(up ? -66 : 36);
    }
    at.push(until);
    rot.push(0);
  }
  return { at, rot };
}

/** The dark over one of his lamps, with the cold lamp in it. */
const out = (x: number, t: Track) => (
  <Bit key={x} ox={x} oy={63} t={t}>
    <Circle cx={x} cy={63} r={8} fill={FACE} />
    <Circle cx={x} cy={63} r={5.6} fill="#242C40" />
  </Bit>
);

/** A little light from the marsh, about (x, y). */
const wisp = (x: number, y: number, s: number) => (
  <>
    <Circle cx={x} cy={y} r={9.4 * s} fill="#4FA6F2" opacity={0.26} />
    <Path d={`M${x} ${y - 9 * s}C${x + 4.4 * s} ${y - 4 * s} ${x + 5.2 * s} ${y - 0.6 * s} ${x + 4.9 * s} ${y + 1.4 * s}A4.9 4.9 0 0 1 ${x - 4.9 * s} ${y + 1.4 * s}C${x - 5.2 * s} ${y - 0.6 * s} ${x - 4.4 * s} ${y - 4 * s} ${x} ${y - 9 * s}Z`} fill={BLUE} />
    <Circle cx={x} cy={y + 1.2 * s} r={2.3 * s} fill="#FFFFFF" />
  </>
);

/** The point of his sword when it is turned about the hand by `rot` and the hand is lifted by (dx, dy). */
const tip = (rot: number, dx: number, dy: number): [number, number] => {
  const a = (rot * Math.PI) / 180;
  return [86 + dx + 82 * Math.cos(a), 92 + dy + 82 * Math.sin(a)];
};

const joyWithSword = (stage: Cast['stage']) => {
  const [x, y] = PERCH[stage];
  if (stage === 1) {
    // still broken, and strapped to his back: it only slides up a little
    const sword: Track = {
      at: [0, 240, 440, 560, 700, 1160, 1260, 1380, 2040, 2200, 2300, 2420],
      tx: [0, 0, 9, 7, 8, 8, 7, 7.4, 7.4, -1, 0, 0],
      ty: [0, 1, -19, -15, -17, -17, -12, -14, -14, 2, -1, 0],
      rot: [0, 0, 10, 6, 8, 8, 8, 8, 8, 0, 0, 0],
    };
    return {
      sword,
      dove: {
        at: [0, 700, 701, 900, 1160, 1260, 1380, 2040, 2200, 2300, 2420, 2421, 2640, 2860],
        tx: [0, 0, 0, 52, 113, 112, 112.4, 112.4, 104, 105, 105, 105, 52, 0],
        ty: [0, 0, 0, -44, -17.6, -12.6, -14.6, -14.6, 1.4, -1.6, -0.6, -0.6, -36, 0],
        sx: [1, 1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 1, 1, 1],
        ease: ['hold', 'hold', 'out', 'in', 'soft', 'soft', 'line', 'soft', 'soft', 'soft', 'hold', 'out', 'in'],
      } satisfies Track,
      air: [[700, 1170], [2421, 2870]] as [number, number][],
      spot: [161, 18] as const,
    };
  }
  const rot = [-62, -52, -58, -57];
  const hand = [[7, -11], [7, -8], [7, -10], [7, -10]];
  const on = rot.map((r, i) => tip(r, hand[i][0], hand[i][1]));
  const sword: Track = {
    at: [0, 240, 500, 620, 760, 1180, 1290, 1410, 2120, 2420, 2520, 2640],
    rot: [0, 4, -70, -59, -62, rot[0], rot[1], rot[2], rot[3], 2, -2, 0],
    tx: [0, -1, 7, 7, 7, hand[0][0], hand[1][0], hand[2][0], hand[3][0], 0, 0, 0],
    ty: [0, 1, -12, -11, -11, hand[0][1], hand[1][1], hand[2][1], hand[3][1], 0, 0, 0],
  };
  return {
    sword,
    dove: {
      at: [0, 700, 940, 1180, 1290, 1410, 2060, 2061, 2260, 2560, 2561],
      tx: [0, 0, 44, ...on.map(p => p[0] - x), on[3][0] - x, 34, 0, 0],
      ty: [0, 0, -66, ...on.map(p => p[1] - y), on[3][1] - y, -50, 0, 0],
      sx: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      ease: ['hold', 'out', 'in', 'soft', 'soft', 'line', 'hold', 'out', 'in', 'hold'],
    } satisfies Track,
    air: [[700, 1190], [2060, 2570]] as [number, number][],
    spot: [on[2][0], on[2][1]] as const,
  };
};

export const VESPER: PalMoments = {
  habit: {
    says: 'One of his lamps goes out, and the dove taps it back on',
    ms: 3200,
    frames: [760, 1580, 2460],
    scene: ({ stage }) => {
      const [x, y] = PERCH[stage];
      // beside his right lamp, close enough to peck it
      const [tx, ty] = [69.5 - x, 72 - y];
      const taps = [1560, 1790, 2020];
      const shake = swings(940, 62, 5, -7, 7);
      return {
        looks: [[0, 'rest'], [620, 'right'], [930, 'tight'], [1300, 'right'], [2040, 'wide'], [2300, 'glad'], [3020, 'rest']],
        parts: {
          head: { at: [...shake.at, 1480, ...taps.flatMap(t => [t, t + 80]), 2160, 2400, 2700, 2960], rot: [...shake.v, 2, ...taps.flatMap(() => [0.4, 2]), 0, -4, -4, 0], ty: [...shake.v.map(() => 0), 0, ...taps.flatMap(() => [0, 0]), -2, 0, 0, 0] },
          crown: { at: [0, 940, 1040, 1160, 1280, 1400], rot: [0, 0, 6, -6, 4, 0], ty: [0, 0, -2, 0, -1, 0] },
          dove: {
            at: [0, 1040, 1240, 1470, ...taps.flatMap(t => [t - 70, t, t + 90]), 2300, 2301, 2520, 2800, 2801],
            tx: [0, 0, tx * 0.5, tx, ...taps.flatMap(() => [tx + 1.5, tx - 3, tx]), tx, tx, tx * 0.5, 0, 0],
            ty: [0, 0, ty * 0.5 - (stage === 1 ? 10 : 24), ty, ...taps.flatMap(() => [ty - 1, ty + 0.6, ty]), ty, ty, ty * 0.5 - (stage === 1 ? 10 : 24), 0, 0],
            rot: [0, 0, 0, 0, ...taps.flatMap(() => [8, -15, 0]), 0, 0, 0, 0, 0],
            sx: [1, 1, 1, 1, ...taps.flatMap(() => [1, 1, 1]), 1, stage === 1 ? 1 : -1, stage === 1 ? 1 : -1, stage === 1 ? 1 : -1, 1],
            ease: ['hold', 'out', 'in', ...taps.flatMap(() => ['soft', 'in', 'soft'] as const), 'line', 'hold', 'out', 'in', 'hold'],
          },
          doveWing: flaps([1040, 1480], [2300, 2810]),
        },
        onHead: (
          <>
            {out(55.5, { at: [0, 259, 260, 330, 420, 480, 590, 1580, 1640, 1810, 1880, 2040, 2041], o: [0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0], ease: 'hold' })}
            {/* there! */}
            <Bit ox={55.5} oy={63} t={{ at: [0, 2039, 2040, 2340], o: [0, 0, 1, 0], s: [0.6, 0.6, 0.7, 1.35], ease: ['hold', 'hold', 'out'] }}>
              <Path d={[-100, -60, -20, 20, 60].map(a => { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `M${(55.5 + c * 12).toFixed(1)} ${(63 + s * 12).toFixed(1)}L${(55.5 + c * 17).toFixed(1)} ${(63 + s * 17).toFixed(1)}`; }).join('')} stroke={BLUE} strokeWidth={2.4} strokeLinecap="round" />
            </Bit>
          </>
        ),
        front: <>{love(stage === 3 ? 10 : 14, 42, 2040, 0.9, '#F2A9A0', -4)}</>,
      };
    },
  },

  sleep: {
    says: 'Waits until the dove is asleep, and only then puts out his lights',
    ms: 3200,
    frames: [860, 1720, 2460],
    scene: ({ stage }) => {
      const [x, y] = PERCH[stage];
      const small = stage === 1;
      return {
        looks: [[0, 'rest'], [180, small ? 'up' : 'right'], [1200, 'open'], [1360, 'half'], [2060, 'shut'], [2920, 'half'], [3080, 'rest']],
        parts: {
          doveHead: { at: [0, 260, 560, 660, 760, 1120, 2740, 2840], rot: [0, 0, -40, -44, -6, -52, -52, 0], ease: ['hold', 'soft', 'soft', 'out', 'soft', 'line', 'out'] },
          dove: { at: [0, 760, 1120, 1560, 2000, 2440, 2740, 2820, 2920], s: [1, 1, 1.1, 1.05, 1.1, 1.05, 1.08, 1, 1], ty: [0, 0, 0, 0, 0, 0, 0, -6, 0] },
          doveWing: flaps([2740, 2940]),
          // (he holds quite still, not to wake her)
          head: { at: [0, 240, 1100, 1300, 2060, 2300, 2700, 2920, 3120], rot: [0, small ? 0 : 5, small ? 0 : 5, 0, 1, 4, 4, 2, 0], ty: [0, small ? -1 : 0, small ? -1 : 0, 0, 1, 4, 3.4, 1, 0] },
          crown: { at: [0, 2060, 2300, 2760, 3000], rot: [0, 0, 7, 7, 0], tx: [0, 0, 1, 1, 0] },
          body: { at: [0, 1960, 2280, 2600, 2900], sy: [1, 1, 1.06, 1, 1], sx: [1, 1, 1.012, 1, 1] },
        },
        onHead: (
          <>
            {out(40.5, { at: [0, 1440, 1660, 2060, 2061], o: [0, 0, 1, 1, 0], ease: ['hold', 'soft', 'line', 'hold'] })}
            {out(55.5, { at: [0, 1780, 2000, 2060, 2061], o: [0, 0, 1, 1, 0], ease: ['hold', 'soft', 'line', 'hold'] })}
          </>
        ),
        front: (
          <>
            {zzz(x - 10, y - 17, 620, 1500, { ink: '#F4F1EA', many: 1, side: -1 })}
            {zzz(76, 36, 2080, 3000, { ink: BLUE, many: 2 })}
          </>
        ),
      };
    },
  },

  play: {
    says: 'A marsh light takes his eyes for two friends, and blinks back',
    ms: 3200,
    frames: [560, 1360, 2640],
    scene: ({ stage }) => {
      /** One of them, coming to hover in a row with his eyes at `x`, out of (fx, fy). The last one is always late. */
      const friend = (x: number, fx: number, fy: number, late = 0, size = 1) => {
        const shut = (at: number) => [at + late, at + late + 55, at + late + 130];
        return (
          <Bit key={x} t={{ at: [0, 60, 380, 640, 900, 2420, 2560, 2680, 2800, 3140], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 0], tx: [fx, fx, fx * 0.52, fx * 0.36, 0, 0, 0, 0, 0, fx * 0.5], ty: [fy, fy, fy * 0.36, fy * 0.5, 0, 0, -9, 0, -6, fy * 0.8], ease: ['hold', 'soft', 'soft', 'soft', 'line', 'out', 'in', 'out', 'in'] }}>
            <Bit ox={x} oy={64} t={{ at: [0, ...shut(1400), ...shut(2060), ...shut(2240)], sy: [1, 1, 0.08, 1, 1, 0.08, 1, 1, 0.08, 1] }}>{wisp(x, 63, size)}</Bit>
          </Bit>
        );
      };
      return {
        looks: [[0, 'rest'], [300, 'up'], [600, 'right'], [1120, 'shut'], [1230, 'open'], [1400, 'right'], [1700, 'shut'], [1790, 'open'], [1880, 'shut'], [1970, 'open'], [2400, 'glad'], [2900, 'up'], [3100, 'rest']],
        parts: {
          head: { at: [0, 300, 640, 920, 1400, 1640, 2380, 2560, 2680, 2800, 3000], rot: [0, -4, 4, 0, 3, 0, 0, 3, -3, 2, 0], ty: [0, -1, 0, 0, 0, 0, 0, -1, 0, -1, 0] },
          crown: { at: [0, 2440, 2560, 2680, 2800, 2900], ty: [0, 0, -4, 0, -3, 0] },
          doveHead: { at: [0, 700, 900, 1300, 1500, 2300, 2500], rot: [0, 0, 16, 16, -10, -10, 0] },
          dove: { at: [0, 2440, 2560, 2680, 2800, 2920], ty: [0, 0, -5, 0, -4, 0] },
        },
        front: (
          <>
            {stage === 1 ? null : friend(25, -46, -96)}
            {stage === 3 ? friend(86, 84, -40, 110, 0.78) : null}
            {friend(71, 84, -96)}
          </>
        ),
      };
    },
  },

  joy: {
    says: 'Lifts his sword for joy, and the dove sits down on it',
    ms: 3000,
    frames: [560, 1300, 1900],
    scene: ({ stage }) => {
      const { sword, dove, air, spot } = joyWithSword(stage);
      return {
        looks: [[0, 'rest'], [160, 'shut'], [420, 'glad'], [1180, 'wide'], [1420, 'right'], [1700, 'glad'], [2820, 'rest']],
        parts: {
          sword,
          dove,
          doveWing: flaps(...air),
          all: { at: [0, 240, 420, 580, 680], ty: [0, 1.6, -8, 0, 0], sy: [1, 0.95, 1.03, 0.96, 1], ease: ['soft', 'out', 'in', 'soft'] },
          shadow: { at: [0, 240, 420, 580], s: [1, 1, 0.9, 1] },
          head: { at: [0, 240, 440, 620, 1180, 1300, 1480, 1700, 1900, 2100, 2300, 2500], rot: [0, 3, -5, -3, -3, 6, 5, 2, 5, 2, 0, 0], ty: [0, 4, -4, -2, -2, 0, 0, 0, 0, 0, 0, 0] },
          crown: { at: [0, 240, 460, 620, 720, 820], ty: [0, 1, -11, 0, -2, 0], rot: [0, 0, -6, 0, 0, 0], ease: ['soft', 'out', 'in', 'soft', 'soft'] },
          beads: { at: [0, 420, 560, 720, 880, 1040, 1180], rot: [0, 0, 18, -14, 10, -5, 0] },
          lily: { at: [0, 420, 560, 700, 840], s: [1, 1, 1.5, 0.95, 1] },
        },
        front: (
          <>
            {stage === 1 ? null : (
              <Bit ox={spot[0] - 6} oy={spot[1] - 4} t={{ at: [0, 479, 480, 640, 860], s: [0, 0, 0.2, 1.3, 0], rot: [0, 0, 0, 40, 80], ease: ['hold', 'hold', 'out', 'in'] }}>
                <Path d={sparkle(spot[0] - 6, spot[1] - 4, stage === 3 ? 13 : 10)} fill="#EAF6FF" />
              </Bit>
            )}
            {note(spot[0] - 20, spot[1] - 8, 1460, BLUE, -7, 0.9)}
            {love(spot[0] + 8, spot[1] - 18, 1620, 0.9, '#F2A9A0', 5)}
            {stage === 3 ? (
              // the lights of the fen come to see
              <Bit t={{ at: [0, 620, 900, 1400, 1900, 2400, 2760], o: [0, 0, 1, 1, 1, 1, 0], ty: [16, 16, 0, -4, 0, -4, -14], ease: ['hold', 'out', 'soft', 'soft', 'soft', 'soft'] }}>
                <Path d={dots([14, 26, 6], [168, 46, 6], [88, 8, 5])} fill="#4FA6F2" opacity={0.28} />
                <Path d={dots([14, 26, 2.6], [168, 46, 2.6], [88, 8, 2.2])} fill="#DFF1FF" />
              </Bit>
            ) : null}
          </>
        ),
      };
    },
  },
};
