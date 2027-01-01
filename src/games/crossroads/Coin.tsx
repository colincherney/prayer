// Crossroads, in a room: when as many people want to go one way as another, a coin is tossed. It goes up, turns over a
// few times, and lands with an arrow on top that points the way.

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { SPRING_LAND } from '@/components/saint/motion';

import type { Turn } from './road';

const GOLD = '#E9BE55';
const EDGE = '#B98A2C';
const LIGHT = '#F6DC93';
const MARK = '#8A6118';

/** How long the coin is in the air, in milliseconds. */
export const TOSS = 1150;
/** How many times it turns from one side to the other. An even number, so that the arrow is on top when it lands. */
const FLIPS = 6;

const TURNED: Record<Turn, number> = { left: -90, on: 0, right: 90 };

function Side({ size, turn }: { size: number; turn: Turn | null }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Circle cx={24} cy={25.2} r={21.5} fill={EDGE} />
      <Circle cx={24} cy={23.4} r={21.5} fill={GOLD} />
      <Circle cx={24} cy={23.4} r={17.6} fill="none" stroke={LIGHT} strokeWidth={1.8} />
      {turn ? (
        <G transform={`rotate(${TURNED[turn]} 24 23.4)`}>
          <Path d="M24 11.5 L33 21.5 H27.4 V34.5 H20.6 V21.5 H15 Z" fill={MARK} stroke={MARK} strokeWidth={1.6} strokeLinejoin="round" />
        </G>
      ) : (
        // the other side is a sheep, which would like to go home
        <G>
          <Circle cx={18} cy={17} r={4.6} fill={LIGHT} />
          <Circle cx={24} cy={14.6} r={5} fill={LIGHT} />
          <Circle cx={30} cy={17} r={4.6} fill={LIGHT} />
          <Ellipse cx={24} cy={25} rx={7.6} ry={9} fill={MARK} />
          <Ellipse cx={14.6} cy={22.4} rx={3.6} ry={2.2} fill={MARK} />
          <Ellipse cx={33.4} cy={22.4} rx={3.6} ry={2.2} fill={MARK} />
          <Circle cx={21.2} cy={23.6} r={1.2} fill={LIGHT} />
          <Circle cx={26.8} cy={23.6} r={1.2} fill={LIGHT} />
        </G>
      )}
    </Svg>
  );
}

/** Tossed when it is first drawn, `wait` milliseconds from then. */
export function Coin({ turn, size = 46, high = 40, wait = 0 }: { turn: Turn; size?: number; high?: number; wait?: number }) {
  const reduce = useReducedMotion();
  const half = useSharedValue(reduce ? FLIPS : 0);
  const up = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    half.set(withDelay(wait, withTiming(FLIPS, { duration: TOSS, easing: Easing.out(Easing.quad) })));
    up.set(
      withDelay(
        wait,
        withSequence(
          withTiming(1, { duration: TOSS * 0.44, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: TOSS * 0.44, easing: Easing.in(Easing.quad) }),
          withTiming(0.16, { duration: 90, easing: Easing.out(Easing.quad) }),
          withSpring(0, SPRING_LAND),
        ),
      ),
    );
    // (once)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const flies = useAnimatedStyle(() => ({ transform: [{ translateY: -high * up.get() }] }));
  const front = useAnimatedStyle(() => {
    const c = Math.cos(Math.PI * half.get());
    return { opacity: c >= 0 ? 1 : 0, transform: [{ scaleY: Math.max(0.06, c) }] };
  });
  const back = useAnimatedStyle(() => {
    const c = -Math.cos(Math.PI * half.get());
    return { opacity: c > 0 ? 1 : 0, transform: [{ scaleY: Math.max(0.06, c) }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ width: size, height: size }, flies]}>
      <Animated.View style={[StyleSheet.absoluteFill, back]}>
        <Side size={size} turn={null} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, front]}>
        <Side size={size} turn={turn} />
      </Animated.View>
      <View />
    </Animated.View>
  );
}
