// Slow reading (src/experiments/reading/lectio.ts): which passage today, how verses are cut into lines, what is kept.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const load = rel => {
  const compiled = ts.transpileModule(readFileSync(path.join(root, rel), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', compiled)(mod, mod.exports);
  return mod.exports;
};
const L = load('src/experiments/reading/lectio.ts');
// Each phone walks the passages in an order of its own (the no-repeat picker the verses and postcards use).
const P = load('src/experiments/verses/pick.ts');
const { parseBibleReference } = load('src/lib/bibleReferences.ts');

test('slow reading: every passage is a reference the app\'s Bible can open, short, and listed once', () => {
  assert.ok(L.PASSAGES.length >= 40, `${L.PASSAGES.length} passages`);
  assert.equal(new Set(L.PASSAGES.map(p => p.ref)).size, L.PASSAGES.length);
  for (const p of L.PASSAGES) {
    const r = parseBibleReference(p.ref);
    assert.ok(r, `${p.ref} is not a reference the Bible reader understands`);
    assert.equal(r.firstChapter, r.lastChapter, `${p.ref} stays inside one chapter`);
    const verses = r.lastVerse - r.firstVerse + 1;
    assert.ok(verses >= 2 && verses <= 8, `${p.ref} is ${verses} verses`);
    assert.ok(p.about.length >= 8 && p.about.length <= 52, `${p.ref}: "${p.about}" is one short line`);
    assert.match(p.about, /[.?!]$/, `${p.ref}: its line ends as a sentence`);
    // Psalms are numbered differently in the Catholic version; only the first is the same in both.
    if (/^Psalm/.test(p.ref)) assert.equal(p.ref, 'Psalm 1:1-3');
  }
});

test('slow reading: one passage a day, the next one tomorrow, and every passage has its turn', () => {
  assert.equal(L.passageAt('2026-12-14').ref, L.passageAt('2026-12-14').ref);
  assert.notEqual(L.passageAt('2026-12-14').ref, L.passageAt('2026-12-15').ref);
  assert.equal(L.passageAt('2026-12-14', 1).ref, L.passageAt('2026-12-15').ref, '"Another passage" is tomorrow\'s');
  assert.equal(L.passageAt('2026-12-31', 1).ref, L.passageAt('2027-01-01').ref, 'across the new year');
  assert.equal(L.passageAt('2027-02-28', 1).ref, L.passageAt('2027-03-01').ref, 'across the end of February');
  const seen = new Set();
  for (let i = 0; i < L.PASSAGES.length; i++) seen.add(L.passageAt('2026-12-14', i).ref);
  assert.equal(seen.size, L.PASSAGES.length);
  assert.ok(L.passageAt('2026-12-14', -500).ref, 'a negative step still lands on a passage');
  assert.ok(L.passageAt('not a day').ref, 'a broken day still gives a passage');
});

test('slow reading: four steps, each with something to ask and a button to go on', () => {
  assert.deepEqual(L.STEPS.map(s => s.id), ['read', 'notice', 'answer', 'rest']);
  for (const s of L.STEPS) assert.ok(s.name && s.ask.length > 10 && s.next, s.id);
  assert.equal(L.REST_SECONDS, 60);
});

test('slow reading: verses are cut into lines at the marks, and no word is lost or moved', () => {
  const verses = [
    { number: 28, text: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
    { number: 29, text: 'Take my yoke upon you, and learn of me; for I am meek and lowly in heart: and ye shall find rest unto your souls.' },
    { number: 30, text: 'For my yoke is easy, and my burden is light.' },
  ];
  const lines = L.linesOf(verses);
  assert.deepEqual(lines.filter(l => l.verse === 28).map(l => l.text), ['Come unto me,', 'all ye that labour and are heavy laden,', 'and I will give you rest.']);
  assert.deepEqual(lines.filter(l => l.verse === 30).map(l => l.text), ['For my yoke is easy,', 'and my burden is light.']);
  for (const v of verses) assert.equal(lines.filter(l => l.verse === v.number).map(l => l.text).join(' '), v.text, `verse ${v.number} is all there, in order`);
  assert.equal(new Set(lines.map(l => l.key)).size, lines.length, 'every line has a key of its own');
});

test('slow reading: a piece of one or two words is never left as a line by itself', () => {
  const lines = L.linesOf([
    { number: 1, text: 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.' },
    { number: 2, text: 'And he said, Go forth, and stand upon the mount before the LORD.' },
    { number: 3, text: 'Rejoice in the Lord alway: and again I say, Rejoice.' },
    { number: 4, text: '   ' },
    { number: 5, text: 'No marks at all in this one' },
    { number: 6, text: 'He said, “Follow me.” And they went.' },
  ]);
  for (const l of lines) assert.ok(l.text.split(' ').length >= 3, `"${l.text}" is too short to be a line`);
  assert.equal(lines.find(l => l.verse === 1).text, 'Yea, though I walk through the valley of the shadow of death,');
  assert.equal(lines.filter(l => l.verse === 3).at(-1).text, 'and again I say, Rejoice.');
  assert.equal(lines.filter(l => l.verse === 4).length, 0, 'an empty verse gives no lines');
  assert.deepEqual(lines.filter(l => l.verse === 5).map(l => l.text), ['No marks at all in this one']);
  assert.equal(lines.filter(l => l.verse === 6).map(l => l.text).join(' '), 'He said, “Follow me.” And they went.');
  assert.deepEqual(L.linesOf([]), []);
  assert.deepEqual(L.linesOf([{ number: 1 }]), [], 'a verse with no text does not break it');
});

test('slow reading: a kept line loses the comma it ended on, and keeps a full stop', () => {
  assert.equal(L.wordsOf('all ye that labour and are heavy laden,'), 'all ye that labour and are heavy laden');
  assert.equal(L.wordsOf('for I am meek and lowly in heart:'), 'for I am meek and lowly in heart');
  assert.equal(L.wordsOf('and I will give you rest.'), 'and I will give you rest.');
  assert.equal(L.wordsOf('(for he is good;)'), 'for he is good');
  assert.equal(L.wordsOf('“Follow me,'), 'Follow me');
  assert.equal(L.wordsOf('lovest thou me?'), 'lovest thou me?');
});

test('slow reading: what is kept survives anything the phone hands back', () => {
  const good = { day: '2026-12-14', ref: 'John 15:4-9', words: 'Abide in me', said: 'Help me stay.' };
  assert.deepEqual(L.readKeptWords([good]), [good]);
  assert.deepEqual(L.readKeptWords(null), []);
  assert.deepEqual(L.readKeptWords('junk'), []);
  assert.deepEqual(L.readKeptWords({ day: '2026-12-14' }), []);
  assert.deepEqual(L.readKeptWords([null, 4, 'x', {}, { ...good, day: 'yesterday' }, { ...good, words: '   ' }, { ...good, ref: 7 }, { ...good, said: 9 }]), [{ ...good, said: '' }]);
  assert.equal(L.readKeptWords(Array.from({ length: 500 }, () => good)).length, L.KEPT_MAX);
  assert.equal(L.readKeptWords([{ ...good, said: 'x'.repeat(5000) }])[0].said.length, L.SAID_MAX);
});

test('slow reading: the newest reading goes first, and reading a passage again the same day replaces it', () => {
  const a = { day: '2026-12-13', ref: 'John 15:4-9', words: 'Abide in me', said: '' };
  const b = { day: '2026-12-14', ref: 'Luke 10:38-42', words: 'one thing is needful', said: '  Slow me down.  ' };
  let list = L.keep([], a);
  list = L.keep(list, b);
  assert.deepEqual(list.map(k => k.ref), ['Luke 10:38-42', 'John 15:4-9']);
  assert.equal(list[0].said, 'Slow me down.');
  list = L.keep(list, { ...b, words: 'Mary hath chosen that good part' });
  assert.equal(list.length, 2);
  assert.equal(list[0].words, 'Mary hath chosen that good part');
  list = L.keep(list, { ...a, day: '2026-12-14' });
  assert.equal(list.length, 3, 'the same passage on another day is another entry');
  assert.equal(L.readToday(list, '2026-12-14'), true);
  assert.equal(L.readToday(list, '2026-12-15'), false);
  let many = [];
  for (let i = 0; i < L.KEPT_MAX + 30; i++) many = L.keep(many, { ...a, ref: `John ${i}:1-2` });
  assert.equal(many.length, L.KEPT_MAX);
  assert.equal(L.dayLabel('2026-12-14', 2026), '14 December');
  assert.equal(L.dayLabel('2025-03-02', 2026), '2 March 2025');
});

// The page itself, opened on the small React of the test harness: the passage loads, and every button is pressed.
const { makeWorld, atHour } = require('./helpers/labsHarness.cjs');
const PHONES = [
  { name: 'iPhone 14, morning', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, hour: 8, data: 'empty' },
  { name: 'the smallest phone, night, Catholic version', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true, questsDone: 4, event: true, hour: 22, data: 'full' },
  { name: 'an Android phone, no connection', width: 412, height: 915, top: 28, bottom: 0, dark: false, reduced: false, questsDone: 0, event: false, hour: 13, data: 'offline', os: 'android' },
];
const screen = path.join(root, 'src/app/labs/reading.tsx');

test('slow reading: the page goes through all four steps and keeps the words, with or without a connection', async () => {
  for (const phone of PHONES) {
    const env = { ...phone, tiny: true };
    const w = makeWorld(env);
    await atHour(phone.hour, async () => {
      const text = await w.mount(`slow reading, ${phone.name}`, w.React.createElement(w.load(screen).default), { presses: 70 });
      assert.ok(text.length > 20, `${phone.name}: something is on screen at the end ("${text}")`);
    });
    assert.deepEqual(w.problems, [], phone.name);
    const did = w.mount.did.join(' | ');
    for (const step of L.STEPS) assert.ok(did.includes(`press "${step.next}"`), `${phone.name}: "${step.next}" was pressed (${did})`);
    const kept = L.readKeptWords(JSON.parse(env.storage[L.KEPT_KEY] || 'null'));
    assert.ok(kept.length >= 1, `${phone.name}: a reading was kept`);
    for (const k of kept) {
      assert.equal(k.day, '2026-12-14');
      assert.ok(L.PASSAGES.some(p => p.ref === k.ref), `${phone.name}: ${k.ref} is one of the passages`);
      assert.ok(k.words.length > 0 && k.words.length <= 300);
      assert.ok(k.said.length <= L.SAID_MAX);
    }
    if (phone.data === 'offline') {
      assert.ok(did.includes('press "Try again"'), `${phone.name}: with no connection you can try again`);
      assert.ok(did.includes('type in "The words that stayed with you"'), `${phone.name}: and write the words yourself`);
    } else {
      // The words kept are lines of the passage, not the verse outside the reading and not a stray "Yea,".
      assert.ok(kept.some(k => /vine|branch|abide|fruit|nothing|amen/i.test(k.words)), `${phone.name}: kept "${kept.map(k => k.words).join('" / "')}"`);
      for (const k of kept) assert.ok(!/clean through the word/.test(k.words), `${phone.name}: a verse outside the reading was offered`);
      assert.ok(did.includes('type in "What you say back to God"'));
    }
  }
});

test('slow reading: coming back the same day shows what you kept, and the list of kept words', async () => {
  // this phone's place in the passages, as the screen keeps it
  const turn = { seed: 5, step: 3, day: '2026-12-14' };
  const today = L.PASSAGES[P.turnIndex(turn, L.PASSAGES.length)];
  const saved = [
    { day: '2026-12-14', ref: today.ref, words: 'Abide in me', said: 'Help me stay close today.' },
    { day: '2026-12-13', ref: 'Luke 10:38-42', words: 'one thing is needful', said: '' },
    { day: '2025-03-02', ref: 'John 14:1-6', words: 'Let not your heart be troubled', said: '' },
  ];
  const env = { ...PHONES[0], tiny: true, storage: { [L.KEPT_KEY]: JSON.stringify(saved), 'saint.labs.reading.turn': JSON.stringify(turn) } };
  const w = makeWorld(env);
  await atHour(8, async () => {
    const text = await w.mount('slow reading, read already', w.React.createElement(w.load(screen).default));
    assert.match(text, /Slow reading/);
    assert.ok(text.includes(today.ref) && text.includes(today.about), text);
    assert.match(text, /You read this today and kept/);
    assert.match(text, /Read it again/);
    assert.match(text, /Words you have kept/);
    assert.match(text, /one thing is needful/);
    assert.match(text, /Luke 10:38-42, 13 December/);
    assert.match(text, /John 14:1-6, 2 March 2025/);
    assert.match(text, /Help me stay close today\./);
  });
  assert.deepEqual(w.problems, []);
});

test('slow reading: a first visit explains itself and has nothing kept yet; broken saved data is ignored', async () => {
  for (const stored of [undefined, 'not json', '{"a":1}', '[{"day":"x"}]']) {
    const env = { ...PHONES[1], tiny: true, storage: stored === undefined ? {} : { [L.KEPT_KEY]: stored } };
    const w = makeWorld(env);
    await atHour(22, async () => {
      const text = await w.mount(`slow reading, saved ${stored}`, w.React.createElement(w.load(screen).default));
      assert.match(text, /Today’s passage/);
      assert.match(text, /Begin/);
      assert.match(text, /Four steps, about five minutes/);
      assert.ok(!text.includes('Words you have kept'), text);
    });
    assert.deepEqual(w.problems, [], String(stored));
  }
});

test('slow reading: the screen uses the three Playfair weights and nothing italic', () => {
  for (const rel of ['src/app/labs/reading.tsx', 'src/experiments/reading/art.tsx']) {
    const src = readFileSync(path.join(root, rel), 'utf8');
    assert.ok(!/italic/i.test(src), `${rel} has no italics`);
    for (const m of src.matchAll(/fontFamily:\s*([^,}]+)/g)) assert.match(m[1], /LF\.(medium|semi|bold)/, `${rel}: ${m[0]}`);
  }
});

test('slow reading: two lines that follow each other are kept as printed; two from apart have a gap between them', () => {
  const lines = L.linesOf([
    { number: 4, text: 'Abide in me, and I in you. As the branch cannot bear fruit of itself, except it abide in the vine; no more can ye, except ye abide in me.' },
    { number: 5, text: 'I am the vine, ye are the branches:' },
  ]);
  const key = start => lines.find(l => l.text.startsWith(start)).key;
  assert.equal(L.wordsKept(lines, []), '');
  assert.equal(L.wordsKept(lines, [key('Abide in me')]), 'Abide in me');
  assert.equal(L.wordsKept(lines, [key('and I in you'), key('Abide in me')]), 'Abide in me, and I in you.', 'in the order of the passage, whichever was tapped first');
  assert.equal(L.wordsKept(lines, [key('Abide in me'), key('I am the vine')]), 'Abide in me … I am the vine');
  assert.equal(L.wordsKept(lines, ['nothing', 'here']), '');
});
