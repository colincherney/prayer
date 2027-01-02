// The Home page (src/components/home): what it says at each hour, in every room and in every state of the day; that it
// never claims anything that is not known; and how often it asks the server, also for the quests (src/lib/quests.ts).
'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const contrast = load('src/components/saint/contrast.ts');
const months = load('src/components/saint/monthlyRooms.ts');
const { PRAYER_ROOMS } = load('src/components/saint/prayerRoom.ts', { './contrast': contrast, './monthlyRooms': months });
const theme = load('src/components/saint/theme.ts', { './contrast': contrast });
const W = load('src/components/home/words.ts', { '@/components/saint/theme': theme, '@/components/saint/monthlyRooms': months });
const { homeLine } = load('src/games/homeLine.ts');
const M = load('src/games/manna/rules.ts');

/** Every look: the rooms by name, and the flat themes, which have no season of their own. */
const LOOKS = [...Object.keys(PRAYER_ROOMS).map(name => [name, W.wordsOfRoom(name)]), ...Object.keys(theme.THEMES).map(name => [name, W.wordsOfRoom(null)])];
const YEAR = Array.from({ length: 365 }, (_, i) => new Date(2027, 0, 1 + i, 9, 30));
const CLOSING = 'That is today, well kept. Go in peace.';

/* ------------------------------ the day and the verse ------------------------------ */

test('one verse a day in every look, another one tomorrow, and never a paragraph', () => {
  assert.ok(LOOKS.length >= 27, `only ${LOOKS.length} looks were read`);
  for (const [name, { verses }] of LOOKS) {
    const seen = new Set();
    for (const day of YEAR) {
      const verse = W.verseFor(verses, day);
      assert.ok(verse.text && verse.ref && verses.includes(verse), `${name}, ${day}`);
      assert.ok(verse.text.length <= 66, `${name}: "${verse.text}" is ${verse.text.length} letters`);
      const at = (date, hour) => W.verseFor(verses, new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, 59));
      assert.ok([0, 3, 23].every(hour => at(day, hour) === verse), `${name}: the same all day`);
      assert.notEqual(at(new Date(2027, day.getMonth(), day.getDate() + 1), 9), verse, `${name}: the same two days running`);
      seen.add(verse);
    }
    assert.ok(seen.size >= 5, `${name}: only ${seen.size} verses in a year`);
    // (whole, it is too long for the sky: "there am I" is not where it ends)
    for (const verse of seen) assert.doesNotMatch(verse.text, /\bam I$|,$/, `${name}: "${verse.text}" stops in the middle`);
  }
});

test('the day is called what it is at every hour, and it is morning from four', () => {
  const at = hour => W.dayLine(new Date(2027, 9, 10, hour, 0));
  const parts = { 0: 'Early Sunday', 4: 'Sunday morning', 12: 'Sunday afternoon', 17: 'Sunday evening', 21: 'Sunday night' };
  let now = '';
  for (let hour = 0; hour < 24; hour++) {
    now = parts[hour] ?? now;
    assert.equal(at(hour), `${now}, October 10`, `at ${hour}`);
  }
  assert.equal(W.dayLine(new Date(2027, 9, 10, 3, 59)), 'Early Sunday, October 10');
  assert.equal(W.dayLine(new Date(2028, 1, 29, 20, 59)), 'Tuesday evening, February 29');
});

test('the line over the verse never says what the verse says', () => {
  // (each word by its first four letters: "courage" is in "courageous")
  const words = s => s.toLowerCase().replace(/^find /, '').split(/[^a-z]+/).filter(w => w && !/^(a|and|as|be|he|in|is|like|my|of|the)$/.test(w)).map(w => w.slice(0, 4));
  const said = {};
  for (const [name, room] of LOOKS) {
    for (const day of YEAR) {
      const { text } = W.verseFor(room.verses, day);
      const line = W.skyLine(room, undefined, text, false, day);
      if (!room.season) assert.equal(line, null);
      if (line === null) continue;
      for (const part of line.split(' \u00B7 ')) assert.ok(words(part).some(w => !words(text).includes(w)), `${name}: "${line}" over "${text}"`);
      assert.ok(line.length <= 26, `"${line}" is long`);
      (said[name] ??= new Set()).add(line);
    }
  }
  for (const [name, room] of LOOKS) if (room.season) assert.ok(said[name].has(room.season), `${name}: "${room.season}" is said on other days`);
  // the ones that were seen twice, and what is there instead
  const MONTH = { m2027mar: 2, m2027apr: 3, m2027may: 4, m2027jun: 5, m2027aug: 7, m2027sep: 8 };
  const over = (room, text, now = new Date(2027, MONTH[room], 5)) => W.skyLine(W.wordsOfRoom(room), undefined, text, false, now);
  assert.equal(over('m2027aug', 'The Lord is my shepherd'), 'Find rest');
  assert.equal(over('m2027may', 'Consider the lilies of the field'), 'Find peace');
  assert.equal(over('m2027apr', 'He is not here: for he is risen'), 'Eastertide');
  assert.equal(over('m2027sep', 'Taste and see that the Lord is good'), null, 'neither "Taste and see" nor "Find goodness"');
  assert.equal(over('m2027jun', 'Be still, and know that I am God'), null);
  assert.equal(over('m2027mar', 'Be strong and of a good courage'), null);
  // the event's own ribbon says its name already
  assert.equal(W.skyLine(W.wordsOfRoom('winter'), 'The Long Winter', 'He giveth snow like wool', false, new Date(2027, 0, 2)), null);
});

test('a feast is only named in its own season, right under the date as it is', () => {
  const says = (room, ...date) => W.skyLine(W.wordsOfRoom(room), undefined, 'Casting all your care upon him', false, new Date(...date));
  assert.equal(says('m2027dec', 2027, 11, 24), 'Advent \u00B7 Come, Emmanuel');
  assert.equal(says('m2027dec', 2027, 11, 25), 'Come, Emmanuel', 'on Christmas Day');
  assert.equal(says('halloween', 2026, 9, 31), 'All Hallows\u2019 Eve');
  assert.equal(says('halloween', 2027, 0, 2), 'Find light');
  assert.equal(says('m2027jan', 2027, 0, 2), 'New year \u00B7 New mercies');
  assert.equal(says('m2027jan', 2027, 6, 8), 'New mercies');
  assert.equal(says('m2027apr', 2027, 6, 8), 'He is risen');
});

/* ------------------------------ what is said of the day ------------------------------ */

const DAY = '2027-01-02';
const NOTHING = { lit: null, prayed: null, wrote: null };
const round = rows => ({ ...M.begin({ word: 'grace', ref: 'Psalm 23:1', text: 'Here is grace in a verse.', hint: 'A gift.' }, DAY), rows });
const MANNA = { new: homeLine({}, null, DAY), begun: homeLine({}, round(['light', 'crown']), DAY), gathered: homeLine({ manna: DAY }, null, DAY) };

test('the two plates say what happens, in a line that fits on them', () => {
  for (const narrow of [false, true]) {
    for (const prayed of [null, 0, 1, 2, 12, 300]) {
      const { others, paired, saidOthers, saidPaired } = W.plateLines(prayed, narrow);
      for (const line of [others, paired]) assert.ok(line.length <= (narrow ? 27 : 32), `"${line}" is ${line.length} letters`);
      assert.equal(/\d/.test(others), !!prayed, 'a number only when there is one');
      assert.equal(/\d/.test(saidOthers), !!prayed);
      assert.match(paired, /no\snames/i);
      assert.match(paired, /\bask/i, 'that you may bring something of your own is said where it can be seen');
      assert.match(saidPaired, /^Pray right now\. .*nobody gives a name/i);
      // nobody is there at that moment (src/app/pair.tsx), so it may not sound as if somebody were
      assert.doesNotMatch(paired + saidPaired, /together|waiting|online|paired with|!/i);
      assert.ok(saidOthers.startsWith('Pray for others. ') && saidOthers.length > others.length);
    }
  }
  assert.equal(W.plateLines(null, false).others, W.plateLines(0, false).others, 'not known is not told as none');
  assert.equal(W.plateLines(2, false).others, 'Prayed for 2 today. One more?');
});

test('the doors: what is not known says something that is true anyway', () => {
  const lines = (manna, done, place) => W.doorsFor(manna, { ...NOTHING, ...done }, place).map(d => `${d.name}: ${d.line}`);
  assert.deepEqual(lines(MANNA.new, {}, null), ['Manna: New today', 'Quests: For today', 'Bible: Open it', 'Journal: Write a line']);
  assert.deepEqual(lines(MANNA.new, { lit: 0, prayed: 0, wrote: 0 }, null), lines(MANNA.new, {}, null), 'nothing changes when the answer is "none"');
  assert.deepEqual(lines(MANNA.begun, { lit: 2, wrote: 1 }, 'John 3'), ['Manna: 4 tries left', 'Quests: 2 of 4 done', 'Bible: John 3', 'Journal: Written today']);
  assert.deepEqual(lines(MANNA.gathered, { lit: 4, wrote: 2 }, '2 Thessalonians 3'), ['Manna: Gathered', 'Quests: All done', 'Bible: Read on', 'Journal: Written today']);
  for (const lit of [null, 0, 1, 2, 3, 4]) {
    const [, quests, bible, journal] = W.doorsFor(MANNA.new, { ...NOTHING, lit }, null);
    assert.equal(/\d|\bfour\b|\ball\b/i.test(quests.line + quests.said), !!lit, `${lit}: a number only when it is known`);
    for (const d of [quests, bible, journal]) assert.ok(d.line.length <= 13 && d.said.startsWith(`${d.name}. `) && !/undefined|null|!/.test(d.said));
  }
  const routes = W.doorsFor(MANNA.new, NOTHING, null).map(d => d.route);
  assert.deepEqual(routes, ['/games/manna', '/quests', '/bible', '/biography']);
});

test('the day is called kept only when all of it is really done', () => {
  let kept = 0;
  for (const manna of Object.values(MANNA)) {
    for (const lit of [null, 0, 3, 4]) {
      for (const prayed of [null, 0, 1]) {
        const all = manna === MANNA.gathered && lit === 4 && prayed === 1;
        assert.equal(W.isKept(manna, { lit, prayed, wrote: null }), all, `${manna.line}, ${lit} quests, prayed ${prayed}`);
        kept += all ? 1 : 0;
      }
    }
  }
  assert.equal(kept, 1);
  // it takes the place of the season's line, and of nothing else
  for (const [, room] of LOOKS) for (const event of [undefined, room.season]) assert.equal(W.skyLine(room, event, room.verses[0].text, true, YEAR[0]), CLOSING);
});

/* ------------------------------ on a phone ------------------------------ */

/**
 * A phone with nothing on its screen but one of the app's hooks. What `use` gives is in `p.got`, and everything it gave since
 * the phone was switched on in `p.frames`. The server has what is in `server`; `p.asked` is what it was asked for.
 */
async function phone(files, use, { at = `${DAY}T10:00:00`, who = 'ann', store = {}, server = {}, offline = false }) {
  const RealDate = Date;
  const p = { now: new RealDate(at).getTime(), who, store: { ...store }, server: { quests: [], prayed: 0, wrote: 0, ...server }, offline, asked: [], heads: true, problems: [], frames: [] };
  class PhoneDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(p.now);
    }
    static now() {
      return p.now;
    }
  }
  const runtime = createRuntime(m => p.problems.push(m));
  const R = runtime.api;
  const [focus, back] = [new Set(), new Set()];
  let here = true;
  const onPhone = async what => {
    globalThis.Date = PhoneDate;
    try {
      const out = await what();
      for (let i = 0; i < 14; i++) {
        runtime.settle(React.createElement(Screen));
        for (let n = 0; n < 8; n++) await new Promise(r => setImmediate(r));
        if (!runtime.isDirty()) break;
      }
      return out;
    } finally {
      globalThis.Date = RealDate;
    }
  };

  const AsyncStorage = {
    getItem: async k => p.store[k] ?? null,
    setItem: async (k, v) => void (p.store[k] = v),
    removeItem: async k => void delete p.store[k],
    multiGet: async ks => ks.map(k => [k, p.store[k] ?? null]),
    getAllKeys: async () => Object.keys(p.store),
    multiRemove: async ks => ks.forEach(k => delete p.store[k]),
  };
  const storage = { '@react-native-async-storage/async-storage': { __esModule: true, default: AsyncStorage } };
  const freshness = load('src/lib/freshness.ts', {});
  const localCache = load('src/lib/localCache.ts', storage);
  // every request goes by freshness.ts, as it does in the app (src/lib/supabase.ts)
  const send = (method, url, answer) => freshness.noteRequests(async () => (p.offline ? { data: null, count: null, error: { message: 'Network request failed' } } : answer()))(`https://x.test/rest/v1/${url}`, { method });
  const from = table => {
    const is = {};
    const answer = () => {
      const rows = table === 'quest_completions' ? p.server.quests.filter(q => q.who === is.user_id && (!is.day || q.day === is.day)) : [];
      const count = { quest_completions: rows.length, prayer_interactions: p.server.prayed, biography_entries: p.server.wrote }[table] ?? 0;
      return { data: is.head ? null : rows, count, error: null };
    };
    const q = new Proxy({}, {
      get: (_t, k) => (k === 'then'
        ? (ok, no) => (p.asked.push(table), (p.heads &&= !!is.head), send(is.head ? 'HEAD' : 'GET', table, answer)).then(ok, no)
        : (...a) => (k === 'eq' && (is[a[0]] = a[1]), k === 'select' && (is.head = !!a[1]?.head), q)),
    });
    return q;
  };
  const rpc = (name, { p_category: category, p_day: day }) =>
    send('POST', `rpc/${name}`, () => {
      if (p.server.quests.some(q => q.who === p.who && q.day === day && q.category === category)) return { data: null, error: { message: 'already_done_today' } };
      p.server.quests.push({ who: p.who, quest_id: 'p:1', category, tier: 'n', xp: 10, day });
      return { data: { xp: 10, journey_steps: 0, rewarded: false }, error: null };
    });
  const sessions = {};
  const stubs = {
    ...storage,
    react: R,
    'react-native': { __esModule: true, AppState: { addEventListener: (_w, f) => (back.add(f), { remove: () => back.delete(f) }) } },
    'expo-router': {
      __esModule: true,
      useFocusEffect: cb => {
        const on = R.useSyncExternalStore(f => (focus.add(f), () => focus.delete(f)), () => here);
        R.useEffect(() => (on ? cb() : undefined), [cb, on]);
      },
    },
    '@/lib/auth': { __esModule: true, useAuth: () => ({ session: p.who ? (sessions[p.who] ??= { user: { id: p.who } }) : null }) },
    '@/lib/supabase': { __esModule: true, supabase: { from, rpc } },
    '@/lib/launch': { __esModule: true, afterLaunch: f => (f(), () => {}) },
    '@/lib/cloudProgress': { __esModule: true, saveToCloud() {} },
    '@/lib/freshness': freshness,
    '@/lib/localCache': localCache,
    './words': W,
  };
  const mod = Object.assign({}, ...files.map(f => load(f, stubs)));
  function Screen() {
    p.got = use(mod);
    p.frames.push(p.got);
    return null;
  }

  Object.assign(p, {
    /** What the server was asked while this was done. */
    during: async what => {
      const before = p.asked.length;
      await what();
      return p.asked.slice(before);
    },
    wait: seconds => void (p.now += seconds * 1000),
    leave: () => onPhone(() => ((here = false), focus.forEach(f => f()))),
    back: () => onPhone(() => ((here = true), focus.forEach(f => f()))),
    /** The app is opened again with this page in front. */
    reopen: () => onPhone(() => back.forEach(f => f('active'))),
    do: onPhone,
    /** Something is saved elsewhere in the app. */
    save: what => onPhone(() => send('POST', 'somewhere', what)),
  });
  await onPhone(() => localCache.preloadLocal());
  return p;
}

const quest = (category, { day = DAY, who = 'ann', tier = 'n' } = {}) => ({ who, quest_id: 'p:1', category, tier, xp: 10, day });
const TODAY = ['src/components/home/useNow.ts', 'src/components/home/today.ts'];
const home = options => phone(TODAY, ({ useNow, useDay }) => useDay(useNow()), options ?? {});
/** What the page says of the quests, of the journal, and of those prayed for. */
const says = ({ doors, prayed }) => [doors[1].line, doors[3].line, prayed];
const KNOWS_NOTHING = ['For today', 'Write a line', null];
const kept = (data, userId = 'ann') => ({ 'home.today.v1': JSON.stringify({ userId, data: { day: DAY, lit: 2, prayed: 1, wrote: 1, ...data } }) });

test('Home opens with what was known, from its first frame on', async () => {
  const p = await home({ store: kept({}), server: { quests: [quest('prayer'), quest('daily')], prayed: 1, wrote: 1 } });
  assert.deepEqual(says(p.frames[0]), ['2 of 4 done', 'Written today', 1]);
  for (const frame of p.frames) assert.deepEqual(says(frame), says(p.frames[0]), 'and nothing changes when the same answer comes');
  const off = await home({ store: kept({}), offline: true });
  assert.deepEqual(says(off.got), ['2 of 4 done', 'Written today', 1], 'no connection');
  assert.deepEqual([...p.problems, ...off.problems], []);
});

test('what is kept for another day or another account is not shown, and nobody signed in is nobody', async () => {
  const shows = async options => says((await home({ offline: true, ...options })).got);
  assert.deepEqual(await shows({ store: kept({ day: '2027-01-01' }) }), KNOWS_NOTHING, 'yesterday\u2019s');
  assert.deepEqual(await shows({ store: kept({}, 'ben') }), KNOWS_NOTHING, 'somebody else\u2019s');
  const out = await home({ who: null, store: kept({}) });
  assert.deepEqual(says(out.got), KNOWS_NOTHING, 'signed out');
  assert.deepEqual(out.asked, [], 'and nobody is asked about');
  // the other way round: what is learned of one is not shown to the other
  const p = await home({ server: { quests: [quest('prayer')], prayed: 3 } });
  assert.deepEqual(says(p.got), ['1 of 4 done', 'Write a line', 3]);
  p.offline = true;
  p.who = 'ben';
  await p.do(() => {});
  assert.deepEqual(says(p.got), KNOWS_NOTHING);
});

test('left open overnight, the new day starts with nothing done', async () => {
  const p = await home({ at: `${DAY}T23:58:00`, server: { quests: ['prayer', 'scripture', 'service', 'daily'].map(c => quest(c)), prayed: 2 } });
  assert.deepEqual(says(p.got), ['All done', 'Write a line', 2]);
  Object.assign(p, { offline: true });
  p.wait(8 * 3600);
  await p.reopen();
  assert.deepEqual(says(p.got), KNOWS_NOTHING);
  assert.equal(p.got.lit, 0);
});

test('the journey and the harder road are not among the four', async () => {
  const p = await home({ server: { quests: [quest('prayer'), quest('daily', { day: '2027-01-01' })] } });
  assert.equal(p.got.lit, 1);
  const source = require('node:fs').readFileSync(require('node:path').join(root, TODAY[1]), 'utf8');
  assert.match(source, /\.eq\('tier', 'n'\)\.neq\('category', 'journey'\)/);
});

test('Home asks for two counts as it opens, for nothing within a minute, and for three once something was saved', async () => {
  const p = await home();
  const ALL = ['quest_completions', 'prayer_interactions', 'biography_entries'];
  assert.deepEqual(p.asked, ALL.slice(0, 2));
  assert.ok(p.heads, 'counts, and no rows');
  const comeBack = async () => (await p.leave(), p.back());
  p.wait(20);
  assert.deepEqual(await p.during(comeBack), [], 'back within a minute');
  assert.deepEqual(await p.during(p.reopen), [], 'or the app is opened again');
  await p.save(() => ({ data: null, error: null }));
  Object.assign(p.server, { prayed: 1, wrote: 1 });
  p.wait(5);
  assert.deepEqual(await p.during(comeBack), ALL, 'something was saved in the meantime');
  assert.deepEqual(says(p.got), ['For today', 'Written today', 1]);
  p.wait(30);
  assert.deepEqual(await p.during(comeBack), []);
  p.wait(61);
  assert.deepEqual(await p.during(comeBack), ALL, 'a minute later');
  // what could not be asked is asked again the next time, and what was known stays
  p.wait(61);
  p.offline = true;
  await comeBack();
  assert.deepEqual(says(p.got), ['For today', 'Written today', 1]);
  p.offline = false;
  p.wait(2);
  assert.ok((await p.during(comeBack)).length >= 2);
  assert.deepEqual(p.problems, []);
});

/* ------------------------------ the quests, for the whole app ------------------------------ */

const quests = options => phone(['src/lib/quests.ts'], ({ useQuests }) => useQuests(), options ?? {});
const ASKS = ['quest_completions'];
const status = (p, slot) => p.got.statusOf(p.got.quests.find(q => q.slot === slot));

test('a page with quests asks once, and not again when you are back within a minute', async () => {
  const p = await quests({ server: { quests: [quest('prayer')] } });
  const comeBack = async () => (await p.leave(), p.back());
  const mine = async what => (await p.during(what)).filter(t => t === ASKS[0]);
  assert.deepEqual(p.asked.filter(t => t === ASKS[0]), ASKS);
  assert.equal(status(p, 'prayer'), 'done');
  p.wait(30);
  assert.deepEqual(await mine(comeBack), []);
  assert.equal(status(p, 'prayer'), 'done', 'it is still there');
  p.wait(31);
  assert.deepEqual(await mine(comeBack), ASKS, 'a minute later');

  // finished here
  p.wait(5);
  const taken = p.got.quests.find(q => q.slot === 'daily');
  let res;
  await p.do(async () => (res = await p.got.complete(taken)));
  assert.equal(res.ok, true);
  assert.equal(status(p, 'daily'), 'done');
  p.wait(1);
  assert.deepEqual(await mine(comeBack), ASKS, 'finishing one is saving something');
  assert.equal(status(p, 'daily'), 'done');
  assert.deepEqual(await mine(comeBack), []);

  // finished on another page of the app
  p.wait(5);
  await p.save(() => (p.server.quests.push(quest('service')), { data: null, error: null }));
  p.wait(1);
  assert.deepEqual(await mine(comeBack), ASKS);
  assert.equal(status(p, 'service'), 'done');

  // finished on another phone, which this one only hears of when it is refused
  p.server.quests.push(quest('scripture'));
  p.wait(5);
  assert.deepEqual(await mine(comeBack), []);
  await p.do(async () => (res = await p.got.complete(p.got.quests.find(q => q.slot === 'scripture'))));
  assert.equal(res.ok, false);
  assert.deepEqual(await mine(comeBack), ASKS);
  assert.equal(status(p, 'scripture'), 'done');
  assert.deepEqual(p.problems, []);
});

test('a new day and another account are asked about at once, and what failed is asked again', async () => {
  const p = await quests({ at: `${DAY}T23:59:40`, server: { quests: [quest('prayer')] } });
  const mine = async what => (await p.during(what)).filter(t => t === ASKS[0]);
  p.wait(30);
  assert.deepEqual(await mine(async () => (await p.leave(), p.back())), ASKS, 'half a minute later, and tomorrow');
  assert.equal(p.got.day, '2027-01-03');
  assert.equal(status(p, 'prayer'), 'new');
  p.wait(24 * 3600);
  assert.deepEqual(await mine(p.reopen), ASKS, 'left open overnight');

  p.server.quests.push(quest('daily', { day: '2027-01-04', who: 'ben' }));
  p.who = 'ben';
  p.wait(3);
  assert.deepEqual(await mine(() => p.do(() => {})), ASKS, 'somebody else signed in');
  assert.equal(status(p, 'daily'), 'done');

  p.wait(61);
  p.offline = true;
  assert.deepEqual(await mine(async () => (await p.leave(), p.back())), ASKS);
  assert.equal(status(p, 'daily'), 'done', 'no connection: what was finished stays finished');
  p.wait(2);
  p.offline = false;
  assert.deepEqual(await mine(async () => (await p.leave(), p.back())), ASKS, 'it did not work, so it is asked again');
  assert.deepEqual(p.problems, []);
});
