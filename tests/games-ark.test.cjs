// Ark Stack: what a landing does to the pile (src/games/ark/rules.ts), how each pal is built for standing on (bodies.ts),
// whole games played by players who see everything, a little, or nothing (world.ts), and what is said (words.ts).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { atHour, makeWorld } = require('./helpers/labsHarness.cjs');

const R = load('src/games/ark/rules.ts');
const B = load('src/games/ark/bodies.ts');
const W = load('src/games/ark/world.ts');
const S = load('src/games/ark/words.ts');
const { stream } = load('src/games/day.ts');

const REACH = 20;
/** Drops a list of offsets, each a share of what still holds, and hands back the pile. */
const pile = offs => offs.reduce((p, off) => R.land(p, off * REACH, REACH).pile, R.newPile());

/* ------------------------------ the rules ------------------------------ */

test('ark: dead centre steadies the pile', () => {
  const wobbly = { ...R.newPile(), aboard: 6, lean: 0.6, sway: 0.7 };
  const { how, pile: after } = R.land(wobbly, 0, REACH);
  assert.equal(how, 'snug');
  assert.equal(after.aboard, 7);
  assert.equal(after.run, 1);
  assert.ok(after.lean < 0.35 && after.sway < 0.45, `lean ${after.lean}, sway ${after.sway}`);
  assert.equal(pile([0, 0, 0]).run, 3);
  assert.equal(pile([0, 0, 0.9]).run, 0);
  assert.equal(R.land(R.newPile(), R.snugFor(REACH), REACH).how, 'snug');
  assert.equal(R.land(R.newPile(), R.snugFor(REACH) + 0.01, REACH).how, 'held');
});

test('ark: a bit off holds, and leans and rocks the pile more the further off it is', () => {
  const near = R.land(R.newPile(), 0.5 * REACH, REACH);
  const far = R.land(R.newPile(), 0.95 * REACH, REACH);
  assert.equal(near.how, 'held');
  assert.equal(far.how, 'held');
  assert.equal(near.pile.aboard, 1);
  assert.ok(far.pile.lean > near.pile.lean && near.pile.lean > 0);
  assert.ok(far.pile.sway > near.pile.sway && near.pile.sway > 0);
  const left = R.land(R.newPile(), -0.95 * REACH, REACH);
  assert.equal(left.side, -1);
  assert.equal(left.pile.lean, -far.pile.lean);
  // and the other side puts it right again
  assert.ok(Math.abs(pile([0.9, 0.9, -0.9]).lean) < Math.abs(pile([0.9, 0.9]).lean));
});

test('ark: too far off goes for a swim, and the third swimmer ends the game', () => {
  const one = R.land(R.newPile(), 1.01 * REACH, REACH);
  assert.equal(one.how, 'slid');
  assert.deepEqual([one.pile.aboard, one.pile.swimming, one.pile.over], [0, 1, '']);
  assert.equal(pile([2, 0, 2]).over, '');
  const three = pile([2, 0, -2, 0, 2]);
  assert.deepEqual([three.aboard, three.swimming, three.over], [2, 3, 'swim']);
});

test('ark: leaning on one side only ends with the whole pile going over', () => {
  for (const side of [1, -1]) {
    let p = R.newPile();
    let n = 0;
    while (!p.over && n < 50) {
      p = R.land(p, side * 0.85 * REACH, REACH).pile;
      n += 1;
    }
    assert.equal(p.over, 'topple');
    assert.equal(Math.sign(p.lean), side);
    assert.ok(n >= 3 && n <= 7, `it went over after ${n}`);
  }
  // a low pile forgives more than a tall one
  const low = R.land({ ...R.newPile(), aboard: 1 }, 0.9 * REACH, REACH).pile.lean;
  const tall = R.land({ ...R.newPile(), aboard: 20 }, 0.9 * REACH, REACH).pile.lean;
  assert.ok(low < tall);
});

test('ark: the same drops make the same pile, and the one handed in is left alone', () => {
  const drops = [0.2, -0.7, 0.9, 1.3, 0, -0.4, 0.6];
  assert.deepEqual(pile(drops), pile(drops));
  const before = Object.freeze({ ...R.newPile(), aboard: 4, lean: 0.3 });
  R.land(before, 0.5 * REACH, REACH);
  assert.equal(before.aboard, 4);
});

test('ark: it gets slowly harder, and stops getting harder', () => {
  for (let n = 0; n < 300; n++) {
    assert.ok(R.paceAt(n + 1) < R.paceAt(n), 'the dove hurries a little more each time');
    assert.ok(R.reachFor(14, 14, n + 1) < R.reachFor(14, 14, n), 'and there is a little less room');
    assert.ok(R.paceAt(n) > 2, 'but never faster than can be followed');
    assert.ok(R.reachFor(8, 8, n) > 11, 'and there is always room, even on a candle');
    assert.ok(R.snugFor(R.reachFor(8, 8, n)) >= 5);
  }
  assert.ok(R.reachFor(25, 25, 5) > R.reachFor(12, 12, 5), 'a wide pal is easier to stand on');
});

test('ark: a perfect player can go on for ever', () => {
  let p = { ...R.newPile(), lean: 0.8, sway: 0.9 };
  for (let n = 1; n <= 5000; n++) {
    p = R.land(p, 0, REACH).pile;
    assert.equal(p.over, '');
    assert.equal(p.aboard, n);
  }
  assert.ok(Math.abs(p.lean) < 1e-6);
  assert.ok(p.sway <= 0.3);
});

test('ark: a careless player is swimming before long', () => {
  const scores = [];
  for (let seed = 1; seed <= 400; seed++) {
    const next = stream(seed * 977);
    let p = R.newPile();
    let n = 0;
    while (!p.over) {
      p = R.land(p, (next() * 3 - 1.5) * REACH, REACH).pile;
      n += 1;
      assert.ok(n < 80, `seed ${seed} never ends`);
      assert.ok(Math.abs(p.lean) <= 1 && p.sway >= 0 && p.sway <= 1);
    }
    scores.push(p.aboard);
  }
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  assert.ok(mean > 2 && mean < 12, `on average ${mean} aboard`);
});

test('ark: the best at each level is read from whatever was saved', () => {
  // from before there were levels: one number, which was Medium
  assert.deepEqual(R.readBests(14), { easy: 0, medium: 14, hard: 0 });
  assert.deepEqual(R.readBests({ easy: 22, hard: 3.7 }), { easy: 22, medium: 0, hard: 3 });
  for (const odd of [null, undefined, '14', NaN, Infinity, -3, {}, [7], true, { easy: '9', medium: -1, hard: {} }]) assert.deepEqual(R.readBests(odd), { easy: 0, medium: 0, hard: 0 }, String(odd));
  // the little ark on the Me tab is as tall as the best of them
  assert.equal(R.readBest(14), 14);
  assert.equal(R.readBest({ easy: 22, medium: 14 }), 22);
  assert.equal(R.readBest(null), 0);
});

test('ark: Medium is the game as it was before there were levels', () => {
  assert.deepEqual(R.FEEL.medium, { slow: 1, room: 1, lean: 1, gusts: 0, moves: 0 });
  // what these nine drops came to then: aboard, in the water, lean, sway and pace
  const then = [[1, 0, 0, 0.008, 4.281110832], [2, 0, -0.2562, 0.11952, 4.168646497], [3, 0, 0.06717, 0.2563488, 4.062259795], [3, 1, 0.12717, 0.3563488, 4.671598764], [4, 1, 0.063585, 0.19599184, 4.555865629], [5, 1, -0.11647725, 0.24823233, 4.446386775], [6, 1, 0.172051163, 0.32933839, 4.342824216], [7, 1, -0.320841163, 0.461578086, 4.244858232], [8, 1, -0.160420582, 0.253867948, 4.152186383]];
  let p = R.newPile();
  const now = [0.2, -0.7, 0.9, 1.3, 0, -0.4, 0.6, -0.95, 0.1].map(off => {
    p = R.land(p, off * REACH, REACH).pile;
    return [p.aboard, p.swimming, ...[p.lean, p.sway, p.pace].map(v => +v.toFixed(9))];
  });
  assert.deepEqual(now, then);
  assert.deepEqual([[14, 14, 0], [25, 30, 5], [10, 12, 40]].map(a => +R.reachFor(...a).toFixed(9)), [27.16, 31.041665542, 14.367137328]);
});

/* ------------------------------ the pals ------------------------------ */

const PET_IDS = [...fs.readFileSync(path.join(root, 'src/components/pets/registry.tsx'), 'utf8').matchAll(/^ {4}id: '(\w+)'/gm)].map(m => m[1]);

test('ark: every pal there is has been measured, and is fit to be stood on', () => {
  assert.ok(PET_IDS.length >= 24, `${PET_IDS.length} pals in the registry`);
  for (const pet of PET_IDS) assert.ok(B.LOOKS[`${pet}.2`], `${pet} has not been measured`);
  for (const key of Object.keys(B.LOOKS)) assert.ok(PET_IDS.includes(key.split('.')[0]), `${key} is nobody`);
  for (const p of B.passengers(PET_IDS)) {
    const name = `${p.pet}.${p.stage}`;
    assert.ok(p.look.head > 0 && p.look.head < p.look.foot && p.look.foot <= 260, name);
    assert.ok(p.rise >= 30 && p.rise <= 56, `${name} is ${p.rise} tall`);
    assert.ok(p.half >= 8 && p.half <= 30, `${name} is ${p.half * 2} wide`);
    for (const e of p.look.eyes ?? []) {
      assert.ok(e.x > 80 && e.x < 180 && e.y > p.look.head - 10 && e.y < p.look.foot, `${name} has an eye in the wrong place`);
      assert.match(e.skin, /^#[0-9A-F]{6}$/);
    }
  }
});

test('ark: only the pals that are out come aboard', () => {
  const pets = new Set(B.passengers(['lamb', 'dove', 'lion']).map(p => p.pet));
  assert.deepEqual([...pets].sort(), ['dove', 'lamb', 'lion']);
  // the screen asks for exactly those
  const hook = fs.readFileSync(path.join(root, 'src/games/ark/useCrew.ts'), 'utf8');
  assert.match(hook, /const pets = useAvailablePets\(\);/);
  for (const f of ['src/app/games/ark.tsx', 'src/games/ark/Scene.tsx', 'src/games/ark/useCrew.ts']) assert.doesNotMatch(fs.readFileSync(path.join(root, f), 'utf8'), /\bPETS\b/, `${f} looks at all the pals`);
});

test('ark: a pal nobody has measured, and nobody at all, are both fine', () => {
  const [stranger] = B.passengers(['okapi']);
  assert.equal(stranger.stage, 2);
  assert.ok(stranger.rise > 40 && stranger.rise < 56);
  assert.equal(B.passengers([]).length, 1);
  assert.equal(B.passengers([])[0].pet, 'lamb');
});

test('ark: everybody gets a turn, never twice running, your own pal first, and no candle early on', () => {
  const all = B.passengers(['lamb', 'dove', 'lion', 'ember', 'dragon', 'pumpkin']);
  for (let seed = 1; seed <= 200; seed++) {
    const order = B.lineUp(all, stream(seed), 'lion');
    assert.equal(all[order[0]].pet, 'lion');
    for (let i = 1; i < order.length; i++) assert.notEqual(all[order[i]].pet, all[order[i - 1]].pet, `seed ${seed}: twice running at ${i}`);
    for (let i = 0; i < 4; i++) assert.ok(all[order[i]].half >= 10, `seed ${seed}: somebody thin at ${i}`);
    for (let r = 0; r < order.length; r += all.length) assert.equal(new Set(order.slice(r, r + all.length)).size, all.length, 'everyone once in each round');
  }
  assert.deepEqual(B.lineUp(all, stream(5)), B.lineUp(all, stream(5)));
  const alone = B.passengers([]);
  assert.ok(B.lineUp(alone, stream(1), 'nobody').every(i => i === 0));
});

/* ------------------------------ whole games ------------------------------ */

const ALL = B.passengers(['lamb', 'dove', 'lion', 'ember', 'dragon', 'pumpkin', 'turkey', 'donkey', 'rat']);
const SETTING = { tall: 671, hangFirst: 320, hangPlay: 200, sea: 241, calm: false, steady: false, level: 'medium' };
const begin = (seed, over = {}) => W.newWorld({ ...SETTING, ...over }, ALL.map(p => ({ rise: p.rise, half: p.half })), B.lineUp(ALL, stream(seed), 'lamb'), seed);
const copy = w => structuredClone(w);
const FRAME = 1000 / 60;
const hanging = w => w.mates[w.turn % W.SLOTS];
/** How the one on the string would land if it were let go now. */
function foresee(w) {
  let f = W.tap(copy(w));
  for (let i = 1; i < 90; i++) {
    f = W.step(f, f.clock + FRAME);
    const n = f.news.find(x => x.kind === 'landed');
    if (n) return n.how;
  }
  return 'none';
}
/** Everything that has to be true of the world at every moment. */
function sound(w, where) {
  const flat = [];
  const walk = (v, at) => {
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) flat.push(`${at} is ${v}`);
    } else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${at}.${k}`);
  };
  walk({ ...w, bodies: 0, order: 0 }, 'world');
  assert.deepEqual(flat, [], where);
  const drawn = w.mates.filter(m => m.o > 0);
  assert.ok(drawn.length <= W.SLOTS - 1, `${where}: ${drawn.length} drawn at once`);
  assert.equal(new Set(w.mates.map(m => m.k)).size, W.SLOTS, `${where}: somebody is there twice`);
  const spots = w.mates.filter(m => m.at === 'afloat').map(m => m.spot);
  assert.equal(new Set(spots).size, spots.length, `${where}: two in one place in the water`);
}
/** Plays until `done`, letting go whenever `choose` says so. Calls `see` after every step. */
function play(w, choose, done, { see = () => {}, seconds = 900 } = {}) {
  const news = [];
  for (let i = 0; i < seconds * 60; i++) {
    const m = hanging(w);
    if (w.stage === 'play' && m.at === 'hang' && m.t >= W.READY && choose(w)) w = W.tap(w);
    w = W.step(w, w.clock < 0 ? 1000 : w.clock + FRAME);
    news.push(...w.news);
    see(w, i);
    if (done(w)) return { w, news };
  }
  assert.fail(`nothing came of it in ${seconds} seconds: ${w.pile.aboard} aboard, ${w.stage}`);
}
const near = (w, by) => Math.abs(w.side + w.x - W.topX(w)) < by;
const perfect = w => near(w, 26) && foresee(w) === 'snug';

test('ark: a pal falls straight down from where it was let go, and lands that far off', () => {
  let w = begin(3);
  for (let i = 1; i < 40; i++) w = W.step(w, 1000 + i * FRAME);
  const at = w.side + w.x;
  w = W.tap(w);
  assert.equal(hanging(w).cx, at);
  assert.equal(W.tap(w).mates[0].at, 'fall', 'a second tap changes nothing');
  let landed;
  for (let i = 0; i < 90 && !landed; i++) {
    w = W.step(w, w.clock + FRAME);
    assert.equal(w.mates[0].cx, at, 'it does not drift on the way');
    landed = w.news.find(n => n.kind === 'landed');
  }
  const reach = R.reachFor(44, ALL[w.order[0]].half, 0);
  assert.equal(landed.how, R.land(R.newPile(), at, reach).how);
});

test('ark: nobody falls past the pile, however the boat bobs', () => {
  for (let i = 0; i < 240; i++) {
    let w = begin(3);
    for (let n = 1; n < 40; n++) w = W.step(w, 1000 + n * FRAME);
    w = W.tap(w);
    while (hanging(w).y > W.topY(w) + 40) w = W.step(w, w.clock + FRAME);
    // a wave lifts the boat, at every moment of the last bit of the way
    for (let n = 0; n < 12 && w.turn === 0 && !w.pile.swimming; n++) {
      w.dipV += n === i % 12 ? 20 + i * 4 : 0;
      w = W.step(w, w.clock + FRAME);
    }
    assert.equal(w.pile.aboard + w.pile.swimming, 1, `it fell through at ${i}`);
  }
});

test('ark: somebody who sees everything can stack for ever, and nothing ever jumps', () => {
  const w0 = begin(11);
  let last = null;
  const { w, news } = play(w0, perfect, w => w.pile.aboard >= 130, {
    see: (w, i) => {
      if (i % 20 === 0) sound(w, `step ${i}`);
      if (last) {
        for (const m of w.mates) {
          const b = last.get(m.k);
          if (b && b.at === 'stand' && m.at === 'stand') assert.ok(Math.hypot(m.x - b.x, m.y - b.y) < 7, `pal ${m.k} jumped ${Math.hypot(m.x - b.x, m.y - b.y).toFixed(1)} at step ${i}`);
        }
      }
      last = new Map(w.mates.map(m => [m.k, { at: m.at, x: m.x, y: m.y }]));
    },
  });
  assert.equal(w.pile.swimming, 0);
  assert.ok(news.filter(n => n.kind === 'landed').every(n => n.how === 'snug'));
  assert.deepEqual(news.filter(n => n.kind === 'next').map(n => n.turn), Array.from({ length: 131 }, (_, i) => i), 'the screen is told of each new one in turn');
  // the camera has climbed with it: the top is on the screen, under the one on the string
  const down = w.tall - W.WATER - W.topY(w) + w.cam;
  assert.ok(down > w.hang + 90 && down < w.tall * 0.62, `the top is ${down} down a screen of ${w.tall}`);
});

test('ark: whoever lands at the edge every time does not last, and everybody ends up afloat in a place of their own', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const wild = stream(seed * 31);
    const { w, news } = play(begin(seed), w => near(w, 60) && wild() < 0.06, w => w.stage === 'done', { seconds: 400, see: (w, i) => i % 15 === 0 && sound(w, `game ${seed}, step ${i}`) });
    const over = news.filter(n => n.kind === 'over');
    assert.equal(over.length, 1);
    assert.equal(over[0].score, w.pile.aboard);
    assert.ok(w.pile.aboard < 60, `game ${seed} got to ${w.pile.aboard}`);
    const dropped = w.mates.filter(m => m.k >= 0 && m.k <= w.turn);
    assert.ok(dropped.length >= Math.min(w.turn + 1, W.SLOTS - 1));
    for (const m of dropped) assert.equal(m.at, 'afloat', `pal ${m.k} is ${m.at}`);
    // once settled, all of them are on the screen, in the water
    let s = w;
    for (let i = 0; i < 150; i++) s = W.step(s, s.clock + FRAME);
    for (const m of dropped) {
      assert.ok(Math.abs(m.x - s.side) < 135, `pal ${m.k} is ${m.x - s.side} to the side`);
      const down = s.tall - W.WATER - m.y + s.cam;
      assert.ok(down > s.tall - SETTING.sea && down < s.tall - 20, `pal ${m.k} is ${down} down a screen of ${s.tall}`);
      assert.ok(m.glad > 0);
    }
    assert.ok(Math.abs(s.birdX - s.side) < 4 && Math.abs(s.birdY - 62) < 6, 'the dove sits on the roof');
  }
});

test('ark: a pile that is always dropped on from one side goes over, from any height', () => {
  for (const high of [3, 9, 24, 70]) {
    for (const side of [1, -1]) {
      const lean = w => {
        if (w.pile.aboard < high) return perfect(w);
        const off = (w.side + w.x - W.topX(w)) / W.reachNow(w);
        return off * side > 0.3 && off * side < 1.4 && foresee(w) === 'held';
      };
      const { w, news } = play(begin(high + 50, { tall: high % 2 ? 620 : 671 }), lean, w => w.stage === 'done');
      assert.equal(w.pile.over, 'topple');
      assert.equal(Math.sign(w.pile.lean), side);
      const tipped = news.findIndex(n => n.kind === 'tipped');
      assert.ok(tipped > 0 && news.slice(tipped).filter(n => n.kind === 'plop').length >= Math.min(w.pile.aboard, 10), 'the pile made a splash');
      assert.ok(Math.abs(w.cam - (W.WATER - w.sea)) < 12, 'and the camera has come down to the water');
    }
  }
});

test('ark: with reduced motion nothing sways, squashes or tumbles, and it can still be played', () => {
  let covered = false;
  const see = w => {
    for (const m of w.mates) assert.deepEqual([m.r, m.at === 'afloat' ? 1 : m.sx, m.at === 'afloat' ? 1 : m.sy], [0, 1, 1], `pal ${m.k} moved about (${m.at})`);
    if (w.stage === 'play' && w.pile.lean === 0) assert.ok(Math.abs(w.bend) < 1e-9, 'an upright pile stands still');
    if (w.veil >= 0.99) covered = true;
  };
  const tower = play(begin(21, { calm: true }), perfect, w => w.pile.aboard >= 40, { see });
  assert.ok(tower.w.pace > R.paceAt(40) * 1.4, 'the dove is slower than it would be at the same height');
  const { w } = play(begin(22, { calm: true }), w => near(w, 90) && !near(w, 50), w => w.stage === 'done', { see });
  assert.equal(w.pile.over, 'swim');
  assert.ok(covered, 'the scene fades over to the water');
  let s = w;
  for (let i = 0; i < 60; i++) s = W.step(s, s.clock + FRAME);
  assert.equal(s.veil, 0);
});

test('ark: with a screen reader the dove waits, says truly where it is, and moves when asked', () => {
  let w = begin(31, { steady: true });
  const seen = new Set();
  let told = null;
  for (let n = 0; n < 60 && w.stage === 'play'; n++) {
    for (let i = 0; i < 110; i++) {
      w = W.step(w, w.clock < 0 ? 1000 : w.clock + FRAME);
      for (const x of w.news) if (x.kind === 'hangs') told = x;
    }
    assert.ok(told, 'it was said where it hangs');
    assert.ok(Math.abs(w.side + w.x - W.topX(w) - told.off * W.reachNow(w)) < 2, 'and there it waits');
    const how = foresee(w);
    assert.equal(how, told.snug ? 'snug' : Math.abs(told.off) <= 1 ? 'held' : 'slid', `said ${told.off.toFixed(2)}`);
    seen.add(how);
    const before = told;
    if (how === 'snug') w = W.tap(w);
    else {
      w = W.wander(w);
      w = W.step(w, w.clock + FRAME);
      told = w.news.find(x => x.kind === 'hangs');
      assert.ok(told && Math.abs(told.off - before.off) > 0.05, 'asked to move, it moved');
    }
  }
  assert.ok(w.pile.aboard >= 5 && w.pile.swimming === 0);
  assert.deepEqual([...seen].sort(), ['held', 'slid', 'snug']);
});

test('ark: away from the page and back again, it goes on from where it was', () => {
  let w = begin(41);
  for (let i = 1; i < 50; i++) w = W.step(w, 1000 + i * FRAME);
  const x = w.x;
  w = W.step(w, w.clock + 60 * 60 * 1000);
  assert.ok(Math.abs(w.x - x) < 6, `it moved ${w.x - x}`);
  // a slow phone plays the same game as a quick one
  let slow = begin(41);
  let quick = begin(41);
  for (let t = 0; t <= 2000; t += 50) slow = W.step(slow, 1000 + t);
  for (let t = 0; t <= 2000; t += 10) quick = W.step(quick, 1000 + t);
  assert.ok(Math.abs(slow.x - quick.x) < 3, `${slow.x} and ${quick.x}`);
});

/** How far the furthest of everything you can see went in one step. */
function moved(a, b) {
  const at = w => [w.birdX, w.birdY, w.birdR, w.ride * 2, w.tilt, w.cam, w.side, w.bend, w.t * 6, ...w.mates.flatMap(m => [m.x, m.y, m.r])];
  const from = at(a);
  return Math.max(...at(b).map((v, i) => Math.abs(v - from[i])));
}
/** Steps until it says `kind`, and checks that everything had slowed down to a stop by then, and stays put. */
function comesToRest(w, kind, seconds) {
  let quickest = [];
  for (let i = 0; i < seconds * 60; i++) {
    const next = W.step(w, w.clock < 0 ? 1000 : w.clock + FRAME);
    quickest = [...quickest.slice(-9), moved(w, next)];
    w = next;
    if (w.news.some(n => n.kind === kind)) {
      assert.ok(quickest[9] < 0.4, `it stopped dead: ${quickest.map(v => v.toFixed(2))}`);
      // the page needs a few frames to hear of it and to stop: nothing moves in those either
      for (let n = 0; n < 12; n++) {
        const later = W.step(w, w.clock + FRAME);
        assert.equal(moved(w, later), 0, 'and then something moved');
        assert.deepEqual(later.news, [], 'it is said once');
        w = later;
      }
      return { w, seconds: i / 60 };
    }
  }
  return assert.fail(`no ${kind} in ${seconds} seconds`);
}

test('ark: if nobody plays, it slows down and rests; the next tap wakes it, and lets nobody go', () => {
  const rest = comesToRest(begin(51), 'asleep', 60);
  assert.ok(rest.seconds > 25 && rest.seconds < 35, `after ${rest.seconds} seconds`);
  // a tap gets it going again: the same one is still on the string, and it is up to speed in half a second
  const at = rest.w.x;
  let w = W.rouse(rest.w);
  for (let i = 0; i < 30; i++) w = W.step(w, w.clock + FRAME);
  assert.equal(w.turn, 0);
  assert.equal(w.flow, 1);
  assert.ok(Math.abs(w.x - at) > 3);
});

test('ark: when all is over everybody waves once, and then nothing moves at all', () => {
  for (const calm of [false, true]) {
    const { w } = play(begin(52, { calm }), w => near(w, 90) && !near(w, 50), w => w.stage === 'done');
    const { seconds } = comesToRest(w, 'still', 20);
    assert.ok(seconds > 1.5 && seconds < 3.5, `after ${seconds} seconds`);
  }
});

test('ark: with a screen reader nothing runs while the dove waits', () => {
  let w = begin(33, { steady: true });
  for (let n = 0; n < 12 && w.stage === 'play'; n++) {
    const rest = comesToRest(w, 'asleep', 8);
    assert.ok(rest.seconds < 6, `${rest.seconds} seconds after a tap`);
    w = rest.w;
    assert.ok(Math.abs(w.side + w.x - W.topX(w) - w.goal) < 0.5, 'it is where it said it would be');
    w = n % 3 ? W.wander(w) : W.tap(w);
  }
});

test('ark: a second tap in the same breath lets nobody else go', () => {
  let w = begin(3);
  for (let i = 1; i < 60; i++) w = W.step(w, 1000 + i * FRAME);
  w = W.tap(w);
  for (let i = 0; i < 90 && w.turn === 0; i++) w = W.step(w, w.clock + FRAME);
  assert.equal(w.turn, 1);
  assert.equal(hanging(W.tap(w)).at, 'hang');
});

test('ark: turning the phone keeps the game', () => {
  const { w } = play(begin(61), perfect, w => w.pile.aboard >= 5);
  const after = W.refit(w, { ...SETTING, tall: 620, hangFirst: 300, hangPlay: 190 });
  assert.equal(after.pile.aboard, 5);
  assert.equal(after.tall, 620);
  assert.equal(after.turn, w.turn);
});

/* ------------------------------ easy, medium and hard ------------------------------ */

const LEVELS = ['easy', 'medium', 'hard'];

/** A thumb that means to let go over the middle and is off by about `miss` milliseconds, and that waits for a gust to blow over. */
function thumb(level, seed, miss, late) {
  const next = stream(seed * 7919 + 13);
  const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  let w = begin(seed, { level });
  let at = null;
  for (let now = 1000; w.stage !== 'done' && w.pile.aboard < 300; now += FRAME) {
    const m = hanging(w);
    if (w.stage === 'play' && m.at === 'hang' && m.t > 0.25) {
      const wait = (W.topX(w) - w.side - w.x) / w.vx;
      if (at === null && w.gustT > 1.9 && wait > 0 && wait < 0.3) at = now + wait * 1000 + gauss() * miss + late;
      if (at !== null && now >= at) {
        w = W.tap(w);
        at = null;
      }
    } else at = null;
    w = W.step(w, now);
  }
  return w.pile.aboard;
}

test('ark: each level is as hard as its name, for a good thumb and for a shaky one', () => {
  for (const [who, miss, late, least] of [['most people', 45, 10, 12], ['a grandfather', 110, 70, 4]]) {
    const [easy, medium, hard] = LEVELS.map(level => {
      const scores = Array.from({ length: 36 }, (_, i) => thumb(level, i + 1, miss, late)).sort((a, b) => a - b);
      return scores[18];
    });
    assert.ok(easy > medium * 1.3 && medium > hard * 1.2, `${who}: ${easy}, ${medium}, ${hard}`);
    assert.ok(hard >= least, `${who} still gets somewhere on Hard: ${hard}`);
  }
});

test('ark: at every level a careful player can go on for ever, and a careless one goes for a swim', () => {
  for (const level of LEVELS) {
    const tower = play(begin(71, { level }), perfect, w => w.pile.aboard >= 60, { see: (w, i) => i % 40 === 0 && sound(w, `${level}, step ${i}`) });
    assert.equal(tower.w.pile.swimming, 0, level);
    const { w, news } = play(begin(72, { level }), w => near(w, 120) && !near(w, 60), w => w.stage === 'done');
    assert.equal(w.pile.over, 'swim', level);
    assert.deepEqual(news.filter(n => n.kind === 'over').map(n => [n.score, n.level]), [[w.pile.aboard, level]], 'and the best is kept for the right level');
  }
});

test('ark: the wind blows on Hard only, rocks the pile, and throws nobody off', () => {
  const gusts = (level, over = {}) => {
    let widest = 0;
    // twelve are stacked, and then nobody taps until the dove has a rest
    const { w, news } = play(begin(73, { level, ...over }), w => w.pile.aboard < 12 && perfect(w), w => w.flow === 0 || w.stage !== 'play', {
      see: w => {
        if (w.pile.aboard === 12 && w.pile.lean === 0) widest = Math.max(widest, Math.abs(w.bend));
      },
    });
    return { w, n: news.filter(x => x.kind === 'gust').length, widest };
  };
  const hard = gusts('hard');
  assert.ok(hard.n >= 5 && hard.n <= 14, `${hard.n} gusts in about a minute`);
  assert.ok(hard.widest > 6, `the pile rocked by ${hard.widest}`);
  assert.equal(hard.w.pile.aboard, 12);
  assert.equal(hard.w.pile.over, '');
  for (const level of ['easy', 'medium']) assert.equal(gusts(level).n, 0, level);
  assert.equal(gusts('hard', { calm: true }).n, 0, 'nothing sways under reduced motion');
});

test('ark: a game keeps the level it began with, and can be changed until then', () => {
  const w = begin(74);
  const before = W.refit(w, { ...SETTING, level: 'easy' });
  assert.equal(before.level, 'easy');
  assert.equal(before.pile.pace, R.newPile('easy').pace);
  const { w: begun } = play(begin(74), perfect, w => w.pile.aboard >= 2);
  const after = W.refit(begun, { ...SETTING, level: 'hard' });
  assert.equal(after.level, 'medium');
  assert.equal(after.pile.aboard, 2);
});

test('ark: with a screen reader, on Hard, the dove moves over three times and no more', () => {
  const settle = w => {
    let told = null;
    for (let i = 0; i < 110; i++) {
      w = W.step(w, w.clock < 0 ? 1000 : w.clock + FRAME);
      told = w.news.find(n => n.kind === 'hangs') ?? told;
    }
    return { w, told };
  };
  for (const [level, most] of [['hard', 3], ['medium', 99], ['easy', 99]]) {
    let { w, told } = settle(begin(75, { steady: true, level }));
    let moves = 0;
    for (; moves < 12 && !told.stuck; moves++) ({ w, told } = settle(W.wander(w)));
    assert.equal(moves, Math.min(12, most), level);
    if (level !== 'hard') continue;
    const again = settle(W.wander(w));
    assert.equal(again.told, null, 'asked once more, it stays where it is');
    assert.ok(Math.abs(again.w.goal - w.goal) < 1e-9);
    // the next one can move again
    const next = settle(W.tap(again.w));
    assert.equal(next.w.turn, 1);
    assert.equal(next.told.stuck, false);
  }
});

/* ------------------------------ what is said ------------------------------ */

test('ark: the line under the choice is short, and says what is true', () => {
  for (const calm of [false, true]) for (const steady of [false, true]) {
    const says = S.levelSays(calm, steady);
    assert.deepEqual(Object.keys(says), LEVELS);
    for (const line of Object.values(says)) assert.match(line, /^[A-Z][^'"!]{10,68}\.$/);
    // no wind is promised where none blows
    if (calm || steady) assert.doesNotMatch(says.hard, /wind/);
  }
  assert.match(S.levelSays(false, false).hard, /wind/);
  assert.ok(R.FEEL.easy.slow > 1 && R.FEEL.easy.room > 1 && R.FEEL.easy.lean < 1 && R.FEEL.hard.slow < 1 && R.FEEL.hard.room < 1);
  assert.match(S.levelSays(true, true).hard, /three times/);
  assert.equal(R.FEEL.hard.moves, 3);
});

test('ark: there is something warm to say for every score', () => {
  assert.ok(S.LINES.length >= 12, `${S.LINES.length} lines`);
  assert.equal(new Set(S.LINES).size, S.LINES.length);
  for (const line of S.LINES) {
    assert.match(line, /^[A-Z].*\.$/);
    assert.ok(line.length <= 80, line);
    assert.ok(!/['"!]/.test(line), line);
  }
  for (let score = 0; score <= 250; score++) for (let turn = 0; turn < 6; turn++) assert.ok(S.LINES.includes(S.endingLine(score, turn)));
  const all = score => [0, 1, 2, 3, 4, 5].map(t => S.endingLine(score, t)).join(' ');
  // the ones that name a number are only said of it
  assert.match(all(0), /Nobody/);
  assert.match(all(1), /One/);
  for (let score = 0; score <= 250; score++) {
    if (score !== 2) assert.doesNotMatch(all(score), /Two by two/);
    if (score < 10 || score > 12) assert.doesNotMatch(all(score), /Ten high/);
    if (score < 50 || score > 74) assert.doesNotMatch(all(score), /Fifty/);
    if (score < 100) assert.doesNotMatch(all(score), /A hundred/);
  }
});

test('ark: what is shared says how many, and nothing about who', () => {
  assert.equal(S.shareLine(14), 'I got 14 pals onto the ark before we all went swimming');
  assert.equal(S.shareLine(1), 'I got 1 pal onto the ark before we all went swimming');
  assert.match(S.shareLine(0), /^I got nobody onto the ark/);
  assert.equal(S.shareLine(14, 'hard'), 'Ark Stack, Hard: I got 14 pals onto the ark before we all went swimming');
  assert.match(S.shareLine(0, 'easy'), /^Ark Stack, Easy: I got nobody/);
  assert.equal(S.onLevel('medium'), '');
  assert.equal(S.onLevel('hard'), ' on Hard');
  assert.equal(S.aboardWords(0), 'Nobody aboard');
  assert.equal(S.aboardWords(1), '1 pal aboard');
  assert.equal(S.aboardWords(2), '2 pals aboard');
});

test('ark: the hints point the right way', () => {
  assert.match(S.leanWords(-0.7), /leaning left.*to the right/);
  assert.match(S.leanWords(0.7), /leaning right.*to the left/);
  assert.match(S.hangingWords('Lamb', -0.5, false), /^The lamb is a little to the left/);
  assert.match(S.hangingWords('Lamb', 0.9, false), /well to the right/);
  assert.match(S.hangingWords('Lamb', 2, false), /too far to the right/);
  assert.match(S.hangingWords('Sea dragon', 0.1, true), /^The sea dragon is right over the middle/);
  for (const off of [0, 0.5, 0.9, 2]) assert.match(S.hangingWords('Lamb', off, off === 0, true), /can\u2019t move over again\.$/);
});

/* ------------------------------ the screen ------------------------------ */

test('ark: the page opens on its title, and remembers your best', async () => {
  const w = makeWorld({ name: 'a phone', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, hour: 10, data: 'empty', tiny: true, storage: { 'saint.games.ark': '14' } });
  await atHour(10, async () => {
    const mod = w.load(path.join(root, 'src/app/games/ark.tsx'));
    const text = await w.mount('ark.tsx', w.React.createElement(mod.default));
    assert.match(text, /Ark Stack/);
    assert.match(text, /Your best is 14\./);
    assert.match(text, /Tap anywhere to let go\./);
    for (const level of ['Easy', 'Medium', 'Hard']) assert.match(text, new RegExp(level));
    assert.match(text, /Not too slow, not too fast\./);
  });
  assert.deepEqual(w.problems, []);
});

test('ark: the page opens at the level you chose, with your best at that level', async () => {
  const w = makeWorld({ name: 'a phone', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: false, questsDone: 1, event: false, hour: 10, data: 'empty', tiny: true, storage: { 'saint.games.ark': '{"easy":22,"medium":14}', 'saint.games.ark.level': '"easy"' } });
  await atHour(10, async () => {
    const mod = w.load(path.join(root, 'src/app/games/ark.tsx'));
    const text = await w.mount('ark.tsx', w.React.createElement(mod.default));
    assert.match(text, /Your best on Easy is 22\./);
    assert.match(text, /A slow dove\. Pals hold on tight\./);
  });
  assert.deepEqual(w.problems, []);
});

// What runs on the UI thread may only call what can run there, and may only use what is written above it: a worklet
// takes its surroundings along when it is made. A mistake here closes the app on a phone, and a browser never shows it.
test('ark: everything on the UI thread is fit to run there', () => {
  const SAFE = new Set(['scheduleOnRN', 'String', 'Number']);
  const METHODS = new Set(['get', 'set', 'push', 'concat', 'slice', 'some', 'map']);
  const files = ['src/games/ark/rules.ts', 'src/games/ark/world.ts', 'src/games/ark/Scene.tsx', 'src/app/games/ark.tsx'];
  const parsed = new Map(files.map(f => [f, ts.createSourceFile(f, fs.readFileSync(path.join(root, f), 'utf8'), ts.ScriptTarget.ES2022, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)]));
  const isWorklet = fn => {
    const first = fn.body && ts.isBlock(fn.body) ? fn.body.statements[0] : null;
    return !!first && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === 'worklet';
  };
  const worklets = new Map(files.map(f => [f, new Set(parsed.get(f).statements.filter(s => ts.isFunctionDeclaration(s) && isWorklet(s)).map(s => s.name.text))]));
  const everywhere = new Set([...worklets.values()].flatMap(s => [...s]));
  const bad = [];
  let looked = 0;
  for (const f of files) {
    const sf = parsed.get(f);
    const line = n => `${f}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
    /** Where each of the file's own names is written. */
    const home = new Map();
    for (const s of sf.statements) {
      if (ts.isFunctionDeclaration(s)) home.set(s.name.text, s.getStart());
      if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name)) home.set(d.name.text, s.getStart());
    }
    const check = (fn, top) => {
      looked += 1;
      const visit = n => {
        if (ts.isCallExpression(n)) {
          const c = n.expression;
          const fine = ts.isIdentifier(c) ? SAFE.has(c.text) || everywhere.has(c.text) : ts.isPropertyAccessExpression(c) && (METHODS.has(c.name.text) || (ts.isIdentifier(c.expression) && c.expression.text === 'Math'));
          if (!fine) bad.push(`${line(n)} calls ${c.getText()}`);
          if (ts.isIdentifier(c) && c.text === 'scheduleOnRN') return n.arguments.slice(1).forEach(visit);
        }
        if (top && ts.isIdentifier(n) && home.has(n.text) && home.get(n.text) > fn.getStart() && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)) bad.push(`${line(n)} uses ${n.text}, which is written further down`);
        ts.forEachChild(n, visit);
      };
      visit(fn.body);
    };
    for (const s of sf.statements) if (ts.isFunctionDeclaration(s) && isWorklet(s)) check(s, true);
    const find = n => {
      if (ts.isCallExpression(n)) {
        const [a] = n.arguments;
        const c = n.expression;
        const inline = a && (ts.isArrowFunction(a) || ts.isFunctionExpression(a));
        if (inline && ts.isIdentifier(c) && /^use(AnimatedStyle|FrameCallback|DerivedValue)$/.test(c.text)) check(a, false);
        if (inline && ts.isPropertyAccessExpression(c) && c.name.text === 'onBegin') check(a, false);
      }
      ts.forEachChild(n, find);
    };
    find(sf);
  }
  assert.ok(looked > 45, `looked at ${looked}`);
  assert.deepEqual(bad, []);
  for (const f of files.slice(0, 2)) {
    const plain = parsed.get(f).statements.filter(s => ts.isFunctionDeclaration(s) && !isWorklet(s)).map(s => s.name.text);
    assert.deepEqual(plain, [], `${f}: every function here is used on the UI thread`);
  }
});
