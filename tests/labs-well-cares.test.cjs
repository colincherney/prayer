// The well (src/experiments/well/cares.ts): stones, the mouth of the well, verses and the count.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/well/cares.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const well = mod.exports;

test('the well: every verse comes up once before any comes up twice', () => {
  const n = well.COMFORTS.length;
  assert.ok(n >= 12);
  const seen = new Set();
  for (let total = 1; total <= n; total++) seen.add(well.comfortFor(total).ref);
  assert.equal(seen.size, n);
  assert.equal(well.comfortFor(1).ref, '1 Peter 5:7', 'the first stone brings up the verse the well is named for');
  assert.equal(well.comfortFor(n + 1).ref, well.comfortFor(1).ref);
  assert.ok(well.comfortFor(0) && well.comfortFor(-4), 'a bad count still gives a verse');
  for (const c of well.COMFORTS) {
    assert.ok(c.verse.length > 20 && c.verse.length < 170, `${c.ref}: fits the card`);
    assert.match(c.ref, /\d+:\d+/);
    assert.equal(c.verse, c.verse.trim());
  }
});

test('the well: more words make a heavier stone, and every stone can be held', () => {
  assert.equal(well.weigh('  money  '), 'pebble');
  assert.equal(well.weigh('x'.repeat(39)), 'pebble');
  assert.equal(well.weigh('x'.repeat(40)), 'stone');
  assert.equal(well.weigh('x'.repeat(119)), 'stone');
  assert.equal(well.weigh('x'.repeat(120)), 'rock');
  assert.equal(well.weigh('x'.repeat(well.CARE_MAX)), 'rock');
  const { pebble, stone, rock } = well.STONE_SIZE;
  assert.ok(pebble >= 44, 'the smallest is still a full touch target');
  assert.ok(pebble < stone && stone < rock);
});

test('the well: a stone let go over the mouth goes in, and one let go elsewhere does not', () => {
  const mouth = { cx: 195, cy: 380, rx: 70, ry: 17 };
  assert.equal(well.overWell(195, 380, mouth), true);
  assert.equal(well.overWell(260, 380, mouth), true);
  assert.equal(well.overWell(270, 380, mouth), false);
  assert.equal(well.overWell(195, 400, mouth), false, 'the mouth is shallow from where you stand');
  // a little grace around the edge
  assert.equal(well.overWell(195, 400, mouth, 30), true);
  assert.equal(well.overWell(290, 380, mouth, 30), true);
  assert.equal(well.overWell(195, 700, mouth, 30), false, 'a stone still in the hand stays there');
});

test('the well: only a count is kept', () => {
  assert.deepEqual(well.readTally(null), { total: 0 });
  assert.deepEqual(well.readTally({ total: 'many' }), { total: 0 });
  assert.deepEqual(well.readTally({ total: -2 }), { total: 0 });
  assert.deepEqual(well.readTally({ total: 4.9, words: 'should never be here' }), { total: 4 });
  assert.deepEqual(well.addStone({ total: 4 }), { total: 5 });
  assert.equal(well.tallyLine(1), 'The first care you have set down here.');
  assert.equal(well.tallyLine(12), '12 cares set down here.');
});
