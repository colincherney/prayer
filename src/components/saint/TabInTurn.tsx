import { useIsFocused } from 'expo-router';
import React, { createContext, startTransition, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { StatusBar, View } from 'react-native';

import { useAppDisplay } from '@/components/saint/appDisplay';
import { useTheme } from '@/components/saint/theme';
import { inTurn } from '@/lib/launch';

// The phone's tab bar makes every tab as the app opens. Doing that in one go was the longest piece of work of the whole
// start, in the very moment the splash fades, and three of the four tabs are out of sight. So the others wait for their
// turn: a moment after the first page is up, or at once when one of them is tapped. Until then neither a tab's code has
// been read nor anything of it drawn. (Simple display has no tab bar, so there nothing is made ahead of time.)

/**
 * Whose turn comes when. Pray and Me go together: each sets the status bar's color as it is made, and of the pages that
 * are there the last one made decides. That has always been Me, so Pray is never there without it.
 */
const TURN: Record<string, number> = { Pray: 0, me: 0, story: 1 };
const TURNS = [0, 1];

type Turns = { made: readonly number[]; make: (turn: number) => void };
const TurnsContext = createContext<Turns>({ made: TURNS, make: () => {} });

/** Goes round the tab bar, and says when each turn has come. */
export function TabTurns({ children }: { children: React.ReactNode }) {
  const { simple } = useAppDisplay();
  const [made, setMade] = useState<readonly number[]>([]);
  const make = useCallback((turn: number) => setMade(was => (was.includes(turn) ? was : [...was, turn])), []);
  useEffect(() => {
    if (simple) return;
    // (a transition is drawn in small pieces, so a tap or a scroll never has to wait for the whole of it)
    const cancel = TURNS.map(turn => inTurn(turn, () => startTransition(() => make(turn))));
    return () => cancel.forEach(stop => stop());
  }, [simple, make]);
  const turns = useMemo(() => ({ made, make }), [made, make]);
  return <TurnsContext.Provider value={turns}>{children}</TurnsContext.Provider>;
}

/** Goes round each page in the tab bar (its `screenLayout`, see app-tabs.tsx). Home is always made. */
export function TabInTurn({ name, children }: { name: string; children: React.ReactElement }) {
  const turn = TURN[name];
  return turn === undefined ? children : <Waiting turn={turn}>{children}</Waiting>;
}

function Waiting({ turn, children }: { turn: number; children: React.ReactElement }) {
  const { made, make } = useContext(TurnsContext);
  const { theme } = useTheme();
  const focused = useIsFocused();
  const ready = made.includes(turn);
  // tapped before its turn came
  useLayoutEffect(() => {
    if (focused && !ready) make(turn);
  }, [focused, ready, make, turn]);
  if (ready) return children;
  return (
    <>
      {/* (what Me will ask for, so the color at the top of the screen is right from the first moment) */}
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View style={{ flex: 1, backgroundColor: theme.bg }} />
    </>
  );
}
