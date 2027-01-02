import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { DURATION, EASE_OUT } from '@/components/saint/motion';

/** The ledge comes up into its place, once, as soon as the page knows how tall it will be (`ready`). */
export function useArrival(ready: boolean) {
  const reduce = useReducedMotion();
  const [known, setKnown] = useState(ready);
  if (ready && !known) setKnown(true);
  const come = useSharedValue(0);
  useEffect(() => {
    if (!known) return;
    come.set(reduce ? 1 : withTiming(1, { duration: 520, easing: EASE_OUT }));
  }, [known, reduce, come]);
  return useAnimatedStyle(() => ({ opacity: Math.min(1, come.get() * 1.6), transform: [{ translateY: 34 * (1 - come.get()) }] }));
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
