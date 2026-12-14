// The well (flag theWell): the stone well with its little roof, in two layers so the bucket and the falling stone can
// pass between its far side and its near side; the bucket; and the stones. Flat fills, no outlines.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { GrassTuft, NOOK, Sparkle } from '@/experiments/art';
import { type Weight } from '@/experiments/well/cares';

/** The well is drawn in a box this size. Everything that moves around it is placed with these numbers. */
export const WELL = {
  w: 200,
  h: 220,
  /** The inside edge of the rim: what a stone falls through. */
  mouth: { cx: 100, cy: 140, rx: 54, ry: 13 },
  /** The outside edge of the rim. */
  rim: { rx: 68, ry: 18 },
  water: { cx: 100, cy: 145 },
  /** Where the rope leaves the winch. */
  winchY: 78,
  /** The top of the bucket's handle, hanging in sight and lowered out of it. */
  bucketUp: 92,
  bucketDown: 152,
};

const STONE_LIGHT = '#B3ADA2';
const STONE_DARK = '#6D6860';
const INSIDE = '#0A0F1E';
const WATER = '#1A2748';

// How far the near edge of the round wall dips at x, so rows of stones follow the curve.
const sag = (x: number) => WELL.rim.ry * Math.sqrt(Math.max(0, 1 - ((x - 100) / WELL.rim.rx) ** 2));

/** Everything behind the bucket: the shadow on the grass, posts, winch, roof, and the far side of the rim. */
export function WellBack({ w }: { w: number }) {
  return (
    <Svg width={w} height={(w * WELL.h) / WELL.w} viewBox={`0 0 ${WELL.w} ${WELL.h}`}>
      <Ellipse cx={100} cy={198} rx={84} ry={13} fill="#000000" opacity={0.28} />
      {/* posts */}
      <Rect x={41} y={60} width={10} height={84} rx={2} fill={NOOK.wood} />
      <Rect x={149} y={60} width={10} height={84} rx={2} fill={NOOK.woodDark} />
      {/* the winch, with a few turns of rope and its crank */}
      <Rect x={46} y={70} width={108} height={9} rx={4.5} fill={NOOK.woodLight} />
      <Rect x={92} y={69} width={16} height={11} rx={3} fill="#C9B48E" />
      <Path d="M97 69 V80 M103 69 V80" stroke="#A8936B" strokeWidth={1.4} />
      <Path d="M159 74.5 H170 V86" stroke={NOOK.woodDark} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* the roof */}
      <Path d="M22 64 L100 20 L178 64 Z" fill={NOOK.roof} stroke={NOOK.roof} strokeWidth={5} strokeLinejoin="round" />
      <Path d="M100 20 L178 64 H100 Z" fill={NOOK.roofShade} stroke={NOOK.roofShade} strokeWidth={5} strokeLinejoin="round" />
      <Path d="M100 17.5 V66.5" stroke={NOOK.roof} strokeWidth={0.1} />
      {/* the rim, and the dark inside */}
      <Ellipse cx={100} cy={140} rx={WELL.rim.rx} ry={WELL.rim.ry} fill={STONE_LIGHT} />
      <Ellipse cx={WELL.mouth.cx} cy={WELL.mouth.cy} rx={WELL.mouth.rx} ry={WELL.mouth.ry} fill={INSIDE} />
      <Ellipse cx={WELL.water.cx} cy={WELL.water.cy} rx={45} ry={7.5} fill={WATER} />
      <Circle cx={86} cy={145} r={0.9} fill={NOOK.cream} opacity={0.75} />
      <Circle cx={112} cy={147.5} r={0.7} fill={NOOK.cream} opacity={0.6} />
    </Svg>
  );
}

/** The near side: the front of the rim and the round stone wall under it. */
export function WellFront({ w }: { w: number }) {
  const { rx, ry } = WELL.rim;
  const m = WELL.mouth;
  const tones = [NOOK.stone, STONE_LIGHT, '#A39D92', NOOK.stone, '#8F897F'];
  const blocks: React.ReactNode[] = [];
  [146, 159, 172].forEach((y0, row) => {
    const step = 22;
    for (let a = -88 + (row % 2 ? step / 2 : 0); a < 88; a += step) {
      const x1 = 100 + rx * Math.sin((Math.max(-88, a) * Math.PI) / 180) + 1;
      const x2 = 100 + rx * Math.sin((Math.min(88, a + step) * Math.PI) / 180) - 1;
      if (x2 - x1 < 2.5) continue;
      const mid = (x1 + x2) / 2;
      blocks.push(<Rect key={`${row}:${a}`} x={x1} y={y0 + sag(mid)} width={x2 - x1} height={10} rx={Math.min(3, (x2 - x1) / 2)} fill={tones[(blocks.length * 3 + row) % tones.length]} />);
    }
  });
  return (
    <Svg width={w} height={(w * WELL.h) / WELL.w} viewBox={`0 0 ${WELL.w} ${WELL.h}`}>
      {/* the wall, mortar-dark, with its stones */}
      <Path d={`M${100 - rx} 140 V182 A${rx} ${ry} 0 0 0 ${100 + rx} 182 V140 A${rx} ${ry} 0 0 1 ${100 - rx} 140 Z`} fill={STONE_DARK} />
      {blocks}
      {/* the far-from-the-moon side is in shade */}
      <Path d={`M124 ${140 + sag(124)} V${182 + sag(124)} A${rx} ${ry} 0 0 0 ${100 + rx} 182 V140 A${rx} ${ry} 0 0 1 124 ${140 + sag(124)} Z`} fill="#000000" opacity={0.16} />
      {/* the front of the rim */}
      <Path d={`M${100 - rx} 140 A${rx} ${ry} 0 0 0 ${100 + rx} 140 L${m.cx + m.rx} 140 A${m.rx} ${m.ry} 0 0 1 ${m.cx - m.rx} 140 Z`} fill={STONE_LIGHT} />
      <Path d={`M${100 - rx} 140 A${rx} ${ry} 0 0 0 ${100 + rx} 140 V143 A${rx} ${ry} 0 0 1 ${100 - rx} 143 Z`} fill="#C6C0B4" opacity={0.55} />
      <G>
        <GrassTuft x={34} y={198} />
        <GrassTuft x={164} y={201} flower />
        <GrassTuft x={58} y={204} />
      </G>
    </Svg>
  );
}

/** The bucket on its handle. `full` is the bucket coming up with something in it. */
export function Bucket({ size, full = false }: { size: number; full?: boolean }) {
  return (
    <Svg width={size} height={(size * 46) / 40} viewBox="0 0 40 46">
      {full ? (
        <>
          <Circle cx={20} cy={17} r={14} fill={NOOK.glow} opacity={0.16} />
          <Circle cx={20} cy={17} r={9} fill={NOOK.glow} opacity={0.2} />
        </>
      ) : null}
      <Path d="M7 20 Q20 -6 33 20" stroke={NOOK.woodDark} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      {full ? <Sparkle x={20} y={15} size={13} color={NOOK.goldSoft} /> : null}
      <Path d="M6 19 H34 L30.5 42 Q20 45 9.5 42 Z" fill={NOOK.woodLight} />
      <Path d="M20 19 H34 L30.5 42 Q25 43.6 20 43.6 Z" fill={NOOK.wood} opacity={0.45} />
      <Path d="M6.8 24 H33.2 L32.6 28 H7.4 Z" fill={NOOK.woodDark} />
      <Ellipse cx={20} cy={19} rx={14} ry={3} fill={full ? NOOK.goldDeep : NOOK.woodDark} />
    </Svg>
  );
}

const STONE_SHAPE: Record<Weight, { body: string; light: string; shade: string }> = {
  pebble: {
    body: 'M5 22 C3 13 10 6 20 6 C30 6 37 12 36 21 C35 29 28 33 19 33 C11 33 6 29 5 22 Z',
    light: 'M9 18 C10 12 15 9 21 9 C16 11 12 14 9 18 Z',
    shade: 'M8 27 C13 31 26 32 33 25 C31 31 25 33 19 33 C14 33 10 31 8 27 Z',
  },
  stone: {
    body: 'M4 23 C2 14 7 6 17 5 C27 3 36 8 37 18 C38 27 31 35 20 35 C11 35 5 31 4 23 Z',
    light: 'M8 17 C9 11 14 8 20 8 C15 10 11 13 8 17 Z',
    shade: 'M7 28 C13 33 27 34 35 24 C33 32 26 35 20 35 C14 35 9 33 7 28 Z',
  },
  rock: {
    body: 'M3 24 C1 15 5 7 13 5 C19 2 28 3 33 8 C38 12 39 21 36 27 C33 34 25 37 17 36 C9 36 4 31 3 24 Z',
    light: 'M7 17 C8 11 12 8 18 7 C13 10 10 13 7 17 Z',
    shade: 'M6 29 C12 34 27 35 36 25 C34 33 26 37 17 36 C12 36 8 33 6 29 Z',
  },
};

/** A stone to carry. Heavier ones are bigger and lumpier. */
export function StoneArt({ size, weight }: { size: number; weight: Weight }) {
  const s = STONE_SHAPE[weight];
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path d={s.body} fill={NOOK.stone} />
      <Path d={s.shade} fill={STONE_DARK} opacity={0.7} />
      <Path d={s.light} fill="#C9C3B8" />
    </Svg>
  );
}
