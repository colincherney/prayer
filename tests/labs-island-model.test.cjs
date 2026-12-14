// Prayer island experiment (src/experiments/island/model.ts): tiles, placing, the companion's wander, saved islands.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/island/model.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const m = mod.exports;
const all = () => true;
const empty = (pet = { r: 2, c: 2 }) => ({ scene: 'night', tiles: {}, trinkets: {}, sky: [], pet });

test('island: a tap finds the tile it lands on, at every size', () => {
  for (const n of [5, 6, 7]) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const { x, y } = m.pos(n, r, c);
        assert.deepEqual(m.tileAt(n, x, y), { r, c });
        assert.deepEqual(m.tileAt(n, x + 11, y + 5), { r, c }, 'a point well inside the diamond');
        assert.deepEqual(m.tileAt(n, x - 20, y - 1), { r, c }, 'near the left corner');
      }
    }
    const top = m.pos(n, 0, 0);
    assert.equal(m.tileAt(n, top.x, top.y - 14), null, 'above the back corner is sky');
    assert.equal(m.tileAt(n, 4, 4), null);
  }
});

test('island: it grows at companion level 5 and 10', () => {
  assert.equal(m.sizeForLevel(1), 5);
  assert.equal(m.sizeForLevel(4), 5);
  assert.equal(m.sizeForLevel(5), 6);
  assert.equal(m.sizeForLevel(9), 6);
  assert.equal(m.sizeForLevel(10), 7);
  assert.equal(m.sizeForLevel(80), 7);
  assert.deepEqual(m.nextGrowth(1), { size: 6, level: 5 });
  assert.deepEqual(m.nextGrowth(5), { size: 7, level: 10 });
  assert.equal(m.nextGrowth(10), null);
});

test('island: placing, replacing and taking away', () => {
  let out = m.applyTool(empty(), 5, 'candles', 1, 1);
  assert.equal(out.result, 'placed');
  assert.equal(out.island.tiles['1,1'], 'candles');
  // a keepsake takes the tile, and stands in one place only
  out = m.applyTool(out.island, 5, m.trinketTool('doveMusicBox'), 1, 1);
  assert.equal(out.island.tiles['1,1'], undefined);
  assert.equal(out.island.trinkets['1,1'], 'doveMusicBox');
  out = m.applyTool(out.island, 5, m.trinketTool('doveMusicBox'), 3, 3);
  assert.deepEqual(out.island.trinkets, { '3,3': 'doveMusicBox' });
  // a piece replaces a keepsake
  out = m.applyTool(out.island, 5, 'bench', 3, 3);
  assert.deepEqual(out.island.trinkets, {});
  assert.equal(out.island.tiles['3,3'], 'bench');
  out = m.applyTool(out.island, 5, 'erase', 3, 3);
  assert.equal(out.result, 'removed');
  assert.deepEqual(out.island.tiles, {});
  assert.equal(m.applyTool(out.island, 5, 'erase', 3, 3).result, 'empty');
  assert.equal(m.applyTool(out.island, 5, 'nonsense', 0, 0).result, 'empty');
});

test('island: the companion steps aside for a standing piece, and stays put for a rug', () => {
  const rug = m.applyTool(empty(), 5, 'bluerug', 2, 2);
  assert.deepEqual(rug.island.pet, { r: 2, c: 2 });
  const tree = m.applyTool(empty(), 5, 'treeR', 2, 2);
  assert.equal(tree.result, 'placed');
  assert.notDeepEqual(tree.island.pet, { r: 2, c: 2 });
  assert.equal(m.blocked(tree.island, tree.island.pet.r, tree.island.pet.c), false);
  // boxed into a corner, it has nowhere to go
  const boxed = { ...empty({ r: 0, c: 0 }), tiles: { '0,1': 'pillar', '1,0': 'hay' } };
  const refused = m.applyTool(boxed, 5, 'candles', 0, 0);
  assert.equal(refused.result, 'petInTheWay');
  assert.equal(refused.island, boxed);
  assert.equal(m.stepPet(boxed, 5, 0.5), null);
});

test('island: the companion only ever walks onto free tiles', () => {
  let island = { ...empty({ r: 0, c: 0 }), tiles: { '0,1': 'pillar', '2,2': 'bluerug', '1,1': 'cross' }, trinkets: { '2,0': 'bell' } };
  for (let i = 0; i < 400; i++) {
    const step = m.stepPet(island, 5, (i * 0.618) % 1);
    assert.ok(step);
    const { r, c } = step.pet;
    assert.ok(r >= 0 && c >= 0 && r < 5 && c < 5);
    assert.equal(m.blocked(island, r, c), false);
    assert.equal(Math.abs(r - island.pet.r) + Math.abs(c - island.pet.c), 1);
    assert.equal(step.left, m.pos(5, r, c).x < m.pos(5, island.pet.r, island.pet.c).x);
    island = { ...island, pet: step.pet };
  }
  // a companion left outside a smaller island, or under a piece, is put back on a free tile
  const moved = m.settlePet({ ...island, pet: { r: 6, c: 6 } }, 5);
  assert.deepEqual(moved.pet, { r: 4, c: 4 });
  assert.equal(m.blocked(moved, moved.pet.r, moved.pet.c), false);
});

test('island: standing things come back to front, without what the person no longer has', () => {
  const island = { ...empty(), tiles: { '4,4': 'lantern', '0,0': 'treeR', '2,1': 'flagstones', '1,3': 'cross', '6,6': 'bench' }, trinkets: { '0,2': 'bell' } };
  const list = m.standing(island, 5, id => id !== 'cross', all);
  assert.deepEqual(list.map(s => s.key), ['0,0', '0,2', '4,4']);
  assert.deepEqual(m.standing(island, 7, all, () => false).map(s => s.key), ['0,0', '1,3', '4,4', '6,6']);
  assert.deepEqual(m.flats(island, 5, all).map(f => f.item), ['flagstones']);
});

test('island: a new island uses only what the person has, and a saved one is read with care', () => {
  const free = id => ['candles', 'lantern', 'cross', 'chapel', 'lily', 'treeR', 'bluerug', 'lights'].includes(id);
  const start = m.startIsland(free, () => false, 'somewhere else');
  assert.equal(start.scene, 'night');
  assert.deepEqual(Object.values(start.tiles).sort(), ['bluerug', 'candles', 'chapel', 'cross', 'lantern', 'lily', 'treeR']);
  assert.deepEqual(start.trinkets, {});
  assert.deepEqual(start.sky, ['lights']);
  assert.equal(m.readIsland(null), null);
  assert.equal(m.readIsland('island'), null);
  const read = m.readIsland({ scene: 'moon', tiles: { '1,1': 'candles', '9,9': 'bench', x: 'bench', '2,2': 'lights', '3,3': 'made up', '4,4': 'bench' }, trinkets: { '4,4': 'bell' }, sky: ['lights', 'lights', 'bench', 7], pet: { r: 2.5, c: 1 } });
  assert.deepEqual(read, { scene: 'night', tiles: { '1,1': 'candles' }, trinkets: { '4,4': 'bell' }, sky: ['lights'], pet: { r: 2, c: 2 } });
  assert.deepEqual(m.readIsland(JSON.parse(JSON.stringify(start))), start);
});
