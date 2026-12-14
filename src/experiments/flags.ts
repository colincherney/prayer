// Overnight-loop experiments. Every experiment is listed here once, with its flag.
// A flag turns on the experiment's entry point inside the real app (a button, a swapped screen).
// The Labs screen (/labs, long-press "Saint Central" on the Me tab) opens every experiment whether its flag is on or not.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Experiment = {
  /** The flag name. */
  id: string;
  name: string;
  /** One plain sentence on what it does. */
  blurb: string;
  /** The screen Labs opens. */
  route: string;
  /** What turning the flag on changes in the real app, if anything beyond Labs. */
  whenOn?: string;
};

export const EXPERIMENTS: Experiment[] = [
  {
    id: 'breathPrayer',
    name: 'Breath prayer',
    blurb: 'Pray one short line on the breath, in and out, with your companion breathing beside you.',
    route: '/labs/breath',
    whenOn: 'Adds a "Breathe" button under Quests on the Pray tab.',
  },
  {
    id: 'candleWall',
    name: 'Candle wall',
    blurb: 'Light a candle for an intention. It burns down over a day beside everyone else’s.',
    route: '/labs/candles',
    whenOn: 'Adds a "Candles" button under Quests on the Pray tab.',
  },
];

const STORAGE_KEY = 'saint.labs.flags';
let flags: Record<string, boolean> = {};
let loaded = false;
const listeners = new Set<() => void>();

async function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) flags = JSON.parse(raw) ?? {};
  } catch {
    flags = {};
  }
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => listeners.delete(listener);
}

export function isFlagOn(id: string): boolean {
  return !!flags[id];
}

export function setFlag(id: string, on: boolean) {
  flags = { ...flags, [id]: on };
  listeners.forEach(l => l());
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(flags)).catch(() => {});
}

/** Re-renders when any flag changes. */
export function useFlag(id: string): boolean {
  return useSyncExternalStore(subscribe, () => !!flags[id]);
}

export function useFlags(): Record<string, boolean> {
  return useSyncExternalStore(subscribe, () => flags);
}
