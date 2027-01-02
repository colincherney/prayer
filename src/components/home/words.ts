// What the Home page says. Plain TypeScript with no React, so that it can be tested as it is (tests/home-page.test.cjs).
// What is known about the day comes from today.ts. Anything that is not known is null, and is never told as "nothing".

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
import type { HomeLine } from '@/games/homeLine';

import type { Door } from './Ledge';

export type Verse = { text: string; ref: string };
export type RoomWords = {
  verses: readonly Verse[];
  /** The season's own name, where the room has one. */
  season?: string;
  /** What is to be found in it: "Find rest". Said on the days when the verse says the season's name already (skyLine). */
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
const NAMES = /\b(lord|emmanuel)\b/g;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const spokenCase = (banner: string): string =>
  banner.toLowerCase().replace(NAMES, upper).split(' \u00B7 ').map(upper).join(' \u00B7 ');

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
  // (whole, Matthew 18:20 is too long for the sky, and cut short it stops in the middle)
  const short = verses.filter(v => v.text.length <= LONGEST && v.ref !== 'Matthew 18:20');
  const days = Math.round(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000);
  return short[days % short.length];
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "Saturday evening, January 2". Until four it is "Early Sunday", and from then on it is morning for whoever is up to pray. */
export function dayLine(now: Date): string {
  const h = now.getHours();
  const day = DAYS[now.getDay()];
  const part = h < 4 ? `Early ${day}` : `${day} ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night'}`;
  return `${part}, ${MONTHS[now.getMonth()]} ${now.getDate()}`;
}

/* ------------------------------ the day, as far as it is known ------------------------------ */

/** What was done today: how many of the day's four quests, how many requests were prayed for, and what was written in the journal. */
export type Done = { lit: number | null; prayed: number | null; wrote: number | null };

/** Whether the day is done: Manna gathered, all four quests, and somebody prayed for. Only when all of that is known. */
export const isKept = (manna: HomeLine, { lit, prayed }: Done): boolean => manna.crumbs === 'heap' && (lit ?? 0) >= 4 && (prayed ?? 0) > 0;

/** What is said under the two names on the ledge, and of each to a screen reader. `narrow`: a phone less than 350 wide. */
export function plateLines(prayed: number | null, narrow: boolean) {
  return {
    others: !prayed ? 'Read a request. Lift it up.' : narrow ? `${prayed} today. One more?` : `Prayed for ${prayed} today. One more?`,
    // (you write what you need, and get what somebody else wrote. Nobody is there at that moment, see src/app/pair.tsx)
    paired: 'Ask, and pray. No\u00A0names.',
    saidOthers: `Pray for others. ${prayed ? `You have prayed for ${prayed} today. ` : ''}Read what somebody has asked for, and lift it up in prayer.`,
    saidPaired: 'Pray right now. Write what you would like prayer for, and pray for what a stranger wrote. Nobody gives a name.',
  };
}

/** Longer than this ("2 Thessalonians 3") would not fit on the door. */
const DOOR = 13;
/** The four doors under the ledge. `place`: where the Bible was last open, as in "John 3". */
export function doorsFor(manna: HomeLine, { lit, wrote }: Done, place: string | null): readonly Door[] {
  return [
    { name: 'Manna', line: manna.line, said: manna.say, route: manna.route as Door['route'], art: 'manna' },
    {
      name: 'Quests',
      // (the same for "none yet" and "not known", so that nothing changes when the answer comes)
      line: !lit ? 'For today' : lit >= 4 ? 'All done' : `${lit} of 4 done`,
      said: `Quests. ${!lit ? 'Small things to do today.' : lit >= 4 ? 'All of today\u2019s are done.' : `${lit} of today\u2019s 4 are done.`}`,
      route: '/quests',
      art: 'quests',
    },
    { name: 'Bible', line: !place ? 'Open it' : place.length <= DOOR ? place : 'Read on', said: place ? `Bible. Read on from ${place}.` : 'Bible. Open it.', route: '/bible', art: 'bible' },
    { name: 'Journal', line: wrote ? 'Written today' : 'Write a line', said: wrote ? 'Journal. You have written today.' : 'Journal. Write a line or two.', route: '/biography', art: 'journal' },
  ];
}

/* ------------------------------ the line between the day and the verse ------------------------------ */

const KEPT_WELL = 'That is today, well kept. Go in peace.';
const SMALL = ['a', 'and', 'as', 'be', 'he', 'in', 'is', 'like', 'my', 'of', 'the'];
/** The words that count, each by how it begins: "courage" is in "courageous", and "thanks" in "thanksgiving". */
const roots = (s: string) => (s.toLowerCase().match(/[a-z]+/g) ?? []).filter(w => !SMALL.includes(w)).map(w => w.slice(0, 4));
/** What stands right under the date has to be true of it: a room can be worn all year, but it is not Advent in July. */
const WHEN: Record<string, (day: Date) => boolean> = {
  'All Hallows\u2019 Eve': d => d.getMonth() === 9,
  'New year': d => d.getMonth() === 0,
  Eastertide: d => d.getMonth() === 3 || d.getMonth() === 4,
  Advent: d => d.getMonth() === 10 || (d.getMonth() === 11 && d.getDate() < 25),
};
/**
 * The season's name, or null. The event's ribbon may say it already, and so may the verse just under it: then there is
 * what the season has to be found in it, if that is not in the verse as well. On a day that is done it says so instead.
 */
export function skyLine({ season, word }: RoomWords, eventTitle: string | undefined, verse: string, kept: boolean, now: Date): string | null {
  if (kept) return KEPT_WELL;
  if (!season || season === eventTitle) return null;
  const said = roots(verse);
  const fresh = season.split(' \u00B7 ').filter(part => !roots(part).every(r => said.includes(r)) && (WHEN[part]?.(now) ?? true));
  if (fresh.length) return fresh.join(' \u00B7 ');
  return roots(word).some(r => said.includes(r)) ? null : `Find ${word}`;
}
