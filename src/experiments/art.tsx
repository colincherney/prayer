// Shared drawing pieces for experiments, taken from the app's own art references so new scenes look like the rest:
//  - "Saint Central Pets" (the pet and screen designs): flat fills, no outlines, round shapes, deep navy grounds, cream
//    and gold, soft dark shadows under things, gold halo discs, four-point sparkles.
//  - "Prayer Island v2" (the isometric nook island): warm halos round every flame, two-tone faces (lighter left,
//    darker right), strings of lights, ripple rings on dark water.
// Everything here is a react-native-svg piece to put inside an <Svg>, except Twinkle, which animates on its own.

import React, { useEffect } from 'react';
import { ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/pets/anim';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

/** The reference palette. Names say what the color is used for in the references. */
export const NOOK = {
  // grounds
  night: '#0A111C',
  card: '#16202D',
  line: '#1F2B3A',
  sky: '#141B2E',
  skyTop: '#121733',
  skyMid: '#26285A',
  skyLow: '#3A2F5A',
  hillFar: '#2B2A50',
  hillNear: '#232246',
  shade: '#1A1838',
  // text and light
  cream: '#F2E9D8',
  creamSoft: '#C9C0AF',
  gold: '#F2C462',
  goldSoft: '#F7E3B5',
  goldDeep: '#D9A441',
  flame: '#FFB547',
  glow: '#FFCF6E',
  bulb: '#FFD27A',
  moon: '#F4E3B5',
  // living things
  wool: '#F7F2E8',
  blush: '#E8998A',
  ink: '#2B2420',
  sage: '#8FC6A9',
  leaf: '#6E8B4E',
  grass: '#4F7A4A',
  grassLight: '#56824F',
  // made things
  wood: '#6B4A34',
  woodLight: '#9A6844',
  woodDark: '#5A3A26',
  roof: '#7A3B33',
  roofShade: '#632E28',
  stone: '#9A948A',
  stoneShade: '#7F7A72',
  plaster: '#E4DCCB',
} as const;

/** The four-point sparkle from the pet designs, in a 20 x 20 box. */
export const SPARKLE_PATH = 'M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z';

const rand = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

/** A sparkle centered on (x, y). */
export function Sparkle({ x, y, size = 12, color = NOOK.gold, opacity = 1 }: { x: number; y: number; size?: number; color?: string; opacity?: number }) {
  return <Path d={SPARKLE_PATH} fill={color} opacity={opacity} transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 20})`} />;
}

/** The soft dark ellipse the references put under everything that stands on the ground. */
export function GroundShadow({ cx, cy, rx, opacity = 0.3 }: { cx: number; cy: number; rx: number; opacity?: number }) {
  return <Ellipse cx={cx} cy={cy} rx={rx} ry={rx / 6.5} fill="#000000" opacity={opacity} />;
}

/** A crescent moon: a cream disc with a sky-colored disc over it. */
export function Moon({ cx, cy, r, sky, color = NOOK.moon }: { cx: number; cy: number; r: number; sky: string; color?: string }) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={color} />
      <Circle cx={cx + r * 0.45} cy={cy - r * 0.36} r={r * 0.92} fill={sky} />
    </G>
  );
}

/** Small cream stars scattered over a box. The same seed always gives the same sky. */
export function Stars({ w, h, count = 24, seed = 1, color = NOOK.cream }: { w: number; h: number; count?: number; seed?: number; color?: string }) {
  return (
    <G>
      {Array.from({ length: count }, (_, i) => (
        <Circle
          key={i}
          cx={rand(seed * 17 + i * 3.1) * w}
          cy={rand(seed * 29 + i * 7.7) * h}
          r={i % 5 ? 0.9 : 1.5}
          fill={color}
          opacity={0.35 + rand(seed + i) * 0.6}
        />
      ))}
    </G>
  );
}

/** A tuft of grass and, if asked, a little dot flower, as drawn beside the lamb. Stands on (x, y). */
export function GrassTuft({ x, y, flower, color = NOOK.leaf }: { x: number; y: number; flower?: boolean; color?: string }) {
  return (
    <G>
      <Path
        d={`M${x - 9} ${y} L${x - 5} ${y - 15} L${x - 1} ${y} M${x - 1} ${y} L${x + 5} ${y - 19} L${x + 10} ${y}`}
        stroke={color}
        strokeWidth={3}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {flower ? (
        <>
          <Path d={`M${x + 18} ${y} L${x + 18} ${y - 15}`} stroke={color} strokeWidth={2} />
          <Circle cx={x + 18} cy={y - 17} r={4.5} fill={NOOK.goldSoft} />
          <Circle cx={x + 18} cy={y - 17} r={1.8} fill={NOOK.gold} />
        </>
      ) : null}
    </G>
  );
}

/**
 * A sparkle that twinkles on its own (the references' "twinkle": fades and grows, over and over). With `once` it
 * pops a single time and drifts up, for a moment of delight. It is its own small Svg, to place with `style`.
 */
export function Twinkle({ size = 14, color = NOOK.gold, delay = 0, once = false, style }: { size?: number; color?: string; delay?: number; once?: boolean; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(once ? 0 : 0.5);
  const moving = useMotionEnabled(!once);
  useEffect(() => {
    if (once) {
      p.set(withDelay(delay, withTiming(1, { duration: reduced ? 400 : 950, easing: Easing.out(Easing.quad) })));
    } else if (moving) {
      p.set(0.5);
      p.set(withDelay(delay, withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true)));
      return () => cancelAnimation(p);
    }
  }, [once, delay, reduced, moving, p]);
  const anim = useAnimatedStyle(() => {
    const v = p.get();
    if (once) {
      const opacity = v <= 0 ? 0 : v < 0.25 ? v / 0.25 : 1 - (v - 0.25) / 0.75;
      return { opacity, transform: [{ translateY: reduced ? 0 : -22 * v }, { scale: 0.6 + 0.6 * Math.min(1, v * 2) }] };
    }
    return { opacity: 0.25 + 0.75 * v, transform: [{ scale: 0.65 + 0.45 * v }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ width: size, height: size }, style, anim]}>
      <Svg width={size} height={size} viewBox="0 0 20 20">
        <Path d={SPARKLE_PATH} fill={color} />
      </Svg>
    </Animated.View>
  );
}
