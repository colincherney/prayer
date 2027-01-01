'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';

import { dots } from '../lyingParts';
import { Bit, swings, zzz } from './kit';
import type { PalMoments } from './types';

// Selah the sea dragon. Patient, proud of small skills, and made mostly of water. Her drawing is DragonLying in
// LyingPets.tsx: tail, body, head, eyes, mouth, pawL and pawR; the Guardian (stage 3) looks to the left and has a jaw
// instead of a mouth.

const SMOKE = '#E6F0F2';
const WATER = '#A9E6F2';
const DEEP = '#0E5E61';

/** Her rings get rounder with the years: a dented one, a fair one, and then two that could not be better. */
const RINGS = {
  1: 'M1 -8 C7 -10 13 -3 9 3 C8 9 2 5 -3 9 C-10 8 -11 1 -7 -3 C-7 -8 -3 -5 1 -8 Z',
  2: 'M0 -8 C6 -8.6 11 -4 10 1 C9.6 6.6 4 8.4 0 8 C-6 8 -10.4 4 -10 -1 C-9 -6 -4 -8.4 0 -8 Z',
  3: 'M0 -8.4 A10.6 8.4 0 1 1 0 8.4 A10.6 8.4 0 1 1 0 -8.4 Z',
} as const;

/** A bubble of water round (x, y). */
const bubble = (x: number, y: number, r: number) => (
  <>
    <Circle cx={x} cy={y} r={r} fill="#BFEFF2" opacity={0.3} />
    <Circle cx={x} cy={y} r={r} fill="none" stroke="#E2FAFA" strokeWidth={1.5} />
    <Path d={`M${x - r * 0.55} ${y - r * 0.2} Q${x - r * 0.45} ${y - r * 0.62} ${x} ${y - r * 0.66}`} stroke="#FFFFFF" strokeWidth={1.6} fill="none" strokeLinecap="round" />
  </>
);
/** And what is left of it. */
const pop = (x: number, y: number, at: number, r = 10) => (
  <Bit key={`pop${at}`} ox={x} oy={y} t={{ at: [0, at, at + 40, at + 380], o: [0, 1, 1, 0], s: [0.5, 0.5, 0.7, 1.5], ease: ['hold', 'line', 'out'] }}>
    <Path d={[0, 60, 120, 180, 240, 300].map(a => { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `M${(x + c * r * 0.75).toFixed(1)} ${(y + s * r * 0.75).toFixed(1)}L${(x + c * r).toFixed(1)} ${(y + s * r).toFixed(1)}`; }).join('')} stroke="#E2FAFA" strokeWidth={2.2} strokeLinecap="round" />
  </Bit>
);

/** The round mouth she blows with (the young ones; the Guardian opens her jaw). */
const blow = (at: number, until: number) => (
  <Bit ox={48} oy={77} t={{ at: [0, at - 1, at, at + 160, until - 120, until], o: [0, 0, 1, 1, 1, 0], s: [0.3, 0.3, 0.4, 1.1, 1, 0.4] }}>
    <Ellipse cx={48} cy={77.4} rx={3.6} ry={3.8} fill={DEEP} />
  </Bit>
);

export const DRAGON: PalMoments = {
  habit: {
    says: 'Puffs one smoke ring, and gets better at it every year',
    ms: 3100,
    frames: [520, 1350, 2200],
    scene: ({ stage }) => {
      const grown = stage === 3;
      // where the ring leaves, and how it climbs
      const [x, y] = grown ? [8, 82] : [42, 76];
      const tx = grown ? [0, 0, -4, 2, 14, 18] : [0, 0, -24, -34, -28, -24];
      const ty = grown ? [0, 0, -18, -58, -92, -108] : [0, 0, -12, -46, -82, -98];
      const ring = (d: string, late: number, size: number) => (
        <Bit key={late} t={{ at: [0, 820 + late, 1150 + late, 1650 + late, 2300 + late * 0.6, 2700 + late * 0.4], tx, ty, o: [0, 1, 1, 1, 0.9, 0], ease: ['hold', 'out', 'line', 'line', 'line'] }}>
          <Bit ox={x} oy={y} t={{ at: [0, 820 + late, 1150 + late, 1650 + late, 2700], s: [0.3, 0.3, 0.95 * size, 1.35 * size, 1.8 * size], ease: ['hold', 'out', 'line', 'line'] }}>
            <Bit ox={x} oy={y} t={stage === 1
              ? { at: [0, 1000, 1180, 1360, 1540, 1720, 1900, 2080, 2260, 2600], sx: [1, 0.8, 1.2, 0.84, 1.16, 0.86, 1.14, 0.9, 1.1, 1.2], sy: [1, 1.2, 0.84, 1.16, 0.86, 1.14, 0.88, 1.1, 0.9, 0.8] }
              : stage === 2 ? { at: [0, 1000, 1400, 1800, 2200, 2600], sx: [1, 0.94, 1.06, 0.95, 1.05, 1], sy: [1, 1.06, 0.94, 1.05, 0.95, 1] } : { at: [0, 2700], rot: [0, 8] }}>
              <Path d={d} fill="none" stroke={SMOKE} strokeWidth={4.2} strokeLinejoin="round" transform={`translate(${x} ${y})`} />
            </Bit>
          </Bit>
        </Bit>
      );
      return {
        looks: [[0, 'rest'], [180, 'shut'], [760, 'tight'], [1120, 'open'], [1260, 'left'], [1700, 'up'], [2240, 'glad'], [2940, 'rest']],
        parts: {
          // in goes the air, out goes the ring
          head: { at: [0, 200, 640, 780, 860, 1040, 1300, 2200, 2400, 2700, 2900], ty: [0, 1, -4, -5, 3, 1, 0, -2, -3, -1, 0], rot: [0, 0, 5, 6, -5, -3, -3, 3, 3, 1, 0], s: [1, 1, 1.05, 1.06, 0.98, 1, 1, 1, 1, 1, 1] },
          body: { at: [0, 640, 780, 900, 1200], sy: [1, 1.05, 1.06, 0.98, 1], ty: [0, -1, -1, 0, 0] },
          mouth: { at: [0, 760, 1280], o: [1, 0, 1], ease: 'hold' },
          jaw: { at: [0, 700, 800, 1200, 1380, 2000, 2200], rot: [0, 0, -15, -12, 0, 0, 0] },
          tail: { at: [0, 640, 860, 1060, 1300], rot: [0, -10, 12, -4, 0] },
        },
        onHead: grown ? null : blow(780, 1280),
        front: (
          <>
            {stage === 1 ? <Bit ox={34} oy={74} t={{ at: [0, 800, 900, 1300], o: [0, 0.9, 0.9, 0], s: [0.4, 0.4, 0.8, 1.5], tx: [0, 0, -6, -16], ease: ['hold', 'out', 'out'] }}><Path d={dots([32, 74, 3.4], [37, 72, 2.4], [28, 76, 2])} fill={SMOKE} /></Bit> : null}
            {ring(RINGS[stage], 0, grown ? 1.1 : 1)}
            {grown ? ring(RINGS[3], 300, 0.55) : null}
          </>
        ),
      };
    },
  },

  sleep: {
    says: 'Blows a bubble with her nose. When it bursts, it is morning',
    ms: 3200,
    frames: [980, 2120, 2560],
    scene: ({ stage }) => {
      const [x, y, r] = stage === 3 ? [8, 73, 9] : [55, 70, 10];
      const [cx, cy] = stage === 3 ? [x - 6, y - 7] : [x + 7, y - 6];
      return {
        looks: [[0, 'rest'], [120, 'half'], [460, 'shut'], [2420, 'wide'], [2720, stage === 3 ? 'left' : 'nose'], [2920, 'half'], [3080, 'rest']],
        parts: {
          head: { at: [0, 460, 800, 1120, 1460, 1800, 2160, 2400, 2440, 2580, 2760], ty: [0, 4, 2, 4, 2, 4, 1.5, 2, -7, 0, 0], rot: [0, 3, 2, 3, 2, 3, 1, 1, -4, 0, 0] },
          body: { at: [0, 460, 800, 1120, 1460, 1800, 2160, 2440, 2600], sy: [1, 1, 1.05, 1, 1.06, 1, 1.08, 1, 1], ty: [0, 0, -1.5, 0, -1.5, 0, -2, 0, 0] },
          tail: { at: [0, 2420, 2500, 2640, 2800], rot: [0, 0, -18, 8, 0] },
        },
        onHead: (
          <>
            <Bit ox={x} oy={y} t={{ at: [0, 560, 561, 800, 1120, 1460, 1800, 2160, 2400, 2420, 2421], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0], s: [0.1, 0.1, 0.1, 0.55, 0.3, 0.9, 0.5, 1.3, 1.42, 1.5, 1.5] }}>
              {bubble(cx, cy, r)}
            </Bit>
            {pop(cx + (cx - x) * 0.5, cy + (cy - y) * 0.5, 2420, 15)}
          </>
        ),
        front: <>{zzz(stage === 3 ? 44 : 74, stage === 3 ? 20 : 30, 760, 2420, { many: 3 })}</>,
      };
    },
  },

  play: {
    says: 'Plays catch with herself, nose to tail, until a spike gets the bubble',
    ms: 3200,
    frames: [780, 1400, 2500],
    scene: ({ stage }) => {
      const grown = stage === 3;
      const head = grown ? [26, 20] : [44, 13];
      const tail = grown ? [166, 54] : [168, 36];
      const spike = grown ? [83, 16] : [90, 34];
      const tx = [0, 0, 0, tail[0] - head[0], 0, spike[0] - head[0], spike[0] - head[0]];
      return {
        looks: [[0, 'rest'], [160, 'up'], [860, 'right'], [1560, 'up'], [2080, 'right'], [2440, 'wide'], [2760, 'glad'], [3060, 'rest']],
        parts: {
          head: { at: [0, 220, 560, 700, 780, 940, 1300, 1900, 1990, 2070, 2240, 2440, 2560, 2760], ty: [0, 2, 1, 5, -6, 0, 0, 4, 5, -6, 0, 0, 0, 0], rot: [0, 0, 0, 0, 2, 4, 4, 0, 0, 2, 4, 5, 3, 0] },
          tail: { at: [0, 1200, 1340, 1430, 1600, 1760, 1940], rot: [0, 0, 16, -30, 6, -3, 0] },
          body: { at: [0, 700, 780, 940, 1340, 1430, 1600, 1990, 2070, 2240], sy: [1, 0.97, 1.05, 1, 1, 1.04, 1, 0.97, 1.05, 1] },
          mouth: { at: [0, 180, 640], o: [1, 0, 1], ease: 'hold' },
          jaw: { at: [0, 180, 300, 560, 680], rot: [0, 0, -10, -8, 0] },
        },
        onHead: grown ? null : blow(200, 640),
        front: (
          <>
            <Bit t={{ at: [0, 220, 760, 1400, 2040, 2440, 2441], tx: [grown ? -16 : 0, grown ? -16 : 0, ...tx.slice(2, 6), tx[6]], o: [0, 1, 1, 1, 1, 1, 0], ease: ['hold', 'soft', 'line', 'line', 'line', 'hold'] }}>
              <Bit t={{ at: [0, 220, 620, 760, 1080, 1400, 1720, 2040, 2230, 2440], ty: [0, grown ? 56 : 52, 0, 0, -44, tail[1] - head[1], -44, 0, -34, spike[1] - head[1]], ease: ['hold', 'soft', 'line', 'out', 'in', 'out', 'in', 'out', 'in'] }}>
                <Bit ox={head[0]} oy={head[1]} t={{ at: [0, 220, 620, 760, 860, 1080, 1400, 1480, 1720, 2040, 2120, 2440], sx: [0.1, 0.1, 1, 1.16, 0.9, 1, 0.9, 1.1, 1, 1.16, 0.9, 1], sy: [0.1, 0.1, 1, 0.84, 1.1, 1, 1.1, 0.92, 1, 0.84, 1.1, 1] }}>
                  {bubble(head[0], head[1], 10)}
                </Bit>
              </Bit>
            </Bit>
            {pop(spike[0], spike[1], 2440, 13)}
          </>
        ),
      };
    },
  },

  joy: {
    says: 'Blows a fountain, with a rainbow in it',
    ms: 2900,
    frames: [330, 1000, 1700],
    scene: ({ stage }) => {
      const [x, y] = stage === 3 ? [30, 32] : [48, 26];
      const sway = swings(480, 170, 8, 1.06, 0.94, 1);
      const [mx, r] = stage === 3 ? [100, 62] : [106, 56];
      // (its feet are behind her)
      const arc = (k: number) => `M${mx - k} 68 A${k} ${k * 1.12} 0 0 1 ${mx + k} 68`;
      return {
        looks: [[0, 'rest'], [140, 'tight'], [480, 'glad'], [2700, 'rest']],
        parts: {
          head: { at: [0, 260, 420, 520, 700, 1000, 1300, 1600, 1900, 2150, 2400], ty: [0, 6, 7, -5, -2, -3, -1, -3, -1, 0, 0], rot: [0, 0, 0, 0, -3, 3, -3, 3, -2, 0, 0], sy: [1, 0.93, 0.92, 1.05, 1, 1, 1, 1, 1, 1, 1] },
          body: { at: [0, 260, 420, 560, 760, 960, 1160, 1360, 1560, 1760, 2000], sy: [1, 0.96, 0.95, 1.08, 0.98, 1.06, 0.98, 1.06, 0.98, 1.03, 1], ty: [0, 1, 1, -3, 0, -3, 0, -3, 0, -1, 0] },
          tail: { at: [0, 420, 600, 800, 1000, 1200, 1400, 1600, 1800, 2050], rot: [0, 8, -20, 12, -20, 12, -18, 10, -6, 0] },
          jaw: { at: [0, 440, 560, 1900, 2100], rot: [0, 0, -12, -12, 0] },
          pawL: { at: [0, 420, 520, 640], ty: [0, 0, -4, 0] },
          pawR: { at: [0, 480, 580, 700], ty: [0, 0, -4, 0] },
        },
        behind: (
          <Bit ox={mx} oy={68} t={{ at: [0, 760, 1180, 2000, 2640], o: [0, 0, 1, 1, 0], s: [0.8, 0.8, 1, 1, 1.02], ease: ['hold', 'out', 'line', 'soft'] }}>
            <Path d={arc(r)} stroke="#F2A9A0" strokeWidth={5.4} fill="none" />
            <Path d={arc(r - 5)} stroke="#F7DFA0" strokeWidth={5.4} fill="none" />
            <Path d={arc(r - 10)} stroke="#A9D8B8" strokeWidth={5.4} fill="none" />
            <Path d={arc(r - 15)} stroke="#A3BCEA" strokeWidth={5.4} fill="none" />
          </Bit>
        ),
        front: (
          <>
            {/* the water stands up from the top of her head, leans out to both sides, and falls in drops */}
            <Bit ox={x} oy={y} t={{ at: [0, 440, 441, 620, 1800, 2060, 2061], o: [0, 0, 1, 1, 1, 1, 0], s: [0.1, 0.1, 0.1, 1, 1, 0.1, 0.1], ease: ['hold', 'hold', 'back', 'line', 'in', 'hold'] }}>
              <Bit ox={x} oy={y} t={{ at: sway.at, sy: sway.v }}>
                <Path d={`M${x} ${y} C${x - 2} ${y - 26} ${x - 16} ${y - 36} ${x - 25} ${y - 18} M${x} ${y} C${x + 2} ${y - 26} ${x + 16} ${y - 36} ${x + 25} ${y - 18} M${x} ${y} V${y - 27}`} stroke={WATER} strokeWidth={4.4} fill="none" strokeLinecap="round" />
                <Path d={`M${x - 3} ${y - 14} C${x - 6} ${y - 25} ${x - 13} ${y - 29} ${x - 19} ${y - 23} M${x + 4} ${y - 14} C${x + 7} ${y - 25} ${x + 14} ${y - 29} ${x + 20} ${y - 23}`} stroke="#F2FDFF" strokeWidth={1.6} fill="none" strokeLinecap="round" />
              </Bit>
            </Bit>
            {[0, 1, 2].map(i => {
              const at = 660 + i * 380;
              return (
                <Bit key={i} t={{ at: [0, at, at + 60, at + 420, at + 520], o: [0, 0, 1, 1, 0], ty: [0, 0, 0, 44, 58], ease: ['hold', 'line', 'in', 'line'] }}>
                  <Path d={dots([x - 27, y - 14, 2.4], [x + 27, y - 12 - i, 2.2], [x - 20 + i * 4, y - 24, 1.7], [x + 18 - i * 3, y - 25, 1.8])} fill={WATER} />
                </Bit>
              );
            })}
          </>
        ),
      };
    },
  },
};
