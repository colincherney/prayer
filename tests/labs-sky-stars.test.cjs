// The night sky experiment (src/experiments/sky/stars.ts): the shapes, joining their stars, which night is which.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/sky/stars.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const sky = mod.exports;

test('night sky: every shape is well made', () => {
  assert.equal(sky.CONSTELLATIONS.length, 16);
  assert.equal(new Set(sky.CONSTELLATIONS.map(c => c.id)).size, 16);
  for (const c of sky.CONSTELLATIONS) {
    const steps = sky.stepsOf(c);
    assert.ok(c.stars.length >= 5 && c.stars.length <= 9, `${c.id}: a handful of stars`);
    assert.ok(steps.length <= 12, `${c.id}: not a chore to draw`);
    for (const [x, y] of c.stars) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `${c.id}: stars stay in the box`);
    // every star is touched, every stroke has a line in it, and no step asks for the star you are already on
    assert.equal(new Set(steps.map(s => s.star)).size, c.stars.length, `${c.id}: a star is never touched`);
    for (const stroke of c.strokes) assert.ok(stroke.length >= 2, `${c.id}: a stroke of one star`);
    steps.forEach((s, i) => {
      assert.ok(s.star >= 0 && s.star < c.stars.length);
      if (i > 0) assert.notEqual(s.star, steps[i - 1].star, `${c.id}: step ${i} repeats a star`);
    });
    // stars are far enough apart for a finger to tell them from each other
    c.stars.forEach((a, i) => c.stars.forEach((b, j) => {
      if (i < j) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 14, `${c.id}: stars ${i} and ${j} are too close`);
    }));
    for (const [a, b] of c.extra ?? []) assert.ok(a !== b && a < c.stars.length && b < c.stars.length);
    assert.ok(c.verse.length > 20 && /\d+:\d+/.test(c.ref));
  }
});

test('night sky: only the next star counts, and the last one finds the shape', () => {
  const cross = sky.CONSTELLATIONS.find(c => c.id === 'cross');
  const steps = sky.stepsOf(cross);
  assert.deepEqual(steps.map(s => s.star), [0, 1, 4, 2, 1, 3]);
  assert.deepEqual(steps.map(s => s.draw), [false, true, true, false, true, true]);
  let done = 0;
  done = sky.touch(cross, done, 3);
  assert.equal(done, 0, 'a wrong star does nothing');
  for (const s of steps) {
    assert.equal(sky.isFound(cross, done), false);
    done = sky.touch(cross, done, s.star);
  }
  assert.equal(done, steps.length);
  assert.equal(sky.isFound(cross, done), true);
  assert.equal(sky.touch(cross, done, 0), done, 'nothing more to join');
  // the upright is drawn first, then the finger lifts and the bar is drawn
  assert.deepEqual(sky.linesAfter(cross, 3), [[0, 1], [1, 4]]);
  assert.deepEqual(sky.linesAfter(cross, 4), [[0, 1], [1, 4]], 'moving to a new stroke draws no line');
  assert.deepEqual(sky.linesAfter(cross, 6), [[0, 1], [1, 4], [2, 1], [1, 3]]);
  assert.deepEqual([...sky.litAfter(cross, 2)].sort(), [0, 1]);
});

test('night sky: a star is found near the finger and not far from it', () => {
  const hills = sky.CONSTELLATIONS.find(c => c.id === 'hills');
  assert.equal(sky.starNear(hills, 29, 42, 8), 1);
  assert.equal(sky.starNear(hills, 50, 50, 8), null);
  assert.equal(sky.starNear(hills, 36, 51, 30), 2, 'the nearer of two in reach');
});

test('night sky: a night runs from noon to noon, and each night has its own shape', () => {
  const evening = sky.nightOf(new Date(2026, 11, 13, 21, 0));
  assert.equal(sky.nightOf(new Date(2026, 11, 14, 2, 30)), evening, 'the small hours belong to the evening before');
  assert.equal(sky.nightOf(new Date(2026, 11, 14, 11, 59)), evening);
  assert.equal(sky.nightOf(new Date(2026, 11, 14, 12, 0)), evening + 1);
  assert.equal(sky.nightOf(new Date(2026, 11, 13, 12, 0)), evening);
  // across a month end and a year end, one night at a time
  assert.equal(sky.nightOf(new Date(2027, 0, 1, 20, 0)) - sky.nightOf(new Date(2026, 11, 31, 20, 0)), 1);
  const seen = new Set();
  for (let i = 0; i < 16; i++) seen.add(sky.shapeFor(evening + i).id);
  assert.equal(seen.size, 16, 'sixteen nights, sixteen shapes');
  assert.equal(sky.shapeFor(evening + 16).id, sky.shapeFor(evening).id);
  assert.ok(sky.shapeFor(-3));
});

test('night sky: the album keeps the first night a shape was found', () => {
  let album = sky.addToAlbum({}, 'dove', 100);
  album = sky.addToAlbum(album, 'dove', 140);
  album = sky.addToAlbum(album, 'key', 141);
  assert.deepEqual(album, { dove: 100, key: 141 });
  assert.deepEqual(sky.readAlbum({ dove: 100, unicorn: 5, key: 'soon', cup: 7 }), { dove: 100, cup: 7 });
  assert.deepEqual(sky.readAlbum(null), {});
  assert.deepEqual(sky.readAlbum('stars'), {});
});
