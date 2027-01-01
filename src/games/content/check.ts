// The rules a puzzle has to pass before any game shows it, whether it came with the app (src/games/packs, held to this
// by tests/games-packs.test.cjs) or from the app's AI (table public.game_content: checked when it reaches the phone,
// and again when it is used, see store.ts). The limits are the ones written in ../types.ts.
// Everything that can be told without a Bible to hand is told here: the shape, the lengths, plain characters, subjects
// that have no place in front of all ages, and a puzzle that gives its own answer away. Whether a verse really says
// what the puzzle says it does is for whoever writes the puzzle to check.
// Nothing here needs the app: the tests load this file on its own, and the server can keep a copy.

import { problem as gridProblem } from '../cross/grid';
import type { Basket, Items, Kind, RoadStep } from '../types';

type Bad = string | null;
type Fields = Record<string, unknown>;

const isFields = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v);
/** The first thing wrong, or null when nothing is. Each check is only made when the ones before it passed. */
function first(...checks: (() => Bad)[]): Bad {
  for (const check of checks) {
    const bad = check();
    if (bad) return bad;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// words

/** Small letters, with any accents taken off. */
function small(text: string): string {
  const low = text.toLowerCase();
  return /[\u00c0-\u024f]/.test(low) ? low.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : low;
}

/** The words (and figures) of a line in small letters. "Noah's Ark" is noah, ark. */
export function wordsOf(text: string): string[] {
  return small(text).replace(/['\u2019]s(?![a-z])/g, ' ').match(/[a-z0-9]+/g) ?? [];
}

const LITTLE = new Set('a an and as at by for from his her in into is it its my of on or our out that the their to up was who with'.split(' '));
/** The words that carry a name or a title, in order of the alphabet: two that come out the same are the same thing said twice. */
export function heart(text: string): string {
  const words = wordsOf(text).filter(w => !LITTLE.has(w));
  return [...new Set(words.length ? words : wordsOf(text))].sort().join(' ');
}

const ENDINGS = ['s', 'es', 'ed', 'er', 'ers', 'ing', 'ings', 'en', 'est', 'eth', 'ly', 'y', 'ous', 'ful', 'less', 'ness', 'ish', 'like', 'dom', 'hood', 'ship', 'ships', 'ess', 'man', 'men', 'erman', 'ermen'];
/** Words that only look as if they had an ending: a mother is not a moth with something added. */
const WHOLE = new Set('mother brother corner master easter flower shower tower ladder hammer summer every early ready party belly listen wicked'.split(' '));
const ODD_FORMS: Record<string, string> = { men: 'man', women: 'woman', feet: 'foot', teeth: 'tooth', geese: 'goose', mice: 'mouse', brethren: 'brother', ox: 'oxen' };

/** A word and everything it could be with its ending taken off: "loved" is loved, lov, love. */
function bases(word: string): string[] {
  const w = (Object.hasOwn(ODD_FORMS, word) ? ODD_FORMS[word] : undefined) ?? word;
  const out = [w];
  if (WHOLE.has(w)) return out;
  for (const end of ENDINGS) {
    if (!w.endsWith(end) || (end === 's' && w.endsWith('ss'))) continue;
    const s = w.slice(0, -end.length);
    // "many" is not "man", nor "army" an arm
    if (s.length < (end === 'y' ? 4 : 3)) continue;
    const last = s[s.length - 1];
    const but = s.slice(0, -1);
    out.push(s);
    if ('eio'.includes(end[0])) out.push(`${s}e`);
    if (last === s[s.length - 2]) out.push(but, ...(end === 'en' ? [`${but}e`] : []));
    if (last === 'i') out.push(`${but}y`, `${but}e`);
    if (last === 'v') out.push(`${but}f`, `${but}fe`);
  }
  return out;
}

/** Whether two words are one word with different endings (sin, sinner), or one is built on the other (angel, archangel). */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const mine = bases(a);
  if (bases(b).some(x => x.length >= 3 && mine.includes(x))) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 5 && (long.startsWith(short) || (long.endsWith(short) && long.length - short.length >= 3));
}

/** The word of a line that gives an answer away (the answer, or the same word with another ending), or null. */
export function givesAway(answer: string, line: string): string | null {
  const want = answer.toLowerCase();
  const words = wordsOf(line);
  for (const w of words) if (sameWord(want, w)) return w;
  // an answer of two words written as one ("REDSEA") that the line says as two
  for (let i = 0; i < words.length; i++) {
    let run = words[i];
    for (let j = i + 1; j < words.length && run.length < want.length; j++) {
      run += words[j];
      if (run === want) return words.slice(i, j + 1).join(' ');
    }
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// subjects that have no place in front of all ages

/** A list of words; "devil*" is every word that starts so. */
function listOf(words: string): { whole: Set<string>; starts: Map<string, string[]> } {
  const whole = new Set<string>();
  const starts = new Map<string, string[]>();
  for (const w of words.split(/\s+/)) {
    if (!w) continue;
    if (!w.endsWith('*')) {
      whole.add(w);
      continue;
    }
    // kept by their first three letters, so that a word is only compared with the few that could fit
    const start = w.slice(0, -1);
    const key = start.slice(0, 3);
    starts.set(key, [...(starts.get(key) ?? []), start]);
  }
  return { whole, starts };
}
type List = ReturnType<typeof listOf>;
const has = (list: List, word: string) => list.whole.has(word) || !!list.starts.get(word.slice(0, 3))?.some(s => word.startsWith(s));

/** Not in any puzzle, and not in a verse chosen for one. */
const NEVER = `
  hell hellfire devil* satan* demon demons demonic damn* lucifer beelzebub antichrist
  sex* lust lusts lusted lusting porn* erotic* nude* naked* breasts genital* penis vagina semen rape raped rapist incest* molest*
  whor* harlot* prostitut* fornicat* adulter* concubin* sodomy sodomite* circumcis* uncircumcis* foreskin*
  suicid* abort* behead* decapitat* disembowel* dismember* mutilat* massacre* genocid* tortur* gore gory corpse* strangl*
  piss* bastard* shit shits shitty shithead* bullshit* horseshit* fuck* motherfuck* bitch* crap slut* asshole* arsehole* butthole* jackass*
  badass* goddam* dammit damnit cunt* dick dicks dickhead* tits titties boob boobs nipple* testicl* turd turds poo boner boners horny
  orgasm* orgy orgies masturbat* dildo* condom* stripper* hooker* pimp pimps wank* tosser* twat twats bollocks raping rapes bestial* pedo*
  paedo* nigg* negro* fag fags faggot* dyke dykes homo homos queer queers tranny trannies kike kikes chink chinks gook gooks spic spics
  wetback* midget* gypsy gypsies lynch lynched lynching swastika* holocaust kkk jihad* isis hamas taliban
`;
/** Not in our own words either. (The King James Bible has an ass in it, and it is a donkey.) */
const NOT_OURS = `
  ass asses dumb* stupid* idiot* moron* retard* omg
  murder* slaughter* bloody bloodshed bloodthirst* torment* gun guns rifle rifles pistol* bomb bombs bombing terroris*
  drunkard* beer beers vodka whisky whiskey tequila booze* alcohol* drug drugs cocaine heroin marijuana cannabis vape* vaping cigar* tobacco
  politic* election* democrat* republican* liberals conservatives trump biden obama putin hitler nazi* communis* socialis* immigra* racis* feminis* covid* vaccin*
  gay lesbian* homosexual* transgender* lgbt*
  catholic* protestant* orthodox* evangelical* pope popes papal papist* vatican denomination* heretic* heresy heresies cult cults
  methodist* lutheran* presbyterian* anglican* episcopal* calvinis* mormon* pentecostal*
  muslim* islam* quran koran muhammad mohammed allah hindu* buddh* atheis* occult* voodoo tarot ouija horoscope*
`;
const IN_A_VERSE = listOf(NEVER);
const IN_OUR_WORDS = listOf(NEVER + NOT_OURS);
/** Not on the Potluck table, where any card can land in any line: nobody laughs at God, Mary or the cross. */
const TABLE = listOf(`
  god jesus christ lord mary messiah saviour savior trinity almighty crucif* resurrect* eucharist communion
  drunk drunken
`);
const TABLE_PHRASES = /\b(holy (spirit|ghost)|(on|the) cross|blessed (mother|virgin)|virgin)\b/i;

function subject(text: string, scripture: boolean): string | null {
  const list = scripture ? IN_A_VERSE : IN_OUR_WORDS;
  const word = wordsOf(text).find(w => has(list, w));
  return word ?? (!scripture && /\boh my god\b/i.test(text) ? 'oh my god' : null);
}

// ---------------------------------------------------------------------------------------------------------------------
// one line of words

/** Letters (with or without accents), figures, and the ordinary marks. Everything else is odd: links, tags, @, signs. */
const ODD = /[^A-Za-z\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u024f0-9 .,;:?!'"()&\u2018\u2019\u201c\u201d\u2013\u2014\u2026-]/;
/** "www.site.com" is made of plain characters too. */
const LINK = /[A-Za-z0-9]\.[A-Za-z]{2}/;
/** The end of a sentence, inside or outside its quotation marks. */
const ENDS = /[.!?\u2026]["'\u201d\u2019)]{0,2}$/;
/** A character for a message: itself when it can be seen, or its number. */
const named = (ch: string): string => (ch > ' ' && ch < '\u007f' ? ch : `U+${(ch.codePointAt(0) as number).toString(16).padStart(4, '0')}`);

/** What is wrong with a line, whatever it is for. `scripture`: these are the Bible's own words. */
function line(what: string, v: unknown, most: number, scripture = false): Bad {
  if (typeof v !== 'string') return `${what} is missing`;
  if (!v.trim()) return `${what} is empty`;
  if (v.length > most) return `${what} is ${v.length} letters long (${most} at most)`;
  const odd = ODD.exec(v);
  if (odd) return `${what} has an odd character (${named(String.fromCodePoint(v.codePointAt(odd.index) as number))})`;
  if (v !== v.trim() || v.includes('  ')) return `${what} has stray spaces`;
  if (LINK.test(v)) return `${what} has a dot with no space after it, like a link`;
  const word = subject(v, scripture);
  return word ? `${what} says \u201c${word}\u201d, which is not for all ages` : null;
}
/** A line that has to be a whole sentence. */
const sentence = (what: string, v: unknown, most: number): Bad => line(what, v, most) ?? (ENDS.test(v as string) ? null : `${what} does not end like a sentence`);
/** A name or a title: it starts with a capital or a figure. */
const title = (what: string, v: unknown, most: number): Bad => line(what, v, most) ?? (/^["\u201c]?[A-Z\u00c0-\u00dd0-9]/.test(v as string) ? null : `${what} does not start with a capital`);

/** A line with a blank in it, as words: "this" stands in the blank and is as long. (A second blank is left, and is odd.) */
const filled = (v: unknown): unknown => (typeof v === 'string' ? v.replace('____', 'this') : v);
/** A line that may have a blank in it, which stands by itself like the word it is there for. */
const gapped = (what: string, v: unknown, most: number): Bad => line(what, filled(v), most) ?? (/[A-Za-z0-9]____|____[A-Za-z0-9]/.test(v as string) ? `${what} has its blank stuck to a word` : null);

/** A list of exactly `count` things, each of which passes. */
function each(what: string, v: unknown, count: number, check: (item: unknown, place: number) => Bad): Bad {
  if (!Array.isArray(v)) return `${what} are missing`;
  if (v.length !== count) return `there are ${v.length} ${what}, not ${count}`;
  for (let i = 0; i < count; i++) {
    const bad = check(v[i], i);
    if (bad) return bad;
  }
  return null;
}
/** The first of a list that says the same as an earlier one (or as `right`). */
function twice(what: string, list: readonly string[], right?: string): Bad {
  const seen = new Set<string>();
  const answer = right === undefined ? '' : heart(right);
  for (const s of list) {
    const key = heart(s);
    if (right !== undefined && key === answer) return `${what} \u201c${s}\u201d is the right one`;
    if (seen.has(key)) return `${what} \u201c${s}\u201d is there twice`;
    seen.add(key);
  }
  return null;
}

// ---------------------------------------------------------------------------------------------------------------------
// where it is in the Bible

/** How many chapters each book has (the same list as supabase/functions/generate-quests). One that is not here is not a book. */
export const CHAPTERS: Readonly<Record<string, number>> = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34, Joshua: 24, Judges: 21, Ruth: 4,
  '1 Samuel': 31, '2 Samuel': 24, '1 Kings': 22, '2 Kings': 25, '1 Chronicles': 29, '2 Chronicles': 36, Ezra: 10,
  Nehemiah: 13, Esther: 10, Job: 42, Psalms: 150, Proverbs: 31, Ecclesiastes: 12, 'Song of Solomon': 8, Isaiah: 66,
  Jeremiah: 52, Lamentations: 5, Ezekiel: 48, Daniel: 12, Hosea: 14, Joel: 3, Amos: 9, Obadiah: 1, Jonah: 4, Micah: 7,
  Nahum: 3, Habakkuk: 3, Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 4, Matthew: 28, Mark: 16, Luke: 24, John: 21,
  Acts: 28, Romans: 16, '1 Corinthians': 16, '2 Corinthians': 13, Galatians: 6, Ephesians: 6, Philippians: 4,
  Colossians: 4, '1 Thessalonians': 5, '2 Thessalonians': 3, '1 Timothy': 6, '2 Timothy': 4, Titus: 3, Philemon: 1,
  Hebrews: 13, James: 5, '1 Peter': 5, '2 Peter': 3, '1 John': 5, '2 John': 1, '3 John': 1, Jude: 1, Revelation: 22,
};
/** The longest chapter there is (Psalm 119). */
const LAST_VERSE = 176;

export type Place = { book: string; chapter: number; lastChapter: number; from: number | null; to: number | null };
/** The same pattern as the app's own (src/lib/bibleReferences.ts), so that a reference can be opened as well as read. */
const PLACE = /^((?:[123] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)?) (\d{1,3})(?::(\d{1,3})(?:[-\u2013](\d{1,3}))?|[-\u2013](\d{1,3}))?$/;

/** A reference taken apart ("Psalm 23:1-3"), or a word on what is wrong with it. */
export function placeOf(ref: unknown): Place | string {
  const m = typeof ref === 'string' ? PLACE.exec(ref) : null;
  if (!m) return typeof ref === 'string' && ref ? `\u201c${ref.slice(0, 40)}\u201d is not written like \u201cPsalm 23:1\u201d` : 'there is no reference';
  const chapter = Number(m[2]);
  const lastChapter = m[5] ? Number(m[5]) : chapter;
  // one psalm is a Psalm, a run of them is Psalms
  if (m[1] === (m[5] ? 'Psalm' : 'Psalms')) return `\u201c${ref}\u201d should say ${m[5] ? 'Psalms' : 'Psalm'}`;
  const book = m[1] === 'Psalm' ? 'Psalms' : m[1];
  const most = Object.prototype.hasOwnProperty.call(CHAPTERS, book) ? CHAPTERS[book] : 0;
  if (!most) return `there is no book called ${m[1]}`;
  if (chapter < 1 || lastChapter > most) return `${book} has no chapter ${chapter < 1 ? chapter : lastChapter}`;
  const from = m[3] ? Number(m[3]) : null;
  const to = m[4] ? Number(m[4]) : from;
  if (lastChapter < chapter || (from !== null && to !== null && (from < 1 || to < from || to > LAST_VERSE))) return `\u201c${ref}\u201d has its verses wrong`;
  return { book, chapter, lastChapter, from, to };
}
const place = (ref: unknown): Bad => {
  const at = placeOf(ref);
  return typeof at === 'string' ? at : null;
};

const MONTHS: Readonly<Record<string, number>> = { January: 31, February: 29, March: 31, April: 30, May: 31, June: 30, July: 31, August: 31, September: 30, October: 31, November: 30, December: 31 };
/** A saint's feast day, "4 October". */
export function isFeast(v: unknown): boolean {
  const m = typeof v === 'string' ? /^([1-9]\d?) ([A-Z][a-z]+)$/.exec(v) : null;
  return !!m && Number(m[1]) <= (MONTHS[m[2]] ?? 0);
}

// ---------------------------------------------------------------------------------------------------------------------
// little pictures

/** Runs of picture characters, first and last. The newest ones (from after 2022) are left out: many phones show a box for them. */
const PICTURES: readonly [number, number][] = [
  [0x2194, 0x2199], [0x21a9, 0x21aa], [0x231a, 0x231b], [0x23e9, 0x23f3], [0x23f8, 0x23fa], [0x25b6, 0x25b6], [0x25c0, 0x25c0], [0x2600, 0x2604], [0x260e, 0x260e], [0x2611, 0x2611],
  [0x2614, 0x2615], [0x2618, 0x2618], [0x261d, 0x261d], [0x2620, 0x2620], [0x2622, 0x2623], [0x2626, 0x2626], [0x262a, 0x262a], [0x262e, 0x262f],
  [0x2638, 0x263a], [0x2640, 0x2640], [0x2642, 0x2642], [0x2648, 0x2653], [0x265f, 0x2660], [0x2663, 0x2663], [0x2665, 0x2666], [0x2668, 0x2668],
  [0x267b, 0x267b], [0x267e, 0x267f], [0x2692, 0x2697], [0x2699, 0x2699], [0x269b, 0x269c], [0x26a0, 0x26a1], [0x26a7, 0x26a7], [0x26aa, 0x26ab],
  [0x26b0, 0x26b1], [0x26bd, 0x26be], [0x26c4, 0x26c5], [0x26c8, 0x26c8], [0x26ce, 0x26cf], [0x26d1, 0x26d1], [0x26d3, 0x26d4], [0x26e9, 0x26ea],
  [0x26f0, 0x26f5], [0x26f7, 0x26fa], [0x26fd, 0x26fd], [0x2702, 0x2702], [0x2705, 0x2705], [0x2708, 0x270d], [0x270f, 0x270f], [0x2712, 0x2712],
  [0x2714, 0x2714], [0x2716, 0x2716], [0x271d, 0x271d], [0x2721, 0x2721], [0x2728, 0x2728], [0x2733, 0x2734], [0x2744, 0x2744], [0x2747, 0x2747],
  [0x274c, 0x274c], [0x274e, 0x274e], [0x2753, 0x2755], [0x2757, 0x2757], [0x2763, 0x2764], [0x2795, 0x2797], [0x27a1, 0x27a1], [0x2934, 0x2935],
  [0x2b05, 0x2b07], [0x2b1b, 0x2b1c], [0x2b50, 0x2b50], [0x2b55, 0x2b55], [0x1f300, 0x1f321], [0x1f324, 0x1f393], [0x1f396, 0x1f397],
  [0x1f399, 0x1f39b], [0x1f39e, 0x1f3f0], [0x1f3f3, 0x1f3f5], [0x1f3f7, 0x1f3fa], [0x1f400, 0x1f4fd], [0x1f4ff, 0x1f53d], [0x1f549, 0x1f54e],
  [0x1f550, 0x1f567], [0x1f56f, 0x1f570], [0x1f573, 0x1f57a], [0x1f587, 0x1f587], [0x1f58a, 0x1f58d], [0x1f590, 0x1f590], [0x1f595, 0x1f596],
  [0x1f5a4, 0x1f5a5], [0x1f5a8, 0x1f5a8], [0x1f5b1, 0x1f5b2], [0x1f5bc, 0x1f5bc], [0x1f5c2, 0x1f5c4], [0x1f5d1, 0x1f5d3], [0x1f5dc, 0x1f5de],
  [0x1f5e1, 0x1f5e1], [0x1f5e3, 0x1f5e3], [0x1f5e8, 0x1f5e8], [0x1f5ef, 0x1f5ef], [0x1f5f3, 0x1f5f3], [0x1f5fa, 0x1f64f], [0x1f680, 0x1f6c5],
  [0x1f6cb, 0x1f6d2], [0x1f6d5, 0x1f6d7], [0x1f6dc, 0x1f6e5], [0x1f6e9, 0x1f6e9], [0x1f6eb, 0x1f6ec], [0x1f6f0, 0x1f6f0], [0x1f6f3, 0x1f6fc],
  [0x1f7e0, 0x1f7eb], [0x1f7f0, 0x1f7f0], [0x1f90c, 0x1f93a], [0x1f93c, 0x1f945], [0x1f947, 0x1f9ff], [0x1fa70, 0x1fa7c], [0x1fa80, 0x1fa88],
  [0x1fa90, 0x1fabd], [0x1fabf, 0x1fac5], [0x1face, 0x1fadb], [0x1fae0, 0x1fae8], [0x1faf0, 0x1faf8],
];
/** The ones that are a plain letter-like sign unless U+FE0F comes after them: the sun, the dove, the candle, the sword. */
const PLAIN_SIGNS: readonly [number, number][] = [
  [0x2194, 0x21aa], [0x23ed, 0x23ef], [0x23f1, 0x23f2], [0x23f8, 0x23fa], [0x25b6, 0x25b6], [0x25c0, 0x25c0], [0x2600, 0x2604], [0x260e, 0x260e], [0x2611, 0x2611],
  [0x2618, 0x2618], [0x261d, 0x261d], [0x2620, 0x2642], [0x265f, 0x267e], [0x2692, 0x2692], [0x2694, 0x26a0], [0x26a7, 0x26a7], [0x26b0, 0x26b1],
  [0x26c8, 0x26c8], [0x26cf, 0x26d3], [0x26e9, 0x26e9], [0x26f0, 0x26f1], [0x26f4, 0x26f4], [0x26f7, 0x26f9], [0x2702, 0x2702], [0x2708, 0x2709],
  [0x270c, 0x2721], [0x2733, 0x2747], [0x2763, 0x2764], [0x27a1, 0x2b07], [0x1f321, 0x1f321], [0x1f324, 0x1f32c], [0x1f336, 0x1f336],
  [0x1f37d, 0x1f37d], [0x1f396, 0x1f39f], [0x1f3cb, 0x1f3ce], [0x1f3d4, 0x1f3df], [0x1f3f3, 0x1f3f3], [0x1f3f5, 0x1f3f7], [0x1f43f, 0x1f43f],
  [0x1f441, 0x1f441], [0x1f4fd, 0x1f4fd], [0x1f549, 0x1f54a], [0x1f56f, 0x1f579], [0x1f587, 0x1f590], [0x1f5a5, 0x1f5fa], [0x1f6cb, 0x1f6cb],
  [0x1f6cd, 0x1f6cf], [0x1f6e0, 0x1f6e9], [0x1f6f0, 0x1f6f3],
];
/** Whether a character is in one of the runs, which are in order (so only a handful are looked at). */
function within(runs: readonly [number, number][], c: number): boolean {
  let low = 0;
  let high = runs.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (c < runs[mid][0]) high = mid - 1;
    else if (c > runs[mid][1]) low = mid + 1;
    else return true;
  }
  return false;
}
const JOINER = 0x200d;
const AS_PICTURE = 0xfe0f;
const isSkin = (c: number) => c >= 0x1f3fb && c <= 0x1f3ff;

/** The pictures in a string, each with the signs that belong to it. Null when anything else is in there. */
export function picturesIn(text: string): string[] | null {
  const all = [...text];
  const out: string[] = [];
  let joined = false;
  for (let i = 0; i < all.length; i++) {
    let ch = all[i];
    const c = ch.codePointAt(0) as number;
    const last = out.length - 1;
    if (c === JOINER || c === AS_PICTURE || isSkin(c)) {
      // these only ever follow a picture
      if (last < 0 || joined) return null;
      out[last] += ch;
      joined = c === JOINER;
      continue;
    }
    if (ch >= '0' && ch <= '9') {
      // a figure in a box: the figure and the two signs after it are one picture
      if (all[i + 1] !== '\ufe0f' || all[i + 2] !== '\u20e3') return null;
      ch += all[++i] + all[++i];
    } else if (!within(PICTURES, c)) return null;
    if (joined) out[last] += ch;
    else out.push(ch);
    joined = false;
  }
  return joined ? null : out;
}

/** What is in there that is not a picture, for a message. */
function strange(text: string): string {
  const bad = [...text].find(ch => !/[0-9\u200d\ufe0f\u20e3]/.test(ch) && !isSkin(ch.codePointAt(0) as number) && !within(PICTURES, ch.codePointAt(0) as number));
  return bad === undefined ? 'the emoji do not hang together' : `the emoji have something in them that is not an emoji every phone has (${named(bad)})`;
}

/** With U+FE0F put in after each sign that needs it to be drawn as a picture. */
function pictured(text: string): string {
  const all = [...text];
  let out = '';
  all.forEach((ch, i) => {
    out += ch;
    const next = all[i + 1]?.codePointAt(0) ?? 0;
    if (next !== AS_PICTURE && !isSkin(next) && within(PLAIN_SIGNS, ch.codePointAt(0) as number)) out += '\ufe0f';
  });
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// the names in Who Am I?

/** Words in a name that are not the name. */
const TITLES = new Set('saint st king queen prince princess prophet prophetess apostle priest high good wise great elder younger old blessed man men woman women boy girl servant son daughter wife widow mother father brother sister sisters law baby child god jesus christ lord israel'.split(' '));
/** Names that are also ordinary words: only a clue that writes them as a name says them. */
const ORDINARY = new Set('job mark lot eve ham dan will rose grace hope joy faith pearl clement felix'.split(' '));
/** People with two names: the one is no wrong answer for the other. */
const ALSO_CALLED = ['abram abraham', 'sarai sarah', 'jacob israel', 'saul paul', 'simon peter', 'cephas peter', 'levi matthew', 'hadassah esther', 'didymus thomas', 'nathanael bartholomew'].map(s => s.split(' '));

/** The word of a clue that says the name, or null. */
function saysName(name: string, clue: string): string | null {
  // "Mary, the mother of Jesus" is Mary
  const own = (name.split(/,| \(/)[0].match(/[A-Za-z\u00c0-\u024f]+/g) ?? []).filter(w => /^[A-Z\u00c0-\u00dd]/.test(w) && !TITLES.has(small(w)) && !LITTLE.has(small(w)));
  const said = clue.replace(/['\u2019]s(?![a-z])/g, ' ').match(/[A-Za-z\u00c0-\u024f]+/g) ?? [];
  for (const w of own) {
    const low = small(w);
    const hit = said.find(s => s === w || (!ORDINARY.has(low) && (small(s) === low || small(s) === `${low}s`)));
    if (hit) return hit;
  }
  if (own.length) return null;
  // a name made of ordinary words ("The woman at the well"): a clue may use one of them, not all
  const heard = new Set(wordsOf(clue));
  return heart(name).split(' ').every(w => heard.has(w)) ? name : null;
}
function oneAndTheSame(a: string, b: string): boolean {
  const [x, y] = [heart(a), heart(b)];
  return ALSO_CALLED.some(pair => pair.includes(x) && pair.includes(y));
}

// ---------------------------------------------------------------------------------------------------------------------
// one check for each kind

/** A clue and its answer, in a crossword or on the way into one. */
function clueAndAnswer(b: Fields): Bad {
  return first(
    () => (typeof b.answer === 'string' && /^[A-Z]{3,9}$/.test(b.answer) ? null : 'the answer is not three to nine capital letters'),
    () => line('the answer', b.answer, 9),
    // "Be still, and ____ that I am God" is a fine clue
    () => gapped('the clue', b.clue, 70),
    () => {
      const word = givesAway(b.answer as string, b.clue as string);
      return word ? `the clue gives ${b.answer} away (\u201c${word}\u201d)` : null;
    },
    () => (b.ref === undefined ? null : place(b.ref)),
  );
}

/** A whole crossword: the grid by the grid's own rules, and then every clue in it by ours. */
function crossword(b: Fields): Bad {
  const bad = gridProblem(b);
  if (bad) return `the grid: ${bad}`;
  const { across, down } = b as unknown as Items['cross'];
  for (const e of [...across, ...down]) {
    const wrong = clueAndAnswer(e);
    if (wrong) return `${e.answer}: ${wrong}`;
  }
  return null;
}

const CHECKS: { [K in Kind]: (b: Fields) => Bad } = {
  word: b =>
    first(
      () => (typeof b.word === 'string' && /^[a-z]{5}$/.test(b.word) ? null : 'the word is not five small letters'),
      () => line('the word', b.word, 5),
      () => place(b.ref) ?? ((placeOf(b.ref) as Place).from !== null && (placeOf(b.ref) as Place).to === (placeOf(b.ref) as Place).from ? null : 'the reference is not one verse'),
      () => line('the verse', b.text, 600, true),
      // the same way of finding it as the page that lights it up (Verse in ../ui.tsx)
      () => ((b.text as string).split(/([A-Za-z]+(?:\u2019[a-z]+)?)/).some(w => w.toLowerCase() === b.word) ? null : `\u201c${b.word}\u201d is not in the verse`),
      () => line('the hint', b.hint, 90),
      () => {
        const word = givesAway(b.word as string, b.hint as string);
        return word ? `the hint gives the word away (\u201c${word}\u201d)` : null;
      },
      () => {
        const book = (placeOf(b.ref) as Place).book.replace(/^\d /, '');
        const says = book === 'Psalms' ? /\bpsalms?\b/i : book === 'Proverbs' ? /\bproverbs?\b/i : new RegExp(`\\b${book}\\b`);
        return says.test(b.hint as string) ? `the hint names the book (${book})` : null;
      },
    ),
  clue: clueAndAnswer,
  cross: crossword,
  who: b =>
    first(
      () => title('the name', b.name, 40),
      () =>
        each('clues', b.clues, 5, (c, i) => {
          const bad = sentence(`clue ${i + 1}`, c, 90);
          if (bad) return bad;
          const word = saysName(b.name as string, c as string);
          return word ? `clue ${i + 1} says the name (\u201c${word}\u201d)` : null;
        }),
      () => twice('the clue', b.clues as string[]),
      () => each('wrong names', b.wrong, 5, (w, i) => title(`wrong name ${i + 1}`, w, 40)),
      () => twice('the wrong name', b.wrong as string[], b.name as string),
      () => {
        const other = (b.wrong as string[]).find(w => oneAndTheSame(w, b.name as string));
        return other ? `the wrong name \u201c${other}\u201d is another name for ${b.name}` : null;
      },
      () => sentence('the line about them', b.about, 160),
      () => (isFeast(b.ref) ? null : place(b.ref)),
    ),
  fact: b =>
    first(
      () => line('the line', b.say, 110),
      () => (/\.["\u201d]?$/.test(b.say as string) ? null : 'the line does not end with a full stop'),
      () => (typeof b.yes === 'boolean' ? null : 'it does not say whether it happened'),
      () => sentence('the why', b.why, 160),
      () => place(b.ref),
    ),
  emoji: b =>
    first(
      () => {
        if (typeof b.emoji !== 'string' || b.emoji.length > 80) return 'the emoji are missing';
        const all = picturesIn(b.emoji);
        if (!all) return strange(b.emoji);
        return all.length < 2 || all.length > 6 ? `there are ${all.length} emoji, not two to six` : null;
      },
      () => title('the title', b.title, 40),
      () => each('wrong titles', b.wrong, 3, (w, i) => title(`wrong title ${i + 1}`, w, 40)),
      () => twice('the wrong title', b.wrong as string[], b.title as string),
      () => sentence('the line', b.line, 140),
      () => place(b.ref),
    ),
  baskets: b =>
    first(
      () =>
        each('baskets', b.baskets, 4, (one, i) => {
          if (!isFields(one)) return `basket ${i + 1} is missing`;
          // ("____ of God" is a good basket too)
          const bad = gapped(`the name of basket ${i + 1}`, one.name, 40) ?? (/^["\u201c]?(____|[A-Z0-9])/.test(one.name as string) ? null : `the name of basket ${i + 1} does not start with a capital`);
          return bad ?? each(`words in \u201c${one.name}\u201d`, one.words, 4, w => line(`a word in \u201c${one.name}\u201d`, w, 14));
        }),
      () => {
        const baskets = b.baskets as Basket[];
        return twice('the basket', baskets.map(x => x.name)) ?? twice('the word', baskets.flatMap(x => x.words));
      },
      () => {
        for (const { name, words } of b.baskets as Basket[]) {
          const said = new Set(wordsOf(name));
          const told = words.find(w => wordsOf(w).length > 0 && wordsOf(w).every(x => said.has(x)));
          if (told) return `the basket \u201c${name}\u201d has its own word in its name (\u201c${told}\u201d)`;
        }
        return null;
      },
    ),
  potline: b =>
    first(
      () => (typeof b.line === 'string' && !b.line.includes('____') ? 'the line has no blank (____)' : null),
      () => gapped('the line', b.line, 110),
      () => table('the line', b.line as string),
    ),
  potcard: b =>
    first(
      () => line('the card', b.card, 60),
      () => (/[A-Za-z0-9\u00c0-\u024f)"\u201d\u2019]$/.test(b.card as string) ? null : 'the card ends with a mark, and it has to fit inside a sentence'),
      () => (/^(A|An|The|My|Your|His|Her|Our|Their|Some|Somebody|Someone|One|Two|Three|Four|Seven|Ten|Forty|All|Every|Too|Just|Being|Having|Getting)\b/.test(b.card as string) ? 'the card starts with a capital, and it is not a name' : null),
      () => table('the card', b.card as string),
    ),
  road: b =>
    first(
      () => title('the title', b.title, 60),
      () => place(b.ref),
      () => sentence('the start', b.start, 280),
      () =>
        each('steps', b.steps, 3, (s, i) => {
          if (!isFields(s)) return `step ${i + 1} is missing`;
          const bad = sentence(`the question of step ${i + 1}`, s.ask, 120);
          if (bad) return bad;
          const many = Array.isArray(s.options) ? s.options.length : 0;
          if (many < 2 || many > 3) return `step ${i + 1} has ${many} ways on, not two or three`;
          return (
            each(`ways on in step ${i + 1}`, s.options, many, (o, k) => {
              if (!isFields(o)) return `way ${k + 1} of step ${i + 1} is missing`;
              return line(`way ${k + 1} of step ${i + 1}`, o.say, 60) ?? sentence(`what comes of way ${k + 1} of step ${i + 1}`, o.then, 200);
            }) ?? twice(`step ${i + 1}: the way`, (s as RoadStep).options.map(o => o.say))
          );
        }),
      () => sentence('the truth', b.truth, 320),
      // (it need not be there. But one that points at no sign would send people looking for a way that is not there.)
      () => (b.way === undefined || trueSigns(b.way, b.steps) ? null : 'the true way does not name a sign at each of the three steps'),
    ),
};

/** The true way of a story, if it is one: for each step the number of one of its signs. */
function trueSigns(way: unknown, steps: unknown): way is number[] {
  if (!Array.isArray(way) || !Array.isArray(steps) || way.length !== steps.length) return false;
  return way.every((n, i) => Number.isInteger(n) && n >= 0 && isFields(steps[i]) && Array.isArray(steps[i].options) && n < steps[i].options.length);
}

/** Potluck only: what may not be joked about. */
function table(what: string, text: string): Bad {
  const word = wordsOf(text).find(w => has(TABLE, w)) ?? TABLE_PHRASES.exec(text)?.[0];
  return word ? `${what} says \u201c${word}\u201d, which Potluck does not joke about` : null;
}

/**
 * What is wrong with a puzzle, in a few plain words, or null when nothing is and it can be shown. Safe with anything at
 * all: it is used on what the server sends and on what was saved on the phone.
 */
export function problem(kind: Kind, body: unknown): string | null {
  if (!Object.prototype.hasOwnProperty.call(CHECKS, kind)) return `there is no kind called ${String(kind)}`;
  if (!isFields(body)) return 'it is not a puzzle';
  try {
    return CHECKS[kind](body);
  } catch {
    return 'it is not a puzzle';
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// tidying

/** Typed quotation marks made into printed ones, and "LORD" as the app spells it. */
const tidy = (s: string): string =>
  s
    .replace(/(^|[\s(\u2014])"/g, '$1\u201c')
    .replace(/"/g, '\u201d')
    .replace(/'/g, '\u2019')
    .replace(/\b(LORD|GOD)(\u2019S)?\b/g, (_all, w: string, own?: string) => w[0] + w.slice(1).toLowerCase() + (own ? '\u2019s' : ''));
const tidied = <T extends readonly string[]>(list: T): T => list.map(tidy) as unknown as T;
/** A clue that comes from no verse has no `ref` at all, rather than an empty one. */
const ref = (v?: string): { ref?: string } => (v === undefined ? {} : { ref: v });

/** How well known it is, for Easy and Hard (../level.ts). 2 is what "nothing said" means, so it is left out. */
const graded = (v: unknown): { level?: 1 | 3 } => (v === 1 || v === 3 ? { level: v } : {});

const CLEAN: { [K in Kind]: (b: Items[K]) => Items[K] } = {
  word: b => ({ word: b.word, ref: b.ref, text: tidy(b.text), hint: tidy(b.hint), ...graded(b.level) }),
  clue: b => ({ answer: b.answer, clue: tidy(b.clue), ...ref(b.ref), ...graded(b.level) }),
  cross: b => {
    const entry = (e: Items['cross']['across'][number]) => ({ n: e.n, r: e.r, c: e.c, answer: e.answer, clue: tidy(e.clue), ...ref(e.ref) });
    return { rows: [...b.rows], across: b.across.map(entry), down: b.down.map(entry) };
  },
  who: b => ({ name: tidy(b.name), clues: tidied(b.clues), wrong: tidied(b.wrong), about: tidy(b.about), ref: b.ref, ...graded(b.level) }),
  fact: b => ({ say: tidy(b.say), yes: b.yes, why: tidy(b.why), ref: b.ref, ...graded(b.level) }),
  emoji: b => ({ emoji: pictured(b.emoji), title: tidy(b.title), wrong: tidied(b.wrong), line: tidy(b.line), ref: b.ref, ...graded(b.level) }),
  baskets: b => ({ baskets: b.baskets.map(x => ({ name: tidy(x.name), words: tidied(x.words) })) as Items['baskets']['baskets'], ...graded(b.level) }),
  potline: b => ({ line: tidy(b.line) }),
  potcard: b => ({ card: tidy(b.card) }),
  road: b => ({
    title: tidy(b.title),
    ref: b.ref,
    start: tidy(b.start),
    steps: b.steps.map(s => ({ ask: tidy(s.ask), options: s.options.map(o => ({ say: tidy(o.say), then: tidy(o.then) })) })) as Items['road']['steps'],
    truth: tidy(b.truth),
    ...graded(b.level),
    ...(trueSigns(b.way, b.steps) ? { way: [...b.way] } : {}),
  }),
};

/** A puzzle that has passed problem(), with only the fields its kind has (nothing extra is kept) and its marks tidied. */
export function cleaned<K extends Kind>(kind: K, body: unknown): Items[K] {
  return CLEAN[kind](body as Items[K]);
}
