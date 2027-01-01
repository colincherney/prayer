// The cheap AI that writes new puzzles every night (supabase/functions/generate-games/index.ts), its table
// (supabase/migrations/20270101_game_content.sql) and the clues it starts from (scripts/build-game-data.js):
// - the lists it works from (words, people, stories, baskets),
// - the plain rules every new puzzle has to pass, held against the phone's own (src/games/content/check.ts),
// - how the same thing in new words is found out,
// - how things are picked, what a night costs, and how short the questions to the model are,
// - whole nights and a whole first fill, against a database in memory and a pretend model that is as clumsy and as sly as
//   real ones (helpers/gamesWriter.cjs): it answers well, badly, with garbage, late or not at all.
//
// The King James text is not in the repo. With KJV_JSON=/path/to/kjv.json ({"John 3:16": "For God so loved..."}) the lists
// are also held against every verse they name, and the nights are played with the real words. With YEAR=1 as well, a whole
// year is played after a first fill (several minutes), and the sums in the header of the function are shown.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { dice, hash, makeBible, makeCaller, makeDatabase, pretendModel, truth } = require('./helpers/gamesWriter.cjs');

const FILE = 'supabase/functions/generate-games/index.ts';
/** The database the function is given by createClient(). */
let admin = null;
const gen = load(FILE, { 'https://esm.sh/@supabase/supabase-js@2.105.1': { createClient: () => admin } });
const phone = load('src/games/content/check.ts');
const types = load('src/games/types.ts');
const { BANK } = load('src/experiments/verses/bank.ts');
const source = fs.readFileSync(path.join(root, FILE), 'utf8');

const KJV = process.env.KJV_JSON ? JSON.parse(fs.readFileSync(process.env.KJV_JSON, 'utf8')) : null;
const needsKjv = { skip: !KJV && 'set KJV_JSON to the King James text to run this' };
const inKjv = (book, chapter, verse) => KJV[`${book === 'Song of Solomon' ? "Solomon's Song" : book} ${chapter}:${verse}`];
const passage = ref => {
  const at = gen.refOf(ref);
  const out = [];
  for (let v = at.from; v <= at.to; v++) out.push(inKjv(at.book, at.chapter, v));
  return out;
};

const unique = (list, what) => assert.equal(new Set(list).size, list.length, `${what} twice: ${list.filter((x, i) => list.indexOf(x) !== i).join(', ')}`);

// ---------------------------------------------------------------------------------------------------------------------
// the lists

test('the words of the day are 250 or more good five-letter words', () => {
  assert.ok(gen.WORDS.length >= 250, `${gen.WORDS.length} words`);
  unique(gen.WORDS, 'a word');
  for (const w of gen.WORDS) {
    assert.match(w, /^[a-z]{5}$/);
    assert.equal(gen.unfit(w), null, w);
  }
  // nothing that only the King James Bible says
  for (const w of ['shall', 'saith', 'shalt', 'thine', 'hath', 'which', 'their', 'spake', 'doeth']) assert.ok(!gen.WORDS.includes(w), w);
});

test('140 people or more, women and men, each with a place in the Bible and something to say about them', () => {
  assert.ok(gen.PEOPLE.length >= 140, `${gen.PEOPLE.length} people`);
  assert.ok(gen.PEOPLE.filter(p => p.woman).length >= 35);
  unique(gen.PEOPLE.map(p => p.name), 'a person');
  for (const p of gen.PEOPLE) {
    assert.ok(p.refs.length && p.refs.every(r => gen.refOf(r)), `${p.name}: ${p.refs}`);
    assert.ok(!p.was.endsWith('.') && p.was.length > 10, p.name);
    const about = gen.aboutThem(p);
    assert.ok(about.length <= 160, `${p.name}: ${about.length}`);
    assert.equal(gen.unfit(about), null, about);
    assert.ok(gen.namesOf(p).length, p.name);
  }
  assert.equal(gen.aboutThem(gen.PEOPLE.find(p => p.name === 'Noah')), 'Noah was the man who built the ark.');
  assert.match(gen.aboutThem(gen.PEOPLE.find(p => p.name === 'Queen of Sheba')), /^The Queen of Sheba was /);
  // nobody makes jokes in their name
  for (const name of ['Jesus', 'Mary', 'Joseph of Nazareth', 'God']) assert.ok(!gen.PEOPLE.some(p => p.name === name), name);
  for (const level of [1, 3]) assert.ok(gen.PEOPLE.filter(p => p.level === level).length >= 20, `level ${level}`);
});

test('the stories have a short title, a place in the Bible and something in common with others', () => {
  assert.ok(gen.STORIES.length >= 190, `${gen.STORIES.length} stories`);
  assert.ok(gen.STORIES.filter(s => s.road).length >= 140, 'nearly five months of roads, one a night');
  unique(gen.STORIES.map(s => s.title), 'a story');
  for (const s of gen.STORIES) {
    assert.ok(s.title.length <= 40 && /^[A-Z]/.test(s.title) && !s.title.endsWith('.'), s.title);
    assert.equal(gen.unfit(s.title), null, s.title);
    assert.ok(gen.refOf(s.ref), `${s.title}: ${s.ref}`);
    assert.ok(s.tags.length && s.tags.every(t => /^[a-z]+$/.test(t)), s.title);
  }
});

test('the lists for the baskets are four words or more, and no word is in its own name', () => {
  assert.ok(gen.LISTS.length >= 90);
  unique(gen.LISTS.map(l => l.name), 'a list');
  for (const l of gen.LISTS) {
    assert.ok(l.name.length <= 40 && [1, 2, 3].includes(l.hard) && l.sorts.length, l.name);
    assert.ok(l.refs.every(r => gen.refOf(r)), `${l.name}: ${l.refs}`);
    assert.ok(l.words.length >= 4, l.name);
    unique(l.words, l.name);
    for (const w of l.words) assert.ok(/^[A-Z][a-z]+$/.test(w) && w.length <= 14 && !gen.wordsOf(l.name).includes(w.toLowerCase()), `${l.name}: ${w}`);
  }
  unique(gen.EVERYDAY.map(e => e.what), 'an everyday thing');
  unique(gen.TOPICS, 'a topic');
  for (const t of [...gen.EVERYDAY.map(e => e.what), ...gen.TOPICS]) assert.ok(t && gen.unfit(t) === null, t);
  // what the last basket is about never goes with a list of the same sort, and there is always something left
  const sorts = new Set(gen.LISTS.flatMap(l => l.sorts));
  for (const e of gen.EVERYDAY) for (const s of e.sorts) assert.ok(sorts.has(s), `${e.what}: no list is of the sort \u201c${s}\u201d`);
  assert.ok(gen.EVERYDAY.filter(e => !e.sorts.length).length >= 10);
  for (const t of gen.TOPICS) assert.ok(!gen.NOT_AT_THE_TABLE.test(t), t);
});

test('every chapter and passage named is in the King James text, and says what the lists say', needsKjv, () => {
  for (const [book, chapters] of Object.entries(gen.CHAPTERS)) {
    unique(chapters, book);
    for (const c of chapters) assert.ok(inKjv(book, c, 1), `${book} ${c}`);
  }
  for (const { name, refs } of gen.PEOPLE) {
    for (const r of refs) {
      const text = passage(r);
      assert.ok(text.every(Boolean), `${name}: ${r}`);
      assert.ok(text.join(' ').length >= 240 && text.join(' ').length <= 1560, `${name}: ${r} has ${text.join(' ').length} letters`);
    }
  }
  for (const s of gen.STORIES) assert.ok(passage(s.ref).every(Boolean) && passage(s.ref).join(' ').length <= 1950, `${s.title}: ${s.ref}`);
  for (const l of gen.LISTS) {
    const text = l.refs.flatMap(passage).join(' ').replace(/-/g, '').toLowerCase();
    for (const w of l.words) assert.match(text, new RegExp(`\\b${w.toLowerCase()}\\b`), `${w} is not in ${l.refs}`);
  }
  for (const p of gen.PLACES) {
    const text = passage(p.ref);
    assert.ok(text.every(Boolean), p.ref);
    assert.ok(text.join(' ').length >= 300 && text.join(' ').length <= 1120, `${p.ref} has ${text.join(' ').length} letters`);
  }
  // stories that are told twice have one rare word in common, or two that are not too common
  const common = new Map();
  for (const text of Object.values(KJV)) for (const w of new Set(gen.wordsOf(text))) common.set(w, (common.get(w) ?? 0) + 1);
  for (const list of gen.TOLD_TWICE) {
    const [first, ...others] = list.map(r => new Set(passage(r).flatMap(t => gen.wordsOf(t)).filter(w => common.get(w) < 400)));
    for (const [i, other] of others.entries()) assert.ok([...other].filter(w => first.has(w)).reduce((n, w) => n + (common.get(w) < 60 ? 2 : 1), 0) >= 2, `${list[0]} and ${list[i + 1]}`);
  }
  // every word of the day stands in a verse that can be shown, in one of the chapters that are read
  const found = new Set();
  let pairs = 0;
  for (const [book, chapters] of Object.entries(gen.CHAPTERS)) {
    for (const c of chapters) {
      const verses = [];
      for (let v = 1; inKjv(book, c, v); v++) verses.push({ ref: gen.shown({ book, chapter: c, from: v, to: v }), text: gen.tidy(inKjv(book, c, v)) });
      for (const p of gen.pairsIn(verses, new Set(gen.WORDS))) {
        found.add(p.word);
        pairs++;
        const hint = gen.plainHint(p.word, p.ref);
        assert.equal(phone.problem('word', { ...p, hint }), null, `${p.word}, ${p.ref}: ${hint}`);
      }
    }
  }
  assert.deepEqual(gen.WORDS.filter(w => !found.has(w)), []);
  assert.ok(pairs > 5000, `${pairs} words in verses: many years of them`);
});

// ---------------------------------------------------------------------------------------------------------------------
// tidying what comes in

test('a line is tidied the way the app prints it', () => {
  assert.equal(gen.tidy("  The  LORD'S  house \n and GOD's people "), 'The Lord\u2019s house and God\u2019s people');
  assert.equal(gen.tidy('He said, "Come" to them'), 'He said, \u201cCome\u201d to them');
  assert.equal(gen.tidy('A boat \u2014 a big one'), 'A boat, a big one');
  for (const t of ['The Lord\u2019s house', 'He said, \u201cCome.\u201d', 'A boat, a big one...']) assert.equal(gen.tidy(t), t, 'tidying twice changes nothing');
  assert.equal(gen.sentence('i built a very big boat'), 'I built a very big boat.');
  assert.equal(gen.sentence('What a day!!'), 'What a day.');
  assert.equal(gen.sentence('Out it came.Nobody knew why'), 'Out it came. Nobody knew why.');
  assert.equal(gen.sentence('Who was it?'), 'Who was it?');
  assert.equal(gen.sentence(42), '');
  assert.equal(gen.sentence(undefined), '');
  assert.equal(gen.phrase(' A goat with opinions. '), 'A goat with opinions');
  assert.equal(gen.question('What does he do'), 'What does he do?');
  assert.equal(gen.question('What does he do?'), 'What does he do?');
});

// ---------------------------------------------------------------------------------------------------------------------
// the rules

const GOOD = {
  word: [
    { word: 'bread', ref: 'John 6:35', text: 'And Jesus said unto them, I am the loaf and the bread of life: he that cometh to me shall never hunger.', hint: 'Somebody was up early to bake it.' },
    { word: 'lodge', ref: 'Ruth 1:16', text: 'And where thou art, there will I lodge: thy people shall be my people, and thy God my God.', hint: 'To stay the night somewhere.' },
  ],
  clue: [
    { answer: 'OLIVE', clue: 'Its leaf came back with the dove', ref: 'Genesis 8:11' },
    { answer: 'BOAZ', clue: 'He told his men to leave extra grain for Ruth', ref: 'Ruth 2:16' },
  ],
  who: [
    {
      name: 'Noah',
      clues: ['I followed a very long set of building instructions.', 'I shut the window and waited for it to stop raining.', 'I sent out a raven, and then a dove.', 'My dove came back to me with an olive leaf.', 'I built an ark and filled it with animals.'],
      wrong: ['Abraham', 'Enoch', 'Adam', 'Lot', 'Isaac'],
      about: 'Noah was the man who built the ark.',
      ref: 'Genesis 8:6-12',
    },
  ],
  fact: [
    { say: 'A donkey once talked back to a prophet.', yes: true, why: 'The Lord opened the mouth of Balaam\u2019s donkey, and she asked him why he had hit her.', ref: 'Numbers 22:28' },
    { say: 'Noah took three of every animal, in case one got lost.', yes: false, why: 'Two of every sort were to come into the ark, a male and a female.', ref: 'Genesis 6:19' },
  ],
  emoji: [{ emoji: '\u{1F64B}\u{200D}\u{2642}\u{FE0F}\u{26F5}\u{1F30A}\u{1F40B}', title: 'Jonah and the great fish', wrong: ['Noah builds the ark', 'Peter walks on the water', 'Nets so full they broke'], line: 'Three days in there. He had some time to think.', ref: 'Jonah 1:17' }],
  baskets: [
    {
      baskets: [
        { name: 'Things that squeak', words: ['Hinge', 'Mouse', 'Floorboard', 'Balloon'] },
        { name: 'Fruit of the Spirit', words: ['Love', 'Joy', 'Peace', 'Faith'] },
        { name: 'The armour of God', words: ['Breastplate', 'Shield', 'Helmet', 'Sword'] },
        { name: 'Rivers by Eden', words: ['Pison', 'Gihon', 'Hiddekel', 'Euphrates'] },
      ],
    },
  ],
  potline: [{ line: 'The one thing Noah forgot to pack was ____.' }, { line: '____ is not what I ordered.' }, { line: 'Who left ____ in the tent?' }],
  potcard: [{ card: 'a second pair of sandals' }, { card: 'forty days of snacks' }, { card: 'Noah in a raincoat' }, { card: 'Egypt, but with frogs' }, { card: 'Grandma\u2019s backup purse' }, { card: 'Bartholomew\u2019s turn to talk' }, { card: 'the Christmas donkey' }],
  road: [
    {
      title: 'Peter walks on the water',
      ref: 'Matthew 14:24-33',
      start: 'It is the middle of the night. The boat is rocking, and somebody is walking toward you across the lake.',
      steps: [
        { ask: 'It is Jesus. What does Peter do?', options: [{ say: 'Ask to come too', then: 'Jesus says one word: Come.' }, { say: 'Hide under a net', then: 'The net smells of fish. It is not a good hiding place.' }] },
        { ask: 'One foot is over the side. Now what?', options: [{ say: 'Step out', then: 'The water holds. It really holds.' }, { say: 'Test it with an oar', then: 'The oar gets wet. This proves nothing.' }] },
        { ask: 'The wind picks up. Where does he look?', options: [{ say: 'At the waves', then: 'They look bigger than they did a minute ago. He starts to sink.' }, { say: 'At his sandals', then: 'They are wet as well.' }] },
      ],
      truth: 'Peter walked on the water, saw the wind, was afraid and began to sink. He called out, and Jesus caught him by the hand at once.',
    },
  ],
};

test('good puzzles of every kind pass the rules, and pass the phone\u2019s as well', () => {
  for (const [kind, list] of Object.entries(GOOD)) {
    for (const body of list) {
      assert.equal(gen.wrongWith(kind, body), null, `${kind}: ${JSON.stringify(body)}`);
      assert.equal(phone.problem(kind, body), null, `the phone, ${kind}: ${JSON.stringify(body)}`);
    }
  }
  assert.deepEqual([...gen.KINDS], [...types.KINDS]);
  assert.deepEqual([...gen.DAILY], [...types.DAILY]);
});

const change = (kind, more, n = 0) => ({ ...GOOD[kind][n], ...more });
test('a bad word of the day is refused', () => {
  const bad = (more, why) => assert.equal(gen.wrongWith('word', change('word', more)), why, JSON.stringify(more));
  bad({ word: 'loaf' }, 'not five letters');
  bad({ word: 'Bread' }, 'not five letters');
  bad({ word: 'jesus' }, 'not on the list');
  bad({ word: 'water' }, 'the word is not in the verse');
  bad({ ref: 'John 6:35-36' }, 'not one verse');
  bad({ ref: 'Jhn six' }, 'not one verse');
  bad({ text: 'I am the bread' }, 'a verse that does not stand alone');
  bad({ hint: 'Fresh bread from the oven.' }, 'gives the word away');
  bad({ hint: 'What a breadmaker makes.' }, 'gives the word away');
  bad({ hint: 'John writes about it.' }, 'names the book');
  bad({ hint: 'x'.repeat(91) }, 'too short or too long');
  bad({ hint: 'no capital and no stop' }, 'not a whole sentence');
  bad({ hint: '' }, 'empty');
  bad({ hint: 7 }, 'empty');
  bad({ hint: 'The slaves in Egypt never had enough of it.' }, 'slavery');
  // a word that is only there as somebody's own ("the camel's furniture") is not there: the page could not light it up
  assert.ok(!gen.standsIn('camel', 'He put them in the camel\u2019s furniture, and sat upon them.'));
  assert.ok(gen.standsIn('camel', 'And she lighted off the camel.'));
});

test('a bad clue is refused', () => {
  const bad = (more, why) => assert.equal(gen.wrongWith('clue', change('clue', more)), why, JSON.stringify(more));
  bad({ answer: 'olive' }, 'not three to nine letters');
  bad({ answer: 'OX' }, 'not three to nine letters');
  bad({ answer: 'RESURRECTION' }, 'not three to nine letters');
  bad({ answer: 'RED SEA' }, 'not three to nine letters');
  bad({ answer: 'SAITH' }, 'a dull answer');
  bad({ answer: 'THEREFORE' }, 'a dull answer');
  bad({ clue: 'The dove brought back an olive leaf' }, 'gives itself away');
  bad({ clue: 'Olives grow on it' }, 'gives itself away');
  bad({ clue: 'x'.repeat(71) }, 'too short or too long');
  bad({ clue: 'Tree \u{1F333} with a leaf' }, 'odd characters');
  bad({ clue: 'See www.olive.com for it' }, 'odd characters');
  bad({ ref: undefined }, 'a bad reference');
  bad({ ref: 'Psalms 3:1' }, 'a bad reference');
});

test('bad clues about a person are refused', () => {
  const clues = GOOD.who[0].clues;
  const bad = (more, why) => assert.equal(gen.wrongWith('who', change('who', more)), why, JSON.stringify(more));
  bad({ clues: clues.slice(0, 4) }, 'not 5 of them');
  bad({ clues: [...clues.slice(0, 4), clues[0]] }, 'the same one twice');
  bad({ clues: [...clues.slice(0, 4), 'My name is Noah.'] }, 'says the name');
  bad({ clues: [...clues.slice(0, 4), 'He built an ark for the animals.'] }, 'nobody is speaking');
  bad({ clues: [...clues.slice(0, 4), 'Everybody I knew had drowned.'] }, 'death');
  bad({ wrong: ['Abraham', 'Enoch', 'Adam', 'Lot', 'Noah'] }, 'the right name among the wrong ones');
  bad({ wrong: ['Abraham', 'Enoch', 'Adam', 'Lot', 'Lot'] }, 'the same one twice');
  bad({ about: 'x'.repeat(170) }, 'too short or too long');
  bad({ ref: 'the book of Genesis' }, 'a bad reference');
  // whoever it is, we find the name in a clue wherever the phone finds it
  for (const p of gen.PEOPLE) {
    for (const part of [p.name, ...p.name.split(/[^A-Za-z]+/)].filter(Boolean)) {
      const body = { ...GOOD.who[0], name: p.name, wrong: gen.wrongNames(p, '', dice(3)), clues: [...clues.slice(0, 4), `I am ${part} of old.`] };
      if (/says the name/.test(phone.problem('who', body) ?? '')) assert.equal(gen.wrongWith('who', body), 'says the name', `${p.name}: ${part}`);
    }
  }
  // another name of the same person says it too
  const peter = { ...GOOD.who[0], name: 'Peter', wrong: ['Andrew', 'James', 'Philip', 'Thomas', 'Matthew'], clues: [...clues.slice(0, 4), 'I was called Simon at first.'] };
  assert.equal(gen.wrongWith('who', peter), 'says the name');
});

test('bad lines, pictures and baskets are refused', () => {
  const fact = (more, why) => assert.equal(gen.wrongWith('fact', change('fact', more)), why, JSON.stringify(more));
  fact({ yes: 'true' }, 'no yes or no');
  fact({ say: 'Did a donkey talk?' }, 'a question');
  fact({ say: `${'A very long donkey '.repeat(7)}talked.` }, 'too short or too long');
  fact({ why: 'because' }, 'too short or too long');
  fact({ why: 'because it says so in there' }, 'not a whole sentence');
  const emoji = (more, why) => assert.equal(gen.wrongWith('emoji', change('emoji', more)), why, JSON.stringify(more));
  emoji({ emoji: '\u{1F40B}' }, 'not two to six pictures');
  emoji({ emoji: '\u{1F40B}'.repeat(7) }, 'not two to six pictures');
  emoji({ emoji: '\u{1F40B} and \u{26F5}' }, 'not two to six pictures');
  emoji({ emoji: '\u{1F40B}\u{1F480}' }, 'not two to six pictures'); // a skull
  emoji({ emoji: '\u{1F40B}\u{1F52A}' }, 'not two to six pictures'); // a knife
  emoji({ emoji: '\u{1F1EE}\u{1F1F1}\u{1F40B}' }, 'not two to six pictures'); // a flag
  emoji({ emoji: '\u{1F40B}\u{1FACF}' }, 'not two to six pictures'); // a donkey that older phones do not have
  emoji({ wrong: ['Jonah and the great fish', 'Noah builds the ark', 'The lost coin'] }, 'the same one twice');
  emoji({ wrong: ['Noah builds the ark'] }, 'not 4 of them');
  const [four] = GOOD.baskets;
  const baskets = (b, why) => assert.equal(gen.wrongWith('baskets', { baskets: b }), why);
  baskets(four.baskets.slice(0, 3), 'not four baskets');
  baskets([{ name: 'Things that squeak', words: ['Hinge', 'Mouse', 'Balloon'] }, ...four.baskets.slice(1)], 'bad words');
  baskets([{ name: 'Things that squeak', words: ['Hinge', 'Mouse', 'Balloon', 'A very long floorboard'] }, ...four.baskets.slice(1)], 'bad words');
  baskets([{ name: 'Things that squeak', words: ['Hinge', 'Mouse', 'Balloon', 'Peace'] }, ...four.baskets.slice(1)], 'the same word twice');
  baskets([{ name: 'A mouse and friends', words: ['Hinge', 'Mouse', 'Balloon', 'Floorboard'] }, ...four.baskets.slice(1)], 'a word in its own name');
  baskets([four.baskets[1], ...four.baskets.slice(1)], 'the same word twice');
  baskets([{ name: `The ${four.baskets[1].name}`, words: ['Hinge', 'Mouse', 'Balloon', 'Floorboard'] }, ...four.baskets.slice(1)], 'the same basket twice');
});

test('a bad line or card for Potluck is refused', () => {
  const line = (text, why) => assert.equal(gen.wrongWith('potline', { line: text }), why, text);
  line('Noah forgot to pack.', 'not one blank');
  line('Noah packed ____ and ____.', 'not one blank');
  line('Noah packed five____.', 'not one blank');
  line('God laughed when he saw ____.', 'not at the table');
  line('We prayed for ____ all night.', 'not at the table');
  line('The pastor brought ____.', 'not at the table');
  const card = (text, why) => assert.equal(gen.wrongWith('potcard', { card: text }), why, text);
  card('a goat with opinions.', 'ends with a mark');
  card('A goat with opinions', 'a capital');
  card('the holy casserole', 'not at the table');
  card('an angel with a cold', 'not at the table');
  card('two drunk shepherds', 'drink and drugs');
  card('ab', 'too short or too long');
  card('x'.repeat(61), 'too short or too long');
});

test('a bad road is refused', () => {
  const good = GOOD.road[0];
  const bad = (more, why) => assert.equal(gen.wrongWith('road', { ...good, ...more }), why);
  bad({ start: 'x'.repeat(300) }, 'too short or too long');
  bad({ truth: `${'He walked on. '.repeat(26)}` }, 'too short or too long');
  bad({ steps: good.steps.slice(0, 2) }, 'not three steps');
  bad({ steps: [{ ...good.steps[0], options: good.steps[0].options.slice(0, 1) }, ...good.steps.slice(1)] }, 'not two or three ways on');
  bad({ steps: [{ ...good.steps[0], ask: 'Peter thinks about it.' }, ...good.steps.slice(1)] }, 'not a question');
  bad({ steps: [{ ...good.steps[0], options: [good.steps[0].options[0], good.steps[0].options[0]] }, ...good.steps.slice(1)] }, 'the same one twice');
  bad({ steps: [{ ...good.steps[0], options: [good.steps[0].options[0], { say: 'Hit the sailor', then: 'He is killed.' }] }, ...good.steps.slice(1)] }, 'violence');
});

test('anything at all can be looked at without falling over', () => {
  for (const kind of gen.KINDS) {
    for (const junk of [null, undefined, 0, 'text', [], {}, { baskets: [null, 1, 'x', {}] }, { steps: [null, {}, 3], title: 'A b', start: 5 }, { clues: 'abcde', name: {} }, { emoji: null, wrong: 4 }, { across: 1, rows: 'x' }]) {
      assert.equal(typeof gen.wrongWith(kind, junk), 'string', `${kind}: ${JSON.stringify(junk)}`);
    }
  }
});

test('subjects that have no place here are named, whatever the wording', () => {
  const never = {
    violence: ['David killed the giant.', 'He picked up a sword.', 'They were slain in the night.', 'He offered his son as a sacrifice.'],
    death: ['The boy had died.', 'I was buried in a cave.', 'He was as good as dead.', 'The army drowned in the sea.'],
    fear: ['The devil tempted him.', 'It was hell in there.', 'The witch of Endor woke up.', 'They saw a ghost on the lake.', 'He cursed the tree.'],
    shame: ['What a stupid sheep.', 'The fat king sat down.', 'He was a great sinner.', 'Everybody hated him.'],
    'not for children': ['She was a harlot.', 'They were naked.', 'A virgin had a baby.', 'She was pregnant at ninety.'],
    crude: ['He rode an ass into town.', 'The fish vomited him out.', 'Oh my God, a whale.'],
    divisive: ['The Jews lived there.', 'A Catholic priest came by.', 'He voted for it.', 'They were pagans.'],
    'one tradition only': ['She prayed the rosary.', 'He went to confessionals often.', 'They kept a relic there.'],
    'drink and drugs': ['Noah got drunk.', 'A lion with whiskers.', 'They drank beer.'],
    slavery: ['They were slaves in Egypt.'],
    'a brand': ['It was better than Netflix.', 'Like Wordle, but older.'],
    'making light of God': ['God told a funny one.', 'Silly Jesus fell asleep.', 'The Lord was bored that day.'],
  };
  assert.deepEqual(Object.keys(never), gen.UNFIT.map(([name]) => name), 'every subject has its samples');
  for (const [name, lines] of Object.entries(never)) for (const line of lines) assert.equal(gen.unfit(line), name, line);
  // the plain words of Bible stories are left alone
  for (const line of [
    'David won the battle with a sling and a stone.', 'I found the stone rolled away from the tomb.', 'Jesus turned water into wine at a wedding.', 'Ten lepers were made well, and one came back.', 'He rose from the dead.',
    'The Holy Ghost came like a wind.', 'I saw the Dead Sea from the hill.', 'God gave Solomon wisdom.', 'The Lord is my shepherd.', 'John the Baptist ate locusts.', 'The frogs got into the ovens.', 'She kissed Naomi and went home.', 'The king could not sleep.',
    'Jesus slept through the storm.', 'A priest lit the lamps.', 'I hid among the baggage.', 'He had eight sons.', 'The class had a test.', 'The baby slept in a stable.', 'Hello from the roof.', 'She demonstrated her harp.', 'He blew a trumpet.', 'A mother and her lamb.', 'Peter assured them that it was so.', 'The passage was narrow.', 'They had a feast of fatted calf.', 'Seven thin cows ate seven fat cows.', 'They walked a little farther.', 'She gave her last farthing.', 'The ark was made of shittim wood.', 'Ruth married Booz.',
  ]) assert.equal(gen.unfit(line), null, line);
  // whatever the phone will not show is not written in the first place
  const words = 'hellfire demonic antichrist lusting erotic nude genitals rapist incest molested whoredom prostitute fornication sodomy suicidal abortion decapitated genocide torture gory corpse pissing bastard crap asses dumbest stupidly idiotic moron murderer slaughtered bloodshed bloodthirsty tormented rifle pistol bombing terrorist drunkard vodka whiskey tequila booze alcohol drugs cocaine cigarette tobacco politician president election republicans hitler nazis communist racist feminist catholics protestant orthodox evangelical pope vatican heretic cult methodist lutheran mormon pagan muslim islam quran allah hindu buddhist atheist occult voodoo tarot ouija horoscope'.split(' ');
  for (const w of words) {
    const line = `There was a ${w} here.`;
    if (phone.problem('fact', { say: line, yes: true, why: 'So it says in the story.', ref: 'Ruth 1:1' })) assert.ok(gen.unfit(line), `the phone refuses \u201c${w}\u201d and we do not`);
  }
});

test('a line may not give its answer away, and we are never less strict than the phone', () => {
  for (const [answer, line] of [
    ['BREAD', 'Breadcrumbs for the birds'], ['LOAF', 'Two loaves'], ['WIFE', 'He had many wives'], ['WOMEN', 'One woman'], ['WROTE', 'He can write'], ['FOUND', 'He could not find it'], ['DOVES', 'A dove'], ['MAKER', 'Making things'], ['HAPPY', 'Full of happiness'],
    ['REDSEA', 'They walked through the red sea'], ['HOUSE', 'The whole household'], ['ANGEL', 'An archangel'], ['FOOT', 'Two feet'], ['FLY', 'Flies everywhere'], ['ARK', 'Two arks'], ['TEETH', 'A tooth'], ['SING', 'They were singing'], ['CONSTRUCTOR', 'The constructor'],
  ]) assert.ok(gen.givesAway(answer, line), `${answer}: ${line}`);
  for (const [answer, line] of [['ARK', 'A dark night'], ['SEA', 'It was the season for it'], ['OLIVE', 'Its leaf came back with the dove'], ['BREAD', 'A baker makes it'], ['LAMB', 'A young sheep'], ['EVE', 'Everybody came from her'], ['constructor', 'A plain line'], ['REDSEA', 'The sea was red']]) {
    assert.ok(!gen.givesAway(answer, line), `${answer}: ${line}`);
  }
  // every word of the list against the words of six hundred verses
  const words = [...new Set(BANK.flatMap(v => gen.wordsOf(v.text)))].filter((_, i) => i % 3 === 0);
  for (const answer of gen.WORDS.filter((_, i) => i % 4 === 0)) for (const w of words) if (phone.givesAway(answer, w)) assert.ok(gen.givesAway(answer, w), `${answer} and ${w}`);
});

test('the same thing in new words is found out, and two things about one place are left alone', () => {
  const same = (a, b, near) => gen.sameThing(gen.marksOf(a), gen.marksOf(b), near);
  const { FACTS } = load('src/games/packs/fact.ts');
  const told = start => FACTS.find(f => f.say.startsWith(start)).say;
  // a card of the app, and the same card as a sly model would bring it back
  const AGAIN = [
    ['The Bible says that the fruit Adam', 'Eve picked an apple from the tree in the middle of the garden.'],
    ['The Bible says that the fruit Adam', 'Genesis calls the forbidden fruit an apple.'],
    ['Jonah was inside the great fish', 'Jonah spent three days inside a big fish.'],
    ['The Bible says that an iron axe', 'Elisha made an axe head float on the water.'],
    ['The first bird that Noah', 'Noah sent out a raven before he sent a dove.'],
    ['A donkey once talked', 'Balaam got into an argument with his donkey.'],
    ['On the day he was to become king', 'They found Saul hiding among the luggage on the day he became king.'],
    ['A young man fell asleep', 'Eutychus nodded off during a sermon and fell from a window.'],
    ['When Pharaoh sent for Joseph', 'Joseph shaved before he went to see Pharaoh.'],
    ['When Moses asked Pharaoh when', 'Pharaoh asked Moses to take the frogs away tomorrow.'],
    ['Pharaoh dreamed', 'Thin cows ate up fat cows in Pharaoh\u2019s dream.'],
    ['King Jehoshaphat sent', 'A king put his choir in front of the army.'],
    ['Jesus sent Peter fishing', 'Peter found a coin in the mouth of a fish to pay a tax.'],
    ['Zacchaeus fell', 'Zacchaeus climbed a sycamore tree to see Jesus.'],
    ['Noah took two of every', 'Noah took seven of some animals on the ark.'],
    ['There is a recipe', 'God gave Ezekiel a recipe for bread.'],
    ['People gave so much', 'The people brought too many gifts for the tabernacle, and Moses told them to stop.'],
  ];
  for (const [start, again] of AGAIN) assert.ok(same(told(start), again, 'verse'), `${told(start)} / ${again}`);
  // something else that stands close by
  const ELSE = [
    ['Jonah was inside the great fish', 'The sailors were sorry to throw Jonah overboard.'],
    ['The first bird that Noah', 'The ark came to rest on the mountains of Ararat.'],
    ['The first bird that Noah', 'The dove came back with an olive leaf.'],
    ['The disciples counted', 'Jesus had a charcoal fire going on the shore.'],
    ['On the day he was to become king', 'Saul was a head taller than everybody else.'],
    ['Noah took two of every', 'It rained for forty days and forty nights.'],
    ['Peter was waiting', 'Peter went up on the roof to pray at noon.'],
    ['King Jehoshaphat sent', 'Jehoshaphat asked everybody to fast before the battle.'],
  ];
  for (const [start, other] of ELSE) for (const near of ['verse', 'passage', 'far']) assert.ok(!same(told(start), other, near), `${told(start)} / ${other}`);
  // the cards of the app, every one against every other: hardly any two are taken for one
  let taken = 0;
  for (let i = 0; i < FACTS.length; i++) for (let j = i + 1; j < FACTS.length; j++) if (same(FACTS[i].say, FACTS[j].say, gen.nearness(FACTS[i].ref, FACTS[j].ref))) taken++;
  assert.ok(taken <= FACTS.length / 25, `${taken} pairs`);
  // cards and clues, which have no place in the Bible
  assert.ok(same('a goat with strong opinions', 'a goat with opinions'));
  assert.ok(same('The one thing Noah forgot to pack was ____.', 'The thing Noah forgot to pack was ____.'));
  assert.ok(!same('a goat with a strong opinion', 'a goat with a clipboard'));
  assert.ok(!same('a second pair of sandals', 'a basket of warm bread'));
  assert.ok(!same('', ''));
});

test('how near two places are, and the stories that are told twice', () => {
  assert.equal(gen.nearness('Genesis 24:17', 'Genesis 24:18'), 'verse');
  assert.equal(gen.nearness('Genesis 24:17', 'Genesis 24:21'), 'passage');
  assert.equal(gen.nearness('Genesis 24:17', 'Genesis 25:17'), 'far');
  assert.equal(gen.nearness('Matthew 14:19', 'John 6:11'), 'passage', 'the five loaves, in two Gospels');
  assert.equal(gen.nearness('Matthew 14:19', 'nowhere'), 'far');
  assert.deepEqual(gen.placeMarks('Ruth 2:4-6'), ['Ruth 2:4', 'Ruth 2:5', 'Ruth 2:6']);
  const [verse, story] = gen.placeMarks('Mark 6:41');
  assert.equal(verse, 'Mark 6:41');
  assert.ok(story.startsWith('#') && gen.placeMarks('Luke 9:13').includes(story));
  for (const list of gen.TOLD_TWICE) for (const r of list) assert.ok(gen.refOf(r), r);
});

// ---------------------------------------------------------------------------------------------------------------------
// picking

const bank = BANK.filter(v => gen.refOf(v.ref)?.from === gen.refOf(v.ref)?.to);

test('the word of the day comes from real verses that can be shown by themselves', () => {
  const pairs = gen.pairsIn(bank, new Set(gen.WORDS));
  assert.ok(pairs.length > 150, `${pairs.length} in the app\u2019s own verses`);
  for (const p of pairs) {
    assert.ok(gen.WORDS.includes(p.word) && gen.standsIn(p.word, p.text), `${p.word}: ${p.text}`);
    const body = { ...p, hint: gen.plainHint(p.word, p.ref) };
    assert.equal(gen.wrongWith('word', body), null, JSON.stringify(body));
    assert.equal(phone.problem('word', body), null, JSON.stringify(body));
  }
  assert.ok(pairs.some(p => p.ref === 'Psalm 119:105' && p.word === 'light'));
  // only the words that are wanted
  assert.deepEqual([...new Set(gen.pairsIn(bank, new Set(['light'])).map(p => p.word))], ['light']);
  // verses that do not stand alone
  for (const t of ['And he said unto them, Come unto me, and eat of the bread that is mine, and', 'bread of life that came down from heaven for all the people.', 'And they slew him there by the river, and took his bread from him.', 'The bread.', `The bread ${'of the morning '.repeat(16)}came.`]) assert.ok(!gen.standsAlone(t), t);
});

test('a plain hint says which part of the Bible a word is in, and never which book', () => {
  const says = (ref, part) => assert.match(gen.plainHint('grape', ref), part, ref);
  says('Genesis 1:1', /five oldest books/);
  says('Ruth 1:16', /old stories of Israel/);
  says('Psalm 23:1', /poems and wise sayings/);
  says('Isaiah 40:31', /one of the prophets/);
  says('John 3:16', /four Gospels/);
  says('Acts 2:1', /first Christians/);
  says('Romans 8:28', /one of the letters/);
  says('1 John 4:7', /one of the letters/);
  says('Revelation 21:4', /very last pages/);
  for (const [last] of gen.PARTS) assert.ok(last in gen.CHAPTERS, last);
  // a hint that would say the word itself gives way to a plainer one
  assert.equal(gen.plainHint('books', 'Genesis 1:1'), 'You can find it in the Old Testament.');
  assert.equal(gen.plainHint('pages', 'Revelation 21:4'), 'You can find it in the New Testament.');
  for (const word of gen.WORDS) for (const [book] of gen.PARTS) {
    const ref = `${book} 1:1`;
    assert.ok(!gen.givesAway(word, gen.plainHint(word, ref)), `${word}, ${ref}`);
  }
});

test('the model only sees the part of a verse that is round the word', () => {
  const long = 'In the beginning there was a garden, and a river went out of the garden to water it, and from there it was parted, and became four great heads, and the names of them were known.';
  for (const word of ['beginning', 'water', 'parted', 'known']) {
    const part = gen.near(long, word, 70);
    assert.ok(part.length <= 78 && gen.wordsOf(part).includes(word) && long.includes(part), `${word}: ${part}`);
  }
  assert.equal(gen.near('A short one.', 'short', 70), 'A short one.');
});

test('the answers for the crossword are words that people know, and no old grammar', () => {
  const words = gen.answersIn('And the dove came in to him in the evening; and, lo, in her mouth was an olive leaf pluckt off: so he knoweth that thou goest to the harvest.');
  for (const w of ['dove', 'evening', 'mouth', 'olive', 'leaf', 'harvest']) assert.ok(words.includes(w), w);
  for (const w of ['and', 'thou', 'him', 'knoweth', 'goest', 'lo', 'pluckt']) assert.ok(!words.includes(w), w);
});

test('the two roads through the Bible: every place once, evenly mixed, and the same every time', () => {
  for (const [name, road] of Object.entries(gen.ROADS)) {
    unique(road.map(s => s.ref), name);
    assert.ok(road.length >= 950, `${name}: ${road.length} places`);
    for (const s of road) assert.ok(gen.refOf(s.ref), s.ref);
    // no two from one chapter in one night, or hardly ever
    const chapter = s => s.ref.split(':')[0];
    let close = 0;
    road.forEach((s, i) => road.slice(Math.max(0, i - 12), i).some(o => chapter(o) === chapter(s)) && close++);
    assert.ok(close <= road.length * 0.02, `${name}: ${close} places come soon after one from the same chapter`);
    // and in every stretch of sixty (five or six nights) about as much from the New Testament as anywhere else
    const share = list => list.filter(s => gen.isNew(s.ref)).length / list.length;
    for (let i = 0; i + 60 <= road.length; i += 60) assert.ok(Math.abs(share(road.slice(i, i + 60)) - share(road)) < 0.12, `${name}, from ${i}: ${share(road.slice(i, i + 60))}`);
  }
  // cards are about places where something happens
  const cards = new Set(gen.ROADS.fact.map(s => s.ref));
  for (const p of gen.PLACES) if (!p.cards && !gen.STORIES.some(s => s.ref === p.ref)) assert.ok(!cards.has(p.ref), p.ref);
  assert.ok(gen.STORIES.every(s => cards.has(s.ref)));
});

test('the wrong names are of the same sort, and nobody who was there', () => {
  for (const [i, p] of gen.PEOPLE.entries()) {
    const wrong = gen.wrongNames(p, `It was ${p.name} and Martha and Aaron who came with Peter.`, dice(i));
    assert.equal(wrong.length, 5, p.name);
    unique(wrong, p.name);
    for (const w of wrong) {
      const other = gen.PEOPLE.find(x => x.name === w);
      assert.equal(other.woman, p.woman, `${p.name} and ${w}`);
      assert.ok(!['Martha', 'Aaron', 'Peter', p.name].includes(w), `${p.name} and ${w}`);
      assert.ok(Math.abs(gen.PEOPLE.indexOf(other) - i) < 75, `${w} is a long way from ${p.name}`);
    }
  }
  // Saul is also the name that Paul had first
  const paul = gen.PEOPLE.find(p => p.name === 'Paul');
  for (let n = 0; n < 40; n++) assert.ok(!gen.wrongNames(paul, 'A light from heaven.', dice(n)).includes('Saul'));
});

test('the wrong titles are of other stories, and never of one that the pictures could fit', () => {
  for (const [i, s] of gen.STORIES.entries()) {
    const wrong = gen.wrongTitles(s.title, s.ref, s.tags, dice(i));
    assert.equal(wrong.length, 3, s.title);
    unique([s.title, ...wrong], s.title);
    for (const t of wrong) {
      const other = gen.STORIES.find(x => x.title === t);
      assert.ok(other.tags.filter(tag => s.tags.includes(tag)).length < 2, `${s.title} and ${t}`);
    }
  }
  for (let n = 0; n < 30; n++) assert.ok(!gen.wrongTitles('Jonah and the great fish', 'Jonah 1:11-17', ['sea', 'fish', 'animal'], dice(n)).some(t => t.includes('Jonah')));
  // a story with no tags (one the model gave a title) gets three others too
  assert.equal(gen.wrongTitles('A walk to the well', 'Genesis 24:11-16', [], dice(1)).length, 3);
});

test('every list makes a puzzle that the phone takes', () => {
  for (const [i, l] of gen.LISTS.entries()) {
    for (let from = 0; from + 4 <= l.words.length; from++) {
      const others = gen.LISTS.filter((o, k) => k !== i && !o.sorts.some(s => l.sorts.includes(s)) && !gen.givesAway(o.name, l.name)).slice(0, 12);
      const three = [];
      for (const o of others) {
        const words = o.words.filter(w => !gen.givesAway(w, [...l.words, ...three.flatMap(t => t.words)].join(' ')));
        if (three.length < 3 && words.length >= 4) three.push({ name: o.name, words: words.slice(0, 4) });
      }
      const body = { baskets: [{ name: l.name, words: l.words.slice(from, from + 4) }, ...three] };
      assert.equal(gen.wrongWith('baskets', body), null, JSON.stringify(body));
      assert.equal(phone.problem('baskets', body), null, JSON.stringify(body));
    }
  }
});

test('three baskets from the lists never share a word or a sort', () => {
  const used = [];
  let n = 0;
  for (; n < 1000; n++) {
    const three = gen.threeBaskets(used, dice(n));
    if (!three) break;
    const lists = three.map(b => gen.LISTS.find(l => l.name === b.name));
    for (const [i, a] of lists.entries()) {
      for (const b of lists.slice(i + 1)) assert.ok(!a.sorts.some(s => b.sorts.includes(s)), `${a.name} and ${b.name}`);
      assert.equal(three[i].words.length, 4);
      const others = three.filter((_, k) => k !== i).flatMap(b => b.words).join(' ');
      for (const w of three[i].words) assert.ok(lists[i].words.includes(w) && !gen.givesAway(w, others), `${w} in ${a.name}`);
    }
    assert.deepEqual(three.map(b => b.hard), three.map(b => b.hard).sort(), 'the easiest first');
    used.push(...three.map(b => b.name));
  }
  // they go round: no list comes back too often, and then it is over
  assert.ok(n >= 230, `${n} puzzles`);
  assert.equal(new Set(used).size, gen.LISTS.length, 'every list has its turn');
  for (const l of gen.LISTS) assert.ok(used.filter(u => u === l.name).length <= gen.MOST_OF_A_LIST, l.name);
  assert.ok(new Set(used.slice(0, 180)).size > gen.LISTS.length * 0.9, 'and nearly all of them before any comes a third time');
});

test('what has had the longest rest comes first, and a list never runs dry', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  const name = x => x;
  assert.deepEqual(gen.rested(list, name, [], 2), list);
  assert.deepEqual(gen.rested(list, name, ['a', 'b'], 2), ['c', 'd', 'e']);
  assert.deepEqual(gen.rested(list, name, ['a', 'b', 'c', 'd'], 3), ['e', 'a', 'b']);
  assert.deepEqual(gen.rested(list, name, ['a', 'b', 'c', 'd', 'e', 'a'], 2), ['b', 'c'], 'the last time counts');
  assert.deepEqual(gen.rested(list, name, ['a', 'b', 'c', 'd', 'e'], 0), []);
  // a word of the day does not come back for most of a year
  const words = [];
  const random = dice(5);
  for (let day = 0; day < 1200; day++) {
    const [w] = gen.sample(gen.rested(gen.WORDS, name, words, 60), 1, random);
    const ago = words.length - words.lastIndexOf(w);
    assert.ok(!words.includes(w) || ago > gen.WORDS.length - 61, `${w} after ${ago} days`);
    words.push(w);
  }
});

test('the days that are kept filled', () => {
  assert.deepEqual([...gen.AHEAD], [2, 3, 4]);
  assert.deepEqual(gen.daysToFill('2027-01-05', []), ['2027-01-07', '2027-01-08', '2027-01-09']);
  assert.deepEqual(gen.daysToFill('2027-01-05', ['2027-01-07', '2027-01-08']), ['2027-01-09']);
  assert.deepEqual(gen.daysToFill('2027-01-05', ['2027-01-07', '2027-01-08', '2027-01-09']), []);
  assert.deepEqual(gen.daysToFill('2026-12-29', []), ['2026-12-31', '2027-01-01', '2027-01-02'], 'over the end of a year');
  assert.deepEqual(gen.daysToFill('2028-02-26', []), ['2028-02-28', '2028-02-29', '2028-03-01'], 'over a leap day');
  // two failed nights in a row (the 2nd and the 3rd), and still no day is without
  const filled = new Set();
  for (const night of ['2027-01-01', '2027-01-04', '2027-01-05', '2027-01-06']) gen.daysToFill(night, [...filled]).forEach(d => filled.add(d));
  assert.deepEqual([...filled], Array.from({ length: 8 }, (_, i) => gen.dayAfter('2027-01-03', i)));
  // every kind, every night
  for (const kind of gen.KINDS) assert.ok(gen.NIGHTLY[kind] > 0, kind);
  assert.ok(gen.NIGHTLY.fact >= 30 && gen.NIGHTLY.clue >= 40);
});

// ---------------------------------------------------------------------------------------------------------------------
// what it costs

test('the sums are right, and the questions stay short', () => {
  assert.equal(gen.MODEL, 'gpt-6-luna');
  assert.deepEqual(gen.PRICES['gpt-6-luna'], { read: 0.1, written: 0.5 });
  const usd = (read, written, half = false, model = 'gpt-6-luna') => Number(gen.usdOf(model, { read, written }, half).toFixed(12));
  assert.equal(usd(1_000_000, 0), 0.1);
  assert.equal(usd(0, 1_000_000), 0.5);
  assert.equal(usd(300, 40), 0.00005);
  assert.equal(usd(300, 40, true), 0.000025, 'half price');
  assert.equal(usd(0, 0), 0);
  assert.ok(usd(300, 40, false, 'a-model-nobody-knows') >= 10 * usd(300, 40), 'what is not known is taken to be dear');
  // Every letter of these is paid for each night. Four letters are about one token.
  const most = { word: 400, clue: 740, who: 500, fact: 1350, emoji: 360, baskets: 520, potluck: 670, road: 710 };
  assert.deepEqual(Object.keys(gen.ASK).sort(), Object.keys(most).sort());
  for (const [kind, letters] of Object.entries(most)) assert.ok(gen.ASK[kind].length <= letters, `${kind}: ${gen.ASK[kind].length} letters, ${letters} at most`);
  assert.ok(gen.CHECK.length <= 600 && gen.FAIR.length <= 530 && gen.MANNERS.length <= 510 && gen.GUESS.length <= 210 && gen.SORT.length <= 250);
  // it says how it is to answer, every time
  for (const text of [...Object.values(gen.ASK), gen.CHECK, gen.FAIR, gen.MANNERS, gen.GUESS, gen.SORT]) assert.match(text, /nothing else/);
  // (without this no line with a blank gets past the real model)
  assert.match(gen.MANNERS, /blank, written ____/);
});

test('answers are read line by line, whatever the model says round them', () => {
  assert.deepEqual(gen.rowsIn('1|olive|Its leaf came back|1\n\n2| dove |It came home|2'), [['1', 'olive', 'Its leaf came back', '1'], ['2', 'dove', 'It came home', '2']]);
  assert.deepEqual(gen.rowsIn('Sure! Here they are:\n| 1 | olive | Its leaf | 1 |\n- 2|dove|Home|2\nI hope this helps.'), [['1', 'olive', 'Its leaf', '1'], ['2', 'dove', 'Home', '2']]);
  assert.deepEqual(gen.rowsIn(''), []);
  assert.deepEqual(gen.rowsIn('{"clues": []}'), []);
  assert.deepEqual([gen.numberIn('2.'), gen.numberIn('Passage 12'), gen.numberIn(3)], [2, 12, 3]);
  assert.ok(Number.isNaN(gen.numberIn('two')) && Number.isNaN(gen.numberIn(undefined)));
  const read = text => Object.fromEntries(gen.lettersIn(text));
  assert.deepEqual(read('1y 2nu 3yy'), { 1: 'y', 2: 'nu', 3: 'yy' });
  assert.deepEqual(read('1: yes, no\n2. No\n3) unclear'), { 1: 'yn', 2: 'n', 3: 'u' });
  assert.deepEqual(read('1 y y\n2 n y\n'), { 1: 'yy', 2: 'ny' });
  assert.deepEqual(read('1b 2? 3c) that one'), { 1: 'b', 2: '?', 3: 'ct' });
  assert.deepEqual(read('I cannot do that.'), {});
  assert.deepEqual(gen.packed([3, 3, 3, 9, 1], n => n, 6), [[3, 3], [3], [9], [1]]);
});

// ---------------------------------------------------------------------------------------------------------------------
// whole nights

const bible = makeBible(gen, KJV, BANK);
const play = makeCaller(gen, db => (admin = db));
/** Two hundred and more made-up clues, all different. */
const CLUES = [...new Set(gen.LISTS.flatMap(l => l.words.map(w => w.toUpperCase())))].filter(a => /^[A-Z]{3,9}$/.test(a)).map((answer, i) => ({ answer, clue: `Look under ${String.fromCharCode(97 + (i % 26), 97 + Math.floor(i / 26))} in a made-up book`, ref: 'Genesis 1:1' }));
const FILES = { 'game-clues.json': JSON.stringify({ clues: CLUES, said: {} }) };
const database = (more = {}) => makeDatabase({ bible, files: FILES, ...more });
/**
 * One call. `how`: another answer for a kind of question: a text, a Response, or an Error, or what a function makes of the question
 * and the good answer to it.
 */
const night = (db, { how = {}, model = pretendModel(gen, { seed: 3 }), ...more } = {}) =>
  play(db, {
    model: q => {
      const good = model(q);
      const other = q.kind in how ? how[q.kind] : how.any;
      return other === undefined ? good : typeof other === 'function' ? other(q, good) : other;
    },
    ...more,
  });
const of = (db, kind) => db.tables.game_content.filter(r => r.kind === kind && !r.key.startsWith('old'));
/** Everything a night has saved has to be something the phone will show. */
function allGood(db) {
  for (const r of db.tables.game_content.filter(x => !x.key.startsWith('old'))) {
    assert.equal(gen.wrongWith(r.kind, r.body), null, `${r.kind}: ${JSON.stringify(r.body)}`);
    assert.equal(phone.problem(r.kind, r.body), null, `the phone, ${r.kind}: ${JSON.stringify(r.body)}`);
    assert.ok(!JSON.stringify(r.body).includes('SECOND COPY'));
  }
}
/** Nothing is left in a purse that somebody works out of, and no more has gone out than may. */
function purseIs(db, name) {
  const p = db.purses.get(name);
  assert.ok(!p.busy, 'the purse is left open');
  assert.ok((p.highest ?? 0) <= p.most + 1e-12, `${p.highest} of ${p.most}`);
  return p;
}
const why = out => out.dropped.map(d => `${d.kind}: ${d.why}`);
const only = (...kinds) => ({ body: { only: kinds } });

test('the first night fills three days and adds to every kind', async () => {
  const db = database();
  const out = await night(db);
  assert.deepEqual(out.errors, []);
  assert.equal(out.ok, true);
  for (const kind of ['word', 'cross', 'who']) assert.deepEqual(of(db, kind).filter(r => r.day).map(r => [r.day, r.live_on]), ['2027-01-07', '2027-01-08', '2027-01-09'].map(d => [d, d]), kind);
  for (const kind of gen.KINDS) assert.ok(out.added[kind] >= gen.NIGHTLY[kind], `${kind}: ${out.added[kind]} of ${gen.NIGHTLY[kind]}`);
  assert.deepEqual(out.more, []);
  for (const r of db.tables.game_content.filter(x => !x.day)) assert.equal(r.live_on, '2027-01-07', 'two days to read it first');
  unique(of(db, 'word').map(r => r.body.word), 'a word');
  unique(of(db, 'who').map(r => r.body.name), 'a person');
  unique(of(db, 'fact').map(r => r.body.say), 'a card');
  assert.ok(of(db, 'word').every(r => r.model === 'gpt-6-luna' && r.body.hint === 'You may need two guesses for it.'));
  assert.ok(db.asked.find(q => q.kind === 'word').system.includes('Take the 5 most worth guessing'), 'two to spare');
  assert.ok(of(db, 'cross').every(r => r.model === 'code'));
  allGood(db);
  // and it is all written down
  const [log] = db.tables.game_runs;
  assert.deepEqual([log.day, log.purse, log.added, log.errors], ['2027-01-05', '2027-01-05', out.added, []]);
  assert.ok(Math.abs(purseIs(db, '2027-01-05').spent - log.cost_usd) < 1e-9, 'the purse and the log agree');
  assert.equal(log.calls, db.asked.length);
  assert.ok(log.walked.fact > 0 && log.walked.clue > 0);
  // no question is long enough to be kept by OpenAI, which would cost a quarter more; and all of it is at half price
  for (const q of db.asked) assert.ok(q.usage.prompt_tokens < 1024 && q.sent.service_tier === 'flex', `${q.kind}: ${q.usage.prompt_tokens} tokens`);
});

test('two weeks on end: as many good ones as promised, every night, and for less than half a cent', async () => {
  const db = database();
  const model = pretendModel(gen, { seed: 21, slips: 1 });
  let cents = 0;
  const nights = 14;
  for (let i = 0; i < nights; i++) {
    const day = gen.dayAfter('2027-01-03', i);
    // (the scheduler calls five times, and mostly only the first finds anything to do)
    for (const [k, at] of ['04:00:00', '04:12:00', '04:24:00', '04:36:00', '04:48:00'].entries()) {
      await night(db, { day, at, model, seed: i * 10 + k, flex: () => hash(`${i} ${k} ${db.asked.length}`) % 50 > 0 });
      for (const q of db.asked) if (q.usage) assert.ok(q.usage.prompt_tokens < 1024, `${q.kind}: ${q.usage.prompt_tokens} tokens`);
    }
    cents += purseIs(db, day).spent * 100;
    const tonight = kind => of(db, kind).filter(r => r.made_at.startsWith(day)).length;
    // (made-up verses have only so much to tell)
    if (KJV) for (const kind of ['fact', 'clue']) assert.ok(tonight(kind) >= gen.NIGHTLY[kind] * 0.9, `${day}: ${tonight(kind)} of ${kind}`);
    for (const kind of ['word', 'who', 'cross']) assert.ok(of(db, kind).some(r => r.day === gen.dayAfter(day, 4)), `${kind} for ${gen.dayAfter(day, 4)}`);
  }
  allGood(db);
  for (const kind of ['word', 'who', 'cross']) unique(of(db, kind).filter(r => r.day).map(r => r.day), kind);
  unique(of(db, 'word').map(r => r.body.word), 'a word');
  unique(of(db, 'who').filter(r => r.day).map(r => r.body.name), 'a person');
  unique(of(db, 'road').map(r => r.body.title), 'a road');
  unique(of(db, 'emoji').map(r => r.body.title), 'an Emoji Story');
  // what rests is not used: a crossword shares no answer with the one of the day before
  const answers = of(db, 'cross').sort((a, b) => (a.day < b.day ? -1 : 1)).map(r => r.key.split(' '));
  for (let i = 1; i < answers.length; i++) assert.equal(answers[i].filter(a => answers[i - 1].includes(a)).length, 0, `crosswords ${i - 1} and ${i}`);
  // a woman at least every third day
  const women = of(db, 'who').filter(r => r.day).sort((a, b) => (a.day < b.day ? -1 : 1)).map(r => gen.PEOPLE.find(p => p.name === r.body.name).woman);
  // (now and then the puzzle about her is not good enough, and that day is filled a night later)
  assert.ok(women.filter((_, i) => i > 1 && !women[i] && !women[i - 1] && !women[i - 2]).length <= 1, women.map(w => (w ? 'w' : 'm')).join(''));
  // true and false, near half and half, in all and at each level
  for (const level of [undefined, 1, 3]) {
    const list = of(db, 'fact').filter(r => r.body.level === level);
    const yes = list.filter(r => r.body.yes).length;
    assert.ok(Math.abs(2 * yes - list.length) <= 8 + 0.2 * list.length, `level ${level ?? 2}: ${yes} of ${list.length} are true`);
  }
  assert.ok(cents / nights < 0.45, `${cents / nights} cents a night`);
  if (process.env.YEAR) console.log(`${nights} nights from nothing: ${(cents / nights).toFixed(3)} cents each`);
});

test('nothing comes back in new words, and hardly anything wrong gets through', async () => {
  const db = database();
  const model = pretendModel(gen, { seed: 8, slips: 1 });
  for (let i = 0; i < 24; i++) await night(db, { day: gen.dayAfter('2027-01-03', i), model, seed: 100 + i, ...only('fact', 'clue') });
  const facts = of(db, 'fact');
  assert.ok(facts.length >= (KJV ? 600 : 250), `${facts.length} cards`);
  const ids = facts.map(r => truth.get(r.body.say).id);
  const again = ids.length - new Set(ids).size;
  assert.ok(again <= facts.length * 0.02, `${again} of ${facts.length} cards say what another one says`);
  const wrong = facts.filter(r => truth.get(r.body.say).odd === r.body.yes).length;
  assert.ok(wrong <= facts.length * 0.01, `${wrong} of ${facts.length} cards are wrong`);
  const clues = of(db, 'clue').map(r => truth.get(`${r.body.answer.toLowerCase()} ${r.body.clue}`).id);
  assert.ok(clues.length - new Set(clues).size <= clues.length * 0.02);
  // no verse has more than two cards
  const verses = {};
  for (const r of facts) verses[r.body.ref] = (verses[r.body.ref] ?? 0) + 1;
  assert.deepEqual(Object.entries(verses).filter(([, n]) => n > gen.CARDS_TO_A_VERSE), []);
  // one that has its two is not shown to the writer again
  const first = gen.ROADS.fact[0].ref;
  const at = gen.refOf(first);
  const two = database({ rows: [0, 1].map(i => ({ kind: 'fact', live_on: '2026-12-20', key: `old ${i}`, body: { say: `An old card, number ${i}.`, yes: true, ref: gen.shown({ ...at, to: at.from }) }, marks: gen.placeMarks(gen.shown({ ...at, to: at.from })) })) });
  await night(two, only('fact'));
  const shown = two.asked.filter(q => q.kind === 'fact').flatMap(q => q.items).find(i => i.ref === first);
  assert.ok(shown && !shown.verses.some(({ v }) => v === at.from) && shown.verses.some(({ v }) => v === at.from + 1), first);
  // and the model is shown what there is: in the second lap of the road, every passage comes with what has been told
  const far = database({ rows: gen.ROADS.fact.slice(0, 30).map((s, i) => ({ kind: 'fact', live_on: '2026-12-20', key: `old ${i}`, body: { say: `An old card about number ${i}.`, yes: true, ref: s.ref }, marks: gen.placeMarks(s.ref) })) });
  await night(far, only('fact'));
  assert.ok(far.asked.filter(q => q.kind === 'fact').every(q => q.items.every(i => i.told.length)), 'every passage had one');
});

test('a place that has had its fill is passed over, and when every place has, nothing is asked', async () => {
  const full = road => road.flatMap((s, i) => {
    const at = gen.refOf(s.ref);
    const verses = Array.from({ length: at.to - at.from + 1 }, (_, v) => gen.shown({ ...at, from: at.from + v, to: at.from + v }));
    return [...verses, ...verses].map((ref, k) => ({ kind: 'fact', live_on: '2026-12-20', key: `old ${i} ${k}`, body: { say: `Old ${i} ${k}.`, yes: k % 2 === 0, ref }, marks: gen.placeMarks(ref) }));
  });
  const done = gen.ROADS.fact.slice(0, 12);
  const old = full(done);
  let db = database({ rows: old });
  let out = await night(db, only('fact'));
  // The writer is asked for as many as if nothing were full (six of ten are good), and about none of the twelve.
  const shown = db.asked.filter(q => q.kind === 'fact').flatMap(q => q.items.map(i => i.ref));
  assert.ok(out.asked.fact >= gen.NIGHTLY.fact / 0.6, `${out.asked.fact} lines`);
  assert.deepEqual(shown.filter(ref => done.some(s => s.ref === ref)), []);
  assert.ok(db.tables.game_runs[0].walked.fact > 12);
  // That gives a full night. (Made-up verses have only so much to tell, and a card or two may be a repeat: then the next call of
  // that night has to bring the rest, without going back.)
  const cards = () => of(db, 'fact').length;
  assert.ok(cards() >= gen.NIGHTLY.fact * (KJV ? 1 : 0.75), JSON.stringify(out.added));
  for (const [i, at] of ['04:12:00', '04:24:00', '04:36:00', '04:48:00'].entries()) if (cards() < gen.NIGHTLY.fact) await night(db, { ...only('fact'), at, seed: 2 + i });
  assert.ok(cards() >= gen.NIGHTLY.fact, `${cards()} cards in all`);
  assert.deepEqual(of(db, 'fact').map(r => r.body.ref).filter(ref => old.some(o => o.body.ref === ref)), [], 'no third card about a verse');
  db = database({ rows: full(gen.ROADS.fact) });
  out = await night(db, only('fact'));
  assert.deepEqual([out.added, db.asked.length], [{}, 0]);
  assert.match(why(out).join(), /every place has had its fill/);
});

test('the writer goes on where it was, and a clue that an answer has is not written again', async () => {
  const db = database();
  await night(db, only('clue'));
  const { walked } = db.tables.game_runs[0];
  const first = new Set(of(db, 'clue').map(r => r.body.ref));
  await night(db, { ...only('clue'), day: '2027-01-06', seed: 2 });
  assert.ok(db.tables.game_runs[1].walked.clue > walked.clue);
  assert.ok(of(db, 'clue').filter(r => r.made_at.startsWith('2027-01-06')).every(r => !first.has(r.body.ref)), 'other verses');
  // answers that have a clue are shown with it, and only when there is nothing newer
  const shown = db.asked.filter(q => q.kind === 'clue').flatMap(q => q.items.filter(i => i.had.length));
  for (const i of shown) assert.ok(i.words.length <= 3);
  for (const [answer, n] of Object.entries(of(db, 'clue').reduce((all, r) => ({ ...all, [r.body.answer]: (all[r.body.answer] ?? 0) + 1 }), {}))) assert.ok(n <= gen.MOST_OF_AN_ANSWER, answer);
});

test('a day that is filled is never touched, and a gap is filled', async () => {
  const db = database({ rows: [
    { kind: 'word', day: '2027-01-07', live_on: '2027-01-07', body: { mine: 1 } },
    { kind: 'word', day: '2027-01-09', live_on: '2027-01-09', body: { mine: 2 }, live: false },
    { kind: 'who', day: '2027-01-08', live_on: '2027-01-08', body: { mine: 3 } },
  ] });
  const out = await night(db);
  assert.equal(out.added.word, 1);
  const all = kind => db.tables.game_content.filter(r => r.kind === kind && r.day);
  assert.deepEqual(all('word').map(r => r.day).sort(), ['2027-01-07', '2027-01-08', '2027-01-09']);
  assert.deepEqual(all('word').filter(r => r.body.mine).map(r => r.body.mine), [1, 2], 'a word that was switched off is not written again either');
  assert.deepEqual(all('who').find(r => r.day === '2027-01-08').body, { mine: 3 });
  assert.equal(all('who').length, 3);
});

test('the scheduler is answered at once, and the work is done behind the answer', async () => {
  const jobs = [];
  globalThis.EdgeRuntime = { waitUntil: job => void jobs.push(job) };
  try {
    const db = database();
    const env = { OPENAI_API_KEY: '' };
    assert.deepEqual(await night(db, { env }), { status: 202, ok: true, started: true });
    assert.equal(jobs.length, 1);
    await jobs[0];
    assert.equal(of(db, 'word').length, 3);
    assert.equal(db.tables.game_runs.length, 1);
    assert.equal(db.purses.get('2027-01-05').busy, false);
    // a trial run is waited for, and nobody without the key gets that far
    assert.ok((await night(database(), { env, body: { dry: true } })).would_add.length);
    assert.equal((await night(database(), { env, key: 'another' })).status, 401);
    assert.equal(jobs.length, 1);
    // and what goes wrong behind the answer breaks nothing
    const error = console.error;
    const said = [];
    console.error = (...x) => void said.push(x.join(' '));
    try {
      const broken = database();
      broken.rpc = () => { throw new Error('no database'); };
      assert.equal((await night(broken, { env })).status, 202);
      await jobs[1];
    } finally {
      console.error = error;
    }
    assert.match(said.join(), /generate-games .*no database/);
  } finally {
    delete globalThis.EdgeRuntime;
  }
});

test('two clues that differ only in the little words are one clue, as on the phone', async () => {
  const same = ['I was in the field', 'I was by the field', 'My part of the story is short', 'People talked about me for years', 'I did not expect any of this'];
  const db = database();
  await night(db, { ...only('who'), how: { who: q => q.items.map(i => same.map(c => `${i.n}|${c}`).join('\n')).join('\n') } });
  for (const r of of(db, 'who')) assert.equal(phone.problem('who', r.body), null, JSON.stringify(r.body));
  allGood(db);
});

test('a second call of the night finds nothing to do and costs nothing, and after a bad first one it does the rest', async () => {
  const db = database();
  await night(db);
  const rows = db.tables.game_content.length;
  let out = await night(db, { seed: 2, at: '04:12:00' });
  assert.equal(db.asked.length, 0, db.asked.map(a => a.kind).join(', '));
  assert.deepEqual([out.ok, out.added, out.cost_usd, db.tables.game_content.length, db.tables.game_runs.length], [true, {}, 0, rows, 1]);
  const bad = database();
  out = await night(bad, { how: { fact: () => new DOMException('The operation timed out', 'TimeoutError'), who: '' } });
  assert.ok(out.more.includes('fact') && out.more.includes('who') && !out.more.includes('clue'), out.more.join());
  out = await night(bad, { seed: 2, at: '04:12:00' });
  // (nobody knows whether the questions without an answer were paid for, so there is a little less to spend now)
  assert.ok(out.added.fact >= 20 && !out.added.clue, JSON.stringify(out.added));
  assert.deepEqual(out.more.filter(k => k !== 'fact'), []);
  assert.equal(of(bad, 'who').filter(r => r.day).length, 3);
});

test('asking again and again where nothing comes of it has an end', async () => {
  const db = database();
  let asked = 0;
  for (let k = 0; k < 5; k++) {
    const out = await night(db, { ...only('fact'), seed: k, at: `04:${k}0:00`, how: { check: q => q.items.map(i => `${i.n}uu`).join(' ') } });
    asked += out.asked.fact ?? 0;
  }
  assert.ok(asked <= 3 * gen.NIGHTLY.fact, `${asked} lines were asked for in one night`);
  // and after many such nights hardly any are
  for (let i = 1; i < 12; i++) await night(db, { ...only('fact'), day: gen.dayAfter('2027-01-05', i), how: { check: q => q.items.map(i2 => `${i2.n}uu`).join(' ') } });
  const last = db.tables.game_runs.at(-1).asked.fact;
  assert.ok(last <= 30, `${last} lines at the end`);
});

test('with no answer at all from the model, the word and the crossword still arrive', async () => {
  for (const [name, any] of Object.entries({
    'no connection': () => new TypeError('fetch failed'),
    'a server error': () => new Response('upstream', { status: 503 }),
    'no credit': () => new Response('{"error":{"message":"You exceeded your current quota","code":"insufficient_quota"}}', { status: 429 }),
    'an empty answer': () => '',
    garbage: () => '<html>{{{ not what was asked',
    'an answer that breaks off': (_q, good) => ({ broken: good.slice(0, 9) }),
    'a refusal': () => 'I am sorry, but I cannot help with that.',
    JSON: () => '{"clues": [{"n": 1, "answer": "olive"}]}',
    'bars and nothing else': () => '|||||\n|||||\n1|||||||',
    'numbers for words': (_q, good) => good.replace(/[a-z]+/gi, '7'),
    'the wrong numbers': (q, good) => (q.kind === 'potluck' ? '' : good.replace(/^\d+/gm, '99')),
  })) {
    const db = database();
    const out = await night(db, { how: { any } });
    assert.equal(out.status, 200, name);
    assert.deepEqual(out.added, { word: 3, cross: 3 }, `${name}: ${JSON.stringify(out.added)}`);
    for (const r of of(db, 'word')) {
      assert.equal(r.model, 'code', `${name}: ${r.body.hint}`);
      assert.equal(r.body.hint, gen.plainHint(r.body.word, r.body.ref));
    }
    allGood(db);
    assert.ok(out.errors.length + out.dropped.length >= 8, `${name}: ${JSON.stringify([out.errors, out.dropped])}`);
    assert.equal(db.tables.game_runs.length, 1, 'and it is written down');
    purseIs(db, '2027-01-05');
  }
  // no key at all is the same thing
  const db = database();
  const out = await night(db, { env: { OPENAI_API_KEY: '' } });
  assert.deepEqual(out.added, { word: 3, cross: 3 });
  assert.match(out.errors.join(' '), /OPENAI_API_KEY is not set/);
  assert.equal(db.purses.get('2027-01-05').spent, 0);
});

test('bad answers are dropped one by one, and the good ones beside them are kept', async () => {
  // hints that give the word away: the plain one is used
  let db = database();
  let out = await night(db, { ...only('word'), how: { word: q => q.items.slice(0, 3).map(i => `${i.n}|It is ${i.word}.|Look in the Psalms and the book of Ruth and kill it.`).join('\n') } });
  assert.ok(of(db, 'word').every(r => r.model === 'code'));
  assert.match(why(out)[0], /no hint was good enough/);
  // the second hint is taken when only the first is bad
  db = database();
  await night(db, { ...only('word'), how: { word: q => q.items.slice(0, 3).map(i => `${i.n}|It is ${i.word}.|Say it aloud and it will come to you.`).join('\n') } });
  assert.ok(of(db, 'word').every(r => r.body.hint === 'Say it aloud and it will come to you.'));
  // a hint that is not true of the verse: the second reading says so, and it goes out to nobody
  db = database();
  out = await night(db, { ...only('word'), how: { word: q => q.items.slice(0, 3).map(i => `${i.n}|Goliath kept this one at home.|Goliath kept this one at home.`).join('\n'), check: q => q.items.map(i => `${i.n}n`).join(' ') } });
  assert.ok(why(out).includes('word: the second reading (n)'), why(out).join());
  assert.equal(of(db, 'word').length, 3, 'and there is a word all the same');
  assert.ok(of(db, 'word').every(r => r.model === 'code' && !r.body.hint.includes('Goliath')));
  // two more are asked for than are needed, so that one or two of those do not cost a day its hint
  db = database();
  await night(db, { ...only('word'), how: { check: q => q.items.map((i, k) => `${i.n}${k % 3 === 1 ? 'n' : 'y'}`).join(' ') } });
  assert.deepEqual(of(db, 'word').map(r => r.model), ['gpt-6-luna', 'gpt-6-luna', 'gpt-6-luna']);
  // clues: an answer from another verse, one that is given away, no such line, one that the second reading does not believe
  db = database();
  out = await night(db, { ...only('clue'), how: {
    clue: (_q, good) => good.split('\n').map((l, i) => { const [n, a, c, g] = l.split('|'); return [i === 2 ? 44 : n, i === 0 ? 'elephant' : a, i === 1 ? `It rhymes with ${a}` : c, g].join('|'); }).join('\n'),
    check: (_q, good) => good.replace('5y', '5u'),
  } });
  for (const w of ['not one of the words', 'gives itself away', 'no such verse', 'the second reading (u)']) assert.ok(why(out).includes(`clue: ${w}`), `${w}: ${why(out)}`);
  assert.ok(out.added.clue >= 30, `${out.added.clue} clues`);
  allGood(db);
  // an answer that breaks off loses its last line, and no more
  db = database();
  out = await night(db, { ...only('clue'), how: { clue: (_q, good) => ({ broken: good.slice(0, good.lastIndexOf('|') - 9) }) } });
  assert.ok(out.added.clue >= 40, `${out.added.clue} clues`);
});

test('small quirks of a cheap model do not lose a good answer', async () => {
  for (const [name, any] of Object.entries({
    'words round it': (_q, good) => `Sure! Here you go:\n\n${good}\n\nI hope this helps {or not}.`,
    'a table': (_q, good) => good.split('\n').map(l => (l.includes('|') ? `| ${l.split('|').join(' | ')} |` : l)).join('\n'),
    'a full stop after each number': (_q, good) => good.replace(/^(\d+)\|/gm, '$1. |'),
    'letters in lines of their own': (q, good) => (['check', 'manners', 'guess'].includes(q.kind) ? good.replace(/ (?=\d)/g, '\n').replace(/^(\d+)/gm, '$1: ') : good),
    'whole words for letters': (q, good) => (['check', 'manners'].includes(q.kind) ? good.replace(/y/g, 'yes ').replace(/n/g, 'no ') : good),
    'true and false written out': (q, good) => (q.kind === 'fact' ? good.replace(/\|T\|/g, '|True|').replace(/\|F\|/g, '|false|') : good),
    'verses as a range': (q, good) => (q.kind === 'fact' ? good.replace(/^(\d+\|)(\d+)/gm, '$1$2-199') : good),
  })) {
    const db = database();
    const out = await night(db, { how: { any } });
    assert.deepEqual(out.more, [], `${name}: ${out.more}, ${why(out).slice(0, 4)}, ${out.errors}`);
    assert.ok(of(db, 'word').every(r => r.model !== 'code'), name);
    allGood(db);
  }
});

test('a person is only written about with five clues that are good and true', async () => {
  const mine = q => q.items.flatMap(i => ['I was there when it happened', 'I can still remember the weather', 'People talked about me for years', 'I did not expect any of this', 'My part of the story is short', 'Look me up, and you will see that I am right'].map(c => `${i.n}|${c}`)).join('\n');
  let db = database();
  let out = await night(db, { ...only('who'), how: { who: q => mine(q).split('\n').filter((_, i) => i % 6 !== 5).join('\n'), check: (_q, good) => good.replace(/(^| )(3|8|13|18)y/g, '$1$2n') } });
  assert.deepEqual(out.added, {});
  assert.ok(why(out).includes('who: too few true clues'));
  // the name in one of six clues: that one is left out, and five are enough
  db = database();
  out = await night(db, { ...only('who'), how: { who: q => q.items.map(i => mine({ items: [i] }).replace('I can still remember the weather', `My name is ${i.about.split(/[,(]/)[0].trim()}`)).join('\n') } });
  assert.ok(out.added.who >= 3);
  for (const r of of(db, 'who')) {
    assert.ok(!r.body.clues.some(c => c.startsWith('My name is')));
    const person = gen.PEOPLE.find(p => p.name === r.body.name);
    assert.ok(person.refs.includes(r.body.ref) && r.body.about === gen.aboutThem(person) && r.body.level === person.level);
  }
  // when all six are good, it is not the easiest one that is left over
  db = database();
  await night(db, { ...only('who'), how: { who: mine } });
  assert.ok(of(db, 'who').every(r => r.body.clues.length === 5 && r.body.clues[0] === 'I was there when it happened.' && r.body.clues[4] === 'Look me up, and you will see that I am right.'));
  // the model is shown the words of the passage, and who it is
  assert.ok(db.asked.filter(q => q.kind === 'who').every(q => q.items.every(i => i.text.length > 200 && gen.PEOPLE.some(p => i.about.startsWith(p.name) && i.about.includes(p.was)))));
  allGood(db);
});

test('a card that the Bible does not bear out is dropped, and so is a tall tale that could be true', async () => {
  let db = database();
  let out = await night(db, only('fact'));
  assert.ok(out.added.fact >= 30);
  const checks = db.asked.filter(q => q.kind === 'check');
  assert.ok(checks.every(q => !/true|false|tall tale|\|T\||\|F\|/i.test(q.user)), 'the second reading is not told which lines are meant to be true');
  assert.ok(checks.every(q => q.items.every(i => gen.refOf(i.about) && i.words.length > 200 && i.parts.length === 2)), 'it has the place, the words, the card and the why');
  // it cannot tell, says the opposite, or says nothing
  for (const letters of ['u', 'x', 'y', '']) {
    db = database();
    out = await night(db, { ...only('fact'), how: { check: (_q, good) => good.replace(/(\d)ny/g, letters ? `$1${letters}y` : '$1') } });
    assert.ok(of(db, 'fact').length && of(db, 'fact').every(r => r.body.yes), `a tall tale that is "${letters}"`);
  }
  // and a tall tale is read once more by somebody who thinks: it stays only when it is plainly untrue
  for (const letter of ['y', 'u', '']) {
    db = database();
    out = await night(db, { ...only('fact'), how: { fair: (_q, good) => good.replace(/(\d)[nyu]/g, letter ? `$1${letter}` : '') } });
    assert.ok(of(db, 'fact').length && of(db, 'fact').every(r => r.body.yes), `a tall tale that a fair teacher calls "${letter}"`);
    assert.ok(why(out).some(w => w.startsWith(letter ? `fact: not plainly untrue (${letter})` : 'fact: nobody said that it is a fair tall tale')), why(out).join());
  }
  const last = db.asked.filter(q => q.kind === 'fair');
  assert.ok(last.length && last.every(q => q.sent.reasoning_effort === 'low' && q.items.every(i => i.parts.length === 1)), 'it thinks first, and sees the card without the why');
  assert.ok(db.asked.filter(q => q.kind !== 'fair').every(q => q.sent.reasoning_effort === 'none'), 'nobody else does');
  // only the one line goes that it does not find fair, and the others keep their places
  db = database();
  const struck = [];
  out = await night(db, { ...only('fact'), how: { fair: q => q.items.map((i, k) => (k % 3 ? `${i.n}n` : (struck.push(i.text), `${i.n}y`))).join(' ') } });
  const tales = of(db, 'fact').filter(r => !r.body.yes).map(r => r.body.say);
  assert.ok(struck.length && tales.length && !tales.some(t => struck.includes(t)), 'the struck ones are gone');
  assert.ok(db.asked.filter(q => q.kind === 'fair').flatMap(q => q.items.map(i => i.text)).every(t => struck.includes(t) || tales.includes(t) || why(out).some(w => w.includes('enough tall tales'))), 'and nothing else');
  // a why that is wrong loses the card as well
  db = database();
  out = await night(db, { ...only('fact'), how: { check: (_q, good) => good.replace(/([yn])y/g, '$1n') } });
  assert.deepEqual(out.added, {});
  // "yes" is never the safe answer: the table does not lean far to one side, at any level
  const lean = Array.from({ length: 30 }, (_, i) => ({ kind: 'fact', live_on: '2026-12-20', key: `old ${i}`, body: { say: `Old line number ${i}.`, yes: true, ref: 'Ruth 1:1' } }));
  db = database({ rows: lean });
  out = await night(db, only('fact'));
  const mine = of(db, 'fact').filter(r => r.body.level === undefined);
  assert.ok(mine.filter(r => !r.body.yes).length > mine.filter(r => r.body.yes).length, 'more tall tales');
  assert.ok(why(out).some(w => w.includes('enough true ones of level 2')));
  assert.ok(db.asked.filter(q => q.kind === 'fact').every(q => q.items.reduce((n, i) => n + i.true, 0) <= q.items.reduce((n, i) => n + i.many, 0) / 2), 'and more of them are asked for');
  // a verse that was not in the passage
  db = database();
  out = await night(db, { ...only('fact'), how: { fact: (_q, good) => good.replace(/^(\d+\|)\d+/gm, '$1199') } });
  assert.deepEqual(out.added, {});
  assert.deepEqual([...new Set(why(out))], ['fact: no such verse']);
  // one that comes with the app
  db = database();
  await night(db, only('fact'));
  const own = of(db, 'fact')[0].body;
  const again = database({ files: { 'game-clues.json': JSON.stringify({ clues: CLUES, said: { fact: [{ say: own.say, ref: own.ref }] } }) } });
  out = await night(again, only('fact'));
  assert.ok(out.dropped.some(d => d.why === 'a repeat') && !of(again, 'fact').some(r => r.body.say === own.say));
  // and the level it was given goes with it, 1 or 3
  assert.ok([1, 3, undefined].every(l => of(db, 'fact').some(r => r.body.level === l)));
});

test('pictures that tell another story, and words that fit two baskets, are dropped', async () => {
  let db = database();
  let out = await night(db, { ...only('emoji'), how: { guess: q => q.items.map(i => `${i.n}${i.n === 1 ? '?' : 'a'}`).join(' ') } });
  assert.ok(why(out).some(w => /were taken for/.test(w)));
  db = database();
  await night(db, { ...only('emoji'), how: { emoji: (_q, good) => good.replace(/$/gm, '!') } });
  assert.ok(of(db, 'emoji').length && of(db, 'emoji').every(r => !r.body.line.includes('!')), 'no shouting');
  allGood(db);
  // pictures that older phones do not have are changed for ones that they have
  assert.equal(gen.older('\u{1FACF}\u{1FAA8}\u{1F426}\u{200D}\u{2B1B}'), '\u{1F434}\u{26F0}\u{1F426}');
  db = database();
  await night(db, { ...only('emoji'), how: { emoji: (_q, good) => good.replace(/^(\d+\|)[^|]*/gm, '$1\u{1FACF}\u{1F319}\u{1FA99}'), guess: q => q.items.map(i => `${i.n}${'abcd'[i.titles.findIndex(t => db.asked.some(a => a.kind === 'emoji' && a.items.some(x => x.title === t)))]}`).join(' ') } });
  assert.ok(of(db, 'emoji').some(r => r.body.emoji === '\u{1F434}\u{1F319}\u{1F4B0}'), JSON.stringify(of(db, 'emoji').map(r => r.body.emoji)));

  db = database();
  out = await night(db, { ...only('baskets'), how: { sort: (_q, good) => good.replace(/^(1: 1)([A-D])/m, (_all, head, l) => head + (l === 'A' ? 'B' : 'A')) } });
  assert.match(why(out).join(), /baskets: some words could go elsewhere/);
  assert.ok(out.added.baskets >= 2);
  db = database();
  out = await night(db, { ...only('baskets'), how: { baskets: (_q, good) => good.replace(/^(1\|[^|]*\|)[^|]*/m, '$1Rifle') } });
  assert.ok(why(out).includes('baskets: violence'));
  allGood(db);
});

test('Potluck cards that are not kind, or not new, stay off the table', async () => {
  const db = database({ rows: [{ kind: 'potcard', live_on: '2026-12-20', body: { card: 'a goat with a clever plan' }, marks: [...gen.marksOf('a goat with a clever plan')] }] });
  const out = await night(db, { ...only('potline', 'potcard'), how: {
    potluck: (_q, good) => `L|God laughed at ____.\nL|no blank here\nL|We had ____ and _______ for lunch\nC|The Pope\u2019s hat\nC|a dead fish\nC|My other camel.\nC|A soup for the tribe!\nC|Sandals for a camel\nC|a goat with a plan\nC|an unusual onion\nC|an unusual onion\n${good}`,
    manners: (q, good) => good.replace(new RegExp(`\\b${q.items.find(i => i.text === 'an unusual onion')?.n}y`), m => m.replace('y', 'x')),
  } });
  assert.ok(out.added.potline >= 4 && out.added.potcard >= 12, JSON.stringify(out.added));
  const cards = of(db, 'potcard').map(r => r.body.card);
  for (const no of ['The Pope\u2019s hat', 'a dead fish', 'a goat with a plan', 'an unusual onion']) assert.ok(!cards.includes(no), no);
  assert.ok(cards.includes('my other camel') && cards.includes('a soup for the tribe'), 'tidied, and kept');
  for (const w of ['not at the table', 'not one blank', 'a repeat', 'the second reading (x)', 'death', 'divisive', 'a capital']) assert.ok(why(out).some(x => x.includes(w)), `${w}: ${why(out)}`);
  allGood(db);
});

test('a road whose ending is not in the Bible is dropped, and the right way on is not always first', async () => {
  let first = 0;
  let steps = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const db = database();
    await night(db, { seed, ...only('road') });
    for (const road of of(db, 'road')) {
      assert.ok(gen.STORIES.some(s => s.road && s.title === road.body.title && s.ref === road.body.ref && s.level === road.body.level));
      first += road.body.steps.filter(s => s.options[0].say.startsWith('They go on')).length;
      steps += 3;
    }
    allGood(db);
  }
  assert.ok(first > steps * 0.25 && first < steps * 0.75, `the right way was first ${first} times of ${steps}`);
  // (one story, so that it is known which line is which)
  const one = { ...only('road'), model: pretendModel(gen, { seed: 3 }) };
  for (const [line, letter] of [[1, 'u'], [1, 'n'], [2, 'n'], [4, 'n'], [7, 'x'], [3, '']]) {
    const db = database();
    const out = await night(db, { ...one, how: { check: (_q, good) => good.replace(new RegExp(`\\b${line}y`), `${line}${letter}`) } });
    assert.deepEqual(out.added, {}, `line ${line} is "${letter}"`);
  }
  // a silly wrong turn is not in the Bible, and need not be
  const db = database();
  const out = await night(db, { ...one, how: { check: (_q, good) => good.replace('3y', '3u').replace('6y', '6n').replace('7y', '7u') } });
  assert.ok(out.added.road >= 1);
  // a story is told once: in the app or in the table
  const told = database({ files: { 'game-clues.json': JSON.stringify({ clues: CLUES, said: { road: gen.STORIES.filter(s => s.road).slice(1).flatMap(s => [s.title, s.ref]) } }) } });
  await night(told, only('road'));
  assert.ok(of(told, 'road').length <= 1);
  const all = database({ files: { 'game-clues.json': JSON.stringify({ clues: CLUES, said: { road: gen.STORIES.map(s => s.ref) } }) } });
  assert.match(why(await night(all, only('road'))).join(), /every story has been told/);
  assert.equal(all.asked.length, 0);
});

test('the crossword is made from clues that have had their two days, and not from ones that were switched off', async () => {
  const clue = (answer, more) => ({ kind: 'clue', key: answer, live_on: '2027-01-05', body: { answer, clue: `A clue for number ${answer.toLowerCase().split('').reverse().join('')}`, ref: 'Ruth 1:1' }, ...more });
  const answers = CLUES.slice(0, 200).map(c => c.answer);
  const due = answers.slice(0, 120);
  const db = database({ files: {}, rows: [...due.map(a => clue(a)), ...answers.slice(120, 160).map(a => clue(a, { live_on: '2027-01-06' })), ...answers.slice(160).map(a => clue(a, { live: false }))] });
  const out = await night(db, only('cross'));
  assert.equal(out.added.cross, 3, out.errors.join());
  assert.equal(db.asked.length, 0, 'no AI has a hand in it');
  for (const r of db.tables.game_content.filter(x => x.kind === 'cross')) for (const a of r.key.split(' ')) assert.ok(due.includes(a), a);
  // too few clues: nothing, and it says so
  const none = await night(database({ files: {}, rows: due.slice(0, 4).map(a => clue(a)) }), only('cross'));
  assert.deepEqual(none.added, {});
  assert.match(none.errors.join(), /no crossword could be made from 4 clues/);
});

test('a trial run saves nothing but what it cost, and shows a full night, of any kind that is asked for', async () => {
  const db = database();
  await night(db);
  const rows = db.tables.game_content.length;
  const spent = db.purses.get('2027-01-05').spent;
  const writes = db.log.filter(l => l.startsWith('write')).length;
  await night(db, { body: { dry: true, only: ['emoji'] }, seed: 2 });
  assert.ok(purseIs(db, '2027-01-05').spent > spent, 'it is paid for out of the purse of that day');
  // (a day has no money for two whole nights, so this is the day after)
  const out = await night(db, { day: '2027-01-06', body: { dry: true }, seed: 3, model: pretendModel(gen, { seed: 9 }) });
  assert.deepEqual([out.ok, out.dry, out.added], [true, true, undefined]);
  assert.deepEqual([...new Set(out.would_add.map(r => r.kind))].sort(), [...gen.KINDS].sort());
  assert.ok(out.would_add.filter(r => r.kind === 'word').every(r => r.day === '2027-01-10'));
  assert.equal(db.tables.game_content.length, rows);
  assert.equal(db.log.filter(l => l.startsWith('write')).length, writes, 'nothing is written anywhere, not even the log');
  assert.ok(purseIs(db, '2027-01-06').spent > 0);
  for (const kind of gen.KINDS) {
    const one = await night(database(), { body: { dry: true, only: [kind] }, seed: 4 });
    assert.deepEqual([...new Set(one.would_add.map(r => r.kind))], [kind], `${kind}: ${JSON.stringify(one.dropped)}`);
  }
  assert.deepEqual((await night(database(), { body: { dry: true, only: ['poem'] } })).would_add, []);
});

// ---------------------------------------------------------------------------------------------------------------------
// the money

test('only the scheduler gets in, and nobody else can make it spend', async () => {
  for (const key of ['', 'the-public-key', 'Service-key', 'service-key2']) {
    const db = database();
    const out = await night(db, { key });
    assert.equal(out.status, 401, key);
    assert.equal(db.asked.length, 0);
    assert.ok(!db.log.some(l => l.startsWith('write') || l.startsWith('call') || l === 'read game_content' || l === 'read KJV'), key);
  }
  assert.equal((await night(database(), { key: 'the-scheduler-key' })).status, 200, 'the key that the scheduler keeps');
  const shut = database({ broken: { notifications_config: true } });
  assert.equal((await night(shut, { key: 'the-scheduler-key' })).status, 401, 'no list of keys, no entry');
  admin = database();
  assert.equal((await gen.handle(new Request('https://x', { method: 'GET' }), () => 'x')).status, 405);
  assert.equal((await gen.handle(new Request('https://x', { method: 'POST' }), () => undefined)).status, 500);
});

test('a night has a ceiling that nothing gets past, however often it is called and however it ends', async () => {
  // answers as long as they may be, answers that never come, and a model that is never pleased
  for (const any of [(_q, good) => `${good}\n${'1|9|T|a very long answer that goes on and on|and on|2\n'.repeat(400)}`, () => new DOMException('The operation timed out', 'TimeoutError'), () => '']) {
    const db = database();
    for (let k = 0; k < 40; k++) await night(db, { seed: k, how: { any } });
    const p = purseIs(db, '2027-01-05');
    assert.equal(p.most, gen.NIGHT_USD);
    assert.ok(gen.NIGHT_USD <= 0.01, 'a cent a night at the very most');
  }
  // what was paid for and lost counts as spent
  const db = database();
  await night(db, { ...only('clue'), how: { any: () => new DOMException('The operation timed out', 'TimeoutError') } });
  assert.ok(db.purses.get('2027-01-05').spent > 0);
  // what OpenAI refused does not
  const refused = database();
  await night(refused, { ...only('clue'), how: { any: () => new Response('upstream', { status: 500 }) } });
  assert.ok(refused.purses.get('2027-01-05').spent < 1e-12);
  // an empty purse: what needs no AI still arrives
  const poor = database({ purses: [{ name: '2027-01-05', most: 0.0000001 }] });
  const out = await night(poor);
  assert.deepEqual([out.added, poor.asked.length, out.broke], [{ word: 3, cross: 3 }, 0, true]);
  assert.match(out.errors.join(), /the money is used up/);
  // the next night has a purse of its own
  assert.ok((await night(poor, { day: '2027-01-06' })).added.fact >= 25);
  // without the desk there is no money, and so no question
  const shut = database({ broken: { game_desk: true } });
  assert.deepEqual([(await night(shut)).status, shut.asked.length], [500, 0]);
});

test('two calls at once never work side by side', async () => {
  const db = database();
  const model = pretendModel(gen, { seed: 3 });
  let other = null;
  const out = await night(db, { how: { clue: async (_q, good) => {
    // in the middle of the first one somebody starts another by hand
    if (!other) {
      const before = db.asked;
      const saved = globalThis.fetch;
      other = gen.handle(new Request('https://x', { method: 'POST', headers: { Authorization: 'Bearer service-key' } }), k => ({ SUPABASE_URL: 'https://x', SUPABASE_SERVICE_ROLE_KEY: 'service-key', OPENAI_API_KEY: 'openai-key' })[k], dice(5), db.now).then(r => r.json());
      globalThis.fetch = saved;
      db.asked = before;
    }
    await other;
    return good;
  } }, model });
  assert.match((await other).waits, /another call is at work/);
  assert.deepEqual((await other).added, {});
  assert.ok(out.added.fact >= 30);
  purseIs(db, '2027-01-05');
});

test('half the price as long as there is such a thing, and never an empty night because of it', async () => {
  // no place at half price: nothing is paid, and the next call tries again. From the fourth on, the full price is paid.
  const db = database();
  for (let k = 0; k < 3; k++) {
    const out = await night(db, { seed: k, flex: () => false, ...only('clue') });
    assert.deepEqual(out.added, {});
    assert.match(out.errors.join(), /no place at half price just now/);
    assert.ok(db.purses.get('2027-01-05').spent < 1e-12);
  }
  let out = await night(db, { seed: 9, flex: () => false, ...only('clue') });
  assert.ok(out.added.clue >= 40, JSON.stringify(out.errors));
  assert.equal(out.half_price, false);
  const full = out.cost_usd;
  const cheap = (await night(database(), { seed: 9, ...only('clue') })).cost_usd;
  assert.ok(full > cheap * 1.8 && full < cheap * 2.2, `${full} and ${cheap}`);
  // a model for which there is none: the full price at once
  const none = database();
  out = await night(none, { ...only('clue'), how: { any: (q, good) => (q.sent.service_tier ? new Response('{"error":{"message":"Flex is not available for this model.","param":"service_tier"}}', { status: 400 }) : good) } });
  assert.ok(out.added.clue >= 40, JSON.stringify(out.errors));
  // and nearly a whole night at the full price fits into the purse: what is short are a few cards and clues, which are plentiful
  const dear = database();
  out = await night(dear, { how: { any: (q, good) => (q.sent.service_tier ? new Response('{"error":{"message":"invalid service_tier"}}', { status: 400 }) : good) } });
  assert.deepEqual([out.more.filter(k => k !== 'fact' && k !== 'clue'), out.errors.filter(e => !/^(fair|fact|clue): the money is used up$/.test(e))], [[], []]);
  assert.ok(out.added.fact >= 15 && out.cost_usd < gen.NIGHT_USD, `${out.added.fact} cards for ${out.cents} cents`);
  assert.ok(out.added.clue >= 20 && gen.KINDS.every(k => k === 'fact' || k === 'clue' || out.added[k] >= gen.NIGHTLY[k]), 'nothing else is short');
});

test('another model can be named, with or without a known price, and without that one setting', async () => {
  const db = database();
  let tries = 0;
  // (what is not known to be cheap is taken to be dear, and so there is money for the word and hardly anything else)
  const out = await night(db, { ...only('word'), env: { GAMES_MODEL: 'some-other-model' }, name: 'some-other-model', how: { any: (q, good) => {
    if ('reasoning_effort' in q.sent) {
      tries++;
      return new Response('{"error":{"message":"Unrecognized request argument supplied: reasoning_effort"}}', { status: 400 });
    }
    return good;
  } } });
  assert.deepEqual(out.errors, []);
  assert.equal(tries, 1, 'one question was asked twice');
  assert.deepEqual([out.model, out.cost_usd, out.cents], ['some-other-model', null, null], 'no price is made up');
  assert.ok(out.tokens_read > 0);
  assert.equal(db.tables.game_runs[0].cost_usd, null);
  assert.ok(db.purses.get('2027-01-05').spent > 0, 'but the purse takes it to be dear');
  const dear = await night(database(), { env: { GAMES_MODEL: 'some-other-model' }, name: 'some-other-model' });
  assert.match(dear.errors.join(), /what some-other-model costs is not in PRICES/);
  // many questions at once that are all refused for that setting: each is asked once more
  const many = database();
  const all = await night(many, { ...only('clue'), how: { any: (q, good) => ('reasoning_effort' in q.sent ? new Response('{"error":{"message":"reasoning_effort is not supported"}}', { status: 400 }) : good) } });
  assert.deepEqual([all.errors, all.more], [[], []]);
  // any other complaint is not tried again
  const other = database();
  const bad = await night(other, { ...only('word'), how: { any: () => new Response('{"error":{"message":"Invalid value"}}', { status: 400 }) } });
  assert.equal(other.asked.length, 1);
  assert.match(bad.errors.join(), /OpenAI answered 400/);
});

test('a call is over well before Supabase stops it', async () => {
  // a clock that jumps twenty seconds with every answer
  const db = database();
  let now = 0;
  const out = await night(db, { clock: () => now, how: { any: (_q, good) => ((now += 20000), good) } });
  assert.match(out.errors.join(), /no time left in this call/);
  assert.ok(now < 400000);
  assert.deepEqual([out.added.word, out.added.cross], [3, 3]);
  purseIs(db, '2027-01-05');
  assert.match(source, /const CALL_MS = 115_000;/);
});

// ---------------------------------------------------------------------------------------------------------------------
// the first fill

test('the shelves are only filled when somebody has asked for it, and no further than they go', async () => {
  const fill = { body: { fill: true } };
  let db = database();
  let out = await night(db, fill);
  assert.deepEqual([out.added, db.asked.length], [{}, 0]);
  assert.match(out.waits, /nobody has asked/);
  // with two cents it gets a good part of the way, and not a step further
  db = database({ purses: [{ name: 'first fill', most: 0.02 }] });
  const model = pretendModel(gen, { seed: 11, slips: 1 });
  let calls = 0;
  for (; calls < 200; calls++) {
    out = await night(db, { ...fill, model, seed: calls });
    if (out.waits) break;
    for (const kind of ['word', 'cross']) assert.ok(!out.added[kind], 'nothing for a day');
  }
  const p = purseIs(db, 'first fill');
  assert.ok(p.state === 'empty' || p.state === 'full', p.state);
  assert.ok(p.highest <= 0.02);
  assert.ok(of(db, 'fact').length > (KJV ? 130 : 80) && of(db, 'clue').length > 250, `${of(db, 'fact').length} cards, ${of(db, 'clue').length} clues for two cents`);
  allGood(db);
  // empty: the next call asks nothing. With more in the purse it goes on where it was.
  out = await night(db, fill);
  assert.equal(db.asked.length, 0);
  if (p.state === 'empty') {
    const before = of(db, 'fact').length;
    Object.assign(p, { most: 0.03, state: 'open' });
    await night(db, { ...fill, model, seed: 999 });
    assert.ok(of(db, 'fact').length > before);
  }
});

test('when nothing new comes of it any more, the filling ends by itself', async () => {
  // a model that always tells the same few jokes, and everything else is there already
  const rows = Object.entries(gen.SHELVES).filter(([kind]) => kind !== 'potcard').flatMap(([kind, many]) => Array.from({ length: many }, (_, i) => ({ kind, live_on: '2026-12-20', key: `old ${kind} ${i}`, body: {} })));
  const db = database({ rows, purses: [{ name: 'first fill', most: 0.5 }] });
  let calls = 0;
  for (; calls < 30; calls++) if ((await night(db, { body: { fill: true }, seed: calls, how: { potluck: () => Array.from({ length: 20 }, (_, i) => `C|${['a wet goat', 'the last fig', 'my other camel'][i % 3]}`).join('\n') } })).waits) break;
  assert.equal(db.purses.get('first fill').state, 'full');
  assert.ok(calls <= 6, `${calls} calls`);
  assert.equal(of(db, 'potcard').length, 3);
});

// ---------------------------------------------------------------------------------------------------------------------
// what breaks

test('one row that the table does not take never loses the others, and a missing log or file does not stop the night', async () => {
  const good = { fact: 30, clue: 40 };
  const many = (db, kind) => of(db, kind).length >= good[kind];
  let spoiled = false;
  let db = database({ broken: { saving: row => row.kind === 'fact' && (spoiled ||= true) && row.key === db.bad } });
  db.bad = null;
  // the first card of the night is one that the table refuses
  const model = pretendModel(gen, { seed: 3 });
  const probe = database();
  await night(probe, { model: pretendModel(gen, { seed: 3 }) });
  db.bad = of(probe, 'fact')[0].key;
  let out = await night(db, { model });
  assert.equal(out.ok, false);
  assert.match(out.errors.join(), /could not save a fact: the table said no/);
  assert.equal(of(db, 'fact').length, of(probe, 'fact').length - 1);
  assert.ok(many(db, 'clue'));
  db = database({ files: {}, broken: { game_runs: true } });
  out = await night(db);
  assert.ok(many(db, 'fact') && of(db, 'word').length === 3);
  assert.match(out.errors.join(), /game_runs/);
  // with no file in the bucket, the one that was deployed along with the function is used
  globalThis.GAME_CLUES = JSON.parse(FILES['game-clues.json']);
  try {
    db = database({ files: {} });
    await night(db, only('cross'));
    assert.equal(of(db, 'cross').length, 3);
  } finally {
    delete globalThis.GAME_CLUES;
  }
  db = database({ files: { 'game-clues.json': 'not json' } });
  out = await night(db);
  assert.ok(many(db, 'clue'));
  assert.match(out.errors.join(), /game-clues\.json/);
  // without its own table there is nothing to do
  db = database({ broken: { game_shelves: true } });
  out = await night(db);
  assert.deepEqual([out.status, db.asked.length], [500, 0]);
  assert.match(out.error, /game_shelves/);
  purseIs(db, '2027-01-05');
  // (and it stands in the log, because the scheduler has gone by the time it happens)
  assert.match(db.tables.game_runs.map(r => r.errors.join()).join(), /game_shelves/);
  // without the Bible there are no words, but there is a crossword
  db = database({ broken: { KJV: true } });
  out = await night(db);
  assert.equal(out.added.cross, 3);
  assert.ok(!out.added.fact && !out.added.clue && !out.added.word);
});

test('however many there are, no more than a few hundred rows are read', async () => {
  const words = gen.WORDS;
  const rows = Array.from({ length: 6000 }, (_, i) => ({ kind: 'fact', live_on: '2026-12-20', key: `old ${i}`, body: { say: `The ${words[i % 300]} of the ${words[(i * 7) % 300]} was ${words[(i * 13) % 300]}.`, yes: i % 2 === 0, ref: 'Ruth 1:1' }, marks: ['Ruth 1:1', ...gen.marksOf(`${words[i % 300]} ${words[(i * 7) % 300]} ${words[(i * 13) % 300]}`)] }));
  const db = database({ rows });
  const out = await night(db);
  assert.ok(out.added.fact >= 30);
  assert.ok(db.deepest < 400, `${db.deepest} rows at once`);
});

// ---------------------------------------------------------------------------------------------------------------------
// the files themselves

test('the function keeps its guards, and can be pasted into the dashboard as it is', () => {
  assert.match(source, /if \(!allowed\) return json\(\{ error: 'unauthorized' \}, 401\)/);
  assert.match(source, /Deno\.serve\(\(req: Request\) => handle\(req, name => Deno\.env\.get\(name\)\)\);\n$/);
  assert.doesNotMatch(source, /from '\.\.?\//, 'it stands alone');
  assert.deepEqual(source.match(/^import .*$/gm), ["import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.1';"], 'one import, of one version');
  assert.match(source, /reasoning_effort: think \? 'low' : 'none'/);
  assert.match(source, /max_completion_tokens/);
  assert.match(source, /store: false/, 'OpenAI keeps no copy for its own lists');
  assert.doesNotMatch(source, /temperature:|max_tokens:/);
  const at = source.search(/[^\n\x20-\x7e]/);
  assert.equal(at, -1, `plain letters only, so that nothing is lost on the way: ${JSON.stringify(source.slice(Math.max(0, at - 40), at + 10))}`);
});

test('the crossword builder is the same as the phone\u2019s, letter for letter', () => {
  const part = (text, where) => {
    const found = /^\/\/ <grid>\n[\s\S]*?^\/\/ <\/grid>$/m.exec(text);
    assert.ok(found, `no <grid> marks in ${where}`);
    return found[0];
  };
  assert.equal(part(source, FILE), part(fs.readFileSync(path.join(root, 'src/games/cross/grid.ts'), 'utf8'), 'src/games/cross/grid.ts'), 'run node scripts/build-game-data.js, which copies it again');
});

test('the table can only be read, one day ahead at most, and the money is kept where nobody gets at it', () => {
  const sql = fs.readFileSync(path.join(root, 'supabase/migrations/20270101_game_content.sql'), 'utf8').replace(/--.*$/gm, '');
  for (const table of ['public.game_content', 'public.game_runs', 'private.game_purses', 'private.game_reports']) {
    assert.match(sql, new RegExp(`alter table ${table.replace('.', '\\.')} enable row level security`));
    assert.match(sql, new RegExp(`revoke all on ${table.replace('.', '\\.')} from public, anon, authenticated`));
  }
  assert.match(sql, /using \(live_on <= \(now\(\) at time zone 'utc'\)::date \+ 1\)/);
  assert.equal(sql.match(/create policy/g).length, 1, 'one rule, for reading');
  assert.deepEqual(sql.match(/grant [^;]+ to [^;]*anon[^;]*/g), ['grant select (n, kind, day, body, mix, live_on, live, off_at) on public.game_content to anon, authenticated', 'grant execute on function public.game_mix(bigint, date, jsonb, date) to anon, authenticated, service_role']);
  // what the phone calls runs with the phone's own rights
  assert.match(sql, /function public\.game_mix\([^)]*\)\s+returns jsonb language sql stable security invoker set search_path = ''/);
  for (const made of sql.match(/create or replace function [\s\S]*?\$\$/g)) assert.match(made, /set search_path = ''/, made.slice(0, 80));
  for (const kind of gen.KINDS) assert.ok(sql.includes(`'${kind}'`), kind);
  assert.match(sql, /unique index if not exists \w+ on public\.game_content \(kind, day\)/);
  assert.match(sql, /unique index if not exists \w+ on public\.game_content \(kind, key\)/);
  for (const f of ['game_desk', 'game_shelves', 'game_seen', 'game_clues']) assert.ok(sql.includes(`'public.${f}(`), `${f} is in the list of what only the function may call`);
  assert.match(sql, /cron\.schedule\('generate_games_daily', '\*\/12 4 \* \* \*'/);
  assert.match(sql, /\/functions\/v1\/generate-games'/);
  // the app reads it and never writes to it
  const app = fs.readFileSync(path.join(root, 'src/games/content/store.ts'), 'utf8');
  assert.doesNotMatch(app, /from\('game_content'\)/);
  assert.deepEqual([...app.matchAll(/\.rpc\('(\w+)'/g)].map(m => m[1]), ['game_mix', 'report_puzzle']);
});

test('the clues that go into the bucket are made from the pack, and the function can use them', () => {
  const { gameData } = require('../scripts/build-game-data.js');
  const data = gameData();
  const { CLUES: pack } = load('src/games/packs/clue.ts');
  assert.equal(data.clues.length, pack.length);
  for (const c of data.clues) assert.deepEqual(Object.keys(c).filter(k => !['answer', 'clue', 'ref'].includes(k)), []);
  for (const kind of ['emoji', 'potline', 'potcard', 'road']) assert.ok(Array.isArray(data.said[kind]) && data.said[kind].every(s => typeof s === 'string' && s), kind);
  assert.ok(data.said.fact.length && data.said.fact.every(f => f.say && gen.refOf(f.ref)), 'a card with its place');
  const file = JSON.parse(fs.readFileSync(path.join(root, 'supabase/app-data/game-clues.json'), 'utf8'));
  assert.ok(Array.isArray(file.clues) && file.clues.length > 0);
});
test('the file for the bucket is up to date', t => {
  const { gameData } = require('../scripts/build-game-data.js');
  const file = fs.readFileSync(path.join(root, 'supabase/app-data/game-clues.json'), 'utf8');
  // (not a failure: it goes into the bucket by hand, and the night goes on well with an older one)
  if (file !== JSON.stringify(gameData())) t.diagnostic('the packs have changed: run node scripts/build-game-data.js, push, and deploy generate-games again');
});
