// What the Home page says. Plain TypeScript with no React, so that it can be tested as it is.

import type { PrayerRoomName } from '@/components/saint/prayerRoom';
import { MONTHLY_ROOMS, type MonthlyRoomName } from '@/components/saint/monthlyRooms';
import {
  BELOVED_VERSES,
  CHRISTMAS_VERSES,
  HALLOWEEN_VERSES,
  SWAMP_VERSES,
  SWORD_VERSES,
  THANKSGIVING_VERSES,
  VERSES,
  WINTER_VERSES,
} from '@/components/saint/theme';

export type Verse = { text: string; ref: string };
export type RoomWords = {
  verses: readonly Verse[];
  /** The season's own name, where the room has one. */
  season?: string;
  /** The last word of "Lift others. Find ___." */
  word: string;
};

const SEASONAL: Partial<Record<PrayerRoomName, RoomWords>> = {
  halloween: { verses: HALLOWEEN_VERSES, season: 'All Hallows\u2019 Eve', word: 'light' },
  thanksgiving: { verses: THANKSGIVING_VERSES, season: 'Give thanks', word: 'gratitude' },
  christmas: { verses: CHRISTMAS_VERSES, season: 'God with us', word: 'joy' },
  winter: { verses: WINTER_VERSES, season: 'The Long Winter', word: 'light' },
  beloved: { verses: BELOVED_VERSES, season: 'The Beloved', word: 'love' },
  swamp: { verses: SWAMP_VERSES, season: 'The Swamp King', word: 'hope' },
  sword: { verses: SWORD_VERSES, season: 'The Sword of the Spirit', word: 'strength' },
};

/** "NEW YEAR · NEW MERCIES" as it is said: "New year · New mercies". */
const KEPT = /\b(lord|emmanuel)\b/g;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const spokenCase = (banner: string): string =>
  banner.toLowerCase().replace(KEPT, upper).split(' \u00B7 ').map(upper).join(' \u00B7 ');

export function wordsOfRoom(room: PrayerRoomName | null): RoomWords {
  if (room && room in MONTHLY_ROOMS) {
    const { verses, banner, word } = MONTHLY_ROOMS[room as MonthlyRoomName];
    return { verses: [...verses.top, ...verses.mid, ...verses.low], season: spokenCase(banner), word };
  }
  return (room && SEASONAL[room]) || { verses: VERSES, word: 'hope' };
}

/** More than this is a paragraph and not a line to carry with you through the day. */
const LONGEST = 66;
/** One verse a day, and the next one tomorrow. */
export function verseFor(verses: readonly Verse[], day: Date): Verse {
  const short = verses.filter(v => v.text.length <= LONGEST);
  const days = Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000);
  return short[days % short.length];
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "Saturday evening, January 2" */
export function dayLine(now: Date): string {
  const h = now.getHours();
  const part = h < 5 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
  return `${DAYS[now.getDay()]} ${part}, ${MONTHS[now.getMonth()]} ${now.getDate()}`;
}

/** The line under the verse, with the air over it. */
const REF = 26;
/** `width` is the box it is set in, `long` about how far the words in it reach, and `foot` where the reference under it ends. */
type InTheSky = { size: number; line: number; width: number; long: number; foot: number };
/** What is tried for it, best first: how large, and on how many lines at most. */
const TRIED = [[28, 1], [25, 1], [28, 2], [25, 2], [23, 2], [26, 3], [23, 3], [20, 3], [18, 4]] as const;
/**
 * How the day's verse is set in the sky, as large as it goes: right across it when your pal stands below the words, and
 * otherwise in a narrower column beside your pal. `top` is where the words begin and `head` what they have to end above,
 * which is the top of your pal's; `letter` is how wide a letter is on the whole, as a share of its size, and `k` how much
 * larger than usual words are. Null when there is no room for it up there.
 */
export function inTheSky(quote: string, { top, head, width, beside, letter, k }: { top: number; head: number; width: number; beside: number; letter: number; k: number }): InTheSky | null {
  for (const [base, most] of TRIED) {
    const size = base * k;
    const long = quote.length * size * letter;
    const line = Math.round(size * 1.22);
    for (const across of [width, beside]) {
      const lines = Math.ceil(long / (across * 0.95));
      const foot = top + lines * line + REF * Math.max(1, k);
      if (across < 150 || lines > most || (across === width && foot > head)) continue;
      // (no wider than it needs: two lines of one length, and not a long one with a single word under it)
      return { size, line, foot, long: long / lines, width: lines === 1 ? across : Math.min(across, (long / lines) * (lines > 2 ? 1.24 : 1.16) + size) };
    }
  }
  return null;
}
