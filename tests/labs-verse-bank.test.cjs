// The verse bank (src/experiments/verses): a large bank of King James verses, the postcards and the breath lines, and
// the one rule they are handed out by: the whole list goes by before anything comes a second time.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function load(file) {
  const source = readFileSync(path.join(__dirname, '../src/experiments/verses', file), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', js)(mod, mod.exports);
  return mod.exports;
}
const bank = load('bank.ts');
const pick = load('pick.ts');
const { BREATH_LINES } = load('breath.ts');
const { POSTCARDS } = load('postcards.ts');
// The verses the postcards and breath lines quote, as the app's King James table has them (scripts/build-verse-bank.js).
const quotes = JSON.parse(readFileSync(path.join(__dirname, 'fixtures/verse-quotes.json'), 'utf8'));
const plain = s => s.toLowerCase().replace(/[\u2019']/g, '').replace(/[^a-z]+/g, ' ').trim();

test('verse bank: large, no verse twice, every verse whole', () => {
  assert.ok(bank.BANK.length >= 500, `${bank.BANK.length} verses`);
  assert.equal(new Set(bank.BANK.map(v => v.ref)).size, bank.BANK.length, 'a reference is in twice');
  assert.equal(new Set(bank.BANK.map(v => v.text)).size, bank.BANK.length, 'the same words are in twice');
  for (const v of bank.BANK) {
    assert.match(v.ref, /^(?:[123] )?[A-Z][a-z]+(?: of Solomon)? \d+:\d+(?:-\d+)?$/, v.ref);
    assert.match(v.text, /^[A-Z(]/, `${v.ref} starts mid-word`);
    assert.match(v.text, /[.!?]$/, `${v.ref} does not end`);
    assert.ok(v.text.length >= 20 && v.text.length <= 420, `${v.ref} is ${v.text.length} letters`);
    assert.ok(!/\s{2,}|\s[,.;:]/.test(v.text), `${v.ref} has stray spaces`);
    assert.ok(!/[^A-Za-z ,.;:!?()\u2019-]/.test(v.text), `${v.ref} has an unexpected character`);
  }
});

test('verse bank: no two verses share most of their words, and none carries a note that is not part of it', () => {
  // the rule scripts/build-verse-bank.js builds by: three-word runs shared, as a share of the shorter verse's runs
  const runs = bank.BANK.map(v => {
    const w = plain(v.text).split(' ');
    const set = new Set();
    for (let i = 0; i + 3 <= w.length; i++) set.add(w.slice(i, i + 3).join(' '));
    return set;
  });
  for (let i = 0; i < runs.length; i++) {
    for (let j = i + 1; j < runs.length; j++) {
      let both = 0;
      for (const g of runs[i]) if (runs[j].has(g)) both++;
      const share = both / (Math.min(runs[i].size, runs[j].size) || 1);
      assert.ok(share <= 0.6, `${bank.BANK[i].ref} and ${bank.BANK[j].ref} are nearly the same words`);
    }
  }
  for (const v of bank.BANK) {
    assert.ok(!/was written|written from|chief singer/i.test(v.text), `${v.ref} ends on a note that is not part of the verse`);
  }
  assert.match(bank.BANK.find(v => v.ref === '2 Corinthians 13:14').text, /be with you all\. Amen\.$/);
});

test('verse bank: enough for learning by heart, and no list kept for a feature that is gone', () => {
  assert.ok(bank.MEMORY_BANK.length >= 300, `${bank.MEMORY_BANK.length} verses short enough to learn`);
  for (const v of bank.MEMORY_BANK) assert.ok(v.text.length <= 150 && v.text.split(' ').length >= 6, v.ref);
  // the morning offering and night prayer are gone, and their lists with them; the verses stay in the bank
  assert.deepEqual(Object.keys(bank).sort(), ['BANK', 'MEMORY_BANK']);
  for (const v of bank.BANK) assert.deepEqual(Object.keys(v), ['ref', 'text'], v.ref);
  for (const ref of ['Lamentations 3:22-23', 'Psalm 4:8']) assert.ok(bank.BANK.some(v => v.ref === ref), ref);
});

test('verse bank: the whole list goes by before anything comes again', () => {
  for (const n of [2, 3, 7, 46, 102, 607]) {
    for (const salt of [0, 5, 123456]) {
      for (const start of [0, 1, 20000, 20441, -37]) {
        const seen = new Set();
        for (let i = 0; i < n; i++) seen.add(pick.turnFor(start + i, n, salt));
        assert.equal(seen.size, n, `n=${n} salt=${salt} from ${start}: ${n - seen.size} came twice`);
        assert.equal(pick.turnFor(start, n, salt), pick.turnFor(start + n, n, salt), 'the next round keeps the order');
      }
    }
  }
  // mixed up, not just counting, and a different order for a different salt
  const order = Array.from({ length: 100 }, (_, i) => pick.turnFor(i, 100));
  assert.notDeepEqual(order, Array.from({ length: 100 }, (_, i) => i));
  assert.notDeepEqual(order, Array.from({ length: 100 }, (_, i) => pick.turnFor(i, 100, 1)));
  // nothing to choose from, or nonsense, still gives an answer
  for (const [step, n] of [[5, 1], [5, 0], [NaN, 10], [Infinity, 10], [3.7, 10], [3, 10.9]]) {
    const at = pick.turnFor(step, n);
    assert.ok(Number.isInteger(at) && at >= 0 && at < Math.max(1, Math.floor(n)), `turnFor(${step}, ${n}) = ${at}`);
  }
});

test('verse bank: day numbers run on across months and years', () => {
  assert.equal(pick.dayNumber('1970-01-02'), 1);
  assert.equal(pick.dayNumber('2027-01-01') - pick.dayNumber('2026-12-31'), 1);
  assert.equal(pick.dayNumber('2027-03-01') - pick.dayNumber('2027-02-28'), 1);
  assert.equal(pick.dayNumber('not a day'), 0);
});

test('verse bank: a phone keeps its own place, moves on each day, and reads its place back safely', () => {
  const first = pick.turnToday(null, '2026-12-19', () => 0.5);
  assert.deepEqual(first, { seed: Math.floor(0.5 * 0xffffff), step: 0, day: '2026-12-19' });
  assert.equal(pick.turnToday(first, '2026-12-19'), first, 'the same day changes nothing');
  const tomorrow = pick.turnToday(first, '2026-12-20');
  assert.deepEqual(tomorrow, { ...first, step: 1, day: '2026-12-20' });
  assert.deepEqual(pick.stepOn(tomorrow), { ...tomorrow, step: 2 });
  assert.notEqual(pick.turnIndex(first, 607), pick.turnIndex(tomorrow, 607));
  assert.deepEqual(pick.readTurn(JSON.parse(JSON.stringify(tomorrow))), tomorrow);
  for (const bad of [null, undefined, 3, 'x', [], {}, { seed: 1, step: 2 }, { seed: -1, step: 0, day: '2026-12-19' }, { seed: 1.5, step: 0, day: '2026-12-19' }, { seed: 1, step: -4, day: '2026-12-19' }, { seed: 1, step: 0, day: 'today' }, { seed: '1', step: 0, day: '2026-12-19' }]) {
    assert.equal(pick.readTurn(bad), null, JSON.stringify(bad));
  }
  // two phones do not walk the list in step
  const other = pick.turnToday(null, '2026-12-19', () => 0.25);
  const a = Array.from({ length: 30 }, (_, i) => pick.turnIndex({ ...first, step: i }, 607));
  const b = Array.from({ length: 30 }, (_, i) => pick.turnIndex({ ...other, step: i }, 607));
  assert.notDeepEqual(a, b);
});

test('verse bank: breath lines are many, and each is its verse word for word', () => {
  assert.ok(BREATH_LINES.length >= 80, `${BREATH_LINES.length} lines`);
  assert.equal(new Set(BREATH_LINES.map(l => l.id)).size, BREATH_LINES.length);
  assert.equal(new Set(BREATH_LINES.map(l => `${l.inhale} ${l.exhale}`)).size, BREATH_LINES.length);
  for (const l of BREATH_LINES) {
    assert.ok(l.inhale.length >= 4 && l.inhale.length <= 60, `${l.id}: the breath in is ${l.inhale.length} letters`);
    assert.ok(l.exhale.length >= 4 && l.exhale.length <= 60, `${l.id}: the breath out is ${l.exhale.length} letters`);
    if (!l.scripture) continue;
    const verse = quotes[l.source];
    assert.ok(verse, `${l.id}: ${l.source} is not in the fixture (run scripts/build-verse-bank.js)`);
    const first = plain(verse).indexOf(plain(l.inhale));
    assert.ok(first >= 0, `${l.id}: "${l.inhale}" is not in ${l.source}`);
    assert.ok(plain(verse).indexOf(plain(l.exhale), first + plain(l.inhale).length) >= 0, `${l.id}: "${l.exhale}" does not follow in ${l.source}`);
  }
  assert.ok(BREATH_LINES.some(l => !l.scripture && l.source === 'The Jesus Prayer'));
});

test('verse bank: a hundred postcards, each with its own place and a line of its verse word for word', () => {
  assert.ok(POSTCARDS.length >= 100, `${POSTCARDS.length} postcards`);
  assert.equal(new Set(POSTCARDS.map(c => c.place)).size, POSTCARDS.length, 'two cards from the same place');
  assert.equal(new Set(POSTCARDS.map(c => c.note)).size, POSTCARDS.length, 'the same note twice');
  const scenes = new Set(['sea', 'hills', 'river', 'garden', 'desert', 'stars']);
  for (const c of POSTCARDS) {
    assert.ok(scenes.has(c.scene), `${c.place}: ${c.scene}`);
    assert.ok(c.note.length >= 30 && c.note.length <= 140, `${c.place}: the note is ${c.note.length} letters`);
    assert.ok(c.verse.length <= 100, `${c.place}: the verse is ${c.verse.length} letters, too long for the card`);
    assert.ok(quotes[c.ref], `${c.place}: ${c.ref} is not in the fixture (run scripts/build-verse-bank.js)`);
    assert.ok(plain(quotes[c.ref]).includes(plain(c.verse)), `${c.place}: "${c.verse}" is not in ${c.ref}`);
  }
  for (const scene of scenes) assert.ok(POSTCARDS.filter(c => c.scene === scene).length >= 10, `only a few ${scene} cards`);
  // a hundred days of post: no card twice
  const days = Array.from({ length: POSTCARDS.length }, (_, i) => POSTCARDS[pick.turnFor(20441 + i, POSTCARDS.length, 3)].place);
  assert.equal(new Set(days).size, POSTCARDS.length);
});
