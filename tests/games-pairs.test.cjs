// Two by Two (src/games/pairs): the deal, the turning, what is kept on the phone, where everything goes on every phone,
// and what Noah says.
const assert = require('node:assert/strict');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');

const R = load('src/games/pairs/rules.ts');
const L = load('src/games/pairs/layout.ts');
const W = load('src/games/pairs/lines.ts');
const { stream } = load('src/games/day.ts');
const { LEVELS } = load('src/games/level.ts');
const { ANIMALS, SIZES, deal, early, isBegun, isDone, isGone, isPair, keep, readRound, readSaved, settle, sizeOf, turn } = R;

const plain = x => JSON.parse(JSON.stringify(x));
const ID = SIZES.map(s => s.id);
/** Where the other card like this one is. */
const mateOf = (round, i) => round.cards.findIndex((a, k) => k !== i && a === round.cards[i]);
/** A card that is still there and is not like this one. */
const strangerTo = (round, i) => round.cards.findIndex((a, k) => k !== i && a !== round.cards[i] && !isGone(round, k));
/** Plays a round from wherever it is, finding every pair at the first try. */
function finish(round) {
  let r = round;
  for (let i = 0; i < r.cards.length; i++) if (!isGone(r, i)) r = settle(turn(turn(r, i), mateOf(r, i)));
  return r;
}
const nothingSaved = () => readSaved(null);

/* ------------------------------ the deal ------------------------------ */

test('pairs: every animal dealt is there exactly twice, and there are as many pairs as the size says', () => {
  for (const size of SIZES) {
    for (let seed = 1; seed <= 200; seed++) {
      const round = deal(size.id, stream(seed));
      assert.equal(round.cards.length, size.pairs * 2);
      const count = {};
      for (const a of round.cards) {
        assert.ok(ANIMALS.includes(a), a);
        count[a] = (count[a] ?? 0) + 1;
      }
      assert.equal(Object.keys(count).length, size.pairs);
      assert.ok(Object.values(count).every(n => n === 2), JSON.stringify(count));
      assert.deepEqual([round.aboard.length, round.up.length, round.turns], [0, 0, 0]);
    }
  }
});

test('pairs: who comes, and where they lie, changes from deal to deal', () => {
  const seen = new Set();
  const guests = new Set();
  const first = {};
  for (let seed = 1; seed <= 300; seed++) {
    const { cards } = deal('few', stream(seed));
    seen.add(cards.join());
    cards.forEach(a => guests.add(a));
    first[cards[0]] = (first[cards[0]] ?? 0) + 1;
  }
  assert.equal(seen.size, 300, 'no two deals are the same');
  assert.equal(guests.size, ANIMALS.length, 'everybody gets a turn');
  assert.ok(Object.values(first).every(n => n < 60), 'no animal is favoured for the first card');
});

test('pairs: on the biggest board the one pair without cards is on the ark already', () => {
  for (let seed = 1; seed <= 50; seed++) {
    const round = deal('everybody', stream(seed));
    const who = early(round);
    assert.ok(ANIMALS.includes(who) && !round.cards.includes(who));
  }
  assert.equal(early(deal('few', stream(1))), null);
  assert.equal(early(deal('boatload', stream(1))), null);
});

/* ------------------------------ turning ------------------------------ */

test('pairs: one card, then another, makes one turn; a pair goes aboard and the rest turn back', () => {
  const start = deal('few', stream(4));
  const one = turn(start, 0);
  assert.deepEqual([one.up, one.turns], [[0], 0]);
  assert.equal(settle(one), one, 'one card showing stays as it is');
  const match = turn(one, mateOf(one, 0));
  assert.ok(isPair(match));
  assert.deepEqual([match.turns, match.aboard.length], [1, 0], 'they are still on the board while they are looked at');
  const aboard = settle(match);
  assert.deepEqual([aboard.aboard, aboard.up, aboard.turns, aboard.quiet], [[start.cards[0]], [], 1, 0]);
  assert.ok(isGone(aboard, 0) && isGone(aboard, mateOf(start, 0)));

  const miss = turn(one, strangerTo(one, 0));
  assert.ok(!isPair(miss));
  const back = settle(miss);
  assert.deepEqual([back.aboard, back.up, back.turns, back.quiet], [[], [], 1, 1]);
  assert.deepEqual(start, deal('few', stream(4)), 'nothing was changed in place');
});

test('pairs: there is nothing to turn in a card that shows, has gone, or never was', () => {
  const start = deal('few', stream(9));
  const one = turn(start, 3);
  assert.equal(turn(one, 3), one, 'tapping the same card twice');
  const two = turn(one, strangerTo(one, 3));
  for (const i of two.up) assert.equal(turn(two, i), two, 'a double tap on the second card does not hide it again');
  const gone = settle(turn(one, mateOf(one, 3)));
  assert.equal(turn(gone, 3), gone);
  for (const i of [-1, 12, 1.5, NaN, Infinity, undefined]) assert.equal(turn(start, i), start, String(i));
});

test('pairs: a quick third tap settles the two first, and never more than two show', () => {
  const start = deal('boatload', stream(12));
  // after a miss: both turn back, the third one shows
  const miss = turn(turn(start, 0), strangerTo(start, 0));
  const third = start.cards.findIndex((_, i) => !miss.up.includes(i));
  const now = turn(miss, third);
  assert.deepEqual([now.up, now.turns, now.aboard], [[third], 1, []]);
  // after a match: the pair goes aboard, the third one shows
  const match = turn(turn(start, 0), mateOf(start, 0));
  const other = strangerTo(start, 0);
  const then = turn(match, other);
  assert.deepEqual([then.up, then.turns, then.aboard], [[other], 1, [start.cards[0]]]);
  // the timer that comes late finds nothing to do
  assert.equal(settle(then), then);

  // somebody drums on the whole board
  const next = stream(77);
  let r = start;
  for (let n = 0; n < 4000; n++) {
    const before = r;
    r = turn(r, Math.floor(next() * 22) - 1);
    if (next() < 0.1) r = settle(r);
    assert.ok(r.up.length <= 2 && new Set(r.up).size === r.up.length);
    assert.ok(r.up.every(i => !isGone(r, i)));
    assert.ok(r.aboard.length >= before.aboard.length && r.turns - before.turns <= 1);
    assert.equal(new Set(r.aboard).size, r.aboard.length);
  }
  assert.ok(isDone(settle(r)), 'even that gets everybody aboard in the end');
});

test('pairs: a round is over when everyone is aboard, and not before', () => {
  for (const size of SIZES) {
    let r = deal(size.id, stream(21));
    for (let i = 0; i < r.cards.length; i++) {
      if (isGone(r, i)) continue;
      assert.ok(!isDone(r));
      r = settle(turn(turn(r, i), mateOf(r, i)));
    }
    assert.ok(isDone(r));
    assert.equal(r.turns, size.pairs, 'a perfect round takes one turn for each pair');
    assert.equal(turn(r, 0), r, 'and there is nothing left to turn');
  }
});

/* ------------------------------ what is kept ------------------------------ */

test('pairs: a round in progress is kept for its own size, and only when something changed', () => {
  const none = nothingSaved();
  const a = turn(deal('few', stream(1)), 0);
  const one = keep(none, a);
  assert.equal(one.rounds.few, a);
  assert.equal(keep(one, a), one, 'the same again changes nothing');
  const b = turn(deal('boatload', stream(2)), 5);
  const two = keep(one, b);
  assert.deepEqual([two.rounds.few, two.rounds.boatload, two.rounds.everybody], [a, b, null], 'each size has a round of its own');
  assert.deepEqual(none, nothingSaved());
});

test('pairs: a board nobody has touched is nothing to come back to', () => {
  const none = nothingSaved();
  const fresh = deal('few', stream(6));
  assert.ok(!isBegun(fresh) && isBegun(turn(fresh, 0)) && isBegun(settle(turn(turn(fresh, 0), strangerTo(fresh, 0)))));
  assert.equal(keep(none, fresh), none, 'dealing it changes nothing');
  // starting over and then leaving: the old round does not come back from the dead
  const old = keep(none, turn(deal('few', stream(1)), 0));
  assert.equal(keep(old, fresh).rounds.few, null);
});

test('pairs: the best is the fewest turns, for each size, and the finished round is let go', () => {
  const done = finish(deal('few', stream(3)));
  const slow = { ...done, turns: 15 };
  let saved = keep(nothingSaved(), { ...slow });
  assert.deepEqual([saved.best.few, saved.rounds.few], [15, null]);
  assert.equal(keep(saved, { ...slow, turns: 15 }), saved, 'as good as the best changes nothing');
  assert.equal(keep(saved, { ...slow, turns: 19 }), saved, 'worse is not held against anybody');
  saved = keep(saved, { ...slow, turns: 11 });
  assert.equal(saved.best.few, 11);
  assert.deepEqual([saved.best.boatload, saved.best.everybody], [null, null]);
});

test('pairs: the last pair counts from the moment it is turned over, should the app be closed right then', () => {
  const start = deal('few', stream(8));
  let r = start;
  const last = r.cards.length - 1;
  for (let i = 0; i < r.cards.length; i++) if (!isGone(r, i) && r.cards[i] !== r.cards[last]) r = settle(turn(turn(r, i), mateOf(r, i)));
  r = turn(turn(r, last), mateOf(r, last));
  assert.ok(!isDone(r) && isPair(r));
  const saved = keep(nothingSaved(), r);
  assert.deepEqual([saved.rounds.few, saved.best.few], [null, 6]);
  assert.equal(keep(saved, settle(r)), saved, 'and does not count again when it lands');
});

test('pairs: what was saved comes back just as it was', () => {
  let saved = nothingSaved();
  let r = deal('everybody', stream(31));
  for (let n = 0; n < 9; n++) r = turn(settle(r), (n * 7) % 30);
  assert.equal(r.up.length, 1);
  // with one card showing, and between turns
  for (const at of [r, settle(turn(r, 29))]) {
    saved = keep(saved, at);
    assert.deepEqual(readSaved(plain(saved)).rounds.everybody, plain(at));
  }
  saved = keep(saved, finish(deal('few', stream(5))));
  assert.deepEqual(readSaved(plain(saved)), plain(saved));
});

test('pairs: two cards left showing are settled when the round comes back', () => {
  const start = deal('few', stream(6));
  const miss = turn(turn(start, 0), strangerTo(start, 0));
  assert.deepEqual(readRound(plain(miss), 'few'), plain(settle(miss)));
  const match = turn(turn(start, 0), mateOf(start, 0));
  assert.deepEqual(readRound(plain(match), 'few'), plain(settle(match)));
});

test('pairs: anything at all can have been saved', () => {
  const empty = { rounds: { few: null, boatload: null, everybody: null }, best: { few: null, boatload: null, everybody: null } };
  const junk = [null, undefined, 0, 1, NaN, '', 'x', true, [], [1, 2], {}, { rounds: null, best: null }, { rounds: [], best: [] }, { rounds: 'few', best: 7 }];
  for (const raw of junk) assert.deepEqual(readSaved(raw), empty, JSON.stringify(raw));
  const good = plain(deal('few', stream(2)));
  const bad = {
    'no cards': { ...good, cards: undefined },
    'cards that are not a list': { ...good, cards: 'fox' },
    'too few': { ...good, cards: good.cards.slice(1) },
    'too many': { ...good, cards: [...good.cards, 'fox', 'fox'] },
    'an animal nobody knows': { ...good, cards: ['dodo', ...good.cards.slice(1)] },
    'three of a kind': { ...good, cards: good.cards.map((a, i) => (i === good.cards.findIndex(x => x !== good.cards[0]) ? good.cards[0] : a)) },
    'not even words': { ...good, cards: good.cards.map((_, i) => i) },
    'everyone aboard': { ...good, aboard: [...new Set(good.cards)] },
    'a round of another size': plain(deal('boatload', stream(2))),
  };
  for (const [what, raw] of Object.entries(bad)) assert.equal(readRound(raw, 'few'), null, what);

  // the cards are sound, the rest is not: the round is kept and mended
  const mended = raw => readRound({ ...good, ...raw }, 'few');
  for (const aboard of [null, 'all', {}, [1, 2], ['dodo'], ['dodo', good.cards[0], good.cards[0]]]) {
    const r = mended({ aboard });
    assert.ok(r && r.aboard.every(a => good.cards.includes(a)) && r.aboard.length <= 1 && r.turns >= r.aboard.length, JSON.stringify(aboard));
  }
  for (const up of [null, 'x', [99], [-1], [0.5], ['0'], [NaN], [0, 0], [0, 1, 2], [{}]]) {
    const r = mended({ up });
    assert.ok(r && r.up.length <= 1 && r.up.every(i => i in r.cards), JSON.stringify(up));
  }
  for (const turns of [null, -3, 2.5, 'many', Infinity]) assert.equal(mended({ turns }).turns, 0, String(turns));
  assert.equal(mended({ quiet: 50, turns: 3 }).quiet, 3);

  // a best nobody could have
  assert.deepEqual(readSaved({ best: { few: 5, boatload: -1, everybody: '20' } }).best, empty.best);
  assert.deepEqual(readSaved({ best: { few: 6, boatload: 10.5, everybody: 40 } }).best, { few: 6, boatload: null, everybody: 40 });
});

/* ------------------------------ where everything goes ------------------------------ */

const PHONES = [
  ['iPhone SE, the first', 320, 568, 20, 0],
  ['a small Android', 360, 640, 24, 0],
  ['a small Android with buttons', 360, 640, 24, 48],
  ['iPhone SE, the third', 375, 667, 20, 0],
  ['iPhone 11 Pro', 375, 812, 44, 34],
  ['iPhone 14', 390, 844, 47, 34],
  ['iPhone 16 Pro', 402, 874, 62, 34],
  ['Pixel', 412, 915, 32, 24],
  ['iPhone 16 Pro Max', 440, 956, 62, 34],
  ['iPad mini', 744, 1133, 24, 20],
  ['iPad', 1024, 1366, 24, 20],
];

test('pairs: on every phone the whole board fits without scrolling, in cards a thumb can hit', () => {
  for (const [phone, w, h, top, bottom] of PHONES) {
    for (const type of [1, 1.35, 3]) {
      for (const size of SIZES) {
        const at = `${phone}, ${size.name}, words at ${type}`;
        const p = L.plan(size.id, { w, h, top, bottom, type });
        assert.equal(p.cols * p.rows, size.pairs * 2, at);
        assert.ok(p.card.w >= L.THUMB && p.card.h >= L.THUMB, `${at}: a card is ${p.card.w} by ${p.card.h}`);
        assert.ok(p.card.h >= p.card.w, `${at}: a card is wider than it is tall`);
        // from the top down: the back button, the boat, the shore, the cards, Noah's line
        assert.ok(p.head >= top && p.boat.y >= p.head + L.HEAD, at);
        assert.ok(p.boat.x >= 0 && p.boat.x + L.BOAT_W * p.boat.k <= w, at);
        assert.ok(p.sea > p.boat.y && p.shore > p.sea, at);
        for (let i = 0; i < size.pairs * 2; i++) {
          const c = L.cardAt(p, i);
          assert.ok(c.x >= 10 && c.x + p.card.w <= w - 10 && c.y >= p.shore && c.y + p.card.h <= p.line.y, `${at}: card ${i + 1}`);
        }
        assert.ok(p.line.y + p.line.h <= h - bottom && p.line.x >= 10 && p.line.x + p.line.w <= w - 10, at);
      }
    }
  }
});

test('pairs: a screen of any shape at all gives sizes that can be drawn', () => {
  for (const [w, h] of [[320, 227], [390, 338], [100, 100], [1, 1], [0, 0], [2000, 300], [300, 3000]]) {
    for (const size of ID) {
      const p = L.plan(size, { w, h, top: 47, bottom: 34 });
      for (const n of [p.card.w, p.card.h, p.boat.k, p.shore, p.board.w, p.board.h, p.line.w, p.line.h]) assert.ok(Number.isFinite(n) && n >= 0, `${w} by ${h}, ${size}: ${n}`);
      const first = L.harbour({ w, h, top: 47, bottom: 34 }, 173);
      assert.ok(first.boat.k > 0 && first.shore > first.sea && first.sea > 0);
    }
  }
});

/** Everybody who can be on the boat, on the screen, as circles. */
const crowd = (size, at) => L.BERTHS[size].flatMap(b => b.spots.map(s => L.spotAt(at, s)));
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
const sunOf = ({ sun }) => ({ x: sun.x, y: sun.y, r: sun.r * 1.5 });
/** How wide and high a cloud is, as drawn in arkArt.tsx. */
const cloudBox = c => ({ left: c.x - 24 * c.s, right: c.x + 22 * c.s, top: c.y - 17 * c.s, foot: c.y + 11 * c.s });

test('pairs: the sun and the clouds keep clear of the buttons, the words and everybody aboard', () => {
  for (const [phone, w, h, top, bottom] of PHONES) {
    for (const { id } of SIZES) {
      const at = `${phone}, ${id}`;
      const p = L.plan(id, { w, h, top, bottom });
      const sun = sunOf(p.weather);
      const side = L.marginOf(w);
      const buttons = [side + 22, w - side - 22].map(x => ({ x, y: p.head + 22, r: 22 }));
      for (const b of buttons) assert.ok(apart(sun, b) >= 0, `${at}: the sun is behind a button`);
      for (const g of crowd(id, p)) {
        assert.ok(apart(sun, { ...g, r: g.s * 0.42 }) >= 0, `${at}: the sun is behind somebody's head`);
        for (const c of p.weather.clouds.map(cloudBox)) assert.ok(g.x + g.s / 2 <= c.left || g.x - g.s / 2 >= c.right || g.y - g.s / 2 >= c.foot, `${at}: a cloud is behind somebody's head`);
      }
      for (const c of p.weather.clouds.map(cloudBox)) {
        assert.ok(c.left >= 0 && c.right <= w && c.top > top, `${at}: a cloud is cut off`);
        // the name of the round and its turns, in the middle of the top row
        assert.ok(c.right <= w / 2 - 62 || c.left >= w / 2 + 62, `${at}: a cloud is behind the words`);
      }
    }
    for (const words of [top + 126, top + 148, top + 190]) {
      const first = L.harbour({ w, h, top, bottom }, words);
      const sun = sunOf(first.weather);
      assert.ok(first.boat.y + 17 * first.boat.k >= words + 8, `${phone}: the roof is under the words`);
      for (const berth of L.BERTHS.few) for (const s of berth.spots) assert.ok(apart(sun, { ...L.spotAt(first, s), r: (s.s * first.boat.k) / 2 }) > 0, phone);
      assert.ok(sun.y - sun.r > top && sun.x + sun.r <= w && sun.y + sun.r <= top + 104, `${phone}: the sun is behind the line under the title`);
    }
  }
});

test('pairs: no star is a speck on a word or a button, and there are still enough of them for a night', () => {
  const inside = (s, left, right, top, foot) => s.x + s.r > left && s.x - s.r < right && s.y + s.r > top && s.y - s.r < foot;
  for (const [phone, w, h, top, bottom] of PHONES) {
    for (const { id } of SIZES) {
      const p = L.plan(id, { w, h, top, bottom });
      const side = L.marginOf(w);
      assert.ok(p.weather.stars.length >= 5, `${phone}, ${id}: ${p.weather.stars.length} stars`);
      for (const s of p.weather.stars) {
        assert.ok(s.x > 0 && s.x < w && s.y > 0 && s.y < p.sea, `${phone}, ${id}`);
        assert.ok(!inside(s, w / 2 - 85, w / 2 + 85, p.head, p.head + 44), `${phone}, ${id}: a star is behind the name or the turns`);
        for (const x of [side, w - side - 44]) assert.ok(!inside(s, x, x + 44, p.head, p.head + 44), `${phone}, ${id}: a star is behind a button`);
      }
    }
    for (const words of [top + 126, top + 148, top + 190]) {
      const { stars } = L.harbour({ w, h, top, bottom }, words).weather;
      assert.ok(stars.length >= 4, `${phone}: ${stars.length} stars on the first page`);
      // the title and its line are never wider than this
      for (const s of stars) assert.ok(!inside(s, 20, Math.min(w - 20, 330), top + 68, words), `${phone}: a star is behind the title`);
    }
  }
});

test('pairs: on the first page the picture takes what the levels leave, and they all stay in sight', () => {
  for (const [phone, w, h, top, bottom] of PHONES) {
    const words = top + 126 + (w < 344 ? 22 : 0);
    const first = L.harbour({ w, h, top, bottom }, words);
    const under = L.rowOf(h) * 3 + 12 + (h < L.NOAH_FROM ? 0 : 68);
    assert.ok(first.shore + under <= h - bottom, `${phone}: the levels end at ${Math.round(first.shore + under)} of ${h - bottom}`);
    assert.ok(first.shore - first.sea >= 20, `${phone}: hardly any sea`);
    // nobody in the queue on the hill (131 high, see PairsScene.tsx) stands behind the words
    if (L.harbourFits(w, first.sea, words)) assert.ok(first.sea - 131 * L.zoomOf(w) > words + 4, phone);
  }
  const shown = PHONES.filter(([, w, h, top, bottom]) => L.harbourFits(w, L.harbour({ w, h, top, bottom }, top + 126).sea, top + 126)).map(([phone]) => phone);
  for (const phone of ['iPhone SE, the third', 'iPhone 11 Pro', 'iPhone 14', 'iPhone 16 Pro', 'Pixel', 'iPhone 16 Pro Max']) assert.ok(shown.includes(phone), `the harbour is painted on ${phone}`);
});

test('pairs: there is a place on the ark for everybody, and nobody stands in front of a window', () => {
  for (const size of SIZES) {
    const places = L.BERTHS[size.id];
    assert.equal(places.length, size.pairs + (size.id === 'everybody' ? 1 : 0), 'one each, and one more for the pair who came early');
    const taken = new Set();
    for (let n = 0; n < size.pairs; n++) taken.add(L.berthOf(size.id, n));
    assert.equal(taken.size, size.pairs);
    const spots = places.flatMap(b => b.spots.map(s => ({ ...s, at: b.at })));
    for (const s of spots) assert.ok(s.x - s.s / 2 >= 4 && s.x + s.s / 2 <= L.BOAT_W - 4 && s.y - s.s / 2 >= -6 && s.y + s.s / 2 < L.BOAT_DRY, `${size.id}: ${JSON.stringify(s)}`);
    const windows = spots.filter(s => s.at === 'hole');
    for (const a of windows) {
      for (const b of spots) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= (a.s + b.s) / 2 - (b.at === 'hole' ? 0 : 6), `${size.id}: ${JSON.stringify(a)} and ${JSON.stringify(b)}`);
    }
  }
});

/* ------------------------------ Noah ------------------------------ */

test('pairs: what Noah says is short, kind and clean', () => {
  const lines = [...Object.values(W.ABOARD), ...W.WAITING, ...W.ALL_IN, ...ANIMALS.map(W.earlyLine)];
  assert.ok(new Set(lines).size >= 20);
  assert.equal(Object.keys(W.ABOARD).length, ANIMALS.length, 'a line for every animal');
  for (const line of lines) {
    assert.ok(line.length <= W.LONGEST, `too long for a small phone: ${line}`);
    assert.match(line, /^[A-Z].*[.?]$/, line);
    assert.doesNotMatch(line, /'|"|!|\b(drown|dead|die|dies|death|flood|hell|devil|stupid|fat|ugly|left behind)\b/i, line);
  }
  for (const a of ANIMALS) assert.ok(W.ABOARD[a].toLowerCase().includes(R.TWO_OF[a]), `${a}: ${W.ABOARD[a]}`);
  // "and the Lord shut him in" (Genesis 7:16): it was not Noah who closed the door
  for (const line of lines) assert.doesNotMatch(line, /\bI\b[^.]*\b(clos|shut)/i, line);
});

test('pairs: Noah greets each pair, speaks up when it is quiet, and has the last word', () => {
  for (const id of ID) {
    for (let seed = 1; seed <= 60; seed++) {
      let r = deal(id, stream(seed));
      const hello = W.noahSays(r);
      assert.equal(hello, early(r) ? W.earlyLine(early(r)) : hello);
      assert.ok(id === 'everybody' || W.WAITING.includes(hello));
      assert.equal(W.noahSays(readRound(plain(r), id)), hello, 'the same when you come back to it');
      r = settle(turn(turn(r, 0), mateOf(r, 0)));
      assert.equal(W.noahSays(r), W.ABOARD[r.cards[0]]);
      const said = [1, 2, 3, 4, 5, 6, 7, 8].map(quiet => W.noahSays({ ...r, quiet }));
      assert.ok(said.slice(0, 3).every(s => s === W.ABOARD[r.cards[0]]), 'not chattering on every turn');
      assert.ok(W.WAITING.includes(said[3]) && said[3] !== said[7]);
      r = finish(r);
      assert.ok(W.ALL_IN.includes(W.noahSays(r)));
      const verse = W.verseFor(r);
      assert.ok(verse && W.VERSES.includes(verse));
    }
  }
});

test('pairs: the verses are written as the app writes them', () => {
  for (const { text, ref } of W.VERSES) {
    assert.match(ref, /^(Genesis|Psalm) \d+:\d+$/);
    assert.doesNotMatch(text, /LORD|'|"/, ref);
    assert.ok(text.length <= 110, `${ref} is too long for the page`);
  }
});

test('pairs: the three sizes are Easy, Medium and Hard, and what was kept before they were called so still counts', () => {
  assert.deepEqual(plain(SIZES.map(s => s.level)), plain(LEVELS), 'each level once, the easy one first');
  assert.deepEqual(SIZES.map(s => [s.level, s.name, s.pairs]), [['easy', 'A few', 6], ['medium', 'A boatload', 10], ['hard', 'Everybody', 15]]);
  const before = { rounds: { few: null, boatload: plain(turn(deal('boatload', stream(3)), 4)), everybody: null }, best: { few: 9, boatload: 17, everybody: 31 } };
  assert.deepEqual(plain(readSaved(before)), before);
  assert.equal(sizeOf('boatload').pairs, 10);
  assert.equal(sizeOf('nonsense').id, 'few');
});
