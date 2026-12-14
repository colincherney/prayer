// "Sit with God" hourglass (src/experiments/hourglass/sand.ts): the sand level follows the curve of the glass.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/hourglass/sand.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const { glassShape, levelFor } = mod.exports;

test('hourglass: the bulb is measured from the cap down to the neck', () => {
  const g = glassShape(190, 323);
  assert.equal(g.ys[0], g.inset);
  assert.equal(g.ys[g.ys.length - 1], g.neckY);
  assert.equal(g.areas[g.areas.length - 1], 0);
  assert.equal(g.total, g.areas[0]);
  for (let i = 1; i < g.ys.length; i++) {
    assert.ok(g.ys[i] > g.ys[i - 1], 'heights go down the bulb');
    assert.ok(g.areas[i] < g.areas[i - 1], 'less glass is left nearer the neck');
  }
});

test('hourglass: a full bulb stands at the cap, an empty one at the neck, and it only ever sinks', () => {
  const g = glassShape(190, 323);
  assert.equal(levelFor(g.ys, g.areas, g.total), g.inset);
  assert.equal(levelFor(g.ys, g.areas, 0), g.neckY);
  let before = -Infinity;
  for (let s = 0; s <= 1.0001; s += 0.01) {
    const level = levelFor(g.ys, g.areas, (1 - s) * g.total);
    assert.ok(level >= before, `level sinks as sand runs out (at ${s.toFixed(2)})`);
    assert.ok(level >= g.inset && level <= g.neckY);
    before = level;
  }
});

test('hourglass: the wide top of the bulb drains slower than the narrow part by the neck', () => {
  const g = glassShape(190, 323);
  const level = s => levelFor(g.ys, g.areas, (1 - s) * g.total);
  const early = level(0.2) - level(0.1);
  const late = level(0.95) - level(0.85);
  assert.ok(late > early * 2, `late drop ${late.toFixed(1)} should be much more than early drop ${early.toFixed(1)}`);
});
