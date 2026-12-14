// Pilgrim's map (flag pilgrimMap): the hill country at night, the road, the village and the chapel, and the markers
// that stand on the road. Flat fills, no outlines, lighter on the left and darker on the right.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Moon, NOOK, Stars } from '@/experiments/art';
import { type Road } from '@/experiments/pilgrim/road';

const HILLS = ['#1C2046', '#212550', '#262A5A', '#2B2F63', '#30356C'];
const ROAD = '#D8CCAE';
const WINDOW_DARK = '#3A3F6B';
const LEAF_LIGHT = '#3A6257';
const LEAF_DARK = '#2C4D45';
export const STONE_DARK = '#1A1E40';

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Ellipse cx={0} cy={0.5} rx={9} ry={2.4} fill="#000000" opacity={0.22} />
      <Rect x={-1.6} y={-7} width={3.2} height={7} fill={NOOK.woodDark} />
      <Path d="M-9 -6 L0 -30 L9 -6 Z" fill={LEAF_LIGHT} stroke={LEAF_LIGHT} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M0 -30 L9 -6 H0 Z" fill={LEAF_DARK} stroke={LEAF_DARK} strokeWidth={2} strokeLinejoin="round" />
    </G>
  );
}

function RoundTree({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Ellipse cx={0} cy={0.5} rx={9} ry={2.4} fill="#000000" opacity={0.22} />
      <Rect x={-1.6} y={-10} width={3.2} height={10} fill={NOOK.woodDark} />
      <Circle cx={0} cy={-18} r={10} fill={LEAF_LIGHT} />
      <Path d="M0 -28 A10 10 0 0 1 0 -8 A14 14 0 0 0 0 -28 Z" fill={LEAF_DARK} />
    </G>
  );
}

function House({ x, y, w, h, chimney }: { x: number; y: number; w: number; h: number; chimney?: boolean }) {
  return (
    <G>
      <Ellipse cx={x + w / 2} cy={y + 0.5} rx={w * 0.72} ry={3} fill="#000000" opacity={0.22} />
      {chimney ? <Rect x={x + w * 0.66} y={y - h - w * 0.42} width={4} height={9} fill={NOOK.roofShade} /> : null}
      <Rect x={x} y={y - h} width={w} height={h} fill={NOOK.plaster} />
      <Rect x={x + w / 2} y={y - h} width={w / 2} height={h} fill="#CFC6B3" />
      <Path d={`M${x - 3} ${y - h} L${x + w / 2} ${y - h - w * 0.46} L${x + w + 3} ${y - h} Z`} fill={NOOK.roof} stroke={NOOK.roof} strokeWidth={2} strokeLinejoin="round" />
      <Path d={`M${x + w / 2} ${y - h - w * 0.46} L${x + w + 3} ${y - h} H${x + w / 2} Z`} fill={NOOK.roofShade} stroke={NOOK.roofShade} strokeWidth={2} strokeLinejoin="round" />
      <Rect x={x + w * 0.16} y={y - h * 0.72} width={w * 0.22} height={h * 0.36} rx={1} fill={NOOK.glow} />
      <Rect x={x + w * 0.58} y={y - h * 0.6} width={w * 0.22} height={h * 0.6} rx={1.5} fill={NOOK.wood} />
    </G>
  );
}

/** The chapel at the top of the road. Its windows stay dark until all four milestones are reached. */
function Chapel({ cx, base, lit }: { cx: number; base: number; lit: boolean }) {
  const glass = lit ? NOOK.glow : WINDOW_DARK;
  return (
    <G transform={`translate(${cx} ${base}) scale(1.25) translate(${-cx} ${-base})`}>
      {lit ? (
        <>
          <Circle cx={cx} cy={base - 26} r={50} fill={NOOK.glow} opacity={0.08} />
          <Circle cx={cx} cy={base - 26} r={34} fill={NOOK.glow} opacity={0.1} />
        </>
      ) : null}
      <Ellipse cx={cx} cy={base + 0.5} rx={27} ry={3.6} fill="#000000" opacity={0.25} />
      {/* steeple and cross */}
      <Rect x={cx - 5} y={base - 60} width={10} height={16} fill={NOOK.plaster} />
      <Rect x={cx} y={base - 60} width={5} height={16} fill="#CFC6B3" />
      <Path d={`M${cx - 7} ${base - 60} L${cx} ${base - 71} L${cx + 7} ${base - 60} Z`} fill={NOOK.roof} stroke={NOOK.roof} strokeWidth={1.6} strokeLinejoin="round" />
      <Rect x={cx - 0.9} y={base - 82} width={1.8} height={11} fill={NOOK.gold} />
      <Rect x={cx - 3.6} y={base - 79} width={7.2} height={1.8} fill={NOOK.gold} />
      {/* nave */}
      <Rect x={cx - 19} y={base - 28} width={38} height={28} fill={NOOK.plaster} />
      <Rect x={cx} y={base - 28} width={19} height={28} fill="#CFC6B3" />
      <Path d={`M${cx - 23} ${base - 28} L${cx} ${base - 47} L${cx + 23} ${base - 28} Z`} fill={NOOK.roof} stroke={NOOK.roof} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d={`M${cx} ${base - 47} L${cx + 23} ${base - 28} H${cx} Z`} fill={NOOK.roofShade} stroke={NOOK.roofShade} strokeWidth={2.4} strokeLinejoin="round" />
      <Circle cx={cx} cy={base - 35} r={3.2} fill={glass} />
      <Path d={`M${cx - 15} ${base - 6} V${base - 15} a2.6 2.6 0 0 1 5.2 0 V${base - 6} Z`} fill={glass} />
      <Path d={`M${cx + 9.8} ${base - 6} V${base - 15} a2.6 2.6 0 0 1 5.2 0 V${base - 6} Z`} fill={glass} />
      <Path d={`M${cx - 4.6} ${base} V${base - 12} a4.6 4.6 0 0 1 9.2 0 V${base} Z`} fill={lit ? NOOK.bulb : NOOK.wood} />
    </G>
  );
}

/** The whole map behind the markers. `done` is how many of the four milestones are reached. */
export function MapScene({ w, h, road, done }: { w: number; h: number; road: Road; done: number }) {
  const k = h / 560;
  const y = (n: number) => n * k;
  const hill = (pts: number[], fill: string) => (
    <Path
      d={`M0 ${y(pts[0])} C${w * 0.22} ${y(pts[1])} ${w * 0.42} ${y(pts[2])} ${w * 0.6} ${y(pts[3])} C${w * 0.78} ${y(pts[4])} ${w * 0.9} ${y(pts[5])} ${w} ${y(pts[6])} V${h} H0 Z`}
      fill={fill}
    />
  );
  const { stops } = road;
  const cx = stops[5].x;
  return (
    <Svg width={w} height={h}>
      <Rect x={0} y={0} width={w} height={h} fill={NOOK.skyTop} />
      <Stars w={w} h={y(126)} count={28} seed={3} />
      <Moon cx={w - 42} cy={y(40)} r={11} sky={NOOK.skyTop} />
      {/* five ranges of hills, nearer ones lighter; the chapel's hill is the farthest */}
      <Path d={`M0 ${y(184)} C${w * 0.2} ${y(152)} ${w * 0.34} ${y(132)} ${w * 0.5} ${y(132)} C${w * 0.66} ${y(132)} ${w * 0.82} ${y(148)} ${w} ${y(176)} V${h} H0 Z`} fill={HILLS[0]} />
      {hill([238, 210, 232, 220, 208, 230, 218], HILLS[1])}
      {hill([322, 306, 292, 308, 324, 302, 310], HILLS[2])}
      {hill([410, 386, 404, 394, 384, 402, 392], HILLS[3])}
      {hill([492, 476, 482, 490, 498, 480, 486], HILLS[4])}
      <Pine x={w * 0.1} y={y(168)} s={0.9} />
      <RoundTree x={w * 0.9} y={y(162)} s={0.85} />
      <Pine x={w * 0.93} y={y(222)} />
      <RoundTree x={w * 0.9} y={y(312)} />
      <Pine x={w * 0.07} y={y(322)} s={1.1} />
      <Pine x={w * 0.94} y={y(398)} s={1.2} />
      <RoundTree x={w * 0.07} y={y(406)} s={1.05} />
      <RoundTree x={w * 0.93} y={y(490)} s={1.1} />
      <Pine x={w * 0.06} y={y(494)} s={1.15} />
      {/* the side path, then the road */}
      <Path d={road.bonusPath} stroke={ROAD} strokeOpacity={0.55} strokeWidth={5} strokeDasharray="1.5 9" strokeLinecap="round" fill="none" />
      <Path d={road.d} stroke="#000000" strokeOpacity={0.2} strokeWidth={17} strokeLinecap="round" fill="none" transform="translate(0 2.5)" />
      <Path d={road.d} stroke={ROAD} strokeWidth={14} strokeLinecap="round" fill="none" />
      <Path d={road.d} stroke="#E8DEC5" strokeWidth={6} strokeLinecap="round" fill="none" />
      <House x={stops[0].x - 66} y={stops[0].y + 8} w={30} h={20} chimney />
      <House x={stops[0].x + 30} y={stops[0].y + 4} w={26} h={18} />
      <House x={stops[0].x + 66} y={stops[0].y + 14} w={20} h={14} />
      <Chapel cx={cx} base={stops[5].y - 2} lit={done >= 4} />
    </Svg>
  );
}

/** A milestone on the road: a dim ring before you start, a bright one with a lamp once under way, lit gold when done. */
export function Waystone({ color, status }: { color: string; status: 'new' | 'active' | 'done' }) {
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48">
      {status === 'done' ? (
        <>
          <Circle cx={24} cy={24} r={24} fill={NOOK.glow} opacity={0.14} />
          <Circle cx={24} cy={24} r={20} fill={color} />
          <Path d="M15.5 24.5 L21.5 30 L32.5 17.5" stroke={NOOK.cream} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <Circle cx={24} cy={25.5} r={20} fill="#000000" opacity={0.2} />
          <Circle cx={24} cy={24} r={20} fill={color} opacity={status === 'new' ? 0.78 : 1} />
          <Circle cx={24} cy={24} r={status === 'new' ? 16.8 : 15} fill={STONE_DARK} />
          {status === 'active' ? (
            <>
              <Circle cx={38} cy={10} r={7} fill={NOOK.glow} opacity={0.3} />
              <Circle cx={38} cy={10} r={4} fill={NOOK.bulb} />
            </>
          ) : null}
        </>
      )}
    </Svg>
  );
}

const STAR = 'M12 2l2.6 6 6.4.6-4.8 4.3 1.4 6.3L12 16l-5.6 3.2 1.4-6.3L3 8.6 9.4 8z';

/** The bonus quest's shrine: a star on a stone. */
export function Shrine({ status }: { status: 'new' | 'active' | 'done' }) {
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48">
      {status === 'done' ? <Circle cx={24} cy={22} r={22} fill={NOOK.glow} opacity={0.16} /> : null}
      <Ellipse cx={24} cy={41} rx={13} ry={3} fill="#000000" opacity={0.25} />
      <Path d="M15 40 L17 31 H31 L33 40 Z" fill={NOOK.stone} />
      <Path d="M24 31 H31 L33 40 H24 Z" fill={NOOK.stoneShade} />
      <G transform="translate(9 3.5) scale(1.25)">
        <Path d={STAR} fill={status === 'done' ? NOOK.gold : status === 'active' ? NOOK.goldSoft : '#5A5F92'} stroke={status === 'done' ? NOOK.gold : status === 'active' ? NOOK.goldSoft : '#5A5F92'} strokeWidth={1.2} strokeLinejoin="round" />
      </G>
    </Svg>
  );
}
