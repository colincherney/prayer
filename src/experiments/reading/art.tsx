// Slow reading (flag slowReading): what is drawn. An open Bible on a table with a candle beside it, for the top of
// the page, and the candle by itself inside a ring that closes as the minute of rest runs out.
// Flat shapes, a lighter left side and a darker right one, a warm glow round the flame, like the rest of Labs.

import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/pets/anim';
import Svg, { Circle, Ellipse, Path, Polygon, Rect } from 'react-native-svg';

const GLOW = '#ffcf6e';
const PAGE = '#f4ecd8';
const PAGE_R = '#e4d9c0';
const COVER = '#7a3b33';
const WOOD = '#9a6844';
const WOOD_R = '#7d5436';
const DARK = '#3b2f2a';
const WAX = '#efe3cc';
const WAX_R = '#cdbe9f';
const RULE = '#b3a688';

/** The open book on its table, a ribbon down the middle, and a candle lit beside it. `gold` marks one line. */
export function ReadingDesk({ width, gold = false }: { width: number; gold?: boolean }) {
  return (
    <Svg width={width} height={(width * 126) / 240} viewBox="0 0 240 126">
      <Circle cx={198} cy={52} r={44} fill={GLOW} opacity={0.08} />
      <Circle cx={198} cy={52} r={28} fill={GLOW} opacity={0.12} />
      <Circle cx={198} cy={52} r={15} fill={GLOW} opacity={0.2} />
      {/* the table */}
      <Rect x={10} y={106} width={220} height={9} rx={3} fill={WOOD} />
      <Rect x={10} y={111} width={220} height={4} rx={2} fill={WOOD_R} />
      {/* the book: its cover showing under the pages */}
      <Ellipse cx={104} cy={108} rx={70} ry={4} fill="#000000" opacity={0.22} />
      <Polygon points="30,96 104,108 178,96 178,91 104,103 30,91" fill={COVER} />
      <Polygon points="34,92 104,103 104,50 34,39" fill={PAGE} />
      <Polygon points="104,103 174,92 174,39 104,50" fill={PAGE_R} />
      {[0, 1, 2, 3, 4].map(i => (
        <Path key={`l${i}`} d={`M44 ${50 + i * 9} L95 ${58 + i * 9}`} stroke={gold && i === 2 ? '#c8862e' : RULE} strokeWidth={gold && i === 2 ? 2.6 : 1.7} strokeLinecap="round" fill="none" />
      ))}
      {[0, 1, 2, 3, 4].map(i => (
        <Path key={`r${i}`} d={`M113 ${58 + i * 9} L${i === 4 ? 144 : 164} ${50 + i * 9 + (i === 4 ? 3.1 : 0)}`} stroke={RULE} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      ))}
      <Polygon points="101,50 107,50 107,118 104,114 101,118" fill="#c8643c" />
      {/* the candle */}
      <Ellipse cx={198} cy={106} rx={14} ry={4.4} fill={DARK} />
      <Rect x={191} y={70} width={14} height={36} fill={WAX} />
      <Rect x={198} y={70} width={7} height={36} fill={WAX_R} />
      <Ellipse cx={198} cy={70} rx={7} ry={2.4} fill={WAX} />
      <Rect x={197.4} y={63} width={1.2} height={7} fill={DARK} />
      <Ellipse cx={198} cy={56} rx={4.6} ry={9} fill="#ffb547" />
      <Ellipse cx={198} cy={58.4} rx={2.3} ry={5} fill="#ffe2a0" />
    </Svg>
  );
}

/** The candle for the minute of rest, in a ring that closes as the minute runs out. `pct` runs from 0 to 1. */
export function RestCandle({ size, pct, ring, track }: { size: number; pct: number; ring: string; track: string }) {
  const moving = useMotionEnabled(true);
  const breath = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    breath.set(0);
    breath.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(breath);
  }, [moving, breath]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * breath.get(), transform: [{ scale: 0.94 + 0.08 * breath.get() }] }));
  const r = 54;
  const round = 2 * Math.PI * r;
  const done = Math.max(0, Math.min(1, pct));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, glow]}>
        <Svg width={size} height={size} viewBox="0 0 120 120">
          <Circle cx={60} cy={50} r={40} fill={GLOW} opacity={0.08} />
          <Circle cx={60} cy={50} r={26} fill={GLOW} opacity={0.13} />
          <Circle cx={60} cy={50} r={14} fill={GLOW} opacity={0.2} />
        </Svg>
      </Animated.View>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Circle cx={60} cy={60} r={r} stroke={track} strokeWidth={3} fill="none" />
        {done > 0 ? <Circle cx={60} cy={60} r={r} stroke={ring} strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray={`${round * done} ${round}`} transform="rotate(-90 60 60)" /> : null}
        <Ellipse cx={60} cy={96} rx={17} ry={5} fill={DARK} />
        <Rect x={51} y={62} width={18} height={34} fill={WAX} />
        <Rect x={60} y={62} width={9} height={34} fill={WAX_R} />
        <Ellipse cx={60} cy={62} rx={9} ry={3} fill={WAX} />
        <Rect x={59.3} y={54} width={1.4} height={8} fill={DARK} />
        <Ellipse cx={60} cy={45} rx={5.6} ry={11} fill="#ffb547" />
        <Ellipse cx={60} cy={48} rx={2.8} ry={6} fill="#ffe2a0" />
      </Svg>
    </View>
  );
}
