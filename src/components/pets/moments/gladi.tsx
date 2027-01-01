'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Path } from 'react-native-svg';

import { dots, sparkle } from '../lyingParts';
import { Bit, love, swings, zzz } from './kit';
import type { Cast, PalMoments, Track } from './types';

// Shard, a splinter of light on a tiny sword, who becomes Gladi and then Gladius, the sword of the Spirit. Very small,
// very brave, and it takes its work most seriously. Its drawing is GladiLying in lyingEvent.tsx: farWing, blade, body (the
// near wing, which breathes) with the wing in it, head, plume, eyes, mouth, brows, halo, stars. It lies tipped over on its
// side: the head on the left, the point on the right.

const LIGHT = '#F2FDFF';
const FROST = '#C8F6FF';
const RIM = '#D9B457';
/** Candlelight, thrown back by the blade. */
const WARM = '#FFE08A';

type Stage = Cast['stage'];
const TIP = { 1: 138, 2: 158, 3: 171 } as const;
const WIDE = { 1: 7, 2: 11, 3: 13 } as const;
/** A place on the blade: 0 at the guard, 1 at the point. */
const on = (stage: Stage, k: number): [number, number] => [72 + (TIP[stage] - 72) * k, 67 + 28 * k];
/** How far the blade leans from level, in degrees. */
const LEAN = { 1: 23, 2: 18, 3: 15.8 } as const;

/** Short lines round a point: something rings, or shines. */
const rays = (x: number, y: number, angles: number[], from: number, to: number) => angles.map(a => {
  const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
  return `M${(x + c * from).toFixed(1)} ${(y + s * from).toFixed(1)}L${(x + c * to).toFixed(1)} ${(y + s * to).toFixed(1)}`;
}).join('');

/** The scabbard: a quilted bag as long as the blade, with a soft edge turned down at the top and a gold cap at its foot. */
function bag(stage: Stage) {
  const tip = TIP[stage];
  const w = WIDE[stage];
  const top = (x: number) => 66 - w + ((x - 74) * (29 + w)) / (tip - 74) - 4.6;
  const low = (x: number) => 68 + w + ((x - 70) * (27 - w)) / (tip - 70) + 4.6;
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const at = (k: number) => 82 + (tip - 82) * k;
  const shape = `M${p(81, top(81))}L${p(tip - 2, 91)}Q${p(tip + 7, 95.6)} ${p(tip - 2, 99)}L${p(78, low(78))}Q${p(74, 76)} ${p(81, top(81))}Z`;
  const seams = [0.3, 0.52, 0.72].map(k => `M${p(at(k) + 4, top(at(k) + 4) + 3)}Q${p(at(k) - 1, (top(at(k)) + low(at(k))) / 2)} ${p(at(k) + 2, low(at(k) + 2) - 3)}`).join('');
  return (
    <>
      <Path d={shape} fill="#3B558F" />
      <Path d={`M${p(79, 78)}L${p(tip, 96)}L${p(tip - 2, 99)}L${p(78, low(78))}Q${p(76.5, 84)} ${p(79, 78)}Z`} fill="#2F4678" />
      <Path d={seams} stroke="#7F9BD1" strokeWidth={1.7} fill="none" strokeLinecap="round" strokeDasharray="3.2 3" />
      <Path d={`M${p(at(0.86), top(at(0.86)) + 0.6)}L${p(tip - 2, 91)}Q${p(tip + 7, 95.6)} ${p(tip - 2, 99)}L${p(at(0.86), low(at(0.86)) - 0.6)}Z`} fill={RIM} />
      <Path d={`M${p(81, top(81))}L${p(90, top(90))}Q${p(83, 78)} ${p(87, low(87))}L${p(78, low(78))}Q${p(74, 76)} ${p(81, top(81))}Z`} fill="#F2E9D8" />
    </>
  );
}

export const GLADI: PalMoments = {
  habit: {
    says: 'Polishes its blade with one wing until it goes ting',
    ms: 2900,
    frames: [900, 1900, 2460],
    scene: ({ stage }) => {
      const [x, y] = on(stage, stage === 3 ? 0.94 : 0.98);
      const [gx, gy] = on(stage, 0.16);
      const [ex, ey] = on(stage, 0.95);
      // down over the blade, and to and fro along it
      const over = stage === 1 ? 40 : 17;
      const rub = Array.from({ length: 10 }, (_, i) => 470 + i * 104);
      const size = stage === 1 ? 9 : stage === 2 ? 14 : 17;
      return {
        // (Gladius cannot look at it, so bright is it)
        looks: [[0, 'rest'], [180, 'right'], [680, 'tight'], [1460, 'right'], [1830, stage === 3 ? 'tight' : 'wide'], [2180, 'glad'], [2740, 'rest']],
        parts: {
          wing: {
            at: [0, 200, 380, ...rub, 1540, 1700, 1840],
            rot: [0, -6, over + 4, ...rub.map((_, i) => over + (i % 2 ? 7 : -6)), 0, -8, 0],
            tx: [0, 0, 2, ...rub.map((_, i) => (i % 2 ? 5 : -2)), 0, 0, 0],
            ty: [0, 0, 1, ...rub.map((_, i) => (i % 2 ? 1.6 : -0.6)), 0, 0, 0],
          },
          head: { at: [0, 300, 680, 900, 1100, 1300, 1480, 1700, 1840, 1940, 2160, 2500, 2740], rot: [0, 5, 4, 6, 4, 6, 4, 5, 5, -5, -3, -3, 0], ty: [0, 1, 2, 1.4, 2, 1.4, 2, 0, 0, -1, 0, 0, 0] },
          brows: { at: [0, 1830, 1940, 2160, 2640, 2760], ty: [0, 0, -3, -3.4, -3.4, 0], sy: [1, 1, 0.3, -0.7, -0.7, 1] },
          halo: { at: [0, 1820, 1940, 2080, 2200], ty: [0, 0, -7, 1, 0] },
          blade: { at: [0, 1820, 1880, 1940, 2000, 2060, 2120], rot: [0, 0, 1.4, -1.2, 0.9, -0.5, 0] },
          stars: { at: [0, 1840, 2000, 2300], s: [1, 1, 1.5, 1] },
        },
        front: (
          <>
            {/* the shine runs down to the point */}
            <Bit ox={gx} oy={gy} t={{ at: [0, 1559, 1560, 1600, 1810, 1811], o: [0, 0, 1, 1, 1, 0], tx: [0, 0, 0, 0, ex - gx, ex - gx], ty: [0, 0, 0, 0, ey - gy, ey - gy], s: [0.9, 0.9, 1, 1, 0.16, 0.16], ease: ['hold', 'hold', 'line', 'in', 'hold'] }}>
              <Path d={`M${gx - 2} ${gy - WIDE[stage] * 0.9}L${gx + 6} ${gy - WIDE[stage] * 0.7}L${gx + 3} ${gy + WIDE[stage] * 0.94}L${gx - 5} ${gy + WIDE[stage] * 0.94}Z`} fill="#FFFFFF" />
            </Bit>
            <Bit ox={x} oy={y} t={{ at: [0, 1799, 1800, 1930, 2060, 2320, 2520], s: [0, 0, 0.2, 1.25, 1, 0.9, 0], rot: [0, 0, 0, 24, 36, 60, 90], ease: ['hold', 'hold', 'back', 'soft', 'line', 'in'] }}>
              <Path d={sparkle(x, y, size)} fill={LIGHT} />
              <Path d={sparkle(x, y, size * 0.5)} fill="#FFFFFF" />
            </Bit>
            <Bit ox={x} oy={y} t={{ at: [0, 1819, 1820, 2280], o: [0, 0, 1, 0], s: [0.5, 0.5, 0.6, 1.3], ease: ['hold', 'hold', 'out'] }}>
              <Path d={rays(x, y, [-150, -120, -90, -60, -30], size + 2, size + 8)} stroke={FROST} strokeWidth={2.2} strokeLinecap="round" />
            </Bit>
          </>
        ),
      };
    },
  },

  sleep: {
    says: 'Goes to bed in its scabbard, like a sleeping bag',
    ms: 3200,
    frames: [760, 1320, 2100],
    scene: ({ stage }) => {
      const [tx, ty] = [TIP[stage], 95];
      const tugs = [620, 860, 1100];
      return {
        looks: [[0, 'rest'], [140, 'half'], [480, 'right'], [1180, 'glad'], [1440, 'half'], [1600, 'shut'], [2620, 'wide'], [2860, 'glad'], [3080, 'rest']],
        parts: {
          all: { at: [0, ...tugs.flatMap(t => [t - 90, t, t + 70]), 2620, 2740, 2860, 2960], ty: [0, ...tugs.flatMap(() => [0, -2.4, 0]), 0, -7, 0, 0], rot: [0, ...tugs.flatMap((_, i) => [0, i % 2 ? 1.6 : -1.6, 0]), 0, -1, 0, 0] },
          wing: { at: [0, 400, 600, 1160, 1400, 2620, 2740, 2860, 2980], rot: [0, 0, -16, -16, 3, 3, -20, 6, 0] },
          body: { at: [0, 1500, 1900, 2300, 2600, 2700], sy: [1, 1, 1.07, 1, 1, 1], sx: [1, 1, 1.02, 1, 1, 1] },
          head: { at: [0, 200, 480, ...tugs.flatMap(t => [t, t + 90]), 1400, 1640, 1920, 2240, 2560, 2660, 2860, 3000], rot: [0, 2, 4, ...tugs.flatMap(() => [-2, 3]), 2, 5, 4, 5.4, 4.6, -5, 0, 0], ty: [0, 1, 0, ...tugs.flatMap(() => [-1.4, 0]), 1, 3.6, 2.4, 3.8, 3, -3, 0, 0] },
          // the halo is hung up a little crooked for the night
          halo: { at: [0, 1440, 1700, 2580, 2680, 2820, 2920], rot: [0, 0, 13, 13, -6, 3, 0], ty: [0, 0, 3.6, 3.6, -8, 1, 0], tx: [0, 0, 3, 3, 0, 0, 0] },
          brows: { at: [0, 140, 300, 2660, 2900, 3060], ty: [0, 0, -2, -2, -3, 0], sy: [1, 1, 0.2, 0.2, -0.6, 1] },
          plume: { at: [0, 1440, 1700, 2600, 2700, 2860], rot: [0, 0, -12, -12, 10, 0] },
        },
        front: (
          <>
            {/* (its foot is the point of the sword, so that drawing it up is nothing but growing) */}
            <Bit ox={tx} oy={ty} t={{ at: [0, 480, 481, 540, ...tugs, 1180, 1500, 1900, 2300, 2620, 2780, 2781], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], s: [0.1, 0.1, 0.1, 0.24, 0.52, 0.78, 1.03, 1, 1, 1.025, 1, 1, 0.1, 0.1], ease: ['hold', 'hold', 'out', 'back', 'back', 'back', 'soft', 'line', 'soft', 'soft', 'line', 'in', 'hold'] }}>
              {bag(stage)}
            </Bit>
            {zzz(74, 30, 1640, 2760, { ink: FROST, many: 3 })}
          </>
        ),
      };
    },
  },

  play: {
    says: 'Hunts a spot of light, which comes off its own blade',
    ms: 3200,
    frames: [700, 1740, 2340],
    scene: ({ stage }) => {
      const [x, y] = on(stage, 0.4);
      const long = stage === 1 ? 84 : 98;
      const r = stage === 1 ? 9.4 : 11.6;
      // from the blade to the middle of its own face
      const back = (Math.atan2(48 - x, y - 66) * 180) / Math.PI;
      const near = Math.hypot(48 - x, 66 - y) / long;
      // crouch, wiggle, and jump: first this way, then that way, and then everything at once
      const wiggle = (from: number) => [0, 1, 2, 3, 4].map(i => from + i * 58);
      const hop: Track = {
        at: [0, 540, ...wiggle(600), 860, 970, 1100, 1300, ...wiggle(1340), 1600, 1720, 1850, 2020, 2140, 2260, 2340],
        tx: [0, 0, -1.4, 1.4, -1.4, 1.4, 0, 0, 7, 3, 3, 1.6, 4.4, 1.6, 4.4, 3, 3, -6, -4, -4, 2, 0, 0],
        ty: [0, 1, 1, 1, 1, 1, 1, 1, -11, 0, 0, 1, 1, 1, 1, 1, 1, -11, 0, 0, -14, 0, 0],
        rot: [0, 0, 0, 0, 0, 0, 0, 0, -6, 0, 0, 0, 0, 0, 0, 0, 0, 6, 0, 0, -9, 0, 0],
        ease: 'soft',
      };
      const from = (t: Track) => ({ at: t.at, tx: t.tx, ty: t.ty, ease: t.ease });
      return {
        looks: [[0, 'rest'], [260, 'up'], [880, 'right'], [1060, 'up'], [1620, 'left'], [1800, 'right'], [2180, 'tight'], [2480, 'nose'], [2720, 'glad'], [3060, 'rest']],
        parts: {
          all: hop,
          wing: { at: [0, 540, 660, 860, 960, 1120, 1380, 1600, 1720, 1880, 2020, 2140, 2280, 2420], rot: [0, 0, 5, 5, -18, 0, 5, 5, -18, 0, 5, -24, 4, 0] },
          blade: { at: [0, 860, 960, 1120, 1600, 1720, 1880, 2020, 2140, 2300, 2440], rot: [0, 0, -9, 0, 0, -9, 0, 0, -17, 2, 0] },
          head: { at: [0, 300, 560, 860, 960, 1120, 1380, 1600, 1720, 1880, 2020, 2160, 2260, 2480, 2640, 2860, 3040], rot: [0, -4, 2, 2, 5, -3, 2, 2, -5, 4, 3, -4, -7, 0, 3, 0, 0], ty: [0, 0, 3, 3, -2, 0, 3, 3, -2, 0, 3, -3, -1, 1, 0, 0, 0] },
          brows: { at: [0, 2160, 2260, 2460, 2700, 2940, 3060], ty: [0, 0, -3, -2, -3.4, -3.4, 0], sy: [1, 1, 0.5, 0.2, -0.7, -0.7, 1] },
          halo: { at: [0, 860, 980, 1100, 1600, 1720, 1860, 2020, 2160, 2300, 2420], ty: [0, 0, -5, 0, 0, -5, 0, 0, -8, 1, 0] },
          shadow: { at: [0, 860, 970, 1100, 1600, 1720, 1850, 2020, 2140, 2260], s: [1, 1, 0.88, 1, 1, 0.88, 1, 1, 0.84, 1] },
        },
        onHead: (
          // right in its own face
          <Bit ox={48} oy={66} t={{ at: [0, 2149, 2150, 2230, 2560, 2760], o: [0, 0, 0.3, 1, 1, 0], s: [0.5, 0.5, 0.5, 1, 1, 0.9], ease: ['hold', 'hold', 'out', 'line', 'line'] }}>
            <Circle cx={48} cy={66} r={23.6} fill={WARM} opacity={0.5} />
          </Bit>
        ),
        front: (
          <Bit t={from(hop)}>
            <Bit ox={x} oy={y} t={{
              at: [0, 180, 181, 300, 560, ...wiggle(600), 880, 1000, 1080, 1320, ...wiggle(1340), 1620, 1750, 1830, 2030, 2200, 2560, 2760],
              rot: [14, 14, 14, 14, 14, 11, 17, 11, 17, 14, 14, -32, -28, -28, -31, -25, -31, -25, -28, -28, 30, 26, 26, back, back, back],
              s: [0.6, 0.6, 0.6, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, near, near, near],
              o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
              ease: 'soft',
            }}>
              <Path d={`M${x} ${y}L${x - r} ${y - long}H${x + r}Z`} fill={WARM} opacity={0.2} />
              <Circle cx={x} cy={y - long} r={r + 5} fill={WARM} opacity={0.3} />
              <Circle cx={x} cy={y - long} r={r} fill="#FFF1C4" />
              {/* there are crosses on the blade, so there is one in its light */}
              {stage === 1 ? null : <Path d={`M${x} ${y - long - 6.4}V${y - long + 7}M${x - 4.6} ${y - long - 1.8}H${x + 4.6}`} stroke="#E3B455" strokeWidth={2.8} strokeLinecap="round" />}
            </Bit>
          </Bit>
        ),
      };
    },
  },

  joy: {
    says: 'Stands up on its point for joy, a little longer every year',
    ms: 3100,
    frames: [420, 1100, 1900],
    scene: ({ stage }) => {
      const tip = TIP[stage];
      const upright = 90 - LEAN[stage];
      const s = stage === 1 ? 1 : stage === 2 ? 0.86 : 0.74;
      // up, past it, back; then it sways, and down it comes
      const sway = stage === 1 ? [[880, 7], [1060, -9], [1260, 12], [1420, -7]] : stage === 2 ? [[960, 4], [1200, -5], [1460, 6], [1720, -4]] : [[1100, 2], [1500, -2], [1900, 2]];
      const until = sway[sway.length - 1][0];
      const at = [0, 240, 430, 620, 740, ...sway.map(w => w[0]), until + 90, until + 330, until + 430, until + 520];
      const lean = [0, -4, upright * 0.62, upright + 9, upright - 2, ...sway.map(w => upright + w[1]), upright - (stage === 1 ? 12 : 8), 0, -4, 0];
      const same = sway.map(() => 1);
      const ease = ['soft', 'in', 'out', 'soft', ...sway.map(() => 'soft' as const), 'soft', 'in', 'out', 'in'] as const;
      const open = (rest: number, wide: number, beat: number): Track => {
        const beats = Array.from({ length: Math.floor((until - 760) / 170) }, (_, i) => 760 + i * 170);
        return { at: [0, 300, 620, ...beats, until + 60, until + 330, until + 460], rot: [0, rest, wide, ...beats.map((_, i) => wide + (i % 2 ? 0 : beat)), wide, 0, 0] };
      };
      return {
        looks: [[0, 'rest'], [140, 'tight'], [640, 'wide'], [860, 'glad'], [until + 20, stage === 3 ? 'glad' : 'wide'], [until + 340, 'tight'], [until + 520, 'glad'], [2960, 'rest']],
        parts: {
          // (the little one has to laugh about it)
          all: { at, rot: lean, tx: [0, 0, (88 - tip) * 0.66, 88 - tip, 88 - tip, ...same.map(() => 88 - tip), 88 - tip, 0, 0, 0], ty: [0, 1, -15, 1.6, 1.6, ...same.map(() => 1.6), 1.6, 0, -3, 0], s: [1, 1, 1 - (1 - s) * 0.5, s, s, ...same.map(() => s), s, 1, 1, 1], ease, from: [tip, 95] },
          // its face stays the right way up
          head: { at, rot: lean.map((r, i) => (i === 1 ? 2 : -r)), ty: at.map(() => 0), ease, from: [48, 66] },
          wing: stage === 1 ? open(-10, 26, -34) : open(-8, 124, 13),
          ...(stage === 1 ? null : { farWing: open(4, -48, -13) }),
          halo: { at: [0, 240, 430, 640, 760, until + 60, until + 200, until + 360, until + 460], ty: [0, 2, 3, -9, 0, 0, -11, 2, 0] },
          brows: { at: [0, 560, 720, 2860, 2980], ty: [0, 0, -3.4, -3.4, 0], sy: [1, 1, -0.7, -0.7, 1] },
          plume: { at: [0, 240, 620, 800, 980, until + 60, until + 360, until + 520], rot: [0, -8, 12, -6, 0, 0, 14, 0] },
          // only the point of it touches the floor now
          shadow: { at: [0, 240, 600, until + 90, until + 330], s: [1, 1, 0.3, 0.3, 1], tx: [0, 0, -4, -4, 0] },
          stars: { at: [0, 620, 800, until, until + 300], s: [1, 1, 1.6, 1.3, 1], rot: [0, 0, 45, 90, 0] },
        },
        behind: stage === 1 ? null : (
          <Bit ox={84} oy={0} t={{ at: [0, 560, 561, 820, until, until + 240], o: [0, 0, 1, 1, 0.8, 0], s: [0.5, 0.5, 0.5, 1, 1.04, 1.06], rot: [0, 0, 0, 0, 14, 16], ease: ['hold', 'hold', 'out', 'line', 'line'] }}>
            <Path d={rays(84, 0, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330], stage === 2 ? 42 : 46, stage === 2 ? 50 : 60)} stroke="#F7DFA0" strokeWidth={stage === 2 ? 2.4 : 3.2} strokeLinecap="round" opacity={0.8} />
          </Bit>
        ),
        front: (
          <>
            {love(stage === 1 ? 128 : 138, stage === 1 ? 8 : -8, 900, 1, '#F2A9A0', 7)}
            {stage === 1 ? love(20, 34, until + 500, 0.8, '#F7DFA0', -5) : null}
            {/* clonk */}
            <Bit ox={tip - 30} oy={97} t={{ at: [0, until + 320, until + 321, until + 620], o: [0, 0, 1, 0], s: [0.5, 0.5, 0.6, 1.3], ease: ['hold', 'hold', 'out'] }}>
              <Path d={dots([tip - 52, 96, 3], [tip - 8, 96, 3], [tip - 62, 93, 2], [tip + 3, 92, 2])} fill="#E6F0F2" />
            </Bit>
          </>
        ),
      };
    },
  },
};
