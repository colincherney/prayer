// How much of a page's time is left, from 1 down to 0, for the line that shows it.
//
// It says something, so it also moves with reduced motion on. It takes a small step a few times a second instead of
// gliding: each is about a point wide, so nobody can see the difference, and the phone is not kept drawing for a whole
// minute by one thin line. Nothing ticks while nobody is looking.

import { useEffect, useRef } from 'react';
import { useSharedValue, type SharedValue } from 'react-native-reanimated';

import { useOnShow } from '@/components/pets/anim';

const STEPS = 350;
const SHORTEST = 120;
/** The line goes by this phone's clock, and the page by the host's. When they are this far apart the line is put right. */
const APART_MS = 1500;

export function useTimeLeft({
  seconds,
  up,
  waits,
  running = true,
}: {
  seconds: number;
  /** How much of it was over when the room last came, in milliseconds. Somebody may get to a page late. */
  up: number;
  /** The page waits while this phone is put away, because this is the phone that runs it. */
  waits?: boolean;
  running?: boolean;
}): SharedValue<number> {
  const all = seconds * 1000;
  const left = useSharedValue(Math.max(0, 1 - up / all));
  const showing = useOnShow();
  const began = useRef(0);
  const hid = useRef(0);
  useEffect(() => {
    if (!running) return;
    const now = Date.now();
    if (!began.current || Math.abs(now - began.current - up) > APART_MS) began.current = now - up;
  }, [up, running]);
  useEffect(() => {
    if (!showing || !running) return;
    if (waits && hid.current) began.current += Date.now() - hid.current;
    const step = () => {
      const spent = (Date.now() - began.current) / all;
      left.set(Math.min(1, Math.max(0, 1 - spent)));
    };
    step();
    const clock = setInterval(step, Math.max(SHORTEST, all / STEPS));
    return () => {
      clearInterval(clock);
      hid.current = Date.now();
    };
  }, [showing, running, all, waits, left]);
  return left;
}
