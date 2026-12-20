// The hill bell experiment (src/experiments/bells/hours.ts): which hour it is, the day's verse, and the record kept.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/bells/hours.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const bells = mod.exports;
const at = (h, m = 0, day = 13) => new Date(2026, 11, day, h, m);

test('hill bell: the hours turn at five, noon and five, and the bell is quiet after midnight', () => {
  assert.equal(bells.hourAt(at(0)), null);
  assert.equal(bells.hourAt(at(4, 59)), null);
  assert.equal(bells.hourAt(at(5)), 'morning');
  assert.equal(bells.hourAt(at(11, 59)), 'morning');
  assert.equal(bells.hourAt(at(12)), 'midday');
  assert.equal(bells.hourAt(at(16, 59)), 'midday');
  assert.equal(bells.hourAt(at(17)), 'evening');
  assert.equal(bells.hourAt(at(23, 59)), 'evening');
});

test('hill bell: the verse holds all day and changes the next day', () => {
  for (const hour of bells.HOURS) {
    assert.deepEqual(bells.verseFor(hour, at(6)), bells.verseFor(hour, at(22)));
    assert.notDeepEqual(bells.verseFor(hour, at(6, 0, 13)), bells.verseFor(hour, at(6, 0, 14)));
    const seen = new Set();
    for (let d = 1; d <= 10; d++) seen.add(bells.verseFor(hour, at(6, 0, d)).ref);
    assert.equal(seen.size, bells.HOUR_INFO[hour].verses.length, 'every verse comes round');
  }
});

test('hill bell: keeping an hour remembers the first ringing and drops old days', () => {
  const first = at(7, 5);
  let kept = bells.keep({ '2026-10-01': { morning: 1 }, '2026-12-01': { evening: 2 } }, 'morning', first);
  assert.equal(kept['2026-12-13'].morning, first.getTime());
  assert.equal(kept['2026-10-01'], undefined, 'days older than five weeks are forgotten');
  assert.deepEqual(kept['2026-12-01'], { evening: 2 });
  kept = bells.keep(kept, 'morning', at(9));
  assert.equal(kept['2026-12-13'].morning, first.getTime(), 'ringing again does not move the mark');
  kept = bells.keep(kept, 'evening', at(19));
  assert.equal(bells.countKept(kept), 3);
});

test('hill bell: the week is seven days ending today, across a month end', () => {
  const week = bells.lastWeek(new Date(2027, 0, 3, 10)).map(bells.dayKey);
  assert.deepEqual(week, ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
});
