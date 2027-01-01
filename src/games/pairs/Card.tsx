// One card on the board, and the hop its animal makes to the ark. Each card looks after its own turning, and is drawn
// again only when something about it changes, so that a tap costs one card and not thirty.

import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PressScale } from '@/components/saint/GroupKit';
import { EASE_OUT, SPRING_LAND } from '@/components/saint/motion';

import { arcOver, FLIP, HOP, LEAVE } from '../motion';
import { Animal } from './animals';
import { SECOND_MS } from './Ark';
import { CardBack, CardFace } from './cardArt';
import type { Spot } from './layout';
import type { AnimalId } from './rules';

/** When the second card of a pair is as good as over, and the two of them see each other. */
export const SEEN_MS = FLIP.duration - 60;
/** How far above its place on the ark an animal comes over, before it drops in. */
const CLEAR = 30;

export const Card = React.memo(function Card({
  i,
  animal,
  up,
  gone,
  paired,
  x,
  y,
  w,
  h,
  wait,
  onTurn,
}: {
  i: number;
  animal: AnimalId;
  /** Turned over, so that the animal shows. */
  up: boolean;
  /** Its animal is on the ark. */
  gone: boolean;
  /** Showing, and so is the other one like it. */
  paired: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  /** How long until it is dealt. 0 for a card that was there already. */
  wait: number;
  onTurn: (i: number) => void;
}) {
  const reduce = useReducedMotion();
  const dealt = wait > 0 && !reduce;
  /** 0 is face down, 1 is face up. */
  const flip = useSharedValue(up ? 1 : 0);
  /** 0 is not on the board, 1 is lying on it. */
  const here = useSharedValue(gone || dealt ? 0 : 1);
  const hop = useSharedValue(0);
  // an animal is drawn the first time its card is turned, not before
  const [seen, setSeen] = useState(up);
  if (up && !seen) setSeen(true);

  useEffect(() => {
    const to = up || gone ? 1 : 0;
    flip.set(reduce ? to : withTiming(to, FLIP));
  }, [up, gone, reduce, flip]);
  useEffect(() => {
    if (gone) here.set(reduce ? 0 : withTiming(0, LEAVE));
    else if (dealt) here.set(withDelay(wait, withSpring(1, SPRING_LAND)));
  }, [gone, dealt, wait, reduce, here]);
  useEffect(() => {
    // the two of them have seen each other
    if (paired && !reduce) hop.set(withDelay(SEEN_MS, withSequence(withTiming(1, { duration: 130, easing: EASE_OUT }), withSpring(0, { damping: 9, stiffness: 260, mass: 0.6 }))));
  }, [paired, reduce, hop]);

  // (a card is picked up a little as it turns)
  const lift = h * 0.07;
  const back = useAnimatedStyle(() => ({
    opacity: flip.get() < 0.5 ? Math.min(1, here.get() * 2) : 0,
    transform: [{ perspective: 600 }, { translateY: -lift * Math.sin(Math.PI * flip.get()) }, { rotateY: `${flip.get() * 180}deg` }, { scale: 0.8 + 0.2 * here.get() }],
  }));
  const front = useAnimatedStyle(() => ({
    opacity: flip.get() < 0.5 ? 0 : Math.min(1, here.get() * 2),
    transform: [{ perspective: 600 }, { translateY: -lift * Math.sin(Math.PI * flip.get()) - 7 * hop.get() }, { rotateY: `${flip.get() * 180 - 180}deg` }, { scale: 0.8 + 0.2 * here.get() }],
  }));
  return (
    <PressScale
      haptic={up || gone ? null : 'select'}
      scaleTo={0.94}
      accessibilityRole="button"
      accessible={!gone}
      accessibilityLabel={`Card ${i + 1}, ${up ? animal : 'face down'}`}
      accessibilityElementsHidden={gone}
      importantForAccessibility={gone ? 'no-hide-descendants' : 'yes'}
      pointerEvents={gone ? 'none' : 'auto'}
      onPress={() => onTurn(i)}
      style={{ position: 'absolute', left: x, top: y, width: w, height: h }}>
      <Animated.View style={[StyleSheet.absoluteFill, back]}>
        <CardBack w={w} h={h} />
      </Animated.View>
      {seen ? (
        <Animated.View style={[StyleSheet.absoluteFill, front]}>
          <CardFace id={animal} w={w} h={h} empty={gone} />
        </Animated.View>
      ) : null}
    </PressScale>
  );
});

/** An animal hopping from its card to its place on the ark. It takes itself away when it lands. */
export function Hop({ id, from, to, second }: { id: AnimalId; from: Spot; to: Spot; second: boolean }) {
  const [landed, setLanded] = useState(false);
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(
      withDelay(
        second ? SECOND_MS : 0,
        withTiming(1, HOP, done => {
          if (done) scheduleOnRN(setLanded, true);
        }),
      ),
    );
  }, [t, second]);
  const dx = to.x - from.x;
  const rise = from.y - to.y;
  // high enough to come down on its place from above
  const high = arcOver(rise, CLEAR);
  const small = to.s / from.s;
  const lean = dx < 0 ? -14 : 14;
  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      transform: [{ translateX: dx * p }, { translateY: -(rise * p + 4 * high * p * (1 - p)) }, { rotate: `${lean * Math.sin(Math.PI * p)}deg` }, { scale: 1 + (small - 1) * p + 0.14 * Math.sin(Math.PI * p) }],
    };
  });
  if (landed) return null;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: from.x - from.s / 2, top: from.y - from.s / 2, width: from.s, height: from.s }, style]}>
      <Animal id={id} size={from.s} />
    </Animated.View>
  );
}
