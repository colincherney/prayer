// Crossroads: the rules (src/games/crossroads/rules.ts) and where the road runs (src/games/crossroads/road.ts).
/* global __dirname */
const assert = require('node:assert/strict');
const { test } = require('node:test');

const path = require('node:path');

const { load } = require('./helpers/gamesLoad.cjs');
const { makeWorld, atHour, root } = require('./helpers/labsHarness.cjs');

const rules = load('src/games/crossroads/rules.ts');
const road = load('src/games/crossroads/road.ts');
const { ROADS } = load('src/games/packs/road.ts');
const { trueWay } = load('src/games/crossroads/truth.ts');

const story = (title, ways = [3, 2, 3]) => ({
  title,
  ref: 'Ruth 1:1',
  start: `${title} begins.`,
  steps: ways.map((n, i) => ({ ask: `Ask ${i + 1}?`, options: Array.from({ length: n }, (_, k) => ({ say: `Say ${i + 1}${'abc'[k]}`, then: `Then ${i + 1}${'abc'[k]}.` })) })),
  truth: `How ${title} really went.`,
});
const A = story('A');
const B = story('B');
const C = story('C');
const fresh = () => rules.readSaved(null);

/* ------------------------------ choosing ------------------------------ */

test('crossroads: a way is taken, and only one that is there', () => {
  assert.deepEqual(rules.choose(A, [], 2), [2]);
  assert.deepEqual(rules.choose(A, [2], 1), [2, 1]);
  const picks = [2];
  for (const bad of [2, 3, -1, 0.5, NaN, undefined, '1']) assert.equal(rules.choose(A, picks, bad), picks, `option ${bad} at a crossroads with two ways`);
  const all = [0, 1, 2];
  assert.equal(rules.choose(A, all, 0), all, 'there is nothing left to choose after the third');
  assert.equal(rules.isOver(A, [0, 1]), false);
  assert.equal(rules.isOver(A, all), true);
});

test('crossroads: the story so far is read as it was chosen', () => {
  assert.deepEqual(rules.storySoFar(A, []), [{ text: 'A begins.', ask: 'Ask 1?' }]);
  assert.deepEqual(rules.storySoFar(A, [2, 0]), [
    { text: 'A begins.', ask: 'Ask 1?' },
    { sign: 'Say 1c', taken: 2, ways: 3, text: 'Then 1c.', ask: 'Ask 2?' },
    { sign: 'Say 2a', taken: 0, ways: 2, text: 'Then 2a.', ask: 'Ask 3?' },
  ]);
  const whole = rules.storySoFar(A, [2, 0, 1]);
  assert.equal(whole.length, 4);
  assert.equal(whole[3].ask, undefined, 'nothing is asked after the last turn');
  assert.ok(!JSON.stringify(whole).includes('really went'), 'the story never tells how it really went');
});

/* ------------------------------ which story ------------------------------ */

test('crossroads: every story comes once before any comes twice, and then the one read longest ago', () => {
  const pool = [A, B, C];
  let saved = fresh();
  const order = [];
  for (let i = 0; i < 9; i++) {
    const next = rules.nextStory(pool, saved.read);
    order.push(next.title);
    assert.equal(rules.allRead(pool, saved.read), i >= 3);
    saved = rules.tell(rules.setOff(saved, next));
  }
  assert.deepEqual(order, ['A', 'B', 'C', 'A', 'B', 'C', 'A', 'B', 'C']);
  // one that was added since comes first
  assert.equal(rules.nextStory([...pool, story('D')], saved.read).title, 'D');
  assert.equal(rules.nextStory([], saved.read), null);
  assert.equal(rules.allRead([], []), false);
});

test('crossroads: a story left in the middle is found again, and one that is finished is not', () => {
  const pool = [A, B];
  let saved = rules.setOff(fresh(), B);
  assert.equal(rules.underWay(pool, saved), B);
  saved = rules.take(saved, B, 1);
  // through the phone's storage and back
  saved = rules.readSaved(JSON.parse(JSON.stringify(saved)));
  assert.equal(rules.underWay(pool, saved), B);
  assert.deepEqual(saved.now.picks, [1]);
  saved = rules.take(rules.take(saved, B, 0), B, 2);
  assert.equal(rules.underWay(pool, saved), B, 'how it really went has not been told yet');
  saved = rules.tell(saved);
  assert.equal(rules.underWay(pool, saved), null);
  assert.deepEqual(saved.read, [rules.idOf(B)]);
  assert.equal(rules.tell(saved), saved, 'it is told once');
});

test('crossroads: a story that is gone, or was written anew, is not carried on', () => {
  const saved = rules.take(rules.setOff(fresh(), A), A, 2);
  assert.equal(rules.underWay([B], saved), null);
  assert.equal(rules.underWay([story('A', [2, 2, 2])], saved), null, 'the third way is not there any more');
  assert.equal(rules.take(saved, B, 0), saved, 'a tap meant for another story');
});

test('crossroads: walking it again remembers the ways tried before, and another story does not', () => {
  let saved = rules.setOff(fresh(), A);
  for (const pick of [0, 1, 2]) saved = rules.take(saved, A, pick);
  saved = rules.setOff(rules.tell(saved), A);
  assert.deepEqual(saved.now, { id: rules.idOf(A), picks: [], tried: [[0], [1], [2]], told: false, level: 'medium', from: 0, strays: [[], [], []] });
  for (const pick of [0, 0, 1]) saved = rules.take(saved, A, pick);
  assert.deepEqual(saved.now.tried, [[0], [1, 0], [2, 1]]);
  saved = rules.tell(saved);
  assert.deepEqual(saved.read, [rules.idOf(A)], 'it is read once, however often it is walked');
  assert.deepEqual(rules.setOff(saved, B).now.tried, [[], [], []]);
});

test('crossroads: whatever was saved, something sensible comes of it', () => {
  const nothing = { read: [], now: null };
  for (const raw of [null, undefined, 7, 'x', [], {}, { read: 'A', now: 3 }, { now: {} }, { now: { id: '', picks: [] } }, { now: { id: 'a', picks: 'left' } }, { now: { id: 'a', picks: [0, 'b'] } }, { now: { id: 'a', picks: [0, -1] } }, { now: { id: 'a', picks: [0, 1, 2, 0] } }]) {
    assert.deepEqual(rules.readSaved(raw), nothing, JSON.stringify(raw));
  }
  assert.deepEqual(rules.readSaved({ read: ['a', 4, 'b', 'a', null], now: { id: 'a', picks: [1], tried: [[1, 1, 'x'], null], told: 'yes' } }), {
    read: ['a', 'b'],
    now: { id: 'a', picks: [1], tried: [[1], [], []], told: false, level: 'medium', from: 0, strays: [[], [], []] },
  });
  for (const [level, from, strays] of [['hard', 2, [[1, 1], 'x']], ['easy', 9, null], ['easy', -1, []], ['brave', 1, [[0]]]]) {
    const { now } = rules.readSaved({ now: { id: 'a', picks: [1], level, from, strays } });
    assert.equal(now.level, level === 'brave' ? 'medium' : level);
    assert.ok(now.from >= 0 && now.from <= 3 && (level === 'easy' || now.from === 0) && now.strays.length === 3, JSON.stringify(now));
  }
  const long = rules.readSaved({ read: Array.from({ length: 2000 }, (_, i) => `s${i}`) });
  assert.ok(long.read.length <= 600 && long.read.at(-1) === 's1999', 'the newest are kept');
});

/* ------------------------------ easy, medium and hard ------------------------------ */

test('crossroads: the true way is known for every story that comes with the app, and it is the one noted over the story', () => {
  const text = require('node:fs').readFileSync(path.join(root, 'src/games/packs/road.ts'), 'utf8');
  const notes = new Map([...text.matchAll(/\/\/ true way: (\d), (\d), (\d)[^\n]*\n\s*\{[^{]*?title: '([^']+)'/g)].map(m => [m[4], [m[1] - 1, m[2] - 1, m[3] - 1]]));
  for (const item of ROADS) assert.deepEqual(trueWay(item), notes.get(item.title), `${item.title}: src/games/crossroads/truth.ts has to say the same as the note in the pack`);
  // a story that was written anew is not guessed at
  const anew = { ...ROADS[0], steps: ROADS[0].steps.map((s, i) => (i === 1 ? { ...s, options: s.options.map(o => ({ ...o, say: `${o.say} now` })) } : s)) };
  assert.equal(trueWay(anew), null);
  assert.equal(trueWay(A), null);
});

/** A bot that walks a story to the end. `choose` gets the signs that can be tapped and the number of the true one. */
function walk(item, level, choose, saved = rules.setOff(fresh(), item, level)) {
  const as = rules.walkable(item, level, saved.now.from);
  const way = trueWay(as);
  let taps = 0;
  while (!rules.isOver(as, saved.now.picks)) {
    const at = saved.now.picks.length;
    const open = as.steps[at].options.map((_, i) => i).filter(i => !(level === 'hard' && saved.now.strays[at].includes(i)));
    assert.ok(open.length > 0, 'there is always a sign to tap');
    const option = choose(open, way?.[at], taps);
    const next = rules.take(saved, as, option);
    assert.notEqual(next, saved, 'every tap does something');
    assert.equal(next.now.picks.length > at, !rules.leadsBack(saved, as, option));
    saved = next;
    assert.ok(++taps < 12, 'nobody is stuck');
  }
  return { saved, as, taps };
}

test('crossroads: on every level every story can be walked to its end, well or badly', () => {
  for (const item of ROADS) {
    for (const level of ['easy', 'medium']) {
      for (const choose of [open => open[0], open => open.at(-1), (open, way) => way]) {
        const { saved, as, taps } = walk(item, level, choose);
        assert.equal(taps, 3, 'every sign leads on');
        assert.equal(rules.strayed(saved), 0);
        assert.ok(rules.storySoFar(as, saved.now.picks, saved.now.strays).every(s => !s.back));
      }
    }
    const best = walk(item, 'hard', (open, way) => way);
    assert.deepEqual([best.taps, rules.strayed(best.saved), best.saved.now.picks], [3, 0, trueWay(item)]);
    const worst = walk(item, 'hard', (open, way) => open.find(i => i !== way) ?? way);
    const wrong = item.steps.reduce((n, s) => n + s.options.length - 1, 0);
    assert.deepEqual([worst.taps, rules.strayed(worst.saved), worst.saved.now.picks], [3 + wrong, wrong, trueWay(item)], 'in the end everybody finds the true way');
    const tale = rules.storySoFar(item, worst.saved.now.picks, worst.saved.now.strays);
    assert.equal(tale.length, 1 + 3 + wrong);
    tale.forEach((s, i) => assert.ok(!s.back || (s.ask === tale[i - 1].ask && /^[A-Z].*Back to the crossroads\.$/.test(s.back)), 'a wrong turn ends where it began'));
    assert.ok(rules.tell(worst.saved).read.includes(rules.idOf(item)), 'it counts the same however it was walked');
  }
});

test('crossroads: Medium is the game as it was', () => {
  for (const item of ROADS) assert.equal(rules.walkable(item, 'medium'), item);
  assert.equal(rules.storiesFor(ROADS, 'medium'), ROADS);
  assert.deepEqual(rules.setOff(fresh(), ROADS[0]), rules.setOff(fresh(), ROADS[0], 'medium'));
  assert.equal(rules.shareText(ROADS[0], [0, 1, 2], 'u'), rules.shareText(ROADS[0], [0, 1, 2], 'u', 'medium', [[], [], []]));
  const saved = rules.setOff(fresh(), ROADS[0]);
  for (let i = 0; i < 3; i++) assert.equal(rules.leadsBack(saved, ROADS[0], i), false);
});

test('crossroads: on Easy there are two signs, and one of them is the true one', () => {
  const sides = [0, 0];
  for (const item of ROADS) {
    const as = rules.walkable(item, 'easy');
    const way = trueWay(as);
    assert.ok(way && as.steps.every(s => s.options.length === 2), item.title);
    as.steps.forEach((s, i) => {
      assert.equal(s.options[way[i]].say, item.steps[i].options[trueWay(item)[i]].say);
      sides[way[i]]++;
    });
    assert.deepEqual(rules.walkable(item, 'easy'), as, 'the same two every time');
  }
  assert.ok(Math.min(...sides) > 20, `the true one is not always on the same side: ${sides}`);
});

test('crossroads: a level has stories of which the true way is known, the well known ones first on Easy and last on Hard', () => {
  const pool = [...ROADS.slice(0, 12).map((r, i) => ({ ...r, level: 1 + (i % 3) })), A];
  for (const [level, order] of [['easy', [1, 2]], ['hard', [3, 2]]]) {
    const stories = rules.storiesFor(pool, level);
    assert.ok(stories.length >= 8 && stories.every(s => trueWay(s)), level);
    assert.deepEqual([...new Set(stories.map(s => s.level))], order);
  }
  assert.equal(rules.storiesFor([A, B], 'hard').length, 2, 'better a story than none');
  // (and then it is not called Hard, because nobody could say which sign tells the truth)
  assert.deepEqual(['easy', 'medium', 'hard'].map(l => rules.levelFor(A, l)), ['easy', 'medium', 'medium']);
  assert.deepEqual(['easy', 'medium', 'hard'].map(l => rules.levelFor(ROADS[0], l)), ['easy', 'medium', 'hard']);
  assert.ok(rules.storiesFor(ROADS, 'hard').length >= 8);
});

test('crossroads: a story can get easier on the way, and never harder', () => {
  const item = ROADS[0];
  const way = trueWay(item);
  // before the first sign it may be anything
  let saved = rules.setOff(fresh(), item);
  assert.deepEqual(rules.shutLevels(saved), []);
  saved = rules.changeLevel(saved, item, 'hard');
  assert.equal(saved.now.level, 'hard');
  // one wrong turn at the first crossroads, then on, and a wrong turn at the second
  const bad = at => [0, 1, 2].find(i => i !== way[at]);
  for (const option of [bad(0), way[0], bad(1)]) saved = rules.take(saved, item, option);
  assert.equal(rules.strayed(saved), 2);
  assert.deepEqual(rules.shutLevels(saved), []);
  const medium = rules.changeLevel(saved, item, 'medium');
  assert.deepEqual([medium.now.level, medium.now.picks, rules.shutLevels(medium)], ['medium', [way[0]], ['hard']]);
  assert.equal(rules.changeLevel(medium, item, 'hard'), medium);
  assert.equal(rules.leadsBack(medium, item, bad(1)), false, 'from now on every sign leads on');
  for (const from of [saved, medium]) {
    const easy = rules.readSaved(JSON.parse(JSON.stringify(rules.changeLevel(from, item, 'easy'))));
    assert.deepEqual([easy.now.level, easy.now.from, rules.shutLevels(easy)], ['easy', 1, ['medium', 'hard']]);
    const as = rules.underWay(ROADS, easy);
    assert.deepEqual(as.steps.map(s => s.options.length), [3, 2, 2], 'what has been walked stays as it was');
    assert.equal(rules.storySoFar(as, easy.now.picks, easy.now.strays)[2].sign, item.steps[0].options[way[0]].say);
    assert.equal(walk(item, 'easy', open => open[1], easy).taps, 2);
  }
  // one of which the true way is not known makes room for another
  assert.equal(rules.changeLevel(rules.setOff(fresh(), A), A, 'hard').now, null);
  // and what was tried on other signs is not remembered as if it had been these
  const after = rules.setOff(rules.tell(walk(item, 'medium', () => 2).saved), item, 'easy');
  assert.deepEqual(after.now.tried, [[], [], []]);
});

test('crossroads: what is shared on Hard is never a true sign', () => {
  for (const item of ROADS) {
    const way = trueWay(item);
    for (const strays of [[[], [], []], [[(way[0] + 1) % 3], [], []], [[], [(way[1] + 1) % 3, (way[1] + 2) % 3], [(way[2] + 1) % 3]]]) {
      const text = rules.shareText(item, way, 'https://example.test/app', 'hard', strays);
      item.steps.forEach((s, i) => assert.ok(!text.includes(`\u201C${s.options[way[i]].say}.`), text));
      assert.ok(text.includes(item.title) && text.includes('Crossroads, Hard.') && text.length < 360 && !/undefined|null|\.\./.test(text), text);
    }
    assert.match(rules.shareText(item, way, 'u'), /^I got to say/);
  }
  assert.deepEqual([0, 1, 2, 3, 4, 6].map(rules.strayWords), ['Not one wrong turn. You know this story.', 'One wrong turn, and you got there.', 'Two wrong turns, and you got there.', 'Three wrong turns, and you got there.', 'Four wrong turns. You saw a lot of the country.', 'Six wrong turns. You saw a lot of the country.']);
});

/* ------------------------------ turning the page ------------------------------ */

test('crossroads: the page only stops where a line begins, and never hides what is still to be read', () => {
  // a stretch with its sign above it: the paragraph begins 72 down and is 120 tall
  const to = (over, reach, first = false) => rules.pageTo(over, 72, 120, first, reach);
  assert.deepEqual([to(-40, 'words'), to(0, 'end'), to(-1, 'words', true)], [3, 3, 0], 'everything fits: the sign (or the title) stays');
  assert.deepEqual([to(1, 'words'), to(60, 'words'), to(300, 'words')], [78, 78, 78], 'the sign gives way, the words do not');
  assert.deepEqual([to(20, 'words', true), to(300, 'words', true)], [72, 72], 'the title goes as a whole');
  assert.deepEqual([to(60, 'ask'), to(100, 'ask'), to(400, 'ask')], [78, 196, 196], 'the question stays');
  assert.deepEqual([to(60, 'end'), to(100, 'end'), to(400, 'end')], [78, 196, 400], 'the end is shown, whatever it takes');
});

/* ------------------------------ how far down the picture goes ------------------------------ */

const SCREENS = [
  { width: 320, height: 568, top: 20, bottom: 0 },
  { width: 375, height: 667, top: 20, bottom: 0 },
  { width: 390, height: 844, top: 47, bottom: 34 },
  { width: 430, height: 932, top: 59, bottom: 34 },
  { width: 820, height: 1180, top: 24, bottom: 20 },
];

test('crossroads: at the door the picture leaves room for the words and both buttons, for every story', () => {
  for (const s of SCREENS) {
    const column = Math.min(480, s.width - 40);
    for (const { title } of ROADS) {
      const says = 'Three crossroads, about two minutes.';
      const sky = rules.doorSky({ ...s, fontScale: 1 }, column, title, rules.isShort(s.height) ? '' : says);
      assert.ok(sky >= s.top + 130 && sky <= s.top + s.height * 0.47 + 1, `${s.width}: ${sky}`);
      // what is on the page, line by line, as the phone draws it
      const lines = (words, each, wide) => Math.ceil((words.length * each) / wide);
      const short = rules.isShort(s.height);
      const levels = 14 + 52 + 8 + 21 * Math.max(...Object.values(rules.SAYS).map(x => lines(x, 7.2, column)));
      const page = 50 + (short ? 12 : 22 * lines(rules.LINE, 7.2, column) + 18) + 36 + 28 * lines(title, 9.7, column - 36) + (short ? 0 : 4 + 22 * lines(says, 7.1, column - 36)) + levels + 14 + 50 + 10 + 50;
      assert.ok(sky + page <= s.height - s.bottom, `${title} on ${s.width}: the last button ends at ${Math.round(sky + page)} of ${s.height}`);
    }
    const [usual, large] = [1, 1.3].map(fontScale => rules.doorSky({ ...s, fontScale }, column, ROADS[3].title, 'Three crossroads, about two minutes.'));
    assert.ok(large <= usual, 'larger words, a smaller picture');
  }
});

test('crossroads: at the last stop the picture comes down to the sign that was tapped, and everything below it fits', () => {
  for (const s of SCREENS) {
    const column = Math.min(480, s.width - 40);
    const least = s.top + 128;
    for (const item of ROADS) {
      for (const { say, then } of item.steps[2].options) {
        const stretch = { sign: say, text: then };
        const open = rules.lastSky({ ...s, fontScale: 1 }, column, stretch, least, null);
        assert.ok(open > least + 40 && open <= s.height * 0.66 + 1, `${s.width}: it opens up to ${open}`);
        const words = Math.ceil((then.length * 8.1) / column) * (s.width < 350 ? 26.5 : 29);
        assert.ok(open + road.POST_TOP + 56 + 18 + words + 24 + 50 + 16 <= s.height - s.bottom, `${say} on ${s.width}`);
        // the sign stays where it was, or comes up: it never has to go down
        for (const at of [s.top + 170, open - 60, open + 4, open + 200]) {
          const sky = rules.lastSky({ ...s, fontScale: 1 }, column, stretch, least, at);
          assert.ok(sky >= least && sky <= open && (sky === least || sky + road.POST_TOP <= at), `the sign was at ${at}, and the picture ends at ${sky}`);
        }
        assert.ok(rules.lastSky({ ...s, fontScale: 1.6 }, column, stretch, least, null) <= open);
      }
    }
  }
});

/* ------------------------------ sharing ------------------------------ */

test('crossroads: what is shared names the story and one choice, and never tells how it really went', () => {
  for (const item of [...ROADS, A]) {
    const ways = item.steps.map(s => s.options.length);
    for (let n = 0; n < ways[0] * ways[1] * ways[2]; n++) {
      const picks = [n % ways[0], Math.floor(n / ways[0]) % ways[1], Math.floor(n / ways[0] / ways[1])];
      const text = rules.shareText(item, picks, 'https://example.test/app');
      assert.ok(text.includes(item.title) && text.endsWith('https://example.test/app'), text);
      assert.ok(picks.some((pick, i) => text.includes(item.steps[i].options[pick].say.replace(/[.!]+$/, ''))), `one of the choices is in it: ${text}`);
      assert.ok(!text.includes(item.ref) && !text.includes(item.truth.slice(0, 30)), 'nothing is given away');
      assert.ok(text.length < 320 && !/undefined|\.\.|null/.test(text), text);
      assert.equal(text, rules.shareText(item, picks, 'https://example.test/app'), 'the same words every time');
    }
  }
});

test('crossroads: the question is found at the end of what is asked', () => {
  assert.equal(rules.questionIn('Nineveh is one way. The ship is going the other way. What does Jonah do?'), 'What does Jonah do?');
  assert.equal(rules.questionIn('One word comes across the waves: \u201CCome.\u201D Now what?'), 'Now what?');
  assert.equal(rules.questionIn('What does he do?'), 'What does he do?');
  assert.equal(rules.questionIn('It is late.'), null);
  const all = ROADS.flatMap(r => r.steps.map(s => rules.questionIn(s.ask)));
  assert.ok(all.filter(Boolean).length > all.length * 0.9, `${all.filter(q => !q).length} of ${all.length} have no question that stands by itself`);
  assert.ok(all.every(q => !q || /^[A-Z]/.test(q)), all.filter(q => q && !/^[A-Z]/.test(q)).join(' | '));
});

/* ------------------------------ in a room ------------------------------ */

test('crossroads: the votes are counted, and a tie is called a tie', () => {
  assert.deepEqual(rules.votesFor({ a: 0, b: 2, c: 2, d: 9 }, 3), [1, 0, 2]);
  assert.equal(rules.settledBy({ a: 0, b: 2, c: 2 }, 3), 'votes');
  assert.equal(rules.settledBy({ a: 0, b: 2 }, 3), 'tie');
  assert.equal(rules.settledBy({ a: 1 }, 2), 'votes');
  assert.equal(rules.settledBy({}, 3), 'nobody');
});

const roomAt = (round, stage, title = 'A') => ({ v: 1, code: 'KTRW', game: 'crossroads', host: 'h', players: [], round, rounds: 3, title, stage });
const askAt = (n, lines) => ({ show: 'story', text: `Ask ${n}?`, lines, options: A.steps[n - 1].options.map(o => o.say) });
const shownAt = (n, lines, chosen) => ({ at: 'shown', ask: { ...askAt(n, lines), then: A.steps[n - 1].options.map(o => o.then) }, picks: {}, gained: {}, chosen });

test('crossroads: a phone remembers the turns of a room, and tells the story with them', () => {
  const walk = [
    roomAt(1, { at: 'ask', ask: askAt(1, ['A begins.']), picks: {}, seconds: 25 }),
    roomAt(1, shownAt(1, ['A begins.'], 2)),
    roomAt(2, { at: 'ask', ask: askAt(2, ['A begins.', 'Then 1c.']), picks: {}, seconds: 25 }),
    roomAt(2, shownAt(2, ['A begins.', 'Then 1c.'], 0)),
    roomAt(3, { at: 'ask', ask: askAt(3, ['A begins.', 'Then 1c.', 'Then 2a.']), picks: {}, seconds: 25 }),
    roomAt(3, shownAt(3, ['A begins.', 'Then 1c.', 'Then 2a.'], 1)),
    roomAt(3, { at: 'end', truth: 'x', ref: 'y' }),
  ];
  let seen = null;
  const takes = [];
  for (const room of walk) {
    seen = rules.remember(seen, room);
    assert.equal(rules.remember(seen, room), seen, 'asking twice changes nothing');
    takes.push(seen.turns.map(t => (t ? `${t.ways}${t.taken ?? '-'}` : null)));
  }
  assert.deepEqual(takes, [['3-'], ['32'], ['32', '2-'], ['32', '20'], ['32', '20', '3-'], ['32', '20', '31'], ['32', '20', '31']]);
  // the same as somebody who walks it alone would read
  let upTo = null;
  for (const room of walk.slice(0, 5)) upTo = rules.remember(upTo, room);
  assert.deepEqual(rules.roomStory(walk[4], upTo), rules.storySoFar(A, [2, 0]));
  // a new game in the same room begins with nothing behind it, whether it is another story or this one again
  assert.deepEqual(rules.remember(seen, roomAt(1, { at: 'ask', ask: askAt(1, ['B begins.']), picks: {}, seconds: 25 }, 'B')).turns.length, 1);
  assert.deepEqual(rules.remember(seen, walk[0]).turns, [{ ask: 'Ask 1?', ways: 3, taken: null, say: undefined }]);
});

test('crossroads: somebody who comes in halfway still gets the story, without the turns they missed', () => {
  const room = roomAt(3, { at: 'ask', ask: askAt(3, ['A begins.', 'Then 1c.', 'Then 2a.']), picks: {}, seconds: 25 });
  const seen = rules.remember(null, room);
  assert.deepEqual(seen.turns.map(t => t && t.ways), [null, null, 3]);
  assert.deepEqual(rules.roomStory(room, seen), [{ text: 'A begins.', ask: undefined }, { text: 'Then 1c.', ask: undefined }, { text: 'Then 2a.', ask: 'Ask 3?' }]);
  assert.deepEqual(rules.remember(null, roomAt(3, { at: 'end' })).turns, []);
});

test('crossroads: the picture can be told in words', () => {
  assert.match(rules.inWords('Your pal', 0, [3, 2, 3], [], false), /house/);
  assert.equal(rules.inWords('Your pal', 2, [3, 2, 3], [0], false), 'Your pal at the second crossroads. Two ways go on from here.');
  assert.match(rules.inWords('Everyone', 4, [3, 2, 3], [0, 1, 1], false), /open book/);
  assert.equal(rules.inWords('Everyone', 4, [3, 2, 3], [0, 1, 1], true), 'The whole road, from the house to the open book. The turns: left, then right, then straight on.');
  assert.equal(rules.inWords('Everyone', 4, [0, 0, 0], [null, null, null], true), 'The whole road, from the house to the open book.');
});

/* ------------------------------ where the road runs ------------------------------ */

const points = list => Array.from({ length: list.length / 2 }, (_, i) => ({ x: list[i * 2], y: list[i * 2 + 1] }));
const TURNS = ['left', 'on', 'right'];
const ways = [road.FIRST_ROAD, ...road.ROADS_ON.flatMap(r => TURNS.map(t => r[t]))];

test('crossroads: every way leads from one place to the next, inside the land, without a break', () => {
  road.ROADS_ON.forEach((r, k) => {
    for (const t of TURNS) {
      const p = points(r[t].mid);
      assert.deepEqual([p[0], p.at(-1)], [road.PLACES[k + 1], road.PLACES[k + 2]], `${t} at ${k}`);
    }
  });
  for (const way of ways) {
    for (const p of [...points(way.left), ...points(way.right)]) assert.ok(p.x > 4 && p.x < road.LAND_W - 4 && p.y > 130 && p.y < road.LAND_H - 4, `${p.x}, ${p.y}`);
    points(way.mid).forEach((p, i, all) => i && assert.ok(Math.hypot(p.x - all[i - 1].x, p.y - all[i - 1].y) < road.STEP * 1.6, 'no gaps'));
  }
});

test('crossroads: the ways at one crossroads open out to different sides', () => {
  road.ROADS_ON.forEach((r, k) => {
    const from = road.PLACES[k + 1];
    const side = t => points(r[t].mid)[14].x - from.x;
    assert.ok(side('left') < -28 && Math.abs(side('on')) < 20 && side('right') > 28, `crossroads ${k + 1}: ${TURNS.map(side)}`);
    assert.ok(points(r.on.mid)[14].y < from.y - 28, 'straight on goes up the page');
  });
  assert.deepEqual([road.turnsFor(2), road.turnsFor(3), road.turnsFor(0)], [['left', 'right'], TURNS, ['on']]);
});

test('crossroads: nothing stands in the road, whichever way it goes', () => {
  // (the drawing file is a screen file, so where things stand is read out of its text)
  const text = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/games/crossroads/Land.tsx'), 'utf8');
  const things = [...text.matchAll(/\{ Art: (\w+), x: (\d+), y: (\d+)/g)].map(m => ({ what: m[1], x: +m[2], y: +m[3] }));
  assert.ok(things.length > 15);
  for (const t of things) {
    const clear = Math.min(...ways.flatMap(w => points(w.mid)).map(p => Math.hypot(p.x - t.x, (p.y - t.y) * 1.25)));
    assert.ok(clear > (t.what === 'Pond' ? 50 : 20), `${t.what} at ${t.x}, ${t.y} is ${Math.round(clear)} from a road`);
  }
});

test('crossroads: a walk goes along the road, and stops short of each place', () => {
  for (const turns of [['left', 'on', 'right'], ['right', 'right', 'right'], [null, null, null], ['left'], []]) {
    const { mid, stops } = road.walkFor(turns);
    assert.equal(stops.length, turns.length + 2);
    stops.forEach((s, i) => i && assert.ok(s > stops[i - 1] + 60, 'always onward'));
    stops.slice(1).forEach((s, i) => {
      const [x, y] = road.pointAt(mid, s);
      const place = road.PLACES[i + 1];
      const d = Math.hypot(x - place.x, y - place.y);
      assert.ok(y > place.y && d > 15 && d < 56, `stop ${i + 1} is ${d} away`);
    });
    for (let p = -0.5; p <= 4.6; p += 0.07) {
      const [x, y] = road.pointAt(mid, road.farAt(stops, road.ownPace(p, 0, 1)));
      assert.ok(Number.isFinite(x) && Number.isFinite(y));
    }
  }
});

test('crossroads: everybody sets off in turn and arrives together, each in a place of their own', () => {
  for (let n = 1; n <= 8; n++) {
    const places = road.crowd(n);
    assert.equal(places.length, n);
    places.forEach((a, i) => places.slice(i + 1).forEach(b => assert.ok(Math.hypot(a.x - b.x, (a.y - b.y) * 1.2) > 24, `${n} pals: two in one place`)));
    assert.ok(Math.abs(places.reduce((sum, p) => sum + p.x, 0) / n) < 12, 'around the middle of the road');
    for (let i = 0; i < n; i++) {
      assert.equal(road.ownPace(1, i, n), 1);
      assert.ok(Math.abs(road.ownPace(1.99999, i, n) - 2) < 0.001, 'there when the walk ends');
      if (i) assert.ok(road.ownPace(1.3, i, n) < road.ownPace(1.3, i - 1, n), 'one after another');
    }
  }
});

test('crossroads: the picture never looks past the edge of the land, and keeps the pal in it', () => {
  // (the tallest ones are only ever seen on the way to the last stop)
  for (const [w, h, top, since = 0] of [[320, 150, 20], [320, 190, 20], [320, 320, 20, 3], [390, 216, 47], [390, 444, 47], [390, 557, 47, 3], [430, 245, 59], [430, 615, 59, 3], [820, 340, 24], [820, 578, 24], [820, 778, 24, 3]]) {
    const fit = road.fitOf(w);
    for (const turns of [['left', 'left', 'left'], ['right', 'right', 'right'], ['on', 'left', 'right']]) {
      const { mid, stops } = road.walkFor(turns);
      for (let n = since * 50; n <= 200; n++) {
        const p = n / 50;
        const [px, py] = road.pointAt(mid, road.farAt(stops, p));
        for (const whole of p === 4 ? [0, 0.3, 0.8, 1] : [0]) {
          const all = (w / road.LAND_W) * road.LAND_H;
          const tall = all + (h - all) * (1 - whole);
          const [x, y, z] = road.lookAt(p, whole, w, tall, top, road.LEVEL, fit, px, py);
          assert.ok(x <= 0.01 && y <= 0.01 && x + road.LAND_W * z >= w - 0.01 && y + road.LAND_H * z >= tall - 0.01, `${w}x${h} at ${p.toFixed(2)}: ${[x, y, z]}`);
          // (the last of it is long grass)
          assert.ok(x + px * z > 14 && x + px * z < w - 14 && y + py * z > top + 18 && y + py * z < tall - 15, `${w}x${h} at ${p.toFixed(2)}: the pal is at ${Math.round(x + px * z)}, ${Math.round(y + py * z)}`);
        }
      }
    }
  }
});

test('crossroads: at the door the book at the end of the road is in the picture, clear of the clock, when there is room for it', () => {
  const book = road.PLACES[4];
  for (const s of SCREENS) {
    const column = Math.min(480, s.width - 40);
    const h = rules.doorSky({ ...s, fontScale: 1 }, column, ROADS[0].title, rules.isShort(s.height) ? '' : 'Three crossroads, about two minutes.');
    const home = road.atHome(s.width, h, s.top);
    const { mid, stops } = road.walkFor([]);
    const [px, py] = road.pointAt(mid, road.farAt(stops, 0));
    const [x, y, z] = road.lookAt(0, 0, s.width, h, s.top, road.LEVEL, road.fitOf(s.width), px, py, home);
    assert.ok(x <= 0.01 && y <= 0.01 && x + road.LAND_W * z >= s.width - 0.01 && y + road.LAND_H * z >= h - 0.01, `${s.width}: nothing but land, ${[x, y, z]}`);
    assert.ok(x + px * z > 30 && y + py * z < h - 15, `${s.width}: the pal stands at ${Math.round(y + py * z)} of ${h}`);
    const first = road.PLACES[1];
    assert.ok(x + first.x * z < s.width - 20, `${s.width}: the first signpost is in it`);
    if (s.height > 800 && s.width < 500) assert.ok(y + (book.y - 40) * z > s.top - 6 && x + book.x * z < s.width, `${s.width}: the book is at ${Math.round(y + (book.y - 40) * z)}`);
  }
});

test('crossroads: in the low picture of a room, everybody and the word at their feet are in it', () => {
  // (as wide as the screen; the last ten or so of its height are the grass at its foot)
  for (const [w, h] of [[320, 112], [375, 128], [390, 139], [430, 154], [820, 354]]) {
    const fit = road.fitOf(w, true);
    for (const turns of [['left', 'left', 'left'], ['right', 'right', 'right'], ['on', 'left', 'right']]) {
      const { mid, stops } = road.walkFor(turns);
      for (let p = 1; p <= 4; p++) {
        const [px, py] = road.pointAt(mid, road.farAt(stops, p));
        const end = road.BACK_AT_BOOK;
        const [x, y, z] = road.lookAt(p, 0, w, h, 0, road.LEVEL_LOW, fit, px, py, undefined, end);
        // (the book itself, and not only the stone under it)
        if (p === 4) assert.ok(y + (road.PLACES[4].y - 36) * z > -2, `${w} by ${h}: the book begins at ${Math.round(y + (road.PLACES[4].y - 36) * z)}`);
        const grown = p === 4 ? 1 / end : 1;
        for (const n of [1, 2, 4, 5, 8]) {
          for (const stand of road.crowd(n)) {
            const k = road.near(py) * grown;
            const sx = x + (px + stand.x * k) * z;
            const sy = y + (py + stand.y * k) * z;
            assert.ok(sx > 8 && sx < w - 8, `${n} pals at ${p}, ${w} wide: one stands at ${Math.round(sx)}`);
            assert.ok(sy > h * 0.3 && sy < h - 11, `${n} pals at ${p}, ${w} by ${h}: one stands at ${Math.round(sy)}`);
          }
        }
      }
    }
  }
});

test('crossroads: a road is drawn as far as it has grown', () => {
  const { left, right } = road.ROADS_ON[0].right;
  assert.equal(road.shapeOf(left, right, 0), 'M0 0');
  const half = road.shapeOf(left, right, 0.5);
  const whole = road.shapeOf(left, right, 1);
  assert.ok(half.length < whole.length && whole.endsWith('Z') && !/NaN|e-/.test(whole));
  assert.ok(road.stitches(road.walkFor(['left', 'on', 'right']).mid).every(s => /^M-?[\d.]+ -?[\d.]+L-?[\d.]+ -?[\d.]+$/.test(s)));
});

/* ------------------------------ the pages of a room ------------------------------ */

const PHONES = [
  { width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty' },
  { width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true, questsDone: 1, event: false, data: 'offline' },
];
const people = n => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, pal: ['lamb', 'dove', 'lion', 'ember', 'dragon'][i % 5], tint: i, score: 0, here: i !== 3 }));

/** Draws the stage for one room after another, as a phone would see them, and gives back the words and what was sent. */
async function play(phone, rooms, { me = 'p0', presses = 0 } = {}) {
  const w = makeWorld({ ...phone, tiny: true, storage: {} });
  const sent = [];
  let text = '';
  await atHour(20, async () => {
    const { RoadStage } = w.load(path.join(root, 'src/games/party/ui/RoadStage.tsx'));
    for (const room of rooms) {
      const party = { status: 'in', room, me, isHost: room.host === me, up: 0, act: a => void sent.push(a), open() {}, join() {}, practice() {}, leave() {} };
      text = await w.mount(`${room.stage.at} ${room.round}, ${room.players.length} players`, w.React.createElement(RoadStage, { party }), { presses });
    }
  });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  return { text, sent };
}
const inRoom = (round, stage, n = 4, host = 'p0') => ({ ...roomAt(round, stage), host, players: people(n) });
const LINES = ['A begins.', 'Then 1c.', 'Then 2a.'];

test('crossroads: every page of a room can be drawn, with one person in it and with eight, on two phones', async () => {
  for (const phone of PHONES) {
    for (const n of [1, 2, 5, 8]) {
      await play(phone, [
        inRoom(1, { at: 'ask', ask: askAt(1, LINES.slice(0, 1)), picks: {}, seconds: 25 }, n),
        inRoom(2, { at: 'ask', ask: askAt(2, LINES.slice(0, 2)), picks: { p0: 1 }, seconds: 25 }, n),
        inRoom(1, { ...shownAt(1, LINES.slice(0, 1), 2), picks: Object.fromEntries(people(n).map((p, i) => [p.id, i % 3])) }, n),
        inRoom(3, { ...shownAt(3, LINES, 0), picks: {} }, n),
        inRoom(3, { at: 'end', truth: 'How A really went.', ref: 'Ruth 1:1' }, n),
      ]);
    }
  }
});

test('crossroads: a tap on a sign is one vote, and nothing is said of the others before the vote is over', async () => {
  const asks = { at: 'ask', ask: askAt(2, LINES.slice(0, 2)), picks: { p1: 1, p2: 1 }, seconds: 25 };
  const { text, sent } = await play(PHONES[0], [inRoom(2, asks, 4, 'p1')], { presses: 6 });
  assert.equal(sent.length, 1, JSON.stringify(sent));
  assert.deepEqual({ ...sent[0], option: 0 }, { do: 'pick', id: 'p0', round: 2, option: 0 });
  assert.match(text, /3 of 3 have chosen|Everyone has chosen|3 of 4 have chosen/);
  assert.ok(!/votes?\b/i.test(text.replace('have chosen', '')), text);
});

test('crossroads: the host walks on, and the others see who leads', async () => {
  const shown = { ...shownAt(2, LINES.slice(0, 2), 0), picks: { p0: 0, p1: 0, p2: 1 } };
  const host = await play(PHONES[0], [inRoom(2, shown, 4, 'p0')], { presses: 2 });
  assert.match(host.text, /Then 2a\./);
  assert.ok(host.sent.length && host.sent.every(a => a.do === 'next'), JSON.stringify(host.sent));
  const guest = await play(PHONES[0], [inRoom(2, shown, 4, 'p1')], { presses: 4 });
  assert.match(guest.text, /is leading the way/);
  assert.deepEqual(guest.sent, []);
  const tie = await play(PHONES[0], [inRoom(2, { ...shown, picks: { p0: 0, p1: 1 } }, 4, 'p1')]);
  assert.match(tie.text, /tossed a coin/);
  const nobody = await play(PHONES[1], [inRoom(2, { ...shown, picks: {} }, 4, 'p1')]);
  assert.match(nobody.text, /Nobody chose/);
  const end = await play(PHONES[1], [inRoom(3, { at: 'end', truth: 'How A really went.', ref: 'Ruth 1:1' }, 4, 'p0')], { presses: 3 });
  assert.match(end.text, /How A really went\./);
  assert.deepEqual(new Set(end.sent.map(a => a.do)), new Set(['again', 'game']));
});
