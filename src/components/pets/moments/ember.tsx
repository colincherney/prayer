'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { INK, dots, heart } from '../lyingParts';
import { Bit, swings, zzz } from './kit';
import type { PalMoments, Track } from './types';

// Ember the candle, lying on its side. Small, warm, and surprised by its own fire. Its drawing is EmberLying in
// LyingPets.tsx: body (with face, eyes and mouth in it), flame, glow, and rays once it is the vigil flame. The flame stands at (44, 71).

const FLAME = '#F2A93B';
const INNER = '#FFE08A';
const SMOKE = '#C9CED6';
/** At night the flame burns low (flameDim in Fx.tsx), so there every track of it starts and ends low. */
const LOW = { sx: 0.7, sy: 0.6, o: 0.75 };

/** The flame's own track: `tall` and `wide` are against how it usually stands. */
function flame(night: boolean, at: number[], tall: number[], wide: number[], rot?: number[], o?: number[]): Track {
  const [x, y, seen] = night ? [LOW.sx, LOW.sy, LOW.o] : [1, 1, 1];
  const last = at.length - 1;
  /** Back to how it stood by the last stop; in between it burns as by day. */
  const ends = (v: number[], k: number) => v.map((n, i) => (i === 0 || i === last ? n * k : n));
  return { at, sy: ends(tall, y), sx: ends(wide, x), o: ends(o ?? at.map(() => 1), seen), ...(rot ? { rot } : null) };
}

const tip = (stage: number) => (stage === 1 ? 47 : 36);

/** Sparks thrown from the tip of the flame: up, over and down. */
const spark = (stage: number, at: number, tx: number, up: number, r = 2.2) => (
  <Bit key={`${at}${tx}`} t={{ at: [0, at, at + 260, at + 620, at + 760], o: [0, 1, 1, 1, 0], ty: [0, 0, -up, 8, 20], ease: ['hold', 'out', 'in', 'in'] }}>
    <Bit t={{ at: [0, at, at + 760], tx: [0, 0, tx], ease: 'line' }}>
      <Circle cx={44} cy={tip(stage)} r={r} fill={INNER} />
    </Bit>
  </Bit>
);

export const EMBER: PalMoments = {
  habit: {
    says: 'Has the hiccups, and every one is a spark',
    ms: 3100,
    frames: [360, 1700, 2260],
    scene: ({ stage, night }) => ({
      looks: [[0, 'rest'], [280, 'wide'], [560, 'open'], [860, 'wide'], [1120, 'right'], [1380, 'tight'], [2120, 'wide'], [2600, 'glad'], [2980, 'rest']],
      parts: {
        flame: flame(night,
          [0, 220, 290, 400, 540, 780, 860, 970, 1120, 1400, 2040, 2130, 2260, 2420, 2600, 2980],
          [1, 0.86, 1.34, 0.9, 1, 0.84, 1.36, 0.9, 1, 0.82, 0.66, 1.75, 0.8, 1.12, 1, 1],
          [1, 1.08, 0.88, 1.06, 1, 1.1, 0.86, 1.06, 1, 1.12, 1.26, 0.8, 1.1, 0.96, 1, 1]),
        glow: { at: [0, 220, 290, 480, 780, 860, 1060, 1400, 2040, 2130, 2400, 2700], s: [1, 0.95, 1.2, 1, 0.95, 1.2, 1, 0.9, 0.84, 1.5, 1.1, 1] },
        all: {
          at: [0, 220, 290, 380, 480, 780, 860, 950, 1050, 1400, 2040, 2130, 2260, 2380, 2500],
          ty: [0, 0, -4, 0, 0, 0, -4.5, 0, 0, 0, 0, -11, 0, -2, 0],
          sy: [1, 0.97, 1.05, 0.97, 1, 0.97, 1.05, 0.97, 1, 1.01, 1.03, 1.06, 0.94, 1.02, 1],
          ease: ['soft', 'out', 'in', 'soft', 'soft', 'out', 'in', 'soft', 'soft', 'soft', 'out', 'in', 'out', 'in'],
        },
        shadow: { at: [0, 2040, 2130, 2260], s: [1, 1, 0.9, 1] },
        mouth: { at: [0, 280, 420, 860, 1000, 1380, 2120, 2600], o: [1, 0, 1, 0, 1, 0, 0, 1], ease: 'hold' },
      },
      onHead: (
        <>
          {/* "hic" is a small round mouth; holding its breath, a shut one between full cheeks */}
          <Bit ox={91} oy={85} t={{ at: [0, 279, 280, 420, 860, 1000, 2120, 2600], o: [0, 0, 1, 0, 1, 0, 1, 0], ease: 'hold' }}>
            <Ellipse cx={91} cy={85.4} rx={2.6} ry={3} fill={INK} />
          </Bit>
          <Bit ox={91} oy={84} t={{ at: [0, 1379, 1380, 1560, 1700, 1840, 2040, 2120, 2121], o: [0, 0, 1, 1, 1, 1, 1, 1, 0], s: [0.7, 0.7, 0.8, 1.1, 1.04, 1.16, 1.24, 1.24, 1] }}>
            <Path d={dots([77, 84, 5.4], [105, 84, 5.4])} fill="#E8998A" opacity={0.8} />
            <Path d="M88 85 H94" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
          </Bit>
        </>
      ),
      front: (
        <>
          {spark(stage, 290, -16, 16)}
          {spark(stage, 860, 14, 18)}
          {spark(stage, 2130, -26, 22, 2.6)}
          {spark(stage, 2150, 6, 30, 2.2)}
          {spark(stage, 2140, 26, 20, 2.6)}
        </>
      ),
    }),
  },

  sleep: {
    says: 'Turns itself down until even its smoke says z',
    ms: 3200,
    frames: [600, 1750, 2900],
    scene: ({ stage, night }) => ({
      looks: [[0, 'rest'], [140, 'half'], [1000, 'shut'], [2720, 'wide'], [3060, 'rest']],
      parts: {
        flame: flame(night,
          [0, 300, 700, 1100, 1500, 1900, 2300, 2620, 2760, 2900, 3160],
          [1, 0.9, 0.62, 0.42, 0.46, 0.4, 0.44, 0.38, 1.3, 0.92, 1],
          [1, 1, 0.84, 0.66, 0.68, 0.62, 0.66, 0.6, 0.92, 1.05, 1], undefined,
          [1, 1, 0.95, 0.85, 0.85, 0.85, 0.85, 0.85, 1, 1, 1]),
        glow: { at: [0, 300, 1100, 2620, 2780, 3100], o: [1, 1, 0.35, 0.3, 1, 1], s: [1, 1, 0.66, 0.62, 1.15, 1] },
        rays: { at: [0, 300, 1100, 2620, 2780, 3100], o: [1, 1, 0.15, 0.1, 1, 1], s: [1, 1, 0.7, 0.66, 1.12, 1] },
        body: { at: [0, 900, 1400, 1900, 2400, 2700, 2780, 2920], sy: [1, 1, 1.05, 1, 1.05, 1, 1.05, 1], sx: [1, 1, 1.012, 1, 1.012, 1, 1, 1] },
        face: { at: [0, 300, 1000, 1100, 2660, 2760, 2940], ty: [0, 1, 2.5, 2, 2, -2, 0] },
      },
      front: <>{zzz(47, tip(stage) + 12, 1050, 2850, { many: 3, ink: SMOKE })}</>,
    }),
  },

  play: {
    says: 'Makes a shadow bird on the wall, and it flies away',
    ms: 3200,
    frames: [700, 1500, 2560],
    scene: ({ night }) => {
      const beat = swings(520, 190, 12, -34, 24);
      return {
        looks: [[0, 'rest'], [240, 'right'], [520, 'up'], [1000, 'glad'], [1560, 'up'], [2260, 'wide'], [2860, 'glad'], [3060, 'rest']],
        parts: {
          // it makes the bird with its own flame, leaning this way and that
          flame: flame(night, [0, 260, 500, 700, 890, 1080, 1270, 1460, 1650, 1840, 2100, 2300, 2700, 3080], [1, 0.9, 1.3, 1.2, 1.3, 1.2, 1.3, 1.2, 1.3, 1.2, 1.24, 1.05, 1, 1], [1, 1.1, 1.06, 1.14, 1.06, 1.14, 1.06, 1.14, 1.06, 1.14, 1.06, 1, 1, 1], [0, 0, 7, 15, 3, 15, 3, 15, 3, 15, 4, 0, 0, 0]),
          glow: { at: [0, 400, 600, 2300, 2700], s: [1, 1, 1.18, 1.18, 1] },
          face: { at: [0, 300, 560, 2240, 2360, 2560, 2900], ty: [0, 0, -1.5, -1.5, -3.5, -1, 0], rot: [0, 0, -3, -3, -5, 0, 0] },
        },
        behind: (
          <>
            {/* the light on the wall */}
            <Bit ox={116} oy={8} t={{ at: [0, 300, 620, 2500, 2960], o: [0, 0, 1, 1, 0], s: [0.5, 0.5, 1, 1, 0.9], ease: ['hold', 'back', 'line', 'soft'] }}>
              <Circle cx={116} cy={8} r={43} fill="#F2C462" opacity={0.16} />
              <Circle cx={116} cy={8} r={36} fill="#F7DFA0" opacity={0.3} />
              <Circle cx={116} cy={8} r={28} fill="#FFF1C4" opacity={0.3} />
            </Bit>
            <Bit t={{ at: [0, 480, 640, 1900, 2120, 2500, 2860, 2861], o: [0, 0, 1, 1, 1, 1, 0, 0], tx: [0, 0, 0, 0, -4, 28, 58, 58], ty: [5, 5, 0, 0, 6, -18, -44, -44], ease: ['hold', 'soft', 'line', 'soft', 'in', 'line', 'line'] }}>
              <Bit t={{ at: [0, 640, 900, 1160, 1420, 1680, 1900], ty: [0, 0, -4, 1, -4, 1, 0] }}>
                <G fill="#231A12" opacity={0.78}>
                  <Path d="M98 12 Q104 4 116 6 Q128 6 133 2 L137 4.4 L132.6 7 Q126 18 112 17 L95 21 L99 16 Z" />
                  <Bit ox={112} oy={9} t={{ at: beat.at, rot: beat.v }}>
                    <Path d="M110 11 Q94 -2 84 -18 Q104 -14 120 7 Z" />
                  </Bit>
                  <Bit ox={116} oy={9} t={{ at: beat.at, rot: beat.v.map(v => -v) }}>
                    <Path d="M113 9 Q122 -8 138 -18 Q134 -2 120 11 Z" />
                  </Bit>
                </G>
              </Bit>
            </Bit>
          </>
        ),
      };
    },
  },

  joy: {
    says: 'Its flame turns into a heart, and the heart beats',
    ms: 2600,
    frames: [420, 900, 1560],
    scene: ({ stage, night }) => {
      const y = stage === 1 ? 54 : 47;
      const size = stage === 1 ? 2.1 : stage === 2 ? 2.7 : 3;
      return {
        looks: [[0, 'rest'], [180, 'up'], [620, 'glad'], [2420, 'rest']],
        parts: {
          flame: flame(night, [0, 220, 460, 620, 680, 2160, 2260, 2420, 2560], [1, 0.72, 1.25, 1.1, 0.5, 0.5, 1.12, 0.96, 1], [1, 1.16, 1, 1.5, 1.4, 1.2, 0.94, 1.03, 1], undefined, [1, 1, 1, 1, 0, 0, 1, 1, 1]),
          glow: { at: [0, 220, 700, 900, 1060, 1260, 1420, 1620, 2160, 2500], s: [1, 0.9, 1.25, 1.1, 1.36, 1.14, 1.36, 1.14, 1.1, 1] },
          rays: { at: [0, 220, 700, 900, 1060, 1260, 1420, 1620, 2160, 2500], s: [1, 0.9, 1.1, 1, 1.18, 1.02, 1.18, 1.02, 1.02, 1] },
          all: { at: [0, 220, 480, 700, 860, 1060, 1240, 1420, 1600], ty: [0, 0, -5, 0, 0, -2.5, 0, -2.5, 0], sy: [1, 0.95, 1.03, 0.97, 1, 1.02, 1, 1.02, 1], ease: ['soft', 'out', 'in', 'soft', 'out', 'in', 'out', 'in'] },
          mouth: { at: [0, 600, 720, 2200, 2400], s: [1, 1, 1.25, 1.25, 1] },
        },
        front: (
          <>
            <Bit ox={44} oy={y + 12} t={{ at: [0, 560, 561, 800, 940, 1060, 1180, 1420, 1540, 1700, 2080, 2220], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], s: [0.35, 0.35, 0.35, 1.14, 1, 1.2, 1, 1.2, 1, 1.03, 1, 0.4], rot: [0, 0, 0, -5, 0, 4, 0, -4, 0, 0, 0, 0] }}>
              <Path d={heart(44, y, size)} fill={FLAME} />
              <Path d={heart(44, y + size * 1.1, size * 0.58)} fill={INNER} />
              {stage === 3 ? <Path d={heart(44, y + size * 1.9, size * 0.28)} fill="#FFFFFF" /> : null}
            </Bit>
            {[[-18, 1060], [18, 1060], [-12, 1420], [13, 1420]].map(([dx, at]) => (
              <Bit key={`${dx}${at}`} ox={44 + dx} oy={y - 8} t={{ at: [0, at, at + 120, at + 620], o: [0, 1, 1, 0], ty: [0, 0, -5, -26], tx: [0, 0, dx * 0.2, dx * 0.7], s: [0.5, 0.5, 1, 0.8], ease: ['hold', 'out', 'out'] }}>
                <Path d={heart(44 + dx, y - 8, 0.62)} fill={INNER} />
              </Bit>
            ))}
          </>
        ),
      };
    },
  },
};
