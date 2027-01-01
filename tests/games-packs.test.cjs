// Every puzzle that comes with the app (src/games/packs), held to the rules every puzzle has to pass
// (src/games/content/check.ts) and to a few that need the whole pack, or a Bible, to hand. A test that fails lists
// everything that is wrong, and names each puzzle.
//
//   PACK=clue node --test tests/games-packs.test.cjs      only one pack: word clue who fact emoji baskets potline potcard road
//   KJV=kjv.json node --test tests/games-packs.test.cjs   the verses too, word for word, with the King James text as
//                                                         {"John 3:16": "For God so loved...", ...}
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');

const { problem, cleaned, placeOf, picturesIn, isFeast, CHAPTERS } = load('src/games/content/check.ts');
const { sameness } = load('src/games/content/merge.ts');
const { BUILT_IN } = load('src/games/content/store.ts');

/** What each puzzle is called in a message. */
const NAME = {
  word: x => x.word,
  clue: x => x.answer,
  who: x => x.name,
  fact: x => x.say,
  emoji: x => x.title,
  baskets: x => x.baskets?.map?.(b => b?.name).join(' / '),
  potline: x => x.line,
  potcard: x => x.card,
  road: x => x.title,
};
const only = process.env.PACK;
const PACKS = Object.keys(NAME).filter(kind => !only || kind === only);
assert.ok(PACKS.length, `there is no pack called ${only}`);

/** Goes through a pack and fails with one line for each puzzle `look` has something to say about. */
function all(kind, look) {
  const wrong = [];
  BUILT_IN[kind].forEach((item, i) => {
    for (const why of [look(item, i)].flat()) if (why) wrong.push(`  ${kind} ${i + 1}, \u201c${NAME[kind](item)}\u201d: ${why}`);
  });
  assert.ok(!wrong.length, `\n${wrong.length} to put right in the ${kind} pack\n${wrong.join('\n')}\n`);
}

/** How many verses each chapter of the King James Bible has. */
const VERSES = new Map(
  `
Genesis 31 25 24 26 32 22 24 22 29 32 32 20 18 24 21 16 27 33 38 18 34 24 20 67 34 35 46 22 35 43 55 32 20 31 29 43 36 30 23 23 57 38 34 34 28 34 31 22 33 26
Exodus 22 25 22 31 23 30 25 32 35 29 10 51 22 31 27 36 16 27 25 26 36 31 33 18 40 37 21 43 46 38 18 35 23 35 35 38 29 31 43 38
Leviticus 17 16 17 35 19 30 38 36 24 20 47 8 59 57 33 34 16 30 37 27 24 33 44 23 55 46 34
Numbers 54 34 51 49 31 27 89 26 23 36 35 16 33 45 41 50 13 32 22 29 35 41 30 25 18 65 23 31 40 16 54 42 56 29 34 13
Deuteronomy 46 37 29 49 33 25 26 20 29 22 32 32 18 29 23 22 20 22 21 20 23 30 25 22 19 19 26 68 29 20 30 52 29 12
Joshua 18 24 17 24 15 27 26 35 27 43 23 24 33 15 63 10 18 28 51 9 45 34 16 33
Judges 36 23 31 24 31 40 25 35 57 18 40 15 25 20 20 31 13 31 30 48 25
Ruth 22 23 18 22
1 Samuel 28 36 21 22 12 21 17 22 27 27 15 25 23 52 35 23 58 30 24 42 15 23 29 22 44 25 12 25 11 31 13
2 Samuel 27 32 39 12 25 23 29 18 13 19 27 31 39 33 37 23 29 33 43 26 22 51 39 25
1 Kings 53 46 28 34 18 38 51 66 28 29 43 33 34 31 34 34 24 46 21 43 29 53
2 Kings 18 25 27 44 27 33 20 29 37 36 21 21 25 29 38 20 41 37 37 21 26 20 37 20 30
1 Chronicles 54 55 24 43 26 81 40 40 44 14 47 40 14 17 29 43 27 17 19 8 30 19 32 31 31 32 34 21 30
2 Chronicles 17 18 17 22 14 42 22 18 31 19 23 16 22 15 19 14 19 34 11 37 20 12 21 27 28 23 9 27 36 27 21 33 25 33 27 23
Ezra 11 70 13 24 17 22 28 36 15 44
Nehemiah 11 20 32 23 19 19 73 18 38 39 36 47 31
Esther 22 23 15 17 14 14 10 17 32 3
Job 22 13 26 21 27 30 21 22 35 22 20 25 28 22 35 22 16 21 29 29 34 30 17 25 6 14 23 28 25 31 40 22 33 37 16 33 24 41 30 24 34 17
Psalms 6 12 8 8 12 10 17 9 20 18 7 8 6 7 5 11 15 50 14 9 13 31 6 10 22 12 14 9 11 12 24 11 22 22 28 12 40 22 13 17 13 11 5 26 17 11 9 14 20 23 19 9 6 7 23 13 11 11 17 12 8 12 11 10 13 20 7 35 36 5 24 20 28 23 10 12 20 72 13 19 16 8 18 12 13 17 7 18 52 17 16 15 5 23 11 13 12 9 9 5 8 28 22 35 45 48 43 13 31 7 10 10 9 8 18 19 2 29 176 7 8 9 4 8 5 6 5 6 8 8 3 18 3 3 21 26 9 8 24 13 10 7 12 15 21 10 20 14 9 6
Proverbs 33 22 35 27 23 35 27 36 18 32 31 28 25 35 33 33 28 24 29 30 31 29 35 34 28 28 27 28 27 33 31
Ecclesiastes 18 26 22 16 20 12 29 17 18 20 10 14
Song of Solomon 17 17 11 16 16 13 13 14
Isaiah 31 22 26 6 30 13 25 22 21 34 16 6 22 32 9 14 14 7 25 6 17 25 18 23 12 21 13 29 24 33 9 20 24 17 10 22 38 22 8 31 29 25 28 28 25 13 15 22 26 11 23 15 12 17 13 12 21 14 21 22 11 12 19 12 25 24
Jeremiah 19 37 25 31 31 30 34 22 26 25 23 17 27 22 21 21 27 23 15 18 14 30 40 10 38 24 22 17 32 24 40 44 26 22 19 32 21 28 18 16 18 22 13 30 5 28 7 47 39 46 64 34
Lamentations 22 22 66 22 22
Ezekiel 28 10 27 17 17 14 27 18 11 22 25 28 23 23 8 63 24 32 14 49 32 31 49 27 17 21 36 26 21 26 18 32 33 31 15 38 28 23 29 49 26 20 27 31 25 24 23 35
Daniel 21 49 30 37 31 28 28 27 27 21 45 13
Hosea 11 23 5 19 15 11 16 14 17 15 12 14 16 9
Joel 20 32 21
Amos 15 16 15 13 27 14 17 14 15
Obadiah 21
Jonah 17 10 10 11
Micah 16 13 12 13 15 16 20
Nahum 15 13 19
Habakkuk 17 20 19
Zephaniah 18 15 20
Haggai 15 23
Zechariah 21 13 10 14 11 15 14 23 17 12 17 14 9 21
Malachi 14 17 18 6
Matthew 25 23 17 25 48 34 29 34 38 42 30 50 58 36 39 28 27 35 30 34 46 46 39 51 46 75 66 20
Mark 45 28 35 41 43 56 37 38 50 52 33 44 37 72 47 20
Luke 80 52 38 44 39 49 50 56 62 42 54 59 35 35 32 31 37 43 48 47 38 71 56 53
John 51 25 36 54 47 71 53 59 41 42 57 50 38 31 27 33 26 40 42 31 25
Acts 26 47 26 37 42 15 60 40 43 48 30 25 52 28 41 40 34 28 41 38 40 30 35 27 27 32 44 31
Romans 32 29 31 25 21 23 25 39 33 21 36 21 14 23 33 27
1 Corinthians 31 16 23 21 13 20 40 13 27 33 34 31 13 40 58 24
2 Corinthians 24 17 18 18 21 18 16 24 15 18 33 21 14
Galatians 24 21 29 31 26 18
Ephesians 23 22 21 32 33 24
Philippians 30 30 21 23
Colossians 29 23 25 18
1 Thessalonians 10 20 13 18 28
2 Thessalonians 12 17 18
1 Timothy 20 15 16 16 25 21
2 Timothy 18 26 17 22
Titus 16 15 15
Philemon 25
Hebrews 14 18 19 16 14 20 28 13 28 39 40 29 25
James 27 26 18 17 20
1 Peter 25 25 22 19 14
2 Peter 21 22 18
1 John 10 29 24 21 21
2 John 13
3 John 14
Jude 25
Revelation 20 29 22 11 14 17 17 13 21 11 19 17 18 20 8 21 18 24 21 15 27 21
`
    .trim()
    .split('\n')
    .map(line => [line.replace(/( \d+)+$/, ''), line.match(/( \d+)+$/)[0].trim().split(' ').map(Number)]),
);

test('the books and chapters are the same everywhere', () => {
  assert.deepEqual(Object.fromEntries([...VERSES].map(([book, list]) => [book, list.length])), { ...CHAPTERS });
  const quests = fs.readFileSync(path.join(root, 'supabase/functions/generate-quests/index.ts'), 'utf8');
  const theirs = /const CHAPTERS: Record<string, number> = (\{[^}]+\});/.exec(quests);
  assert.deepEqual(new Function(`return ${theirs[1]}`)(), { ...CHAPTERS });
  assert.equal([...VERSES.values()].flat().reduce((a, b) => a + b), 31102);
});

for (const kind of PACKS) {
  test(`${kind}: every puzzle passes the rules`, () => {
    assert.ok(BUILT_IN[kind].length > 0, `the ${kind} pack is empty`);
    all(kind, item => problem(kind, item));
  });

  test(`${kind}: every puzzle is written the way it is shown`, () => {
    // Nothing in it that its kind does not have, printed quotation marks (\u2019 \u201c \u201d), "Lord" and not "LORD", and
    // U+FE0F after a sign that needs it to be a picture.
    all(kind, item => {
      if (problem(kind, item)) return null; // the test above says so
      const shown = cleaned(kind, item);
      const differs = Object.keys({ ...shown, ...item }).filter(k => JSON.stringify(shown[k]) !== JSON.stringify(item[k]));
      return differs.map(k => (k in shown ? `${k} should be ${JSON.stringify(shown[k])}` : `it has no business with \u201c${k}\u201d`));
    });
  });

  test(`${kind}: nothing is there twice`, () => {
    const seen = new Map();
    all(kind, (item, i) => {
      if (problem(kind, item)) return null;
      const key = sameness(kind, item);
      const before = seen.get(key);
      if (before === undefined) seen.set(key, i);
      return before === undefined ? null : `the same as number ${before + 1}`;
    });
  });

  if (kind === 'baskets' || kind === 'potline' || kind === 'potcard') continue; // they come from nowhere in particular
  test(`${kind}: every reference is in the Bible`, () => {
    all(kind, item => {
      if (item.ref === undefined || (kind === 'who' && isFeast(item.ref))) return null;
      const at = placeOf(item.ref);
      if (typeof at === 'string') return at;
      const last = VERSES.get(at.book)[at.chapter - 1];
      return at.to !== null && at.to > last ? `${item.ref}: that chapter has ${last} verses` : null;
    });
  });
}

if (PACKS.includes('emoji')) {
  test('emoji: every picture is one that phones know', () => {
    // two pictures joined into one that nobody has drawn come out as two
    const known = new RegExp('^\\p{RGI_Emoji}$', 'v');
    all('emoji', item => (picturesIn(item.emoji) ?? []).filter(p => !known.test(p)).map(p => `${p} is not a picture of its own`));
  });
}

// Names that belong to somebody: other games, films and their characters, sweets, cars, teams. (The nightly writer is held
// to the same: 'a brand' in supabase/functions/generate-games.) What is free for everybody is fine: Little Women, Peter Pan,
// Snow White, a nursery rhyme.
const OWNED =
  /\b(wordle|new york times|nintendo|mario|luigi|yoshi|pok[e\u00e9]mon|pikachu|zelda|minecraft|roblox|fortnite|disney|pixar|lion king|simba|nala|pumbaa|rafiki|muppets?|kermit|gonzo|fozzie|sesame street|bugs bunny|thumper|star wars|jedi|yoda|harry potter|hogwarts|batman|superman|spider-?man|shrek|snoopy|grinch|rudolph|popeye|tarzan|addams|barbie|hot wheels|play-?doh|lego|jenga|scrabble|monopoly|oreos?|pepsi|coca-?cola|starburst|milky way|moon pies?|snickers|skittles|velcro|frisbees?|popsicles?|tupperware|kleenex|crock-?pots?|jell-?o|band-?aids?|google|facebook|instagram|tiktok|youtube|netflix|iphone|mcdonald\W?s|starbucks|walmart|nfl|nba|super bowl|(basketball|football|baseball|hockey) teams?)\b/i;
test('no puzzle leans on a brand, or on a character that belongs to somebody', () => {
  for (const kind of PACKS) all(kind, item => OWNED.exec(JSON.stringify(item))?.[0] && `it says \u201c${OWNED.exec(JSON.stringify(item))[0]}\u201d`);
});

// ---------------------------------------------------------------------------------------------------------------------
// with the text to hand

const kjv = process.env.KJV ? JSON.parse(fs.readFileSync(process.env.KJV, 'utf8')) : null;
const skip = kjv ? false : 'needs the text: KJV=kjv.json';
/** Small letters and nothing else, so that a comma or a capital makes no difference. */
const bare = s => s.toLowerCase().replace(/[\u2018\u2019']/g, '').replace(/[^a-z]+/g, ' ').trim();
function verses(ref) {
  const at = placeOf(ref);
  if (typeof at === 'string') return at; // the tests above say what is wrong with it
  const book = at.book === 'Song of Solomon' && !('Song of Solomon 1:1' in kjv) ? "Solomon's Song" : at.book;
  const out = [];
  for (let c = at.chapter; c <= at.lastChapter; c++) for (let v = at.from ?? 1; v <= (at.to ?? VERSES.get(at.book)[c - 1]); v++) out.push(kjv[`${book} ${c}:${v}`]);
  return out.join(' ');
}

if (PACKS.includes('word')) {
  /** LORD and Lord are one word, and so are the two kinds of apostrophe. */
  const even = text => text.replace(/'/g, '\u2019').replace(/\b([A-Z])([A-Z]+)(\u2019S)?\b/g, (_all, a, rest, own) => a + rest.toLowerCase() + (own ? '\u2019s' : ''));
  test('word: every verse is there word for word', { skip }, () => {
    all('word', item => (even(item.text) === even(verses(item.ref)) ? null : `${item.ref} reads \u201c${even(verses(item.ref))}\u201d`));
  });
}
if (PACKS.includes('clue')) {
  test('clue: whatever is in quotation marks is in the verse', { skip }, () => {
    all('clue', item => {
      if (!item.ref) return null;
      const real = ` ${bare(verses(item.ref))} `;
      const quotes = [...item.clue.matchAll(/\u201c([^\u201d]+)\u201d/g)].map(m => bare(m[1].replace('____', item.answer)));
      return quotes.filter(q => !real.includes(` ${q} `)).map(q => `${item.ref} does not say \u201c${q}\u201d`);
    });
  });
}
