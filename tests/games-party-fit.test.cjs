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

test('so are they when every answer is a long name that takes two lines', () => {
  const longest = PEOPLE.map(p => p.name).sort((a, b) => b.length - a.length);
  for (const [name, phone, answers] of named) for (const big of [1, 1.118]) {
    const { width, clear } = sized(phone);
    const labels = longest.slice(0, answers);
    const page = P.pageFor({ clear, answers, labels, clues: true, width, big });
    const rows = Array.from({ length: Math.ceil(answers / 2) }, (_, r) => Math.max(...labels.slice(r * 2, r * 2 + 2).map(l => P.answerHigh(l, page.option, (width - page.gap) / 2, big))));
    const real = rows.reduce((a, b) => a + b, 0) + (rows.length - 1) * page.gap;
    assert.equal(page.options, real, name);
    if (big > 1 && phone.height < 700) continue;
    for (const { clues: lines } of PEOPLE) {
      const { tall } = P.cluesFor({ h: page.middle, width, big, lines });
      assert.ok(tall <= page.middle, `${name}, ${answers} answers at ${big}: the clues take ${tall}, and there is ${page.middle}`);
    }
  }
});

test('an answer is broken into lines at the size it is drawn in', () => {
  const { answerWidth } = load('src/games/party/ui/words.ts');
  const { EMOJI } = load('src/games/packs/emoji.ts');
  const labels = [...PEOPLE.map(p => p.name), ...EMOJI.map(p => p.title)].filter(Boolean);
  assert.ok(labels.length > 200);
  for (const big of [1.118, 1.2, 1.353]) for (const label of labels) {
    const { size } = P.answerText(label, 60);
    const drawn = size * Math.min(big, 1.2);
    assert.equal(linesAt(label, drawn, answerWidth(label, drawn, 145)), linesAt(label, drawn, 145), `${label} at ${big}`);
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

/* ------------------------------ the pages round the games ------------------------------ */

const SIZES = [1, 1.118, 1.235, 1.3, 2];
const wide = p => Math.min(p.width, 520);
const clearOf = p => p.height - p.top - p.bottom;
const isSmall = p => p.height < 700;
const phones = Object.entries(PHONES);

test('the host sees every choice in the waiting room: the game, how hard it is, and who may come', () => {
  for (const [name, phone] of phones) for (const big of SIZES) {
    const lobby = { clear: clearOf(phone), page: wide(phone), big, host: true, small: isSmall(phone) };
    const { near, says, folds } = P.ringFor(lobby);
    const high = P.ringHigh(near) * (wide(phone) / 350) + P.underRing({ ...lobby, says, folds }) + 70;
    if (big === 1) assert.equal(folds, isSmall(phone), `${name}: both rows of choices are open where there is room`);
    // (the last twelve points of it are air)
    assert.ok(high - 12 <= clearOf(phone), `${name} at ${big}: ${Math.round(high - clearOf(phone))} too high`);
    assert.ok(near >= 0.62 && near <= 0.88, `${name}: they sit ${near} apart`);
  }
  // on the largest phone there is room for the line that says what a level means, too
  const max = PHONES['iPhone 17 Pro Max'];
  assert.equal(P.ringFor({ clear: clearOf(max), page: 440, big: 1, host: true, small: false }).says, true);
});

test('a friend who waits sees what will be played, and can send the invite on', () => {
  for (const [name, phone] of phones) for (const big of SIZES) {
    const lobby = { clear: clearOf(phone), page: wide(phone), big, host: false, small: isSmall(phone) };
    const { near } = P.ringFor(lobby);
    assert.ok(P.ringHigh(near) * (wide(phone) / 350) + P.underRing(lobby) + 70 - 12 <= clearOf(phone), `${name} at ${big}`);
    assert.ok(near <= 1);
  }
});

test('with larger letters the first page still has both ways in and the pals on it', () => {
  assert.equal(P.belowStart(1), 312);
  assert.equal(P.belowStart(1.3), 411);
  assert.equal(P.belowStart(3), 411, 'the letters stop growing there');
  assert.equal(P.belowStart(1, true), 332, 'and where a game is named, its second line');
  assert.equal(P.belowStatus(1, 2), P.belowStatus(1, 3), 'the picture is no larger over a short sentence');
  assert.equal(P.belowStatus(1, 4) - P.belowStatus(1, 3), 30);
  assert.ok(P.belowStatus(1.4, 5) >= 188 + 5 * 42);
});

test('all five games are on the page where one is picked for the pals', () => {
  for (const [name, phone] of phones) for (const big of SIZES) {
    const { picture, gap, row, lines } = P.pickFor({ clear: clearOf(phone), big });
    const high = picture * (wide(phone) / 350) + 16 + 5 * row + 4 * gap;
    assert.ok(high <= clearOf(phone), `${name} at ${big}: ${Math.round(high - clearOf(phone))} too high`);
    assert.ok(row >= 60);
    if (big === 1) assert.ok(lines, 'and at the usual size each says what it is');
  }
});

test('the road is low in a room on all but the largest phones, so that the signs come sooner', () => {
  for (const [name, phone] of phones) assert.equal(P.roadLow(phone.height, phone.width) === 112, phone.height < 900, name);
});
