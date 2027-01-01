// The shelf on the Me tab (src/games/shelf, src/games/Shelf.tsx): what stands on it for whatever the games had saved,
// also when that is broken, half written or from an older build; what it says; and that it fits on every phone.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { makeWorld } = require('./helpers/labsHarness.cjs');

const S = load('src/games/shelf/rules.ts');
const { parseSaved } = load('src/experiments/saved.ts');
const { THINGS } = S;

/** As it comes back from the phone. */
const again = value => parseSaved(JSON.stringify(value));
const counts = (...n) => Object.fromEntries(THINGS.map((t, i) => [t, n[i] ?? 0]));
const gathered = (...n) => ({ n: counts(...n), grid: null, who: null });

/* ------------------------------ what the games themselves save ------------------------------ */

/** One finished game of each, played with the game's own rules, and saved the way the game saves it. */
function played() {
  const M = load('src/games/manna/rules.ts');
  let round = M.begin({ word: 'bread', ref: 'John 6:35', text: 'I am the bread of life', hint: 'It rises.' }, '2027-01-01');
  for (const letter of 'bread') round = M.typed(round, letter);

  const C = load('src/games/cross/play.ts');
  const { CLUES } = load('src/games/packs/clue.ts');
  const cross = load('src/games/cross/grid.ts').makeCross(CLUES, 7);
  const done = { ...C.startPlay(cross), letters: cross.rows.join('') };

  const G = load('src/games/mustard/rules.ts');
  let garden = G.readPlay(null);
  for (let i = 0; garden.best < 4 && i < 400; i++) garden = (G.move(garden, G.DIRS[i % 4]) ?? { play: garden }).play;

  const W = load('src/games/whoami/rules.ts');
  const { PEOPLE, WHO } = load('src/games/packs/who.ts');
  const people = PEOPLE ?? WHO;
  const met = [people[0], people[1]].reduce((all, who) => W.meet(all, { ...W.begin(who), end: 'named' }), []);

  return {
    saved: { manna: M.gather(M.readBasket(null), M.sent(round)), crossword: C.put(C.EMPTY, 'today', '2027-01-01', done), mustard: garden, whoami: met, ark: 9 },
    cross,
    last: people[1].name,
    best: garden.best,
  };
}

test('shelf: it shows what the games themselves have saved', () => {
  const { saved, cross, last, best } = played();
  const g = S.readGathered(again(saved));
  assert.ok(best >= 4, 'the garden grew');
  assert.deepEqual(g.n, { manna: 1, crossword: 1, mustard: best, whoami: 2, ark: 9 });
  assert.deepEqual(g.grid, cross.rows, 'the crossword on top is the one just finished');
  assert.equal(g.who, last, 'the book is open at the person met last');
  assert.deepEqual(S.standing(g), [...THINGS]);
});

test('shelf: it looks where the games keep their things', () => {
  const files = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(f => (f.isDirectory() ? (f.name === 'shelf' ? [] : files(path.join(dir, f.name))) : /\.tsx?$/.test(f.name) ? [path.join(dir, f.name)] : []));
  const games = [path.join(root, 'src/games'), path.join(root, 'src/app/games')].flatMap(files).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  for (const [thing, line] of Object.entries({ manna: 'KEEP.basket', crossword: "useSaved(keyOf('crossword')", mustard: "useSaved(keyOf('mustard')", whoami: "useSaved(keyOf('whoami', 'met')", ark: "useSaved(keyOf('ark')" }))
    assert.ok(games.includes(line), `${thing} no longer keeps it under ${S.KEYS[thing]}: tell src/games/shelf/rules.ts where it is now`);
  assert.deepEqual(S.KEYS, { manna: 'saint.games.manna', crossword: 'saint.games.crossword', mustard: 'saint.games.mustard', whoami: 'saint.games.whoami.met', ark: 'saint.games.ark' });
});

/* ------------------------------ nobody, broken, old ------------------------------ */

test('shelf: nothing at all for somebody who has never played', () => {
  for (const saved of [{}, { manna: null, crossword: null, mustard: null, whoami: null, ark: null }, again({ manna: { seen: true, gathered: 0, used: [] }, crossword: { today: null, more: null, on: 'today', used: [], done: 0 }, mustard: { best: 0 }, whoami: [], ark: 0 })]) {
    const g = S.readGathered(saved);
    assert.deepEqual(S.standing(g), []);
    assert.equal(S.look(null, g), null);
    assert.equal(S.look({ n: counts(4), last: 'manna' }, g), null, 'not even when there was something once');
  }
  // opening a game and leaving again gathers nothing
  const C = load('src/games/cross/play.ts');
  const cross = load('src/games/cross/grid.ts').makeCross(load('src/games/packs/clue.ts').CLUES, 7);
  const begun = C.put(C.EMPTY, 'today', '2027-01-01', C.startPlay(cross));
  assert.deepEqual(S.standing(S.readGathered(again({ crossword: begun, mustard: load('src/games/mustard/rules.ts').readPlay(null) }))), []);
});

const JUNK = [undefined, null, 0, -3, 2.5, NaN, Infinity, 1e300, true, false, '', '12', 'saint', [], [[]], [null, 3, 'x', { name: 4 }, { name: 'Ruth' }], {}, { n: 4 }, { gathered: '4' }, { gathered: -2 }, { gathered: 1e300 }, { gathered: null }, { done: '7' }, { done: 1.5 }, { done: -1 }, { done: 1e21 }, { today: 5 }, { today: { day: 'x', play: {} } }, { today: { day: '2027-01-01', play: { cross: { rows: [3] }, letters: 9 } } }, { best: 99 }, { best: '6' }, { best: -1 }, { best: [] }, { now: { tiles: 'many' } }];

test('shelf: what cannot be read is left off, and the rest still stands there', () => {
  const good = { manna: { gathered: 42 }, crossword: { done: 7 }, mustard: { best: 6 }, whoami: [{ name: 'Ruth', about: 'She stayed.' }], ark: 9 };
  const right = { manna: 42, crossword: 7, mustard: 6, whoami: 1, ark: 9 };
  for (const thing of THINGS)
    for (const junk of JUNK) {
      // (2.5 and true are junk for a stack of pals too, but the game itself reads 2.5 as two)
      const g = S.readGathered({ ...good, [thing]: junk });
      const n = g.n[thing];
      assert.ok(n === 0 || (thing === 'ark' && junk === 2.5 && n === 2), `${thing} read ${n} from ${JSON.stringify(junk)}`);
      for (const other of THINGS) if (other !== thing) assert.equal(g.n[other], right[other], `${other}, beside a broken ${thing}`);
      assert.deepEqual(S.standing(g).filter(t => t !== thing), THINGS.filter(t => t !== thing));
    }
  for (const junk of JUNK) assert.doesNotThrow(() => S.readGathered(Object.fromEntries(THINGS.map(t => [t, junk]))));
});

test('shelf: a game that cannot read its own save does not take the others with it', () => {
  const good = { manna: { gathered: 42 }, crossword: { done: 7 }, mustard: { best: 6 }, whoami: [{ name: 'Ruth', about: 'She stayed.' }], ark: 9 };
  const broken = () => {
    throw new Error('a game has changed');
  };
  const reader = { manna: ['../manna/rules', 'readBasket'], crossword: ['../cross/play', 'readSaved'], mustard: ['../mustard/rules', 'readPlay'], whoami: ['../whoami/rules', 'readMet'], ark: ['../ark/rules', 'readBest'] };
  for (const thing of THINGS) {
    const [file, name] = reader[thing];
    const rules = load('src/games/shelf/rules.ts', { [file]: { ...load(path.join('src/games/shelf', `${file}.ts`)), [name]: broken } });
    assert.deepEqual(rules.standing(rules.readGathered(good)), THINGS.filter(t => t !== thing));
  }
});

test('shelf: what an older build had saved still counts', () => {
  const g = S.readGathered(again({ manna: { gathered: 12 }, crossword: { done: 3, today: { day: '2026-12-30' } }, mustard: { best: 5, now: { tiles: [{ id: 'a' }] } }, whoami: [{ name: 'Noah', about: 'He built.' }, { name: 'Noah', about: 'Twice.' }, { name: 'Ruth', about: 'She stayed.', on: 77 }], ark: 4.8 }));
  assert.deepEqual(g, { n: { manna: 12, crossword: 3, mustard: 5, whoami: 2, ark: 4 }, grid: null, who: 'Noah' });
});

/* ------------------------------ what has grown ------------------------------ */

test('shelf: what has grown since the last look hops, and the board speaks of it', () => {
  const now = gathered(12, 3, 0, 5, 9);
  assert.deepEqual(S.look(null, now), { grew: [], says: 'manna' }, 'the first look: nothing to compare with');
  assert.deepEqual(S.look({ n: counts(12, 3, 0, 5, 9), last: 'whoami' }, now), { grew: [], says: 'whoami' }, 'nothing new: it goes on about the last one');
  assert.deepEqual(S.look({ n: counts(12, 2, 0, 5, 9), last: 'manna' }, now), { grew: ['crossword'], says: 'crossword' });
  assert.deepEqual(S.look({ n: counts(11, 2, 0, 5, 9), last: 'ark' }, now), { grew: ['manna', 'crossword'], says: 'manna' });
  assert.deepEqual(S.look({ n: counts(20, 3, 4, 5, 9), last: 'mustard' }, now), { grew: [], says: 'manna' }, 'less than before is not growth, and what is gone is not spoken of');
  // the last look is read back from the phone too
  for (const junk of [...JUNK, { n: 'x' }, { n: [] }]) assert.doesNotThrow(() => S.look(S.readSeen(junk), now));
  assert.equal(S.readSeen({ n: 4 }), null);
  assert.deepEqual(S.readSeen({ n: { manna: 4, ark: '9', whoami: -1 }, last: 'nobody' }), { n: counts(4), last: null });
  const seen = { n: counts(1, 2, 3, 4, 5), last: 'ark' };
  assert.deepEqual(S.readSeen(again(seen)), seen);
});

/* ------------------------------ what it says ------------------------------ */

test('shelf: it says what there is, plainly, and never keeps a score', () => {
  assert.equal(S.sayOf('manna', 1), 'One word gathered');
  assert.equal(S.sayOf('manna', 1234), '1,234 words gathered');
  assert.equal(S.sayOf('crossword', 2), '2 crosswords finished');
  assert.equal(S.sayOf('mustard', 6), 'A flowering bush so far');
  assert.equal(S.sayOf('mustard', 10), 'A great tree full of birds');
  assert.equal(S.sayOf('whoami', 1), 'One person met');
  assert.equal(S.sayOf('ark', 9), '9 pals in one stack');
  for (const thing of THINGS)
    for (const n of [1, 2, 9, 10, 99, 100, 4321, 99_999]) {
      const says = S.sayOf(thing, n);
      assert.match(says, /^[A-Z\d]/);
      assert.ok(says.length <= 27, `"${says}" has to fit on the board of the smallest phone`);
      assert.doesNotMatch(says, /!|'|undefined|NaN|streak|score|record|rank|level|best|only|miss|lost|behind|\d+ days?/i);
    }
  const g = gathered(42, 0, 6, 0, 1);
  assert.equal(S.tell(g), 'Your shelf from the games. A jar of manna: 42 words gathered. A mustard plant: A flowering bush so far. A little ark: One pal aboard.');
});

/* ------------------------------ how it fits ------------------------------ */

test('shelf: everything stands on it, side by side, on every phone', () => {
  const some = Array.from({ length: 31 }, (_, i) => THINGS.filter((_t, k) => ((i + 1) >> k) & 1));
  for (const phone of [320, 344, 360, 375, 390, 393, 402, 412, 430, 440, 500])
    for (const text of [1, 1.3, 3]) {
      const width = phone - 48;
      const { k, board, face, height } = S.fit(width, text);
      assert.ok(height >= 44, 'easy to tap');
      assert.ok(height <= 62 + 6 + 33 && height === board + S.LEDGE + face, `${height} high`);
      assert.ok(face >= S.WORDS.line * Math.min(text, S.WORDS.most), 'the words fit on the face of the board');
      assert.ok(Math.abs(board + S.LEDGE / 2 - S.TALL * k) <= 0.5, 'their feet are on the board');
      for (const up of some) {
        const at = S.placesOf(up, width, k);
        assert.equal(at.length, up.length);
        at.forEach((x, i) => {
          const end = x + S.WIDE[up[i]] * k;
          assert.ok(x >= 0 && end <= width, `${up[i]} hangs over the end at ${phone}`);
          if (i) assert.ok(x >= at[i - 1] + S.WIDE[up[i - 1]] * k, `${up[i]} stands in front of ${up[i - 1]} at ${phone}`);
        });
        assert.ok(Math.abs(at[0] - (width - at[at.length - 1] - S.WIDE[up[up.length - 1]] * k)) < 0.01, 'in the middle');
      }
    }
});

test('shelf: the nook comes first', () => {
  for (let full = 220; full <= 460; full += 20)
    for (let room = 60; room <= 560; room += 20) {
      const nook = S.nookAbove(full, room, 90);
      assert.ok(nook <= full && nook >= full * S.NOOK_KEEPS, `${nook} of ${full}`);
      // it gives something up only when all of the shelf can then be seen
      if (nook < full) assert.ok(nook + 90 <= room, `${nook} of ${full}, with room for ${room}`);
    }
  assert.equal(S.nookAbove(400, 600, 90), 400, 'a tall screen has room for both');
});

test('shelf: things grow, and never shrink', () => {
  const grows = (of, top) => {
    let before = -1;
    for (let n = 0; n <= 400; n++) {
      const size = of(n);
      assert.ok(Number.isInteger(size) && size >= before && size <= top, `${size} at ${n}`);
      before = size;
    }
  };
  grows(S.crumbsOf, S.CRUMBS);
  grows(S.sheetsOf, 10);
  grows(S.leavesOf, 6);
  grows(S.ribbonsOf, 3);
  grows(n => S.rowsOf(n).reduce((a, b) => a + b, 0), S.ABOARD);
  for (let n = 1; n <= S.EACH; n++) assert.equal(S.crumbsOf(n), n, 'a crumb for every word at first');
  for (let n = 1; n <= 60; n++) {
    const rows = S.rowsOf(n);
    assert.ok(rows.length <= 4 && rows.every((r, i) => r > 0 && (!i || r <= rows[i - 1])), `${n} pals: ${rows}`);
  }
});

/* ------------------------------ the shelf itself ------------------------------ */

const PHONE = { width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, hour: 8, data: 'empty' };

test('shelf: every thing can be drawn at every size, by day and by night', () => {
  for (const dark of [false, true]) {
    const w = makeWorld({ ...PHONE, dark });
    const { GamesShelf } = w.load(path.join(root, 'src/games/Shelf.tsx'));
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 20, 30, 50, 100, 5000].forEach((n, i) => {
      const who = [null, 'Ruth', 'Somebody New', 'constructor'][i % 4];
      const width = [272, 342, 452][i % 3];
      w.render(`${n} of each, ${width} wide`, w.React.createElement(GamesShelf, { shelf: { gathered: { n: counts(n, n, Math.min(n, 10), n, n), grid: n % 2 ? ['ARK..', '..O..', '..BEE'] : null, who }, says: 'manna', grew: n % 2 ? ['manna', 'ark'] : [] }, width, pet: n % 2 ? 'dragon' : 'pumpkin', onOpen() {} }));
    });
    assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  }
});

/** Opens the tab with this on the phone (texts, as they are kept), presses what there is to press, and says what was seen. */
async function open(storage, env = {}) {
  const w = makeWorld({ ...PHONE, tiny: true, storage, ...env });
  const { GamesShelf, useShelf } = w.load(path.join(root, 'src/games/Shelf.tsx'));
  const seen = { shelf: null, opened: 0 };
  const text = await w.mount('the shelf', w.React.createElement(function Tab() {
    seen.shelf = useShelf();
    return seen.shelf ? w.React.createElement(GamesShelf, { shelf: seen.shelf, width: 342, pet: 'lamb', onOpen: () => void (seen.opened += 1) }) : null;
  }), { presses: 1 });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  return { ...seen, text, did: w.mount.did };
}

test('shelf: never played, nothing there, and nothing written down', async () => {
  const phone = {};
  const { shelf, text, did } = await open(phone);
  assert.deepEqual([shelf, text, did, phone], [null, '', [], {}]);
});

test('shelf: it is read from the phone, and one tap opens the games', async () => {
  const phone = { 'saint.games.manna': '{"seen":true,"gathered":42,"used":[]}', 'saint.games.ark': '9', 'saint.games.mustard': '{"best":', 'saint.games.whoami.met': 'null', 'saint.games.crossword': '' };
  for (const env of [{}, { dark: true, reduced: true, width: 320, height: 568 }]) {
    const { shelf, text, did, opened } = await open({ ...phone }, env);
    assert.deepEqual(shelf.gathered.n, { manna: 42, crossword: 0, mustard: 0, whoami: 0, ark: 9 });
    assert.match(text, /42 words gathered/);
    assert.equal(did.length, 1, 'all of it is one thing to tap');
    assert.match(did[0], /^press "Your shelf from the games\. A jar of manna: 42 words/);
    assert.equal(opened, 1);
  }
});

test('shelf: a look is remembered, so that only what is new hops', async () => {
  const phone = { 'saint.games.manna': '{"gathered":41}', 'saint.games.ark': '9' };
  await open(phone);
  assert.deepEqual(JSON.parse(phone['saint.games.played.shelf']), { n: counts(41, 0, 0, 0, 9), last: 'manna' });
  phone['saint.games.ark'] = '12';
  const { shelf, text } = await open(phone);
  assert.deepEqual(shelf.grew, ['ark']);
  assert.match(text, /12 pals in one stack/);
  const later = await open(phone);
  assert.deepEqual([later.shelf.grew, later.shelf.says], [[], 'ark']);
  // the games' own things are never touched
  assert.deepEqual([phone['saint.games.manna'], phone['saint.games.ark']], ['{"gathered":41}', '12']);
});

test('shelf: the Me tab shows it only when there is one, and it leads to the Games page', () => {
  const me = fs.readFileSync(path.join(root, 'src/app/(tabs)/me.tsx'), 'utf8');
  assert.match(me, /const openGames = \(\) => router\.push\('\/games'\);/);
  assert.match(me, /\{shelf \? \(\s*<Animated\.View[^\n]*\n\s*<GamesShelf [^\n]*onOpen=\{openGames\} \/>/);
  assert.match(me, /const archH = shelf \? nookAbove\([^\n]*\) : fullArch;/, 'without one the nook is as high as it ever was');
});
