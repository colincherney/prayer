// How the games get their puzzles:
// - the rules every puzzle has to pass before it is shown (src/games/content/check.ts),
// - the phone's own copy of the ones that are added every day (src/games/content/merge.ts),
// - the store itself (src/games/content/store.ts), on a made-up phone with a made-up server behind it.
// The puzzles that come with the app have a test of their own: games-packs.test.cjs.
/* global Buffer */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, test } = require('node:test');
const React = require('react');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const types = load('src/games/types.ts');
const check = load('src/games/content/check.ts');
const merge = load('src/games/content/merge.ts');
const { BUILT_IN } = load('src/games/content/store.ts');
const { makeCross } = load('src/games/cross/grid.ts');
const { CLUES } = load('src/games/packs/clue.ts');
const { problem, cleaned } = check;

const copy = x => JSON.parse(JSON.stringify(x));

/** One good puzzle of each kind. */
const GOOD = {
  word: { word: 'bread', ref: 'Matthew 6:11', text: 'Give us this day our daily bread.', hint: 'Bakers get up early for it.' },
  clue: { answer: 'MANNA', clue: 'Breakfast that fell from the sky', ref: 'Exodus 16:31' },
  cross: makeCross(CLUES, 20819),
  who: {
    name: 'Ruth',
    clues: ['I was born in Moab.', 'I lost my husband when I was young.', 'I would not leave my mother-in-law.', 'I picked up barley behind the reapers.', 'I married Boaz, and King David came of it.'],
    wrong: ['Esther', 'Naomi', 'Sarah', 'Hannah', 'Deborah'],
    about: 'Ruth left her own country to stay with Naomi, and became the great-grandmother of King David.',
    ref: 'Ruth 1:16',
  },
  fact: { say: 'A donkey once talked back to a prophet.', yes: true, why: 'Balaam\u2019s donkey asked him why he had hit her.', ref: 'Numbers 22:28' },
  emoji: { emoji: '\u{1F30A}\u{1F6B6}\u{1F30A}', title: 'The way through the sea', wrong: ['Noah and the ark', 'Peter walks on water', 'Jonah and the great fish'], line: 'Nobody even got their sandals wet.', ref: 'Exodus 14:22' },
  baskets: {
    baskets: [
      { name: 'Gospels', words: ['Matthew', 'Mark', 'Luke', 'John'] },
      { name: 'Fruit of the Spirit', words: ['Love', 'Joy', 'Peace', 'Goodness'] },
      { name: 'Plagues of Egypt', words: ['Frogs', 'Hail', 'Locusts', 'Darkness'] },
      { name: 'Sons of Jacob', words: ['Reuben', 'Judah', 'Joseph', 'Benjamin'] },
    ],
  },
  potline: { line: 'The one thing Noah forgot to pack was ____.' },
  potcard: { card: 'a second pair of sandals' },
  road: {
    title: 'Peter on the water',
    ref: 'Matthew 14:28-31',
    start: 'It is the middle of the night. The boat is rocking, and somebody is walking toward you across the lake.',
    steps: [
      { ask: 'It is Jesus. What does Peter do?', options: [{ say: 'Ask to come too', then: 'Jesus says one word: Come.' }, { say: 'Hide under a net', then: 'The net smells of fish.' }] },
      { ask: 'One foot is over the side. Now what?', options: [{ say: 'Step out', then: 'The water holds.' }, { say: 'Test it with an oar', then: 'The oar gets wet.' }, { say: 'Sit down again', then: 'The boat is no drier than it was.' }] },
      { ask: 'The wind picks up. Where does he look?', options: [{ say: 'At the waves', then: 'They look bigger than before.' }, { say: 'At Jesus', then: 'For a few steps, nothing else matters.' }] },
    ],
    truth: 'Peter walked on the water, saw the wind, and began to sink. Jesus caught him by the hand at once.',
  },
};

// ---------------------------------------------------------------------------------------------------------------------

describe('the rules', () => {
  test('a good puzzle of every kind passes, and comes back as it was', () => {
    assert.deepEqual(Object.keys(GOOD).sort(), [...types.KINDS].sort());
    for (const kind of types.KINDS) {
      assert.equal(problem(kind, GOOD[kind]), null, kind);
      assert.deepEqual(cleaned(kind, GOOD[kind]), GOOD[kind], kind);
      assert.notEqual(cleaned(kind, GOOD[kind]), GOOD[kind], `${kind}: what is kept is a copy`);
    }
  });

  /** [kind, what is changed, what is said about it] */
  const BAD = [
    ['word', { word: 'loaf' }, /not five small letters/],
    ['word', { word: 'Bread' }, /not five small letters/],
    ['word', { word: 'manna' }, /\u201cmanna\u201d is not in the verse/],
    ['word', { word: 'devil', text: 'The devil leaveth him.' }, /not for all ages/],
    ['word', { text: 'Give us this day our daily breads.' }, /not in the verse/],
    ['word', { text: 'Give us this day our daily bread\u2019s.' }, /not in the verse/],
    ['word', { text: 'Bread. '.repeat(100) }, /letters long/],
    ['word', { hint: 'Our daily bread.' }, /gives the word away \(\u201cbread\u201d\)/],
    ['word', { hint: 'Two breads and a fish.' }, /gives the word away/],
    ['word', { hint: 'Matthew asks for it.' }, /names the book/],
    ['word', { ref: 'Psalm 23:1', text: 'bread', hint: 'The psalm about a shepherd.' }, /names the book/],
    ['word', { hint: '' }, /the hint is empty/],
    ['word', { hint: 'x'.repeat(91) }, /91 letters long \(90 at most\)/],
    ['word', { ref: 'Matthew 6' }, /not one verse/],
    ['word', { ref: 'Matthew 6:11-12' }, /not one verse/],
    ['word', { ref: 'Matthew 29:1' }, /Matthew has no chapter 29/],
    ['clue', { answer: 'AX' }, /three to nine/],
    ['clue', { answer: 'manna' }, /three to nine/],
    ['clue', { answer: 'RED SEA' }, /three to nine/],
    ['clue', { answer: 'NEBUCHADNEZZAR' }, /three to nine/],
    ['clue', { clue: 'The manna that fell from the sky' }, /gives MANNA away/],
    ['clue', { answer: 'FISHER', clue: 'He fishes for a living' }, /gives FISHER away/],
    ['clue', { answer: 'REDSEA', clue: 'Moses led them through the Red Sea' }, /gives REDSEA away/],
    ['clue', { clue: '____ fell from the ____' }, /odd character \(_\)/],
    ['clue', { clue: 'The____fell from the sky' }, /stuck to a word/],
    ['clue', { clue: 'x'.repeat(71) }, /letters long/],
    ['clue', { ref: '' }, /no reference/],
    ['clue', { ref: null }, /no reference/],
    ['clue', { ref: 'The Bible' }, /is not written like/],
    ['who', { name: 'ruth' }, /capital/],
    ['who', { clues: GOOD.who.clues.slice(1) }, /4 clues, not 5/],
    ['who', { clues: [...GOOD.who.clues.slice(0, 4), 'My name is Ruth.'] }, /clue 5 says the name \(\u201cRuth\u201d\)/],
    ['who', { clues: [...GOOD.who.clues.slice(0, 4), 'Ruth\u2019s mother-in-law was mine.'] }, /clue 5 says the name/],
    ['who', { clues: [...GOOD.who.clues.slice(0, 4), GOOD.who.clues[0]] }, /twice/],
    ['who', { clues: [...GOOD.who.clues.slice(0, 4), 'I married Boaz'] }, /does not end like a sentence/],
    ['who', { wrong: ['Esther', 'Naomi', 'Sarah', 'Hannah', 'ruth'] }, /capital/],
    ['who', { wrong: ['Esther', 'Naomi', 'Sarah', 'Hannah', 'Ruth'] }, /\u201cRuth\u201d is the right one/],
    ['who', { wrong: ['Esther', 'Naomi', 'Sarah', 'Hannah', 'Esther'] }, /twice/],
    ['who', { name: 'Peter', wrong: ['Esther', 'Naomi', 'Sarah', 'Hannah', 'Simon'] }, /another name for Peter/],
    ['who', { about: 'x'.repeat(161) }, /letters long/],
    ['who', { ref: '31 June' }, /is not written like/],
    ['fact', { say: 'A donkey once talked back to a prophet' }, /full stop/],
    ['fact', { say: 'Did a donkey talk back?' }, /full stop/],
    ['fact', { yes: 'true' }, /whether it happened/],
    ['fact', { say: `${'x'.repeat(110)}.` }, /111 letters long \(110 at most\)/],
    ['fact', { why: 42 }, /the why is missing/],
    ['emoji', { emoji: '\u{1F30A}' }, /1 emoji, not two to six/],
    ['emoji', { emoji: '\u{1F30A}'.repeat(7) }, /7 emoji/],
    ['emoji', { emoji: '\u{1F30A} \u{1F6B6}' }, /not an emoji every phone has \(U\+0020\)/],
    ['emoji', { emoji: 'sea\u{1F6B6}' }, /not an emoji every phone has \(s\)/],
    ['emoji', { emoji: '\u{1F30A}\u{1FABE}' }, /not an emoji every phone has \(U\+1fabe\)/],
    ['emoji', { emoji: '\u{1F30A}\u{1F6B6}\u200d' }, /do not hang together/],
    ['emoji', { emoji: '\u{1F30A}2\u{1F6B6}' }, /do not hang together/],
    ['emoji', { title: 'x'.repeat(41) }, /capital|letters long/],
    ['emoji', { wrong: ['Noah and the ark', 'Peter walks on water', 'A way through the sea'] }, /is the right one/],
    ['emoji', { wrong: ['Noah and the ark', 'Noah\u2019s ark', 'Jonah and the great fish'] }, /twice/],
    ['emoji', { wrong: ['Noah and the ark'] }, /1 wrong titles, not 3/],
    ['potline', { line: 'The one thing Noah forgot to pack.' }, /no blank/],
    ['potline', { line: 'Noah forgot ____ and ____.' }, /odd character/],
    ['potline', { line: 'Noah forgot _____.' }, /odd character/],
    ['potline', { line: 'And on the eighth day God made ____.' }, /does not joke about/],
    ['potline', { line: 'You will never guess who was on the cross: ____.' }, /does not joke about/],
    ['potcard', { card: 'A second pair of sandals' }, /starts with a capital/],
    ['potcard', { card: 'a second pair of sandals.' }, /ends with a mark/],
    ['potcard', { card: 'the Holy Spirit on a bad day' }, /does not joke about/],
    ['potcard', { card: 'x'.repeat(61) }, /letters long/],
    ['road', { steps: GOOD.road.steps.slice(1) }, /2 steps, not 3/],
    ['road', { steps: [{ ...GOOD.road.steps[0], options: [] }, ...GOOD.road.steps.slice(1)] }, /0 ways on/],
    ['road', { steps: [{ ask: 'What now?', options: [{ say: 'Row', then: 'You row.' }, { say: 'row', then: 'You row on.' }] }, ...GOOD.road.steps.slice(1)] }, /twice/],
    ['road', { truth: 'x'.repeat(321) }, /letters long/],
    // whatever it is for, a line is ordinary words and nothing else
    ['fact', { why: 'Read more at www.example.com today.' }, /like a link/],
    ['fact', { why: 'See https://example.com.' }, /odd character \(\/\)/],
    ['fact', { why: 'Ask @balaam.' }, /odd character \(@\)/],
    ['fact', { why: 'A <b>donkey</b> spoke.' }, /odd character \(<\)/],
    ['fact', { why: 'A donkey\nspoke.' }, /odd character \(U\+000a\)/],
    ['fact', { why: 'A donkey\u200b spoke.' }, /odd character \(U\+200b\)/],
    ['fact', { why: 'A donkey \u{1F434} spoke.' }, /odd character \(U\+1f434\)/],
    ['fact', { why: ' A donkey spoke.' }, /stray spaces/],
    ['fact', { why: 'A donkey  spoke.' }, /stray spaces/],
    ['fact', { why: 'They went to hell and back.' }, /says \u201chell\u201d/],
    ['fact', { why: 'Vote for the Republicans.' }, /says \u201crepublicans\u201d/],
    ['fact', { why: 'He rode on an ass.' }, /says \u201cass\u201d/],
    ['fact', { why: 'The Catholics say so.' }, /says \u201ccatholics\u201d/],
  ];
  test('what is wrong with a puzzle is said in words', () => {
    const missed = [];
    for (const [kind, change, said] of BAD) {
      const why = problem(kind, { ...copy(GOOD[kind]), ...change }) ?? 'nothing wrong';
      if (!said.test(why)) missed.push(`${kind} ${JSON.stringify(change).slice(0, 100)}: ${why}, not ${said}`);
    }
    assert.deepEqual(missed, []);
  });

  test('what a crossword must not do', () => {
    const cross = change => {
      const c = copy(GOOD.cross);
      change(c);
      return problem('cross', c) ?? 'nothing wrong';
    };
    assert.match(cross(c => (c.across[0].clue = `It is ${c.across[0].answer.toLowerCase()}.`)), /gives [A-Z]+ away/);
    assert.match(cross(c => (c.down[0].clue = 'See <this>')), /odd character/);
    assert.match(cross(c => (c.down[0].ref = 'Luke 99:1')), /no chapter 99/);
    assert.match(cross(c => (c.across[0].c += 1)), /the grid/);
    assert.match(cross(c => c.rows.pop()), /the grid/);
    assert.match(cross(c => delete c.down), /the grid/);
  });

  test('what a basket must not do', () => {
    const baskets = change => {
      const b = copy(GOOD.baskets);
      change(b.baskets);
      return problem('baskets', b) ?? 'nothing wrong';
    };
    assert.match(baskets(b => (b[3].words[0] = 'Mark')), /the word \u201cMark\u201d is there twice/);
    assert.match(baskets(b => (b[3].words[0] = 'mark')), /twice/);
    assert.match(baskets(b => (b[3].name = 'Gospels')), /the basket \u201cGospels\u201d is there twice/);
    assert.match(baskets(b => (b[3].words[0] = 'Jacob')), /its own word in its name/);
    assert.match(baskets(b => (b[3].words[0] = 'Nebuchadnezzar\u2019s')), /letters long \(14 at most\)/);
    assert.match(baskets(b => b[3].words.pop()), /3 words/);
    assert.match(baskets(b => b.pop()), /3 baskets, not 4/);
    assert.match(baskets(b => (b[3].name = 'sons of Jacob')), /does not start with a capital/);
    assert.equal(baskets(b => (b[3] = { name: '____ of God', words: ['Lamb', 'Son', 'Word', 'Kingdom'] })), 'nothing wrong');
    assert.match(baskets(b => (b[3].name = '____ of ____')), /odd character/);
  });

  test('ordinary things that look a little like trouble are fine', () => {
    const fine = [
      // the blank of a clue, accents, a feast day, figures, a quotation at the end
      ['clue', { answer: 'KNOW', clue: '\u201cBe still, and ____ that I am God\u201d', ref: 'Psalm 46:10' }],
      ['clue', { answer: 'NOEL', clue: '\u201cThe First ____\u201d, an old carol', ref: undefined }],
      ['clue', { answer: 'MOTH', clue: 'Not the mother of a caterpillar, but nearly' }],
      ['clue', { answer: 'EVE', clue: 'The mother of everyone who ever lived' }],
      ['clue', { answer: 'NOTE', clue: 'Do not lose this little piece of paper' }],
      ['clue', { answer: 'ACACIA', clue: 'Shittim wood, as we call it' }],
      ['who', { name: 'Th\u00e9r\u00e8se of Lisieux', ref: '1 October' }],
      ['who', { name: 'Job', clues: [...GOOD.who.clues.slice(0, 4), 'It was a hard job, and I did not give up.'] }],
      ['who', { name: 'The woman at the well', clues: [...GOOD.who.clues.slice(0, 4), 'I came to the well at noon.'] }],
      ['who', { name: 'Queen of Sheba', clues: [...GOOD.who.clues.slice(0, 4), 'I was a queen with a lot of questions.'] }],
      ['who', { name: 'Mary, the mother of Jesus', clues: [...GOOD.who.clues.slice(0, 4), 'My son is Jesus.'] }],
      ['who', { name: 'John the Baptist', wrong: ['John', 'Elijah', 'Peter', 'Andrew', 'Isaiah'], clues: [...GOOD.who.clues.slice(0, 4), 'I baptized people in the Jordan.'] }],
      ['fact', { say: 'Jesus once called a king \u201cthat fox.\u201d' }],
      ['fact', { say: 'Noah was 600 years old when the rain began.' }],
      ['fact', { why: 'The king said, \u201cIs this not a great city?\u201d' }],
      ['fact', { why: 'The donkey said, \u201cDid you call me \u2018stubborn?\u2019\u201d' }],
      ['fact', { ref: 'Jude 1:9' }],
      ['fact', { ref: 'Song of Solomon 2:1' }],
      ['fact', { ref: 'Genesis 6-9' }],
      ['fact', { ref: 'Psalms 120\u2013134' }],
      ['word', { word: 'sheep', text: 'And a flock of sheep, and an ass, and blood.', ref: '1 Samuel 27:9', hint: 'They all went astray.' }],
      // the King James Bible has words that we would not use ourselves
      ['emoji', { emoji: '5\ufe0f\u20e3\u{1F35E}2\ufe0f\u20e3\u{1F41F}', title: 'Feeding the 5,000', wrong: ['Feeding the 4,000', 'The great catch of fish', 'The last supper'] }],
      ['emoji', { emoji: '\u{1F64B}\u200d\u2642\ufe0f\u26f5\u{1F468}\u200d\u{1F469}\u200d\u{1F467}\u{1F44B}\u{1F3FD}' }],
      ['potline', { line: '\u201c____,\u201d said the innkeeper.' }],
      ['potcard', { card: 'Goliath\u2019s other sandal' }],
      ['potcard', { card: '40 days of snacks' }],
    ];
    for (const [kind, change] of fine) {
      const item = { ...copy(GOOD[kind]), ...change };
      if (item.ref === undefined) delete item.ref;
      assert.equal(problem(kind, item), null, JSON.stringify(change));
    }
  });

  test('an answer is given away by the same word with another ending, and by nothing else', () => {
    const given = [['sin', 'sinners'], ['love', 'loving'], ['love', 'beloved, loveth'], ['wolf', 'wolves'], ['woman', 'women'], ['angel', 'archangel'], ['king', 'kingdom'], ['write', 'written'], ['holy', 'holiness'], ['city', 'cities'], ['oxen', 'ox'], ['grace', 'gracious']];
    for (const [answer, word] of given) assert.ok(check.givesAway(answer, `Here is ${word}.`), `${answer} / ${word}`);
    const not = [['ark', 'dark'], ['son', 'song'], ['sin', 'since'], ['man', 'many'], ['arm', 'army'], ['wine', 'win'], ['thee', 'the'], ['hope', 'hopped'], ['moth', 'mother'], ['earth', 'hear the'], ['light', 'delight'], ['ham', 'hammer'], ['sand', 'sandals']];
    for (const [answer, word] of not) assert.equal(check.givesAway(answer, `Say ${word}.`), null, `${answer} / ${word}`);
  });

  test('nothing at all breaks the check', () => {
    const odd = [undefined, null, 0, NaN, '', '<puzzle>', true, [], {}, [[]], { rows: 4 }, { rows: ['A'], across: [null], down: {} }, () => {}, Symbol('x'), Object.create(null)];
    for (const kind of types.KINDS) {
      for (const [i, body] of odd.entries()) assert.equal(typeof problem(kind, body), 'string', `${kind} ${i}`);
      // every field in turn missing, or something else
      for (const field of Object.keys(GOOD[kind])) {
        for (const [i, value] of odd.entries()) {
          if (kind === 'clue' && field === 'ref' && value === undefined) continue;
          if (kind === 'fact' && field === 'yes' && value === true) continue;
          assert.equal(typeof problem(kind, { ...GOOD[kind], [field]: value }), 'string', `${kind}.${field} ${i}`);
        }
      }
    }
    for (const kind of ['', 'toString', '__proto__', 'games', undefined, null, 4]) assert.equal(typeof problem(kind, GOOD.fact), 'string');
  });

  test('only what belongs to a puzzle is kept, with printed marks', () => {
    for (const kind of types.KINDS) {
      const extra = { ...copy(GOOD[kind]), by: 'somebody', html: '<b>', __proto__: { a: 1 } };
      assert.equal(problem(kind, extra), null);
      assert.deepEqual(cleaned(kind, extra), GOOD[kind]);
    }
    const nested = copy(GOOD.road);
    nested.steps[0].extra = 1;
    nested.steps[0].options[0].right = true;
    assert.deepEqual(cleaned('road', nested), GOOD.road);
    assert.deepEqual(cleaned('fact', { ...GOOD.fact, why: '"It\'s the LORD\'s," he said. "Is it?"' }).why, '\u201cIt\u2019s the Lord\u2019s,\u201d he said. \u201cIs it?\u201d');
    // the dove and the sun are plain signs without U+FE0F after them
    assert.equal(cleaned('emoji', { ...GOOD.emoji, emoji: '\u{1F54A}\u2600\ufe0f\u{1F30A}\u{1F64B}\u200d\u2642' }).emoji, '\u{1F54A}\ufe0f\u2600\ufe0f\u{1F30A}\u{1F64B}\u200d\u2642\ufe0f');
    assert.ok(!('ref' in cleaned('clue', { answer: 'NOEL', clue: 'An old carol' })));
  });

  test('the pictures are the ones Unicode calls pictures', () => {
    // newer than 2022, or buttons and signs that tell no story: left out on purpose. (Unicode adds more every year.)
    const grown = parseInt(process.versions.unicode, 10) > 17;
    const LEFT_OUT = /^[\u00a9\u00ae\u203c\u2049\u2122\u2139\u2328\u23cf\u24c2\u25aa\u25ab\u25fb-\u25fe\u27b0\u27bf\u3030\u303d\u3297\u3299\u{1F004}\u{1F0CF}\u{1F170}-\u{1F251}\u{1F6D8}\u{1FA89}-\u{1FA8F}\u{1FABE}\u{1FAC6}-\u{1FACD}\u{1FADC}-\u{1FADF}\u{1FAE9}-\u{1FAEF}]$/u;
    for (let c = 0x80; c < 0x20000; c++) {
      const ch = String.fromCodePoint(c);
      const real = /^\p{Emoji}$/u.test(ch) && !/^[\p{Emoji_Modifier}\p{Regional_Indicator}]$/u.test(ch) && !LEFT_OUT.test(ch);
      if (real && grown && !check.picturesIn(ch)) continue;
      if (real !== (check.picturesIn(ch) !== null)) assert.fail(`U+${c.toString(16)} ${ch} ${real ? 'is a picture' : 'is not a picture'}`);
      if (real) assert.equal(cleaned('emoji', { ...GOOD.emoji, emoji: ch }).emoji, /^\p{Emoji_Presentation}$/u.test(ch) ? ch : `${ch}\ufe0f`);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------

/** Made-up puzzles, as many as are wanted. */
const word = w => ({ word: w, ref: 'Psalm 23:1', text: `Behold, the ${w} is here.`, hint: 'You will kick yourself.' });
const fact = n => ({ say: `Tall tale number ${n} is a good one.`, yes: n % 2 === 0, why: 'It says so, or it does not.', ref: 'Genesis 1:1' });
const person = name => ({ ...copy(GOOD.who), name, wrong: ['Naomi', 'Sarah', 'Deborah', 'Miriam', 'Martha'], clues: ['I am one.', 'I am two.', 'I am three.', 'I am four.', 'I am five.'] });
/** A row of the table. */
const row = (n, kind, live_on, body, day = null) => ({ n, kind, day, body, live_on, live: true });
const numbers = (kept, kind) => (kept.lists[kind] ?? []).map(a => a.n);
const addDays = (day, k) => new Date(Date.parse(`${day}T00:00:00Z`) + k * 86400000).toISOString().slice(0, 10);

describe("the phone's copy", () => {
  const { NOTHING, readKept, merged, moved, without, rowFor, poolOf, numberOf, MOST, readGiven, stillGiven, sameness } = merge;

  test('anything at all that was saved gives a copy that works', () => {
    for (const odd of [null, undefined, 0, 'x', [], {}, { lists: null }, { lists: [] }, { lists: 'word' }, { day: '2027-01-05' }, { day: 5, top: 'x', edge: {}, at: 7, lists: {} }]) {
      assert.deepEqual(readKept(odd).day, '', JSON.stringify(odd));
      assert.deepEqual([Object.keys(readKept(odd).lists), readKept(odd).at], [[], {}], JSON.stringify(odd));
    }
    const good = moved(merged(NOTHING, [row(4, 'word', '2027-01-05', word('bread'), '2027-01-05'), row(9, 'fact', '2027-01-04', fact(9))], [], '2027-01-04'), 9, { fact: 0.25, word: 1 });
    assert.deepEqual(readKept(copy(good)), good, 'what was saved comes back as it was');
    assert.deepEqual(readKept({ day: '2027-01-04', top: 0, edge: '', lists: {} }), { day: '2027-01-04', top: 0, edge: '', at: {}, lists: {} }, 'a table with nothing in it has been asked too');
    assert.deepEqual(readKept({ ...copy(good), at: { fact: 0.5, clue: 'x', who: -1, games: 0.5, emoji: 1.5, road: null } }).at, { fact: 0.5 });
    // one broken thing in it: the rest is kept, and the whole is asked for again
    const hurt = copy(good);
    hurt.lists.fact.push({ n: 'ten', on: '2027-01-04', body: fact(10) }, null, { n: 11, on: 'soon', body: fact(11) }, { n: 12, on: '2027-01-04', body: 'a fact' });
    hurt.lists.games = [{ n: 1 }];
    hurt.lists.clue = 'none';
    assert.deepEqual(numbers(readKept(hurt), 'fact'), [9]);
    assert.deepEqual(Object.keys(readKept(hurt).lists), ['word', 'fact']);
    assert.equal(readKept(hurt).day, '');
    assert.equal(readKept(hurt).top, 0);
    assert.deepEqual(readKept(hurt).at, { fact: 0.25, word: 1 }, 'and it goes on from where it was in the pile');
  });

  test('a fetch adds the new ones, forgets the switched-off ones, and remembers how far it has seen', () => {
    let kept = merged(NOTHING, [row(3, 'fact', '2027-01-05', fact(3)), row(1, 'fact', '2027-01-04', fact(1)), row(2, 'who', '2027-01-05', person('Ruth'), '2027-01-05')], [], '2027-01-04');
    assert.deepEqual([numbers(kept, 'fact'), numbers(kept, 'who')], [[3, 1], [2]], 'in the order in which they came');
    kept = moved(kept, 3, { fact: 0.1 });
    assert.deepEqual([kept.day, kept.top, kept.edge, kept.at], ['2027-01-04', 3, '2027-01-05', { fact: 0.1 }]);
    assert.deepEqual(kept.lists.who[0], { n: 2, on: '2027-01-05', day: '2027-01-05', body: person('Ruth') });
    assert.ok(!('day' in kept.lists.fact[0]));
    kept = merged(kept, [row(5, 'fact', '2027-01-06', fact(5)), row(3, 'fact', '2027-01-05', fact(3))], [1, 'x', null, 900], '2027-01-05');
    assert.deepEqual(numbers(kept, 'fact'), [3, 5], 'each once, and number 1 is gone');
    kept = moved(kept, 5, { clue: 0.7, fact: 2 });
    assert.deepEqual([kept.day, kept.top, kept.edge, kept.at], ['2027-01-05', 5, '2027-01-05', { fact: 0.1, clue: 0.7 }]);
    for (const odd of [undefined, null, 'x', 4, -1, {}]) assert.deepEqual([moved(kept, odd, odd).top, moved(kept, odd, odd).at], [5, kept.at], 'never back, and never to nowhere');
    // all of a kind gone
    assert.ok(!('who' in merged(kept, [], [2], '2027-01-06').lists));
    // new and switched off at the same moment
    assert.deepEqual(numbers(merged(NOTHING, [row(7, 'fact', '2027-01-05', fact(7))], [7], '2027-01-05'), 'fact'), []);
  });

  test('a row that is not one is not kept, and is not asked for twice', () => {
    const rows = [
      null,
      'row',
      {},
      row(0, 'fact', '2027-01-05', fact(1)),
      row(1.5, 'fact', '2027-01-05', fact(1)),
      row(2, 'games', '2027-01-05', fact(1)),
      row(3, 'fact', 'tomorrow', fact(1)),
      row(4, 'fact', '2027-01-05', { ...fact(1), say: 'Go to www.example.com.' }),
      row(5, 'fact', '2027-01-05', null),
      row(6, 'fact', '2027-01-05', { ...fact(6), extra: '<b>' }),
      row(8, 'toString', '2027-01-09', fact(1)),
    ];
    const kept = merged(NOTHING, rows, [], '2027-01-05');
    assert.deepEqual(numbers(kept, 'fact'), [6]);
    assert.deepEqual(kept.lists.fact[0].body, fact(6), 'nothing extra is kept');
    // (a day that this app cannot show has been seen all the same)
    assert.equal(merged(NOTHING, [row(9, 'word', '2027-01-09', null, '2027-01-09')], [], '2027-01-05').edge, '2027-01-09');
  });

  test('the last ones to come are kept, and no more than there is room for', () => {
    const facts = Array.from({ length: 1000 }, (_, i) => row(((i * 7) % 1000) + 1, 'fact', '2027-01-05', fact(i + 1)));
    const kept = merged(NOTHING, facts, [], '2027-03-01');
    assert.deepEqual(numbers(kept, 'fact'), facts.slice(-MOST.fact).map(r => r.n));
    // the same in several helpings
    let bit = NOTHING;
    for (let i = 0; i < facts.length; i += 70) bit = merged(bit, facts.slice(i, i + 70), [], '2027-03-01');
    assert.deepEqual(bit, kept);
    // one that comes again stays where it was
    const again = merged(kept, [facts.at(-10), row(5000, 'fact', '2027-01-05', fact(5000))], [], '2027-03-02');
    assert.deepEqual(numbers(again, 'fact'), [...facts.slice(1 - MOST.fact).map(r => r.n), 5000]);
  });

  test('everything full is small enough to keep', () => {
    /** The size in KB of a copy with every list full. `bodies` has some puzzles of each kind, which go round. */
    const size = bodies => {
      const rows = types.KINDS.flatMap((kind, k) =>
        Array.from({ length: MOST[kind] }, (_, i) => {
          const day = addDays('2027-01-01', i);
          return row(100000 + k * 1000 + i, kind, day, bodies[kind][i % bodies[kind].length], types.DAILY.includes(kind) ? day : null);
        }),
      );
      const kept = merged(NOTHING, rows, [], '2027-12-31');
      for (const kind of types.KINDS) assert.equal(kept.lists[kind].length, MOST[kind], `${kind}: ${bodies[kind].map(b => problem(kind, b)).find(p => p)}`);
      return Math.round(Buffer.byteLength(JSON.stringify(kept)) / 1024);
    };
    const long = (n, end = '') => `${'O\u2019er the water '.repeat(50)}`.slice(0, n - end.length - 1) + 'x' + end;
    const LONGEST = {
      word: { word: 'bread', ref: 'Song of Solomon 2:11', text: long(520, ' bread.'), hint: long(90) },
      clue: { answer: 'ABCDEFGHI', clue: long(70), ref: 'Song of Solomon 2:11' },
      cross: { ...GOOD.cross, across: GOOD.cross.across.map((e, i) => ({ ...e, clue: long(64, ` ${String.fromCharCode(97 + i)}`) })), down: GOOD.cross.down.map((e, i) => ({ ...e, clue: long(64, ` ${String.fromCharCode(107 + i)}`) })) },
      who: { name: 'Z'.padEnd(40, 'z'), clues: [1, 2, 3, 4, 5].map(i => long(90, ` ${i}.`)), wrong: ['A', 'B', 'C', 'D', 'E'].map(l => long(40, ` ${l}l`)), about: long(160, '.'), ref: 'Song of Solomon 2:11' },
      fact: { say: long(110, '.'), yes: false, why: long(160, '.'), ref: 'Song of Solomon 2:11' },
      emoji: { emoji: '\u{1F468}\u200d\u{1F469}\u200d\u{1F467}\u200d\u{1F466}'.repeat(6), title: long(40), wrong: ['A', 'B', 'C'].map(l => long(40, ` ${l}l`)), line: long(140, '.'), ref: 'Song of Solomon 2:11' },
      baskets: { baskets: [1, 2, 3, 4].map(b => ({ name: long(40, ` ${b}b`), words: [1, 2, 3, 4].map(w => `Abcdefghij${'abcd'[b - 1]}${'abcd'[w - 1]}`) })) },
      potline: { line: long(110, ' ____.') },
      potcard: { card: long(60).replace('O', 'o') },
      road: { title: long(60), ref: 'Song of Solomon 2:11', start: long(280, '.'), steps: [1, 2, 3].map(() => ({ ask: long(120, '?'), options: [1, 2, 3].map(o => ({ say: long(60, ` ${'abc'[o - 1]}`), then: long(200, '.') })) })), truth: long(320, '.') },
    };
    // Android reads back no more than 2 MB in one piece
    const most = size(Object.fromEntries(Object.entries(LONGEST).map(([kind, body]) => [kind, [body]])));
    assert.ok(most < 1500, `with every line as long as it may be: ${most} KB`);
    // and nobody writes like that: this is with puzzles like the ones in the app
    const usual = size({ ...BUILT_IN, cross: [1, 2, 3, 4, 5, 6].map(i => makeCross(CLUES, 20819 + i)) });
    assert.ok(usual < 700, `with every line as long as they are in the app: ${usual} KB`);
  });

  test('which puzzle a day gets', () => {
    const day = '2027-01-05';
    const kept = merged(NOTHING, [
      row(30, 'word', day, word('psalm'), day),
      row(10, 'word', day, word('bread'), day),
      row(11, 'word', '2027-01-06', word('angel'), '2027-01-06'),
      row(12, 'word', '2027-01-09', word('tower'), '2027-01-08'),
      row(13, 'word', day, word('stone')),
    ], [], day);
    assert.equal(rowFor(kept, 'word', day).body.word, 'bread', 'two for a day: the one that was there first');
    assert.equal(rowFor(merged(kept, [], [10], day), 'word', day).body.word, 'psalm', 'that one is switched off: the other');
    assert.equal(rowFor(kept, 'word', '2027-01-06').body.word, 'angel');
    assert.equal(rowFor(kept, 'word', '2027-01-07'), null);
    assert.equal(rowFor(kept, 'word', '2027-01-08'), null, 'not before its first day');
    assert.equal(rowFor(kept, 'who', day), null);
    // what was saved is checked again before it is used
    const hurt = copy(kept);
    hurt.lists.word.find(a => a.n === 10).body.text = 'There is hell to pay for the bread.';
    assert.equal(rowFor(readKept(hurt), 'word', day).body.word, 'psalm');
  });

  test('the list to play from: built in, then added and due, each once', () => {
    const day = '2027-01-05';
    const mine = [fact(1), fact(2)];
    assert.equal(poolOf(mine, NOTHING, 'fact', day), mine, 'nothing added: the very same list');
    const kept = merged(NOTHING, [
      row(1, 'fact', '2027-01-04', fact(3)),
      row(2, 'fact', '2027-01-04', { ...fact(2), say: fact(2).say.toUpperCase().replace('TALE', 'TALE,').replace(/\.$/, '.') }),
      row(3, 'fact', day, fact(4)),
      row(4, 'fact', '2027-01-06', fact(5)),
      row(5, 'fact', day, fact(3)),
    ], [], day);
    assert.deepEqual(poolOf(mine, kept, 'fact', day).map(f => f.say), [1, 2, 3, 4].map(n => fact(n).say));
    assert.deepEqual(poolOf(mine, kept, 'fact', '2027-01-06').map(f => f.say), [1, 2, 3, 4, 5].map(n => fact(n).say));
    assert.deepEqual(mine.length, 2, 'the built-in list is left alone');
    // the person of a day to come is nobody's business yet, even if the row could be shown already
    const who = merged(NOTHING, [row(1, 'who', day, person('Ruth'), '2027-01-06'), row(2, 'who', day, person('Esther'), day), row(3, 'who', day, person('Hannah'))], [], day);
    assert.deepEqual(poolOf([], who, 'who', day).map(w => w.name), ['Esther', 'Hannah']);
    // what was saved is checked again before it is used
    const hurt = copy(kept);
    hurt.lists.fact[0].body.why = 'Ask @balaam.';
    assert.ok(!poolOf([], readKept(hurt), 'fact', day).some(f => f.why.includes('@')));
  });

  test('an answer with many clues, and a person told in many ways, have another one each day', () => {
    const say = (answer, clue) => ({ answer, clue, ref: 'Exodus 16:31' });
    const mine = [say('MANNA', 'Breakfast from the sky'), say('OLIVE', 'A leaf of it came home'), say('DOVE', 'She found no place to rest')];
    const more = ['What is it', 'It tasted like honey'].map((c, i) => row(i + 1, 'clue', '2027-01-05', say('MANNA', c)));
    const kept = merged(NOTHING, [...more, row(3, 'clue', '2027-01-05', say('OLIVE', 'Good for lamps'))], [], '2027-01-05');
    const days = Array.from({ length: 6 }, (_, i) => poolOf(mine, kept, 'clue', addDays('2027-01-05', i)));
    for (const list of days) assert.deepEqual(list.map(c => c.answer), ['MANNA', 'OLIVE', 'DOVE'], 'each answer once, in the same place');
    assert.deepEqual(new Set(days.slice(0, 3).map(l => l[0].clue)).size, 3, 'three clues, three days');
    assert.equal(days[0][0].clue, days[3][0].clue, 'and round again');
    assert.equal(new Set(days.slice(0, 2).map(l => l[1].clue)).size, 2);
    const who = merged(NOTHING, [row(1, 'who', '2027-01-05', { ...person('Ruth'), about: 'Ruth, told in another way.' })], [], '2027-01-05');
    assert.equal(new Set(['2027-01-05', '2027-01-06'].map(d => poolOf([person('Ruth')], who, 'who', d)[0].about)).size, 2);
  });

  test('a puzzle on the screen is known by what it says, and can be taken away', () => {
    const kept = merged(NOTHING, [row(7, 'fact', '2027-01-05', { ...fact(7), level: 3 }), row(8, 'fact', '2027-01-05', fact(8)), row(9, 'who', '2027-01-05', person('Ruth'))], [], '2027-01-05');
    assert.equal(numberOf(kept, 'fact', fact(7)), 7, 'whatever its level');
    assert.equal(numberOf(kept, 'fact', copy(poolOf([], kept, 'fact', '2027-01-05')[1])), 8);
    assert.equal(numberOf(kept, 'fact', fact(1)), 0, 'one of the app\u2019s own');
    assert.equal(numberOf(kept, 'who', person('Ruth')), 9);
    assert.equal(numberOf(NOTHING, 'fact', fact(7)), 0);
    assert.deepEqual(numbers(without(kept, 'fact', 7), 'fact'), [8]);
    assert.deepEqual(numbers(without(kept, 'fact', 99), 'fact'), [7, 8]);
    assert.deepEqual(numbers(kept, 'fact'), [7, 8], 'the copy itself is left alone');
  });

  test('what makes two puzzles the same', () => {
    const same = (kind, a, b) => sameness(kind, { ...copy(GOOD[kind]), ...a }) === sameness(kind, { ...copy(GOOD[kind]), ...b });
    assert.ok(same('word', { hint: 'One.' }, { hint: 'Two.' }));
    assert.ok(same('clue', { clue: 'One' }, { clue: 'Two' }));
    assert.ok(same('who', { name: 'Mary Magdalene' }, { name: 'mary  magdalene' }));
    assert.ok(!same('who', { name: 'Mary Magdalene' }, { name: 'Mary' }));
    assert.ok(same('fact', { say: 'Noah was 600 years old.' }, { say: 'Noah was 600, years old' }));
    assert.ok(!same('fact', { say: 'Noah was 600 years old.' }, { say: 'Noah was 500 years old.' }));
    assert.ok(same('emoji', { title: 'Noah and the ark' }, { title: 'The ark of Noah' }));
    assert.ok(same('potcard', { card: 'a wet goat' }, { card: 'a wet goat' }));
    assert.ok(same('baskets', {}, { baskets: copy(GOOD.baskets.baskets).reverse() }));
    for (const kind of types.KINDS) assert.ok(sameness(kind, GOOD[kind]), kind);
  });

  test('what was handed out today is read back with care', () => {
    for (const odd of [null, 4, 'x', [], { word: null }, { word: { day: 'today', n: 1, item: word('bread') } }, { word: { day: '2027-01-05', n: -1, item: word('bread') } }, { word: { day: '2027-01-05', n: 3, item: null } }, { word: { day: '2027-01-05', n: 3, item: { word: 'bread' } } }]) {
      assert.deepEqual(readGiven(odd), {}, JSON.stringify(odd));
    }
    const given = { word: { day: '2027-01-05', n: 10, item: word('bread') }, cross: { day: '2027-01-05', n: 0, item: null }, who: { day: '2027-01-04', n: 0, item: person('Ruth') } };
    assert.deepEqual(readGiven(copy({ ...given, games: 1 })), given);
    assert.equal(stillGiven(given, [4, 5]), given, 'nothing to do with it: the very same');
    assert.deepEqual(Object.keys(stillGiven(given, [10])), ['cross', 'who']);
    assert.equal(stillGiven(given, [0]), given, 'a built-in one cannot be switched off');
  });
});

// ---------------------------------------------------------------------------------------------------------------------

/** How many of each kind a phone gets, as the migration says it: [a day, how many of those may be new, the first time]. */
const SQL = fs.readFileSync(path.join(root, 'supabase/migrations/20270101_game_content.sql'), 'utf8');
const SHARE = Object.fromEntries([.../wanted \(kind, daily, fresh, first\) as \(values([\s\S]*?)\)\),\n/.exec(SQL)[1].matchAll(/\('(\w+)', (\d+), (\d+), (\d+)/g)].map(([, kind, ...n]) => [kind, n.map(Number)]));
assert.deepEqual(Object.keys(SHARE).sort(), types.KINDS.filter(kind => kind !== 'cross').sort(), 'every kind but the crossword, which is only ever for a day');

/** The server: what public.game_mix() in the migration does, and a connection that can fail. (The SQL itself is tried out on a real Postgres.) */
function makeServer(rows = []) {
  const server = { rows, mode: 'fine', slow: 0, asked: [], told: [], gave: [], twice: [], sent: 0 };
  const place = r => r.mix ?? ((r.n * 0.6180339887) % 1);
  const mix = ({ p_top, p_edge, p_at, p_since }) => {
    const today = new Date().toISOString().slice(0, 10);
    const seen = server.rows.filter(r => r.live_on <= addDays(today, 1));
    const live = seen.filter(r => r.live);
    const out = new Map(live.filter(r => r.day && r.day >= addDays(today, -1) && r.day <= addDays(today, 1) && (!p_edge || r.day > p_edge || r.n > p_top)).map(r => [r.n, r]));
    const at = {};
    server.twice = [];
    for (const [kind, [daily, news, first]] of Object.entries(SHARE)) {
      const mine = live.filter(r => r.kind === kind);
      const fresh = p_top > 0 ? mine.filter(r => !r.day && r.n > p_top).sort((a, b) => b.n - a.n).slice(0, news) : [];
      const pile = mine.filter(r => !r.day || r.day < addDays(today, -1)).sort((a, b) => place(a) - place(b));
      const round = [...pile.filter(r => place(r) > p_at[kind]), ...pile.filter(r => place(r) <= p_at[kind])].slice(0, (p_top > 0 ? daily : first) - fresh.length);
      at[kind] = round.length ? place(round.at(-1)) : p_at[kind];
      // (one that is news and the next in the pile at once comes once)
      server.twice.push(...round.filter(r => fresh.includes(r)).map(r => r.n));
      for (const r of [...fresh, ...round]) out.set(r.n, r);
    }
    return {
      rows: [...out.values()].sort((a, b) => a.n - b.n).map(({ n, kind, day, live_on, body }) => ({ n, kind, ...(day ? { day } : {}), live_on, body })),
      at,
      top: Math.max(p_top, ...seen.map(r => r.n)),
      off: p_since ? seen.filter(r => !r.live && r.off_at >= addDays(p_since, -1)).map(r => r.n) : [],
    };
  };
  const answer = async (name, args, signal) => {
    (name === 'game_mix' ? server.asked : server.told).push(args);
    if (server.slow) {
      const stopped = new Promise(done => signal?.addEventListener('abort', () => done(true)));
      if (await Promise.race([stopped, new Promise(done => setTimeout(() => done(false), server.slow))])) return { data: null, error: { message: 'AbortError' } };
    }
    if (server.mode === 'offline') return { data: null, error: { message: 'TypeError: Network request failed' } };
    if (server.mode === 'no table') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function public.game_mix in the schema cache' } };
    if (name === 'report_puzzle') return { data: server.rows.some(r => r.n === args.p_n && r.live), error: null };
    const data = copy(mix(args));
    server.gave = data.rows;
    server.sent = JSON.stringify(data).length;
    return { data, error: null };
  };
  server.client = {
    rpc(name, args) {
      assert.ok(['game_mix', 'report_puzzle'].includes(name), name);
      let signal = null;
      const api = { abortSignal: one => ((signal = one), api), then: (done, failed) => answer(name, args, signal).then(done, failed) };
      return api;
    },
  };
  /** Somebody switches a puzzle off. */
  server.pull = n => Object.assign(server.rows.find(r => r.n === n), { live: false, off_at: new Date().toISOString().slice(0, 10) });
  return server;
}

const WORDS = ['grace', 'light', 'peace', 'stone', 'olive', 'vines', 'lambs'].map(word);
const PACKS = {
  '../packs/word': { WORDS },
  '../packs/clue': { CLUES },
  '../packs/who': { WHO: ['Ruth', 'Esther', 'Hannah'].map(person) },
  '../packs/fact': { FACTS: [fact(1), fact(2), fact(3)] },
};

const ticking = new WeakSet();
/** A phone with the app on it. `now`: the moment it is, as the clock on the wall where the phone is says it. */
function makePhone(t, server, now, zone = 'America/New_York') {
  process.env.TZ = zone;
  // (two phones in one test live by one clock)
  if (!ticking.has(t)) t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(now).getTime() });
  ticking.add(t);
  const disk = new Map();
  const phone = { disk, reads: 0, writes: [], packs: [], broken: false, failed: [] };
  // each time a pack of built-in puzzles is opened, it is written down
  const packs = Object.fromEntries(Object.entries(PACKS).map(([name, pack]) => [name, new Proxy(pack, { get: (of, k) => (phone.packs.push(k), of[k]) })]));
  const fail = e => phone.failed.push(e);
  process.on('unhandledRejection', fail);
  t.after(() => process.removeListener('unhandledRejection', fail));
  const storage = {
    getItem: async key => {
      phone.reads++;
      if (phone.broken) throw new Error('no storage');
      return disk.get(key) ?? null;
    },
    setItem: async (key, value) => {
      if (phone.broken) throw new Error('no storage');
      phone.writes.push(key);
      disk.set(key, value);
    },
  };
  let runtime, element, screens, fronts, focuses;
  let changed = true;
  const turn = async () => {
    for (let i = 0; i < 12; i++) await new Promise(done => setImmediate(done));
  };
  /** Draws, lets what was started arrive, and draws again until nothing changes. */
  phone.settle = async () => {
    for (let i = 0; i < 20; i++) {
      if (changed || runtime.isDirty()) runtime.settle(element);
      changed = false;
      await turn();
      if (!runtime.isDirty()) return;
    }
    assert.fail('the screen never comes to rest');
  };
  /** The app is opened from nothing. What it had in memory is gone. */
  phone.start = () => {
    runtime?.unmount();
    runtime = createRuntime(message => assert.fail(message));
    screens = new Map();
    fronts = new Set();
    focuses = new Set();
    const R = runtime.api;
    element = React.createElement(function App() {
      return [...screens].map(([name, s]) => React.createElement(s.Screen, { key: name }));
    });
    phone.store = load('src/games/content/store.ts', {
      react: R,
      'react-native': { AppState: { addEventListener: (_type, f) => (fronts.add(f), { remove: () => fronts.delete(f) }) } },
      'expo-router': {
        useFocusEffect: cb =>
          R.useEffect(() => {
            let off = cb();
            const again = () => {
              off?.();
              off = cb();
            };
            focuses.add(again);
            return () => {
              focuses.delete(again);
              off?.();
            };
          }, [cb]),
      },
      '@react-native-async-storage/async-storage': { __esModule: true, default: storage },
      '@/lib/supabase': { supabase: server.client },
      '@/experiments/saved': load('src/experiments/saved.ts'),
      '../day': load('src/games/day.ts'),
      '../saved': { keyOf: load('src/games/saved.ts').keyOf },
      './merge': merge,
      ...packs,
    });
  };
  /** Opens a screen that uses one of the store's hooks. `phone.sees(name)` is what it has now. */
  phone.open = async (name, use) => {
    const seen = [];
    screens.set(name, { seen, Screen: () => (seen.push(use(phone.store)), null) });
    changed = true;
    await phone.settle();
    return phone.sees(name);
  };
  phone.close = async name => {
    screens.delete(name);
    changed = true;
    await phone.settle();
  };
  phone.seen = name => screens.get(name).seen;
  phone.sees = name => phone.seen(name).at(-1);
  /** Time goes by. */
  phone.later = async ms => {
    t.mock.timers.tick(ms);
    await phone.settle();
  };
  phone.at = async when => phone.later(new Date(when).getTime() - Date.now());
  phone.front = async () => {
    fronts.forEach(f => f('background'));
    fronts.forEach(f => f('active'));
    await phone.settle();
  };
  phone.focus = async () => {
    [...focuses].forEach(f => f());
    await phone.settle();
  };
  phone.start();
  return phone;
}
const manna = s => s.useDaily('word');
const tales = s => s.usePool('fact');
/** Today is 5 January 2027, a Tuesday. */
const SERVED = () => [
  row(1, 'word', '2027-01-05', word('bread'), '2027-01-05'),
  row(2, 'word', '2027-01-06', word('angel'), '2027-01-06'),
  row(3, 'word', '2027-01-07', word('tower'), '2027-01-07'),
  row(4, 'fact', '2027-01-05', fact(10)),
  row(5, 'fact', '2027-01-06', fact(11)),
];

describe('the store', () => {
  test('nothing is read or asked for until a game is opened', async t => {
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    await phone.settle();
    assert.deepEqual(Object.keys(phone.store).sort(), ['BUILT_IN', 'builtInFor', 'canSayWrong', 'sayWrong', 'useDaily', 'usePool']);
    assert.deepEqual([phone.reads, phone.writes.length, phone.packs.length, server.asked.length], [0, 0, 0, 0]);
    // and then only what that game needs, once
    await phone.open('manna', manna);
    await phone.open('words', s => s.usePool('word'));
    assert.deepEqual([phone.reads, phone.packs, server.asked.length], [2, ['WORDS'], 1]);
    assert.equal(phone.store.builtInFor('word', '2027-01-05').word.length, 5);
    assert.equal(phone.store.builtInFor('cross', '2027-01-05'), null);
  });

  test('the very first time, with a connection: the word everybody has today', async t => {
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    const now = await phone.open('manna', manna);
    assert.deepEqual(phone.seen('manna')[0], { day: '2027-01-05', item: null, ready: false }, 'nothing is shown as today\u2019s before it is known');
    assert.deepEqual(now, { day: '2027-01-05', item: word('bread'), ready: true });
    assert.equal(server.asked.length, 1);
    const [{ p_at, ...asked }] = server.asked;
    assert.deepEqual(asked, { p_top: 0, p_edge: null, p_since: null });
    assert.deepEqual([Object.keys(p_at), new Set(Object.values(p_at)).size], [[...types.KINDS], 1], 'it begins somewhere in the pile, by chance');
    assert.ok(p_at.fact >= 0 && p_at.fact < 1);
    assert.deepEqual([...phone.disk.keys()].sort(), ['saint.games.content', 'saint.games.content.today']);
    assert.equal(phone.seen('manna').length, 2, 'drawn once to wait and once to play');
  });

  test('the very first time, offline: the phone\u2019s own, at once', async t => {
    const server = makeServer(SERVED());
    server.mode = 'offline';
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    const own = phone.store.builtInFor('word', '2027-01-05');
    assert.deepEqual(await phone.open('manna', manna), { day: '2027-01-05', item: own, ready: true });
    assert.deepEqual((await phone.open('tales', tales)).items, PACKS['../packs/fact'].FACTS);
    assert.equal(phone.sees('tales').ready, true);
    assert.equal(server.asked.length, 1, 'a second game a moment later does not try again');
    // the next game to open, a little later, does
    server.mode = 'fine';
    await phone.later(61_000);
    await phone.close('tales');
    await phone.open('tales', tales);
    assert.equal(server.asked.length, 2);
    assert.equal(phone.sees('manna').item, own, 'and what was handed out stays');
    await phone.close('tales');
    assert.equal((await phone.open('tales', tales)).items.length, 4);
    assert.deepEqual(phone.failed, []);
  });

  test('before the table exists it is the same, and just as quiet', async t => {
    const server = makeServer();
    server.mode = 'no table';
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    assert.equal((await phone.open('manna', manna)).item, phone.store.builtInFor('word', '2027-01-05'));
    assert.equal(phone.sees('manna').ready, true);
    assert.deepEqual(phone.writes, ['saint.games.content.today']);
    assert.deepEqual(phone.failed, []);
  });

  test('a slow answer is waited for, but not for long, and changes nothing today', async t => {
    const server = makeServer(SERVED());
    server.slow = 6000;
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    const own = phone.store.builtInFor('word', '2027-01-05');
    assert.equal((await phone.open('manna', manna)).ready, false);
    await phone.later(1400);
    assert.equal(phone.sees('manna').ready, false);
    await phone.later(200);
    assert.deepEqual(phone.sees('manna'), { day: '2027-01-05', item: own, ready: true });
    const draws = phone.seen('manna').length;
    await phone.later(6000);
    assert.ok(JSON.parse(phone.disk.get('saint.games.content')).lists.word.length === 2, 'it has arrived');
    assert.equal(phone.seen('manna').length, draws, 'and the screen was not even drawn again');
    await phone.close('manna');
    assert.equal((await phone.open('manna', manna)).item.word, own.word, 'opened again');
    assert.equal(phone.seen('manna')[0].ready, true, 'with nothing to wait for');
    assert.equal(phone.seen('manna').length, 1);
    phone.start();
    assert.equal((await phone.open('manna', manna)).item.word, own.word, 'the app started again');
    // the next day\u2019s was already on the phone
    server.mode = 'offline';
    await phone.at('2027-01-06T07:00:00');
    phone.start();
    assert.equal((await phone.open('manna', manna)).item.word, 'angel');
    assert.deepEqual(phone.failed, []);
  });

  test('a connection that never answers is given up, and tried again another time', async t => {
    const server = makeServer(SERVED());
    server.slow = 10 * 60_000;
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    await phone.open('manna', manna);
    await phone.later(20_000);
    assert.equal(phone.sees('manna').ready, true);
    server.slow = 0;
    await phone.later(60_000);
    await phone.open('tales', tales);
    assert.equal(server.asked.length, 2);
    assert.ok(phone.disk.has('saint.games.content'));
  });

  test('the server\u2019s word comes in the middle of the day: whoever has begun keeps theirs', async t => {
    const server = makeServer(SERVED().filter(r => r.n !== 1));
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    const own = phone.store.builtInFor('word', '2027-01-05').word;
    assert.equal((await phone.open('manna', manna)).item.word, own);
    server.rows.push(row(6, 'word', '2027-01-05', word('psalm'), '2027-01-05'));
    await phone.at('2027-01-05T20:30:00'); // the next day by the server\u2019s clock, so it is asked again
    phone.start();
    await phone.open('manna', manna);
    assert.equal(server.asked.length, 2);
    assert.ok(JSON.parse(phone.disk.get('saint.games.content')).lists.word.some(a => a.body.word === 'psalm'));
    await phone.close('manna');
    assert.equal((await phone.open('manna', manna)).item.word, own);
    // somebody who starts now has the other one: on that one day two friends may differ
    const friend = makePhone(t, server);
    assert.equal((await friend.open('manna', manna)).item.word, 'psalm');
  });

  test('once a day, for all the games together', async t => {
    const server = makeServer([...SERVED(), row(6, 'who', '2027-01-05', person('Mary Magdalene'), '2027-01-05')]);
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    await Promise.all([phone.open('manna', manna), phone.open('who', s => s.useDaily('who')), phone.open('cross', s => s.useDaily('cross')), phone.open('tales', tales), phone.open('clues', s => s.usePool('clue'))]);
    assert.equal(server.asked.length, 1);
    assert.deepEqual([phone.sees('manna').item.word, phone.sees('who').item.name], ['bread', 'Mary Magdalene'], 'all of them wait for the one answer');
    assert.deepEqual(phone.sees('cross'), { day: '2027-01-05', item: null, ready: true }, 'a kind with none built in');
    for (const hour of ['12', '16']) {
      await phone.at(`2027-01-05T${hour}:00:00`);
      phone.start();
      await phone.open('manna', manna);
      await phone.open('tales', tales);
    }
    assert.equal(server.asked.length, 1);
    await phone.at('2027-01-06T09:00:00');
    phone.start();
    await phone.open('manna', manna);
    await phone.open('tales', tales);
    assert.equal(server.asked.length, 2);
    const { p_at, ...asked } = server.asked[1];
    assert.deepEqual(asked, { p_top: 6, p_edge: '2027-01-06', p_since: '2027-01-05' }, 'what is new, and what was switched off since');
    assert.notEqual(p_at.fact, server.asked[0].p_at.fact, 'and the next ones in the pile');
    assert.equal(phone.disk.size, 2);
  });

  test('a puzzle written weeks ahead is found when its day is near', async t => {
    const server = makeServer([row(1, 'word', '2027-01-20', word('tower'), '2027-01-20'), row(2, 'word', '2027-01-05', word('bread'), '2027-01-05'), row(900, 'fact', '2027-01-05', fact(10))]);
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    assert.equal((await phone.open('manna', manna)).item.word, 'bread');
    await phone.at('2027-01-19T09:00:00');
    phone.start();
    await phone.open('manna', manna);
    await phone.at('2027-01-20T09:00:00');
    server.mode = 'offline';
    phone.start();
    assert.equal((await phone.open('manna', manna)).item.word, 'tower');
  });

  test('early in the morning on the other side of the world it is everybody\u2019s word too', async t => {
    // 8 o\u2019clock in Tokyo is still yesterday by the server\u2019s clock: today\u2019s row can be seen, tomorrow\u2019s cannot yet
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T08:00:00+09:00', 'Asia/Tokyo');
    for (const [day, w] of [['05', 'bread'], ['06', 'angel'], ['07', 'tower']]) {
      await phone.at(`2027-01-${day}T08:00:00+09:00`);
      phone.start();
      assert.deepEqual(await phone.open('manna', manna), { day: `2027-01-${day}`, item: word(w), ready: true });
    }
    assert.ok(server.asked.length <= 6);
  });

  test('midnight passes with the app put away, and it comes back to a new word', async t => {
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T23:50:00');
    assert.equal((await phone.open('manna', manna)).item.word, 'bread');
    await phone.open('tales', tales);
    await phone.at('2027-01-06T00:10:00');
    assert.equal(phone.sees('manna').item.word, 'bread', 'nobody is interrupted at midnight');
    const from = phone.seen('manna').length;
    await phone.front();
    assert.deepEqual(phone.sees('manna'), { day: '2027-01-06', item: word('angel'), ready: true });
    for (const s of phone.seen('manna').slice(from)) assert.ok(s.day === '2027-01-06' && (!s.ready || s.item.word === 'angel'), 'the new day is never seen with the old word');
    // and the day after, by coming back to the screen from another one
    await phone.at('2027-01-07T08:00:00');
    await phone.focus();
    assert.deepEqual(phone.sees('manna'), { day: '2027-01-07', item: word('tower'), ready: true });
    const draws = phone.seen('manna').length;
    await phone.front();
    await phone.focus();
    assert.equal(phone.seen('manna').length, draws, 'on the same day nothing is drawn again');
  });

  test('switched off: gone from the lists, and the day\u2019s word is picked afresh the next time the screen opens', async t => {
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    await phone.open('tales', tales);
    await phone.close('tales');
    assert.equal((await phone.open('tales', tales)).items.length, 4);
    server.pull(2); // tomorrow\u2019s word
    server.pull(4); // a tall tale that was not one
    await phone.at('2027-01-06T09:00:00');
    phone.start();
    assert.equal((await phone.open('manna', manna)).item.word, 'angel', 'the phone had it already, and only now hears of it');
    await phone.open('tales', tales);
    assert.equal(phone.sees('manna').item.word, 'angel', 'it does not change under the player');
    await phone.close('manna');
    assert.equal((await phone.open('manna', manna)).item, phone.store.builtInFor('word', '2027-01-06'));
    await phone.close('tales');
    assert.deepEqual((await phone.open('tales', tales)).items.map(f => f.say), [1, 2, 3, 11].map(n => fact(n).say));
    phone.start();
    assert.equal((await phone.open('manna', manna)).item.word, phone.store.builtInFor('word', '2027-01-06').word);
  });

  test('a screen keeps the list it opened with, and the next one has the new ones', async t => {
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    const first = await phone.open('tales', tales);
    assert.deepEqual([first.items, first.ready], [PACKS['../packs/fact'].FACTS, true]);
    await phone.later(1000);
    await phone.front();
    assert.equal(phone.sees('tales').items, first.items);
    const second = await phone.open('more tales', tales);
    assert.equal(second.items.length, 4);
    assert.equal(phone.seen('more tales').length, 1, 'ready from its first drawing');
    assert.equal(phone.sees('tales').items, first.items);
    assert.equal((await phone.open('still more', tales)).items, second.items, 'the same list, not another like it');
    await phone.at('2027-01-06T09:00:00');
    assert.equal((await phone.open('tomorrow', tales)).items.length, 5, 'what came a day ahead is there on its day');
  });

  test('what fails the rules is never shown, whoever sent it', async t => {
    const server = makeServer([
      row(1, 'word', '2027-01-05', { ...word('bread'), hint: 'It is bread.' }, '2027-01-05'),
      row(2, 'fact', '2027-01-05', { ...fact(10), why: 'See https://example.com.' }),
      row(3, 'games', '2027-01-05', fact(11)),
    ]);
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    assert.equal((await phone.open('manna', manna)).item, phone.store.builtInFor('word', '2027-01-05'));
    assert.equal((await phone.open('tales', tales)).items.length, 3);
    await phone.at('2027-01-06T09:00:00');
    phone.start();
    await phone.open('manna', manna);
    assert.deepEqual([server.asked[1].p_top, server.asked[1].p_edge], [3, '2027-01-05'], 'it has been seen, and is no news any more');
    assert.equal((await phone.open('more tales', tales)).items.length, 3);
  });

  test('whatever is on the phone, a game opens', async t => {
    for (const odd of ['', 'null', '{', '[]', '"word"', '{"lists":{"word":[1,2]},"word":{"day":"2027-01-05"}}', '{"day":"2027-01-05","top":9,"edge":"soon","lists":{"word":"bread"}}']) {
      await t.test(JSON.stringify(odd), async u => {
        const server = makeServer(SERVED());
        const phone = makePhone(u, server, '2027-01-05T09:00:00');
        phone.disk.set('saint.games.content', odd).set('saint.games.content.today', odd);
        assert.deepEqual(await phone.open('manna', manna), { day: '2027-01-05', item: word('bread'), ready: true });
        assert.deepEqual(phone.failed, []);
      });
    }
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    phone.broken = true;
    assert.equal((await phone.open('manna', manna)).item.word, 'bread', 'even when nothing can be read or kept');
    assert.equal((await phone.open('tales', tales)).ready, true);
    assert.deepEqual(phone.failed, []);
  });

  test('however many there are, the first day brings a mix of a few dozen KB, and every other day a few', async t => {
    const many = Object.entries({ fact: 4000, clue: 6000, potcard: 1500 }).flatMap(([kind, n], k) =>
      Array.from({ length: n }, (_, i) => row(k * 10000 + i + 10, kind, '2027-01-04', kind === 'fact' ? fact(i + 10) : kind === 'clue' ? { answer: `${'ABCDEFGHIJ'[i % 10]}${'KLMNOPQRST'[Math.floor(i / 10) % 10]}${'UVWXYZABCD'[Math.floor(i / 100) % 10]}`, clue: `Clue number ${i} of very many`, ref: 'Genesis 1:1' } : { card: `goat number ${i}` })),
    );
    // somebody new begins anywhere in the pile: at its start, in the middle, and so near its end that it goes round
    for (const start of [0, 0.5, 0.97]) {
      await t.test(`from ${start} on`, async u => {
        u.mock.method(Math, 'random', () => start);
        const server = makeServer([...many, ...SERVED()]);
        const phone = makePhone(u, server, '2027-01-05T09:00:00');
        await phone.open('tales', tales);
        for (let i = 0; i < 20; i++) await phone.later(1);
        assert.ok(server.sent < 60_000, `${server.sent} letters`);
        const kept = () => JSON.parse(phone.disk.get('saint.games.content'));
        assert.deepEqual(['fact', 'clue', 'potcard'].map(k => kept().lists[k].length), ['fact', 'clue', 'potcard'].map(k => SHARE[k][2]));
        assert.deepEqual(kept().lists.word.map(a => a.body.word), ['bread', 'angel'], 'and the days round today');
        // two weeks later, with thirty new cards every night
        const shown = new Set(kept().lists.fact.map(a => a.n));
        const news = new Set();
        for (let day = 6; day <= 20; day++) {
          const lastNight = n => n >= 50000 + day * 100;
          for (let i = 0; i < 30; i++) server.rows.push(row(50000 + day * 100 + i, 'fact', `2027-01-${String(day).padStart(2, '0')}`, fact(50000 + day * 100 + i)));
          await phone.at(`2027-01-${String(day).padStart(2, '0')}T09:00:00`);
          phone.start();
          await phone.open('tales', tales);
          for (let i = 0; i < 20; i++) await phone.later(1);
          assert.ok(server.sent < 12_000, `${server.sent} letters on day ${day}`);
          const came = server.gave.filter(r => r.kind === 'fact').map(r => r.n);
          assert.ok(came.filter(lastNight).length >= SHARE.fact[1], 'half of them from last night');
          // The pile is everything there is, and the news of every night lie in it too (`later` in game_mix()). So now and then the
          // pile brings a card that came as news, this morning or the other day, and the phone keeps it once. Nothing else comes
          // twice. (With these numbers it is two cards on a bad day, and mostly none.)
          const again = came.filter(n => shown.has(n));
          assert.equal(came.length, SHARE.fact[0] - server.twice.length, `day ${day}: as many as a day brings`);
          assert.ok([...server.twice, ...again].every(n => news.has(n) || lastNight(n)) && server.twice.length + again.length <= 2, `day ${day}: ${[...server.twice, ...again]} came twice`);
          const today = kept().lists.fact.map(a => a.n).filter(n => !shown.has(n));
          assert.deepEqual(today, came.filter(n => !again.includes(n)), `day ${day}: all the others are new, and on the phone`);
          assert.ok(today.filter(lastNight).length >= SHARE.fact[1], 'all the news among them');
          assert.equal(new Set(kept().lists.fact.map(a => a.n)).size, kept().lists.fact.length, 'each once');
          for (const n of today) {
            shown.add(n);
            if (lastNight(n)) news.add(n);
          }
        }
      });
    }
  });

  test('somebody who sees a mistake can say so, and never sees it again', async t => {
    const server = makeServer(SERVED());
    const phone = makePhone(t, server, '2027-01-05T09:00:00');
    await phone.open('tales', tales);
    await phone.close('tales');
    const { items } = await phone.open('tales', tales);
    const added = items.find(f => f.say === fact(10).say);
    assert.equal(phone.store.canSayWrong('fact', items[0]), false, 'the ones in the app are put right with the app');
    assert.equal(await phone.store.sayWrong('fact', items[0]), false);
    assert.equal(phone.store.canSayWrong('fact', copy(added)), true);
    assert.equal(await phone.store.sayWrong('fact', copy(added)), true);
    assert.deepEqual(server.told, [{ p_n: 4 }], 'a number, and nothing else');
    assert.equal(phone.sees('tales').items, items, 'it does not vanish under the player');
    await phone.close('tales');
    assert.equal((await phone.open('tales', tales)).items.length, 3);
    phone.start();
    assert.equal((await phone.open('tales', tales)).items.length, 3, 'nor after the app was closed');
    assert.equal(phone.store.canSayWrong('fact', added), false, 'nobody can say it twice');
    // with no connection it is gone from this phone all the same
    const other = makePhone(t, server);
    await other.open('tales', tales);
    await other.close('tales');
    await other.open('tales', tales);
    server.mode = 'offline';
    assert.equal(await other.store.sayWrong('fact', added), false);
    await other.close('tales');
    assert.equal((await other.open('tales', tales)).items.length, 3);
    assert.deepEqual([phone.failed, other.failed], [[], []]);
  });
});
