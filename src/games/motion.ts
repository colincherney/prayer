// How the games move: the few timings and springs that all of them share, on top of the app's own in
// src/components/saint/motion.ts (a press, a page coming in, a spring that lands).
//
// A thing comes from where it was, so nothing is ever swapped in a single frame. One thing moves at a time: what lands,
// what the hand feels and who is glad about it are one moment, and everything else waits for it. And nothing in here is
// a reason to hold up the next tap.

import { Easing, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { EASE_OUT, SPRING_LAND } from '@/components/saint/motion';

/**
 * A piece pushed along a board, however far it goes. (The app's own curve covers most of the way in its first frame,
 * which in so short a slide looks like a jump. This one spreads it over the handful of frames there are.)
 */
export const SLIDE = { duration: 120, easing: Easing.inOut(Easing.quad) } as const;
/** A small tile turning over. In a row, each one starts EACH after the one before it. */
export const FLIP = { duration: 300, easing: Easing.inOut(Easing.quad) } as const;
export const EACH = 110;
/** A big card turning over. */
export const TURN = { duration: 460, easing: Easing.inOut(Easing.cubic) } as const;
/** Something in the air, on its way to where it belongs. It does not slow down before it lands. */
export const HOP = { duration: 440, easing: Easing.bezier(0.35, 0, 0.75, 0.85) } as const;
/** How long the next one waits before it follows. */
export const NEXT = 80;
/** What is not needed any more fades away, before the new thing comes. */
export const LEAVE = { duration: 200, easing: EASE_OUT } as const;
/** The one glad moment after a win. Then the page goes on. */
export const GLAD_MS = 1250;

/** "Not this": a shake of the head, `by` points (or degrees) to each side. For a value that rests at 0. */
export const shakeHead = (by = 6) => {
  const to = (part: number) => withTiming(by * part, { duration: 55 });
  return withSequence(to(-1), to(1), to(-0.7), to(0.4), to(0));
};

/** Two became one, or a number went up: it swells and springs back. For a scale, which rests at 1. */
export const swell = (to = 1.12) => withSequence(withTiming(to, { duration: 90, easing: EASE_OUT }), withSpring(1, SPRING_LAND));

/**
 * How high an arc has to be, so that something going up by `rise` passes `clear` above its goal and comes down on it
 * from above, however near it was. The height at `t` (0 to 1) is then `rise * t + 4 * arcOver(rise, clear) * t * (1 - t)`.
 */
export function arcOver(rise: number, clear: number): number {
  const up = Math.max(0, rise);
  const b = 8 * up + 16 * clear;
  return (b + Math.sqrt(Math.max(0, b * b - 64 * up * up))) / 32;
}
