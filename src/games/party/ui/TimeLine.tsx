// How much time is left to answer: a line that gets shorter, slowly and evenly. No numbers, and it never turns red.

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/components/saint/theme';

import { useTimeLeft } from './useTimeLeft';

/**
 * Give it a new `key` for each question. With `running` off it fades away and keeps its place. `up` and `waits` are
 * explained in useTimeLeft.ts.
 */
export function TimeLine({ seconds, up, waits, running, color }: { seconds: number; up: number; waits?: boolean; running: boolean; color: string }) {
  const { theme } = useTheme();
  const left = useTimeLeft({ seconds, up, waits, running });
  const shown = useSharedValue(1);
  useEffect(() => {
    if (!running) shown.set(withTiming(0, { duration: 240 }));
  }, [running, shown]);
  const bar = useAnimatedStyle(() => ({ transform: [{ scaleX: left.get() }] }));
  const whole = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return (
    <Animated.View
      accessible={running}
      accessibilityLabel={`About ${seconds} seconds to answer`}
      accessibilityElementsHidden={!running}
      importantForAccessibility={running ? 'yes' : 'no-hide-descendants'}
      style={[styles.track, { backgroundColor: theme.line }, whole]}>
      <Animated.View style={[styles.bar, { backgroundColor: color }, bar]} />
      <View />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  track: { height: 7, borderRadius: 4, overflow: 'hidden', marginTop: 10 },
  bar: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 4, transformOrigin: '0% 50%' },
});
