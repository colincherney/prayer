// A person in a room: their pal on a cushion of their own colour. Used wherever people are shown: round the fire, along
// the foot of a question, on the hay at the end.

import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { getPet, Pet, type PetId } from '@/components/pets/registry';
import { SPRING_LAND } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';

import { paintFor } from '../../paint';
import { TINTS, type Player } from '../types';
import { nameFor } from './words';

/** "the blue lamb". Never the pal's own name. */
export const playerName = (p: Pick<Player, 'pal' | 'tint'>): string => nameFor(p.tint, getPet(p.pal as PetId).species);
/** "you", or "the blue lamb". */
export const callOut = (p: Player, me: string): string => (p.id === me ? 'you' : playerName(p));

/** How far down a pal's drawing its feet are, when it is `size` wide. */
const feetAt = (size: number): number => ((size * 260) / 240) * 0.925;
/**
 * Some pals are drawn a good deal bigger than the rest, and some smaller. Side by side the big ones would stand in
 * front of the name of whoever sits behind them, so they are brought closer together.
 */
const FIT: Partial<Record<PetId, number>> = { dragon: 0.78, frostLord: 0.74, vesper: 0.76, pig: 0.94, lamb: 1.08, dove: 1.06, donkey: 1.14, turkey: 1.16, pumpkin: 1.14, gladi: 1.4 };
/** From the top of a seat to the middle of its cushion, where the pal sits. */
export const seatAt = feetAt;
/** From the top of a seat to the foot of its cushion. */
export const seatHeight = (size: number): number => seatAt(size) + size * 0.13;

/** A slice of a log: a place that is kept for somebody. */
function Log({ size }: { size: number }) {
  const { theme } = useTheme();
  const p = paintFor(theme.isDark);
  return (
    <Svg width={size * 0.74} height={size * 0.25} viewBox="0 0 74 25">
      <Ellipse cx={38} cy={18.5} rx={33} ry={5.6} fill={p.shadow} />
      <Path d="M8 11.5 V15.5 C8 20.4 21 24 37 24 C53 24 66 20.4 66 15.5 V11.5 Z" fill={p.trunk} />
      <Ellipse cx={37} cy={11} rx={29} ry={8.4} fill={p.woodLight} />
      <Path
        d="M17.5 11 C17.5 8 26 5.8 37 5.8 C48 5.8 56.5 8 56.5 11 C56.5 14 48 16.2 37 16.2 C26 16.2 17.5 14 17.5 11 M27.5 11 C27.5 9.6 31.5 8.6 37 8.6 C42.5 8.6 46.5 9.6 46.5 11 C46.5 12.4 42.5 13.4 37 13.4 C31.5 13.4 27.5 12.4 27.5 11"
        stroke={p.wood}
        strokeWidth={1.5}
        opacity={0.75}
        fill="none"
      />
    </Svg>
  );
}

/** The cushion in somebody's own colour. It lies over the log and hides it. */
function Cushion({ tint, size }: { tint: number; size: number }) {
  const color = (TINTS[tint] ?? TINTS[0]).color;
  return (
    <Svg width={size * 0.74} height={size * 0.25} viewBox="0 0 74 25">
      <Ellipse cx={37} cy={14} rx={36} ry={10.5} fill={mixColors(color, '#1A1208', 0.34)} />
      <Ellipse cx={37} cy={11} rx={36} ry={10.5} fill={color} />
      <Ellipse cx={37} cy={9.4} rx={28} ry={6.4} fill="#FFFFFF" opacity={0.2} />
    </Svg>
  );
}

/** Comes in, `arrive` milliseconds from when it is first drawn. */
function useArrival(arrive: number | undefined, reduce: boolean, shown: SharedValue<number>, y: SharedValue<number>, squash: SharedValue<number>) {
  useEffect(() => {
    if (arrive === undefined) return;
    shown.set(withDelay(arrive, withTiming(1, { duration: reduce ? 220 : 90 })));
    if (reduce) return;
    y.set(withDelay(arrive, withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) })));
    squash.set(withDelay(arrive + 300, withSequence(withTiming(1, { duration: 70 }), withSpring(0, SPRING_LAND))));
    // (only ever when it is first drawn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * The pal and its cushion, `size` wide. Say who it is in words next to it, or on whatever holds it: a pal's own drawing
 * is labelled with its own name, so it is kept from screen readers here.
 */
export function Seat({
  pal,
  tint,
  size,
  faint,
  bare,
  arrive,
  hop = 0,
  cheer,
  kept = true,
  animated = false,
}: {
  /** Left out for an empty place: then there is only the log. */
  pal?: string;
  tint: number;
  size: number;
  /** Away: the pal can hardly be seen. */
  faint?: boolean;
  /** Still thinking: the pal sits on the log, without its cushion. That comes up under it when this turns false. */
  bare?: boolean;
  /** The pal hops in when it is first drawn, this many milliseconds from then. */
  arrive?: number;
  /** It hops each time this number changes. (Not for what it is when the pal is first drawn: that was before.) */
  hop?: number;
  /** Two slow hops one after the other, this many milliseconds from now, to cheer somebody on. */
  cheer?: number;
  /** Until an arriving pal is there, its place is kept with a log. */
  kept?: boolean;
  /** The pal blinks and breathes. For one or two on a page, not for all of them. */
  animated?: boolean;
}) {
  const reduce = useReducedMotion();
  const comes = arrive !== undefined;
  const y = useSharedValue(comes && !reduce ? -size * 0.8 : 0);
  const squash = useSharedValue(0);
  const shown = useSharedValue(comes ? 0 : 1);
  const bright = useSharedValue(faint ? 0 : 1);
  const soft = useSharedValue(bare ? 0 : 1);

  useArrival(arrive, reduce, shown, y, squash);

  const hopped = useRef(hop);
  useEffect(() => {
    if (hop === hopped.current) return;
    hopped.current = hop;
    if (reduce) return;
    y.set(withSequence(withTiming(-size * 0.2, { duration: 170, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 150, easing: Easing.in(Easing.quad) })));
    squash.set(withDelay(320, withSequence(withTiming(0.7, { duration: 60 }), withSpring(0, SPRING_LAND))));
  }, [hop, reduce, size, y, squash]);

  useEffect(() => {
    if (cheer === undefined || reduce) return;
    const up = () => withTiming(-size * 0.17, { duration: 190, easing: Easing.out(Easing.quad) });
    const down = () => withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) });
    y.set(withDelay(cheer, withSequence(up(), down(), withTiming(0, { duration: 300 }), up(), down())));
  }, [cheer, reduce, size, y]);

  useEffect(() => {
    bright.set(withTiming(faint ? 0 : 1, { duration: reduce ? 0 : 260 }));
  }, [faint, reduce, bright]);

  useEffect(() => {
    soft.set(reduce || bare ? (bare ? 0 : 1) : withSpring(1, SPRING_LAND));
  }, [bare, reduce, soft]);

  const body = useAnimatedStyle(() => ({
    opacity: shown.get() * (0.42 + 0.58 * bright.get()),
    transform: [{ translateY: y.get() }, { scaleX: 1 + 0.1 * squash.get() }, { scaleY: 1 - 0.14 * squash.get() }],
  }));
  const cushion = useAnimatedStyle(() => ({
    opacity: shown.get() * (0.42 + 0.58 * bright.get()) * Math.min(1, soft.get() * 1.6),
    transform: [{ scale: 0.55 + 0.45 * soft.get() }],
  }));

  const under = { top: seatAt(size) - size * 0.12 };
  const own = size * (FIT[pal as PetId] ?? 1);
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ width: size, height: seatHeight(size) }}>
      {!pal || bare !== undefined || (comes && kept) ? (
        <View style={[styles.under, under]}>
          <Log size={size} />
        </View>
      ) : null}
      {pal ? (
        <>
          <Animated.View style={[styles.under, under, cushion]}>
            <Cushion tint={tint} size={size} />
          </Animated.View>
          <Animated.View style={[styles.pal, { left: (size - own) / 2, top: seatAt(size) - feetAt(own) }, body]}>
            <Pet id={pal as PetId} stage={1} size={own} animated={animated} />
          </Animated.View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  under: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pal: { position: 'absolute', transformOrigin: '50% 92%' },
});
