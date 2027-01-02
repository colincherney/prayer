// What is drawn again, and how often: the things that are easy to lose without anybody noticing, because the screen looks
// just the same.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const babel = require('@babel/core');

const { load, root } = require('./helpers/gamesLoad.cjs');

test('a room that comes in again keeps every part that has not changed', () => {
  const { same } = load('src/games/party/live.ts');
  const room = { code: 'KTRW', round: 2, players: [{ id: 'a', score: 0 }, { id: 'b', score: 100 }], stage: { at: 'ask', picks: { a: 1 } } };
  const copy = more => ({ ...JSON.parse(JSON.stringify(room)), ...more });
  assert.equal(same(room, copy()), room, 'nothing new: the very same room');
  const next = same(room, copy({ stage: { at: 'ask', picks: { a: 1, b: 0 } } }));
  assert.notEqual(next, room);
  assert.equal(next.players, room.players, 'nobody\u2019s seat is drawn again for an answer');
  assert.deepEqual(next, copy({ stage: { at: 'ask', picks: { a: 1, b: 0 } } }), 'and it says just what came in');
  for (const more of [{ players: [] }, { players: [room.players[0]] }, { stage: null }, { round: undefined }, { players: { 0: 'a' } }, { extra: 1 }]) assert.deepEqual(same(room, copy(more)), copy(more));
  const { round, ...without } = copy();
  assert.deepEqual(same(room, without), without, 'something that has gone is gone');
  assert.equal(same(null, room), room);
});

// React Compiler leaves a whole component out, without a word, for one comment that silences a lint rule in it, or for a
// `finally`. These are the ones that cost the most when it does.
const COMPILED = {
  'src/app/(tabs)/me.tsx': ['MeContent'],
  'src/components/saint/BiblePassageReader.tsx': ['BiblePassageReader'],
  'src/games/party/ui/QuestionStage.tsx': ['QuestionStage'],
  'src/games/party/ui/Seat.tsx': ['Seat'],
  'src/games/whoami/parts.tsx': ['Name'],
};
for (const [file, names] of Object.entries(COMPILED)) {
  test(`${names.join(', ')} in ${path.basename(file)} only draws what has changed`, () => {
    const done = new Set();
    const logEvent = (_file, event) => void (event.kind === 'CompileSuccess' && done.add(event.fnName));
    babel.transformSync(fs.readFileSync(path.join(root, file), 'utf8'), {
      filename: path.join(root, file), babelrc: false, configFile: false, code: false,
      parserOpts: { plugins: ['typescript', 'jsx'] },
      plugins: [[require.resolve('babel-plugin-react-compiler'), { target: '19', panicThreshold: 'none', logger: { logEvent } }]],
    });
    for (const name of names) assert.ok(done.has(name), `${name} is compiled`);
  });
}
