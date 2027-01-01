// Every Labs screen is drawn, for real, on three phones and in three situations, and nothing may go wrong:
// no screen may throw, put text straight inside a View, or produce a size or an SVG number that is NaN, undefined
// or negative. How the drawing is done: tests/helpers/labsHarness.cjs. It is each screen's first frame only
// (effects do not run), so it does not replace opening the screen on a phone.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { makeWorld, atHour, root } = require('./helpers/labsHarness.cjs');

const labsDir = path.join(root, 'src/app/labs');
const screens = fs.readdirSync(labsDir).filter(f => f.endsWith('.tsx')).sort();

/** Phones and situations. Between them: small and large, light and dark, motion on and off, morning, noon and night. */
const WORLDS = [
  // data: what the servers answer. 'empty' is a first day, 'full' is someone who has prayed for a while,
  // 'offline' is every request failing.
  { name: 'iPhone 14, light, morning, nothing switched on, first day', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, hour: 8, flags: 'none', data: 'empty' },
  { name: 'iPhone SE, dark, reduced motion, night, everything on, all quests done, event live, months of use', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true, questsDone: 4, event: true, hour: 22, flags: 'all', data: 'full' },
  { name: 'iPhone 15 Pro Max, light, midday, everything on, no quests done, event live, months of use', width: 430, height: 932, top: 59, bottom: 34, dark: false, reduced: false, questsDone: 0, event: true, hour: 13, flags: 'all', data: 'full' },
  { name: 'iPhone 14, dark, evening, everything on, no connection', width: 390, height: 844, top: 47, bottom: 34, dark: true, reduced: false, questsDone: 2, event: true, hour: 19, flags: 'all', data: 'offline' },
];

/** Draw every screen in one world and return what went wrong. */
function drawAll(world) {
  const w = makeWorld({ ...world });
  return atHour(world.hour, () => {
    const flags = w.load(path.join(root, 'src/experiments/flags.ts'));
    if (world.flags === 'all') {
      // setAllFlags leaves only the newest layout of each page on; switch the others on in turn below.
      flags.setAllFlags(true);
    }
    for (const f of screens) {
      const mod = w.load(path.join(labsDir, f));
      assert.equal(typeof mod.default, 'function', `${f} has a default export that is a component`);
      w.render(`labs/${f}`, w.React.createElement(mod.default));
    }
    // The pages that replace a tab are also drawn the way the tab shows them (not the Labs preview).
    const { IslandHome } = w.load(path.join(root, 'src/experiments/home/IslandHome.tsx'));
    const { PrayShelves } = w.load(path.join(root, 'src/experiments/pray/PrayShelves.tsx'));
    const { PrayDrawer } = w.load(path.join(root, 'src/experiments/pray/PrayDrawer.tsx'));
    const { FeatureWheel } = w.load(path.join(root, 'src/experiments/pray/FeatureWheel.tsx'));
    const { EventChip } = w.load(path.join(root, 'src/experiments/EventChip.tsx'));
    w.render('Home tab: IslandHome', w.React.createElement(IslandHome));
    const { HoursHome } = w.load(path.join(root, 'src/experiments/home/HoursHome.tsx'));
    w.render('Home tab: HoursHome', w.React.createElement(HoursHome));
    w.render('Pray tab: PrayShelves', w.React.createElement(PrayShelves));
    w.render('Pray tab: PrayDrawer', w.React.createElement(PrayDrawer));
    w.render('Pray tab: FeatureWheel', w.React.createElement(FeatureWheel, { top: 46, bottomSpace: 92 }));
    w.render('EventChip', w.React.createElement(EventChip));
    // every experiment's Labs picture
    const { LabPicture } = w.load(path.join(root, 'src/experiments/labPictures.tsx'));
    for (const x of flags.EXPERIMENTS) w.render(`Labs picture: ${x.id}`, w.React.createElement(LabPicture, { id: x.id, size: 96 }));
    return w.problems;
  });
}

for (const world of WORLDS) {
  test(`labs render, first frame: ${world.name}`, () => {
    const problems = drawAll(world);
    assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);
  });
}

/**
 * Open every screen and let it run: effects, what it loads from the phone, and its timers (fired twice).
 * A screen that never stops re-drawing itself fails here, as does one that throws once its data arrives.
 */
async function openAll(world, presses = 0) {
  const w = makeWorld({ ...world, tiny: true, storage: { ...(world.storage || {}) } });
  const texts = {};
  const did = {};
  await atHour(world.hour, async () => {
    const flags = w.load(path.join(root, 'src/experiments/flags.ts'));
    if (world.flags === 'all') flags.setAllFlags(true);
    for (const f of screens) {
      const mod = w.load(path.join(labsDir, f));
      texts[f] = await w.mount(`labs/${f}`, w.React.createElement(mod.default), { presses });
      did[f] = w.mount.did.length;
    }
    const { IslandHome } = w.load(path.join(root, 'src/experiments/home/IslandHome.tsx'));
    const { PrayShelves } = w.load(path.join(root, 'src/experiments/pray/PrayShelves.tsx'));
    const { PrayDrawer } = w.load(path.join(root, 'src/experiments/pray/PrayDrawer.tsx'));
    const { FeatureWheel } = w.load(path.join(root, 'src/experiments/pray/FeatureWheel.tsx'));
    texts.IslandHome = await w.mount('Home tab: IslandHome', w.React.createElement(IslandHome), { presses });
    const { HoursHome } = w.load(path.join(root, 'src/experiments/home/HoursHome.tsx'));
    texts.HoursHome = await w.mount('Home tab: HoursHome', w.React.createElement(HoursHome), { presses });
    texts.PrayShelves = await w.mount('Pray tab: PrayShelves', w.React.createElement(PrayShelves), { presses });
    texts.PrayDrawer = await w.mount('Pray tab: PrayDrawer', w.React.createElement(PrayDrawer), { presses });
    texts.FeatureWheel = await w.mount('Pray tab: FeatureWheel', w.React.createElement(FeatureWheel, { top: 46, bottomSpace: 92 }), { presses });
  });
  return { problems: w.problems, texts, did };
}

for (const world of WORLDS) {
  test(`labs render, opened and left running: ${world.name}`, async () => {
    const { problems, texts } = await openAll(world);
    assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);
    // (there is not a word to be read in the room, only things: tests/nook-room.test.cjs looks after it)
    for (const f of screens) if (f !== 'room.tsx') assert.ok(texts[f].length > 20, `${f} shows something once it has loaded (got "${texts[f]}")`);
  });
}

/**
 * Use every screen: type into every text box and press everything that can be pressed, once each, following
 * whatever opens (a sheet, the next step of a prayer). Nothing a tap leads to may throw or loop.
 */
for (const world of WORLDS) {
  test(`labs render, every button pressed: ${world.name}`, async () => {
    const { problems, did } = await openAll(world, 150);
    assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);
    const total = Object.values(did).reduce((a, b) => a + b, 0);
    assert.ok(total > 900, `only ${total} presses were made across the Labs screens: the test is not reaching the buttons`);
    for (const f of screens) if (f !== 'room.tsx') assert.ok(did[f] >= 1, `${f} has nothing that can be pressed`);
  });
}

/**
 * The tabs stay open underneath while you are in Labs. So every switch on the Labs list is flipped (and "All on",
 * "All off") while the new Home page, both new Pray pages and the More menu are on screen with it: a page that
 * calls a different number of hooks when its flag changes would break here.
 */
test('labs render: the island home on Android (one scroll view inside another), close up and whole, every button pressed', async () => {
  for (const world of [WORLDS[1], WORLDS[2]]) {
    for (const left of [null, 'whole', 'close', 'sideways']) {
      const w = makeWorld({ ...world, os: 'android', tiny: true, storage: left ? { 'saint.labs.island.view': left } : {} });
      await atHour(world.hour, async () => {
        const flags = w.load(path.join(root, 'src/experiments/flags.ts'));
        flags.setAllFlags(true);
        const { IslandHome } = w.load(path.join(root, 'src/experiments/home/IslandHome.tsx'));
        const text = await w.mount(`Android island, left ${left}`, w.React.createElement(IslandHome), { presses: 60 });
        assert.match(text, /Pray right now/);
        assert.ok(w.mount.did.some(d => /See the whole island|Look closer/.test(d)), `the view button was pressed (${world.width} wide, left ${left}): ${w.mount.did.slice(0, 6).join(' | ')}`);
      });
      assert.deepEqual(w.problems, [], `${world.name}, left ${left}`);
    }
  }
});

test('labs render: flipping every Labs switch while the tab pages are open underneath', async () => {
  for (const world of [WORLDS[1], WORLDS[2]]) {
    const w = makeWorld({ ...world, tiny: true, storage: {} });
    await atHour(world.hour, async () => {
      const h = w.React.createElement;
      const Labs = w.load(path.join(labsDir, 'index.tsx')).default;
      const { IslandHome } = w.load(path.join(root, 'src/experiments/home/IslandHome.tsx'));
      const { PrayShelves } = w.load(path.join(root, 'src/experiments/pray/PrayShelves.tsx'));
      const { PrayDrawer } = w.load(path.join(root, 'src/experiments/pray/PrayDrawer.tsx'));
      const { FeatureWheel } = w.load(path.join(root, 'src/experiments/pray/FeatureWheel.tsx'));
      const { EventChip } = w.load(path.join(root, 'src/experiments/EventChip.tsx'));
      const { HoursHome } = w.load(path.join(root, 'src/experiments/home/HoursHome.tsx'));
      const all = h(w.React.Fragment, null, h(Labs, { key: 'labs' }), h(IslandHome, { key: 'home' }), h(HoursHome, { key: 'hours' }), h(PrayShelves, { key: 'shelves' }), h(PrayDrawer, { key: 'drawer' }), h(FeatureWheel, { key: 'wheel', top: 46, bottomSpace: 92 }), h(EventChip, { key: 'chip' }));
      await w.mount('Labs list with the tab pages open', all, { presses: 400 });
      const switches = w.mount.did.filter(d => /switch |All on|All off/.test(d)).length;
      assert.ok(switches > 50, `only ${switches} switches were flipped`);
    });
    assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  }
});

/**
 * The app's own hooks (pet, quests, keepsakes, theme, events, sign-in) are allowed to hand back a brand-new object
 * every time they are called. A screen whose effect leans on getting the same one back, and sets state, re-draws
 * for ever: "Maximum update depth exceeded" on a phone. Here every hook does its worst and every screen is used.
 */
for (const data of ['full', 'empty', 'offline']) {
  test(`labs render, hooks that hand back new objects every time (${data} data): no screen re-draws for ever`, async () => {
    const { problems } = await openAll({ ...WORLDS[2], unstable: true, data }, 150);
    assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);
  });
}

/**
 * What a phone may have saved under a screen's key is not always what today's code writes: an earlier build of the
 * same experiment saved a different shape, or the write was cut short. A screen has to open anyway.
 */
const LEFTOVERS = [
  { name: 'text that is not JSON', value: 'not json {' },
  { name: 'an object of the wrong shape', value: '{"unexpected":true,"days":"yes","today":7,"list":{"a":1}}' },
  { name: 'a list of the wrong things', value: '[1,"x",null,{"id":null},[2]]' },
  { name: 'a bare number', value: '42' },
  { name: 'the word null', value: 'null' },
  { name: 'an empty string', value: '' },
];
for (const left of LEFTOVERS) {
  test(`labs render, opened with ${left.name} saved under every key`, async () => {
    // the flags are the one key that must stay readable, or nothing would be switched on
    const saved = k => (k === 'saint.labs.flags' ? null : left.value);
    const { problems, texts } = await openAll({ ...WORLDS[0], flags: 'all', event: true, saved });
    assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);
    for (const f of screens) if (f !== 'room.tsx') assert.ok(texts[f].length > 20, `${f} still shows something (got "${texts[f]}")`);
  });
}

test('labs render: the small React notices a screen that never stops re-drawing, and one that breaks after loading', async () => {
  const w = makeWorld({ width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 0, event: false, tiny: true, storage: { list: '{"not":"a list"}' } });
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'labs-open-'));
  const file = path.join(dir, 'Loops.tsx');
  fs.writeFileSync(
    file,
    [
      "import AsyncStorage from '@react-native-async-storage/async-storage';",
      "import React, { useEffect, useState } from 'react';",
      "import { Text, View } from 'react-native';",
      '// sets state in an effect with no dependency list: draws for ever',
      'export function Loops() { const [n, setN] = useState(0); useEffect(() => { setN(n + 1); }); return <Text>{n}</Text>; }',
      '// an effect that depends on a list rebuilt on every draw, and sets state: the same thing by another road',
      'export function LoopsByDeps() { const [n, setN] = useState(0); const list = [n]; useEffect(() => { setN(x => x + 1); }, [list]); return <Text>{n}</Text>; }',
      '// fine at first, then what it loads is not what it expects',
      "export function BreaksOnData() { const [rows, setRows] = useState<string[]>([]); useEffect(() => { AsyncStorage.getItem('list').then(v => setRows(JSON.parse(v as string))); }, []); return <View>{rows.map(r => <Text key={r}>{r}</Text>)}</View>; }",
      '// a timer that breaks when it fires',
      'export function BreaksLater() { const [on, setOn] = useState(false); useEffect(() => { const t = setTimeout(() => setOn(true), 300); return () => clearTimeout(t); }, []); return <View>{on ? (undefined as unknown as string[]).map(x => x) : null}</View>; }',
      '// hooks that change order',
      'export function ShiftyHooks() { const [n, setN] = useState(0); if (n === 0) useEffect(() => { setN(1); }, []); return <Text>{n}</Text>; }',
      '// settles after a few draws: this is allowed',
      'export function Settles() { const [n, setN] = useState(0); useEffect(() => { if (n < 3) setN(n + 1); }, [n]); return <Text>settled at {n}</Text>; }',
    ].join('\n'),
  );
  const mod = w.load(file);
  const h = w.React.createElement;
  await w.mount('Loops', h(mod.Loops));
  await w.mount('LoopsByDeps', h(mod.LoopsByDeps));
  await w.mount('BreaksOnData', h(mod.BreaksOnData));
  await w.mount('BreaksLater', h(mod.BreaksLater));
  await w.mount('ShiftyHooks', h(mod.ShiftyHooks));
  const text = await w.mount('Settles', h(mod.Settles));
  fs.rmSync(dir, { recursive: true, force: true });
  const p = w.problems.join('\n');
  assert.match(p, /Loops: threw Error: the screen never stopped re-drawing itself/);
  assert.match(p, /LoopsByDeps: threw Error: the screen never stopped re-drawing itself/);
  assert.match(p, /BreaksOnData: threw TypeError: rows\.map is not a function/);
  assert.match(p, /BreaksLater: threw TypeError/);
  assert.match(p, /ShiftyHooks: threw Error: ShiftyHooks called fewer hooks/);
  assert.ok(!/Settles:/.test(p), p);
  assert.equal(text, 'settled at 3');
});

test('labs render: there is a screen to draw for every experiment', () => {
  const flagsFile = fs.readFileSync(path.join(root, 'src/experiments/flags.ts'), 'utf8');
  const routes = [...flagsFile.matchAll(/route: '\/labs\/([^']+)'/g)].map(m => `${m[1]}.tsx`);
  assert.ok(routes.length >= 25, `read ${routes.length} routes out of flags.ts`);
  for (const r of routes) assert.ok(screens.includes(r), `${r} is drawn by this test`);
});

test('labs render: the check itself notices a broken screen', () => {
  const w = makeWorld({ width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 0, event: false });
  const h = w.React.createElement;
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'labs-render-'));
  const file = path.join(dir, 'Broken.tsx');
  fs.writeFileSync(
    file,
    [
      "import React from 'react';",
      "import { Text, View } from 'react-native';",
      "import Svg, { Circle, Path } from 'react-native-svg';",
      'export function BareText({ count }: { count: number }) { return <View>{count && <Text>some</Text>}</View>; }',
      'export function BadSize({ w }: { w: number }) { return <View style={{ width: w / 0 - w / 0, height: -4 }} />; }',
      "export function BadSvg({ r }: { r?: number }) { return <Svg width={10} height={10}><Circle r={Number(r)} /><Path d={`M0 ${r} L4 4`} /></Svg>; }",
      'export function Throws({ list }: { list?: number[] }) { return <View>{(list as number[]).map(n => <Text key={n}>{n}</Text>)}</View>; }',
      'export function Fine() { return <View style={{ width: 10 }}><Text>ok {3}</Text></View>; }',
    ].join('\n'),
  );
  // load() only takes files inside the repo's Labs folders for real, so compile this one by its path directly
  const mod = w.load(file);
  w.render('BareText', h(mod.BareText, { count: 0 }));
  w.render('BadSize', h(mod.BadSize, { w: 10 }));
  w.render('BadSvg', h(mod.BadSvg, {}));
  w.render('Throws', h(mod.Throws, {}));
  w.render('Fine', h(mod.Fine, {}));
  fs.rmSync(dir, { recursive: true, force: true });
  const p = w.problems.join('\n');
  assert.match(p, /BareText: <View> has text straight inside it: "0"/);
  assert.match(p, /BadSize: <View> style width is NaN/);
  assert.match(p, /BadSize: <View> style height is negative/);
  assert.match(p, /BadSvg: <Circle> r is NaN/);
  assert.match(p, /BadSvg: <Path> d contains undefined/);
  assert.match(p, /Throws: threw TypeError/);
  assert.ok(!/Fine:/.test(p), p);
});
