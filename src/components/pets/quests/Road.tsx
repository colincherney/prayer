// The Quests page: the road itself. It holds the places in a column, knows the light they stand in and which stretches
// of the way have been walked, and lets the pal walk from one of them to the next.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useAnimatedReaction, useReducedMotion, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { PetId } from '@/components/pets/registry';
import { useTheme } from '@/components/saint/theme';

import { lightAt } from './light';
import { NearContext, RoadContext, STOPS, type RoadValue, type Spot, type StopId } from './parts';
import { frameFor } from './road';
import { Walker, type Spots, type Walk } from './Walker';

/**
 * Which lanterns shine on the stretch of road that leads to a place: the one at its beginning and the one at its end. So
 * after the first quest all of the road from home to the pal is lit.
 */
const SHINES: Partial<Record<StopId, readonly StopId[]>> = {
  prayer: ['prayer'],
  scripture: ['prayer', 'scripture'],
  rest: ['scripture', 'service'],
  service: ['scripture', 'service'],
  daily: ['service', 'daily'],
  bonus: ['daily', 'bonus'],
  town: ['daily', 'bonus'],
};

export function Road({
  width,
  hour,
  pal,
  stage,
  at,
  says = null,
  glad = 0,
  scroll,
  tall,
  lit,
  onSpot,
  onWalk,
  children,
}: {
  width: number;
  /** 0 to 24, and it may have a fraction. */
  hour: number;
  pal: PetId;
  stage: 1 | 2 | 3;
  /** Where the pal stands. It walks there when this changes. null: nobody is on the road yet, and then it is simply there. */
  at: StopId | null;
  /** The slip of paper beside it. */
  says?: string | null;
  /** It hops each time this goes up, and then waits a little before it walks on. */
  glad?: number;
  /** How far the page is scrolled: the pal rests while nobody can see it. */
  scroll?: SharedValue<number>;
  /** How tall the phone is. */
  tall: number;
  /** The places whose lantern is lit today. */
  lit: readonly StopId[];
  /** Where each place begins, measured down from the top of the road. */
  onSpot?: (stop: StopId, y: number) => void;
  /** It sets off: from where to where (its feet, from the top of the road), in how long, and for how long. */
  onWalk?: (walk: Walk) => void;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const frame = useMemo(() => frameFor(width), [width]);
  const light = useMemo(() => lightAt(hour, theme.isDark, theme.bg), [hour, theme.isDark, theme.bg]);
  const [laid, setLaid] = useState<Spots>({});
  const put = useCallback((id: StopId, spot: Spot | null) => setLaid(was => ({ ...was, [id]: spot ?? undefined })), []);
  // one below the other, in the order of the road
  const spots = useMemo(() => {
    const out: Spots = {};
    let y = 0;
    for (const id of STOPS) {
      const spot = laid[id];
      if (!spot) continue;
      out[id] = { ...spot, y };
      y += spot.h;
    }
    return out;
  }, [laid]);
  const tell = useRef(onSpot);
  useEffect(() => {
    tell.current = onSpot;
  }, [onSpot]);
  useEffect(() => {
    for (const id of STOPS) {
      const spot = spots[id];
      if (spot) tell.current?.(id, spot.y);
    }
  }, [spots]);
  // (the quests arrive a moment after the page: how things stand then is how they stood, and nothing has just happened)
  const [fresh, setFresh] = useState(at === null);
  const begun = at !== null;
  useEffect(() => {
    if (!begun) return;
    const t = setTimeout(() => setFresh(false), 60);
    return () => clearTimeout(t);
  }, [begun]);
  // Where each place begins and ends, and which of them are near the view. To begin with, those at the top and those by the pal.
  const lines = useMemo(() => STOPS.flatMap(id => (spots[id] ? [{ id, from: spots[id].y, to: spots[id].y + spots[id].h }] : [])), [spots]);
  const [near, setNear] = useState(() => STOPS.filter((_, i) => !scroll || i < 4 || (at !== null && Math.abs(i - STOPS.indexOf(at)) < 3)).join());
  useAnimatedReaction(
    () => {
      if (!scroll || lines.length < STOPS.length) return null;
      const top = scroll.get();
      // A plain loop: a `.map(l => l.id)` here closes the app on a phone (tests/worklets.test.cjs says why).
      let seen = '';
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].to > top - tall / 2 && lines[i].from < top + tall * 1.5) seen += (seen ? ',' : '') + lines[i].id;
      }
      return seen;
    },
    (now, was) => {
      if (now !== null && now !== was) scheduleOnRN(setNear, now);
    },
  );
  const key = lit.join();
  const value = useMemo<RoadValue>(() => {
    const on = new Set(key.split(',') as StopId[]);
    return { frame, light, still: reduce || fresh, fresh, lit: on, put, walked: to => !!SHINES[to]?.some(id => on.has(id)) };
  }, [frame, light, reduce, fresh, key, put]);
  return (
    <RoadContext.Provider value={value}>
      <View style={{ width, overflow: 'hidden', backgroundColor: light.fields[0] }}>
        <NearContext.Provider value={near}>{children}</NearContext.Provider>
        <Walker spots={spots} at={at} glad={glad} pal={pal} stage={stage} says={says} scroll={scroll} tall={tall} reduce={reduce} frame={frame} light={light} onWalk={onWalk} />
      </View>
    </RoadContext.Provider>
  );
}
