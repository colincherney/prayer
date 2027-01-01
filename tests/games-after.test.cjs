// What comes after a daily puzzle (src/games/After.tsx), and the morning nudge (src/games/nudge.ts): which step is
// offered, which words of a verse are prayed, and when a notification is set, moved and taken back.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { makeWorld } = require('./helpers/labsHarness.cjs');

const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const { WORDS } = load('src/games/packs/word.ts');
const { prayLine } = load('src/games/prayLine.ts');
const { BREATH_LINES } = load('src/experiments/verses/breath.ts');
const { nextStep, NEXT, prayWords } = load('src/games/nextStep.ts');
const { leftToday } = load('src/games/today.ts');

/* ------------------------------ the line that is prayed ------------------------------ */

const plain = s => s.toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, ' ').trim();

test('a line to pray is the verse\u2019s own words, in their own order', () => {
  let found = 0;
  for (const item of WORDS) {
    const line = prayLine(item);
    if (!line) continue;
    found++;
    const verse = plain(item.text);
    const at = verse.indexOf(plain(line.inhale));
    assert.ok(at >= 0, `${item.ref}: "${line.inhale}" is in the verse`);
    assert.ok(verse.indexOf(plain(line.exhale), at + plain(line.inhale).length) >= 0, `${item.ref}: "${line.exhale}" comes after it`);
    for (const half of [line.inhale, line.exhale]) assert.ok(half.length >= 5 && half.length <= 62, `${item.ref}: "${half}" is one breath long`);
    assert.match(line.inhale, /^[A-Z]/, item.ref);
    assert.match(line.exhale, /[.!?]$/, item.ref);
    assert.doesNotMatch(`${line.inhale} ${line.exhale}`, /\b(said|saith|answered|asked)\b/i, item.ref);
  }
  assert.ok(found > 110 && found < 160, `${found} of ${WORDS.length} verses have one`);
});

test('the famous ones keep the line Meditation already has, and stories have none', () => {
  const of = ref => prayLine(WORDS.find(w => w.ref === ref));
  for (const ref of ['Psalm 46:10', 'Matthew 11:28', 'Psalm 4:8', 'John 15:4']) {
    const known = BREATH_LINES.find(l => l.source === ref);
    assert.deepEqual(of(ref), { inhale: known.inhale, exhale: known.exhale }, ref);
  }
  assert.deepEqual(of('Psalm 23:2'), { inhale: 'He maketh me to lie down in green pastures:', exhale: 'he leadeth me beside the still waters.' });
  for (const ref of ['Genesis 25:25', 'Leviticus 11:30', 'Esther 8:14', 'Matthew 22:19', 'Job 39:19', 'Proverbs 8:12', 'Genesis 45:28', 'Ecclesiastes 12:12']) assert.equal(of(ref), null, ref);
});

test('a verse nobody here has seen only gets a line when it is surely a prayer', () => {
  const line = prayLine({ ref: 'Psalm 145:2', text: 'Every day will I bless thee; and I will praise thy name for ever and ever.', word: 'bless' });
  assert.deepEqual(line, { inhale: 'Every day will I bless thee;', exhale: 'and I will praise thy name for ever and ever.' });
  for (const text of [
    'And Abraham went and took the ram, and offered him up for a burnt offering in the stead of his son.',
    'Then Peter said unto them, Repent, and be baptized every one of you.',
    'Who is this that cometh up from the wilderness, leaning upon her beloved?',
    'Amen.',
    '',
  ]) assert.equal(prayLine({ ref: 'Nowhere 1:1', text }), null, text);
});

/* ------------------------------ one clear next step ------------------------------ */

const ALL = ['manna', 'crossword', 'whoami'];
test('with a verse in front of you the step is to pray with it, and then the next of today\u2019s three', () => {
  const manna = over => nextStep({ verseHere: true, verseToday: true, prayed: false, left: ['crossword', 'whoami'], ...over });
  assert.deepEqual(manna(), { main: 'pray', also: ['crossword'], complete: false });
  assert.deepEqual(manna({ prayed: true }), { main: 'crossword', also: ['pray'], complete: false });
  assert.deepEqual(manna({ left: ['whoami'] }), { main: 'pray', also: ['whoami'], complete: false });
  assert.deepEqual(manna({ left: [] }), { main: 'pray', also: [], complete: true }, 'the day is complete, and can still be prayed');
  assert.deepEqual(manna({ left: [], prayed: true }), { main: null, also: ['pray'], complete: true }, 'nothing is pushed on anybody who has done it all');
});

test('without one it is the next of today\u2019s three, and today\u2019s verse is offered quietly', () => {
  const other = over => nextStep({ verseHere: false, verseToday: true, prayed: false, left: ['whoami'], ...over });
  assert.deepEqual(other(), { main: 'whoami', also: ['pray'], complete: false });
  assert.deepEqual(other({ prayed: true }), { main: 'whoami', also: [], complete: false });
  assert.deepEqual(other({ verseToday: false, left: ['manna', 'whoami'] }), { main: 'manna', also: [], complete: false }, 'no verse of today before today\u2019s Manna');
  assert.deepEqual(other({ left: [] }), { main: 'pray', also: [], complete: true });
  assert.deepEqual(other({ left: [], prayed: true }), { main: null, also: [], complete: true });
});

test('one more after today\u2019s is not the end of anything', () => {
  for (const left of [[], ['whoami'], ALL]) {
    for (const prayed of [false, true]) {
      assert.deepEqual(nextStep({ verseHere: true, verseToday: true, prayed, left, extra: true }), { main: null, also: ['pray'], complete: false });
      assert.deepEqual(nextStep({ verseHere: false, verseToday: true, prayed, left, extra: true }), { main: null, also: [], complete: false });
    }
  }
});

test('there is never more than one filled button, and never the same step twice', () => {
  for (let n = 0; n < 8; n++) {
    const left = ALL.filter((_, i) => n & (1 << i));
    for (const verseHere of [true, false]) for (const verseToday of [true, false]) for (const prayed of [true, false]) for (const extra of [true, false]) {
      const plan = nextStep({ verseHere, verseToday, prayed, left, extra });
      const steps = [plan.main, ...plan.also].filter(Boolean);
      assert.equal(new Set(steps).size, steps.length);
      assert.ok(steps.length <= 2);
      assert.ok(steps.every(s => (s === 'pray' ? verseHere || verseToday : left.includes(s))), 'nothing is offered that is not there');
      assert.equal(plan.complete, !extra && !left.length);
    }
  }
  assert.deepEqual(Object.keys(NEXT), leftToday({}, '2027-01-02').map(g => g.id), 'every game of the day has its words');
  assert.equal(prayWords(true, false), 'Pray with this verse');
  assert.equal(prayWords(true, true), 'Pray with it again');
  assert.equal(prayWords(false, false), 'Pray with today\u2019s verse');
});

test('a page only ever prays words that a game handed to it', () => {
  const { handOver, verseFor } = load('src/games/prayed.ts');
  assert.equal(verseFor('Psalm 46:10'), null, 'a link can name a verse, but brings no words');
  const verse = WORDS[0];
  handOver(verse);
  assert.equal(verseFor(verse.ref), verse);
  for (const ref of ['Psalm 1:1', undefined, null, ['Psalm 1:1'], {}]) assert.equal(verseFor(ref), null);
  for (const page of ['src/app/labs/breath.tsx', 'src/app/labs/reading.tsx']) {
    assert.match(read(page), /useLocalSearchParams<\{ verse\?: string \}>\(\)/, `${page} takes only the name of a verse`);
    assert.match(read(page), /verseFor\(asked\)/, page);
  }
});

test('"again" is only said of the verse that was prayed, and on its day', () => {
  const { prayedOn } = load('src/games/prayed.ts');
  const last = '2027-01-02 Psalm 46:10';
  assert.deepEqual(prayedOn(last, '2027-01-02', 'Psalm 46:10'), { today: true, thisOne: true });
  assert.deepEqual(prayedOn(last, '2027-01-02', 'Ruth 1:16'), { today: true, thisOne: false }, 'another verse on the same day');
  assert.deepEqual(prayedOn(last, '2027-01-02'), { today: true, thisOne: false });
  assert.deepEqual(prayedOn(last, '2027-01-03', 'Psalm 46:10'), { today: false, thisOne: false });
  // an extra word has no day, and nobody has prayed yet: those two nothings are not the same day
  assert.deepEqual(prayedOn('', '', 'Psalm 46:10'), { today: false, thisOne: false });
  assert.deepEqual(prayedOn(last, '', 'Psalm 46:10'), { today: false, thisOne: false });
  assert.deepEqual(prayedOn('', '2027-01-02', 'Psalm 46:10'), { today: false, thisOne: false });
});

test('in Meditation the longest line has room above the buttons, on every phone', () => {
  const page = read('src/app/labs/breath.tsx');
  const rule = page.match(/const ring = (.*);/)[1];
  const slack = Number(page.match(/const SLACK = ([\d.]+);/)[1]);
  const size = (W, room) => {
    const short = room < 600;
    return { short, words: short ? 125 : 149, ring: new Function('W', 'room', 'short', 'words', 'SLACK', `return ${rule}`)(W, room, short, short ? 125 : 149, slack) };
  };
  // the phone, and what its edges leave: SE (first), SE (third), mini, 14, Pro Max
  for (const [W, room, at] of [[320, 548, 150], [375, 647, 180], [375, 728, 250], [390, 763, 315], [430, 839, 320]]) {
    const { short, words, ring } = size(W, room);
    assert.ok(ring >= at - 12 && ring <= Math.min(W - 60, 320), `${W} wide: the ring is ${Math.round(ring)}`);
    assert.ok((short ? 297 : 345) + words + ring * (1 - 2 * slack) <= room + 0.5, `${W} by ${room}: title, ring, words and buttons fit`);
  }
});

/* ------------------------------ what the nudge says ------------------------------ */

/** The nudge with everything round it pretended: what the phone would hold, and what it lets the app do. */
function phone({ os = 'ios', allowed = true, grants = true, kept = {}, others = 0, broken = false } = {}) {
  const store = new Map(Object.entries(kept));
  const waiting = new Map(Array.from({ length: others }, (_, i) => [`other-${i}`, { identifier: `other-${i}` }]));
  const log = { asked: 0, set: 0, cancelled: 0, looked: 0, channels: [], most: 0 };
  let status = allowed ? 'granted' : 'denied';
  let busy = 0;
  const slow = async f => {
    log.most = Math.max(log.most, ++busy);
    await new Promise(r => setImmediate(r));
    busy--;
    if (broken) throw new Error('no notifications here');
    return f();
  };
  const nudge = load('src/games/nudge.ts', {
    react: { useEffect: f => f(), useSyncExternalStore: (_sub, get) => get() },
    'react-native': { Platform: { OS: os } },
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async k => store.get(k) ?? null, setItem: async (k, v) => void store.set(k, v) } },
    'expo-notifications': {
      AndroidImportance: { DEFAULT: 3 },
      SchedulableTriggerInputTypes: { CALENDAR: 'calendar', DATE: 'date' },
      getPermissionsAsync: () => slow(() => ({ status })),
      requestPermissionsAsync: () => slow(() => (log.asked++, (status = grants ? 'granted' : 'denied'), { status })),
      getAllScheduledNotificationsAsync: () => slow(() => (log.looked++, [...waiting.values()])),
      cancelScheduledNotificationAsync: id => slow(() => (log.cancelled++, void waiting.delete(id))),
      scheduleNotificationAsync: n => slow(() => (log.set++, waiting.set(n.identifier, n), n.identifier)),
      setNotificationChannelAsync: async (id, c) => void log.channels.push([id, c.name]),
    },
  });
  return { nudge, store, waiting, log, ours: () => [...waiting.values()].filter(n => n.identifier.startsWith('manna-')), permit: on => (status = on ? 'granted' : 'denied'), state: who => nudge.useNudge(who) };
}
const { LINES, lineOn, TITLE, coming, counted, isAsking, readNudge, DAYS } = phone().nudge;
const { localDay } = load('src/games/day.ts');
const day = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);

test('twenty short warm lines, and never the same one two days running', () => {
  assert.equal(TITLE, 'Fresh manna');
  assert.equal(new Set(LINES).size, LINES.length);
  assert.ok(LINES.length >= 20);
  for (let n = 0; n < 1200; n++) {
    assert.notEqual(lineOn(day(n)), lineOn(day(n + 1)), day(n));
    assert.equal(new Set(Array.from({ length: LINES.length }, (_, k) => lineOn(day(n + k)))).size, LINES.length, 'all of them go by before one comes back');
  }
  for (const line of LINES) {
    assert.ok(line.length <= 72, `"${line}" fits on a locked phone`);
    assert.match(line, /^[A-Z].*\.$/, line);
    assert.doesNotMatch(line, /[!'"]|missed|streak|forg[eo]t|haven|don\u2019t|last chance/i, `"${line}" asks nothing of anybody`);
  }
});

test('no line gives a day\u2019s word away', () => {
  const words = new Set(WORDS.map(w => w.word));
  // (five letters long, and nowhere in the King James text: these can never be one)
  const never = new Set(['tries', 'verse', 'bible', 'today', 'hurry', 'keeps']);
  for (const line of LINES) {
    for (const w of line.toLowerCase().match(/[a-z]+/g)) assert.ok(!words.has(w) && (w.length !== 5 || never.has(w)), `"${w}" could be the day\u2019s word, and is in "${line}"`);
  }
});

/* ------------------------------ when it comes ------------------------------ */

function inZone(zone, run) {
  const was = process.env.TZ;
  process.env.TZ = zone;
  try {
    run();
  } finally {
    if (was === undefined) delete process.env.TZ;
    else process.env.TZ = was;
  }
}
const clock = at => `${localDay(at)} ${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;

test('a week of them, one a day, at that time by the clock on the wall', () => {
  for (const zone of ['America/New_York', 'Europe/Athens', 'Asia/Kolkata', 'Pacific/Auckland', 'America/St_Johns', 'Pacific/Kiritimati', 'UTC']) {
    inZone(zone, () => {
      const now = new Date(2027, 4, 29, 21, 10);
      const list = coming({ now, hour: 8, minute: 15, done: false });
      assert.equal(list.length, DAYS, zone);
      list.forEach((c, i) => {
        assert.equal(clock(c.at), `${localDay(new Date(2027, 4, 30 + i, 12))} 08:15`, zone);
        assert.equal(c.day, localDay(c.at));
        assert.equal(c.body, lineOn(c.day));
      });
      assert.equal(new Set(list.map(c => c.id)).size, DAYS);
    });
  }
});

test('the clocks going forward and back change nothing at eight in the morning', () => {
  inZone('America/New_York', () => {
    for (const now of [new Date(2027, 2, 12, 20), new Date(2027, 10, 5, 20)]) { // (14 March and 7 November)
      const list = coming({ now, hour: 8, minute: 0, done: false });
      assert.ok(list.every(c => c.at.getHours() === 8 && c.at.getMinutes() === 0));
      const gaps = list.slice(1).map((c, i) => (c.at - list[i].at) / 3600000);
      assert.equal(gaps.filter(g => g !== 24).length, 1, 'one of the days is an hour shorter or longer');
    }
    // a time in the night that is skipped, and one that comes twice: one nudge for the day, either way
    for (const [now, hour] of [[new Date(2027, 2, 13, 12), 2], [new Date(2027, 10, 6, 12), 1]]) {
      const list = coming({ now, hour, minute: 30, done: false });
      assert.deepEqual(list.map(c => c.day), Array.from({ length: DAYS }, (_, i) => localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1 + i, 12))));
    }
  });
});

test('today\u2019s comes only if its time is still to come and today\u2019s word is not finished', () => {
  const at = (h, m, over) => coming({ now: new Date(2027, 0, 31, h, m), hour: 8, minute: 0, done: false, ...over })[0].day;
  assert.equal(at(7, 59), '2027-01-31');
  assert.equal(at(8, 0), '2027-02-01', 'not one for this very minute');
  assert.equal(at(7, 0, { done: true }), '2027-02-01');
  // just before and just after midnight
  assert.equal(at(23, 59), '2027-02-01');
  assert.equal(coming({ now: new Date(2027, 1, 1, 0, 1), hour: 8, minute: 0, done: false })[0].day, '2027-02-01');
  assert.equal(coming({ now: new Date(2027, 1, 1, 0, 1), hour: 0, minute: 0, done: false })[0].day, '2027-02-02', 'midnight itself has gone by');
  // over the end of a year, and the 29th of February
  assert.equal(coming({ now: new Date(2027, 11, 31, 9), hour: 8, minute: 0, done: false })[0].day, '2028-01-01');
  assert.ok(coming({ now: new Date(2028, 1, 26, 9), hour: 8, minute: 0, done: false }).some(c => c.day === '2028-02-29'));
});

test('an iPhone\u2019s 64 waiting notifications are never filled up', () => {
  const many = others => coming({ now: new Date(2027, 0, 1, 9), hour: 8, minute: 0, done: false, others }).length;
  assert.deepEqual([0, 50, 53, 57, 60, 64, 200].map(many), [7, 7, 7, 3, 0, 0, 0]);
});

/* ------------------------------ asking once ------------------------------ */

test('the question comes on the third day, and on no other', () => {
  let n = readNudge(null);
  assert.ok(!isAsking(n, day(0)));
  const asks = [];
  for (const d of [day(0), day(0), day(3), day(3), day(4), day(4), day(5), day(9)]) {
    n = counted(n, d);
    asks.push(isAsking(n, d));
  }
  assert.deepEqual(asks, [false, false, false, false, true, true, false, false], 'looking at the ending again does not count, and nobody is asked on the fourth');
  const third = { ...readNudge(null), times: 3, last: day(4) };
  assert.ok(isAsking(third, day(4)));
  assert.ok(!isAsking({ ...third, asked: true }, day(4)), 'not after an answer');
  assert.ok(!isAsking({ ...third, who: 'me' }, day(4)), 'not when it is on already');
});

test('whatever was saved is read back safely, and off is what it is until somebody switches it on', () => {
  const off = { who: '', hour: 8, minute: 0, asked: false, times: 0, last: '' };
  for (const raw of [null, 'x', 7, [], { who: 4, hour: 99, minute: -1, asked: 'yes', times: 1.5, last: 'today' }]) assert.deepEqual(readNudge(raw), off);
  const on = { who: 'me', hour: 6, minute: 30, asked: true, times: 12, last: '2027-02-28' };
  assert.deepEqual(readNudge(JSON.parse(JSON.stringify(on))), on);
});

/* ------------------------------ on the phone ------------------------------ */

const soon = { hour: 23, minute: 59 }; // later today, whenever the tests are run (except in the last minute of the day)

test('nothing is set for anybody who has not asked', async () => {
  const p = phone();
  await p.nudge.keepNudges('me');
  await p.nudge.mannaFinished('me', localDay());
  assert.equal(p.waiting.size, 0);
  assert.equal(p.log.asked, 0, 'and the phone is not asked for leave either');
  assert.equal(p.state('me').on, false);
});

test('Yes: a week of them, which open Manna; No thanks: none, and no second question', async () => {
  const p = phone({ allowed: false });
  assert.equal(await p.nudge.nudgeOn('me', soon), true);
  assert.equal(p.log.asked, 1);
  assert.equal(p.ours().length, DAYS);
  for (const n of p.ours()) {
    assert.equal(n.content.title, 'Fresh manna');
    assert.ok(LINES.includes(n.content.body));
    assert.deepEqual(n.content.data, { type: 'manna' });
    assert.equal(n.trigger.type, 'calendar');
    assert.deepEqual([n.trigger.hour, n.trigger.minute, n.trigger.timezone, n.trigger.repeats], [23, 59, undefined, undefined], 'by the clock of wherever the phone is');
  }
  assert.equal(p.state('me').on, true);
  await p.nudge.nudgeOff();
  assert.equal(p.ours().length, 0, 'switched off is off');
  assert.equal(p.state('me').asked, true);

  const no = phone();
  await no.nudge.nudgeOff();
  assert.equal(no.log.asked + no.log.set, 0);
  assert.equal(no.state('me').asked, true);
});

test('a phone that says no: nothing is set, and it is not asked about again', async () => {
  const p = phone({ allowed: false, grants: false });
  assert.equal(await p.nudge.nudgeOn('me'), false);
  assert.equal(p.ours().length, 0);
  assert.equal(p.state('me').on, false);
  assert.equal(p.state('me').asked, true);
  await p.nudge.keepNudges('me');
  assert.equal(p.ours().length, 0);
  assert.equal(p.log.asked, 1);
  // they said yes, and then allow it in the phone's own settings: the app is taken out again, and there they are
  p.permit(true);
  await p.nudge.keepNudges('me');
  assert.equal(p.ours().length, DAYS);
  assert.equal(p.state('me').on, true);
  assert.equal(p.log.asked, 1);
});

test('the question about the nudge stays up while the phone asks, and cannot be answered twice', async () => {
  const w = makeWorld({ name: 'phone', width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty', tiny: true, storage: {} });
  const { AskNudge } = w.load(path.join(root, 'src/games/After.tsx'));
  const look = async props => {
    const text = await w.mount('question', w.React.createElement(AskNudge, { answer: null, onYes() {}, onNo() {}, ...props }), { presses: 4 });
    return { text, did: w.mount.did };
  };
  const asked = await look({});
  assert.ok(asked.did.includes('press "Yes, mornings"') && asked.did.includes('press "No thanks"'));
  const waiting = await look({ waiting: true });
  assert.match(waiting.text, /Want a nudge/);
  assert.deepEqual(waiting.did, []);
  assert.deepEqual(w.problems, [], w.problems.join('\n'));
});

test('opening the app fills up what is missing, and touches nothing when nothing is', async () => {
  const p = phone();
  await p.nudge.nudgeOn('me', soon);
  const before = { ...p.log };
  await p.nudge.keepNudges('me');
  assert.deepEqual([p.log.set, p.log.cancelled], [before.set, before.cancelled]);
  // three of them have gone by
  for (const n of p.ours().slice(0, 3)) p.waiting.delete(n.identifier);
  await p.nudge.keepNudges('me');
  assert.equal(p.ours().length, DAYS);
  assert.equal(p.log.set, before.set + 3);
});

test('finishing today\u2019s word takes today\u2019s nudge back', async () => {
  const p = phone();
  await p.nudge.nudgeOn('me', soon);
  const today = localDay();
  assert.ok(p.ours().some(n => n.identifier.includes(today)));
  p.store.set('saint.games.played', JSON.stringify({ manna: today })); // what markPlayed() writes
  await p.nudge.mannaFinished('me', today);
  assert.ok(!p.ours().some(n => n.identifier.includes(today)));
  assert.equal(p.ours().length, DAYS, 'and the week ahead is full again');
});

test('another time moves them all', async () => {
  const p = phone();
  await p.nudge.nudgeOn('me', { hour: 7, minute: 0 });
  await p.nudge.nudgeAt('me', 9, 30);
  assert.equal(p.ours().length, DAYS);
  assert.ok(p.ours().every(n => n.trigger.hour === 9 && n.trigger.minute === 30));
  assert.equal(p.state('me').hour, 9);
});

test('a time being chosen on a wheel never has two at work at once, and the last one counts', async () => {
  const p = phone();
  await p.nudge.nudgeOn('me', { hour: 7, minute: 0 });
  await Promise.all(Array.from({ length: 30 }, (_, i) => p.nudge.nudgeAt('me', 9, i)));
  await p.nudge.keepNudges('me');
  assert.equal(p.log.most, 1);
  assert.ok(p.ours().length === DAYS && p.ours().every(n => n.trigger.minute === 29));
});

test('they are taken back when nobody is signed in, when it is somebody else, and when the phone forbids them', async () => {
  const p = phone({ others: 2 });
  await p.nudge.nudgeOn('me', soon);
  await p.nudge.keepNudges('');
  assert.equal(p.ours().length, 0, 'signed out');
  await p.nudge.keepNudges('somebody else');
  assert.equal(p.ours().length, 0, 'they have not asked');
  assert.equal(p.state('somebody else').on, false);
  await p.nudge.keepNudges('me');
  assert.equal(p.ours().length, DAYS, 'back again');
  p.permit(false);
  await p.nudge.keepNudges('me');
  assert.equal(p.ours().length, 0);
  assert.equal(p.state('me').on, false, 'and the switch in the settings says so');
  p.permit(true);
  await p.nudge.keepNudges('me');
  assert.equal(p.ours().length, DAYS);
  assert.equal(p.waiting.size - p.ours().length, 2, 'notifications of other kinds are left alone all the while');
});

test('on Android they have a channel of their own; in a browser there are none at all', async () => {
  const droid = phone({ os: 'android' });
  await droid.nudge.nudgeOn('me', soon);
  assert.deepEqual(droid.log.channels[0], ['manna', 'Fresh manna']);
  assert.ok(droid.ours().every(n => n.trigger.type === 'date' && n.trigger.date instanceof Date && n.trigger.channelId === 'manna'));
  const web = phone({ os: 'web' });
  assert.equal(await web.nudge.nudgeOn('me'), false);
  assert.equal(web.log.looked + web.log.asked, 0);
});

test('a phone that cannot do it at all breaks nothing', async () => {
  const p = phone({ broken: true });
  assert.equal(await p.nudge.nudgeOn('me'), false);
  await p.nudge.keepNudges('me');
  await p.nudge.mannaFinished('me', localDay());
  await p.nudge.nudgeOff();
});

test('tapping it opens Manna', () => {
  const { notificationDestination } = load('src/lib/notificationDestination.ts');
  assert.equal(notificationDestination({ type: 'manna' }), '/games/manna');
  assert.equal(notificationDestination({ type: 'manna', url: 'https://example.com' }), '/games/manna', 'and nothing else, whatever else it says');
  assert.ok(fs.existsSync(path.join(root, 'src/app/games/manna.tsx')));
});
