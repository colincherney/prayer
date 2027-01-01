// The Quests page: the foot of a signpost. Grass, and a flower for every day this week that somebody came by. Nothing
// stands there for a day that was missed.

import React, { memo, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { SPRING_LAND } from '@/components/saint/motion';

import { FLOWERS, type Light } from './light';
import { tufts } from './Land';
import { Shade } from './Nature';
import type { Side } from './road';

export type Blossom = keyof typeof FLOWERS;

/**
 * Where each of the seven stands, across from the post (toward the road is more), how tall it is, and how it leans. Most
 * of them grow on the side of the road: on the other side there are words to read.
 */
const BED: readonly (readonly [number, number, number])[] = [[17, 27, 3], [33, 23, 6], [-13, 20, -5], [26, 13, 1], [44, 28, 3], [39, 11, 6], [10, 12, -3]];
/** The grass around it. */
const GRASS = tufts([[-16, 2, 0.9], [-6, 4, 0.8], [10, 3, 1.1], [23, 3, 0.9], [36, 1, 1], [47, 2, 0.8]]);
const HALF = 58;
const H = 50;
/** How far from the post the words beside it have to keep. */
export const bedOf = (days: number): number => (days > 2 ? 29 : 21);

/** The head of a flower, 15 across, in the middle of (0, 0). */
export function Head({ kind }: { kind: Blossom }) {
  const { petal, shade, eye } = FLOWERS[kind];
  return (
    <>
      {[0, 72, 144, 216, 288].map(a => (
        <Circle key={a} cx={Math.round(Math.sin((a * Math.PI) / 180) * 40) / 10} cy={Math.round(-Math.cos((a * Math.PI) / 180) * 40) / 10} r={3.6} fill={a > 60 && a < 220 ? shade : petal} />
      ))}
      <Circle cx={0} cy={0} r={2.6} fill={eye} />
    </>
  );
}

const Flower = memo(function Flower({ x, tall, lean, kind, light, grow }: { x: number; tall: number; lean: number; kind: Blossom; light: Light; grow: boolean }) {
  const up = useSharedValue(grow ? 0 : 1);
  useEffect(() => {
    if (grow) up.set(withDelay(300, withSpring(1, SPRING_LAND)));
  }, [grow, up]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: up.get() }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: HALF + x - 15, top: H - 6 - tall - 9, width: 30, height: tall + 13, transformOrigin: [15, tall + 9, 0] }, style]}>
      <Svg width={30} height={tall + 13} viewBox={`-15 ${-tall - 9} 30 ${tall + 13}`}>
        <Path d={`M0 2Q${-lean * 0.3} ${-tall * 0.5} ${lean * 0.6} ${-tall + 3}`} stroke={light.leafDark} strokeWidth={2} strokeLinecap="round" fill="none" />
        <Path d="M0 -2C3 -8 7 -10 10 -10C9 -5 5 -1 0 -2ZM0 -6C-3 -11 -6 -12 -9 -12C-8 -8 -5 -5 0 -6Z" fill={light.leaf} />
        <G transform={`translate(${lean * 0.6} ${-tall})`}>
          <Head kind={kind} />
        </G>
      </Svg>
    </Animated.View>
  );
});

/** `at` is the middle of the post, across the box this lies in; its ground is the foot of that box. `road`: the side the road is on. */
export const Foot = memo(function Foot({ kind, days = 0, light, reduce, at, road }: { kind?: Blossom; days?: number; light: Light; reduce: boolean; at: number; road: Side }) {
  // (those that were here when the page was opened just stand there)
  const [here] = useState(days);
  const out = road === 'right' ? 1 : -1;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: at - HALF, bottom: -8, width: HALF * 2, height: H }}>
      <Svg width={HALF * 2} height={22} viewBox={`${-HALF} -16 ${HALF * 2} 22`} style={{ position: 'absolute', left: 0, top: H - 22 }}>
        <Shade c={light} rx={18} ry={4} />
        <G transform={`scale(${out} 1)`}>
          <Path d={GRASS} stroke={light.tuft} strokeWidth={1.9} strokeLinecap="round" fill="none" />
        </G>
      </Svg>
      {kind
        ? BED.slice(0, Math.max(0, Math.min(7, days))).map(([x, tall, lean], i) => (
            <Flower key={i} x={x * out} tall={tall} lean={lean * out} kind={kind} light={light} grow={!reduce && i >= here} />
          ))
        : null}
    </View>
  );
});
