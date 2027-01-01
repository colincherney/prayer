// The top of the page: somebody standing under a cloth, your pal beside them, and five candles. Each clue lights a
// candle. A wrong name makes them shake their head under there, and when it is over the cloth flies off.

import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { keyframe } from '@/components/pets/anim';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { EASE_OUT, SPRING_LAND } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';

import { shakeHead } from '../motion';
import { Pal } from '../ui';
import { Drawing, widthOf } from './Drawing';
import { cloth, feet, person, shadow } from './drawing';
import { lookOf } from './looks';
import { CLUES } from './rules';

const CLOTH = cloth();
const GROUND = { day: shadow(false), night: shadow(true) };
// The feet that show under the cloth are the same for everybody: they are no clue.
const TOES = feet(1);
/** How long the cloth takes to come off, once it starts. */
const LIFT_MS = 820;
/** A breath between the last tap and the cloth, so that the name can sink in. */
const LIFT_AFTER = 280;
/** How far off the cloth is when the person under it is drawn: just high enough to hide the top of their head. */
const SEEN = 0.34;
/** When the face comes out. Everything that is glad about it happens then. */
export const FACE_MS = LIFT_AFTER + LIFT_MS * 0.75;
/** When the whole of that is over and the page can go on. */
export const LIFTED_MS = LIFT_AFTER + LIFT_MS + 250;
/** How long your pal looks up at the cloth: once up, and down again. */
const LOOK_MS = 1600;

/* ------------------------------ the candles ------------------------------ */

const WAX = { light: '#F0D7A2', shade: '#DDBB7B', rim: '#F9E9C6' };
const CANDLES = [
  { x: 11, h: 24 },
  { x: 27.5, h: 37 },
  { x: 44, h: 49 },
  { x: 60.5, h: 33 },
  { x: 77, h: 21 },
] as const;
const SHELF = { w: 88, h: 84 };

function Flame({ on, x, top, k }: { on: boolean; x: number; top: number; k: number }) {
  const reduce = useReducedMotion();
  const lit = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    lit.set(reduce ? (on ? 1 : 0) : on ? withDelay(120, withSpring(1, SPRING_LAND)) : withTiming(0, { duration: 160 }));
  }, [on, reduce, lit]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, lit.get() * 2), transform: [{ scale: lit.get() }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: (x - 15) * k, top: (top - 25) * k, width: 30 * k, height: 30 * k, transformOrigin: '50% 80%' }, style]}>
      <Svg width={30 * k} height={30 * k} viewBox="0 0 30 30">
        <Ellipse cx={15} cy={16} rx={14} ry={14} fill="#F4B860" opacity={0.12} />
        <Ellipse cx={15} cy={16} rx={10} ry={10.5} fill="#F4B860" opacity={0.16} />
        <Path d="M15 3.5 C19.5 10 21 13.5 21 17 A6 6 0 0 1 9 17 C9 13.5 10.5 10 15 3.5 Z" fill="#F2A33C" />
        <Path d="M15 11 C17.2 14 18 15.8 18 17.8 A3 3.2 0 0 1 12 17.8 C12 15.8 12.8 14 15 11 Z" fill="#FFF1C9" />
      </Svg>
    </Animated.View>
  );
}

/** Five candles on a little shelf. As many are lit as there are clues out. */
function Candles({ lit, k }: { lit: number; k: number }) {
  const { theme } = useTheme();
  return (
    <View style={{ width: SHELF.w * k, height: SHELF.h * k }}>
      <Svg width={SHELF.w * k} height={SHELF.h * k} viewBox={`0 0 ${SHELF.w} ${SHELF.h}`} style={StyleSheet.absoluteFill}>
        <Ellipse cx={SHELF.w / 2} cy={82} rx={SHELF.w / 2} ry={2} fill={theme.isDark ? '#000000' : '#3C3219'} opacity={theme.isDark ? 0.24 : 0.16} />
        {CANDLES.map(({ x, h }) => {
          const top = 76 - h;
          return (
            <React.Fragment key={x}>
              <Path d={`M${x} ${top + 1} L${x} ${top - 5}`} stroke="#5C4A3F" strokeWidth={1.8} strokeLinecap="round" />
              <Rect x={x - 6} y={top} width={12} height={h} rx={3} fill={WAX.light} />
              <Path d={`M${x + 2} ${top + 1} H${x + 3} A3 3 0 0 1 ${x + 6} ${top + 4} V76 H${x + 2} Z`} fill={WAX.shade} />
              <Ellipse cx={x} cy={top + 1.6} rx={5.4} ry={1.8} fill={WAX.rim} />
            </React.Fragment>
          );
        })}
        <Rect x={0} y={75} width={SHELF.w} height={6} rx={3} fill="#A8743A" />
        <Rect x={6} y={80} width={6} height={4} rx={1.5} fill="#8A5A35" />
        <Rect x={SHELF.w - 12} y={80} width={6} height={4} rx={1.5} fill="#8A5A35" />
      </Svg>
      {CANDLES.map(({ x, h }, i) => (
        <Flame key={x} on={i < lit} x={x} top={76 - h} k={k} />
      ))}
    </View>
  );
}

/* ------------------------------ the person ------------------------------ */

/** The cloth, and everything it does. `lift` goes from 0 (on) to 1 (gone). */
function Cloth({ height, lift, lifted, misses, out }: { height: number; lift: SharedValue<number>; lifted: boolean; misses: number; out: number }) {
  const reduce = useReducedMotion();
  // it falls over them as the page opens
  const fall = useSharedValue(reduce || lifted ? 0 : 1);
  const shake = useSharedValue(0);
  const puff = useSharedValue(1);
  const [start] = useState({ misses, out });
  useEffect(() => {
    fall.set(withSpring(0, { damping: 13, stiffness: 150, mass: 0.8 }));
  }, [fall]);
  useEffect(() => {
    if (reduce || misses === start.misses) return;
    shake.set(shakeHead(4));
  }, [misses, start, reduce, shake]);
  useEffect(() => {
    if (reduce || out === start.out) return;
    puff.set(withSequence(withTiming(1.035, { duration: 120, easing: EASE_OUT }), withSpring(1, SPRING_LAND)));
  }, [out, start, reduce, puff]);
  const style = useAnimatedStyle(() => {
    const p = lift.get();
    if (reduce) return { opacity: 1 - p, transform: [] };
    return {
      opacity: keyframe(p, [0, 0.6, 1], [1, 1, 0]) * (1 - 0.6 * Math.max(0, fall.get())),
      transform: [
        { translateY: keyframe(p, [0, 0.22, 1], [0, 2, -0.95 * height]) - 34 * fall.get() },
        { rotate: `${shake.get() + keyframe(p, [0, 0.22, 1], [0, 0, 11])}deg` },
        { scaleX: keyframe(p, [0, 0.22, 1], [1, 1.04, 0.84]) },
        { scaleY: keyframe(p, [0, 0.22, 1], [1, 0.95, 1.08]) * puff.get() },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: '50% 96%' }, style]}>
      <Drawing shapes={CLOTH} height={height} />
    </Animated.View>
  );
}

/** Somebody under their cloth, by themselves. */
export function Guest({ name, height, lifted, misses, out }: { name: string; height: number; lifted: boolean; misses: number; out: number }) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const standing = useMemo(() => person(lookOf(name)), [name]);
  const lift = useSharedValue(lifted ? 1 : 0);
  useEffect(() => {
    if (!lifted) lift.set(0);
    else if (lift.get() === 0) lift.set(withDelay(LIFT_AFTER, withTiming(1, { duration: reduce ? 260 : LIFT_MS, easing: Easing.linear })));
  }, [lifted, reduce, lift]);
  // Until the cloth is on its way, all there is to see are the feet: a hat or a staff might stick out.
  const body = useAnimatedStyle(() => ({
    opacity: lift.get() > SEEN ? 1 : 0,
    transform: [{ translateY: reduce ? 0 : keyframe(lift.get(), [0, 0.45, 0.72, 1], [0, 0, -9, 0]) }],
  }));
  const shoes = useAnimatedStyle(() => ({ opacity: lift.get() > SEEN ? 0 : 1 }));
  return (
    <View pointerEvents="none" style={{ width: widthOf(height), height }}>
      <View style={StyleSheet.absoluteFill}><Drawing shapes={theme.isDark ? GROUND.night : GROUND.day} height={height} /></View>
      <Animated.View style={[StyleSheet.absoluteFill, shoes]}><Drawing shapes={TOES} height={height} /></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, body]}><Drawing shapes={standing} height={height} /></Animated.View>
      <Cloth height={height} lift={lift} lifted={lifted} misses={misses} out={out} />
    </View>
  );
}

/* ------------------------------ all of it ------------------------------ */

/** `tall` is the height of the person; everything else goes by it. */
export function Stage({
  name,
  tall,
  out,
  misses,
  lifted,
  won,
  nudges,
  placed,
  onPoke,
}: {
  name: string;
  tall: number;
  out: number;
  misses: number;
  /** The cloth is off, or coming off. */
  lifted: boolean;
  won: boolean;
  /** Goes up when your pal is to hop along with a joke. */
  nudges: number;
  /** They stand in a picture (Courtyard.tsx), and need nothing behind them here. */
  placed?: boolean;
  /** Somebody tapped the cloth. */
  onPoke: () => void;
}) {
  const { theme } = useTheme();
  const k = tall / 152;
  // Your pal looks up at the cloth when there is something new to wonder about, and then settles.
  const [settled, setSettled] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setSettled(out), LOOK_MS);
    return () => clearTimeout(t);
  }, [out]);
  // ... and hops when the face comes out, which is also when the hand feels it: most of all for a name found early.
  // (A page opened on somebody already met is no surprise.)
  const reduce = useReducedMotion();
  const [opened] = useState(lifted);
  const [surprise, setSurprise] = useState(0);
  useEffect(() => {
    if (!lifted || opened) return;
    const t = setTimeout(() => {
      setSurprise(1);
      if (!won) softHaptic();
      else if (out <= 2) prayerHaptic();
      else authHaptic('success');
    }, reduce ? LIFT_AFTER + 200 : FACE_MS);
    return () => clearTimeout(t);
  }, [lifted, opened, won, out, reduce]);
  return (
    <View style={styles.stage}>
      {/* a soft half-round behind them all: a cream lamb and a cream robe can hardly be seen on cream paper */}
      {placed ? null : (
        <Svg pointerEvents="none" width="100%" height={tall * 0.9} viewBox="0 0 100 100" preserveAspectRatio="none" style={styles.back}>
          <Path d="M0 100 A50 100 0 0 1 100 100 Z" fill={mixColors(theme.bg, '#7C86D6', theme.isDark ? 0.16 : 0.24)} />
        </Svg>
      )}
      <View style={[styles.side, { alignItems: 'flex-end' }]}>
        <Pal bare size={Math.round(108 * k)} watching={!lifted && settled !== out} hop={surprise + nudges} cheer={won ? surprise : 0} />
      </View>
      <View>
        <View accessible={lifted} accessibilityLabel={lifted ? name : undefined}>
          <Guest name={name} height={tall} lifted={lifted} misses={misses} out={out} />
        </View>
        {/* laid over them, not around them: a button that stops being one is a new thing on the web, and they would jump */}
        {lifted ? null : (
          <Pressable
            onPress={onPoke}
            accessibilityRole="button"
            accessibilityLabel={`Somebody under a cloth. ${out} of ${CLUES} clues told.`}
            style={StyleSheet.absoluteFill}
          />
        )}
      </View>
      <View style={styles.side} accessible accessibilityLabel={`${out} of ${CLUES} candles lit`}>
        <View style={{ marginLeft: 8 * k }}>
          <Candles lit={out} k={k} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  side: { flex: 1, alignItems: 'flex-start' },
  back: { position: 'absolute', left: 0, bottom: 0 },
});
