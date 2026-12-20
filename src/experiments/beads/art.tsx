// How the beads are drawn on the Prayer sets screen: flat cartoon shapes in the style of the app's pets and
// keepsakes (design reference: the "Saint Central Pets" boards, where a round thing is one flat colour, a darker
// crescent underneath and a small white shine, with no outlines and no gradients).
//
// Round beads are plain views, not drawings: three coloured circles each. There can be nineteen on screen at once,
// and views cost the phone nothing to move. Only the cross and the medal are vector drawings.

import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import type { Bead, TraditionId } from './prayers';

export type BeadLook = {
  /** The small beads, and the darker crescent under each. */
  bead: string;
  shade: string;
  /** The large beads that mark a new part. */
  big: string;
  bigShade: string;
  cross: string;
  crossShade: string;
  cord: string;
};

const GOLD = { big: '#E8C27A', bigShade: '#C9A24B', cross: '#E8C27A', crossShade: '#C9A24B' } as const;

/** Each tradition's strand has its own colours, so it is plain at a glance whose beads these are. */
export const BEAD_LOOKS: Record<TraditionId, BeadLook> = {
  // olivewood and gold, the colours of the Olivewood Rosary keepsake
  catholic: { bead: '#9A6646', shade: '#75492F', ...GOLD, cord: '#C9A24B' },
  // a wool prayer rope with its red bead
  orthodox: { bead: '#6B7190', shade: '#4B5170', big: '#C9544A', bigShade: '#9E3B34', cross: '#6B7190', crossShade: '#4B5170', cord: '#8A90AD' },
  anglican: { bead: '#6FA9A0', shade: '#4E857D', ...GOLD, cord: '#C9A24B' },
  // the red and blue of Luther's rose
  lutheran: { bead: '#E8998A', shade: '#C97767', big: '#7FA3C7', bigShade: '#5C80A6', cross: '#E8C27A', crossShade: '#C9A24B', cord: '#C9A24B' },
  coptic: { bead: '#B5524A', shade: '#8B3A34', ...GOLD, cord: '#C9A24B' },
  shared: { bead: '#8FC6A9', shade: '#6BA588', ...GOLD, cord: '#C9A24B' },
};

/** How wide each kind of bead is drawn, in points. */
export function beadSize(kind: Bead['kind']) {
  return kind === 'small' ? 24 : kind === 'large' ? 34 : kind === 'medal' ? 38 : 52;
}

/** The four-pointed sparkle the reference art uses, drawn around 0,0 and 10 across. */
export const STAR = 'M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z';

function Round({ size, base, shade }: { size: number; base: string; shade: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: shade }}>
      {/* the lit face sits up and to the left, so the darker circle shows as a crescent below it */}
      <View style={{ position: 'absolute', left: size * 0.03, top: size * 0.02, width: size * 0.86, height: size * 0.86, borderRadius: size * 0.43, backgroundColor: base }} />
      <View style={{ position: 'absolute', left: size * 0.2, top: size * 0.17, width: size * 0.26, height: size * 0.18, borderRadius: size * 0.09, backgroundColor: '#FFFFFF', opacity: 0.55, transform: [{ rotate: '-30deg' }] }} />
    </View>
  );
}

function Cross({ size, look }: { size: number; look: BeadLook }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 52 52">
      <Rect x={21} y={4} width={13} height={46} rx={5.5} fill={look.crossShade} />
      <Rect x={7.5} y={16} width={39} height={13} rx={5.5} fill={look.crossShade} />
      <Rect x={19} y={2} width={13} height={46} rx={5.5} fill={look.cross} />
      <Rect x={5.5} y={14} width={39} height={13} rx={5.5} fill={look.cross} />
      <Rect x={22} y={5.5} width={3.2} height={7} rx={1.6} fill="#FFFFFF" opacity={0.6} />
      <Rect x={9} y={17} width={7} height={3.2} rx={1.6} fill="#FFFFFF" opacity={0.45} />
    </Svg>
  );
}

function Medal({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 38 38">
      <Circle cx={19} cy={4} r={2.6} stroke="#AEB6C6" strokeWidth={1.8} fill="none" />
      <Ellipse cx={19.9} cy={22.2} rx={13} ry={15} fill="#AEB6C6" />
      <Ellipse cx={19} cy={21.2} rx={12.2} ry={14.2} fill="#E3E8F0" />
      <Path d="M19 13.5 V28.5 M14 18.5 H24" stroke="#98A1B4" strokeWidth={2.6} strokeLinecap="round" />
      <Ellipse cx={13.6} cy={14.4} rx={3} ry={1.9} fill="#FFFFFF" opacity={0.8} rotation={-32} originX={13.6} originY={14.4} />
    </Svg>
  );
}

/** One bead, drawn once and never again: nothing about it changes as the strand moves. */
export const BeadArt = memo(function BeadArt({ kind, look }: { kind: Bead['kind']; look: BeadLook }) {
  const size = beadSize(kind);
  if (kind === 'cross') return <Cross size={size} look={look} />;
  if (kind === 'medal') return <Medal size={size} />;
  return kind === 'large' ? <Round size={size} base={look.big} shade={look.bigShade} /> : <Round size={size} base={look.bead} shade={look.shade} />;
});
