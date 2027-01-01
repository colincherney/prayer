// The ark on its calm sea, with everyone who is aboard looking out of it. It fills as the pairs are found; when
// everyone is in, a rainbow comes over and the boat rocks once or twice, then lies still again.

import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { SPRING_LAND } from '@/components/saint/motion';

import { HOP, NEXT } from '../motion';
import { Animal } from './animals';
import { BoatBack, BoatFront, BOW, LAMP, RING, Sea, Sky } from './arkArt';
import { BERTHS, berthOf, BOAT_H, BOAT_W, type Plan, type Spot } from './layout';
import type { AnimalId, SizeId } from './rules';

/** How long an animal is in the air on its way to the ark, and how long after the first the second one sets off. */
export const HOP_MS = HOP.duration;
export const SECOND_MS = NEXT;
/** When the last of a pair has landed. */
export const LANDED_MS = HOP_MS + SECOND_MS;

/** An animal in a window is a little smaller than the window. */
export const IN_WINDOW = 0.86;

const SWAY = { duration: 460, easing: Easing.inOut(Easing.sin) };
/** The rainbow, from one side of the sea to the other. It is on its way as soon as they have landed. */
const ARCH = { duration: 800, easing: Easing.inOut(Easing.quad) };

/** One animal aboard. `wait` is how long it still has to fly before it gets here; 0 for one who is here already. */
const Guest = React.memo(function Guest({ id, spot, k, hole, wait }: { id: AnimalId; spot: Spot; k: number; hole: boolean; wait: number }) {
  const reduce = useReducedMotion();
  const flying = wait > 0 && !reduce;
  const here = useSharedValue(flying ? 0 : 1);
  useEffect(() => {
    if (flying) here.set(withDelay(wait, withSpring(1, SPRING_LAND)));
  }, [flying, wait, here]);
  const style = useAnimatedStyle(() => ({ opacity: here.get() > 0.02 ? 1 : 0, transform: [{ scale: 0.72 + 0.28 * here.get() }] }));
  const s = spot.s * k;
  const ring = hole ? 2.4 * k : 0;
  const box = s + ring;
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: spot.x * k - box / 2, top: spot.y * k - box / 2, width: box, height: box },
        hole && { borderRadius: box / 2, borderWidth: ring, borderColor: RING, backgroundColor: LAMP, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
        style,
      ]}>
      <Animal id={id} size={hole ? s * IN_WINDOW : s} />
    </Animated.View>
  );
});

const APath = Animated.createAnimatedComponent(Path);

function Band({ r, left, right, foot, large, turn, width, color, drawn, late }: { r: number; left: number; right: number; foot: number; large: boolean; turn: number; width: number; color: string; drawn: SharedValue<number>; late: number }) {
  const long = r * turn;
  // each colour follows a little behind the one outside it
  const props = useAnimatedProps(() => ({ strokeDashoffset: long * (1 - Math.min(1, Math.max(0, drawn.get() * (1 + late * 4) - late * 2))) }));
  return <APath d={`M${left} ${foot} A${r} ${r} 0 ${large ? 1 : 0} 1 ${right} ${foot}`} stroke={color} strokeWidth={width} strokeDasharray={`${long} ${long}`} animatedProps={props} fill="none" />;
}

/** A rainbow from one side of the sea to the other, high enough to go over the boat. */
function Rainbow({ w, h, sea, top, wait }: { w: number; h: number; sea: number; top: number; wait: number }) {
  const reduce = useReducedMotion();
  const drawn = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) drawn.set(withDelay(wait, withTiming(1, ARCH)));
  }, [reduce, wait, drawn]);
  const width = Math.max(5, w / 62);
  // a circle through both feet (out of sight, under the water) and the top
  const foot = sea + 10;
  const half = Math.min(w * 0.47, 300);
  const high = foot - top;
  const radius = (half * half + high * high) / (2 * high);
  const below = radius - high;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      {BOW.map((color, n) => {
        const r = radius - n * width;
        const reach = Math.sqrt(Math.max(1, r * r - below * below));
        const small = 2 * Math.asin(Math.min(1, reach / r));
        const large = below < 0;
        return <Band key={color} r={r} left={w / 2 - reach} right={w / 2 + reach} foot={foot} large={large} turn={large ? 2 * Math.PI - small : small} width={width + 0.6} color={color} drawn={drawn} late={n * 0.04} />;
      })}
    </Svg>
  );
}

/**
 * The whole scene, across the page from its very top, running out on the page's own paper at its foot.
 * The sky, the boat and the near sea are three pictures, one over the other, so that only the boat moves.
 */
export const Ark = React.memo(function Ark({
  size,
  w,
  at,
  aboard,
  first = null,
  done = false,
  bow = 0,
  dark,
  sand,
  sky = true,
}: {
  size: SizeId;
  /** How wide the page is, and where everything in the scene is on it. */
  w: number;
  at: Pick<Plan, 'boat' | 'sea' | 'shore' | 'weather'>;
  aboard: readonly AnimalId[];
  /** The pair who were aboard before the round began. */
  first?: AnimalId | null;
  /** Everyone is in. */
  done?: boolean;
  /** How far down the top of the rainbow is. */
  bow?: number;
  dark: boolean;
  /** What the sea runs out on: the page's own colour. */
  sand: string;
  /** False where something else is painted behind the boat. */
  sky?: boolean;
}) {
  const { boat, sea, shore: h } = at;
  const reduce = useReducedMotion();
  const { k } = boat;
  // whoever is aboard when the ark is first drawn was there already; anyone after that has to hop
  const [already] = useState(aboard.length);
  const came = aboard.length > already;

  const dip = useSharedValue(0);
  const rock = useSharedValue(0);
  useEffect(() => {
    if (!came || reduce) return;
    // the boat feels each pair land
    dip.set(withDelay(HOP_MS, withSequence(withTiming(1, { duration: 110 }), withSpring(0, SPRING_LAND))));
  }, [came, aboard.length, reduce, dip]);
  useEffect(() => {
    if (!done || reduce) return;
    rock.set(withDelay(LANDED_MS, withSequence(...[1, -0.8, 0.4, 0].map(to => withTiming(to, SWAY)))));
  }, [done, reduce, rock]);
  const moving = useAnimatedStyle(() => ({ transform: [{ translateY: dip.get() * 3.4 + Math.abs(rock.get()) * 2 }, { rotate: `${rock.get() * 1.9}deg` }] }));

  const guests = [...(first ? [{ id: first, berth: BERTHS[size][0], wait: 0 }] : []), ...aboard.map((id, n) => ({ id, berth: berthOf(size, n), wait: n < already ? 0 : HOP_MS }))];
  // (these go into one flat list: in lists of their own, those aboard would be drawn anew, and hop in again, each time
  // somebody stepped in between them)
  const draw = (g: (typeof guests)[number]) =>
    g.berth.spots.map((spot, n) => <Guest key={`${g.id}${n}`} id={g.id} spot={spot} k={k} hole={g.berth.at === 'hole'} wait={g.wait && g.wait + n * SECOND_MS} />);
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: w, height: h, overflow: 'hidden' }}>
      {sky ? <Sky w={w} h={h} sea={sea} weather={at.weather} dark={dark} /> : null}
      {done ? <Rainbow w={w} h={h} sea={sea} top={bow} wait={came ? LANDED_MS : 200} /> : null}
      <Animated.View style={[{ position: 'absolute', left: boat.x, top: boat.y, width: BOAT_W * k, height: BOAT_H * k }, moving]}>
        <View style={styles.layer}>
          <BoatBack k={k} />
        </View>
        {/* the back row first, so that the front row stands before it */}
        {guests.filter(g => g.berth.at !== 'hole').sort((a, b) => a.berth.spots[0].y - b.berth.spots[0].y).flatMap(draw)}
        <View style={styles.layer}>
          <BoatFront k={k} size={size} />
        </View>
        {guests.filter(g => g.berth.at === 'hole').flatMap(draw)}
      </Animated.View>
      <View style={styles.layer}>
        <Sea w={w} h={h} sea={sea} dark={dark} sand={sand} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  layer: { position: 'absolute', left: 0, top: 0 },
});
