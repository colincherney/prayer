import { useSegments } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { DropItem, loadNewDrops, markDropsSeen } from '@/lib/drops';
import { router } from '@/lib/nav';
import { setOverlayBusy, useOtherOverlayBusy } from '@/lib/overlays';
import { EVENT_IDS, useEvents } from '@/lib/winterEvent';


// Opens "What's new" once, on the home screen, when something has dropped since this account last looked. It waits
// for an event's intro and any celebration to finish first. Checks again when the (dev) date changes.
// A new place to go is held back for another visit when an event has just had its moment: one big thing at a time.

// The page itself has much of the app's art in it, and on most days nothing is new: it is read when there is something
// to show, not as the app starts.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const showcase = () => require('./DropShowcase') as typeof import('./DropShowcase');

export function DropGate() {
  const { session } = useAuth();
  const user = session?.user;
  return user ? <Gate key={user.id} userId={user.id} madeAt={user.created_at} /> : null;
}

function Gate({ userId, madeAt }: { userId: string; madeAt: string }) {
  const segments = useSegments();
  const { states, today, devToday } = useEvents();
  const [found, setFound] = useState<{ day: string; items: DropItem[] } | null>(null);
  const [closedFor, setClosedFor] = useState<string | null>(null);
  const othersBusy = useOtherOverlayBusy('drops');
  const [hadMoment, setHadMoment] = useState(false);
  if (othersBusy && !hadMoment) setHadMoment(true);
  const onHome = segments[0] === '(tabs)' && segments.length === 1;
  // Every event (or its cached copy) has loaded, so each one's start is counted. If one can't load (offline on a
  // first launch), stop waiting after a few seconds rather than never showing anything new.
  const allLoaded = EVENT_IDS.every(id => states[id] !== null);
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    if (allLoaded) return;
    const t = setTimeout(() => setGaveUp(true), 5000);
    return () => clearTimeout(t);
  }, [allLoaded]);
  const winterLoaded = allLoaded || gaveUp;

  useEffect(() => {
    // Wait for the event (its start is a drop day too) so everything new shows in one go.
    if (!winterLoaded) return;
    let cancelled = false;
    loadNewDrops(userId, today, Object.values(states), __DEV__ ? devToday : null, madeAt)
      .then(items => {
        if (!cancelled) setFound({ day: today, items });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // the events are read for their start dates; reloading on today/devToday/winterLoaded is enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, madeAt, today, devToday, winterLoaded]);

  // A beat after reaching home, so the winter intro (which opens straight away) always goes first.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!onHome) return;
    const t = setTimeout(() => setArmed(true), 1200);
    return () => clearTimeout(t);
  }, [onHome]);

  const items = found && found.day === today && closedFor !== today ? found.items.filter(i => i.kind !== 'place' || !hadMoment) : [];
  const show = items.length > 0 && onHome && armed && !othersBusy;
  // (once it has been up it stays, empty, so that it can fade away)
  const [opened, setOpened] = useState(false);
  if (show && !opened) setOpened(true);

  useEffect(() => {
    setOverlayBusy('drops', show);
    return () => setOverlayBusy('drops', false);
  }, [show]);

  const close = () => {
    markDropsSeen(userId, items.map(i => i.key)).catch(() => {});
    setClosedFor(today);
  };
  if (!opened) return null;
  const { DropShowcase } = showcase();
  return (
    <DropShowcase
      items={show ? items : []}
      onDone={close}
      onGo={() => {
        close();
        // straight to the games' side of the island (see StoryScreen)
        router.navigate({ pathname: '/story', params: { side: 'games' } });
      }}
    />
  );
}
