import React, { useMemo } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { paceFor, useLoop, useMotionEnabled } from '@/components/pets/anim';

import { CarryOn } from './SceneParticles';

type DustMote = {
  startX: number;
  startY: number;
  size: number;
  tx: number;
  ty: number;
  duration: number;
  delay: number;
  peakOpacity: number;
  /** A round is a wait and then the drift: how much of it is the wait, as the stretch in which nothing moves. */
  wait: readonly [number, number];
  pace: 60 | 30 | 15;
};

function seededMotes(count: number, seed: number): DustMote[] {
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: count }, () => {
    const mote = {
      startX: rand() * 100,
      startY: 60 + rand() * 40,
      size: 1.6 + rand() * 3,
      tx: (rand() - 0.5) * 80,
      ty: -260 - rand() * 200,
      duration: 14000 + rand() * 22000,
      delay: rand() * 30000,
      peakOpacity: 0.4 + rand() * 0.5,
    };
    return {
      ...mote,
      wait: [0, mote.delay / (mote.delay + mote.duration)] as const,
      // each moves as often as its own speed needs and no more
      pace: paceFor((Math.hypot(mote.tx, mote.ty) * 1000) / mote.duration, (mote.peakOpacity * 10000) / mote.duration),
    };
  });
}

const Mote: React.FC<{ mote: DustMote; moving: boolean }> = ({ mote, moving }) => {
  // A loop of its own, which stands still for as long as the mote waits: two in five do at any time, and wake nobody.
  const round = useLoop(mote.delay + mote.duration, 0, moving, 0, mote.pace, mote.wait);
  const animatedStyle = useAnimatedStyle(() => {
    const p = (round.get() - mote.wait[1]) / (1 - mote.wait[1]);
    // While it waits it says only that it can't be seen: a place would be sent to the phone every time.
    if (p <= 0) return { opacity: 0 };
    return {
      opacity: interpolate(p, [0, 0.1, 0.9, 1], [0, mote.peakOpacity, mote.peakOpacity, 0]),
      transform: [
        { translateX: interpolate(p, [0, 1], [0, mote.tx]) },
        { translateY: interpolate(p, [0, 1], [0, mote.ty]) },
      ],
    };
  });

  // A soft halo around a dot. A real shadow looks the same here, but iOS re-renders it on every frame.
  const halo = mote.size * 3;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: `${mote.startX}%`,
          top: `${mote.startY}%`,
          width: halo,
          height: halo,
          marginLeft: -mote.size,
          marginTop: -mote.size,
          borderRadius: halo / 2,
          backgroundColor: 'rgba(253, 228, 198, 0.16)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        animatedStyle,
      ]}>
      <View style={{ width: mote.size, height: mote.size, borderRadius: mote.size / 2, backgroundColor: '#fde4c6' }} />
    </Animated.View>
  );
};

export const DustMotes: React.FC<{ count?: number; seed?: number }> = ({
  count = 22,
  seed = 1337,
}) => {
  const motes = useMemo(() => seededMotes(count, seed), [count, seed]);
  const reducedMotion = useReducedMotion();
  const moving = useMotionEnabled(true);
  if (reducedMotion) return null;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <CarryOn>
        {motes.map((m, i) => <Mote key={i} mote={m} moving={moving} />)}
      </CarryOn>
    </View>
  );
};
