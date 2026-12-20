// The candle of the day on the candle wall (src/experiments/candles/daily.ts): every day has one candle that looks like
// no other day's, lighting it keeps it, and the candles on the stand change places.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const { makeWorld, root } = require('./helpers/labsHarness.cjs');

const read = rel => readFileSync(path.join(root, rel), 'utf8');
// daily.ts imports nothing but the picker the verses use, so the two are run as they are
function loadPure(rel, modules = {}) {
  const js = ts.transpileModule(read(rel), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  const need = name => {
    if (name in modules) return modules[name];
    throw new Error(`${rel} imports ${name}`);
  };
  new Function('require', 'module', 'exports', js)(need, mod, mod.exports);
  return mod.exports;
}
const pick = loadPure('src/experiments/verses/pick.ts');
const d = loadPure('src/experiments/candles/daily.ts', { '../verses/pick': pick });

/** 'YYYY-MM-DD' for the day `n` days after 1 January 2026. */
const dayAt = n => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10);
const SEATS = 21;
const ids = n => Array.from({ length: n }, (_, i) => `c${i}`);
/** Every candle has a seat of its own, on the stand. */
function assertSeated(seats, who, where) {
  assert.deepEqual(Object.keys(seats).sort(), [...who].sort(), `${where}: not every candle is seated once`);
  const taken = Object.values(seats);
  assert.equal(new Set(taken).size, taken.length, `${where}: two candles share a seat`);
  for (const s of taken) assert.ok(Number.isInteger(s) && s >= 0 && s < SEATS, `${where}: seat ${s}`);
}

test('candle of the day: every day of two years has a whole candle', () => {
  assert.equal(d.LOOKS, d.WAXES.length * d.SHAPES.length * d.METALS.length * d.MARKS.length);
  assert.ok(d.LOOKS >= 730, `${d.LOOKS} candles is fewer than two years of days`);
  for (let n = 0; n < 731; n++) {
    const day = dayAt(n);
    const look = d.lookFor(day);
    assert.ok(Number.isInteger(look.id) && look.id >= 0 && look.id < d.LOOKS, `${day}: id ${look.id}`);
    assert.ok(d.WAXES.includes(look.wax), `${day}: wax`);
    assert.ok(d.SHAPES.includes(look.shape), `${day}: shape`);
    assert.ok(d.METALS.includes(look.metal), `${day}: holder`);
    assert.ok(d.MARKS.includes(look.mark), `${day}: mark`);
    for (const colour of [look.wax.base, look.wax.shade, look.wax.pool, look.metal.base, look.metal.hi]) assert.match(colour, /^#[0-9A-F]{6}$/, `${day}: ${colour}`);
    assert.match(look.name, /^[A-Z][a-z-]+ [a-z ]+ (?:in|on) an? [a-z]+ [a-z]+, with a [a-z]+$/, `${day}: "${look.name}"`);
    assert.ok(look.name.length <= 60, `${day}: "${look.name}" is too long for its card`);
    // the same day is always the same candle, and the candle's number says all of it
    assert.deepEqual(d.lookFor(day), look);
    assert.deepEqual(d.lookOf(look.id), look);
  }
});

test('candle of the day: no two days in a year share a candle, or a name', () => {
  const looks = Array.from({ length: d.LOOKS * 2 + 400 }, (_, n) => d.lookFor(dayAt(n)));
  // every stretch of a year, wherever it starts
  for (let from = 0; from + 365 <= looks.length; from += 7) {
    const year = looks.slice(from, from + 365);
    assert.equal(new Set(year.map(l => l.id)).size, 365, `the year from ${dayAt(from)} has a candle twice`);
  }
  // more than that: all of them go by before one comes again
  for (const from of [0, 1, 39, 40, 333, 959]) {
    const round = looks.slice(from, from + d.LOOKS);
    assert.equal(new Set(round.map(l => l.id)).size, d.LOOKS, `from ${dayAt(from)}`);
    assert.equal(new Set(round.map(l => l.name)).size, d.LOOKS, `two candles have one name, from ${dayAt(from)}`);
  }
  // every number is its own mix of the four parts
  const mixes = new Set(Array.from({ length: d.LOOKS }, (_, id) => { const l = d.lookOf(id); return [l.wax.id, l.shape.id, l.metal.id, l.mark.id].join('/'); }));
  assert.equal(mixes.size, d.LOOKS);
});

test('candle of the day: tomorrow has neither today’s wax nor today’s shape', () => {
  let before = d.lookFor(dayAt(-1));
  let sameHolderAndMark = 0;
  for (let n = 0; n < d.LOOKS * 2 + 30; n++) {
    const look = d.lookFor(dayAt(n));
    assert.notEqual(look.wax.id, before.wax.id, `${dayAt(n)} has yesterday’s wax (${look.wax.id})`);
    assert.notEqual(look.shape.id, before.shape.id, `${dayAt(n)} has yesterday’s shape (${look.shape.id})`);
    if (look.metal.id === before.metal.id && look.mark.id === before.mark.id) sameHolderAndMark++;
    before = look;
  }
  // within a round the holder-and-mark changes every day too; only where two rounds meet may it stay
  assert.ok(sameHolderAndMark <= 49, `${sameHolderAndMark} days kept both the holder and the mark of the day before`);
  // the days before 1970 and broken days still give a candle
  for (const day of ['1969-12-31', '1900-01-01', 'nonsense', '']) assert.ok(d.WAXES.includes(d.lookFor(day).wax), day);
});

test('candle of the day: lighting it twice in one day keeps one candle', async () => {
  assert.deepEqual(d.addDay([], '2026-12-19'), ['2026-12-19']);
  assert.deepEqual(d.addDay(d.addDay([], '2026-12-19'), '2026-12-19'), ['2026-12-19']);
  assert.deepEqual(d.addDay(['2026-12-19', '2026-12-01'], '2026-12-05'), ['2026-12-01', '2026-12-05', '2026-12-19'], 'oldest first');
  // a day that was missed is simply not there, and what is read back is only ever real days
  assert.deepEqual(d.readDays(['2026-12-19', '2026-12-19', 'yesterday', 7, null, '2026-13-40', '2026-12-17']), ['2026-12-17', '2026-12-19']);
  for (const junk of [null, undefined, 'x', 3, {}, { 0: '2026-12-19' }]) assert.deepEqual(d.readDays(junk), []);

  // the same through the phone's storage, as the screen does it
  const env = { width: 390, height: 844, top: 47, bottom: 34, dark: true, reduced: false, questsDone: 0, event: false, hour: 20, flags: 'all', data: 'full', tiny: true, storage: {} };
  const service = makeWorld(env).load(path.join(root, 'src/experiments/candles/service.ts'));
  assert.deepEqual(await service.dayCandles.list(), []);
  assert.deepEqual(await service.dayCandles.light('2026-12-19'), ['2026-12-19']);
  assert.deepEqual(await service.dayCandles.light('2026-12-19'), ['2026-12-19']);
  assert.deepEqual(await service.dayCandles.light('2026-12-20'), ['2026-12-19', '2026-12-20']);
  assert.deepEqual(await service.dayCandles.list(), ['2026-12-19', '2026-12-20'], 'earned is kept');
  assert.deepEqual(JSON.parse(env.storage['saint.labs.candles.days']), ['2026-12-19', '2026-12-20']);
  // storage that was spoiled reads as no candles, and lighting still works
  env.storage['saint.labs.candles.days'] = '{not json';
  assert.deepEqual(await service.dayCandles.list(), []);
  assert.deepEqual(await service.dayCandles.light('2026-12-21'), ['2026-12-21']);
});

test('candle wall: a shuffle gives every candle one seat of its own, and moves them', () => {
  for (let count = 0; count <= SEATS; count++) {
    for (let seed = 1; seed <= 40; seed++) {
      const who = ids(count);
      const pinned = seed % 2 ? who[0] : undefined;
      const random = d.dice(seed * 977 + count);
      let seats = d.seatCandles(who, SEATS, {}, random, pinned);
      assertSeated(seats, who, `${count} candles seated`);
      for (let turn = 0; turn < 6; turn++) {
        const next = d.shuffleSeats(who, SEATS, seats, random, pinned);
        assertSeated(next, who, `${count} candles, shuffle ${turn}`);
        if (pinned) assert.equal(next[pinned], 0, 'today’s candle keeps its seat');
        if (count >= 3) assert.ok(!d.sameSeats(next, seats), `${count} candles, seed ${seed}: the shuffle moved nothing`);
        seats = next;
      }
    }
  }
});

test('candle wall: a shuffle still moves them when chance deals the same seats again', () => {
  for (const count of [3, 4, 10, 20, SEATS]) {
    for (const pinned of [undefined, 'c0']) {
      const who = ids(count);
      // the same dice twice over: the second deal is the first one again
      const first = d.shuffleSeats(who, SEATS, {}, d.dice(5), pinned);
      const again = d.shuffleSeats(who, SEATS, first, d.dice(5), pinned);
      assertSeated(again, who, `${count} candles dealt the same`);
      assert.ok(!d.sameSeats(first, again), `${count} candles${pinned ? ' with today’s' : ''}: nothing moved`);
      if (pinned) assert.equal(again[pinned], 0);
    }
  }
  // one candle beside today's, on a stand with room: it still goes somewhere new
  const two = d.shuffleSeats(['today', 'a'], SEATS, { today: 0, a: 4 }, () => 0.2, 'today');
  assert.equal(two.today, 0);
  assert.ok(Number.isInteger(two.a) && two.a > 0 && two.a < SEATS && two.a !== 4, `it went to seat ${two.a}`);
});

test('candle wall: a candle keeps its seat until a shuffle; a new one takes a free seat', () => {
  const random = d.dice(11);
  const first = d.seatCandles(['today', 'a', 'b', 'c'], SEATS, {}, random, 'today');
  assert.equal(first.today, 0, 'today’s candle stands in the middle seat');
  // one burns out, two are lit
  const next = d.seatCandles(['today', 'a', 'c', 'x', 'y'], SEATS, first, random, 'today');
  assertSeated(next, ['today', 'a', 'c', 'x', 'y'], 'after a change');
  for (const id of ['today', 'a', 'c']) assert.equal(next[id], first[id], `${id} moved by itself`);
  // nothing changed: the very same seats, so the screen has nothing to redraw
  assert.ok(d.sameSeats(d.seatCandles(['today', 'a', 'c', 'x', 'y'], SEATS, next, random, 'today'), next));
  // today's candle takes the middle seat even from a candle that was sitting in it
  const moved = d.seatCandles(['today', 'a'], SEATS, { a: 0 }, random, 'today');
  assert.equal(moved.today, 0);
  assert.ok(moved.a > 0);
  // more candles than seats: the stand is full, and nobody shares
  const crowd = d.seatCandles(ids(30), SEATS, {}, random);
  assert.equal(Object.keys(crowd).length, SEATS);
  assert.equal(new Set(Object.values(crowd)).size, SEATS);
  // a saved seat that is not on this stand is not kept
  const odd = d.seatCandles(['a', 'b'], SEATS, { a: 99, b: -1 }, random);
  assertSeated(odd, ['a', 'b'], 'odd seats');
  // opening the wall again seats them differently (two openings, two sets of dice)
  const who = ids(SEATS);
  const openings = new Set([1, 2, 3, 4, 5].map(seed => JSON.stringify(d.seatCandles(who, SEATS, {}, d.dice(seed)))));
  assert.equal(openings.size, 5);
});

test('candle wall: the kept candles that are out', () => {
  const kept = Array.from({ length: 40 }, (_, n) => dayAt(n));
  for (let seed = 0; seed < 30; seed++) {
    const out = d.pickOut(kept, 6, d.dice(seed));
    assert.equal(out.length, 6);
    assert.equal(new Set(out).size, 6, 'a candle is out twice');
    for (const day of out) assert.ok(kept.includes(day));
  }
  // different ones come out from one shuffle to the next
  assert.notDeepEqual(d.pickOut(kept, 6, d.dice(1)), d.pickOut(kept, 6, d.dice(2)));
  // the same dice, the same candles: nothing jumps about between two draws of one screen
  assert.deepEqual(d.pickOut(kept, 6, d.dice(9)), d.pickOut(kept, 6, d.dice(9)));
  // with few enough, all of them are out
  assert.deepEqual(d.pickOut(kept.slice(0, 4), 6, d.dice(3)), kept.slice(0, 4));
  assert.deepEqual(d.pickOut([], 6, d.dice(3)), []);
  assert.deepEqual(d.pickOut(kept, 0, d.dice(3)), []);
});

test('candle wall: every shape and mark is drawn, and nothing on the screen keeps time of its own', () => {
  const art = read('src/experiments/candles/art.tsx');
  const wick = art.match(/export const WICK[^=]*= \{([^}]+)\}/)[1];
  for (const shape of d.SHAPES) assert.match(wick, new RegExp(`\\b${shape.id}: \\d`), `no wick height for the ${shape.id}`);
  const marks = art.slice(art.indexOf('const MARK'), art.indexOf('function WaxBlock'));
  for (const mark of d.MARKS) assert.match(marks, new RegExp(`\\b${mark.id}: 'M`), `the ${mark.id} is not drawn`);
  for (const shape of d.SHAPES.slice(0, -1)) assert.ok(art.includes(`case '${shape.id}':`), `the ${shape.id} is not drawn`);

  const screen = read('src/app/labs/candles.tsx');
  // flames and sparks read the app's one clock; the glide runs once
  assert.ok(!/withRepeat/.test(screen), 'something on the candle wall loops by itself');
  assert.match(screen, /useLoop\(/);
  assert.match(screen, /useMotionEnabled\(true\)/);
  assert.match(screen, /const GLIDE = \{ duration: (\d+)/);
  const glide = Number(screen.match(/const GLIDE = \{ duration: (\d+)/)[1]);
  assert.ok(glide >= 300 && glide <= 500, `the glide takes ${glide} ms`);
  // the stand in the screen has the seats the shuffle is tested with here
  const tiers = screen.match(/const TIERS = \[([\d, ]+)\]/)[1].split(',').map(Number);
  assert.equal(tiers.reduce((a, b) => a + b, 0), SEATS);
  // a seat for today's candle, and for the kept ones that are out, with room left for everyone else's
  const keptOut = Number(screen.match(/const KEPT_OUT = (\d+)/)[1]);
  assert.ok(keptOut >= 3 && keptOut + 1 <= SEATS / 2, `${keptOut} kept candles out`);
});
