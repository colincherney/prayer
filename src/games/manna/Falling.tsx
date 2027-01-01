// Manna coming down: a handful of small round flakes that drift out of the sky and over the board when the word is found.
// "I will rain bread from heaven for you" (Exodus 16:4). Once, for the one glad second, and not at all with reduced
// motion on.

import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { stream } from '../day';
import { GLAD_MS } from '../motion';

const COUNT = 18;

type Flake = { x: number; size: number; wait: number; takes: number; sway: number; pale: boolean };

function makeFlakes(): Flake[] {
  const next = stream(16); // Exodus 16; any number would do, as long as it is always the same
  return Array.from({ length: COUNT }, (_, i) => ({
    x: (i + 0.15 + next() * 0.7) / COUNT, // spread evenly, so that they never clump
    size: 10 + next() * 7,
    wait: next() * 380,
    takes: 640 + next() * 220, // (the last of them is down before the page goes on)
    sway: next() * 6,
    pale: next() < 0.5,
  }));
}

function One({ at, flake, width, from, to }: { at: SharedValue<number>; flake: Flake; width: number; from: number; to: number }) {
  const { x, size, wait, takes, sway, pale } = flake;
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (at.get() * GLAD_MS - wait) / takes));
    return {
      opacity: t < 0.12 ? t / 0.12 : t > 0.78 ? (1 - t) / 0.22 : 1,
      transform: [{ translateX: x * width + Math.sin(t * 5 + sway) * 9 }, { translateY: from + t * (to - from) }],
    };
  });
  return (
    <Animated.View style={[styles.flake, { width: size, height: size * 0.86, borderRadius: size / 2, backgroundColor: pale ? '#F3D999' : '#E6B95C' }, style]} />
  );
}

/** `from` and `to`: how far down the page they are first and last seen. */
export function Falling({ width, from, to }: { width: number; from: number; to: number }) {
  const [flakes] = useState(makeFlakes);
  const at = useSharedValue(0);
  useEffect(() => {
    at.set(withTiming(1, { duration: GLAD_MS, easing: Easing.linear }));
  }, [at]);
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
      {flakes.map((flake, i) => (
        <One key={i} at={at} flake={flake} width={width} from={from} to={to} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flake: { position: 'absolute', left: 0, top: 0 },
});
