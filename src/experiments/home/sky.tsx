// The sky and the hills behind the day home (flag hoursHome), for each part of the day.
// Flat fills, no outlines, in the manner of the night hill scenes.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Moon, NOOK, Stars } from '@/experiments/art';

import type { Part } from './hours';

/** Sky colours from the top of the page down to the horizon. */
export const SKY: Record<Part, string[]> = {
  dawn: ['#4B4A8F', '#8C6BA8', '#E48C9A', '#F6B47B', '#FBD591'],
  day: ['#6FAEDD', '#8CC3E8', '#AED7F0', '#CDE7F5'],
  dusk: ['#2F2A5C', '#5E3F7A', '#B4557A', '#EE8F5F', '#F7BE73'],
  night: [NOOK.skyTop, NOOK.skyMid, NOOK.skyLow],
};
/** Far hill, near hill, and the trees on it. */
export const LAND: Record<Part, [string, string, string]> = {
  dawn: ['#6B5E9C', '#3F4A78', '#2F3960'],
  day: ['#6FA884', '#4C8A68', '#3A7054'],
  dusk: ['#4A3F78', '#2E2B58', '#232246'],
  night: [NOOK.hillFar, NOOK.hillNear, '#1A1E40'],
};

/**
 * The sky. The sun is a separate piece, so it can stand between the sky and the hills.
 * `from` (a share of the height) keeps the top colour that far down, with the other bands gathered under it: the
 * day home uses it to keep one colour behind its greeting. `bare` leaves out the moon, stars and clouds.
 */
export function WindowSky({ w, h, part, from = 0, bare = false }: { w: number; h: number; part: Part; from?: number; bare?: boolean }) {
  const bands = SKY[part];
  const start = Math.max(0, Math.min(0.6, from));
  return (
    <Svg width={w} height={h}>
      <Rect width={w} height={h} fill={bands[0]} />
      {bands.slice(1).map((c, i) => {
        const y = h * start + (h * (0.74 - start) * (i + 1)) / bands.length;
        const dip = (i % 2 ? -1 : 1) * h * 0.03;
        return <Path key={c} d={`M0 ${y} Q${w / 2} ${y + dip} ${w} ${y} V${h} H0 Z`} fill={c} />;
      })}
      {part === 'night' && !bare ? (
        <>
          <Stars w={w} h={h * 0.62} count={16} seed={5} />
          <Moon cx={w * 0.7} cy={h * 0.13} r={w * 0.08} sky={bands[0]} />
        </>
      ) : null}
      {part === 'day' && !bare ? (
        <G fill="#FFFFFF" opacity={0.92}>
          <Ellipse cx={w * 0.26} cy={h * 0.26} rx={w * 0.13} ry={h * 0.035} />
          <Circle cx={w * 0.22} cy={h * 0.24} r={w * 0.055} />
          <Circle cx={w * 0.3} cy={h * 0.225} r={w * 0.07} />
          <Ellipse cx={w * 0.62} cy={h * 0.44} rx={w * 0.1} ry={h * 0.026} />
          <Circle cx={w * 0.6} cy={h * 0.425} r={w * 0.045} />
        </G>
      ) : null}
    </Svg>
  );
}

/** The sun, with two flat rings of light round it. */
export function Sun({ size, part }: { size: number; part: Part }) {
  const core = part === 'dusk' ? '#FFB36B' : part === 'day' ? '#FFF3C4' : '#FFE9A8';
  const glow = part === 'dusk' ? '#FF9A5C' : NOOK.glow;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={50} fill={glow} opacity={0.18} />
      <Circle cx={50} cy={50} r={36} fill={glow} opacity={0.3} />
      <Circle cx={50} cy={50} r={23} fill={core} />
    </Svg>
  );
}

const BIRD = 'M0 0 Q3 -3.4 6 0 Q9 -3.4 12 0 Q9 -1.4 6 1.4 Q3 -1.4 0 0 Z';
const CHAPEL_SPOT = { x: 0.2, y: 0.632 };

/**
 * The hills outside, a far chapel, trees, and birds when it is light (unless `birds` is false).
 * `chapel` says where the chapel stands on the far hill, as shares of the width and height.
 */
export function WindowLand({ w, h, part, birds = true, chapel = CHAPEL_SPOT }: { w: number; h: number; part: Part; birds?: boolean; chapel?: { x: number; y: number } }) {
  const [far, near, tree] = LAND[part];
  const y = (k: number) => h * k;
  const s = w / 170;
  const chapelLit = part === 'dawn' || part === 'dusk' || part === 'night';
  return (
    <Svg width={w} height={h}>
      <Path
        d={`M0 ${y(0.7)} C${w * 0.2} ${y(0.6)} ${w * 0.42} ${y(0.62)} ${w * 0.62} ${y(0.69)} C${w * 0.78} ${y(0.74)} ${w * 0.9} ${y(0.71)} ${w} ${y(0.66)} V${h} H0 Z`}
        fill={far}
      />
      {/* the chapel from the pilgrim's map, a long way off */}
      <G transform={`translate(${w * chapel.x} ${y(chapel.y)}) scale(${s})`}>
        <Rect x={-6} y={-9} width={12} height={10} fill={near} />
        <Path d="M-8 -9 L0 -16 L8 -9 Z" fill={tree} />
        <Rect x={-1.6} y={-23} width={3.2} height={9} fill={near} />
        <Path d="M-3 -22 L0 -28 L3 -22 Z" fill={tree} />
        {chapelLit ? <Rect x={-1.5} y={-6} width={3} height={5} rx={1.5} fill={NOOK.glow} /> : null}
      </G>
      <Path
        d={`M0 ${y(0.86)} C${w * 0.25} ${y(0.75)} ${w * 0.5} ${y(0.81)} ${w * 0.7} ${y(0.85)} C${w * 0.85} ${y(0.88)} ${w * 0.95} ${y(0.84)} ${w} ${y(0.81)} V${h} H0 Z`}
        fill={near}
      />
      <G fill={tree}>
        <Rect x={w * 0.8 - 1.2 * s} y={y(0.8)} width={2.4 * s} height={9 * s} />
        <Circle cx={w * 0.8} cy={y(0.78)} r={8 * s} />
        <Rect x={w * 0.9 - 1 * s} y={y(0.8)} width={2 * s} height={7 * s} />
        <Circle cx={w * 0.9} cy={y(0.785)} r={5.6 * s} />
        <Path d={`M${w * 0.1} ${y(0.86)} l${7 * s} ${-20 * s} l${7 * s} ${20 * s} Z`} />
      </G>
      {birds && (part === 'dawn' || part === 'day') ? (
        <G fill={part === 'day' ? '#3F5F86' : '#3A3560'}>
          <Path d={BIRD} transform={`translate(${w * 0.2} ${y(0.3)}) scale(${s})`} />
          <Path d={BIRD} transform={`translate(${w * 0.32} ${y(0.22)}) scale(${s * 0.75})`} />
        </G>
      ) : null}
    </Svg>
  );
}
