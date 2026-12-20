// Lantern lake (src/experiments/lanterns/sky.ts): where the lanterns you have lit hang when you look up.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/lanterns/sky.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const { skyLayout, SKY_NEAR, SKY_FAR } = mod.exports;

const PAD = { top: 250, bottom: 130 };

test('lantern sky: every lantern has a place, clear of the heading, the button and the edges', () => {
  for (const width of [320, 390, 430, 820]) {
    for (const count of [0, 1, 2, 3, 4, 5, 6, 17, 60]) {
      const { height, spots } = skyLayout(count, width, 844, PAD);
      assert.equal(spots.length, count);
      assert.ok(height >= 844);
      for (const s of spots) {
        const label = `${count} lanterns, ${width} wide`;
        assert.ok(s.x - 28 >= 0 && s.x + 28 <= width, `${label}: inside the sides`);
        assert.ok(s.y - 36 >= PAD.top - 20, `${label}: below the heading`);
        assert.ok(s.y + 36 <= height - PAD.bottom + 20, `${label}: above the button`);
        assert.ok(s.size >= SKY_FAR && s.size <= SKY_NEAR);
      }
    }
  }
});

test('lantern sky: no lantern hides another', () => {
  for (const width of [320, 390, 820]) {
    const { spots } = skyLayout(60, width, 844, PAD);
    spots.forEach((a, i) => spots.forEach((b, j) => {
      if (i < j) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 62, `${width} wide: lanterns ${i} and ${j} are ${Math.round(Math.hypot(a.x - b.x, a.y - b.y))} apart`);
    }));
  }
});

test('lantern sky: the newest is lowest and nearest, and the sky grows upward', () => {
  const { height, spots } = skyLayout(60, 390, 844, PAD);
  assert.ok(height > 844 * 2, 'sixty lanterns need a tall sky');
  assert.equal(spots[0].size, SKY_NEAR);
  assert.equal(spots[59].size, SKY_FAR);
  // going up the list, each row is higher than the one two rows before it, and never bigger
  for (let i = 5; i < spots.length; i++) {
    assert.ok(spots[i].y < spots[i - 5].y, `lantern ${i} is higher than lantern ${i - 5}`);
    assert.ok(spots[i].size <= spots[i - 5].size);
  }
  // a few lanterns sit at the bottom of a sky exactly one screen tall
  const few = skyLayout(4, 390, 844, PAD);
  assert.equal(few.height, 844);
  assert.ok(few.spots[0].y > 844 - PAD.bottom - 104);
});
