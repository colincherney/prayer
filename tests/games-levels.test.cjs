// How well known each puzzle is (`level` in src/games/packs, read by forLevel in src/games/level.ts): that every grade is
// one there is, and that Easy and Hard each have a real part of every pack, with enough in it to play with.
const assert = require('node:assert/strict');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');

const { forLevel, knownOf } = load('src/games/level.ts');
const { BUILT_IN } = load('src/games/content/store.ts');
const { whoMayCome } = load('src/games/whoami/rules.ts');

/**
 * The fewest each game wants at Easy and at Hard: what it hands to forLevel (the game itself, or its rooms in
 * party/decks.ts, whichever is more), and for the clues what one crossword is made from (`enough` in cross/grid.ts).
 */
const LEAST = { word: 24, clue: 100, who: 24, fact: 24, emoji: 24, baskets: 24, road: 8 };
const name = x => x.word ?? x.answer ?? x.name ?? x.say ?? x.title ?? x.baskets?.map(b => b.name).join(' / ') ?? x.line ?? x.card;

test('every level is 1, 2 or 3, and only where there is such a thing', () => {
  for (const kind of Object.keys(LEAST)) {
    const odd = BUILT_IN[kind].filter(x => 'level' in x && ![1, 2, 3].includes(x.level));
    assert.deepEqual(odd.map(name), [], `${kind}: a level that is not one`);
  }
  for (const kind of ['potline', 'potcard']) assert.deepEqual(BUILT_IN[kind].filter(x => 'level' in x).map(name), [], `${kind} has no levels`);
});

for (const [kind, least] of Object.entries(LEAST)) {
  test(`${kind}: there is enough for Easy and for Hard, and they are not the same`, () => {
    const pack = BUILT_IN[kind];
    const easy = forLevel(pack, 'easy', least);
    const hard = forLevel(pack, 'hard', least);
    // (forLevel hands back the whole pack when a level has too few)
    for (const [level, part] of [['easy', easy], ['hard', hard]]) assert.ok(part.length >= least && part.length < pack.length, `${level}: ${part.length} of ${pack.length}, and it takes ${least}`);
    assert.ok(easy.every(x => knownOf(x) < 3) && hard.every(x => knownOf(x) > 1));
    assert.equal(forLevel(pack, 'medium', least), pack);
  });
}

test('who: there is enough for somebody who wants only the Bible, too', () => {
  const people = whoMayCome(BUILT_IN.who, true);
  for (const level of ['easy', 'hard']) {
    const part = forLevel(people, level, LEAST.who);
    assert.ok(part.length >= LEAST.who && part.length < people.length, `${level}: ${part.length} of ${people.length}`);
  }
});

test('fact: at every level both answers come up often enough that nobody can always say the same', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    const part = forLevel(BUILT_IN.fact, level);
    const so = part.filter(x => x.yes).length / part.length;
    assert.ok(so > 1 / 3 && so < 2 / 3, `${level}: ${Math.round(so * 100)} in a hundred are true`);
  }
});
