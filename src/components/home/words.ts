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

/** What is said under the two names on the ledge. */
export const plateLines = (word: string) => ({ others: `Lift others. Find ${word}.`, paired: 'Paired anonymously.' });

/** The line between the day and the verse, or null: the season's name, unless the event's ribbon already says it. */
export const skyLine = (words: RoomWords, eventTitle: string | undefined): string | null => (words.season && words.season !== eventTitle ? words.season : null);
