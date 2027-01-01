// Manna: how a guess is marked, what a guess may be, what is read back from the phone, what is shared and which word
// comes next (src/games/manna/rules.ts and guesses.ts), and today's card on the Quests page.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');

const M = load('src/games/manna/rules.ts');
const G = load('src/games/manna/guesses.ts');
const { WORDS } = load('src/games/packs/word.ts');
const { puzzleNumber } = load('src/games/day.ts');

const again = v => JSON.parse(JSON.stringify(v));
const LINK = 'https://apps.apple.com/app/id6742437524';
const item = word => ({ word, ref: 'Psalm 23:1', text: `Here is ${word} in a verse.`, hint: 'A nudge.' });
/** A round with these guesses sent. */
const round = (word, rows, day = '2027-01-12') => ({ ...M.begin(item(word), day), rows });
const marks = (guess, word) => M.score(guess, word).map(m => ({ right: 'R', near: 'n', no: '.' })[m]).join('');

/* ------------------------------ marking a guess ------------------------------ */

test('marks: a letter is lit no more often than the word has it', () => {
  // the last E is in its place, and "grace" has no other
  assert.equal(marks('geese', 'grace'), 'R...R');
  // two Es: the one in its place, and then the first of the others
  assert.equal(marks('geese', 'sheep'), '.nRn.');
  assert.equal(marks('sheep', 'geese'), 'n.Rn.');
  assert.equal(marks('grace', 'grace'), 'RRRRR');
  assert.equal(marks('thine', 'crowd'), '.....');
  assert.equal(marks('sears', 'grass'), 'n.RnR');
  // one L in the word, two in the guess: the one in its place wins even though the other comes first
  assert.equal(marks('llama', 'flood'), '.R...');
  // the same letter five times
  assert.equal(marks('eeeee', 'sheep'), '..RR.');
  assert.equal(marks('allay', 'daily'), 'nn..R');
});

test('marks: whatever the guess, the lit letters are the ones the two words share', () => {
  const some = WORDS.map(w => w.word).concat(['geese', 'llama', 'eerie', 'mamma', 'sassy', 'allay']);
  for (const word of some) {
    for (const guess of some) {
      const got = M.score(guess, word);
      assert.equal(got.length, 5);
      for (const letter of new Set(guess)) {
        const inWord = [...word].filter(x => x === letter).length;
        const inGuess = [...guess].filter(x => x === letter).length;
        const lit = [...guess].filter((x, i) => x === letter && got[i] !== 'no').length;
        assert.equal(lit, Math.min(inWord, inGuess), `${guess} for ${word}: ${letter}`);
      }
      [...guess].forEach((x, i) => assert.equal(got[i] === 'right', x === word[i], `${guess} for ${word}, place ${i + 1}`));
      // and of two alike, the earlier one is lit first
      [...guess].forEach((x, i) => {
        if (got[i] === 'no') for (let j = i + 1; j < 5; j++) assert.ok(guess[j] !== x || got[j] !== 'near', `${guess} for ${word} lights a later ${x} and not the one before it`);
      });
    }
  }
});

test('the keyboard shows the best each letter has done, in any order', () => {
  assert.deepEqual(M.keyMarks([], 'grace'), {});
  assert.deepEqual(M.keyMarks(['geese'], 'grace'), { g: 'right', e: 'right', s: 'no' });
  const near = { l: 'no', i: 'no', g: 'near', h: 'no', t: 'no' };
  assert.deepEqual(M.keyMarks(['light'], 'grace'), near);
  assert.equal(M.keyMarks(['light', 'graze'], 'grace').g, 'right');
  assert.equal(M.keyMarks(['graze', 'light'], 'grace').g, 'right', 'what is known is never forgotten');
});

test('a row is read out letter by letter, and says it without colours', () => {
  assert.equal(M.sayRow('geese', 'grace'), 'G, right place. E, one too many. E, one too many. S, not in the word. E, right place.');
  assert.equal(M.sayRow('light', 'grace').split('. ')[2], 'G, somewhere else in the word');
});

/* ------------------------------ what may be guessed ------------------------------ */

test('guesses: thousands of words, each five small letters, in order and once', () => {
  assert.ok(Number.isInteger(G.GUESS_COUNT), 'the list is not a whole number of words long');
  assert.ok(G.GUESS_COUNT > 12000 && G.GUESS_COUNT < 15000, `${G.GUESS_COUNT} words`);
  let before = '';
  for (let i = 0; i < G.GUESS_COUNT; i++) {
    const w = G.guessAt(i);
    assert.match(w, /^[a-z]{5}$/, `number ${i} is "${w}"`);
    assert.ok(w > before, `"${w}" comes after "${before}"`);
    before = w;
  }
});

test('guesses: every word in the list is found, the Bible\u2019s own among them, and nothing else is', () => {
  for (let i = 0; i < G.GUESS_COUNT; i++) assert.ok(G.knows(G.guessAt(i)), G.guessAt(i));
  for (const w of ['thine', 'saith', 'shalt', 'mercy', 'manna', 'moses', 'jesus', 'sheba', 'geese', 'asses', 'aahed', 'zymic']) assert.ok(G.knows(w), w);
  for (const w of ['zzzzz', 'aaaaa', 'qwert', 'grac', 'graces', 'GRACE', 'gr ce', '', 'gr\u00e2ce', '12345']) assert.ok(!G.knows(w), w);
});

test('guesses: the words from the packs and from the server are always taken', () => {
  for (const w of WORDS) assert.ok(G.knows(w.word, WORDS), w.word);
  assert.ok(!G.knows('zyxwv'));
  assert.ok(G.knows('zyxwv', [{ word: 'zyxwv' }]), 'a word only the server knows');
  assert.equal(M.trouble({ ...round('zyxwv', []), typing: 'zyxwv' }, () => false), null, 'the day\u2019s own word can always be sent');
});

// The first ten figures of sha256('manna:' + word) for the 232 slurs and crude words that were left out of the list when
// it was made, so that they can be looked for without being written here.
const LEFT_OUT = `
014e69d0dc 01d872544b 031aef95d8 041053484f 04197ddbfb 045981ff68 059a5518b6 05ddeb7cd0 06a931fdef 092265930d
0c2fae9c46 0c841f337f 0d780c0251 0e593d1941 10c114120a 1203ec158c 16852ab236 169ecc9b8d 186ef0fee1 18e997341b
1931b105da 1aec7240b9 1da73c43f9 20864ffd66 20a1d23343 22b6d74414 240a9d79e7 24c810f5ac 2560a0a433 259185ed5e
25a1f94839 2773a85aab 27c8eb0bfa 284ab4f462 28d1a157e3 29f43dbc5b 2c7e75cbc9 30d810ed6a 3133404970 31dfd94fd7
35305fa527 36190b7300 37e872e2e6 38824fb3e0 3a23178d25 3a2cfc1ee5 3a71c101ac 3f4375956f 3fa1d41687 3fdec906ed
40aaa59d04 40ae91d49e 41062095cf 43dc0e0888 43e1932dc5 4561366b62 474d6eebe4 478d8c0eb0 47c4165acd 4811a71eee
48336a4dfd 4aa8ee98be 4af6812fd7 4b783ec5e2 4ba375da97 4d9471fe4e 500e01caf9 534d65c739 5766dfa320 5770b1a4ec
587697b2ff 5a539b8a61 5a5b48a944 5a7c4d6bf8 5aad9ed5fa 5b6fc92694 5c40423fa4 5d995e75e8 5e1298246a 5fe3ca7b20
5ff1f2214f 601608f2c0 60ea5f9459 61a5734ab0 649c6c4c0a 6613e6cf8a 66176b78fa 667d10c08f 66d6b65720 68cc28b216
68d7bf3c50 6b51952b01 6b80da27fa 6bc28745d7 6c7b68d049 6d8a2c8615 7440e17f35 76cfac491f 7717798540 7740e43000
78e71f68a0 79d42225f4 7a37d45313 7b40e4f0d3 7c5a50f02c 7caad884c2 7d4907e6c4 7dd1be64c2 7f387a84f8 825db6338f
837e5102e7 83ad022509 852507336c 85d009f19a 870eb0034d 87a91bcf41 87db115365 8965719738 8acf489a4b 8bf18e08c0
8c2858077e 8c36fd5644 8c7d56bdec 8d66e3f4b5 90cd9cb047 91cc0c33b8 92b292424a 9311c5313b 95a655a9e9 967cc117e3
98e15c76cc 9909a802bf 99c4182958 9a477d2435 9b64217ce5 9bb1f4a7e0 9c3374187a 9c98be2586 9cac39c82f 9ce713921f
9e1dd54ce5 9ef1689f8f 9fdf271036 a162284caf a168777e02 a2bff79466 a41d6e83e2 a46da889b4 a46e26b7de a4e8f10ef3
a51972bfd7 a56dc6a940 a584171332 a61c3e691b a658f4c048 a669c546cc a9968d49a2 a9dd1674be aa8dafd827 ab33b4958f
abb91806e6 abcbd7b5e4 ac5acc3cf1 ac826d3b9e ade54885f4 b1cc554008 b3918e0dba b392502aed b4098d38c0 b456abdcb8
b56826fb67 b5a9cf7cf2 b777679583 b843259cd9 b88a66092a ba6459b095 ba9a82dc5b bdf1338834 bf96bb3706 c0a0e934df
c419f91aa9 c4979109c8 c505165c74 c6a2fdce7f c7be8b205c c86316f210 c8a0fef4f0 c8a6f3edcb c99bb74623 c9bccd2c34
c9ed020921 cb9d9dd6db cbe06086e9 cdcdfb4fed ce1c277c00 d09d66d37f d0b00a0df7 d0f6925377 d0f95e74d4 d455a1f569
d4dd9bed7c d5143601d8 d6d0600702 d8b9ed0bcd d91c9ad216 d940bc1102 db18342d38 df8b985533 dfe8aed1ff e1d4505bf1
e2bc003db8 e4d18402c4 e4d3d20ab1 e55ed5079c e5dab4d635 e695ccf530 e77760a207 ec99fd164c f02f2ac5fa f17a03cefb
f2500183e3 f44880a2f4 f597859dad f59e401b72 f5d0bc8c8d f69757234b f828f2a74a fa99a67ac2 fc1e0ea619 fc5bb04091
fdafdf1fa5 fefe5d3a44
`.trim().split(/\s+/);
test('guesses: no slur or crude word is in the list, or in the packs', () => {
  assert.ok(LEFT_OUT.length > 200);
  const print = w => createHash('sha256').update(`manna:${w}`).digest('hex').slice(0, 10);
  const bad = new Set(LEFT_OUT);
  const all = Array.from({ length: G.GUESS_COUNT }, (_, i) => G.guessAt(i)).concat(WORDS.map(w => w.word));
  assert.deepEqual(all.filter(w => bad.has(print(w))), []);
});

test('the words of the pack: five letters, each once, and standing whole in their verse, where they can be lit', () => {
  const seen = new Set();
  for (const w of WORDS) {
    assert.match(w.word, /^[a-z]{5}$/);
    assert.ok(!seen.has(w.word), `${w.word} is in twice`);
    seen.add(w.word);
    // the same way Verse in src/games/ui.tsx takes a verse apart
    assert.ok(w.text.split(/([A-Za-z]+(?:\u2019[a-z]+)?)/).some(p => p.toLowerCase() === w.word), `${w.word} would not light up in ${w.ref}`);
    assert.ok(w.hint && w.hint.length <= 90, `${w.word}: the hint is ${w.hint.length} letters`);
    assert.ok(!w.hint.toLowerCase().includes(w.word), `${w.word} is in its own hint`);
  }
});

/* ------------------------------ a round ------------------------------ */

const type = (r, word) => [...word].reduce((a, letter) => M.typed(a, letter), r);

test('a round: typing, rubbing out and sending', () => {
  let r = M.begin(item('grace'), '2027-01-12');
  r = type(r, 'lighter');
  assert.equal(r.typing, 'light', 'a sixth letter has nowhere to go');
  assert.equal(M.typed(r, 'x'), r, 'and changes nothing at all');
  assert.equal(M.typed(M.begin(item('grace')), '?').typing, '');
  assert.equal(M.rubbed(r).typing, 'ligh');
  assert.equal(M.rubbed(M.begin(item('grace'))).typing, '');
  r = M.sent(r);
  assert.deepEqual([r.rows, r.typing], [['light'], '']);
  assert.equal(M.sent(type(r, 'gr')).rows.length, 1, 'a short word is not sent');
  const won = M.sent(type(r, 'grace'));
  assert.ok(M.isWon(won) && M.isOver(won));
  assert.equal(M.typed(won, 'a'), won, 'nothing more is typed once it is over');
  assert.equal(M.sent({ ...won, typing: 'light' }).rows.length, 2);
});

test('a round: a word that can\u2019t be sent costs no try, and your pal says why', () => {
  const r = round('grace', ['light']);
  const knows = w => G.knows(w);
  assert.equal(M.trouble(type(r, 'gra'), knows), 'short');
  assert.equal(M.trouble(type(r, 'light'), knows), 'again');
  assert.equal(M.trouble(type(r, 'zzzzz'), knows), 'unknown');
  assert.equal(M.trouble(type(r, 'geese'), knows), null);
  assert.equal(M.TROUBLE.unknown, 'Not a word I know');
});

test('a round: six wrong guesses end it, and the sixth can still be the right one', () => {
  const five = ['light', 'crown', 'sheep', 'plant', 'stone'];
  assert.ok(!M.isOver(round('grace', five)));
  const lost = round('grace', [...five, 'flood']);
  assert.ok(M.isOver(lost) && !M.isWon(lost));
  const won = round('grace', [...five, 'grace']);
  assert.ok(M.isOver(won) && M.isWon(won));
});

test('the hint is offered after three tries, or after two in a row that found nothing', () => {
  assert.ok(!M.nudgeDue(round('grace', [])));
  assert.ok(!M.nudgeDue(round('grace', ['light', 'crown'])), 'two tries that found something');
  assert.ok(M.nudgeDue(round('grace', ['light', 'crown', 'plant'])));
  assert.ok(!M.nudgeDue(round('grace', ['pious'])), 'one try that found nothing');
  assert.ok(M.nudgeDue(round('grace', ['pious', 'humid'])), 'two in a row');
  assert.ok(!M.nudgeDue(round('grace', ['light', 'humid'])));
  assert.ok(!M.nudgeDue(round('grace', ['light', 'crown', 'grace'])), 'not once it is over');
  const mute = round('grace', ['light', 'crown', 'plant']);
  assert.ok(!M.nudgeDue({ ...mute, item: { ...mute.item, hint: '' } }), 'and not when there is none');
});

test('today\u2019s round: what was begun stays, and a word that has not been guessed at can still be swapped', () => {
  const day = '2027-01-12';
  const fresh = M.roundFor(null, item('grace'), day);
  assert.deepEqual([fresh.day, fresh.item.word, fresh.rows], [day, 'grace', []]);
  assert.equal(M.roundFor(null, null, day), null);
  // yesterday's is yesterday's
  assert.deepEqual(M.roundFor(round('sheep', ['light'], '2027-01-11'), item('grace'), day).rows, []);
  // begun: the word is the one it was, whatever comes from the server
  const begun = round('sheep', ['light'], day);
  assert.equal(M.roundFor(begun, item('grace'), day), begun);
  assert.equal(M.roundFor(begun, null, day), begun);
  // only typed: the server's word, and the letters stay
  const typing = { ...round('sheep', [], day), typing: 'li' };
  assert.deepEqual([M.roundFor(typing, item('grace'), day).item.word, M.roundFor(typing, item('grace'), day).typing], ['grace', 'li']);
});

/* ------------------------------ easy, medium, hard ------------------------------ */

const LEVELS = ['easy', 'medium', 'hard'];
const at = (r, level) => ({ ...r, level });
const all = () => true;

test('levels: Medium is the game as it was, and so is every word saved before there were levels', () => {
  const r = M.begin(item('grace'), '2027-01-12');
  assert.equal(r.level, 'medium');
  assert.deepEqual([M.given(r), M.rowNow(type(r, 'li')), M.owed(type(round('grace', ['crane']), 'light'))], ['', 'li', null]);
  const old = again({ ...round('grace', ['light', 'crane']), typing: 'gr', nudged: true });
  delete old.level;
  assert.deepEqual(M.readRound(old), { ...round('grace', ['light', 'crane']), typing: 'gr', nudged: true, level: 'medium' });
  assert.equal(M.readRound({ ...old, level: 'impossible' }).level, 'medium');
  // the help comes when it always did
  assert.deepEqual([[], ['light', 'crown'], ['light', 'crown', 'plant']].map(rows => M.helpNow(round('grace', rows))), [null, null, 'nudge']);
  assert.equal(M.helpNow({ ...round('grace', ['light', 'crown', 'plant']), nudged: true }), 'hint');
});

test('levels: Easy puts the first letter in each row, and the hint is there from the start', () => {
  const start = M.begin(item('grace'), '2027-01-12', 'easy');
  assert.deepEqual([M.given(start), M.rowNow(start), M.helpNow(start)], ['g', 'g', 'hint']);
  assert.equal(M.rubbed(start), start, 'the given letter can\u2019t be rubbed out');
  const r = type(start, 'lightly');
  assert.deepEqual([r.typing, M.rowNow(r), M.isFull(r)], ['ligh', 'gligh', true], 'there is room for four more');
  assert.equal(M.trouble(type(start, 'rac'), all), 'short');
  const one = M.sent(type(start, 'reat'));
  assert.deepEqual([one.rows, one.typing, M.rowNow(one)], [['great'], '', 'g']);
  const won = M.sent(type(one, 'race'));
  assert.ok(M.isWon(won) && M.isOver(won));
  assert.equal(M.rowNow(won), '', 'nothing is waiting once it is over');
  assert.deepEqual(M.readRound(again({ ...one, typing: 'rac' })), { ...one, typing: 'rac' });
  assert.equal(M.readRound(again({ ...one, typing: 'racer' })).typing, 'race');
  // typing the whole word anyway: the letter that is there is not put in twice
  assert.ok(M.isThere(start, 'g') && !M.isThere(start, 'r') && !M.isThere(type(start, 'r'), 'g') && !M.isThere(at(start, 'medium'), 'g'));
});

test('levels: Hard wants every letter that was found, and says which one is missing', () => {
  const r = (word, rows, now) => type(at(round(word, rows), 'hard'), now);
  const says = (...a) => M.troubleWords(r(...a), 'owed');
  assert.equal(M.trouble(r('grace', ['crane'], 'light'), all), 'owed');
  assert.equal(says('grace', ['crane'], 'light'), 'The second letter is R');
  assert.equal(says('grace', ['crane'], 'broke'), 'The third letter is A');
  assert.equal(says('grace', ['crane'], 'brake'), 'It has a C in it');
  assert.equal(M.trouble(r('grace', ['crane'], 'trace'), all), null);
  assert.equal(says('sheep', ['geese'], 'shelf'), 'It has two Es in it');
  assert.equal(says('light', ['eight', 'night'], 'tight'.replace('t', 'f')), '', 'nothing is missing');
  assert.equal(says('grace', ['extra'], 'light'), 'It has an E in it');
  assert.equal(says('grace', ['plume'], 'light'), 'The last letter is E');
  // a letter that was one too many is not asked for twice
  assert.equal(M.trouble(r('grace', ['geese'], 'glide'), all), null);
  assert.equal(M.trouble(r('grace', ['crane'], 'grace'), all), null, 'the word itself can always be sent');
  assert.equal(M.trouble(r('grace', ['crane'], 'zzzzz'), () => false), 'unknown', 'what is no word at all comes first');
  // no hint; whoever is stuck is offered an easier game instead
  assert.equal(M.helpNow(at(round('grace', ['light', 'crown', 'plant']), 'hard')), 'easier');
  assert.equal(M.helpNow(at(round('grace', ['light', 'crown', 'plant']), 'medium')), 'nudge');
});

test('levels: a word that has begun can get easier, and never harder', () => {
  const hard = { ...at(round('grace', ['crane', 'trace']), 'hard'), typing: 'li' };
  assert.deepEqual(LEVELS.map(l => M.shutLevels(at(hard, l)).join()), ['medium,hard', 'hard', '']);
  const medium = M.atLevel(hard, 'medium');
  assert.deepEqual([medium.level, medium.rows, medium.typing], ['medium', hard.rows, 'li'], 'nothing is lost');
  assert.equal(M.trouble(type(medium, 'ght'), all), null, 'and the letters need not be used any more');
  const easy = M.atLevel(medium, 'easy');
  assert.deepEqual([easy.level, easy.rows, easy.typing, M.rowNow(easy)], ['easy', hard.rows, '', 'g']);
  assert.equal(M.atLevel(easy, 'hard'), easy);
  assert.equal(M.atLevel(medium, 'hard'), medium);
  // before the first guess it is a free choice, and today\u2019s word takes the one that is set
  const fresh = M.begin(item('grace'), '2027-01-12', 'easy');
  assert.equal(M.atLevel(fresh, 'hard').level, 'hard');
  assert.equal(M.roundFor(null, item('grace'), '2027-01-12', 'hard').level, 'hard');
  assert.equal(M.roundFor({ ...fresh, typing: 'rac' }, item('grace'), '2027-01-12', 'hard').typing, '');
  assert.equal(M.roundFor(hard, item('sheep'), hard.day, 'easy'), hard, 'one that has begun keeps its own');
  const over = at(round('grace', ['grace']), 'hard');
  assert.equal(M.atLevel(over, 'easy'), over);
});

test('levels: each can be won and lost, by somebody who only ever sends what the page would take', () => {
  const words = [...new Set(WORDS.map(w => w.word).concat(['light', 'crane', 'stone', 'pudgy', 'flimb', 'whelk', 'might', 'night', 'fight', 'right', 'tight', 'sight', 'eight']))];
  const send = (r, word) => {
    const ready = type(r, word.slice(M.given(r).length));
    return M.trouble(ready, all) ? null : M.sent(ready);
  };
  const tries = {};
  for (const level of LEVELS) {
    let won = 0;
    for (const w of WORDS) {
      // guesses what still fits with all it has seen
      let r = M.begin(w, '2027-01-12', level);
      while (!M.isOver(r)) {
        const fits = words.filter(x => x.startsWith(M.given(r)) && !r.rows.includes(x) && r.rows.every(row => M.score(row, w.word).join() === M.score(row, x).join()));
        r = send(r, fits[(w.word.charCodeAt(1) + r.rows.length * 7) % fits.length]);
        assert.ok(r, `${level}: a word that fits what is known is always taken`);
      }
      if (M.isWon(r)) won += 1;
      tries[level] = (tries[level] ?? 0) + r.rows.length;
    }
    assert.ok(won / WORDS.length > 0.95, `${level}: only ${won} of ${WORDS.length} found`);
    // and it can get away
    let lost = M.begin(item('light'), '2027-01-12', level);
    for (const word of level === 'easy' ? ['lodge', 'lemon', 'lapse', 'lucky', 'llama', 'lover'] : ['might', 'night', 'fight', 'right', 'tight', 'sight']) lost = send(lost, word);
    assert.ok(M.isOver(lost) && !M.isWon(lost), `${level} can\u2019t be lost`);
  }
  assert.ok(tries.easy < tries.medium, 'Easy takes fewer tries');
});

test('levels: what is said about them is true, short, and in the shared words', () => {
  for (const l of LEVELS) assert.ok(M.LEVEL_SAYS[l].length <= 40 && /\.$/.test(M.LEVEL_SAYS[l]), M.LEVEL_SAYS[l]);
  const first = level => M.shareText(at(round('grace', ['light', 'grace']), level), 12, LINK).split('\n')[0];
  assert.deepEqual(LEVELS.map(first), ['Manna 12, Easy, in 2 tries', 'Manna 12, in 2 tries', 'Manna 12, Hard, in 2 tries']);
  assert.equal(M.shareText(at(round('grace', ['grace'], ''), 'hard'), 12, LINK).split('\n')[0], 'A second helping of Manna, Hard, in 1 try');
  const head = level => M.verdict(at(round('grace', ['light', 'grace']), level)).head;
  assert.deepEqual(LEVELS.map(head), ['Two tries.', 'Two tries.', 'Two tries, on Hard.']);
  assert.equal(M.verdict(at(round('grace', ['light', 'crown', 'sheep', 'plant', 'stone', 'flood']), 'hard')).head, 'The word was GRACE.');
});

/* ------------------------------ read back from the phone ------------------------------ */

test('saved: a round in the middle comes back as it was, letters and all', () => {
  const r = { ...round('grace', ['light', 'crane']), typing: 'gra', nudged: true };
  assert.deepEqual(M.readRound(again(r)), r);
  const extra = { ...round('grace', ['light'], ''), typing: 'g' };
  assert.deepEqual(M.readRound(again(extra)), extra);
});

test('saved: rubbish is no round, and rubbish inside one is dropped', () => {
  const r = round('grace', ['light']);
  for (const junk of [null, undefined, 7, 'x', [], {}, { item: null }, { ...r, item: { word: 'grace' } }, { ...r, item: { ...r.item, word: 'GRACE' } }, { ...r, item: { ...r.item, word: 'graces' } }, { ...r, item: { ...r.item, text: 4 } }, { ...r, item: { ...r.item, ref: '' } }, { ...r, day: 'today' }, { ...r, day: 20270112 }, { ...r, day: undefined }, { ...r, day: '2027-13-45' }]) {
    assert.equal(M.readRound(junk), null, JSON.stringify(junk));
  }
  const odd = M.readRound({ ...r, rows: ['light', 7, null, 'LIGHT', 'li', 'crane', {}], typing: 'g7R a!', nudged: 'yes', more: 1 });
  assert.deepEqual(odd, { day: r.day, item: r.item, rows: ['light', 'crane'], typing: 'ga', nudged: false, level: 'medium' });
  assert.deepEqual(M.readRound({ ...r, rows: 'light', typing: 9 }).rows, []);
  // nothing after the right word, no seventh row, and nothing typed once it is over
  assert.deepEqual(M.readRound({ ...r, rows: ['light', 'grace', 'crane'], typing: 'abc' }), { ...r, rows: ['light', 'grace'] });
  const long = M.readRound({ ...r, rows: ['light', 'crown', 'sheep', 'plant', 'stone', 'flood', 'grace'], typing: 'abc' });
  assert.deepEqual([long.rows.length, long.typing, M.isWon(long)], [6, '', false]);
  assert.equal(M.readRound({ ...r, item: { ...r.item, hint: 3 } }).item.hint, '');
  assert.equal(M.readRound({ ...r, typing: 'abcdefgh' }).typing, 'abcde');
});

test('saved: the basket reads back safely, and only found words are counted', () => {
  const empty = { seen: false, gathered: 0, used: [] };
  for (const junk of [null, 3, 'x', [], {}, { seen: 'yes', gathered: 'many', used: 'all' }, { gathered: -4 }, { gathered: NaN }, { used: [1, null, 'toolong', 'GRACE'] }]) assert.deepEqual(M.readBasket(junk), empty, JSON.stringify(junk));
  assert.deepEqual(M.readBasket({ seen: true, gathered: 12.7, used: ['grace', 'grace', 'sheep'] }), { seen: true, gathered: 12, used: ['grace', 'sheep'] });

  const found = M.gather({ seen: true, gathered: 3, used: ['sheep'] }, round('grace', ['light', 'grace']));
  assert.deepEqual(found, { seen: true, gathered: 4, used: ['sheep', 'grace'] });
  const missed = M.gather(found, round('crown', ['light', 'plant', 'sheep', 'stone', 'flood', 'geese']));
  assert.deepEqual(missed, { seen: true, gathered: 4, used: ['sheep', 'grace', 'crown'] }, 'missing one takes nothing away');
  assert.equal(M.gather(missed, round('grace', ['grace'])).used.length, 3, 'a word is not written down twice');
});

test('saved: the keys are the ones the rest of the games use', () => {
  const saved = load('src/games/saved.ts');
  assert.deepEqual({ ...M.KEEP }, { today: saved.keyOf('manna', 'today'), more: saved.keyOf('manna', 'more'), basket: saved.keyOf('manna') });
});

/* ------------------------------ gather another ------------------------------ */

test('gather another: every word once before any comes again, and never the one just played', () => {
  const pool = ['grace', 'sheep', 'crown', 'light', 'stone', 'flood', 'plant', 'mercy'].map(item);
  for (const at of [0, 0.37, 0.999, 1, -1]) {
    let used = ['grace']; // today's
    let just = 'grace';
    for (let pass = 0; pass < 3; pass++) {
      const seen = new Set(pass ? [just] : ['grace']);
      while (seen.size < pool.length) {
        const next = M.nextWord(pool, used, just, [], at);
        assert.notEqual(next.item.word, just);
        assert.ok(!seen.has(next.item.word), `${next.item.word} came again after ${seen.size} of ${pool.length}`);
        seen.add(next.item.word);
        just = next.item.word;
        used = [...new Set([...next.used, just])];
      }
      assert.equal(used.length, pool.length);
    }
  }
});

test('gather another: coming days\u2019 words are kept for their day while there are others', () => {
  const pool = ['grace', 'sheep', 'crown', 'light'].map(item);
  const got = M.nextWord(pool, ['grace'], 'grace', ['sheep', 'crown'], 0);
  assert.equal(got.item.word, 'light');
  assert.equal(M.nextWord(pool, ['grace', 'light'], 'light', ['sheep', 'crown'], 0).item.word, 'sheep', 'but it never runs dry');
  // nothing to play but the one just played, or nothing at all
  assert.equal(M.nextWord([item('grace')], [], 'grace', [], 0), null);
  assert.equal(M.nextWord([], [], 'grace', [], 0), null);
  assert.equal(M.nextWord(pool, [], '', [], 0.5).item.word, 'crown');
});

test('days: the one after, and how long until midnight', () => {
  assert.equal(M.dayAfter('2026-12-31', 1), '2027-01-01');
  assert.equal(M.dayAfter('2028-02-28', 1), '2028-02-29');
  assert.equal(M.dayAfter('2027-03-13', 2), '2027-03-15', 'the clocks going forward make no difference');
  assert.equal(M.untilMidnight(new Date(2027, 0, 12, 23, 59, 30)), 30000);
  assert.equal(M.untilMidnight(new Date(2027, 0, 12)), 86400000);
});

/* ------------------------------ what is said and shared ------------------------------ */

test('sharing: hearts for how it went, and where to get the app', () => {
  const won = M.shareText(round('grace', ['light', 'crane', 'graze', 'grace']), 12, LINK);
  assert.equal(won, ['Manna 12, in 4 tries', '\u{1F90D}\u{1F90D}\u{1F499}\u{1F90D}\u{1F90D}', '\u{1F499}\u{1F49B}\u{1F49B}\u{1F90D}\u{1F49B}', '\u{1F49B}\u{1F49B}\u{1F49B}\u{1F90D}\u{1F49B}', '\u{1F49B}\u{1F49B}\u{1F49B}\u{1F49B}\u{1F49B}', '', 'A new Bible word each morning. Can you find it?', LINK].join('\n'));
  assert.ok(M.shareText(round('grace', ['grace']), 1, LINK).startsWith('Manna 1, in 1 try\n'));
  const lost = M.shareText(round('grace', ['light', 'crown', 'sheep', 'plant', 'stone', 'flood']), 12, LINK);
  assert.ok(lost.startsWith('Manna 12, and it got away\n'));
  assert.equal(lost.split('\n').filter(l => /^[\u{1F90D}\u{1F499}\u{1F49B}]+$/u.test(l)).length, 6);
  assert.ok(M.shareText(round('grace', ['grace'], ''), 12, LINK).startsWith('A second helping of Manna, in 1 try\n'), 'one gathered after today\u2019s has no number');
  assert.equal(puzzleNumber('2027-01-12'), 12);
});

test('sharing: never the word, never the verse, never the hint', () => {
  // Every word of five letters in the message but the game's own name: none of them is in the King James Bible, so
  // none of them can ever be a day's word.
  const plain = M.shareText(round('grace', ['light', 'grace']), 12, '').toLowerCase();
  assert.deepEqual([...new Set(plain.match(/\b[a-z]{5}\b/g))].sort(), ['bible', 'manna', 'tries']);
  for (const w of WORDS) {
    for (const rows of [[w.word], ['light', 'crown', 'sheep', 'plant', 'stone', 'flood'].filter(x => x !== w.word)]) {
      for (const day of ['2027-01-12', '']) {
        // (the address is left out: "apple" is a word in the pack, and apps.apple.com is where the app is)
        const text = M.shareText({ ...M.begin(w, day), rows }, 12, '').toLowerCase();
        if (w.word !== 'manna') assert.ok(!text.includes(w.word), `${w.word} is in the message`);
        assert.ok(!text.includes(w.ref.toLowerCase()) && !text.includes(w.text.toLowerCase().slice(0, 20)) && !text.includes(w.hint.toLowerCase()), w.word);
        for (const row of rows) if (row !== 'manna') assert.ok(!text.includes(row), `the guess ${row} is in the message`);
      }
    }
  }
});

test('the last words: one for each number of tries, always the same for the same round, and nobody is told off', () => {
  assert.equal(M.WIN_LINES.length, M.TRIES);
  const all = [...M.WIN_LINES.flat(), ...M.LOSE_LINES];
  assert.equal(new Set(all).size, all.length);
  for (const line of all) {
    assert.ok(line.length <= 60, `"${line}" is long`);
    assert.ok(/[.?)]$/.test(line) && !/!|lose|lost it|fail|wrong|streak|sorry/i.test(line), line);
  }
  const won = round('grace', ['light', 'crane', 'grace']);
  assert.equal(M.verdict(won).head, 'Three tries.');
  assert.ok(M.WIN_LINES[2].includes(M.verdict(won).line));
  assert.deepEqual(M.verdict(won), M.verdict(again(won)));
  const lost = M.verdict(round('grace', ['light', 'crown', 'sheep', 'plant', 'stone', 'flood']));
  assert.equal(lost.head, 'The word was GRACE.');
  assert.ok(M.LOSE_LINES.includes(lost.line));
  assert.equal(M.countLine(0, false), '');
  assert.equal(M.countLine(1, true), 'Your very first word gathered.');
  assert.equal(M.countLine(1, false), 'One word gathered so far.');
  assert.equal(M.countLine(1200, true), '1,200 words gathered so far.');
});

test('what your pal says about a guess: seldom, and never the word', () => {
  assert.equal(M.remark(round('grace', [])), null);
  assert.equal(M.remark(round('grace', ['light'])), null);
  assert.equal(M.remark(round('grace', ['graze'])), 'So close');
  assert.equal(M.remark(round('grace', ['pious'])), 'Well, that is good to know');
  assert.equal(M.remark(round('grace', ['light', 'crown', 'sheep', 'plant', 'stone'])), 'Last one. Take your time');
  assert.equal(M.remark(round('grace', ['light', 'grace'])), null, 'the last word is the page\u2019s');
  for (const w of WORDS) for (const guess of ['jesus', 'manna', 'graze', 'light', 'pious']) assert.ok(!(M.remark(round(w.word, [guess])) ?? '').toLowerCase().split(/\W+/).includes(w.word), w.word);
});

/* ------------------------------ room on the screen ------------------------------ */

test('the board fits: six rows of five, whatever room there is', () => {
  for (const [w, h] of [[272, 246], [280, 258], [312, 300], [342, 393], [382, 480], [720, 900]]) {
    const { tile, gap } = M.fit(w, h);
    assert.ok(Number.isInteger(tile) && tile >= 32, `${w} x ${h}: tiles of ${tile}`);
    assert.ok(tile * 6 + gap * 5 <= h && tile * 5 + gap * 4 <= w, `${w} x ${h}: ${tile} is too big`);
  }
  assert.ok(M.fit(0, 0).tile > 0, 'before anything has been measured');
  // where a row is, for the winning one to set out from: the board stands in the middle of its room
  const at = [0, 1, 2, 3, 4, 5].map(row => M.rowMiddle(400, { tile: 50, gap: 6 }, row));
  assert.deepEqual(at, [60, 116, 172, 228, 284, 340]);
  assert.equal((at[0] + at[5]) / 2, 200);
});

test('the choice of level: it lies over rows that are empty, and has the room it needs', () => {
  for (const [height, tile, gap] of [[381, 57, 6], [276, 39, 6], [260, 38, 4], [450, 68, 6], [252, 35, 6]]) {
    for (const needs of [87, 94, 121]) {
      const { top, height: tall } = M.choiceAt(height, { tile, gap }, needs);
      const foot = (height - tile * 6 - gap * 5) / 2;
      const rows = (top + gap / 2 - foot) / (tile + gap);
      assert.ok(Math.abs(rows - Math.round(rows)) < 1e-9 && rows >= 2, `${height}: it cuts through a row (${rows})`);
      assert.ok(tall >= needs - gap && Math.abs(top + tall - height) < 1e-9, `${height}: ${tall} for ${needs}`);
    }
  }
});

test('the picture: the title stands in the sky above the tents, and the board still has room under the ground', () => {
  // width, height, and the strips the clock and the home line take: an iPhone SE, a small Android, and every size since
  for (const [w, h, top, bottom] of [[375, 667, 20, 0], [360, 740, 24, 16], [375, 812, 50, 34], [390, 844, 47, 34], [393, 852, 59, 34], [402, 874, 62, 34], [412, 915, 36, 20], [430, 932, 59, 34], [820, 1180, 24, 20]]) {
    for (const grown of [1, 1.3]) {
      const on = `${w} x ${h}, words x ${grown}`;
      const { height, ground } = M.camp(w, top, grown);
      assert.ok(Number.isInteger(height) && height >= 220 && height <= 380, `${on}: ${height} tall`);
      const scale = Math.max(1, w / 390);
      const roofs = (139 + (height - 300) * 0.44) * scale;
      assert.ok(roofs >= top + 62 + 32 * grown, `${on}: the tents reach up into the title`);
      assert.ok(ground >= 40 && (w > 500 || ground <= 60), `${on}: the ground is ${ground} below the head`);
      // the keys, the words above them, and the head
      const room = h - bottom - 176 - (h < 700 ? 46 : 56) * grown - (top + 62 + 40 * grown) - ground;
      assert.ok(M.fit(w - 48, room - 8).tile >= 35, `${on}: tiles of ${M.fit(w - 48, room - 8).tile}`);
    }
  }
});

/* ------------------------------ today's card on the Quests page ------------------------------ */

// The screens are drawn with the stand-ins the Labs screens are tested with.
const { makeWorld, atHour } = require('./helpers/labsHarness.cjs');
const DAY = '2026-12-14';
/** The words on a screen at 8:20 on 14 December 2026, with this kept on the phone. */
async function seen(file, name, storage, presses = 0) {
  const w = makeWorld({ width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty', tiny: true, storage });
  const text = await atHour(8, async () => w.mount(name, w.React.createElement(w.load(path.join(root, file))[name]), { presses }));
  assert.deepEqual(w.problems, []);
  return text;
}
let given = ''; // what the store wrote down as the day's word
const page = async (storage, presses) => {
  const text = await seen('src/app/games/manna.tsx', 'default', storage, presses);
  given = storage['saint.games.content.today'] ?? given;
  return text;
};
const keep = (basket, today, more) => ({
  [M.KEEP.basket]: JSON.stringify({ seen: true, gathered: 4, used: [], ...basket }),
  ...(today ? { [M.KEEP.today]: JSON.stringify(today) } : {}),
  ...(more ? { [M.KEEP.more]: JSON.stringify(more) } : {}),
});

test('the page: how to play is shown on the first visit, and never again', async () => {
  const first = await page({});
  assert.match(first, /like manna\. Find it in six\u00a0tries\./);
  assert.match(first, /C is in the right place\. M is in the word, but somewhere else\./);
  assert.match(first, /Got it/);
  const storage = {};
  await page(storage, 40);
  assert.equal(JSON.parse(storage[M.KEEP.basket]).seen, true);
  assert.doesNotMatch(await page(storage), /Got it/);
  assert.match(await page({ [M.KEEP.basket]: 'x', [M.KEEP.today]: '[1,', [M.KEEP.more]: '7' }), /Got it/, 'rubbish on the phone is a first visit');
});

test('the page: a word left in the middle is there again, letters and all, and gives nothing away', async () => {
  const text = await page(keep({}, { ...round('grace', ['light', 'crown'], DAY), typing: 'gr' }));
  assert.match(text, /^\?Manna 1LIGHTCROWNGRQWERTY/, 'two tries: nothing under the board');
  assert.match(await page(keep({}, round('grace', ['light', 'crown', 'sheep'], DAY))), /SHEEPA little nudgeQWERTY/);
  const nudged = await page(keep({}, { ...round('grace', ['light', 'crown', 'sheep'], DAY), nudged: true }));
  assert.match(nudged, /SHEEPA nudge\.QWERTY/);
  for (const t of [text, nudged]) assert.doesNotMatch(t, /grace|GRACE|Psalm|Share/);
  // the day before's is gone
  assert.doesNotMatch(await page(keep({}, round('grace', ['light', 'crown'], '2026-12-13'))), /LIGHT|CROWN/);
});

test('the page: how hard it is can be chosen until the first letter is typed, and is remembered', async () => {
  const KEY = 'saint.games.manna.level';
  const open = await page(keep({}));
  assert.match(open, /EasyMediumHardSix tries, and a nudge if you need one\.Any five-letter word is a good start\.QWERTY/, 'nobody has chosen: Medium');
  assert.doesNotMatch(await page(keep({}, { ...round('grace', [], DAY), typing: 'l' })), /EasyMediumHard/, 'it makes way for the first letter');
  assert.doesNotMatch(await page(keep({}, round('grace', ['light'], DAY))), /EasyMediumHard/);
  // the word of 14 December, as Easy shows it: its first letter on the board, and its hint
  const shown = WORDS.find(w => open && w.word === JSON.parse(given).word.item.word);
  const easy = await page({ ...keep({}), [KEY]: '"easy"' });
  assert.match(easy, new RegExp(`^\\?Manna 1${shown.word[0].toUpperCase()}EasyMediumHardThe first letter, and a nudge at once\\.`));
  assert.ok(easy.includes(shown.hint), 'the nudge is there at once');
  const hard = await page({ ...keep({}), [KEY]: '"hard"' });
  assert.match(hard, /EasyMediumHardUse every letter you find\. No nudges\./);
  assert.ok(!hard.includes(shown.hint) && !open.includes(shown.hint));
  // stuck in Hard: no hint, but a kind way out
  const stuck = await page(keep({}, { ...round('grace', ['light', 'crown', 'sheep'], DAY), level: 'hard' }));
  assert.match(stuck, /SHEEPMake it easierQWERTY/);
});

test('the page: a finished word shows its verse, found or not, and what there is to do next', async () => {
  const won = await page(keep({ gathered: 12 }, round('grace', ['light', 'crown', 'grace'], DAY)));
  assert.match(won, /^Manna 1GRACEThree tries\./);
  assert.match(won, /Here is grace in a verse\.Psalm 23:1/);
  assert.match(won, /Pray with this verse/, 'the one thing to do next');
  assert.match(won, /12 words gathered so far\.Fresh manna tomorrow morning\.ShareGather another$/);
  const lost = await page(keep({ gathered: 0 }, round('grace', ['light', 'crown', 'sheep', 'plant', 'stone', 'flood'], DAY)));
  assert.match(lost, /^Manna 1GRACEThe word was GRACE\./);
  assert.match(lost, /Here is grace in a verse\.Psalm 23:1/);
  assert.match(lost, /Pray with this verse[^]*Fresh manna tomorrow morning\.ShareGather another$/, 'the same page when it got away');
  // an extra one left in the middle waits behind the same button
  assert.match(await page(keep({}, round('grace', ['grace'], DAY), round('sheep', ['light'], ''))), /ShareKeep gathering$/);
});

test('the page: sending the right word is kept, counted, and ticks the portal', async () => {
  // every key is pressed once, in order, until it comes to Enter (the word is already typed, so the letters do nothing)
  const storage = keep({}, { ...round('grace', ['light'], DAY), typing: 'grace' });
  await page(storage, 40);
  const kept = JSON.parse(storage[M.KEEP.today]);
  assert.deepEqual(kept.rows, ['light', 'grace']);
  assert.deepEqual(JSON.parse(storage[M.KEEP.basket]).gathered, 5);
  assert.ok(JSON.parse(storage[M.KEEP.basket]).used.includes('grace'));
  assert.equal(JSON.parse(storage['saint.games.played']).manna, DAY, 'and its portal gets its tick');
});

/** What the card on the Quests page says. */
async function card(kept) {
  const storage = kept === undefined ? {} : { [M.KEEP.today]: typeof kept === 'string' ? kept : JSON.stringify(kept) };
  const text = await seen('src/experiments/verses/QuestVerse.tsx', 'QuestVerse', storage);
  assert.deepEqual(Object.keys(storage), kept === undefined ? [] : [M.KEEP.today], 'the card only reads');
  return text;
}

test('the card on Quests: play, keep going, see the verse', async () => {
  const words = (...rows) => M.cardWords(round('grace', rows, DAY));
  assert.deepEqual(M.cardWords(null), { line: 'Today\u2019s five-letter word is ready to gather.', button: 'Play', marks: '0 of 6 tries used' });
  assert.equal(M.cardWords({ ...round('grace', [], DAY), typing: 'gr' }).button, 'Keep going');
  assert.deepEqual(words('light'), { line: 'One try in. Five to go.', button: 'Keep going', marks: '1 of 6 tries used' });
  assert.equal(words('light', 'crown', 'sheep', 'plant', 'stone').line, 'Five tries in. One to go.');
  assert.deepEqual(words('light', 'grace'), { line: '', button: 'See the verse', marks: 'Found on try 2 of 6' });
  assert.equal(words('light', 'crown', 'sheep', 'plant', 'stone', 'flood').button, 'See the verse');
});

test('the card on Quests is drawn from what the game keeps, and only for today', async () => {
  // (its button is not drawn here: the stand-ins leave it out)
  for (const nothing of [undefined, 'not json', { day: DAY }, round('grace', ['light', 'grace'], '2026-12-13')]) {
    assert.equal(await card(nothing), 'TODAY\'S MANNAToday\u2019s five-letter word is ready to gather.');
  }
  assert.equal(await card(round('grace', ['light', 'crown'], DAY)), 'TODAY\'S MANNATwo tries in. Four to go.');
  const verse = 'TODAY\'S MANNAHere is grace in a verse.Psalm 23:1';
  assert.equal(await card(round('grace', ['light', 'grace'], DAY)), verse);
  assert.equal(await card(round('grace', ['light', 'crown', 'sheep', 'plant', 'stone', 'flood'], DAY)), verse, 'and when it got away');
});

test('the card on Quests gives nothing away before today\u2019s is over', async () => {
  const w = WORDS[0];
  const others = ['light', 'crown', 'sheep', 'plant', 'stone', 'flood'].filter(x => x !== w.word);
  for (let n = 0; n < others.length; n++) {
    const text = (await card({ ...M.begin(w, DAY), rows: others.slice(0, n), typing: 'a' })).toLowerCase();
    for (const secret of [w.word, w.ref, w.hint, w.text.slice(0, 15)]) assert.ok(!text.includes(secret.toLowerCase()), `${secret} is on the card after ${n} tries`);
  }
});
