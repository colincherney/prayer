// What makes the games' side of Prayer Island a place to walk about in (scripts/long-way-home-scenery.js and
// long-way-home-doors.js): that it can be drawn in every colour of the island, that it stays cheap to keep on the
// screen, and that whatever has something to say can be walked up to. (How the page plays is in games-island.test.cjs.)
const assert = require('node:assert/strict');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');

const { GAMES } = load('src/games/list.ts');
const { SIZE, storyPlaces, gamesAndPlaces } = require('../scripts/long-way-home-games.js');
const { doorTop } = require('../scripts/long-way-home-doors.js');
const { land, sea, stars, paint, at, FINDS, LOOKS } = require('../scripts/long-way-home-scenery.js');

const all = land() + sea() + stars();
const count = (s, what) => (s.match(what) || []).length;

test('it has a colour for everything, whatever colour the island is', () => {
  for (const look of Object.keys(LOOKS)) {
    const drawn = paint(all, look);
    assert.ok(!/[{}]|undefined|NaN/.test(drawn), look);
    for (const c of drawn.match(/(?:fill|stroke)="[^"]*"/g)) assert.match(c, /"(#[0-9a-f]{6}|#[0-9a-f]{3}|none)"/, `${look}: ${c}`);
  }
});

test('it costs no more than what it took the place of', () => {
  // (34 stars, 44 ripples and glints, 13 bulbs on a string and 12 fireflies: 103 shapes, and every one of them moved)
  assert.ok(count(sea() + stars(), /<(path|ellipse|circle|line|g)\b/g) <= 103);
  assert.ok(count(all, /class="/g) <= 22, 'few things move');
  // only with the page's own classes, which are slowed down and stopped when nobody is looking
  for (const [, name] of all.matchAll(/class="([^"]*)"/g)) assert.ok(['tw', 'bob', 'rise', 'pa-glow', 'pa-firefly'].includes(name), name);
  assert.ok(!/<animate|<filter|<image/.test(all));
});

test('every game has something of its own on top of its portal', () => {
  const tops = GAMES.map(g => doorTop(g.id)).map(t => t.behind + t.above);
  for (const [i, t] of tops.entries()) assert.ok(t.length > 60, GAMES[i].id);
  assert.equal(new Set(tops).size, GAMES.length);
  assert.deepEqual(doorTop('chess'), { behind: '', above: '' }, 'and a game that has none yet still gets its portal');
});

test('the games for friends stand side by side, and every game has a place', () => {
  const stands = gamesAndPlaces();
  assert.deepEqual(stands.map(s => s.game.id), GAMES.map(g => g.id));
  assert.equal(new Set(stands.map(s => s.place.join())).size, GAMES.length);
  const friends = stands.filter(s => s.friends);
  assert.deepEqual(friends.map(s => s.game.id).sort(), ['crossroads', 'potluck']);
  assert.ok(friends.every(s => s.place[1] === SIZE - 1));
  assert.equal(Math.abs(friends[0].place[0] - friends[1].place[0]), 3);
});

test('what is on the land can be walked up to, and what is in the water is off it', () => {
  const taken = new Set([...storyPlaces(SIZE, 16), ...gamesAndPlaces().map(s => s.place), [9, 9]].map(p => p.join()));
  for (const f of FINDS) {
    const near = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const [x, y] = at(r, c);
      if (!taken.has(`${r},${c}`) && Math.hypot(x - f.at[0], 2 * (y - f.at[1])) < f.near) near.push([r, c]);
    }
    const on = Math.abs(f.at[0] - 180) / 24 + Math.abs(f.at[1] - 156) / 12 < SIZE;
    assert.equal(on, !f.sea, f.say);
    if (!f.sea) assert.ok(near.length, f.say);
    assert.ok(f.say.length <= 76 && !/!/.test(f.say), f.say);
    if (f.verse) assert.match(f.verse, /^\u201c.+\u201d (?:1 )?[A-Z][a-z]+ \d+:\d+$/);
  }
});
