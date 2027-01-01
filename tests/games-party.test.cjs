// The party rooms (src/games/party): whole games played through the rules with people answering in any order, leaving
// and coming in; what is sent out never gives anything away; live rooms over a network that loses, doubles and mixes
// up messages; strangers on the channel; and practice rooms with pals, run to the end by a clock that does not wait.
/* global __dirname, Buffer */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { after, before, describe, test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const { newRoom, step, seen, ROUNDS, HAND, SECONDS, CLUE_EVERY } = load('src/games/party/engine.ts');
const { dealFrom, HAPPENED, linesOf } = load('src/games/party/decks.ts');
const { turns } = load('src/games/party/bots.ts');
const { LINGER, LINGER_ROAD, IDLE_MINUTES } = load('src/games/party/table.ts');
const { readingTime } = load('src/games/potluck/words.ts');
const { practiceLive } = load('src/games/party/practice.ts');
const { hostLive, guestLive, keyGate, GUEST_KEYS, LOST_MS, HOLD_MS, FIND_MS } = load('src/games/party/live.ts');
const { readRoom: readAs, readAct, readSeal, newCode, cleanCode, CODE_LETTERS, knownPal } = load('src/games/party/messages.ts');
const { makeSealer, follows } = load('src/games/party/seal.ts');
const { ROOM_MAX, TINTS } = load('src/games/party/types.ts');
const { SPOKEN } = load('src/games/party/letters.ts');
const { stream } = load('src/games/day.ts');
const { BUILT_IN } = load('src/games/content/store.ts');
const { problem } = load('src/games/content/check.ts');

const GAMES = ['whoami', 'happened', 'emoji', 'potluck', 'crossroads'];
const QUIZ = ['whoami', 'happened', 'emoji'];

/* ------------------------------ things to play with ------------------------------ */

const range = n => Array.from({ length: n }, (_, i) => i);
/** Made-up words (Babak, Babed ...), so that every puzzle is a different one and says nothing that means anything. */
const WORDS = (() => {
  const next = stream(1);
  const any = s => s[Math.floor(next() * s.length)];
  const all = new Set();
  while (all.size < 400) {
    const w = any('BDKLMNRTVZ') + any('aeiou') + any('bdklmnrtvz') + any('aeiou') + any('bdklmnrtvz');
    if (!problem('potcard', { card: w })) all.add(w);
  }
  return [...all];
})();
const WAYS = ['Turn left', 'Turn right', 'Sit down'];
const ONE_TO_FIVE = ['one', 'two', 'three', 'four', 'five'];
const POOLS = {
  who: range(20).map(i => ({ name: WORDS[i], clues: ONE_TO_FIVE.map(n => `I carried lamp ${n} along road ${i}.`), wrong: range(5).map(w => WORDS[20 + i * 5 + w]), about: `The keeper of road ${i}.`, ref: `Genesis ${i + 1}:1` })),
  fact: range(30).map(i => ({ say: `There were ${i} steps to the door.`, yes: i % 2 === 0, why: `Somebody counted all ${i} of them.`, ref: `Exodus ${i + 1}:2` })),
  emoji: range(20).map(i => ({ emoji: String.fromCodePoint(0x1f400 + i) + '\u{1F30A}', title: `${WORDS[i]} by the sea`, wrong: range(3).map(w => `${WORDS[120 + i * 3 + w]} by the sea`), line: `That was ${WORDS[i]}, and it was wet.`, ref: `Jonah 1:${i + 1}` })),
  potline: range(12).map(i => ({ line: `At the gate of ${WORDS[i]} they found ____.` })),
  potcard: range(140).map(i => ({ card: `the lamp of ${WORDS[i]}` })),
  road: range(4).map(i => ({ title: `The road to ${WORDS[i]}`, ref: `Matthew ${i + 1}:1-9`, start: `It starts at the gate of ${WORDS[i]}.`, steps: ONE_TO_FIVE.slice(0, 3).map(n => ({ ask: `What now, at stone ${n} on the way to ${WORDS[i]}?`, options: WAYS.map(say => ({ say, then: `${say} at stone ${n} it is, ${WORDS[i]}.` })) })), truth: `They came to ${WORDS[i]} in the end.` })),
};
const deal = (game, seed, avoid) => dealFrom(POOLS, game, seed, avoid);
const LINES = new Set([...linesOf(POOLS), ...linesOf(BUILT_IN)]);
/** Whether a line is one of these puzzles', or of those that come with the app: what a guest's phone asks before it shows it. */
const ours = line => LINES.has(line);
/** A page as a guest's phone reads it. (None of those here has a line that it does not know: tests/security-phone.test.cjs has.) */
const readRoom = (x, code, me) => {
  const r = readAs(x, code, me, ours);
  return r?.stage.at === 'newer' ? null : r;
};
const id = n => crypto.createHash('sha256').update(`person ${n}`).digest('hex').slice(0, 32);
const HOST = id('host');

function freeze(x) {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x);
    Object.values(x).forEach(freeze);
  }
  return x;
}
/** `step`, with the room frozen first: a step that changes what it was given throws. */
const go = (h, act, from) => freeze(step(freeze(h), act, from, deal));
function room(game, guests = 3, seed = 5) {
  let h = newRoom({ code: 'KTRW', game, host: HOST, pal: 'dove', seed });
  for (let i = 0; i < guests; i++) h = go(h, { do: 'join', id: id(i), pal: 'lamb' }, id(i));
  return h;
}
const ids = h => h.room.players.map(p => p.id);
const scoreOf = (h, who) => h.room.players.find(p => p.id === who)?.score;

/** What one person could do on the page that is up. */
function move(h, who, next) {
  const { stage, round } = h.room;
  if (stage.at === 'ask') return { do: 'pick', id: who, round, option: Math.floor(next() * stage.ask.options.length) };
  if (stage.at === 'lay') return { do: 'lay', id: who, round, card: Math.floor(next() * h.room.hands[who].length) };
  const others = stage.table.flatMap((t, i) => (t.by === who ? [] : [i]));
  return { do: 'vote', id: who, round, table: others[Math.floor(next() * others.length)] };
}

/* ------------------------------ the rules ------------------------------ */

describe('a game from the lobby to the last page', () => {
  for (const game of GAMES) {
    test(`${game}: everyone answers, in a different order each round`, () => {
      const next = stream(11);
      let h = room(game, 4);
      assert.equal(h.room.stage.at, 'lobby');
      h = go(h, { do: 'start' }, HOST);
      assert.equal(h.room.rounds, ROUNDS[game]);
      const rounds = new Set();
      let guard = 0;
      while (h.room.stage.at !== 'end') {
        assert.ok(++guard < 200, 'the game ends');
        rounds.add(h.room.round);
        const { at } = h.room.stage;
        if (at === 'shown' || at === 'won') {
          h = go(h, { do: 'next' }, HOST);
          continue;
        }
        for (const who of [...ids(h)].sort(() => next() - 0.5)) {
          assert.equal(h.room.stage.at, at, 'nobody is cut off while they are still choosing');
          h = go(h, move(h, who, next), who);
        }
        assert.notEqual(h.room.stage.at, at, 'when everyone has answered it goes on by itself');
      }
      assert.deepEqual([...rounds], range(ROUNDS[game]).map(i => i + 1));
      if (game === 'crossroads') {
        assert.ok(h.room.stage.truth && h.room.stage.ref && h.room.title);
        assert.ok(h.room.players.every(p => p.score === 0), 'no scores in a story');
      } else assert.ok(h.room.players.some(p => p.score > 0));
    });
  }

  test('nobody answers at all, and the clock takes it to the end anyway', () => {
    for (const game of GAMES) {
      let h = go(room(game, 2), { do: 'start' }, HOST);
      for (let i = 0; i < 60 && h.room.stage.at !== 'end'; i++) h = go(h, { do: 'next' }, HOST);
      assert.equal(h.room.stage.at, 'end', game);
      assert.ok(h.room.players.every(p => p.score === 0));
    }
  });

  test('the same people can play again, with other questions and no points', () => {
    for (const game of GAMES) {
      const finish = h => {
        for (let i = 0; i < 60 && h.room.stage.at !== 'end'; i++) h = h.room.stage.at === 'ask' ? go(h, { do: 'next' }, HOST) : go(h, { do: 'next' }, HOST);
        return h;
      };
      let h = go(room(game, 2), { do: 'start' }, HOST);
      const first = h.deck;
      h = go(finish(h), { do: 'again' }, HOST);
      assert.notEqual(h.room.stage.at, 'end');
      assert.equal(h.room.round, 1);
      assert.ok(h.room.players.every(p => p.score === 0));
      const before = new Set(game === 'potluck' ? first.lines : first.asks.map(a => a.text + (a.lines ?? []).join()));
      const after = game === 'potluck' ? h.deck.lines : h.deck.asks.map(a => a.text + (a.lines ?? []).join());
      assert.ok(after.every(x => !before.has(x)), `${game}: nothing comes back while there is something new`);
    }
  });

  test('the host can pick another game, and everyone goes back to the lobby', () => {
    let h = go(room('emoji', 2), { do: 'start' }, HOST);
    h = go(h, { do: 'game', game: 'potluck' }, HOST);
    assert.deepEqual([h.room.stage.at, h.room.game, h.room.rounds, h.room.round], ['lobby', 'potluck', ROUNDS.potluck, 1]);
    h = go(h, { do: 'start' }, HOST);
    assert.equal(h.room.stage.at, 'lay');
    assert.equal(step(h, { do: 'game', game: 'chess' }, HOST), h);
  });
});

describe('what makes no sense changes nothing', () => {
  const same = (h, act, from, why) => assert.equal(step(freeze(h), act, from, deal), h, why ?? JSON.stringify(act));
  test('in the lobby', () => {
    const h = room('happened', 2);
    same(h, { do: 'join', id: id(0), pal: 'lion' }, id(0), 'a second join');
    same(h, { do: 'join', id: id(7), pal: 'lion' }, id(8), 'joining for somebody else');
    same(h, { do: 'leave', id: id(0) }, id(1), 'leaving for somebody else');
    same(h, { do: 'pick', id: id(0), round: 1, option: 0 }, id(0));
    same(h, { do: 'next' }, HOST);
    for (const act of [{ do: 'start' }, { do: 'again' }, { do: 'next' }, { do: 'pal+' }, { do: 'pal-', id: 'pal1' }, { do: 'game', game: 'emoji' }, { do: 'clue' }, { do: 'here', id: id(1), here: false }]) same(h, act, id(0), `a guest: ${act.do}`);
    same(h, { do: 'dance' }, HOST);
    same(h, { do: 'pal-', id: id(0) }, HOST, 'a person is not a pal to be sent away');
  });
  test('while everyone is choosing', () => {
    let h = go(room('happened', 2), { do: 'start' }, HOST);
    const pick = (who, option, round = 1) => [{ do: 'pick', id: who, round, option }, who];
    for (const bad of [-1, 2, 0.5, NaN, '0', null, undefined, Infinity]) same(h, ...pick(id(0), bad));
    same(h, ...pick(id(0), 0, 2));
    same(h, ...pick(id(0), 0, 0));
    same(h, ...pick(id(9), 0), 'somebody who is not in the room');
    same(h, { do: 'pick', id: id(0), round: 1, option: 1 }, id(1), 'a tap for somebody else');
    h = go(h, ...pick(id(0), 1));
    same(h, ...pick(id(0), 0), 'the first tap counts');
    same(h, { do: 'vote', id: id(1), round: 1, table: 0 }, id(1));
    same(h, { do: 'lay', id: id(1), round: 1, card: 0 }, id(1));
    same(h, { do: 'start' }, HOST, 'it has started already');
    same(h, { do: 'again' }, HOST);
    h = go(h, { do: 'next' }, HOST);
    same(h, ...pick(id(1), 0), 'time was up');
  });
  test('a full room', () => {
    let h = room('happened', ROOM_MAX - 1);
    assert.equal(h.room.players.length, ROOM_MAX);
    same(h, { do: 'join', id: id(20), pal: 'lamb' }, id(20));
    same(h, { do: 'pal+' }, HOST);
    assert.equal(new Set(h.room.players.map(p => p.tint)).size, ROOM_MAX, 'no two people have the same colour');
    assert.ok(h.room.players.every(p => p.tint >= 0 && p.tint < TINTS.length));
    h = go(h, { do: 'leave', id: id(3) }, id(3));
    h = go(h, { do: 'join', id: id(20), pal: 'lamb' }, id(20));
    assert.equal(h.room.players.length, ROOM_MAX);
    assert.equal(new Set(h.room.players.map(p => p.tint)).size, ROOM_MAX);
  });
  test('every change makes the number of the room go up, and nothing else does', () => {
    let h = room('happened', 2);
    const v = h.room.v;
    h = step(h, { do: 'dance' }, HOST, deal);
    assert.equal(h.room.v, v);
    h = step(h, { do: 'start' }, HOST, deal);
    assert.ok(h.room.v > v);
  });
});

describe('points', () => {
  const start = (game, guests = 4) => go(room(game, guests), { do: 'start' }, HOST);
  const answer = h => h.room.stage.ask.answer;
  test('right is worth 100, and up to 50 more for being early among those who are right', () => {
    let h = start('happened');
    const a = answer(h);
    h = go(h, { do: 'pick', id: id(0), round: 1, option: 1 - a }, id(0));
    h = go(h, { do: 'pick', id: id(1), round: 1, option: a }, id(1));
    h = go(h, { do: 'pick', id: HOST, round: 1, option: a }, HOST);
    h = go(h, { do: 'pick', id: id(2), round: 1, option: a }, id(2));
    h = go(h, { do: 'next' }, HOST);
    assert.deepEqual(h.room.stage.gained, { [HOST]: 140, [id(0)]: 0, [id(1)]: 150, [id(2)]: 130, [id(3)]: 0 });
    assert.equal(scoreOf(h, id(1)), 150);
  });
  test('the last of eight still gets 100', () => {
    let h = start('happened', 7);
    const a = answer(h);
    for (const who of ids(h)) h = go(h, { do: 'pick', id: who, round: 1, option: a }, who);
    assert.deepEqual(ids(h).map(who => scoreOf(h, who)), [150, 140, 130, 120, 110, 100, 100, 100]);
  });
  test('Who Am I?: the fewer clues it took, the more it is worth, however many were quicker', () => {
    let h = start('whoami');
    const a = answer(h);
    assert.equal(seen(h).stage.ask.lines.length, 1);
    h = go(h, { do: 'pick', id: id(0), round: 1, option: a }, id(0));
    h = go(h, { do: 'pick', id: id(1), round: 1, option: a }, id(1));
    for (let i = 0; i < 2; i++) h = go(h, { do: 'clue' }, HOST);
    assert.equal(seen(h).stage.ask.lines.length, 3);
    h = go(h, { do: 'pick', id: id(2), round: 1, option: a }, id(2));
    for (let i = 0; i < 9; i++) h = step(h, { do: 'clue' }, HOST, deal);
    assert.equal(seen(h).stage.ask.lines.length, 5);
    h = go(h, { do: 'pick', id: HOST, round: 1, option: a }, HOST);
    h = go(h, { do: 'next' }, HOST);
    assert.deepEqual([id(0), id(1), id(2), HOST, id(3)].map(who => scoreOf(h, who)), [150, 150, 130, 110, 0]);
  });
  test('Potluck: 100 for each vote. A tie has two winners, and laying nothing is fine', () => {
    let h = start('potluck');
    for (const who of [id(0), id(1), id(2)]) h = go(h, { do: 'lay', id: who, round: 1, card: 0 }, who);
    h = go(h, { do: 'next' }, HOST);
    assert.equal(h.room.stage.at, 'vote');
    const { table } = h.room.stage;
    assert.equal(table.length, 3);
    const at = who => table.findIndex(t => t.by === who);
    assert.equal(step(h, { do: 'vote', id: id(0), round: 1, table: at(id(0)) }, id(0), deal), h, 'not for your own');
    assert.equal(step(h, { do: 'vote', id: id(0), round: 1, table: 3 }, id(0), deal), h);
    h = go(h, { do: 'vote', id: id(0), round: 1, table: at(id(1)) }, id(0));
    h = go(h, { do: 'vote', id: id(1), round: 1, table: at(id(0)) }, id(1));
    h = go(h, { do: 'vote', id: HOST, round: 1, table: at(id(1)) }, HOST);
    h = go(h, { do: 'vote', id: id(3), round: 1, table: at(id(0)) }, id(3));
    assert.equal(h.room.stage.at, 'vote', 'still waiting for one');
    h = go(h, { do: 'vote', id: id(2), round: 1, table: at(id(1)) }, id(2));
    assert.equal(h.room.stage.at, 'won');
    assert.deepEqual(h.room.stage.winners, [at(id(1))]);
    assert.deepEqual([id(0), id(1), id(2), id(3), HOST].map(who => h.room.stage.gained[who]), [200, 300, 0, 0, 0]);
  });
  test('Potluck with an empty table, or with one card whose owner is the only one here', () => {
    let h = go(start('potluck', 2), { do: 'next' }, HOST);
    assert.equal(h.room.stage.at, 'won');
    assert.deepEqual([h.room.stage.table, h.room.stage.winners], [[], []]);
    h = go(h, { do: 'next' }, HOST);
    for (const who of [id(0), id(1)]) h = go(h, { do: 'here', id: who, here: false }, HOST);
    h = go(h, { do: 'lay', id: HOST, round: 2, card: 1 }, HOST);
    assert.equal(h.room.stage.at, 'won', 'there is nobody who could vote');
    assert.deepEqual(h.room.stage.winners, []);
  });
  test('Crossroads: most votes win, and a coin settles a tie the same way every time', () => {
    const chosen = (picks, seed) => {
      let h = go(room('crossroads', 3, seed), { do: 'start' }, HOST);
      picks.forEach((option, i) => (h = go(h, { do: 'pick', id: ids(h)[i], round: 1, option }, ids(h)[i])));
      if (h.room.stage.at === 'ask') h = go(h, { do: 'next' }, HOST);
      return h.room.stage.chosen;
    };
    for (let seed = 0; seed < 20; seed++) assert.equal(chosen([2, 2, 1, 0], seed), 2);
    const ties = range(60).map(seed => chosen([2, 2, 1, 1], seed));
    assert.ok(ties.every(c => c === 1 || c === 2));
    assert.ok(new Set(ties).size === 2, 'the coin has two sides');
    assert.deepEqual(ties, range(60).map(seed => chosen([2, 2, 1, 1], seed)));
    assert.equal(new Set(range(60).map(seed => chosen([], seed))).size, 3, 'nobody chose: any of the three');
  });
  test('Crossroads: the story so far grows by what was chosen, and the first turn has the longest to read', () => {
    let h = go(room('crossroads', 2), { do: 'start' }, HOST);
    const { deck } = h;
    assert.deepEqual(h.room.stage.ask.lines, [deck.start]);
    assert.equal(h.room.stage.seconds, SECONDS.opening);
    assert.ok(SECONDS.opening > SECONDS.crossroads);
    for (const who of ids(h)) h = go(h, { do: 'pick', id: who, round: 1, option: 1 }, who);
    h = go(h, { do: 'next' }, HOST);
    assert.deepEqual(h.room.stage.ask.lines, [deck.start, deck.asks[0].then[1]]);
    assert.equal(h.room.stage.seconds, SECONDS.crossroads);
    for (const who of ids(h)) h = go(h, { do: 'pick', id: who, round: 2, option: 0 }, who);
    h = go(h, { do: 'next' }, HOST);
    assert.deepEqual(h.room.stage.ask.lines, [deck.start, deck.asks[0].then[1], deck.asks[1].then[0]]);
    assert.equal(h.room.stage.seconds, SECONDS.crossroads);
  });
  test('Crossroads: a slow reader gets to the end of every turn of every story before the clock does', () => {
    const { ROADS } = load('src/games/packs/road.ts');
    const secondsFor = (...texts) => (texts.join(' ').split(/\s+/).length / 120) * 60; // 120 words a minute: a child of ten, or tired eyes
    const signs = turn => [turn.ask, ...turn.options.map(o => o.say)];
    for (const { title, start, steps } of ROADS) {
      assert.ok(secondsFor(start, ...signs(steps[0])) <= SECONDS.opening, `${title}, the opening`);
      for (const i of [1, 2]) for (const { then } of steps[i - 1].options) assert.ok(secondsFor(then, ...signs(steps[i])) <= SECONDS.crossroads, `${title}, turn ${i + 1}`);
    }
  });
});

describe('coming and going', () => {
  test('somebody who leaves in the middle does not hold up the rest', () => {
    for (const game of ['happened', 'potluck', 'crossroads']) {
      const next = stream(3);
      let h = go(room(game, 3), { do: 'start' }, HOST);
      for (const who of [HOST, id(0), id(1)]) h = go(h, move(h, who, next), who);
      const { at } = h.room.stage;
      h = go(h, { do: 'leave', id: id(2) }, id(2));
      assert.notEqual(h.room.stage.at, at, `${game}: everyone who is left has answered`);
      const p = h.room.players.find(x => x.id === id(2));
      assert.equal(p.here, false, 'still on the page, marked as gone');
      while (h.room.round === 1) {
        if (h.room.stage.at === 'vote') for (const who of [HOST, id(0), id(1)]) h = go(h, move(h, who, next), who);
        h = go(h, { do: 'next' }, HOST);
      }
      assert.ok(!ids(h).includes(id(2)), 'gone by the next round');
    }
  });
  test('somebody whose card is on the table can leave, and the votes still add up', () => {
    let h = go(room('potluck', 3), { do: 'start' }, HOST);
    for (const who of ids(h)) h = go(h, { do: 'lay', id: who, round: 1, card: 2 }, who);
    h = go(h, { do: 'leave', id: id(0) }, id(0));
    const at = h.room.stage.table.findIndex(t => t.by === id(0));
    for (const who of [HOST, id(1), id(2)]) h = go(h, { do: 'vote', id: who, round: 1, table: at }, who);
    assert.equal(h.room.stage.at, 'won');
    assert.deepEqual(h.room.stage.winners, [at]);
    assert.ok(h.room.stage.table.every(t => h.room.players.some(p => p.id === t.by)), 'every card still has somebody to show beside it');
  });
  test('somebody who comes in the middle plays from the next round', () => {
    for (const game of ['happened', 'potluck']) {
      const next = stream(4);
      let h = go(room(game, 1), { do: 'start' }, HOST);
      const wait = h.room.players.length; // (Potluck has filled the empty chair with a pal)
      h = go(h, { do: 'join', id: id(5), pal: 'lion' }, id(5));
      assert.equal(h.room.players.length, wait + 1);
      const first = game === 'potluck' ? { do: 'lay', id: id(5), round: 1, card: 0 } : { do: 'pick', id: id(5), round: 1, option: 0 };
      assert.equal(step(h, first, id(5), deal), h, 'not in this round');
      const { at } = h.room.stage;
      for (const who of ids(h).filter(x => x !== id(5))) h = go(h, move(h, who, next), who);
      assert.notEqual(h.room.stage.at, at, 'and nobody waits for them');
      while (h.room.round === 1) h = go(h, { do: 'next' }, HOST);
      if (game === 'potluck') assert.equal(h.room.hands[id(5)].length, HAND);
      assert.notEqual(step(h, { ...first, round: 2 }, id(5), deal), h);
    }
  });
  test('a phone that has gone quiet is not waited for, and can come back in the same round', () => {
    let h = go(room('happened', 2), { do: 'start' }, HOST);
    h = go(h, { do: 'here', id: id(0), here: false }, HOST);
    h = go(h, { do: 'pick', id: HOST, round: 1, option: 0 }, HOST);
    assert.equal(h.room.stage.at, 'ask');
    h = go(h, { do: 'here', id: id(0), here: true }, HOST);
    h = go(h, { do: 'pick', id: id(1), round: 1, option: 0 }, id(1));
    assert.equal(h.room.stage.at, 'ask', 'they are back, so they get their turn');
    h = go(h, { do: 'pick', id: id(0), round: 1, option: 0 }, id(0));
    assert.equal(h.room.stage.at, 'shown');
    assert.equal(step(h, { do: 'here', id: HOST, here: false }, HOST), h, 'the host is always here');
  });
  test('pages that are let go by are counted for each person who is there, until they tap something again', () => {
    let h = go(room('potluck', 3), { do: 'start' }, HOST);
    h = go(h, { do: 'here', id: id(2), here: false }, HOST);
    const next = stream(9);
    const page = (...who) => {
      for (const x of who) h = go(h, move(h, x, next), x);
      const { at } = h.room.stage;
      if (at === 'lay' || at === 'vote') h = go(h, { do: 'next', late: true }, HOST);
      return [HOST, id(0), id(1), id(2)].map(x => h.missed[x] ?? 0);
    };
    assert.deepEqual(page(HOST, id(0)), [0, 0, 1, 0]);
    assert.deepEqual(page(HOST, id(0)), [0, 0, 2, 0], 'the cards, and then the votes');
    h = go(h, { do: 'next' }, HOST);
    assert.deepEqual(page(HOST), [0, 1, 3, 0]);
    assert.deepEqual(page(HOST, id(1)), [0, 2, 0, 0], 'somebody is back from the kitchen');
    h = go(h, { do: 'next' }, HOST);
    h = go(h, move(h, HOST, next), HOST);
    h = go(h, { do: 'next' }, HOST);
    assert.equal(h.missed[id(0)], 2, 'the host did not wait, so nobody let anything go by');
    h = go(h, { do: 'here', id: id(0), here: false }, HOST);
    h = go(h, { do: 'here', id: id(0), here: true }, HOST);
    assert.equal(h.missed[id(0)], 0, 'a phone that was locked and is not any more is in somebody\u2019s hand');
    assert.ok(!('missed' in seen(h)), 'nobody else is ever told');
  });
  test('somebody who left can come back with their points', () => {
    let h = go(room('happened', 2), { do: 'start' }, HOST);
    const a = h.room.stage.ask.answer;
    for (const who of ids(h)) h = go(h, { do: 'pick', id: who, round: 1, option: a }, who);
    const had = scoreOf(h, id(0));
    assert.ok(had > 0);
    h = go(h, { do: 'leave', id: id(0) }, id(0));
    h = go(h, { do: 'join', id: id(0), pal: 'lamb' }, id(0));
    h = go(h, { do: 'next' }, HOST);
    assert.equal(scoreOf(h, id(0)), had);
    assert.ok(h.room.players.find(p => p.id === id(0)).here);
  });
  test('in a full room a friend gets the place of a pal, or of somebody whose phone has gone', () => {
    const came = h => go(h, { do: 'join', id: id('late'), pal: 'dove' }, id('late'));
    const fill = h => {
      while (h.room.players.length < ROOM_MAX) h = go(h, { do: 'pal+' }, HOST);
      return h;
    };
    // round the fire: the pal goes home, and its colour is free
    let h = came(fill(room('happened', 5)));
    assert.equal(h.room.players.length, ROOM_MAX);
    assert.deepEqual([h.room.players.filter(p => p.bot).length, h.room.players.at(-1).id], [1, id('late')]);
    assert.equal(new Set(h.room.players.map(p => p.tint)).size, ROOM_MAX);
    // in the middle of a round nobody waits for the pal that went, and the friend plays from the next one
    h = go(fill(room('happened', 5)), { do: 'start' }, HOST);
    const people = ids(h).filter(who => !who.startsWith('pal'));
    for (const who of people) h = go(h, { do: 'pick', id: who, round: 1, option: 0 }, who);
    assert.equal(h.room.stage.at, 'ask', 'two pals are still thinking');
    h = came(h);
    assert.ok(h.room.players.some(p => p.id === id('late')) && h.room.players.length === ROOM_MAX);
    const other = h.room.players.find(p => p.bot).id;
    h = go(h, { do: 'pick', id: other, round: 1, option: 0 }, other);
    assert.equal(h.room.stage.at, 'shown', 'and the pal that has gone is not waited for');
    assert.ok(go(h, { do: 'next' }, HOST).playing.includes(id('late')));
    // with seven friends round the fire it is the one whose phone has gone, and nobody who is there is ever put out
    h = room('happened', ROOM_MAX - 1);
    assert.equal(came(h), h);
    h = came(go(h, { do: 'here', id: id(2), here: false }, HOST));
    assert.ok(!ids(h).includes(id(2)) && ids(h).includes(id('late')) && h.room.players.length === ROOM_MAX);
    // somebody who has left the game already is the first to make room
    h = go(go(fill(room('happened', 5)), { do: 'start' }, HOST), { do: 'leave', id: id(1) }, id(1));
    h = came(h);
    assert.deepEqual([ids(h).includes(id(1)), h.room.players.filter(p => p.bot).length], [false, 2]);
    // a pal never takes anybody's place
    h = fill(room('happened', 5));
    assert.equal(go(h, { do: 'pal+' }, HOST), h);
  });

  test('when the host leaves it is over', () => {
    let h = go(room('happened', 2), { do: 'start' }, HOST);
    h = go(h, { do: 'leave', id: HOST }, HOST);
    assert.equal(h.over, true);
    assert.equal(step(h, { do: 'pick', id: id(0), round: 1, option: 0 }, id(0), deal), h);
  });
  test('pals can be asked in and sent away again, and Potluck fills its empty chairs', () => {
    let h = newRoom({ code: '', game: 'potluck', host: HOST, pal: 'lion', seed: 9 });
    h = go(h, { do: 'pal+' }, HOST);
    h = go(h, { do: 'pal+' }, HOST);
    assert.equal(h.room.players.filter(p => p.bot).length, 2);
    assert.equal(new Set(h.room.players.map(p => p.pal)).size, 3, 'each a different kind');
    h = go(h, { do: 'pal-', id: h.room.players[1].id }, HOST);
    assert.equal(h.room.players.length, 2);
    h = go(h, { do: 'pal+' }, HOST);
    assert.equal(new Set(ids(h)).size, 3, 'no id is ever used twice');
    h = go(h, { do: 'pal-', id: ids(h)[2] }, HOST);
    h = go(h, { do: 'start' }, HOST);
    assert.equal(h.room.players.length, 3);
    assert.ok(Object.values(h.room.hands).every(c => c.length === HAND));
    h = go(h, { do: 'pal-', id: ids(h)[1] }, HOST);
    assert.equal(h.room.players.find(p => p.id === ids(h)[1]).here, false);
  });
});

describe('a pal that is poked', () => {
  const hops = h => h.room.players.map(p => p.hops ?? 0);
  test('hops in the lobby and on the last page, for its own person, and nowhere else', () => {
    let h = room('happened', 2);
    h = go(h, { do: 'hop', id: id(0) }, id(0));
    h = go(h, { do: 'hop', id: id(0) }, id(0));
    h = go(h, { do: 'hop', id: HOST }, HOST);
    assert.deepEqual(hops(h), [1, 2, 0]);
    assert.equal(step(h, { do: 'hop', id: id(0) }, id(1), deal), h, 'not for somebody else');
    assert.equal(step(h, { do: 'hop', id: id(9) }, id(9), deal), h, 'nor for somebody who is not here');
    h = go(h, { do: 'start' }, HOST);
    assert.deepEqual(hops(h), [0, 0, 0], 'a game begins with everybody sitting still');
    assert.equal(step(h, { do: 'hop', id: id(0) }, id(0), deal), h, 'not in the middle of a game');
    for (let i = 0; i < 60 && h.room.stage.at !== 'end'; i++) h = go(h, { do: 'next' }, HOST);
    h = go(h, { do: 'hop', id: id(1) }, id(1));
    assert.deepEqual(hops(h), [0, 0, 1], 'one more');
    for (const act of [{ do: 'again' }, { do: 'game', game: 'emoji' }]) assert.deepEqual(hops(go(h, act, HOST)), [0, 0, 0]);
  });
  test('the count goes round and round, and can always be sent', () => {
    let h = room('happened', 1);
    for (let i = 0; i < 1005; i++) h = step(h, { do: 'hop', id: id(0) }, id(0), deal);
    assert.equal(h.room.players[1].hops, 6);
    assert.equal(readRoom(JSON.parse(JSON.stringify(seen(h))), 'KTRW', id(0)).players[1].hops, 6);
  });
});

describe('Potluck\u2019s cards', () => {
  test('no card is in two hands, or comes twice in one game, as long as there are enough', () => {
    const next = stream(8);
    let h = go(room('potluck', 7), { do: 'start' }, HOST);
    const laid = [];
    while (h.room.stage.at !== 'end') {
      if (h.room.stage.at === 'lay') {
        const held = Object.values(h.room.hands).flat();
        assert.equal(held.length, 8 * HAND);
        assert.equal(new Set([...held, ...laid]).size, held.length + laid.length, 'all different, and none of them laid before');
      }
      if (h.room.stage.at === 'won') h = go(h, { do: 'next' }, HOST);
      else {
        for (const who of ids(h)) h = go(h, move(h, who, next), who);
        if (h.room.stage.at === 'vote') laid.push(...h.room.stage.table.map(t => t.card));
      }
    }
    assert.equal(laid.length, 40);
  });
  test('with only a few cards it still goes round, and nobody holds the same one twice', () => {
    for (const n of [1, 3, 7, 20]) {
      const few = { ...POOLS, potcard: POOLS.potcard.slice(0, n) };
      const next = stream(n);
      let h = room('potluck', 4);
      h = step(h, { do: 'start' }, HOST, (game, seed, avoid) => dealFrom(few, game, seed, avoid));
      for (let i = 0; i < 100 && h.room.stage.at !== 'end'; i++) {
        if (h.room.stage.at === 'lay') for (const hand of Object.values(h.room.hands)) assert.ok(new Set(hand).size === hand.length && hand.length === Math.min(n, HAND), `${n} cards: ${hand}`);
        if (h.room.stage.at === 'won') h = step(h, { do: 'next' }, HOST);
        else for (const who of ids(h)) h = step(h, move(h, who, next), who);
      }
      assert.equal(h.room.stage.at, 'end');
    }
  });
});

describe('what is sent out', () => {
  test('never holds the answer, the clues to come, the next questions, or whose card is whose, before its time', () => {
    for (const game of GAMES) {
      const next = stream(21);
      let h = go(room(game, 3), { do: 'start' }, HOST);
      let guard = 0;
      while (h.room.stage.at !== 'end' && ++guard < 100) {
        const out = JSON.stringify(seen(h));
        const { stage, round } = h.room;
        const { deck } = h;
        // nothing of any later round, in any stage
        for (const ask of deck.asks.slice(round)) {
          if (game !== 'whoami') assert.ok(!out.includes(ask.text), 'a question that has not come yet');
          for (const line of ask.lines ?? []) assert.ok(!out.includes(line));
          if (game === 'whoami' || game === 'emoji') assert.ok(!out.includes(ask.options[ask.answer]));
        }
        for (const line of deck.lines.slice(round)) assert.ok(!out.includes(line));
        if (deck.truth) assert.ok(!out.includes(deck.truth));
        assert.ok(!('deck' in seen(h)) && !('seed' in seen(h)) && !('pile' in seen(h)));
        if (stage.at === 'ask') {
          const ask = seen(h).stage.ask;
          assert.deepEqual(Object.keys(ask).filter(k => !['show', 'text', 'options', 'lines'].includes(k)), []);
          for (const held of [stage.ask.why, stage.ask.ref, ...(stage.ask.then ?? [])].filter(Boolean)) assert.ok(!out.includes(held), held);
          if (game === 'whoami') assert.equal(ask.lines.length, 1);
        }
        if (stage.at === 'vote') {
          assert.ok(seen(h).stage.table.every(t => t.by === ''));
          assert.ok(stage.table.every(t => t.by !== ''), 'the host still knows');
        }
        if (stage.at === 'shown' || stage.at === 'won') h = go(h, { do: 'next' }, HOST);
        else for (const who of ids(h)) h = go(h, move(h, who, next), who);
      }
    }
  });
  test('once the answer is out, everything that goes with it is there', () => {
    for (const game of QUIZ) {
      let h = go(room(game, 2), { do: 'start' }, HOST);
      h = go(h, { do: 'next' }, HOST);
      const { ask, gained, picks } = seen(h).stage;
      assert.ok(Number.isInteger(ask.answer) && ask.why && ask.ref && gained && picks);
      if (game === 'whoami') assert.equal(ask.lines.length, 5);
    }
  });
});

/* ------------------------------ decks and pals ------------------------------ */

describe('decks', () => {
  test('the same seed deals the same game, and another seed another', () => {
    for (const game of GAMES) {
      assert.deepEqual(deal(game, 4, []), deal(game, 4, []));
      assert.notDeepEqual(deal(game, 4, []), deal(game, 5, []));
    }
  });
  test('the right number of each, none of them twice, and the right answer is where it says', () => {
    for (let seed = 0; seed < 40; seed++) {
      for (const game of QUIZ) {
        const { asks } = deal(game, seed, []);
        assert.equal(asks.length, ROUNDS[game]);
        assert.equal(new Set(asks.map(a => a.text + (a.lines ?? []).join())).size, asks.length);
        for (const a of asks) {
          assert.ok(a.answer >= 0 && a.answer < a.options.length);
          assert.equal(new Set(a.options).size, a.options.length);
          if (game === 'whoami') assert.equal(POOLS.who.find(w => w.name === a.options[a.answer]).clues[0], a.lines[0], 'the name the clues are about');
          if (game === 'happened') assert.deepEqual(a.options, [...HAPPENED]);
        }
      }
      const { lines, cards } = deal('potluck', seed, []);
      assert.equal(new Set(lines).size, ROUNDS.potluck);
      assert.equal(new Set(cards).size, POOLS.potcard.length);
      assert.equal(deal('crossroads', seed, []).asks.length, 3);
    }
  });
  test('the right answer is not always in the same place, and lines are true about half of the time', () => {
    const at = [0, 0, 0, 0];
    const yes = [];
    for (let seed = 0; seed < 200; seed++) {
      for (const a of deal('emoji', seed, []).asks) at[a.answer]++;
      yes.push(deal('happened', seed, []).asks.filter(a => a.answer === 0).length);
    }
    assert.ok(Math.min(...at) > 220, `spread over the four places: ${at}`);
    assert.deepEqual([...new Set(yes)].sort(), [3, 4, 5]);
  });
  test('a small pool gives a shorter game, and an empty one gives none', () => {
    for (const [game, kind] of [['whoami', 'who'], ['happened', 'fact'], ['emoji', 'emoji'], ['potluck', 'potline']]) {
      const few = { ...POOLS, [kind]: POOLS[kind].slice(0, 2) };
      let h = step(room(game, 2), { do: 'start' }, HOST, (g, seed, avoid) => dealFrom(few, g, seed, avoid));
      assert.equal(h.room.rounds, 2, game);
      for (let i = 0; i < 20 && h.room.stage.at !== 'end'; i++) h = step(h, { do: 'next' }, HOST);
      assert.equal(h.room.stage.at, 'end');
      // everything has been used: it all comes round again rather than nothing
      h = step(h, { do: 'again' }, HOST, (g, seed, avoid) => dealFrom(few, g, seed, avoid));
      assert.equal(h.room.rounds, 2);
      const none = room(game, 2);
      assert.equal(step(none, { do: 'start' }, HOST, (g, seed, avoid) => dealFrom({ ...POOLS, [kind]: [] }, g, seed, avoid)), none);
    }
  });
  test('the puzzles that come with the app deal a full game of each kind, and every page of every one of them can be sent', () => {
    const real = { who: BUILT_IN.who, fact: BUILT_IN.fact, emoji: BUILT_IN.emoji, potline: BUILT_IN.potline, potcard: BUILT_IN.potcard, road: BUILT_IN.road };
    for (const game of GAMES) assert.ok(dealFrom(real, game, 1), game);
    const bad = [];
    const next = stream(77);
    /** One puzzle by itself, played to the end, each page read as a guest's phone reads it. */
    const play = (game, pools, what) => {
      let h = step(room(game, 2), { do: 'start' }, HOST, (g, seed, avoid) => dealFrom(pools, g, seed, avoid));
      for (let i = 0; i < 20 && h.room.stage.at !== 'end'; i++) {
        if (!readRoom(JSON.parse(JSON.stringify(seen(h))), 'KTRW', id(0))) bad.push(`${what}: ${JSON.stringify(seen(h).stage)}`);
        if (h.room.stage.at === 'shown' || h.room.stage.at === 'won') h = step(h, { do: 'next' }, HOST);
        else if (h.room.stage.at === 'ask' && h.clues < (h.room.stage.ask.lines?.length ?? 0) && game === 'whoami') h = step(h, { do: 'clue' }, HOST);
        else for (const who of ids(h)) h = step(h, move(h, who, next), who);
      }
      assert.equal(h.room.stage.at, 'end');
      if (!readRoom(JSON.parse(JSON.stringify(seen(h))), 'KTRW', id(0))) bad.push(`${what}: ${JSON.stringify(seen(h).stage)}`);
    };
    for (const w of real.who) play('whoami', { ...real, who: [w] }, w.name);
    for (const f of real.fact) play('happened', { ...real, fact: [f] }, f.say);
    for (const e of real.emoji) play('emoji', { ...real, emoji: [e] }, e.title);
    for (const r of real.road) for (let k = 0; k < 4; k++) play('crossroads', { ...real, road: [r] }, r.title);
    for (const l of real.potline) play('potluck', { ...real, potline: [l] }, l.line);
    for (let i = 0; i < real.potcard.length; i += 6) play('potluck', { ...real, potcard: real.potcard.slice(i, i + 6) }, `cards ${i}`);
    assert.deepEqual(bad, []);
  });
});

describe('pals', () => {
  const withPals = (game, seed, n = 3) => {
    let h = newRoom({ code: '', game, host: HOST, pal: 'dove', seed });
    for (let i = 0; i < n; i++) h = step(h, { do: 'pal+' }, HOST);
    return step(h, { do: 'start' }, HOST, deal);
  };
  test('they are right about six times in ten, and take a few seconds over it', () => {
    for (const game of QUIZ) {
      let right = 0;
      let all = 0;
      for (let seed = 0; seed < 700; seed++) {
        const h = withPals(game, seed * 7919);
        for (const t of turns(h)) {
          all++;
          if (t.act.option === h.room.stage.ask.answer) right++;
          assert.ok(t.at >= 1400 && t.at < SECONDS[game] * 1000, `${game}: ${t.at}`);
          assert.ok(t.act.option >= 0 && t.act.option < h.room.stage.ask.options.length);
        }
      }
      assert.equal(all, 2100);
      assert.ok(right / all > 0.55 && right / all < 0.66, `${game}: ${right / all}`);
    }
  });
  test('they read what there is to read before they choose: the cards on the table, and the start of a story', () => {
    for (let seed = 0; seed < 60; seed++) {
      for (const n of [2, 3, 7]) {
        let h = withPals('potluck', seed, n);
        for (const t of turns(h)) h = step(h, t.act, t.id, deal);
        h = step(h, { do: 'next' }, HOST);
        const cards = h.room.stage.table.map(t => t.card);
        const reading = readingTime(cards, h.room.stage.seconds).reduce((a, b) => a + b, 0);
        for (const t of turns(h)) assert.ok(t.at > reading && t.at < (SECONDS.vote - 4) * 1000, `${n} cards, read in ${reading}: ${t.at}`);
      }
      for (const t of turns(withPals('crossroads', seed))) assert.ok(t.at >= 9000 && t.at <= 24_000);
    }
  });
  test('what they will do can be done, is the same whenever it is asked, and is not done twice', () => {
    for (let seed = 0; seed < 60; seed++) {
      for (const game of GAMES) {
        let h = withPals(game, seed);
        for (let page = 0; page < 3 && h.room.stage.at !== 'shown' && h.room.stage.at !== 'won'; page++) {
          assert.deepEqual(turns(h), turns(h));
          const { at } = h.room.stage;
          for (let t = turns(h)[0]; t && h.room.stage.at === at; t = turns(h)[0]) {
            const after = step(h, t.act, t.id, deal);
            assert.notEqual(after, h, JSON.stringify(t));
            h = after;
          }
          assert.ok(h.room.players.every(p => p.here));
          if (h.room.stage.at === at) h = step(h, { do: 'next' }, HOST);
        }
      }
    }
  });
});

/* ------------------------------ a clock and a network that do as they are told ------------------------------ */

function makeClock() {
  let t = 1_000_000;
  let n = 0;
  const waiting = new Map();
  const clock = {
    now: () => t,
    after: (ms, run) => {
      const key = ++n;
      waiting.set(key, { at: t + ms, run });
      return () => waiting.delete(key);
    },
    left: () => waiting.size,
    /** Lets time go by. */
    run(ms) {
      const until = t + ms;
      for (;;) {
        let first = null;
        for (const [key, w] of waiting) if (w.at <= until && (!first || w.at < first[1].at || (w.at === first[1].at && key < first[0]))) first = [key, w];
        if (!first) break;
        waiting.delete(first[0]);
        t = Math.max(t, first[1].at);
        first[1].run();
      }
      t = until;
    },
    /** The phone sleeps: time goes by, and nothing runs until it is over. */
    sleep(ms) {
      t += ms;
    },
  };
  return clock;
}

/** The clock of one phone among others. While that phone sleeps nothing of its own runs, and what is due then runs when it wakes. */
function pocketClock(clock) {
  let due = null;
  return {
    now: clock.now,
    after: (ms, run) => {
      let off = false;
      const stop = clock.after(ms, () => (due ? due.push(() => off || run()) : run()));
      return () => {
        off = true;
        stop();
      };
    },
    sleep: () => void (due = []),
    wake: () => {
      const late = due;
      due = null;
      late.forEach(run => run());
    },
  };
}

/** Rooms with names, where everyone hears everyone else, more or less. */
function makeNet(clock, { lose = 0, double = 0, slow = 60, seed = 1 } = {}) {
  const next = stream(seed);
  const members = new Set();
  const log = [];
  const net = {
    lose,
    log,
    members,
    openWire: (code, on) => {
      const me = { code, on, up: false, woken: 0 };
      members.add(me);
      const connect = () =>
        clock.after(40, () => {
          if (!members.has(me) || net.cut) return;
          me.up = true;
          on.up();
        });
      connect();
      me.connect = connect;
      me.drop = () => ((me.up = false), on.down());
      return {
        send: (event, payload) => {
          if (!me.up || !members.has(me)) return;
          const text = JSON.stringify(payload);
          log.push({ code, event, payload: JSON.parse(text), size: text.length });
          for (const other of members) {
            if (other === me || other.code !== code) continue;
            const copies = next() < net.lose ? 0 : next() < double ? 2 : 1;
            for (let i = 0; i < copies; i++) clock.after(5 + next() * slow, () => other.up && members.has(other) && other.on.heard(event, JSON.parse(text)));
          }
        },
        wake: () => void me.woken++,
        close: () => void members.delete(me),
      };
    },
    /** For a host: the server gives each code to one room only (open_party in the migration). */
    hostWire: (code, on) => {
      if (![...members].some(m => m.code === code)) return net.openWire(code, on);
      net.refused = code;
      const off = clock.after(40, on.none);
      return { send() {}, wake() {}, close: off };
    },
  };
  return net;
}

/** One person's phone, as the screen sees it. */
function makePhone() {
  const phone = { status: 'finding', room: null, me: '', history: ['finding'] };
  phone.on = {
    onRoom: (r, me, up) => ((phone.room = r), (phone.me = me), (phone.up = up), phone.rooms?.push(r)),
    onStatus: s => ((phone.status = s), phone.history.push(s)),
  };
  return phone;
}
function party(clock, net, game = 'happened', guests = 0, seed = 3, hostClock = clock) {
  const host = makePhone();
  const roll = stream(seed + 100);
  host.live = hostLive({ game, pal: 'dove', seed, deal, openWire: net.hostWire, clock: hostClock, random: roll, ...host.on });
  for (let i = 0; i < 20 && host.status === 'finding'; i++) clock.run(500);
  assert.equal(host.status, 'in');
  const phones = [host];
  for (let i = 0; i < guests; i++) phones.push(come(clock, net, host.room.code));
  return phones;
}
function come(clock, net, code, pal = 'lion', sealer = makeSealer(GUEST_KEYS)) {
  const phone = makePhone();
  phone.sealer = sealer;
  phone.live = guestLive({ code, pal, sealer, openWire: net.openWire, ours, clock, ...phone.on });
  return phone;
}
/** The room as every phone should see it, whoever they are: everything but the others' cards. */
const common = r => JSON.parse(JSON.stringify({ ...r, hands: undefined }));
/** What this person might tap on the page that is up. They know which card is their own, as the screen does. */
const mine = (phone, next) => {
  const { stage, round, hands } = phone.room;
  if (stage.at === 'ask') return { do: 'pick', id: phone.me, round, option: Math.floor(next() * stage.ask.options.length) };
  if (stage.at === 'lay' && !stage.laid.includes(phone.me) && hands?.[phone.me]?.length) {
    const card = Math.floor(next() * hands[phone.me].length);
    phone.card = hands[phone.me][card];
    return { do: 'lay', id: phone.me, round, card };
  }
  const others = stage.at === 'vote' ? stage.table.flatMap((t, i) => (t.card === phone.card ? [] : [i])) : [];
  return others.length ? { do: 'vote', id: phone.me, round, table: others[Math.floor(next() * others.length)] } : null;
};

describe('live rooms', () => {
  test('a host and five guests see the same thing all the way through, over a good connection', () => {
    for (const game of GAMES) {
      const clock = makeClock();
      const net = makeNet(clock);
      const phones = party(clock, net, game, 5);
      const next = stream(6);
      clock.run(1500);
      for (const p of phones) assert.deepEqual([p.status, p.room.players.length], ['in', 6]);
      phones[0].live.act({ do: 'start' });
      let guard = 0;
      while (phones[0].room.stage.at !== 'end' && ++guard < 400) {
        for (const p of phones) {
          const act = mine(p, next);
          if (act && next() < 0.4) p.live.act(act);
        }
        clock.run(900);
        if (next() < 0.2) phones[0].live.act({ do: 'next' });
        clock.run(300);
        for (const p of phones) assert.deepEqual(common(p.room), common(phones[0].room), `${game}: after a moment everyone sees the same`);
      }
      assert.equal(phones[0].room.stage.at, 'end');
      phones.forEach(p => p.live.close());
      clock.run(1000); // (what was still on its way lands)
      assert.equal(clock.left(), 0, 'nothing is left running');
    }
  });

  test('messages get lost, doubled and mixed up, and everyone still ends up with the same', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const game = GAMES[seed % GAMES.length];
      const clock = makeClock();
      const net = makeNet(clock, { lose: 0.25, double: 0.3, slow: 900, seed });
      const phones = party(clock, net, game, 5, seed);
      const next = stream(seed + 50);
      clock.run(14_000);
      for (const p of phones) assert.equal(p.status, 'in', `seed ${seed}: everybody got in`);
      assert.equal(phones[0].room.players.length, 6);
      phones[0].live.act({ do: 'start' });
      const newest = phones.map(() => 0);
      let guard = 0;
      while (phones[0].room.stage.at !== 'end' && ++guard < 900) {
        for (const p of phones) {
          const act = mine(p, next);
          if (act && next() < 0.3) p.live.act(act);
        }
        clock.run(700);
        phones.forEach((p, i) => {
          if (!p.room) return;
          assert.ok(p.room.v >= newest[i], 'no phone ever goes back to an older room');
          newest[i] = p.room.v;
        });
      }
      assert.equal(phones[0].room.stage.at, 'end');
      net.lose = 0;
      clock.run(8000);
      for (const p of phones) assert.deepEqual(common(p.room), common(phones[0].room), `seed ${seed}, ${game}`);
      phones.forEach(p => p.live.close());
      clock.run(1000);
      assert.equal(clock.left(), 0);
    }
  });

  test('what a guest taps counts once, even when it has to be sent again, and shows on their own phone at once', () => {
    const clock = makeClock();
    const net = makeNet(clock, { double: 1 });
    const [host, guest] = party(clock, net, 'happened', 1);
    clock.run(1000);
    host.live.act({ do: 'start' });
    clock.run(500);
    net.lose = 1;
    guest.live.act({ do: 'pick', id: guest.me, round: 1, option: 1 });
    assert.equal(guest.room.stage.picks[guest.me], 1, 'at once');
    assert.equal(host.room.stage.picks[guest.me], undefined);
    clock.run(1500);
    net.lose = 0;
    clock.run(2500);
    assert.equal(host.room.stage.picks[guest.me], 1, 'it got there in the end');
    const v = host.room.v;
    clock.run(3000);
    assert.equal(host.room.v, v, 'and it was only done once');
  });

  test('everybody sees a pal hop, however wildly it is poked, and there are always keys left to play with', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const phones = party(clock, net, 'happened', 2);
    clock.run(1500);
    const poke = p => p.live.act({ do: 'hop', id: p.me });
    poke(phones[1]);
    clock.run(400);
    poke(phones[0]);
    clock.run(400);
    for (const p of phones) assert.deepEqual(phones.map(({ me }) => p.room.players.find(x => x.id === me).hops ?? 0), [1, 1, 0]);
    const said = () => net.log.filter(m => m.event === 'act' && m.payload.act.do === 'hop').length;
    const before = said();
    for (let i = 0; i < 600; i++) {
      poke(phones[1]);
      clock.run(100);
    }
    assert.ok(said() - before < 50, `${said() - before} hops sent in a minute of poking`);
    for (let i = 0; i < 6000; i++) {
      poke(phones[1]);
      clock.run(150);
    }
    assert.ok(phones[1].sealer.left() >= 299, `${phones[1].sealer.left()} keys left`);
    phones[0].live.act({ do: 'start' });
    clock.run(500);
    phones[1].live.act({ do: 'pick', id: phones[1].me, round: 1, option: 0 });
    clock.run(300);
    poke(phones[1]);
    clock.run(300);
    assert.equal(phones[0].room.stage.picks[phones[1].me], 0, 'and the game goes on as ever');
    assert.ok(phones[0].room.players.every(p => !p.hops));
  });

  test('a tap is sent until it gets there, for as long as the room is waiting for it', () => {
    for (const away of [3000, 10_000, 14_000]) {
      const clock = makeClock();
      const net = makeNet(clock);
      const [host, guest] = party(clock, net, 'potluck', 1);
      clock.run(1000);
      host.live.act({ do: 'start' });
      clock.run(500);
      assert.equal(guest.room.hands[guest.me].length, HAND);
      // what the guest says is lost, and what the host says arrives
      const hostWire = [...net.members][0];
      const { heard } = hostWire.on;
      hostWire.on.heard = () => {};
      guest.live.act({ do: 'lay', id: guest.me, round: 1, card: 2 });
      const laid = () => [guest.room.stage.laid.includes(guest.me), guest.room.hands[guest.me].length];
      assert.deepEqual(laid(), [true, HAND - 1]);
      clock.run(away);
      assert.deepEqual(laid(), [true, HAND - 1], 'the page does not take back what they did, as they cannot do it again');
      hostWire.on.heard = heard;
      clock.run(2600);
      assert.ok(host.room.stage.laid.includes(guest.me), `after ${away} ms`);
    }
  });

  test('once the room no longer waits for a tap it is not sent any more', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    clock.run(1000);
    host.live.act({ do: 'start' });
    clock.run(500);
    const hostWire = [...net.members][0];
    const { heard } = hostWire.on;
    hostWire.on.heard = (event, payload) => event !== 'act' && heard(event, payload);
    guest.live.act({ do: 'pick', id: guest.me, round: 1, option: 1 });
    clock.run(25_000);
    assert.equal(guest.room.stage.at, 'shown');
    const said = net.log.length;
    clock.run(5000);
    assert.equal(net.log.slice(said).filter(m => m.event === 'act').length, 0);
  });

  test('a friend who had nothing to do for a while is not taken for gone when the next question comes', () => {
    for (let quiet = 9500; quiet <= 13_000; quiet += 250) {
      const clock = makeClock();
      const net = makeNet(clock, { slow: 300, seed: quiet });
      const [host, guest] = party(clock, net, 'happened', 1);
      clock.run(1500);
      host.live.act({ do: 'start' });
      clock.run(1000);
      host.live.act({ do: 'pick', id: host.me, round: 1, option: 0 });
      guest.live.act({ do: 'pick', id: guest.me, round: 1, option: 0 });
      clock.run(quiet);
      assert.equal(host.room.stage.at, 'shown');
      host.rooms = [];
      guest.rooms = [];
      host.live.act({ do: 'next' });
      clock.run(6000);
      assert.deepEqual([host.room.stage.at, guest.room.stage.at], ['ask', 'ask']);
      for (const r of [...host.rooms, ...guest.rooms]) assert.ok(r.players.every(p => p.here), `after ${quiet} ms`);
    }
  });
  test('somebody who went away while an answer was up is not waited for long', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'whoami', 1);
    clock.run(1500);
    host.live.act({ do: 'start' });
    clock.run(1000);
    for (const p of [host, guest]) p.live.act({ do: 'pick', id: p.me, round: 1, option: 0 });
    clock.run(400);
    [...net.members][1].up = false;
    clock.run(12_000);
    host.live.act({ do: 'next' });
    clock.run(300);
    host.live.act({ do: 'pick', id: host.me, round: 2, option: 0 });
    clock.run(8000);
    assert.equal(host.room.stage.at, 'shown');
  });

  test('a host who shows the answer before everybody has tapped does not make the next questions shorter', () => {
    for (const game of ['whoami', 'happened', 'emoji']) {
      const clock = makeClock();
      const net = makeNet(clock);
      const [host] = party(clock, net, game, 1);
      clock.run(1500);
      host.live.act({ do: 'start' });
      for (let round = 1; round <= 3; round++) {
        clock.run(2500);
        host.live.act({ do: 'pick', id: host.me, round, option: 0 });
        clock.run(1000);
        if (round === 3) break;
        host.live.act({ do: 'next' });
        clock.run(1000);
        host.live.act({ do: 'next' });
      }
      clock.run((host.room.stage.seconds - 5) * 1000);
      assert.deepEqual([host.room.round, host.room.stage.at], [3, 'ask'], `${game}: the friend is still thinking`);
    }
  });

  test('a host who looks away for a moment takes nothing off the others\u2019 pages', () => {
    for (const away of [9000, 14_000, 25_000]) {
      const clock = makeClock();
      const net = makeNet(clock);
      const own = pocketClock(clock);
      const host = makePhone();
      host.live = hostLive({ game: 'whoami', pal: 'dove', seed: 3, deal, openWire: net.hostWire, clock: own, random: stream(5), ...host.on });
      clock.run(1000);
      const guest = come(clock, net, host.room.code);
      clock.run(1500);
      host.live.act({ do: 'start' });
      clock.run(5000);
      const hostWire = [...net.members][0];
      own.sleep();
      hostWire.up = false;
      for (let i = 0; i < away / 500; i++) {
        clock.run(500);
        assert.deepEqual([guest.status, guest.room?.stage.at], ['in', 'ask'], `${away} ms away`);
      }
      assert.equal(guest.room.gone, away > LOST_MS ? 'quiet' : undefined);
      // what they tap in the meantime still counts
      guest.live.act({ do: 'pick', id: guest.me, round: 1, option: 0 });
      assert.equal(guest.room.gone, away > LOST_MS ? 'quiet' : undefined);
      hostWire.up = true;
      own.wake();
      host.live.wake();
      clock.run(2500);
      assert.deepEqual([guest.status, guest.room.gone, host.room.stage.picks[guest.me]], ['in', undefined, 0]);
    }
  });

  test('the line on a question begins where the time is, and not at the start, for whoever gets to it late', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest, late] = party(clock, net, 'whoami', 2);
    clock.run(1500);
    const wire = [...net.members][2];
    wire.up = false;
    host.live.act({ do: 'start' });
    clock.run(300);
    assert.ok(guest.up < 400 && host.up < 50, `${host.up}, ${guest.up}`);
    clock.run(7700);
    wire.up = true;
    late.live.wake();
    clock.run(400);
    assert.equal(late.room.stage.at, 'ask');
    assert.ok(Math.abs(late.up - 8200) < 400, `${late.up} ms of it are over`);
    const again = come(clock, net, host.room.code);
    clock.run(1000);
    assert.ok(Math.abs(again.up - 8600) < 300, `${again.up} ms were over when they got in`);
  });

  test('a new page that one phone did not hear of comes again in less than a second', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    clock.run(4000);
    const wire = [...net.members][1];
    const { heard } = wire.on;
    let lost = 0;
    wire.on.heard = (event, payload) => (payload.room?.stage.at === 'ask' && !lost++ ? undefined : heard(event, payload));
    host.live.act({ do: 'start' });
    clock.run(1000);
    assert.deepEqual([lost > 0, guest.room.stage.at], [true, 'ask']);
  });

  test('the host is still in the chat where the letters were sent: a friend who types them waits, and is let in by themselves', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host] = party(clock, net, 'whoami');
    const [asleep] = [...net.members];
    asleep.up = false;
    const guest = come(clock, net, host.room.code);
    clock.run(13_000);
    assert.equal(guest.status, 'finding');
    asleep.up = true;
    clock.run(4000);
    assert.equal(guest.status, 'in');
  });

  test('a tap that waits for a host who is away is not said over and over as fast as at first', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'whoami', 1);
    clock.run(1000);
    host.live.act({ do: 'start' });
    clock.run(1500);
    const [asleep] = [...net.members];
    asleep.up = false;
    const from = net.log.length;
    guest.live.act({ do: 'pick', id: guest.me, round: 1, option: 0 });
    clock.run(20_000);
    const said = net.log.slice(from).filter(m => m.event === 'act').length;
    assert.ok(said >= 9 && said <= 13, `${said} times in twenty seconds`);
  });

  test('a code nobody answers to: "nobody", but not before a phone in another app has had time to come back', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const guest = come(clock, net, 'KTRW');
    clock.run(FIND_MS - 200);
    assert.equal(guest.status, 'finding');
    clock.run(400);
    assert.equal(guest.status, 'nobody');
    assert.equal(net.members.size, 0);
    assert.equal(clock.left(), 0);
  });

  test('no connection at all: "lost", for a guest and for a host', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    net.cut = true;
    const guest = come(clock, net, 'KTRW');
    const host = makePhone();
    host.live = hostLive({ game: 'emoji', pal: 'lamb', seed: 1, deal, openWire: net.openWire, clock, ...host.on });
    clock.run(12_000);
    assert.deepEqual([guest.status, host.status], ['lost', 'lost']);
    assert.equal(net.members.size + clock.left(), 0);
  });

  /** A phone's own clock, which can be stopped. What was due in the meantime comes all at once when it goes on. */
  function ownClock(clock) {
    let late = null;
    const own = {
      now: clock.now,
      after: (ms, run) => {
        let off = false;
        const stop = clock.after(ms, () => (late ? late.push(() => off || run()) : run()));
        return () => ((off = true), stop());
      },
      stop: () => void (late = []),
      go: () => {
        const all = late;
        late = null;
        all.forEach(run => run());
      },
    };
    return own;
  }

  test('a phone that is put away while it is still getting in goes on looking when it is back', () => {
    // somebody goes back to the chat to see whether the letters were right, or the phone rings
    for (const away of [7000, 12_000, 60_000]) {
      for (const before of [0, 60, 200]) {
        const clock = makeClock();
        const net = makeNet(clock);
        const [host] = party(clock, net, 'happened');
        const own = ownClock(clock);
        const guest = makePhone();
        guest.live = guestLive({ code: host.room.code, pal: 'lion', sealer: makeSealer(GUEST_KEYS), openWire: net.openWire, ours, clock: own, ...guest.on });
        const line = [...net.members].at(-1);
        clock.run(before);
        if (guest.status === 'in') continue;
        own.stop();
        net.cut = !(line.up = false); // (what is said meanwhile is not heard)
        clock.run(away);
        assert.deepEqual(guest.history, ['finding']);
        net.cut = false;
        line.connect();
        own.go();
        guest.live.wake();
        clock.run(3500);
        assert.deepEqual(guest.history, ['finding', 'in'], `put away for ${away} ms after ${before}`);
        guest.live.close();
        host.live.close();
      }
    }
  });

  test('a host who puts the phone away while a room is being opened finds it open when they are back', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const own = ownClock(clock);
    const host = makePhone();
    host.live = hostLive({ game: 'emoji', pal: 'lamb', seed: 1, deal, openWire: net.openWire, clock: own, ...host.on });
    clock.run(40);
    net.cut = true;
    own.stop();
    clock.run(20_000);
    net.cut = false;
    own.go();
    [...net.members][0].connect();
    clock.run(2500);
    assert.deepEqual(host.history, ['finding', 'in']);
    host.live.close();
  });

  test('a host who is there but does not open the door is a friend whose phone is asleep, and not a missing connection', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host] = party(clock, net, 'happened');
    const hostLine = [...net.members][0];
    hostLine.on = { ...hostLine.on, heard: () => {} }; // (it can be heard, and it hears nothing)
    const guest = come(clock, net, host.room.code);
    clock.run(13_000);
    assert.deepEqual(guest.history, ['finding', 'nobody']);
    assert.equal(net.members.size, 1);
  });

  test('a full room says so, and lets somebody in again when there is a place', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const phones = party(clock, net, 'happened', ROOM_MAX - 1);
    clock.run(4000);
    assert.equal(phones[0].room.players.length, ROOM_MAX);
    const late = come(clock, net, phones[0].room.code);
    clock.run(3500);
    assert.equal(late.status, 'full');
    for (let i = 0; i < 40; i++) {
      late.live.close();
      late.live = come(clock, net, phones[0].room.code, 'dove', late.sealer).live;
      clock.run(1000);
    }
    phones[3].live.close();
    clock.run(500);
    const again = come(clock, net, phones[0].room.code, 'dove', late.sealer);
    clock.run(1500);
    assert.equal(again.status, 'in');
  });

  test('a friend at the door of a room full of pals, or of phones that are gone, is let in', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const phones = party(clock, net, 'happened', 3);
    clock.run(1500);
    for (let i = 0; i < 9; i++) phones[0].live.act({ do: 'pal+' });
    clock.run(300);
    assert.equal(phones[1].room.players.length, ROOM_MAX);
    const late = come(clock, net, phones[0].room.code);
    clock.run(1500);
    assert.deepEqual([late.status, phones[0].room.players.length, phones[0].room.players.filter(p => p.bot).length], ['in', ROOM_MAX, 3]);
    // what they tap counts like anybody else's
    phones[0].live.act({ do: 'start' });
    clock.run(300);
    late.live.act({ do: 'pick', id: late.me, round: 1, option: 1 });
    clock.run(300);
    assert.equal(phones[0].room.stage.picks[late.me], 1);
    // somebody's app is closed for good, and they open it again as somebody new, each time the same
    for (let i = 0; i < 9; i++) {
      const line = [...net.members].at(-1);
      line.up = false;
      net.members.delete(line);
      const again = come(clock, net, phones[0].room.code);
      clock.run(1500);
      assert.equal(again.status, 'in', `opened again for the ${i + 1}. time`);
      clock.run(30_000);
    }
  });

  test('the host closes the room: the others know at once, and nothing is left behind', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const phones = party(clock, net, 'happened', 3);
    clock.run(1500);
    phones[0].live.close();
    clock.run(300);
    assert.deepEqual(phones.slice(1).map(p => p.status), ['closed', 'closed', 'closed']);
    clock.run(9000);
    assert.equal(net.members.size + clock.left(), 0);
  });

  /** A room at its last page: everybody has tapped, or the host has gone on without them. */
  function atTheEnd(clock, net, guests = 1, hostClock = clock) {
    const phones = party(clock, net, 'happened', guests, 3, hostClock);
    clock.run(1500);
    phones[0].live.act({ do: 'start' });
    for (let n = 0; n < 40 && phones[0].room.stage.at !== 'end'; n++) {
      clock.run(400);
      phones[0].live.act({ do: 'next' });
    }
    clock.run(400);
    assert.deepEqual(phones.map(p => p.room.stage.at), phones.map(() => 'end'));
    return phones;
  }

  test('the host goes home from the last page: the scores stay up for everybody else, and nothing is left running', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, ...guests] = atTheEnd(clock, net, 2);
    const scores = guests.map(g => g.room.players);
    host.live.close();
    clock.run(300);
    assert.deepEqual(guests.map(g => [g.status, g.room.gone]), [['in', 'home'], ['in', 'home']]);
    const said = net.log.length;
    guests[0].live.act({ do: 'hop', id: guests[0].me });
    clock.run(100);
    assert.ok(!net.log.slice(said).some(m => m.event === 'act'), 'there is nobody to hop for');
    clock.run(60_000);
    assert.deepEqual(guests.map(g => [g.status, g.room.stage.at]), [['in', 'end'], ['in', 'end']]);
    assert.deepEqual(guests.map(g => g.room.players), scores);
    assert.equal(net.members.size + clock.left(), 0);
  });

  test('the host\u2019s phone goes dark on the last page: the scores stay, and when it is back the evening goes on', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = atTheEnd(clock, net);
    const hostWire = [...net.members][0];
    hostWire.drop();
    clock.run(LOST_MS + 2000);
    assert.deepEqual([guest.status, guest.room.stage.at, guest.room.gone], ['in', 'end', 'quiet']);
    hostWire.connect();
    clock.run(4500);
    assert.deepEqual([guest.status, guest.room.gone], ['in', undefined], 'nobody says any more that the host has gone');
    host.live.act({ do: 'again' });
    clock.run(600);
    assert.notEqual(guest.room.stage.at, 'end');
    assert.equal(guest.room.stage.at, host.room.stage.at);
  });

  test('the host is away for a good while between two games: whoever stayed on the last page comes along into the next one', () => {
    for (const minutes of [1.5, 4, 10, 25]) {
      const clock = makeClock();
      const net = makeNet(clock);
      const pocket = pocketClock(clock);
      const [host, guest] = atTheEnd(clock, net, 1, pocket);
      const hostWire = [...net.members][0];
      pocket.sleep();
      hostWire.up = false; // what is sent to it is gone, and it says nothing
      clock.run(minutes * 60_000);
      assert.deepEqual([guest.status, guest.room.gone], ['in', 'quiet'], `${minutes} minutes`);
      hostWire.up = true;
      pocket.wake();
      host.live.wake();
      clock.run(6000);
      host.live.act({ do: 'again' });
      clock.run(1000);
      assert.deepEqual([guest.room.gone, guest.room.stage.at], [undefined, host.room.stage.at], `${minutes} minutes`);
    }
  });

  test('a host who never comes back is not listened for any longer than a room can live', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [, guest] = atTheEnd(clock, net);
    [...net.members][0].drop();
    clock.run((IDLE_MINUTES + 2) * 60_000);
    assert.equal(guest.status, 'lost', 'which offers to look for it again');
    assert.equal(clock.left(), 0);
  });

  test('a server that will not open a room to anybody is not taken for a lost connection', () => {
    const clock = makeClock();
    const shut = (_code, on) => (clock.after(20, () => on.shut()), { send() {}, wake() {}, close() {} });
    const host = makePhone();
    host.live = hostLive({ game: 'happened', pal: 'dove', seed: 1, deal, openWire: shut, clock, ...host.on });
    const guest = makePhone();
    guest.live = guestLive({ code: 'KTRW', pal: 'lion', sealer: makeSealer(GUEST_KEYS), openWire: shut, ours, clock, ...guest.on });
    clock.run(400);
    assert.deepEqual([host.status, guest.status], ['shut', 'shut']);
    assert.equal(clock.left(), 0);
  });

  test('the host\u2019s phone goes quiet: the page waits for it, then the room is lost, and found again when it is back', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    clock.run(1500);
    host.live.act({ do: 'start' });
    clock.run(1000);
    const hostWire = [...net.members][0];
    hostWire.drop();
    clock.run(LOST_MS - 3500);
    assert.deepEqual([guest.status, guest.room.gone], ['in', undefined]);
    clock.run(4500);
    assert.deepEqual([guest.status, guest.room.gone], ['in', 'quiet']);
    clock.run(3000);
    assert.equal(host.status, 'lost', 'the host is told too, and the game waits');
    const at = host.room.v;
    clock.run(HOLD_MS);
    assert.equal(guest.status, 'lost');
    assert.equal(host.room.v, at);
    hostWire.connect();
    clock.run(4500);
    assert.deepEqual([host.status, guest.status], ['in', 'in']);
    assert.deepEqual(common(guest.room), common(host.room));
    assert.ok(host.room.players.every(p => p.here));
    // and when nobody comes back it is over for good
    hostWire.drop();
    clock.run(240_000);
    assert.equal(net.members.size + clock.left(), 0);
  });

  test('a guest whose phone was locked misses nothing for good', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest, other] = party(clock, net, 'whoami', 2);
    clock.run(1500);
    host.live.act({ do: 'start' });
    clock.run(500);
    const asleep = [...net.members][1];
    asleep.up = false; // what is sent to it is gone, and it says nothing
    clock.run(15_000);
    assert.equal(host.room.players.find(p => p.id === guest.me).here, false, 'the others stop waiting');
    host.live.act({ do: 'pick', id: host.me, round: host.room.round, option: 0 });
    other.live.act({ do: 'pick', id: other.me, round: other.room.round, option: 0 });
    clock.run(300);
    asleep.up = true;
    guest.live.wake();
    clock.run(600);
    assert.equal(asleep.woken, 1);
    assert.equal(guest.status, 'in');
    assert.deepEqual(common(guest.room), common(host.room));
    assert.ok(host.room.players.find(p => p.id === guest.me).here);
  });

  test('somebody who was away so long that the game went on without them is let in again by itself', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    clock.run(1500);
    const asleep = [...net.members][1];
    asleep.up = false;
    clock.run(LOST_MS + HOLD_MS + 5000);
    assert.equal(guest.status, 'lost');
    assert.equal(host.room.players[1].here, false);
    host.live.act({ do: 'start' });
    clock.run(300);
    assert.equal(host.room.players.length, 1, 'nobody who is away is taken along into a new game');
    asleep.up = true;
    clock.run(4000);
    assert.deepEqual([guest.status, host.room.players.length, guest.me], ['in', 2, host.room.players[1].id]);
    clock.run(5 * 60_000);
    assert.equal(guest.status, 'in');
  });

  test('somebody who drops out and types the code again has their place and their points', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    clock.run(1500);
    host.live.act({ do: 'start' });
    clock.run(600);
    for (let option = 0; option < 1; option++) {
      host.live.act({ do: 'pick', id: host.me, round: 1, option: 0 });
      guest.live.act({ do: 'pick', id: guest.me, round: 1, option: 1 });
    }
    clock.run(600);
    const points = host.room.players.map(p => p.score);
    assert.ok(points[0] + points[1] === 150);
    guest.live.close();
    clock.run(300);
    const again = come(clock, net, host.room.code, 'lion', guest.sealer);
    clock.run(900);
    assert.equal(again.status, 'in');
    assert.deepEqual(again.room.players.map(p => p.score), points);
  });

  test('a code that is in use is left alone', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [first] = party(clock, net, 'happened', 0, 42);
    const [second] = party(clock, net, 'happened', 0, 42); // (the same dice, so it tries the same code first)
    assert.deepEqual([first.status, second.status], ['in', 'in']);
    assert.equal(net.refused, first.room.code, 'it was asked for, and the server said no');
    assert.notEqual(first.room.code, second.room.code);
    assert.equal(net.members.size, 2);
  });

  test('a room that nobody touches for half an hour is closed', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    clock.run((IDLE_MINUTES - 1) * 60_000);
    assert.deepEqual([host.status, guest.status], ['in', 'in']);
    clock.run(2 * 60_000);
    assert.deepEqual([host.status, guest.status], ['out', 'closed']);
    assert.equal(net.members.size + clock.left(), 0);
  });

  test('a phone that was put down on the sofa does not keep the whole room waiting round after round', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest, sofa] = party(clock, net, 'happened', 2);
    clock.run(1500);
    host.live.act({ do: 'start' });
    const took = [];
    for (let round = 1; round <= 6; round++) {
      clock.run(400);
      assert.deepEqual([host.room.stage.at, host.room.round], ['ask', round]);
      const from = clock.now();
      const tap = p => p.live.act({ do: 'pick', id: p.me, round, option: 0 });
      clock.run(2000);
      tap(host);
      tap(guest);
      if (round === 5) {
        // they pick it up again
        clock.run(3000);
        tap(sofa);
      }
      while (host.room.stage.at === 'ask') clock.run(100);
      took.push(Math.round((clock.now() - from) / 1000));
      assert.ok(host.room.players.every(p => p.here), 'the screen stays on, so nobody can tell');
      clock.run(1000);
      host.live.act({ do: 'next' });
    }
    const [one, two, three, four, five, six] = took;
    assert.ok(one >= 19 && two >= 19, `at first everybody waits: ${took}`);
    assert.ok(three >= 5 && three <= 8 && four === three, `and then only for a moment: ${took}`);
    assert.equal(five, 5);
    assert.ok(six >= 19, `somebody who is back is waited for again: ${took}`);
  });

  test('pals play along in a live room, and a whole room is small enough to send', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const phones = party(clock, net, 'potluck', 1);
    clock.run(1000);
    for (let i = 0; i < 9; i++) phones[0].live.act({ do: 'pal+' });
    clock.run(300);
    assert.equal(phones[1].room.players.length, ROOM_MAX);
    phones[0].live.act({ do: 'start' });
    clock.run(15 * 60_000);
    assert.equal(phones[1].room.stage.at, 'end');
    assert.ok(phones[1].room.players.filter(p => p.bot).some(p => p.score > 0));
    assert.ok(Math.max(...net.log.map(m => m.size)) < 8000, 'a few thousand letters at most');
  });
});

describe('strangers on the channel', () => {
  const FAKE = (r, more) => ({ ...r, v: r.v + 50, stage: { at: 'lay', line: 'Something nobody in this app wrote is ____.', laid: [], seconds: 30 }, ...more });
  /** Somebody with no app, who hears everything and says what they like. */
  function stranger(clock, net, code) {
    const heard = [];
    const s = { heard };
    const wire = net.openWire(code, { up() {}, down() {}, heard: (event, payload) => (heard.push({ event, payload }), s.onHear?.(event, payload)) });
    s.say = wire.send;
    return s;
  }

  test('cannot put words on anybody\u2019s screen, with the host\u2019s old keys or with keys of their own', () => {
    const clock = makeClock();
    const net = makeNet(clock, { slow: 0 }); // (one server, which hands everything on in the order it came)
    const phones = party(clock, net, 'happened', 2);
    const bad = stranger(clock, net, phones[0].room.code);
    clock.run(8000);
    const last = bad.heard.filter(m => m.event === 'room').pop().payload;
    const own = makeSealer(50);
    bad.onHear = (event, payload) => {
      if (event !== 'room') return;
      bad.say('room', { ...payload, room: FAKE(payload.room) }); // the key that has just been used
      bad.say('room', { n: payload.n + 1, key: payload.key, room: FAKE(payload.room) });
      bad.say('bye', { n: payload.n, key: payload.key });
    };
    for (let i = 0; i < 20; i++) {
      bad.say('room', { ...last, room: FAKE(last.room) });
      bad.say('room', { ...own.next(), room: FAKE(last.room) });
      bad.say('room', { ...own.next(), room: FAKE(last.room, { host: own.id, players: [{ id: own.id, pal: 'lamb', tint: 0, score: 0, here: true }] }) });
      bad.say('bye', { ...own.next() });
      bad.say('bye', {});
      clock.run(700);
      for (const p of phones) assert.equal(p.room.stage.at, 'lobby');
    }
    phones[0].live.act({ do: 'start' });
    clock.run(3000);
    for (const p of phones) {
      assert.deepEqual(p.history, ['finding', 'in']);
      assert.ok(!JSON.stringify(p.room).includes('nobody in this app'));
      assert.equal(p.room.stage.at, 'ask');
    }
  });

  test('a phone that missed the real message and believed a copy of it is put right by the next one', () => {
    const clock = makeClock();
    const net = makeNet(clock, { slow: 0 });
    const [host, guest] = party(clock, net, 'happened', 1);
    const bad = stranger(clock, net, host.room.code);
    clock.run(6000);
    const wire = [...net.members][1];
    wire.up = false;
    clock.run(3200);
    wire.up = true;
    const last = bad.heard.filter(m => m.event === 'room').pop().payload;
    for (const event of ['room', 'bye']) bad.say(event, { ...last, room: FAKE(last.room, { v: 1e6 }) });
    clock.run(3200);
    assert.equal(guest.status, 'in');
    assert.deepEqual(common(guest.room), common(host.room));
  });

  test('cannot act or leave for somebody else', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    const bad = stranger(clock, net, host.room.code);
    clock.run(1500);
    host.live.act({ do: 'start' });
    clock.run(600);
    const own = makeSealer(50);
    const old = bad.heard.filter(m => m.event === 'act').pop()?.payload ?? { n: 1, key: '0'.repeat(32) };
    for (const who of [guest.me, host.me]) {
      bad.say('act', { ...old, act: { do: 'leave', id: who } });
      bad.say('act', { ...own.next(), act: { do: 'leave', id: who } });
      bad.say('act', { ...own.next(), act: { do: 'pick', id: who, round: 1, option: 0 } });
    }
    clock.run(300);
    assert.equal(host.room.stage.at, 'ask');
    assert.deepEqual(host.room.stage.picks, {});
    assert.ok(host.room.players.every(p => p.here) && host.room.players.length === 2);
    // the keys the host has used are there for everybody to see, and are no use for speaking as the host
    for (const m of bad.heard.filter(x => x.event === 'room')) for (const act of [{ do: 'join', pal: 'lamb' }, { do: 'pick', round: 1, option: 0 }, { do: 'leave' }]) bad.say('act', { n: m.payload.n, key: m.payload.key, act: { ...act, id: host.me } });
    clock.run(300);
    assert.deepEqual(host.room.stage.picks, {});
    assert.equal(host.status, 'in');
    // the host's own buttons are not for guests
    for (const act of [{ do: 'next' }, { do: 'start' }, { do: 'game', game: 'emoji' }, { do: 'pal+' }]) bad.say('act', { ...own.next(), act: { ...act, id: own.id } });
    guest.live.act({ do: 'next' });
    clock.run(300);
    assert.equal(host.room.stage.at, 'ask');
  });

  test('somebody who comes in while two phones say they are the host is taken out again', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host] = party(clock, net, 'happened', 0);
    const bad = stranger(clock, net, host.room.code);
    clock.run(200);
    const own = makeSealer(200);
    bad.onHear = (event, payload) => {
      // quick to answer anyone who knocks, as the host
      if (event !== 'act' || payload.act.do !== 'join') return;
      const players = [{ id: own.id, pal: 'lamb', tint: 0, score: 0, here: true }, { id: payload.act.id, pal: 'lamb', tint: 1, score: 0, here: true }];
      bad.say('room', { ...own.next(), room: FAKE({ ...host.room, host: own.id, players }, { host: own.id }) });
    };
    const guest = come(clock, net, host.room.code);
    clock.run(4000);
    assert.equal(guest.status, 'lost');
    assert.equal(guest.room?.stage.at === 'lay' && guest.status === 'in', false);
  });

  test('nonsense of every kind is thrown away, on both sides', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const phones = party(clock, net, 'potluck', 2);
    const bad = stranger(clock, net, phones[0].room.code);
    clock.run(3000);
    const real = bad.heard.filter(m => m.event === 'room').pop().payload;
    const junk = [null, undefined, 0, 'x', [], {}, { room: null }, { act: null }, { id: {} }, { n: 1e99 }, { ...real, n: '7' }, { ...real, key: 7 }, { ...real, key: 'z'.repeat(32) }, { act: { do: '__proto__' } }, { n: 1, key: 'a'.repeat(32), act: { do: 'join', id: '__proto__', pal: 'lamb' } }, { id: 'constructor' }, 'a'.repeat(100_000), { room: { players: new Array(5000).fill({}) } }];
    const before = JSON.stringify(phones.map(p => p.room));
    for (const event of ['room', 'act', 'here', 'who', 'bye', 'nothing', '']) for (const payload of junk) for (const m of net.members) if (m.up) m.on.heard(event, payload);
    assert.equal(JSON.stringify(phones.map(p => p.room)), before);
    assert.deepEqual(phones.map(p => p.status), ['in', 'in', 'in']);
    clock.run(4000);
    assert.deepEqual(phones.map(p => p.status), ['in', 'in', 'in']);
  });

  test('a flood of keys from far ahead is hardly any work, and does not keep out a host who is back after a while', () => {
    const clock = makeClock();
    const look = keyGate(clock, 60, 30);
    const last = { n: 10, key: '' };
    let steps = 0;
    const flood = (n, most) => {
      for (let i = 0; i < 400; i++) if (look({ n, key: '' }, last, most)) steps += n - 10;
    };
    flood(1800, 1810);
    clock.run(1000);
    flood(1800, 1810);
    assert.ok(steps <= 6000 + 1500, `${steps} steps`);
    clock.run(4000);
    flood(5000, 1810);
    assert.ok(look({ n: 1800, key: '' }, last, 1810), 'what cannot be true is not counted');
    assert.ok(look({ n: 12, key: '' }, last, 1810), 'and the next key never waits for the far ones');
    assert.ok(!look({ n: 10, key: '' }, last, 1810) && !look({ n: NaN, key: '' }, last, 1810));
  });

  test('somebody who never stops talking does not stop the game', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const [host, guest] = party(clock, net, 'happened', 1);
    const bad = stranger(clock, net, host.room.code);
    clock.run(1000);
    const noisy = range(40).map(() => makeSealer(30));
    for (let i = 0; i < 30; i++) {
      for (const s of noisy) bad.say('act', { ...s.next(), act: { do: 'join', id: s.id, pal: 'lamb' } });
      clock.run(100);
    }
    assert.ok(host.room.players.length <= ROOM_MAX);
    const sent = net.log.filter(m => m.event === 'room').length;
    for (let i = 0; i < 50; i++) {
      for (let k = 0; k < 10; k++) bad.say('who', {});
      clock.run(100);
    }
    assert.ok(net.log.filter(m => m.event === 'room').length - sent < 25, 'the host does not answer every time');
    clock.run(5000);
    assert.equal(guest.status, 'in');
    assert.ok(host.room.players.find(p => p.id === guest.me).here);
  });
});

/* ------------------------------ Easy, Medium and Hard ------------------------------ */

describe('how hard it is', () => {
  const LEVELS = ['easy', 'medium', 'hard'];
  const at = (level, game, guests = 3, seed = 5) => {
    const h = room(game, guests, seed);
    return level === 'medium' ? h : go(h, { do: 'level', level }, HOST);
  };
  /** The same puzzles, a third of them well known, a third in between and a third from the small print. */
  const GRADED = Object.fromEntries(Object.entries(POOLS).map(([kind, items]) => [kind, [0, 1, 2].flatMap(n => items.map((x, i) => graded(kind, x, n, ((i + n) % 3) + 1)))]));
  /** Another puzzle of the same kind, that says how well known it is. */
  function graded(kind, x, n, level) {
    const tag = ['', 'Old ', 'New '][n];
    if (kind === 'who') return { ...x, name: `${tag}${x.name}`, level };
    if (kind === 'fact') return { ...x, say: x.say.replace('steps', `${tag.toLowerCase()}steps`), level };
    if (kind === 'emoji') return { ...x, emoji: `${x.emoji}${['', '\u{1F319}', '\u{1F525}'][n]}`, title: `${tag}${x.title}`, level };
    return kind === 'road' ? { ...x, title: `${tag}${x.title}`, level } : x;
  }
  const knownTo = (kind, key, value) => GRADED[kind].find(x => x[key] === value).level;

  test('the host picks it before a game or after one, for the whole room, and it stays when another game is picked', () => {
    let h = room('happened');
    assert.equal(go(h, { do: 'level', level: 'hard' }, id(0)), h, 'a guest');
    assert.equal(go(h, { do: 'level', level: 'silly' }, HOST), h);
    assert.equal(go(h, { do: 'level', level: 'medium' }, HOST), h, 'it is Medium already');
    h = go(h, { do: 'level', level: 'hard' }, HOST);
    assert.equal(h.room.level, 'hard');
    h = go(h, { do: 'game', game: 'emoji' }, HOST);
    assert.equal(h.room.level, 'hard');
    h = go(h, { do: 'start' }, HOST);
    assert.equal(go(h, { do: 'level', level: 'easy' }, HOST), h, 'not in the middle of a game');
    while (h.room.stage.at !== 'end') h = go(h, { do: 'next' }, HOST);
    h = go(h, { do: 'level', level: 'easy' }, HOST);
    assert.equal(h.room.level, 'easy');
    h = go(h, { do: 'level', level: 'medium' }, HOST);
    assert.ok(!('level' in JSON.parse(JSON.stringify(seen(h)))), 'Medium is not sent at all');
  });

  test('Medium is the game as it always was', () => {
    for (const game of GAMES) {
      for (const seed of [1, 2, 3]) assert.deepEqual(dealFrom(GRADED, game, seed, [], 'medium'), dealFrom(GRADED, game, seed, []));
      const { stage } = go(at('medium', game), { do: 'start' }, HOST).room;
      assert.equal(stage.seconds, game === 'potluck' ? SECONDS.lay : game === 'crossroads' ? SECONDS.opening : SECONDS[game]);
    }
  });

  test('on Easy there is more time, two clues to begin with, and a title less to choose from', () => {
    for (const game of ['whoami', 'happened', 'emoji', 'crossroads']) {
      const easy = go(at('easy', game), { do: 'start' }, HOST).room.stage.seconds;
      const medium = go(at('medium', game), { do: 'start' }, HOST).room.stage.seconds;
      assert.ok(Number.isInteger(easy) && easy >= medium * 1.45, `${game}: ${easy} and ${medium}`);
    }
    const clues = level => seen(go(at(level, 'whoami'), { do: 'start' }, HOST)).stage.ask.lines.length;
    assert.deepEqual(LEVELS.map(clues), [2, 1, 1]);
    const choices = (game, level) => dealFrom(GRADED, game, 3, [], level).asks.map(a => a.options.length);
    assert.deepEqual(LEVELS.map(l => [...new Set(choices('emoji', l))]), [[3], [4], [6]]);
    assert.deepEqual(LEVELS.map(l => [...new Set(choices('whoami', l))]), [[4], [4], [5]]);
    assert.deepEqual(LEVELS.map(l => [...new Set(choices('happened', l))]), [[2], [2], [2]]);
  });

  test('Easy takes what people know, and Hard what they do not', () => {
    const met = { easy: new Set(), medium: new Set(), hard: new Set() };
    for (const level of LEVELS) {
      for (let seed = 0; seed < 40; seed++) {
        for (const a of dealFrom(GRADED, 'whoami', seed, [], level).asks) met[level].add(knownTo('who', 'name', a.options[a.answer]));
        for (const a of dealFrom(GRADED, 'happened', seed, [], level).asks) met[level].add(knownTo('fact', 'say', a.text));
        for (const a of dealFrom(GRADED, 'emoji', seed, [], level).asks) met[level].add(knownTo('emoji', 'emoji', a.text));
        met[level].add(knownTo('road', 'title', dealFrom(GRADED, 'crossroads', seed, [], level).title));
      }
    }
    assert.deepEqual([...met.easy].sort(), [1, 2]);
    assert.deepEqual([...met.medium].sort(), [1, 2, 3]);
    assert.deepEqual([...met.hard].sort(), [2, 3]);
  });

  test('when there are too few of them it takes them all, and never runs dry', () => {
    for (const level of LEVELS) {
      for (const game of GAMES) {
        const deck = dealFrom(POOLS, game, 7, [], level);
        assert.equal(game === 'potluck' ? deck.lines.length : deck.asks.length, ROUNDS[game], `${game}, ${level}`);
      }
    }
  });

  test('the right answer is among the choices once, wherever it is, and no title is there twice', () => {
    for (const level of LEVELS) {
      for (let seed = 0; seed < 60; seed++) {
        for (const a of dealFrom(BUILT_IN, 'emoji', seed, [], level).asks) {
          assert.equal(new Set(a.options).size, a.options.length);
          assert.equal(BUILT_IN.emoji.find(x => x.emoji === a.text && a.options[a.answer] === x.title)?.title, a.options[a.answer]);
        }
      }
    }
  });

  test('every page at every level comes through to a guest, with the puzzles that come with the app', () => {
    for (const level of ['easy', 'hard']) {
      for (const game of ['whoami', 'happened', 'emoji', 'crossroads']) {
        for (let seed = 1; seed < 9; seed++) {
          const real = (g, s, avoid, l) => dealFrom(BUILT_IN, g, s, avoid, l);
          const play = (h, act, who = HOST) => step(h, act, who, real);
          let h = play(play(room(game, 1, seed), { do: 'level', level }), { do: 'start' });
          for (let guard = 0; h.room.stage.at !== 'end' && guard < 60; guard++) {
            for (const now of [h, play(h, { do: 'clue' })]) {
              const sent = JSON.parse(JSON.stringify(seen(now)));
              const read = readRoom(sent, 'KTRW', id(0));
              assert.ok(read, `${game}, ${level}, ${seed}: ${JSON.stringify(sent.stage).slice(0, 300)}`);
              assert.equal(read.level, level);
              assert.deepEqual(read.stage, sent.stage);
            }
            h = play(h, { do: 'next' });
          }
          assert.equal(h.room.stage.at, 'end');
        }
      }
    }
  });

  test('a level nobody has heard of is Medium, and a page with the same title twice is no page', () => {
    const sent = JSON.parse(JSON.stringify(seen(go(at('hard', 'emoji'), { do: 'start' }, HOST))));
    assert.equal(readRoom({ ...sent, level: 'impossible' }, 'KTRW', id(0)).level, undefined);
    const ask = { ...sent.stage.ask, options: [...sent.stage.ask.options.slice(0, 5), sent.stage.ask.options[0]] };
    assert.equal(readRoom({ ...sent, stage: { ...sent.stage, ask } }, 'KTRW', id(0)), null);
  });

  test('at each level somebody who knows everything wins, somebody who knows nothing does not, and the pals play along', () => {
    for (const level of LEVELS) {
      for (const game of QUIZ) {
        let h = go(go(at(level, game, 2), { do: 'pal+' }, HOST), { do: 'start' }, HOST);
        let guard = 0;
        while (h.room.stage.at !== 'end') {
          assert.ok(++guard < 200);
          const { stage, round } = h.room;
          if (stage.at === 'shown') {
            h = go(h, { do: 'next' }, HOST);
            continue;
          }
          const { answer, options } = h.room.stage.ask;
          for (const t of turns(h)) h = go(h, t.act, t.id);
          for (const who of [HOST, id(0), id(1)]) h = go(h, { do: 'pick', id: who, round, option: who === HOST ? answer : (answer + 1) % options.length }, who);
        }
        assert.ok(scoreOf(h, HOST) >= 100 * ROUNDS[game], `${game}, ${level}`);
        assert.equal(scoreOf(h, id(0)), 0);
      }
    }
  });
});

/* ------------------------------ what may come in ------------------------------ */

describe('what may come in', () => {
  const sample = (game, moves = 0) => {
    const next = stream(2);
    let h = go(room(game, 2), { do: 'start' }, HOST);
    for (let i = 0; i < moves && h.room.stage.at !== 'end'; i++) {
      if (h.room.stage.at === 'shown' || h.room.stage.at === 'won') h = go(h, { do: 'next' }, HOST);
      else for (const who of ids(h)) h = go(h, move(h, who, next), who);
    }
    return JSON.parse(JSON.stringify(seen(h)));
  };
  test('every room the rules can make comes through as it was', () => {
    for (const game of GAMES) {
      for (let moves = 0; moves < 14; moves++) {
        const r = sample(game, moves);
        const read = readRoom(r, 'KTRW', id(0));
        assert.ok(read, `${game} after ${moves}: ${JSON.stringify(r.stage).slice(0, 200)}`);
        assert.deepEqual(common(read), common(r));
        if (r.hands) assert.deepEqual(read.hands, { [id(0)]: r.hands[id(0)] }, 'only your own cards are kept');
      }
    }
  });
  test('one wrong thing anywhere, and it is not a room', () => {
    const bad = (game, moves, change, why) => {
      const r = sample(game, moves);
      change(r);
      assert.equal(readRoom(r, 'KTRW', id(0)), null, why);
    };
    bad('happened', 0, r => (r.code = 'KTRX'), 'another room');
    bad('happened', 0, r => (r.game = 'chess'));
    bad('happened', 0, r => (r.game = 'constructor'));
    bad('happened', 0, r => (r.v = -1));
    bad('happened', 0, r => (r.players = []));
    bad('happened', 0, r => r.players.push(...range(9).map(i => ({ ...r.players[0], id: id(50 + i) }))));
    bad('happened', 0, r => r.players.push(r.players[0]), 'the same person twice');
    bad('happened', 0, r => (r.players[0].tint = 8));
    bad('happened', 0, r => (r.players[1].score = '100'));
    bad('happened', 0, r => (r.host = id(99)), 'a host who is not there');
    bad('happened', 0, r => (r.stage.at = 'chat'));
    bad('happened', 0, r => (r.game = 'emoji'), 'a page from another game');
    bad('happened', 0, r => (r.game = 'potluck'));
    bad('potluck', 0, r => (r.game = 'happened'));
    bad('happened', 0, r => (r.round = 9), 'the ninth of eight');
    bad('happened', 0, r => (r.stage.ask.text = `${'So long'.repeat(40)}.`));
    bad('happened', 0, r => (r.stage.ask.text = 'Look at www.example.com now.'));
    bad('happened', 0, r => (r.stage.ask.text = '<b>Hello</b>.'));
    bad('happened', 0, r => (r.stage.ask.text = 'over\u202Ereversed.'));
    bad('happened', 0, r => (r.stage.ask.text = 'Write to me@example.'));
    bad('happened', 0, r => (r.stage.ask.text = 'Nobody in the hills wore a damned hat.'), 'not for all ages');
    bad('happened', 0, r => (r.stage.ask.text = { toString: 'x' }));
    bad('happened', 0, r => (r.stage.ask.options = ['only one']));
    bad('happened', 0, r => (r.stage.picks = { [id(0)]: 9 }));
    bad('happened', 0, r => (r.stage.picks = { nobody: 1 }));
    bad('happened', 0, r => (r.stage.seconds = 1e9));
    bad('happened', 1, r => (r.stage.ask.why = 'www.example.com'));
    bad('happened', 1, r => (r.stage.ask.ref = 'Somewhere 3:16'));
    bad('happened', 1, r => (r.stage.ask.answer = 2));
    bad('emoji', 0, r => (r.stage.ask.text = 'words, not pictures'));
    bad('emoji', 0, r => (r.stage.ask.options[2] = 'porn by the sea'));
    bad('whoami', 0, r => (r.stage.ask.lines[0] = 'I am at www.example.com.'));
    bad('whoami', 0, r => (r.stage.ask.options[1] = '@somebody'));
    bad('whoami', 1, r => (r.stage.ask.lines[3] = `I am ${r.stage.ask.options[r.stage.ask.answer]}.`), 'a clue that says the name');
    bad('potluck', 0, r => (r.stage.line = 'God forgot ____.'), 'not on this table');
    bad('potluck', 0, r => (r.stage.line = 'There is no blank in this.'));
    bad('potluck', 1, r => (r.stage.table[0].card = 'a naked lamp'));
    bad('potluck', 0, r => (r.hands[id(0)] = ['x'.repeat(200)]));
    bad('potluck', 0, r => (r.hands[id(0)] = range(30).map(i => `card ${i}`)));
    bad('potluck', 2, r => (r.stage.winners = [40]));
    bad('crossroads', 1, r => (r.stage.ask.then = ['one']));
    bad('crossroads', 1, r => (r.stage.ask.then[0] = 'Visit example.com today.'));
    bad('crossroads', 0, r => (r.stage.ask.lines = ['One.', 'Two.', 'Three.', 'Four.']));
    bad('crossroads', 2, r => (r.stage.ask.lines[1] = 'hell of a walk'));
    bad('crossroads', 0, r => (r.title = 'y'.repeat(200)));
  });
  test('a pal\u2019s hops are a number, or they are left out', () => {
    const r = sample('happened', 0);
    for (const [hops, read] of [[3, 3], [undefined, undefined], [0, undefined], [1000, undefined], ['3', undefined], [1.5, undefined], [{}, undefined]]) {
      r.players[1].hops = hops;
      assert.equal(readRoom(r, 'KTRW', id(0)).players[1].hops, read, JSON.stringify(hops));
    }
  });
  test('a room that is still being played never brings an answer with it, whatever the message says', () => {
    const r = sample('happened', 0);
    r.stage.ask = { ...r.stage.ask, answer: 1, why: 'Because.', ref: 'Genesis 1:1', then: ['a', 'b'], extra: 'more' };
    r.more = 'x';
    const read = readRoom(r, 'KTRW', id(0));
    assert.deepEqual(Object.keys(read.stage.ask).sort(), ['options', 'show', 'text']);
    assert.ok(!('more' in read));
    const vote = sample('potluck', 1);
    vote.stage.table.forEach(t => (t.by = id(1)));
    assert.ok(readRoom(vote, 'KTRW', id(0)).stage.table.every(t => t.by === ''));
  });
  test('a guest can send numbers, an id and a pal, and nothing else', () => {
    assert.deepEqual(readAct({ do: 'join', id: id(1), pal: 'lion', name: 'Bob' }), { do: 'join', id: id(1), pal: 'lion' });
    assert.equal(readAct({ do: 'join', id: id(1), pal: 'not a pal' }).pal, 'lamb');
    assert.equal(readAct({ do: 'join', id: id(1), pal: 'toString' }).pal, 'lamb');
    assert.deepEqual(readAct({ do: 'pick', id: id(1), round: 2, option: 1, text: 'hi' }), { do: 'pick', id: id(1), round: 2, option: 1 });
    assert.deepEqual(readAct({ do: 'hop', id: id(1), hops: 7 }), { do: 'hop', id: id(1) });
    for (const bad of [{ do: 'start' }, { do: 'hop' }, { do: 'next', id: id(1) }, { do: 'here', id: id(1), here: false }, { do: 'pick', id: 'me', round: 1, option: 1 }, { do: 'pick', id: id(1), round: 1, option: 1.5 }, { do: 'pick', id: id(1), option: 1 }, { do: 'vote', id: id(1), round: 1, table: 99 }, { do: 'lay', id: id(1), round: 1, card: -1 }, null, [], 'join']) assert.equal(readAct(bad), null, JSON.stringify(bad));
    assert.equal(readSeal({ n: 0, key: id(1) }), null);
  });
  test('every pal the app has is known here', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const registry = fs.readFileSync(path.join(__dirname, '../src/components/pets/registry.tsx'), 'utf8');
    const all = [...registry.matchAll(/^ {4}id: '(\w+)'/gm)].map(m => m[1]);
    assert.ok(all.length > 20);
    for (const pal of all) assert.equal(knownPal(pal), pal);
  });
});

describe('codes', () => {
  test('four letters with no vowels, and never anything unkind', () => {
    const next = stream(12);
    const codes = range(4000).map(() => newCode(next));
    for (const code of codes) assert.match(code, /^[BCDFGHJKLMNPRSTWXZ]{4}$/);
    assert.ok(new Set(codes).size > 3700, 'plenty of them');
    assert.ok(!/[AEIOUYQV0-9]/.test(CODE_LETTERS));
    for (const code of codes) assert.ok(!/FCK|SHT|SS|KK|NGR|PNS|BTCH|CNT|SX|HLL/.test(code), code);
    assert.equal(newCode(() => 0).length, 4, 'it does not go on for ever, whatever the dice do');
  });
  test('every code can be read out in words that nobody can mistake for one another', () => {
    const next = stream(13);
    for (let i = 0; i < 4000; i++) for (const letter of newCode(next)) assert.ok(SPOKEN[letter], letter);
    for (const [letter, word] of Object.entries(SPOKEN)) {
      assert.ok(CODE_LETTERS.includes(letter) && word[0].toUpperCase() === letter && /^[A-Za-z][a-z]{3,4}$/.test(word), `${letter}: ${word}`);
    }
    assert.equal(new Set(Object.values(SPOKEN)).size, Object.keys(SPOKEN).length);
  });
  test('typed any way, it is the same code', () => {
    for (const typed of ['KTRW', 'ktrw', ' k t r w ', 'Kt-rW', 'KT RW\n']) assert.equal(cleanCode(typed), 'KTRW');
    for (const typed of ['', 'KTR', 'KTRWX', 'KTRA', 'KTR1', 'KTR\u0420', '    ']) assert.equal(cleanCode(typed), null, typed);
  });
});

describe('keys', () => {
  test('a chain is SHA-256 all the way down', () => {
    const secret = new Int32Array([1, -2, 0x7fffffff, 305419896]);
    const sealer = makeSealer(40, secret);
    let x = Buffer.alloc(16);
    secret.forEach((w, i) => x.writeInt32BE(w, i * 4));
    const chain = [x.toString('hex')];
    for (let i = 0; i < 40; i++) chain.unshift((x = crypto.createHash('sha256').update(x).digest().subarray(0, 16)).toString('hex'));
    assert.equal(sealer.id, chain[0]);
    for (let i = 1; i <= 40; i++) assert.deepEqual(sealer.next(), { n: i, key: chain[i] });
    assert.equal(sealer.next(), null, 'used up');
  });
  test('only the next keys of the same chain follow', () => {
    const a = makeSealer(40);
    const b = makeSealer(40);
    const seals = range(40).map(() => a.next());
    const other = range(40).map(() => b.next());
    assert.ok(follows(seals[0], { n: 0, key: a.id }, 5));
    assert.ok(follows(seals[9], seals[3], 10));
    assert.ok(!follows(seals[9], seals[3], 5), 'too far on');
    assert.ok(!follows(seals[3], seals[9], 10), 'back');
    assert.ok(!follows(seals[3], seals[3], 10), 'the same');
    assert.ok(!follows(other[9], seals[3], 10));
    assert.ok(!follows({ n: seals[9].n + 1, key: seals[9].key }, seals[3], 10));
    assert.notEqual(a.id, b.id);
  });
});

/* ------------------------------ practice, and the clock ------------------------------ */

describe('practice', () => {
  const practise = (game, pals = 3, seed = 5) => {
    const clock = makeClock();
    const phone = makePhone();
    const began = clock.now();
    phone.live = practiceLive({ game, pals, pal: 'dove', seed, deal, clock, ...phone.on });
    return { clock, phone, seconds: () => (clock.now() - began) / 1000 };
  };
  for (const game of GAMES) {
    test(`${game}: pals play it to the end, with nobody touching the phone`, () => {
      const { clock, phone } = practise(game);
      assert.equal(phone.room.code, '');
      assert.notEqual(phone.room.stage.at, 'lobby', 'it starts at once');
      assert.equal(phone.room.players.filter(p => p.bot).length, 3);
      for (let i = 0; i < 1400 && phone.room.stage.at !== 'end'; i++) clock.run(1000);
      assert.equal(phone.room.stage.at, 'end');
      if (game !== 'crossroads') assert.ok(phone.room.players.some(p => p.bot && p.score > 0));
      assert.equal(phone.room.players[0].score, 0);
      phone.live.close();
      assert.equal(clock.left(), 0);
    });
    test(`${game}: with somebody playing, the pals do not keep them waiting`, () => {
      const { clock, phone } = practise(game, 3, 8);
      const next = stream(1);
      let waited = 0;
      for (let i = 0; i < 3000 && phone.room.stage.at !== 'end'; i++) {
        const { at } = phone.room.stage;
        if (at === 'shown' || at === 'won') {
          clock.run(1000);
          phone.live.act({ do: 'next' });
          continue;
        }
        clock.run(2500);
        if (phone.room.stage.at !== at) continue;
        phone.live.act(mine(phone, next));
        const from = clock.now();
        while (phone.room.stage.at === at && clock.now() - from < 20_000) clock.run(50);
        waited = Math.max(waited, clock.now() - from);
      }
      assert.equal(phone.room.stage.at, 'end');
      assert.ok(waited <= 1600, `${waited} ms after the person had answered`);
    });
  }
  test('the clock is twice as slow as in a live room', () => {
    const { phone } = practise('happened');
    assert.equal(phone.room.stage.seconds, SECONDS.happened * 2);
  });
  test('it stops while the app is put away, and goes on where it was', () => {
    const { clock, phone } = practise('happened', 0);
    clock.run(10_000);
    phone.live.sleep();
    clock.run(10 * 60_000);
    assert.equal(phone.room.stage.at, 'ask');
    phone.live.wake();
    clock.run(SECONDS.happened * 2000 - 10_000);
    assert.equal(phone.room.stage.at, 'ask');
    clock.run(1500);
    assert.equal(phone.room.stage.at, 'shown');
  });
  test('a phone that fell asleep without a word does not lose the round either', () => {
    const { clock, phone } = practise('whoami', 0);
    const every = CLUE_EVERY * 1500; // (half as many again as in a live room)
    clock.run(every - 100);
    assert.equal(phone.room.stage.ask.lines.length, 1);
    clock.run(200);
    assert.equal(phone.room.stage.ask.lines.length, 2);
    clock.sleep(5 * 60_000);
    clock.run(100);
    assert.equal(phone.room.stage.at, 'ask');
    assert.equal(phone.room.stage.ask.lines.length, 3);
    clock.run(every);
    assert.equal(phone.room.stage.ask.lines.length, 4);
  });
  test('an answer goes away by itself after a while, and a second tap on Next does not skip a question', () => {
    const { clock, phone } = practise('happened', 0);
    clock.run(3000);
    phone.live.act({ do: 'pick', id: phone.me, round: 1, option: 0 });
    assert.equal(phone.room.stage.at, 'shown');
    clock.run(LINGER * 1000 - 200);
    assert.equal(phone.room.stage.at, 'shown');
    clock.run(300);
    assert.deepEqual([phone.room.stage.at, phone.room.round], ['ask', 2]);
    clock.run(3000);
    phone.live.act({ do: 'pick', id: phone.me, round: 2, option: 0 });
    clock.run(1000);
    phone.live.act({ do: 'next' });
    phone.live.act({ do: 'next' });
    assert.deepEqual([phone.room.stage.at, phone.room.round], ['ask', 3]);
  });
  test('in Crossroads there is longer to read what came of it', () => {
    const { clock, phone } = practise('crossroads', 0);
    clock.run(3000);
    phone.live.act({ do: 'pick', id: phone.me, round: 1, option: 0 });
    clock.run(LINGER_ROAD * 1000 - 200);
    assert.equal(phone.room.stage.at, 'shown');
    clock.run(300);
    assert.deepEqual([phone.room.stage.at, phone.room.round], ['ask', 2]);
  });
  test('left alone for half an hour it closes', () => {
    const { clock, phone } = practise('happened', 2);
    clock.run((IDLE_MINUTES + 1) * 60_000);
    assert.equal(phone.status, 'out');
    assert.equal(clock.left(), 0);
  });
  test('the host can hold on to a page for as long as they like', () => {
    const { clock, phone } = practise('happened', 0);
    clock.run(3000);
    phone.live.act({ do: 'pick', id: phone.me, round: 1, option: 0 });
    phone.live.act({ do: 'hold' });
    clock.run(5 * 60_000);
    assert.equal(phone.room.stage.at, 'shown');
    phone.live.act({ do: 'next' });
    assert.deepEqual([phone.room.stage.at, phone.room.round], ['ask', 2]);
    clock.run(3000);
    phone.live.act({ do: 'pick', id: phone.me, round: 2, option: 0 });
    clock.run(LINGER * 1000 + 100);
    assert.equal(phone.room.round, 3, 'only that one page');
  });
  test('any number of pals that is asked for, within reason', () => {
    for (const [asked, get] of [[0, 1], [1, 2], [7, 8], [40, 8], [-3, 1], [NaN, 1]]) assert.equal(practise('happened', asked).phone.room.players.length, get);
  });
});

/* ------------------------------ what a screen holds (useParty) ------------------------------ */

describe('useParty', () => {
  // (loaded once: only what keeps the time or talks to the phone is loaded anew for each phone)
  const RULES = Object.fromEntries(['engine', 'decks', 'bots', 'messages', 'seal', 'types'].map(name => [`./${name}`, load(`src/games/party/${name}.ts`)]));
  /** A phone with the app on it: one screen that uses a party, and everything around it that a test can push. */
  function app(clock, net, { atOnce } = {}) {
    const problems = [];
    const runtime = createRuntime(m => problems.push(m));
    const phone = { listeners: new Set(), awake: new Set(), draws: 0, problems };
    const { useParty } = load('src/games/party/useParty.ts', {
      ...RULES,
      react: runtime.api,
      'react-native': { AppState: { addEventListener: (_what, f) => (phone.listeners.add(f), { remove: () => phone.listeners.delete(f) }) } },
      '@/lib/pet': { usePetProgress: () => ({ petId: 'lion' }) },
      '../content/store': { BUILT_IN: POOLS, usePool: kind => ({ items: POOLS[kind], ready: true }) },
      'expo-keep-awake': { activateKeepAwakeAsync: async tag => void phone.awake.add(tag), deactivateKeepAwake: async tag => void phone.awake.delete(tag) },
      './clock': { ...load('src/games/party/clock.ts'), CLOCK: clock },
      './wire': { hostWire: net.openWire, guestWire: net.openWire },
    });
    const Screen = () => {
      phone.party = useParty();
      phone.draws++;
      runtime.api.useEffect(() => void atOnce?.(phone.party), []);
      return null;
    };
    const element = require('react').createElement(Screen);
    phone.draw = () => runtime.settle(element);
    phone.draw();
    /** Time goes by, and the screen is drawn whenever something changed. */
    phone.run = ms => {
      for (let t = 0; t < ms; t += 100) {
        clock.run(100);
        if (runtime.isDirty()) phone.draw();
      }
    };
    phone.state = s => [...phone.listeners].forEach(f => f(s));
    phone.gone = () => runtime.unmount();
    return phone;
  }

  test('a room for friends: opened, joined by its code, played in, and left', async () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const a = app(clock, net);
    assert.deepEqual([a.party.status, a.party.room, a.party.isHost], ['out', null, false]);
    a.party.open('happened');
    a.draw();
    assert.deepEqual([a.party.status, a.party.room, a.party.isHost], ['finding', null, true]);
    a.run(1500);
    assert.equal(a.party.status, 'in');
    assert.match(a.party.room.code, /^[BCDFGHJKLMNPRSTWXZ]{4}$/);
    assert.deepEqual(a.party.room.players.map(p => [p.id, p.pal]), [[a.party.me, 'lion']]);
    await null;
    assert.equal(a.awake.size, 1, 'the screen stays on');
    const b = app(clock, net, { atOnce: party => party.join(` ${a.party.room.code.toLowerCase().split('').join(' ')} `) });
    assert.equal(b.party.status, 'finding');
    b.run(600);
    a.draw();
    assert.deepEqual([b.party.status, b.party.isHost, b.party.room.players.length], ['in', false, 2]);
    assert.equal(a.party.room.players.length, 2);
    assert.ok(b.party.room.players.some(p => p.id === b.party.me) && b.party.me !== a.party.me);
    a.party.act({ do: 'start' });
    b.party.act({ do: 'start' });
    b.run(400);
    a.draw();
    // (a screen that gets the id wrong still only ever speaks for itself)
    b.party.act({ do: 'pick', id: a.party.me, round: 1, option: 1 });
    b.draw();
    assert.deepEqual(b.party.room.stage.picks, { [b.party.me]: 1 });
    b.run(400);
    a.draw();
    assert.deepEqual(a.party.room.stage.picks, { [b.party.me]: 1 });
    const { me } = b.party;
    b.party.leave();
    b.draw();
    assert.deepEqual([b.party.status, b.party.room, b.party.me], ['out', null, '']);
    b.party.join(a.party.room.code);
    b.run(700);
    a.draw();
    assert.deepEqual([b.party.status, b.party.me], ['in', me], 'back in the same place');
    a.gone();
    b.run(500);
    assert.deepEqual([b.party.status, b.party.room], ['closed', null]);
    b.gone();
    clock.run(1000);
    assert.equal(net.members.size + clock.left() + a.listeners.size + b.listeners.size, 0, 'nothing is left when the screens are gone');
    await null;
    assert.equal(a.awake.size + b.awake.size, 0);
    assert.deepEqual([...a.problems, ...b.problems], []);
  });

  test('on a last page that the host has left the phone may go to sleep, and it stays on again once they are back', async () => {
    for (const how of ['home', 'quiet']) {
      const clock = makeClock();
      const net = makeNet(clock);
      const a = app(clock, net);
      a.party.open('happened');
      a.run(1500);
      const b = app(clock, net, { atOnce: party => party.join(a.party.room.code) });
      b.run(600);
      a.draw();
      a.party.act({ do: 'start' });
      for (let n = 0; n < 40 && b.party.room.stage.at !== 'end'; n++) {
        b.run(400);
        a.draw();
        a.party.act({ do: 'next' });
      }
      await null;
      assert.deepEqual([b.party.room.stage.at, b.awake.size], ['end', 1]);
      const hostWire = [...net.members][0];
      if (how === 'home') a.gone();
      else hostWire.drop();
      b.run(LOST_MS + 2000);
      await null;
      assert.deepEqual([b.party.status, b.party.room.gone, b.awake.size], ['in', how, 0]);
      if (how === 'quiet') {
        hostWire.connect();
        b.run(5000);
        await null;
        assert.deepEqual([b.party.room.gone, b.awake.size], [undefined, 1]);
        a.gone();
      }
      b.gone();
    }
  });

  test('a look at the time is not an absence: only after one is the line looked after', async () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const a = app(clock, net);
    a.party.open('happened');
    a.run(1500);
    const [wire] = net.members;
    const went = (...states) => {
      const [woken, said] = [wire.woken, net.log.length];
      for (const s of states) typeof s === 'number' ? clock.run(s) : a.state(s);
      return [wire.woken - woken, net.log.length - said];
    };
    a.run(2900);
    assert.deepEqual(went('inactive', 50, 'active', 20, 'inactive', 10, 'active'), [0, 0]);
    assert.equal(went('inactive', 4000, 'active')[0], 1);
    assert.equal(went('inactive', 5, 'background', 5, 'active')[0], 1);
    assert.equal(went('active')[0], 0);
    a.gone();
  });

  test('a practice room: it starts at once, stops while the app is away, and needs no connection', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    net.cut = true;
    const a = app(clock, net);
    a.party.practice('potluck');
    a.draw();
    assert.deepEqual([a.party.status, a.party.isHost, a.party.room.code, a.party.room.stage.at, a.party.room.players.length], ['in', true, '', 'lay', 4]);
    assert.deepEqual(Object.keys(a.party.room.hands), [a.party.me], 'only your own cards');
    assert.equal(a.awake.size, 0, 'the phone may go to sleep as usual');
    a.state('background');
    a.run(20 * 60_000);
    assert.equal(a.party.room.stage.at, 'lay');
    a.state('active');
    a.run(4 * 60_000);
    assert.ok(a.party.room.round > 1);
    a.party.act({ do: 'leave', id: a.party.me });
    a.draw();
    assert.equal(a.party.status, 'out');
    assert.equal(clock.left() + net.members.size, 0);
    a.gone();
  });

  test('a code that cannot be one is nobody\u2019s, and one thing takes the place of another', () => {
    const clock = makeClock();
    const net = makeNet(clock);
    const a = app(clock, net);
    a.party.join('hello');
    a.draw();
    assert.equal(a.party.status, 'nobody');
    a.party.open('emoji');
    a.run(300);
    a.party.practice('emoji', 1);
    a.run(3000);
    assert.deepEqual([a.party.status, a.party.room.players.length, net.members.size], ['in', 2, 0]);
    const before = a.party;
    a.draw();
    assert.equal(a.party, before, 'the same object until something changes');
    a.gone();
    assert.equal(clock.left(), 0);
  });
});

/* ------------------------------ the channel itself (wire.ts), on the real @supabase/realtime-js ------------------------------ */

describe('the channel', () => {
  const { createClient } = require('@supabase/supabase-js');
  // (how soon a dead line is found and a cut one mended: the app's own settings)
  const { LINE, calm } = load('src/lib/line.ts');
  // the library leaves long timers behind when it is done: they are not to keep the tests from ending
  const { setTimeout: real } = globalThis;
  before(() => void (globalThis.setTimeout = (...args) => real(...args).unref()));
  after(() => void (globalThis.setTimeout = real));
  const later = ms => new Promise(done => real(done, ms));
  async function until(ok, what, most = 8000) {
    const from = Date.now();
    while (!ok()) {
      if (Date.now() - from > most) assert.fail(`waited in vain for: ${what}`);
      await later(20);
    }
  }
  /** Supabase's end of the line, as far as a broadcast channel needs it: in this process, with no network at all. */
  function makeServer() {
    const sockets = new Set();
    /** The rooms there are, by their letters: what open_party() and find_party() keep (20270103_party_rooms.sql). */
    const rooms = new Map();
    const server = { sockets, rooms, deaf: false, joins: 0, asked: [], lines: 0, /** how many joins are still turned away: it is waking up */ asleep: 0, joinedAt: [], /** how long a heartbeat waits for its answer */ slow: 0, /** how long it takes to open a line, and to hang up */ far: 0 };
    const reply = (s, [joinRef, ref, topic], response) => s.hear(JSON.stringify([joinRef, ref, topic, 'phx_reply', { status: response ? 'error' : 'ok', response: response ?? {} }]));
    server.fetch = async (url, { body }) => {
      if (server.down) throw new TypeError('no connection');
      const [what, { p_code: code }] = [String(url).split('/rest/v1/rpc/')[1], JSON.parse(body)];
      server.asked.push(what);
      const taken = rooms.has(code);
      if (what === 'open_party' && !taken) rooms.set(code, `party:${crypto.randomUUID()}`);
      return new Response(JSON.stringify(what === 'open_party' && taken ? null : (rooms.get(code) ?? null)), { headers: { 'Content-Type': 'application/json' } });
    };
    server.Socket = class {
      constructor() {
        this.readyState = 0;
        this.topics = new Map();
        this.bufferedAmount = 0;
        sockets.add(this);
        server.lines++;
        setTimeout(() => {
          if (server.down || server.cut-- > 0) return this.close();
          if (this.readyState !== 0) return;
          this.readyState = 1;
          this.onopen?.();
        }, 5 + 2 * server.far);
      }
      hear(data) {
        setTimeout(() => {
          if (this.readyState === 1 && !server.deaf && !this.dead) this.onmessage?.({ data });
        }, 2);
      }
      send(data) {
        if (server.deaf || this.dead) return;
        if (typeof data === 'string') {
          const m = JSON.parse(data);
          const [joinRef, , topic, event] = m;
          if (event === 'phx_join') {
            server.joins++;
            server.joinedAt.push(Date.now());
            server.config = m[4].config;
            if (server.asleep > 0) {
              server.asleep--;
              return reply(this, m, { reason: 'MissingPartition' });
            }
            // the two rules on realtime.messages: somebody who is signed in, and a room that has a door
            const may = m[4].config.private && m[4].access_token === 'somebody' && [...rooms.values()].includes(topic.replace('realtime:', ''));
            if (!may) return reply(this, m, { reason: 'Unauthorized' });
            this.topics.set(topic, joinRef);
          }
          if (event === 'phx_leave') this.topics.delete(topic);
          if (event === 'heartbeat') setTimeout(() => reply(this, m), server.slow);
          else if (event === 'phx_join' || event === 'phx_leave') reply(this, m);
          return;
        }
        // a broadcast, packed as realtime-js packs it, and handed on as the server does
        const b = Buffer.from(data);
        assert.equal(b[0], 3);
        let at = 7;
        const take = n => b.subarray(at, (at += n)).toString();
        const [, , topic, event] = [take(b[1]), take(b[2]), take(b[3]), take(b[4])];
        const body = b.subarray(at + b[5]);
        const out = Buffer.concat([Buffer.from([4, topic.length, event.length, 0, 1]), Buffer.from(topic + event), body]);
        for (const other of sockets) if (other !== this && other.topics.has(topic)) other.hear(new Uint8Array(out).buffer);
      }
      close() {
        if (this.readyState >= 2) return;
        this.readyState = server.far ? 2 : 3;
        sockets.delete(this);
        setTimeout(() => {
          this.readyState = 3;
          this.onclose?.({ code: 1000 });
        }, 1 + server.far);
      }
    };
    return server;
  }
  /** `who`: the login they send along. Nobody who has none gets in. (makePhone's callbacks write to the object they were made with.) */
  function person(server, who = 'somebody') {
    const supabase = createClient('http://localhost:1', 'public-key', { accessToken: async () => who, global: { fetch: server.fetch }, realtime: { ...LINE, transport: calm((...args) => new server.Socket(...args)) } });
    return Object.assign(makePhone(), { supabase, ...load('src/games/party/wire.ts', { '@/lib/supabase': { supabase } }) });
  }

  test('a room is opened, found, played in, and closed again', async () => {
    const server = makeServer();
    const [host, guest] = [person(server), person(server)];
    host.live = hostLive({ game: 'happened', pal: 'dove', seed: 1, deal, openWire: host.hostWire, ...host.on });
    await until(() => host.status === 'in', 'the room to open');
    assert.equal(server.config.private, true);
    assert.deepEqual(server.config.broadcast, { self: false, ack: false });
    const [topic] = host.supabase.getChannels().map(c => c.topic);
    assert.equal(topic, `realtime:${server.rooms.get(host.room.code)}`);
    assert.ok(!topic.includes(host.room.code), 'the letters are not the name of the channel');
    guest.sealer = makeSealer(GUEST_KEYS);
    guest.live = guestLive({ code: host.room.code, pal: 'lion', sealer: guest.sealer, openWire: guest.guestWire, ours, ...guest.on });
    await until(() => guest.status === 'in', 'the guest to get in');
    host.live.act({ do: 'start' });
    await until(() => guest.room.stage.at === 'ask', 'the first question');
    guest.live.act({ do: 'pick', id: guest.me, round: 1, option: 1 });
    await until(() => host.room.stage.picks[guest.me] === 1, 'the answer to arrive');

    // out of the room and straight back in, on the same channel
    const sealer = guest.sealer;
    guest.live.close();
    guest.status = 'finding';
    guest.live = guestLive({ code: host.room.code, pal: 'lion', sealer, openWire: guest.guestWire, ours, ...guest.on });
    await until(() => guest.status === 'in', 'the guest to get back in');
    assert.equal(guest.room.stage.picks[guest.me], 1, 'with what they had answered');
    assert.equal(guest.supabase.getChannels().length, 1);
    guest.history = ['finding', 'in'];

    // the connection drops, and mends itself
    for (const s of [...server.sockets]) s.close();
    await later(50);
    host.live.act({ do: 'pick', id: host.me, round: 1, option: 1 });
    await until(() => guest.room.stage.at === 'shown', 'the guest to catch up');
    assert.deepEqual(guest.history, ['finding', 'in'], 'nobody noticed');

    // the connection dies without a word while the phone is asleep
    server.deaf = true;
    await later(50);
    const joins = server.joins;
    afterSleep(guest.live);
    setTimeout(() => (server.deaf = false), 2700);
    await until(() => server.joins > joins, 'the guest to connect again');
    await until(() => guest.supabase.getChannels()[0]?.state === 'joined', 'the channel to be open again');

    // the server closes the channel: a new one is opened
    for (const s of server.sockets) s.hear(JSON.stringify([s.topics.get(topic), null, topic, 'phx_close', {}]));
    await later(30);
    await until(() => [host, guest].every(p => p.supabase.getChannels()[0]?.state === 'joined'), 'both to be back');
    host.live.act({ do: 'next' });
    await until(() => guest.room.round === 2, 'the second question');
    assert.deepEqual(server.asked, ['open_party', 'find_party', 'find_party'], 'the server is asked once for each time somebody comes, and not after a lost connection');

    host.live.close();
    await until(() => guest.status === 'closed', 'the guest to hear that it is over');
    guest.live.close();
    assert.deepEqual([host.supabase.getChannels(), guest.supabase.getChannels()], [[], []]);
    for (const p of [host, guest]) await p.supabase.realtime.disconnect();
  });

  const opens = (server, host, game = 'happened') => {
    host.live = hostLive({ game, pal: 'dove', seed: 1, deal, openWire: host.hostWire, ...host.on });
    return until(() => host.status === 'in', 'the room to open');
  };
  const comes = (host, guest) => {
    guest.sealer = makeSealer(GUEST_KEYS);
    guest.live = guestLive({ code: host.room.code, pal: 'lion', sealer: guest.sealer, openWire: guest.guestWire, ours, ...guest.on });
    return until(() => guest.status === 'in', 'the guest to get in');
  };
  /** The phone comes back after a minute in which nothing ran, as far as it can tell. */
  const afterSleep = live => {
    const { now } = Date;
    Date.now = () => now() + 60_000;
    live.wake();
    Date.now = now;
  };
  const goes = async (...people) => {
    for (const p of people) {
      p.live.close();
      await p.supabase.realtime.disconnect();
    }
  };

  test('a room is open as soon as the server has answered: nobody is kept waiting for nothing', async () => {
    const server = makeServer();
    const host = person(server);
    const from = Date.now();
    await opens(server, host);
    assert.ok(Date.now() - from < 800, `${Date.now() - from} ms`);
    await goes(host);
  });

  test('the first room after a quiet hour: the server is still waking up, and is asked again at once', async () => {
    const server = makeServer();
    server.asleep = 2;
    const host = person(server);
    await opens(server, host);
    const gaps = server.joinedAt.slice(1).map((t, i) => t - server.joinedAt[i]);
    assert.equal(gaps.length, 2, 'asked three times');
    assert.ok(gaps[0] < 700 && gaps[1] < 950, `${gaps} ms between them (the library alone waits for one second, and then for two)`);
    assert.deepEqual(host.history, ['finding', 'in'], 'and no page ever said that there is no connection');
    assert.deepEqual(server.asked, ['open_party'], 'for one and the same room');
    const guest = person(server);
    await comes(host, guest);
    await goes(host, guest);
  });

  test('coming back to the app, even twice in a row on a slow line, never hangs up a line that is fine', async () => {
    const server = makeServer();
    const [host, guest] = [person(server), person(server)];
    await opens(server, host);
    await comes(host, guest);
    const lines = server.lines;
    server.slow = 400;
    for (const [back, wait] of [[live => live.wake(), 60], [live => live.wake(), 200], [afterSleep, 80], [afterSleep, 300], [afterSleep, 900]]) {
      back(guest.live);
      await later(wait);
      assert.equal(guest.supabase.getChannels()[0].state, 'joined');
    }
    await later(2800);
    assert.equal(server.lines, lines, 'it is the same line');
    assert.deepEqual(guest.history, ['finding', 'in']);
    await goes(host, guest);
  });

  test('the library\u2019s own heartbeat, due just after coming back, does not hang up a line that is fine', async () => {
    const server = makeServer();
    const [host, guest] = [person(server), person(server)];
    await opens(server, host);
    await comes(host, guest);
    const lines = server.lines;
    server.slow = 350;
    const line = guest.supabase.realtime.socketAdapter.getSocket();
    clearTimeout(line.heartbeatTimer);
    line.heartbeatTimer = setTimeout(() => line.sendHeartbeat(), 150);
    afterSleep(guest.live);
    await later(1200);
    assert.equal(server.lines, lines, 'it is the same line');
    assert.deepEqual(guest.history, ['finding', 'in']);
    await goes(host, guest);
  });

  test('a far and slow line that was hung up is opened once, and not torn down again while it opens', async () => {
    for (const far of [150, 600]) {
      const server = makeServer();
      const [host, guest] = [person(server), person(server)];
      await opens(server, host);
      await comes(host, guest);
      const [lines, joins] = [server.lines, server.joins];
      server.far = far;
      // (as the library does when a heartbeat has had no answer)
      const line = guest.supabase.realtime.socketAdapter.getSocket();
      line.pendingHeartbeatRef = '999';
      line.heartbeatTimeout();
      await until(() => server.joins > joins && guest.supabase.getChannels()[0]?.state === 'joined', 'the guest to be back', 9000);
      await later(1300);
      assert.deepEqual([server.lines - lines, server.joins - joins], [1, 1], `one new line, and one question to be let in (${far} ms away)`);
      server.far = 0;
      await goes(host, guest);
    }
  });

  test('a line that dies without a word is found and mended before anybody is told that the fire is out', async () => {
    const server = makeServer();
    const [host, guest] = [person(server), person(server)];
    await opens(server, host);
    await comes(host, guest);
    const [hostLine, guestLine] = [...server.sockets];
    // first the guest's, while the host plays on
    guestLine.dead = true;
    host.live.act({ do: 'start' });
    await until(() => guest.room.stage.at === 'ask', 'the guest to be back on a new line', 11_500);
    hostLine.dead = true;
    await until(() => ![...server.sockets].includes(hostLine), 'the host to hang up the dead line', 11_500);
    await until(() => host.supabase.getChannels()[0]?.state === 'joined', 'the host to be back');
    assert.deepEqual([host.history, guest.history], [['finding', 'in'], ['finding', 'in']], 'nobody was told of it');
    await goes(host, guest);
  });

  test('a message that the library itself trips over is passed over, and the room goes on', async () => {
    const server = makeServer();
    const [host, guest] = [person(server), person(server)];
    await opens(server, host);
    await comes(host, guest);
    const topic = guest.supabase.getChannels()[0].topic;
    const name = Buffer.from(topic);
    const trips = ['{', '[1,2', 'null', JSON.stringify([null, null, topic, 'broadcast', null]), new Uint8Array([4, name.length, 1, 0, 1, ...name, 120, 123]).buffer, new Uint8Array([4]).buffer, new Uint8Array(0).buffer];
    let fell = 0;
    const fall = () => fell++;
    process.on('uncaughtException', fall);
    for (const s of server.sockets) for (const data of trips) s.hear(data);
    await later(80);
    process.off('uncaughtException', fall);
    assert.equal(fell, 0);
    assert.equal(server.lines, 2, 'on the same line');
    host.live.act({ do: 'start' });
    await until(() => guest.room?.stage.at === 'ask', 'the first question');
    await goes(host, guest);
  });

  test('a cut line is mended within seconds, also when the first tries come to nothing', async () => {
    const server = makeServer();
    const [host, guest] = [person(server), person(server)];
    await opens(server, host);
    await comes(host, guest);
    server.cut = 3;
    const from = Date.now();
    [...server.sockets][0].close();
    await until(() => server.cut <= 0 && host.supabase.getChannels()[0]?.state === 'joined', 'the host to be back', 11_000);
    assert.ok(Date.now() - from < 7000, `${Date.now() - from} ms`);
    assert.deepEqual([host.history, guest.history], [['finding', 'in'], ['finding', 'in']]);
    await goes(host, guest);
  });

  test('a server without the room functions: that is heard once, at once, and it is not asked again', async () => {
    const server = makeServer();
    const asked = [];
    server.fetch = async url => {
      asked.push(String(url).split('/rest/v1/rpc/')[1]);
      return new Response(JSON.stringify({ code: 'PGRST202', message: 'no function' }), { status: 404, headers: { 'Content-Type': 'application/json' } });
    };
    for (const which of ['hostWire', 'guestWire']) {
      asked.length = 0;
      const phone = person(server);
      const heard = [];
      const wire = phone[which]('KTRW', { up: () => heard.push('up'), down: () => heard.push('down'), none: () => heard.push('none'), shut: () => heard.push('shut'), heard: () => heard.push('heard') });
      await later(2300);
      assert.deepEqual(heard, ['shut']);
      assert.equal(asked.length, 1);
      wire.close();
      await phone.supabase.realtime.disconnect();
    }
  });

  test('no connection: the phone says so, and leaves nothing behind', async () => {
    const server = makeServer();
    server.down = true;
    const guest = person(server);
    const heard = [];
    const wire = guest.guestWire('KTRW', { up: () => heard.push('up'), down: () => heard.push('down'), none: () => heard.push('none'), heard: () => heard.push('heard') });
    await later(120);
    assert.ok(heard.length && heard.every(x => x === 'down'), String(heard));
    wire.send('act', {});
    wire.wake();
    wire.close();
    wire.close();
    const n = heard.length;
    server.down = false;
    await later(1500);
    assert.equal(heard.length, n, 'nothing more is said once it is closed');
    assert.deepEqual(guest.supabase.getChannels(), []);
    await guest.supabase.realtime.disconnect();
  });
});
