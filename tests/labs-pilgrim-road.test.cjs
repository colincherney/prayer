// Pilgrim's map (src/experiments/pilgrim/road.ts): where the road, its milestones and the shrine sit.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/pilgrim/road.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const { roadFor, standPoint, MAP_H, CHAPEL_Y } = mod.exports;

const WIDTHS = [288, 343, 358, 398, 788];
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('pilgrim road: six stops climbing from the village to the chapel, each with room to tap', () => {
  for (const w of WIDTHS) {
    const { stops, d } = roadFor(w);
    assert.equal(stops.length, 6);
    for (let i = 1; i < 6; i++) assert.ok(stops[i].y < stops[i - 1].y, `${w}: stop ${i} is higher than the one before`);
    for (const s of stops.slice(1, 5)) assert.ok(s.x - 24 >= 30 && s.x + 24 <= w - 30, `${w}: a milestone fits inside the sides`);
    for (let i = 1; i < 6; i++) assert.ok(far(stops[i], stops[i - 1]) >= 64, `${w}: stops ${i - 1} and ${i} are not on top of each other`);
    assert.equal(stops[5].y, CHAPEL_Y);
    assert.ok(CHAPEL_Y >= 115, 'the chapel has room above its door');
    assert.ok(stops[0].y <= MAP_H - 36, 'the village has room below it');
    assert.ok(d.startsWith(`M${stops[0].x} ${stops[0].y}`));
    assert.equal((d.match(/C/g) || []).length, 5, 'one bend of road between each pair of stops');
  }
});

test('pilgrim road: the shrine is off the road, clear of every milestone', () => {
  for (const w of WIDTHS) {
    const { stops, bonus, bonusPath } = roadFor(w);
    assert.ok(bonus.x - 24 >= 0 && bonus.x + 24 <= w, `${w}: the shrine is on the map`);
    for (const s of stops) assert.ok(far(s, bonus) >= 54, `${w}: the shrine is ${Math.round(far(s, bonus))} from a stop`);
    assert.ok(bonusPath.startsWith(`M${stops[3].x} ${stops[3].y}`), 'its path leaves from the third milestone');
    assert.ok(bonusPath.endsWith(`${bonus.x} ${bonus.y}`));
  }
});

test('pilgrim road: the companion stands where the day has got to', () => {
  const road = roadFor(358);
  assert.deepEqual(standPoint(road, 0), road.stops[0], 'in the village before anything is done');
  assert.deepEqual(standPoint(road, 1), road.stops[1]);
  assert.deepEqual(standPoint(road, 3), road.stops[3]);
  const end = standPoint(road, 4);
  assert.ok(end.x > road.stops[5].x + 30, 'beside the chapel, not in front of it');
  assert.ok(end.x + 30 <= 358);
  assert.deepEqual(standPoint(road, 9), end);
  assert.deepEqual(standPoint(road, -2), road.stops[0]);
});
