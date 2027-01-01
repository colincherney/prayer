// The moving parts of the picture: a layer that slides as far as its depth says, and the lean of what lies on the floor.
// Everything here is a transform on a finished picture, so that looking around paints nothing anew.

import React from 'react';
import { StyleSheet, View as Box, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from 'react-native-reanimated';
import Svg from 'react-native-svg';

import { STAGE, type View } from './space';

export type Camera = { cam: SharedValue<number>; view: View };

/**
 * A layer of the picture at one depth: `f` is how fast it slides and how small its things are (0.66 is the back wall).
 * Inside it, (0, 0) is the middle of the room at the top of the stage, and sizes are in points.
 */
export function Slide({ f, cam, view, children }: Camera & { f: number; children: React.ReactNode }) {
  const { w, px, top } = view;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -cam.get() * f * px }] }));
  return <Animated.View pointerEvents="none" style={[styles.pin, { left: w / 2, top }, style]}>{children}</Animated.View>;
}

/** How much a line on the floor leans, for each unit it is away from where you look: across for every unit down. */
const LEAN = (1 - STAGE.far) / STAGE.depth;

/**
 * Something painted on the floor, leaning with it as you look around: its lines all point to the same far place. (0, 0)
 * inside is the middle of the line it turns about, in points.
 *
 * The lean is a slant, and a phone's views cannot be slanted, only turned and stretched (Android draws skewX wrong). But
 * every slant is a turn, a stretch and another turn: so that is what the two views are.
 *
 * `away` is how far to the right of where you look it is, in room units.
 */
export function Lean({ away, children }: { away: SharedValue<number>; children: React.ReactNode }) {
  const parts = useDerivedValue(() => {
    const t = away.get() * LEAN;
    const a = -Math.atan(t / 2);
    const q = Math.sqrt(1 + (t * t) / 4);
    return { first: (a - Math.PI / 2) / 2, then: (a + Math.PI / 2) / 2, sx: q + t / 2, sy: q - t / 2 };
  });
  const outer = useAnimatedStyle(() => {
    const { then, sx, sy } = parts.get();
    return { transform: [{ rotate: `${then}rad` }, { scaleX: sx }, { scaleY: sy }] };
  });
  const inner = useAnimatedStyle(() => ({ transform: [{ rotate: `${parts.get().first}rad` }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.pin, outer]}>
      <Animated.View style={[styles.pin, inner]}>{children}</Animated.View>
    </Animated.View>
  );
}

/** A flat rectangle of one colour. It costs no picture. In units of the stage, inside a Slide. */
export function Slab({ px, x, y, w, h, color, r, o, style }: { px: number; x: number; y: number; w: number; h: number; color: string; r?: number; o?: number; style?: ViewStyle }) {
  return <Box style={[styles.at, { left: x * px, top: y * px, width: w * px, height: h * px, backgroundColor: color, borderRadius: r ? r * px : undefined, opacity: o }, style]} />;
}

/**
 * A small painted picture, as big as it needs to be and no bigger: every picture costs memory for all of its box.
 * `coarse`: painted this many times smaller and then enlarged, for what goes right across and has no fine lines in it
 * (1.5: nobody sees it; 4: for light and mist, which are soft anyway). Twice as coarse is a quarter of the memory.
 */
export function Bit({ px, x, y, w, h, coarse = 1, children }: { px: number; x: number; y: number; w: number; h: number; coarse?: number; children: React.ReactNode }) {
  const [left, top] = [x * px, y * px];
  const picture = (
    <Svg pointerEvents="none" width={(w * px) / coarse} height={(h * px) / coarse} viewBox={`${x} ${y} ${w} ${h}`} style={[styles.at, coarse === 1 ? { left, top } : null]}>
      {children}
    </Svg>
  );
  return coarse === 1 ? picture : <Box pointerEvents="none" style={[styles.pin, { left, top, transform: [{ scale: coarse }] }]}>{picture}</Box>;
}

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  /** A point to hang a layer on: everything in it sticks out of it, and it turns about its own corner. */
  pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] },
});
