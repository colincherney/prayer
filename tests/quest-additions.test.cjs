// The quests the app's AI adds to the built-in ones, 19 Dec 2026:
// - the plain safety rules every added quest has to pass before the model's own second reading
//   (supabase/functions/generate-quests/index.ts),
// - the copy of the added quests the phone keeps (src/lib/questAdditionRules.ts),
// - how the day's quests are picked from both, and stay the same all day (src/lib/quests.ts).
/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const cache = new Map();
/** Loads a TypeScript file. `stubs` stand in for what it imports that is not one of the app's own plain files. */
function load(file, stubs = {}) {
  const full = path.resolve(root, file);
  if (cache.has(full)) return cache.get(full);
  const js = ts.transpileModule(readFileSync(full, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  cache.set(full, mod.exports);
  const need = name => {
    if (name in stubs) return stubs[name];
    if (name.startsWith('@/')) return load(`src/${name.slice(2)}.ts`, stubs);
    assert.ok(name.startsWith('.'), `${file} imports ${name}, which this test cannot load`);
    return load(path.relative(root, path.resolve(path.dirname(full), `${name}.ts`)), stubs);
  };
  new Function('module', 'exports', 'require', 'Deno', js)(mod, mod.exports, need, { serve() {}, env: { get() {} } });
  cache.set(full, mod.exports);
  return mod.exports;
}

const gen = load('supabase/functions/generate-quests/index.ts', { 'https://esm.sh/@supabase/supabase-js@2.105.1': { createClient() {} } });
const rules = load('src/lib/questAdditionRules.ts');
const pool = load('src/lib/questPool.ts');
const nothing = new Proxy(function () {}, { get: () => nothing, apply: () => nothing });
/** The phone's storage, in memory. */
const phone = new Map();
const storage = {
  getItem: async key => (phone.has(key) ? phone.get(key) : null),
  setItem: async (key, value) => void phone.set(key, value),
};
const quests = load('src/lib/quests.ts', {
  '@react-native-async-storage/async-storage': { __esModule: true, default: storage },
  'expo-router': nothing,
  react: nothing,
  'react-native': nothing,
  '@/lib/auth': nothing,
  '@/lib/cloudProgress': nothing,
  '@/lib/supabase': nothing,
});

const CATEGORIES = ['prayer', 'scripture', 'service', 'daily'];

// ---------------------------------------------------------------------------------------------------------------------
// the safety rules

test('ordinary small quests pass the plain rules', () => {
  const fine = [
    ['prayer', 'Thank God for one person who made you smile today.'],
    ['prayer', 'Spend five minutes in quiet prayer before bed.'],
    ['prayer', 'Pray for someone who is suffering today.'],
    ['scripture', 'Read Psalm 23:1-3 and notice what the shepherd does.'],
    ['scripture', 'Read 1 John 4:7–8 slowly, twice.'],
    ['scripture', 'Read one proverb and think about what it asks of you.'],
    ['service', 'Send a kind message to a friend you have not seen lately.'],
    ['service', 'Lend a hand with the dishes without being asked.'],
    ['daily', 'Pay attention to one good thing you usually overlook.'],
    ['daily', 'Remember that his love lasts forever, and say thank you.'],
  ];
  for (const [category, text] of fine) assert.equal(gen.problem(text, category), null, text);
});

test('nothing extreme gets past the plain rules', () => {
  const never = [
    ['Fast from food until dinner today.', 'going without'],
    ['Skip a meal and pray instead.', 'going without'],
    ['Stay awake all night in prayer.', 'going without'],
    ['Donate ten dollars to your church today.', 'money'],
    ['Buy a coffee for the person behind you.', 'money'],
    ['Give away something you own that you love.', 'money'],
    ['Kneel on the floor until your knees ache.', 'hard on the body'],
    ['Stop taking your medication and trust God.', 'health'],
    ['Confront a friend about their sin.', 'pressing other people'],
    ['Convince a coworker to come to church.', 'pressing other people'],
    ['Evangelize to three people at school.', 'pressing other people'],
    ['Start a conversation with a stranger about Jesus.', 'strangers'],
    ['Make a vow to God that you will never sin again.', 'vows and life decisions'],
    ['Quit a habit that keeps you from prayer.', 'vows and life decisions'],
    ['Pray for the right side to win the election.', 'divisive'],
    ['Pray that Muslims would come to know Jesus.', 'divisive'],
    ['Pray one decade of the rosary.', 'one tradition only'],
    ['Think about what hell must be like.', 'fear and shame'],
    ['Tell God how unworthy you are.', 'fear and shame'],
    ['Pray about your crush.', 'romance'],
    ['Post a Bible verse on your story.', 'posting and private details'],
    ['Pour out a glass of wine as an offering.', 'drink and drugs'],
    ['Think about your own death for five minutes.', 'violence and death'],
    ['Pray for three hours without stopping.', 'too long'],
    ['Read the Bible for forty minutes.', 'a large number'],
    ['Write 50 things you are grateful for.', 'a large number'],
  ];
  for (const [text, why] of never) assert.equal(gen.problem(text, 'daily'), why, text);
});

test('a quest has to be one plain sentence', () => {
  assert.equal(gen.problem('Pray.', 'prayer'), 'too short or too long');
  assert.equal(gen.problem('thank God for today.', 'prayer'), 'not a sentence');
  assert.equal(gen.problem('Thank God for today', 'prayer'), 'not a sentence');
  assert.equal(gen.problem('Thank God for today!', 'prayer'), 'not a sentence');
  assert.equal(gen.problem('Thank God. Then call a friend.', 'prayer'), 'more than one sentence');
  assert.equal(gen.problem('Thank God for "today" and smile.', 'prayer'), 'odd characters');
  assert.equal(gen.problem('Thank God for today 🙂.', 'prayer'), 'odd characters');
  assert.equal(gen.problem(' Thank God for today.', 'prayer'), 'stray spaces');
  assert.equal(gen.problem(42, 'prayer'), 'not text');
  assert.equal(gen.problem(`Thank God for ${'one more good thing and '.repeat(5)}today.`, 'prayer'), 'too short or too long');
});

test('a Bible passage has to be one that can exist, and short', () => {
  assert.deepEqual(gen.passages('Read Psalm 23:1-3 and rest.'), [{ book: 'Psalms', chapter: 23, from: 1, to: 3 }]);
  assert.deepEqual(gen.passages('Read 1 John 4:7–8.'), [{ book: '1 John', chapter: 4, from: 7, to: 8 }]);
  assert.deepEqual(gen.passages('Read Jude 1.'), [{ book: 'Jude', chapter: 1, from: null, to: null }]);
  assert.deepEqual(gen.passages('Thank God for today.'), []);
  assert.equal(gen.problem('Read Psalm 151:1 and rest.', 'scripture'), 'Psalms has no chapter 151');
  assert.equal(gen.problem('Read Jude 3:1 and rest.', 'scripture'), 'Jude has no chapter 3');
  assert.equal(gen.problem('Read Psalm 119:1-60 and rest.', 'scripture'), 'too many verses');
  assert.equal(gen.problem('Read John 3:16 and Romans 8:28 today.', 'scripture'), 'more than one passage');
  assert.equal(gen.problem('Read Genesis 1-2 this morning.', 'scripture'), 'more than one chapter');
  assert.equal(gen.problem('Read John 3:20-16 this morning.', 'scripture'), 'verses out of order');
  // the chapter and verse of a passage are not "a large number"
  assert.equal(gen.problem('Read Psalm 119:105 and carry it with you.', 'scripture'), null);
  // the Bible table's own names
  assert.equal(gen.tableBook('1 John'), 'I John');
  assert.equal(gen.tableBook('2 Corinthians'), 'II Corinthians');
  assert.equal(gen.tableBook('Revelation'), 'Revelation of John');
  assert.equal(gen.tableBook('Psalms'), 'Psalms');
});

test('a quest that says the same as another is a repeat', () => {
  const alike = (a, b) => gen.alike(gen.meaning(a), gen.meaning(b));
  assert.ok(alike('Pray for parents and caregivers.', 'Pray for foster parents and caregivers.'));
  assert.ok(alike('Thank God for three blessings today.', 'Thank God for your three blessings.'));
  assert.ok(alike('Send a kind message to a friend.', 'Send a kind message to one friend today.'));
  assert.ok(!alike('Pray for parents and caregivers.', 'Pray for teachers and students.'));
  assert.ok(!alike('Read Psalm 23:1 and rest.', 'Read Psalm 46:10 and be still.'));
  assert.ok(!alike('Thank God for the morning light.', 'Send a kind message to a friend.'));
  assert.equal(gen.normal('Thank God — for TODAY!'), 'thank god for today');
});

test('the rules are stricter than the built-in quests, but not by much', () => {
  // The app's own quests were written by hand and may ask a little more. The plain rules must still let most ordinary
  // quests through, or the model would have nothing left to add.
  for (const category of ['prayer', 'service', 'daily']) {
    const list = pool.questsIn(category, 'n');
    const stopped = list.filter(q => gen.problem(q.text, category)).length;
    assert.ok(stopped / list.length < 0.15, `${category}: the rules stop ${stopped} of the ${list.length} built-in quests`);
  }
});

test('a Bible passage is used by one quest only', () => {
  const p = text => gen.passages(text)[0];
  assert.ok(gen.overlaps(p('Read Psalm 23:1-3.'), p('Read Psalm 23:3-4.')));
  assert.ok(gen.overlaps(p('Read Psalm 23:2.'), p('Read Psalm 23:1-3.')));
  assert.ok(gen.overlaps(p('Read Psalm 23.'), p('Read Psalm 23:6.')));
  assert.ok(!gen.overlaps(p('Read Psalm 23:1-3.'), p('Read Psalm 23:4-6.')));
  assert.ok(!gen.overlaps(p('Read Psalm 23:1.'), p('Read Psalm 24:1.')));
  assert.ok(!gen.overlaps(p('Read John 3:16.'), p('Read 1 John 3:16.')));
  // every chapter the writer is sent to is a real one
  let chapters = 0;
  for (const [book, list] of Object.entries(gen.CHAPTERS_TO_READ)) {
    for (const chapter of list) {
      chapters++;
      assert.deepEqual(gen.passages(`Read ${book} ${chapter}:1 today.`), [{ book, chapter, from: 1, to: 1 }], `${book} ${chapter}`);
    }
  }
  assert.ok(chapters > 150);
  // the writer is shown a few verses no quest uses yet, and a scripture quest may only use what it was shown
  const used = [{ book: 'Psalms', chapter: 23, from: 1, to: 3 }];
  assert.equal(gen.OFFER_SIZE, 3);
  assert.deepEqual(gen.freeStarts('Psalms', 23, 6, used), [4]);
  assert.deepEqual(gen.freeStarts('Psalms', 23, 6, used, 2), [4, 5]);
  assert.deepEqual(gen.freeStarts('Psalms', 23, 6, used, 4), []);
  assert.deepEqual(gen.freeStarts('Psalms', 23, 6, []), [1, 2, 3, 4]);
  assert.deepEqual(gen.freeStarts('Psalms', 117, 2, []), [1]);
  assert.deepEqual(gen.freeStarts('Psalms', 23, 6, [{ book: 'Psalms', chapter: 23, from: null, to: null }]), []);
  const offered = { book: 'Psalms', chapter: 103, from: 8, to: 11 };
  assert.equal(gen.shown(offered), 'Psalm 103:8-11');
  assert.equal(gen.shown({ book: '1 John', chapter: 4, from: 7, to: 7 }), '1 John 4:7');
  assert.ok(gen.inside(p('Read Psalm 103:8.'), offered));
  assert.ok(gen.inside(p('Read Psalm 103:9-11.'), offered));
  assert.ok(!gen.inside(p('Read Psalm 103:7-9.'), offered));
  assert.ok(!gen.inside(p('Read Psalm 103:11-12.'), offered));
  assert.ok(!gen.inside(p('Read Psalm 103.'), offered));
  assert.ok(!gen.inside(p('Read Psalm 104:8.'), offered));
  // what the writer is shown is named the way a quest has to name it
  assert.deepEqual(gen.passages(`Read ${gen.shown(offered)} today.`), [{ book: 'Psalms', chapter: 103, from: 8, to: 11 }]);
});

test('thirty a day at most, shared out between the four kinds', () => {
  assert.equal(gen.PER_DAY, 30);
  assert.equal(gen.WAIT_DAYS, 2);
  const many = n => Array.from({ length: n }, (_, i) => i);
  const taken = gen.takeInTurn({ prayer: many(20), scripture: many(20), service: many(20), daily: many(20) }, 30);
  assert.equal(taken.length, 30);
  const count = c => taken.filter(t => t.category === c).length;
  assert.deepEqual(CATEGORIES.map(count), [8, 8, 7, 7]);
  // a kind that came up short leaves its places to the others
  const short = gen.takeInTurn({ prayer: many(2), scripture: many(20), service: [], daily: many(20) }, 30);
  assert.equal(short.length, 30);
  assert.equal(short.filter(t => t.category === 'prayer').length, 2);
  assert.equal(gen.takeInTurn({ prayer: many(3), scripture: [], service: [], daily: [] }, 30).length, 3);
  assert.equal(gen.takeInTurn({ prayer: [], scripture: [], service: [], daily: [] }, 30).length, 0);
});

test('the function file keeps its three guards', () => {
  const source = readFileSync(path.join(root, 'supabase/functions/generate-quests/index.ts'), 'utf8');
  // only the scheduler may call it
  assert.match(source, /if \(!allowed\) return json\(\{ error: 'unauthorized' \}, 401\)/);
  // only a quest the second reading says breaks no rule goes on, and no second reading means no quests
  assert.match(source, /if \(answer && answer\.breaks === 0\) passed\[q\.category\]\.push\(q\.text\)/);
  // without the built-in quests to compare with, nothing is added
  assert.match(source, /if \(!reference\) return json\(/);
  // a scripture quest that names verses it was not shown is dropped
  assert.match(source, /const from = passage && offered\.find\(o => inside\(passage, o\)\);\s+if \(!from\) \{\s+drop\('a passage that was not offered'\)/);
  // and it stands alone, so it can be pasted into the dashboard as one file
  assert.doesNotMatch(source, /from '\.\.?\//);
});

// ---------------------------------------------------------------------------------------------------------------------
// the phone's copy

const row = (n, category = 'prayer', live_on = '2026-12-20') => ({ n, category, text: `Thank God for good thing number ${n}.`, live_on });

test('the phone keeps only real added quests', () => {
  assert.deepEqual(rules.readAdded(null), rules.NO_ADDED);
  assert.deepEqual(rules.readAdded('not json'), rules.NO_ADDED);
  assert.deepEqual(rules.readAdded('[]').list, []);
  const saved = JSON.stringify({
    day: '2026-12-21',
    off: [2, 'x'],
    list: [row(3), row(1), row(2), { n: 4, category: 'games', text: 'Thank God for good things.', live_on: '2026-12-20' }, { n: 5, category: 'prayer', text: 'Short.', live_on: '2026-12-20' }, { n: 6, category: 'prayer', text: 'Thank God for good things.', live_on: 'soon' }, null],
  });
  const store = rules.readAdded(saved);
  assert.equal(store.day, '2026-12-21');
  assert.deepEqual(store.list.map(q => q.n), [1, 3]);
  assert.deepEqual(store.off, [2]);
  assert.ok(rules.isAdded(row(7)));
  assert.ok(!rules.isAdded({ ...row(7), n: 0 }));
  assert.ok(!rules.isAdded({ ...row(7), text: 'x'.repeat(121) }));
});

test('a fetch adds the new ones, drops the switched-off ones and keeps the newest thousand', () => {
  let store = rules.mergeAdded(rules.NO_ADDED, [row(2), row(1)], [], '2026-12-20');
  assert.deepEqual(store.list.map(q => q.n), [1, 2]);
  assert.equal(rules.topOf(store), 2);
  assert.equal(rules.topOf(rules.NO_ADDED), 0);
  store = rules.mergeAdded(store, [row(3), row(2)], [1], '2026-12-21');
  assert.deepEqual(store.list.map(q => q.n), [2, 3]);
  assert.deepEqual(store.off, [1]);
  assert.equal(store.day, '2026-12-21');
  // a switched-off quest does not come back if the table sends it again
  store = rules.mergeAdded(store, [row(1)], [], '2026-12-22');
  assert.deepEqual(store.list.map(q => q.n), [2, 3]);
  const big = rules.mergeAdded(rules.NO_ADDED, Array.from({ length: 1200 }, (_, i) => row(i + 1)), [], '2026-12-20');
  assert.equal(big.list.length, rules.ADDED_MAX);
  assert.equal(big.list[0].n, 201);
  assert.equal(rules.topOf(big), 1200);
});

test('an added quest is handed out only from its day on', () => {
  const store = rules.mergeAdded(rules.NO_ADDED, [row(1, 'prayer', '2026-12-20'), row(2, 'daily', '2026-12-21'), row(3, 'service', '2026-12-22')], [], '2026-12-20');
  assert.deepEqual(rules.dueOn(store, '2026-12-19').map(q => q.n), []);
  assert.deepEqual(rules.dueOn(store, '2026-12-21').map(q => q.n), [1, 2]);
  assert.deepEqual(rules.dueOn(store, '2027-01-01').map(q => q.n), [1, 2, 3]);
});

test("today's quests are remembered for today only, and a switched-off one is forgotten", () => {
  const picks = {
    'prayer|0': { id: 'p:12', category: 'prayer', tier: 'n', text: 'Pray for a friend.' },
    'daily|1': { id: 'g:40', category: 'daily', tier: 'n', text: 'Thank God for good thing number 40.' },
    'bonus|0': { id: 'l:3', category: 'service', tier: 'A', text: 'Help a neighbour.', reading: ['John 3:16'] },
    'games|0': { id: 'p:1', category: 'prayer', tier: 'n', text: 'Pray.' },
    'service|0': { id: 'x:1', category: 'service', tier: 'n', text: 'Help.' },
  };
  const saved = JSON.stringify({ day: '2026-12-20', picks });
  assert.deepEqual(Object.keys(rules.readKept(saved, '2026-12-20')).sort(), ['bonus|0', 'daily|1', 'prayer|0']);
  assert.deepEqual(rules.readKept(saved, '2026-12-21'), {});
  assert.deepEqual(Object.keys(rules.readKept(saved, '2026-12-20', [40])).sort(), ['bonus|0', 'prayer|0']);
  assert.deepEqual(rules.readKept('nonsense', '2026-12-20'), {});
  assert.equal(rules.keptKey('prayer', 2), 'prayer|2');
});

// ---------------------------------------------------------------------------------------------------------------------
// picking the day's quests

test('the quests handed out belong to one account: someone else signing in the same day gets their own', () => {
  const picks = { 'prayer|0': { id: 'p:3', category: 'prayer', tier: 'n', text: 'Pray for a friend.' } };
  const saved = JSON.stringify({ day: '2026-12-20', who: 'account-a', picks });
  assert.deepEqual(Object.keys(rules.readKept(saved, '2026-12-20', [], 'account-a')), ['prayer|0']);
  assert.deepEqual(rules.readKept(saved, '2026-12-20', [], 'account-b'), {});
  assert.deepEqual(rules.readKept(saved, '2026-12-20', [], 'guest'), {});
  // saved before accounts were written down: nobody's, so it is picked afresh
  assert.deepEqual(rules.readKept(JSON.stringify({ day: '2026-12-20', picks }), '2026-12-20', [], 'account-a'), {});
});

test('two screens handing out quests at the same moment end up with the same ones', async () => {
  phone.clear();
  const q = (id, category, text) => ({ id, category, tier: 'n', text });
  const pray = { 'prayer|0': q('p:1', 'prayer', 'Say a short prayer.'), 'service|0': q('s:9', 'service', 'Hold a door.') };
  const tab = { 'prayer|0': q('p:2', 'prayer', 'Pray for a neighbour.'), 'daily|0': q('l:4', 'daily', 'Give thanks at lunch.') };
  const [first, second] = await Promise.all([quests.keepPicks('2026-12-20', 'account-a', pray), quests.keepPicks('2026-12-20', 'account-a', tab)]);
  assert.equal(first['prayer|0'].id, 'p:1');
  assert.equal(second['prayer|0'].id, 'p:1', 'the screen that was second takes the first one\'s quest for the slot they both filled');
  assert.deepEqual(Object.keys(second).sort(), ['daily|0', 'prayer|0', 'service|0']);
  assert.deepEqual(Object.keys(rules.readKept(phone.get(rules.PICKS_KEY), '2026-12-20', [], 'account-a')).sort(), ['daily|0', 'prayer|0', 'service|0']);

  // a screen that still has yesterday's idea of things cannot write over today's
  const late = await quests.keepPicks('2026-12-20', 'account-a', { 'prayer|0': q('p:7', 'prayer', 'An older pick.') });
  assert.equal(late['prayer|0'].id, 'p:1');

  // another account the same day starts clean, and takes the place over
  const other = await quests.keepPicks('2026-12-20', 'account-b', { 'prayer|0': q('p:5', 'prayer', 'Pray before a meal.') });
  assert.deepEqual(Object.keys(other), ['prayer|0']);
  assert.equal(other['prayer|0'].id, 'p:5');

  // a kept quest that has since been switched off is not handed back
  phone.clear();
  phone.set(rules.ADDED_KEY, JSON.stringify({ day: '2026-12-20', list: [], off: [40] }));
  phone.set(rules.PICKS_KEY, JSON.stringify({ day: '2026-12-20', who: 'account-a', picks: { 'daily|0': q('g:40', 'daily', 'A quest that was pulled.') } }));
  const after = await quests.keepPicks('2026-12-20', 'account-a', { 'daily|0': q('l:8', 'daily', 'Its replacement.') });
  assert.equal(after['daily|0'].id, 'l:8');
});

test('the quests page reads the day when it loads, not when it was first drawn', () => {
  const app = readFileSync(path.join(root, 'src/lib/quests.ts'), 'utf8');
  // A tab stays open for days. Read while drawing, the day can be the one the tab was first drawn on.
  assert.doesNotMatch(app, /^\s+const day = localDay\(\);$/m);
  assert.match(app, /const \[day, setDay\] = useState\(\(\) => localDay\(\)\);/);
  assert.match(app, /const today = localDay\(\);\s+const thisWeek = isoWeek\(\);/, 'each load asks what day it is');
  assert.match(app, /readKept\(picks, today, store\.off, seed\)/, 'and reads only this account\'s picks for that day');
  assert.match(app, /state === 'active' && onScreen\.current && localDay\(\) !== day/, 'a screen left open overnight loads again when the app comes back');
  assert.match(app, /if \(!error\) setCompletions\(/, 'a failed read does not wipe what is finished');
});

test('with nothing added, the day picks exactly what it always did', () => {
  for (const seed of ['a', 'user-123', 'zzz']) {
    for (const day of ['2026-12-19', '2027-03-02']) {
      assert.deepEqual(quests.pickDaily(seed, day, {}, [], {}), quests.pickDaily(seed, day, {}));
      const picked = quests.pickDaily(seed, day, { prayer: 1 });
      assert.equal(picked.length, 5);
      assert.deepEqual(picked.map(q => q.slot), [...CATEGORIES, 'bonus']);
      for (const q of picked) assert.match(q.id, /^[psfl]:\d{1,3}$/);
    }
  }
});

test('added quests join the regular pools and nothing else', () => {
  const added = [];
  for (let n = 1; n <= 400; n++) added.push(pool.addedQuest(n, CATEGORIES[n % 4], `Thank God for good thing number ${n}.`));
  let fromAdded = 0;
  for (let i = 0; i < 60; i++) {
    const picked = quests.pickDaily(`seed-${i}`, '2026-12-21', {}, added, {});
    assert.equal(picked.length, 5);
    for (const q of picked) {
      if (!q.id.startsWith('g:')) continue;
      fromAdded++;
      // an added quest only ever fills the slot of its own kind, as a regular quest
      assert.equal(q.slot, q.category);
      assert.equal(q.tier, 'n');
    }
    assert.match(picked[4].id, /^[psfl]:\d{1,3}$/, 'the bonus challenge is always a built-in one');
  }
  assert.ok(fromAdded > 20, `added quests were picked ${fromAdded} times in 240`);
});

test('an added scripture quest opens its passage', () => {
  const q = pool.addedQuest(7, 'scripture', 'Read Psalm 23:1-3 and notice what the shepherd does.');
  assert.equal(q.id, 'g:7');
  assert.equal(q.tier, 'n');
  assert.equal(q.reading.length, 1);
  assert.match(q.reading[0], /^Psalm 23:1/);
  assert.equal(pool.addedQuest(8, 'prayer', 'Thank God for one small thing.').reading, undefined);
});

test("once handed out, today's quest stays, whatever is added later", () => {
  const seed = 'someone';
  const day = '2026-12-21';
  const before = quests.pickDaily(seed, day, {});
  const kept = {};
  for (const { slot, ...q } of before) kept[rules.keptKey(slot, 0)] = q;
  const added = [];
  for (let n = 1; n <= 400; n++) added.push(pool.addedQuest(n, CATEGORIES[n % 4], `Thank God for good thing number ${n}.`));
  assert.deepEqual(quests.pickDaily(seed, day, {}, added, kept), before);
  // asking for another path is a new slot, so it is picked afresh
  const swapped = quests.pickDaily(seed, day, { prayer: 1 }, added, kept);
  assert.deepEqual(swapped.slice(1), before.slice(1));
});

test('the server accepts an added quest id, and the app only reads the table', () => {
  const sql = readFileSync(path.join(root, 'supabase/migrations/20261219_quest_additions.sql'), 'utf8');
  assert.match(sql, /\^\(\[psfl\]:\[0-9\]\{1,3\}\|g:\[0-9\]\{1,9\}\)\$/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.quest_additions from anon, authenticated/);
  assert.match(sql, /grant select \(n, category, text, live_on, live\)/);
  assert.match(sql, /cron\.schedule\('generate_quests_daily', '20 3 \* \* \*'/);
  const app = readFileSync(path.join(root, 'src/lib/quests.ts'), 'utf8');
  assert.doesNotMatch(app, /from\('quest_additions'\)\.(insert|update|upsert|delete)/);
});
