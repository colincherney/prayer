// The Quests page: how a place finds out where it is on the page, and tells the road, so that the pal can walk there.

import { useCallback, useEffect, useMemo, useState } from 'react';

import { useRoad, type Spot, type StopId } from './parts';
import { across, farAt, pointAt, type Frame, type Side } from './road';

type Laid = { nativeEvent: { layout: { height: number } } };

/**
 * `through` is the middle of the road in a place so tall (it must stay the same function), `guess` how tall it will be
 * about, before it has been laid out. `feet` is how far down the pal stands; or `far`, how far along the road.
 */
export function usePlace(id: StopId, { side, guess, through, feet, far, slip }: { side: Side; guess: number; through: (f: Frame, h: number, side: Side) => number[]; feet: number; far?: number; slip?: Spot['slip'] }) {
  const { frame, put } = useRoad();
  // (only how tall it is: where it begins follows from the places above it, and Road adds those up. A browser would not
  // say that a place has been moved by another one growing.)
  const [tall, setTall] = useState<number | null>(null);
  const h = tall ?? guess;
  const mid = useMemo(() => through(frame, h, side), [through, frame, h, side]);
  useEffect(() => {
    if (tall === null) return;
    const at = far ?? farAt(mid, feet);
    const out = across(side);
    const [x, y] = pointAt(mid, at);
    const wide = Math.min(266, frame.w * 0.68);
    put(id, { y: 0, h: tall, mid, far: at, slip: slip ?? { x: out === 'right' ? frame.w - frame.aside - 12 - wide : frame.aside + 12, y: y - frame.pal * 0.82, w: wide, to: 'below', end: out, tail: x }, flip: out === 'left' });
  }, [tall, id, side, mid, feet, far, slip, frame, put]);
  useEffect(() => () => put(id, null), [id, put]);
  const onLayout = useCallback((e: Laid) => {
    const { height } = e.nativeEvent.layout;
    if (height > 0) setTall(was => (was !== null && Math.abs(was - height) < 0.5 ? was : height));
  }, []);
  return { h, mid, onLayout };
}
