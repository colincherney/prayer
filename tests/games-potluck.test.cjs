// Potluck (src/games/potluck): putting a card into a line, laying the table, and the three stages of a round drawn on
// two phones from every kind of room there can be.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { makeWorld, atHour } = require('./helpers/labsHarness.cjs');

const { fill, wordsOf, aloud, longest, tidyCard } = load('src/games/potluck/fill.ts');
const { layTable, cutCloth, aroundMe } = load('src/games/potluck/cloth.ts');
const words = load('src/games/potluck/words.ts');
const { EXAMPLES } = load('src/games/potluck/examples.ts');
const { POTLINES, POTCARDS } = load('src/games/packs/potluck.ts');

/* ------------------------------ a card in a line ------------------------------ */

const NOAH = 'The one thing Noah forgot to pack was ____.';

test('a card goes into the gap, and the sentence ends once', () => {
  assert.equal(fill(NOAH, 'the quiet kind of trumpet'), 'The one thing Noah forgot to pack was the quiet kind of trumpet.');
  assert.equal(fill(NOAH, 'a second goat.'), 'The one thing Noah forgot to pack was a second goat.');
  assert.equal(fill(NOAH, '  a second   goat , '), 'The one thing Noah forgot to pack was a second goat.');
  assert.equal(fill('Noah forgot ____ .', 'a goat'), 'Noah forgot a goat.');
  assert.equal(fill('Noah forgot____and left.', 'a goat'), 'Noah forgot a goat and left.');
});

test('a card that starts a sentence gets its capital, and one in the middle does not', () => {
  assert.equal(fill('____ has started to smell.', 'forty days of snacks'), 'Forty days of snacks has started to smell.');
  assert.equal(fill('Day three. ____ has started to smell.', 'forty days of snacks'), 'Day three. Forty days of snacks has started to smell.');
  assert.equal(fill('\u201C____,\u201D said the donkey.', 'not again'), '\u201CNot again,\u201D said the donkey.');
  assert.equal(fill('The donkey said, \u201C____.\u201D', 'not again'), 'The donkey said, \u201CNot again.\u201D');
  assert.equal(fill('They called him the \u201C____\u201D of Galilee.', 'quiet one'), 'They called him the \u201Cquiet one\u201D of Galilee.');
  assert.equal(fill('There was one rule: ____.', 'no running'), 'There was one rule: no running.');
  assert.equal(fill('And then\u2026 ____.', 'a goat'), 'And then\u2026 a goat.');
  assert.equal(fill('We walked to St. ____.', 'elsewhere'), 'We walked to St. elsewhere.');
  assert.equal(fill('____ was late.', '\u201Cquick\u201D Bartholomew'), '\u201CQuick\u201D Bartholomew was late.');
  assert.equal(fill('____ was late.', '40 camels'), '40 camels was late.');
});

test('a name keeps its capital wherever it stands', () => {
  assert.equal(fill(NOAH, 'Goliath\u2019s lunch box'), 'The one thing Noah forgot to pack was Goliath\u2019s lunch box.');
  assert.equal(fill('____ was late.', 'Goliath\u2019s lunch box'), 'Goliath\u2019s lunch box was late.');
  // but a card that was sent in with a capital on a little word is put right
  assert.equal(fill(NOAH, 'The second goat'), 'The one thing Noah forgot to pack was the second goat.');
});

test('a card with a mark of its own gets on with the mark of the line', () => {
  assert.equal(fill(NOAH, 'is that a fish?'), 'The one thing Noah forgot to pack was is that a fish?');
  assert.equal(fill(NOAH, 'more snacks!'), 'The one thing Noah forgot to pack was more snacks!');
  assert.equal(fill(NOAH, 'well\u2026'), 'The one thing Noah forgot to pack was well\u2026');
  assert.equal(fill('Who ate ____?', 'the snacks!'), 'Who ate the snacks?');
  assert.equal(fill('Who ate ____?', 'the snacks?'), 'Who ate the snacks?');
  assert.equal(fill('What a day for ____!', 'snacks.'), 'What a day for snacks!');
  assert.equal(fill('When ____, the donkey spoke.', 'the snacks ran out.'), 'When the snacks ran out, the donkey spoke.');
  assert.equal(fill('When ____, the donkey spoke.', 'is that a fish?'), 'When is that a fish? the donkey spoke.');
  assert.equal(fill('The donkey said, \u201C____.\u201D', 'is that a fish?'), 'The donkey said, \u201CIs that a fish?\u201D');
  assert.equal(fill('Nobody told Moses about ____.', '\u201Care we there yet?\u201D'), 'Nobody told Moses about \u201Care we there yet?\u201D');
});

test('a line that lost its blank, or has two, still makes a sentence', () => {
  assert.equal(fill('Why did Jonah run?', 'forty days of snacks'), 'Why did Jonah run? Forty days of snacks.');
  assert.equal(fill('Noah forgot to pack', 'the second goat'), 'Noah forgot to pack the second goat.');
  assert.equal(fill('____ and ____ walk into a tent.', 'two goats'), 'Two goats and two goats walk into a tent.');
});

test('the words that are drawn say the same as the sentence, and nothing in them can be empty', () => {
  const plain = w => w.map(word => word.map(b => (b.from === 'gap' ? '____' : b.text)).join('')).join(' ');
  for (const [line, card] of [[NOAH, 'the quiet kind of trumpet'], ['\u201C____,\u201D said the donkey.', 'not again'], ['____ and ____ walk in.', 'two goats'], [NOAH, null], ['The donkey said, \u201C____.\u201D', null]]) {
    const list = wordsOf(line, card);
    assert.equal(plain(list), card === null ? line : fill(line, card));
    assert.ok(list.every(w => w.length && w.every(b => b.from === 'gap' || b.text)), line);
    assert.equal(list.flat().some(b => b.from === 'gap'), card === null);
  }
  // what is stuck to the card stays on its row
  assert.deepEqual(wordsOf(NOAH, 'two goats').at(-1), [{ text: 'goats', from: 'card' }, { text: '.', from: 'line' }]);
  // a card with nothing on it leaves the gap open
  assert.ok(wordsOf(NOAH, '  ').flat().some(b => b.from === 'gap'));
  assert.equal(aloud(NOAH), 'The one thing Noah forgot to pack was blank.');
  assert.equal(longest(NOAH, ['a goat', 'nine slow cookers', 'hay']), 'nine slow cookers');
  assert.equal(longest(NOAH, []), null);
});

test('every card in the pack can go into every line in the pack', () => {
  const bad = [];
  for (const { line } of POTLINES) {
    for (const { card } of POTCARDS) {
      const s = fill(line, card);
      const wrong = /_|\s{2}|\s[.,;:!?]|[.,;:!?]\s*[.,;:]|\.\.(?!\.)/.test(s.replace(/\.{3}/g, '')) || !/^[\u201C"]?[A-Z0-9]/.test(s) || !/[.!?\u2026][\u201D"]?$/.test(s) || !s.toLowerCase().includes(tidyCard(card).replace(/[.!?]+$/, '').toLowerCase());
      if (wrong) bad.push(s);
    }
  }
  assert.deepEqual(bad.slice(0, 10), []);
});

test('the examples on the page are short, all different, and read well', () => {
  assert.ok(EXAMPLES.length >= 12);
  assert.equal(new Set(EXAMPLES.map(e => e.line)).size, EXAMPLES.length);
  for (const { line, card } of EXAMPLES) {
    assert.ok(line.length <= 110 && card.length <= 60, line);
    assert.equal(line.split('____').length, 2, line);
    assert.ok(!/['"]/.test(line + card), `curly quotes: ${line}`);
    assert.match(fill(line, card), /^[A-Z].*[.!?\u201D]$/);
  }
});

/* ------------------------------ the table ------------------------------ */

const PALS = ['lamb', 'dragon', 'dove', 'lion', 'ember', 'frostLord', 'pig', 'vesper'];

test('everybody has a seat and a plate, on any phone, however many come', () => {
  for (const width of [240, 288, 343, 358, 398, 488]) {
    for (let n = 1; n <= 8; n++) {
      for (const pals of [PALS.slice(0, n), Array.from({ length: n }, () => 'lamb')]) {
        const at = `${n} at a table ${width} wide`;
        const t = layTable(width, pals);
        assert.equal(t.seats.length, n, at);
        assert.ok(t.height > 100 && t.height < width * 0.95, `${at}: ${t.height} high`);
        t.seats.forEach((s, i) => {
          assert.ok(s.x - s.size * 0.33 >= 0 && s.x + s.size * 0.33 <= width, `${at}: chair ${i} is off the page`);
          assert.ok(s.size >= 44, `${at}: a pal is only ${s.size} wide`);
          if (i) assert.ok(s.x - t.seats[i - 1].x >= s.size / 1.7, `${at}: two pals are on top of each other`);
        });
        t.places.forEach((p, i) => {
          const edge = ((p.x - t.cx) / t.rx) ** 2 + ((p.y - t.cy) / t.ry) ** 2;
          assert.ok(edge < 0.92, `${at}: plate ${i} hangs over the edge`);
          if (i) assert.ok(p.x - t.places[i - 1].x >= p.width, `${at}: two cards lie on each other`);
        });
        const mid = t.seats[Math.floor((n - 1) / 2)];
        assert.ok(mid.top + ((mid.size * 260) / 240) * 0.3 > 0, at);
        for (const [name, d] of Object.entries(cutCloth(t))) {
          assert.ok(d.startsWith('M') && !/NaN|undefined|Infinity|e-/.test(d), `${at}: ${name}`);
        }
      }
    }
  }
});

test('you sit in the middle, and the others keep their order', () => {
  const people = ['a', 'b', 'c', 'd', 'e'].map(id => ({ id }));
  const ids = list => list.map(p => p.id).join('');
  assert.equal(ids(aroundMe(people, 'a')), 'deabc');
  assert.equal(ids(aroundMe(people, 'c')), 'abcde');
  assert.equal(ids(aroundMe(people, 'e')), 'cdeab');
  assert.equal(ids(aroundMe(people.slice(0, 2), 'b')), 'ba');
  assert.equal(ids(aroundMe(people, 'nobody')), 'abcde');
});

/* ------------------------------ what is said ------------------------------ */

test('the words for who brought it, who is late, and a dish nobody took', () => {
  assert.equal(words.whoBrought(['the blue lamb']), 'The blue lamb brought it');
  assert.equal(words.whoBrought(['you']), 'You brought it. Take a bow.');
  assert.equal(words.whoBrought(['you', 'the gold dove']), 'You and the gold dove share it');
  assert.equal(words.whoBrought(['a', 'b', 'c', 'd']), 'A four-way tie');
  assert.equal(words.whoBrought(Array(8).fill('x')), 'An eight-way tie');
  assert.equal(words.waitingFor([]), 'That is everyone.');
  assert.equal(words.waitingFor(['the blue lamb', 'the gold dove']), 'Waiting for the blue lamb and the gold dove.');
  assert.equal(words.waitingFor(['a', 'b', 'c']), 'Waiting for 3 more.');
  assert.deepEqual([0, 1, 2].map(words.votesFor), ['leftovers', '1 vote', '2 votes']);
  for (const say of [words.emptyTable, words.nobodyChose]) {
    assert.equal(new Set([1, 2, 3].map(say)).size, 3, 'a different line each time');
    for (const round of [0, 1, 5, 99]) assert.match(say(round), /^[A-Z].*\.$/);
  }
});

test('letters are as big as they can be, and a card is read for long enough but never uses up the time to vote', () => {
  for (const [letters, width] of [[40, 318], [90, 318], [170, 318], [90, 248], [170, 248]]) {
    const size = words.sizeFor(letters, width);
    assert.ok(size >= 17 && size <= 23);
    if (size > 17) assert.ok((letters * size * 0.54) / width <= 4);
  }
  assert.ok(words.sizeFor(60, 318) > words.sizeFor(160, 318));
  // the longest word of a card fits on a card, on the smallest phone too, and for somebody who has set bigger letters
  for (const { card } of POTCARDS) {
    const longestWord = Math.max(...card.split(' ').map(w => w.length));
    for (const width of [112, 116, 150]) for (const grown of [1, 1.15, 1.3]) for (const large of [false, true]) assert.ok(longestWord * words.letterSize(card, width, grown, large) * grown * 0.5 <= width, `"${card}" on ${width}, ${grown} times as big`);
  }
  const eight = POTCARDS.slice(0, 8).map(c => c.card);
  for (const seconds of [30, 60]) assert.ok(words.readingTime(eight, seconds).reduce((a, b) => a + b, 0) <= seconds * 1000 * 0.43);
  assert.ok(words.readingTime(eight.slice(0, 3), 30).every(ms => ms >= 850));
  assert.ok(words.readingTime(['a goat'], 30)[0] < words.readingTime(['raisins where the chocolate chips should be'], 30)[0]);
  assert.ok(words.readingTime(eight, 0).every(ms => ms >= 850), 'no clock');
});

test('who won fits on one row, and a longer name makes two of about the same length', () => {
  const { linesAt } = load('src/games/happened/words.ts');
  assert.deepEqual(words.titleFit('The blue lamb brought it', 358), { size: 25 });
  for (const width of [288, 343, 358]) {
    for (const name of ['the gold ox', 'the green lamb', 'the violet donkey', 'the coral polar bear wizard', 'the violet angel sword spirit']) {
      const title = words.whoBrought([name]);
      const { size, box } = words.titleFit(title, width);
      assert.ok(size >= 20 && size <= 25, title);
      assert.equal(linesAt(title, size, box ?? width) > 1, box !== undefined, `${title} on ${width}`);
      // (no "it" on a row by itself)
      if (box) assert.ok(box < width && linesAt(title, size, box) === 2, `${title}: ${box} of ${width}`);
    }
  }
});

/* ------------------------------ the stages, drawn ------------------------------ */

const LONG_LINE = 'In this year\u2019s pageant the part of the donkey will be played by ____, and nobody is ready to talk about it yet.';
const HAND = ['the quiet kind of trumpet', 'an innkeeper who says there is plenty of room for all of them', 'two left sandals', 'Goliath\u2019s lunch box', 'a goat with opinions', 'is that a fish?'];
const PHONES = [
  { name: 'iPhone 14, light', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, hour: 8, data: 'empty' },
  { name: 'iPhone SE, dark, reduced motion', width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true, hour: 22, data: 'offline' },
];
const people = n => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, pal: PALS[i], tint: i, score: i * 100, here: true }));
const roomOf = (n, stage, more = {}) => ({ v: 1, code: 'KTRW', game: 'potluck', host: 'p0', players: people(n), round: 2, rounds: 5, hands: { p0: HAND }, stage, ...more });
const lay = (n, laid = [], line = NOAH) => ({ at: 'lay', line, laid, seconds: 45 });
const vote = (n, votes = {}, line = NOAH) => ({ at: 'vote', line, table: HAND.concat(HAND).slice(0, n).map(card => ({ card, by: '' })), votes, seconds: 30 });
function won(n, votes, line = NOAH) {
  const table = HAND.concat(HAND).slice(0, n).map((card, i) => ({ card, by: `p${(i + 1) % n}` }));
  const got = table.map((_, i) => Object.values(votes).filter(v => v === i).length);
  const most = Math.max(0, ...got);
  return { at: 'won', line, table, votes, winners: most ? got.flatMap((g, i) => (g === most ? [i] : [])) : [], gained: Object.fromEntries(table.map((t, i) => [t.by, got[i] * 100])) };
}

const ROOMS = {
  'choosing a card': roomOf(4, lay(4)),
  'choosing, with a long line': roomOf(8, lay(8, ['p3'], LONG_LINE)),
  'waiting at the table': roomOf(4, lay(4, ['p0', 'p2'])),
  'waiting, with somebody gone': roomOf(4, lay(4, ['p0']), { players: people(4).map((p, i) => ({ ...p, here: i !== 2 })) }),
  'came in halfway': roomOf(4, lay(4, ['p1']), { hands: { p0: [] } }),
  'no cards at all': roomOf(3, lay(3), { hands: undefined }),
  'not in the room yet': roomOf(3, lay(3), { players: people(3).slice(1) }),
  'nobody else there': roomOf(1, lay(1, ['p0'])),
  'voting': roomOf(5, vote(5)),
  'voting, with a long line': roomOf(8, vote(8, { p4: 1 }, LONG_LINE)),
  'voted': roomOf(4, vote(4, { p0: 2, p1: 0 })),
  'one card to vote for': roomOf(3, vote(1)),
  'an empty table to vote on': roomOf(3, vote(0)),
  'came in halfway, and everybody votes': roomOf(4, vote(4), { hands: { p0: [] } }),
  'one winner': roomOf(4, won(4, { p0: 2, p1: 2, p2: 1 })),
  'you won': roomOf(4, won(4, { p1: 3, p2: 3 })),
  'two share it': roomOf(5, won(5, { p0: 1, p1: 1, p2: 3, p3: 3 })),
  'everybody shares it': roomOf(8, won(8, Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`p${i}`, (i + 3) % 8])))),
  'nobody voted': roomOf(4, won(4, {})),
  'nobody laid a card': roomOf(4, { ...won(0, {}), table: [] }),
  'the winner has gone': roomOf(4, won(4, { p0: 2, p1: 2 }), { players: people(4).filter(p => p.id !== 'p3') }),
  'the last dish': roomOf(4, won(4, { p0: 2, p1: 2 }), { round: 5 }),
};
/** A party that is stuck in one room, and writes down what it was asked to do. */
const partyOf = (room, isHost = true) => {
  const acts = [];
  const nothing = () => {};
  return { acts, party: { status: 'in', room, me: 'p0', isHost, up: 0, open: nothing, join: nothing, practice: nothing, act: a => void acts.push(a), leave: nothing } };
};
const STAGE = path.join(root, 'src/games/party/ui/PotluckStage.tsx');

for (const phone of PHONES) {
  test(`every kind of round draws on ${phone.name}`, () => {
    for (const isHost of [true, false]) {
      const w = makeWorld({ ...phone });
      atHour(phone.hour, () => {
        const { PotluckStage } = w.load(STAGE);
        for (const [name, room] of Object.entries(ROOMS)) w.render(name, w.React.createElement(PotluckStage, { party: partyOf(room, isHost).party }));
      });
      assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
    }
  });
  test(`every kind of round can be played with on ${phone.name}`, async () => {
    for (const [name, room] of Object.entries(ROOMS)) {
      const w = makeWorld({ ...phone, tiny: true, storage: {} });
      const { acts, party } = partyOf(room);
      await atHour(phone.hour, async () => {
        const { PotluckStage } = w.load(STAGE);
        await w.mount(name, w.React.createElement(PotluckStage, { party }), { presses: 24 });
      });
      assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
      // everything it asks for is something the room can do
      for (const a of acts) {
        const { stage } = room;
        if (a.do === 'lay') assert.ok(stage.at === 'lay' && a.id === 'p0' && a.round === 2 && !!HAND[a.card], name);
        else if (a.do === 'vote') assert.ok(stage.at === 'vote' && a.id === 'p0' && a.round === 2 && !!stage.table[a.table], name);
        else assert.equal(a.do, 'next', name);
      }
      if (name === 'choosing a card') assert.ok(acts.some(a => a.do === 'lay'), 'a card can be laid');
      if (name === 'voting') assert.ok(acts.some(a => a.do === 'vote'), 'a vote can be given');
      if (name === 'one winner') assert.ok(acts.some(a => a.do === 'next'), 'the host can go on');
      if (/halfway|you|only/.test(name)) assert.ok(!acts.some(a => a.do === 'vote'), `${name}: nothing to vote for`);
    }
  });
}

test('somebody who taps their own card is told that it is theirs', async () => {
  // (reduced motion: the cards are turned over at once)
  const w = makeWorld({ ...PHONES[1], tiny: true, storage: {} });
  const { acts, party } = partyOf(roomOf(3, vote(3)));
  let text = '';
  await atHour(8, async () => {
    const { Vote } = w.load(path.join(root, 'src/games/potluck/Vote.tsx'));
    const { room } = party;
    text = await w.mount('my own card', w.React.createElement(Vote, { party, room, stage: room.stage, playing: ['p0', 'p1', 'p2'], mine: HAND[0] }), { presses: 1 });
  });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  assert.match(text, /That one is yours/);
  assert.deepEqual(acts, []);
});

test('nothing keeps the phone busy: the steam settles, only your own pal breathes, and the time stops out of sight', () => {
  const dir = path.join(root, 'src/games/potluck');
  const src = Object.fromEntries(fs.readdirSync(dir).map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
  for (const [file, text] of Object.entries(src)) assert.ok(!/withRepeat\(|useFrameCallback\(|requestAnimationFrame\(/.test(text), file);
  for (const [file, text] of Object.entries(src)) for (const [, when] of text.matchAll(/useLoop\([^;]*useMotionEnabled\((\w+)\)/g)) assert.equal(when, 'rising', `${file}: a loop that never ends`);
  for (const [file, text] of Object.entries(src)) for (const [pet] of text.matchAll(/<Pet [^>]*>/g)) assert.match(pet, /animated=\{(mine|false|crowd === 1)\}/, `${file}: ${pet}`);
  // (the line that shows the time is the same one in every party game)
  assert.match(src['Paper.tsx'], /useTimeLeft\(/);
  const line = fs.readFileSync(path.join(root, 'src/games/party/ui/useTimeLeft.ts'), 'utf8');
  assert.match(line, /if \(!showing \|\| !running\) return;[\s\S]*setInterval[\s\S]*clearInterval/);
  assert.ok(!/withTiming\(|withRepeat\(/.test(line), 'it takes small steps, and is not drawn sixty times a second');
});

test('a whole round: you lay a card, it is marked as yours, and it cannot be voted for', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'potluck-'));
  const file = path.join(dir, 'Round.tsx');
  // a room that goes on when something is done in it
  fs.writeFileSync(file, "import React, { useState } from 'react';\nexport function Round({ Stage, party, after }: any) { const [room, setRoom] = useState(party.room); return <Stage party={{ ...party, room, act: (a: any) => setRoom((r: any) => after(r, a)) }} />; }\n");
  const w = makeWorld({ ...PHONES[0], tiny: true, storage: {} });
  const acts = [];
  const after = (room, a) => {
    acts.push(a);
    // (the host's phone turns the cards over as soon as the last one is down, and does not say whose is whose)
    if (a.do === 'lay') return roomOf(3, { ...vote(3), table: ['two goats', HAND[a.card], 'hay'].map(card => ({ card, by: '' })) }, { hands: { p0: HAND.filter((_, i) => i !== a.card) } });
    return a.do === 'vote' ? { ...room, stage: { ...room.stage, votes: { p0: a.table } } } : room;
  };
  const first = roomOf(3, lay(3, ['p1', 'p2']));
  let text = '';
  await atHour(8, async () => {
    const { PotluckStage } = w.load(STAGE);
    const { Round } = w.load(file);
    text = await w.mount('a round', w.React.createElement(Round, { Stage: PotluckStage, party: partyOf(first).party, after }), { presses: 30 });
  });
  fs.rmSync(dir, { recursive: true, force: true });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  const votes = acts.filter(a => a.do === 'vote');
  assert.equal(acts.filter(a => a.do === 'lay').length, 1);
  assert.equal(votes.length, 1, 'one vote each');
  assert.notEqual(votes[0].table, 1, 'not for my own');
  assert.match(text, /yours/, 'the card I laid is marked');
  assert.match(text, /your vote/, 'and so is the one I voted for');
});
