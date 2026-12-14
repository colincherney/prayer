// Slow reading (flag slowReading): one short passage a day, read the old way (lectio divina) in four steps:
// read it, notice the words that stay with you, answer God about them, and rest.
// This file is the plain part: which passage today, how a verse is cut into lines, the steps, and what is kept.
// The words of scripture are not in here. They come from the app's own Bible, in the version you chose there.
// No imports: the tests load this file on its own.

export type Passage = {
  /** Written the way the app's Bible reads references: "John 15:4-9". */
  ref: string;
  /** One plain line on what the passage is. */
  about: string;
};

// Chosen to be short (two to eight verses), and numbered the same in the King James and the Catholic version.
// That is why there is only one psalm: most psalms are numbered differently between the two.
export const PASSAGES: Passage[] = [
  { ref: 'Matthew 11:28-30', about: 'Jesus offers rest to the weary.' },
  { ref: 'Isaiah 43:1-3', about: 'God calls you by name.' },
  { ref: 'John 15:4-9', about: 'The vine and the branches.' },
  { ref: 'Philippians 4:4-8', about: 'Rejoice, and do not be anxious.' },
  { ref: '1 Kings 19:11-13', about: 'Elijah hears a still, small voice.' },
  { ref: 'Luke 10:38-42', about: 'Martha is busy. Mary sits and listens.' },
  { ref: 'Romans 8:35-39', about: 'Nothing can separate us from the love of God.' },
  { ref: 'Psalm 1:1-3', about: 'A tree planted by the water.' },
  { ref: 'Mark 4:35-41', about: 'Jesus calms the storm.' },
  { ref: 'Lamentations 3:22-26', about: 'His mercies are new every morning.' },
  { ref: 'John 14:1-6', about: 'Do not be troubled. There is a place for you.' },
  { ref: '1 Corinthians 13:4-8', about: 'What love is like.' },
  { ref: 'Isaiah 40:28-31', about: 'Those who wait on the Lord find new strength.' },
  { ref: 'Luke 15:4-7', about: 'The shepherd goes after the one lost sheep.' },
  { ref: 'Matthew 6:26-30', about: 'The birds of the air and the lilies of the field.' },
  { ref: 'Ephesians 3:16-19', about: 'To know the love that is beyond knowing.' },
  { ref: 'Jeremiah 29:11-13', about: 'Plans for peace, and a promise to be found.' },
  { ref: 'John 10:11-15', about: 'The good shepherd knows his sheep.' },
  { ref: 'Colossians 3:12-15', about: 'Put on kindness, patience and love.' },
  { ref: 'Matthew 5:3-10', about: 'The Beatitudes.' },
  { ref: 'Deuteronomy 6:4-9', about: 'Love the Lord with all your heart.' },
  { ref: '2 Corinthians 12:7-10', about: 'Strength made perfect in weakness.' },
  { ref: 'Luke 24:28-32', about: 'On the road to Emmaus, their hearts burn.' },
  { ref: 'Hebrews 12:1-2', about: 'Run the race, looking to Jesus.' },
  { ref: 'Proverbs 3:5-8', about: 'Trust in the Lord with all your heart.' },
  { ref: 'John 1:1-5', about: 'In the beginning was the Word.' },
  { ref: '1 John 4:7-11', about: 'God is love.' },
  { ref: 'Luke 1:46-50', about: 'Mary’s song of praise.' },
  { ref: 'Ecclesiastes 3:1-8', about: 'A time for everything.' },
  { ref: 'Matthew 7:7-11', about: 'Ask, seek, knock.' },
  { ref: 'Isaiah 55:8-11', about: 'His word does not come back empty.' },
  { ref: 'James 1:2-5', about: 'Patience in trials, and wisdom for the asking.' },
  { ref: 'John 14:25-27', about: 'The peace Jesus leaves with his friends.' },
  { ref: 'Galatians 5:22-25', about: 'The fruit of the Spirit.' },
  { ref: 'Numbers 6:24-26', about: 'The blessing: the Lord bless you and keep you.' },
  { ref: 'Philippians 2:5-8', about: 'Christ humbled himself.' },
  { ref: '2 Corinthians 4:16-18', about: 'What is seen passes. What is unseen lasts.' },
  { ref: 'Revelation 21:3-5', about: 'God will wipe away every tear.' },
  { ref: 'Mark 10:13-16', about: 'Let the little children come.' },
  { ref: 'Joshua 1:8-9', about: 'Be strong and of good courage.' },
  { ref: 'Hebrews 4:14-16', about: 'Come boldly to the throne of grace.' },
  { ref: 'Micah 6:6-8', about: 'Do justly, love mercy, walk humbly.' },
  { ref: 'Romans 12:9-13', about: 'Love without pretending.' },
  { ref: '1 Peter 5:6-10', about: 'Cast all your care on him.' },
  { ref: 'Exodus 14:13-14', about: 'Stand still. The Lord will fight for you.' },
  { ref: 'John 21:15-17', about: 'Do you love me? Feed my sheep.' },
  { ref: 'Matthew 6:9-13', about: 'The Lord’s Prayer.' },
  { ref: '1 Thessalonians 5:16-18', about: 'Rejoice, pray, give thanks.' },
];

/** A day written 'YYYY-MM-DD', as a count of days, so each day has the next passage. */
export function dayNumber(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  const n = Math.floor(Date.UTC(y || 2026, (m || 1) - 1, d || 1) / 86400000);
  return Number.isFinite(n) ? n : 0;
}

/** Today's passage: the same one all day. `skip` steps on from it, for "Another passage". */
export function passageAt(day: string, skip = 0): Passage {
  const n = PASSAGES.length;
  return PASSAGES[(((dayNumber(day) + skip) % n) + n) % n];
}

export type StepId = 'read' | 'notice' | 'answer' | 'rest';
export const STEPS: { id: StepId; name: string; ask: string; next: string }[] = [
  { id: 'read', name: 'Read', ask: 'Read it slowly. Then read it once more.', next: 'I have read it twice' },
  { id: 'notice', name: 'Notice', ask: 'Here it is again, a line at a time. Which line stays with you? Tap it.', next: 'Keep these words' },
  { id: 'answer', name: 'Answer', ask: 'Say something back to God about them. Write it, or only say it.', next: 'Amen' },
  { id: 'rest', name: 'Rest', ask: 'Now nothing. Stay a minute with what you were given.', next: 'Finish' },
];
/** How long the last step asks you to stay. */
export const REST_SECONDS = 60;

export type Verse = { number: number; text: string };
export type Line = { key: string; verse: number; text: string };

const wordCount = (s: string) => s.split(' ').filter(Boolean).length;

/**
 * Cuts verses into lines where a reader would take a breath: after a comma, a colon, a full stop. The mark stays with
 * the words before it. A piece of one or two words ("Yea," or "Amen.") is not left by itself: it joins its neighbour.
 */
export function linesOf(verses: Verse[]): Line[] {
  const out: Line[] = [];
  for (const v of verses) {
    const text = String(v.text ?? '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const parts = text.match(/[^,;:.?!]+[,;:.?!]*[’”'")\]]*\s*|[,;:.?!]+\s*/g) ?? [text];
    const lines: string[] = [];
    for (const raw of parts) {
      const part = raw.trim();
      if (!part) continue;
      const last = lines[lines.length - 1];
      if (last !== undefined && (wordCount(last) < 3 || !/[A-Za-z]/.test(part))) lines[lines.length - 1] = `${last} ${part}`.replace(/ ([,;:.?!])/g, '$1');
      else lines.push(part);
    }
    if (lines.length > 1 && wordCount(lines[lines.length - 1]) < 3) {
      const tail = lines.pop() as string;
      lines[lines.length - 1] = `${lines[lines.length - 1]} ${tail}`;
    }
    lines.forEach((t, i) => out.push({ key: `${v.number}.${i}`, verse: v.number, text: t }));
  }
  return out;
}

/** A line as it is kept: without the comma or colon it ended on, or a bracket or quote mark left open around it. */
export function wordsOf(line: string): string {
  return line
    .replace(/^[‘“'"(\[]+/, '')
    .replace(/[,;:]+[’”'")\]]*$/, '')
    .replace(/[’”'")\]]+$/, m => (m.includes(')') || m.includes(']') ? '' : m))
    .trim();
}

/**
 * The lines you tapped, as one thing to keep, in the order they stand in the passage. Two lines that follow each
 * other are joined as they were printed, comma and all. Two from different places have "…" between them.
 */
export function wordsKept(lines: Line[], picked: string[]): string {
  const chosen = lines.map((line, at) => ({ line, at })).filter(x => picked.includes(x.line.key));
  return chosen
    .map((x, n) => {
      const next = chosen[n + 1];
      if (!next) return wordsOf(x.line.text);
      return next.at === x.at + 1 ? x.line.text.replace(/^[‘“'"(\[]+/, '') : `${wordsOf(x.line.text)} …`;
    })
    .join(' ');
}

/** What is kept from one reading: the day, the passage, the line that stayed, and what you said back (may be empty). */
export type Kept = { day: string; ref: string; words: string; said: string };
export const KEPT_KEY = 'saint.labs.reading';
export const KEPT_MAX = 200;
export const SAID_MAX = 400;

/** Reads the saved list, dropping anything that is not a whole entry. Newest first, as it was saved. */
export function readKeptWords(v: unknown): Kept[] {
  if (!Array.isArray(v)) return [];
  const out: Kept[] = [];
  for (const x of v) {
    if (typeof x !== 'object' || x === null) continue;
    const { day, ref, words, said } = x as Record<string, unknown>;
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    if (typeof ref !== 'string' || !ref || typeof words !== 'string' || !words.trim()) continue;
    out.push({ day, ref, words: words.trim().slice(0, 300), said: typeof said === 'string' ? said.trim().slice(0, SAID_MAX) : '' });
    if (out.length >= KEPT_MAX) break;
  }
  return out;
}

/** Adds a reading at the front. Reading the same passage again on the same day replaces what was kept from it. */
export function keep(list: Kept[], entry: Kept): Kept[] {
  const clean: Kept = { day: entry.day, ref: entry.ref, words: entry.words.trim(), said: entry.said.trim().slice(0, SAID_MAX) };
  return [clean, ...list.filter(k => !(k.day === clean.day && k.ref === clean.ref))].slice(0, KEPT_MAX);
}

/** Whether today's passage (not one you skipped on to) has been read today. */
export function readToday(list: Kept[], day: string): boolean {
  return list.some(k => k.day === day);
}

/** 'YYYY-MM-DD' as "14 December", or with the year when it is not this one. */
export function dayLabel(day: string, thisYear: number): string {
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const [y, m, d] = day.split('-').map(Number);
  const month = MONTHS[(m || 1) - 1] ?? MONTHS[0];
  return y === thisYear ? `${d} ${month}` : `${d} ${month} ${y}`;
}
