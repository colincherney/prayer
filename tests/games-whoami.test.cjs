// Who Am I?: the rules of the game (src/games/whoami/rules.ts), who may come, the levels, the sizes (layout.ts), the
// people's clothes (looks.ts) and the drawings, and the screen itself in each of its choices.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');

const R = load('src/games/whoami/rules.ts');
const { WHO } = load('src/games/packs/who.ts');
const { dayNumber, turnFor } = load('src/games/day.ts');
const { forLevel, LEVELS } = load('src/games/level.ts');
const { problem, isFeast } = load('src/games/content/check.ts');

const noah = {
  name: 'Noah',
  clues: ['I walked with God.', 'I followed long instructions.', 'I sent out a raven.', 'I saw a rainbow.', 'I built an ark.'],
  wrong: ['Abraham', 'Moses', 'Jonah', 'Adam', 'David'],
  about: 'Noah trusted God and built the ark.',
  ref: 'Genesis 6:9',
};
const person = (name, more = {}) => ({ ...noah, name, wrong: ['A', 'B', 'C', 'D', 'E'], about: `All about ${name}.`, ...more });
/** Plays one game: a name is a guess, and '+' asks for another clue. */
const play = (who, ...moves) => moves.reduce((p, m) => (m === '+' ? R.another(p) : R.guess(p, m)), R.begin(who));
const stream = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('the six names are the right one and the five wrong, always in the same order', () => {
  const names = R.namesFor(noah);
  assert.deepEqual([...names].sort(), ['Abraham', 'Adam', 'David', 'Jonah', 'Moses', 'Noah']);
  assert.deepEqual(R.namesFor({ ...noah }), names);
  // the order the pack lists the wrong ones in tells nothing
  assert.deepEqual(R.namesFor({ ...noah, wrong: [...noah.wrong].reverse() }), names);
});

test('the right name does not keep to one place', () => {
  const places = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 1200; i++) places[R.namesFor(person(`Somebody ${i}`, { clues: [`Clue ${i}`, 'b', 'c', 'd', 'e'] })).indexOf(`Somebody ${i}`)]++;
  for (const n of places) assert.ok(n > 140 && n < 260, `the places came out as ${places}`);
});

test('a wrong name is crossed out and brings the next clue', () => {
  const p = play(noah, 'Moses');
  assert.equal(p.out, 2);
  assert.deepEqual(p.missed, ['Moses']);
  assert.equal(p.end, undefined);
});

test('another clue can be asked for, up to the fifth', () => {
  assert.equal(play(noah, '+').out, 2);
  const all = play(noah, '+', '+', '+', '+');
  assert.equal(all.out, 5);
  assert.equal(R.another(all), all, 'there is no sixth clue');
  assert.equal(all.end, undefined, 'running out of clues does not end it');
});

test('the right name ends it, on whichever clue is out', () => {
  assert.deepEqual([play(noah, 'Noah').end, play(noah, 'Noah').out], ['named', 1]);
  const four = play(noah, 'Moses', '+', 'Adam', 'Noah');
  assert.deepEqual([four.end, four.out, four.missed], ['named', 4, ['Moses', 'Adam']]);
});

test('guessing is free, also for somebody who has read every clue first', () => {
  // (it used to be that one wrong name after the fifth clue was the end: whoever read all of them had one guess, and
  // whoever tapped anything had five)
  const p = play(noah, '+', '+', '+', '+', 'Jonah');
  assert.deepEqual([p.end, p.out, p.missed], [undefined, 5, ['Jonah']]);
  assert.equal(play(noah, '+', '+', '+', '+', 'Jonah', 'Adam', 'Noah').end, 'named');
  for (let read = 0; read <= 4; read++) {
    // however many clues were asked for, the fifth wrong name leaves only the right one, and no fewer do
    const moves = Array(read).fill('+');
    for (let n = 1; n <= 5; n++) assert.equal(play(noah, ...moves, ...noah.wrong.slice(0, n)).end, n === 5 ? 'told' : undefined, `${read} clues asked for, ${n} wrong names`);
  }
  assert.match(R.noClueLine('Jonah'), /^Not Jonah\. /);
  // and it is the same when it has been left and picked up again
  assert.deepEqual(R.readSaved(JSON.parse(JSON.stringify({ more: p }))).more, p);
  // nobody is ever told on Easy: there it ends with the right name, whichever way it is played
  for (const names of [['Jonah'], ['Jonah', 'Adam'], noah.wrong]) for (const clues of [0, 3]) assert.equal(at(noah, 'easy', ...Array(clues).fill('+'), ...names).end, undefined);
});

test('reading the clues first never makes it harder to get there', () => {
  // somebody who knows nobody: once tapping at once, once reading everything and then tapping
  const random = stream(2027);
  const named = { taps: 0, reads: 0 };
  for (const who of WHO) for (let i = 0; i < 20; i++) for (const how of ['taps', 'reads']) {
    let p = how === 'reads' ? play(who, '+', '+', '+', '+') : R.begin(who);
    while (!p.end) {
      const open = R.namesIn(p).filter(n => !p.missed.includes(n));
      p = R.guess(p, open[Math.floor(random() * open.length)]);
    }
    if (p.end === 'named') named[how]++;
  }
  assert.ok(Math.abs(named.reads - named.taps) < WHO.length * 20 * 0.05, JSON.stringify(named));
});

test('a name that is crossed out, is not there, or comes after the end changes nothing', () => {
  const p = play(noah, 'Moses');
  assert.equal(R.guess(p, 'Moses'), p);
  assert.equal(R.guess(p, 'Nobody'), p);
  const over = play(noah, 'Noah');
  assert.equal(R.guess(over, 'Moses'), over);
  assert.equal(R.another(over), over);
});

test('the score is the clue they were named on, and nothing for being told', () => {
  assert.equal(R.score(R.begin(noah)), 0);
  assert.equal(R.score(play(noah, 'Noah')), 1);
  assert.equal(R.score(play(noah, '+', '+', '+', 'Noah')), 4);
  assert.equal(R.score(play(noah, '+', '+', '+', '+', 'Moses')), 0);
  assert.equal(R.score(play(noah, '+', '+', '+', '+', 'Moses', 'Noah')), 5);
  assert.equal(R.score(play(noah, ...noah.wrong)), 0);
});

test('there is a line for every ending, and it never talks about the person themselves', () => {
  // the know-it-all ends on the first clue more often than not, and does not hear the same thing every time
  assert.ok(new Set(WHO.map(w => R.endLine(play(w, w.name)))).size >= 4);
  for (const name of ['Jonah', 'Lazarus', 'David', 'King David', 'Lazarus of Bethany', 'Ruth', 'Saint Nicholas']) {
    for (let clues = 1; clues <= 5; clues++) {
      const who = person(name);
      const line = R.endLine(play(who, ...Array(clues - 1).fill('+'), name));
      assert.ok(line.length > 10 && line.length < 70, line);
      for (const word of ['Jonah', 'Lazarus', 'David']) if (name.includes(word)) assert.ok(!line.includes(word), `${name}: ${line}`);
    }
    assert.ok(R.endLine(play(person(name), 'A', 'B', 'C', 'D', 'E')));
  }
});

test('what is said on the way is never empty and names the one that was wrong', () => {
  for (let out = 2; out <= 5; out++) {
    assert.ok(R.clueLine(out).length > 5);
    assert.match(R.clueLine(out, 'Moses'), /^Not Moses\. /);
  }
  assert.match(R.clueLine(5, 'Moses'), /last clue/);
  assert.match(R.lastLine(play(noah, ...noah.wrong), 'Moses'), /^Not Moses\. /);
  assert.ok(!R.lastLine(play(noah, 'Noah'), 'Noah').includes('Noah'));
});

test('what is shared says how it went and holds neither a name nor a clue', () => {
  assert.equal(R.shareText(play(noah, 'Moses', 'Noah'), 12, 'https://x.y'), 'Who Am I? 12\nGot it on clue 2 of 5\n\u{1F56F}\uFE0F\u{1F56F}\uFE0F\u25AB\uFE0F\u25AB\uFE0F\u25AB\uFE0F\nhttps://x.y');
  assert.equal(R.shareText(play(noah, 'Noah'), null, 'https://x.y').split('\n')[0], 'Who Am I?');
  for (const who of WHO) {
    const games = [play(who, who.name), play(who, '+', '+', who.name), play(who, '+', '+', '+', '+', who.name), play(who, ...who.wrong)];
    for (const p of games) {
      for (const n of [3, null]) {
        const text = R.shareText(p, n, 'https://saintcentral.app').toLowerCase();
        for (const secret of [who.name, ...who.wrong, ...who.clues, who.about, who.ref]) assert.ok(!text.includes(secret.toLowerCase()), `${who.name}: "${secret}" is in what is shared`);
      }
    }
  }
});

test('a person met goes to the front, once, and keeps their best', () => {
  let met = R.meet([], play(noah, '+', 'Noah'));
  met = R.meet(met, play(person('Ruth'), 'Ruth'));
  assert.deepEqual(met.map(m => [m.name, m.on]), [['Ruth', 1], ['Noah', 2]]);
  met = R.meet(met, play(noah, '+', '+', '+', 'Noah'));
  assert.deepEqual(met.map(m => [m.name, m.on]), [['Noah', 2], ['Ruth', 1]]);
  met = R.meet(met, play(person('Ruth'), 'A', 'B', 'C', 'D', 'E'));
  assert.deepEqual(met.map(m => [m.name, m.on]), [['Ruth', 1], ['Noah', 2]], 'being told later does not take it away');
  assert.deepEqual(R.meet(met, R.begin(person('Esther'))), met, 'a game that is not over adds nobody');
});

test('the count of people met reads well', () => {
  const m = on => ({ name: `P${Math.random()}`, about: 'x', ref: 'y', on });
  assert.equal(R.metLine([m(0), m(0)]), '2 so far.');
  assert.equal(R.metLine([m(2), m(0), m(3)]), '3 so far. You named 2 of them yourself.');
  assert.equal(R.metLine([m(4), m(2)]), '2 so far. You named every one of them.');
  assert.equal(R.metLine([m(1), m(0), m(3)]), '3 so far. You named 2 of them yourself, 1 on the very first clue.');
  assert.equal(R.metLine([m(1), m(1)]), '2 so far. You named every one of them, 2 on the very first clue.');
});

test('nobody comes twice before everybody has come once', () => {
  const people = Array.from({ length: 30 }, (_, i) => person(`P${i}`));
  const random = stream(77);
  let met = [];
  const order = [];
  for (let i = 0; i < 90; i++) {
    const next = R.nextPerson(people, met, random);
    order.push(next.name);
    met = R.meet(met, play(next, next.name));
  }
  for (const round of [0, 30, 60]) assert.equal(new Set(order.slice(round, round + 30)).size, 30, `round ${round / 30 + 1} had somebody twice`);
  for (let i = 1; i < order.length; i++) assert.notEqual(order[i], order[i - 1]);
  assert.notDeepEqual(order.slice(0, 30), people.map(p => p.name), 'they come in a mixed-up order');
});

test('the next person: a new one in the pack comes first, and nobody at all when there is nobody else', () => {
  const a = person('A1');
  const b = person('B1');
  const met = R.meet(R.meet([], play(b, 'B1')), play(a, 'A1'));
  assert.equal(R.nextPerson([a, b], met, () => 0.99).name, 'B1', 'met longest ago');
  assert.equal(R.nextPerson([a, b, person('C1')], met, () => 0.99).name, 'C1', 'not met yet');
  assert.equal(R.nextPerson([a], met, () => 0), null);
  assert.equal(R.nextPerson([], [], () => 0), null);
  assert.equal(R.nextPerson([a, b], [], () => 1).name, 'B1', 'a random number of exactly 1 is no trouble');
});

test('whoever is the guest of one of the coming days is kept for it', () => {
  for (const only of [false, true]) {
    const crowd = R.whoMayCome(WHO, only);
    for (const extra of [1, 2, 5]) {
      const random = stream(only ? 41 + extra : 7 + extra);
      let met = [];
      const last = new Map();
      for (let n = 0; n < 60; n++) {
        const guest = only ? R.bibleGuest(dayAt(n), ownOf(dayAt(n)), WHO) : ownOf(dayAt(n));
        const ago = last.has(guest.name) ? n - last.get(guest.name) : Infinity;
        assert.ok(ago >= 14, `${guest.name} is the guest of day ${n + 1}, and was here ${ago} days before (${extra} more a day${only ? ', only the Bible' : ''})`);
        if (extra < 5 && n < 28) assert.equal(ago, Infinity, `${guest.name} is no stranger on day ${n + 1}`);
        last.set(guest.name, n);
        met = R.meet(met, play(guest, guest.name));
        const days = R.daysUntil(dayAt(n), WHO, only);
        assert.equal(days.get(guest.name), 0, 'today\u2019s guest is due today');
        for (let i = 0; i < extra; i++) {
          const next = R.nextPerson(crowd, met, random, days);
          assert.ok(next && crowd.includes(next) && next.name !== met[0].name);
          last.set(next.name, n);
          met = R.meet(met, play(next, next.name));
        }
      }
    }
  }
  // somebody written later has no day to wait for, and a handful of people is still enough to play with
  const late = person('Written later');
  assert.ok(Array.from({ length: 40 }, (_, i) => R.nextPerson([...WHO, late], [], stream(i * 97 + 1), R.daysUntil(dayAt(3), WHO, false)).name).every(name => R.daysUntil(dayAt(3), WHO, false).get(name) === undefined || R.daysUntil(dayAt(3), WHO, false).get(name) >= 14));
  const few = [person('A1'), person('B1'), person('C1')];
  assert.ok(R.nextPerson(few, [], () => 0, R.daysUntil(dayAt(0), few, false)));
  assert.equal(R.nextPerson([few[0]], R.meet([], play(few[0], 'A1')), () => 0, R.daysUntil(dayAt(0), few, false)), null);
});

test('a game in progress comes back exactly as it was left', () => {
  for (const p of [R.begin(noah), play(noah, 'Moses', '+'), play(noah, 'Noah'), play(noah, ...noah.wrong)]) {
    const saved = { today: { day: '2027-01-12', play: p }, more: p };
    assert.deepEqual(R.readSaved(JSON.parse(JSON.stringify(saved))), saved);
  }
});

test('anything else found in storage is read without trouble', () => {
  const nothing = { today: null, more: null };
  for (const junk of [null, undefined, 0, 'x', [], {}, { today: 3 }, { today: { day: 'monday', play: R.begin(noah) } }, { more: {} }, { more: { who: 'Noah', out: 2 } }, { more: { who: { ...noah, clues: ['one'] }, out: 1, missed: [] } }, { more: { who: { ...noah, wrong: ['Noah', 'a', 'b', 'c', 'd'] }, out: 1, missed: [] } }, { more: { who: { ...noah, wrong: ['a', 'a', 'b', 'c', 'd'] } } }, { more: { who: { ...noah, name: 7 } } }]) assert.deepEqual(R.readSaved(junk), nothing);
  const read = more => R.readSaved({ more: { who: noah, ...more } }).more;
  assert.deepEqual(read({}), R.begin(noah));
  assert.equal(read({ out: 99, missed: [] }).out, 5);
  assert.equal(read({ out: -3, missed: [] }).out, 1);
  assert.equal(read({ out: 2.5, missed: 'x' }).out, 1);
  assert.deepEqual(read({ out: 1, missed: ['Moses', 'Moses', 4, 'Nobody', 'Adam'] }), { who: noah, out: 3, missed: ['Moses', 'Adam'] }, 'a clue for each name crossed out');
  assert.deepEqual(read({ out: 5, missed: noah.wrong }).end, 'told', 'with five crossed out there is only one left');
  assert.equal(read({ out: 2, missed: [], end: 'flood' }).end, undefined);
  assert.equal(read({ out: 2, missed: [], end: 'told' }).out, 5);
});

test('whatever is left half way can always be finished', () => {
  for (let out = -1; out < 8; out++) {
    for (let n = 0; n <= 5; n++) {
      let p = R.readSaved({ more: { who: noah, out, missed: noah.wrong.slice(0, n) } }).more;
      for (const name of R.namesFor(noah)) if (name !== 'Noah') p = R.guess(p, name);
      assert.ok(p.end === 'told' || R.guess(p, 'Noah').end === 'named');
    }
  }
});

test('the people met are read back safely', () => {
  const ruth = { name: 'Ruth', about: 'Ruth stayed.', ref: 'Ruth 1:16', on: 2 };
  assert.deepEqual(R.readMet([ruth]), [ruth]);
  assert.deepEqual(R.readMet('x'), []);
  assert.deepEqual(R.readMet([null, 4, {}, { name: 'X' }, ruth, { ...ruth, on: 1 }, { name: 'Noah', about: 'Built.', on: 'two' }]), [ruth, { name: 'Noah', about: 'Built.', ref: '', on: 0 }]);
});

test('a place in the Bible can be opened, and a feast day is said in words', () => {
  assert.deepEqual(R.readOn('Genesis 6:9'), { open: 'Genesis 6:9' });
  assert.deepEqual(R.readOn('1 Samuel 17:40'), { open: '1 Samuel 17:40' });
  assert.deepEqual(R.readOn('4 October'), { say: 'Remembered every year on 4 October' });
  assert.deepEqual(R.readOn('Tobit 5:4'), { say: 'Tobit 5:4' });
});

/* ------------------------------ everybody, or only the Bible ------------------------------ */

const saint = person('Patrick', { ref: '17 March' });
/** 'YYYY-MM-DD', so many days after the games came out. */
const dayAt = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
/** The guest of a day when the server has sent none, as builtInFor in content/store.ts picks them. */
const ownOf = day => WHO[turnFor(dayNumber(day), WHO.length, 'who'.length)];

test('who is in the Bible is told by where to read about them', () => {
  for (const ref of ['Genesis 6:9', '1 Samuel 17:40', 'Song of Solomon 2:1', 'Psalm 23:1-3', 'Romans 16:1', 'Jude 1']) assert.ok(R.inTheBible({ ref }), ref);
  for (const ref of ['4 October', '1 January', '29 February', 'Tobit 5:4', 'Remembered with Acts 2:1', '', 'March 17']) assert.ok(!R.inTheBible({ ref }), ref);
  const saints = WHO.filter(w => !R.inTheBible(w)).map(w => w.name);
  for (const name of ['Patrick', 'Monica', 'Francis of Assisi', 'Moses the Black', 'Mary of Egypt', 'Simeon Stylites']) assert.ok(saints.includes(name), name);
  for (const name of ['Moses', 'Mary, mother of Jesus', 'Nicodemus', 'Ruth', 'Paul', 'Priscilla']) assert.ok(WHO.some(w => w.name === name) && !saints.includes(name), name);
});

test('everybody the app will ever let in is one or the other: a verse, or a feast day', () => {
  for (const ref of ['Ruth 1:16', '2 Kings 5:1-14', 'Acts 16:14', 'Psalm 51', '4 October', '31 December', 'Tobit 5:4', 'Sirach 1', '40 March', 'soon', 'Acts', '']) {
    const who = { ...noah, ref };
    if (problem('who', who)) continue;
    assert.notEqual(R.inTheBible(who), isFeast(ref), `${ref} is both, or neither`);
  }
  for (const who of WHO) assert.notEqual(R.inTheBible(who), isFeast(who.ref), who.name);
});

test('no saint stands among the names of somebody from the Bible', () => {
  const saints = new Set(WHO.filter(w => !R.inTheBible(w)).map(w => w.name));
  for (const who of R.whoMayCome(WHO, true)) for (const n of who.wrong) assert.ok(!saints.has(n), `${n} is offered for ${who.name}`);
  assert.equal(R.whoMayCome(WHO, false), WHO, 'for everybody nothing is left out');
});

test('each day has one guest from the Bible, the same for everybody, and never one of the days around it', () => {
  const far = 21;
  for (let n = 0; n < WHO.length * 2 + 5; n++) {
    const [day, own] = [dayAt(n), ownOf(dayAt(n))];
    const guest = R.bibleGuest(day, own, WHO);
    assert.ok(R.inTheBible(guest), `${day}: ${guest.name}`);
    assert.equal(R.bibleGuest(day, own, [...WHO]).name, guest.name);
    if (R.inTheBible(own)) {
      assert.equal(guest, own, 'somebody from the Bible comes for everybody');
      continue;
    }
    for (let d = -far; d <= far; d++) {
      if (!d) continue;
      const near = ownOf(dayAt(n + d));
      assert.notEqual(near.name, guest.name, `${guest.name} stands in on ${day}, and is the guest ${d} days from it`);
      assert.notEqual(R.bibleGuest(dayAt(n + d), near, WHO).name, guest.name, `${guest.name} comes twice within ${Math.abs(d)} days`);
    }
  }
});

test('a saint written for a day by the app\u2019s AI has somebody from the Bible in their place too', () => {
  for (let n = 0; n < WHO.length; n++) {
    const day = dayAt(n);
    const guest = R.bibleGuest(day, saint, WHO);
    assert.ok(R.inTheBible(guest));
    if (R.inTheBible(ownOf(day))) assert.equal(guest, ownOf(day));
    if (n) assert.notEqual(guest.name, R.bibleGuest(dayAt(n - 1), saint, WHO).name, 'two days running');
  }
  assert.equal(R.bibleGuest('2027-01-12', noah, WHO), noah, 'somebody from the Bible stays who they are');
  assert.equal(R.bibleGuest('2027-01-12', saint, []), saint, 'with nobody else there, a saint is better than nobody');
  assert.equal(R.bibleGuest('2027-01-12', saint, [saint]), saint);
});

test('the choice changes today\u2019s guest until the first name is tapped, and not after that', () => {
  const guests = { everybody: saint, bible: noah };
  const today = (begun, only, level) => R.todaysPlay(begun, guests, only, level);
  assert.equal(today(null, false).who, saint);
  assert.equal(today(null, true).who, noah);
  // another clue is not a guess
  assert.equal(today(play(saint, '+', '+'), true).who, noah);
  assert.deepEqual(today(play(saint, '+', '+'), false), play(saint, '+', '+'));
  // a guess is, and so is the end: today is done once, whatever is chosen afterwards
  for (const begun of [play(saint, 'A'), play(saint, 'Patrick'), play(saint, 'A', 'B', 'C', 'D', 'E')]) for (const only of [true, false]) assert.equal(today(begun, only), begun);
  for (const begun of [play(noah, 'Moses'), play(noah, 'Noah')]) for (const only of [true, false]) assert.equal(today(begun, only), begun);
  // a puzzle that was taken back in the middle of its day is not kept for a guess or two, but is once it is finished
  const gone = person('Somebody else');
  assert.equal(today(play(gone, 'A'), false).who, saint);
  assert.equal(today(play(gone, 'Somebody else'), false).who, gone);
  assert.equal(R.todaysPlay(play(noah, '+'), null, true).who, noah, 'before the day\u2019s own is known, what was begun is there');
});

test('with only the Bible no saint ever comes, and nobody twice before everybody has', () => {
  for (const level of LEVELS) {
    const crowd = forLevel(R.whoMayCome(WHO, true), level);
    const random = stream(5);
    let met = R.meet([], play(WHO.find(w => w.name === 'Patrick'), 'Patrick'));
    const came = [];
    for (let i = 0; i < crowd.length * 2; i++) {
      const next = R.nextPerson(crowd, met, random);
      assert.ok(R.inTheBible(next), next.name);
      came.push(next.name);
      met = R.meet(met, play(next, next.name));
    }
    assert.equal(new Set(came.slice(0, crowd.length)).size, crowd.length);
  }
});

/* ------------------------------ easy, medium, hard ------------------------------ */

const at = (who, level, ...moves) => moves.reduce((p, m) => (m === '+' ? R.another(p) : R.guess(p, m)), R.begin(who, level));

test('Medium is the game as it always was', () => {
  assert.deepEqual(R.begin(noah, 'medium'), { who: noah, out: 1, missed: [] });
  assert.deepEqual(R.begin(noah), R.begin(noah, 'medium'));
  assert.deepEqual(R.namesIn(R.begin(noah)), R.namesFor(noah));
  assert.equal(R.levelOf(R.begin(noah)), 'medium');
});

test('Easy has two clues out and four names, the same four for everybody', () => {
  for (const who of WHO) {
    const p = R.begin(who, 'easy');
    assert.equal(p.out, 2);
    const names = R.namesIn(p);
    assert.equal(names.length, 4, who.name);
    assert.ok(names.includes(who.name), `${who.name} is not among them`);
    assert.deepEqual(R.namesIn(R.begin({ ...who }, 'easy')), names);
    for (const n of p.away) assert.equal(R.guess(p, n), p, 'a name that has gone home cannot be tapped');
  }
});

test('Hard ends with the first wrong name, whichever clue is out', () => {
  assert.equal(R.namesIn(R.begin(noah, 'hard')).length, 6);
  const lost = at(noah, 'hard', '+', 'Moses');
  assert.deepEqual([lost.end, lost.out, lost.missed, R.score(lost)], ['told', 2, ['Moses'], 0]);
  assert.deepEqual([at(noah, 'hard', 'Noah').end, at(noah, 'hard', '+', '+', 'Noah').out], ['named', 3]);
  assert.equal(at(noah, 'hard', '+', '+', '+', '+').end, undefined, 'asking for every clue is allowed');
});

test('each level can be won and lost, by somebody who only ever taps', () => {
  const random = stream(11);
  for (const level of LEVELS) {
    const ends = { named: 0, told: 0 };
    for (let i = 0; i < 400; i++) {
      let p = R.begin(WHO[i % WHO.length], level);
      for (let taps = 0; !p.end; taps++) {
        assert.ok(taps < 20, 'it goes on for ever');
        const open = R.namesIn(p).filter(n => !p.missed.includes(n));
        const before = p;
        p = random() < 0.4 && p.out < 5 ? R.another(p) : R.guess(p, open[Math.floor(random() * open.length)]);
        assert.notEqual(p, before, 'a tap did nothing');
      }
      assert.ok(p.out >= 1 && p.out <= 5);
      ends[p.end]++;
      assert.ok(R.endLine(p) && R.shareText(p, 3, 'x'));
    }
    assert.ok(ends.named > 20 && (level === 'easy' ? ends.told === 0 : ends.told > 5), `${level}: ${JSON.stringify(ends)}`);
  }
});

test('before anything is done a level simply begins again, and after that it can only get easier', () => {
  for (const from of LEVELS) for (const to of LEVELS) assert.deepEqual(R.atLevel(R.begin(noah, from), to), R.begin(noah, to));
  const medium = play(noah, 'Moses', 'Adam');
  assert.equal(R.atLevel(medium, 'hard'), medium);
  const easy = R.atLevel(medium, 'easy');
  assert.deepEqual([easy.out, easy.missed, R.levelOf(easy)], [3, ['Moses', 'Adam'], 'easy'], 'what is out and crossed out stays so');
  assert.equal(R.namesIn(easy).length, 4);
  assert.equal(R.atLevel(easy, 'medium'), easy);
  const hard = at(noah, 'hard', '+', '+');
  assert.deepEqual(R.atLevel(hard, 'medium'), play(noah, '+', '+'));
  assert.equal(R.levelOf(R.atLevel(hard, 'easy')), 'easy');
  for (const over of [play(noah, 'Noah'), at(noah, 'hard', 'Moses')]) assert.equal(R.atLevel(over, 'easy'), over);
  // however many have been crossed out, there is still a choice to make, and it can still be finished
  for (let n = 0; n < 5; n++) {
    const p = R.atLevel(play(noah, ...noah.wrong.slice(0, n)), 'easy');
    const open = R.namesIn(p).filter(x => !p.missed.includes(x));
    assert.ok(open.includes('Noah') && open.length >= 2, `${n} crossed out leaves ${open}`);
    assert.equal(R.guess(p, 'Noah').end, 'named');
  }
  // it is only offered where it helps, and what it says it does is so
  assert.deepEqual([R.easier(hard), R.easier(medium), R.easier(easy), R.easier(play(noah, 'Noah'))], ['medium', 'easy', null, null]);
  for (let n = 0; n < 5; n++) {
    const p = play(noah, '+', ...noah.wrong.slice(0, n));
    const down = R.easier(p);
    if (n === 4) assert.equal(down, null, 'with two names left nobody can go home');
    else assert.equal(R.easierLine(R.atLevel(p, down)), `Easy now. ${n === 3 ? 'One name has' : 'Two names have'} gone home.`);
  }
  assert.match(R.easierLine(R.atLevel(hard, 'medium')), /^Medium now\./);
});

test('a game keeps its level on the phone, and an old one is Medium', () => {
  for (const p of [R.begin(noah, 'easy'), at(noah, 'easy', '+', R.namesIn(R.begin(noah, 'easy')).find(n => n !== 'Noah')), at(noah, 'hard', '+'), at(noah, 'hard', 'Moses'), at(noah, 'hard', 'Noah'), R.atLevel(play(noah, 'Moses', 'Adam'), 'easy')]) {
    assert.deepEqual(R.readSaved(JSON.parse(JSON.stringify({ more: p }))).more, p);
  }
  const read = more => R.readSaved({ more: { who: noah, ...more } }).more;
  assert.equal(R.levelOf(read({ out: 3, missed: ['Moses'] })), 'medium');
  assert.equal(R.levelOf(read({ out: 3, missed: [], level: 'impossible' })), 'medium');
  assert.equal(read({ out: 2, missed: ['Moses'], level: 'hard' }).end, 'told', 'one wrong name is all there is');
  assert.equal(R.namesIn(read({ out: 2, missed: [], level: 'easy' })).length, 4, 'the two who went home are worked out again');
  assert.equal(R.namesIn(read({ out: 2, missed: [], level: 'easy', away: ['Noah', 'Moses', 'x'] })).includes('Noah'), true, 'never the one it is');
  // today's guest keeps the level it was begun at, and one nobody has touched follows the choice
  const guests = { everybody: noah, bible: noah };
  assert.equal(R.levelOf(R.todaysPlay(play(noah, 'Moses'), guests, false, 'hard')), 'medium');
  assert.equal(R.levelOf(R.todaysPlay(null, guests, false, 'hard')), 'hard');
  assert.equal(R.levelOf(R.todaysPlay(R.begin(noah, 'easy'), guests, false, 'medium')), 'medium');
});

test('the level is said in what is shared, and nothing else is', () => {
  const first = p => R.shareText(p, 12, 'x').split('\n')[0];
  assert.equal(first(at(noah, 'hard', 'Noah')), 'Who Am I? 12, Hard');
  assert.equal(first(at(noah, 'easy', 'Noah')), 'Who Am I? 12, Easy');
  assert.equal(first(at(noah, 'medium', 'Noah')), 'Who Am I? 12');
  assert.equal(R.shareText(at(noah, 'hard', 'Noah'), null, 'x').split('\n')[0], 'Who Am I? Hard');
  const lost = R.shareText(at(noah, 'hard', '+', 'Moses'), 12, 'x');
  assert.equal(lost, 'Who Am I? 12, Hard\nOne guess, on clue 2, and it was somebody else\n\u{1F56F}\uFE0F\u{1F56F}\uFE0F\u25AB\uFE0F\u25AB\uFE0F\u25AB\uFE0F\nx');
  for (const level of LEVELS) for (const secret of ['Noah', 'Moses', 'raven', 'Genesis']) assert.ok(!R.shareText(at(noah, level, '+', 'Moses', 'Noah'), 12, 'x').includes(secret));
});

test('each level says what it is in one short line, and no line promises what is not so', () => {
  for (const level of LEVELS) {
    assert.ok(R.SAYS[level].length <= 36, R.SAYS[level]);
    for (const first of [true, false]) for (const short of [true, false]) assert.ok(R.helloLine(level, first, short).split('\n').every(l => l.length > 8 && l.length <= 32), R.helloLine(level, first, short));
  }
  for (const first of [true, false]) for (const short of [true, false]) assert.doesNotMatch(R.helloLine('hard', first, short), /free/, 'on Hard a guess is not free');
  // somebody who comes again says so, but not in the place of what Hard has to say
  assert.deepEqual(LEVELS.map(level => R.helloLine(level, false, false, true)), ['You two have met before.', 'You two have met before.', 'You have one guess.']);
});

/* ------------------------------ how big, and where ------------------------------ */

const G = load('src/games/whoami/layout.ts');
const PHONES = [[320, 568, 20, 0], [360, 640, 24, 0], [360, 740, 24, 24], [360, 780, 28, 48], [360, 800, 28, 24], [375, 667, 20, 0], [375, 812, 50, 34], [390, 844, 47, 34], [393, 852, 59, 34], [402, 874, 62, 34], [412, 915, 36, 24], [414, 736, 20, 0], [414, 896, 48, 34], [430, 932, 59, 34], [440, 956, 62, 34], [768, 1024, 24, 20], [1024, 1366, 24, 20]];

test('on every phone the newest clue is in sight above the names, and the guest stands on the floor of the courtyard', () => {
  for (const [width, height, top, bottom] of PHONES) {
    for (const fontScale of [0.85, 1, 1.15, 1.3, 2]) {
      const name = `${width} x ${height}, letters x ${fontScale}`;
      const s = G.stageFor({ width, height, top, bottom, fontScale });
      assert.ok(s.tall >= 64 && s.tall <= 190, `${name}: somebody ${s.tall} high`);
      // one row of words and a clue of one row: this much has to be there even on the smallest
      const names = height - bottom - (s.tight ? 218 : 254);
      assert.ok(s.begins + s.tall + s.under + 23 * Math.min(fontScale, 1.3) + 10 + 24 + 23 * Math.min(fontScale, 1.4) <= names, `${name}: the clue is behind the names`);
      if (s.feet === null) continue;
      const wide = Math.max(1, width / 390);
      const yard = G.yardFor(width, s.begins, s.tall, s.feet);
      assert.ok(yard.top <= 1 && yard.height >= 380, `${name}: a gap above the picture`);
      const down = y => yard.top + wide * (y + (yard.height - 380) * G.YARD.follows);
      assert.ok(Math.abs(down(s.feet) - (s.begins + s.tall * 0.962)) < 2, `${name}: their feet are not where the floor is`);
      assert.ok(s.feet >= G.YARD.step && s.feet <= G.YARD.rug);
      assert.ok(down(G.YARD.arch) >= s.begins - s.gap - 9, `${name}: the arch stands behind the title`);
      assert.ok(down(G.YARD.foot) <= s.begins + s.tall + s.under + 2, `${name}: the words lie on the rug`);
      assert.ok(yard.top + yard.height * wide > s.begins + s.tall + s.under, `${name}: the picture ends before the words begin`);
    }
  }
  assert.ok(G.stageFor({ width: 390, height: 844, top: 47, bottom: 34, fontScale: 1 }).feet, 'an ordinary phone has the courtyard');
  assert.equal(G.stageFor({ width: 320, height: 568, top: 20, bottom: 0, fontScale: 1 }).feet, null, 'the smallest has no room for it');
});

/* ------------------------------ the screen, in each of its choices ------------------------------ */

const { makeWorld, atHour, root } = require('./helpers/labsHarness.cjs');
/** What the screen shows: the day is 14 December 2026 there. */
async function opened(storage, presses, world = {}) {
  const w = makeWorld({ name: 'x', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, hour: 8, data: 'empty', tiny: true, storage: Object.fromEntries(Object.entries(storage).map(([k, v]) => [k, JSON.stringify(v)])), ...world });
  let text = '';
  // (the helper has a stand-in for src/lib/bibleReferences.ts, to which everybody is in the Bible)
  w.load(path.join(root, 'src/games/whoami/rules.ts')).inTheBible = R.inTheBible;
  await atHour(8, async () => {
    const mod = w.load(path.join(root, 'src/app/games/whoami.tsx'));
    text = await w.mount('whoami', w.React.createElement(mod.default), { presses });
  });
  assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);
  return { text: String(text), did: w.mount.did };
}
const DAY = '2026-12-14';
const patrick = WHO.find(w => w.name === 'Patrick');
const given = { 'saint.games.content.today': { who: { day: DAY, n: 7, item: patrick } } };

test('the screen: a saint is today\u2019s guest for everybody, and somebody from the Bible for those who want it so', async () => {
  const all = await opened(given, 0);
  assert.ok(all.text.includes(patrick.clues[0]), all.text.slice(0, 400));
  const bible = await opened({ ...given, 'saint.games.whoami.only': 'bible' }, 0);
  assert.ok(!bible.text.includes(patrick.clues[0]) && !bible.text.includes('Patrick'), bible.text.slice(0, 400));
  const guest = R.bibleGuest(DAY, patrick, WHO);
  assert.ok(bible.text.includes(guest.clues[0]));
  for (const n of R.namesFor(guest)) assert.ok(bible.text.includes(n), n);
});

test('the screen can be opened and played with in every level, with and without the saints', async () => {
  for (const level of LEVELS) {
    for (const only of ['bible', 'everybody']) {
      const world = only === 'bible' ? {} : { width: 320, height: 568, top: 20, bottom: 0, dark: true, reduced: true };
      const { did } = await opened({ ...given, 'saint.games.whoami.level': level, 'saint.games.whoami.only': only }, 26, world);
      assert.ok(did.length > 15, `${level}, ${only}: only ${did.length} things could be tapped`);
    }
  }
});

/* ------------------------------ the little people ------------------------------ */

const D = load('src/games/whoami/drawing.ts');
const L = load('src/games/whoami/looks.ts');

/** Every shape of a drawing, those inside groups too. */
const flat = shapes => shapes.flatMap(s => (s.kind === 'group' ? [s, ...flat(s.shapes)] : [s]));
function sound(shapes, who) {
  const all = flat(shapes);
  assert.ok(all.length > 5, `${who} is hardly drawn at all`);
  for (const s of all) {
    for (const k of ['x', 'y', 'rx', 'ry', 'width', 'o', 'scale']) if (k in s && s[k] !== undefined) assert.ok(Number.isFinite(s[k]), `${who}: ${k} is ${s[k]}`);
    for (const k of ['rx', 'ry', 'width', 'scale']) if (s[k] !== undefined) assert.ok(s[k] > 0, `${who}: ${k} is ${s[k]}`);
    for (const k of ['fill', 'stroke']) if (s[k] !== undefined) assert.match(s[k], /^#[0-9A-Fa-f]{6}$/, `${who}: ${k} is ${s[k]}`);
    if (s.kind === 'path') {
      assert.match(s.d, /^M[\d .,\-MLHVCSQTAZ]+$/, `${who}: ${s.d}`);
      assert.ok(s.fill || s.stroke, `${who}: a path with no colour`);
    }
  }
}

test('everybody in the pack can be drawn, and so can a stranger', () => {
  sound([...D.shadow(), ...D.cloth()], 'the cloth');
  for (const name of [...WHO.map(w => w.name), ...L.DRESSED, 'Somebody new', '', 'constructor', '__proto__']) sound(D.person(L.lookOf(name)), name || 'nobody');
});

test('people in plain clothes look the same each time, and not all alike', () => {
  const strangers = Array.from({ length: 40 }, (_, i) => `Stranger ${i}`);
  for (const s of strangers) assert.deepEqual(L.lookOf(s), L.lookOf(s));
  assert.ok(new Set(strangers.map(s => JSON.stringify(L.lookOf(s)))).size > 12);
  for (const s of strangers) assert.equal(L.lookOf(s).beard, undefined, 'a beard is only for somebody who is known to be a man');
});

test('the clothes fit the people in the pack', () => {
  // (people who are added later wear plain clothes until somebody draws theirs)
  const lost = L.DRESSED.filter(name => !WHO.some(w => w.name === name));
  assert.ok(lost.length <= 5, `these have clothes of their own and are nobody in the pack: has a name changed? ${lost.join(', ')}`);
  // written out by hand: what is said about somebody does not always tell ("his men went straight to Huldah")
  const women = new Set(['Eve', 'Sarah', 'Hagar', 'Rebekah', 'Rachel', 'Jochebed', 'Miriam', 'Rahab', 'Deborah', 'Ruth', 'Naomi', 'Hannah', 'Abigail', 'Queen of Sheba', 'Huldah', 'Esther', 'Mary, mother of Jesus', 'Elizabeth', 'Anna', 'Martha', 'Mary of Bethany', 'Mary Magdalene', 'Tabitha', 'Lydia', 'Priscilla', 'Phoebe', 'Rhoda', 'Monica', 'Brigid of Kildare', 'Joan of Arc', 'Th\u00e9r\u00e8se of Lisieux', 'Clare of Assisi', 'Mary of Egypt', 'Cecilia', 'Kateri Tekakwitha', 'Josephine Bakhita', 'Teresa of \u00c1vila', 'Catherine of Siena', 'Shiphrah and Puah', 'Daughters of Zelophehad', 'Euodia and Syntyche', 'Jairus\u2019s daughter']);
  for (const name of L.DRESSED) {
    const look = L.lookOf(name);
    for (const one of [look, look.brother ?? look]) {
      if (women.has(name)) assert.ok(!one.beard && one.head.wear !== 'bald', `${name} is dressed as a man`);
      else assert.ok(!['nun', 'veil'].includes(one.head.wear), `${name} is dressed as a woman`);
    }
  }
});

test('whoever is two or more is drawn as two, and nobody the Bible calls an Ethiopian is pale', () => {
  for (const name of ['Cyril and Methodius', 'Shiphrah and Puah', 'Euodia and Syntyche', 'Daughters of Zelophehad', 'Shepherds of Bethlehem', 'Wise men from the east']) {
    assert.ok(WHO.some(w => w.name === name), `${name} is in the pack`);
    const { brother } = L.lookOf(name);
    assert.ok(brother, `${name}: one person alone`);
    // (the second one stands near the edge of the board, where a long staff would be cut off)
    assert.ok(!['staff', 'crook', 'rod', 'ladder', 'banner', 'bow', 'cross', 'broom'].includes(brother.holds), `${name}: what the second one holds does not fit`);
  }
  for (const name of ['Man of Ethiopia', 'Ebed-melech']) assert.equal(L.lookOf(name).skin, 3, name);
});
