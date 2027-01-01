// A verse handed from a game to the page where it is prayed (Meditation or Slow reading), and the day that was last done.
//
// The page is only told which verse it is ("/labs/breath?verse=Psalm 46:10"). The words come from here, out of the
// puzzle that was just finished: a link from outside can name a verse, but it can never bring words of its own.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { isDay } from '@/experiments/saved';
import { onForget } from '@/lib/forget';
import { localDay } from '@/lib/quests';

import type { AVerse } from './prayLine';

let handed: AVerse | null = null;
/** Call just before opening the page. */
export function handOver(verse: AVerse): void {
  handed = verse;
}
/** The verse a page was opened with, or null when it was opened in any other way. */
export const verseFor = (ref: unknown): AVerse | null => (handed && handed.ref === ref ? handed : null);

const KEY = 'saint.games.prayed';
/** The last one: "2027-01-02 Psalm 46:10". */
let last = '';
let asked = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach(f => f());
onForget(() => {
  handed = null;
  last = '';
  asked = false;
  tell();
});

/** Call when a verse out of a game has been prayed. Kept on the phone only. */
export function markPrayed(ref: string, on = localDay()): void {
  const now = `${on} ${ref}`;
  if (last === now) return;
  last = now;
  tell();
  AsyncStorage.setItem(KEY, now).catch(() => {});
}

/**
 * Whether a verse has been prayed with on `day`, and whether it was this one (`ref`). Never, for a puzzle with no day of
 * its own (one more after today's).
 */
export function prayedOn(last: string, day: string, ref?: string): { today: boolean; thisOne: boolean } {
  const today = !!day && last.startsWith(`${day} `);
  return { today, thisOne: today && !!ref && last === `${day} ${ref}` };
}

/** The last verse out of a game that was prayed with and its day, for prayedOn(). Empty when there has been none. */
export function usePrayed(): string {
  return useSyncExternalStore(
    f => {
      listeners.add(f);
      if (!asked) {
        asked = true;
        AsyncStorage.getItem(KEY)
          .then(saved => {
            // (one prayed before this was read is newer)
            if (last || !saved || !isDay(saved.slice(0, 10))) return;
            last = saved;
            tell();
          })
          .catch(() => {});
      }
      return () => void listeners.delete(f);
    },
    () => last,
    () => last,
  );
}
