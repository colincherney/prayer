// The Quests page: your pal on the road, in its pilgrim's cloak, and the slip of paper it speaks from. It lies over the
// whole page, because it is the only thing that goes from one place to the next. It walks along the same line the road
// was drawn from, in small hops, and when it has got there nothing moves any more but the pal itself, which breathes,
// and that only while it is in sight.

import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { PilgrimPet } from '@/components/pets/PilgrimPets';
import type { PetId } from '@/components/pets/registry';
import { EASE_OUT, SPRING_LAND } from '@/components/saint/motion';
import { GF } from '@/games/ui';

import type { Light } from './light';
import { STOPS, type Spot, type StopId } from './parts';
import { pointAt, type Frame } from './road';
import { farAlong, hopAt, lineOf, setOff, standingAt, type Leg, type Line, type Spots } from './walk';

/** Where the feet are in the pal's picture: how far down it, and how far across. */
const FEET = 0.965;
const MIDDLE = 124 / 240;
/** After a quest is finished it waits this long before it sets off: first the lantern, then the road. */
export const GLAD_WAIT = 1100;
const TAKE_WAIT = 160;
/** How long the slip of paper stays where it lies over something worth looking at: twice as long as it takes to read. */
const BRIEF_MS = 8000;

export type { Spots } from './walk';
/** It sets off: the height of its feet on the page, from and to, in how long, and for how long. */
export type Walk = { from: number; to: number; wait: number; ms: number };

const hop = () => {
  'worklet';
  return withSequence(withTiming(1, { duration: 190, easing: Easing.out(Easing.quad) }), withSpring(0, SPRING_LAND));
};
const feetOf = (spot: Spot): number => spot.y + pointAt(spot.mid, spot.far)[1];
/** Where its feet are on the page, when `part` of a walk is behind it. */
function feetAt({ mid, stops }: Line, { from, to }: Leg, part: number): [number, number] {
  'worklet';
  if (mid.length < 4) return [0, 0];
  const [a, b] = [farAlong(stops, from), farAlong(stops, to)];
  return pointAt(mid, a + (b - a) * part);
}

type Timer = ReturnType<typeof setTimeout> | null;

export const Walker = memo(function Walker({
  spots,
  at,
  glad,
  pal,
  stage,
  says,
  scroll,
  tall,
  reduce,
  frame,
  light,
  onWalk,
}: {
  spots: Spots;
  at: StopId | null;
  glad: number;
  pal: PetId;
  stage: 1 | 2 | 3;
  says: string | null;
  scroll?: SharedValue<number>;
  tall: number;
  reduce: boolean;
  frame: Frame;
  light: Light;
  onWalk?: (walk: Walk) => void;
}) {
  /** Where it stands. Nowhere while it walks: what it has to say waits until it is there. */
  const [stands, setStands] = useState<StopId | null>(null);
  const line = useMemo(() => lineOf(spots), [spots]);
  const road = useSharedValue<Line>(line);
  const leg = useSharedValue<Leg>(standingAt(0));
  /** How much of this walk is behind it, 0 to 1. The only thing that moves. */
  const part = useSharedValue(1);
  const face = useSharedValue(1);
  const up = useSharedValue(0);
  const seen = useSharedValue(0);
  const size = frame.pal;
  const high = (size * 260) / 240;

  // What is going on: where it was called to last, until when it is on its way, and what happens next.
  const going = useRef({ to: null as StopId | null, glad, until: 0, leaves: null as Timer, arrives: null as Timer });
  const ground = useRef({ spots, line, onWalk });
  useEffect(() => {
    ground.current = { spots, line, onWalk };
  }, [spots, line, onWalk]);
  useEffect(() => {
    road.set(line);
  }, [line, road]);
  useEffect(() => {
    const g = going.current;
    return () => {
      if (g.leaves) clearTimeout(g.leaves);
      if (g.arrives) clearTimeout(g.arrives);
    };
  }, []);

  const laid = !!at && !!spots[at];
  useEffect(() => {
    const g = going.current;
    const spot = at ? ground.current.spots[at] : undefined;
    if (!at || !laid || !spot) return;
    const isGlad = glad !== g.glad;
    g.glad = glad;
    const first = g.to === null;
    // how long it is still on its way to where it was called before
    const still = reduce ? 0 : Math.max(0, g.until - Date.now());
    if (isGlad && !reduce) up.set(withDelay(still + 120, hop()));
    if (g.to === at) return;
    g.to = at;
    const to = STOPS.indexOf(at);
    const looks = spot.flip ? -1 : 1;
    if (g.leaves) clearTimeout(g.leaves);
    g.leaves = null;
    if (first || reduce) {
      // it is simply there
      leg.set(standingAt(to));
      part.set(1);
      face.set(looks);
      seen.set(0);
      seen.set(withTiming(1, { duration: 160 }));
      setStands(at);
      return;
    }
    // Glad about something, it stays where it is for that, and says so there (or gets there first). Only called over, it
    // goes at once, and if it was walking already, it turns round.
    const wait = isGlad ? still + GLAD_WAIT : still ? 0 : TAKE_WAIT;
    if (!isGlad) setStands(null);
    const { stops } = ground.current.line;
    const start = isGlad ? standingAt(leg.get().to) : leg.get();
    const before = ground.current.spots[STOPS[Math.round(leg.get().to)]];
    ground.current.onWalk?.({ from: feetOf(before ?? spot), to: feetOf(spot), wait, ms: setOff(stops, start, isGlad ? 1 : part.get(), to).ms });
    g.leaves = setTimeout(() => {
      if (g.arrives) clearTimeout(g.arrives);
      const { ms, ...walk } = setOff(ground.current.line.stops, leg.get(), part.get(), to);
      leg.set(walk);
      part.set(0);
      part.set(withTiming(1, { duration: ms, easing: Easing.inOut(Easing.sin) }));
      face.set(withDelay(ms * 0.45, withTiming(looks, { duration: 170, easing: EASE_OUT })));
      setStands(null);
      g.leaves = null;
      g.until = Date.now() + ms;
      g.arrives = setTimeout(() => {
        g.arrives = null;
        setStands(at);
      }, ms);
    }, wait);
  }, [at, laid, glad, reduce, leg, part, face, up, seen]);

  // it breathes only where somebody can see it
  const [inSight, setInSight] = useState(true);
  useAnimatedReaction(
    () => {
      if (!scroll) return true;
      const [, y] = feetAt(road.get(), leg.get(), part.get());
      const top = scroll.get();
      return y > top - 20 && y - high < top + tall + 20;
    },
    (sees, saw) => {
      if (sees !== saw && saw !== null) scheduleOnRN(setInSight, sees);
    },
  );

  const where = useAnimatedStyle(() => {
    const [x, y] = feetAt(road.get(), leg.get(), part.get());
    return { opacity: seen.get(), transform: [{ translateX: x - size / 2 }, { translateY: y - high * FEET }] };
  });
  const body = useAnimatedStyle(() => {
    const jump = hopAt(leg.get(), part.get());
    const land = part.get() < 1 ? (1 - jump) ** 6 : 0;
    return { transform: [{ translateY: -jump * size * 0.1 - up.get() * size * 0.2 }, { scaleX: 1 + 0.05 * land }, { scaleY: 1 - 0.07 * land }] };
  });
  const turned = useAnimatedStyle(() => ({ transform: [{ translateX: (MIDDLE - 0.5) * -size * face.get() }, { scaleX: face.get() }] }));

  if (!laid) return null;
  const spot = stands ? spots[stands] : undefined;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.pal, { width: size, height: high }, where]}>
        <Animated.View style={[{ transformOrigin: [size / 2, high * FEET, 0] }, body]}>
          <Animated.View style={turned}>
            <PilgrimPet id={pal} stage={stage} size={size} animated={inSight} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
      {says && spot ? <Slip key={`${stands}${says}`} words={says} spot={spot} light={light} reduce={reduce} /> : null}
    </View>
  );
});

/** What the pal says, on a slip of paper beside it. */
function Slip({ words, spot, light, reduce }: { words: string; spot: Spot; light: Light; reduce: boolean }) {
  const { x, y, w, to, end, tail, brief } = spot.slip;
  const [read, setRead] = useState(false);
  useEffect(() => {
    if (!brief) return;
    const t = setTimeout(() => setRead(true), BRIEF_MS);
    return () => clearTimeout(t);
  }, [brief]);
  if (read) return null;
  return (
    <View style={[styles.slipAt, { top: spot.y + y, left: x, width: w }]}>
      <Animated.View
        entering={reduce ? undefined : FadeIn.duration(260).easing(EASE_OUT)}
        exiting={reduce ? undefined : FadeOut.duration(160)}
        style={[styles.slipBox, to === 'left' ? styles.beside : styles.above, { alignItems: end === 'right' ? 'flex-end' : end === 'left' ? 'flex-start' : 'center' }]}>
        {to === 'left' ? (
          <Svg width={14} height={20} viewBox="0 0 14 20" style={styles.pointLeft}>
            <Path d="M14 1C9 7 4 9 0 10C5 12 10 14 14 19Z" fill={light.slip} />
          </Svg>
        ) : (
          <Svg width={20} height={16} viewBox="0 0 20 16" style={[styles.pointDown, { left: tail - x - 10 }]}>
            <Path d="M0 3H20C14 7 11 11 10 16C9 11 6 7 0 3Z" fill={light.slipEdge} />
            <Path d="M0 0H20C14 4 11 8 10 13C9 8 6 4 0 0Z" fill={light.slip} />
          </Svg>
        )}
        <View style={[styles.slip, { backgroundColor: light.slip, borderBottomColor: light.slipEdge }]}>
          <Text maxFontSizeMultiplier={1.4} style={[styles.says, { color: light.slipInk }]}>{words}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  pal: { position: 'absolute', left: 0, top: 0 },
  slipAt: { position: 'absolute', height: 0 },
  slipBox: { position: 'absolute', left: 0, right: 0 },
  above: { bottom: 14 },
  beside: { top: 0 },
  slip: { borderRadius: 14, borderBottomWidth: 3, paddingHorizontal: 14, paddingTop: 9, paddingBottom: 9 },
  says: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21 },
  // (its upper edge is under the slip, so that no seam shows)
  pointDown: { position: 'absolute', bottom: -12 },
  pointLeft: { position: 'absolute', left: -12, top: 20 },
});
