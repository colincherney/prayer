import { useIsFocused } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { useMemoryPressure } from '@/lib/memoryPressure';

/** How long a screen may sit out of view before its heavy art is let go. Long enough that quick hops never notice. */
const KEEP_MS = 5000;

/**
 * Renders heavy, purely decorative content (full-screen illustrated scenes, ambience) only while its screen is on show.
 * Each full-screen SVG layer holds a screen-sized bitmap (~12 MB on a 3x phone), and screens under the stack or on
 * another tab keep theirs, so this lets them go once the screen has been out of view for a few seconds, or right away
 * if the OS warns that memory is low. They come back when the screen does.
 */
export function FocusedOnly({ children }: { children: React.ReactNode }) {
  const focused = useIsFocused();
  const pressure = useMemoryPressure();
  const [mounted, setMounted] = useState(true);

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
