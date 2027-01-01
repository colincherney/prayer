// Everything that a question is about has to be in sight: every clue and every answer, on every phone. Who Am I? is the
// one with the most to hold (src/games/party/ui/place.ts works out how): five clues, up to six names, a person under a
// cloth and everybody along the foot. These are the phones with what their clock and home bar really take.
const assert = require('node:assert/strict');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');

const P = load('src/games/party/ui/place.ts');
const { linesAt } = load('src/games/happened/words.ts');
const { WHO: PEOPLE } = load('src/games/packs/who.ts');

const PHONES = {
  'iPhone SE': { width: 375, height: 667, top: 20, bottom: 0 },
  'iPhone 13 mini': { width: 375, height: 812, top: 50, bottom: 34 },
  'iPhone 15': { width: 393, height: 852, top: 59, bottom: 34 },
  'iPhone 17': { width: 402, height: 874, top: 62, bottom: 34 },
  'iPhone 17 Pro Max': { width: 440, height: 956, top: 62, bottom: 34 },
  'iPad mini': { width: 744, height: 1133, top: 24, bottom: 20 },
};
const SMALLEST = { width: 320, height: 568, top: 20, bottom: 0 };
/** As long as the longest clue that has been written so far, and as long as most are. Together more than any five were. */
const LONG = 'I once carried a whole city gate up a hill at night, and nobody asked me for it.';
const MOST = 'I grew up in Moab, and so did my sister-in-law, a while ago.';
const WORST = [LONG, MOST, LONG, MOST, LONG];
const sized = p => ({ width: Math.min(p.width, 520) - 32, clear: p.height - p.top - p.bottom });
const placed = (phone, answers, lines, big = 1) => {
  const { width, clear } = sized(phone);
  const page = P.pageFor({ clear, answers, clues: true, width, big });
  return { width, clear, page, clues: P.cluesFor({ h: page.middle, width, big, lines }) };
};
const named = Object.entries(PHONES).flatMap(([name, phone]) => [3, 4, 5, 6].map(answers => [name, phone, answers]));

test('five clues and all the answers are in sight on every iPhone, without scrolling', () => {
  for (const [name, phone, answers] of named) {
    const at = `${name}, ${answers} answers`;
    for (const { clues: lines } of PEOPLE) {
      const { clear, page, clues } = placed(phone, answers, lines);
      assert.ok(page.rest + page.middle <= clear, `${at}: the page is ${page.rest + page.middle} high, and there is ${clear}`);
      assert.ok(clues.tall <= page.middle, `${at}: the clues take ${clues.tall}, and there is ${page.middle}: ${lines.join(' ')}`);
    }
  }
});

test('so are clues as long as they ever get', () => {
  for (const [name, phone, answers] of named) {
    const { page, clues } = placed(phone, answers, WORST);
    assert.ok(clues.tall <= page.middle, `${name}, ${answers} answers: the clues take ${clues.tall}, and there is ${page.middle}`);
  }
});

test('the words never get too small to read, and an answer never too small to tap', () => {
  for (const [name, phone, answers] of [...named, ['the smallest', SMALLEST, 6]]) {
    const { page, clues } = placed(phone, answers, WORST);
    assert.ok(page.option >= 46, `${name}: an answer is ${page.option} high`);
    assert.ok(clues.newest.size >= 15 && clues.older.size >= 13.5, `${name}: ${clues.newest.size} and ${clues.older.size}`);
    assert.ok(clues.newest.size >= clues.older.size, `${name}: the newest clue is the smaller one`);
    assert.ok(clues.person >= 72, `${name}: somebody ${clues.person} high`);
  }
});

test('nothing changes place or size while the clues come in', () => {
  for (const [name, phone, answers] of named) {
    for (const { clues: all } of PEOPLE) {
      const first = placed(phone, answers, all.slice(0, 1)).clues;
      const last = placed(phone, answers, all).clues;
      assert.deepEqual([first.person, first.newest, first.older], [last.person, last.newest, last.older], `${name}, ${answers} answers: ${all.join(' ')}`);
    }
  }
});

test('the sums are the ones the words need', () => {
  const { width, clues } = placed(PHONES['iPhone 15'], 4, Array(5).fill(LONG));
  const inBubble = linesAt(LONG, clues.newest.size, clues.bubble);
  const under = linesAt(LONG, clues.older.size, P.underWide(width, 1));
  assert.ok(clues.tall >= Math.max(clues.person, inBubble * clues.newest.lead) + 4 * under * clues.older.lead);
});

test('with the letters set large there is less room, and the page still gives what it has', () => {
  for (const big of [1.15, 1.3]) {
    for (const [name, phone, answers] of named) {
      const { page, clues } = placed(phone, answers, PEOPLE[0].clues, big);
      assert.ok(page.middle > 120, `${name}, ${answers} answers, letters ${big}: ${page.middle}`);
      assert.ok(clues.person >= 72);
    }
  }
});
