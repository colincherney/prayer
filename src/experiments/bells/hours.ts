// The three hours of the hill bell experiment (src/app/labs/bells.tsx): which hour it is, what is prayed at it, and
// the record of hours kept. Pure logic; the screen keeps the record in AsyncStorage on this phone.

export type Hour = 'morning' | 'midday' | 'evening';
export const HOURS: readonly Hour[] = ['morning', 'midday', 'evening'];

/** Which hour the bell rings for at this time of day. Between midnight and five the bell is quiet (null). */
export function hourAt(d: Date): Hour | null {
  const h = d.getHours();
  if (h < 5) return null;
  if (h < 12) return 'morning';
  if (h < 17) return 'midday';
  return 'evening';
}

type Verse = { text: string; ref: string };

export const HOUR_INFO: Record<Hour, { name: string; when: string; verses: readonly Verse[]; prayer: string }> = {
  morning: {
    name: 'Morning',
    when: 'from five until noon',
    verses: [
      { text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.', ref: 'Psalm 118:24' },
      { text: 'Cause me to hear thy lovingkindness in the morning; for in thee do I trust.', ref: 'Psalm 143:8' },
      { text: 'His compassions fail not. They are new every morning: great is thy faithfulness.', ref: 'Lamentations 3:22–23' },
      { text: 'My voice shalt thou hear in the morning, O LORD; in the morning will I direct my prayer unto thee, and will look up.', ref: 'Psalm 5:3' },
      { text: 'O satisfy us early with thy mercy; that we may rejoice and be glad all our days.', ref: 'Psalm 90:14' },
    ],
    prayer: 'Lord, this day is yours before it is mine. Go ahead of me into it, and let me meet you there. Amen.',
  },
  midday: {
    name: 'Midday',
    when: 'from noon until five',
    verses: [
      { text: 'Be still, and know that I am God.', ref: 'Psalm 46:10' },
      { text: 'Evening, and morning, and at noon, will I pray, and cry aloud: and he shall hear my voice.', ref: 'Psalm 55:17' },
      { text: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.', ref: 'Matthew 11:28' },
      { text: 'Thou wilt keep him in perfect peace, whose mind is stayed on thee.', ref: 'Isaiah 26:3' },
      { text: 'The LORD is my shepherd; I shall not want.', ref: 'Psalm 23:1' },
    ],
    prayer: 'Lord, in the middle of everything, I stop. You are here. Steady my heart and send me back gently. Amen.',
  },
  evening: {
    name: 'Evening',
    when: 'from five until midnight',
    verses: [
      { text: 'I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.', ref: 'Psalm 4:8' },
      { text: 'Let my prayer be set forth before thee as incense; and the lifting up of my hands as the evening sacrifice.', ref: 'Psalm 141:2' },
      { text: 'Abide with us: for it is toward evening, and the day is far spent.', ref: 'Luke 24:29' },
      { text: 'He that keepeth thee will not slumber.', ref: 'Psalm 121:3' },
      { text: 'The day is thine, the night also is thine.', ref: 'Psalm 74:16' },
    ],
    prayer: 'Lord, the day is done. Keep what was good, forgive what was not, and watch over the ones I love tonight. Amen.',
  },
};

const pad = (n: number) => String(n).padStart(2, '0');
/** A calendar day on this phone, as YYYY-MM-DD. */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The verse for an hour on a given day: a different one each day, the same all through that day. */
export function verseFor(hour: Hour, d: Date): Verse {
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  const list = HOUR_INFO[hour].verses;
  return list[((days % list.length) + list.length) % list.length];
}

/** day -> the hours kept that day, with when each was kept. */
export type Kept = Record<string, Partial<Record<Hour, number>>>;

/** Whatever was saved, made safe to use: only days that hold hours, and only hours that hold a time. */
export function readKept(raw: unknown): Kept {
  const out: Kept = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [day, hours] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !hours || typeof hours !== 'object' || Array.isArray(hours)) continue;
    const kept: Partial<Record<Hour, number>> = {};
    for (const h of HOURS) {
      const at = (hours as Record<string, unknown>)[h];
      if (typeof at === 'number' && Number.isFinite(at)) kept[h] = at;
    }
    out[day] = kept;
  }
  return out;
}

/** Marks an hour kept (the first ringing of the hour is the one remembered) and forgets days older than five weeks. */
export function keep(kept: Kept, hour: Hour, now: Date): Kept {
  const today = dayKey(now);
  const oldest = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 35));
  const next: Kept = {};
  for (const day of Object.keys(kept)) if (day >= oldest) next[day] = kept[day];
  next[today] = { ...next[today], [hour]: next[today]?.[hour] ?? now.getTime() };
  return next;
}

/** The last seven days, oldest first, ending today. */
export function lastWeek(now: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i));
}

/** How many hours have been kept in all the days remembered. */
export function countKept(kept: Kept): number {
  let n = 0;
  for (const day of Object.keys(kept)) n += HOURS.filter(h => kept[day][h] != null).length;
  return n;
}
