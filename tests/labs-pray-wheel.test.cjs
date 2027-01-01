// The "More" wheel on the Pray tab (src/experiments/pray/wheel.ts and FeatureWheel.tsx): a short list of the extra
// features, each with a few words under its name; the menu opens, lists them and opens each one's screen.
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const { load } = require('./helpers/gamesLoad.cjs');
const { makeWorld, atHour, root } = require('./helpers/labsHarness.cjs');

const source = readFileSync(path.join(root, 'src/experiments/pray/wheel.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const wheel = mod.exports;

// Every experiment's id, name and route, read out of flags.ts.
const flagsFile = readFileSync(path.join(root, 'src/experiments/flags.ts'), 'utf8');
const experiments = [...flagsFile.matchAll(/id: '([^']+)',\s*kind: '[^']+',\s*name: '((?:[^'\\]|\\.)+)',\s*blurb:\s*'(?:[^'\\]|\\.)+',\s*route: '([^']+)'/g)].map(m => ({ id: m[1], name: m[2], route: m[3] }));
// The menu is made from these, and the games' two rows.
const features = [...experiments, ...wheel.GAME_ROWS];

// The harness fixes the date in December (atHour).
const DECEMBER = 11;
const onWheel = wheel.wheelItems(features, DECEMBER);

test('pray wheel: it holds the chosen few, each once, with a few words under its name', () => {
  assert.ok(experiments.length >= 24, `read ${experiments.length} experiments out of flags.ts`);
  assert.equal(onWheel.length, wheel.WHEEL_ORDER.length);
  assert.deepEqual(wheel.WHEEL_ORDER, ['prayerBeads', 'breathPrayer', 'slowReading', 'candleWall', 'gratitudeJar', 'postcards', 'manna', 'games'], 'the six that were kept, and the games');
  assert.equal(new Set(onWheel.map(i => i.id)).size, onWheel.length, 'nothing is on the wheel twice');
  for (const item of onWheel) {
    const f = features.find(x => x.id === item.id);
    assert.ok(f, `${item.id} is on the wheel but is neither an experiment nor one of the games' rows`);
    assert.equal(item.route, f.route);
    assert.equal(item.name, f.name);
    assert.ok(item.line.length >= 8, `${item.id} has no line under its name: add it to WHEEL_LINE in wheel.ts`);
    // one line of small type in the narrowest menu (less the picture and the tick)
    assert.ok(item.line.length <= 28, `${item.id}: "${item.line}" is too long for one line`);
    assert.ok(!/[.!]$/.test(item.line), `${item.id}: "${item.line}" ends with a full stop`);
  }
  // asked for by name
  for (const id of ['postcards', 'prayerBeads']) assert.ok(onWheel.some(i => i.id === id), `${id} is not on the wheel`);
  // taken off on 19 Dec: the island to decorate is the one in the story game
  assert.ok(!onWheel.some(i => i.id === 'prayerIsland'), 'Prayer island is back on the wheel');
});

test('pray wheel: today\u2019s Manna is where the old verse game was, and one row leads to all the games', () => {
  const { GAMES } = load('src/games/list.ts');
  const manna = GAMES.find(g => g.id === 'manna');
  assert.deepEqual(wheel.GAME_ROWS, [
    { id: 'manna', name: manna.name, route: manna.route },
    { id: 'games', name: 'Games', route: '/games' },
  ], 'the same name and the same place as on the Games page');
  assert.match(readFileSync(path.join(root, 'src/app/games/index.tsx'), 'utf8'), /<GamePage title="Games"/, 'and the page the last row opens is called what the row is');
  // one door to each place, and none to the old game or to a page that is not there
  assert.equal(new Set(onWheel.map(i => i.route)).size, onWheel.length);
  assert.ok(!onWheel.some(i => i.id === 'verseMemory' || i.route === '/labs/verses'));
  for (const { route } of onWheel) assert.ok(['.tsx', '/index.tsx'].some(end => existsSync(path.join(root, 'src/app', `${route}${end}`))), `${route} is not a page`);
  // what is said of the old game in Labs is no longer that it is in this menu
  const old = flagsFile.slice(flagsFile.indexOf("id: 'verseMemory'"), flagsFile.indexOf("id: 'lanternLake'"));
  assert.doesNotMatch(old, /More on the Pray tab|Quests/);
});

test('pray wheel: the order names only what there is, each once, and gives the order of the wheel', () => {
  const known = new Set(features.map(f => f.id));
  assert.equal(new Set(wheel.WHEEL_ORDER).size, wheel.WHEEL_ORDER.length, 'no id is in WHEEL_ORDER twice');
  for (const id of wheel.WHEEL_ORDER) assert.ok(known.has(id), `${id} is in WHEEL_ORDER but there is no such feature`);
  assert.deepEqual(Object.keys(wheel.WHEEL_LINE).sort(), [...wheel.WHEEL_ORDER].sort(), 'a line for each thing on the wheel, and no others');
  for (const id of Object.keys(wheel.WHEEL_MONTHS)) assert.ok(wheel.WHEEL_ORDER.includes(id), `${id} has months but is not on the wheel`);
  assert.deepEqual(onWheel.map(i => i.id), wheel.WHEEL_ORDER);
});

test('pray wheel: the Advent calendar, the morning offering and night prayer are gone, and the wheel is the same all year', () => {
  for (const id of ['adventCalendar', 'morningOffering', 'nightPrayer']) {
    assert.ok(!features.some(f => f.id === id), `${id} is an experiment again`);
    assert.ok(!wheel.WHEEL_ORDER.includes(id) && !(id in wheel.WHEEL_LINE) && !(id in wheel.WHEEL_MONTHS), `${id} is still named in wheel.ts`);
  }
  for (const route of ['/labs/advent', '/labs/morning', '/labs/night']) {
    assert.ok(!features.some(f => f.route === route), `an experiment still leads to ${route}`);
    assert.ok(!existsSync(path.join(root, 'src/app', `${route}.tsx`)), `the screen ${route} is still there`);
  }
  for (let month = 0; month < 12; month++) assert.deepEqual(wheel.wheelItems(features, month).map(i => i.id), wheel.WHEEL_ORDER, `month ${month}`);
});

test('pray wheel: what was not chosen is left off, however it is offered', () => {
  const extra = { id: 'somethingNew', name: 'Something new', route: '/labs/new' };
  assert.deepEqual(wheel.wheelItems([extra, ...features], DECEMBER).map(i => i.id), wheel.WHEEL_ORDER);
  // switches that swap a whole page for another layout are not things to open from a menu
  for (const id of ['islandTab', 'hoursHome', 'islandHome', 'prayDrawer', 'prayShelves']) {
    assert.ok(features.some(f => f.id === id), `${id} is no longer an experiment: take it out of this test`);
    assert.ok(!onWheel.some(i => i.id === id), `${id} is on the wheel`);
  }
  // and a feature that has gone from Labs leaves the wheel without breaking it
  assert.deepEqual(wheel.wheelItems(features.filter(f => f.id !== 'postcards'), DECEMBER).map(i => i.id), wheel.WHEEL_ORDER.filter(id => id !== 'postcards'));
  assert.deepEqual(wheel.wheelItems([], DECEMBER), []);
});

test('pray wheel: every row shows when they fit, the list is never taller than its rows, and it scrolls only when it must', () => {
  for (const count of [1, 3, 7, 12]) {
    for (let room = -200; room <= 900; room += 7) {
      const { rows, height, scrolls } = wheel.wheelLayout(room, count);
      // no empty space: the list is exactly as tall as the rows it shows, and never shows more rows than there are
      assert.equal(height, rows * wheel.ROW);
      assert.ok(rows >= 1 && rows <= count, `${rows} rows for ${count} features`);
      // it only ever overflows the room when even three rows do not fit
      if (room >= 3 * wheel.ROW) assert.ok(height <= room, `${rows} rows (${height}) do not fit in ${room}`);
      // it takes the most rows it can
      if (rows < count) assert.ok(rows === 3 || (rows + 1) * wheel.ROW > room, `${room} has room for more than ${rows} rows`);
      assert.equal(scrolls, count > rows);
    }
  }
  // everything on it today shows on an ordinary phone (390 by 844 has room for ten rows), so nothing scrolls and nothing is left blank
  assert.deepEqual(wheel.wheelLayout(480, onWheel.length), { rows: onWheel.length, height: onWheel.length * wheel.ROW, scrolls: false });
  assert.deepEqual(wheel.wheelLayout(400, 7), { rows: 7, height: 7 * wheel.ROW, scrolls: false });
  assert.deepEqual(wheel.wheelLayout(250, 7), { rows: 5, height: 5 * wheel.ROW, scrolls: true });
  assert.deepEqual(wheel.wheelLayout(NaN, 7), { rows: 3, height: 3 * wheel.ROW, scrolls: true });
  assert.equal(wheel.wheelLayout(400, 0).rows, 1);
});

test('pray wheel: the menu file leaves no gap above the first row', () => {
  const file = readFileSync(path.join(root, 'src/experiments/pray/FeatureWheel.tsx'), 'utf8');
  assert.ok(!/paddingVertical/.test(file), 'the list has space above its first row again');
  assert.ok(!/styles\.band/.test(file), 'the picker band is back: it only made sense with a gap above the first row');
});

test('pray wheel: the row at the top, and where the list opens', () => {
  const n = features.length;
  assert.equal(wheel.rowAt(0, n), 0);
  assert.equal(wheel.rowAt(wheel.ROW * 2 + 5, n), 2);
  assert.equal(wheel.rowAt(wheel.ROW * 2.6, n), 3);
  assert.equal(wheel.rowAt(-80, n), 0);
  assert.equal(wheel.rowAt(1e6, n), n - 1);
  assert.equal(wheel.rowAt(NaN, n), 0);
  assert.equal(wheel.rowAt(100, 0), 0);
  // the first time, the first row is at the top, right under the heading
  assert.equal(wheel.startRow(null, 7, n), 0);
  assert.equal(wheel.startRow(null, 3, n), 0);
  // afterwards, where it was left, and never so far that empty space shows under the last row
  assert.equal(wheel.startRow(2, 3, 7), 2);
  assert.equal(wheel.startRow(0, 3, 7), 0);
  assert.equal(wheel.startRow(999, 3, 7), 4);
  assert.equal(wheel.startRow(-5, 3, 7), 0);
  assert.equal(wheel.startRow(3, 7, 7), 0, 'nothing to scroll when every row fits');
  assert.equal(wheel.startRow(NaN, 3, 7), 0);
});

const WORLDS = [
  { name: 'iPhone 14, light', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false },
  { name: 'iPhone SE, dark, reduced motion', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true },
  { name: 'Android, light', width: 412, height: 915, top: 24, bottom: 0, dark: false, reduced: false, os: 'android' },
];

for (const world of WORLDS) {
  test(`pray wheel: shut, it is only the More button; opened, it lists what is on the wheel (${world.name})`, async () => {
    const w = makeWorld({ ...world, questsDone: 1, event: false, tiny: true, storage: {} });
    await atHour(10, async () => {
      const { FeatureWheel } = w.load(path.join(root, 'src/experiments/pray/FeatureWheel.tsx'));
      const el = w.React.createElement(FeatureWheel, { top: 46, bottomSpace: 92 });
      const shut = await w.mount('More, shut', el);
      assert.equal(shut, 'More');
      const text = await w.mount('More, opened', el, { presses: 1 });
      assert.deepEqual(w.mount.did, [`press "More to try, ${onWheel.length} extra features"`]);
      assert.match(text, new RegExp(`0 of ${onWheel.length} opened`));
      for (const item of onWheel) {
        // names are written with \u2019 in flags.ts
        const name = item.name.replace(/\\u2019/g, '\u2019');
        assert.ok(text.includes(name), `${name} is not in the open menu`);
        assert.ok(text.includes(item.line), `"${item.line}" is not in the open menu`);
      }
    });
    assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  });
}

test('pray wheel: tapping a row opens that feature, shuts the menu and ticks it for next time', async () => {
  const storage = {};
  const w = makeWorld({ ...WORLDS[0], questsDone: 1, event: false, tiny: true, storage });
  await atHour(10, async () => {
    const { FeatureWheel } = w.load(path.join(root, 'src/experiments/pray/FeatureWheel.tsx'));
    const el = w.React.createElement(FeatureWheel, { top: 46, bottomSpace: 92 });
    const first = onWheel[0];
    const more = `press "More to try, ${onWheel.length} extra features"`;
    const row = `press "${first.name}. ${first.line}`;
    // The harness presses whatever has been pressed least, first on the page first, and nothing more than three
    // times. So: More, the area behind the menu (which shuts it), More, the first row (which shuts it), More, and
    // the first row again, now ticked. More has then been pressed three times and the menu stays shut.
    const text = await w.mount('More, used', el, { presses: 12 });
    assert.deepEqual(w.mount.did, [more, 'press "Close the menu"', more, `${row}"`, more, `${row}. Opened before"`]);
    assert.equal(text, 'More', 'the menu is shut after a row is tapped');
    // tapped twice, saved once
    assert.deepEqual(JSON.parse(storage['saint.labs.wheel.opened']), [first.id]);

    // opened again later: the count and the tick are read back
    const again = await w.mount('More, opened again', el, { presses: 1 });
    assert.match(again, new RegExp(`1 of ${onWheel.length} opened`));
  });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
});

test('pray wheel: whatever is saved as "opened", the menu still opens', async () => {
  for (const value of ['not json {', '{"a":1}', '[1,null,"postcards","theWell","noSuchThing"]', '42', 'null', '']) {
    const w = makeWorld({ ...WORLDS[0], questsDone: 1, event: false, tiny: true, storage: { 'saint.labs.wheel.opened': value } });
    await atHour(10, async () => {
      const { FeatureWheel } = w.load(path.join(root, 'src/experiments/pray/FeatureWheel.tsx'));
      const text = await w.mount(`More, with ${value || 'nothing'} saved`, w.React.createElement(FeatureWheel, { top: 46, bottomSpace: 92 }), { presses: 1 });
      // only something on the wheel counts as opened (the Well is a real feature, but no longer on it)
      assert.match(text, new RegExp(`${value.includes('postcards') ? 1 : 0} of ${onWheel.length} opened`));
    });
    assert.deepEqual(w.problems, [], `saved ${value}\n${w.problems.join('\n')}\n`);
  }
});

test('pray wheel: the Pray tab shows the menu, and nothing still points at the old dock', () => {
  const pray = readFileSync(path.join(root, 'src/app/(tabs)/Pray.tsx'), 'utf8');
  assert.match(pray, /<FeatureWheel top=\{46\} bottomSpace=\{TAB_BAR_SPACE\} \/>/);
  assert.ok(!/PrayDock/.test(pray));
  assert.ok(!/button under Quests/.test(flagsFile), 'a Labs switch still says it adds a button under Quests');
});
