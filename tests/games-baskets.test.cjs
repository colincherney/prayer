// Four Baskets: the rules of a pick and a spill, easy, medium and hard, which puzzle comes next, what is kept, what is
// shared, that every word of every puzzle fits its loaf and its label on any phone, and that the real screen gets to both
// of its endings.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { makeWorld, atHour } = require('./helpers/labsHarness.cjs');

const R = load('src/games/baskets/rules.ts');
const T = load('src/games/baskets/table.ts');
const W = load('src/games/baskets/words.ts');
const F = load('src/games/baskets/fit.ts');
const L = load('src/games/baskets/letters.ts');
const { BASKETS } = load('src/games/packs/baskets.ts');

const A = { baskets: [
  { name: 'On the ark', words: ['Raven', 'Dove', 'Lion', 'Sheep'] },
  { name: 'Fruit of the Spirit', words: ['Love', 'Joy', 'Peace', 'Patience'] },
  { name: 'Gospels', words: ['Matthew', 'Mark', 'Luke', 'John'] },
  { name: 'Plagues of Egypt', words: ['Frogs', 'Hail', 'Locusts', 'Darkness'] },
] };
/** About as hard to fit as a real puzzle gets. */
const LONG = { baskets: [
  { name: 'Letters that Paul took the time to write', words: ['Thessalonians', 'Philippians', 'Colossians', 'Ephesians'] },
  { name: 'Kings, and not a modest one among them', words: ['Nebuchadnezzar', 'Ahasuerus', 'Solomon', 'Belshazzar'] },
  { name: 'Gifts', words: ['Frankincense', 'Gold', 'Myrrh', 'Doves'] },
  { name: 'Places to get very wet, or very lost', words: ['Mount Sinai', 'Mediterranean', 'Jordan', 'Red Sea'] },
] };
/** The longest the rules in types.ts allow, all at once. No puzzle is like this. */
const WORST = { baskets: [0, 1, 2, 3].map(i => ({ name: `${i} A name as long as a name may ever be, ok`, words: ['Nebuchadnezzar', 'Commandmentary', 'Good Samaritan', 'WWWWWWWWWWWWWW'] })) };
const numbered = n => ({ baskets: [0, 1, 2, 3].map(b => ({ name: `Basket ${b}`, words: [0, 1, 2, 3].map(w => `w${n}x${b}${w}`) })) });

const fresh = () => R.newGame(A, 1);
const spill = (game, ...picks) => picks.reduce((g, p) => R.putIn(g, p).game, game);
// five different wrong fours
const WRONG = [[0, 1, 4, 5], [0, 1, 4, 6], [0, 1, 4, 7], [0, 4, 8, 12], [1, 5, 9, 13]];
/** More than any level allows. None of them has three that belong together. */
const MANY = [...WRONG.slice(0, 3), ...[[2, 3, 4, 5], [2, 3, 4, 6], [2, 3, 4, 7], [0, 1, 12, 13], [0, 1, 12, 14], [0, 1, 12, 15]]];
const LEVELS = ['easy', 'medium', 'hard'];

/* ------------------------------ a pick ------------------------------ */

test('four that belong together fill their basket, in any order', () => {
  for (const pick of [[4, 5, 6, 7], [7, 4, 6, 5]]) {
    const { game, verdict } = R.putIn(fresh(), pick);
    assert.deepEqual(verdict, { is: 'basket', basket: 1 });
    assert.deepEqual(game.filled, [1]);
    assert.equal(game.cloth.length, 12);
    assert.ok(game.cloth.every(at => R.basketOf(at) !== 1));
    assert.deepEqual(game.spilled, []);
  }
});

test('the loaves that are left keep their order when a basket is filled', () => {
  const before = fresh();
  const after = R.putIn(before, [0, 1, 2, 3]).game;
  assert.deepEqual(after.cloth, before.cloth.filter(at => at > 3));
});

test('three of the four is close, anything less is not', () => {
  assert.equal(R.check(fresh(), [0, 1, 2, 4]).is, 'close');
  assert.equal(R.check(fresh(), [15, 2, 14, 13]).is, 'close');
  assert.equal(R.check(fresh(), [0, 1, 4, 5]).is, 'no');
  assert.equal(R.check(fresh(), [0, 1, 4, 8]).is, 'no');
  assert.equal(R.check(fresh(), [0, 4, 8, 12]).is, 'no');
});

test('the same wrong four is a spill only once, whatever order it is tapped in', () => {
  const once = R.putIn(fresh(), [0, 1, 2, 4]);
  assert.equal(once.verdict.is, 'close');
  assert.equal(once.game.spilled.length, 1);
  const twice = R.putIn(once.game, [4, 2, 0, 1]);
  assert.equal(twice.verdict.is, 'again');
  assert.equal(twice.game, once.game, 'nothing has changed');
  // another wrong four is another spill
  assert.equal(R.putIn(once.game, [0, 1, 3, 4]).game.spilled.length, 2);
});

test('a pick that is not four different loaves from the cloth does nothing', () => {
  const game = R.putIn(fresh(), [0, 1, 2, 3]).game;
  for (const pick of [[], [4], [4, 5, 6], [4, 5, 6, 7, 8], [4, 4, 5, 6], [0, 1, 2, 3], [0, 4, 5, 6], [4, 5, 6, 99], [4, 5, 6, NaN]]) {
    const out = R.putIn(game, pick);
    assert.equal(out.verdict.is, 'nothing', JSON.stringify(pick));
    assert.equal(out.game, game);
  }
});

test('five spills end it, and nothing can be put in after that', () => {
  const four = spill(fresh(), ...WRONG.slice(0, 4));
  assert.equal(R.isOver(four), false);
  const five = spill(four, WRONG[4]);
  assert.equal(five.spilled.length, R.SPILLS.medium);
  assert.equal(R.isOver(five), true);
  assert.equal(R.isWon(five), false);
  assert.equal(R.check(five, [0, 1, 2, 3]).is, 'nothing');
  assert.deepEqual(R.unfilled(five), [0, 1, 2, 3]);
});

test('all four baskets win it, even after four spills', () => {
  let game = spill(fresh(), ...WRONG.slice(0, 4));
  for (const b of [3, 1, 0, 2]) game = R.putIn(game, [0, 1, 2, 3].map(w => b * 4 + w)).game;
  assert.equal(R.isWon(game), true);
  assert.equal(R.isOver(game), true);
  assert.deepEqual(game.filled, [3, 1, 0, 2]);
  assert.deepEqual(game.cloth, []);
});

/* ------------------------------ the cloth ------------------------------ */

test('the same seed lays the same cloth, and other seeds lay others', () => {
  assert.deepEqual(R.newGame(A, 7), R.newGame(A, 7));
  const cloths = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const { cloth } = R.newGame(A, seed);
    assert.deepEqual([...cloth].sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i));
    cloths.add(cloth.join());
  }
  assert.ok(cloths.size > 195, `${cloths.size} different cloths from 200 seeds`);
});

test('no row is a whole basket, and a shuffle always changes something', () => {
  for (let seed = 0; seed < 400; seed++) {
    for (const start of [R.newGame(A, seed).cloth, R.newGame(A, seed).cloth.filter(at => at > 3), R.newGame(A, seed).cloth.filter(at => at > 7)]) {
      const next = R.shuffled(A, start, seed + 1);
      assert.notDeepEqual(next, start);
      assert.deepEqual([...next].sort((a, b) => a - b), [...start].sort((a, b) => a - b));
      for (const cloth of [next]) for (let r = 0; r < cloth.length; r += 4) assert.ok(new Set(cloth.slice(r, r + 4).map(R.basketOf)).size > 1, `seed ${seed}: row ${r / 4}`);
    }
    // the last four are one basket whatever happens: they still change places
    const last = [12, 13, 14, 15];
    assert.notDeepEqual(R.shuffled(A, last, seed), last);
  }
});

/* ------------------------------ which puzzle ------------------------------ */

test('a puzzle is known by its words, not by its place in the list', () => {
  const pool = Array.from({ length: 300 }, (_, i) => numbered(i));
  assert.equal(new Set(pool.map(R.idOf)).size, 300);
  assert.equal(R.idOf(A), R.idOf(JSON.parse(JSON.stringify(A))));
  assert.notEqual(R.idOf(A), R.idOf({ baskets: [A.baskets[1], A.baskets[0], A.baskets[2], A.baskets[3]] }), 'what was saved counts on the order');
  assert.equal(new Set(BASKETS.map(R.idOf)).size, BASKETS.length, 'no two puzzles in the app are the same');
});

test('no puzzle comes again until they have all been played, and never twice running', () => {
  const pool = Array.from({ length: 12 }, (_, i) => numbered(i));
  let played = [];
  const order = [];
  for (let n = 0; n < 60; n++) {
    const next = R.deal(pool, played, n * 31 + 5);
    order.push(next.game.id);
    played = R.addPlayed(next.played, next.game.id);
  }
  for (let i = 1; i < order.length; i++) assert.notEqual(order[i], order[i - 1], `puzzle ${i} is the one before it`);
  assert.equal(new Set(order.slice(0, 12)).size, 12, 'the first twelve are all different');
  // after that they go round again: each later round leaves none out either
  for (let from = 12; from + 11 <= order.length; from += 11) assert.equal(new Set(order.slice(from, from + 11)).size, 11);
});

test('a puzzle the server adds is played before any old one comes back', () => {
  const pool = [numbered(1), numbered(2)];
  const played = pool.map(R.idOf);
  assert.equal(R.deal([...pool, numbered(3)], played, 9).game.id, R.idOf(numbered(3)));
});

test('one puzzle alone can be played again, and no puzzles at all is not an error', () => {
  const only = R.deal([A], [R.idOf(A)], 3);
  assert.equal(only.game.id, R.idOf(A));
  assert.equal(R.deal([], [], 3), null);
  assert.equal(R.opening([], { played: [], now: null }, 3), null);
});

test('a puzzle left half done is still on the table; a finished or a missing one is not', () => {
  const pool = [numbered(1), A, numbered(2)];
  const half = R.putIn(spill(fresh(), WRONG[0]), [0, 1, 2, 3]).game;
  const back = R.opening(pool, { played: ['x'], now: half }, 4);
  assert.deepEqual(back.game, half);
  assert.equal(back.item, A);
  assert.deepEqual(back.played, ['x']);
  const lost = spill(fresh(), ...WRONG);
  const done = { played: [lost.id], now: lost };
  for (let seed = 0; seed < 20; seed++) assert.notEqual(R.opening(pool, done, seed).game.id, lost.id);
  const gone = R.opening([numbered(1)], { played: [], now: half }, 4);
  assert.equal(gone.game.id, R.idOf(numbered(1)));
  assert.deepEqual(gone.game.filled, []);
});

/* ------------------------------ easy, medium, hard ------------------------------ */

/** Somebody who knows the answers but is clumsy: this many spills first, and then every basket. */
const bot = (item, level, clumsy) => [0, 1, 2, 3].reduce((g, b) => R.putIn(g, [0, 1, 2, 3].map(w => b * 4 + w)).game, spill(R.newGame(item, 5, level), ...MANY.slice(0, clumsy)));

test('every level can be won and lost, by the same rules', () => {
  for (const level of LEVELS) {
    const most = R.SPILLS[level];
    for (const item of [A, ...BASKETS.slice(0, 20)]) {
      assert.equal(R.isWon(bot(item, level, 0)), true);
      assert.equal(R.isWon(bot(item, level, most - 1)), true, `${level}: won after ${most - 1} spills`);
      const lost = bot(item, level, most);
      assert.equal(R.isWon(lost), false);
      assert.equal(lost.spilled.length, most);
      assert.deepEqual(lost.filled, [], 'nothing can be put in after that');
    }
  }
  assert.ok(R.SPILLS.easy > R.SPILLS.medium && R.SPILLS.medium > R.SPILLS.hard && R.SPILLS.hard > 1);
});

test('medium is the game as it was: five spills, the same puzzles in the same order, and no name given', () => {
  assert.equal(R.SPILLS.medium, 5);
  const graded = BASKETS.map((b, i) => ({ ...b, level: (i % 3) + 1 }));
  for (let seed = 0; seed < 40; seed++) assert.deepEqual(R.deal(graded, [], seed), R.deal(graded, [], seed, 'medium'));
  const seen = new Set();
  let played = [];
  for (let i = 0; i < graded.length; i++) {
    const next = R.deal(graded, played, i);
    seen.add(next.item.level);
    played = R.addPlayed(next.played, next.game.id);
  }
  assert.equal(new Set(played).size, graded.length);
  assert.deepEqual([...seen].sort(), [1, 2, 3], 'medium takes them all');
  assert.equal(R.namedIn(fresh()), null);
  assert.equal(W.spillCount(fresh()), 'No spills');
});

test('easy and hard get the puzzles that suit them, and what was played at another level is not forgotten', () => {
  const graded = Array.from({ length: 90 }, (_, i) => ({ ...numbered(i), level: (i % 3) + 1 }));
  const medium = Array.from({ length: 9 }, (_, i) => R.deal(graded, [], i).game.id);
  for (const [level, wanted] of [['easy', [1, 2]], ['hard', [2, 3]]]) {
    let played = [...new Set(medium)];
    const before = played.length;
    for (let n = 0; n < 150; n++) {
      const next = R.deal(graded, played, n * 13 + 1, level);
      assert.ok(wanted.includes(next.item.level), `${level} got a ${next.item.level}`);
      assert.equal(next.game.level, level);
      assert.ok(R.suits(graded, next.item, level));
      assert.notEqual(next.game.id, played[played.length - 1]);
      played = R.addPlayed(next.played, next.game.id);
    }
    const others = medium.filter(id => !wanted.includes(graded.find(p => R.idOf(p) === id).level));
    assert.ok(before && others.every(id => played.includes(id)), 'those of the other level are still counted as played');
  }
  // too few of a level: all of them, so that it never runs dry
  const few = Array.from({ length: 10 }, (_, i) => ({ ...numbered(i), level: 1 }));
  assert.ok(R.deal(few, [], 3, 'hard'));
});

test('easy always has the name of one basket, until only four are left', () => {
  let t = T.layTable(R.newGame(A, 1, 'easy'));
  assert.deepEqual(T.linesOn(t, A), ['Tap four. Look for: On the ark', 'Look for: On the ark']);
  assert.deepEqual(T.linesOn(T.tap(t, 9), A), ['Look for: On the ark']);
  // another basket is filled first: the same name stays
  t = T.intoBasket(tapAll(t, 8, 9, 10, 11)).table;
  assert.equal(R.namedIn(t.game), 0);
  assert.match(T.linesOn(t, A)[0], /^That is a basket. Three to go. Look for: On the ark$/);
  t = T.intoBasket(tapAll(t, 0, 1, 2, 4)).table;
  assert.deepEqual(T.linesOn(t, A)[0], 'So close. Look for: On the ark');
  t = T.intoBasket(tapAll(t, 0, 1, 2, 3)).table;
  assert.equal(R.namedIn(t.game), 1);
  t = T.intoBasket(tapAll(t, 4, 5, 6, 7)).table;
  assert.equal(R.namedIn(t.game), null, 'the last four are all there is');
  assert.deepEqual(T.linesOn(t, A), ['Only four left. You know what to do.']);
  for (const level of ['medium', 'hard']) assert.equal(R.namedIn(R.newGame(A, 1, level)), null);
});

test('easy has room for what has to be heard: the last warning and the end stand there by themselves', () => {
  let t = T.layTable(R.newGame(A, 1, 'easy'));
  const most = R.SPILLS.easy;
  const wrong = [];
  for (let a = 0; a < 4; a++) for (let b = 4; b < 8; b++) for (let c = 8; c < 12; c++) wrong.push([a, b, c, 12]);
  for (let n = 1; n <= most; n++) {
    t = T.intoBasket(tapAll(t, ...wrong[n - 1])).table;
    assert.equal(t.game.spilled.length, n);
    const lines = T.linesOn(t, A);
    if (n === most - 1) assert.deepEqual(lines, [t.said], `spill ${n} of ${most}`);
    else if (n < most) assert.ok(lines.every(l => l.includes('On the ark')), lines.join());
  }
});

test('hard never says that it was close', () => {
  let t = T.layTable(R.newGame(A, 1, 'hard'));
  for (const pick of [[0, 1, 2, 4], [0, 1, 2, 5], [0, 1, 2, 6]]) {
    const out = T.intoBasket(tapAll(t, ...pick));
    assert.equal(out.verdict.is, 'close');
    assert.doesNotMatch(out.table.said, /close|nearly|three (are|out)|lost sheep/i);
    t = out.table;
  }
  assert.match(t.said, /^That is three. Watch the rest/);
  assert.equal(R.isOver(t.game), true);
});

test('what is said about each level is so', () => {
  const COUNTED = { eight: 8, five: 5, three: 3 };
  for (const level of LEVELS) {
    const says = W.LEVEL_SAYS[level];
    assert.ok(L.wideOf(says) * 15 <= 320 - 40, `"${says}" takes more than one line on a small phone`);
    assert.equal(COUNTED[says.match(/^(\w+) spills/)[1].toLowerCase()], R.SPILLS[level]);
  }
  assert.equal(W.spillCount(R.newGame(A, 1, 'hard')), 'No spills, Hard');
  assert.equal(W.spillCount(spill(R.newGame(A, 1, 'easy'), WRONG[0])), '1 of 8 spills, Easy');
  assert.match(W.shareText(endings('hard').won[1], 'u'), /^Four Baskets, Hard, one spill\n/);
  assert.match(W.shareText(endings('easy').lost[0], 'u'), /^Four Baskets, Easy. Eight spills, and the rest sorted themselves.\n/);
  assert.match(W.shareText(endings().won[0], 'u'), /^Four Baskets, no spills\n/);
});

test('before the first pick any level can be chosen; after that it can only get easier, and nothing is taken away', () => {
  const t = T.layTable(R.newGame(A, 1, 'medium'));
  assert.equal(T.isFresh(t), true);
  assert.equal(T.isFresh(T.tap(t, 3)), false);
  for (const level of LEVELS) assert.deepEqual(T.atLevel(t, level).game, { ...t.game, level });
  let hard = T.intoBasket(tapAll(T.atLevel(t, 'hard'), 0, 1, 4, 5)).table;
  hard = T.intoBasket(tapAll(hard, 8, 9, 10, 11)).table;
  assert.equal(T.atLevel(hard, 'easy'), hard, 'it has begun');
  const medium = T.ease(hard);
  assert.deepEqual(medium.game, { ...hard.game, level: 'medium' });
  assert.ok(W.EVERY_LINE.includes(medium.said));
  const easy = T.ease(medium);
  assert.deepEqual(easy.game, { ...hard.game, level: 'easy' });
  assert.match(T.linesOn(easy, A)[0], /^Easy it is. Look for: On the ark$/);
  assert.equal(T.ease(easy), easy, 'there is nothing easier');
  // it goes on from there, and is kept
  const end = [0, 1, 3].reduce((x, b) => T.intoBasket(tapAll({ ...x, picked: [] }, ...[0, 1, 2, 3].map(w => b * 4 + w))).table, easy);
  assert.equal(R.isWon(end.game), true);
  assert.deepEqual(R.readKept(JSON.parse(JSON.stringify({ played: [], now: easy.game }))).now, easy.game);
  // not when it is over, nor for the last four
  const over = spill(R.newGame(A, 1, 'hard'), ...MANY.slice(0, 3));
  assert.equal(R.easier(over), null);
  assert.equal(R.easier(R.putIn(R.putIn(R.putIn(R.newGame(A, 1, 'hard'), [0, 1, 2, 3]).game, [4, 5, 6, 7]).game, [8, 9, 10, 11]).game), null);
});

test('a game that was saved before there were levels is a medium one', () => {
  const half = R.putIn(spill(fresh(), ...WRONG.slice(0, 4)), [0, 1, 2, 3]).game;
  const { level, ...old } = JSON.parse(JSON.stringify(half));
  assert.equal(level, 'medium');
  assert.deepEqual(R.readKept({ played: [], now: old }).now, half);
  assert.deepEqual(R.readKept({ played: [], now: { ...old, level: 'nightmare' } }).now, half);
  // a hard one never comes back with more spills than it allows
  assert.equal(R.readKept({ played: [], now: { ...old, level: 'hard' } }).now.spilled.length, 3);
});

/* ------------------------------ what was saved ------------------------------ */

test('what is kept comes back just as it was', () => {
  const half = R.putIn(spill(fresh(), WRONG[0], [0, 1, 2, 4]), [4, 5, 6, 7]).game;
  const kept = { played: ['a', 'b'], now: half };
  assert.deepEqual(R.readKept(JSON.parse(JSON.stringify(kept))), kept);
  const lost = { played: [], now: spill(fresh(), ...WRONG) };
  assert.deepEqual(R.readKept(JSON.parse(JSON.stringify(lost))), lost);
});

test('anything else that was saved is dropped, and never throws', () => {
  const good = JSON.parse(JSON.stringify(R.putIn(fresh(), [4, 5, 6, 7]).game));
  const bad = [
    null, undefined, 0, 7, '', 'x', true, [], [1, 2], {}, { now: null }, { now: 'x' }, { now: [] }, { now: {} }, { now: { id: 5 } }, { now: { id: '' } },
    { now: { ...good, id: undefined } },
    { now: { ...good, filled: [1, 1] } },
    { now: { ...good, filled: [4] } },
    { now: { ...good, filled: [-1] } },
    { now: { ...good, filled: [0.5] } },
    { now: { ...good, filled: 'no' } },
    { now: { ...good, filled: [] } },
    { now: { ...good, filled: [0] } },
    { now: { ...good, filled: [0, 1, 2, 3, 0] } },
    { now: { ...good, cloth: [] } },
    { now: { ...good, cloth: good.cloth.slice(1) } },
    { now: { ...good, cloth: [...good.cloth.slice(1), good.cloth[1]] } },
    { now: { ...good, cloth: [...good.cloth.slice(1), 99] } },
    { now: { ...good, cloth: [...good.cloth.slice(1), 4] } },
    { now: { ...good, cloth: good.cloth.map(String) } },
    { now: { ...good, cloth: { 0: 1 } } },
  ];
  for (const raw of bad) {
    const kept = R.readKept(raw);
    assert.equal(kept.now, null, JSON.stringify(raw));
    assert.deepEqual(kept.played, []);
    assert.ok(R.opening([A], kept, 2), 'there is still something to play');
  }
  assert.deepEqual(R.readKept({ played: ['a', 3, null, 'b', 'a'], now: good }).played, ['a', 'b']);
});

test('broken spills are dropped and the rest of the game is kept', () => {
  const good = R.putIn(fresh(), [4, 5, 6, 7]).game;
  const spilled = ['0.1.8.9', '9.8.1.0', '0.1.2.3', '0.1.8', 'x', '', 5, null, '0.0.8.9', '0.1.8.99', '0.1.8.-9', '0.1.8.10'];
  const read = R.readKept({ now: { ...good, spilled } }).now;
  assert.deepEqual(read.spilled, ['0.1.8.9', '0.1.8.10']);
  assert.deepEqual(read.cloth, good.cloth);
  assert.deepEqual(R.readKept({ now: { ...good, spilled: 'x' } }).now.spilled, []);
});

/* ------------------------------ the table ------------------------------ */

const tapAll = (table, ...ats) => ats.reduce(T.tap, table);

test('a loaf is picked and put back, and there are never more than four', () => {
  const t = T.layTable(fresh());
  assert.deepEqual(t.picked, []);
  assert.deepEqual(tapAll(t, 3, 9).picked, [3, 9]);
  assert.deepEqual(tapAll(t, 3, 9, 3).picked, [9]);
  const four = tapAll(t, 1, 2, 3, 4);
  const five = T.tap(four, 5);
  assert.deepEqual(five.picked, [1, 2, 3, 4]);
  assert.deepEqual(five.shake.loaves, [5]);
  assert.match(five.said, /^Four at a time/);
  assert.equal(five.game, t.game, 'and it is not a spill');
  assert.deepEqual(T.putBack(four).picked, []);
  assert.equal(T.tap(t, 99), t);
});

test('a spill shakes those four and drops them back; a basket takes them off the cloth', () => {
  const t = T.layTable(fresh());
  const wrong = T.intoBasket(tapAll(t, 0, 1, 2, 4)).table;
  assert.deepEqual(wrong.picked, []);
  assert.deepEqual(wrong.shake.loaves, [0, 1, 2, 4]);
  assert.match(wrong.said, /^So close/);
  assert.equal(T.clothOn(wrong).length, 16);
  const again = T.intoBasket(tapAll(wrong, 0, 1, 2, 4));
  assert.equal(again.verdict.is, 'again');
  assert.equal(again.table.game.spilled.length, 1);
  assert.ok(again.table.shake.turn > wrong.shake.turn, 'they shake again');
  const right = T.intoBasket(tapAll(again.table, 0, 1, 2, 3)).table;
  assert.deepEqual(T.fullOn(right), [0]);
  assert.equal(T.clothOn(right).length, 12);
  assert.deepEqual(right.hop, { basket: 0, before: t.game.cloth, picked: true });
  assert.deepEqual(right.shake.loaves, []);
});

test('whatever is said fits under the title, beside the boat, without moving the cloth', () => {
  const names = [A, LONG, ...BASKETS].flatMap(item => item.baskets.map(b => b.name));
  const ways = [...W.EVERY_LINE.map(l => [l]), ...names.flatMap(n => [null, 'Tap four.', 'So close.', 'That is a basket. Three to go.'].map(said => W.lookFor(n, said)))];
  for (const [name, size] of Object.entries(PHONES)) {
    for (const letters of [1, 1.15, 1.3, 2]) {
      const { head } = F.planFor({ ...size, letters }, A);
      if (letters === 1) assert.ok(head.rows <= 2, `${name}: something takes ${head.rows} lines`);
      for (const way of ways) {
        const { lines, size: s } = F.saidIn(head, way);
        assert.ok(way.includes(lines.join(' ')), 'it is one of the ways of putting it, whole');
        assert.ok(lines.length <= head.rows && lines.length * s * F.SAID <= head.tall, `${name} x${letters}: "${way[way.length - 1]}" takes ${lines.length} lines`);
        for (const line of lines) assert.ok(L.wideOf(line) * s <= head.wide + 0.01, `${name}: "${line}" sails into the boat`);
        assert.ok(s >= 11, `${name}: "${way[way.length - 1]}" is written in ${s}`);
      }
      assert.ok(head.pal === 0 || head.pal >= 56);
      assert.ok(head.picture >= 219 && head.picture <= 431);
      if (letters === 1 && size.width < 500) assert.ok(head.picture <= 380, 'it is drawn for 220 to 380');
    }
  }
});

test('the three small buttons fit side by side', () => {
  for (const size of Object.values(PHONES)) {
    for (const letters of [1, 1.3]) {
      const { easier, pad, gap } = F.toolsFor(Math.min(size.width, 480), letters, true);
      const words = ['Shuffle', 'Put them back', easier].reduce((sum, w) => sum + L.wideOf(w) * 16.5 * letters, 0);
      assert.ok(words + 6 * pad + 2 * gap <= size.width, `${size.width} wide, letters at ${letters}`);
      assert.ok(pad * 2 + gap >= 9, 'and there is room between them');
    }
  }
});

test('the line under the title says what to do until something has happened', () => {
  const t = T.layTable(fresh());
  assert.deepEqual(T.linesOn(t, A), ['Tap four that go together.']);
  assert.deepEqual(T.linesOn(tapAll(t, 0, 1, 2, 4), A), ['Happy with those four?']);
  const wrong = T.intoBasket(tapAll(t, 0, 1, 2, 4)).table;
  assert.deepEqual(T.linesOn(wrong, A), [wrong.said]);
  assert.deepEqual(T.linesOn(T.tap(wrong, 0), A), ['Tap four that go together.']);
});

test('a shuffle keeps what was picked', () => {
  const t = tapAll(T.layTable(fresh()), 1, 7);
  const next = T.shuffle(t, A, 12);
  assert.deepEqual(next.picked, [1, 7]);
  assert.notDeepEqual(next.game.cloth, t.game.cloth);
});

test('the last four are picked already, also when the game is opened again', () => {
  let t = T.layTable(fresh());
  for (const b of [0, 1, 2]) t = T.intoBasket(tapAll(t, b * 4, b * 4 + 1, b * 4 + 2, b * 4 + 3)).table;
  assert.deepEqual([...t.picked].sort((a, b) => a - b), [12, 13, 14, 15]);
  assert.deepEqual(T.layTable(t.game).picked, t.picked);
  const end = T.intoBasket(t);
  assert.equal(R.isWon(end.table.game), true);
  assert.deepEqual(end.table.picked, []);
});

test('after the last spill the rest sort themselves, one basket at a time, the easiest first', () => {
  let t = T.layTable(R.putIn(fresh(), [8, 9, 10, 11]).game);
  assert.equal(T.sortNext(t), t, 'not before it is over');
  for (const pick of WRONG.slice(0, 3).concat([[0, 4, 5, 12], [1, 5, 6, 13]])) t = T.intoBasket(tapAll(t, ...pick)).table;
  assert.equal(R.isOver(t.game), true);
  assert.equal(T.tap(t, 0), t, 'nothing can be picked any more');
  assert.equal(T.shuffle(t, A, 3), t);
  const seen = [];
  for (let i = 0; i < 3; i++) {
    t = T.sortNext(t);
    seen.push(t.hop.basket);
    assert.equal(t.hop.before.length, 12 - 4 * i);
  }
  assert.deepEqual(seen, [0, 1, 3]);
  assert.deepEqual(T.fullOn(t), [2, 0, 1, 3]);
  assert.deepEqual(T.clothOn(t), []);
  assert.equal(T.sortNext(t), t);
});

/* ------------------------------ what is said and shared ------------------------------ */

/** A game won with each number of spills, and two that were not: one with nothing filled, one with a basket filled. */
function endings(level = 'medium') {
  const start = R.newGame(A, 1, level);
  const most = R.SPILLS[level];
  const won = Array.from({ length: most }, (_, n) => [2, 0, 3, 1].reduce((game, b) => R.putIn(game, [0, 1, 2, 3].map(w => b * 4 + w)).game, spill(start, ...MANY.slice(0, n))));
  const gospels = R.putIn(start, [8, 9, 10, 11]).game;
  return { won, lost: [spill(start, ...MANY.slice(0, most)), spill(gospels, ...MANY.filter(p => !p.some(at => at > 7 && at < 12)).slice(0, most))] };
}

test('there is a warm word for every ending, and it never shames', () => {
  for (const level of LEVELS) {
    const { won, lost } = endings(level);
    assert.equal(won.length, R.SPILLS[level]);
    assert.ok(won.every(R.isWon) && lost.every(g => R.isOver(g) && !R.isWon(g)));
    assert.equal(new Set(won.map(g => W.endWords(g).title)).size, won.length, 'a different one for each number of spills');
    for (const g of [...won, ...lost]) {
      const { title, verse } = W.endWords(g);
      assert.ok(title.length > 10 && title.length < 60);
      assert.doesNotMatch(`${title} ${verse?.text ?? ''}`, /fail|lose|lost your|wrong|bad|mistake/i);
    }
  }
  const { won, lost } = endings();
  assert.equal(W.endWords(lost[0]).verse.place, 'John 6:12');
  assert.equal(W.spillCount(won[0]), 'No spills');
  assert.equal(W.spillCount(won[2]), '2 of 5 spills');
});

test('something is said after every pick, and the fourth spill says how near the end is', () => {
  let game = fresh();
  const said = [];
  for (const pick of WRONG) {
    const out = R.putIn(game, pick);
    said.push(W.sayAfter(out.verdict, out.game));
    game = out.game;
  }
  assert.equal(new Set(said).size, 5);
  for (const line of [...said, W.endWords(fresh()).line, ...T.linesOn(T.layTable(fresh()), A), ...T.linesOn(T.layTable(game), A)]) assert.ok(W.EVERY_LINE.includes(line), line);
  assert.match(said[3], /One more spill/);
  assert.match(said[4], /^That is five. Watch the rest sort themselves/);
  for (const b of [0, 1, 2, 3]) assert.ok(W.sayAfter({ is: 'basket', basket: b }, { ...fresh(), filled: [0, 1, 2, 3].slice(0, b + 1) }));
});

test('each near miss has words of its own, and the fourth says how near the end is', () => {
  let game = fresh();
  const said = [];
  for (const pick of [[0, 1, 2, 4], [0, 1, 2, 5], [0, 1, 2, 6], [0, 1, 2, 7]]) {
    const out = R.putIn(game, pick);
    assert.equal(out.verdict.is, 'close');
    said.push(W.sayAfter(out.verdict, out.game));
    game = out.game;
  }
  assert.equal(new Set(said).size, 4);
  assert.ok(said.every(line => W.EVERY_LINE.includes(line)));
  assert.match(said[3], /^So close. One more/);
});

test('a gap in a basket\u2019s name is read out as a word', () => {
  assert.equal(W.spoken('Hot ____'), 'Hot blank');
  assert.equal(W.spoken('In Psalm 23'), 'In Psalm 23');
});

test('nothing is called by another game\u2019s words', () => {
  const everything = [...[...endings().won, ...endings().lost].flatMap(g => [W.endWords(g).title, W.shareText(g, ''), W.spillCount(g)]), ...WRONG.map((p, i) => W.sayAfter({ is: 'close' }, spill(fresh(), ...WRONG.slice(0, i + 1))))].join('\n');
  assert.doesNotMatch(everything, /one away|mistake|connection|wordle|[\u{1F7E6}-\u{1F7EB}\u{2B1B}\u{2B1C}]/iu);
});

test('what is shared is four rows of four, in the order they were filled', () => {
  const { won, lost } = endings();
  const url = 'https://example.org/app';
  const rows = text => text.split('\n').slice(1, 5).map(r => [...r]);
  for (const g of [...won, ...lost]) {
    const text = W.shareText(g, url);
    const lines = text.split('\n');
    assert.equal(lines.length, 6);
    assert.equal(lines[5], url);
    for (const row of rows(text)) {
      assert.equal(row.length, 4);
      assert.equal(new Set(row).size, 1);
    }
  }
  const win = rows(W.shareText(won[0], url)).map(r => r[0]);
  assert.equal(new Set(win).size, 4, 'four different foods');
  const other = R.putIn(R.putIn(R.putIn(R.putIn(fresh(), [0, 1, 2, 3]).game, [4, 5, 6, 7]).game, [8, 9, 10, 11]).game, [12, 13, 14, 15]).game;
  const inOrder = rows(W.shareText(other, url)).map(r => r[0]);
  assert.deepEqual(win, [2, 0, 3, 1].map(b => inOrder[b]));
  // a basket that filled itself is not passed off as one of yours
  const loss = rows(W.shareText(lost[1], url)).map(r => r[0]);
  assert.equal(loss[0], inOrder[2]);
  assert.ok(loss.slice(1).every(f => !inOrder.includes(f)));
});

test('no word of a puzzle is ever in what is shared', () => {
  for (const item of [A, LONG, ...BASKETS]) {
    const start = R.newGame(item, 3);
    for (const spills of [0, 2, 5]) {
      let game = spill(start, ...WRONG.slice(0, spills));
      if (spills < 5) for (const b of [1, 3, 0, 2]) game = R.putIn(game, [0, 1, 2, 3].map(w => b * 4 + w)).game;
      const same = { ...game, id: 'x', cloth: [] };
      assert.equal(W.shareText(game, 'u'), W.shareText(same, 'u'), 'it goes by the order and the spills alone');
      // the first line is always one of ours, so the rows are all that could hold one
      const rows = W.shareText(game, 'u').split('\n').slice(1).join(' ').toLowerCase();
      for (const b of item.baskets) for (const w of [b.name, ...b.words]) assert.ok(!rows.includes(w.toLowerCase()), w);
    }
  }
});

/* ------------------------------ how it fits ------------------------------ */

const PHONES = {
  'iPhone SE, first one': { width: 320, height: 568, top: 20, bottom: 0 },
  'small Android': { width: 360, height: 640, top: 24, bottom: 0 },
  'iPhone SE, now': { width: 375, height: 667, top: 20, bottom: 0 },
  'iPhone 14': { width: 390, height: 844, top: 47, bottom: 34 },
  'iPhone Pro Max': { width: 430, height: 932, top: 59, bottom: 34 },
  iPad: { width: 820, height: 1180, top: 24, bottom: 20 },
};
const clothsOf = item => {
  const all = R.newGame(item, 11).cloth;
  return [all, all.filter(at => at > 3), all.filter(at => at > 7), all.filter(at => at < 4)];
};

test('words are measured as wide as the font draws them, and a little over', () => {
  // from PlayfairDisplay_600SemiBold.ttf: 7.62 and 2.32 times the letter size
  assert.ok(L.wideOf('Nebuchadnezzar') > 7.62 && L.wideOf('Nebuchadnezzar') < 7.62 * 1.06);
  assert.ok(L.wideOf('Dove') > 2.32 && L.wideOf('Dove') < 2.32 * 1.06);
  assert.ok(L.wideOf('\u00C9\u00E9') > 1, 'a letter it does not know is a wide one');
});

test('lines are even, and a word is never broken', () => {
  assert.deepEqual(L.inLines(['Raven,', 'Dove,', 'Lion,', 'Sheep'], 9.5), ['Raven, Dove,', 'Lion, Sheep']);
  assert.deepEqual(L.inLines(['Nebuchadnezzar'], 2), ['Nebuchadnezzar']);
  assert.deepEqual(L.onTwo('Nebuchadnezzar'), ['Nebuchadnezzar']);
  assert.deepEqual(L.onTwo('Good Samaritan'), ['Good', 'Samaritan']);
  assert.deepEqual(L.onTwo('Holy of Holies').join(' '), 'Holy of Holies');
});

test('each sentence has a line of its own, unless that takes more lines', () => {
  assert.deepEqual(L.talk('One little spill. The sparrows say thank you.', 16), ['One little spill.', 'The sparrows say thank you.']);
  assert.deepEqual(L.talk('That is a basket. Three to go.', 30), ['That is a basket. Three to go.']);
  for (const line of W.EVERY_LINE) {
    for (let room = 9; room < 40; room += 0.5) {
      const lines = L.talk(line, room);
      assert.equal(lines.join(' '), line);
      assert.ok(lines.length <= L.inLines(line.split(' '), room).length, line);
    }
  }
});

test('the words at the end fit between the baskets and the buttons', () => {
  const { won, lost } = endings();
  for (const [name, size] of Object.entries(PHONES)) {
    for (const letters of [1, 1.3]) {
      const phone = { ...size, letters };
      let over = 0;
      for (const item of [A, ...BASKETS]) {
        const plan = F.planFor(phone, item);
        for (const game of [won[0], won[1], lost[0]]) {
          const words = W.endWords(game);
          const end = F.endFor(plan, phone, words);
          assert.equal(end.title.join(' '), words.title);
          assert.equal(end.verse.join(' '), words.verse ? `${words.verse.text} ${words.verse.place}` : '');
          for (const line of end.title) assert.ok(L.wideOf(line) * end.titleSize * letters <= phone.width - 40, `${name}: "${line}" is too wide`);
          for (const line of end.verse) assert.ok(L.wideOf(line) * end.verseSize * letters <= phone.width - 40, `${name}: "${line}" is too wide`);
          assert.ok(end.pal === 0 || end.pal >= 100);
          const tall = (end.title.length * end.titleSize * F.TOLD + end.verse.length * end.verseSize * F.READ) * letters + (end.verse.length ? F.APART : 0) + (end.pal ? end.pal * (260 / 240) + F.APART : 0);
          if (letters > 1) continue; // (with very big letters the page scrolls)
          if (size.width > 360) assert.ok(tall <= end.space, `${name}, ${item.baskets[3].name}: ${tall.toFixed(0)} of ${end.space.toFixed(0)}`);
          // a very small phone also uses the page's own space at its foot, and once in a while it has to scroll a little
          else if (tall > end.space + 20) assert.ok(++over <= 2 && tall < end.space + 45, `${name}, ${item.baskets[3].name}: ${tall.toFixed(0)} of ${end.space.toFixed(0)}`);
        }
      }
    }
  }
});

for (const [name, size] of Object.entries(PHONES)) {
  for (const letters of [1, 1.3, 2]) {
    test(`every word fits on ${name}, letters at ${letters}`, () => {
      const phone = { ...size, letters };
      for (const [item, least, readable] of [...BASKETS.map(b => [b, 11, true]), [LONG, 10, true], [WORST, 5, false]]) {
        const plan = F.planFor(phone, item);
        assert.ok(plan.loaf.h >= 44, `a loaf is ${plan.loaf.h} high`);
        const inside = { from: plan.cloth.x + plan.cloth.pad - 0.01, to: plan.cloth.x + plan.cloth.w - plan.cloth.pad + 0.01 };
        for (const cloth of clothsOf(item)) {
          const seats = F.seatsFor(plan, item, cloth);
          assert.equal(seats.size, cloth.length);
          const spots = F.spotsFor(plan, 4 - cloth.length / 4);
          let end = 0;
          cloth.forEach((at, i) => {
            const s = seats.get(at);
            const word = R.wordAt(item, at);
            assert.equal(s.lines.join(' '), word, 'the whole word is written');
            assert.ok(s.lines.length <= 2);
            for (const line of s.lines) assert.ok(L.wideOf(line) * s.size <= s.w - 9.9, `${word} sticks out of its loaf`);
            assert.ok(s.lines.length * s.size * L.LINE <= plan.loaf.h - 11.9, `${word} is too tall for its loaf`);
            assert.ok(s.size >= least, `${word} is written in ${s.size.toFixed(1)}`);
            assert.ok(s.w >= 44, `the loaf of ${word} is ${s.w.toFixed(1)} wide`);
            assert.ok(s.x >= inside.from && s.x + s.w <= inside.to, `${word} lies off the cloth`);
            if (i % 4) assert.ok(s.x >= end + plan.loaf.gap - 0.01, `${word} lies on its neighbour`);
            assert.ok(s.y >= spots.cloth.y && s.y + plan.loaf.h <= spots.cloth.y + spots.cloth.h, `${word} lies above or below the cloth`);
            end = s.x + s.w;
          });
        }
        item.baskets.forEach((b, k) => {
          const l = plan.labels[k];
          const edge = plan.basket.label;
          const room = plan.basket.w - 2 * (edge.side + edge.padX) + 0.01;
          assert.equal(l.name.join(' '), b.name);
          assert.equal(l.words.join(' '), b.words.join(', '));
          assert.ok(l.nameSize >= 11 && l.wordSize >= 10.5, 'it can be read');
          if (readable) for (const [lines, s] of [[l.name, l.nameSize], [l.words, l.wordSize]]) for (const line of lines) assert.ok(L.wideOf(line) * s <= room, `"${line}" sticks out of its label`);
          const clear = plan.basket.h - plan.basket.rim - plan.basket.band - edge.above - edge.below - 2 * edge.padY;
          assert.ok(l.height <= clear + 1, `the label of ${b.name} is taller than its basket`);
        });
      }
    });
  }
}

test('the whole puzzle can be seen at once on every phone, at every stage', () => {
  for (const [name, size] of Object.entries(PHONES)) {
    const waiting = new Set();
    for (const item of [A, ...BASKETS]) {
      const plan = F.planFor({ ...size, letters: 1 }, item);
      waiting.add(plan.waiting);
      // on the very smallest phone a puzzle with long names may reach a little way into the space above the button
      const spare = size.width < 360 ? 20 : 0;
      for (let n = 0; n <= 4; n++) assert.ok(F.spotsFor(plan, n).height <= plan.free + spare, `${item.baskets[3].name}, ${name}, with ${n} full: ${F.spotsFor(plan, n).height} of ${plan.free}`);
    }
    assert.equal(waiting.size, 1, `${name} shows the empty baskets for some puzzles and not for others`);
  }
});

test('the baskets never lie on each other or on the cloth', () => {
  for (const size of Object.values(PHONES)) {
    for (const item of [A, LONG]) {
      const plan = F.planFor({ ...size, letters: 1 }, item);
      for (let n = 0; n <= 4; n++) {
        const { baskets, cloth, tools } = F.spotsFor(plan, n);
        const tall = i => (i < n ? plan.basket.h : plan.basket.low);
        const shown = baskets.map((b, i) => ({ ...b, i })).filter(b => b.shown);
        assert.ok(shown.length >= n);
        assert.ok(plan.basket.x[0] + plan.basket.w <= plan.basket.x[1]);
        assert.ok(plan.basket.x[1] + plan.basket.w <= plan.wide);
        for (const b of shown) {
          if (b.i < 2) for (const c of shown) if (c.i > 1) assert.ok(b.y + tall(b.i) <= c.y, 'the rows are apart');
          if (n < 4) assert.ok(b.y + tall(b.i) <= cloth.y, 'the cloth is under them');
        }
        if (n < 3) assert.ok(tools >= cloth.y + cloth.h);
      }
    }
  }
});

/* ------------------------------ the screen itself, to the end ------------------------------ */

const KEY = 'saint.games.baskets';

/**
 * Opens the real screen on a puzzle that is half done, presses these buttons one after another (each press lets one
 * round of timers run out), and gives back the words on it then, and what the phone has kept.
 */
async function play(now, presses, reduced) {
  const env = { width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced, questsDone: 1, event: false, hour: 8, data: 'empty', tiny: true, storage: { [KEY]: JSON.stringify({ played: [], now }) } };
  const world = makeWorld(env);
  // the harness presses whatever it finds: this way it only finds the button that is next
  const next = [...presses];
  class Buttons extends Array {
    map(f) {
      const label = next.shift();
      return Array.from(this).filter(b => b.label === label).slice(0, 1).map(f);
    }
  }
  let list = new Buttons();
  Object.defineProperty(env.touch, 'presses', { get: () => list, set: () => void (list = new Buttons()) });
  let text = '';
  await atHour(8, async () => {
    const screen = world.load(path.join(root, 'src/app/games/baskets.tsx'));
    text = await world.mount('baskets', world.React.createElement(screen.default), { presses: presses.length });
  });
  assert.deepEqual(world.problems, [], world.problems.join('\n'));
  assert.equal(world.mount.did.length, presses.length, `stopped after: ${world.mount.did.join(', ')}`);
  return { text, kept: JSON.parse(env.storage[KEY]), played: env.storage['saint.games.played'], level: env.storage[`${KEY}.level`] };
}
const fill = (game, ...baskets) => baskets.reduce((g, b) => R.putIn(g, [0, 1, 2, 3].map(w => b * 4 + w)).game, game);

for (const reduced of [false, true]) {
  const how = reduced ? ', with Reduce Motion on' : '';
  const ITEM = BASKETS[0];

  test(`the screen: the last four go in, and it ends well${how}`, async () => {
    const start = fill(R.newGame(ITEM, 3), 0, 1, 2);
    const end = await play(start, ['Into the basket'], reduced);
    assert.match(end.text, /Not a crumb on the floor/);
    for (const b of ITEM.baskets) for (const w of b.words) assert.ok(end.text.includes(w), `${w} is on its basket`);
    assert.deepEqual(end.kept.played, [start.id]);
    assert.deepEqual(end.kept.now.filled, [0, 1, 2, 3]);
    assert.match(end.played, /"baskets":"2026-12-14"/, 'it counts as played today');
    // (The harness does not start a component afresh when its key changes, so here only what is kept can be looked at.)
    const again = await play(start, ['Into the basket', 'Share', 'Another sixteen'], reduced);
    assert.deepEqual(again.kept.now.filled, []);
    assert.equal(again.kept.now.cloth.length, 16);
    assert.deepEqual(again.kept.played, [start.id]);
  });

  test(`the screen: after a fifth spill the rest sort themselves${how}`, async () => {
    const start = spill(fill(R.newGame(ITEM, 3), 2), [0, 1, 4, 5], [0, 1, 4, 6], [0, 1, 4, 7], [0, 4, 5, 12]);
    const wrong = [1, 5, 6, 13].map(at => R.wordAt(ITEM, at));
    const early = await play(start, [...wrong, 'Into the basket'], reduced);
    assert.match(early.text, /5 of 5 spills/);
    assert.doesNotMatch(early.text, /Nothing was wasted/, 'not all at once');
    const end = await play(start, [...wrong, 'Into the basket', 'Back', 'Back', 'Back'], reduced);
    assert.match(end.text.replace(/\n/g, ' '), /The rest sorted themselves. Nothing was wasted/);
    assert.match(end.text, /John 6:12/);
    for (const b of ITEM.baskets) for (const w of b.words) assert.ok(end.text.includes(w), `${w} is on its basket`);
    assert.deepEqual(end.kept.played, [start.id]);
    assert.match(end.played, /"baskets"/);
  });
}

test('the screen: the level is chosen before the first pick, and the same words stay', async () => {
  const item = BASKETS.find(b => ['easy', 'hard'].every(level => R.suits(BASKETS, b, level)));
  const start = R.newGame(item, 3);
  const easy = await play(start, [`Easy. ${W.LEVEL_SAYS.easy}`]);
  assert.equal(easy.level, '"easy"', 'it is remembered for the next one');
  assert.deepEqual(easy.kept.now, { ...start, level: 'easy' });
  assert.ok(easy.text.replace(/\n/g, ' ').includes(`Look for: ${item.baskets[0].name}`), 'and there is a name to look for');
  const hard = await play(start, [`Hard. ${W.LEVEL_SAYS.hard}`, R.wordAt(item, 0)]);
  assert.equal(hard.kept.now.level, 'hard');
  assert.match(hard.text, /No spills, Hard/);
  assert.doesNotMatch(hard.text, /Three spills, and/, 'with a loaf in the hand the choice has gone');
});

test('the screen: a game that has begun can be made easier, one step at a time, and goes on from there', async () => {
  const item = BASKETS[0];
  const start = spill(R.newGame(item, 3, 'hard'), WRONG[0], WRONG[1]);
  const medium = await play(start, ['Make it easier']);
  assert.deepEqual(medium.kept.now, { ...start, level: 'medium' });
  assert.match(medium.text, /2 of 5 spills/);
  const easy = await play(start, ['Make it easier', 'Make it easier']);
  assert.deepEqual(easy.kept.now, { ...start, level: 'easy' });
  assert.match(easy.text, /2 of 8 spills, Easy/);
  assert.doesNotMatch(easy.text, /Make it easier/, 'there is nothing easier');
  assert.equal(easy.level, undefined, 'the next puzzle is at the level that was chosen');
  const on = await play({ ...start, level: 'easy' }, [...[0, 1, 2, 3].map(w => R.wordAt(item, w)), 'Into the basket']);
  assert.deepEqual(on.kept.now.filled, [0]);
});
