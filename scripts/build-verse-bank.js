// Builds the verse bank (src/experiments/verses/bank.ts) from the app's own King James table, and checks every line
// of Scripture quoted on a postcard or in the Breath prayer against it. Run it again after adding references below,
// postcards (src/experiments/verses/postcards.ts) or breath lines (src/experiments/verses/breath.ts):
//
//   node scripts/build-verse-bank.js
//
// The words are never typed by hand: each reference here is looked up in the `KJV` table the app reads its Bible
// from (the public key in .env is enough, the same one the app uses), so what the bank holds is that text exactly.
// A reference that isn't there, or a quoted line that isn't in its verse word for word, stops the build.
// It also writes tests/fixtures/verse-quotes.json (the verses the postcards and breath lines quote), so the tests can
// check them again without the network.

/* global __dirname */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const OUT = path.join(root, 'src', 'experiments', 'verses', 'bank.ts');
const QUOTES = path.join(root, 'tests', 'fixtures', 'verse-quotes.json');

// ---------------------------------------------------------------------------------------------------------------------
// the references. One verse, or a few that belong together ("Psalm 91:1-2"). Each is shown whole.

const REFS = `
Genesis 1:1; Genesis 1:31; Genesis 28:15;
Exodus 14:14; Exodus 15:2; Exodus 33:14;
Numbers 6:24-26;
Deuteronomy 31:6; Deuteronomy 31:8;
Joshua 1:9; Ruth 1:16; 1 Samuel 2:2; 1 Samuel 16:7;
1 Chronicles 29:11; 2 Chronicles 7:14; 2 Chronicles 15:7;
Job 19:25; Job 23:10; Job 42:2;

Psalm 1:1-2; Psalm 3:3; Psalm 5:11; Psalm 8:1; Psalm 8:3-4; Psalm 9:1; Psalm 9:9-10; Psalm 13:5-6; Psalm 16:8;
Psalm 16:11; Psalm 17:8; Psalm 18:1-2; Psalm 18:28; Psalm 18:30; Psalm 19:1; Psalm 19:14; Psalm 20:7; Psalm 23:1;
Psalm 23:2-3; Psalm 23:4; Psalm 23:6; Psalm 24:1; Psalm 25:4-5; Psalm 27:1; Psalm 27:4; Psalm 27:5; Psalm 27:8;
Psalm 27:10; Psalm 27:13-14; Psalm 28:7; Psalm 29:11; Psalm 30:5; Psalm 31:24; Psalm 32:7; Psalm 32:8;
Psalm 33:4-5; Psalm 33:20-22; Psalm 34:1; Psalm 34:3; Psalm 34:4; Psalm 34:5; Psalm 34:8; Psalm 34:10;
Psalm 34:15; Psalm 34:17; Psalm 34:18; Psalm 34:19; Psalm 36:5; Psalm 36:7; Psalm 36:9; Psalm 37:3; Psalm 37:4;
Psalm 37:5; Psalm 37:7; Psalm 37:23-24; Psalm 40:1-3; Psalm 40:8; Psalm 42:1-2; Psalm 42:8; Psalm 42:11;
Psalm 43:3; Psalm 46:1; Psalm 46:4-5; Psalm 46:10; Psalm 46:11; Psalm 47:1; Psalm 48:14;
Psalm 51:10; Psalm 51:12; Psalm 52:8; Psalm 54:4; Psalm 55:22; Psalm 56:4; Psalm 57:1; Psalm 57:10;
Psalm 59:16; Psalm 61:2; Psalm 62:1-2; Psalm 62:5; Psalm 62:8; Psalm 63:1; Psalm 63:3; Psalm 63:7-8;
Psalm 66:1-2; Psalm 66:20; Psalm 67:1; Psalm 68:19; Psalm 69:30; Psalm 71:5; Psalm 71:14; Psalm 73:23-24;
Psalm 73:26; Psalm 73:28; Psalm 77:11-12; Psalm 84:1-2; Psalm 84:10; Psalm 84:11; Psalm 85:8;
Psalm 85:10; Psalm 86:5; Psalm 86:11; Psalm 86:12; Psalm 86:15; Psalm 89:1; Psalm 89:15; Psalm 90:1-2;
Psalm 90:12; Psalm 90:14; Psalm 90:17; Psalm 91:2; Psalm 91:4; Psalm 91:11; Psalm 92:1-2; Psalm 93:4;
Psalm 94:18; Psalm 94:19; Psalm 95:1-2; Psalm 95:6; Psalm 96:1-2; Psalm 96:11-12; Psalm 97:11; Psalm 100:1-2;
Psalm 100:3; Psalm 100:4-5; Psalm 103:1-2; Psalm 103:8; Psalm 103:11-12; Psalm 103:13; Psalm 103:17;
Psalm 104:24; Psalm 104:33; Psalm 105:1; Psalm 105:4; Psalm 107:1; Psalm 107:8-9;
Psalm 111:10; Psalm 112:4; Psalm 112:7; Psalm 113:3; Psalm 115:1; Psalm 116:1-2; Psalm 116:5; Psalm 116:7;
Psalm 117:1-2; Psalm 118:6; Psalm 118:8; Psalm 118:24; Psalm 118:28;
Psalm 119:10; Psalm 119:11; Psalm 119:18; Psalm 119:37; Psalm 119:50; Psalm 119:64; Psalm 119:68;
Psalm 119:76; Psalm 119:89-90; Psalm 119:103; Psalm 119:105; Psalm 119:111; Psalm 119:114; Psalm 119:130;
Psalm 119:133; Psalm 119:165; Psalm 120:1; Psalm 121:1-2; Psalm 121:3-4; Psalm 121:7-8; Psalm 122:1;
Psalm 124:8; Psalm 125:1-2; Psalm 126:3; Psalm 126:5; Psalm 127:1; Psalm 130:3-4; Psalm 130:5; Psalm 131:2;
Psalm 133:1; Psalm 135:3; Psalm 138:3; Psalm 138:7; Psalm 138:8; Psalm 139:9-10; Psalm 139:14;
Psalm 139:17-18; Psalm 139:23-24; Psalm 141:2; Psalm 142:5; Psalm 143:8; Psalm 143:10; Psalm 145:3;
Psalm 145:8; Psalm 145:9; Psalm 145:14; Psalm 145:15-16; Psalm 145:17; Psalm 145:18; Psalm 146:1-2;
Psalm 146:5; Psalm 147:1; Psalm 147:3; Psalm 147:5; Psalm 147:11; Psalm 148:13; Psalm 149:4; Psalm 150:6;

Proverbs 1:7; Proverbs 2:6; Proverbs 3:3-4; Proverbs 3:5-6; Proverbs 3:13; Proverbs 3:24; Proverbs 3:27;
Proverbs 4:18; Proverbs 4:23; Proverbs 8:17; Proverbs 10:12; Proverbs 10:22; Proverbs 11:2; Proverbs 12:25;
Proverbs 13:12; Proverbs 14:26; Proverbs 14:30; Proverbs 15:1; Proverbs 15:3; Proverbs 15:13; Proverbs 15:16;
Proverbs 15:23; Proverbs 15:30; Proverbs 16:3; Proverbs 16:9; Proverbs 16:20; Proverbs 16:24; Proverbs 16:32;
Proverbs 17:17; Proverbs 17:22; Proverbs 18:10; Proverbs 18:24; Proverbs 19:11; Proverbs 19:17; Proverbs 19:21;
Proverbs 21:21; Proverbs 22:1; Proverbs 25:11; Proverbs 25:25; Proverbs 27:17; Proverbs 28:13; Proverbs 29:25;
Proverbs 30:5;
Ecclesiastes 3:1; Ecclesiastes 3:11; Ecclesiastes 4:9-10;
Song of Solomon 2:11-12; Song of Solomon 8:7;

Isaiah 9:6; Isaiah 12:2; Isaiah 25:1; Isaiah 26:3; Isaiah 26:4; Isaiah 30:21; Isaiah 32:17;
Isaiah 33:2; Isaiah 40:8; Isaiah 40:11; Isaiah 40:28-29; Isaiah 40:31; Isaiah 41:10; Isaiah 41:13; Isaiah 43:1;
Isaiah 43:2; Isaiah 43:18-19; Isaiah 44:22; Isaiah 46:4; Isaiah 49:15-16; Isaiah 53:5; Isaiah 54:10; Isaiah 55:6;
Isaiah 55:8-9; Isaiah 55:12; Isaiah 58:11; Isaiah 60:1; Isaiah 64:8; Isaiah 65:24; Isaiah 66:13;
Jeremiah 17:7-8; Jeremiah 29:11; Jeremiah 29:13; Jeremiah 31:3; Jeremiah 32:17; Jeremiah 33:3;
Lamentations 3:22-23; Lamentations 3:25-26; Ezekiel 36:26; Hosea 6:3; Micah 6:8; Micah 7:7; Micah 7:18;
Nahum 1:7; Habakkuk 3:17-18; Zephaniah 3:17; Zechariah 4:6; Malachi 4:2;

Matthew 5:3; Matthew 5:4; Matthew 5:5; Matthew 5:6; Matthew 5:7; Matthew 5:8; Matthew 5:9; Matthew 5:14;
Matthew 5:16; Matthew 5:44; Matthew 6:6; Matthew 6:21; Matthew 6:26; Matthew 6:33; Matthew 6:34;
Matthew 7:7-8; Matthew 7:12; Matthew 10:29-31; Matthew 11:28; Matthew 11:29-30; Matthew 17:20; Matthew 18:20;
Matthew 19:14; Matthew 19:26; Matthew 22:37-39; Matthew 25:40; Matthew 28:20;
Mark 9:23; Mark 10:45; Mark 11:24;
Luke 1:37; Luke 1:46-47; Luke 2:10-11; Luke 2:14; Luke 6:36; Luke 6:38;
Luke 12:32; Luke 15:7; Luke 18:27; Luke 19:10;
John 1:1; John 1:5; John 1:12; John 1:14; John 3:16; John 3:17; John 4:14; John 4:24; John 6:35; John 6:37;
John 8:12; John 8:31-32; John 8:36; John 10:10; John 10:11; John 10:14; John 10:27-28; John 11:25-26;
John 13:34-35; John 14:1-3; John 14:6; John 14:15; John 14:27; John 15:4; John 15:5; John 15:7; John 15:9;
John 15:11; John 15:12-13; John 15:16; John 16:22; John 16:24; John 16:33; John 17:3; John 20:29;
Acts 1:8; Acts 4:12; Acts 16:31; Acts 17:27-28; Acts 20:35;

Romans 1:16; Romans 5:1; Romans 5:3-5; Romans 5:8; Romans 6:23; Romans 8:1; Romans 8:18; Romans 8:26;
Romans 8:28; Romans 8:31; Romans 8:32; Romans 8:37; Romans 8:38-39; Romans 10:9; Romans 10:17; Romans 12:1;
Romans 12:2; Romans 12:9-10; Romans 12:12; Romans 12:15; Romans 12:18; Romans 12:21; Romans 13:10;
Romans 14:8; Romans 15:4; Romans 15:13;
1 Corinthians 1:9; 1 Corinthians 2:9; 1 Corinthians 3:16; 1 Corinthians 10:13; 1 Corinthians 10:31;
1 Corinthians 13:4-7; 1 Corinthians 13:13; 1 Corinthians 15:57; 1 Corinthians 15:58; 1 Corinthians 16:13-14;
2 Corinthians 1:3-4; 2 Corinthians 3:17; 2 Corinthians 4:6; 2 Corinthians 4:16; 2 Corinthians 4:17-18;
2 Corinthians 5:17; 2 Corinthians 9:7; 2 Corinthians 9:8; 2 Corinthians 12:9;
2 Corinthians 13:14;
Galatians 2:20; Galatians 5:1; Galatians 5:22-23; Galatians 6:2; Galatians 6:9;
Ephesians 2:8-9; Ephesians 2:10; Ephesians 3:20-21; Ephesians 4:2; Ephesians 4:32; Ephesians 5:1-2;
Ephesians 5:8; Ephesians 6:10;
Philippians 1:6; Philippians 1:21; Philippians 2:3-4; Philippians 2:13; Philippians 3:13-14; Philippians 4:4;
Philippians 4:6-7; Philippians 4:8; Philippians 4:11; Philippians 4:13; Philippians 4:19;
Colossians 1:16-17; Colossians 2:6-7; Colossians 3:1-2; Colossians 3:12; Colossians 3:13; Colossians 3:14;
Colossians 3:15; Colossians 3:16; Colossians 3:17; Colossians 3:23; Colossians 4:2; Colossians 4:6;
1 Thessalonians 5:11; 1 Thessalonians 5:16-18; 1 Thessalonians 5:23-24;
2 Thessalonians 3:3; 2 Thessalonians 3:5; 2 Thessalonians 3:16;
1 Timothy 1:15; 1 Timothy 4:12; 1 Timothy 6:6; 1 Timothy 6:12;
2 Timothy 1:7; 2 Timothy 2:13; 2 Timothy 3:16-17; 2 Timothy 4:7; Titus 3:4-5;
Hebrews 4:12; Hebrews 4:15-16; Hebrews 6:19; Hebrews 10:24-25; Hebrews 11:1; Hebrews 11:6;
Hebrews 12:1-2; Hebrews 13:5; Hebrews 13:6; Hebrews 13:8; Hebrews 13:15-16; Hebrews 13:20-21;
James 1:2-4; James 1:5; James 1:12; James 1:17; James 1:19; James 1:22; James 4:8; James 4:10; James 5:13;
James 5:16;
1 Peter 1:3; 1 Peter 1:8; 1 Peter 2:9; 1 Peter 2:24; 1 Peter 3:8; 1 Peter 3:15; 1 Peter 4:8; 1 Peter 4:10;
1 Peter 5:6; 1 Peter 5:10; 2 Peter 3:9; 2 Peter 3:18;
1 John 1:5; 1 John 1:7; 1 John 1:9; 1 John 3:1; 1 John 3:16; 1 John 3:18; 1 John 4:4; 1 John 4:7-8;
1 John 4:9-10; 1 John 4:16; 1 John 4:18; 1 John 4:19; 1 John 5:4; 1 John 5:14-15;
Jude 1:24-25; Revelation 1:8; Revelation 3:20; Revelation 21:4; Revelation 21:5;
Psalm 5:3; Psalm 3:5;
Mark 1:35;
Psalm 88:13; Psalm 57:8; Isaiah 50:4;
Psalm 130:6; Romans 13:12;
Ephesians 5:14; Psalm 145:2;
Psalm 17:15;
Psalm 4:8; Psalm 91:1; Psalm 91:5; Psalm 127:2;
Psalm 63:6; Psalm 16:7; Psalm 139:11-12; Psalm 134:1-2; Psalm 31:5; Psalm 74:16;
Psalm 119:55; Psalm 56:3;
1 Peter 5:7;
Psalm 4:4;
Psalm 149:5; Psalm 77:6; Psalm 16:9; Psalm 61:4
`;

const list = block => block.split(/[;\n]/).map(s => s.trim()).filter(Boolean);

/** Where a verse is cut short: the words it ends on. */
const ENDS_AT = { '2 Corinthians 13:14': 'Amen.' };

/**
 * Pairs of verses that share more than `limit` of their three-word runs (of the shorter verse's runs).
 * The same rule is in tests/labs-verse-bank.test.cjs, so the bank that is checked in is held to it too.
 */
function nearTwins(verses, limit = 0.6) {
  const runs = verses.map(([, t]) => {
    const w = t.toLowerCase().replace(/[\u2019']/g, '').replace(/[^a-z]+/g, ' ').trim().split(' ');
    const set = new Set();
    for (let i = 0; i + 3 <= w.length; i++) set.add(w.slice(i, i + 3).join(' '));
    return set;
  });
  const found = [];
  for (let i = 0; i < verses.length; i++) {
    for (let j = i + 1; j < verses.length; j++) {
      let both = 0;
      for (const g of runs[i]) if (runs[j].has(g)) both++;
      if (both / (Math.min(runs[i].size, runs[j].size) || 1) > limit) found.push(`${verses[i][0]} and ${verses[j][0]}`);
    }
  }
  return found;
}

// ---------------------------------------------------------------------------------------------------------------------
// reading the table

function publicKeys() {
  const env = {};
  for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
    const at = line.indexOf('=');
    if (at > 0) env[line.slice(0, at).trim()] = line.slice(at + 1).trim().replace(/^["']|["']$/g, '');
  }
  const url = env.EXPO_PUBLIC_SUPABASE_URL;
  const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('build-verse-bank: .env needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY');
  return { url, key };
}

/** "1 John 4:7-8" -> the table's book name, the chapter, and the first and last verse. */
function parse(ref) {
  const m = /^(.+?) (\d+):(\d+)(?:-(\d+))?$/.exec(ref);
  if (!m) throw new Error(`build-verse-bank: can't read the reference "${ref}"`);
  const named = m[1] === 'Psalm' ? 'Psalms' : m[1] === 'Revelation' ? 'Revelation of John' : m[1];
  const book = named.replace(/^[123](?= )/, d => 'I'.repeat(Number(d)));
  const from = Number(m[3]);
  const to = m[4] ? Number(m[4]) : from;
  if (to < from) throw new Error(`build-verse-bank: "${ref}" runs backwards`);
  return { book, chapter: m[2], from, to };
}

const chapters = new Map();
async function chapterOf({ url, key }, book, chapter) {
  const id = `${book} ${chapter}`;
  if (!chapters.has(id)) {
    chapters.set(id, (async () => {
      const q = new URLSearchParams({ select: 'verse,text', book: `eq.${book}`, chapter: `eq.${chapter}`, order: 'id' });
      const res = await fetch(`${url}/rest/v1/KJV?${q}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
      if (!res.ok) throw new Error(`build-verse-bank: the table answered ${res.status} for ${id}`);
      const verses = new Map();
      // the table holds some verses twice: the first copy is kept
      for (const row of await res.json()) {
        const n = Number(row.verse);
        if (Number.isInteger(n) && !verses.has(n) && typeof row.text === 'string') verses.set(n, row.text);
      }
      return verses;
    })());
  }
  return chapters.get(id);
}

const tidy = text => text.replace(/\s+/g, ' ').trim().replace(/'/g, '\u2019');
/** Shown alone, a verse has to end: where the King James runs on into the next verse (a comma, colon or semicolon,
 * or nothing), the last mark becomes a full stop. Every word stays as it is. */
const closed = text => (/[.!?]$/.test(text) ? text : `${text.replace(/[,;:]$/, '')}.`);

async function textOf(keys, ref) {
  const { book, chapter, from, to } = parse(ref);
  const verses = await chapterOf(keys, book, chapter);
  const parts = [];
  for (let n = from; n <= to; n++) {
    if (!verses.has(n)) throw new Error(`build-verse-bank: ${ref} is not in the table (no verse ${n})`);
    parts.push(tidy(verses.get(n)));
  }
  return parts.join(' ');
}

/** Runs `job` over `items`, a few at a time. */
async function each(items, job, atOnce = 8) {
  let next = 0;
  await Promise.all(Array.from({ length: atOnce }, async () => {
    while (next < items.length) await job(items[next++]);
  }));
}

function exportsOf(file) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', js)(mod, mod.exports);
  return mod.exports;
}

/** Letters and spaces only, so a quoted line can be found in its verse whatever the commas and capitals do. */
const plain = s => s.toLowerCase().replace(/[\u2019']/g, '').replace(/[^a-z]+/g, ' ').trim();

// ---------------------------------------------------------------------------------------------------------------------

(async () => {
  const keys = publicKeys();
  const refs = [...new Set(list(REFS))];

  const breath = exportsOf(path.join(root, 'src', 'experiments', 'verses', 'breath.ts')).BREATH_LINES;
  const cards = exportsOf(path.join(root, 'src', 'experiments', 'verses', 'postcards.ts')).POSTCARDS;
  const quoted = [...new Set([...breath.filter(l => l.scripture).map(l => l.source), ...cards.map(c => c.ref)])];

  const text = new Map();
  await each([...new Set([...refs, ...quoted])], async ref => text.set(ref, await textOf(keys, ref)));

  // the quoted lines, word for word
  const wrong = [];
  for (const line of breath) {
    if (!line.scripture) continue;
    const verse = plain(text.get(line.source));
    const first = verse.indexOf(plain(line.inhale));
    const second = first < 0 ? -1 : verse.indexOf(plain(line.exhale), first + plain(line.inhale).length);
    if (first < 0 || second < 0) wrong.push(`breath "${line.id}" (${line.source}): "${line.inhale} / ${line.exhale}" is not in: ${text.get(line.source)}`);
  }
  for (const card of cards) {
    if (!plain(text.get(card.ref)).includes(plain(card.verse))) wrong.push(`postcard "${card.place}" (${card.ref}): "${card.verse}" is not in: ${text.get(card.ref)}`);
  }
  if (wrong.length) throw new Error(`build-verse-bank: ${wrong.length} quoted lines are not word for word:\n  ${wrong.join('\n  ')}`);

  // The table keeps the old note of where a letter was written from inside its last verse. The verse ends before it.
  for (const [ref, end] of Object.entries(ENDS_AT)) {
    if (!text.has(ref)) continue;
    const at = text.get(ref).indexOf(end);
    if (at < 0) throw new Error(`build-verse-bank: ${ref} does not have "${end}" in it`);
    text.set(ref, text.get(ref).slice(0, at + end.length));
  }

  // No two verses may share most of their words: the same refrain from two psalms reads as a repeat.
  const alike = nearTwins(refs.map(ref => [ref, text.get(ref)]));
  if (alike.length) throw new Error(`build-verse-bank: these verses are nearly the same words; keep one of each pair:\n  ${alike.join('\n  ')}`);

  const odd = refs.filter(ref => /[^A-Za-z ,.;:!?()\u2019-]/.test(text.get(ref)));
  if (odd.length) throw new Error(`build-verse-bank: unexpected characters in ${odd.join(', ')}`);

  const entry = ref => `  { ref: ${JSON.stringify(ref)}, text: ${JSON.stringify(closed(text.get(ref)))} },`;
  const out = `// GENERATED by scripts/build-verse-bank.js from the app's own King James table. Do not edit by hand: add a
// reference in that script and run it again. ${refs.length} verses, each whole, every word as the table has it (so
// "Lord" is spelled as the app's Bible reader spells it). Only this is changed: a verse the King James ends on a comma,
// colon or semicolon, because its sentence runs on into the next verse, ends here on a full stop.
// And 2 Corinthians 13:14 stops at its "Amen.", before the note of where the letter was written from.

export type BankVerse = { ref: string; text: string };

export const BANK: readonly BankVerse[] = [
${refs.map(entry).join('\n')}
];

/** Short enough to learn by heart. */
export const MEMORY_BANK: readonly BankVerse[] = BANK.filter(v => v.text.length <= 150 && v.text.split(' ').length >= 6);
`;
  fs.writeFileSync(OUT, out);
  fs.mkdirSync(path.dirname(QUOTES), { recursive: true });
  fs.writeFileSync(QUOTES, `${JSON.stringify(Object.fromEntries(quoted.sort().map(ref => [ref, text.get(ref)])), null, 1)}\n`);

  const sizes = refs.map(ref => text.get(ref).length);
  console.log(`verse bank: ${refs.length} verses, ${Math.round(sizes.reduce((a, b) => a + b, 0) / 1024)} KB of text`);
  console.log(`checked ${breath.filter(l => l.scripture).length} breath lines and ${cards.length} postcards word for word`);
  if (process.argv[2]) {
    fs.writeFileSync(process.argv[2], refs.map(ref => `${ref} [${text.get(ref).length}] ${text.get(ref).slice(0, 64)}`).join('\n'));
  }
})().catch(e => {
  console.error(String(e && e.message ? e.message : e));
  process.exit(1);
});
