// Morning offering (flag morningOffering): the logic behind src/app/labs/morning.tsx.
// Nothing here touches the network. The one line you may write is kept on this phone, for that day only.

export const MORNING_KEY = 'saint.labs.morning';

export type DayPart = 'dawn' | 'day' | 'dusk' | 'night';

/** What the window shows for the hour of the day (0 to 23). */
export function dayPart(hour: number): DayPart {
  if (hour >= 4 && hour < 11) return 'dawn';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'dusk';
  return 'night';
}

/** The line under the title before the shutters are opened. The day can be given at any hour. */
export function invitation(part: DayPart): string {
  if (part === 'dawn') return 'Open the shutters and give God the day before it starts.';
  if (part === 'day') return 'The day is already under way. It can still be given.';
  if (part === 'dusk') return 'Most of the day is spent. What is left can still be given.';
  return 'It is night. Open the shutters and give God what tomorrow holds.';
}

/** The offering itself, said a line at a time. */
export const OFFERING: string[] = [
  'Lord, this day is Yours before it is mine.',
  'Take my work, my words and the people I will meet.',
  'Take what I am dreading, too.',
  'Go ahead of me, and bring me home tonight. Amen.',
];

export type MorningVerse = { verse: string; ref: string };

/** King James wording, each verse whole. */
export const MORNING_VERSES: MorningVerse[] = [
  { verse: 'My voice shalt thou hear in the morning, O LORD; in the morning will I direct my prayer unto thee, and will look up.', ref: 'Psalm 5:3' },
  { verse: 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.', ref: 'Lamentations 3:22-23' },
  { verse: 'Cause me to hear thy lovingkindness in the morning; for in thee do I trust: cause me to know the way wherein I should walk; for I lift up my soul unto thee.', ref: 'Psalm 143:8' },
  { verse: 'This is the day which the LORD hath made; we will rejoice and be glad in it.', ref: 'Psalm 118:24' },
  { verse: 'O satisfy us early with thy mercy; that we may rejoice and be glad all our days.', ref: 'Psalm 90:14' },
  { verse: 'I laid me down and slept; I awaked; for the LORD sustained me.', ref: 'Psalm 3:5' },
  { verse: 'In all thy ways acknowledge him, and he shall direct thy paths.', ref: 'Proverbs 3:6' },
  { verse: 'Commit thy way unto the LORD; trust also in him; and he shall bring it to pass.', ref: 'Psalm 37:5' },
  { verse: 'Commit thy works unto the LORD, and thy thoughts shall be established.', ref: 'Proverbs 16:3' },
  { verse: 'And let the beauty of the LORD our God be upon us: and establish thou the work of our hands upon us; yea, the work of our hands establish thou it.', ref: 'Psalm 90:17' },
  { verse: 'And whatsoever ye do in word or deed, do all in the name of the Lord Jesus, giving thanks to God and the Father by him.', ref: 'Colossians 3:17' },
  { verse: 'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.', ref: 'Matthew 6:33' },
  { verse: 'And in the morning, rising up a great while before day, he went out, and departed into a solitary place, and there prayed.', ref: 'Mark 1:35' },
  { verse: 'For his anger endureth but a moment; in his favour is life: weeping may endure for a night, but joy cometh in the morning.', ref: 'Psalm 30:5' },
  { verse: 'Let the words of my mouth, and the meditation of my heart, be acceptable in thy sight, O LORD, my strength, and my redeemer.', ref: 'Psalm 19:14' },
  { verse: 'I beseech you therefore, brethren, by the mercies of God, that ye present your bodies a living sacrifice, holy, acceptable unto God, which is your reasonable service.', ref: 'Romans 12:1' },
  { verse: 'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.', ref: 'Joshua 1:9' },
  { verse: 'The LORD shall preserve thy going out and thy coming in from this time forth, and even for evermore.', ref: 'Psalm 121:8' },
];

/** Days since 1970 for a 'YYYY-MM-DD' day, so consecutive days get consecutive numbers. */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86400000);
}

/** The verse for a day: a new one each morning, round the whole list before any repeats. */
export function verseFor(day: string): MorningVerse {
  const n = MORNING_VERSES.length;
  return MORNING_VERSES[((dayNumber(day) % n) + n) % n];
}

export const INTENT_MAX = 60;
const KEEP_DAYS = 120;

/** The mornings given, and the one line written today (if any). Kept on this phone. */
export type Mornings = { days: string[]; today: { day: string; intent: string } | null };

const isDay = (x: unknown): x is string => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);

/** Whatever was saved, made safe to use. */
export function readMornings(raw: unknown): Mornings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as { days?: unknown; today?: unknown };
  const days = Array.isArray(r.days) ? [...new Set(r.days.filter(isDay))].sort().slice(-KEEP_DAYS) : [];
  const t = (r.today && typeof r.today === 'object' ? r.today : null) as { day?: unknown; intent?: unknown } | null;
  const today = t && isDay(t.day) ? { day: t.day, intent: typeof t.intent === 'string' ? t.intent.slice(0, INTENT_MAX) : '' } : null;
  return { days, today };
}

/** Give the day. A day counts once however often it is given; the line written last is the one kept. */
export function offer(m: Mornings, day: string, intent: string): Mornings {
  const days = m.days.includes(day) ? m.days : [...m.days, day].sort().slice(-KEEP_DAYS);
  return { days, today: { day, intent: intent.trim().replace(/\s+/g, ' ').slice(0, INTENT_MAX) } };
}

export const givenOn = (m: Mornings, day: string): boolean => m.days.includes(day);

/** The line written on `day`, or nothing. Yesterday's line is never shown as today's. */
export const intentOn = (m: Mornings, day: string): string => (m.today && m.today.day === day ? m.today.intent : '');

/** The line as it reads inside a sentence: no full stop of its own. */
export const intentInSentence = (intent: string): string => intent.trim().replace(/[.!?\s]+$/, '');

export function daysInMonth(day: string): number {
  const [y, m] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** One entry per day of `day`'s month: was that morning given? */
export function monthOf(m: Mornings, day: string): boolean[] {
  const prefix = day.slice(0, 8);
  const have = new Set(m.days.filter(d => d.startsWith(prefix)).map(d => Number(d.slice(8))));
  return Array.from({ length: daysInMonth(day) }, (_, i) => have.has(i + 1));
}

export function monthLine(count: number): string {
  if (count <= 0) return 'No mornings given yet this month.';
  if (count === 1) return 'The first morning given this month.';
  return `${count} mornings given this month.`;
}
