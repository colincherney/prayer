import { useIsFocused } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { paceFor, Resting, sway, useLoop, useMotionEnabled } from '@/components/pets/anim';

// Cheap scene motion. Anything that moves inside an SVG makes the whole SVG redraw, every frame, so a scene with a
// dozen falling flakes repaints the entire illustration 30-60 times a second. These pieces are plain views moved by
// native transforms instead (no redraw at all), and each layer runs off one shared clock rather than one animation
// per flake. The scene's still art goes in ordinary SVGs that are drawn once.

/**
 * One looping 0..1 clock for a whole layer. Parks at `rest` when motion is off or the screen isn't showing. It moves as
 * often as the layer's fastest piece needs (so many points a second, so much of a fade): snow 60 times a second, a mist
 * that takes half a minute to cross 24 points 15 times.
 */
function useClock(durationMs: number, animated: boolean, rest: number, speed: number, fade: number): SharedValue<number> {
  return useLoop(durationMs, 0, useMotionEnabled(animated), rest, paceFor(speed, fade));
}

function useBox() {
  const [box, setBox] = useState({ width: 0, height: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  };
  return [box, onLayout] as const;
}

/** x (0..1 of the width), radius in dp, and where in the fall it starts (0..1). */
export type Flake = [x: number, r: number, phase: number];

/** Flakes that are at the same point of the fall, and so make exactly the same move. */
function FallingFlakes({ flakes, clock, height, color }: { flakes: Flake[]; clock: SharedValue<number>; height: number; color: string }) {
  const phase = flakes[0][2];
  const style = useAnimatedStyle(() => {
    const p = (clock.get() + phase) % 1;
    return {
      // It fades only at the two ends, and is whole all the way down: a phone paints a see-through view with several
      // things in it apart from the rest first, on every frame. The flakes have the rest of it in themselves.
      opacity: Math.min(1, p / 0.06, (1 - p) / 0.06),
      transform: [{ translateY: -12 + p * (height + 24) }, { translateX: Math.sin(p * Math.PI * 4 + phase * 6) * 7 }],
    };
  });
  return (
    <Animated.View style={[styles.row, style]}>
      {flakes.map(([x, r], i) => <View key={i} style={[styles.dot, { left: `${x * 100}%`, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color, opacity: 0.95 }]} />)}
    </Animated.View>
  );
}

/** A rose petal: a leaf shape, two round corners and two pointed ones. It turns about its own middle, so each has its own view. */
function FallingPetal({ flake, clock, height, color }: { flake: Flake; clock: SharedValue<number>; height: number; color: string }) {
  const [x, r, phase] = flake;
  const style = useAnimatedStyle(() => {
    const p = (clock.get() + phase) % 1;
    return {
      opacity: 0.95 * Math.min(1, p / 0.06, (1 - p) / 0.06),
      transform: [{ translateY: -12 + p * (height + 24) }, { translateX: Math.sin(p * Math.PI * 4 + phase * 6) * 14 }, { rotate: `${(p * 540 + phase * 360) % 360}deg` }],
    };
  });
  const shape = { width: r * 2.2, height: r * 1.6, borderTopLeftRadius: r * 1.6, borderBottomRightRadius: r * 1.6, borderTopRightRadius: r * 0.2, borderBottomLeftRadius: r * 0.2 };
  return <Animated.View style={[styles.dot, { left: `${x * 100}%`, backgroundColor: color }, shape, style]} />;
}

/** The flakes by where in the fall they start. */
function inStep(flakes: Flake[]): Flake[][] {
  const rows = new Map<number, Flake[]>();
  for (const f of flakes) rows.set(f[2], [...(rows.get(f[2]) ?? []), f]);
  return [...rows.values()];
}

/**
 * Snow falling over the whole parent (or rose petals, with `petal`). One clock drives every flake; each starts at its
 * own point in the fall.
 */
export function SnowFall({ flakes, duration = 10000, color = '#FFFFFF', animated = true, petal }: { flakes: Flake[]; duration?: number; color?: string; animated?: boolean; petal?: boolean }) {
  const [box, onLayout] = useBox();
  const clock = useClock(duration, animated, 0.35, ((box.height + 24) * 1000) / duration, 0);
  const rows = useMemo(() => inStep(flakes), [flakes]);
  const falling = { clock, height: box.height, color };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" onLayout={onLayout}>
      {box.height > 0
        ? petal
          ? flakes.map((f, i) => <FallingPetal key={i} flake={f} {...falling} />)
          : rows.map((row, i) => <FallingFlakes key={i} flakes={row} {...falling} />)
        : null}
    </View>
  );
}

/** x, y (0..1 of the parent), radius in dp, and phase (0..1). */
export type Star = [x: number, y: number, r: number, phase: number];

function TwinklingStar({ star, clock, color }: { star: Star; clock: SharedValue<number>; color: string }) {
  const [x, y, r, phase] = star;
  const style = useAnimatedStyle(() => {
    const shine = 0.5 + 0.5 * Math.sin((clock.get() + phase) * Math.PI * 2);
    return { opacity: 0.25 + 0.75 * shine };
  });
  return <Animated.View style={[styles.dot, { left: `${x * 100}%`, top: `${y * 100}%`, width: r * 2, height: r * 2, borderRadius: r, backgroundColor: color }, style]} />;
}

/** Stars that twinkle (opacity only, the cheapest thing a view can animate). */
/** On Home the day and its verse stand in this corner of the picture (402 x 874): a star there would sit on the letters. */
export const clearOfWords = ({ cx, cy }: { cx: number; cy: number }) => cx >= 260 || cy <= 25 || cy >= 232;

export function Twinkles({ stars, duration = 2600, color = '#FBF4E6', animated = true }: { stars: Star[]; duration?: number; color?: string; animated?: boolean }) {
  // from 0.25 to 1 and back once a round
  const clock = useClock(duration, animated, 0.25, 0, (0.75 * Math.PI * 1000) / duration);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stars.map((s, i) => <TwinklingStar key={i} star={s} clock={clock} color={color} />)}
    </View>
  );
}

/** A small lit window or lantern. It breathes between 85% and full light, and takes `seconds` each way. */
export function WarmGlow({ width, height, seconds }: { width: number; height: number; seconds: number }) {
  const clock = useClock(seconds * 2000, true, 0, 0, (0.15 * Math.PI) / 2 / seconds);
  const style = useAnimatedStyle(() => ({ opacity: 0.85 + 0.15 * sway(clock.get()) }));
  return <Animated.View style={[{ width, height, backgroundColor: '#f5b96a' }, style]} />;
}

/**
 * Around pieces that each have a loop of their own (dust, fireflies). Back from another tab they carry on from where
 * they were; without it they would all start over, and the air would be empty for a while.
 */
export function CarryOn({ children }: { children: React.ReactNode }) {
  return <Resting on={!useIsFocused()}>{children}</Resting>;
}

/**
 * A full-size layer (usually an SVG of aurora ribbons or mist) that drifts side to side, and optionally breathes in
 * opacity. Moving the whole layer is a native transform, so the SVG inside is drawn once and never redrawn.
 */
export function DriftLayer({ children, reach = 24, duration = 28000, breathe }: {
  children: React.ReactNode;
  /** How far it drifts each way, in dp. */
  reach?: number;
  duration?: number;
  /** [lowest, highest] opacity to breathe between, once per loop. */
  breathe?: [number, number];
}) {
  const round = (2 * Math.PI * 1000) / duration;
  const clock = useClock(duration, true, 0.25, Math.abs(reach) * round, breathe ? ((breathe[1] - breathe[0]) / 2) * round : 0);
  const style = useAnimatedStyle(() => {
    const wave = Math.sin(clock.get() * Math.PI * 2);
    return {
      opacity: breathe ? breathe[0] + (breathe[1] - breathe[0]) * (0.5 + 0.5 * wave) : 1,
      transform: [{ translateX: wave * reach }],
    };
  });
  // A little wider than the screen, so the edges never show while it drifts (a negative reach drifts the other way).
  const pad = Math.abs(reach);
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: -pad, right: -pad }, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dot: { position: 'absolute', top: 0 },
  row: { position: 'absolute', top: 0, left: 0, right: 0 },
});
