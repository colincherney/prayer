// Reading back saved data (src/experiments/saved.ts, and readKept in src/experiments/bells/hours.ts): whatever is on
// the phone, the readers never throw and only hand back the shape asked for.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const loadPure = rel => {
  const source = readFileSync(path.join(__dirname, '..', rel), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', compiled)(mod, mod.exports);
  return mod.exports;
};
const s = loadPure('src/experiments/saved.ts');
const bells = loadPure('src/experiments/bells/hours.ts');

const JUNK = [undefined, null, '', 'not json {', '42', 'null', 'true', '"text"', '[1,"x",null,{"id":null},[2]]', '{"unexpected":true,"days":"yes","today":7,"list":{"a":1}}'];

test('saved: parseSaved gives null for nothing and for text that is not JSON, and never throws', () => {
  assert.equal(s.parseSaved(undefined), null);
  assert.equal(s.parseSaved(null), null);
  assert.equal(s.parseSaved(''), null);
  assert.equal(s.parseSaved('not json {'), null);
  assert.deepEqual(s.parseSaved('[1,2]'), [1, 2]);
  assert.deepEqual(s.parseSaved('{"a":true}'), { a: true });
});

test('saved: every reader copes with every kind of junk', () => {
  for (const raw of JUNK) {
    const v = s.parseSaved(raw);
    for (const read of [s.savedStrings, s.savedDays, s.savedNumbers]) assert.ok(Array.isArray(read(v)), `${read.name} of ${raw}`);
    assert.ok(Array.isArray(s.savedList(v, () => true)));
    for (const read of [s.savedCounts, s.savedMarks, s.savedSwitches, bells.readKept]) {
      const out = read(v);
      assert.ok(out && typeof out === 'object' && !Array.isArray(out), `${read.name} of ${raw}`);
    }
  }
});

test('saved: readers keep what is right and drop what is not', () => {
  assert.deepEqual(s.savedStrings(['a', 1, null, 'b', ['c']]), ['a', 'b']);
  assert.deepEqual(s.savedDays(['2026-12-14', 'yesterday', '2026-13-45', 7, '2026-12-01']), ['2026-12-14', '2026-12-01']);
  assert.deepEqual(s.savedNumbers([1, '2', NaN, null, 3.5, Infinity]), [1, 3.5]);
  assert.deepEqual(s.savedList([{ id: 'a' }, null, 'x', { id: 2 }, [1]], x => typeof x.id === 'string'), [{ id: 'a' }]);
  assert.deepEqual(s.savedCounts({ a: 1, b: '2', c: null, d: 0 }), { a: 1, d: 0 });
  assert.deepEqual(s.savedMarks({ a: true, b: false, c: 1 }), { a: true });
  assert.deepEqual(s.savedSwitches({ a: true, b: false, c: 'yes', d: 1 }), { a: true, b: false });
  assert.ok(s.isDay('2026-02-28') && !s.isDay('2026-02-30T') && !s.isDay('26-2-28') && !s.isDay(20261214));
});

test('saved: the bell only remembers days that hold hours, and hours that hold a time', () => {
  const kept = bells.readKept({ '2026-12-14': { morning: 1765700000000, midday: 'noon', evening: null, lunch: 5 }, someday: { morning: 1 }, '2026-12-13': null, '2026-12-12': [1] });
  assert.deepEqual(kept, { '2026-12-14': { morning: 1765700000000 } });
  assert.equal(bells.countKept(kept), 1);
  // what the bell itself writes comes back unchanged
  const written = bells.keep({}, 'midday', new Date(2026, 11, 14, 13, 0));
  assert.deepEqual(bells.readKept(JSON.parse(JSON.stringify(written))), written);
});
