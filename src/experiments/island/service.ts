// Prayer island: where the island is kept. On this phone for now (AsyncStorage). The design keeps it inside the
// nook's own saved setup, as user_progress.nook.island; SUPABASE_TODO.md says what that needs. Only this file
// would change.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { type Island, readIsland } from './model';

const KEY = 'saint.labs.island';

export async function loadIsland(): Promise<Island | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? readIsland(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveIsland(island: Island): void {
  AsyncStorage.setItem(KEY, JSON.stringify(island)).catch(() => {});
}

export function clearIsland(): void {
  AsyncStorage.removeItem(KEY).catch(() => {});
}
