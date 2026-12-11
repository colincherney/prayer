import { useIsFocused } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { useMemoryPressure } from '@/lib/memoryPressure';

/** How long a screen may sit out of view before its heavy art is let go. Long enough that quick hops never notice. */
const KEEP_MS = 5000;

/**
 * Renders heavy, purely decorative content (full-screen illustrated scenes, ambience) only while its screen is on show.
 * Every drawn SVG holds a bitmap as big as it is on screen (a full-screen one is ~12 MB on a 3x phone), and screens
 * under the stack or on another tab keep theirs, so this lets them go once the screen has been out of view for a few
 * seconds, or right away if the OS warns that memory is low. They come back when the screen does.
 *
 * It also holds them back until the screen is first shown: every tab is made when the app starts, and a tab nobody
 * has opened yet has no use for its art.
 *
 * Whatever is wrapped must leave no gap in the page when it's gone: something laid over the page, or inside a box
 * that has its own size.
 */
export function FocusedOnly({ children }: { children: React.ReactNode }) {
  const focused = useIsFocused();
  const pressure = useMemoryPressure();
  const [mounted, setMounted] = useState(focused);

  useEffect(() => {
    if (focused) {
      setMounted(true);
      return;
    }
    const timer = setTimeout(() => setMounted(false), KEEP_MS);
    return () => clearTimeout(timer);
  }, [focused]);

  useEffect(() => {
    if (pressure && !focused) setMounted(false);
  }, [pressure, focused]);

  return mounted || focused ? <>{children}</> : null;
}
