// What the games keep on the phone: each game's own progress, and which games have been finished today (for the tick on
// its portal). Kept on the phone only, like the rest of what the games know about you.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { isDay, isRecord, parseSaved } from '@/experiments/saved';
import { onForget } from '@/lib/forget';

import { localDay } from './day';
import type { GameId } from './list';
import { feedWaiting, finishedToday } from './reward';

/** Where a game keeps its things. */
export const keyOf = (game: GameId | 'content' | 'party' | 'played', what = ''): string => `saint.games.${game}${what ? `.${what}` : ''}`;

/**
 * Something a game keeps, read once and written each time it changes. `read` turns what was saved into the shape
 * wanted, and must cope with anything at all (an older build may have saved something else).
 * `ready` is false until it has been read: nothing should be shown as new before then.
 */
export function useSaved<T>(key: string, read: (raw: unknown) => T): { value: T; ready: boolean; save: (next: T) => void } {
  const reader = useRef(read);
  const [state, setState] = useState<{ key: string; value: T; ready: boolean }>(() => ({ key, value: read(null), ready: false }));
  useEffect(() => {
    let live = true;
    feedWaiting(); // a game is opening: what an earlier puzzle still owes your pal goes out now
    AsyncStorage.getItem(key)
      .then(raw => live && setState({ key, value: reader.current(parseSaved(raw)), ready: true }))
      .catch(() => live && setState({ key, value: reader.current(null), ready: true }));
    return () => {
      live = false;
    };
  }, [key]);
  const save = useCallback(
    (next: T) => {
      setState({ key, value: next, ready: true });
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    },
    [key],
  );
  return { value: state.value, ready: state.ready && state.key === key, save };
}

/* ------------------------------ finished today ------------------------------ */

let played: Readonly<Record<string, string>> = {};
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();
const PLAYED = keyOf('played');
onForget(() => {
  played = {};
  loading = null;
  listeners.forEach(f => f());
});

/** Reads what was finished, once. If the phone could not read it, the next one to ask tries again. */
function loadPlayed(): Promise<void> {
  loading ??= AsyncStorage.getItem(PLAYED).then(
    raw => {
      const v = parseSaved(raw);
      const days: Record<string, string> = {};
      if (isRecord(v)) for (const [k, d] of Object.entries(v)) if (isDay(d)) days[k] = d;
      // what was finished before this was read is newer
      played = { ...days, ...played };
      listeners.forEach(f => f());
    },
    error => {
      loading = null;
      throw error;
    },
  );
  return loading;
}

/**
 * Call when a game's puzzle for today is finished (or, for a game with no daily puzzle, when a round ends). A daily puzzle
 * also feeds your pal, solved or not (reward.ts).
 */
export function markPlayed(game: GameId, day = localDay(), solved = true): void {
  if (played[game] === day) return;
  played = { ...played, [game]: day };
  listeners.forEach(f => f());
  // What was saved before is read first. Written at once, this one tick would wipe the other games' ticks.
  loadPlayed()
    .then(() => AsyncStorage.setItem(PLAYED, JSON.stringify(played)))
    .catch(() => {});
  finishedToday(game, solved, day);
}

/** The day each game was last finished. Re-renders when one is. */
export function usePlayed(): Readonly<Record<string, string>> {
  return useSyncExternalStore(
    f => {
      listeners.add(f);
      loadPlayed().catch(() => {});
      return () => listeners.delete(f);
    },
    () => played,
    () => played,
  );
}
