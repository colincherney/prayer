// Every game's screen is drawn and then opened and played with, the way the Labs screens are (labs-render.test.cjs):
// nothing may throw, put text straight inside a View, or produce a size that is NaN, undefined or negative.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { makeWorld, atHour, root } = require('./helpers/labsHarness.cjs');

const dir = path.join(root, 'src/app/games');
// GAME=manna node --test tests/games-render.test.cjs   draws one of them
const screens = fs.readdirSync(dir).filter(f => f.endsWith('.tsx') && (!process.env.GAME || f === `${process.env.GAME}.tsx`)).sort();
const WORLDS = [
  { name: 'iPhone 14, light', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, hour: 8, data: 'empty' },
  { name: 'iPhone SE, dark, reduced motion', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true, questsDone: 4, event: true, hour: 22, data: 'offline' },
];

for (const world of WORLDS) {
  for (const f of screens) {
    test(`games: ${f} draws on ${world.name}`, () => {
      const w = makeWorld({ ...world });
      atHour(world.hour, () => {
        const mod = w.load(path.join(dir, f));
        assert.equal(typeof mod.default, 'function', `${f} has a default export that is a component`);
        w.render(f, w.React.createElement(mod.default));
      });
      assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
    });
    test(`games: ${f} can be opened and played with on ${world.name}`, async () => {
      const w = makeWorld({ ...world, tiny: true, storage: {} });
      await atHour(world.hour, async () => {
        const mod = w.load(path.join(dir, f));
        await w.mount(f, w.React.createElement(mod.default), { presses: 14 });
      });
      assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
    });
  }
}
