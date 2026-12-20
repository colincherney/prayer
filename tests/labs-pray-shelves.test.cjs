// Pray shelves (src/experiments/pray/shelves.ts): which feature sits on which shelf of the Pray tab.
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const source = readFileSync(path.join(root, 'src/experiments/pray/shelves.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const s = mod.exports;

// Every experiment's id, name and route, read out of flags.ts.
const flagsFile = readFileSync(path.join(root, 'src/experiments/flags.ts'), 'utf8');
const features = [...flagsFile.matchAll(/id: '([^']+)',\s*kind: '[^']+',\s*name: '((?:[^'\\]|\\.)+)',\s*blurb:\s*'(?:[^'\\]|\\.)+',\s*route: '([^']+)'/g)].map(m => ({ id: m[1], name: m[2], route: m[3] }));
const placesFile = readFileSync(path.join(root, 'src/experiments/home/places.ts'), 'utf8');
const placeIds = new Set([...placesFile.matchAll(/\{ id: '([^']+)', r:/g)].map(m => m[1]));

test('pray shelves: every experiment is on exactly one shelf, or is named as living elsewhere', () => {
  assert.ok(features.length >= 24, `read ${features.length} experiments out of flags.ts`);
  const shelved = Object.values(s.ON_SHELF).flat();
  assert.equal(new Set(shelved).size, shelved.length, 'no feature is on two shelves');
  const known = new Set(features.map(f => f.id));
  for (const id of shelved) assert.ok(known.has(id), `${id} is on a shelf but is not an experiment`);
  for (const id of Object.keys(s.ELSEWHERE)) {
    assert.ok(known.has(id), `${id} is listed as elsewhere but is not an experiment`);
    assert.ok(!shelved.includes(id), `${id} is both on a shelf and elsewhere`);
  }
  for (const f of features) {
    assert.ok(shelved.includes(f.id) || f.id in s.ELSEWHERE, `${f.id} has no shelf: add it to ON_SHELF or ELSEWHERE in shelves.ts`);
  }
});

test('pray shelves: with nothing switched on, only the app\'s own things show', () => {
  const shelves = s.shelvesFor(features, {}, false);
  assert.deepEqual(shelves.map(x => x.id), ['hand']);
  assert.deepEqual(shelves[0].tiles.map(t => t.key), ['bible', 'journal', 'pals', 'nook']);
});

test('pray shelves: a switched-on feature appears on its own shelf, and the Labs preview shows them all', () => {
  const some = s.shelvesFor(features, { theWell: true, nightSky: true, hillBell: true }, false);
  assert.deepEqual(some.map(x => x.id), ['quiet', 'tend', 'hand']);
  assert.deepEqual(some[0].tiles.map(t => t.key), ['theWell', 'hillBell']);
  assert.equal(some[0].title, 'Quiet places');
  assert.deepEqual(some[1].tiles.map(t => t.key), ['nightSky']);
  const all = s.shelvesFor(features, {}, true);
  assert.deepEqual(all.map(x => x.id), ['today', 'quiet', 'tend', 'hand']);
  const shown = all.flatMap(x => x.tiles).filter(t => t.picture.kind === 'lab').length;
  assert.equal(shown, Object.values(s.ON_SHELF).flat().length);
  for (const shelf of all) assert.ok(shelf.tiles.length >= 4, `${shelf.id} has enough on it to slide`);
});

test('pray shelves: every tile leads to a screen that exists and has a picture to show', () => {
  for (const shelf of s.shelvesFor(features, {}, true)) {
    for (const t of shelf.tiles) {
      assert.ok(existsSync(path.join(root, 'src/app', `${t.route}.tsx`)), `${t.key} leads to ${t.route}, which has no screen`);
      assert.ok(t.name.length > 2 && t.name.length <= 24, `${t.key} has a name that fits under a picture`);
      if (t.picture.kind === 'place') assert.ok(placeIds.has(t.picture.id), `${t.key} uses the building ${t.picture.id}`);
      else assert.equal(t.picture.id, t.key);
    }
  }
  for (const m of s.MAIN) assert.ok(placeIds.has(m.id), `${m.id} has a building to show`);
  assert.deepEqual(s.MAIN.map(m => m.id), ['chapel', 'others', 'share', 'groups']);
});

test('pray shelves: Today holds what has a day in it, in the same order at every hour', () => {
  assert.deepEqual(s.ON_SHELF.today, ['slowReading', 'postcards', 'gratitudeJar', 'streakFire']);
  const on = { streakFire: true, postcards: true, morningOffering: true, nightPrayer: true, adventCalendar: true };
  // the morning offering, night prayer and the Advent calendar are gone: a switch left on from before shows nothing
  assert.deepEqual(s.shelvesFor(features, on, false)[0].tiles.map(t => t.key), ['postcards', 'streakFire']);
  for (const id of ['morningOffering', 'nightPrayer', 'adventCalendar']) {
    assert.ok(!Object.values(s.ON_SHELF).flat().includes(id) && !(id in s.ELSEWHERE), `${id} is still named in shelves.ts`);
  }
  assert.equal(s.questsLine(0), '0 of 4 today');
  assert.equal(s.questsLine(3), '3 of 4 today');
  assert.equal(s.questsLine(4), 'All four done');
  assert.equal(s.questsLine(5), 'All four done');
});

test('pray drawer: the companion and the row of four fit on every phone, shut and open', () => {
  const phones = [
    { w: 320, h: 568, top: 20, bottom: 0 },
    { w: 375, h: 667, top: 20, bottom: 0 },
    { w: 390, h: 844, top: 47, bottom: 34 },
    { w: 430, h: 932, top: 59, bottom: 34 },
  ];
  for (const phone of phones) {
    for (const preview of [false, true]) {
      const L = s.drawerLayout({ ...phone, preview });
      const tag = `${phone.w}x${phone.h}${preview ? ' in Labs' : ''}`;
      assert.ok(L.col >= 60, `${tag}: the four pictures are big enough to tap (${Math.round(L.col)})`);
      assert.ok(Math.abs(4 * L.col + 3 * L.gap + 2 * L.side - phone.w) < 0.01, `${tag}: the row of four fills the width`);
      assert.ok(L.travel > 150, `${tag}: the drawer has somewhere to go (${Math.round(L.travel)})`);
      assert.ok(L.pet >= 110 && L.pet <= 250, `${tag}: the companion is a sensible size (${L.pet})`);
      const needs = L.beside ? Math.max(L.pet * 1.08, 92) : L.pet * 1.08 + 92;
      assert.ok(needs <= L.zoneH + 0.5, `${tag}: the companion and its level fit above the drawer (${Math.round(needs)} in ${Math.round(L.zoneH)})`);
      if (L.beside) assert.ok(phone.w - 2 * L.side - L.pet - 14 >= 120, `${tag}: the name and level have room beside the companion`);
      assert.equal(L.beside, phone.h < 600, `${tag}: only a short phone puts the level beside the companion`);
      // shut: the drawer's top edge is exactly where the companion's room ends
      assert.ok(Math.abs(L.sheetTop + L.travel - (L.zoneTop + L.zoneH)) < 0.01, `${tag}: shut, the drawer starts where the companion's room ends`);
      // open: the title is still showing above it
      assert.ok(L.sheetTop >= phone.top + 46, `${tag}: open, the title still shows`);
      assert.ok(L.sheetTop + L.sheetH === phone.h, `${tag}: the drawer reaches the bottom of the screen`);
    }
  }
});
