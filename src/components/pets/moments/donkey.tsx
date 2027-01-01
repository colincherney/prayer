'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Ellipse, G, Path } from 'react-native-svg';

import { dots } from '../lyingParts';
import { Bit, love, note, puff, swings, zzz } from './kit';
import type { PalMoments } from './types';

// Noel the donkey. Long ears, longer patience, and a voice that only a friend could love. His drawing is DonkeyLying in
// lyingEvent.tsx: star, tail, body, head, earL, earR, eyes, mouth, scarf. (Parts inside his head count in the numbers of
// his standing art: an ear turns about (80, 74) and (120, 74).)

const COAT = '#A89A8C';
const PALE = '#D8CFC4';
const DARK = '#4A3228';
const TONGUE = '#E8837A';

/** His right ear once more, on top of his face, for when it falls over his eye. */
const flopped = (baby: boolean) => (
  <G transform="translate(-24 -5.8) scale(0.7)">
    <Ellipse cx={124} cy={44} rx={10} ry={baby ? 24 : 28} fill={COAT} rotation={10} originX={124} originY={44} />
    <Ellipse cx={124} cy={46} rx={4.6} ry={baby ? 16 : 20} fill={PALE} rotation={10} originX={124} originY={46} />
  </G>
);

/** His mouth wide open. */
const SONG = (
  <>
    <Path d="M37.5 78 Q46 74.6 54.5 78 Q54 91 46 91.4 Q38 91 37.5 78 Z" fill={DARK} />
    <Path d="M40.6 86 Q46 81.6 51.4 86 Q50 90.9 46 91 Q42 90.9 40.6 86 Z" fill={TONGUE} />
    <Path d="M41.6 77 H50.4 V80 H41.6 Z" fill="#FFF8EC" />
  </>
);

export const DONKEY: PalMoments = {
  habit: {
    says: 'Has an ear fall over his eye, and blows it back up',
    ms: 3200,
    frames: [620, 1420, 2200],
    scene: ({ stage }) => ({
      looks: [[0, 'rest'], [440, 'wide'], [700, 'up'], [1000, 'tight'], [1180, 'up'], [1640, 'tight'], [2060, 'wide'], [2400, 'glad'], [3040, 'rest']],
      parts: {
        earR: { at: [0, 260, 2960], o: [1, 0, 1], ease: 'hold' },
        earL: { at: [0, 440, 560, 700, 2040, 2160, 2300, 2460], rot: [0, 0, -14, 0, 0, -18, 8, 0] },
        head: { at: [0, 260, 480, 620, 960, 1060, 1200, 1620, 1880, 1960, 2120, 2400, 2640], rot: [0, -3, 5, 3, 3, -1, 3, 5, 6, -7, -2, 0, 0], ty: [0, 0, 2, 1, 2, -1, 1, 3, 4, -4, 0, 0, 0] },
        mouth: { at: [0, 960, 1160, 1640, 2080], o: [1, 0, 1, 0, 1], ease: 'hold' },
        tail: { at: [0, 480, 640, 820, 2060, 2220, 2400], rot: [0, 0, 12, 0, 0, 16, 0] },
      },
      onHead: (
        <>
          {/* blowing: first a little, then with both cheeks full */}
          <Bit ox={46} oy={82} t={{ at: [0, 959, 960, 1080, 1160], o: [0, 0, 1, 1, 0], s: [0.6, 0.6, 0.7, 1, 0.8] }}>
            <Ellipse cx={47} cy={81.6} rx={2.4} ry={2} fill={DARK} />
          </Bit>
          <Bit ox={46} oy={80} t={{ at: [0, 1639, 1640, 1900, 1960, 2080], o: [0, 0, 1, 1, 1, 0], s: [0.7, 0.7, 0.8, 1.2, 0.9, 0.8] }}>
            <Path d={dots([30, 78, 5.4], [62, 78, 5.4])} fill="#E8998A" opacity={0.75} />
            <Ellipse cx={47} cy={81.6} rx={3} ry={2.6} fill={DARK} />
          </Bit>
          <Bit ox={60} oy={46} t={{ at: [0, 259, 260, 430, 520, 620, 700, 1040, 1160, 1380, 1460, 1540, 1960, 2120, 2260, 2400, 2540, 2959, 2960], o: [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0], rot: [0, 0, 0, -183, -164, -178, -173, -173, -108, -181, -167, -173, -173, 24, -12, 6, 0, 0, 0], ease: ['hold', 'hold', 'in', 'soft', 'soft', 'soft', 'line', 'out', 'in', 'soft', 'soft', 'line', 'out', 'soft', 'soft', 'soft', 'line', 'hold'] }}>
            {flopped(stage === 1)}
          </Bit>
        </>
      ),
      front: (
        <>
          {puff(54, 76, 1000, 8, -16, '#F4F7FA', 0.8)}
          {puff(54, 76, 1930, 14, -34, '#F4F7FA', 1.3)}
        </>
      ),
    }),
  },

  sleep: {
    says: 'Goes to sleep one ear at a time',
    ms: 3200,
    frames: [720, 1360, 2560],
    scene: () => ({
      looks: [[0, 'rest'], [180, 'half'], [1260, 'shut'], [2420, 'wink'], [2760, 'shut'], [3080, 'rest']],
      parts: {
        earL: { at: [0, 420, 660, 780, 880, 2340, 2440, 2560, 2680, 3000, 3160], rot: [0, 0, -84, -72, -78, -78, 8, -6, 0, 0, 0], ease: ['soft', 'in', 'soft', 'soft', 'line', 'out', 'soft', 'soft', 'line', 'line'] },
        earR: { at: [0, 920, 1160, 1280, 1380, 2860, 3120], rot: [0, 0, 84, 72, 78, 78, 0], ease: ['soft', 'in', 'soft', 'soft', 'line', 'soft'] },
        head: { at: [0, 420, 660, 780, 920, 1160, 1280, 1500, 1900, 2300, 2440, 2760, 3100], rot: [0, 0, -5, -4, -4, 3, 2, 1, 1, 1, -4, -2, 0], ty: [0, 1, 2, 2, 2, 4.5, 4, 5.5, 4, 5.5, 2, 2, 0] },
        body: { at: [0, 1260, 1620, 1980, 2340, 2700, 3100], sy: [1, 1, 1.05, 1, 1.05, 1, 1], sx: [1, 1, 1.01, 1, 1.01, 1, 1] },
      },
      front: <>{zzz(74, 30, 1400, 2960, { many: 3 })}</>,
    }),
  },

  play: {
    says: 'Puts out his tongue for a snowflake, and gets it on the nose',
    ms: 3200,
    frames: [760, 1560, 2260],
    scene: () => {
      const flake = (r: number) => [0, 60, 120].map(a => { const [c, s] = [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]; return `M${(-c).toFixed(1)} ${(-s).toFixed(1)}L${c.toFixed(1)} ${s.toFixed(1)}`; }).join('');
      return {
        looks: [[0, 'rest'], [120, 'up'], [1160, 'nose'], [1820, 'tight'], [2240, 'wide'], [2560, 'glad'], [3060, 'rest']],
        parts: {
          head: { at: [0, 260, 600, 1100, 1180, 1340, 1700, 1840, 1960, 2060, 2120, 2260, 2460, 2700], rot: [0, -7, -9, -8, -3, -1, -1, -7, -10, -11, 9, 2, 0, 0], ty: [0, -2, -3, -3, 0, 0, 0, -3, -5, -5, 6, -1, 0, 0] },
          earL: { at: [0, 300, 1160, 1260, 1380, 2060, 2130, 2260, 2400, 2560], rot: [0, -12, -12, 12, 0, 0, -56, 20, -8, 0] },
          earR: { at: [0, 300, 1160, 1260, 1380, 2060, 2130, 2260, 2400, 2560], rot: [0, 12, 12, -12, 0, 0, 56, -20, 8, 0] },
          mouth: { at: [0, 300, 1240, 2080, 2280], o: [1, 0, 1, 0, 1], ease: 'hold' },
          scarf: { at: [0, 2060, 2160, 2320, 2480], rot: [0, 0, -34, 12, 0] },
          tail: { at: [0, 2060, 2160, 2320, 2480], rot: [0, 0, -18, 10, 0] },
        },
        onHead: (
          <>
            <Bit ox={46} oy={81} t={{ at: [0, 299, 300, 420, 1180, 1240], o: [0, 0, 1, 1, 1, 0], sy: [0.2, 0.2, 0.2, 1, 1, 0.3] }}>
              <Path d="M40.6 81 H51.4 Q51.4 84 46 84 Q40.6 84 40.6 81 Z" fill={DARK} />
              <Path d="M42.4 82.4 H49.6 V88 Q49.6 91.6 46 91.6 Q42.4 91.6 42.4 88 Z" fill={TONGUE} />
              <Path d="M46 83 V88" stroke="#CF6A62" strokeWidth={1} strokeLinecap="round" />
            </Bit>
            <Bit ox={46} oy={83} t={{ at: [0, 2079, 2080, 2140, 2280], o: [0, 0, 1, 1, 0], s: [0.4, 0.4, 0.6, 1, 0.5] }}>
              <Ellipse cx={46} cy={83.4} rx={4.4} ry={4} fill={DARK} />
            </Bit>
          </>
        ),
        front: (
          <>
            {/* a few small ones, for company */}
            <Bit t={{ at: [0, 200, 1500, 2700, 2900], o: [0, 0.8, 0.8, 0.8, 0], ty: [-10, 0, 62, 118, 128], tx: [0, 2, -5, 4, 5], ease: 'line' }}>
              <Path d={dots([12, -46, 2], [88, -30, 1.7], [124, -52, 2.1], [160, -36, 1.6])} fill="#EAF4FA" />
            </Bit>
            <Bit t={{ at: [0, 60, 400, 760, 1160, 2080, 2130, 2420, 2780], o: [0, 1, 1, 1, 1, 1, 1, 1, 0], tx: [66, 66, 30, 62, 44.5, 44.5, 42, 6, -12], ty: [-52, -52, -10, 30, 70, 70, 68, 34, 16], ease: ['hold', 'line', 'line', 'soft', 'line', 'line', 'out', 'line'] }}>
              <Bit ox={0} oy={0} t={{ at: [0, 1160, 2080, 2780], rot: [0, 160, 166, 520] }}>
                <Path d={flake(6.4)} stroke="#8CC4E6" strokeWidth={2.6} strokeLinecap="round" />
                <Path d={flake(6)} stroke="#F4FAFF" strokeWidth={1.1} strokeLinecap="round" />
              </Bit>
            </Bit>
            {puff(38, 80, 2110, -24, 4, '#F4F7FA', 1.1)}
          </>
        ),
      };
    },
  },

  joy: {
    says: 'Sings one hee and one haw, and the star joins in',
    ms: 2700,
    frames: [560, 1240, 1980],
    scene: ({ stage }) => {
      const wag = swings(420, 140, 11, -12, 16);
      return {
        looks: [[0, 'rest'], [160, 'shut'], [440, 'tight'], [820, 'glad'], [1060, 'tight'], [1620, 'glad'], [2520, 'rest']],
        parts: {
          head: { at: [0, 220, 380, 500, 760, 900, 1020, 1120, 1480, 1620, 1900, 2100], rot: [0, 4, 5, -15, -13, 0, -3, 10, 9, 0, 0, 0], ty: [0, 2, 3, -8, -7, 0, -3, 4, 3, 0, 0, 0] },
          earL: { at: [0, 360, 500, 760, 900, 1100, 1480, 1620, 1760, 1900], rot: [0, 6, -40, -34, 6, -62, -56, 10, -6, 0] },
          earR: { at: [0, 360, 500, 760, 900, 1100, 1480, 1620, 1760, 1900], rot: [0, -6, 40, 34, -6, 62, 56, -10, 6, 0] },
          mouth: { at: [0, 420, 820, 1040, 1560], o: [1, 0, 1, 0, 1], ease: 'hold' },
          all: { at: [0, 380, 500, 660, 1000, 1120, 1300, 1680, 1840, 1980, 2100], ty: [0, 0, -4, 0, 0, 0, 0, 0, -8, 0, 0], sy: [1, 0.98, 1.02, 1, 1, 0.97, 1, 0.96, 1.03, 0.97, 1], ease: ['soft', 'out', 'in', 'soft', 'soft', 'soft', 'soft', 'out', 'in', 'soft'] },
          tail: { at: wag.at, rot: wag.v },
          scarf: { at: [0, 380, 520, 760], rot: [0, 0, -26, 0] },
          star: { at: [0, 420, 540, 760, 1040, 1180, 1480, 1700, 1880, 2100, 2400], s: [1, 1, 1.4, 1, 1, 1.5, 1, 1, 1.55, 1.1, 1], rot: [0, 0, 40, 90, 90, 140, 180, 180, 260, 360, 360] },
        },
        onHead: (
          <>
            <Bit ox={46} oy={78} t={{ at: [0, 419, 420, 520, 620, 740, 820], o: [0, 0, 1, 1, 1, 1, 0], sx: [0.7, 0.7, 0.8, 1.15, 1.05, 1.15, 0.6], sy: [0.2, 0.2, 0.2, 0.6, 0.5, 0.6, 0.2] }}>{SONG}</Bit>
            <Bit ox={46} oy={78} t={{ at: [0, 1039, 1040, 1140, 1260, 1380, 1480, 1560], o: [0, 0, 1, 1, 1, 1, 1, 0], sx: [0.6, 0.6, 0.6, 1, 0.94, 1, 0.94, 0.6], sy: [0.2, 0.2, 0.2, 1.2, 1.05, 1.2, 1.05, 0.2] }}>{SONG}</Bit>
          </>
        ),
        front: (
          <>
            {note(14, 44, 500, '#B5DCC6', -7)}
            {note(8, 78, 1120, '#F7DFA0', -7, 1.25)}
            {stage === 1 ? note(84, 26, 760, '#F7DFA0', 7, 0.9) : null}
            {love(82, 22, 1540, 1, '#F2A9A0', 7)}
            {stage === 1 ? null : (
              <Bit ox={136} oy={stage === 3 ? 22 : 26} t={{ at: [0, 1700, 1880, 2300], o: [0, 0, 0.9, 0], s: [0.6, 0.6, 1, 1.5], ease: ['hold', 'out', 'out'] }}>
                <Path d={[0, 45, 90, 135, 180, 225, 270, 315].map(a => { const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; const y = stage === 3 ? 22 : 26; return `M${(136 + c * 19).toFixed(1)} ${(y + s * 19).toFixed(1)}L${(136 + c * 25).toFixed(1)} ${(y + s * 25).toFixed(1)}`; }).join('')} stroke="#F7DFA0" strokeWidth={2.2} strokeLinecap="round" />
              </Bit>
            )}
          </>
        ),
      };
    },
  },
};
