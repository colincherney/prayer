// Did That Happen?: dealing a round, what is kept on the phone, and what a friend is told.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');
const { atHour, makeWorld, root } = require('./helpers/labsHarness.cjs');

const rules = load('src/games/happened/rules.ts');
const words = load('src/games/happened/words.ts');
const { FOOT, hang, hasLine, headOf, layOut } = load('src/games/happened/place.ts');
const { stream } = load('src/games/day.ts');
const { FACTS } = load('src/games/packs/fact.ts');
const { answer, arrange, canBecome, cardId, changeLevel, deal, isLong, isOver, levelOf, missedIn, missesLeft, readKept, ROUND, rowAt, scoreOf, startRound, topUp } = rules;

const card = (i, yes) => ({ say: `Card number ${i} says something.`, yes, why: `What happened with ${i}.`, ref: 'Genesis 1:1' });
/** `t` true cards and `f` tall tales, in a settled order. */
const pool = (t, f) => [...Array.from({ length: t }, (_, i) => card(i, true)), ...Array.from({ length: f }, (_, i) => card(1000 + i, false))];
const fresh = () => readKept(null);
const trueIn = cards => cards.filter(c => c.yes).length;
function longestRow(cards) {
  let best = 0;
  let run = 0;
  cards.forEach((c, i) => {
    run = i && cards[i - 1].yes === c.yes ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}
/** Plays a round through, answering with `say`. */
function play(kept, cards, next, say = c => c.yes) {
  let k = startRound(kept, cards, next);
  const dealt = k.round.cards;
  for (const c of dealt) k = answer(k, say(c));
  return { kept: k, dealt };
}

test('a round is ten cards, or the whole pool when there are fewer', () => {
  for (let n = 0; n <= 40; n++) {
    for (let t = 0; t <= n; t += n > 12 ? 5 : 1) {
      const cards = startRound(fresh(), pool(t, n - t), stream(n * 41 + t)).round?.cards ?? [];
      assert.equal(cards.length, Math.min(ROUND, n), `${t} true of ${n}`);
      assert.equal(new Set(cards.map(cardId)).size, cards.length, 'no card twice in one round');
    }
  }
});

test('the pool as it comes with the app can be played, whatever its size', () => {
  let kept = fresh();
  for (let r = 0; r < 30; r++) {
    const out = play(kept, FACTS, stream(r));
    kept = out.kept;
    assert.equal(out.dealt.length, Math.min(ROUND, FACTS.length));
    assert.equal(scoreOf(kept.round), out.dealt.length);
  }
});

test('the same card written twice in the pool is one card', () => {
  const cards = [...pool(4, 4), ...pool(4, 4)];
  assert.equal(startRound(fresh(), cards, stream(1)).round.cards.length, 8);
});

test('no card comes back until the whole pool has gone by', () => {
  for (const [t, f] of [[80, 80], [90, 70], [64, 96], [55, 45], [83, 80], [210, 190]]) {
    for (let seed = 0; seed < 8; seed++) {
      const all = pool(t, f);
      const next = stream(seed);
      let kept = fresh();
      const shown = new Set();
      for (let r = 0; r < Math.floor(all.length / ROUND); r++) {
        const out = play(kept, all, next);
        kept = out.kept;
        for (const c of out.dealt) {
          assert.ok(!shown.has(c.say), `${t}/${f}, seed ${seed}: a card came back in round ${r + 1}`);
          shown.add(c.say);
        }
      }
      // the round that finishes the pool takes every card that is left
      const last = play(kept, all, next).dealt;
      const left = all.filter(c => !shown.has(c.say));
      for (const c of left) assert.ok(last.includes(c), `${t}/${f}, seed ${seed}: a card was skipped`);
    }
  }
});

test('after the pool has gone by, the cards from longest ago come first', () => {
  const all = pool(20, 20);
  const next = stream(7);
  let kept = fresh();
  const rounds = [];
  for (let r = 0; r < 12; r++) {
    const out = play(kept, all, next);
    kept = out.kept;
    rounds.push(out.dealt.map(c => c.say));
  }
  // with four rounds to a pool, nothing seen in the last two rounds is ever dealt again
  for (let r = 2; r < 12; r++) for (const say of rounds[r]) assert.ok(!rounds[r - 1].includes(say) && !rounds[r - 2].includes(say), `round ${r + 1} repeats a card too soon`);
});

test('new cards that arrive later are dealt before old ones', () => {
  let kept = fresh();
  for (let r = 0; r < 4; r++) kept = play(kept, pool(20, 20), stream(r)).kept;
  const more = [...pool(20, 20), ...Array.from({ length: 10 }, (_, i) => card(5000 + i, i % 2 === 0))];
  const { dealt } = play(kept, more, stream(9));
  assert.ok(dealt.every(c => /5\d\d\d/.test(c.say)), 'all ten are the new ones');
});

test('true ones and tall tales come about half and half, and not always five of each', () => {
  const counts = new Map();
  for (let seed = 0; seed < 80; seed++) {
    const next = stream(seed);
    let kept = fresh();
    for (let r = 0; r < 12; r++) {
      const out = play(kept, pool(85, 78), next);
      kept = out.kept;
      const t = trueIn(out.dealt);
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  const seen = [...counts.keys()].sort((a, b) => a - b);
  assert.ok(seen[0] >= 3 && seen[seen.length - 1] <= 7, `true ones in a round ran from ${seen[0]} to ${seen[seen.length - 1]}`);
  const all = [...counts.values()].reduce((a, b) => a + b, 0);
  const middle = [4, 5, 6].reduce((n, t) => n + (counts.get(t) ?? 0), 0);
  assert.ok(middle / all > 0.97, 'nearly every round has four, five or six true ones');
  assert.ok((counts.get(5) ?? 0) / all < 0.75, 'it is not five every time');
});

test('never four of the same answer in a row, from any pool that has two or more of each', () => {
  for (const [t, f] of [[80, 80], [30, 9], [9, 60], [100, 20], [2, 50], [50, 2], [6, 5], [3, 7]]) {
    for (let seed = 0; seed < 25; seed++) {
      const next = stream(seed * 13 + t);
      let kept = fresh();
      for (let r = 0; r < 14; r++) {
        const out = play(kept, pool(t, f), next);
        kept = out.kept;
        assert.ok(longestRow(out.dealt) <= 3, `${t}/${f}: ${out.dealt.map(c => (c.yes ? 'T' : 'f')).join('')}`);
      }
    }
  }
});

test('cards that are nearly all alike are spread as evenly as they can be', () => {
  for (let t = 0; t <= ROUND; t++) {
    for (let seed = 0; seed < 40; seed++) {
      const cards = pool(t, ROUND - t);
      const out = arrange(cards, stream(seed));
      assert.deepEqual(out.map(c => c.say).sort(), cards.map(c => c.say).sort(), 'the same cards');
      const many = Math.max(t, ROUND - t);
      const shortest = Math.ceil(many / (ROUND - many + 1));
      assert.ok(longestRow(out) <= Math.max(3, shortest), `${t} true: a row of ${longestRow(out)}`);
    }
  }
});

test('the order cannot be guessed: a true card is first about as often as a tall tale', () => {
  let first = 0;
  const cards = pool(80, 80);
  for (let seed = 0; seed < 1000; seed++) first += Number(startRound(fresh(), cards, stream(seed * 31)).round.cards[0].yes);
  assert.ok(first > 400 && first < 600, `${first} of 1000`);
});

test('the very first round is the ten the pool opens with, and the first of them is on top', () => {
  // the opening ten as the pack might have them: half and half, and then a great many more
  const opening = [1, 0, 0, 1, 1, 1, 0, 1, 0, 0].map((t, i) => card(9000 + i, !!t));
  const all = [...opening, ...pool(70, 70)];
  const orders = new Set();
  for (let seed = 0; seed < 200; seed++) {
    const next = stream(seed);
    const first = play(fresh(), all, next);
    assert.equal(first.dealt[0], opening[0], 'the pool’s first card is on top');
    assert.deepEqual(first.dealt.map(c => c.say).sort(), opening.map(c => c.say).sort(), 'and the other nine are under it');
    assert.ok(longestRow(first.dealt) <= 3, 'with the one on top counted');
    orders.add(first.dealt.map(c => c.say).join());
    // from then on it is dealt like any other
    const second = play(first.kept, all, next).dealt;
    assert.ok(second.every(c => !opening.includes(c)), 'nothing comes straight back');
  }
  assert.ok(orders.size > 100, 'the nine are not always in the same order');
  // somebody who left in the middle of their first round, or lost it, is not given those ten again
  const left = { ...startRound(fresh(), all, stream(1)), round: null };
  assert.ok(startRound(left, all, stream(2)).round.cards.every(c => !opening.includes(c)));
  // a pool that opens with ten of the same answer is dealt as usual
  assert.ok(longestRow(startRound(fresh(), pool(80, 80), stream(3)).round.cards) <= 3);
});

test('the pack opens well, and then every card in it comes round once', () => {
  for (let seed = 0; seed < 20; seed++) {
    const next = stream(seed);
    let kept = fresh();
    const shown = new Set();
    for (let r = 0; r < Math.floor(FACTS.length / ROUND); r++) {
      const out = play(kept, FACTS, next);
      kept = out.kept;
      if (r === 0) assert.equal(out.dealt[0], FACTS[0]);
      assert.ok(longestRow(out.dealt) <= 3, `round ${r + 1}`);
      for (const c of out.dealt) {
        assert.ok(!shown.has(c.say), `round ${r + 1} repeats: ${c.say}`);
        shown.add(c.say);
      }
    }
  }
});

test('the same seed deals the same round', () => {
  const a = deal(pool(40, 40), [], stream(5)).map(c => c.say);
  assert.deepEqual(a, deal(pool(40, 40), [], stream(5)).map(c => c.say));
});

test('answers are counted, and the best score is kept', () => {
  let { kept } = play(fresh(), pool(40, 40), stream(1), c => c.yes);
  assert.equal(scoreOf(kept.round), 10);
  assert.equal(kept.best, 10);
  assert.equal(kept.rounds, 1);
  assert.equal(kept.round.before, null, 'there was no best before the first round');
  assert.deepEqual(missedIn(kept.round), []);
  kept = play(kept, pool(40, 40), stream(2), c => !c.yes).kept;
  assert.equal(scoreOf(kept.round), 0);
  assert.equal(kept.best, 10);
  assert.equal(kept.round.before, 10);
  assert.equal(missedIn(kept.round).length, 10);
  assert.ok(isOver(kept.round));
  assert.equal(answer(kept, true), kept, 'an answer after the end changes nothing');
});

test('how many have been right in a row', () => {
  const cards = pool(6, 0);
  const round = { cards, said: [true, true, false, true, true, true] };
  assert.deepEqual(cards.map((_, i) => rowAt(round, i)), [1, 2, 0, 1, 2, 3]);
});

test('a short round does not count as a best out of ten', () => {
  const { kept } = play(fresh(), pool(1, 1), stream(1));
  assert.equal(scoreOf(kept.round), 2);
  assert.equal(kept.best, null);
  assert.equal(kept.rounds, 1);
});

test('a round in the middle comes back just as it was, and a finished one does not', () => {
  let kept = startRound(fresh(), pool(40, 40), stream(3));
  for (let i = 0; i < 4; i++) kept = answer(kept, i % 2 === 0);
  const back = readKept(JSON.parse(JSON.stringify(kept)));
  assert.deepEqual(back, kept);
  for (let i = 4; i < 10; i++) kept = answer(kept, true);
  const after = readKept(JSON.parse(JSON.stringify(kept)));
  assert.equal(after.round, null);
  assert.equal(after.best, kept.best);
  assert.deepEqual(after.seen, kept.seen);
});

test('anything at all can have been saved', () => {
  const good = startRound(fresh(), pool(40, 40), stream(3));
  const empty = { round: null, seen: [], best: null, easy: null, hard: null, rounds: 0 };
  for (const junk of [null, undefined, 0, 7, '', 'hello', true, [], [1, 2], {}, { round: 5 }, { round: {} }, { round: { cards: 'x', said: [] } }, { seen: 'abc', best: '9', rounds: -3 }, { best: 11, rounds: 1.5 }, { best: NaN, seen: [null, {}, 5] }]) {
    assert.deepEqual(readKept(junk), empty, JSON.stringify(junk));
  }
  const spoil = change => {
    const copy = JSON.parse(JSON.stringify(good));
    change(copy.round);
    return readKept(copy).round;
  };
  assert.equal(spoil(r => (r.cards[3].yes = 'yes')), null);
  assert.equal(spoil(r => delete r.cards[0].why), null);
  assert.equal(spoil(r => (r.cards[9] = null)), null);
  assert.equal(spoil(r => (r.cards[2].say = 'x'.repeat(900))), null);
  assert.equal(spoil(r => (r.cards = [])), null);
  assert.equal(spoil(r => (r.said = [1, 0])), null);
  assert.equal(spoil(r => (r.said = Array(10).fill(true))), null);
  assert.equal(spoil(r => (r.said = Array(40).fill(true))), null);
  assert.equal(spoil(r => (r.cards = [...r.cards, ...r.cards])), null);
  assert.notEqual(spoil(r => (r.extra = 1)), null, 'something more than we know about does no harm');
  assert.deepEqual(readKept({ seen: ['a1', 'a1', 4, 'b2', 'far too long to be a card'] }).seen, ['a1', 'b2']);
  // and a round can be dealt on top of any of it
  assert.equal(startRound(readKept({ seen: ['zz', 9], best: 'x' }), pool(20, 20), stream(1)).round.cards.length, 10);
});

/* ------------------------------ easy, medium, hard ------------------------------ */

/** A pool that somebody has graded: a third well known, a third in between, a third for those who read the small print. */
const graded = (t, f) => pool(t, f).map((c, i) => ({ ...c, level: (i % 3) + 1 }));
const gradeOf = (cards, c) => cards.find(x => x.say === c.say).level;
/** Plays a round at a level to its end, as the screen does it. */
function playAt(level, kept, cards, next, say = c => c.yes, most = 400) {
  let k = startRound(kept, cards, next, level);
  let n = 0;
  while (!isOver(k.round) && n++ < most) k = topUp(answer(k, say(k.round.cards[k.round.said.length])), cards, next);
  return k;
}

test('Medium is the game as it was: the same cards, nothing said about a level, and old saves are Medium', () => {
  for (let seed = 0; seed < 30; seed++) {
    const a = startRound(fresh(), FACTS, stream(seed));
    assert.deepEqual(startRound(fresh(), FACTS, stream(seed), 'medium'), a);
    assert.deepEqual(Object.keys(a.round).sort(), ['cards', 'said']);
    assert.equal(levelOf(a.round), 'medium');
    assert.equal(topUp(a, FACTS, stream(1)), a, 'and ten cards are ten cards');
  }
  const old = { round: { cards: pool(5, 5), said: [true, false] }, seen: ['a1'], best: 8, rounds: 3 };
  const back = readKept(JSON.parse(JSON.stringify(old)));
  assert.deepEqual(back, { ...old, easy: null, hard: null });
  assert.equal(levelOf(back.round), 'medium');
});

test('Easy has the well known cards and Hard the sly ones, and a pool nobody has graded serves both', () => {
  const cards = graded(60, 60);
  for (let seed = 0; seed < 20; seed++) {
    const next = stream(seed);
    for (const c of startRound(fresh(), cards, next, 'easy').round.cards) assert.ok(gradeOf(cards, c) <= 2);
    const run = playAt('hard', fresh(), cards, next, c => c.yes, 70);
    for (const c of run.round.cards) assert.ok(gradeOf(cards, c) >= 2);
    for (const level of ['easy', 'hard']) assert.equal(startRound(fresh(), pool(40, 40), next, level).round.cards.length, 10);
  }
});

test('each level can be won and lost, and keeps its own best', () => {
  const cards = pool(60, 60);
  for (const level of ['easy', 'medium', 'hard']) {
    const own = level === 'medium' ? 'best' : level;
    const lost = playAt(level, fresh(), cards, stream(3), c => !c.yes);
    assert.ok(isOver(lost.round), level);
    assert.equal(scoreOf(lost.round), 0);
    assert.equal(lost.round.said.length, level === 'hard' ? 3 : 10, 'three that fool you are the end at Hard');
    assert.equal(lost[own], 0);
    const won = playAt(level, lost, cards, stream(4));
    assert.ok(isOver(won.round));
    assert.equal(scoreOf(won.round), level === 'hard' ? 120 : 10, 'at Hard it goes on as long as there are cards');
    assert.equal(won[own], scoreOf(won.round));
    assert.equal(won.round.before, 0);
    for (const other of ['best', 'easy', 'hard']) if (other !== own) assert.equal(won[other], null, `${level} leaves ${other} alone`);
    assert.equal(won.rounds, 2);
  }
});

test('a run at Hard: no card twice, never four alike in a row, and it ends with the third that fools you', () => {
  const cards = pool(90, 90);
  for (let seed = 0; seed < 25; seed++) {
    const next = stream(seed);
    let k = startRound(fresh(), cards, next, 'hard');
    let wrong = 0;
    while (!isOver(k.round)) {
      assert.ok(k.round.cards.length > k.round.said.length, 'there is always a card on top');
      assert.equal(missesLeft(k.round), 3 - wrong);
      const c = k.round.cards[k.round.said.length];
      const right = next() < 0.85;
      if (!right) wrong++;
      k = topUp(answer(k, right ? c.yes : !c.yes), cards, next);
      assert.equal(k.seen.length, k.round.said.length, 'a card has gone by once it has been answered, and not before');
      // it can be left and come back to at any card
      if (!isOver(k.round)) assert.deepEqual(readKept(JSON.parse(JSON.stringify(k))), k);
    }
    assert.equal(wrong, 3);
    assert.equal(missedIn(k.round).length, 3);
    assert.equal(k.hard, k.round.said.length - 3);
    const shown = k.round.cards.slice(0, k.round.said.length);
    assert.equal(new Set(shown.map(cardId)).size, shown.length, 'no card twice');
    assert.ok(longestRow(k.round.cards) <= 3, k.round.cards.map(c => (c.yes ? 'T' : 'f')).join(''));
    assert.equal(readKept(JSON.parse(JSON.stringify(k))).round, null, 'a finished one is not brought back');
  }
});

test('in the middle of a round it can get easier, and never harder', () => {
  const cards = graded(60, 60);
  const next = stream(8);
  const order = ['easy', 'medium', 'hard'];
  for (const from of order) {
    for (const to of order) {
      // before the first card, anything goes: new cards are dealt
      const k = startRound(fresh(), cards, next, from);
      const dealt = changeLevel(k, to, cards, next);
      assert.equal(levelOf(dealt.round), to);
      assert.equal(dealt.round.said.length, 0);
      // after it, only down
      let mid = k;
      for (let i = 0; i < 4; i++) mid = topUp(answer(mid, i !== 1), cards, next);
      const after = changeLevel(mid, to, cards, next);
      const down = order.indexOf(to) < order.indexOf(from);
      assert.equal(canBecome(mid.round, to), down);
      if (!down) {
        assert.equal(after, mid, `${from} does not become ${to}`);
        continue;
      }
      assert.equal(levelOf(after.round), to);
      assert.deepEqual(after.round.said, mid.round.said, 'what was answered stays answered');
      assert.deepEqual(after.round.cards.slice(0, 4), mid.round.cards.slice(0, 4));
      assert.equal(after.round.cards.length, 10);
      assert.equal(new Set(after.round.cards.map(cardId)).size, 10);
      assert.ok(longestRow(after.round.cards.slice(4)) <= 3);
      if (to === 'easy') for (const c of after.round.cards.slice(4)) assert.ok(gradeOf(cards, c) <= 2, 'the ones to come are well known');
      let end = after;
      while (!isOver(end.round)) end = answer(end, end.round.cards[end.round.said.length].yes);
      assert.equal(end.round.said.length, 10);
      assert.equal(end[to === 'medium' ? 'best' : to], scoreOf(end.round));
    }
  }
  // a long run at Hard has gone past ten, and how far it got is its score: it stays, and the level is for the next round
  let run = startRound(fresh(), cards, next, 'hard');
  for (let i = 0; i < 14; i++) run = topUp(answer(run, run.round.cards[i].yes), cards, next);
  assert.equal(isLong(run.round), true);
  for (const to of ['easy', 'medium', 'hard']) assert.equal(changeLevel(run, to, cards, next), run);
});

/* ------------------------------ the words ------------------------------ */

test('there is a sentence for every score from 0 to 10, all different and short', () => {
  assert.equal(words.LINES.length, 11);
  assert.equal(new Set(words.LINES).size, 11);
  for (const line of words.LINES) {
    assert.ok(line.length <= 110, line);
    assert.ok(!/['"!]/.test(line), `curly apostrophes, and no shouting: ${line}`);
  }
  for (let of = 1; of <= ROUND; of++) for (let s = 0; s <= of; s++) assert.ok(words.endLine(s, of).length > 10);
});

test('the best score is spoken of truly', () => {
  assert.match(words.bestLine(4, null), /beat/);
  assert.match(words.bestLine(8, 6), /best yet.*6/);
  assert.match(words.bestLine(6, 6), /ties/);
  assert.match(words.bestLine(3, 9), /so far is 9/);
});

test('the turned card says whether you were right, and a run gets a word of its own', () => {
  for (let i = 0; i < 10; i++) {
    for (let row = 0; row <= i + 1; row++) {
      const { head } = words.verdict(row > 0, i, row);
      assert.ok(head.length <= 17, `it has to fit on one line: ${head}`);
      const aloud = words.toldWords(card(1, true), row > 0, i, row);
      assert.match(aloud, row > 0 ? /^(You’re right|You knew it|Right you are)\./ : /^(It fooled you|That one got you|Not this time)\./);
      assert.match(aloud, /It happened\. What happened with 1\. Genesis 1:1\.$/);
    }
  }
  assert.equal(words.verdict(true, 4, 3).head, 'Three in a row.');
  assert.equal(words.verdict(true, 7, 5).head, 'Five in a row.');
  assert.equal(words.verdict(true, 3, 4).head, 'You’re right.');
  assert.match(words.toldWords(card(1, false), true, 0, 1), /It’s a tall tale\./);
  // the third one to fool you at Hard says why it is over
  assert.equal(words.verdict(false, 4, 0, true).head, 'That makes three.');
  assert.match(words.toldWords(card(1, true), false, 4, 0, true), /^It fooled you\. That makes three\. It happened\./);
  assert.equal(words.verdict(true, 4, 1, true).head, words.verdict(true, 4, 1).head);
});

const told = (cards, said) => words.shareLine({ cards, said });

test('what a friend is told: the score, and who did the fooling', () => {
  const donkey = { say: 'A donkey once talked back to a prophet.', yes: true, why: 'x', ref: 'Numbers 22:28' };
  const rest = pool(4, 5);
  const cards = [donkey, ...rest];
  assert.equal(told(cards, cards.map(c => (c === donkey ? !c.yes : c.yes))), 'I got 9 of 10 on Did That Happen? A donkey fooled me.');
  assert.equal(told(cards, cards.map(c => c.yes)), 'I got 10 of 10 on Did That Happen? Nothing got past me.');
  assert.equal(told(cards, cards.map(c => !c.yes)), 'I got 0 of 10 on Did That Happen? Every single one fooled me.');
  assert.equal(told(cards, cards.map((c, i) => (i > 7 ? !c.yes : c.yes))), 'I got 8 of 10 on Did That Happen? Two of them fooled me.');
});

test('what a friend is told gives no answer away', () => {
  const all = [...FACTS, ...pool(12, 12), { say: 'Noah kept two lions in the kitchen.', yes: false, why: 'The lions had their own room.', ref: 'Genesis 6:14' }];
  const flip = c => ({ ...c, yes: !c.yes });
  for (let seed = 0; seed < 300; seed++) {
    const next = stream(seed);
    const { kept } = play(fresh(), all, next, c => (next() < 0.5 ? c.yes : !c.yes));
    const { cards, said } = kept.round;
    const line = told(cards, said);
    // the very same words come out if every answer had been the other way round
    assert.equal(line, told(cards.map(flip), said.map(s => !s)));
    const tail = line.split('Did That Happen? ')[1];
    for (const c of cards) for (const secret of [c.say, c.why, c.ref]) assert.ok(!line.includes(secret), line);
    assert.ok(!/true|false|tale|happen|real|bible|never|did/i.test(tail), tail);
    assert.ok(tail.split(' ').length <= 6, tail);
  }
});

test('words are never set larger than the box they go in', () => {
  const long = 'A prophet once told a king that his bedroom would be full of frogs, and that they would sit in the ovens too.';
  for (const [w, h] of [[236, 181], [290, 300], [324, 340], [236, 120]]) {
    const size = words.fitSize(long, w, h, 32, 14);
    assert.ok(words.linesAt(long, size, w) * size * 1.34 <= h, `${size} in ${w} by ${h}`);
    assert.ok(size === 32 || words.linesAt(long, size + 1, w) * (size + 1) * 1.34 > h, 'and no smaller than it has to be');
  }
  assert.equal(words.fitSize('Short.', 300, 300, 32, 14), 32);
  assert.equal(words.fitSize(long, 60, 20, 32, 14), 14, 'the smallest there is, when nothing fits');
});

test('every card that comes with the app fits the smallest phone, front and back', () => {
  for (const c of FACTS) {
    assert.ok(words.fitSize(c.say, 236, 181, 32, 16) >= 20, `the front would be tiny: ${c.say}`);
    assert.ok(words.fitSize(c.why, 236, 92, 21, 13, 1.42) >= 14, `the back would be tiny: ${c.why}`);
  }
});

test('the lines are evened out without making one more of them', () => {
  const text = 'Samson lost a haircut contest to a barber named Steve.';
  const even = words.evenWidth(text, 32, 290);
  assert.ok(even < 290 && even > 150, `${even}`);
  for (const c of [...FACTS, { say: text, why: 'One.' }]) {
    for (const [line, size, width] of [[c.say, 30, 290], [c.say, 24, 236], [c.why, 19, 290], [c.why, 15, 240]]) {
      const w = words.evenWidth(line, size, width);
      assert.ok(w > 0 && w <= width, `${w} of ${width}`);
      assert.equal(words.linesAt(line, size, w), words.linesAt(line, size, width), line);
    }
  }
});

test('a box is never squeezed below its longest word, and one line keeps the whole of it', () => {
  // (the rooms with friends use it for short lines too: a long name by itself was broken in two)
  for (const line of ['Congratulations.', 'Waiting', 'You’re right.', 'Nebuchadnezzar']) assert.equal(words.evenWidth(line, 21, 300), 300, line);
  for (const [line, longest] of [['Waiting for Nebuchadnezzar', 'Nebuchadnezzar'], ['Everybody remembers Nebuchadnezzar and his furnace, and nobody else.', 'Nebuchadnezzar']]) {
    for (const width of [170, 200, 260]) {
      const box = words.evenWidth(line, 21, width);
      let whole = width;
      while (words.linesAt(`${longest} ${longest}`, 21, whole) > 1) whole += 3; // two of them and a space on one line
      assert.ok(box >= Math.min(width, (whole - 21 * 0.25) / 2), `${box} of ${width}: ${line}`);
      assert.equal(words.linesAt(line, 21, box), words.linesAt(line, 21, width));
    }
  }
});

/* ------------------------------ where everything goes ------------------------------ */

/** [name, width, height, clock, home bar] */
const PHONES = [['SE', 320, 568, 20, 0], ['SE 3', 375, 667, 20, 0], ['a mini set to large', 320, 693, 47, 30], ['mini', 375, 812, 50, 34], ['14', 390, 844, 47, 34], ['15', 393, 852, 59, 34], ['Max', 430, 932, 59, 34], ['small Android', 360, 640, 24, 0], ['Android', 360, 800, 30, 24], ['tall Android', 412, 915, 36, 24], ['tablet', 820, 1180, 24, 20]];
const everyPhone = check => {
  for (const [name, W, H, top, bottom] of PHONES) for (const big of [0.85, 1, 1.15, 1.3, 2]) check({ W, H, top, bottom, big }, `${name}, letters ${big}`);
};

test('on every phone the cards, the pal and the answers have room, and nothing lies over the title', () => {
  everyPhone((phone, name) => {
    const at = layOut(phone);
    const head = headOf(phone, hasLine(phone.H));
    const foot = phone.H - phone.bottom - 12 - FOOT;
    assert.ok(at.w > 0 && at.left >= 20 && at.left * 2 + at.w === phone.W, name);
    assert.ok(at.h >= 236, `${name}: a card of ${at.h} cannot hold its back`);
    assert.ok(at.edge - at.peek >= head - 1, `${name}: the pal is on the title`);
    assert.ok(at.edge + at.h + 20 <= foot, `${name}: the stack is on the answers`);
    assert.ok(at.pal === 0 || (at.pal >= 48 && at.pal <= 128), `${name}: a pal of ${at.pal}`);
    const told = layOut(phone, 400);
    assert.ok(Math.abs(told.edge - (phone.H - phone.bottom - 82 - 400 + told.top + told.peek)) <= 1, `${name}: the page has measured its table, and is not believed`);
  });
  assert.ok(layOut({ W: 320, H: 568, top: 20, bottom: 0, big: 1 }).pal > 80, 'the pal is there on the smallest phone');
});

test('the street behind them keeps clear of the title, and ends behind the cards', () => {
  everyPhone((phone, name) => {
    const { edge, h } = layOut(phone);
    const k = Math.max(1, phone.W / 390);
    const { y, height, rope } = hang(phone, edge);
    const on = board => y + ((height - 300) / 2 + board) * k;
    assert.ok(height >= 220 && height <= 380, `${name}: it is painted for 220 to 380, and this is ${height}`);
    assert.ok(y + (99.5 + rope) * k <= phone.top + 62 + 8, `${name}: a lamp hangs on the title`);
    assert.ok(y + height * k >= edge + 20, `${name}: it ends before the cards begin`);
    assert.ok(y + height * k <= edge + h, `${name}: it goes on under the cards`);
    // the donkey: beside the title, or under it
    const title = 20 + 258 * Math.min(phone.big, 1.3);
    const eyes = on(132);
    assert.ok(title <= phone.W - 80 * k || eyes > headOf(phone, false), `${name}: the title is on his eyes`);
    assert.ok(on(150) < edge, `${name}: his eyes are behind the cards`);
  });
});

/* ------------------------------ the screen ------------------------------ */

for (const reduced of [false, true]) {
  test(`a whole round can be played to its end page${reduced ? ' with reduced motion' : ''}, and is kept`, async () => {
    const KEY = 'saint.games.happened';
    // (the harness presses each button three times at most, and there are two to answer with: five more cards is what it can do)
    let start = startRound(fresh(), pool(30, 30), stream(4));
    for (let i = 0; i < 5; i++) start = answer(start, i % 2 === 0);
    const storage = { [KEY]: JSON.stringify(start) };
    const w = makeWorld({ width: 390, height: 844, top: 47, bottom: 34, dark: reduced, reduced, questsDone: 1, event: false, data: 'empty', tiny: true, storage });
    let text = '';
    await atHour(8, async () => {
      const mod = w.load(path.join(root, 'src/app/games/happened.tsx'));
      text = await w.mount('happened.tsx', w.React.createElement(mod.default), { presses: 90 });
    });
    assert.deepEqual(w.problems, [], w.problems.join('\n'));
    const kept = readKept(JSON.parse(storage[KEY]));
    assert.ok(kept.rounds >= 1, `the round was finished (${kept.rounds}): ${text.slice(0, 200)}`);
    assert.ok([kept.best, kept.easy, kept.hard].some(b => b !== null), 'and its score was kept');
    assert.match(storage['saint.games.played'] ?? '', /"happened":"\d{4}-\d\d-\d\d"/, 'and the game is marked as played today');
  });
}

for (const level of ['easy', 'medium', 'hard']) {
  test(`the screen at ${level}: a round that is nearly over is played to its end, and another is begun`, async () => {
    const KEY = 'saint.games.happened';
    let start = startRound(fresh(), FACTS, stream(6), level);
    // eight right, and at Hard two that got away: whatever is pressed next, the end is near
    for (let i = 0; i < 8; i++) start = topUp(answer(start, start.round.cards[i].yes), FACTS, stream(i));
    if (level === 'hard') for (let i = 8; i < 10; i++) start = topUp(answer(start, !start.round.cards[i].yes), FACTS, stream(i));
    const storage = { [KEY]: JSON.stringify(start), [`${KEY}.level`]: JSON.stringify(level) };
    const w = makeWorld({ width: 320, height: 568, top: 20, bottom: 0, dark: level === 'hard', reduced: false, questsDone: 1, event: false, data: 'empty', tiny: true, storage });
    await atHour(8, async () => {
      const mod = w.load(path.join(root, 'src/app/games/happened.tsx'));
      await w.mount('happened.tsx', w.React.createElement(mod.default), { presses: 70 });
    });
    assert.deepEqual(w.problems, [], w.problems.join('\n'));
    assert.ok(readKept(JSON.parse(storage[KEY])).rounds >= 1, 'the round was finished');
  });
}

test('the words of each level: what it is, which card it is, how it went, and what a friend is told', () => {
  for (const level of ['easy', 'medium', 'hard']) assert.ok(words.SAYS[level].length <= 70, words.SAYS[level]);
  const run = (right, wrong, level) => {
    const cards = pool(right + wrong + 4, 0);
    return { cards, said: [...Array(right).fill(true), ...Array(wrong).fill(false)], ...(level === 'medium' ? {} : { level }) };
  };
  const ten = { ...run(8, 2, 'medium'), cards: pool(10, 0) };
  assert.equal(words.whichOne(ten, 2), '3 of 10');
  assert.equal(words.scoreWords(ten), '8 of 10');
  assert.equal(words.roundLine(ten), words.LINES[8]);
  assert.match(told({ ...ten, level: 'easy' }.cards, ten.said), /^I got 8 of 10 on Did That Happen\?/);
  assert.match(words.shareLine({ ...ten, level: 'easy' }), /^I got 8 of 10, Easy, on Did That Happen\? /);
  assert.equal(words.whichOne(run(6, 1, 'hard'), 7), 'Card 8, two misses left');
  assert.equal(words.whichOne(run(6, 2, 'hard'), 8), 'Card 9, one miss left');
  assert.match(words.shareLine(run(14, 3, 'hard')), /^I got 14 right, Hard, on Did That Happen\? Three of them fooled me\.$/);
  const lines = new Set();
  for (let n = 0; n <= 60; n++) {
    const line = words.roundLine(run(n, 3, 'hard'));
    assert.ok(line.length > 10 && line.length <= 110 && !/['"!]/.test(line), `${n}: ${line}`);
    lines.add(line);
  }
  assert.equal(lines.size, 6);
  assert.match(words.roundLine({ ...run(9, 0, 'hard'), cards: pool(9, 0) }), /every sly card/);
  assert.equal(words.bestLine(12, 9, 'hard'), 'Your best yet at Hard. It was 9 before.');
  assert.equal(words.bestLine(6, 6, 'easy'), 'That ties your best at Easy.');
});
