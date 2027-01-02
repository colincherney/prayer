import { useEffect, useLayoutEffect, useRef } from 'react';
import { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { DURATION, EASE_OUT } from '@/components/saint/motion';

/** The ledge comes up into its place, once, as the page opens. It waits for nothing: the two ways to pray are on it. */
export function useArrival() {
  const reduce = useReducedMotion();
  const come = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    come.set(reduce ? 1 : withTiming(1, { duration: 520, easing: EASE_OUT }));
  }, [reduce, come]);
  return useAnimatedStyle(() => ({ opacity: Math.min(1, come.get() * 1.6), transform: [{ translateY: 18 * (1 - come.get()) }] }));
}

/** Something that has been moved to another height on the page glides there from where it was. */
export function useGlide(y: number) {
  const reduce = useReducedMotion();
  const was = useRef(y);
  const off = useSharedValue(0);
  useLayoutEffect(() => {
    const from = was.current - y;
    was.current = y;
    if (!from || reduce) return;
    off.set(from);
    off.set(withTiming(0, { duration: DURATION.enter, easing: EASE_OUT }));
  }, [y, reduce, off]);
  return useAnimatedStyle(() => ({ transform: [{ translateY: off.get() }] }));
}
