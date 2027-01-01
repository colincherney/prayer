// The Quests page: the lantern that hangs from every signpost. Lighting it is how a quest is finished here, so it is the
// same one everywhere, and the light it throws is the brightest thing on the road.

import React, { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { Light } from './light';

/** The lantern alone, hung by its ring at (0, 0) of a box 32 wide and 48 tall. */
function Body({ light, lit }: { light: Light; lit?: boolean }) {
  const glass = lit ? '#FFD88A' : light.dark ? '#5D6C86' : '#DCE4DF';
  const glassDark = lit ? '#FFC062' : light.dark ? '#4C5A74' : '#C2CFCB';
  return (
    <Svg width={32} height={48} viewBox="0 0 32 48">
      <Circle cx={16} cy={3.4} r={2.6} stroke={light.iron} strokeWidth={1.8} fill="none" />
      <Path d="M7 15Q8.500 7 16 6Q23.500 7 25 15Z" fill={light.iron} />
      <Path d="M17 6.100Q23.500 7.200 25 15H19.500Q19.500 9 17 6.100Z" fill={light.ironLight} opacity={0.6} />
      <Path d="M7.500 15H24.500L26.500 38H5.500Z" fill={glass} />
      <Path d="M19 15H24.500L26.500 38H20.500Z" fill={glassDark} />
      {lit ? (
        <>
          <Ellipse cx={16} cy={28} rx={6.400} ry={8.600} fill={light.heart} opacity={0.75} />
          <Path d="M16 17.500C20 22.500 21.500 26 20.300 29.400C19.400 32 17.800 33 16 33C14.200 33 12.600 32 11.700 29.400C10.500 26 12 22.500 16 17.500Z" fill={light.flame} />
          <Path d="M16 24C18 26.500 18.600 28.300 18 30C17.500 31.300 16.900 31.800 16 31.800C15.100 31.800 14.500 31.300 14 30C13.400 28.300 14 26.500 16 24Z" fill={light.heart} />
        </>
      ) : (
        <Path d="M16 33V28.500" stroke={light.iron} strokeWidth={1.600} strokeLinecap="round" />
      )}
      <Path d="M13 33H19V36.500H13Z" fill={lit ? '#F6E3B8' : light.stoneLight} />
      <Path d="M9.800 15L8.300 38M22.200 15L23.700 38" stroke={light.iron} strokeWidth={1.500} />
      <Rect x={4} y={36.500} width={24} height={5.500} rx={2.200} fill={light.iron} />
      <Path d="M17 36.500H25.800Q28 36.500 28 38.700V39.800Q28 42 25.800 42H17Z" fill={light.ironLight} opacity={0.6} />
      <Path d="M7.500 13.800H24.500" stroke={light.ironLight} strokeWidth={2.400} strokeLinecap="round" />
    </Svg>
  );
}

/** How far the light of a lantern reaches. It is so soft that it can be drawn at half its size and made larger. */
const REACH = 92;
const LARGER = 2;

/** A lantern whose ring is at (x, y). It lights once `lit` is true: first the flame, then the glow around it. */
export const Lantern = memo(function Lantern({ x, y, lit, light, still, scale = 1 }: { x: number; y: number; lit: boolean; light: Light; still: boolean; scale?: number }) {
  const flame = useSharedValue(lit ? 1 : 0);
  const halo = useSharedValue(lit ? 1 : 0);
  const was = useRef(lit);
  // (nothing is drawn for a light that has not been on yet)
  const [drawn, setDrawn] = useState(lit);
  if (lit && !drawn) setDrawn(true);
  useEffect(() => {
    if (was.current === lit) return;
    was.current = lit;
    if (still) {
      flame.set(lit ? 1 : 0);
      halo.set(lit ? 1 : 0);
      return;
    }
    flame.set(withTiming(lit ? 1 : 0, { duration: 160 }));
    // (it flares up a little, and settles)
    halo.set(lit ? withSequence(withTiming(1.35, { duration: 260 }), withTiming(1, { duration: 420 })) : withTiming(0, { duration: 200 }));
  }, [lit, still, flame, halo]);
  const flameStyle = useAnimatedStyle(() => ({ opacity: flame.get() }));
  const haloStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, halo.get()) * light.glow, transform: [{ scale: LARGER * (0.6 + 0.4 * halo.get()) }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: x - 16 * scale, top: y - 3 * scale, width: 32 * scale, height: 48 * scale }}>
      {drawn ? (
        <Animated.View style={[{ position: 'absolute', left: 16 * scale - REACH / LARGER, top: 28 * scale - REACH / LARGER, width: (REACH * 2) / LARGER, height: (REACH * 2) / LARGER }, haloStyle]}>
          <Svg width={(REACH * 2) / LARGER} height={(REACH * 2) / LARGER} viewBox="0 0 100 100">
            <Defs>
              <RadialGradient id="lanternGlow" cx={50} cy={50} r={50} gradientUnits="userSpaceOnUse">
                <Stop offset={0} stopColor={light.warm} stopOpacity={0.85} />
                <Stop offset={0.3} stopColor={light.warm} stopOpacity={0.42} />
                <Stop offset={1} stopColor={light.warm} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={50} cy={50} r={50} fill="url(#lanternGlow)" />
          </Svg>
        </Animated.View>
      ) : null}
      <View style={[styles.body, { transform: [{ scale }] }]}>
        <Body light={light} />
        {drawn ? (
          <Animated.View style={[StyleSheet.absoluteFill, flameStyle]}>
            <Body light={light} lit />
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  body: { width: 32, height: 48, transformOrigin: [0, 0, 0] },
});
