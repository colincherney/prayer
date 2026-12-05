import { useSyncExternalStore } from 'react';

/**
 * Whether the story game is being played full screen (see the Story tab). The tab bar listens to this and steps out
 * of the way while it's on; nothing else needs to know.
 */
let full = false;
const listeners = new Set<() => void>();

export function setStoryFull(next: boolean) {
  if (full === next) return;
  full = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useStoryFull(): boolean {
  return useSyncExternalStore(subscribe, () => full, () => false);
}
