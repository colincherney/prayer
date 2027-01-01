// "Pray with this verse": which line of a verse is prayed on the breath (src/app/labs/breath.tsx), half of it breathing
// in and half breathing out.
//
// Not every verse has such a line. "Be still, and know that I am God" has. "And the first came out red, all over like
// an hairy garment" has not, and nobody should be asked to pray it. So a line is only given when it is worth praying:
// one that somebody looked at and chose, or one that passes the strict rule below (for the verses the app's AI adds).
// A verse with no such line is read slowly instead (src/app/labs/reading.tsx), which works for any verse.
//
// The words are always the verse's own, in their own order. Only the first letter is made large, and the line ends with
// a full stop, as in the lines of Meditation itself.
// Plain TypeScript with no React, so that the tests can run it as it is (tests/games-after.test.cjs).

import { BREATH_LINES } from '@/experiments/verses/breath';

export type PrayLine = { inhale: string; exhale: string };
export type AVerse = { ref: string; text: string; word?: string };

/* ------------------------------ looked at, one by one ------------------------------ */

// Of Manna's first two hundred verses: where the rule is too careful, although what it finds is good,
const GOOD: ReadonlySet<string> = new Set([
  'Psalm 32:8', 'Matthew 9:21', 'Revelation 3:20', 'Matthew 5:14', 'Psalm 139:18', 'Psalm 147:4', 'Proverbs 16:24', 'John 6:35',
  'Isaiah 46:4', 'Romans 13:12', 'Psalm 133:1', 'Matthew 18:20', 'Psalm 122:1', 'Psalm 91:1', 'Matthew 5:16', 'John 10:28',
  'James 1:12', 'Psalm 23:2', '1 Kings 19:12', 'Revelation 21:5', 'Revelation 1:8', 'Genesis 21:6', 'Psalm 100:4', 'Genesis 1:1',
  'Isaiah 43:2', 'Psalm 86:5', 'Galatians 6:9', 'Hebrews 11:1', 'Psalm 126:5', 'Galatians 5:1', 'Psalm 23:6', 'Proverbs 8:17',
  'John 3:16', 'Psalm 90:12', 'Isaiah 41:13', '2 Peter 3:18', 'Luke 12:32', 'Matthew 11:29', 'Psalm 36:7', 'Psalm 107:29',
  'Isaiah 55:12', 'Matthew 6:21', 'Psalm 30:5', 'Philippians 4:4', 'Matthew 28:6', 'Psalm 23:5', 'Matthew 5:7', 'Psalm 121:1',
  'Psalm 52:8', '1 Corinthians 13:13', 'Luke 2:10', 'Psalm 46:4', 'Genesis 1:31', 'Luke 15:24', 'John 16:33', 'John 4:14',
  '1 Corinthians 13:12', 'Isaiah 14:7', 'Exodus 3:5', 'Psalm 89:15', 'Psalm 149:5', 'Psalm 149:3', 'John 7:37', 'Psalm 34:7',
  'Colossians 3:16', 'Philippians 4:11', 'Jeremiah 29:11', 'Genesis 1:27', 'Job 26:7', 'John 21:4', 'Isaiah 9:6', 'Psalm 5:3',
]);
// where it is not careful enough,
const ODD: ReadonlySet<string> = new Set(['Proverbs 27:1']);
// and where a better line was chosen by hand.
const CHOSEN: Readonly<Record<string, PrayLine>> = {
  'John 15:5': { inhale: 'I am the vine,', exhale: 'ye are the branches.' },
  '2 Corinthians 9:7': { inhale: 'God loveth', exhale: 'a cheerful giver.' },
};

/* ------------------------------ the rule ------------------------------ */

/** Somebody else is talking, or is being talked about: a story, not a prayer. */
const SAID = /\b(said|saith|say|saying|answered|answer|spake|called|cried|crying|asked|commanded|written)\b/i;
/** It speaks of God, or to Him. ("My son" and "a broken spirit" are not Him, so the large letters count.) */
const GOD = /\b(?:Lord|God|Jesus|Christ|Father|Saviour|Spirit|Almighty|Son|[Tt]hee|[Tt]hou|[Tt]hy|[Tt]hine)\b/;
/** It is in the mouth of whoever reads it. */
const MINE = /\b(?:I|[Mm]e|[Mm]y|[Mm]ine|[Mm]yself|[Uu]s|[Ww]e|[Oo]urs?)\b/;
/** A piece that starts so hangs on the words before it. */
const HANGS = /^(which|who|whom|whose|than|because|lest|whereof|whereby|as|nor|neither)\b/i;
const JOINS = /^(and|but|for|that|then|so|or)\b/i;
/** Where a long piece with no comma in it can still be breathed: before one of these. */
const SOFT = / (?=(?:and|that|which|who|whom|for|unto|upon|with|shall|in|to|of|by|is|are|from|than|as|according|therewith|under|into|have|hath)\b)/g;

const SHORTEST = 7;
const LONGEST = 58;

type Found = { score: number; inhale: string; exhale: string; god: boolean; mine: boolean };

/** The best place to part a verse in two breaths, however poor it is. */
function best(text: string, word?: string): Found | null {
  const pieces = (text.match(/[^,;:.?!]+[,;:.?!]*/g) ?? []).map(s => s.trim()).filter(Boolean);
  const lit = word ? new RegExp(`\\b${word}\\b`, 'i') : null;
  let top: Found | null = null;
  const look = (inhale: string, exhale: string, from: number, soft: boolean) => {
    if (Math.min(inhale.length, exhale.length) < SHORTEST || Math.max(inhale.length, exhale.length) > LONGEST) return;
    const all = `${inhale} ${exhale}`;
    if (/[()]/.test(all) || SAID.test(all)) return;
    const god = GOD.test(all);
    const mine = MINE.test(all);
    let score = from === 0 ? 3 : /[.:;?!]$/.test(pieces[from - 1]) ? 2 : 0;
    if (HANGS.test(inhale)) score -= 5;
    else if (JOINS.test(inhale)) score -= 2;
    score += /[.;:?!]$/.test(exhale) ? 2 : -2; // it comes to rest
    if (!soft) score += 2; // it is parted where the verse itself pauses
    if (/[.?!]$/.test(inhale)) score -= 0.5;
    if (god) score += 3;
    if (mine) score += 2;
    if (lit?.test(all)) score += 3; // the word that was found is in it
    score -= Math.abs(inhale.length - exhale.length) / 12; // two breaths of about the same length
    score -= Math.max(0, all.length - 78) / 8; // and not too long a one
    if (!top || score > top.score) top = { score, inhale, exhale, god, mine };
  };
  for (let i = 0; i < pieces.length; i++) {
    for (let j = i; j < pieces.length; j++) {
      for (let k = i; k < j; k++) look(pieces.slice(i, k + 1).join(' '), pieces.slice(k + 1, j + 1).join(' '), i, false);
    }
    for (const gap of pieces[i].matchAll(SOFT)) look(pieces[i].slice(0, gap.index), pieces[i].slice(gap.index + 1), i, true);
  }
  return top;
}

/** Good enough for a verse that nobody here has looked at: to God or about Him, and for most of them from me. */
const sure = (f: Found): boolean => f.god && f.score >= (f.mine ? 9 : 11) && !/\?/.test(`${f.inhale}${f.exhale}`);

const tidy = ({ inhale, exhale }: PrayLine): PrayLine => ({
  inhale: inhale[0].toUpperCase() + inhale.slice(1),
  exhale: exhale.replace(/[,;:]$/, '').replace(/([^.?!])$/, '$1.'),
});

/** The line of this verse to pray on the breath, or null when it is better read slowly. */
export function prayLine({ ref, text, word }: AVerse): PrayLine | null {
  const known = BREATH_LINES.find(l => l.source === ref);
  if (known) return { inhale: known.inhale, exhale: known.exhale };
  if (CHOSEN[ref]) return CHOSEN[ref];
  if (ODD.has(ref)) return null;
  const found = best(text, word);
  return found && (GOOD.has(ref) || sure(found)) ? tidy(found) : null;
}
