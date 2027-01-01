// The little crosswords: how one is laid (src/games/cross/grid.ts), and the rules for filling it in (play.ts).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { atHour, makeWorld } = require('./helpers/labsHarness.cjs');
const { makeCross, problem } = load('src/games/cross/grid.ts');
const P = load('src/games/cross/play.ts');
const { CLUES } = load('src/games/packs/clue.ts');
const { dayNumber } = load('src/games/day.ts');

// Names and words that stand in the King James Bible, short and long, as a list of answers is. The clues are only
// letters, for these tests (a clue that holds another answer would keep the two apart).
const WORDS = [
  'ISRAEL DAVID JESUS MOSES JUDAH JERUSALEM EGYPT SAUL JACOB AARON SOLOMON BABYLON PHARAOH LEVITES ABRAHAM JOSEPH JOSHUA JORDAN EPHRAIM BENJAMIN PETER ',
  'PAUL ZION MANASSEH JEREMIAH SAMUEL JOHN ISAAC HEZEKIAH SAMARIA JONATHAN ABSALOM ESAU AHAB CANAAN PHARISEES DANIEL AMEN SIMON SELAH DAN REUBEN HEBRON ',
  'LEVI GALILEE LEBANON ELIJAH JERICHO BALAAM DAMASCUS JOB MORDECAI ELISHA ALMIGHTY ESTHER PILATE LABAN MARY NOAH JOSIAH SIMEON RACHEL JESSE HEROD ASHER ',
  'NATHAN JAMES MIDIAN GIDEON SAMSON SINAI CALEB TYRE PHILIP ELI LEAH SHILOH ASAPH ISAIAH ADAM REBEKAH MICAH CAESAR NAZARETH BARNABAS EZRA BARUCH CARMEL ',
  'BOAZ ABEL CYRUS NAOMI EDEN JOEL JONAH NINEVEH EVE RUTH LOT HANNAH MARTHA LAZARUS TITUS TIMOTHY LYDIA SILAS LUKE MARK MATTHEW ROME GOLIATH DEBORAH ',
  'SARAH MANNA ARK ALTAR ANGEL ANOINT APOSTLE APPLE ARROW ASHES ASS AWAKE BABE BAPTIZE BARLEY BASKET BATTLE BEARD BEAST BELIEVE BELL BIRD BLESSING BLIND ',
  'BOAT BOOK BREAD BRIDE BRONZE BROOK BROTHER BUSH CALF CAMEL CANDLE CAPTAIN CARPENTER CATTLE CEDAR CHAIN CHARIOT CHERUB CHILD CHURCH CLAY CLOAK CLOUD ',
  'COAT COLT COMFORT CORNER COURAGE COVENANT CREATION CROSS CROWN CUP DARKNESS DAWN DAUGHTER DESERT DEW DISCIPLE DONKEY DOOR DOVE DREAM DUST EAGLE EARTH ',
  'EAST ELDER FAITH FAMINE FATHER FEAST FIELD FIG FIRE FISH FISHERMAN FLEECE FLOCK FLOOD FOOL FORGIVE FOUNTAIN FOX FRIEND FROG FRUIT GARDEN GARMENT GATE ',
  'GIANT GIFT GLORY GOAT GOLD GOSPEL GRACE GRAIN GRAPE GRASS GUEST HARP HARVEST HEART HEAVEN HONEY HOPE HORN HORSE HOUSE HUNGER HYMN INCENSE INN JOY ',
  'JUDGE KEY KING KINGDOM LADDER LAMB LAMP LAW LEPER LIGHT LILY LINEN LION LOAVES LOCUST LORD LOVE MANGER MASTER MEEK MERCY MIRACLE MOON MORNING MOTHER ',
  'MOUNTAIN MUSTARD NET NIGHT OIL OLIVE PALACE PALM PARABLE PASSOVER PATIENCE PEACE PEARL PILLAR PLAGUE POOR PRAISE PRAYER PRIEST PRISON PROMISE PROPHET ',
  'PROVERB PSALM PURPLE QUEEN RAIN RAINBOW RAM RAVEN REAP REED REJOICE REST RIVER ROBE ROCK ROD ROOT SABBATH SACK SALT SAND SANDAL SCRIBE SCROLL SEA SEED ',
  'SERPENT SERVANT SHEEP SHEPHERD SHIELD SHIP SICKLE SILVER SISTER SLING SNOW SON SONG SOWER SPARROW SPEAR SPIRIT STAFF STAR STONE STORM STRENGTH SUN ',
  'SWORD TABLE TEMPLE TENT TEN THIRST THORN THRONE TOMB TOWER TREASURE TREE TRUMPET TRUTH TWELVE VINE VINEYARD VIRTUE VISION WALL WATER WAY WELL WHEAT ',
  'WIDOW WILLOW WIND WINE WISDOM WISE WOLF WOMAN WORD WORSHIP YOKE ZEAL',]
  .join('')
  .split(' ');
const letters = n => String(n).replace(/\d/g, d => 'bcdfghjkmn'[d]);
const LIST = WORDS.map((answer, i) => ({ answer, clue: `Clue ${letters(i)}`, ref: 'Genesis 1:1' }));
const all = cross => [...cross.across, ...cross.down];
const filled = cross => cross.rows.join('').replace(/\./g, '').length;
/** How long something takes, in thousandths of a second of this program's own time: what else the machine does is left out. */
function timed(f) {
  const from = process.cpuUsage();
  f();
  const { user, system } = process.cpuUsage(from);
  return (user + system) / 1000;
}
const crossings = cross => all(cross).reduce((n, w) => n + w.answer.length, 0) - filled(cross);

/** The rules again, worked out another way than `problem` does: the answers are written on an empty board. */
function againstTheRules(cross) {
  const { rows } = cross;
  const words = all(cross);
  assert.ok(words.length >= 7 && words.length <= 11, `${words.length} answers`);
  assert.ok(rows.length <= 9 && rows.every(r => r.length === rows[0].length && r.length <= 9), 'no more than nine by nine');
  assert.equal(new Set(words.map(w => w.answer)).size, words.length, 'no answer twice');
  assert.equal(new Set(words.map(w => w.clue)).size, words.length, 'no clue twice');
  const board = rows.map(r => [...r].map(() => ({ letter: '.', by: [] })));
  for (const [way, list] of [['across', cross.across], ['down', cross.down]]) {
    for (const w of list) {
      [...w.answer].forEach((letter, k) => {
        const square = way === 'across' ? board[w.r][w.c + k] : board[w.r + k][w.c];
        assert.ok(square.letter === '.' || square.letter === letter, `${w.answer} agrees with what it crosses`);
        square.letter = letter;
        square.by.push(w);
        assert.ok(square.by.length <= 2);
      });
    }
  }
  assert.deepEqual(board.map(r => r.map(s => s.letter).join('')), rows, 'the squares hold the answers and nothing else');
  // two squares side by side always belong to one word that runs through both: no words by accident
  board.forEach((row, r) =>
    row.forEach((square, c) => {
      for (const next of [row[c + 1], board[r + 1]?.[c]]) {
        if (square.letter !== '.' && next && next.letter !== '.') assert.ok(square.by.some(w => next.by.includes(w)), `an accident at ${r},${c}`);
      }
    }),
  );
  // joined up: from the first word, by way of crossings, to all of them
  const reached = new Set([words[0]]);
  for (let size = 0; size !== reached.size; ) {
    size = reached.size;
    for (const s of board.flat()) if (s.by.some(w => reached.has(w))) s.by.forEach(w => reached.add(w));
  }
  assert.equal(reached.size, words.length, 'all in one piece');
  // numbered in reading order, one number to a square, and each list by number
  const starts = new Map(words.map(w => [w.r * 100 + w.c, w.n]));
  for (const w of words) assert.equal(starts.get(w.r * 100 + w.c), w.n, 'two words from one square have one number');
  assert.deepEqual([...starts].sort((a, b) => a[0] - b[0]).map(([, n]) => n), [...starts].map((_, i) => i + 1));
  for (const list of [cross.across, cross.down]) assert.deepEqual(list.map(w => w.n), list.map(w => w.n).sort((a, b) => a - b));
}

test('grid: 300 puzzles are all sound, and the same each time', t => {
  let crossed = 0;
  let answers = 0;
  let took = 0;
  let mixed = 0;
  for (let seed = 1; seed <= 300; seed++) {
    let cross = null;
    took += timed(() => (cross = makeCross(LIST, seed)));
    assert.ok(cross, `seed ${seed} makes a puzzle`);
    assert.equal(problem(cross), null, `seed ${seed}`);
    againstTheRules(cross);
    // another copy of the list, the same seed, the same puzzle
    assert.deepEqual(makeCross(LIST.map(c => ({ ...c })), seed), cross);
    crossed += crossings(cross);
    answers += all(cross).length;
    const long = all(cross).filter(w => w.answer.length >= 7).length;
    const short = all(cross).filter(w => w.answer.length <= 5).length;
    if (long && short) mixed++;
  }
  t.diagnostic(`${(answers / 300).toFixed(1)} answers and ${(crossed / 300).toFixed(1)} crossings in a puzzle, ${(took / 300).toFixed(1)} ms each`);
  assert.ok(crossed / 300 >= 13, `only ${(crossed / 300).toFixed(1)} crossings`);
  assert.ok(answers / 300 >= 10);
  assert.equal(mixed, 300, 'short and long answers in every one');
});

test('grid: fast enough with four hundred clues', () => {
  const many = [...LIST, ...LIST.slice(0, 60).map(c => ({ ...c, answer: `${c.answer.slice(0, 6)}ING`, clue: `${c.clue} too` }))];
  assert.ok(many.length > 400);
  const times = Array.from({ length: 25 }, (_, seed) => timed(() => makeCross(many, seed))).sort((a, b) => a - b);
  assert.ok(times[12] < 60, `${times[12].toFixed(1)} ms`);
});

/** How many days it takes an answer to come back, at the soonest, from one puzzle a day. */
function soonest(list, days) {
  const last = new Map();
  let least = Infinity;
  for (let day = 20819; day < 20819 + days; day++) {
    for (const { answer } of all(makeCross(list, day))) {
      least = Math.min(least, day - (last.get(answer) ?? -Infinity));
      last.set(answer, day);
    }
  }
  return least;
}

test('grid: an answer has a rest before it comes back, and a list of answers to leave out is kept to', () => {
  // there are 363 here, enough to share out over three days; with four hundred or more it is four
  assert.equal(soonest(LIST, 120), 3);
  assert.equal(soonest([...LIST, ...LIST.slice(0, 40).map(c => ({ answer: `${c.answer.slice(0, 5)}ISH`, clue: `${c.clue} too` }))], 120), 4);
  assert.ok(soonest(LIST.slice(0, 90), 20) >= 1, 'a short list is used whole');
  let used = [];
  for (let seed = 0; seed < 40; seed++) {
    const cross = makeCross(LIST, seed * 7919, { avoid: used });
    againstTheRules(cross);
    assert.ok(!all(cross).some(w => used.includes(w.answer)));
    used = P.usedUp(used, cross);
    assert.ok(used.length <= 160);
  }
  // when everything has been used, it starts again with the ones that were used the longest ago
  const few = LIST.slice(0, 130);
  const cross = makeCross(few, 5, { avoid: few.map(c => c.answer) });
  assert.equal(problem(cross), null);
  assert.ok(all(cross).every(w => few.slice(0, 100).some(c => c.answer === w.answer)));
});

test('grid: clues that should not meet do not, and ones that break the rules are left out', () => {
  const list = [
    ...LIST.slice(0, 40),
    { answer: 'KING', clue: 'He wears a crown' },
    { answer: 'KINGDOM', clue: 'Where he rules' },
    { answer: 'BASKET', clue: 'MOSES floated in one' },
    { answer: 'SANDAL', clue: 'The same clue' },
    { answer: 'SANDCASTL', clue: 'the same clue!' },
  ];
  for (let seed = 0; seed < 200; seed++) {
    const cross = makeCross(list, seed);
    const has = a => all(cross).some(w => w.answer === a);
    assert.ok(!(has('KING') && has('KINGDOM')), 'one begins like the other');
    assert.ok(!(has('BASKET') && has('MOSES')), 'the clue of one says the other');
    assert.ok(!(has('SANDAL') && has('SANDCASTL')), 'one clue for two answers');
  }
  const broken = [{ answer: 'ab', clue: 'x' }, { answer: 'moses', clue: 'x' }, { answer: 'RED SEA', clue: 'x' }, { answer: 'METHUSELAH', clue: 'x' }, { answer: 'NOAH', clue: ' ' }, { answer: 'NOAH', clue: 'x'.repeat(71) }, { answer: null, clue: 'x' }, { answer: 'NOAH' }];
  assert.equal(makeCross(Array.from({ length: 9 }, () => broken).flat(), 1), null);
  const cross = makeCross([...broken, ...LIST], 3);
  assert.equal(problem(cross), null);
  // a list too short for a puzzle
  for (const n of [0, 1, 6]) assert.equal(makeCross(LIST.slice(0, n), 1), null);
  // and a short one that is long enough
  for (let seed = 0; seed < 40; seed++) againstTheRules(makeCross(LIST.filter((_, i) => i % 9 === 0), seed));
});

test('grid: the part the server copies stands on its own, without a clock or chance', () => {
  const source = fs.readFileSync(path.join(root, 'src/games/cross/grid.ts'), 'utf8');
  const block = /\/\/ <grid>\n([\s\S]*)\/\/ <\/grid>/.exec(source)[1];
  const outside = source.replace(block, '').replace(/^\s*(\/\/.*)?$/gm, '').trim();
  assert.equal(outside, '', 'there is no code outside the marks');
  assert.ok(!/\bimport\b|\brequire\b/.test(block.replace(/\/\*\*[\s\S]*?\*\/|\/\/.*/g, '')));
  const js = ts.transpileModule(block, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  // a world with nothing in it but the language: no Date, no Math.random, no console
  const bare = vm.createContext({ exports: {}, list: JSON.stringify(LIST) });
  vm.runInContext(`delete globalThis.Date; delete Math.random; ${js}; globalThis.out = JSON.stringify([1, 2, 3, 20819].map(seed => makeCross(JSON.parse(list), seed)));`, bare);
  assert.deepEqual(JSON.parse(bare.out), [1, 2, 3, 20819].map(seed => JSON.parse(JSON.stringify(makeCross(LIST, seed)))));
});

test('grid: the checker finds what is wrong with a puzzle', () => {
  const good = () => JSON.parse(JSON.stringify(makeCross(LIST, 11)));
  assert.equal(problem(good()), null);
  const ruin = {
    'a letter changed': x => (x.rows[0] = x.rows[0].replace(/[A-Z]/, l => (l === 'A' ? 'B' : 'A'))),
    'a small letter': x => (x.rows[0] = x.rows[0].toLowerCase()),
    'a space for a gap': x => (x.rows = x.rows.map(r => r.replace(/\./g, ' '))),
    'a wrong number': x => x.across[1].n++,
    'a number in words': x => (x.across[0].n = String(x.across[0].n)),
    'an answer moved': x => x.down[0].c++,
    'an answer misspelt': x => (x.down[0].answer = `${x.down[0].answer.slice(1)}A`),
    'an answer gone': x => x.across.pop(),
    'an answer too many': x => x.down.push({ ...x.down[0] }),
    'the lists swapped': x => ([x.across, x.down] = [x.down, x.across]),
    'out of order': x => x.across.reverse(),
    'a clue missing': x => delete x.across[0].clue,
    'an empty clue': x => (x.down[1].clue = '  '),
    'a long clue': x => (x.down[1].clue = 'y'.repeat(71)),
    'the same clue twice': x => (x.down[1].clue = x.across[0].clue),
    'a verse that is not one': x => (x.across[0].ref = 7),
    'an empty row': x => (x.rows = [...x.rows.slice(1), '.'.repeat(x.rows[0].length)]),
    'a short row': x => (x.rows[2] = x.rows[2].slice(1)),
    'ten columns': x => (x.rows = x.rows.map(r => `${r}.`.padEnd(10, '.'))),
    'no rows': x => delete x.rows,
    'no list': x => (x.across = {}),
    'an answer that is nothing': x => (x.across[0] = null),
  };
  for (const [what, f] of Object.entries(ruin)) {
    const x = good();
    f(x);
    assert.equal(typeof problem(x), 'string', what);
  }
  const word = (n, r, c, answer) => ({ n, r, c, answer, clue: `For ${answer.toLowerCase()}` });
  // two puzzles that do not touch, with nothing else wrong
  const apart = {
    rows: ['ABC......', 'D.F......', 'EHG......', '.........', '.........', '.........', '......IJK', '......L.N', '......MPO'],
    across: [word(1, 0, 0, 'ABC'), word(3, 2, 0, 'EHG'), word(4, 6, 6, 'IJK'), word(6, 8, 6, 'MPO')],
    down: [word(1, 0, 0, 'ADE'), word(2, 0, 2, 'CFG'), word(4, 6, 6, 'ILM'), word(5, 6, 8, 'KNO')],
  };
  assert.equal(problem(apart), 'two puzzles in one');
  // nothing that can be sent makes it throw
  for (const x of [null, undefined, 0, 'rows', [], {}, { rows: [] }, { rows: [1, 2, 3] }, { rows: ['ABC', 'ABC', 'ABC'] }, { rows: ['ABC', 'A..', 'A..'], across: [], down: null }, { rows: 'ABC', across: [], down: [] }, { rows: Array(9).fill('A'.repeat(9)), across: Array(5).fill({}), down: Array(5).fill([]) }]) {
    assert.equal(typeof problem(x), 'string');
  }
});

test('grid: the clues that come with the app make a sound puzzle every day for a year', { skip: CLUES.length < 60 && 'the clues are not in yet' }, t => {
  const first = dayNumber('2026-12-31');
  let crossed = 0;
  const count = new Map();
  const last = new Map();
  for (let i = 0; i < 365; i++) {
    const cross = makeCross(CLUES, first + i);
    assert.ok(cross, `day ${i}`);
    assert.equal(problem(cross), null, `day ${i}`);
    if (i < 200) againstTheRules(cross);
    crossed += crossings(cross);
    for (const w of all(cross)) {
      const item = CLUES.find(c => c.answer === w.answer);
      assert.equal(w.clue, item.clue);
      assert.equal(w.ref, item.ref);
      assert.ok(!(i - last.get(w.answer) < 4) || CLUES.length < 400, `${w.answer} comes back on day ${i}, too soon`);
      last.set(w.answer, i);
      count.set(w.answer, (count.get(w.answer) ?? 0) + 1);
    }
  }
  const [top, times] = [...count].sort((a, b) => b[1] - a[1])[0];
  t.diagnostic(`${CLUES.length} clues, ${(crossed / 365).toFixed(1)} crossings; ${count.size} of the answers come up, ${top} the most often (${times} times in 365)`);
  assert.ok(count.size > CLUES.length * 0.9, 'nearly every clue gets its turn');
  assert.ok(times < 365 * 0.15, `${top} comes ${times} times in a year`);
});

test('choice: with extra puzzles every day too, no clue comes back within four days', { skip: CLUES.length < 400 && 'the clues are not in yet' }, () => {
  const first = dayNumber('2027-01-01');
  // each day takes its clues from a quarter of its own, which is what choiceOf goes by
  for (let day = first; day < first + 8; day++) for (const w of all(makeCross(CLUES, day))) assert.equal(CLUES.findIndex(c => c.answer === w.answer) % 4, day % 4, w.answer);
  for (const extras of [1, 3]) {
    const last = new Map();
    let used = [];
    let seed = 1;
    for (let day = first; day < first + 24; day++) {
      for (let n = 0; n <= extras; n++) {
        const list = P.choiceOf(CLUES, CLUES, day, used);
        if (n) assert.ok(list.length >= 60, `only ${list.length} to choose from`);
        const cross = n ? makeCross(list, (seed = (seed * 1103515245 + 12345) >>> 0), { avoid: [] }) : makeCross(CLUES, day);
        assert.equal(problem(cross), null);
        for (const w of all(cross)) {
          assert.ok(!(day - last.get(w.clue) < 4), `\u201C${w.clue}\u201D again after ${day - last.get(w.clue)} days, with ${extras} extra`);
          last.set(w.clue, day);
        }
        used = P.usedUp(used, cross);
      }
    }
  }
  // with a short list everything comes back in rather than nothing
  const few = CLUES.slice(0, 70);
  assert.equal(P.choiceOf(few, CLUES, first, few.map(c => c.answer)).length, 60);
  assert.deepEqual(P.choiceOf(few.slice(0, 20), CLUES, first, few.map(c => c.answer)), few.slice(0, 20));
  // and what is added to the clues of the app is never held back
  const more = [...CLUES, { answer: 'ZZYZX', clue: 'A new one' }];
  assert.ok(P.choiceOf(more, CLUES, first, []).some(c => c.answer === 'ZZYZX'));
});

// ---------------------------------------------------------------------------------------------------------------------

const wordAt = (p, c) => c.squares.map(at => p.letters[at]).join('');
/** A new game with the cursor in the first answer of the list, wherever the game itself would begin. */
const begin = cross => P.goTo(P.startPlay(cross), P.cluesOf(cross)[0]);
const withRoom = (p, c) => wordAt(p, c).includes(' ');
const meet = (a, b) => a.squares.some(at => b.squares.includes(at));
/** Types one answer after another, wherever the cursor goes by itself, until the puzzle is done. */
function solve(cross, whole) {
  let p = P.startPlay(cross);
  for (let n = 0; n < 30 && !P.isDone(p); n++) {
    const c = P.currentClue(p);
    const typed = whole(n) ? c.answer : [...c.answer].filter((_, k) => p.letters[c.squares[k]] === ' ').join('');
    for (const letter of typed) p = P.type(p, letter.toLowerCase());
    assert.equal(P.check(p).wrong.length, 0, `a letter of ${c.answer} went astray`);
  }
  return p;
}

test('play: the puzzle fills by typing whole words, by typing what is missing, and by doing now one and now the other', () => {
  for (let seed = 0; seed < 150; seed++) {
    const cross = makeCross(LIST, seed);
    for (const whole of [() => true, () => false, n => (n * 7 + seed) % 3 === 0]) assert.ok(P.isDone(solve(cross, whole)), `seed ${seed}`);
  }
});

test('play: it begins with the easiest word, and each word leads to one that crosses it', () => {
  const list = LIST.map((c, i) => (i % 3 ? c : { ...c, clue: `${c.clue} ____` }));
  for (let seed = 0; seed < 120; seed++) {
    const cross = makeCross(list, seed);
    const clues = P.cluesOf(cross);
    let p = P.startPlay(cross);
    const hard = c => c.answer.length + (c.clue.includes('_') ? 3 : 0) + (c.way === 'down' ? 0.5 : 0);
    assert.equal(hard(P.currentClue(p)), Math.min(...clues.map(hard)));
    assert.equal(p.at, P.currentClue(p).squares[0]);
    // the whole puzzle, by only ever typing the word it is taken to: nobody is led into a corner
    let words = 0;
    while (!P.isDone(p)) {
      const c = P.currentClue(p);
      assert.ok(withRoom(p, c), 'it is taken to a word with something to write');
      for (const letter of c.answer) p = P.type(p, letter);
      assert.ok(P.isFinished(p, c));
      assert.ok(++words <= clues.length, 'no word comes twice');
      if (P.isDone(p)) break;
      const next = P.currentClue(p);
      const near = clues.filter(x => meet(x, c) && withRoom(p, x));
      const share = x => wordAt(p, x).replace(/ /g, '').length / x.answer.length;
      if (near.length) {
        assert.ok(meet(next, c), `${c.answer} leads to ${next.answer}, which does not cross it`);
        assert.equal(share(next), Math.max(...near.map(share)), 'the one with the most of it in');
      }
      // every word after the first has a start
      assert.ok(share(next) > 0);
    }
  }
});

test('play: a word that is full and not right is noticed, and is there to try again', () => {
  const cross = makeCross(LIST, 11);
  const [first, ...rest] = P.cluesOf(cross);
  const write = (p, word) => {
    let missed = [];
    for (const letter of word) {
      const before = p;
      p = P.type(p, letter);
      missed = P.notQuite(before, p).map(c => c.i);
    }
    return [p, missed];
  };
  const wrong = 'Q'.repeat(first.answer.length);
  let [p, missed] = write(begin(cross), wrong.slice(1));
  assert.deepEqual(missed, [], 'not before it is full');
  [p, missed] = write(p, 'Q');
  assert.deepEqual(missed, [first.i]);
  assert.equal(P.currentClue(p).i, first.i, 'it stays in the word');
  assert.equal(p.at, first.squares[0]);
  // the same wrong word once more: it is noticed once more, at its end
  [p, missed] = write(p, wrong.slice(1));
  assert.deepEqual(missed, []);
  [p, missed] = write(p, 'Q');
  assert.deepEqual(missed, [first.i]);
  // and the right one
  [p, missed] = write(p, first.answer);
  assert.deepEqual(missed, []);
  assert.ok(P.isFinished(p, first));
  // a word filled from across it, with something wrong elsewhere in it
  const down = rest.find(c => meet(c, first));
  const shared = down.squares.find(at => first.squares.includes(at));
  p = begin(cross);
  p = { ...p, letters: [...p.letters].map((l, at) => (at !== shared && down.squares.includes(at) ? 'Q' : l)).join('') };
  const before = [...first.answer].slice(0, first.squares.indexOf(shared)).reduce((q, l) => P.type(q, l), p);
  const after = P.type(before, first.answer[first.squares.indexOf(shared)]);
  assert.ok(P.notQuite(before, after).some(c => c.i === down.i));
});

test('play: the cursor', () => {
  const cross = makeCross(LIST, 11);
  const clues = P.cluesOf(cross);
  assert.deepEqual(clues.map(c => `${c.n} ${c.way}`), [...cross.across.map(w => `${w.n} across`), ...cross.down.map(w => `${w.n} down`)]);
  let p = begin(cross);
  assert.equal(P.currentClue(p).i, 0);
  assert.equal(p.at, clues[0].squares[0]);

  // where an across and a down cross, tapping the square you are in turns
  const [a, b] = [clues[0], clues.find(c => c.way === 'down' && c.squares.some(at => clues[0].squares.includes(at)))];
  const both = b.squares.find(at => a.squares.includes(at));
  p = P.tap(P.tap(p, a.squares.find(at => at !== both && at !== p.at)), both);
  assert.equal(P.currentClue(p).i, a.i);
  p = P.tap(p, both);
  assert.equal(P.currentClue(p).i, b.i);
  // going along the same way, it stays that way; where it cannot, it turns
  const alone = clues.flatMap(c => c.squares.filter(at => !P.clueAt(cross, at, c.way === 'across' ? 'down' : 'across')).map(at => [c, at]));
  for (const [c, at] of alone) assert.equal(P.currentClue(P.tap(p, at)).i, c.i);
  // a tap on the bare page does nothing at all
  const bare = [...cross.rows.join('')].findIndex(l => l === '.');
  for (const at of [bare, -1, 999, 1.5, NaN]) assert.equal(P.tap(p, at), p);

  // a square where a finished word crosses one that is not belongs to the one that still needs it
  let full = P.goTo(begin(cross), a);
  for (const letter of a.answer) full = P.type(full, letter);
  full = P.goTo(full, clues.find(c => c.way === 'across' && c !== a) ?? b);
  assert.equal(P.currentClue(P.tap(full, both)).i, b.i, 'not the one that is finished');
  for (const letter of b.answer) full = P.type(P.goTo(full, b), letter);

  // forward and back go round all of them
  const seen = [];
  p = begin(cross);
  for (let i = 0; i < clues.length; i++) {
    seen.push(P.currentClue(p).i);
    p = P.step(p, 1);
  }
  assert.deepEqual(seen, clues.map(c => c.i));
  assert.equal(P.currentClue(p).i, 0);
  assert.equal(P.currentClue(P.step(p, -1)).i, clues.length - 1);
  // and pass by the finished ones
  for (const letter of clues[0].answer) p = P.type(p, letter);
  p = P.goTo(p, clues[1]);
  assert.equal(P.currentClue(P.step(p, -1)).i, clues.length - 1);

  // the arrow keys never leave the squares
  for (const by of ['up', 'down', 'left', 'right']) {
    let q = p;
    for (let i = 0; i < 12; i++) q = P.arrow(q, by);
    assert.notEqual(q.letters[q.at], '.');
    assert.ok(P.clueAt(cross, q.at, q.way));
  }
});

test('play: writing over, deleting, and what is settled', () => {
  const cross = makeCross(LIST, 11);
  const [first] = P.cluesOf(cross);
  const n = first.answer.length;
  let p = begin(cross);
  for (let i = 0; i < n; i++) p = P.type(p, 'x');
  assert.equal(wordAt(p, first), 'X'.repeat(n));
  assert.ok(!P.isFinished(p, first));
  // and then the right word typed over the wrong one from end to end
  assert.equal(p.at, first.squares[0]);
  for (const letter of first.answer) p = P.type(p, letter);
  assert.ok(P.isFinished(p, first));
  assert.ok(first.squares.every(at => P.isSettled(p, at)));
  // a finished word can no longer be changed
  const there = { ...p, at: first.squares[1], way: 'across' };
  assert.equal(P.type(there, 'Q').letters, p.letters);
  assert.equal(P.erase(there).letters, p.letters);

  // a word that is full but not right is taken up at the first letter that may still be changed
  const down = P.cluesOf(cross).find(c => c.way === 'down' && first.squares.includes(c.squares[0]));
  let q = P.goTo(p, down);
  for (let i = 1; i < down.squares.length; i++) q = P.type(q, 'q');
  assert.ok(!P.isFinished(q, down) && !wordAt(q, down).includes(' '));
  assert.equal(P.goTo(q, down).at, down.squares[1]);
  for (const letter of down.answer) q = P.type(P.currentClue(q).i === down.i ? q : P.goTo(q, down), letter);
  assert.ok(P.isFinished(q, down), 'and the whole word can be typed again from there');

  // delete empties the square you are in, and then the one before
  p = begin(cross);
  p = P.type(P.type(p, 'A'), 'B');
  p = P.erase(p);
  assert.equal(wordAt(p, first).slice(0, 2), 'A ');
  assert.equal(p.at, first.squares[1]);
  p = P.erase(p);
  assert.equal(p.at, first.squares[0]);
  assert.equal(wordAt(p, first).trim(), '');
  assert.equal(P.erase(p), p, 'nothing before the first square');
  for (const odd of ['', '1', 'é', 'ab', ' ']) assert.equal(P.type(p, odd), p);
});

test('play: help marks, shows and counts', () => {
  const cross = makeCross(LIST, 11);
  const clues = P.cluesOf(cross);
  const [first] = clues;
  let p = begin(cross);
  assert.equal(P.onCheck(P.check(p)), 'Nothing to check yet.');
  const wrong = first.answer[0] === 'Z' ? 'Y' : 'Z';
  p = P.check(P.type(P.type(p, wrong), first.answer[1]));
  assert.deepEqual(p.wrong, [first.squares[0]]);
  assert.match(P.onCheck(p), /^One letter/);
  // the mark stays while other squares are written in, and goes when its own is
  p = P.type(p, first.answer[2]);
  assert.deepEqual(p.wrong, [first.squares[0]]);
  p = P.type(P.tap(p, first.squares[0]), first.answer[0]);
  assert.deepEqual(p.wrong, []);
  assert.equal(P.onCheck(P.check(p)), 'All right so far.');
  assert.equal(p.peeks, 0, 'checking is not peeking');

  p = P.showLetter(begin(cross));
  assert.equal(wordAt(p, first).trim(), first.answer[0]);
  assert.equal(p.peeks, 1);
  assert.deepEqual(p.shown, [first.squares[0]]);
  assert.equal(p.at, first.squares[1]);
  p = P.showWord(p);
  assert.ok(P.isFinished(p, first));
  assert.equal(p.peeks, 2);
  assert.ok(meet(P.currentClue(p), first), 'and on to one that crosses it');
  // showing what is right already costs nothing
  const again = P.showWord(P.goTo(p, first));
  assert.equal(again.peeks, 2);
  // word by word to the very end
  for (let i = 0; i < clues.length && !P.isDone(p); i++) p = P.showWord(p);
  assert.ok(P.isDone(p));
  assert.equal(P.type(p, 'A'), p);
  assert.equal(P.erase(p), p);
  // or letter by letter, over a board full of wrong ones
  p = P.startPlay(cross);
  p = { ...p, letters: p.letters.replace(/ /g, 'Q') };
  assert.ok(P.isFull(p) && !P.isDone(p));
  for (let i = 0; i < 81 && !P.isDone(p); i++) p = P.showLetter(p);
  assert.ok(P.isDone(p));
});

test('play: what is shared and said gives nothing away', () => {
  assert.equal(P.boast(12, 0), 'Little Crossword 12 done, no peeking.');
  assert.equal(P.boast(12, 1), 'Little Crossword 12 done, with one peek.');
  assert.equal(P.boast(12, 2), 'Little Crossword 12 done, with two peeks.');
  assert.equal(P.boast(null, 14), 'A little crossword done, with a little help.', 'after three, nobody is counting');
  for (let peeks = 0; peeks < 20; peeks++) {
    for (const said of [P.onPeeks(peeks), P.boast(3, peeks)]) assert.ok(!/undefined|NaN/.test(said) && (peeks < 4 || !/\d peeks|peek/.test(said)), said);
  }
  const refs = ['Genesis 1:1', 'Genesis 2:2', 'Ruth 1:1', '1 Samuel 3:3', '2 Samuel 4:4'];
  const cross = makeCross(LIST.map((c, i) => ({ ...c, ref: i % 6 ? refs[i % 5] : undefined })), 4);
  const verses = P.versesOf(cross);
  assert.equal(verses.length, 3);
  assert.equal(new Set(verses.map(v => v.ref.replace(/ \d+:\d+$/, ''))).size, 3, 'from three books');
  for (const v of verses) assert.ok(all(cross).some(w => w.ref === v.ref && w.answer === v.answer));
  assert.deepEqual(P.versesOf(makeCross(LIST.map(({ answer, clue }) => ({ answer, clue })), 4)), []);
  assert.equal(P.versesOf(makeCross(LIST, 4)).length, 1, 'one verse is not listed three times');
});

test('levels: Medium is the game as it was, and a game saved before there were levels is Medium', () => {
  const cross = makeCross(LIST, 11);
  assert.equal(P.startPlay(cross).level, 'medium');
  let p = P.startPlay(cross);
  for (const letter of 'ZA') p = P.type(p, letter);
  const { level: _level, ...old } = JSON.parse(JSON.stringify(p));
  assert.equal(P.readPlay(old).level, 'medium');
  assert.equal(P.readPlay(old).letters, p.letters);
  for (const odd of [undefined, null, 'harder', 3]) assert.equal(P.readPlay({ ...old, level: odd }).level, 'medium');
  assert.equal(P.boast(12, 0), P.boast(12, 0, 'medium'));
  assert.equal(P.boast(12, 0, 'hard'), 'Little Crossword 12, Hard: done, with no help at all.');
  assert.equal(P.boast(12, 2, 'easy'), 'Little Crossword 12, Easy: done, with two peeks.');
  assert.equal(P.boast(null, 0, 'easy'), 'A little crossword, Easy: done, no peeking.');
});

test('levels: each one can be won, by typing whole words and by typing what is missing, also after coming back to it', () => {
  for (const level of ['easy', 'medium', 'hard']) {
    for (let seed = 0; seed < 40; seed++) {
      const cross = makeCross(LIST, seed);
      for (const whole of [true, false]) {
        let p = P.startPlay(cross, level);
        assert.ok(!P.isBegun(p), `${level}: nothing has been written yet`);
        for (let n = 0; n < 30 && !P.isDone(p); n++) {
          const c = P.currentClue(p);
          if (n % 4 === 1) p = P.readPlay(JSON.parse(JSON.stringify(p))); // left, and opened again
          for (const letter of whole ? c.answer : [...c.answer].filter((_, k) => p.letters[c.squares[k]] === ' ')) p = P.type(p, letter);
        }
        assert.ok(P.isDone(p), `${level}, seed ${seed}, ${whole ? 'whole words' : 'what is missing'}`);
        assert.ok(P.cluesOf(cross).every(c => P.isFinished(p, c)), 'then every word is right, at every level');
      }
    }
  }
});

test('levels: Easy has the first letters in, and a wrong letter says so by itself', () => {
  const cross = makeCross(LIST, 11);
  const clues = P.cluesOf(cross);
  let p = P.startPlay(cross, 'easy');
  for (const c of clues) assert.equal(wordAt(p, c)[0], c.answer[0]);
  const given = new Set(clues.map(c => c.squares[0]));
  assert.ok([...p.letters].every((l, at) => given.has(at) || l === ' ' || l === '.'), 'and nothing else');
  assert.equal(p.letters[p.at], ' ', 'it begins where there is something to write');
  assert.equal(p.peeks, 0);
  // a wrong one is crossed out there and then, and the next letter goes in the next square
  const at = p.at;
  const right = cross.rows.join('')[at];
  p = P.type(p, right === 'Q' ? 'X' : 'Q');
  assert.deepEqual(p.wrong, [at]);
  assert.ok(!P.isSettled(p, at));
  // one press of Delete takes it out again, and the right one stays for good
  while (p.letters[at] !== ' ') p = P.erase(p);
  assert.deepEqual(p.wrong, []);
  p = P.type({ ...p, at, over: '' }, right);
  assert.ok(P.isSettled(p, at));
  assert.equal(P.erase({ ...p, at }).letters[at], right);
  // filled with nothing but wrong letters: every one of them is crossed out, and the given ones still stand
  let q = P.startPlay(cross, 'easy');
  for (const c of clues) for (let i = 0; i < 9 && wordAt(q, c).includes(' '); i++) q = P.type({ ...P.goTo(q, c), over: '' }, 'Q');
  assert.ok(P.isFull(q) && !P.isDone(q));
  assert.deepEqual([...q.wrong].sort((a, b) => a - b), [...q.letters].flatMap((l, i) => (l !== '.' && l !== cross.rows.join('')[i] ? [i] : [])));
  assert.match(P.onFull('easy'), /crossed out/);
});

test('levels: Hard says nothing until the last square is filled', () => {
  const cross = makeCross(LIST, 11);
  const clues = P.cluesOf(cross);
  let p = P.goTo(P.startPlay(cross, 'hard'), clues[0]);
  for (const letter of clues[0].answer) p = P.type(p, letter);
  // the word is right, and nothing shows it: it is not finished, not settled, and can still be changed
  assert.equal(wordAt(p, clues[0]), clues[0].answer);
  assert.equal(P.finishedClues(p).size, 0);
  assert.equal(P.settledSquares(p).size, 0);
  assert.equal(P.type({ ...p, at: clues[0].squares[1], way: clues[0].way, over: '' }, 'Q').letters[clues[0].squares[1]], 'Q');
  // it goes on from a wrong word just as it does from a right one
  const fill = word => [...word].reduce((q, letter) => P.type(q, letter), P.goTo(P.startPlay(cross, 'hard'), clues[0]));
  const [good, bad] = [fill(clues[0].answer), fill('Q'.repeat(clues[0].answer.length))];
  assert.equal(good.at, bad.at);
  assert.equal(good.way, bad.way);
  assert.deepEqual(P.notQuite({ ...bad, letters: bad.letters }, bad), []);
  // full, and not right
  for (const c of clues) for (let i = 0; i < 9 && wordAt(p, c).includes(' '); i++) p = P.type({ ...P.goTo(p, c), over: '' }, 'Q');
  assert.ok(P.isFull(p) && !P.isDone(p));
  assert.equal(P.finishedClues(p).size, 0);
  assert.deepEqual(p.wrong, []);
  // and every word can still be gone to and written over, until it is
  const seen = new Set();
  for (let i = 0, q = p; i < clues.length; i++, q = P.step(q, 1)) seen.add(P.currentClue(q).i);
  assert.equal(seen.size, clues.length);
  for (const c of clues) for (let i = 0; i < 2 && wordAt(p, c) !== c.answer && !P.isDone(p); i++) for (const letter of c.answer) p = P.type(P.currentClue(p).i === c.i ? p : P.goTo(p, c), letter);
  assert.ok(P.isDone(p));
  assert.match(P.onPeeks(0, 'hard'), /no help/);
});

test('levels: in the middle it can only get easier, and what was written stays', () => {
  const cross = makeCross(LIST, 11);
  const clues = P.cluesOf(cross);
  // before anything is written it can go anywhere, and back
  let p = P.startPlay(cross, 'hard');
  for (const level of ['easy', 'hard', 'medium', 'easy', 'medium', 'hard']) {
    p = P.atLevel(p, level);
    assert.deepEqual(p, P.startPlay(cross, level));
    assert.deepEqual(P.levelsFor(p), ['easy', 'medium', 'hard']);
  }
  // one word right and one wrong, on Hard
  p = P.goTo(p, clues[0]);
  for (const letter of clues[0].answer) p = P.type(p, letter);
  const other = clues.find(c => !meet(c, clues[0]));
  p = P.goTo(p, other);
  for (let i = 0; i < other.answer.length; i++) p = P.type(p, 'Q');
  const hard = p;
  assert.deepEqual(P.levelsFor(p), ['easy', 'medium', 'hard']);
  p = P.atLevel(p, 'medium');
  assert.equal(p.letters, hard.letters);
  assert.ok(P.isFinished(p, clues[0]) && P.isSettled(p, clues[0].squares[0]), 'the one that is right shows at once');
  assert.deepEqual(P.levelsFor(p), ['easy', 'medium']);
  assert.equal(P.atLevel(p, 'hard'), p, 'and there is no way back to Hard');
  p = P.atLevel(p, 'easy');
  for (const c of clues) assert.equal(wordAt(p, c)[0], c.answer[0]);
  assert.deepEqual([...p.wrong].sort((a, b) => a - b), other.squares.slice(1).filter(at => cross.rows.join('')[at] !== 'Q'), 'the wrong ones are crossed out');
  assert.ok(P.isFinished(p, clues[0]));
  for (const level of ['medium', 'hard']) assert.equal(P.atLevel(p, level), p);
  // and it can be finished from there, wherever it was left
  for (let n = 0; n < 40 && !P.isDone(p); n++) {
    const c = clues.find(x => !P.isFinished(p, x));
    p = P.goTo(p, c);
    for (let i = 0; i < 9 && !P.isFinished(p, c); i++) p = P.type({ ...p, over: '' }, cross.rows.join('')[p.at]);
  }
  assert.ok(P.isDone(p));
  assert.equal(P.atLevel(p, 'easy'), p, 'a finished one stays what it was');
});

test('play: a saved game comes back as it was, and a broken one does no harm', () => {
  const cross = makeCross(LIST, 11);
  let p = P.startPlay(cross);
  for (const letter of 'ZAQ') p = P.type(p, letter);
  p = P.showLetter(P.check(p));
  const saved = { today: { day: '2027-01-02', play: p }, more: P.startPlay(makeCross(LIST, 12)), on: 'today', used: ['MOSES', 'ARK'] };
  const back = P.readSaved(JSON.parse(JSON.stringify(saved)));
  const bare = ({ over: _over, ...rest }) => rest;
  assert.deepEqual(bare(back.today.play), bare(p));
  assert.equal(back.today.day, '2027-01-02');
  assert.deepEqual(back.used, ['MOSES', 'ARK']);
  assert.ok(back.more);

  for (const raw of [null, undefined, 7, 'x', [], {}, { today: 3 }, { today: { day: 'soon', play: p } }, { today: { day: '2027-01-02', play: { ...p, cross: {} } } }, { more: [] , on: 'more' }, { used: [1, 'moses', 'ARK'] }]) {
    const s = P.readSaved(raw);
    assert.equal(s.today, null);
    assert.equal(s.more, null);
    assert.equal(s.on, 'today');
  }
  // the puzzle is sound but what goes with it is not
  const odd = x => P.readPlay(JSON.parse(JSON.stringify({ ...p, ...x })));
  assert.deepEqual(bare(odd({ letters: 'ABC' })), bare(P.startPlay(cross)));
  assert.deepEqual(bare(odd({ letters: p.letters.replace('.', 'A') })), bare(P.startPlay(cross)));
  for (const at of [-4, 400, 'x', null, cross.rows.join('').indexOf('.')]) assert.notEqual(odd({ at }).letters[odd({ at }).at], '.');
  const loose = odd({ wrong: [0, 1, -1, 'x', 999, null], shown: 'all', peeks: -3 });
  assert.ok(loose.wrong.every(at => /[A-Z]/.test(loose.letters[at])));
  assert.deepEqual(loose.shown, []);
  assert.equal(loose.peeks, 0);
  for (const way of ['across', 'down', 'sideways']) assert.ok(P.clueAt(cross, odd({ way }).at, odd({ way }).way));
});

test('play: a new day, and the puzzle that was left in the middle', () => {
  const [one, two, three] = [11, 12, 13].map(seed => P.startPlay(makeCross(LIST, seed)));
  const begun = P.type(one, 'A');
  const done = { ...one, letters: one.cross.rows.join('') };
  assert.ok(P.isDone(done));
  // yesterday's, left in the middle, waits behind "Another one"
  let s = P.put(P.put(P.EMPTY, 'today', '2027-01-01', begun), 'today', '2027-01-02', two);
  assert.equal(s.today.day, '2027-01-02');
  assert.equal(P.waiting(s), begun);
  // not when it was finished, or never begun
  for (const play of [done, one]) assert.equal(P.waiting(P.put(P.put(P.EMPTY, 'today', '2027-01-01', play), 'today', '2027-01-02', two)), null);
  // and one that is waiting there already is not pushed out
  const extra = P.type(three, 'B');
  s = P.put({ ...P.EMPTY, today: { day: '2027-01-01', play: begun }, more: extra, on: 'more' }, 'today', '2027-01-02', two);
  assert.equal(P.waiting(s), extra);
  assert.equal(s.on, 'today');
  // each one is counted once, when its last letter goes in: the day's, and an extra one
  const nearly = play => ({ ...play, letters: play.cross.rows.join('').replace(/[A-Z]/, ' ') });
  let c = P.put(P.EMPTY, 'today', '2027-01-01', nearly(one));
  assert.equal(c.done, 0);
  c = P.put(c, 'today', '2027-01-01', done);
  assert.equal(c.done, 1);
  assert.equal(P.put(c, 'today', '2027-01-01', { ...done, peeks: 3 }).done, 1, 'not again');
  c = P.put(P.put(c, 'more', '2027-01-01', nearly(two)), 'more', '2027-01-01', { ...two, letters: two.cross.rows.join('') });
  assert.equal(c.done, 2);
  assert.equal(P.put(c, 'today', '2027-01-02', nearly(three)).done, 2, 'a new day takes nothing away');
  assert.equal(P.readSaved(JSON.parse(JSON.stringify(c))).done, 2);
  const counted = n => P.readSaved(JSON.parse(JSON.stringify({ today: { day: '2027-01-01', play: done }, done: n }))).done;
  for (const n of [undefined, null, -3, 1.5, 'x']) assert.equal(counted(n), 1, 'the finished one that is there counts');
  assert.equal(counted(40), 40);
  // a finished extra is not opened again the next time
  const last = P.readSaved(JSON.parse(JSON.stringify({ today: { day: '2027-01-02', play: done }, more: done, on: 'more', used: [] })));
  assert.equal(last.on, 'today');
  assert.equal(last.more, null);
});

test('tones: every letter can be read on every tile, on every theme and wallpaper', () => {
  const contrast = load('src/components/saint/contrast.ts');
  const rooms = load('src/components/saint/prayerRoom.ts', { './contrast': contrast });
  const theme = load('src/components/saint/theme.ts', { './contrast': contrast, './prayerRoom': rooms });
  const { tonesOf } = load('src/games/cross/tones.ts', { '@/components/saint/contrast': contrast, '@/components/saint/theme': theme });
  const all = [...Object.entries(theme.THEMES), ...Object.entries(rooms.PRAYER_ROOMS).map(([name, p]) => [name, { ...p, isDark: p.statusBar === 'light-content' }])];
  assert.ok(all.length >= 10);
  for (const [name, t] of all) {
    const x = tonesOf(t);
    const reads = (ink, grounds, least) => grounds.forEach(g => assert.ok(contrast.contrast(x[ink], x[g] ?? t[g]) >= least, `${name}: ${ink} on ${g} is ${contrast.contrast(x[ink], x[g] ?? t[g]).toFixed(2)}`));
    reads('letter', ['paper', 'wash', 'here'], 4.5);
    reads('settledLetter', ['settled', 'wash', 'bg'], 4.5);
    reads('number', ['paper', 'wash', 'here', 'settled'], 4.5);
    reads('ink', ['bg', 'surface', 'wash'], 4.5);
    reads('wrong', ['paper', 'wash'], 3);
    reads('ring', ['bg', 'wash'], 3);
  }
});

// ---------------------------------------------------------------------------------------------------------------------

const KEY = 'saint.games.crossword';
const TODAY = '2026-12-14'; // the day in atHour
/** Opens the real screen on a phone with this saved, presses so many things on it, and says what it shows. */
async function open(storage, presses = 0, phone = {}) {
  const w = makeWorld({ name: 'phone', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty', ...phone, tiny: true, storage });
  const text = await atHour(8, () => w.mount('crossword', w.React.createElement(w.load(path.join(root, 'src/app/games/crossword.tsx')).default), { presses }));
  assert.deepEqual(w.problems, [], w.problems.join('\n'));
  return { text, did: w.mount.did, get saved() { return storage[KEY] ? JSON.parse(storage[KEY]) : null; }, played: storage['saint.games.played'] ? JSON.parse(storage['saint.games.played']) : {} };
}
const keep = x => ({ [KEY]: JSON.stringify(x) });

test('screen: with nothing saved and nothing sent, it is the same puzzle on every phone', { skip: CLUES.length < 60 && 'the clues are not in yet' }, async () => {
  const cross = makeCross(CLUES, dayNumber(TODAY));
  const first = P.currentClue(P.startPlay(cross));
  for (const phone of [{}, { width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true, data: 'offline' }]) {
    const { text, saved } = await open({}, 0, phone);
    assert.ok(text.includes(`${first.n} ${first.way}  ${first.clue}`), text.slice(0, 300));
    assert.equal(saved, null, 'looking is not playing');
  }
});

test('screen: the last letter finishes it, and the day is ticked off', async () => {
  const cross = makeCross(LIST, 31);
  let p = P.startPlay(cross);
  const last = P.cluesOf(cross).at(-1).squares.at(-1);
  p = { ...p, letters: [...cross.rows.join('')].map((l, at) => (at === last ? ' ' : l)).join(''), at: last, way: 'down' };
  // everything on the screen is pressed in turn: among it the keys, one of which is the right one
  const { text, saved, played } = await open(keep({ today: { day: TODAY, play: p }, more: null, on: 'today', used: [] }), 110);
  assert.deepEqual(played, { crossword: TODAY });
  assert.ok(P.isDone(P.readPlay(saved.today.play)));
  assert.equal(saved.today.day, TODAY);
  assert.ok(text.length > 0);
});

test('screen: a finished one, and another one after it', async () => {
  const play = { ...P.startPlay(makeCross(LIST, 31)), peeks: 2 };
  play.letters = play.cross.rows.join('');
  const before = { today: { day: TODAY, play }, more: null, on: 'today', used: [] };
  const first = await open(keep(before));
  // (what comes after today's own is there as well: src/games/After.tsx)
  for (const words of [P.praise(play.cross), P.onPeeks(2), 'Genesis 1:1', 'Share', 'Another one', 'Next: today\u2019s Manna']) assert.ok(first.text.includes(words), words);
  assert.ok(!first.text.includes('Q'), 'the keyboard has gone');
  assert.deepEqual(first.played, {}, 'it was ticked off when it was finished, not when it is looked at');

  const next = await open(keep(before), 8);
  assert.ok(next.did.includes('press "Another one"'), next.did.join());
  assert.equal(next.saved.on, 'more');
  const more = P.readPlay(next.saved.more);
  assert.ok(more && !P.isDone(more));
  assert.ok(next.text.includes('One more'), next.text.slice(0, 80));
  const had = new Set(all(play.cross).map(w => w.answer));
  assert.ok(!all(more.cross).some(w => had.has(w.answer)), 'with other answers');
  assert.ok(next.saved.used.length >= 14);
  // leaving and coming back keeps it, but a new day begins with the new day's own
  const back = await open({ [KEY]: JSON.stringify(next.saved) });
  assert.ok(back.text.includes('One more'));
  const later = { ...next.saved, today: { ...next.saved.today, day: '2026-12-13' } };
  assert.ok((await open(keep(later))).text.includes('Number 1, Medium'));
});

test('screen: the level stands under the title, a puzzle keeps its own, and on Hard there is no Help', async () => {
  const cross = makeCross(LIST, 31);
  const at = level => keep({ today: { day: TODAY, play: P.type(P.startPlay(cross, level), 'Q') }, more: null, on: 'today', used: [] });
  for (const [level, name, help] of [['easy', 'Easy', true], ['medium', 'Medium', true], ['hard', 'Hard', false]]) {
    for (const phone of [{}, { width: 320, height: 568, top: 20, bottom: 0 }]) {
      // (what is remembered for the next puzzle is another level: this one has begun, and stays what it is)
      const { text } = await open({ ...at(level), [`${KEY}.level`]: JSON.stringify(level === 'hard' ? 'easy' : 'hard') }, 0, phone);
      assert.ok(text.includes(name), `${level}: ${text.slice(0, 120)}`);
      assert.equal(text.includes('Help'), help, level);
    }
  }
  // one that has not begun takes the level that is remembered
  const fresh = await open({ [`${KEY}.level`]: '"easy"' });
  assert.ok(fresh.text.includes('Easy'));
  assert.equal(fresh.saved, null, 'and looking is still not playing');
  const tried = await open({}, 5);
  assert.ok(tried.did.some(d => /Number 1, Medium\. Change how hard it is/.test(d)), tried.did.join());
});

test('screen: each level can be picked before the first letter, and after it only the easier ones', async () => {
  const cross = makeCross(LIST, 31);
  const picks = async play => {
    const w = makeWorld({ name: 'phone', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: true, questsDone: 1, event: false, data: 'empty', tiny: true, storage: {} });
    const got = [];
    const { LevelPanel } = w.load(path.join(root, 'src/games/cross/Panels.tsx'));
    await atHour(8, () => w.mount('levels', w.React.createElement(LevelPanel, { play, height: 240, onPick: l => got.push(l), onClose: () => got.push('close') }), { presses: 6 }));
    assert.deepEqual(w.problems, [], w.problems.join('\n'));
    return [...new Set(got)].sort();
  };
  assert.deepEqual(await picks(P.startPlay(cross)), ['close', 'easy', 'hard']);
  assert.deepEqual(await picks(P.startPlay(cross, 'hard')), ['close', 'easy', 'medium']);
  assert.deepEqual(await picks(P.type(P.startPlay(cross, 'hard'), 'Q')), ['close', 'easy', 'medium']);
  assert.deepEqual(await picks(P.type(P.startPlay(cross), 'Q')), ['close', 'easy'], 'not harder in the middle');
  assert.deepEqual(await picks(P.type(P.startPlay(cross, 'easy'), 'Q')), ['close']);
});

test('screen: on Hard a full puzzle that is not right says so, also when it is opened again the next time', async () => {
  const cross = makeCross(LIST, 31);
  const right = cross.rows.join('');
  const at = [...right].findIndex(l => l !== '.');
  const wrong = { ...P.startPlay(cross, 'hard'), letters: right.slice(0, at) + (right[at] === 'Q' ? 'X' : 'Q') + right.slice(at + 1) };
  const { text } = await open(keep({ today: { day: TODAY, play: wrong }, more: null, on: 'today', used: [] }));
  assert.ok(text.includes(P.onFull('hard')), text.slice(0, 300));
  const half = P.type(P.startPlay(cross, 'hard'), 'Q');
  assert.ok(!(await open(keep({ today: { day: TODAY, play: half }, more: null, on: 'today', used: [] }))).text.includes('something isn'));
});

test('screen: what an older build left behind does no harm', async () => {
  for (const junk of ['{', 'null', '[]', '{"today":{"day":"2026-12-14","play":{"cross":{"rows":[]}}}}', '7']) assert.ok((await open({ [KEY]: junk }, 3)).text.includes('Crossword'));
});
