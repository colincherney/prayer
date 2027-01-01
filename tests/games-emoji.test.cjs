// Emoji Stories (src/games/emoji): which stories come next, what an answer is worth, taking emoji apart without
// breaking any, coping with whatever was saved, and never giving an answer away in what is shared.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { atHour, makeWorld } = require('./helpers/labsHarness.cjs');

const { split } = load('src/games/emoji/split.ts');
const { fitted, frameOf, pageFor, places, ROOM } = load('src/games/emoji/place.ts');
const R = load('src/games/emoji/rules.ts');
const { EMOJI } = load('src/games/packs/emoji.ts');
const { parseSaved } = load('src/experiments/saved.ts');
const { LEVELS } = load('src/games/level.ts');

const PICTURES = ['🐋', '⛵', '🌊', '🔥', '🌿', '🍎', '🐍', '👑', '🐑', '🍞', '🐟', '🌈'];
/** A made-up story, told in `n` pictures. */
const story = (i, n = 2 + (i % 5)) => ({
  emoji: Array.from({ length: n }, (_, k) => PICTURES[(i + k) % PICTURES.length]).join(''),
  title: `Story number ${i}`,
  wrong: [`Not this one ${i}`, `Nor this one ${i}`, `Least of all this one ${i}`],
  line: `What happened in number ${i}.`,
  ref: `Genesis ${1 + (i % 50)}:1`,
});
const pool = n => Array.from({ length: n }, (_, i) => story(i));
const WORLD = pool(80);

/** Plays a round from start to end. `how(i)` is how the i-th story goes: 'early', 'right' or 'wrong'. */
function play(round, how) {
  let r = round;
  for (let i = 0; i < round.items.length; i++) {
    const item = R.storyNow(r);
    const all = R.pictures(item).length;
    const seen = how(i) === 'early' ? all - 1 : all;
    while (r.out < seen) r = R.popOut(r);
    r = R.guess(r, how(i) === 'wrong' ? item.wrong[i % 3] : item.title);
    r = R.onward(r);
  }
  return r;
}

/* ------------------------------ taking emoji apart ------------------------------ */

test('each picture stays whole, however many characters it is made of', () => {
  const HARD = [
    ['nothing', '', []],
    ['one plain picture', '🐋', ['🐋']],
    ['plain pictures', '⛵🌊🐋', ['⛵', '🌊', '🐋']],
    ['one from before there was colour, with its colour mark', '☁️⛰️🕊️', ['☁️', '⛰️', '🕊️']],
    ['the same without the mark', '☁⛰🕊', ['☁', '⛰', '🕊']],
    ['skin tones', '👋🏽🙏🏿👂🏻', ['👋🏽', '🙏🏿', '👂🏻']],
    ['a man raising his hand, and in a skin tone', '🙋‍♂️🙋🏾‍♂️', ['🙋‍♂️', '🙋🏾‍♂️']],
    ['a farmer with and without a skin tone', '👩‍🌾👩🏽‍🌾🌾', ['👩‍🌾', '👩🏽‍🌾', '🌾']],
    ['somebody kneeling, turned to the right', '🧎🏽‍♀️‍➡️🙏', ['🧎🏽‍♀️‍➡️', '🙏']],
    ['a family of four', '👨‍👩‍👧‍👦👶', ['👨‍👩‍👧‍👦', '👶']],
    ['two people holding hands, in two skin tones', '👩🏻‍🤝‍👨🏿🛤️', ['👩🏻‍🤝‍👨🏿', '🛤️']],
    ['a raven', '🐦‍⬛🍞🐦‍⬛', ['🐦‍⬛', '🍞', '🐦‍⬛']],
    ['a heart on fire', '❤️‍🔥🛣️', ['❤️‍🔥', '🛣️']],
    ['a broken chain', '⛓️‍💥👼', ['⛓️‍💥', '👼']],
    ['flags, which are two letters each', '🇮🇱🇪🇬🇬🇷', ['🇮🇱', '🇪🇬', '🇬🇷']],
    ['half a flag at the end', '🇮🇱🇪', ['🇮🇱', '🇪']],
    ['a flag right after a picture, and a picture right after a flag', '🐪🇪🇬🐪', ['🐪', '🇪🇬', '🐪']],
    ['the flag of Wales', '🏴󠁧󠁢󠁷󠁬󠁳󠁿🐉', ['🏴󠁧󠁢󠁷󠁬󠁳󠁿', '🐉']],
    ['a white flag, and one in colours', '🏳️🏳️‍🌈🏳️', ['🏳️', '🏳️‍🌈', '🏳️']],
    ['numbers in boxes', '5️⃣🍞2️⃣🐟', ['5️⃣', '🍞', '2️⃣', '🐟']],
    ['the same picture over and over', '🍞🍞🍞', ['🍞', '🍞', '🍞']],
    ['gaps between pictures', ' 🐋 ⛵\n🌊\u00a0🐟 ', ['🐋', '⛵', '🌊', '🐟']],
    ['gaps that cannot be seen', '🐋\u200b⛵\u2060🌊\ufeff', ['🐋', '⛵', '🌊']],
  ];
  for (const [what, text, want] of HARD) assert.deepEqual(split(text), want, what);
});

test('a broken string never throws, and never makes a picture out of nothing', () => {
  assert.deepEqual(split('\ufe0f'), [], 'a colour mark alone');
  assert.deepEqual(split('\u200d\u200d'), [], 'glue alone');
  assert.deepEqual(split('\u200d🐋'), ['🐋'], 'glue before the first picture');
  assert.deepEqual(split('🐋\u200d'), ['🐋'], 'glue after the last one');
  assert.deepEqual(split('🐋\u200d ⛵'), ['🐋', '⛵'], 'glue and then a gap');
  assert.deepEqual(split('🐋 \ufe0f⛵'), ['🐋', '⛵'], 'a colour mark after a gap');
  assert.deepEqual(split('🏽🐋'), ['🏽', '🐋'], 'a skin tone with no hand is a patch of colour');
  assert.deepEqual(split('🐋\ud83d'), ['🐋'], 'half a character');
  assert.deepEqual(split('\udc0b⛵'), ['⛵'], 'the other half');
});

test('it agrees with the splitter built into newer JavaScript', { skip: typeof Intl.Segmenter !== 'function' }, () => {
  const other = new Intl.Segmenter('en', { granularity: 'grapheme' });
  const check = text => assert.deepEqual(split(text), [...other.segment(text)].map(s => s.segment), JSON.stringify(text));
  for (const item of EMOJI) check(item.emoji);
  // every picture that can be glued, toned or boxed, next to every other kind
  const kinds = ['🐋', '☁️', '☁', '👋🏽', '🙋‍♂️', '🙋🏾‍♂️', '👩🏽‍🌾', '👨‍👩‍👧‍👦', '🐦‍⬛', '❤️‍🔥', '⛓️‍💥', '🇮🇱', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', '🏳️‍🌈', '5️⃣', '🧎🏽‍♀️‍➡️', '🫱🏻‍🫲🏿', '🏽'];
  for (const a of kinds) for (const b of kinds) check(a + b + a);
});

/* ------------------------------ dealing ------------------------------ */

test('a round is eight different stories, each with its own four titles', () => {
  for (let seed = 0; seed < 50; seed++) {
    const { round } = R.deal(WORLD, [], seed);
    assert.equal(round.items.length, R.ROUND);
    assert.equal(new Set(round.items.map(i => i.title)).size, R.ROUND);
    assert.deepEqual([round.at, round.out, round.answers], [0, 0, []]);
  }
});

test('the same seed deals the same round, and another seed another', () => {
  const names = seed => R.deal(WORLD, [], seed).round.items.map(i => i.title).join();
  assert.equal(names(7), names(7));
  assert.notEqual(names(7), names(8));
});

test('somebody new begins with the best-known stories, and every round gets harder as it goes', () => {
  // the pack stands in the order of how well the stories are known, and what is added later stands after it
  const world = [...pool(90), ...Array.from({ length: 40 }, (_, i) => story(900 + i))];
  const place = new Map(world.map((item, i) => [item.title, i]));
  for (let seed = 0; seed < 40; seed++) {
    let seen = [];
    for (const most of [24, 56, 56, 130, 130]) {
      const dealt = R.deal(world, seen, seed * 10 + most);
      seen = dealt.seen;
      const at = dealt.round.items.map(i => place.get(i.title));
      assert.ok(Math.max(...at) < most, `number ${Math.max(...at)} came too soon`);
      assert.deepEqual(at, [...at].sort((a, b) => a - b), 'the better known first');
    }
    assert.equal(new Set(seen).size, 40);
  }
});

test('no story comes back until every other one has been on the stage', () => {
  for (const n of [8, 9, 13, 16, 25, 31, 60, 80, 83, 90]) {
    const world = pool(n);
    let seen = [];
    const order = [];
    for (let k = 0; k < Math.ceil((n * 4) / R.ROUND); k++) {
      const dealt = R.deal(world, seen, 1000 + k);
      seen = dealt.seen;
      order.push(...dealt.round.items.map(i => i.title));
    }
    // the first time through is every story once
    assert.equal(new Set(order.slice(0, n)).size, n, `all ${n} come before any comes twice`);
    const last = new Map();
    order.forEach((title, at) => {
      if (n > R.ROUND && last.has(title)) {
        const between = new Set(order.slice(last.get(title) + 1, at));
        assert.equal(between.size, n - 1, `"${title}" came back after only ${between.size} of the other ${n - 1}`);
      }
      last.set(title, at);
    });
  }
});

test('a tiny pool makes a small round, and a story does not follow itself', () => {
  assert.equal(R.deal([], [], 1), null, 'no stories, no round');
  const one = R.deal(pool(1), [], 1);
  assert.equal(one.round.items.length, 1);
  assert.equal(R.deal(pool(1), one.seen, 2).round.items.length, 1, 'the only story there is may come again');
  for (const n of [2, 3, 5, 7]) {
    let seen = [];
    let before = null;
    const starts = new Set();
    for (let k = 0; k < 40; k++) {
      const dealt = R.deal(pool(n), seen, k);
      seen = dealt.seen;
      const names = dealt.round.items.map(i => i.title);
      assert.equal(names.length, n);
      assert.equal(new Set(names).size, n, 'nobody is on the stage twice in a round');
      assert.notEqual(names[0], before, 'the last story is not the next one too');
      before = names[n - 1];
      starts.add(names.join());
    }
    if (n > 2) assert.ok(starts.size > 1, 'not in the same order each time');
  }
});

test('a story added to the app is next, and one that has gone for the day is still remembered', () => {
  let seen = [];
  for (let k = 0; k < 10; k++) seen = R.deal(WORLD, seen, k).seen;
  assert.equal(seen.length, 80);
  const fresh = story(500);
  const dealt = R.deal([...WORLD, fresh], seen, 99);
  assert.equal(dealt.round.items[0].title, fresh.title);
  // the added ones are missing today (no connection on a new phone, say), and back tomorrow
  const without = R.deal(WORLD, dealt.seen, 100);
  const back = R.deal([...WORLD, fresh], without.seen, 101);
  assert.ok(!back.round.items.some(i => i.title === fresh.title), 'it is not new a second time');
});

test('two ways of telling one story count as one story', () => {
  const twice = { ...story(3), emoji: '🐑🐑', title: 'STORY number 3' };
  for (let seed = 0; seed < 30; seed++) {
    const { round } = R.deal([...pool(6), twice], [], seed);
    assert.equal(round.items.length, 6);
  }
  assert.equal(R.roundSize([...pool(6), twice]), 6);
  assert.equal(R.roundSize(WORLD), R.ROUND);
  assert.equal(R.roundSize([]), 0);
});

test('a story that could not be shown properly is passed over', () => {
  const ok = story(1);
  assert.ok(R.playable(ok));
  const broken = [
    null, 7, 'Jonah', [], {},
    { ...ok, emoji: '' }, { ...ok, emoji: '🐋' }, { ...ok, emoji: '🐋🐋🐋🐋🐋🐋🐋' }, { ...ok, emoji: 5 },
    { ...ok, title: ' ' }, { ...ok, line: undefined }, { ...ok, ref: null },
    { ...ok, wrong: undefined }, { ...ok, wrong: ['a', 'b'] }, { ...ok, wrong: ['a', 'b', 3] }, { ...ok, wrong: ['a', 'b', 'A!'] }, { ...ok, wrong: ['a', 'b', ok.title] },
  ];
  for (const b of broken) assert.ok(!R.playable(b), JSON.stringify(b));
  assert.equal(R.deal([...broken, ok], [], 1).round.items.length, 1);
  assert.equal(R.deal(broken, [], 1), null);
});

/* ------------------------------ playing ------------------------------ */

test('the four titles hold the right one, stay in one order, and do not always put it in the same place', () => {
  const where = [0, 0, 0, 0];
  for (let seed = 1; seed <= 300; seed++) {
    let { round } = R.deal(WORLD, [], seed);
    for (let i = 0; i < R.ROUND; i++) {
      const item = R.storyNow(round);
      const four = R.titles(round);
      assert.deepEqual([...four].sort(), [item.title, ...item.wrong].sort());
      assert.deepEqual(R.titles(round), four);
      assert.deepEqual(R.titles(R.guess(R.popOut(round), item.wrong[0])), four, 'not even once it is answered');
      where[four.indexOf(item.title)]++;
      round = R.onward(R.guess(round, item.title));
    }
  }
  for (const n of where) assert.ok(n > 480 && n < 720, `2400 stories, and the right title stood in each place ${where} times`);
});

test('pictures come out one at a time and then stop, and nothing moves once the story is named', () => {
  let r = R.deal(WORLD, [], 5).round;
  const all = R.pictures(R.storyNow(r)).length;
  for (let n = 1; n <= all; n++) {
    r = R.popOut(r);
    assert.equal(r.out, n);
  }
  assert.equal(R.popOut(r), r, 'there are no more');
  assert.equal(R.onward(r), r, 'not on to the next one before this one is named');
  const named = R.guess(r, R.storyNow(r).title);
  assert.equal(R.popOut(named), named);
  assert.equal(R.guess(named, R.storyNow(r).wrong[0]), named, 'the first answer stands');
  const next = R.onward(named);
  assert.deepEqual([next.at, next.out, next.answers.length], [1, 0, 1]);
});

test('the last story stays on the stage', () => {
  const r = play(R.deal(WORLD, [], 5).round, () => 'right');
  assert.ok(R.isLast(r) && R.isOver(r));
  assert.equal(r.at, R.ROUND - 1);
  assert.equal(R.onward(r), r);
});

/* ------------------------------ what it is worth ------------------------------ */

test('one for each story named, and a little extra for each one named before the last picture', () => {
  const { round } = R.deal(WORLD, [], 11);
  assert.deepEqual(R.score(round), { right: 0, of: 8, extra: 0 });
  assert.deepEqual(R.score(play(round, () => 'right')), { right: 8, of: 8, extra: 0 });
  assert.deepEqual(R.score(play(round, () => 'early')), { right: 8, of: 8, extra: 8 });
  assert.deepEqual(R.score(play(round, () => 'wrong')), { right: 0, of: 8, extra: 0 });
  const mixed = play(round, i => ['early', 'wrong', 'right', 'early'][i % 4]);
  assert.deepEqual(R.score(mixed), { right: 6, of: 8, extra: 4 });
  assert.deepEqual(R.marks(mixed).slice(0, 4), ['early', 'wrong', 'right', 'early']);
});

test('a quick wrong answer earns nothing extra, and with every picture there nobody is early', () => {
  const r = R.deal(WORLD, [], 11).round;
  const item = R.storyNow(r);
  assert.equal(R.markOf(item, { pick: item.wrong[0], out: 1 }), 'wrong');
  // (reduced motion: all of them are simply there)
  const all = R.pictures(item).length;
  assert.equal(R.markOf(item, R.answerNow(R.guess(r, item.title, all))), 'right');
});

test('there are kind words for every answer and every score', () => {
  const item = story(4, 6);
  assert.equal(R.wordsFor(item, { pick: item.title, out: 2 }, 0), 'You only needed two.');
  assert.equal(R.wordsFor(item, { pick: item.title, out: 1 }, 3), 'You only needed one.');
  // a screen reader hears how it went, the extra, which story it was, and the story
  assert.equal(R.aloud(item, { pick: item.title, out: 3 }, 0), `You only needed three. One extra. ${item.title}. ${item.line}`);
  for (const a of [{ pick: item.title, out: 6 }, { pick: item.wrong[0], out: 2 }]) assert.equal(R.aloud(item, a, 1), `${R.wordsFor(item, a, 1)} ${item.title}. ${item.line}`, 'and no extra when there is none');
  for (let out = 0; out <= 6; out++) for (let turn = 0; turn < 9; turn++) for (const pick of [item.title, item.wrong[1]]) {
    const words = R.wordsFor(item, { pick, out }, turn);
    assert.ok(words && !/undefined|NaN/.test(words), words);
  }
  const eight = Array.from({ length: 9 }, (_, right) => R.verdict({ right, of: 8 }));
  assert.equal(new Set(eight).size, 9, 'a different one for each');
  for (const of of [1, 2, 3, 5]) for (let right = 0; right <= of; right++) assert.ok(R.verdict({ right, of }).length > 10);
  for (const words of [...eight, R.verdict({ right: 1, of: 3 })]) {
    assert.ok(words.length <= 90, words);
    assert.doesNotMatch(words, /!|'|fail|bad|lost|hell|devil/i, words);
  }
});

/* ------------------------------ easy, medium and hard ------------------------------ */

/** Plays a round by the rules of the screen: taps the stage until `enough` says so, and then picks what `choose` says. */
function bot(round, enough, choose) {
  let r = round;
  for (;;) {
    while (!enough(r) && R.popOut(r) !== r) r = R.popOut(r);
    r = R.guess(r, choose(r));
    if (R.isLast(r)) return r;
    r = R.onward(r);
  }
}
const never = () => false;
const theRightOne = r => R.storyNow(r).title;
const aWrongOne = r => R.titles(r).find(t => t !== R.storyNow(r).title);

test('every level can be won and lost', () => {
  for (const level of LEVELS) for (let seed = 1; seed <= 30; seed++) {
    const { round } = R.deal(WORLD, [], seed, level);
    assert.equal(round.level, level);
    assert.equal(round.items.length, R.ROUND);
    assert.deepEqual(R.score(bot(round, never, theRightOne)), { right: 8, of: 8, extra: 0 }, level);
    assert.deepEqual(R.score(bot(round, never, aWrongOne)), { right: 0, of: 8, extra: 0 }, level);
    // on Easy all the pictures are there together, so nobody is early
    assert.equal(R.score(bot(round, r => r.out >= 1, theRightOne)).extra, level === 'easy' ? 0 : level === 'hard' ? round.items.filter(i => R.coming(i, level) > 1).length : 8, level);
    assert.match(R.shareText(bot(round, never, theRightOne), 'x'), level === 'easy' ? /8 of 8 in Emoji Stories, Easy\./ : level === 'hard' ? /8 of 8 in Emoji Stories, Hard\./ : /8 of 8 in Emoji Stories\./);
  }
});

test('Medium is the game as it was before there were levels', () => {
  // (written down from the last version without them)
  for (const [seed, first, where, second] of [
    [7, '6 11 12 15 16 18 20 23', '21302000', '4 24 26 29 31 35 36 54'],
    [2027, '0 1 3 12 15 16 21 22', '01332233', '9 30 32 33 40 42 50 53'],
  ]) {
    const numbers = round => round.items.map(i => i.title.slice('Story number '.length)).join(' ');
    const dealt = R.deal(WORLD, [], seed, 'medium');
    assert.deepEqual(R.deal(WORLD, [], seed), dealt, 'and it is what you get when nobody says');
    assert.equal(numbers(dealt.round), first);
    let r = dealt.round;
    let places = '';
    for (const item of dealt.round.items) {
      assert.equal(R.titles(r).length, 4);
      assert.equal(R.coming(item, 'medium'), R.pictures(item).length);
      places += R.titles(r).indexOf(item.title);
      r = R.onward(R.guess(R.popOut(r), item.title));
    }
    assert.equal(places, where);
    assert.deepEqual(Object.keys(r.answers[0]), ['pick', 'out'], 'what is kept is the same, too');
    assert.equal(numbers(R.deal(WORLD, dealt.seen, seed + 1).round), second);
  }
});

test('Easy has all the pictures at once and three titles', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const r = R.deal(WORLD, [], seed, 'easy').round;
    const item = R.storyNow(r);
    assert.equal(R.popOut(r).out, R.pictures(item).length);
    const three = R.titles(r);
    assert.equal(three.length, 3);
    assert.ok(three.includes(item.title));
    assert.deepEqual(three, R.titles({ ...r, level: 'medium' }).filter(t => three.includes(t)), 'the others stand as they would have');
  }
});

test('on Hard the last two pictures hide until the story is named, and being early counts from those that come', () => {
  const r = R.deal(WORLD, [], 3, 'hard').round;
  const item = R.storyNow(r);
  const n = R.pictures(item).length;
  assert.ok(n >= 4, 'there is something left when two are hiding');
  assert.equal(R.coming(item, 'hard'), n - 2);
  let all = r;
  for (let i = 0; i < 9; i++) all = R.popOut(all);
  assert.equal(all.out, n - 2, 'and no more come');
  assert.equal(R.titles(r).length, 4);
  assert.equal(R.markOf(item, R.answerNow(R.guess(all, item.title))), 'right');
  assert.equal(R.markOf(item, R.answerNow(R.guess(R.popOut(r), item.title, n - 3))), 'early');
  // short ones only when there is nothing else, and then one picture always comes
  for (const k of [2, 3]) assert.equal(R.coming(story(1, k), 'hard'), 1);
  const short = Array.from({ length: 9 }, (_, i) => story(i, 2));
  assert.equal(R.deal(short, [], 1, 'hard').round.items.length, 8);
});

test('the levels take the stories that suit them, once somebody has said how well known each one is', () => {
  const known = Array.from({ length: 90 }, (_, i) => ({ ...story(i, 5), level: 1 + Math.floor(i / 30) }));
  const all = level => {
    let seen = [];
    const levels = new Set();
    for (let k = 0; k < 7; k++) {
      const dealt = R.deal(known, seen, k + 1, level);
      seen = dealt.seen;
      dealt.round.items.forEach(i => levels.add(i.level));
    }
    return [...levels].sort();
  };
  assert.deepEqual(all('easy'), [1, 2]);
  assert.deepEqual(all('medium'), [1, 2, 3]);
  assert.deepEqual(all('hard'), [2, 3]);
});

test('a round can be made easier in the middle, never harder, and what has been named keeps its worth', () => {
  let r = R.deal(WORLD, [], 12, 'hard').round;
  // named when everything that was going to come had come: right, and not early
  const named = R.onward(R.guess(R.popOut(R.popOut(R.popOut(R.popOut(r)))), R.storyNow(r).title));
  assert.deepEqual(R.score(named), { right: 1, of: 8, extra: 0 });
  r = R.popOut(named);
  const medium = R.eased(r, 'medium');
  assert.deepEqual([medium.level, medium.at, medium.out], ['medium', 1, 1]);
  assert.deepEqual(R.score(medium), { right: 1, of: 8, extra: 0 }, 'it does not turn into an early one');
  assert.deepEqual(R.titles(medium), R.titles(r));
  const easy = R.eased(medium, 'easy');
  assert.equal(R.popOut(easy).out, R.pictures(R.storyNow(easy)).length, 'the rest come out together');
  assert.equal(R.titles(easy).length, 3);
  for (const [from, to] of [['easy', 'medium'], ['easy', 'hard'], ['medium', 'hard'], ['hard', 'hard']]) assert.equal(R.eased({ ...r, level: from }, to).level, from, `${from} does not become ${to}`);
  const over = bot(r, never, theRightOne);
  assert.equal(R.eased(over, 'easy').level, 'hard', 'a round that is over was played at the level it was played at');
  const through = R.readKept(JSON.parse(JSON.stringify({ seen: [], round: easy }))).round;
  assert.deepEqual(through, easy);
  assert.deepEqual(R.score(bot(easy, never, theRightOne)), { right: 8, of: 8, extra: 0 });
});

test('an easier level is offered after two in a row that got away, and not on Easy or when it is over', () => {
  for (const level of LEVELS) {
    let r = R.deal(WORLD, [], 5, level).round;
    const step = how => (r = R.guess(R.popOut(r), how === 'w' ? aWrongOne(r) : theRightOne(r)));
    const asked = [];
    for (const how of 'wrwwrwww') {
      step(how);
      asked.push(R.couldBeEasier(r));
      r = R.onward(r);
    }
    assert.deepEqual(asked, [false, false, false, true, false, false, true, false].map(x => x && level !== 'easy'), level);
  }
  assert.deepEqual(LEVELS.map(R.easier), [null, 'easy', 'medium']);
});

test('a round from before there were levels is a Medium one, and nonsense is, too', () => {
  const { level, ...old } = R.popOut(R.deal(WORLD, [], 21).round);
  assert.equal(level, 'medium');
  const read = round => R.readKept(JSON.parse(JSON.stringify({ seen: [], round }))).round;
  assert.deepEqual(read(old), { ...old, level: 'medium' });
  for (const odd of [7, 'impossible', null, {}]) assert.equal(read({ ...old, level: odd }).level, 'medium');
  const item = old.items[0];
  assert.equal(read({ ...old, answers: [{ pick: item.title, out: 1, of: 99 }] }), null, 'more to come than there are');
});

test('what is said about the levels is so, in a line', () => {
  for (const still of [true, false]) for (const level of LEVELS) {
    const says = R.levelSays(still)[level];
    assert.ok(says.length <= 46 && says.endsWith('.'), says);
    assert.equal(/three titles/.test(says), level === 'easy');
  }
  const r = R.deal(WORLD, [], 2).round;
  assert.equal(R.leftOver(r), 'Eight stories to go.');
  assert.equal(R.leftOver(play(r, () => 'right')), 'Only the bow is left.');
});

/* ------------------------------ sharing ------------------------------ */

test('what is shared has the score, one row of pictures and the link, and no answers', () => {
  const real = EMOJI.length >= R.ROUND ? EMOJI : [...EMOJI, ...WORLD];
  for (let seed = 1; seed <= 60; seed++) {
    const done = play(R.deal(seed % 2 ? real : WORLD, [], seed).round, i => ['early', 'wrong', 'right'][(i + seed) % 3]);
    const text = R.shareText(done, 'https://example.org/app');
    const { right } = R.score(done);
    assert.match(text, new RegExp(`\\b${right} of 8\\b`));
    assert.ok(text.endsWith('https://example.org/app'));
    for (const item of done.items) for (const secret of [item.title, ...item.wrong, item.line, item.ref]) assert.ok(!text.toLowerCase().includes(secret.toLowerCase()), `"${secret}" is in "${text}"`);
    const rows = done.items.filter(i => text.startsWith(`${R.pictures(i).join('')} ... can you name it?`));
    assert.ok(rows.length >= 1, 'it starts with one of the rows');
    assert.ok(rows.some(i => done.answers[done.items.indexOf(i)].pick === i.title), 'and it is one they got right');
    assert.equal(R.shareText(done, 'https://example.org/app'), text, 'the same each time it is tapped');
  }
});

test('with nothing right there is still a row to share', () => {
  const done = play(R.deal(WORLD, [], 3).round, () => 'wrong');
  assert.match(R.shareText(done, 'x'), /can you name it\?[^]*0 of 8/);
});

/* ------------------------------ what is kept ------------------------------ */

test('a round half played is read back just as it was', () => {
  const dealt = R.deal(WORLD, ['story number 79'], 21);
  let r = R.popOut(R.popOut(dealt.round));
  const through = value => R.readKept(JSON.parse(JSON.stringify(value)));
  assert.deepEqual(through({ seen: dealt.seen, round: r, first: 'jonah' }), { seen: dealt.seen, round: r, first: 'jonah' });
  assert.equal(through({ seen: dealt.seen, round: r }).first, '', 'nobody has been early yet');
  r = R.guess(r, R.storyNow(r).title);
  assert.deepEqual(through({ seen: dealt.seen, round: r }).round, r, 'named, and not yet gone on');
  r = R.popOut(R.onward(r));
  assert.deepEqual(through({ seen: dealt.seen, round: r }).round, r);
  const over = play(dealt.round, i => (i % 2 ? 'wrong' : 'early'));
  assert.deepEqual(through({ seen: dealt.seen, round: over }).round, over);
});

test('whatever was saved, the game can begin', () => {
  const empty = { seen: [], round: null, first: '' };
  for (const junk of [null, undefined, 0, 1, '', 'x', true, [], [1, 2], {}, { seen: 4 }, { seen: null, round: 4 }, { round: [] }, { round: {} }, { seen: [1, null, {}] }, { first: 7 }]) {
    assert.deepEqual(R.readKept(junk), empty, JSON.stringify(junk));
  }
  assert.deepEqual(R.readKept({ seen: ['a', 1, 'a', 'b'] }).seen, ['a', 'b'], 'each story once');
  assert.ok(R.readKept({ seen: Array.from({ length: 9000 }, (_, i) => `s${i}`) }).seen.length <= 2000, 'it does not grow for ever');

  const { round } = R.deal(WORLD, [], 21);
  const item = round.items[0];
  const bad = {
    'no stories': { ...round, items: [] },
    'too many stories': { ...round, items: [...round.items, story(200)] },
    'a broken story': { ...round, items: [{ ...item, wrong: [] }, ...round.items.slice(1)] },
    'stories that are not a list': { ...round, items: 'x' },
    'past the end': { ...round, at: 8 },
    'before the start': { ...round, at: -1 },
    'between two stories': { ...round, at: 0.5 },
    'a story ahead of its answers': { ...round, at: 2 },
    'answers ahead of the story': { ...round, answers: [{ pick: item.title, out: 1 }, { pick: item.title, out: 1 }] },
    'more pictures than there are': { ...round, out: 99 },
    'no seed': { ...round, seed: undefined },
    'a seed that is not a number': { ...round, seed: 'abc' },
    'an answer nobody could give': { ...round, answers: [{ pick: 'Some other story', out: 1 }] },
    'half an answer': { ...round, answers: [{ pick: item.title }] },
    'an answer that is not one': { ...round, answers: [7] },
    'answers that are not a list': { ...round, answers: {} },
  };
  for (const [what, r] of Object.entries(bad)) assert.equal(R.readKept({ seen: ['a'], round: r }).round, null, what);
  assert.deepEqual(R.readKept({ seen: ['a'], round: bad['past the end'] }).seen, ['a'], 'the rest of it is kept');
  assert.ok(R.readKept({ round }).round, 'and a good one is not dropped');
});

/* ------------------------------ the stage ------------------------------ */

const PHONES = [
  { name: 'iPhone SE, zoomed in', width: 320, height: 568, top: 20, bottom: 0 },
  { name: 'iPhone SE', width: 375, height: 667, top: 20, bottom: 0 },
  { name: 'iPhone 13 mini', width: 375, height: 812, top: 50, bottom: 34 },
  { name: 'iPhone 14', width: 390, height: 844, top: 47, bottom: 34 },
  { name: 'iPhone 16 Pro', width: 402, height: 874, top: 62, bottom: 34 },
  { name: 'iPhone 16 Pro Max', width: 440, height: 956, top: 62, bottom: 34 },
  { name: 'a small Android', width: 360, height: 640, top: 24, bottom: 0 },
  { name: 'a Pixel', width: 412, height: 915, top: 24, bottom: 24 },
  { name: 'an iPad', width: 820, height: 1180, top: 24, bottom: 20 },
];

test('the theatre, and what stands under it, fit on one screen of every phone', () => {
  for (const phone of PHONES) {
    const p = pageFor({ ...phone, fontScale: 1 });
    const { board } = frameOf(p.w, p.h);
    const top = phone.top + 62 + 40 + p.roof;
    assert.ok(p.w <= phone.width - 40 && p.h >= 150 && board > 0, phone.name);
    // (a title that takes two lines is 16 taller. On a tiny phone one of the four often does, and now and then two do)
    assert.ok(top + p.h + p.under + 4 * 54 + (p.tight ? 32 : 16) + 3 * p.gap <= phone.height, `${phone.name}: the fourth title is off the screen`);
    // the word on how you did, and the story in three lines, above the button at the foot
    assert.ok(top + p.h + p.under + (p.tight ? 168 : 202) <= phone.height - phone.bottom - 72, `${phone.name}: the story is off the screen`);
    assert.ok(20 + 192 <= phone.width - 20 - p.seat.right - p.seat.w, `${phone.name}: the pal sits on the title`);
    assert.ok(p.roof < p.seat.h, `${phone.name}: and not under it`);
    // the roofs of the village behind it (they end at 119 in a picture 300 tall) are above the letters of the game's name
    if (phone.width < 500) assert.ok((119 + (p.square - 300) / 2) * Math.max(1, phone.width / 390) <= phone.top + 62 + 9, `${phone.name}: the game's name is on a roof`);
    assert.ok(p.square >= 220 && p.square <= 380, `${phone.name}: the village square is ${p.square} tall`);
    // with the biggest letters there is less room, and the page scrolls
    const big = pageFor({ ...phone, fontScale: 3 });
    assert.ok(big.h >= 150 && big.h <= p.h, phone.name);
    assert.ok(big.roof >= big.seat.h || 20 + 250 <= phone.width - 20 - big.seat.right - big.seat.w, `${phone.name}: with big letters the pal sits on the title`);
  }
});

test('the pictures are as big as they can be, and none is cut off or on top of another', () => {
  for (const [w, h] of [[280, 150], ...PHONES.map(phone => pageFor({ ...phone, fontScale: 1 })).map(p => [p.w, p.h])]) {
    const { room, board, post, lip } = frameOf(w, h);
    assert.ok(room.x >= post && room.y >= board && room.x + room.w <= w - post && room.y + room.h <= h - lip, `the room is inside a ${w} by ${h} theatre`);
    for (let n = 1; n <= 6; n++) {
      const { size, spots } = places(n, room.w, room.h);
      const cell = size * ROOM;
      const what = `${n} on a ${w} by ${h} stage, ${size} big`;
      assert.equal(spots.length, n);
      assert.ok(size >= 28, `${what} is too small to see`);
      for (const s of spots) assert.ok(s.x - cell / 2 >= -0.5 && s.x + cell / 2 <= room.w + 0.5 && s.y - cell / 2 >= -0.5 && s.y + cell / 2 <= room.h + 0.5, `${what}: one is over the edge`);
      spots.forEach((a, i) => spots.slice(i + 1).forEach(b => assert.ok(Math.abs(a.x - b.x) >= cell - 1 || Math.abs(a.y - b.y) >= cell - 1, `${what}: two of them touch`)));
      // read like words: along the top from left to right, and then along the bottom
      for (let i = 1; i < n; i++) assert.ok(spots[i - 1].back === spots[i].back ? spots[i].x > spots[i - 1].x : spots[i - 1].back && !spots[i].back, `${what}: out of order`);
    }
  }
  assert.deepEqual(places(0, 300, 200), { size: 0, spots: [] });
});

test('a name is as big as its line allows, and never too small to read', () => {
  assert.equal(fitted('Noah and the ark', 310, 17, 20), 20, 'a short one at the full size');
  assert.equal(fitted('Adam and Eve and the forbidden fruit', 310, 17, 20), 17, 'a long one smaller, so that it stays on one line');
  assert.equal(fitted('A name far too long for any one line of any phone there is', 250, 16, 18), 16, 'and then it takes two lines');
  for (const item of EMOJI) {
    const size = fitted(item.title, 310, 17, 20);
    assert.ok(size >= 17 && size <= 20);
  }
});

/* ------------------------------ the screen ------------------------------ */

const KEY = 'saint.games.emoji';
/**
 * Opens the real screen with `storage` on the phone, presses what there is to press, and says what happened. Without
 * `levels` the choice of a level is not there, and without `bible` no place in the Bible can be opened, so that what is
 * pressed first is the game.
 */
async function open(storage, presses, { levels = false, bible = false, ...more } = {}) {
  const w = makeWorld({ width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty', tiny: true, storage, ...more });
  const text = await atHour(10, () => {
    if (!levels) w.load(path.join(root, 'src/games/levels.tsx')).Levels = function NoLevels() { return null; };
    if (!bible) w.load(path.join(root, 'src/games/ReadAt.tsx')).canOpen = () => false;
    const screen = w.load(path.join(root, 'src/app/games/emoji.tsx'));
    return w.mount('emoji.tsx', w.React.createElement(screen.default), { presses });
  });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  return { text, did: w.mount.did.map(d => d.replace(/^press "(.*)"$/, '$1')), kept: R.readKept(parseSaved(storage[KEY])), played: storage['saint.games.played'] };
}
const saved = round => ({ [KEY]: JSON.stringify({ seen: [], round }) });
/** With all of its pictures out, so that there is nothing to press on the stage. */
const allOut = r => ({ ...r, out: R.pictures(R.storyNow(r)).length });

test('a round begins, and is kept from the first tap on', async () => {
  const { did, kept, text } = await open({}, 2);
  assert.deepEqual(did, ['Back', 'Start the show']);
  assert.equal(kept.seen.length, kept.round.items.length);
  for (const title of R.titles(kept.round)) assert.ok(text.includes(title), `"${title}" is one of the four`);
});

test('a tap on the stage brings out the next picture, and the last one leaves nothing to tap', async () => {
  const r = { items: [story(4), story(9)], seed: 1, at: 0, out: 0, answers: [] };
  assert.equal(R.pictures(story(4)).length, 6);
  // (each press lets the clock run on to the next picture as well)
  const before = await open(saved(r), 2);
  const after = await open(saved(r), 3);
  assert.equal(after.did[2], 'Next picture');
  assert.equal(after.kept.round.out, before.kept.round.out + 2, 'one for the tap, and one for the clock');
  const none = await open(saved(allOut(r)), 3);
  assert.equal(none.did[2], R.titles(r)[0]);
  const still = await open(saved(r), 3, { reduced: true });
  assert.equal(still.did[2], R.titles(r)[0], 'with reduced motion they are all there from the start');
});

test('a round left half way is picked up where it was', async () => {
  let r = R.deal(WORLD, [], 4).round;
  for (let i = 0; i < 3; i++) r = R.onward(R.guess(r, R.storyNow(r).title));
  const before = await open(saved(r), 0);
  assert.match(before.text, /Story 4.*Carry on/s);
  const after = await open(saved(r), 2);
  assert.deepEqual(after.did, ['Back', 'Carry on']);
  assert.deepEqual(after.kept.round.answers, r.answers);
  for (const title of R.titles(r)) assert.ok(after.text.includes(title));
});

for (const reduced of [false, true]) {
  test(`the last story, the last page, and another round${reduced ? ', with reduced motion' : ''}`, async () => {
    let r = R.deal(WORLD, [], 4).round;
    for (let i = 0; i < 7; i++) r = R.onward(R.guess(R.popOut(r), i % 2 ? R.storyNow(r).title : R.storyNow(r).wrong[0]));
    r = allOut(r);
    const last = await open(saved(r), 3, { reduced });
    assert.equal(last.did[2], R.titles(r)[0]);
    assert.ok(last.text.includes(R.storyNow(r).line) && last.text.includes(R.storyNow(r).ref), 'the story is told, right or wrong');
    assert.match(last.text, /Take a bow/);
    assert.match(last.played, /"emoji":"2026-12-14"/, 'the round counts as played today');

    const end = await open(saved(r), 4, { reduced });
    assert.equal(end.did[3], 'Take a bow');
    assert.match(end.text, /[34] of 8.*The stories you saw/s);
    for (const item of r.items) assert.ok(end.text.includes(item.title) && end.text.includes(item.ref), `${item.title} is in the list`);
    assert.equal(end.kept.round, null, 'nothing is left to carry on with');

    const again = await open(saved(r), 7, { reduced });
    assert.deepEqual(again.did.slice(4), ['Share', 'Play with friends', 'Another round']);
    assert.deepEqual(again.kept.round.answers, []);
  });
}

test('a story can be read in the Bible once it has been named, and from the last page', async () => {
  let r = R.deal(WORLD, [], 4).round;
  const at = R.storyNow(r).ref;
  const told = await open(saved(allOut(r)), 4, { bible: true });
  assert.deepEqual(told.did.slice(2), [R.titles(r)[0], `Read ${at}`], 'not before it has been named, and then before Next');
  assert.match(told.text, /Back to the show/, 'the Bible is open over the stage');
  assert.equal(told.kept.round.at, 0, 'and the round waits');

  for (let i = 0; i < 7; i++) r = R.onward(R.guess(R.popOut(r), R.storyNow(r).title));
  r = R.guess(allOut(r), R.storyNow(r).title);
  const end = await open(saved(r), 7, { bible: true });
  assert.deepEqual(end.did.slice(2, 6), [`Read ${R.storyNow(r).ref}`, 'the back button on a sheet', 'Take a bow', 'Share'].slice(0, end.did.slice(2, 6).length), end.did.join(' | '));
  // (after them, Play with friends, and then the stories themselves)
  const again = await open(saved(r), 8, { bible: true });
  assert.ok(again.did[7].startsWith(`${r.items[0].title}, ${r.items[0].ref}`), again.did.join(' | '));
  assert.match(again.text, /Back to the show/, 'a story on the last page opens the Bible too');
});

test('the level is chosen on the first page, kept, and played', async () => {
  const phone = {};
  // (each of them is pressed once: Easy, then Medium, which could not be while it was the one, then Hard, and the button)
  const { did, kept, text } = await open(phone, 5, { levels: true });
  assert.deepEqual(did.map(d => d.split('.')[0]), ['Back', 'Easy', 'Medium', 'Hard', 'Start the show']);
  assert.equal(JSON.parse(phone[`${KEY}.level`]), 'hard');
  assert.equal(kept.round.level, 'hard');
  for (const title of R.titles(kept.round)) assert.ok(text.includes(title));
  // and the next time it is still so
  const later = await open({ [`${KEY}.level`]: '"easy"' }, 2);
  assert.equal(later.kept.round.level, 'easy');
  assert.equal(R.titles(later.kept.round).filter(t => later.text.includes(t)).length, 3);
});

test('a round that is waiting can only be made easier once a story has been named', async () => {
  const dealt = R.deal(WORLD, [], 4, 'medium').round;
  const r = R.onward(R.guess(dealt, R.storyNow(dealt).title));
  const { did, kept, text } = await open(saved(r), 3, { levels: true });
  assert.deepEqual(did.map(d => d.split('.')[0]), ['Back', 'Easy', 'Carry on'], 'Hard cannot be pressed');
  assert.equal(kept.round.level, 'easy');
  assert.deepEqual(kept.round.items, r.items);
  assert.equal(R.titles({ ...r, level: 'medium' }).filter(t => text.includes(t)).length, 3, 'one of the four has gone');
});

test('before the first story has been named a waiting round can still go to a harder level, and its stories are put back', async () => {
  const { round, seen } = R.deal(WORLD, ['one from before'], 4, 'easy');
  const phone = { [KEY]: JSON.stringify({ seen, round }), [`${KEY}.level`]: '"easy"' };
  const { did, kept } = await open(phone, 4, { levels: true });
  assert.deepEqual(did.map(d => d.split('.')[0]), ['Back', 'Easy', 'Medium', 'Hard']);
  assert.equal(kept.round, null);
  assert.deepEqual(kept.seen, ['one from before'], 'the ones nobody has seen can come again');
  assert.equal(JSON.parse(phone[`${KEY}.level`]), 'hard');
  const played = await open(phone, 2);
  assert.equal(played.kept.round.level, 'hard');
});

test('after two that got away the rest of the round can be made easier', async () => {
  let r = R.deal(WORLD, [], 4, 'hard').round;
  r = R.onward(R.guess(r, R.storyNow(r).wrong[0]));
  r = R.guess(r, R.storyNow(r).wrong[1]);
  const before = await open(saved(r), 2);
  assert.match(before.text, /Make it easier/);
  const after = await open(saved(r), 3);
  assert.equal(after.did[2], 'Make it easier');
  assert.match(after.text, /Medium now/);
  assert.doesNotMatch(after.text, /Make it easier/);
  assert.equal(after.kept.round.level, 'medium');
  assert.match((await open(saved(r), 4)).did[3], /Next story/);
});

test('the screen opens whatever was saved by an older build', async () => {
  for (const junk of ['', 'x', '[]', '7', '{"seen":3,"round":{"items":[1,2]}}', '{"round":{"items":[],"at":9}}']) {
    const { text } = await open({ [KEY]: junk }, 0);
    assert.match(text, /Start the show/);
  }
});

/* ------------------------------ the stories in the app ------------------------------ */

test('every story that comes with the app can be put on the stage', () => {
  assert.ok(EMOJI.length >= 1);
  for (const item of EMOJI) assert.ok(R.playable(item), `${item.title}: ${item.emoji} (${split(item.emoji).length} pictures)`);
});
