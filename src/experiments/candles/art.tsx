// How a day's candle is drawn (src/experiments/candles/daily.ts says which candle a day gets).
// Flat cartoon shapes in the style of the app's pets and keepsakes: each thing is one flat colour with its right side
// in a darker one and a small white shine, no outlines and no gradients.
//
// The candle is drawn in a box 40 wide and 60 tall, standing on the box's bottom edge. The flame is not part of the
// drawing: the stand puts its own moving flame at the wick (WICK says how far down the box that is). `card` is the
// picture beside the candle's name: the box is cut to the candle, and `flame` adds a still flame to it.

import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { DayLook, MarkId, Metal, ShapeId, Wax } from './daily';

export const ART_W = 40;
export const ART_H = 60;
/** Where the top of the wax is, in the box's own units from its top. */
export const WICK: Record<ShapeId, number> = { taper: 8, pillar: 20, votive: 37, honeycomb: 15, floating: 39 };

/** The marks, each drawn around 0,0 and 8 across. */
const MARK: Record<MarkId, string> = {
  cross: 'M-1 -4 H1 V-1.7 H3.2 V0.3 H1 V4 H-1 V0.3 H-3.2 V-1.7 H-1 Z',
  star: 'M0 -4 L1 -1 L4 0 L1 1 L0 4 L-1 1 L-4 0 L-1 -1 Z',
  dove: 'M4.3 -1 L3.2 -0.5 C3.1 1.5 1.4 2.8 -0.8 2.5 L-4.2 3.1 L-3.9 0.9 L-1.6 0.3 C-2.6 -1.4 -2.4 -3.2 -1.6 -4 C-0.2 -3.4 0.8 -2.2 1 -1 C1.4 -2 2.4 -2.5 3.2 -2 C3.5 -1.8 3.7 -1.5 3.7 -1.3 Z',
  heart: 'M0 3.6 C-4.8 0.4 -4.1 -3.4 -1.9 -3.4 C-0.8 -3.4 0 -2.6 0 -1.7 C0 -2.6 0.8 -3.4 1.9 -3.4 C4.1 -3.4 4.8 0.4 0 3.6 Z',
  leaf: 'M-3.5 3.5 C-3.6 -1.6 -0.4 -3.8 3.6 -3.6 C3.8 0.6 1.6 3.6 -3.5 3.5 Z',
  fish: 'M-4 0 C-2.4 -2.8 1 -2.8 2.4 0 L4 -2 V2 L2.4 0 C1 2.8 -2.4 2.8 -4 0 Z',
};

/** A block of wax: lit on the left, in shade on the right, a melted pool on top, a shine, and the wick. */
function WaxBlock({ x, y, w, h, wax, r = 3 }: { x: number; y: number; w: number; h: number; wax: Wax; r?: number }) {
  const mid = x + w * 0.58;
  return (
    <>
      <Rect x={x} y={y} width={w} height={h} rx={r} fill={wax.base} />
      <Path d={`M${mid} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${mid} Z`} fill={wax.shade} />
      <Ellipse cx={x + w / 2} cy={y + 1.7} rx={w / 2 - 0.4} ry={1.8} fill={wax.pool} />
      <Rect x={x + w * 0.16} y={y + 5} width={Math.max(1.2, w * 0.12)} height={Math.max(1.6, Math.min(8, h * 0.3))} rx={0.6} fill="#FFFFFF" opacity={0.5} />
      <Rect x={x + w / 2 - 0.6} y={y - 2.4} width={1.2} height={3.2} rx={0.6} fill="#2A1A14" />
    </>
  );
}

/** A flat dish, saucer or foot: its body, and the lit edge along its top. */
function Plate({ x, y, w, h, metal }: { x: number; y: number; w: number; h: number; metal: Metal }) {
  return (
    <>
      <Rect x={x} y={y} width={w} height={h} rx={h / 2} fill={metal.base} />
      <Rect x={x} y={y} width={w} height={h * 0.46} rx={h * 0.23} fill={metal.hi} />
    </>
  );
}

function Body({ look }: { look: DayLook }) {
  const { wax, metal } = look;
  switch (look.shape.id) {
    case 'taper':
      return (
        <>
          <Plate x={10.5} y={55} w={19} h={5} metal={metal} />
          <Rect x={17.6} y={45} width={4.8} height={11} fill={metal.base} />
          <Rect x={17.6} y={45} width={2} height={11} fill={metal.hi} />
          <Rect x={13.5} y={41} width={13} height={5} rx={2.2} fill={metal.base} />
          <Rect x={13.5} y={41} width={13} height={2.3} rx={1.15} fill={metal.hi} />
          <WaxBlock x={16.6} y={WICK.taper} w={6.8} h={34} wax={wax} r={2.4} />
        </>
      );
    case 'pillar':
      return (
        <>
          <Plate x={6} y={55.5} w={28} h={4.5} metal={metal} />
          <WaxBlock x={11.5} y={WICK.pillar} w={17} h={36.5} wax={wax} />
        </>
      );
    case 'votive':
      return (
        <>
          <Plate x={8} y={56.4} w={24} h={3.6} metal={metal} />
          <WaxBlock x={13} y={WICK.votive} w={14} h={19.6} wax={wax} />
          {/* the glass, in front of the wax and of the flame's foot */}
          <Rect x={10} y={30} width={20} height={27} rx={4} fill="#BFE0F0" opacity={0.26} />
          <Rect x={10} y={30} width={20} height={2.6} rx={1.3} fill="#DCEFF7" opacity={0.6} />
          <Rect x={12.2} y={34.5} width={1.6} height={13} rx={0.8} fill="#FFFFFF" opacity={0.5} />
        </>
      );
    case 'honeycomb':
      return (
        <>
          <Plate x={6.5} y={55.5} w={27} h={4.5} metal={metal} />
          <WaxBlock x={13} y={WICK.honeycomb} w={14} h={41.5} wax={wax} />
          {/* the comb: rows of cells, set half a step apart, leaving the shine clear */}
          {[23, 28, 33, 38, 43, 48].map((y, row) =>
            (row % 2 ? [17.8, 22.2] : [15.6, 20, 24.4])
              .filter(x => y > 29 || x > 17)
              .map(x => <Circle key={`${y}:${x}`} cx={x} cy={y} r={1.25} fill="#3A2410" opacity={0.17} />),
          )}
        </>
      );
    default:
      return (
        <>
          <Path d="M4 45 Q4.6 60 20 60 Q35.4 60 36 45 Z" fill={metal.base} />
          <Ellipse cx={20} cy={45} rx={16} ry={3.4} fill={metal.hi} />
          <Ellipse cx={20} cy={45.3} rx={13.4} ry={2.4} fill="#7FB2D6" />
          <WaxBlock x={14.5} y={WICK.floating} w={11} h={6.6} wax={wax} r={2.6} />
        </>
      );
  }
}

/** The seal at the candle's foot, with the day's mark on it. */
function Seal({ look }: { look: DayLook }) {
  const cy = look.shape.id === 'floating' ? 53 : 54.4;
  return (
    <>
      <Circle cx={20.5} cy={cy + 0.5} r={4.6} fill="#D8C59F" />
      <Circle cx={20} cy={cy} r={4.4} fill="#FBF2DF" />
      <G transform={`translate(20 ${cy}) scale(0.72)`}>
        <Path d={MARK[look.mark.id]} fill="#8A4B33" />
      </G>
    </>
  );
}

/**
 * One day's candle, `width` points across. On the stand the box is exactly the candle's own 40 by 60. With `card`
 * the box starts just above the wick instead, or above the flame and its halo when `flame` is on, so a short candle
 * is not drawn under a lot of empty space.
 */
export const DayCandleArt = memo(function DayCandleArt({ look, width, card, flame }: { look: DayLook; width: number; card?: boolean; flame?: boolean }) {
  const wick = WICK[look.shape.id];
  const lit = !!card && !!flame;
  const y0 = card ? wick - (lit ? 27 : 5) : 0;
  return (
    <Svg width={width} height={(width * (ART_H - y0)) / ART_W} viewBox={`0 ${y0} ${ART_W} ${ART_H - y0}`}>
      {lit ? (
        <>
          <Circle cx={20} cy={wick - 11} r={15} fill="#F4B860" opacity={0.12} />
          <Circle cx={20} cy={wick - 11} r={9.5} fill="#F4B860" opacity={0.16} />
          <Path d={`M20 ${wick - 22} C23 ${wick - 16} 25.6 ${wick - 12.4} 25.6 ${wick - 7.6} C25.6 ${wick - 3.6} 23 ${wick - 1} 20 ${wick - 1} C17 ${wick - 1} 14.4 ${wick - 3.6} 14.4 ${wick - 7.6} C14.4 ${wick - 12.4} 17 ${wick - 16} 20 ${wick - 22} Z`} fill="#F4B860" />
          <Path d={`M20 ${wick - 14} C21.6 ${wick - 10.6} 22.8 ${wick - 9} 22.8 ${wick - 6.2} C22.8 ${wick - 3.8} 21.5 ${wick - 2.4} 20 ${wick - 2.4} C18.5 ${wick - 2.4} 17.2 ${wick - 3.8} 17.2 ${wick - 6.2} C17.2 ${wick - 9} 18.4 ${wick - 10.6} 20 ${wick - 14} Z`} fill="#FFF1C9" />
        </>
      ) : null}
      <Body look={look} />
      <Seal look={look} />
    </Svg>
  );
});
