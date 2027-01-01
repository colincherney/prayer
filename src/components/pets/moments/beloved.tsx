'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { dots, heart, leaf } from '../lyingParts';
import { Bit, love, note, swings, zzz } from './kit';
import type { Cast, PalMoments, Track } from './types';

// The Cherub, who becomes the Muse and then The Beloved: marble on the outside, and nothing but warmth inside. Her last
// stage has a second look, the Seraph, in neon; what she plays with is in neon then too. Her drawing is BelovedLying in
// lyingEvent.tsx: body, wing (the cherub's and the Seraph's), lyre (the Muse's), head, eyes, mouth, wreath, halo, heart,
// roses. From the second stage on she lies on a plinth, so everything of hers is 6 higher (`up`).

type Look = { robin: [back: string, breast: string, belly: string, beak: string, wing: string]; petals: [string, string, string]; mid: string; stem: string; ink: string; skin: string; line: string; kiss: string; dark: string };
const MARBLE: Look = { robin: ['#8A6A4E', '#E8703A', '#F4ECE0', '#4A3A2E', '#6B4F38'], petals: ['#F0A3B2', '#E8879B', '#F7CBD3'], mid: '#F2C462', stem: '#7A9560', ink: '#F3BFC9', skin: '#F7F2EB', line: '#D0C3AF', kiss: '#E8879B', dark: '#8A3A52' };
const NEON: Look = { robin: ['#8F63E8', '#FA4FA0', '#EAF7FB', '#5CF0FF', '#6A3FD0'], petals: ['#FA4FA0', '#5CF0FF', '#B98CFF'], mid: '#5CF0FF', stem: '#35BFE6', ink: '#5CF0FF', skin: '#D2F1F8', line: '#FA4FA0', kiss: '#FA4FA0', dark: '#8A2A66' };
const lookOf = ({ stage, form }: Cast) => (stage === 3 && form === 'spirit' ? NEON : MARBLE);
const spiritOf = ({ stage, form }: Cast) => stage === 3 && form === 'spirit';

/** A robin facing left, its feet on (x, y), about 26 long. */
function robin(c: Look, x: number, y: number, beat: Track, twig: boolean) {
  const [back, breast, belly, beak, wing] = c.robin;
  return (
    <>
      <Path d={`M${x + 5} ${y - 9}L${x + 15} ${y - 11}L${x + 14} ${y - 6.4}Z`} fill={wing} />
      <Path d={`M${x - 1.6} ${y - 2}V${y + 1}M${x + 2.4} ${y - 2}V${y + 1}`} stroke={beak} strokeWidth={1.4} strokeLinecap="round" />
      <Path d={`${dots([x - 4, y - 14, 5.4])}M${x - 8} ${y - 7.6}a8.6 6.8 0 1 0 17.2 0a8.6 6.8 0 1 0 -17.2 0Z`} fill={back} />
      <Path d={dots([x - 5.6, y - 12.8, 3.8], [x - 4, y - 7.2, 4.8])} fill={breast} />
      <Ellipse cx={x - 0.6} cy={y - 3.2} rx={4.6} ry={2.4} fill={belly} />
      <Path d={`M${x - 8.8} ${y - 14.4}L${x - 12.8} ${y - 13}L${x - 8.8} ${y - 11.8}Z`} fill={beak} />
      <Circle cx={x - 5.6} cy={y - 15} r={1.15} fill="#2B2420" />
      {twig ? <Path d={`M${x - 19} ${y - 15.6}L${x - 8} ${y - 11.4}M${x - 16} ${y - 14.4}L${x - 17.6} ${y - 18.4}`} stroke="#9A7448" strokeWidth={1.7} strokeLinecap="round" /> : null}
      <Bit ox={x - 1} oy={y - 8} t={beat}>
        <Path d={`M${x - 2} ${y - 10.6}Q${x + 6} ${y - 14.4} ${x + 11.4} ${y - 7}Q${x + 5} ${y - 2.4} ${x - 1.4} ${y - 5.6}Z`} fill={wing} />
      </Bit>
    </>
  );
}

/** Laughing out loud. */
const laugh = (c: Look, from: number, until: number) => (
  <Bit ox={48} oy={74} t={{ at: [0, from - 1, from, from + 110, until - 90, until], o: [0, 0, 1, 1, 1, 0], s: [0.3, 0.3, 0.4, 1, 1, 0.5] }}>
    <Path d="M42.6 73.6 Q48 75.6 53.4 73.6 Q53 81 48 81.2 Q43 81 42.6 73.6 Z" fill={c.dark} />
    <Path d="M44.6 78.6 Q48 76.4 51.4 78.6 Q50 81 48 81.1 Q46 81 44.6 78.6 Z" fill={c.kiss} />
  </Bit>
);

export const BELOVED: PalMoments = {
  habit: {
    says: 'Lies so still that a robin takes her for a statue',
    ms: 3200,
    frames: [600, 1340, 2240],
    scene: cast => {
      const { stage } = cast;
      const c = lookOf(cast);
      const top = stage === 1 ? 29 : 16;
      const beat = (late = 0): Track => {
        const [a, b] = [swings(200 + late, 62, 9, -70, 30), swings(2130 - late, 62, 8, -70, 30)];
        return { at: [...a.at, ...b.at.slice(1)], rot: [...a.v, ...b.v.slice(1)] };
      };
      // it holds on as long as it can
      const giggle = swings(1480, 52, 9, -1.1, 1.1);
      const ha = [2060, 2160, 2260, 2360, 2460, 2560];
      return {
        looks: [[0, 'rest'], [830, 'wide'], [1050, 'up'], [1480, 'tight'], [2040, 'glad'], [2640, 'up'], [3040, 'rest']],
        parts: {
          head: { at: [0, 820, 880, 980, ...giggle.at.slice(1), 2030, ...ha, 2760, 3000], rot: [0, 0, 0, 0, ...giggle.v.slice(1), 0, ...ha.map((_, i) => (i % 2 ? 1 : -4)), -3, 0], ty: [0, 0, 2.4, 0, ...giggle.v.slice(1).map(() => 0), 1, ...ha.map((_, i) => (i % 2 ? 1 : -2.4)), 0, 0] },
          mouth: { at: [0, 1480, 1560, 1640, 1720, 1800, 1880, 1960, 2039, 2040, 2530], tx: [0, 0, 1.4, -1.4, 1.6, -1.6, 1.8, -1.8, 0, 0, 0], o: [1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1], ease: ['soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'soft', 'hold', 'hold'] },
          wreath: { at: [0, 2040, ...ha, 2680], ty: [0, 0, ...ha.map((_, i) => (i % 2 ? 0 : -2.4)), 0] },
          heart: { at: [0, 2040, ...ha, 2700], s: [1, 1, ...ha.map((_, i) => (i % 2 ? 1 : 1.16)), 1] },
          wing: { at: [0, 2040, ...ha, 2700], rot: [0, 0, ...ha.map((_, i) => (i % 2 ? 2 : -15)), 0] },
          lyre: { at: [0, 2040, ...ha, 2700], rot: [0, 0, ...ha.map((_, i) => (i % 2 ? 1.5 : -3)), 0] },
          halo: { at: [0, 820, 900, 1020, 2040, 2160, 2300, 2460], ty: [0, 0, 3, 0, 0, -5, 1, 0] },
        },
        onHead: (
          <>
            {/* redder and redder */}
            <Bit ox={48} oy={71.5} t={{ at: [0, 1440, 1980, 2400, 2700], o: [0, 0, 0.85, 0.7, 0], s: [0.8, 0.8, 1.06, 1, 1] }}>
              <Path d={dots([33, 71.5, 5.2], [63, 71.5, 5.2])} fill={c.kiss} />
            </Bit>
            {laugh(c, 2040, 2600)}
            <Bit ox={48} oy={top} t={{ at: [0, 200, 201, 520, 830, 900, 980, 1190, 1260, 1330, 1560, 1630, 1700, 2120, 2200, 2460, 2740, 2760], tx: [104, 104, 104, 42, 0, 0, 0, 0, 1, 2, 2, 1, 0, 0, -4, -34, -76, -78], ty: [-60, -60, -60, -46, 0, 0, 0, 0, -5, 0, 0, -5, 0, 0, -12, -34, -70, -72], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], sx: [1, 1, 1, 1, 1, 1.1, 1, 1, 1, -1, -1, -1, 1, 1, 1, 1, 1, 1], sy: [1, 1, 1, 1, 1, 0.84, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], ease: ['hold', 'hold', 'line', 'out', 'out', 'soft', 'line', 'out', 'hold', 'line', 'out', 'hold', 'line', 'out', 'line', 'line', 'line'] }}>
              {robin(c, 48, top, beat(), stage === 2)}
            </Bit>
          </>
        ),
        front: stage === 3 ? (
          // (by now there are two who think so)
          <Bit ox={124} oy={57} t={{ at: [0, 460, 461, 760, 1060, 1130, 1210, 2080, 2160, 2420, 2700, 2720], tx: [70, 70, 70, 34, 0, 0, 0, 0, 4, 30, 62, 64], ty: [-60, -60, -60, -42, 0, 0, 0, 0, -12, -36, -74, -76], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], sx: [1, 1, 1, 1, 1, 1.1, 1, 1, -1, -1, -1, -1], sy: [1, 1, 1, 1, 1, 0.84, 1, 1, 1, 1, 1, 1], ease: ['hold', 'hold', 'line', 'out', 'out', 'soft', 'line', 'hold', 'line', 'line', 'line'] }}>
            {robin(c, 124, 57, beat(230), false)}
          </Bit>
        ) : null,
      };
    },
  },

  sleep: {
    says: 'Pulls her wreath down over her eyes for a sleep mask',
    ms: 3200,
    frames: [420, 1000, 2000],
    scene: cast => {
      const { stage } = cast;
      const c = lookOf(cast);
      const breath = [1300, 1620, 1940, 2260, 2560];
      const spirit = spiritOf(cast);
      return {
        looks: [[0, 'rest'], [150, 'half'], [320, 'tight'], [660, 'half'], [1040, 'shut'], [2610, 'wide'], [2860, 'glad'], [3080, 'rest']],
        parts: {
          head: { at: [0, 160, 440, 660, 820, 1060, ...breath, 2660, 2800, 2960], ty: [0, 1, -4, 0, 0, 2, 4.4, 3, 4.4, 3, 4.4, -3, 0, 0], rot: [0, 2, -5, 0, -2, 2, 5, 4, 5, 4, 5, -3, 0, 0] },
          mouth: { at: [0, 300, 700], o: [1, 0, 1], ease: 'hold' },
          // up a little, down over her eyes; and with a start it is back where it was
          wreath: { at: [0, 720, 840, 1060, 1180, ...breath.slice(1), 2620, 2760, 2880, 2980], ty: [0, 0, -5, 30.6, 29.6, 29, 30, 29, 30, 30, -9, 1.5, 0], sy: [1, 1, 1, 0.92, 1, 1, 1, 1, 1, 1, 1.05, 0.94, 1], ease: ['soft', 'out', 'in', 'out', 'soft', 'soft', 'soft', 'soft', 'line', 'out', 'in', 'soft'] },
          body: { at: [0, ...breath, 2760], sy: [1, 1, 1.06, 1, 1.06, 1, 1], sx: [1, 1, 1.012, 1, 1.012, 1, 1] },
          heart: { at: [0, 1300, 1400, 1520, 1940, 2040, 2160, 2760], s: [1, 1, 1.14, 1, 1, 1.14, 1, 1] },
          // the cherub folds its wing over itself; the Seraph turns hers down
          wing: spirit
            ? { at: [0, 1000, 1060, 1130, 1200, 1280, 1400, 2600, 2660, 2720, 2780, 2860], o: [1, 1, 0.4, 0.9, 0.3, 0.6, 0.22, 0.22, 0.9, 0.35, 1, 1] }
            : { at: [0, 1080, 1420, 1620, 2260, 2600, 2720, 2860, 2980], rot: [0, 0, 32, 29, 32, 30, -18, 5, 0] },
          lyre: { at: [0, 1300, 1400, 1500, 1600, 1900, 2000, 2100, 2200], rot: [0, 0, -3, 2, 0, 0, -3, 2, 0] },
          halo: { at: [0, 1040, 1300, 2600, 2720, 2860, 2960], ty: [0, 0, 5, 5, -7, 1, 0], rot: [0, 0, 7, 7, 0, 0, 0] },
          roses: { at: [0, 1300, 1620, 1940, 2260, 2560], sy: [1, 1, 0.94, 1, 0.94, 1] },
        },
        onHead: (
          <Bit ox={48} oy={76} t={{ at: [0, 299, 300, 440, 600, 700], o: [0, 0, 1, 1, 1, 0], s: [0.3, 0.3, 0.4, 1.15, 1, 0.4] }}>
            <Ellipse cx={48} cy={76.6} rx={3.8} ry={4.6} fill={c.dark} />
          </Bit>
        ),
        // the Muse is played to sleep by her own lyre
        front: stage === 2 ? <>{note(112, 40, 1320, '#F7DFA0', 6, 0.9)}{note(128, 34, 1760, c.ink, 7, 1)}</> : <>{zzz(76, stage === 1 ? 28 : 20, 1340, 2700, { ink: c.ink, many: 3 })}</>,
      };
    },
  },

  play: {
    says: 'Every petal she picks says the same: He loves me',
    ms: 3200,
    frames: [660, 1500, 2420],
    scene: cast => {
      const { stage } = cast;
      const c = lookOf(cast);
      const up = stage === 1 ? 0 : -6;
      const [x, y] = [96, 40 + up];
      // and then she holds her breath for the last one
      const picks = [700, 1000, 1300, 1600, 2130];
      const order = [18, 90, 162, -54, 234];
      return {
        looks: [[0, 'rest'], [180, 'right'], [1680, 'wide'], [2170, 'glad'], [3060, 'rest']],
        parts: {
          head: { at: [0, 220, 560, ...picks.flatMap(t => [t - 70, t + 50]), 2340, 2520, 2700, 2920], rot: [0, 4, 5, ...picks.flatMap(() => [6, 3.4]), -4, 3, -3, 0], ty: [0, 0, 0, ...picks.flatMap(() => [0.8, -1]), 0, 0, 0, 0] },
          heart: { at: [0, ...picks.slice(0, 4).flatMap(t => [t, t + 90, t + 210]), 2130, 2250, 2400, 2520, 2680], s: [1, ...picks.slice(0, 4).flatMap(() => [1, 1.1, 1]), 1, 1.34, 1, 1.26, 1] },
          wing: { at: [0, 2150, 2260, 2370, 2480, 2590, 2720], rot: [0, 0, -18, 4, -18, 4, 0] },
          lyre: { at: [0, 2150, 2260, 2400, 2540], rot: [0, 0, -5, 3, 0] },
          halo: { at: [0, 2150, 2280, 2420, 2540], ty: [0, 0, -6, 1, 0] },
          roses: { at: [0, 2150, 2280, 2420, 2540], s: [1, 1, 1.14, 0.97, 1] },
        },
        front: (
          <>
            <Bit ox={82} oy={88 + up} t={{ at: [0, 240, 241, 520, 2620, 2900], o: [0, 0, 1, 1, 1, 0], ty: [26, 26, 26, 0, 0, 24], s: [0.5, 0.5, 0.5, 1, 1, 0.7], ease: ['hold', 'hold', 'back', 'line', 'in'] }}>
              <Path d={`M82 ${86 + up}Q86 ${64 + up} ${x - 0.6} ${y + 4}`} stroke={c.stem} strokeWidth={2.8} fill="none" strokeLinecap="round" />
              <Path d={leaf(86, 68 + up, 11, 6, 14)} fill={c.stem} />
              {picks.map((t, i) => (
                <Bit key={t} ox={x} oy={y} t={{ at: [0, t, t + 140, t + 640], o: [1, 1, 1, 0], tx: [0, 0, 4 * Math.cos((order[i] * Math.PI) / 180) + 6, 30 - i * 3], ty: [0, 0, -5 * Math.sin((order[i] * Math.PI) / 180) - 7, 36], rot: [0, 0, 24, 150], ease: ['line', 'out', 'in'] }}>
                  <Path d={leaf(x, y, 14, 9.4, order[i])} fill={c.petals[i % 2 ? 2 : 0]} />
                </Bit>
              ))}
              <Circle cx={x} cy={y} r={4.6} fill={c.mid} />
              <Circle cx={82.6} cy={85 + up} r={4.3} fill={c.skin} stroke={c.line} strokeWidth={0.9} />
            </Bit>
            {/* yes, yes, yes, yes */}
            <Bit ox={80} oy={22 + up} t={{ at: [0, ...picks.slice(0, 4).flatMap(t => [t + 20, t + 120, t + 200, t + 290])], s: [0, ...picks.slice(0, 4).flatMap(() => [0, 1.1, 1, 0])], ty: [0, ...picks.slice(0, 4).flatMap(() => [4, 0, -1, -7])] }}>
              <Path d={heart(80, 22 + up, 1)} fill={c.kiss} />
            </Bit>
            {/* and yes */}
            <Bit ox={80} oy={18 + up} t={{ at: [0, 2150, 2340, 2460, 2600, 2760, 3020], s: [0, 0, 2.5, 2.1, 2.4, 2.2, 0], rot: [0, 0, -8, 0, 6, 0, 0], ease: ['hold', 'out', 'soft', 'soft', 'soft', 'in'] }}>
              <Path d={heart(80, 18 + up, 1)} fill={c.kiss} />
            </Bit>
          </>
        ),
      };
    },
  },

  joy: {
    says: 'Blows a kiss to heaven, and it comes back as rose petals',
    ms: 3200,
    frames: [700, 1560, 2440],
    scene: cast => {
      const { stage } = cast;
      const c = lookOf(cast);
      const spirit = spiritOf(cast);
      const up = stage === 1 ? 0 : -6;
      // the Seraph's come down in bits of light
      const petal = (x: number, y: number, deg: number, s = 1) => (spirit ? `M${x} ${y}h${5.4 * s}v${5.4 * s}h${-5.4 * s}Z` : leaf(x, y, 10.5 * s, 6.6 * s, deg));
      const rain = (from: number, last: number, by: number, turn: number, fill: string, d: string) => (
        <Bit key={fill} t={{ at: [0, from, from + 60, (from + last) / 2, last - 120, last], o: [0, 0, 1, 1, 1, 0], ty: [-76, -76, -68, 6, 74, 84], tx: [0, 0, 0, by, -by * 0.6, -by * 0.4], ease: ['hold', 'line', 'line', 'line', 'line'] }}>
          <Bit ox={92} oy={20} t={{ at: [0, from, (from + last) / 2, last], rot: [-turn, -turn, turn * 0.7, -turn * 0.6] }}>
            <Path d={d} fill={fill} />
          </Bit>
        </Bit>
      );
      const beat = swings(560, 130, 11, -20, 5);
      return {
        looks: [[0, 'rest'], [160, 'shut'], [560, 'up'], [1380, 'glad'], [2290, 'nose'], [2680, 'glad'], [3080, 'rest']],
        parts: {
          head: { at: [0, 260, 440, 600, 760, 1300, 1560, 1860, 2160, 2280, 2380, 2660, 2780, 2960], rot: [0, 4, 5, -8, -7, -7, 4, -4, 2, 0, 0, 0, 3, 0], ty: [0, 3, 3.6, -4, -3, -3, 0, 0, 0, 0, 1.6, 0, 0, 0], s: [1, 1, 0.98, 1.04, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
          mouth: { at: [0, 220, 900], o: [1, 0, 1], ease: 'hold' },
          heart: { at: [0, 440, 560, 700, 1300, 1420, 1560, 1700, 1840], s: [1, 0.9, 1.2, 1, 1, 1.2, 1, 1.2, 1] },
          wing: spirit
            ? { at: [0, 420, 620, 1300, 1560, 2300, 2640], s: [1, 0.96, 1.12, 1.08, 1.13, 1.1, 1], rot: [0, 4, -7, -5, -8, -7, 0] }
            : { at: beat.at, rot: beat.v },
          // the cherub is carried up by it
          all: stage === 1
            ? { at: [0, 420, 640, 900, 1160, 1420, 1680, 1940, 2160, 2260, 2360], ty: [0, 1.4, -8, -5, -9, -5, -9, -5, 0, 0, 0], sy: [1, 0.95, 1.02, 1, 1, 1, 1, 1, 0.96, 1.01, 1] }
            : { at: [0, 420, 560, 700, 820], ty: [0, 1, -4, 0, 0], sy: [1, 0.96, 1.02, 0.98, 1] },
          shadow: stage === 1 ? { at: [0, 420, 640, 1940, 2160], s: [1, 1, 0.86, 0.9, 1] } : { at: [0, 420, 560, 700], s: [1, 1, 0.95, 1] },
          lyre: { at: [0, 1300, 1400, 1520, 1640, 1760, 1880, 2000], rot: [0, 0, -6, 5, -5, 4, -2, 0] },
          halo: { at: [0, 440, 620, 800, 940], ty: [0, 2, -8, 1, 0] },
          roses: { at: [0, 1300, 1440, 1580, 1720, 1860, 2000], s: [1, 1, 1.18, 1, 1.14, 1, 1] },
        },
        onHead: (
          <>
            {/* a kiss on her hand, and off it goes */}
            <Bit ox={48} oy={76} t={{ at: [0, 219, 220, 420, 520, 620, 900], o: [0, 0, 1, 1, 1, 1, 0], s: [0.5, 0.5, 0.6, 1, 0.8, 1.05, 0.7] }}>
              <Path d={heart(48, 76.4, 0.52)} fill={spirit ? '#D62E7E' : '#C2546F'} />
            </Bit>
            {/* one of them lands on her nose */}
            <Bit t={{ at: [0, 1500, 1501, 1760, 2020, 2280, 2660, 2860], o: [0, 0, 1, 1, 1, 1, 1, 0], tx: [0, 0, 0, 16, -12, 0, 0, 14], ty: [-112, -112, -112, -74, -36, 0, 0, 22], ease: ['hold', 'hold', 'line', 'line', 'soft', 'line', 'in'] }}>
              <Bit ox={48} oy={70} t={{ at: [0, 1500, 1760, 2020, 2280, 2660, 2860], rot: [-60, -60, 50, -50, 0, 0, 90] }}>
                <Path d={spirit ? 'M44.8 66.4h6.4v6.4h-6.4Z' : leaf(42.6, 69.6, 11, 7, 0)} fill={c.petals[1]} />
              </Bit>
            </Bit>
          </>
        ),
        front: (
          <>
            <Bit ox={80} oy={89 + up} t={{ at: [0, 180, 181, 400, 520, 680, 940, 1160, 1161], o: [0, 0, 1, 1, 1, 1, 1, 1, 0], rot: [-2, -2, -2, 21, 19, 54, 50, -2, -2], ease: ['hold', 'hold', 'soft', 'soft', 'out', 'soft', 'soft', 'hold'] }}>
              <Path d={`M80 ${89 + up}H54`} stroke={c.line} strokeWidth={8.8} strokeLinecap="round" />
              <Path d={`M80 ${89 + up}H54`} stroke={c.skin} strokeWidth={7.2} strokeLinecap="round" />
            </Bit>
            <Bit ox={56} oy={72 + up} t={{ at: [0, 579, 580, 760, 1180, 1290, 1291], o: [0, 0, 1, 1, 1, 1, 0], tx: [0, 0, 0, 12, 34, 38, 38], ty: [0, 0, 0, -22, -86, -92, -92], s: [0.3, 0.3, 0.4, 0.9, 1.7, 2.2, 2.2], rot: [0, 0, 0, 14, -8, 0, 0], ease: ['hold', 'hold', 'out', 'line', 'out', 'hold'] }}>
              <Path d={heart(56, 72 + up, 1)} fill={c.kiss} />
            </Bit>
            <Bit ox={94} oy={-20 + up} t={{ at: [0, 1289, 1290, 1620], o: [0, 0, 1, 0], s: [0.5, 0.5, 0.6, 1.5], ease: ['hold', 'hold', 'out'] }}>
              <Path d={[-90, -45, 0, 45, 90, 135, 180, 225].map(a => { const [q, r] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `M${(94 + q * 14).toFixed(1)} ${(-20 + up + r * 14).toFixed(1)}L${(94 + q * 20).toFixed(1)} ${(-20 + up + r * 20).toFixed(1)}`; }).join('')} stroke={c.petals[2]} strokeWidth={2.4} strokeLinecap="round" />
            </Bit>
            {rain(1290, 2640, 9, 16, c.petals[0], petal(18, 12, 40) + petal(70, 24, -30, 0.9) + petal(122, 8, 100) + petal(158, 26, 20, 0.9))}
            {rain(1440, 2860, -8, 14, c.petals[1], petal(38, 26, 130, 0.9) + petal(96, 10, 10) + petal(140, 30, -60))}
            {rain(1620, 3060, 7, 18, c.petals[2], petal(8, 30, -20, 0.9) + petal(58, 6, 70) + petal(112, 30, 150, 0.9) + petal(168, 8, -40))}
            {stage === 2 ? note(128, 32, 1420, '#F7DFA0', 6, 0.9) : null}
            {stage === 1 ? love(132, 20, 1500, 0.8, c.kiss, 5) : null}
          </>
        ),
      };
    },
  },
};
