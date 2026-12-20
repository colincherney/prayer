// Island tab (src/experiments/world/map.ts): the long island that takes the Story tab's place.
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const load = rel => {
  const compiled = ts.transpileModule(readFileSync(path.join(root, rel), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', compiled)(mod, mod.exports);
  return mod.exports;
};
const m = load('src/experiments/world/map.ts');
const flagsFile = readFileSync(path.join(root, 'src/experiments/flags.ts'), 'utf8');
const experiments = [...flagsFile.matchAll(/id: '(\w+)',\s*kind: '(\w+)'/g)].map(x => ({ id: x[1], kind: x[2] }));
const key = t => `${t.r},${t.c}`;
const apart = (a, b) => Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c));

test('island tab: the land is one piece, whole tiles only, and longer than it is wide', () => {
  assert.ok(m.LAND.length >= 180, `${m.LAND.length} tiles`);
  assert.equal(new Set(m.LAND.map(key)).size, m.LAND.length);
  for (const t of m.LAND) assert.ok(Number.isInteger(t.r) && Number.isInteger(t.c), `tile ${key(t)} is a whole tile`);
  // every tile can be walked to from the back tip, stepping to a neighbour each time
  const seen = new Set([key(m.LAND[0])]);
  const queue = [m.LAND[0]];
  while (queue.length) {
    const t = queue.pop();
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { r: t.r + dr, c: t.c + dc };
      if (m.isLand(n.r, n.c) && !seen.has(key(n))) { seen.add(key(n)); queue.push(n); }
    }
  }
  assert.equal(seen.size, m.LAND.length, 'no part of the island is cut off from the rest');
  const xs = m.LAND.map(t => m.tileXY(t.r, t.c).x);
  const ys = m.LAND.map(t => m.tileXY(t.r, t.c).y);
  assert.ok(Math.max(...ys) - Math.min(...ys) > 1.8 * (Math.max(...xs) - Math.min(...xs)), 'it runs down the screen');
  assert.ok(Math.min(...xs) - m.TILE_W / 2 >= 0 && Math.max(...xs) + m.TILE_W / 2 <= m.VIEW_W, 'the land is inside the box across');
  assert.equal(Math.max(...m.LAND.map(m.rowOf)), m.LAST_ROW);
});

test('island tab: every Labs feature is a place on the island, or is listed with the reason it is not', () => {
  const placed = new Set(m.PLACES.map(p => p.flag).filter(Boolean));
  for (const x of experiments) {
    assert.ok(placed.has(x.id) || m.ELSEWHERE[x.id], `${x.id} is nowhere on the island and not listed as elsewhere`);
    assert.ok(!(placed.has(x.id) && m.ELSEWHERE[x.id]), `${x.id} is both placed and listed as elsewhere`);
  }
  for (const id of Object.keys(m.ELSEWHERE)) assert.ok(experiments.some(x => x.id === id), `${id} is listed as elsewhere but is not an experiment`);
  for (const f of placed) assert.ok(experiments.some(x => x.id === f), `a place names the flag ${f}, which is not an experiment`);
  // the parts of the app that were already there are all here too
  for (const id of ['chapel', 'others', 'share', 'groups', 'quests', 'bible', 'journal', 'pals', 'nook', 'keepsakes']) assert.ok(m.PLACE[id] && !m.PLACE[id].flag, `${id} is on the island as part of the app`);
  assert.ok(m.PLACES.length >= 26, `${m.PLACES.length} places`);
  // the Advent tree and the camp (morning offering, night prayer) went with their screens
  for (const id of ['advent', 'camp']) assert.equal(m.PLACE[id], undefined, `${id} is still a place`);
  for (const id of ['adventCalendar', 'morningOffering', 'nightPrayer']) assert.ok(!placed.has(id) && !(id in m.ELSEWHERE), `${id} is still named on the island`);
});

test('island tab: every place leads to a screen that exists, has a name and one short line', () => {
  assert.equal(new Set(m.PLACES.map(p => p.id)).size, m.PLACES.length);
  for (const p of m.PLACES) {
    const file = p.route === m.STORY_ROUTE ? 'src/app/(tabs)/story.tsx' : `src/app${p.route}.tsx`;
    assert.ok(existsSync(path.join(root, file)), `${p.id} leads to ${p.route}, which has no screen`);
    assert.ok(p.name.length > 2 && p.line.length > 10 && p.line.length <= 56, `${p.id}: "${p.line}" is one short line`);
    assert.equal(p.route.startsWith('/labs/'), !!p.flag, `${p.id}: a Labs screen names its experiment, and only a Labs screen does`);
    assert.equal(m.PLACE[p.id], p);
    assert.ok(Number.isInteger(p.r) && Number.isInteger(p.c), `${p.id} stands on a whole tile`);
  }
  assert.equal(m.PLACE.ship.route, '/story');
});

test('island tab: nothing is cramped: every place has clear tiles round it, and more room than on the island home', () => {
  const onLand = m.PLACES.filter(p => m.isLand(p.r, p.c));
  assert.deepEqual(m.PLACES.filter(p => !m.isLand(p.r, p.c)).map(p => p.id).sort(), ['islet', 'ship'], 'only the islet and the ship are off the land');
  for (const p of m.PLACES) for (const q of m.PLACES) if (p !== q) assert.ok(apart(p, q) >= 2, `${p.id} and ${q.id} are next to each other`);
  // the island home has 49 tiles for 16 places; here there are at least twice as many tiles for each
  assert.ok(m.LAND.length / onLand.length >= 2 * (49 / 16), `${(m.LAND.length / onLand.length).toFixed(1)} tiles a place`);
  // and on the screen no two buildings stand closer than a tile and a half
  for (const p of m.PLACES) for (const q of m.PLACES) {
    if (p === q) continue;
    const a = m.tileXY(p.r, p.c);
    const b = m.tileXY(q.r, q.c);
    assert.ok(Math.hypot(a.x - b.x, (a.y - b.y) * 2) >= m.TILE_W * 1.5, `${p.id} and ${q.id} are ${Math.hypot(a.x - b.x, (a.y - b.y) * 2).toFixed(0)} apart on the screen`);
  }
});

test('island tab: each place keeps most of its own tap area, and is inside the box', () => {
  for (const p of m.PLACES) {
    const b = m.hitBox(p);
    assert.ok(b.top >= 0 && b.left >= 0 && b.left + b.width <= m.VIEW_W && b.top + b.height <= m.VIEW_H, `${p.id} is inside the box`);
    assert.ok(b.width >= 44 && b.height >= 36, `${p.id} is big enough to tap`);
    let covered = 0;
    for (const q of m.PLACES) {
      if (q === p || m.depthOf(q.r, q.c) <= m.depthOf(p.r, p.c)) continue;
      const o = m.hitBox(q);
      const w = Math.min(b.left + b.width, o.left + o.width) - Math.max(b.left, o.left);
      const t = Math.min(b.top + b.height, o.top + o.height) - Math.max(b.top, o.top);
      if (w > 0 && t > 0) covered += w * t;
    }
    assert.ok(covered <= b.width * b.height * 0.25, `${p.id} has ${Math.round((covered / (b.width * b.height)) * 100)}% of its tap area covered`);
  }
});

test('island tab: the path runs from the chapel to the jetty on free tiles, and scenery keeps off it', () => {
  const plots = new Set(m.PLACES.map(key));
  const stones = new Set(m.PATH.map(key));
  assert.equal(stones.size, m.PATH.length);
  for (const t of m.PATH) assert.ok(m.isLand(t.r, t.c) && !plots.has(key(t)), `stone ${key(t)} is on free land`);
  for (let i = 1; i < m.PATH.length; i++) {
    assert.ok(m.rowOf(m.PATH[i]) > m.rowOf(m.PATH[i - 1]), 'the path only goes down the island');
    assert.ok(apart(m.PATH[i], m.PATH[i - 1]) <= 2, `stones ${i - 1} and ${i} are a step apart`);
  }
  assert.ok(m.rowOf(m.PATH[0]) <= 4 && m.rowOf(m.PATH.at(-1)) === m.LAST_ROW);
  assert.equal(new Set(m.SCENERY.map(key)).size, m.SCENERY.length);
  for (const s of m.SCENERY) {
    assert.ok(m.isLand(s.r, s.c), `scenery ${s.piece} at ${key(s)} is on the island`);
    assert.ok(!plots.has(key(s)) && !stones.has(key(s)), `scenery ${s.piece} at ${key(s)} is not on a plot or the path`);
  }
  // the stone nearest a place is in the same part of the island
  for (const p of m.PLACES) {
    const stone = m.PATH[m.nearestStone(p)];
    assert.ok(Math.abs(m.rowOf(stone) - Math.min(m.rowOf(p), m.LAST_ROW)) <= 3, `${p.id}: its nearest stone is ${Math.abs(m.rowOf(stone) - m.rowOf(p))} rows away`);
  }
});

test('island tab: four districts cover the island top to bottom, and every one has places', () => {
  assert.deepEqual(m.DISTRICTS.map(d => d.id), ['hill', 'village', 'garden', 'shore']);
  for (let s = -5; s <= 70; s++) assert.ok(m.districtAt(s), `row ${s} is in a district`);
  for (const d of m.DISTRICTS) {
    const n = m.PLACES.filter(p => m.districtAt(m.rowOf(p)).id === d.id).length;
    assert.ok(n >= 4 && n <= 9, `${d.name} has ${n} places`);
  }
  assert.equal(m.districtAt(m.rowOf(m.PLACE.chapel)).id, 'hill');
  assert.equal(m.districtAt(m.rowOf(m.PLACE.ship)).id, 'shore');
});

const cut = (a, b) => {
  const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
  const h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
  return w > 0.5 && h > 0.5 ? w * h : 0;
};
/** The room a building or a piece of scenery really takes: narrower than a tile, from its top down to its foot. */
const bodyOf = p => {
  const { x, y } = m.tileXY(p.r, p.c);
  const half = p.half ?? 21;
  return { left: x - half, top: y - p.tall, width: half * 2, height: p.tall + 5 };
};
const pieceBox = sc => {
  const { x, y } = m.tileXY(sc.r, sc.c);
  const size = m.PIECE_SIZE[sc.piece];
  return { left: x - size.w / 2, top: y - size.h, width: size.w, height: size.h + 4 };
};

test('island tab: every place has its name under it, and nothing stands on a name', () => {
  for (const sc of m.SCENERY) assert.ok(m.PIECE_SIZE[sc.piece], `scenery ${sc.piece} has a size`);
  for (const p of m.PLACES) {
    const n = m.nameBox(p);
    assert.ok(n.left >= 0 && n.left + n.width <= m.VIEW_W, `the name of ${p.id} is inside the box across (${n.left.toFixed(0)}..${(n.left + n.width).toFixed(0)})`);
    assert.ok(n.top + n.height <= m.VIEW_H);
    for (const q of m.PLACES) {
      if (q === p) continue;
      assert.equal(cut(n, m.nameBox(q)), 0, `the names of ${p.id} and ${q.id} overlap`);
      assert.equal(cut(n, bodyOf(q)), 0, `${q.id} stands on the name of ${p.id}`);
    }
    for (const sc of m.SCENERY) assert.equal(cut(n, pieceBox(sc)), 0, `the ${sc.piece} at row ${m.rowOf(sc)} stands on the name of ${p.id}`);
  }
});

test('island tab: no tree, lamp or bench stands in front of a building', () => {
  for (const sc of m.SCENERY) {
    for (const p of m.PLACES) {
      if (m.rowOf(sc) <= m.rowOf(p)) continue; // behind it, where it only shows over the roof
      assert.equal(cut(pieceBox(sc), bodyOf(p)), 0, `the ${sc.piece} at row ${m.rowOf(sc)} stands in front of ${p.id}`);
    }
  }
});

const PHONES = [
  { name: 'iPhone 14', w: 390, h: 844, top: 47, bottomPad: 92 },
  { name: 'iPhone 15 Pro Max', w: 430, h: 932, top: 59, bottomPad: 92 },
  { name: 'iPhone SE', w: 375, h: 667, top: 20, bottomPad: 92 },
  { name: 'the smallest phone', w: 320, h: 568, top: 20, bottomPad: 92 },
  { name: 'an Android phone', w: 412, h: 915, top: 28, bottomPad: 12 },
  { name: 'iPad', w: 820, h: 1180, top: 24, bottomPad: 92 },
  { name: 'iPhone 14, from Labs', w: 390, h: 844, top: 47, bottomPad: 46 },
];

test('island tab: on every phone the island is as wide as the screen and only slides down', () => {
  for (const p of PHONES) {
    const v = m.worldView(p);
    assert.ok(v.k >= 1 && v.k <= 1.8, `${p.name}: scale ${v.k}`);
    assert.ok(v.stageX >= 0 && v.stageX + v.stageW <= p.w + 0.5, `${p.name}: the island is no wider than the screen`);
    if (p.w <= 500) assert.ok(v.stageW >= p.w - 1, `${p.name}: on a phone it takes the whole width`);
    assert.ok(v.contentH > p.h * 1.8 && v.maxY === v.contentH - p.h, `${p.name}: there is an island to scroll down`);
    assert.ok(v.stageY >= v.headH, `${p.name}: the chapel starts under the district names`);
    // buildings are big enough to make out and to tap
    assert.ok(52 * v.k >= 52, `${p.name}: a tile is ${(52 * v.k).toFixed(0)} wide`);
    assert.equal(m.CHUNKS[0].y0, 0);
    assert.equal(m.CHUNKS.at(-1).y1, m.VIEW_H);
  }
});

test('island tab: tapping a place brings it into view between the district names and its card', () => {
  for (const p of PHONES) {
    const v = m.worldView(p);
    const foot = p.h - p.bottomPad - m.STORY_H - 10 - m.CARD_H - 10;
    assert.ok(foot - v.headH >= 150, `${p.name}: ${foot - v.headH} of island shows over the card`);
    for (const q of m.PLACES) {
      const y = m.centreOn(v, m.middleOf(q));
      assert.ok(y >= 0 && y <= v.maxY && Number.isInteger(y), `${p.name}: ${q.id} never slides the page past its end`);
      const b = m.hitBox(q);
      const n = m.nameBox(q);
      const top = v.stageY + b.top * v.k - y;
      const bottom = v.stageY + (n.top + n.height) * v.k - y;
      if (bottom - top <= foot - v.headH) {
        assert.ok(top >= v.headH - 1, `${p.name}: the top of ${q.id} is under the district names (${top.toFixed(0)} against ${v.headH})`);
        assert.ok(bottom <= foot + 1, `${p.name}: the name of ${q.id} is over its card (${bottom.toFixed(0)} against ${foot})`);
      } else {
        const mid = (top + bottom) / 2;
        assert.ok(mid > v.headH && mid < foot, `${p.name}: ${q.id} is in view`);
      }
    }
    // the ship can always be brought clear of the story's button
    const ship = m.hitBox(m.PLACE.ship);
    assert.ok(v.stageY + (ship.top + ship.height) * v.k - v.maxY <= p.h - p.bottomPad - m.STORY_H, `${p.name}: at the foot the ship is over the story's button`);
  }
});

test('island tab: the district names take you to each district, and follow you as you scroll', () => {
  for (const p of PHONES) {
    const v = m.worldView(p);
    assert.equal(m.districtInView(v, 0).id, 'hill', `${p.name}: at the top you are on chapel hill`);
    assert.equal(m.districtInView(v, v.maxY).id, 'shore', `${p.name}: at the foot you are on the shore`);
    let last = -1;
    for (const d of m.DISTRICTS) {
      const y = m.districtTop(v, d.id);
      assert.ok(y >= 0 && y <= v.maxY && y > last, `${p.name}: ${d.name} is further down than the one before`);
      last = y;
      assert.equal(m.districtInView(v, y).id, d.id, `${p.name}: tapping ${d.name} lands on ${d.name}`);
      // its first buildings are in view there
      const first = m.PLACES.filter(q => m.districtAt(m.rowOf(q)).id === d.id).sort((a, b) => m.rowOf(a) - m.rowOf(b))[0];
      const top = v.stageY + m.hitBox(first).top * v.k - y;
      assert.ok(top >= v.headH - 1 && top < p.h - p.bottomPad - m.STORY_H - 40, `${p.name}: ${first.id} is in view at the top of ${d.name} (${top.toFixed(0)})`);
    }
    const seen = [];
    for (let y = 0; y <= v.maxY; y += 16) {
      const id = m.districtInView(v, y).id;
      if (seen.at(-1) !== id) seen.push(id);
    }
    assert.deepEqual(seen, ['hill', 'village', 'garden', 'shore'], `${p.name}: scrolling down passes through the four districts in order`);
  }
});

// The page itself, opened on the small React of the test harness: effects run, and every button is pressed.
const { makeWorld, atHour } = require('./helpers/labsHarness.cjs');
const SCREENS = [
  { name: 'iPhone 14, morning', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, hour: 8, flags: 'none', data: 'empty' },
  { name: 'the smallest phone, night, event live', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true, questsDone: 4, event: true, hour: 22, flags: 'all', data: 'full' },
  { name: 'an Android phone, midday, no connection', width: 412, height: 915, top: 28, bottom: 0, dark: false, reduced: false, questsDone: 0, event: true, hour: 13, flags: 'all', data: 'offline', os: 'android' },
];

test('island tab: the page shows every place by name, and the story is always one press away', async () => {
  for (const world of SCREENS) {
    const w = makeWorld({ ...world, tiny: true });
    let opened = 0;
    await atHour(world.hour, async () => {
      const { IslandWorld } = w.load(path.join(root, 'src/experiments/world/IslandWorld.tsx'));
      const text = await w.mount(`island tab, ${world.name}`, w.React.createElement(IslandWorld, { onStory: () => (opened += 1) }), { presses: 140 });
      assert.match(text, /Your island/);
      assert.match(text, /Play the story/);
      assert.match(text, /The Long Way Home/);
      for (const d of m.DISTRICTS) assert.ok(text.includes(d.name), `${world.name}: the district ${d.name} is named across the top`);
      for (const p of m.PLACES) assert.ok(text.includes(p.name), `${world.name}: ${p.name} is written under its building`);
      for (const gone of ['Night prayer', 'Morning offering', 'Advent']) assert.ok(!text.includes(gone), `${world.name}: ${gone} is still on the island`);
      const did = w.mount.did.join(' | ');
      assert.ok(did.includes('Play the story, The Long Way Home'), `${world.name}: the story's button was pressed`);
      for (const d of m.DISTRICTS) assert.ok(did.includes(`press "${d.name}"`), `${world.name}: the district ${d.name} was pressed`);
    });
    assert.ok(opened >= 1, `${world.name}: pressing the story's button opens the story (${opened})`);
    assert.deepEqual(w.problems, [], world.name);
  }
});

test('island tab: from Labs the story button opens the Story tab on the story, and the bar over the story leads back', async () => {
  const w = makeWorld({ ...SCREENS[0], tiny: true });
  await atHour(8, async () => {
    const door = w.load(path.join(root, 'src/experiments/world/door.ts'));
    const { IslandWorld, IslandBar } = w.load(path.join(root, 'src/experiments/world/IslandWorld.tsx'));
    assert.equal(door.isStoryOpen(), false, 'the story starts shut');
    await w.mount('island tab from Labs', w.React.createElement(IslandWorld, { preview: true }), { presses: 140 });
    assert.equal(door.isStoryOpen(), true, 'the story was opened');
    const text = await w.mount('the bar over the story', w.React.createElement(IslandBar), { presses: 2 });
    assert.match(text, /Island/);
    assert.ok(w.mount.did.some(d => d.includes('Back to the island')), w.mount.did.join(' | '));
    assert.equal(door.isStoryOpen(), false, 'the bar leads back to the island');
  });
  assert.deepEqual(w.problems, []);
});

test('island tab: with the switch off the Story tab and the tab bar are exactly what they were', () => {
  const story = readFileSync(path.join(root, 'src/app/(tabs)/story.tsx'), 'utf8');
  assert.match(story, /export default function StoryTab\(\)/);
  assert.match(story, /const island = useFlag\('islandTab'\);\s*\n\s*const storyOpen = useStoryOpen\(\);\s*\n\s*if \(!island\) return <StoryScreen \/>;/, 'off: the story screen, with nothing passed to it');
  assert.match(story, /<ExperimentBoundary flag="islandTab" fallback=\{<StoryScreen \/>\}>/, 'if the island fails, the tab is the story again');
  assert.match(story, /\{fullNow \? null : bar\}/, 'the bar steps aside in full screen');
  const tabs = readFileSync(path.join(root, 'src/components/app-tabs.tsx'), 'utf8');
  assert.match(tabs, /\{island \? 'Island' : 'Story'\}/);
  assert.match(tabs, /island \? require\('@\/assets\/images\/tabIcons\/tab-island\.png'\) : require\('@\/assets\/images\/tabIcons\/tab-story\.png'\)/);
  for (const suffix of ['', '@2x', '@3x']) assert.ok(existsSync(path.join(root, `assets/images/tabIcons/tab-island${suffix}.png`)), `tab-island${suffix}.png is there`);
});

test('island tab: your companion only stands where it covers no building and no name, and is never far away', () => {
  assert.ok(m.STANDS.length >= 8, `${m.STANDS.length} stones to stand on`);
  for (const i of m.STANDS) {
    const pet = m.petBox(m.PATH[i]);
    for (const p of m.PLACES) {
      assert.equal(cut(pet, m.nameBox(p)), 0, `on stone ${i} it stands on the name of ${p.id}`);
      if (m.rowOf(p) <= m.rowOf(m.PATH[i])) assert.equal(cut(pet, m.bodyBox(p)), 0, `on stone ${i} it stands in front of ${p.id}`);
    }
  }
  for (const d of m.DISTRICTS) {
    const i = m.districtStand(d.id);
    assert.ok(m.STANDS.includes(i), `${d.name} has a stone to wait on`);
    const row = m.rowOf(m.PATH[i]);
    assert.ok(row >= d.from && row <= d.to && row <= d.from + 12, `${d.name}: it waits near the top of the district (row ${row})`);
  }
  for (const p of m.PLACES) {
    const i = m.nearestStand(p);
    assert.ok(m.STANDS.includes(i));
    assert.ok(Math.abs(m.rowOf(m.PATH[i]) - Math.min(m.rowOf(p), m.LAST_ROW)) <= 9, `${p.id}: the nearest stone to stand on is ${Math.abs(m.rowOf(m.PATH[i]) - m.rowOf(p))} rows away`);
  }
});

// What is waiting on the island today (src/experiments/world/today.ts).
const today = makeWorld({ width: 390, height: 844 }).load(path.join(root, 'src/experiments/world/today.ts'));
const DEC14 = '2026-12-14';
const done = hour => ({ ...today.emptyDay(hour), questsDone: 4, bellHour: hour >= 5 ? 'midday' : null, bellRung: true, stars: 2, read: true, postcard: true });

test('island tab: five places keep a day, each waits until it is done, and no other place carries a mark', () => {
  assert.deepEqual([...m.MARKED].sort(), ['bell', 'jar', 'postcards', 'quests', 'reading']);
  for (const id of m.MARKED) assert.ok(m.PLACE[id], `${id} is a place on the island`);
  for (const hour of [0, 3, 4, 8, 13, 18, 22]) {
    const empty = { ...today.emptyDay(hour), bellHour: hour >= 5 ? 'midday' : null };
    for (const p of m.PLACES) {
      const mark = today.markOf(p.id, empty);
      if (!m.MARKED.includes(p.id)) assert.equal(mark, null, `${p.id} keeps no day`);
      if (mark) {
        assert.equal(typeof mark.waiting, 'boolean');
        assert.ok(mark.line.length >= 8 && mark.line.length <= 44, `${p.id} at ${hour}: "${mark.line}" fits the card`);
        assert.match(mark.line, /[.?!]$/);
      }
      const after = today.markOf(p.id, done(hour));
      if (after) assert.equal(after.waiting, false, `${p.id} at ${hour}: done is not waiting`);
    }
  }
  // in the middle of an ordinary day, all five have something to say, and all five wait
  const noon = { ...today.emptyDay(13), bellHour: 'midday' };
  for (const id of m.MARKED) assert.equal(today.markOf(id, noon)?.waiting, true, `${id} waits at one in the afternoon`);
  assert.deepEqual(today.tally(noon), { done: 0, of: 5 });
  assert.deepEqual(today.tally(done(13)), { done: 5, of: 5 });
  assert.equal(today.markOf('quests', { ...noon, questsDone: 1 }).n, 3);
  // each flips by itself
  assert.equal(today.markOf('reading', { ...noon, read: true }).waiting, false);
  assert.equal(today.markOf('postcards', { ...noon, postcard: true }).waiting, false);
  assert.equal(today.markOf('jar', { ...noon, stars: 1 }).line, 'One star folded today.');
  assert.equal(today.markOf('jar', { ...noon, stars: 3 }).line, '3 stars folded today.');
  // a place that is gone keeps no day, whatever is asked of it
  for (const id of ['advent', 'camp']) assert.equal(today.markOf(id, noon), null);
});

test('island tab: the day begins at four, and the jar waits from midday', () => {
  for (const hour of [0, 1, 3]) {
    const small = today.emptyDay(hour);
    for (const id of ['reading', 'postcards', 'jar']) assert.equal(today.markOf(id, small), null, `${id} does not wait at ${hour} in the morning`);
    // but what was done before midnight ended is not asked for again until four, and what is done still says so
    assert.equal(today.markOf('reading', { ...small, read: true }).waiting, false);
  }
  assert.equal(today.markOf('jar', today.emptyDay(9)), null, 'the jar says nothing in the morning');
  assert.equal(today.markOf('jar', today.emptyDay(12)).waiting, true);
  assert.equal(today.markOf('reading', today.emptyDay(4)).waiting, true);
  assert.deepEqual(today.emptyDay(9), { hour: 9, questsDone: 0, bellHour: null, bellRung: false, stars: 0, read: false, postcard: false });
});

test('island tab: a district knows what is waiting in it, and your companion stands beside the first of them', () => {
  const noon = { ...today.emptyDay(13), bellHour: 'midday' };
  const all = m.DISTRICTS.flatMap(d => today.waitingIn(d.id, noon));
  assert.deepEqual([...all].sort(), [...m.MARKED].sort(), 'each waiting place is in one district');
  assert.deepEqual(today.waitingIn('hill', noon), ['bell']);
  assert.deepEqual(today.waitingIn('village', noon), ['postcards', 'quests']);
  assert.deepEqual(today.waitingIn('garden', noon), ['jar', 'reading']);
  assert.deepEqual(today.waitingIn('shore', noon), [], 'nothing on the shore keeps a day');
  for (const d of m.DISTRICTS) {
    const first = today.waitingIn(d.id, noon)[0];
    const i = today.standFor(d.id, noon);
    assert.ok(m.STANDS.includes(i), `${d.name}: a stone it may stand on`);
    if (first) assert.equal(i, m.nearestStand(m.PLACE[first]), `${d.name}: beside ${first}`);
    else assert.equal(i, m.districtStand(d.id), `${d.name}: nothing waits there, so it is at its usual spot`);
    const row = m.rowOf(m.PATH[i]);
    assert.ok(row >= d.from - 2 && row <= d.to + 2, `${d.name}: it stays in or beside the district (row ${row})`);
    assert.deepEqual(today.waitingIn(d.id, done(13)), []);
    assert.equal(today.standFor(d.id, done(13)), m.districtStand(d.id), `${d.name}: with nothing waiting it is at its usual spot`);
  }
});

test('island tab: the page reads what was done today from the phone, and says so on each place', async () => {
  const at = new Date(2026, 11, 14, 10, 0, 0).getTime();
  const cases = [
    {
      name: 'nothing done yet',
      storage: {},
      says: ['Slow reading. Today’s passage is waiting.', 'Postcards. Something came for you today.', 'Gratitude jar. One small thing from today.'],
    },
    {
      name: 'everything done',
      storage: {
        'saint.labs.jar': JSON.stringify([{ at, text: 'the frost on the window' }]),
        'saint.labs.reading': JSON.stringify([{ day: DEC14, ref: 'John 15:4-9', words: 'Abide in me', said: '' }]),
        'saint.labs.postcards': JSON.stringify([DEC14, '2026-12-13']),
      },
      says: ['Slow reading. Read today. Carry your line with you.', 'Postcards. Today’s card has come.', 'Gratitude jar. One star folded today.'],
    },
    {
      // what the removed screens saved may still be on the phone: it is not read, and nothing is said about it
      name: 'what was saved is broken, and the removed screens left theirs behind',
      storage: { 'saint.labs.jar': '{"a":', 'saint.labs.reading': '[{"day":7}]', 'saint.labs.postcards': '{}', 'saint.labs.advent.2026': '[1,2,14]', 'saint.labs.night': '["2026-12-14"]', 'saint.labs.morning': '{"days":["2026-12-14"]}' },
      says: ['Slow reading. Today’s passage is waiting.'],
    },
  ];
  for (const c of cases) {
    const w = makeWorld({ ...SCREENS[0], storage: { ...c.storage }, tiny: true });
    await atHour(13, async () => {
      const { IslandWorld } = w.load(path.join(root, 'src/experiments/world/IslandWorld.tsx'));
      await w.mount(`island tab, ${c.name}`, w.React.createElement(IslandWorld, { onStory() {} }), { presses: 140 });
    });
    assert.deepEqual(w.problems, [], c.name);
    const did = w.mount.did.join(' | ');
    for (const line of c.says) assert.ok(did.includes(`press "${line}"`), `${c.name}: a place says "${line}" (${did.slice(0, 600)})`);
  }
});

test('island tab: the ground is a few shapes per piece, however many tiles it has (it opens fast)', () => {
  const w = makeWorld({ width: 390, height: 844 });
  const art = w.load(path.join(root, 'src/experiments/world/art.tsx'));
  const count = el => {
    if (Array.isArray(el)) return el.reduce((n, x) => n + count(x), 0);
    if (!el || typeof el !== 'object' || !el.props) return 0;
    return 1 + count(el.props.children);
  };
  let all = 0;
  for (const c of m.CHUNKS) {
    const n = count(art.WorldGround({ k: 1.4, y0: c.y0, y1: c.y1 }));
    assert.ok(n >= 8, `the piece from ${c.y0} draws something (${n})`);
    assert.ok(n <= 70, `the piece from ${c.y0} is ${n} shapes; tiles of one color should be one shape`);
    all += n;
  }
  assert.ok(all <= 160, `${all} shapes for ${m.LAND.length} tiles`);
  assert.deepEqual(w.problems, []);
});
