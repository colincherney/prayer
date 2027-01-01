// Mustard Seed: things that happen a moment after a swipe, in step with what is seen. None of them outlives the page.

import { useCallback, useEffect, useRef } from 'react';

/** Hands back `later(ms, act)`. What is still waiting when the page is left is forgotten. */
export function useBeats(): (ms: number, act: () => void) => void {
  const waiting = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = waiting.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);
  return useCallback((ms, act) => {
    const timer = setTimeout(() => {
      waiting.current.delete(timer);
      act();
    }, ms);
    waiting.current.add(timer);
  }, []);
}
