// Island tab (flag islandTab): whether the story is open in its tab, or the island is showing.
// Kept outside any screen, so the island's Labs page can open the story too. It starts shut each time the app does.

import { useSyncExternalStore } from 'react';

let open = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setStoryOpen(next: boolean) {
  if (open === next) return;
  open = next;
  listeners.forEach(listener => listener());
}

export const isStoryOpen = () => open;

/** Re-renders when the story is opened or shut. */
export function useStoryOpen(): boolean {
  return useSyncExternalStore(subscribe, isStoryOpen, isStoryOpen);
}
