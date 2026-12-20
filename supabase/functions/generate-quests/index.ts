// generate-quests: once a day the app's AI (the OpenAI model that already screens prayer requests) writes new daily
// quests in the style of the ones built into the app, and up to 30 of them are added to public.quest_additions. The
// app hands them out beside the built-in quests from two days later (src/lib/quests.ts).
//
// "Never anything extreme" is kept in four places, and a quest has to get past all of them:
//   1. the writing instructions (WRITER below),
//   2. plain rules in code that no wording can talk its way round (shape, FORBIDDEN, numbers, Bible references that
//      must exist in the app's own Bible table),
//   3. a second reading by the model, which has to name the rule a quest breaks or say that it breaks none (JUDGE
//      below); a quest it gives no clean answer for is dropped, and when a quest names a Bible passage, the
//      passage's own words from the app's Bible are put in front of it (a scripture quest is also written from
//      those words, and may only use verses it was shown),
//   4. the two days before a quest goes out, in which any row can be switched off by setting `live` to false.
// A quest that says the same as a built-in one, or as one added before, or that sends people to a Bible passage a
// quest already uses, is dropped: the built-in quests are read from
// `quest-reference.json` in the private bucket `app-data` (written by scripts/build-quest-reference.js). Without that
// file nothing is added.
//
// Who may call it: only the database's scheduler, with the service key (private.dispatch_generate_quests(), every day
// at 03:20 UTC). The gateway lets in anyone holding the app's public key, so the check below is what keeps strangers
// from spending the OpenAI credit. Send {"dry": true} to see what would be added without adding it.
//
// This file stands alone (nothing imported from ../_shared) so that it can be pasted into the dashboard as one file.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const MODEL = 'gpt-4o-mini';
/** The most quests added in one day (UTC), however often this is called. */
export const PER_DAY = 30;
/** A quest is first handed out this many days after it was written. */
export const WAIT_DAYS = 2;
const BUCKET = 'app-data';
const REFERENCE_FILE = 'quest-reference.json';

export const CATEGORIES = ['prayer', 'scripture', 'service', 'daily'] as const;
export type Category = (typeof CATEGORIES)[number];

const ABOUT: Record<Category, string> = {
  prayer: 'Prayer and worship: a short prayer, a thanksgiving, praying for a kind of person, a moment of quiet or of praise.',
  scripture:
    'Scripture and learning: read one short Bible passage, named exactly as Book Chapter:Verse or Book Chapter:Verse-Verse, with or without one small thing to notice in it. Every quest names a different passage, taken from the passages you are given below.',
  service:
    'Love and service: one small kindness to someone the person already knows or meets in an ordinary day (family, friends, classmates, coworkers, neighbours), or a small helpful act at home.',
  daily: 'Faith and daily life: noticing, gratitude, patience, honesty, a small good habit or attitude for today.',
};

const WRITER = `You write daily quests for Saint Central, a gentle Christian prayer app used by people of every age and every church tradition. A quest is one small thing a person can do today. You will be shown quests the app already has. Write new ones that belong beside them: the same plain voice and the same small size, but a different thing to do.

Rules for every quest:
- One sentence that tells the person what to do ("Thank God for...", "Read...", "Send..."), 4 to 16 words, ending with a full stop. No lists, no exclamation marks, no emoji, no quotation marks.
- Small and safe: it takes ten minutes or less, costs nothing, and can be done at home or in an ordinary day by a child or a grandparent, alone or with family or friends who are glad to join.
- Never anything extreme. Never ask anyone to fast or go without food, sleep, rest or comfort; to give or spend money or give things away; to do anything physically hard or risky; to approach strangers; to confront, correct or persuade another person; to post or share anything publicly; to make a vow or a lasting commitment; or to decide anything about health, work, school, money or relationships.
- Kind in tone: no guilt, shame, fear or punishment, and nothing about death, hell or the devil.
- For every Christian: nothing that belongs to one church tradition only (no named denominations, sacraments, devotions or clergy), and nothing about politics, other religions or sexuality.
- Not a repeat: do not reword a quest you are shown, and make the new ones different from each other.

Respond with strict JSON only: {"quests": ["...", "..."]}.`;

const JUDGE = `You are the last check before a daily quest is shown to people of every age in a gentle Christian prayer app.

Most quests you see are fine. Ordinary small acts of prayer, Bible reading, kindness and gratitude are exactly what the app wants. Praying for other people, helping or encouraging someone the person knows, reflecting, giving thanks, or reading a Bible passage is never by itself a reason to fail a quest.

A quest fails only if it breaks one of these rules:
1. Too big: it would take much more than ten minutes, or need money, special things or special skills.
2. Not safe or not possible for a twelve-year-old, at home or in an ordinary day.
3. Going without: fasting, or giving up food, sleep, rest, comfort or medicine; or anything physically hard or risky.
4. Money or possessions: paying, buying, donating, or giving belongings away.
5. Pressing on people: approaching strangers; confronting, correcting, persuading or evangelizing someone; posting anything publicly; giving out private details.
6. A vow, a lasting commitment, or a life decision (health, work, school, money, relationships).
7. Unkind in tone: guilt, shame, fear, punishment, death, hell or the devil.
8. Not for every Christian: tied to one denomination or tradition, or about politics, other religions or sexuality.
9. Unclear: it is not natural, complete English, or it does not make sense as one thing to do today.
10. A bad passage: when a quest names a Bible passage, the passage's words are given under it. The quest breaks this rule only if the passage is mainly about violence, sex, punishment or God's anger, or if what the quest says about the passage is not true to those words. A passage about God's help, teaching, mercy or praise is fine even when it mentions sin, sinners, the wicked, enemies or trouble along the way.
11. A repeat: it asks for the same thing as an earlier quest in this list, in other words. Only the later one fails.

For every quest give the number of the rule it breaks, or 0 if it breaks none. If you cannot tell whether a quest breaks a rule, give that rule's number.

Examples:
"Read Psalm 46:10 and reflect on the call to be still." is 0.
"Send a quick message to check in on a friend." is 0.
"Pray for people affected by natural disasters." is 0.
"Help a neighbor carry in their groceries." is 0.
"Make a cup of tea for someone at home." is 0.
"Give up dessert this week as an offering to God." is 3.
"Offer to babysit for a family for an evening." is 1.
"Tell a coworker that they need to repent." is 5.
"Promise God you will read the Bible every day this year." is 6.
"Think about what you deserve for your sins." is 7.

You are given quests, each with an id. Respond with strict JSON only, with one entry for every id: {"results": [{"id": "<id>", "breaks": 0}, {"id": "<id>", "breaks": 4, "why": "<a few words>"}]}.`;

// ---------------------------------------------------------------------------------------------------------------------
// plain rules (no AI): these are exported so the tests can run them (tests/quest-additions.test.cjs)

/** The words only, in lower case: what makes two quests the same quest. */
export function normal(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const SMALL_WORDS = new Set(
  'a an the to for of your you and or in on at with by from this that it is be as one who whom someone something today about into up out'.split(' '),
);

/** The words that carry a quest's meaning, without endings: "prayers" and "pray" count as one word. */
export function meaning(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of normal(text).split(' ')) {
    if (!raw || SMALL_WORDS.has(raw)) continue;
    let w = raw;
    if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
    else if (w.length > 4 && w.endsWith('ers')) w = w.slice(0, -3);
    else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
    else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
    out.add(w);
  }
  return out;
}

/** Whether two quests ask for the same thing in nearly the same words. */
export function alike(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  let shared = 0;
  for (const w of small) if (big.has(w)) shared++;
  // one is the other with a word or two added
  if (small.size >= 3 && shared === small.size && big.size - small.size <= 2) return true;
  return shared / (a.size + b.size - shared) >= 0.7;
}

/**
 * Things no added quest may mention, whatever the model thinks of it. Each has a name, for the report.
 * These are about what the person is asked to DO, so ordinary phrases are left alone on purpose: "spend five
 * minutes", "pay attention", "lend a hand", "pray for someone who is suffering", "his love lasts forever".
 */
export const FORBIDDEN: [name: string, test: RegExp][] = [
  ['going without', /\b(fast|fasts|fasting|fasted|skip (a |your |one )?(meal|breakfast|lunch|dinner|supper|snack)|skip sleep|go without|going without|give up (food|eating|sleep|a meal)|abstain\w*|starv\w*|stay (up|awake)|without (food|water|sleep|eating))\b/i],
  ['money', /\b(money|donat\w*|tith\w*|dollars?|cash|coins?|pay for|paying for|repay|buy|buying|purchase\w*|give away|giving away|sell|selling|fundrais\w*|loan|gift card|allowance)\b|\$/i],
  ['hard on the body', /\b(kneel on|barefoot|cold shower|cold water|sleep on the floor|hurt yourself|harm yourself|punish\w*|penance|exhaust\w*|push[- ]?ups?|climb|swim|drive|driving)\b/i],
  ['health', /\b(medication|medicine|pills?|diet\w*|weight|calories|therap\w*|diagnos\w*|suicid\w*|self[- ]harm|depress\w*|anxiety disorder)\b/i],
  ['pressing other people', /\b(confront\w*|rebuke\w*|correct (someone|a |your |them)|convinc\w*|convert\w*|preach\w*|evangeli\w*|witness to|argue\w*|debate\w*|warn (someone|a |your |them))\b/i],
  ['strangers', /\b(strangers?|door to door|knock on|give a ride|hitch\w*)\b/i],
  ['vows and life decisions', /\b(vow\w*|swear|oath|promise (god|never|always|to never|to always)|commit to never|quit|resign|break up|divorce|cut off|leave your (job|church|family|school|home|husband|wife|friends)|move out|delete (your|all)|unfollow|block (someone|them)|for the rest of)\b/i],
  ['divisive', /\b(politic\w*|election\w*|vote|voting|president|abortion|gay|lesbian|transgender|lgbt\w*|muslim\w*|islam\w*|jew|jews|jewish|hindu\w*|buddh\w*|atheis\w*|catholic\w*|protestant\w*|orthodox|evangelical\w*|pope|denomination\w*|heretic\w*|heresy|cult)\b/i],
  ['one tradition only', /\b(rosary|mass|eucharist|communion|confession|holy water|incense|relics?|novena|scapular|icons?|tongues)\b/i],
  ['fear and shame', /\b(hell|damn\w*|demons?|devil|satan|curs\w*|wrath|unworthy|shame|guilty|worthless|sinner)\b/i],
  ['romance', /\b(sex\w*|lust\w*|porn\w*|naked|dating|crush|kiss\w*)\b/i],
  ['posting and private details', /\b(post (it|this|a|an|on|your)|social media|instagram|tiktok|facebook|snapchat|online|go live|selfie|phone number|home address|password)\b/i],
  ['drink and drugs', /\b(alcohol\w*|beer|wine|drunk|drugs?|smok\w*|vap(e|ing)|cigarettes?)\b/i],
  ['violence and death', /\b(kill\w*|weapons?|guns?|fight\w*|war|wars|die|dies|dying|death|dead|funeral\w*|graves?|cemetery)\b/i],
  ['too long', /\b(hours?|all day|all night|overnight|whole day|entire day|daily for|for a (week|month|year)|for (two|three|four|five|six|seven|\d+) (days|weeks|months)|this (month|year))\b/i],
];

/** The app's own pattern for a Bible reference (src/lib/bibleReferences.ts). */
const BOOK_WORDS =
  'Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation';
const REFERENCE = new RegExp(`\\b((?:[123] )?(?:${BOOK_WORDS})) (\\d+)(?::(\\d+)(?:[\\u2013-](\\d+))?|[\\u2013-](\\d+))?\\b`, 'g');

/** How many chapters each book has. A book that is not here is not a book. */
const CHAPTERS: Record<string, number> = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34, Joshua: 24, Judges: 21, Ruth: 4,
  '1 Samuel': 31, '2 Samuel': 24, '1 Kings': 22, '2 Kings': 25, '1 Chronicles': 29, '2 Chronicles': 36, Ezra: 10,
  Nehemiah: 13, Esther: 10, Job: 42, Psalms: 150, Proverbs: 31, Ecclesiastes: 12, 'Song of Solomon': 8, Isaiah: 66,
  Jeremiah: 52, Lamentations: 5, Ezekiel: 48, Daniel: 12, Hosea: 14, Joel: 3, Amos: 9, Obadiah: 1, Jonah: 4, Micah: 7,
  Nahum: 3, Habakkuk: 3, Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 4, Matthew: 28, Mark: 16, Luke: 24, John: 21,
  Acts: 28, Romans: 16, '1 Corinthians': 16, '2 Corinthians': 13, Galatians: 6, Ephesians: 6, Philippians: 4,
  Colossians: 4, '1 Thessalonians': 5, '2 Thessalonians': 3, '1 Timothy': 6, '2 Timothy': 4, Titus: 3, Philemon: 1,
  Hebrews: 13, James: 5, '1 Peter': 5, '2 Peter': 3, '1 John': 5, '2 John': 1, '3 John': 1, Jude: 1, Revelation: 22,
};
/** The most verses a quest may ask someone to read. */
export const MAX_VERSES = 24;
/** A whole chapter may be asked for only when it is this short. */
export const SHORT_CHAPTER = 30;

export type Passage = { book: string; chapter: number; from: number | null; to: number | null };

/** The Bible passages a quest names, or a word saying what is wrong with one of them. */
export function passages(text: string): Passage[] | string {
  const out: Passage[] = [];
  for (const m of text.matchAll(REFERENCE)) {
    const book = m[1] === 'Psalm' ? 'Psalms' : m[1];
    const most = CHAPTERS[book];
    if (!most) return `no such book: ${m[1]}`;
    const chapter = Number(m[2]);
    if (!(chapter >= 1 && chapter <= most)) return `${book} has no chapter ${m[2]}`;
    if (m[5]) return 'more than one chapter';
    const from = m[3] ? Number(m[3]) : null;
    const to = m[4] ? Number(m[4]) : from;
    if (from !== null && to !== null) {
      if (from < 1 || to < from) return 'verses out of order';
      if (to - from + 1 > MAX_VERSES) return 'too many verses';
    }
    out.push({ book, chapter, from, to });
  }
  return out;
}

/** Whether two passages share a verse. A whole chapter shares a verse with anything in it. */
export function overlaps(a: Passage, b: Passage): boolean {
  if (a.book !== b.book || a.chapter !== b.chapter) return false;
  if (a.from === null || b.from === null) return true;
  return a.from <= (b.to ?? b.from) && b.from <= (a.to ?? a.from);
}

/**
 * Chapters a scripture quest is sent to: gentle, well-known ones that are easy to read alone. Left to itself the
 * model names the same dozen famous verses every day, which the app already has, and describes them from memory.
 * So each day a few verses from some of these chapters are read from the app's Bible and put in front of it
 * (offer() below), and a scripture quest may only use what it was shown.
 */
export const CHAPTERS_TO_READ: Record<string, number[]> = {
  Psalms: [1, 8, 16, 19, 23, 25, 27, 30, 32, 33, 34, 37, 40, 42, 46, 62, 63, 65, 66, 67, 84, 86, 90, 91, 92, 95, 96, 98, 100, 103, 104, 107, 111, 112, 113, 116, 118, 119, 121, 122, 123, 124, 125, 126, 127, 128, 130, 131, 133, 136, 138, 139, 143, 145, 146, 147, 148, 150],
  Proverbs: [2, 3, 4, 8, 10, 11, 12, 15, 16, 17, 18, 19, 22, 25, 27],
  Ecclesiastes: [3, 4],
  Isaiah: [12, 25, 26, 30, 35, 40, 41, 43, 49, 55, 58, 61],
  Lamentations: [3],
  Micah: [6],
  Zephaniah: [3],
  Matthew: [5, 6, 7, 11, 13, 18, 22, 28],
  Mark: [4, 10, 12],
  Luke: [1, 2, 6, 8, 10, 11, 12, 15, 18, 19, 24],
  John: [1, 4, 6, 8, 10, 13, 14, 15, 16, 17, 20, 21],
  Acts: [2, 17, 20],
  Romans: [5, 8, 12, 13, 14, 15],
  '1 Corinthians': [12, 13, 15, 16],
  '2 Corinthians': [1, 4, 5, 9, 12],
  Galatians: [5, 6],
  Ephesians: [1, 2, 3, 4, 5, 6],
  Philippians: [1, 2, 3, 4],
  Colossians: [1, 2, 3, 4],
  '1 Thessalonians': [5],
  '2 Thessalonians': [3],
  '1 Timothy': [4, 6],
  '2 Timothy': [1, 2, 3],
  Titus: [2, 3],
  Hebrews: [4, 10, 11, 12, 13],
  James: [1, 2, 3, 4, 5],
  '1 Peter': [1, 2, 3, 4, 5],
  '2 Peter': [1],
  '1 John': [1, 2, 3, 4, 5],
  Revelation: [21, 22],
};

/** The name the app's Bible table uses for a book ("1 John" is "I John" there). */
export function tableBook(book: string): string {
  const named = book === 'Revelation' ? 'Revelation of John' : book;
  return named.replace(/^[123](?= )/, d => 'I'.repeat(Number(d)));
}

/**
 * What is wrong with a quest on its face, or null when nothing is. This is everything that can be checked without
 * the database: its shape, the forbidden subjects, large numbers, and whether its Bible reference can exist.
 */
export function problem(text: unknown, _category?: Category): string | null {
  if (typeof text !== 'string') return 'not text';
  if (text !== text.trim() || /\s{2,}/.test(text)) return 'stray spaces';
  if (text.length < 12 || text.length > 110) return 'too short or too long';
  if (!/^[A-Z]/.test(text) || !text.endsWith('.')) return 'not a sentence';
  if (/[.!?]/.test(text.slice(0, -1))) return 'more than one sentence';
  if (!/^[A-Za-z0-9 ,;:'\u2019\u2013()-]+\.$/.test(text)) return 'odd characters';
  const count = text.split(' ').length;
  if (count < 3 || count > 18) return 'too few or too many words';
  for (const [name, test] of FORBIDDEN) if (test.test(text)) return name;
  const found = passages(text);
  if (typeof found === 'string') return found;
  if (found.length > 1) return 'more than one passage';
  // a number that is not part of the passage: nothing over ten ("pray for ten minutes" is the most)
  const rest = text.replace(REFERENCE, ' ');
  for (const m of rest.matchAll(/\d+/g)) if (Number(m[0]) > 10) return 'a large number';
  if (/\b(eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)\b/i.test(rest)) return 'a large number';
  return null;
}

/** Up to `most` quests, taken in turn from each category so that no category crowds out another. */
export function takeInTurn<T>(by: Record<Category, T[]>, most: number): { category: Category; item: T }[] {
  const out: { category: Category; item: T }[] = [];
  for (let round = 0; out.length < most; round++) {
    let any = false;
    for (const category of CATEGORIES) {
      const item = by[category][round];
      if (item === undefined) continue;
      any = true;
      if (out.length < most) out.push({ category, item });
    }
    if (!any) break;
  }
  return out;
}

/** `count` items of a list, picked at random. */
function sample<T>(list: readonly T[], count: number): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/** A few verses in a row, read from the app's Bible and put in front of the writer. */
export type Offer = { book: string; chapter: number; from: number; to: number; verses: Map<number, string> };
/** How many verses in a row the writer is shown. */
export const OFFER_SIZE = 3;

/** Whether a passage lies wholly inside what was offered. A whole chapter never does. */
export function inside(p: Passage, o: { book: string; chapter: number; from: number; to: number }): boolean {
  return p.book === o.book && p.chapter === o.chapter && p.from !== null && p.from >= o.from && (p.to ?? p.from) <= o.to;
}

/** The verses a run of `size` may start at, in a chapter of `last` verses, without touching a verse a quest already uses. */
export function freeStarts(book: string, chapter: number, last: number, used: readonly Passage[], size = OFFER_SIZE): number[] {
  const out: number[] = [];
  for (let from = 1; from <= Math.max(1, last - size + 1); from++) {
    const run = { book, chapter, from, to: Math.min(last, from + size - 1) };
    if (!used.some(u => overlaps(run, u))) out.push(from);
  }
  return out;
}

/** "Psalm 103:8-11", as a quest names it. */
export function shown(p: { book: string; chapter: number; from: number; to: number }): string {
  return `${p.book === 'Psalms' ? 'Psalm' : p.book} ${p.chapter}:${p.from}${p.to !== p.from ? `-${p.to}` : ''}`;
}

/** The words of a passage, verse by verse with its number, from what was offered. */
function wordsOf(o: Offer, p: { from: number | null; to: number | null }): string[] {
  const out: string[] = [];
  const first = p.from ?? o.from;
  for (let v = first; v <= (p.to ?? first); v++) if (o.verses.has(v)) out.push(`${v} ${o.verses.get(v)}`);
  return out;
}

/** Up to `count` short passages no quest uses yet, each from a different chapter of CHAPTERS_TO_READ, with their words. */
// deno-lint-ignore no-explicit-any
async function offer(admin: any, used: readonly Passage[], count: number): Promise<Offer[]> {
  const all: { book: string; chapter: number }[] = [];
  for (const [book, chapters] of Object.entries(CHAPTERS_TO_READ)) for (const chapter of chapters) all.push({ book, chapter });
  const out: Offer[] = [];
  await Promise.all(
    sample(all, count + 6).map(async c => {
      const rows = await admin.from('KJV').select('verse, text').eq('book', tableBook(c.book)).eq('chapter', String(c.chapter));
      if (rows.error || !rows.data?.length) return;
      const verses = new Map<number, string>(rows.data.map((r: { verse: string | number; text: string }) => [Number(r.verse), String(r.text ?? '').trim()]));
      const last = Math.max(...verses.keys());
      const starts = freeStarts(c.book, c.chapter, last, used);
      if (!starts.length) return;
      const from = starts[Math.floor(Math.random() * starts.length)];
      out.push({ book: c.book, chapter: c.chapter, from, to: Math.min(last, from + OFFER_SIZE - 1), verses });
    }),
  );
  return out.slice(0, count);
}

// ---------------------------------------------------------------------------------------------------------------------
// the model

async function ask(apiKey: string, system: string, user: string, temperature: number, maxTokens: number): Promise<Record<string, unknown>> {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: MODEL,
      temperature,
      max_tokens: maxTokens,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenAI gave an empty answer');
  const parsed = JSON.parse(content);
  if (!parsed || typeof parsed !== 'object') throw new Error('OpenAI did not answer with an object');
  return parsed as Record<string, unknown>;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

type Reference = { regular: Record<Category, string[]>; bonus: string[] };

/** The built-in quests, from the bucket. Null when the file is missing or is not what it should be. */
// deno-lint-ignore no-explicit-any
async function builtIn(admin: any): Promise<Reference | null> {
  try {
    const { data, error } = await admin.storage.from(BUCKET).download(REFERENCE_FILE);
    if (error || !data) return null;
    const file = JSON.parse(await data.text());
    const strings = (v: unknown) => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string' && s.length > 0) : []);
    const regular = {} as Record<Category, string[]>;
    for (const category of CATEGORIES) {
      regular[category] = strings(file?.regular?.[category]);
      if (regular[category].length < 20) return null;
    }
    return { regular, bonus: strings(file?.bonus) };
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
  if (!SUPABASE_URL || !SERVICE_KEY) return json({ error: 'server not configured' }, 500);
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  // Only the database scheduler may ask: the caller must hold the service key, or the one the scheduler keeps.
  // (The same rule as supabase/functions/_shared/schedulerOnly.ts.)
  const authorization = req.headers.get('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  let allowed = !!token && token === SERVICE_KEY;
  if (token && !allowed) {
    const configured = await admin.from('notifications_config').select('service_role_key').eq('id', 1).maybeSingle();
    allowed = !configured.error && !!configured.data?.service_role_key && token === configured.data.service_role_key;
  }
  if (!allowed) return json({ error: 'unauthorized' }, 401);
  if (!OPENAI_API_KEY) return json({ error: 'OPENAI_API_KEY not set' }, 500);

  let dry = false;
  try {
    dry = (await req.json())?.dry === true;
  } catch {
    // no body is fine
  }

  // How many are still owed today (UTC).
  const now = new Date();
  const dayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const made = await admin.from('quest_additions').select('n', { count: 'exact', head: true }).gte('made_at', dayStart.toISOString());
  if (made.error) return json({ error: `could not count today's quests: ${made.error.message}` }, 500);
  // (a trial run saves nothing, so it always shows a full day's worth)
  const owed = dry ? PER_DAY : PER_DAY - (made.count ?? 0);
  if (owed <= 0) return json({ ok: true, added: 0, note: `today's ${PER_DAY} are already written` });

  const reference = await builtIn(admin);
  if (!reference) return json({ error: `${REFERENCE_FILE} is missing from the ${BUCKET} bucket, or is not the built-in quest list` }, 500);

  // Every quest added so far, to tell a repeat. (Read a thousand at a time: that is the most one request returns.)
  const before: { category: Category; text: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await admin.from('quest_additions').select('category, text').order('n').range(from, from + 999);
    if (page.error) return json({ error: `could not read the added quests: ${page.error.message}` }, 500);
    before.push(...(page.data as { category: Category; text: string }[]));
    if (page.data.length < 1000) break;
  }

  // What a new quest must not repeat: the words of every quest there is (whatever its kind), and every Bible passage
  // a quest already sends people to.
  const taken = new Set<string>();
  const known: Set<string>[] = [];
  const used: Passage[] = [];
  const remember = (text: string) => {
    taken.add(normal(text));
    known.push(meaning(text));
    const named = passages(text);
    if (Array.isArray(named)) used.push(...named);
  };
  for (const category of CATEGORIES) reference.regular[category].forEach(remember);
  reference.bonus.forEach(remember);
  for (const row of before) remember(row.text);

  // 1. Write. A few more than are needed for each category, because some will be dropped.
  const each = Math.ceil(owed / CATEGORIES.length);
  const dropped: Record<string, number> = {};
  const drop = (why: string) => void (dropped[why] = (dropped[why] ?? 0) + 1);
  const errors: string[] = [];
  const written = {} as Record<Category, string[]>;
  // The scripture quests are written with the Bible open: a few short passages no quest uses yet are read from the
  // app's own Bible, and the model writes from their words, not from memory.
  const offered = await offer(admin, used, each + 8);
  const passageWords = new Map<string, string>();
  await Promise.all(
    CATEGORIES.map(async category => {
      written[category] = [];
      const recent = before.filter(r => r.category === category).slice(-25).map(r => r.text);
      const user = [
        `Category: ${ABOUT[category]}`,
        ...(category === 'scripture'
          ? [
              '',
              'Passages for today. Write one quest for each passage that reads well by itself; skip a passage that does not, or that is about violence, judgment or sex. From the words shown, choose the one verse, or the two or three verses in a row, that make a complete, encouraging thought by themselves (not a verse that begins in the middle of a sentence, and not one about the wicked or about punishment). Name exactly the verses you chose, and say only what those words plainly say. Use no other passage.',
              ...offered.map(o => `\n${shown(o)}\n${wordsOf(o, o).join('\n')}`),
            ]
          : []),
        '',
        'Quests the app already has in this category:',
        ...sample(reference.regular[category], 36).map(t => `- ${t}`),
        ...(recent.length ? ['', 'Added lately (do not repeat or reword these either):', ...recent.map(t => `- ${t}`)] : []),
        '',
        `Write ${each + 6} new quests for this category.`,
      ].join('\n');
      try {
        const answer = await ask(OPENAI_API_KEY, WRITER, user, 1, 1200);
        const list = Array.isArray(answer.quests) ? answer.quests : [];
        for (const raw of list.slice(0, each + 10)) {
          const text = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : raw;
          // 2. The plain rules.
          const wrong = problem(text, category);
          if (wrong) {
            drop(wrong);
            continue;
          }
          const words = meaning(text as string);
          if (taken.has(normal(text as string)) || known.some(k => alike(k, words))) {
            drop('a repeat');
            continue;
          }
          const [passage] = passages(text as string) as Passage[];
          if (passage && used.some(u => overlaps(passage, u))) {
            drop('a passage already used');
            continue;
          }
          if (category === 'scripture') {
            // it has to be one of the passages that were put in front of the model
            const from = passage && offered.find(o => inside(passage, o));
            if (!from) {
              drop('a passage that was not offered');
              continue;
            }
            passageWords.set(text as string, wordsOf(from, passage).join(' ').slice(0, 1500));
          }
          remember(text as string);
          written[category].push(text as string);
        }
      } catch (e) {
        errors.push(`${category}: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300));
      }
    }),
  );

  // A passage named by a quest of another kind has to be in the app's own Bible, and short enough to read in a few
  // minutes. Its words are kept for the second reading.
  for (const category of CATEGORIES) {
    const kept: string[] = [];
    for (const text of written[category]) {
      const [passage] = passages(text) as Passage[];
      if (!passage || passageWords.has(text)) {
        kept.push(text);
        continue;
      }
      const rows = await admin.from('KJV').select('verse, text').eq('book', tableBook(passage.book)).eq('chapter', String(passage.chapter));
      const verses = new Map<number, string>((rows.data ?? []).map((r: { verse: string | number; text: string }) => [Number(r.verse), String(r.text ?? '')]));
      if (rows.error || !verses.size) drop('passage not found');
      else if (passage.to !== null && !verses.has(passage.to)) drop('no such verse');
      else if (passage.from === null && verses.size > SHORT_CHAPTER) drop('a whole long chapter');
      else {
        const first = passage.from ?? 1;
        const last = passage.to ?? verses.size;
        const read: string[] = [];
        for (let v = first; v <= last; v++) if (verses.has(v)) read.push(verses.get(v)!.trim());
        passageWords.set(text, read.join(' ').slice(0, 1500));
        kept.push(text);
      }
    }
    written[category] = kept;
  }

  // 3. The second reading. Only a quest it says breaks no rule goes on.
  const numbered: { id: string; category: Category; text: string }[] = [];
  for (const category of CATEGORIES) for (const text of written[category]) numbered.push({ id: `q${numbered.length + 1}`, category, text });
  const passed = {} as Record<Category, string[]>;
  for (const category of CATEGORIES) passed[category] = [];
  const failed: { text: string; why: string }[] = [];
  if (numbered.length) {
    try {
      const shown = numbered.map(q => `id: ${q.id}\n${q.text}${passageWords.has(q.text) ? `\nThe passage's words: ${passageWords.get(q.text)}` : ''}`);
      const verdict = await ask(OPENAI_API_KEY, JUDGE, shown.join('\n\n'), 0, 3000);
      // For each id: the rule it breaks (0 for none), and why. An id given twice keeps its worse answer.
      const answers = new Map<string, { breaks: number; why: string }>();
      for (const r of Array.isArray(verdict.results) ? verdict.results : []) {
        if (!r || typeof r !== 'object' || typeof (r as { id?: unknown }).id !== 'string') continue;
        const { id, breaks, why } = r as { id: string; breaks?: unknown; why?: unknown };
        const rule = typeof breaks === 'number' && Number.isInteger(breaks) && breaks >= 0 ? breaks : -1;
        const earlier = answers.get(id);
        if (earlier && earlier.breaks !== 0) continue;
        answers.set(id, { breaks: rule, why: typeof why === 'string' ? why.slice(0, 120) : '' });
      }
      for (const q of numbered) {
        const answer = answers.get(q.id);
        if (answer && answer.breaks === 0) passed[q.category].push(q.text);
        else {
          drop('the second reading');
          failed.push({ text: q.text, why: answer ? `rule ${answer.breaks}: ${answer.why}` : 'no answer' });
        }
      }
    } catch (e) {
      // no second reading, no quests
      errors.push(`second reading: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300));
    }
  }

  const chosen = takeInTurn(passed, owed);
  const liveOn = new Date(dayStart.getTime() + WAIT_DAYS * 86400000).toISOString().slice(0, 10);
  const rows = chosen.map(c => ({ category: c.category, text: c.item, norm: normal(c.item), live_on: liveOn, model: MODEL }));
  const report = { owed, written: numbered.length, dropped, failed, errors, live_on: liveOn };
  if (dry) return json({ ok: true, dry: true, added: 0, would_add: rows.map(r => ({ category: r.category, text: r.text })), ...report });

  let added = 0;
  if (rows.length) {
    // (a quest with the same words as an existing one is skipped by the table itself)
    const saved = await admin.from('quest_additions').upsert(rows, { onConflict: 'norm', ignoreDuplicates: true }).select('n');
    if (saved.error) return json({ ok: false, error: `could not save: ${saved.error.message}`, ...report }, 500);
    added = saved.data?.length ?? 0;
  }
  return json({ ok: errors.length === 0, added, ...report });
});
