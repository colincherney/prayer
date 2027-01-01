// Who Am I?: whether everybody may come (the people of the Bible, and the saints after them) or only the people of the
// Bible. It is kept on the phone. The game, a room with friends and the switch itself (WhoComes.tsx) all look at this one
// place, so that a change in one of them is seen by the others at once.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { parseSaved } from '@/experiments/saved';
import { onForget } from '@/lib/forget';

import { keyOf } from '../saved';

const KEY = keyOf('whoami', 'only');
type Choice = 'bible' | 'everybody';

/** Null until it has been read. */
let choice: Choice | null = null;
let asked = false;
const listeners = new Set<() => void>();
onForget(() => {
  choice = null;
  asked = false;
  listeners.forEach(f => f());
});

function set(next: Choice) {
  choice = next;
  listeners.forEach(f => f());
}

function listen(f: () => void): () => void {
  listeners.add(f);
  if (!asked) {
    asked = true;
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      // (what was chosen before this was read is newer)
      .then(raw => choice ?? set(parseSaved(raw) === 'bible' ? 'bible' : 'everybody'));
  }
  return () => void listeners.delete(f);
}
const now = () => choice;

/** `only`: only the people of the Bible may come. `ready` is false until it is known, which takes no time to speak of. */
export function useOnlyBible(): { only: boolean; ready: boolean } {
  const chosen = useSyncExternalStore(listen, now, now);
  return { only: chosen === 'bible', ready: chosen !== null };
}

export function chooseOnlyBible(only: boolean): void {
  const next: Choice = only ? 'bible' : 'everybody';
  if (next === choice) return;
  set(next);
  AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
}
