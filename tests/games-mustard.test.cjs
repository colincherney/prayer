// Mustard Seed: how the garden slides, joins, grows, fills up, is taken back and is kept (src/games/mustard/rules.ts),
// what is said about it (words.ts), and what the screen shows of a garden that was left on the phone.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');
const { atHour, makeWorld, root } = require('./helpers/labsHarness.cjs');
const R = load('src/games/mustard/rules.ts');
const W = load('src/games/mustard/words.ts');
const { BACK, DIRS, PLOTS, SIDE, STAGES, TOP, TREE } = R;

/** A garden drawn as four rows: a number is a stage, a dot is a free plot. Ids go along the rows from 1. */
function garden(...rows) {
  const tiles = [];
  rows.forEach((row, r) =>
    row.split(/\s+/).forEach((v, c) => {
      if (v !== '.') tiles.push({ id: tiles.length + 1, at: r * SIDE + c, stage: Number(v) });
    }),
  );
  return { tiles, seed: 7, next: tiles.length + 1 };
}
/** The same the other way round, so that a wrong garden can be read in the failure. */
const drawn = tiles => Array.from({ length: SIDE }, (_, r) => Array.from({ length: SIDE }, (_, c) => tiles.find(t => t.at === r * SIDE + c)?.stage ?? '.').join(' '));
const playOf = (now, past = []) => ({ now, past, top: R.biggest(now), best: R.biggest(now), record: false });
/** What is in each plot, without the ids. */
const plain = g => [...g.tiles].sort((a, b) => a.at - b.at).map(t => `${t.at}:${t.stage}`).join(' ');

/** Everything that has to be true of a garden at any moment. */
function sound(g, where) {
  assert.ok(g.tiles.length >= 1 && g.tiles.length <= R.roomIn(g), `${where}: ${g.tiles.length} plants`);
  assert.equal(new Set(g.tiles.map(t => t.at)).size, g.tiles.length, `${where}: two plants in one plot`);
  assert.equal(new Set(g.tiles.map(t => t.id)).size, g.tiles.length, `${where}: two plants with one id`);
  for (const t of g.tiles) {
    assert.ok(Number.isInteger(t.at) && t.at >= 0 && t.at < R.sideOf(g) ** 2 && t.at !== g.stone, `${where}: plot ${t.at}`);
    assert.ok(Number.isInteger(t.stage) && t.stage >= 0 && t.stage <= TOP, `${where}: stage ${t.stage}`);
    assert.ok(t.id < g.next, `${where}: id ${t.id} is not below the next one, ${g.next}`);
  }
}

test('mustard: eleven stages, each with its words', () => {
  assert.equal(STAGES.length, 11);
  assert.equal(TOP, 10);
  assert.deepEqual(STAGES.map((_, i) => R.nameOf(i)), ['Seed', 'Cracked seed', 'Sprout', 'Seedling', 'Leafy stem', 'Little bush', 'Flowering bush', 'Sapling', 'Young tree', 'Great tree', 'Great tree full of birds']);
  for (const s of STAGES) {
    assert.match(s.a, /^an? [a-z ]+$/);
    assert.match(s.line, /^[A-Z].*\.$/);
    assert.ok(s.line.length <= 60, s.line);
    assert.ok(!/['"]/.test(s.line), `a straight quote in: ${s.line}`);
  }
  assert.equal(R.nameOf(TREE), 'Young tree');
  assert.equal(R.labelOf({ id: 1, at: 6, stage: 3 }), 'Seedling, row 2, column 3');
});

test('mustard: things slide all the way, in each of the four directions', () => {
  const g = garden('0 . . 2', '. 1 . .', '. . 3 .', '4 . . .');
  assert.deepEqual(drawn(R.slide(g, 'left').tiles), ['0 2 . .', '1 . . .', '3 . . .', '4 . . .']);
  assert.deepEqual(drawn(R.slide(g, 'right').tiles), ['. . 0 2', '. . . 1', '. . . 3', '. . . 4']);
  assert.deepEqual(drawn(R.slide(g, 'up').tiles), ['0 1 3 2', '4 . . .', '. . . .', '. . . .']);
  assert.deepEqual(drawn(R.slide(g, 'down').tiles), ['. . . .', '. . . .', '0 . . .', '4 1 3 2']);
  // the garden that was handed in is not touched
  assert.deepEqual(drawn(g.tiles), ['0 . . 2', '. 1 . .', '. . 3 .', '4 . . .']);
});

test('mustard: two of a kind join into the next kind, across gaps but never past something else', () => {
  assert.deepEqual(drawn(R.slide(garden('0 . . 0', '2 . 2 .', '1 3 . 1', '. . . .'), 'left').tiles), ['1 . . .', '3 . . .', '1 3 1 .', '. . . .']);
  assert.deepEqual(drawn(R.slide(garden('0 . . 5', '. . . .', '0 . . 4', '. . . 5'), 'up').tiles), ['1 . . 5', '. . . 4', '. . . 5', '. . . .']);
});

test('mustard: a plant joins at most once in a move', () => {
  // four of a kind make two, not one
  for (const [dir, want] of [['left', '1 1 . .'], ['right', '. . 1 1']]) assert.equal(drawn(R.slide(garden('0 0 0 0', '. . . .', '. . . .', '. . . .'), dir).tiles)[0], want, dir);
  // what has just been joined does not join again with the same kind waiting for it
  for (const [row, dir, want] of [
    ['0 0 1 .', 'left', '1 1 . .'],
    ['0 0 1 2', 'left', '1 1 2 .'],
    ['1 0 0 .', 'left', '1 1 . .'],
    ['. 1 0 0', 'right', '. . 1 1'],
    ['2 1 0 0', 'right', '. 2 1 1'],
  ]) {
    assert.equal(drawn(R.slide(garden(row, '. . . .', '. . . .', '. . . .'), dir).tiles)[0], want, `${row} ${dir}`);
  }
  // of three, the two nearest the edge they slide to join
  assert.equal(drawn(R.slide(garden('3 3 3 .', '. . . .', '. . . .', '. . . .'), 'left').tiles)[0], '4 3 . .');
  assert.equal(drawn(R.slide(garden('3 3 3 .', '. . . .', '. . . .', '. . . .'), 'right').tiles)[0], '. . 3 4');
  const down = R.slide(garden('6 . . .', '6 . . .', '6 . . .', '6 . . .'), 'down');
  assert.deepEqual(drawn(down.tiles), ['. . . .', '. . . .', '7 . . .', '7 . . .']);
  assert.equal(down.made.length, 2);
});

test('mustard: two of the greatest trees stand side by side', () => {
  const g = garden(`${TOP} ${TOP} . .`, `${TOP - 1} ${TOP - 1} . .`, '. . . .', '. . . .');
  assert.deepEqual(drawn(R.slide(g, 'left').tiles), [`${TOP} ${TOP} . .`, `${TOP} . . .`, '. . . .', '. . . .']);
});

test('mustard: when nothing can go that way, nothing happens and no seed is planted', () => {
  const play = playOf(garden('0 1 2 3', '. . . .', '. . . .', '. . . .'));
  assert.equal(R.move(play, 'left'), null);
  assert.equal(R.move(play, 'right'), null);
  assert.equal(R.move(play, 'up'), null);
  const step = R.move(play, 'down');
  assert.ok(step);
  assert.equal(step.play.now.tiles.length, 5);
  assert.equal(step.play.past.length, 1);
});

test('mustard: a move plants exactly one seed, in a plot that was free', () => {
  for (let seed = 0; seed < 200; seed++) {
    const g = { ...garden('0 . 1 .', '. 2 . .', '. . 1 .', '0 . . 3'), seed };
    for (const dir of DIRS) {
      const slid = R.slide(g, dir);
      const step = R.move(playOf(g), dir);
      const fresh = step.show.filter(t => t.how === 'seed');
      assert.equal(fresh.length, 1);
      assert.ok(fresh[0].stage === 0 || fresh[0].stage === 1);
      assert.ok(!slid.tiles.some(t => t.at === fresh[0].at), 'the plot was free');
      assert.equal(step.play.now.tiles.length, slid.tiles.length + 1);
      sound(step.play.now, `seed ${seed} ${dir}`);
    }
  }
});

test('mustard: where a seed lands comes from the garden’s own number, and from nothing else', () => {
  const g = garden('0 . . .', '. . . .', '. . . .', '. . . .');
  const where = seed => plain(R.move(playOf({ ...g, seed }), 'right').play.now);
  for (let seed = 0; seed < 40; seed++) assert.equal(where(seed), where(seed));
  const plots = new Map();
  let cracked = 0;
  const N = 6000;
  for (let seed = 0; seed < N; seed++) {
    const t = R.move(playOf({ ...g, seed: seed * 7919 }), 'right').show.find(x => x.how === 'seed');
    plots.set(t.at, (plots.get(t.at) ?? 0) + 1);
    if (t.stage === 1) cracked++;
  }
  // every free plot gets its share (400 each, give or take), the taken one never, and one seed in ten is cracked
  assert.equal(plots.size, PLOTS - 1);
  assert.ok(!plots.has(3));
  for (const [at, n] of plots) assert.ok(n > 300 && n < 500, `plot ${at} got ${n} of ${N}`);
  assert.ok(cracked > N * 0.08 && cracked < N * 0.12, `${cracked} of ${N} were cracked`);
});

test('mustard: a plant keeps its id for as long as it lives, so the drawing can follow it', () => {
  const g = garden('0 . 0 2', '. . . .', '5 . . .', '. . . 5');
  const step = R.move(playOf(g), 'left');
  const show = id => step.show.find(t => t.id === id);
  // the two seeds slide into the same plot and are gone; what they became is new, and stands there
  const grown = step.show.find(t => t.how === 'join');
  assert.deepEqual({ at: grown.at, stage: grown.stage }, { at: 0, stage: 1 });
  assert.deepEqual(show(1), { id: 1, at: 0, stage: 0, how: 'into', from: 0 });
  assert.deepEqual(show(2), { id: 2, at: 0, stage: 0, how: 'into', from: 2 });
  assert.ok(grown.id > 5 && !g.tiles.some(t => t.id === grown.id));
  // the others are the same plants in new places, and say where they came from
  assert.deepEqual(show(3), { id: 3, at: 1, stage: 2, how: 'stay', from: 3 });
  assert.deepEqual(show(4), { id: 4, at: 8, stage: 5, how: 'stay', from: 8 });
  assert.deepEqual(show(5), { id: 5, at: 12, stage: 5, how: 'stay', from: 15 });
  assert.deepEqual(step.made, [1]);
  // drawn in the order of their ids, each once
  const ids = step.show.map(t => t.id);
  assert.deepEqual(ids, [...new Set(ids)].sort((a, b) => a - b));
});

test('mustard: it says when something is bigger than before, here and ever', () => {
  const g = garden('2 2 . .', '. . . .', '. . . .', '. . . .');
  const step = (top, best) => R.move({ now: g, past: [], top, best, record: false }, 'left');
  assert.deepEqual([step(2, 2).grew, step(2, 2).first], [true, true]);
  assert.deepEqual([step(2, 7).grew, step(2, 7).first], [true, false]);
  // it was reached in this garden once already, before a move was taken back
  assert.deepEqual([step(3, 7).grew, step(3, 7).first], [false, false]);
  assert.equal(step(2, 2).play.best, 3);
  assert.equal(step(2, 7).play.best, 7);
});

test('mustard: it knows whether the best ever was grown in this garden, or only matched', () => {
  const g = garden('2 2 . .', '. . . .', '. . . .', '. . . .');
  const grow = best => R.move({ now: g, past: [], top: 2, best, record: false }, 'left').play;
  assert.equal(grow(2).record, true);
  assert.equal(grow(3).record, false, 'as big as the best is not a new best');
  assert.equal(grow(9).record, false);
  // it stays so for the rest of this garden, and a new garden starts without it
  const on = R.move(grow(2), 'right').play;
  assert.equal(on.record, true);
  assert.equal(R.takeBack(on).play.record, true);
  const next = R.plantAgain(on, 5).play;
  assert.equal(next.record, false);
  assert.equal(R.takeBack(next).play.record, false);
});

test('mustard: a garden is full only when no plot is free and no two of a kind touch', () => {
  const stuck = garden('0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 0');
  assert.equal(R.isFull(stuck), true);
  for (const dir of DIRS) assert.equal(R.move(playOf(stuck), dir), null);
  assert.equal(R.isFull(garden('0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 .')), false);
  assert.equal(R.isFull(garden('0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 1')), false, 'two in a row');
  assert.equal(R.isFull(garden('0 1 0 1', '1 0 1 0', '0 1 0 2', '1 0 1 2')), false, 'two in a column');
  // the same kind at the end of one row and the start of the next do not touch
  assert.equal(R.isFull(garden('0 1 2 3', '3 2 1 0', '0 1 2 3', '3 2 1 0')), true);
  // two of the greatest trees touching are not a move
  assert.equal(R.isFull(garden(`${TOP} ${TOP} 0 1`, '1 0 1 0', '0 1 0 1', '1 0 1 0')), true);
});

test('mustard: a move can be taken back, and the same move again brings the same seed', () => {
  const play = playOf(garden('0 . 0 2', '. 3 . .', '5 . . .', '. 1 . 1'));
  for (const dir of DIRS) {
    const step = R.move(play, dir);
    const back = R.takeBack(step.play);
    assert.equal(plain(back.play.now), plain(play.now));
    assert.deepEqual(back.play.now.tiles.map(t => t.id).sort(), play.now.tiles.map(t => t.id).sort(), 'the very same plants');
    assert.equal(back.play.past.length, 0);
    assert.equal(plain(R.move(back.play, dir).play.now), plain(step.play.now));
    // a plant that comes next never gets the id of one that was taken back
    const used = new Set(step.play.now.tiles.map(t => t.id));
    for (const t of R.move(back.play, dir).play.now.tiles) assert.ok(play.now.tiles.some(o => o.id === t.id) || !used.has(t.id), `id ${t.id} is used twice`);
  }
});

test('mustard: taken back, everything goes the way it came', () => {
  const play = playOf(garden('0 . 0 2', '. . . .', '. . . .', '. . . .'));
  const step = R.move(play, 'left');
  const back = R.takeBack(step.play);
  const of = id => back.show.find(t => t.id === id);
  // both seeds come out of the plot where they had joined
  assert.deepEqual(of(1), { id: 1, at: 0, stage: 0, how: 'stay', from: 0 });
  assert.deepEqual(of(2), { id: 2, at: 2, stage: 0, how: 'stay', from: 0 });
  assert.deepEqual(of(3), { id: 3, at: 3, stage: 2, how: 'stay', from: 1 });
  // the seed that had been planted shrinks away; the joined one is simply not there
  const planted = step.show.find(t => t.how === 'seed');
  assert.deepEqual(back.show.filter(t => t.how === 'away').map(t => t.id), [planted.id]);
  assert.equal(back.show.length, 4);
});

test('mustard: moves can be taken back one after another, to where they began', () => {
  let play = R.readPlay(null);
  const begin = plain(play.now);
  const seen = [begin];
  for (let i = 0, n = 0; n < 30; i++) {
    const step = R.move(play, DIRS[i % 4]);
    if (!step) continue;
    play = step.play;
    seen.push(plain(play.now));
    n++;
  }
  const best = play.best;
  while (seen.length > 1) {
    seen.pop();
    play = R.takeBack(play).play;
    assert.equal(plain(play.now), seen[seen.length - 1]);
    sound(play.now, 'taken back');
  }
  assert.equal(R.takeBack(play), null, 'there is nothing left to take back');
  // what was grown once has been grown
  assert.equal(play.best, best);
});

test('mustard: a new garden has two plain seeds, and the old one can be taken back', () => {
  const old = playOf(garden('0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 8'));
  const seen = new Set();
  for (let seed = 0; seed < 60; seed++) {
    const step = R.plantAgain(old, seed * 104729);
    assert.deepEqual(step.play.now.tiles.map(t => t.stage), [0, 0]);
    sound(step.play.now, `new garden ${seed}`);
    seen.add(plain(step.play.now));
    assert.equal(step.play.top, 0);
    assert.equal(step.play.best, 8);
    assert.equal(step.show.filter(t => t.how === 'away').length, PLOTS);
    assert.equal(new Set(step.show.map(t => t.id)).size, PLOTS + 2);
    const back = R.takeBack(step.play);
    assert.equal(plain(back.play.now), plain(old.now));
    assert.equal(back.play.top, 8);
  }
  assert.ok(seen.size > 30, `${seen.size} different gardens out of 60`);
});

test('mustard: only so many moves are kept, and they stay small enough to save every time', () => {
  let play = R.readPlay(null);
  let moves = 0;
  for (let i = 0; moves < BACK * 3; i++) {
    const step = R.isFull(play.now) ? R.plantAgain(play, i) : R.move(play, DIRS[i % 4]);
    if (step) {
      play = step.play;
      moves++;
    }
  }
  assert.equal(play.past.length, BACK);
  assert.ok(JSON.stringify(play).length < 16000, `${JSON.stringify(play).length} letters are saved after a move`);
});

test('mustard: whole gardens, played to the end', () => {
  const weight = g => g.tiles.reduce((sum, t) => sum + 2 ** t.stage, 0);
  let farthest = 0;
  for (let seed = 1; seed <= 25; seed++) {
    let play = R.plantAgain(R.readPlay(null), seed * 1000003).play;
    let n = 0;
    while (!R.isFull(play.now)) {
      assert.ok(++n < 20000, 'the garden never fills');
      // keeps things in the bottom left corner as long as it can
      const step = ['left', 'down', 'right', 'up'].map(dir => R.move(play, dir)).find(Boolean);
      assert.ok(step, 'a garden that is not full can be moved');
      const planted = step.show.find(t => t.how === 'seed');
      // joining loses nothing: what is there afterwards is what was there before and the new seed
      assert.equal(weight(step.play.now), weight(play.now) + 2 ** planted.stage);
      sound(step.play.now, `garden ${seed}, move ${n}`);
      // everything that was there is drawn once, and so is everything that is there now
      const drawnIds = new Set(step.show.map(t => t.id));
      assert.equal(drawnIds.size, step.show.length);
      for (const t of [...play.now.tiles, ...step.play.now.tiles]) assert.ok(drawnIds.has(t.id));
      assert.ok(step.play.best >= play.best && step.play.top >= R.biggest(step.play.now));
      play = step.play;
    }
    farthest = Math.max(farthest, R.biggest(play.now));
    for (const dir of DIRS) assert.equal(R.move(play, dir), null);
  }
  assert.ok(farthest >= 5, `the best garden only got to ${R.nameOf(farthest)}`);
});

test('mustard: a garden comes back just as it was saved', () => {
  let play = R.readPlay(null);
  for (let i = 0, n = 0; n < 60; i++) {
    const step = R.isFull(play.now) ? R.plantAgain(play, i) : R.move(play, DIRS[i % 4]);
    if (!step) continue;
    play = step.play;
    n++;
    assert.deepEqual(R.readPlay(JSON.parse(JSON.stringify(play))), play);
  }
});

test('mustard: with nothing saved there are two seeds in one row, and the first swipe along it joins them', () => {
  for (const nothing of [null, undefined, {}]) {
    const play = R.readPlay(nothing);
    sound(play.now, 'first garden');
    assert.deepEqual([play.top, play.best, play.past.length], [0, 0, 0]);
    for (const dir of ['left', 'right']) assert.deepEqual(R.move(play, dir).made, [1]);
    for (const dir of ['up', 'down']) assert.deepEqual(R.move(play, dir).made, []);
  }
});

test('mustard: whatever was saved, there is a garden to play in', () => {
  const good = R.move(R.readPlay(null), 'left').play;
  const tile = { id: 1, at: 0, stage: 0 };
  const nowOf = tiles => ({ ...good, best: 6, now: { ...good.now, tiles } });
  const broken = [
    [],
    'seeds',
    42,
    true,
    { now: null },
    { now: [] },
    { now: { tiles: {} } },
    nowOf([]),
    nowOf(null),
    nowOf([null]),
    nowOf([[1, 2, 3]]),
    nowOf([{ ...tile, at: 16 }]),
    nowOf([{ ...tile, at: -1 }]),
    nowOf([{ ...tile, at: 1.5 }]),
    nowOf([{ ...tile, at: '3' }]),
    nowOf([{ ...tile, stage: TOP + 1 }]),
    nowOf([{ ...tile, stage: -1 }]),
    nowOf([{ ...tile, stage: NaN }]),
    nowOf([{ ...tile, id: 0 }]),
    nowOf([{ at: 1, stage: 1 }]),
    nowOf([tile, { id: 2, at: 0, stage: 3 }]),
    nowOf([tile, { id: 1, at: 1, stage: 3 }]),
    nowOf(Array.from({ length: 17 }, (_, i) => ({ id: i + 1, at: i, stage: 0 }))),
  ];
  for (const raw of broken) {
    const play = R.readPlay(raw);
    sound(play.now, JSON.stringify(raw));
    assert.equal(play.now.tiles.length, 2, `a fresh garden for ${JSON.stringify(raw)}`);
    assert.ok(DIRS.some(dir => R.move(play, dir)));
    // the garden is lost, but not what was ever grown
    assert.equal(play.best, raw && raw.best === 6 ? 6 : 0);
  }
});

test('mustard: the rest of what was saved is mended, not trusted', () => {
  const tiles = [{ id: 90, at: 0, stage: 7, colour: 'red' }, { id: 4, at: 5, stage: 2 }];
  for (const junk of [undefined, null, 'x', -1, 1.5, 99, NaN, Infinity, {}, []]) {
    const play = R.readPlay({ now: { tiles, seed: junk, next: junk }, past: junk, top: junk, best: junk });
    sound(play.now, `junk ${String(junk)}`);
    assert.deepEqual(play.now.tiles, [{ id: 90, at: 0, stage: 7 }, { id: 4, at: 5, stage: 2 }]);
    assert.ok(play.now.next > 90);
    assert.deepEqual([play.top, play.best], [7, 7], 'it has grown at least what stands in it');
    assert.deepEqual(play.past, []);
    assert.ok(R.move(play, 'right'));
  }
  // moves can be taken back as far as the last one that makes sense
  const ok = [0, 5, 1, 0, 0, 2, 3, 0];
  for (const bad of [null, 'left', [], [9, 5, 1, 0, 0], [0, -5, 1, 0, 0], [0, 5, 1, 0], [0, 5, 1, 99, 0], [0, 5, 1, 0, 0, 1, 1, 0], [0, 5], { 0: 1 }]) {
    const play = R.readPlay({ now: { tiles, seed: 1, next: 200 }, past: [ok, bad, ok, ok], top: 7, best: 7 });
    assert.equal(play.past.length, 2, JSON.stringify(bad));
    const back = R.takeBack(R.takeBack(play).play);
    sound(back.play.now, 'taken back past something broken');
    assert.equal(R.takeBack(back.play), null);
  }
  // an id that an old move still holds is not given out again
  const play = R.readPlay({ now: { tiles, seed: 1, next: 1 }, past: [[0, 5, 700, 0, 0]], top: 7, best: 7 });
  assert.ok(play.now.next > 700);
});

/* ------------------------------ easy, medium and hard ------------------------------ */

const LEVELS = ['easy', 'medium', 'hard'];
const WAY = { l: 'left', u: 'up', r: 'right', d: 'down' };
/** Whole games from the very first garden of a level, a letter for each move. Those of Medium were played with the rules as they were before there were levels. */
const GAMES = {
  careless:
    'ldruuldrruldruldruuldrruldrulldruuldrruldruldruuldrruldrulldruuldruldrulldruuldrulddrulldruuldrulddruldruuldrruldrulldruuldrulddruldruuldrrulrlldruldr' +
    'ulddrulldruuldrruldrulldruuldrruldrllruudrrldr',
  medium:
    'dudurdrddddddldlllllddddddddllrllddlrdrldlldluuddudduddullldddddddlldrlllddlddldldlduuudlududldulllldldddddddluduluddldlddddldllddlddluldlduuuludlldld' +
    'ldddllllluuddudduululullulllullddlllllllllldlllldlddddlddudddulllululluulddduulddddlldlllllllddddllllludluuldldldlddlllulllddlududddlddlddlllrdrlrllrl' +
    'lrdlllddddldluddldddudlduuullluuuuuduuuddldlddlddlddudldldldllululldllulluldlldddldddllllllddduullldlddddldddldddlulddddllluududuulluluuullluuuuuluulu' +
    'llullllllluuldduudlddlulduuuuluulluluuurlllurlrlrrulrrlullluullrlllllulurlrrrruuuuuuurruluuuuuuuuluulllluulllduududullududulululllllulllduuddduddlluul' +
    'luuuuulurlrrrllururuullrrrrrrrruulurluuuluuulullullurlllluuuuulrllrlruluurrlurrlruuudluruuluuuluurrurlrluuurrrllruuluuulurlulrlrldlullddlulldlllldlldl' +
    'lluldllulllluuuullullluuuldullddldldlllddlddlldlllduddddldlddlllllldulluuuluuluduuullllllluludlududddulllullddududluldldddddlldududuulllldldlluldldddd' +
    'dldlduluulullllluuuuluululdlulludllullulluuluududlullldludluullllllullduldlluldudulduldudluuldldludddddlllududlduullldldldlddluldluu',
  easy:
    'dudurdlllrrrdurluuululuuuullllllllululluuululllluullulluluullluluullrluulllllllululllllluullllluulllllllllllllllulluuuuuuullllllllllllluuullllluulrllu' +
    'luruuulullllllluulluullullllllullluuuuuuurllllllluulrlllulullluullullduluuddududuuuuuduududludddddddddddddulluulurrrruulluuullluuuuuuullllllllllllullu' +
    'uuuuuuluuuullulurluruluuuurllurdlldllldldrllldlllllrldddddddldllllllllldlrldldddddddduddddddldddldlddrddldrldddddldrrllldrdllddddddddlldddddddddllllll' +
    'llldlddldrlddlldrldlldlldldlldddlllllllllllldlllldlldddlrldddddldddlrldldrdrldrrddlddrdldldrldlddddrdldddlldddddldllllddlrlddlrdlldldrdllllllldlldddll' +
    'ldddllllllllldllldlrlddlldrllddrrldlrllrrrddlldlddddrddrlldrrrlddlddddllrlldddrdrrldddrrrldddldddddlddlddlrlllddlldrllldddddddlldddddlllllddrldldddldd' +
    'dddddlllllldrrdddddddldlddllldllllllllllldddldldlrlddddllllllddlddlldllldlrlldlldrdlldldrdlllldlllllldrldlllldddlddddlldldldllddllldrllrrrrrldrdlddddl' +
    'rllrlldrrrlrrlrrdrdrddddrdddddrrrrlllddddddllldldddllllllrlllllllllddlllllllllldlllrdlrllrllldrrrrrdddddldddrrddrlddlddllllldrlldlllldlllddddddlllldll' +
    'ldlddllddddldddlddrdrrlllllllrlddlllldddldldddddrldldldddldrldldldrddrlddrrdrrrrddrrrdllldlllldrdddl',
  hard:
    'dudrurluduruuulrlluulluuuuuluuuuuuluururlruldulululldlululuulurllududdruuldldlllulllulurulurllrrulrllrrrrululullrurullrrrurrulluulrulrlrruruuluuuuulld' +
    'lurulururlrlrlulurlrurrrrrrrulrrlrllurururllrrrurrluuurulluuululdldlddrulurrlurullurrrurrrrrrrrrurrulddruurluluuluduuululuurlrlrrrrrrrrulllllllllululu' +
    'lrldddudulluululurlruuuuluulluruluuullulullluldluulluurluuluulluluulurulururlullrrruulruuluuruuurluurrururrrrlulurrlrlluurrrrurrrurllulluurururullulll' +
    'urlllurrrullururuululurlrlurruuluuullddduuuuulurrurrrrurllullrrurrrurulrrrrrururruruurlrlrulurruulrlullrlrluddululllulullulluuudlluluruldlullrluuluuul' +
    'uuuuullllullduddldluluuurulurllrluuurrruruuludulduluuullludurrlddddlluulluuddlullduldluruuluulruurrluullullddluluuldlduudrurulrluurrulrrruruluururrull' +
    'uluddluduuldlduuuuluuuudldudlddudrrlurllluurlrururuluruuululdllluruulrlrrlurluuuuuluurrlrlulduldllulurlluluulrluldlududluruluuululurruuurululurulururu' +
    'rrurlulrulrrulluuurluullrruuullruluuluurruruuululrrlllululullldlrlulluululudldllulllllrrluulddludlddldluuluuudullrdllururul',
};
/** Plays one of them from the start, looking at the garden after every move. */
function replay(level, moves, look = () => {}) {
  let play = R.readPlay(null, level);
  for (const letter of moves) {
    const step = R.move(play, WAY[letter]);
    assert.ok(step, 'every move in it moves something');
    look(step, play);
    play = step.play;
  }
  return play;
}

test('mustard levels: Medium is the game as it always was, move for move', () => {
  const end = [[0,0],[1,1],[2,2],[3,1],[4,5],[5,3],[6,1],[7,3],[8,0],[9,2],[10,7],[11,1],[12,2],[13,0],[14,4],[15,0]];
  const play = replay('medium', GAMES.careless);
  assert.deepEqual(play.now.tiles.map(t => [t.at, t.stage]).sort((a, b) => a[0] - b[0]), end);
  assert.equal(R.isFull(play.now), true);
  // and it is saved as it always was, with nothing new in it
  assert.deepEqual(Object.keys(play).sort(), ['best', 'now', 'past', 'record', 'top']);
  assert.deepEqual(Object.keys(play.now).sort(), ['next', 'seed', 'tiles']);
  assert.deepEqual(R.readPlay(JSON.parse(JSON.stringify(play))), play);
});

test('mustard levels: at each one the birds can be reached, from the very first garden', () => {
  for (const level of LEVELS) {
    const play = replay(level, GAMES[level], step => sound(step.play.now, level));
    assert.equal(play.best, TOP, level);
    assert.equal(play.record, true);
  }
});

test('mustard levels: each is as hard as its name', () => {
  const day = load('src/games/day.ts');
  const players = {
    'swipes at random': (play, n) => { const next = day.stream(n); for (;;) { const step = R.move(play, DIRS[Math.floor(next() * 4)]); if (step) return step; } },
    'keeps to a corner': play => ['left', 'down', 'right', 'up'].map(dir => R.move(play, dir)).find(Boolean),
  };
  for (const [name, player] of Object.entries(players)) {
    const far = LEVELS.map(level => {
      let sum = 0;
      for (let g = 1; g <= 10; g++) {
        let play = R.plantAgain(R.readPlay(null, level), g * 7919).play;
        for (let n = 0; !R.isFull(play.now); n++) {
          assert.ok(n < 20000, 'the garden never fills');
          play = { ...player(play, g * 31 + n).play, past: [] };
        }
        // (and so each of them can be lost)
        sum += R.biggest(play.now);
      }
      return sum / 10;
    });
    assert.ok(far[0] > far[1] + 0.7 && far[1] > far[2] + 0.5, `${name} gets to stage ${far.map(f => f.toFixed(1)).join(', ')}`);
  }
});

test('mustard levels: on Hard nothing stands on the stone, and nothing slides past it', () => {
  // the stone is in row 2, column 3
  const stony = (...rows) => ({ ...garden(...rows), stone: 6 });
  const row = (g, dir) => drawn(R.slide(g, dir).tiles)[1];
  assert.equal(row(stony('. . . .', '0 . . 0', '. . . .', '. . . .'), 'left'), '0 . . 0', 'two of a kind do not meet through it');
  assert.equal(row(stony('. . . .', '. 1 . 2', '. . . .', '. . . .'), 'right'), '. 1 . 2');
  assert.equal(row(stony('. . . .', '3 3 . 3', '. . . .', '. . . .'), 'left'), '4 . . 3');
  assert.deepEqual(drawn(R.slide(stony('. . 5 .', '. . . .', '. . . .', '. . 5 .'), 'down').tiles), ['. . 5 .', '. . . .', '. . . .', '. . 5 .']);
  assert.deepEqual(drawn(R.slide(stony('. . . .', '. . . .', '. . 2 .', '. . 2 .'), 'up').tiles), ['. . . .', '. . . .', '. . 3 .', '. . . .']);
  // fifteen plants fill it
  const full = stony('0 1 0 1', '1 0 . 0', '0 1 0 1', '1 0 1 0');
  assert.equal(R.isFull(full), true);
  assert.equal(R.isFull({ ...full, tiles: full.tiles.slice(1) }), false);
  let places = new Set();
  let play = R.readPlay(null, 'hard');
  for (let i = 0, n = 0; n < 900; i++) {
    const step = R.isFull(play.now) ? R.plantAgain(play, i * 7919) : R.move(play, DIRS[i % 4]);
    if (!step) continue;
    play = step.play;
    n++;
    sound(play.now, 'stony');
    assert.ok(R.STONES.includes(play.now.stone));
    assert.ok(!play.now.tiles.some(t => t.at === play.now.stone), 'something stands on the stone');
    places.add(play.now.stone);
  }
  assert.ok(places.size > 1, 'it is not always in the same place');
});

test('mustard levels: a move and a whole garden can be taken back at every one, and all of it comes back from the phone', () => {
  for (const level of LEVELS) {
    let play = R.readPlay(null, level);
    const seen = [play.now];
    for (let i = 0, n = 0; n < 60; i++) {
      const step = n % 25 === 24 ? R.plantAgain(play, n * 104729) : R.move(play, DIRS[i % 4]);
      if (!step) continue;
      play = step.play;
      seen.push(play.now);
      n++;
      assert.deepEqual(R.readPlay(JSON.parse(JSON.stringify(play)), level), play);
    }
    while (seen.length > 1) {
      seen.pop();
      play = R.takeBack(play).play;
      const was = seen[seen.length - 1];
      assert.deepEqual([plain(play.now), play.now.stone, play.now.side], [plain(was), was.stone, was.side], `${level}: the garden as it was, with its stone where it was`);
    }
  }
});

test('mustard levels: whatever was saved for a level, there is a garden of that level to play in', () => {
  const tile = (id, at, stage) => ({ id, at, stage });
  const hard = R.move(R.readPlay(null, 'hard'), 'left').play;
  for (const level of LEVELS) {
    const fresh = R.readPlay(null, level);
    assert.deepEqual(R.move(fresh, 'left').made, [1], 'the first swipe joins two');
    for (const raw of [undefined, 'x', 7, [], {}, { now: null }, { now: { tiles: [] } }, { now: { tiles: [tile(1, 25, 0)] } }, { now: { tiles: [tile(1, 0, 99)] } }]) assert.deepEqual(R.readPlay(raw, level), fresh, JSON.stringify(raw));
  }
  // what stands on the stone, or outside the bed, was never there
  assert.equal(R.readPlay({ ...hard, now: { ...hard.now, tiles: [tile(1, hard.now.stone, 3)] } }, 'hard').now.tiles.length, 2);
  assert.equal(R.readPlay({ now: { tiles: [tile(1, 24, 3)] } }, 'easy').now.tiles.length, 1);
  assert.equal(R.readPlay({ now: { tiles: [tile(1, 24, 3)] } }, 'medium').now.tiles.length, 2);
  // a stone that is nowhere, or in a corner, is where it was in the first garden
  for (const stone of [undefined, null, 0, 99, 'x', 5.5]) assert.equal(R.readPlay({ now: { tiles: [tile(1, 0, 1)], stone } }, 'hard').now.stone, 6);
  // moves of another kind of bed cannot be gone back to
  assert.equal(R.readPlay({ ...hard, past: [[0, 5, 1, 0, 0]] }, 'hard').past.length, 0);
  assert.equal(R.readPlay({ ...R.readPlay(null), past: [[0, 5, 1, 0, 0, 0, 6, -1]] }).past.length, 0);
  // an old save of Medium loads as it did, with no stone and no bigger bed
  const old = { now: { tiles: [tile(3, 4, 2), tile(5, 9, 6)], seed: 12, next: 9 }, past: [[0, 5, 1, 0, 0, 2, 3, 0]], top: 6, best: 8, record: false };
  assert.deepEqual(R.readPlay(old), old);
});

test('mustard levels: a full garden can go on in an easier bed, every plant in its place', () => {
  const medium = playOf(garden('0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 8'));
  const before = R.move(R.readPlay(null, 'easy'), 'left').play;
  const { play } = R.moveOver(medium, before);
  sound(play.now, 'moved over');
  assert.equal(R.sideOf(play.now), 5);
  for (const t of medium.now.tiles) assert.ok(play.now.tiles.some(o => R.placeOf(o.at, 5) === R.placeOf(t.at, 4) && o.stage === t.stage), R.placeOf(t.at));
  assert.equal(R.isFull(medium.now), true);
  assert.equal(R.isFull(play.now), false, 'there is room again');
  assert.deepEqual([play.best, play.top, play.record], [8, 8, false]);
  // what grew there before can be gone back to
  assert.equal(plain(R.takeBack(play).play.now), plain(before.now));
  assert.deepEqual(R.readPlay(JSON.parse(JSON.stringify(play)), 'easy'), play);
  // from Hard to Medium: the same plots without the stone
  const hard = playOf({ ...garden('0 1 0 1', '1 0 . 0', '0 1 0 1', '1 0 1 0'), stone: 6 });
  const lifted = R.moveOver(hard, R.readPlay(null)).play;
  assert.equal(plain(lifted.now), plain(hard.now));
  assert.deepEqual([lifted.now.stone, R.isFull(hard.now), R.isFull(lifted.now)], [undefined, true, false]);
  assert.deepEqual(R.EASIER, { medium: 'easy', hard: 'medium' });
});

test('mustard levels: what is said about them', () => {
  assert.deepEqual(Object.keys(W.LEVEL_SAYS), LEVELS);
  // (short enough for one line on the smallest phone with large letters)
  for (const line of Object.values(W.LEVEL_SAYS)) assert.ok(line.length <= 27 && line.endsWith('.'), line);
  assert.equal(W.shareText(8, 'x', 'hard'), 'I grew a mustard seed into a young tree, on Hard.\nx');
  assert.equal(W.shareText(8, 'x', 'easy'), 'I grew a mustard seed into a young tree, on Easy.\nx');
  assert.equal(W.shareText(8, 'x', 'medium'), W.shareText(8, 'x'));
  assert.match(W.gardenSaid(R.readPlay(null, 'hard').now), /^Your garden\. 2 of 15 plots are taken\. Row 1: all empty\. Row 2: empty, empty, the stone, empty\. Row 3: seed, empty, empty, seed\./);
  assert.match(W.gardenSaid(R.readPlay(null, 'easy').now), /^Your garden\. 2 of 25 plots are taken\..* Row 3: seed, empty, empty, empty, seed\. Row 4: all empty\. Row 5: all empty\.$/);
  // a new seed in the bigger bed is where it says it is
  const step = R.move(R.readPlay(null, 'easy'), 'left');
  const seed = step.show.find(t => t.how === 'seed');
  assert.ok(W.told(step, 'left').includes(`row ${Math.floor(seed.at / 5) + 1}, column ${(seed.at % 5) + 1}.`));
});

/* ------------------------------ the words ------------------------------ */

test('mustard: what happened in a move is said in words', () => {
  const told = (g, dir) => W.told(R.move(playOf(g), dir), dir);
  assert.match(told(garden('0 . . .', '. . . .', '. . . .', '. . . .'), 'right'), /^Everything slid right\. New: (cracked )?seed, row \d, column \d\.$/);
  assert.match(told(garden('1 1 . .', '. . . .', '. . . .', '. . . .'), 'left'), /^You grew a sprout\. New: /);
  // the same kind grown twice is said once, and the smallest thing comes first
  assert.match(told(garden('2 2 . .', '0 0 . .', '0 0 . .', '. . . .'), 'left'), /^You grew a cracked seed and a seedling\. New: /);
  assert.match(told(garden('2 2 . .', '0 0 . .', '5 5 . .', '. . . .'), 'left'), /^You grew a cracked seed, a seedling and a flowering bush\. New: /);
  assert.match(told(garden('8 3 2 1', '4 2 1 3', '1 5 2 4', '. 2 4 3'), 'left'), /The garden is full\.$/);
});

test('mustard: the whole garden can be heard, row by row', () => {
  assert.equal(
    W.gardenSaid(garden('0 . . 1', '. . . .', '8 10 . .', '. . . .')),
    'Your garden. 4 of 16 plots are taken. Row 1: seed, empty, empty, cracked seed. Row 2: all empty. Row 3: young tree, great tree full of birds, empty, empty. Row 4: all empty.',
  );
  // every plant is in it once, whatever is in the garden
  let play = R.readPlay(null);
  for (let i = 0, n = 0; n < 40; i++) {
    const step = R.isFull(play.now) ? R.plantAgain(play, i) : R.move(play, DIRS[i % 4]);
    if (!step) continue;
    play = step.play;
    n++;
    const rows = W.gardenSaid(play.now).split(/Row \d: /).slice(1);
    assert.equal(rows.length, SIDE);
    const names = rows.flatMap(row => (row.startsWith('all empty') ? Array(SIDE).fill('empty') : row.trim().replace(/\.$/, '').split(', ')));
    assert.deepEqual(names, Array.from({ length: PLOTS }, (_, at) => { const t = play.now.tiles.find(o => o.at === at); return t ? R.nameOf(t.stage).toLowerCase() : 'empty'; }));
  }
});

test('mustard: what is shared says what was grown, and where to get the app', () => {
  assert.equal(W.shareText(8, 'https://example.com/app'), 'I grew a mustard seed into a young tree.\nhttps://example.com/app');
  for (let s = 0; s <= TOP; s++) assert.ok(!/undefined|null/.test(W.shareText(s, 'x')));
});

test('mustard: the verse is the King James text', () => {
  // the two verses as they stand in the King James Version
  const v31 = 'Another parable put he forth unto them, saying, The kingdom of heaven is like to a grain of mustard seed, which a man took, and sowed in his field:';
  const v32 = 'Which indeed is the least of all seeds: but when it is grown, it is the greatest among herbs, and becometh a tree, so that the birds of the air come and lodge in the branches thereof.';
  assert.ok(`${v31} ${v32}`.endsWith(W.VERSE.text));
  assert.equal(W.VERSE.place, 'Matthew 13:31\u201332');
  assert.ok(W.SHORT_VERSE.text.startsWith('\u2026 the least of all seeds'));
  assert.ok(v32.endsWith(W.SHORT_VERSE.text.slice(2)));
});

test('mustard: a line is broken near its middle', () => {
  assert.equal(W.inTwo('Slide and join. A tiny seed becomes a great big tree.'), 'Slide and join. A tiny seed\nbecomes a great big tree.');
  assert.equal(W.inTwo('Seed'), 'Seed');
});

/* ------------------------------ the screen ------------------------------ */

const KEY = 'saint.games.mustard';
/** Opens the screen on a phone with this saved on it. Gives back the words on it, and the text that is saved afterwards. */
async function open(before, { presses = 0, more = {}, ...phone } = {}) {
  const storage = before === undefined ? {} : { [KEY]: typeof before === 'string' ? before : JSON.stringify(before) };
  for (const [what, value] of Object.entries(more)) storage[`${KEY}.${what}`] = JSON.stringify(value);
  const w = makeWorld({ width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty', tiny: true, storage, ...phone });
  let words = '';
  await atHour(9, async () => {
    const mod = w.load(path.join(root, 'src/app/games/mustard.tsx'));
    words = await w.mount('mustard', w.React.createElement(mod.default), { presses });
  });
  assert.deepEqual(w.problems, [], w.problems.join('\n'));
  return { words, saved: storage[KEY], storage };
}

test('mustard: the screen opens on the garden that was left, with the best ever beside it', async () => {
  const { words } = await open({ now: garden('3 1 . .', '0 . . .', '. . . .', '. . . .'), past: [], top: 3, best: 8 });
  assert.match(words, /So far: a seedling/);
  assert.match(words, /Best ever: a young tree/);
  assert.ok(!words.includes('The garden is full.'));
});

test('mustard: the first time, it says what to do', async () => {
  for (const before of [undefined, 'not JSON at all', '[]']) {
    const { words, saved } = await open(before);
    assert.match(words, /Two of a kind join and grow\./);
    assert.equal(saved, before, 'nothing is saved before anything has been done');
  }
});

test('mustard: a full garden says so, and what was grown; the verse comes with a tree', async () => {
  const bush = ['0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 5'];
  const tree = ['0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 8'];
  const end = async (rows, more) => (await open({ now: garden(...rows), past: [], top: 0, best: 0, ...more })).words;
  const small = await end(bush);
  for (const s of ['The garden is full.', 'That is not a bad problem.', 'You grew a little bush. A snail', 'Plant again', 'Share']) assert.ok(small.includes(s), s);
  assert.ok(!small.includes('Matthew'), 'no verse before there is a tree');
  assert.ok((await end(bush, { record: true })).includes('You grew a little bush, your biggest yet.'));
  const big = await end(tree);
  assert.ok(big.includes('You grew a young tree.') && big.includes('lodge in the branches thereof.') && big.includes('Matthew 13:32'));
});

test('mustard: whatever is pressed, a garden is saved that can be played on', async () => {
  const near = { now: garden('8 3 2 1', '4 2 1 3', '1 5 2 4', '. 2 4 3'), past: [], top: 8, best: 8 };
  const birds = { now: garden('9 1 . .', '9 2 . .', '. . . .', '. . . .'), past: [], top: 9, best: 9 };
  for (const before of [undefined, near, birds]) {
    for (const phone of [{}, { width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true }]) {
      const { saved } = await open(before, { presses: 16, ...phone });
      const play = R.readPlay(JSON.parse(saved));
      assert.deepEqual(play, JSON.parse(saved), 'it is read back just as it was saved');
      sound(play.now, 'saved by the screen');
    }
  }
});

test('mustard levels: the screen opens at the level that was picked, on the garden that waits there', async () => {
  const medium = { now: garden('3 1 . .', '0 . . .', '. . . .', '. . . .'), past: [], top: 3, best: 8 };
  const hard = { ...R.move(R.readPlay(null, 'hard'), 'left').play, best: 6 };
  const at = async more => (await open(medium, { more })).words;
  assert.match(await at({}), /Medium.*Best ever: a young tree/s);
  assert.match(await at({ level: 'hard', hard }), /Hard.*So far: a cracked seed.*Best on Hard: a flowering bush/s);
  assert.match(await at({ level: 'easy' }), /Easy.*Two of a kind join and grow\./s);
  // whatever is not a level is Medium
  for (const level of ['x', 3, null, {}]) assert.match(await at({ level }), /Medium.*Best ever: a young tree/s);
  const full = { now: { ...garden('0 1 0 1', '1 0 . 0', '0 1 0 1', '1 0 1 5'), stone: 6 }, past: [], top: 5, best: 5 };
  assert.match(await at({ level: 'hard', hard: full }), /The garden is full\..*Lift the stone/s);
  assert.match((await open({ ...medium, now: garden('0 1 0 1', '1 0 1 0', '0 1 0 1', '1 0 1 5') })).words, /The garden is full\..*A bigger bed/s);
});

test('mustard levels: playing at one level leaves the gardens of the others as they were', async () => {
  const medium = { now: garden('3 1 . .', '0 . . .', '. . . .', '. . . .'), past: [], top: 3, best: 3, record: false };
  // (every button is pressed, the levels among them: whatever level it ends at, each garden has to be one of its own kind)
  for (const level of LEVELS) {
    const { storage } = await open(medium, { presses: 24, more: { level } });
    for (const l of LEVELS) {
      const raw = storage[l === 'medium' ? KEY : `${KEY}.${l}`];
      if (!raw) continue;
      const play = R.readPlay(JSON.parse(raw), l);
      assert.deepEqual(play, JSON.parse(raw), `${l} is read back just as it was saved`);
      sound(play.now, l);
    }
  }
});

test('mustard levels: the shelf on the Me tab shows the biggest of all three', () => {
  const S = load('src/games/shelf/rules.ts');
  const shelf = mustard => S.readGathered({ mustard }).n.mustard;
  const medium = playOf(garden('3 1 . .', '0 . . .', '. . . .', '. . . .'));
  assert.equal(shelf(medium), 3);
  assert.equal(shelf({ ...medium, ever: 7 }), 7);
  assert.equal(shelf({ ...medium, ever: 2 }), 3);
  for (const ever of [null, -1, 99, 'x', 2.5]) assert.equal(shelf({ ...medium, ever }), 3);
  // Medium's garden does not forget it, whatever happens there
  const known = R.readPlay({ ...medium, ever: 7 });
  for (const step of [R.move(known, 'right'), R.plantAgain(known, 3), R.takeBack(R.move(known, 'right').play)]) assert.equal(step.play.ever, 7);
});
