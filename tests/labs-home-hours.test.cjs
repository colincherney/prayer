// The day home (src/experiments/home/hours.ts): what belongs to each part of the day, and what is done.
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const read = rel => readFileSync(path.join(__dirname, '..', rel), 'utf8');
const loadPure = rel => {
  const compiled = ts.transpileModule(read(rel), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  // these files import nothing, so they are run as they are
  new Function('module', 'exports', compiled)(mod, mod.exports);
  return mod.exports;
};
const h = loadPure('src/experiments/home/hours.ts');
const shelves = loadPure('src/experiments/pray/shelves.ts');
const places = loadPure('src/experiments/home/places.ts');

// every experiment in flags.ts: id, kind, name, route
const flagsSrc = read('src/experiments/flags.ts');
const FEATURES = [...flagsSrc.matchAll(/id: '([^']+)',\s*\n\s*kind: '([^']+)',\s*\n\s*name: '([^']+)'[\s\S]*?route: '([^']+)'/g)].map(m => ({ id: m[1], kind: m[2], name: m[3], route: m[4] }));
const ROUTES = { quests: '/quests', share: '/prayerRequest', groups: '/groups' };
const day = (over = {}) => ({ questsDone: 0, streak: 0, bells: {}, bellOpen: 'morning', stars: 0, ...over });
const rows = (part, t = day(), flags = {}, showAll = true) => h.rowsFor(part, FEATURES, flags, showAll, t, ROUTES);

test('day home: morning from four, midday from eleven, evening from five, night from nine', () => {
  const part = hour => (hour >= 4 && hour < 11 ? 'dawn' : hour >= 11 && hour < 17 ? 'day' : hour >= 17 && hour < 21 ? 'dusk' : 'night');
  for (let hour = 0; hour < 24; hour++) assert.equal(h.partAt(hour), part(hour), `hour ${hour}`);
  assert.deepEqual(h.PARTS, ['dawn', 'day', 'dusk', 'night']);
});

test('day home: earlier, now and later, with the small hours counted as night', () => {
  assert.equal(h.when('dawn', 9), 'now');
  assert.equal(h.when('day', 9), 'later');
  assert.equal(h.when('dawn', 14), 'past');
  assert.equal(h.when('night', 14), 'later');
  assert.equal(h.when('dusk', 22), 'past');
  assert.equal(h.when('night', 22), 'now');
  // at two in the morning it is night, and the new day's morning is ahead
  assert.equal(h.when('night', 2), 'now');
  assert.equal(h.when('dawn', 2), 'later');
  assert.equal(h.heading('dawn', 9).title, 'Good morning');
  assert.equal(h.heading('dusk', 9).line, 'Still to come.');
  assert.equal(h.heading('dawn', 20).line, 'Earlier today.');
  assert.equal(h.heading('night', 23).title, 'The day is done');
});

test('day home: every experiment is a row in some part of the day, or is listed as being elsewhere', () => {
  assert.ok(FEATURES.length >= 24, `read ${FEATURES.length} experiments from flags.ts`);
  const planned = new Set(Object.values(h.PLAN).flat());
  for (const f of FEATURES) {
    const inDay = planned.has(f.id) || (f.id === 'hillBell' && planned.has('bell'));
    assert.ok(inDay !== f.id in h.ELSEWHERE, `${f.id} must be in exactly one of PLAN and ELSEWHERE`);
  }
  // and nothing in the plan is a name that no longer exists
  for (const key of planned) assert.ok(key === 'bell' || key in h.OWN || FEATURES.some(f => f.id === key), `${key} in PLAN is not a feature`);
  for (const key of Object.keys(h.ELSEWHERE)) assert.ok(FEATURES.some(f => f.id === key), `${key} in ELSEWHERE is not an experiment`);
});

test('day home: every row has a name, a line, somewhere to go and a picture that exists', () => {
  const pictures = read('src/experiments/labPictures.tsx');
  for (const part of h.PARTS) {
    const list = rows(part);
    assert.ok(list.length >= 5, `${part} has ${list.length} rows with everything on`);
    assert.equal(new Set(list.map(r => r.key)).size, list.length, `${part} repeats a row`);
    for (const r of list) {
      assert.ok(r.name && r.line && r.route.startsWith('/'), `${part}/${r.key}: ${JSON.stringify(r)}`);
      assert.ok(r.line.length <= 44, `${part}/${r.key}: the line "${r.line}" is too long for one row on a small phone`);
      if (r.picture.kind === 'place') assert.ok(r.picture.id in places.PLACE, `${r.key}: no building called ${r.picture.id}`);
      else assert.ok(new RegExp(`\\b${r.picture.id}: (\\(|\\d)`).test(pictures), `${r.key}: no Labs picture called ${r.picture.id}`);
    }
  }
});

test('day home: the app\'s own pages lead where the rest of the app sends them', () => {
  for (const tile of shelves.AT_HAND) if (tile.key in h.OWN) assert.equal(h.OWN[tile.key].route, tile.route, tile.key);
  const morning = rows('dawn', day(), {}, false);
  assert.deepEqual(morning.map(r => r.key), ['quests', 'bible'], 'with no Labs feature on, the morning is the app\'s own two');
  assert.equal(morning[0].route, '/quests');
  assert.deepEqual(rows('day', day(), {}, false).map(r => r.route), ['/prayerRequest', '/groups']);
  // a redesign that is switched on changes where the row leads
  assert.equal(h.rowsFor('day', FEATURES, {}, false, day(), { ...ROUTES, share: '/labs/letter' })[0].route, '/labs/letter');
});

test('day home: only what is switched on is shown, and the bell appears at each of its three hours', () => {
  const flags = { hillBell: true, gratitudeJar: true };
  assert.deepEqual(rows('dawn', day(), flags, false).map(r => r.key), ['bell-morning', 'quests', 'bible']);
  assert.deepEqual(rows('day', day(), flags, false).map(r => r.key), ['bell-midday', 'share', 'groups']);
  assert.deepEqual(rows('dusk', day(), flags, false).map(r => r.key), ['bell-evening', 'gratitudeJar', 'journal']);
  assert.deepEqual(rows('night', day(), flags, false).map(r => r.key), ['nook']);
});

test('day home: what has been done today shows as done', () => {
  const rung = new Date(2026, 11, 14, 7, 5).getTime();
  const t = day({ bellOpen: 'midday', questsDone: 4, bells: { morning: rung }, stars: 2, streak: 6 });
  const by = part => Object.fromEntries(rows(part, t).map(r => [r.key, r]));
  const dawn = by('dawn');
  assert.equal(dawn['bell-morning'].done, true);
  assert.equal(dawn['bell-morning'].line, 'Rung at 7:05 am.');
  assert.equal(dawn.quests.done, true);
  assert.equal(dawn.bible.done, null);
  assert.deepEqual(h.tally(rows('dawn', t)), { done: 2, of: 2 });
  assert.equal(by('day')['bell-midday'].line, 'Ring it three times, then pray.');
  assert.equal(by('dusk')['bell-evening'].line, 'It rings later today.');
  assert.equal(by('dusk').gratitudeJar.line, '2 stars folded today.');
  assert.equal(by('night').streakFire.line, '6-day fire. Keep it lit.');
  // a bell whose hour has gone by
  assert.equal(Object.fromEntries(rows('dawn', day({ bellOpen: 'evening' })).map(r => [r.key, r]))['bell-morning'].line, 'Not rung today.');
  // before five nothing can be rung yet
  assert.equal(Object.fromEntries(rows('dawn', day({ bellOpen: null })).map(r => [r.key, r]))['bell-morning'].line, 'It rings later today.');
});

test('day home: the morning offering, night prayer and the Advent door are in no part of the day', () => {
  const gone = ['morningOffering', 'nightPrayer', 'adventCalendar'];
  for (const id of gone) {
    assert.ok(!FEATURES.some(f => f.id === id), `${id} is an experiment again`);
    assert.ok(!Object.values(h.PLAN).flat().includes(id) && !(id in h.ELSEWHERE), `${id} is still named in hours.ts`);
  }
  // a switch left on from before, or a row offered by mistake, shows nothing
  const old = [...FEATURES, { id: 'nightPrayer', kind: 'new', name: 'Night prayer', route: '/labs/night' }];
  for (const part of h.PARTS) {
    const list = h.rowsFor(part, old, { nightPrayer: true, morningOffering: true, adventCalendar: true }, true, day(), ROUTES);
    for (const r of list) {
      assert.ok(!gone.includes(r.key), `${part} shows ${r.key}`);
      assert.ok(existsSync(path.join(__dirname, '../src/app', `${r.route}.tsx`)), `${part}/${r.key} leads to ${r.route}, which has no screen`);
    }
  }
  assert.deepEqual(rows('night').map(r => r.key), ['candleWall', 'nightSky', 'streakFire', 'prayerIsland', 'nook']);
});

test('day home: clock times read as they are said', () => {
  assert.equal(h.clock(new Date(2026, 0, 1, 0, 3).getTime()), '12:03 am');
  assert.equal(h.clock(new Date(2026, 0, 1, 12, 30).getTime()), '12:30 pm');
  assert.equal(h.clock(new Date(2026, 0, 1, 19, 0).getTime()), '7:00 pm');
});

test('day home: the page fits every phone, with room for two rows under the sky', () => {
  const phones = [
    { name: 'iPhone SE (1st)', w: 320, h: 568, top: 20, bottom: 0 },
    { name: 'iPhone SE (3rd)', w: 375, h: 667, top: 20, bottom: 0 },
    { name: 'iPhone 14', w: 390, h: 844, top: 47, bottom: 34 },
    { name: 'iPhone 15 Pro Max', w: 430, h: 932, top: 59, bottom: 34 },
  ];
  for (const p of phones) {
    for (const preview of [false, true]) {
      const L = h.hoursLayout({ ...p, preview });
      const tag = `${p.name}${preview ? ' (from Labs)' : ''}`;
      assert.ok(L.listH >= L.rowH * 2 - 1, `${tag}: only ${L.listH} for rows`);
      assert.ok(L.sceneH <= p.h * 0.42 + 1, `${tag}: the sky is ${L.sceneH} of ${p.h}`);
      // the companion stands under the greeting, with its feet above the sheet
      assert.ok(L.feetY - L.pet * 0.95 >= L.headH - 1, `${tag}: a ${L.pet} companion with feet at ${L.feetY} reaches into the greeting (which ends at ${L.headH})`);
      assert.ok(L.feetY <= L.sceneH - L.overlap + 14, `${tag}: feet at ${L.feetY} are under the sheet (sky ${L.sceneH})`);
      assert.ok(L.pet >= 72 && L.pet <= 132, `${tag}: companion ${L.pet}`);
      assert.equal(L.compact, p.h < 640, tag);
      // beside the companion there is room for the event's button (two lines of name on the narrowest screen)
      const beside = p.w - 14 - L.petX - L.pet / 2 - 4;
      assert.ok(beside >= (L.compact ? 112 : 150), `${tag}: only ${beside} beside the companion for the event`);
      assert.ok(L.petX - L.pet / 2 >= 14, `${tag}: the companion is off the left edge`);
    }
  }
});
