// Bad luck: the games on a phone where everything that can go wrong does. It is put away in the middle of a word and
// taken out the next morning, its clock is moved, the app is closed while the tiles turn, two fingers land at once,
// there is no room left on it, and what it kept is broken. The screens are the real ones, on the small React of the
// other tests (helpers/labsHarness.cjs).
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');
const { makeWorld, root } = require('./helpers/labsHarness.cjs');

const { FACTS } = load('src/games/packs/fact.ts');
const H = load('src/games/happened/rules.ts');
const { stream } = load('src/games/day.ts');

const RealDate = Date;
/**
 * Opens a game and does the steps, one after another. Each is followed by all that it set off (what is loaded, the
 * timers), as when somebody taps and then looks. What is done within one step is done at the very same moment.
 *   at: the phone's clock. storage: what it keeps, which is changed as it would be.
 * A step gets the phone:
 *   press(name, n)   the button of that name (the n-th, from 0)
 *   says()           all the words on the page
 *   clock(time)      the clock is moved, and nothing else happens
 *   asleep(time)     put away, and taken out again at that time
 *   full(yes)        there is no room left on it: nothing can be written down
 *   kept(key)        what it has written down
 */
async function open(screen, { at = '2027-01-02T10:00', storage = {}, ...env }, steps = []) {
  const phone = { now: new RealDate(at).getTime(), full: false };
  class PhoneDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(phone.now);
    }
    static now() {
      return phone.now;
    }
  }
  const all = { width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty', tiny: true, storage, ...env };
  globalThis.Date = PhoneDate;
  try {
    const w = makeWorld(all);
    const { get } = w.load(path.join(root, 'tests/fixtures/handles.ts'));
    const R = get('react');
    const native = get('react-native');
    const listening = new Set();
    native.AppState = { currentState: 'active', addEventListener: (_type, f) => (listening.add(f), { remove: () => void listening.delete(f) }) };
    const store = get('@react-native-async-storage/async-storage').default;
    const write = store.setItem;
    store.setItem = (k, v) => (phone.full ? Promise.reject(new Error('database or disk is full')) : write(k, v));
    // the words on the page, as they are drawn
    let words = [];
    const listen = Text => props => {
      for (const c of [props.children].flat(9)) if (typeof c === 'string' || typeof c === 'number') words.push(String(c));
      return Text(props);
    };
    native.Text = listen(native.Text);
    const moving = get('react-native-reanimated').default;
    moving.Text = listen(moving.Text);

    let buttons = [];
    let done = 0;
    const tell = state => [...listening].forEach(f => f(state));
    const p = {
      names: () => buttons.map(b => b.label),
      press: (name, n = 0) => {
        // (a key that has been marked is called "t, not in the word")
        const hit = buttons.filter(b => (name instanceof RegExp ? name.test(b.label) : b.label === name || (name.length === 1 && b.label.startsWith(`${name}, `))))[n];
        assert.ok(hit, `there is a button "${name}" among: ${buttons.map(b => b.label).join(', ').slice(0, 400)}`);
        return hit.press();
      },
      says: () => words.join(' | '),
      clock: time => void (phone.now = new RealDate(time).getTime()),
      asleep: time => {
        tell('background');
        p.clock(time);
        tell('active');
      },
      full: yes => void (phone.full = yes),
      kept: key => (storage[key] ? JSON.parse(storage[key]) : null),
    };
    const Screen = w.load(path.join(root, `src/app/games/${screen}.tsx`)).default;
    // The steps take the place of the finger that would press whatever there is.
    const Hand = () => {
      words = [];
      R.useEffect(() => {
        buttons = all.touch.presses;
        all.touch.inputs = [];
        all.touch.presses = [{ label: `step ${done + 1}`, press: () => steps[done++]?.(p) }];
      });
      return w.React.createElement(Screen);
    };
    const text = await w.mount(screen, w.React.createElement(Hand), { presses: steps.length });
    assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
    assert.equal(done, steps.length, 'every step was done');
    return text;
  } finally {
    globalThis.Date = RealDate;
  }
}
/* ------------------------------ Manna ------------------------------ */

const KEPT = { today: 'saint.games.manna.today', basket: 'saint.games.manna', played: 'saint.games.played' };
/** One letter after another, as a finger types them, and Enter if the word is sent. */
const type = (word, send = true) => [...[...word].map(l => p => p.press(l)), ...(send ? [p => p.press('Enter')] : [])];
const gotIt = p => p.press('Got it');
/** The tiles have turned. The last row is looked at for a moment (AFTER in manna.tsx), and only then does the verse come. */
const looked = () => {};

test('Manna overnight: put away in the middle of a word at ten to midnight and taken out in the morning', async () => {
  const storage = {};
  const seen = {};
  await open('manna', { at: '2027-01-02T23:50', storage }, [
    gotIt,
    ...type('stone'),
    ...type('cl', false),
    p => (seen.before = p.kept(KEPT.today)),
    p => p.asleep('2027-01-03T07:10'),
    p => {
      seen.morning = p.says();
      seen.buttons = p.names();
      p.press('t'); // a letter typed under the card changes nothing
    },
    p => (seen.under = p.kept(KEPT.today)),
    p => p.press('Finish this one first'),
    ...type('oud'),
    looked,
    p => {
      seen.after = p.says();
      seen.end = p.names();
    },
    p => p.press('Today’s word'),
    p => (seen.next = p.says()),
  ]);
  assert.equal(seen.before.day, '2027-01-02');
  assert.deepEqual(seen.before.rows, ['stone']);
  assert.equal(seen.before.typing, 'cl');
  assert.match(seen.morning, /Manna 2 /, 'it is still the word that was begun');
  assert.ok(seen.buttons.includes('Today’s word') && seen.buttons.includes('Finish this one first'), `both are offered: ${seen.buttons}`);
  assert.deepEqual(seen.under, seen.before, 'nothing was typed under the card');
  assert.deepEqual(storage[KEPT.today] && JSON.parse(storage[KEPT.today]).rows.slice(0, 2), ['stone', 'cloud']);
  assert.equal(JSON.parse(storage[KEPT.played]).manna, '2027-01-02', 'yesterday’s word counts for yesterday');
  assert.equal(JSON.parse(storage[KEPT.basket]).gathered, 1);
  assert.match(seen.after, /Isaiah 44:22/, 'the verse has come');
  assert.match(seen.after, /Fresh manna is on the ground/);
  assert.doesNotMatch(seen.after, /tomorrow morning/, 'tomorrow is already here');
  assert.ok(seen.end.includes('Today’s word'), `the new word is one tap away: ${seen.end}`);
  assert.match(seen.next, /Manna 3 /);
});

test('Manna overnight: the new word is taken instead, and midnight passes while the page is open', async () => {
  const storage = {};
  const seen = {};
  await open('manna', { at: '2027-01-02T23:59:30', storage }, [
    gotIt,
    ...type('stone'),
    p => p.clock('2027-01-03T00:00:01'), // the page's own timer for midnight goes off after this step
    p => (seen.midnight = p.names()),
    p => p.press('Today’s word'),
    p => (seen.next = p.says()),
    ...type('stone'),
    p => (seen.kept = p.kept(KEPT.today)),
  ]);
  assert.ok(seen.midnight.includes('Finish this one first'), `the new day is offered at midnight: ${seen.midnight}`);
  assert.match(seen.next, /Manna 3 /);
  assert.equal(seen.kept.day, '2027-01-03');
  assert.deepEqual(seen.kept.rows, ['stone']);
  assert.equal(storage[KEPT.played], undefined, 'a word left unfinished is not ticked');
});

test('Manna: nothing begun at midnight, so the new word simply takes its place', async () => {
  const seen = {};
  await open('manna', { at: '2027-01-02T23:59:30', storage: {} }, [gotIt, p => p.asleep('2027-01-03T06:00'), p => ((seen.says = p.says()), (seen.names = p.names()))]);
  assert.match(seen.says, /Manna 3 /);
  assert.ok(!seen.names.includes('Finish this one first'));
  assert.ok(seen.names.includes('Enter'), `and there is a board to play on: ${seen.names}`);
});

test('Manna: letters that land before the page has been drawn again are all there, and so is an Enter', async () => {
  const seen = {};
  const at = word => p => [...word].forEach(l => p.press(l));
  await open('manna', {}, [
    gotIt,
    at('sto'),
    p => (seen.three = p.kept(KEPT.today).typing),
    p => {
      p.press('Delete');
      at('one')(p);
      p.press('Enter');
      p.press('Enter'); // (and a second finger on it sends nothing more)
    },
    p => (seen.sent = p.kept(KEPT.today)),
  ]);
  assert.equal(seen.three, 'sto');
  assert.deepEqual([seen.sent.rows, seen.sent.typing], [['stone'], '']);
});

test('the Games page, left open overnight with all three done, has new ones in the morning', async () => {
  const day = '2027-01-02';
  const storage = { [KEPT.played]: JSON.stringify({ manna: day, crossword: day, whoami: day }) };
  const seen = {};
  await open('index', { at: `${day}T21:30`, storage }, [p => (seen.evening = p.says()), p => p.asleep('2027-01-03T07:10'), p => (seen.morning = p.says())]);
  assert.match(seen.evening, /That\u2019s today\u2019s three/);
  assert.doesNotMatch(seen.morning, /That\u2019s today\u2019s three/, seen.morning);
});

test('Manna: closed while the last tiles turn, and Enter under two fingers', async () => {
  const storage = {};
  // the app is closed in the same moment as the last Enter: no timer of the page ever runs
  await open('manna', { at: '2027-01-02T10:00', storage }, [gotIt, ...type('cloud', false), p => (p.press('Enter'), p.press('Enter'), p.press('Enter'))]);
  assert.deepEqual(JSON.parse(storage[KEPT.today]).rows, ['cloud'], 'one row, however many fingers');
  assert.equal(JSON.parse(storage[KEPT.basket]).gathered, 1);
  assert.equal(JSON.parse(storage[KEPT.played]).manna, '2027-01-02');
  const seen = {};
  await open('manna', { at: '2027-01-02T10:05', storage }, [p => ((seen.says = p.says()), (seen.names = p.names()))]);
  assert.match(seen.says, /Isaiah 44:22/, 'opened again, the verse is there');
  assert.ok(seen.names.includes('Share'));
  assert.equal(JSON.parse(storage[KEPT.basket]).gathered, 1, 'and it is not counted twice');
});

test('Manna: the clock is set back after the word was found', async () => {
  const storage = {};
  const seen = {};
  await open('manna', { at: '2027-01-03T10:00', storage }, [
    gotIt,
    ...type('stone'),
    p => p.asleep('2027-01-02T10:00'),
    p => ((seen.says = p.says()), (seen.names = p.names())),
  ]);
  assert.match(seen.says, /Manna 3 /, 'the word begun stays');
  assert.ok(seen.names.includes('Finish this one first'), `${seen.names}`);
});

test('Manna: no room left on the phone', async () => {
  const storage = {};
  const seen = {};
  await open('manna', { at: '2027-01-02T10:00', storage }, [p => p.full(true), gotIt, ...type('stone'), ...type('cloud'), looked, p => (seen.says = p.says())]);
  assert.match(seen.says, /Isaiah 44:22/, 'the word can still be played to the end');
  assert.equal(storage[KEPT.today], undefined);
});

test('Manna: what the phone kept is broken or from another build', async () => {
  const item = { word: 'cloud', ref: 'Isaiah 44:22', text: 'as a cloud', hint: 'h' };
  const broken = [
    '{', 'null', '[]', '"cloud"', '12', '', '{"day":"2027-01-02"}',
    JSON.stringify({ day: '2027-13-45', item, rows: ['stone'] }),
    JSON.stringify({ day: '2027-01-02', item: { ...item, word: 'CLOUDS' }, rows: ['stone'] }),
    JSON.stringify({ day: '2027-01-02', item, rows: ['stone', 7, null, 'x', 'STONE', 'stone', 'stone', 'stone', 'stone', 'stone', 'stone', 'stone'], typing: 'zzzzzzzzzz', level: 'godlike', nudged: 'yes' }),
    JSON.stringify({ day: '2027-01-02', item, rows: { length: 3 }, typing: 5 }),
    JSON.stringify({ day: '2027-01-02', item, rows: ['cloud', 'stone'], typing: 'ab' }),
  ];
  for (const raw of broken) {
    const storage = { [KEPT.today]: raw, 'saint.games.manna.more': raw, [KEPT.basket]: raw, [KEPT.played]: raw, 'saint.games.content.today': raw };
    const seen = {};
    await open('manna', { at: '2027-01-02T10:00', storage }, [p => ((seen.says = p.says()), (seen.names = p.names()))]);
    assert.match(seen.says, /Manna 2 /, `a page for ${raw}`);
    assert.ok(seen.names.includes('Enter') || seen.names.includes('Share'), `something to do for ${raw}: ${seen.names}`);
  }
});
/* ------------------------------ Did That Happen? ------------------------------ */

test('a long run at Hard is still there after another level has been tapped', async () => {
  const KEY = 'saint.games.happened';
  let run = H.startRound(H.readKept(null), FACTS, stream(6), 'hard');
  for (let i = 0; i < 13; i++) run = H.topUp(H.answer(run, run.round.cards[i].yes), FACTS, stream(i));
  const storage = { [KEY]: JSON.stringify(run), [`${KEY}.level`]: '"hard"' };
  const seen = {};
  await open('happened', { storage }, [p => p.press(/^How hard: Hard/), p => p.press(/^Medium/), p => (seen.menu = p.says()), p => p.press('Back to the cards')]);
  const kept = H.readKept(JSON.parse(storage[KEY]));
  assert.equal(kept.round.said.length, 13);
  assert.equal(H.levelOf(kept.round), 'hard');
  assert.equal(JSON.parse(storage[`${KEY}.level`]), 'medium', 'the next round is played at the level that was picked');
  assert.match(seen.menu, /For your next round\./);
});

module.exports = { open };
