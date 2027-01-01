// The Quests page is a painted road (src/components/pets/quests). What can be checked about the painting without looking
// at it: every word can be read at every hour in every look, and the pieces of the road fit together on every phone.
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./helpers/gamesLoad.cjs');

const { lightAt, mix, partOf, SKY_MIDDLE } = load('src/components/pets/quests/light.ts');
const { across, farAt, feetAt, frameFor, pointAt, STEP, throughPlace, widen } = load('src/components/pets/quests/road.ts');
const { contrast } = load('src/components/saint/contrast.ts');

const HOURS = [0, 2.5, 4.9, 5, 8, 10.4, 10.5, 13, 16.9, 17, 19, 20.4, 20.5, 23.9];
// cream, pink, two light rooms; navy, the starlit garden, a violet room
const LOOKS = [['#F5EFE6', false], ['#FBE9EC', false], ['#5AA8D6', false], ['#e8d8be', false], ['#0F1A33', true], ['#0a0e22', true], ['#3A3A66', true]];
const everyLight = LOOKS.flatMap(([page, dark]) => HOURS.map(hour => ({ name: `${page} at ${hour}`, c: lightAt(hour, dark, page), dark })));

test('a day has four lights, and every hour has one', () => {
  assert.deepEqual([3, 7, 12, 18, 22].map(partOf), ['night', 'morning', 'day', 'evening', 'night']);
  for (let h = 0; h <= 24; h += 0.25) assert.ok(['morning', 'day', 'evening', 'night'].includes(partOf(h)));
});

test('a dark look stays dark all day, a light one only at night', () => {
  for (const { c, dark, name } of everyLight) assert.equal(c.dark, dark || c.part === 'night', name);
});

test('every word can be read, at every hour and in every look', () => {
  const reads = (words, ground, min, what) => assert.ok(contrast(words, ground) >= min, `${what}: ${contrast(words, ground).toFixed(2)}`);
  for (const { c, name } of everyLight) {
    // (the last field is the town's hill: nobody writes on that)
    c.fields.slice(0, -1).forEach((field, i) => {
      reads(c.ink, field, 4.5, `${name}, words on field ${i}`);
      reads(c.inkSoft, field, 4.5, `${name}, small words on field ${i}`);
    });
    // the title, and the line under it, which may run over the low part of the sky and the hills
    for (const sky of [c.sky[0], c.sky[1], mix(c.sky[1], c.sky[2], (0.85 - SKY_MIDDLE) / (1 - SKY_MIDDLE)), c.hillFar]) reads(c.ink, sky, 4.5, `${name}, words in the sky`);
    reads(c.words, c.wood, 7, `${name}, words on a board`);
    reads(c.redWords, c.wood, 4.5, `${name}, red words on a board`);
    reads(c.paintedWords, c.painted, 4.5, `${name}, words on the painted board`);
    reads(c.slipInk, c.slip, 7, `${name}, what the pal says`);
  }
});

test('the road comes in where the place before let go of it, on every phone', () => {
  for (const w of [320, 344, 360, 375, 390, 402, 430, 600, 834, 1024]) {
    const f = frameFor(w);
    for (const side of ['left', 'right']) {
      for (const h of [f.band + 150, f.band + 210, f.band + 420]) {
        const mid = throughPlace(f, h, side);
        const at = `${w} wide, board on the ${side}, ${h} tall`;
        assert.ok(mid.every(Number.isFinite), at);
        assert.deepEqual([mid[0], mid[1]].map(Math.round), [Math.round(f.rail[side]), 0], `${at}: in`);
        assert.deepEqual(mid.slice(-2).map(Math.round), [Math.round(f.rail[across(side)]), Math.round(h)], `${at}: out`);
        // it never runs under the board, the arrow beside it, or the words at its foot
        const inner = side === 'left' ? f.margin + f.board + f.reach : w - f.margin - f.board - f.reach;
        const path = widen(mid, f.half, 9);
        for (const edge of [path.left, path.right]) {
          for (let i = 0; i < edge.length; i += 2) {
            if (edge[i + 1] < f.band + 8) continue;
            assert.ok(side === 'left' ? edge[i] >= inner : edge[i] <= inner, `${at}: the road is under a board at ${edge[i]}, ${edge[i + 1]}`);
            assert.ok(edge[i] > -2 && edge[i] < w + 2, `${at}: the road leaves the page at ${edge[i]}`);
          }
        }
        // the pal stands on it, beside the board, with its lantern still on the page
        const [x, y] = pointAt(mid, farAt(mid, feetAt(f)));
        assert.ok(Math.abs(y - feetAt(f)) <= STEP && Math.abs(x - f.rail[across(side)]) < 2.5, `${at}: the pal stands at ${x}, ${y}`);
        assert.ok((side === 'left' ? w - x : x) > f.pal * 0.385, `${at}: its lantern hangs off the page`);
      }
    }
  }
});

test('there is room for the words on a board on the smallest phone, and a board is never wider than it can be read', () => {
  assert.ok(frameFor(320).board >= 210);
  assert.ok(frameFor(1366).board <= 430);
});
