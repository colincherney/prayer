// Island home (src/experiments/home/places.ts): what stands on the island, where, and where each place leads.
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const source = readFileSync(path.join(root, 'src/experiments/home/places.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const h = mod.exports;
const flagsFile = readFileSync(path.join(root, 'src/experiments/flags.ts'), 'utf8');

const key = t => `${t.r},${t.c}`;
const inGrid = t => t.r >= 0 && t.c >= 0 && t.r < h.N && t.c < h.N;

test('island home: sixteen places, each on a plot of its own, two tiles from the next', () => {
  assert.equal(h.PLACES.length, 16);
  assert.equal(new Set(h.PLACES.map(p => p.id)).size, 16);
  assert.equal(new Set(h.PLACES.map(key)).size, 16);
  for (const p of h.PLACES) {
    assert.ok(inGrid(p), `${p.id} is on the island`);
    assert.ok(p.r % 2 === 0 && p.c % 2 === 0, `${p.id} stands on an even tile`);
    assert.ok(p.name.length > 2 && p.line.length > 10 && p.line.length <= 60, `${p.id} has a name and one short line`);
    assert.equal(h.PLACE[p.id], p);
  }
});

test('island home: every place leads to a screen that exists, and every Labs flag it names is a real one', () => {
  for (const p of h.PLACES) {
    const file = path.join(root, 'src/app', `${p.route}.tsx`);
    assert.ok(existsSync(file), `${p.id} leads to ${p.route}, which has no screen`);
    for (const f of p.flags ?? []) assert.match(flagsFile, new RegExp(`id: '${f}'`), `${p.id} names the flag ${f}`);
    if (p.route.startsWith('/labs/')) assert.ok(p.flags?.length, `${p.id} is a Labs screen, so it needs a flag`);
    else assert.equal(p.flags, undefined, `${p.id} is part of the app, so it always stands`);
  }
  for (const hour of [7, 13, 22]) {
    for (const flags of [{}, { morningOffering: true }, { nightPrayer: true }, { morningOffering: true, nightPrayer: true }]) {
      const camp = h.campFor(hour, flags, false);
      assert.ok(existsSync(path.join(root, 'src/app', `${camp.route}.tsx`)));
    }
  }
});

test('island home: the app\'s own places always stand; a Labs place stands when its flag is on', () => {
  const core = h.PLACES.filter(p => h.standing(p, {}, false)).map(p => p.id).sort();
  assert.deepEqual(core, ['bible', 'chapel', 'groups', 'journal', 'nook', 'others', 'pals', 'quests', 'share']);
  assert.equal(h.PLACES.filter(p => h.standing(p, {}, true)).length, 16, 'the Labs preview shows everything');
  assert.ok(h.standing(h.PLACE.well, { theWell: true }, false));
  assert.ok(h.standing(h.PLACE.camp, { nightPrayer: true }, false), 'either of the camp\'s two flags is enough');
  assert.ok(!h.standing(h.PLACE.bell, { theWell: true }, false));
  for (const p of h.PLACES) if (p.flags) assert.ok(p.lot, `${p.id} leaves something growing on its plot when it is away`);
});

test('island home: everything fits in the drawing box, and each building keeps most of its own tap area', () => {
  for (let r = 0; r < h.N; r++) for (let c = 0; c < h.N; c++) {
    const { x, y } = h.tileXY(r, c);
    assert.ok(x - h.TILE_W / 2 >= 0 && x + h.TILE_W / 2 <= h.VIEW_W, `tile ${r},${c} is inside the box across`);
    assert.ok(y + h.TILE_H / 2 + h.DEPTH <= h.VIEW_H, `tile ${r},${c} is inside the box down`);
  }
  for (const p of h.PLACES) {
    const b = h.hitBox(p);
    assert.ok(b.top >= 0, `${p.id} is not cut off at the top`);
    assert.ok(b.width >= 44 && b.height >= 44, `${p.id} is big enough to tap`);
    // Places nearer the front are on top; what they cover of this one must be small.
    let covered = 0;
    for (const q of h.PLACES) {
      if (q === p || h.depthOf(q.r, q.c) <= h.depthOf(p.r, p.c)) continue;
      const o = h.hitBox(q);
      const w = Math.min(b.left + b.width, o.left + o.width) - Math.max(b.left, o.left);
      const t = Math.min(b.top + b.height, o.top + o.height) - Math.max(b.top, o.top);
      if (w > 0 && t > 0) covered += w * t;
    }
    assert.ok(covered <= b.width * b.height * 0.25, `${p.id} has ${Math.round((covered / (b.width * b.height)) * 100)}% of its tap area covered`);
  }
});

test('island home: paths and scenery keep clear of the buildings and of each other', () => {
  const plots = new Set(h.PLACES.map(key));
  const walk = new Set(h.WALK.map(key));
  assert.equal(walk.size, h.WALK.length);
  assert.equal(new Set(h.SCENERY.map(key)).size, h.SCENERY.length);
  for (const t of h.WALK) assert.ok(inGrid(t) && !plots.has(key(t)), `walking tile ${key(t)} is free`);
  for (const s of h.SCENERY) {
    assert.ok(inGrid(s), `scenery ${key(s)} is on the island`);
    assert.ok(!plots.has(key(s)) && !walk.has(key(s)), `scenery ${key(s)} is not on a plot or a path`);
  }
});

test('island home: the card points at what suits the hour', () => {
  const both = { morningOffering: true, nightPrayer: true };
  assert.equal(h.suggest(7, 0, both, false), 'camp');
  assert.equal(h.campFor(7, both, false).name, 'Morning offering');
  assert.equal(h.suggest(22, 4, both, false), 'camp');
  assert.equal(h.campFor(22, both, false).name, 'Night prayer');
  assert.equal(h.suggest(14, 1, both, false), 'quests');
  assert.equal(h.suggest(14, 4, both, false), 'others');
  assert.equal(h.suggest(7, 2, {}, false), 'quests', 'with no Labs flags on it never points at a Labs place');
  assert.equal(h.suggest(23, 4, {}, false), 'others');
  assert.equal(h.suggest(7, 0, { nightPrayer: true }, false), 'quests', 'night prayer is not offered at breakfast');
  assert.equal(h.campFor(9, { nightPrayer: true }, false).route, '/labs/night', 'the camp only ever opens a screen that is switched on');
  assert.equal(h.campFor(23, { morningOffering: true }, false).route, '/labs/morning');
  for (let hour = 0; hour < 24; hour++) for (const done of [0, 4]) {
    const id = h.suggest(hour, done, {}, false);
    assert.ok(h.standing(h.PLACE[id], {}, false));
  }
  assert.equal(h.greeting(8), 'Good morning');
  assert.equal(h.greeting(14), 'Good afternoon');
  assert.equal(h.greeting(20), 'Good evening');
  assert.equal(h.greeting(2), 'Good evening');
});

test('island home: a mark shows over a place only while something is waiting there today', () => {
  const on = { morningOffering: true, nightPrayer: true, hillBell: true };
  const day = '2026-12-14';
  const at = (hour, more = {}) => ({ day, hour, questsDone: 0, mornings: [], nights: [], bellHour: null, bellRung: false, ...more });

  // quests: how many are left, until none are
  assert.deepEqual(h.statusOf('quests', at(9, { questsDone: 1 }), {}, false), { waiting: true, n: 3, line: '1 of 4 done today.' });
  assert.deepEqual(h.statusOf('quests', at(9, { questsDone: 4 }), {}, false), { waiting: false, line: 'All four done today.' });
  assert.equal(h.statusOf('quests', at(9, { questsDone: 6 }), {}, false).waiting, false);

  // the camp by day: waiting until the day is given, and quiet once the afternoon is over
  assert.equal(h.statusOf('camp', at(8), on, false).waiting, true);
  assert.equal(h.statusOf('camp', at(8, { mornings: [day] }), on, false).waiting, false);
  assert.equal(h.statusOf('camp', at(8, { mornings: ['2026-12-13'] }), on, false).waiting, true, 'yesterday does not count');
  assert.equal(h.statusOf('camp', at(18), { morningOffering: true }, false), null);

  // the camp after dark: night prayer waits from seven, and is done once tonight's is said
  assert.equal(h.statusOf('camp', at(17), on, false), null, 'too early in the evening for a mark');
  assert.equal(h.statusOf('camp', at(22), on, false).waiting, true);
  assert.equal(h.statusOf('camp', at(22, { nights: [day] }), on, false).waiting, false);
  assert.equal(h.statusOf('camp', at(22, { mornings: [day] }), on, false).waiting, true, 'a given morning does not finish the night');

  // the bell: only while one of its hours is open
  assert.equal(h.statusOf('bell', at(3), on, false), null);
  assert.equal(h.statusOf('bell', at(13, { bellHour: 'midday' }), on, false).waiting, true);
  assert.match(h.statusOf('bell', at(13, { bellHour: 'midday' }), on, false).line, /midday bell/);
  assert.equal(h.statusOf('bell', at(13, { bellHour: 'midday', bellRung: true }), on, false).waiting, false);

  // nothing for a place that is not standing, or one with nothing to keep track of
  assert.equal(h.statusOf('bell', at(13, { bellHour: 'midday' }), {}, false), null);
  assert.equal(h.statusOf('camp', at(8), {}, false), null);
  assert.equal(h.statusOf('chapel', at(8), on, false), null);
  for (const p of h.PLACES) {
    const s = h.statusOf(p.id, at(8, { bellHour: 'morning' }), {}, true);
    if (s) assert.ok(s.line.length > 8 && s.line.length <= 60, `${p.id} has a line that fits the card`);
  }
});

test('island home: the card stops pointing at something that is already done today', () => {
  const on = { morningOffering: true, nightPrayer: true };
  const day = '2026-12-14';
  const t = (hour, more = {}) => ({ day, hour, questsDone: 0, mornings: [], nights: [], bellHour: null, bellRung: false, ...more });
  assert.equal(h.suggest(7, 0, on, false, t(7)), 'camp');
  assert.equal(h.suggest(7, 0, on, false, t(7, { mornings: [day] })), 'quests');
  assert.equal(h.suggest(7, 4, on, false, t(7, { mornings: [day], questsDone: 4 })), 'others');
  assert.equal(h.suggest(22, 4, on, false, t(22, { questsDone: 4 })), 'camp');
  assert.equal(h.suggest(22, 4, on, false, t(22, { nights: [day], questsDone: 4 })), 'others');
  assert.equal(h.suggest(22, 2, on, false, t(22, { nights: [day], questsDone: 2 })), 'quests');
});

const PHONES = [
  { name: 'iPhone 14', w: 390, h: 844, top: 47, bottom: 34 },
  { name: 'iPhone 15 Pro Max', w: 430, h: 932, top: 59, bottom: 34 },
  { name: 'iPhone SE', w: 375, h: 667, top: 20, bottom: 0 },
  { name: 'the smallest phone', w: 320, h: 568, top: 20, bottom: 0 },
  { name: 'iPad', w: 820, h: 1180, top: 24, bottom: 20 },
];

test('island home: the whole island fits in its window on every phone, from the tab and from Labs', () => {
  for (const p of PHONES) for (const preview of [false, true]) {
    const v = h.islandView({ ...p, preview, close: false });
    const tag = `${p.name}${preview ? ' (Labs)' : ''}`;
    assert.equal(v.viewH + v.panelH, p.h, `${tag}: the window and what is under it make the screen`);
    assert.equal(v.contentW, p.w);
    assert.equal(v.contentH, v.viewH, `${tag}: nothing to slide in the whole view`);
    assert.ok(v.k >= 0.5 && v.k <= 1.5, `${tag}: scale ${v.k}`);
    // the land (not the empty corners of its box) is inside the screen across, under the greeting, and above the window's foot
    for (const q of h.PLACES) {
      const b = h.hitBox(q);
      assert.ok(v.stageX + b.left * v.k >= 0 && v.stageX + (b.left + b.width) * v.k <= p.w, `${tag}: ${q.id} is on the screen across`);
      assert.ok(v.stageY + b.top * v.k - 34 >= v.headH - 1, `${tag}: ${q.id} and its name are clear of the greeting`);
      assert.ok(v.stageY + (b.top + b.height) * v.k <= v.viewH, `${tag}: ${q.id} is above the card`);
    }
    assert.deepEqual(h.centreOn(v, p.w, h.middleOf(h.PLACE.quests)), { x: 0, y: 0 });
    assert.equal(v.greet, p.h >= 640);
  }
  const small = PHONES.find(p => p.w === 320);
  assert.equal(h.islandView({ ...small, preview: false, close: true }).roomy, false, 'the smallest phone opens on the whole island');
  for (const p of PHONES) if (p.w >= 375) assert.equal(h.islandView({ ...p, preview: false, close: true }).roomy, true, `${p.name} opens close up`);
});

test('island home: close up, the island is larger than its window and every place can be brought into view', () => {
  for (const p of PHONES) for (const preview of [false, true]) {
    const v = h.islandView({ ...p, preview, close: true });
    const whole = h.islandView({ ...p, preview, close: false });
    const tag = `${p.name}${preview ? ' (Labs)' : ''}`;
    assert.ok(v.k >= whole.k * 1.3, `${tag}: close up is really closer (${v.k.toFixed(2)} against ${whole.k.toFixed(2)})`);
    assert.ok(v.contentW >= p.w && v.contentH >= v.viewH, `${tag}: there is never less to see than the window`);
    assert.ok(v.stageX >= 0 && v.stageX + v.stageW <= v.contentW, `${tag}: the island is inside what the window slides over`);
    assert.ok(v.stageY + v.stageH <= v.contentH);
    for (const q of h.PLACES) {
      const to = h.centreOn(v, p.w, h.middleOf(q));
      assert.ok(to.x >= 0 && to.x <= v.contentW - p.w && to.y >= 0 && to.y <= v.contentH - v.viewH, `${tag}: ${q.id} never slides the window past its edge`);
      const b = h.hitBox(q);
      const left = v.stageX + b.left * v.k - to.x;
      const top = v.stageY + b.top * v.k - to.y;
      // a building taller than the gap is allowed to lose its foot or roof; its middle must be in view
      const midY = top + (b.height * v.k) / 2;
      assert.ok(left >= 0 && left + b.width * v.k <= p.w, `${tag}: ${q.id} is on the screen across once it is centred`);
      assert.ok(midY >= v.headH && midY <= v.viewH - h.CONTROLS_H + 18, `${tag}: ${q.id} is between the greeting and the small buttons once it is centred`);
      // its name, over its roof, is not hidden behind the greeting (a tall building on a short phone may need a drag)
      if (b.height * v.k + 34 <= v.viewH - h.CONTROLS_H - v.headH) assert.ok(top - 34 >= v.headH - 1, `${tag}: the name over ${q.id} is under the greeting`);
    }
  }
});
