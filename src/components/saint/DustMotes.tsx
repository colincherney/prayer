import React, { useMemo } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

import { useMotionEnabled, useMotionTime } from '@/components/pets/anim';

type DustMote = {
  startX: number;
  startY: number;
  size: number;
  tx: number;
  ty: number;
  duration: number;
  delay: number;
  peakOpacity: number;
};

function seededMotes(count: number, seed: number): DustMote[] {
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: count }, () => ({
    startX: rand() * 100,
    startY: 60 + rand() * 40,
    size: 1.6 + rand() * 3,
    tx: (rand() - 0.5) * 80,
    ty: -260 - rand() * 200,
    duration: 14000 + rand() * 22000,
    delay: rand() * 30000,
    peakOpacity: 0.4 + rand() * 0.5,
  }));
}

const Mote: React.FC<{ mote: DustMote; time: SharedValue<number> }> = ({ mote, time }) => {
  const animatedStyle = useAnimatedStyle(() => {
    // Each round is a wait, then the drift.
    const p = Math.max(0, (time.get() % (mote.delay + mote.duration)) - mote.delay) / mote.duration;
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
  // One clock for all of them. It carries on from where it paused when the screen comes back.
  const time = useMotionTime(useMotionEnabled(true));
  if (reducedMotion) return null;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {motes.map((m, i) => (
        <Mote key={i} mote={m} time={time} />
      ))}
    </View>
  );
};
