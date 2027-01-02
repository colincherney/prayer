// The party pages' own words and places (src/games/party/ui/words.ts): reading a code out of anything a person might
// type or paste, the invitation, what people are called, and who stands where at the end. Then every page of a room is
// drawn on a small phone and a bigger one, with two people in it and with eight (src/games/party/ui).
const assert = require('node:assert/strict');
const { after, test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');

const W = load('src/games/party/ui/words.ts');
const { TINTS, ROOM_MAX } = load('src/games/party/types.ts');
const { inviteText } = load('src/lib/roomInvite.ts');

const player = (id, tint, score, more) => ({ id, pal: 'lamb', tint, score, here: true, ...more });

test('a code is read out of whatever is typed or pasted', () => {
  const link = 'prayer://games/party?code=KTRW';
  for (const [typed, code] of [
    ['', ''],
    ['k', 'K'],
    ['kt', 'KT'],
    ['ktrw', 'KTRW'],
    ['KTRW', 'KTRW'],
    [' k t r w ', 'KTRW'],
    ['K-T-R-W', 'KTRW'],
    ['k7t2r!w', 'KTRW'],
    // one letter too many
    ['KTRWX', 'KTRW'],
    ['k t r w x', 'KTRW'],
    [link, 'KTRW'],
    [link.toLowerCase(), 'KTRW'],
    ['Room code: KTRW', 'KTRW'],
    ['room code: ktrw', 'KTRW'],
    ['the code is KTRW!', 'KTRW'],
    ['The code is k t r w, come quick', 'KTRW'],
    ['its ktrw', 'KTRW'],
    ['Psst, come play with us! KTRW', 'KTRW'],
    ['KTRW is the one, see you there', 'KTRW'],
    [inviteText('KTRW', 'https://apps.apple.com/app/id6742437524'), 'KTRW'],
    [inviteText('KTRW', 'https://saintcentral.app').toLowerCase(), 'KTRW'],
    // no code has a vowel in it
    ['a', ''],
    ['kat', 'KT'],
    // and a message with no code in it is not read as one
    ['Are you coming to play tonight?', ''],
    ['prayer://games/party?code=', ''],
  ]) assert.equal(W.codeIn(typed), code, JSON.stringify(typed));
});

test('every code the host can be given is read back out of its own invitation', () => {
  const { newCode } = load('src/games/party/messages.ts');
  for (let i = 0; i < 4000; i++) {
    const code = newCode();
    assert.equal(W.wholeCode(code.toLowerCase()), code);
    const message = inviteText(code, 'https://saintcentral.app');
    assert.equal(W.codeIn(message), code);
    // a letter or two was there already when the message was pasted after it
    for (const before of ['', 'K', 'KT', code]) assert.equal(W.typing(before, before + message).code, code, before + message);
    assert.equal(W.codeIn(`hey, get in here: ${code.toLowerCase()} (hurry)`), code);
    assert.equal(W.codeIn([...code].join(' ')), code);
  }
});

test('a letter that no code has is pointed out', () => {
  assert.equal(W.strayLetter('ka'), 'A');
  assert.equal(W.strayLetter('ktr'), null);
  assert.equal(W.strayLetter('Are you coming?'), null);
});

test('only a whole code opens a room', () => {
  assert.equal(W.wholeCode('ktrw'), 'KTRW');
  for (const no of ['', 'ktr', undefined, null, 7, ['ktrw']]) assert.equal(W.wholeCode(no), null, String(no));
});

test('what is typed is one letter after another, and what is pasted counts by itself', () => {
  const after = (before, text, over) => {
    const { code, stray } = W.typing(before, text, over);
    return `${code}${stray ? `, ${stray}?` : ''}`;
  };
  assert.equal(after('', 'k'), 'K');
  assert.equal(after('K', 'Kt'), 'KT');
  assert.equal(after('KT', 'KTa'), 'KT, A?');
  assert.equal(after('KTRW', 'KTR'), 'KTR');
  assert.equal(after('KTRW', 'KTRWb'), 'KTRW');
  assert.equal(after('KT', 'KTMBZX'), 'MBZX');
  assert.equal(after('KTRW', 'KTRWmbzx'), 'MBZX');
  // a message with no code in it changes nothing
  assert.equal(after('KT', 'KTAre you coming to play tonight?'), '');
  // nobody answered to the four that are there: the next letter begins a new code, and a wrong one can still be mended
  assert.equal(after('KTRW', 'KTRWb', true), 'B');
  assert.equal(after('KTRW', 'KTRWa', true), ', A?');
  assert.equal(after('KTRW', 'KTR', true), 'KTR');
});

test('every letter a code can have is read out with a word of its own', () => {
  const { newCode } = load('src/games/party/messages.ts');
  assert.equal(W.spelled('KTRW'), 'K, T, R, W');
  assert.equal(W.readOut('KTRW'), 'king, tent, Ruth, well');
  for (let i = 0; i < 400; i++) assert.match(W.readOut(newCode()), /^[A-Za-z]{4,6}(, [A-Za-z]{4,6}){3}$/);
});

test('people are a colour and a kind of pal', () => {
  assert.equal(W.nameFor(1, 'Lamb'), 'the blue lamb');
  assert.equal(W.nameFor(0, 'Sea dragon'), 'the gold sea dragon');
  assert.equal(W.nameFor(99, 'Dove'), 'the gold dove');
  assert.equal(new Set(TINTS.map((_, i) => W.nameFor(i, 'Lion'))).size, ROOM_MAX);
  assert.equal(W.capital('the blue lamb'), 'The blue lamb');
  assert.equal(W.together([]), '');
  assert.equal(W.together(['you']), 'you');
  assert.equal(W.together(['you', 'the blue lamb']), 'you and the blue lamb');
  assert.equal(W.together(['you', 'the blue lamb', 'the green dove']), 'you, the blue lamb and the green dove');
  assert.deepEqual(W.meFirst([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 'b').map(p => p.id), ['b', 'a', 'c']);
});

test('the line under the fire says what is missing, or which one you are', () => {
  assert.match(W.fireLine(1, 8, 'the gold lamb', true, true), /^Read the letters to a friend/);
  // with the pals there are no letters to read
  assert.match(W.fireLine(1, 8, 'the gold lamb', true, false), /two to start/);
  assert.equal(W.fireLine(3, 8, 'the blue lamb', false, true), 'You are the blue lamb. Tap it to say hi.');
  assert.match(W.fireLine(8, 8, 'the gold lamb', true, true), /All 8 places/);
  // that no more can come is for the host to know. Everybody else would rather know who they are.
  assert.match(W.fireLine(8, 8, 'the rose lamb', false, true), /^You are the rose lamb/);
});

test('whoever comes, goes, comes back or says hello is told of, and what I did myself is not', () => {
  const name = p => `the ${TINTS[p.tint].name} lamb`;
  const [a, b, c] = ['a', 'b', 'c'].map((id, i) => player(id, i, 0));
  const news = (before, now, me = 'a') => W.newsOf(before, now, me, name);
  assert.equal(news([a], [a, b]), 'The blue lamb is here.');
  assert.equal(news([a, b, c], [a, c]), 'The blue lamb went home.');
  assert.equal(news([a, { ...b, here: false }], [a, b]), 'The blue lamb is back.');
  assert.equal(news([a, b], [a, { ...b, hops: 1 }]), 'The blue lamb says hello.');
  assert.equal(news([a, { ...b, hops: 999 }], [a, { ...b, hops: 1 }]), 'The blue lamb says hello.');
  // nothing new, or only that the count began again
  assert.equal(news([a, { ...b, hops: 3 }], [a, { ...b, hops: 3 }]), null);
  assert.equal(news([a, { ...b, hops: 3 }], [a, b]), null);
  assert.equal(news([a, b], [a, { ...b, here: false }]), null);
  assert.equal(news([a, b], [{ ...a, hops: 1 }, b]), null);
});

test('whoever pokes their pal on the last page wants one more', () => {
  assert.equal(W.oneMore([], 3), null);
  assert.equal(W.oneMore(['the blue lamb'], 1), 'The blue lamb wants one more.');
  assert.equal(W.oneMore(['the blue lamb'], 3), 'The blue lamb wants one more.');
  assert.equal(W.oneMore(['the blue lamb', 'the green dove'], 3), 'The blue lamb and the green dove want one more.');
  assert.equal(W.oneMore(['a', 'b', 'c'], 5), '3 of them want one more.');
  assert.equal(W.oneMore(['a', 'b'], 2), 'Everybody wants one more.');
});

test('who had it right is told, and who had it wrong is not', () => {
  assert.equal(W.gotIt(['you', 'the blue lamb'], 4), 'You and the blue lamb got it.');
  assert.equal(W.gotIt(['the blue lamb'], 4), 'The blue lamb got it.');
  assert.equal(W.gotIt(['you', 'a', 'b'], 3), 'Everyone got it.');
  assert.equal(W.gotIt(['you', 'the blue lamb'], 2), 'You and the blue lamb got it.');
  assert.equal(W.gotIt(['you', 'a', 'b', 'c'], 8), 'You and 3 others got it.');
  assert.equal(W.gotIt(['a', 'b', 'c', 'd'], 8), '4 of 8 got it.');
  // three names take two lines, and the answers would jump up as the card turns
  assert.equal(W.gotIt(['you', 'the blue lamb', 'the green dove'], 8), 'You and 2 others got it.');
  assert.equal(W.gotIt(['a', 'b', 'c'], 8), '3 of 8 got it.');
  assert.match(W.gotIt([], 4), /^Nobody/);
});

test('no name is broken in the middle, however long it is', () => {
  const { BUILT_IN } = load('src/games/content/store.ts');
  const labels = [...BUILT_IN.who.flatMap(w => [w.name, ...w.wrong]), ...BUILT_IN.emoji.flatMap(e => [e.title, ...e.wrong]), 'It happened', 'Tall tale'];
  // (the letters' own widths, as the font has them, and never less: measured on the widest of each kind)
  const wide = word => [...word].reduce((n, c) => n + (/[ijlI.,'\u2019-]/.test(c) ? 0.33 : /[mwMW]/.test(c) ? 0.9 : /[A-Z]/.test(c) ? 0.72 : 0.56), 0);
  for (const [size, button] of [[17, 152], [15.5, 118]]) {
    for (const label of new Set(labels)) {
      const own = size - (label.length > 26 ? 2 : label.length > 19 ? 1 : 0);
      const needs = Math.min(button, Math.max(...label.split(' ').map(wide)) * own);
      assert.ok(W.answerWidth(label, own, button) >= needs - 0.5, `${label}: ${W.answerWidth(label, own, button)} for ${needs.toFixed(1)}`);
    }
  }
});

test('leaving says what it does to the others', () => {
  assert.match(W.leaving(true, true).words, /closes for everyone/);
  assert.match(W.leaving(false, true).words, /play on/);
  assert.match(W.leaving(true, false).words, /pals/);
});

const places = list => list.map(p => `${p.player.id}${p.place}`).join(' ');
const room = (...scores) => scores.map((s, i) => player('abcdefgh'[i], i, s));

test('the first three stand on the hay, the best of them in the middle', () => {
  const at = (...scores) => {
    const { hay, beside } = W.podium(room(...scores));
    return `${places(hay)} | ${places(beside)}`;
  };
  assert.equal(at(300, 200, 100), 'b2 a1 c3 | ');
  assert.equal(at(100, 200, 300, 50, 0), 'b2 c1 a3 | d4 e5');
  assert.equal(at(100, 0), 'b2 a1 | ');
  assert.equal(at(100), 'a1 | ');
});

test('a tie shares a place, and nobody who tied is left off the hay', () => {
  const at = (...scores) => {
    const { hay, beside } = W.podium(room(...scores));
    return `${places(hay)} | ${places(beside)}`;
  };
  // two at the top: no second place
  assert.equal(at(200, 200, 100, 0), 'b1 a1 c3 | d4');
  // two in second place stand on either side of the first
  assert.equal(at(300, 100, 100, 50), 'b2 a1 c2 | d4');
  // two in third place are both up there
  assert.equal(at(300, 200, 100, 100, 0), 'd3 b2 a1 c3 | e5');
  // a tie that runs past third place: all of them, or it would not be fair
  assert.equal(at(300, 100, 100, 100, 100), 'd2 b2 a1 c2 e2 | ');
  // and the whole room
  const all = W.podium(room(0, 0, 0, 0, 0, 0, 0, 0));
  assert.equal(all.hay.length, 8);
  assert.ok(all.hay.every(p => p.place === 1));
  // the same on every phone, whatever order the players are in
  assert.deepEqual(W.podium(room(5, 5, 3, 3, 1).reverse()), W.podium(room(5, 5, 3, 3, 1)));
});

test('the last page says who won', () => {
  const say = (me, ...scores) => W.headline(W.placed(room(...scores)), me, p => `the ${TINTS[p.tint].name} lamb`);
  assert.equal(say('a', 300, 200), 'You won');
  assert.equal(say('b', 300, 200), 'The gold lamb won');
  assert.equal(say('b', 300, 300, 100), 'You and the gold lamb won');
  assert.equal(say('c', 300, 300, 100), 'The gold lamb and the blue lamb won');
  assert.equal(say('a', 300, 300), 'Everybody won');
  assert.equal(say('a', 0, 0, 0), 'A perfect tie');
  assert.equal(say('a', 9, 9, 9, 1), 'A tie for first, all 3 of them');
  assert.equal(say('a', 0), 'You won');
});

test('everyone gets a kind line of their own, the same on every phone', () => {
  for (let seed = 0; seed < 300; seed++) {
    for (const scores of [[1], [2, 1], [5, 5], [8, 7, 6, 5, 4, 3, 2, 1], [0, 0, 0, 0, 0, 0, 0, 0], [9, 1, 1, 1, 1, 1, 1, 1], [9, 9, 9, 9, 1, 1, 1, 1]]) {
      const all = W.placed(room(...scores));
      const lines = W.kindLines(all, seed);
      assert.deepEqual(Object.keys(lines).sort(), all.map(p => p.player.id).sort());
      const said = Object.values(lines);
      assert.equal(new Set(said).size, said.length, `${scores}: two people got the same line`);
      for (const line of said) assert.ok(line.length > 10 && line.length <= 25 && /[.]$/.test(line), line);
    }
  }
  const all = W.placed(room(3, 2, 1));
  assert.deepEqual(W.kindLines(all, W.seedOf('KTRW')), W.kindLines(W.placed(room(3, 2, 1).reverse()), W.seedOf('KTRW')));
});

/* ------------------------------ every page of a room, drawn ------------------------------ */

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { makeWorld } = require('./helpers/labsHarness.cjs');

const PAGES = path.join(root, 'src/games/party/ui/PartyPages.tsx');
const PALS = ['lamb', 'dove', 'lion', 'dragon', 'ember', 'donkey', 'rabbit', 'frostLord'];
const people = (n, scores = []) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, pal: PALS[i], tint: i, score: scores[i] ?? 0, here: i !== 5, ...(i > 2 ? { bot: true } : null) }));
const roomOf = (n, more) => ({ v: 1, code: 'KTRW', game: 'potluck', host: 'p0', players: people(n), round: 2, rounds: 8, stage: { at: 'lobby' }, ...more });
const FACT = { show: 'words', text: 'A donkey once talked back to a prophet.', options: ['It happened', 'Tall tale'] };
const EMOJIS = { show: 'emoji', text: '\u{1F64B}\u{200D}\u{2642}\u{FE0F}\u{26F5}\u{1F30A}\u{1F40B}', options: ['Jonah and the great fish', 'Noah and the ark', 'Peter walks on water', 'The great catch of fish on the other side'] };
const WHO = { show: 'clues', text: 'Who am I?', lines: ['I walked with God when hardly anyone did.', 'I followed a very long set of building instructions.'], options: ['Noah', 'Abraham', 'Moses', 'Nebuchadnezzar'] };
const answerOf = ask => ({ ...ask, answer: 0, why: 'It is written down, so we know.', ref: 'Numbers 22:28' });
const asks = [['happened', FACT], ['emoji', EMOJIS], ['whoami', WHO]];

/** Every page there is, by name. `n` people are in the room. */
function pages(n) {
  const all = {
    'the waiting room': roomOf(n),
    'the waiting room, on Hard': roomOf(n, { game: 'whoami', level: 'hard' }),
    'a practice waiting room': roomOf(n, { code: '', game: 'crossroads' }),
    'the scores': roomOf(n, { game: 'happened', players: people(n, [450, 980, 610, 150, 450, 300, 0, 0]), stage: { at: 'end' } }),
    'the scores, all level': roomOf(n, { game: 'emoji', stage: { at: 'end' } }),
  };
  for (const [game, ask] of asks) {
    all[`${game}, asking`] = roomOf(n, { game, stage: { at: 'ask', ask, picks: {}, seconds: 20 } });
    all[`${game}, half of them in`] = roomOf(n, { game, stage: { at: 'ask', ask, picks: { p0: 0, p1: 1 }, seconds: 20 } });
    if (ask.options.length > 2) {
      const many = { ...ask, options: [...ask.options, 'The boy with the loaves and fishes', 'Mary Magdalene'] };
      all[`${game}, three to choose from`] = roomOf(n, { game, level: 'easy', stage: { at: 'ask', ask: { ...ask, options: ask.options.slice(0, 3) }, picks: { p1: 2 }, seconds: 38 } });
      all[`${game}, five to choose from`] = roomOf(n, { game, level: 'hard', stage: { at: 'ask', ask: { ...many, options: many.options.slice(0, 5) }, picks: {}, seconds: 25 } });
      all[`${game}, six to choose from`] = roomOf(n, { game, level: 'hard', stage: { at: 'shown', ask: answerOf(many), picks: { p0: 5, p1: 0 }, gained: { p0: 0, p1: 150 } } });
    }
    all[`${game}, answered`] = roomOf(n, { game, round: 8, players: people(n, [150, 0, 300]), stage: { at: 'shown', ask: answerOf(ask), picks: { p0: 0, p1: 1 }, gained: { p0: 150, p1: 0 } } });
  }
  return all;
}
const partyOf = (room, me, more) => ({ status: 'in', room, me, isHost: me === 'p0', up: 0, open() {}, join() {}, practice() {}, act() {}, leave() {}, ...more });
const PHONES = [
  { name: 'iPhone 14, light', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false },
  { name: 'iPhone SE, dark, reduced motion', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true },
];

for (const phone of PHONES) {
  test(`every page of a room draws on ${phone.name}, for the host and for a guest`, () => {
    const w = makeWorld({ ...phone, questsDone: 1, event: false, data: 'empty' });
    const { PartyPages } = w.load(PAGES);
    for (const n of [1, 2, 3, 5, 8]) {
      for (const [name, room] of Object.entries(pages(n))) {
        for (const me of n > 1 ? ['p0', 'p1'] : ['p0']) w.render(`${name}, ${n} people, seen by ${me}`, w.React.createElement(PartyPages, { party: partyOf(room, me), asked: {}, onExit() {} }));
      }
    }
    for (const status of ['out', 'finding', 'nobody', 'full', 'lost', 'closed', 'shut']) {
      for (const asked of [{}, { game: 'emoji' }, { code: 'KTRW' }, { practice: true }]) w.render(`${status}`, w.React.createElement(PartyPages, { party: partyOf(null, '', { status, isHost: false }), asked, onExit() {} }));
    }
    assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  });
}

/** What a page says once it has settled, and what was done to the room while `presses` things on it were pressed. */
async function see(room, me, { presses = 0, asked = {}, phone = PHONES[0], ...more } = {}) {
  const w = makeWorld({ ...phone, questsDone: 1, event: false, data: 'empty', tiny: true });
  const { PartyPages } = w.load(PAGES);
  const acts = [];
  const note = what => (...args) => void acts.push([what, ...args]);
  const party = partyOf(room, me, { open: note('open'), join: note('join'), practice: note('practice'), act: a => void acts.push(['act', a]), leave: note('leave'), ...more });
  const text = await w.mount('party', w.React.createElement(PartyPages, { party, asked, onExit: note('exit') }), { presses });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  return { text, acts, did: w.mount.did };
}

test('an invitation goes straight to its room, and the pals straight to a game', async () => {
  assert.deepEqual((await see(null, '', { status: 'out', asked: { code: 'KTRW' } })).acts, [['join', 'KTRW']]);
  assert.deepEqual((await see(null, '', { status: 'out', asked: { practice: true, game: 'emoji' } })).acts, [['practice', 'emoji']]);
  assert.deepEqual((await see(null, '', { status: 'out' })).acts, []);
});

// (the harness keeps the little React that it mounts with to itself; a file that is loaded by it is handed the same one)
const HOOKS = path.join(os.tmpdir(), `party-hooks-${process.pid}.js`);
fs.writeFileSync(HOOKS, "exports.hooks = require('react');");
after(() => fs.rmSync(HOOKS, { force: true }));

/** The same page while what it is given changes: one step after another. Gives back what was done to the room. */
async function follow(steps) {
  const w = makeWorld({ ...PHONES[0], questsDone: 1, event: false, data: 'empty', tiny: true });
  const { PartyPages } = w.load(PAGES);
  const { hooks } = w.load(HOOKS);
  const acts = [];
  const note = what => (...args) => void acts.push([what, ...args]);
  const calls = { open: note('open'), join: note('join'), practice: note('practice'), act: note('act'), leave: note('leave') };
  const Steps = () => {
    const [i, next] = hooks.useState(0);
    hooks.useEffect(() => {
      if (i >= steps.length - 1) return;
      const t = setTimeout(() => next(i + 1), steps[i].after ?? 1);
      return () => clearTimeout(t);
    }, [i]);
    const { room = null, me = '', status = room ? 'in' : 'out', isHost = me === 'p0', ...asked } = steps[i];
    return w.React.createElement(PartyPages, { party: partyOf(room, me, { ...calls, status, isHost }), asked, onExit: note('exit') });
  };
  const text = await w.mount('party', w.React.createElement(Steps), { presses: 0 });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  return { text, acts };
}

const NOBODY = { code: 'KTRW', tap: '1', status: 'nobody' };

test('when nobody answers to an invitation, the friend is asked again before anybody reads that nobody is there', async () => {
  // (the letters of an invitation are right: it is the phone that sent it that is asleep)
  const once = await follow([{ code: 'KTRW', tap: '1', status: 'out' }, { ...NOBODY, after: 700 }, { ...NOBODY, status: 'finding' }]);
  assert.deepEqual(once.acts, [['join', 'KTRW'], ['join', 'KTRW']]);
  assert.doesNotMatch(once.text, /Nobody is in the room/);
  assert.match(once.text, /No answer from KTRW yet. Your friend\u2019s phone may be asleep/);
  const often = await follow([NOBODY]);
  assert.deepEqual(often.acts, [['join', 'KTRW'], ['join', 'KTRW']]);
  assert.match(often.text, /Nobody is in the room KTRW just now/);
  assert.match(often.text, /Try again/);
});

test('after a while the page says what it may be, and nothing that it cannot know', () => {
  assert.equal(W.troubleWords('finding', 'KTRW', true), 'No answer from KTRW yet. Your friend\u2019s phone may be asleep.');
  assert.equal(W.troubleWords('finding', null, true), 'Still finding some letters. This can take a few seconds.');
});

test('letters that were typed are looked for once: the server counts those that no room has', async () => {
  const pages = fs.readFileSync(PAGES, 'utf8');
  assert.match(pages, /const askAgain = status === 'nobody' && !!code && !byHand && misses < ASK_AGAIN;/);
});

test('the same invitation works a second time', async () => {
  const again = { ...NOBODY, tap: '2', status: 'finding' };
  const { acts } = await follow([{ code: 'KTRW', tap: '1', status: 'full' }, again]);
  assert.deepEqual(acts, [['join', 'KTRW'], ['join', 'KTRW']]);
});

test('an invitation to the room you are in changes nothing, for the host least of all', async () => {
  for (const me of ['p0', 'p1']) {
    const room = roomOf(3);
    const { acts, text } = await follow([{ room, me }, { room, me, code: 'KTRW', tap: '1' }]);
    assert.deepEqual(acts, [], me);
    assert.doesNotMatch(text, /Leave|Put the fire out/);
  }
});

test('an invitation to another room is followed, and its code is the one that is shown from then on', async () => {
  const { acts, text } = await follow([
    { code: 'KTRW', tap: '1', status: 'full' },
    { code: 'MBZX', tap: '2', status: 'full' },
    { code: 'MBZX', tap: '2', status: 'finding' },
  ]);
  assert.deepEqual(acts, [['join', 'KTRW'], ['join', 'MBZX']]);
  assert.match(text, /Looking for the room MBZX/);
});

test('a host with friends in the room is asked before an invitation takes them out of it', async () => {
  const friends = roomOf(3);
  const asked = await follow([{ room: friends, me: 'p0' }, { room: friends, me: 'p0', code: 'MBZX', tap: '1' }]);
  assert.deepEqual(asked.acts, []);
  assert.match(asked.text, /Put the fire out\?/);
  // nobody is there but the host: nothing to ask about
  const alone = roomOf(1);
  assert.deepEqual((await follow([{ room: alone, me: 'p0' }, { room: alone, me: 'p0', code: 'MBZX', tap: '1' }])).acts, [['join', 'MBZX']]);
});

test('what went wrong is said as it is', async () => {
  // never in: the connection is not there, and there is something to play without one
  for (const host of [true, false]) {
    const { text } = await follow([{ code: host ? undefined : 'KTRW', isHost: host, status: 'finding' }, { code: host ? undefined : 'KTRW', isHost: host, status: 'lost' }]);
    assert.match(text, /No connection/);
    assert.match(text, /Is your internet on\?/);
    assert.match(text, /Play with the pals/);
  }
  // been in: the host has gone, or my own room is cut off. Both may come back by themselves.
  const guest = await follow([{ room: roomOf(3), me: 'p1', code: 'KTRW' }, { code: 'KTRW', status: 'lost' }]);
  assert.match(guest.text, /We have lost the host/);
  assert.match(guest.text, /Look for it again/);
  const host = await follow([{ room: roomOf(3), me: 'p0' }, { isHost: true, status: 'lost' }]);
  assert.match(host.text, /Your internet wandered off/);
});

/** The join page by itself, with `text` typed into its field. Gives back what it asked for, and what it says. */
async function typeIn(props, text) {
  const w = makeWorld({ ...PHONES[0], questsDone: 1, event: false, data: 'empty', tiny: true });
  const { JoinPage } = w.load(path.join(root, 'src/games/party/ui/JoinPage.tsx'));
  const { hooks } = w.load(HOOKS);
  const acts = [];
  // (the letters are put in by the page's own field, which the harness hands over)
  const Typed = () => {
    const [n, set] = hooks.useState(0);
    hooks.useEffect(() => {
      const t = setTimeout(() => set(1), 1);
      return () => clearTimeout(t);
    }, []);
    return w.React.createElement(JoinPage, { looking: false, nobody: null, onCode: c => acts.push(['code', c]), onStop: () => acts.push(['stop']), onBack() {}, ...(n ? props.then : props) });
  };
  const said = await w.mount('join', w.React.createElement(Typed), { presses: text ? 1 : 0 });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  return { acts, text: said, did: w.mount.did };
}

test('the join page says what it is for, and that it is looking', async () => {
  assert.match((await typeIn({})).text, /Type the four letters, or paste the whole message\./);
  assert.match((await typeIn({ looking: true, then: { looking: true } })).text, /Looking for your friend/);
});

test('a code that was typed is looked for where it was typed, and the letters are not taken away', async () => {
  // the page that says so is the one the letters are on, and not the one an invitation gets
  const seen = await follow([{ join: true }, { join: true, status: 'out' }]);
  assert.match(seen.text, /Join a room/);
  assert.doesNotMatch(seen.text, /Nobody home/);
});

test('only the host can start and pick, and everyone can see what is picked', async () => {
  const host = await see(roomOf(3), 'p0');
  assert.match(host.text, /Start Potluck/);
  const guest = await see(roomOf(3), 'p1');
  assert.match(guest.text, /Waiting for the host to start/);
  assert.match(guest.text, /Potluck/);
  assert.doesNotMatch(guest.text, /Start Potluck|Add a pal/);
  assert.match(guest.text, /Send the invite/);
  const pressed = await see(roomOf(3), 'p1', { presses: 12 });
  assert.deepEqual([...new Set(pressed.acts.filter(a => a[0] === 'act').map(a => a[1].do))], ['hop'], 'a guest can poke their own pal, and has nothing to press that changes the room');
});

test('the code hangs over the fire with the words it is read out with', async () => {
  const { text } = await see(roomOf(2), 'p1');
  for (const word of ['king', 'tent', 'Ruth', 'well']) assert.match(text, new RegExp(word));
});

test('the host picks how hard it is, for the whole room, and everybody sees it', async () => {
  const at = (game, level) => roomOf(3, { game, ...(level ? { level } : null) });
  const phone = { ...PHONES[0], name: 'iPhone 17 Pro Max', width: 440, height: 956, top: 62 };
  const host = await see(at('happened'), 'p0', { phone });
  assert.match(host.text, /Easy/);
  assert.match(host.text, /Is it in the Bible, or is it a tall tale\?/);
  assert.match((await see(at('happened', 'hard'), 'p0', { phone })).text, /The sly ones/);
  // on a lower phone the choices come first: what a level means is told once it is picked
  const low = await see(at('happened'), 'p0');
  assert.match(low.text, /EasyMediumHard/);
  assert.doesNotMatch(low.text, /Is it in the Bible/);
  // nothing to be good at, nothing to pick
  assert.doesNotMatch((await see(at('potluck'), 'p0')).text, /Medium/);
  // a guest has nothing to pick, and reads what was picked when it is not the game as it always is
  const guest = (await see(at('emoji', 'hard'), 'p1')).text;
  assert.match(guest, /Hard\. Six titles/);
  assert.doesNotMatch((await see(at('emoji'), 'p1')).text, /Easy|Medium|Hard/);
  const { acts } = await see(at('happened'), 'p0', { presses: 40 });
  assert.ok(acts.some(a => a[0] === 'act' && a[1].do === 'level' && a[1].level === 'hard'), JSON.stringify(acts));
});

test('each line about a level is short, and true of the rules', () => {
  const { EASY_TIME } = load('src/games/party/engine.ts');
  for (const [game, says] of Object.entries(W.ROOM_LEVELS)) for (const line of Object.values(says)) assert.ok(line.length <= 48 && /[.?]$/.test(line), `${game}: ${line}`);
  assert.ok(EASY_TIME > 1, 'more time');
  const { dealFrom } = load('src/games/party/decks.ts');
  const { BUILT_IN } = load('src/games/content/store.ts');
  const choices = (game, level) => dealFrom(BUILT_IN, game, 4, [], level).asks[0].options.length;
  assert.match(W.ROOM_LEVELS.emoji.easy, /three titles/);
  assert.equal(choices('emoji', 'easy'), 3);
  assert.match(W.ROOM_LEVELS.emoji.hard, /Six titles/);
  assert.equal(choices('emoji', 'hard'), 6);
  assert.match(W.ROOM_LEVELS.whoami.hard, /Five names/);
  assert.equal(choices('whoami', 'hard'), 5);
});

test('on the last page the host reads who would like one more', async () => {
  const end = hops => roomOf(3, { game: 'happened', stage: { at: 'end' }, players: people(3, [300, 200, 100]).map(p => ({ ...p, hops: hops[p.id] })) });
  assert.doesNotMatch((await see(end({}), 'p0')).text, /one more/i);
  // (here a pal is its colour only)
  assert.match((await see(end({ p1: 1 }), 'p0')).text, /The blue wants one more\./);
  assert.match((await see(end({ p1: 1, p2: 3 }), 'p0')).text, /Everybody wants one more\./);
  // (the first thing to press is the arrow: there is more on the page than is in sight)
  const { acts, text } = await see(end({}), 'p1', { presses: 2 });
  assert.deepEqual(acts, [['act', { do: 'hop', id: 'p1' }]]);
  assert.match(text, /The host can see you hopping/);
});

test('while people choose, nothing on the page says who chose what, or what is right', async () => {
  const { text } = await see(roomOf(4, { game: 'happened', stage: { at: 'ask', ask: FACT, picks: { p0: 0, p2: 1 }, seconds: 20 } }), 'p1');
  assert.match(text, /2 of 4 have answered/);
  assert.doesNotMatch(text, /got it|Numbers/);
});

test('with the answer out, those who had it right are told, and nobody else is named', async () => {
  const room = roomOf(4, { game: 'happened', players: people(4, [150, 0, 0, 0]), stage: { at: 'shown', ask: answerOf(FACT), picks: { p0: 0, p1: 1 }, gained: { p0: 150, p1: 0, p2: 0 } } });
  assert.match((await see(room, 'p0')).text, /You got it\./);
  const other = (await see(room, 'p1')).text;
  assert.match(other, /got it\./);
  assert.doesNotMatch(other, /did not|missed|too late|No answer/i);
});

test('an answer that was tapped, and then turns out right or wrong, is the same button all along', async () => {
  const w = makeWorld({ ...PHONES[0], questsDone: 1, event: false, data: 'empty', tiny: true });
  const { PartyPages } = w.load(PAGES);
  const asking = roomOf(3, { game: 'happened', stage: { at: 'ask', ask: FACT, picks: {}, seconds: 20 } });
  const gone = {};
  function Playing() {
    const [room, setRoom] = w.hooks.useState(asking);
    const act = a => {
      if (a.do !== 'pick') return;
      setRoom(roomOf(3, { game: 'happened', stage: { at: 'ask', ask: FACT, picks: { p1: 1 }, seconds: 20 } }));
      setTimeout(() => setRoom(roomOf(3, { game: 'happened', stage: { at: 'shown', ask: answerOf(FACT), picks: { p1: 1 }, gained: { p1: 0 } } })), 50);
    };
    const at = `${room.stage.at} ${Object.keys(room.stage.picks).length}`;
    w.hooks.useEffect(() => void (gone[at] = w.gone.PressScale), [at]);
    return w.React.createElement(PartyPages, { party: { ...partyOf(room, 'p1'), act }, asked: {}, onExit() {} });
  }
  await w.mount('a round', w.React.createElement(Playing), { presses: 8 });
  assert.deepEqual(w.problems, []);
  assert.deepEqual(gone, { 'ask 0': 0, 'ask 1': 0, 'shown 1': 0 });
});

test('the line under the answers is one line, whoever had it right: a second one would move the answers', () => {
  const page = fs.readFileSync(path.join(root, 'src/games/party/ui/QuestionStage.tsx'), 'utf8');
  const line = page.split('\n').find(l => l.includes('styles.news') && l.includes('{news}'));
  assert.match(line, /numberOfLines=\{1\} adjustsFontSizeToFit/);
});

test('a tap on an answer is sent once, with the round it was for', async () => {
  const room = roomOf(3, { game: 'happened', stage: { at: 'ask', ask: FACT, picks: {}, seconds: 20 } });
  const { acts } = await see(room, 'p1', { presses: 6 });
  const picks = acts.filter(a => a[0] === 'act' && a[1].do === 'pick');
  assert.equal(picks.length, 1);
  assert.equal(picks[0][1].round, 2);
  assert.equal(picks[0][1].id, 'p1');
});

test('leaving asks first in the middle of a game, and not before or after one', async () => {
  const playing = await see(roomOf(3, { game: 'happened', stage: { at: 'ask', ask: FACT, picks: { p1: 0 }, seconds: 20 } }), 'p1', { presses: 1 });
  assert.deepEqual(playing.did, ['press "Leave"']);
  assert.deepEqual(playing.acts, []);
  assert.match(playing.text, /Leave the game\?/);
  for (const at of ['lobby', 'end']) {
    const { acts, did } = await see(roomOf(3, { game: 'happened', stage: { at } }), 'p1', { presses: 30 });
    assert.ok(did.some(d => /Leave/.test(d)), did.join());
    assert.ok(acts.some(a => a[0] === 'leave'), at);
  }
  // The host's phone runs the room: once a friend has come, it asks there as well. With nobody but pals it does not.
  const asks = async room => {
    const { did } = await see(room, 'p0', { presses: 40 });
    assert.ok(did.includes('press "Leave the room"'), did.join());
    return did.includes('press "Stay"');
  };
  assert.equal(await asks(roomOf(1)), false);
  assert.equal(await asks(roomOf(3)), true);
});

test('Who Am I? has both of its choices in the waiting room: open on a phone with room, behind one button on a small one', async () => {
  const room = roomOf(3, { game: 'whoami' });
  assert.match((await see(room, 'p0')).text, /EasyMediumHard.*Everybody.*Only the Bible/);
  const small = { ...PHONES[0], name: 'iPhone SE', width: 375, height: 667, top: 20, bottom: 0 };
  const shut = (await see(room, 'p0', { phone: small })).text;
  assert.match(shut, /Medium, everybody/);
  assert.doesNotMatch(shut, /EasyMediumHard/);
  // pressed, it opens both rows in place of the games and what stands over them
  const open = await see(room, 'p0', { phone: small, presses: 30 });
  assert.ok(open.acts.some(a => a[1]?.do === 'level'), 'a level can be picked there');
  assert.match(open.text, /Medium, only the Bible/, 'and who may come, and then it is shut again');
});

test('while the host is away every page says who it waits for, and nobody is called slow for it', async () => {
  const quiet = more => roomOf(3, { gone: 'quiet', ...more });
  assert.match((await see(quiet({}), 'p1')).text, /cannot hear the host/);
  for (const [game, ask] of asks) assert.match((await see(quiet({ game, stage: { at: 'ask', ask, picks: {}, seconds: 20 } }), 'p1')).text, /Waiting for the host/, game);
});

test('somebody who is away is not said to have answered, and my own pal is always there', () => {
  const w = makeWorld({ ...PHONES[0], questsDone: 1, event: false, data: 'empty' });
  const { seatWords } = w.load(path.join(root, 'src/games/party/ui/Bench.tsx'));
  const [me, other] = people(2).map(p => ({ ...p, here: false }));
  const asking = { waiting: true, out: false, won: 0 };
  assert.match(seatWords(other, 'p0', asking), /, away$/);
  assert.doesNotMatch(seatWords(me, 'p0', asking), /away|answered/);
  assert.match(seatWords({ ...other, here: true }, 'p0', { ...asking, waiting: false }), /, has answered$/);
  // the page itself: only who is in the host's list of answers, or has tapped here, is not waited for any more
  const stage = fs.readFileSync(path.join(root, 'src/games/party/ui/QuestionStage.tsx'), 'utf8');
  assert.match(stage, /answered=\{out \? null : new Set\(room\.players\.map\(p => p\.id\)\.filter\(answered\)\)\}/);
});
