'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { dots, sparkle } from '../lyingParts';
import { Bit, swings, zzz } from './kit';
import type { Cast, PalMoments, Track } from './types';

// Snowcap the polar bear wizard, who becomes the Frost Mage and then the Frost Lord. His spells get better with the
// years; he himself stays a bear with a hat. His drawing is FrostLying in lyingEvent.tsx: tail, body, staff (with the
// shine of its crystal), head, mouth, eyes, hat, pawL, pawR. What a moment puts on his head lies under his hat.

const SNOW = '#F7FBFF';
const SHADE = '#CFE0F0';
const ICE = '#BFE6FF';
const NAVY = '#22306A';
const GOLD = '#E8C268';
const DARK = '#3A2A30';

type Stage = Cast['stage'];

/** A wave of his wand (later his staff): up, and down with a snap. Both move: what he holds and the paw that holds it. */
function spell(stage: Stage, at: readonly number[], high = stage === 1 ? 26 : 15): { staff: Track; pawR: Track; shine: Track } {
  const times = [0];
  const rot = [0];
  const ty = [0];
  const s = [1];
  for (const t of at) {
    times.push(t - 190, t - 60, t, t + 90);
    rot.push(0, -high, high * 0.2, 0);
    ty.push(0, -7, 0.6, 0);
    s.push(1, 1.15, 1.7, 1);
  }
  return { staff: { at: times, rot, ty }, pawR: { at: times, ty }, shine: { at: times, s } };
}

/** A fish, facing left, about 24 long with its middle on (0, 0). */
const FISH = (
  <>
    <Path d="M-12 0.6 Q-4 -7.4 6 -2.2 L12.4 -6.4 Q10 0 12.4 6 L6 2.6 Q-4 7.2 -12 0.6 Z" fill="#F0906E" />
    <Path d="M-10.4 1.6 Q-4 5.6 4.6 2.4 Q-3 2.6 -10.4 1.6 Z" fill="#FBD0B6" />
    <Path d="M-4.4 -3.4 Q-2.2 0 -4.4 3.6 M1 -1.6 Q2.2 0 1 1.8" stroke="#C9694E" strokeWidth={1.2} fill="none" strokeLinecap="round" />
    <Circle cx={-7.6} cy={-0.8} r={1.25} fill="#2B2420" />
  </>
);

/** The quilt of snow, over his back down to the floor, with a scalloped hem, and turned down at his chin. */
const HEM = 'Q163 98 156 94 Q150 99.4 142 95 Q135 100 128 95 Q121 100 114 95 Q107 100 100 95 Q91 98.6 83 89';
const QUILT = `M83 89 C79 72 90 56 105 53 C121 50 142 52 153 62 C163 72 169 83 167 91 ${HEM} Z`;
const STITCHES = 'M105 63 L122 95 M119 52 L143 94 M137 52.6 L158 91 M153 62 L165 84 M128 51.4 L104 93 M145 56 L122 95 M158 68 L142 94';
const TURNED = 'M83 89 C79 72 90 56 105 53 C110 52 115 52 117 53.4 C103 57 93 70 96 94.6 Q88 96.6 83 89 Z';

/** One curtain of the northern lights along a wave, brightest at its hem. */
function curtain(x0: number, x1: number, y: number, tall: number, wave: number, fill: string) {
  const hem: [number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const k = i / 18;
    hem.push([x0 + (x1 - x0) * k, y + Math.sin(k * Math.PI * 2.6 + wave) * 6 + Math.sin(k * Math.PI * 5 + wave * 2) * 1.6]);
  }
  /** From the hem up to `h` above it, thinning out at both ends. */
  const band = (h: number) => {
    const top = hem.map(([x, at], i) => [x + h * 0.12, at - h * (0.35 + 0.65 * Math.sin((i / 18) * Math.PI))] as [number, number]).reverse();
    return `M${[...hem, ...top].map(([x, at]) => `${x.toFixed(1)} ${at.toFixed(1)}`).join('L')}Z`;
  };
  const rays = hem.slice(1, -1).flatMap(([x, at], i) => [0, 0.5].map(half => {
    const k = (i + 1 + half) / 18;
    const long = tall * (0.3 + 0.7 * Math.sin(k * Math.PI)) * (0.62 + 0.38 * Math.abs(Math.sin((i + half) * 2.3 + wave)));
    const foot = at + (hem[i + 2][1] - at) * half - 3;
    return `M${(x + ((x1 - x0) / 18) * half).toFixed(1)} ${foot.toFixed(1)}l${(long * 0.1).toFixed(1)} ${(-long).toFixed(1)}`;
  })).join('');
  return (
    <>
      <Path d={band(tall * 0.8)} fill={fill} opacity={0.16} />
      <Path d={rays} stroke={fill} strokeWidth={2.2} strokeLinecap="round" opacity={0.34} />
      <Path d={band(tall * 0.2)} fill={fill} opacity={0.72} />
    </>
  );
}

export const FROST_LORD: PalMoments = {
  habit: {
    says: 'Keeps a fish under his hat, and looks whether it is still there',
    ms: 3100,
    frames: [420, 1330, 2660],
    scene: ({ stage }) => {
      const flop = [1180, 1270, 1360, 1450, 1540, 1640];
      return {
        // (nobody looking? no. Up it goes)
        looks: [[0, 'rest'], [170, 'left'], [470, 'right'], [820, 'up'], [1560, 'glad'], [2080, 'tight'], [2340, 'left'], [2620, 'up'], [2980, 'rest']],
        parts: {
          head: { at: [0, 200, 440, 520, 760, 900, 1100, 2100, 2210, 2320, 2480, 2660, 2900], rot: [0, -6, -6, 5, 5, 0, 0, 0, 0, 0, -4, -3, 0], ty: [0, 0, 0, 0, 0, 2, 0, 0, 3.4, 0, 0, 0, 0] },
          hat: {
            at: [0, 740, 860, 1060, 1200, 1620, 2060, 2200, 2290, 2400, 2520],
            ty: [0, 0, 2.4, -27, -24, -25, -24, 0, 2, -1, 0],
            rot: [0, 0, 0, 9, 6, 8, 6, 0, 0, 0, 0],
            sy: [1, 1, 0.92, 1.05, 1, 1, 1, 1.02, 0.88, 1.04, 1],
            ease: ['soft', 'soft', 'out', 'soft', 'soft', 'soft', 'in', 'out', 'soft', 'soft'],
          },
          ...spell(stage, [960]),
          mouth: { at: [0, 2460, 2960], o: [1, 0, 1], ease: 'hold' },
          tail: { at: [0, 1560, 1660, 1760, 1860, 1960, 2060], rot: [0, 0, 14, -8, 12, -6, 0] },
        },
        onHead: (
          <>
            <Bit ox={48} oy={40} t={stage === 3
              ? { at: [0, 899, 900, 1180, 1380, 1580, 2180, 2181], o: [0, 0, 1, 1, 1, 1, 1, 0], tx: [0, 0, 0, 0, -3, 0, 0, 0] }
              : { at: [0, 819, 820, ...flop, 2240, 2241], o: [0, 0, ...flop.map(() => 1), 1, 1, 0], rot: [0, 0, 0, 0, -17, 12, -15, 9, 0, 0, 0], ty: [0, 0, 0, 0, -6, 0, -5, 0, 0, 0, 0] }}>
              {/* the Frost Lord keeps his fresh */}
              {stage === 3 ? <Rect x={34.4} y={24.4} width={28} height={16.4} rx={3.4} fill="#9FDBF7" /> : null}
              <G transform={stage === 1 ? 'translate(48 35.4) scale(0.86)' : stage === 2 ? 'translate(48.6 34) scale(1.16)' : 'translate(48.4 32.8) scale(0.92)'}>{FISH}</G>
              {stage === 3 ? (
                <>
                  <Rect x={34.4} y={24.4} width={28} height={16.4} rx={3.4} fill="#DDF3FF" opacity={0.34} />
                  <Path d="M38 27.6 H47 M38 31 V33.4 M59.4 38 H54.4" stroke="#FFFFFF" strokeWidth={1.7} strokeLinecap="round" />
                </>
              ) : null}
            </Bit>
            {/* whistling a little tune, as if nothing had happened */}
            <Bit ox={48} oy={75} t={{ at: [0, 2459, 2460, 2560, 2760, 2900, 2960], o: [0, 0, 1, 1, 1, 1, 0], s: [0.5, 0.5, 0.6, 1, 0.8, 1, 0.5] }}>
              <Ellipse cx={48} cy={75} rx={2.5} ry={2.7} fill="#14161F" />
            </Bit>
          </>
        ),
        front: (
          <Bit ox={82} oy={66} t={{ at: [0, 2500, 2620, 2780, 2920, 3060], o: [0, 0, 1, 1, 1, 0], tx: [0, 0, 6, 9, 15, 17], ty: [0, 0, -4, -11, -18, -25], rot: [0, 0, -10, 10, -8, 4], ease: 'line' }}>
            <Path d="M82 68 v-12 l8 -2.4 v12" stroke={ICE} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <Path d={dots([80, 68, 2.5], [88, 65.6, 2.5])} fill={ICE} />
          </Bit>
        ),
      };
    },
  },

  sleep: {
    says: 'Tucks himself in under a quilt of snow, and shakes it off when he wakes',
    ms: 3200,
    frames: [960, 1900, 2720],
    scene: ({ stage }) => {
      const shake = swings(2520, 46, 8, 2.6);
      const breath = [1120, 1220, 1340, 1700, 2060, 2420];
      // the apprentice's quilt comes out a little short
      const size = stage === 1 ? 'translate(26 0) scale(0.7 1)' : undefined;
      const clump = (x: number, y: number, tx: number, up: number, late: number, list: [number, number, number][]) => (
        <Bit key={x} t={{ at: [0, 2540 + late, 2760 + late, 3100], o: [0, 1, 1, 0], ty: [0, 0, -up, 30], ease: ['hold', 'out', 'in'] }}>
          <Bit t={{ at: [0, 2540 + late, 3100], tx: [0, 0, tx], ease: 'line' }}>
            <Path d={dots(...list.map(([dx, dy, r]) => [x + dx, y + dy, r] as [number, number, number]))} fill={SNOW} />
          </Bit>
        </Bit>
      );
      return {
        looks: [[0, 'rest'], [140, 'half'], [420, 'up'], [1140, 'glad'], [1420, 'shut'], [2500, 'tight'], [2860, 'glad'], [3100, 'rest']],
        parts: {
          ...spell(stage, [620]),
          head: { at: [0, 200, 420, 620, 1120, 1240, 1420, 1700, 2060, 2420, 2540, 2680, 2900], ty: [0, 1, -1, 0, 0, 2, 4, 3, 4.4, 3, -3, 0, 0], rot: [0, 2, -3, 0, 0, 2, 5, 4, 5.4, 4, -3, 0, 0] },
          hat: { at: [0, 1240, 1480, 1700, 2060, 2420, 2540, 2620, 2700, 2800, 2940], rot: [0, 0, 7, 5, 8, 6, -12, 10, -7, 4, 0] },
          body: { at: [0, ...breath, 2540], sy: [1, 1, 0.95, 1, 1.07, 1, 1.07, 1], sx: [1, 1, 1.01, 1, 1.012, 1, 1.012, 1] },
          all: { at: shake.at, tx: shake.v },
          tail: { at: [0, 2500, 2570, 2660, 2750, 2840, 2940], rot: [0, 0, -12, 12, -10, 6, 0] },
        },
        front: (
          <>
            <Bit t={{ at: [0, 640, 700, 1120, 1180], o: [0, 0, 1, 1, 0], ty: [-64, -64, -50, 42, 50], ease: ['hold', 'line', 'in', 'line'] }}>
              <Path d={dots([96, 0, 2], [112, -12, 2.5], [128, 2, 2], [143, -9, 2.4], [158, 1, 1.9])} fill={SNOW} />
            </Bit>
            <Bit ox={124} oy={97} t={{ at: [0, 760, ...breath, 2540, 2720], o: [0, 1, 1, 1, 1, 1, 1, 1, 1, 0], ty: [-150, -150, 0, 0, 0, 0, 0, 0, 0, -7], sy: [1.1, 1.1, 1.04, 0.84, 1.03, 1.07, 1, 1.07, 1, 1.16], sx: [0.8, 0.8, 1, 1.05, 1, 1.012, 1, 1.012, 1, 1.06], ease: ['hold', 'in', 'out', 'soft', 'soft', 'soft', 'soft', 'soft', 'out'] }}>
              <G transform={size}>
                <Path d={QUILT} fill={SNOW} />
                <Path d={STITCHES} stroke={SHADE} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="3.6 3.2" />
                <Path d={TURNED} fill="#DDEBF8" />
                {stage === 3 ? <Path d={`M167 91 ${HEM}`} stroke={GOLD} strokeWidth={2.2} fill="none" strokeLinecap="round" /> : null}
              </G>
            </Bit>
            {zzz(74, 20, 1480, 2640, { ink: ICE, many: 3 })}
            {clump(112, 62, -26, 40, 0, [[0, 0, 4.6], [-9, 7, 3.2], [7, -7, 3], [-14, -4, 2.2]])}
            {clump(140, 62, 24, 34, 30, [[0, 0, 4.6], [9, 7, 3.2], [-5, -9, 2.8], [15, -3, 2.2]])}
          </>
        ),
      };
    },
  },

  play: {
    says: 'Conjures up a snowman on his back, and they bow to each other',
    ms: 3200,
    frames: [960, 1560, 2080],
    scene: ({ stage }) => {
      const cub = stage === 1;
      const pop = (at: number): Track => ({ at: [0, at - 1, at, at + 240], o: [0, 0, 1, 1], s: [0.1, 0.1, 0.1, 1], ease: ['hold', 'hold', 'back'] });
      return {
        // the apprentice's snowman bows a little too deep
        looks: cub
          ? [[0, 'rest'], [160, 'tight'], [620, 'right'], [860, 'tight'], [1040, 'right'], [1440, 'glad'], [1860, 'wide'], [2420, 'down'], [2760, 'glad'], [3080, 'rest']]
          : [[0, 'rest'], [160, 'tight'], [620, 'right'], [860, 'tight'], [1040, 'right'], [1440, 'glad'], [1760, 'right'], [2000, 'shut'], [2360, 'glad'], [3060, 'rest']],
        parts: {
          ...spell(stage, [560, 960, 1340]),
          head: { at: [0, 200, 560, 700, 960, 1100, 1340, 1500, 1780, 2020, 2240, 2460, 2700, 2960], rot: [0, -3, 3, 5, 2, 6, 2, 5, 5, cub ? 6 : 10, cub ? 7 : 10, 3, 2, 0], ty: [0, 1, 0, 0, 0, 0, 0, 0, 0, cub ? -1 : 4, cub ? 0 : 4, 0, 0, 0] },
          hat: { at: [0, 1780, 2020, 2240, 2460, 2620], rot: [0, 0, cub ? -5 : 7, cub ? -3 : 7, -2, 0] },
        },
        front: (
          <Bit ox={122} oy={58} t={{ at: [0, 560, 561, 2540, 2800, 2900], o: [0, 0, 1, 1, 0.9, 0], sy: [1, 1, 1, 1, 0.16, 0.06], sx: [1, 1, 1, 1, 1.3, 1.5], ease: ['hold', 'hold', 'line', 'in', 'line'] }}>
            <Bit ox={122} oy={57} t={cub
              ? { at: [0, 1620, 1820, 2020, 2200], rot: [0, 0, -15, 6, 0] }
              : { at: [0, 1660, 1900, 2140, 2340, 2460], rot: [0, 0, -27, -25, 4, 0] }}>
              <Bit ox={122} oy={58} t={pop(560)}>
                <Circle cx={122} cy={47.6} r={11} fill={SNOW} />
                <Path d="M129.6 39.8 A11 11 0 0 1 122 58.6 Q131.6 52 129.6 39.8 Z" fill={SHADE} />
                <Path d="M112.6 46 L104 39.6 M106.8 41.6 L104.2 44 M131.6 46 L140.4 40.4 M137.6 42.4 L140.6 44.6" stroke="#7A5232" strokeWidth={1.8} strokeLinecap="round" />
                <Path d={dots([120, 46, 1.1], [119.6, 51, 1.1])} fill={NAVY} />
              </Bit>
              {/* its head, and its hat; the apprentice's rolls away down his back */}
              <Bit t={cub ? { at: [0, 1820, 2020, 2200, 2400, 2500], tx: [0, 0, 16, 32, 54, 60], ty: [0, 0, 2, 20, 46, 50], o: [1, 1, 1, 1, 1, 0], ease: ['line', 'line', 'line', 'in', 'line'] } : { at: [0, 2560], ty: [0, 0] }}>
                <Bit ox={122} oy={32} t={cub ? { at: [0, 1820, 2440], rot: [0, 0, 420], ease: ['line', 'in'] } : { at: [0, 2560], rot: [0, 0] }}>
                  <Bit ox={122} oy={39} t={pop(960)}>
                    {stage === 3 ? <Path d={dots([116.4, 26.4, 3], [127.8, 26.4, 3])} fill={SNOW} /> : null}
                    <Circle cx={122} cy={32} r={8} fill={SNOW} />
                    <Path d={dots([118.2, 31, 1.15], [124.4, 31, 1.15])} fill={NAVY} />
                    <Path d="M121 33 L112.6 35 L121 36 Z" fill="#F0906E" />
                  </Bit>
                  <Bit ox={122} oy={26} t={pop(1340)}>
                    <Path d="M114.6 26.6 C115 17 121 10 131 7 C127.6 13 128.4 19 129.2 26.6 Z" fill={NAVY} />
                    <Path d="M109.6 26.4 Q122 31 134.4 26.4 Q122 22.6 109.6 26.4 Z" fill="#1A2450" />
                    <Path d="M114.8 24.4 Q122 27 129 24.4" stroke={GOLD} strokeWidth={2} fill="none" />
                    {stage === 3 ? <Path d="M116 24.6 L117.6 19 L119.4 25.2 Z M120 25.4 L122 17.6 L124 25.4 Z M124.8 25.2 L126.6 19 L128.2 24.6 Z" fill="#DDF3FF" /> : null}
                    <Circle cx={131.6} cy={6.8} r={2.5} fill={SNOW} />
                  </Bit>
                </Bit>
              </Bit>
            </Bit>
          </Bit>
        ),
      };
    },
  },

  joy: {
    says: 'Throws his hat in the air, and the northern lights come out to see',
    ms: 3100,
    frames: [560, 1320, 2080],
    scene: ({ stage }) => {
      const sway = (at: number, by: number): Track => ({ at: [0, at, at + 620, at + 1220, 2560, 2980], o: [0, 0, 1, 1, 1, 0], tx: [-by, -by, by * 0.4, -by * 0.5, by * 0.6, by], sy: [0.2, 0.2, 1.06, 0.94, 1.04, 0.8], ease: ['hold', 'out', 'soft', 'soft', 'soft'] });
      return {
        looks: [[0, 'rest'], [160, 'shut'], [420, 'up'], [1000, 'glad'], [2860, 'rest']],
        parts: {
          all: { at: [0, 240, 420, 600, 720, 980, 1060, 1180], ty: [0, 1.6, -9, 0, 0, 0, 0, 0], sy: [1, 0.95, 1.03, 0.96, 1, 1, 0.97, 1], ease: ['soft', 'out', 'in', 'soft', 'line', 'soft', 'soft'] },
          head: { at: [0, 240, 420, 620, 960, 1040, 1180, 1500, 1820, 2140, 2460, 2700], ty: [0, 4.6, -4, -2, -1, 3.6, 0, 0, 0, 0, 0, 0], rot: [0, 3, -5, -3, 0, 0, 0, -5, 5, -5, 4, 0] },
          hat: {
            at: [0, 240, 420, 660, 960, 1040, 1150, 1260],
            ty: [0, 2, -16, -36, 0, 1.6, -1, 0],
            rot: [0, 0, -10, 15, 0, 0, 0, 0],
            sy: [1, 0.9, 1.06, 1, 1.02, 0.84, 1.05, 1],
            ease: ['soft', 'out', 'out', 'in', 'out', 'soft', 'soft'],
          },
          mouth: { at: [0, 400, 2640], o: [1, 0, 1], ease: 'hold' },
          pawL: { at: [0, 260, 420, 640, 760], ty: [0, 0, -13, -11, 0], tx: [0, 0, -5, -5, 0] },
          // conducting
          staff: { at: [0, 260, 480, 820, 1180, 1500, 1820, 2140, 2400, 2560], rot: [0, 3, ...[-26, -21, -28, -20, -28, -21].map(r => r * (stage === 1 ? 1.7 : 1)), -6, 0], ty: [0, 0, -9, -9, -9, -9, -9, -9, -3, 0] },
          pawR: { at: [0, 260, 480, 2240, 2560], ty: [0, 0, -9, -9, 0] },
          shine: { at: [0, 300, 520, 2240, 2560], s: [1, 1, 1.5, 1.5, 1] },
          tail: { at: [0, 1040, 1160, 1280, 1400, 1520, 1640, 1760, 1880], rot: [0, 0, 16, -10, 16, -10, 14, -8, 0] },
        },
        behind: (
          <>
            {/* one green streak for the apprentice, two curtains for the mage, and the whole sky for the Frost Lord */}
            {stage === 1 ? null : (
              <Bit ox={100} oy={-8} t={sway(760, -7)}>
                {curtain(stage === 2 ? 52 : 20, 180, -10, 34, 2.1, '#7FC8F5')}
                {stage === 3 ? curtain(-6, 146, -19, 30, 4.2, '#B9A2F2') : null}
              </Bit>
            )}
            <Bit ox={110} oy={10} t={sway(600, 6)}>{curtain(stage === 1 ? 74 : 40, 178, stage === 1 ? 8 : 12, stage === 1 ? 28 : 44, stage === 1 ? 1.4 : 0.4, '#7FE8B4')}</Bit>
            {stage === 3 ? (
              <Bit t={{ at: [0, 900, 1300, 2500, 2900], o: [0, 0, 1, 1, 0] }}>
                <Path d={sparkle(8, -34, 4) + sparkle(44, -44, 3) + sparkle(172, -40, 4) + sparkle(160, 24, 3)} fill="#FFFFFF" />
              </Bit>
            ) : null}
          </>
        ),
        onHead: (
          <Bit ox={48} oy={72} t={{ at: [0, 399, 400, 520, 2560, 2640], o: [0, 0, 1, 1, 1, 0], sy: [0.3, 0.3, 0.4, 1, 1, 0.4] }}>
            <Path d="M42.6 71.6 Q48 73.4 53.4 71.6 Q53.4 79.6 48 80 Q42.6 79.6 42.6 71.6 Z" fill={DARK} />
            <Path d="M44.4 77 Q48 74.6 51.6 77 Q50.4 79.8 48 79.9 Q45.6 79.8 44.4 77 Z" fill="#E8837A" />
          </Bit>
        ),
      };
    },
  },
};
