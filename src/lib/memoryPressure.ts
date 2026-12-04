import { Image } from 'expo-image';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

// The OS tells us when it's running low on memory (iOS memory warnings, Android trim-memory). When that happens,
// screens that aren't on show drop their heavy art right away (see FocusedOnly) and the image cache is emptied,
// so the app gives memory back instead of being killed in the background.

let pressureAt = 0;
const listeners = new Set<() => void>();

function onMemoryWarning() {
  pressureAt = Date.now();
  Image.clearMemoryCache().catch(() => {});
  listeners.forEach(l => l());
}

let installed = false;
/** Start listening for memory warnings. Safe to call more than once. */
export function installMemoryPressureHandler() {
  if (installed) return;
  installed = true;
  AppState.addEventListener('memoryWarning', onMemoryWarning);
}

/** A number that changes every time the OS warns about memory. */
export function useMemoryPressure(): number {
  return useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => pressureAt,
  );
}
