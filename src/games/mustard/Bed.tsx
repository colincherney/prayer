// Mustard Seed: the garden bed and what grows in it. Each plant is one view that slides, pops and shrinks by its
// transform alone, so its drawing is never drawn a second time, and nothing at all runs while nothing moves.
// (With "reduce motion" on, Reanimated goes straight to where each of these animations ends.)

import React, { memo, useEffect } from 'react';
import { type AccessibilityActionEvent, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { EASE_OUT, enterFade, SPRING_LAND } from '@/components/saint/motion';

import { LEAVE, SLIDE } from '../motion';
import { paintFor } from '../paint';
import { cornerOf, PlantTile } from './plants';
import { DIRS, labelOf, placeOf, type Show, SIDE } from './rules';

/** When what two plants became is there to be seen: as they meet. */
export const MEET = SLIDE.duration - 20;
/** When the new seed comes up: after that, or nobody would see it come. */
const PLANTED = MEET + 90;

/** The front board of the bed, which shows below it. */
const FRONT = 7;
/**
 * Where everything goes in a bed that may be up to `width` wide, with `side` plots along each side. All whole numbers, so
 * that the edges are crisp.
 */
export function bedOf(width: number, side = SIDE) {
  const small = width < 310;
  const rim = small ? 7 : 10;
  const gap = side > SIDE ? (small ? 4 : 6) : small ? 5 : 7;
  const plot = Math.max(1, Math.floor((width - rim * 2 - gap * (side + 1)) / side));
  const size = rim * 2 + gap * (side + 1) + plot * side;
  return { rim, gap, plot, step: plot + gap, start: rim + gap, width: size, height: size + FRONT };
}

/** The empty bed: a wooden frame, and its plots of dug soil. */
const Wood = memo(function Wood({ width, side, dark }: { width: number; side: number; dark: boolean }) {
  const b = bedOf(width, side);
  const p = paintFor(dark);
  const inside = b.width - b.rim * 2;
  const round = cornerOf(b.plot) + b.gap;
  const plots = Array.from({ length: side * side }, (_, i) => ({ x: b.start + (i % side) * b.step, y: b.start + Math.floor(i / side) * b.step }));
  const u = b.plot / 64;
  // a few clods in each plot, a little different from one to the next
  const clods = plots
    .map(({ x, y }, i) => {
      const s = i % 3;
      return `M${x + (14 + s * 7) * u} ${y + 24 * u} q${5 * u} ${-4 * u} ${10 * u} 0 M${x + (36 - s * 5) * u} ${y + 43 * u} q${6 * u} ${-4.6 * u} ${12 * u} 0`;
    })
    .join(' ');
  return (
    <Svg width={b.width} height={b.height}>
      <Rect x={0} y={FRONT} width={b.width} height={b.width} rx={round + b.rim} fill={p.woodShade} />
      <Rect x={0} y={0} width={b.width} height={b.width} rx={round + b.rim} fill={p.woodLight} />
      <Path
        d={`M${b.width * 0.14} ${b.rim * 0.36} H${b.width * 0.36} M${b.width * 0.46} ${b.rim * 0.62} H${b.width * 0.66} M${b.width * 0.16} ${b.width - b.rim * 0.38} H${b.width * 0.38} M${b.width * 0.52} ${b.width - b.rim * 0.62} H${b.width * 0.84}`}
        stroke={p.wood}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
      <Rect x={b.rim} y={b.rim} width={inside} height={inside} rx={round} fill={p.soilShade} />
      <Rect x={b.rim} y={b.rim + 3} width={inside} height={inside - 3} rx={round} fill={p.soilLight} />
      {plots.map(({ x, y }, i) => (
        <Rect key={i} x={x} y={y} width={b.plot} height={b.plot} rx={cornerOf(b.plot)} fill={p.soil} />
      ))}
      <Path d={clods} stroke={p.soilLight} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      {[0, 1, 2, 3].map(i => {
        // a peg in each corner of the frame
        const edge = (round + b.rim) * 0.34;
        return <Circle key={i} cx={i % 2 ? b.width - edge : edge} cy={i > 1 ? b.width - edge : edge} r={b.rim * 0.2} fill={p.woodLine} />;
      })}
    </Svg>
  );
});

/** The stone that stays where it is: drawn on a 64 by 64 board, like the plants, with the light from the upper left. */
const Stone = memo(function Stone({ size, dark }: { size: number; dark: boolean }) {
  const p = paintFor(dark);
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Ellipse cx={33} cy={51} rx={25} ry={5.4} fill={p.soilShade} />
      <Path d="M9 47 C6 37 11 24 21 18.5 C31 13 46 16 52 26 C57 34 58 44 54 49 C51 52.6 43 53 33 53 C22 53 11.500 53.400 9 47 Z" fill={p.stone} />
      <Path d="M52 26 C57 34 58 44 54 49 C51 52.600 43 53 33 53 C22 53 11.500 53.400 9 47 C8.700 46 8.500 45 8.400 44 C20 49.500 38 47 45 36 C48.400 30.600 48.600 24.800 46.600 20 C48.800 21.600 50.700 23.700 52 26 Z" fill={p.stoneShade} />
      <Path d="M17.500 30.500 C19 26.400 22 23.400 26 21.800" stroke="#FFFBF2" strokeOpacity={dark ? 0.35 : 0.75} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M30 30 L33.400 34.600 L31.600 39.400" stroke={p.stoneShade} strokeWidth={1.900} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* a little green has found a place beside it */}
      <Path d="M50 54 C49.600 50.400 48.800 48.200 47.200 46.400 M51.800 54 C51.900 50 52.600 47.400 54.200 45 M53.600 54 C54.300 51.200 55.600 49.400 57.400 48.400" stroke={p.leafLight} strokeWidth={1.900} strokeLinecap="round" fill="none" />
    </Svg>
  );
});

/** Sliding, for somebody whose screen is read out to them: a swipe belongs to the screen reader then. */
const ACTIONS = DIRS.map(name => ({ name, label: `Slide everything ${name}` }));

const Plant = memo(function Plant({ id, at, from, stage, how, first, side, plot, step, onAct }: Show & { side: number; plot: number; step: number; onAct: (e: AccessibilityActionEvent) => void }) {
  const begin = from ?? at;
  const x = useSharedValue((begin % side) * step);
  const y = useSharedValue(Math.floor(begin / side) * step);
  // how wide and how tall it is drawn, standing on the soil, and whether it is there to be seen
  const sx = useSharedValue(how === 'seed' ? 0.35 : how === 'join' ? 1.12 : 1);
  const sy = useSharedValue(how === 'seed' ? 0.35 : how === 'join' ? 0.78 : 1);
  const seen = useSharedValue(how === 'seed' || how === 'join' ? 0 : 1);

  useEffect(() => {
    x.set(withTiming((at % side) * step, SLIDE));
    y.set(withTiming(Math.floor(at / side) * step, SLIDE));
  }, [at, side, step, x, y]);

  useEffect(() => {
    const shown = (ms: number, to: number) => withDelay(ms, withTiming(to, { duration: 1 }));
    if (how === 'join') {
      // two have met: flat for a moment, and then up out of the soil. The first of its kind ever rises highest.
      const up = { duration: 90, easing: EASE_OUT };
      seen.set(shown(MEET, 1));
      sx.set(withDelay(MEET, withSequence(withTiming(0.96, up), withSpring(1, SPRING_LAND))));
      sy.set(withDelay(MEET, withSequence(withTiming(first ? 1.25 : 1.12, up), withSpring(1, SPRING_LAND))));
    } else if (how === 'seed') {
      // first what was done, and then what the garden adds to it
      seen.set(shown(PLANTED, 1));
      sx.set(withDelay(PLANTED, withSpring(1, SPRING_LAND)));
      sy.set(withDelay(PLANTED, withSpring(1, SPRING_LAND)));
    } else if (how === 'into') {
      // there until the new one has covered it
      seen.set(shown(MEET + 20, 0));
    } else if (how === 'away') {
      sx.set(withTiming(0.2, LEAVE));
      sy.set(withTiming(0.2, LEAVE));
      seen.set(withTiming(0, LEAVE));
    } else {
      const on = { duration: 90, easing: EASE_OUT };
      seen.set(1);
      sx.set(withTiming(1, on));
      sy.set(withTiming(1, on));
    }
  }, [how, first, seen, sx, sy]);

  const style = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ translateX: x.get() }, { translateY: y.get() }, { scaleX: sx.get() }, { scaleY: sy.get() }] }));
  const gone = how === 'into' || how === 'away';
  return (
    <Animated.View
      accessible={!gone}
      accessibilityRole="image"
      accessibilityLabel={labelOf({ id, at, stage }, side)}
      accessibilityActions={ACTIONS}
      onAccessibilityAction={onAct}
      accessibilityElementsHidden={gone}
      importantForAccessibility={gone ? 'no-hide-descendants' : 'yes'}
      aria-hidden={gone}
      style={[styles.plant, { width: plot, height: plot, zIndex: gone ? 1 : how === 'join' ? 3 : 2 }, style]}>
      <PlantTile stage={stage} size={plot} />
    </Animated.View>
  );
});

/** The bed, up to `width` wide, with everything in `show` growing in it, and its stone if it has one. */
export function Bed({ width, side, stone, dark, show, label, onAct }: { width: number; side: number; stone?: number; dark: boolean; show: readonly Show[]; label: string; onAct: (e: AccessibilityActionEvent) => void }) {
  const b = bedOf(width, side);
  return (
    <View style={{ width: b.width, height: b.height }}>
      <View accessible accessibilityRole="image" accessibilityLabel={label} accessibilityHint="Its actions slide everything one way." accessibilityActions={ACTIONS} onAccessibilityAction={onAct}>
        <Wood width={width} side={side} dark={dark} />
      </View>
      <View style={{ position: 'absolute', left: b.start, top: b.start }}>
        {stone === undefined ? null : (
          // (it is somewhere else in each new garden)
          <Animated.View
            key={`stone ${stone}`}
            entering={enterFade()}
            exiting={FadeOut.duration(LEAVE.duration)}
            accessible
            accessibilityRole="image"
            accessibilityLabel={`The stone, ${placeOf(stone, side)}`}
            style={{ position: 'absolute', left: (stone % side) * b.step, top: Math.floor(stone / side) * b.step }}>
            <Stone size={b.plot} dark={dark} />
          </Animated.View>
        )}
        {show.map(t => (
          <Plant key={t.id} {...t} side={side} plot={b.plot} step={b.step} onAct={onAct} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plant: { position: 'absolute', left: 0, top: 0, transformOrigin: '50% 100%' },
});
