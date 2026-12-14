// Morning offering (src/experiments/morning/offering.ts): the hour, the verse of the day, and what is kept.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/morning/offering.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const m = mod.exports;

test('morning offering: every hour of the day has a window to show and a line to say', () => {
  const parts = Array.from({ length: 24 }, (_, h) => m.dayPart(h));
  assert.deepEqual([...new Set(parts)].sort(), ['dawn', 'day', 'dusk', 'night']);
  assert.equal(m.dayPart(6), 'dawn');
  assert.equal(m.dayPart(13), 'day');
  assert.equal(m.dayPart(19), 'dusk');
  assert.equal(m.dayPart(23), 'night');
  assert.equal(m.dayPart(2), 'night');
  for (const p of ['dawn', 'day', 'dusk', 'night']) assert.ok(m.invitation(p).length > 20);
  assert.ok(m.OFFERING.length >= 3 && m.OFFERING.at(-1).endsWith('Amen.'));
});

test('morning offering: a new verse each morning, the whole list before any repeats', () => {
  const n = m.MORNING_VERSES.length;
  assert.ok(n >= 14);
  assert.equal(new Set(m.MORNING_VERSES.map(v => v.ref)).size, n);
  const seen = new Set();
  const start = Date.UTC(2026, 11, 14);
  for (let i = 0; i < n; i++) seen.add(m.verseFor(new Date(start + i * 86400000).toISOString().slice(0, 10)).ref);
  assert.equal(seen.size, n);
  assert.notEqual(m.verseFor('2026-12-31').ref, m.verseFor('2027-01-01').ref, 'the year turning does not repeat a verse');
  for (const v of m.MORNING_VERSES) {
    assert.match(v.verse, /[.!?]$/, `${v.ref} is a whole sentence`);
    assert.ok(!/\bLord\b(?! Jesus)/.test(v.verse) || /Lord Jesus/.test(v.verse), `${v.ref} keeps LORD in capitals`);
  }
});

test('morning offering: a day counts once, and its line belongs to that day only', () => {
  let s = m.readMornings(null);
  assert.deepEqual(s, { days: [], today: null });
  s = m.offer(s, '2026-12-14', '  my   interview.  ');
  assert.deepEqual(s.days, ['2026-12-14']);
  assert.equal(m.intentOn(s, '2026-12-14'), 'my interview.');
  assert.equal(m.intentInSentence(m.intentOn(s, '2026-12-14')), 'my interview');
  assert.equal(m.intentOn(s, '2026-12-15'), '', 'yesterday\'s line is not shown as today\'s');
  s = m.offer(s, '2026-12-14', 'Mum');
  assert.deepEqual(s.days, ['2026-12-14'], 'given twice, counted once');
  assert.equal(m.intentOn(s, '2026-12-14'), 'Mum');
  s = m.offer(s, '2026-12-15', 'x'.repeat(200));
  assert.equal(m.intentOn(s, '2026-12-15').length, m.INTENT_MAX);
  assert.ok(m.givenOn(s, '2026-12-14') && m.givenOn(s, '2026-12-15') && !m.givenOn(s, '2026-12-16'));
});

test('morning offering: the month of suns, and what was saved is read back safely', () => {
  let s = m.readMornings({ days: ['2026-12-01', '2026-12-14', '2026-11-30', 'junk', 7, '2026-12-14'], today: { day: '2026-12-14', intent: 4 } });
  assert.deepEqual(s.days, ['2026-11-30', '2026-12-01', '2026-12-14']);
  assert.deepEqual(s.today, { day: '2026-12-14', intent: '' });
  const month = m.monthOf(s, '2026-12-14');
  assert.equal(month.length, 31);
  assert.deepEqual(month.map((on, i) => (on ? i + 1 : 0)).filter(Boolean), [1, 14]);
  assert.equal(m.monthOf(s, '2027-02-10').length, 28);
  assert.equal(m.monthOf(s, '2028-02-10').length, 29);
  assert.equal(m.monthLine(0), 'No mornings given yet this month.');
  assert.equal(m.monthLine(1), 'The first morning given this month.');
  assert.equal(m.monthLine(9), '9 mornings given this month.');
  assert.deepEqual(m.readMornings('nonsense'), { days: [], today: null });
  let long = m.readMornings(null);
  for (let i = 0; i < 200; i++) long = m.offer(long, new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString().slice(0, 10), '');
  assert.ok(long.days.length <= 120);
});
