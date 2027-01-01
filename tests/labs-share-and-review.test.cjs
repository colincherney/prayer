// Three small sets of rules added on 19 Dec 2026:
// - the postcard you make to send to a friend (src/experiments/postcards/draft.ts),
// - the verse of the day that "Hide it in your heart" and the Quests page share (src/experiments/verses/today.ts),
// - when the app may ask for an App Store review (src/lib/reviewRules.ts).
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const cache = new Map();
/** Loads one of the app's TypeScript files, following its imports of the files beside it. */
function load(file) {
  const full = path.resolve(__dirname, '../src', file);
  if (cache.has(full)) return cache.get(full);
  const source = readFileSync(full, 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  cache.set(full, mod.exports);
  const near = name => {
    assert.ok(name.startsWith('.'), `${file} imports ${name}, which this test cannot load`);
    return load(path.relative(path.resolve(__dirname, '../src'), path.resolve(path.dirname(full), `${name}.ts`)));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, near);
  cache.set(full, mod.exports);
  return mod.exports;
}

const { POSTCARDS } = load('experiments/verses/postcards.ts');
const draft = load('experiments/postcards/draft.ts');
const today = load('experiments/verses/today.ts');
const pick = load('experiments/verses/pick.ts');
const rules = load('lib/reviewRules.ts');

/* ------------------------------ the postcard you send ------------------------------ */

test('postcard to send: starts as the card itself, signed by the companion', () => {
  for (let i = 0; i < POSTCARDS.length; i++) {
    const d = draft.draftFrom(POSTCARDS, i, 'Pip');
    assert.equal(d.card, i);
    assert.equal(d.scene, POSTCARDS[i].scene);
    assert.equal(d.note, POSTCARDS[i].note);
    assert.equal(d.to, 'friend');
    assert.equal(d.from, 'Pip');
    // every companion's own note fits the room there is for the words
    assert.ok(POSTCARDS[i].note.length <= draft.NOTE_MAX, `${POSTCARDS[i].place}: note is ${POSTCARDS[i].note.length} letters`);
  }
  // a number past the end of the pack, or below it, still lands on a real card
  assert.equal(draft.draftFrom(POSTCARDS, POSTCARDS.length + 2, 'Pip').card, 2);
  assert.equal(draft.draftFrom(POSTCARDS, -1, 'Pip').card, POSTCARDS.length - 1);
});

test('postcard to send: moving to another card keeps what you changed, and only that', () => {
  const first = draft.draftFrom(POSTCARDS, 0, 'Pip');
  const other = POSTCARDS.findIndex(c => c.scene !== POSTCARDS[0].scene);
  // untouched: the picture and the words follow the new card
  const moved = draft.onCard(POSTCARDS, first, other);
  assert.equal(moved.scene, POSTCARDS[other].scene);
  assert.equal(moved.note, POSTCARDS[other].note);
  // changed by hand: they stay
  const mine = { ...first, to: 'Maria', scene: 'stars', note: 'Thinking of you today.', from: 'Sam' };
  const kept = draft.onCard(POSTCARDS, mine, other);
  assert.deepEqual(kept, { card: other, scene: 'stars', to: 'Maria', note: 'Thinking of you today.', from: 'Sam' });
});

test('postcard to send: what goes out is tidy, never empty, and ends in where to get the app', () => {
  const messy = { card: 3, scene: 'sea', to: '   ', note: '  Hello\n\n   there  ', from: '' };
  const done = draft.finished(POSTCARDS, messy);
  assert.equal(done.to, 'friend');
  assert.equal(done.note, 'Hello there');
  assert.equal(done.from, 'a friend');
  assert.equal(draft.finished(POSTCARDS, { ...messy, note: ' \n ' }).note, POSTCARDS[3].note, 'an emptied note goes back to the card’s own');
  assert.ok(draft.finished(POSTCARDS, { ...messy, note: 'x'.repeat(900) }).note.length <= draft.NOTE_MAX);
  assert.ok(draft.finished(POSTCARDS, { ...messy, to: 'y'.repeat(90) }).to.length <= draft.TO_MAX);

  const link = 'https://apps.apple.com/app/id6742437524';
  const words = draft.shareMessage(POSTCARDS, { ...messy, to: 'Maria' }, link);
  assert.ok(words.startsWith('Dear Maria,'));
  assert.ok(words.includes(POSTCARDS[3].verse) && words.includes(POSTCARDS[3].ref), 'the verse and where it is from');
  assert.ok(words.trim().endsWith(link), 'the link is the last thing in the message');
});

test('the links: the App Store number in the app is the live listing', () => {
  const src = readFileSync(path.join(__dirname, '../src/lib/appLinks.ts'), 'utf8');
  assert.match(src, /APP_STORE_ID = '6742437524'/);
  assert.match(src, /action=write-review/);
  assert.match(src, /https:\/\/saintcentral\.app/);
});

/* ------------------------------ the verse of the day ------------------------------ */

test('verse of the day: random for each phone, a new one each day, none twice until all have been', () => {
  const n = today.VERSES.length;
  assert.ok(n >= 300, `${n} verses to learn`);
  // one phone, day after day: a whole pass of the bank without a repeat
  let turn = pick.turnToday(null, '2026-12-19', () => 0.42);
  const seen = new Set();
  const d = new Date(Date.UTC(2026, 11, 19));
  for (let i = 0; i < n; i++) {
    seen.add(today.offered(turn, {}).ref);
    d.setUTCDate(d.getUTCDate() + 1);
    turn = pick.turnToday(turn, d.toISOString().slice(0, 10));
  }
  assert.equal(seen.size, n, 'a verse came twice before every verse had come once');
  // two phones do not walk the bank in the same order
  const a = pick.turnToday(null, '2026-12-19', () => 0.11);
  const b = pick.turnToday(null, '2026-12-19', () => 0.87);
  let same = 0;
  for (let k = 0; k < 30; k++) if (today.offered({ ...a, step: k }, {}).ref === today.offered({ ...b, step: k }, {}).ref) same++;
  assert.ok(same < 5, `${same} of 30 days the same on two phones`);
});

test('verse of the day: a verse already started or kept is not offered as new', () => {
  const turn = { seed: 7, step: 0, day: '2026-12-19' };
  const first = today.offered(turn, {});
  const second = today.offered(turn, { [first.ref]: 1 });
  assert.notEqual(second.ref, first.ref);
  assert.notEqual(today.offered(turn, { [first.ref]: 3, [second.ref]: 2 }).ref, second.ref);
});

test('verse of the day: the Quests page shows the verse being learned today, and how far it has got', () => {
  const turn = { seed: 7, step: 0, day: '2026-12-19' };
  const fresh = today.verseOfDay(turn, {}, null);
  assert.deepEqual({ rounds: fresh.rounds, begun: fresh.begun }, { rounds: 0, begun: false });
  assert.equal(fresh.verse.ref, today.offered(turn, {}).ref);

  // one round played today: the same verse stays on the card, though the game now offers the next one as new
  const mark = today.readMark({ day: '2026-12-19', ref: fresh.verse.ref, rounds: 1 }, '2026-12-19');
  const going = today.verseOfDay(turn, { [fresh.verse.ref]: 1 }, mark);
  assert.deepEqual({ ref: going.verse.ref, rounds: going.rounds, begun: going.begun }, { ref: fresh.verse.ref, rounds: 1, begun: true });

  // yesterday's mark, a verse that is not in the bank, or rubbish: no mark at all
  assert.equal(today.readMark({ day: '2026-12-18', ref: fresh.verse.ref, rounds: 3 }, '2026-12-19'), null);
  assert.equal(today.readMark({ day: '2026-12-19', ref: 'Hezekiah 3:16', rounds: 1 }, '2026-12-19'), null);
  assert.equal(today.readMark('nonsense', '2026-12-19'), null);
  assert.equal(today.readMark({ day: '2026-12-19', ref: fresh.verse.ref, rounds: 99 }, '2026-12-19').rounds, today.STAGES);
});

/* ------------------------------ asking for a review ------------------------------ */

const DAY = 86400000;
const T0 = Date.UTC(2026, 11, 19);

test('review: not on the first good moment, and not in the first sitting', () => {
  let s = rules.NO_REVIEW_STATE;
  s = rules.afterMoment(s, T0);
  assert.equal(rules.shouldAsk(s, T0 + 5 * DAY, '7.2.0'), false, 'one moment is not enough, however long ago');
  s = rules.afterMoment(rules.afterMoment(s, T0 + 1000), T0 + 2000);
  assert.equal(s.moments, 3);
  assert.equal(rules.shouldAsk(s, T0 + 2000, '7.2.0'), false, 'several moments in one sitting is still the first day');
  assert.equal(rules.shouldAsk(s, T0 + rules.DAYS_NEEDED * DAY, '7.2.0'), true);
  // the second good moment, the next day, is enough
  const two = rules.afterMoment(rules.afterMoment(rules.NO_REVIEW_STATE, T0), T0 + DAY);
  assert.equal(rules.shouldAsk(two, T0 + DAY, '7.2.0'), true);
  assert.ok(rules.MOMENTS_NEEDED <= 2 && rules.DAYS_NEEDED <= 1, 'the owner asked for the box to come up sooner');
});

test('review: after asking, not again for a month, then again whatever the version', () => {
  let s = { first: T0, moments: 9, asked: 0, version: '' };
  const when = T0 + 10 * DAY;
  assert.equal(rules.shouldAsk(s, when, '7.2.0'), true);
  s = rules.afterAsking(s, when, '7.2.0');
  assert.equal(rules.shouldAsk(s, when + DAY, '7.2.0'), false);
  assert.equal(rules.shouldAsk(s, when + DAY, '7.3.0'), false, 'a new version the next day is too soon');
  assert.equal(rules.shouldAsk(s, when + (rules.DAYS_BETWEEN - 1) * DAY, '7.2.0'), false);
  assert.equal(rules.shouldAsk(s, when + (rules.DAYS_BETWEEN + 1) * DAY, '7.2.0'), true, 'the same version may be asked about again');
  assert.equal(rules.shouldAsk(s, when + (rules.DAYS_BETWEEN + 1) * DAY, '7.3.0'), true);
  assert.ok(rules.DAYS_BETWEEN <= 30);
});

test('review: whatever was saved, a usable state comes back', () => {
  for (const junk of [null, 'x', 12, [], { first: 'soon', moments: -4, asked: NaN, version: 7 }]) {
    const s = rules.readReviewState(junk);
    assert.deepEqual(s, rules.NO_REVIEW_STATE);
  }
  assert.deepEqual(rules.readReviewState({ first: T0, moments: 2.9, asked: 0, version: '7.1.0' }), { first: T0, moments: 2, asked: 0, version: '7.1.0' });
});

test('review: the app asks only through Apple’s own box, after a wait, and never from a button', () => {
  const src = readFileSync(path.join(__dirname, '../src/lib/review.ts'), 'utf8');
  assert.match(src, /await import\('expo-store-review'\)/, 'loaded only when used, so an older build does not fail');
  assert.match(src, /isAvailableAsync\(\)/);
  assert.match(src, /requestReview\(\)/);
  assert.match(src, /isRunningInExpoGo\(\)\) return/, 'in Expo Go the box would be about Expo Go');
  // the good moments: a prayer said for someone, the day's quests done, a prayer set finished, a verse kept
  for (const file of ['src/app/explore.tsx', 'src/lib/useQuestRoad.ts', 'src/app/labs/beads.tsx', 'src/app/labs/verses.tsx']) {
    assert.match(readFileSync(path.join(__dirname, '..', file), 'utf8'), /happyMoment\(\)/, `${file} no longer counts its good moment`);
  }
  const me = readFileSync(path.join(__dirname, '../src/app/(tabs)/me.tsx'), 'utf8');
  assert.ok(!/requestReview|happyMoment/.test(me), 'the settings row opens the App Store page; it must not call the review box');
  assert.match(me, /openReviewPage/);
});

/* ------------------------------ every postcard its own ------------------------------ */

test('postcards: no two cards share a place, a verse or a note', () => {
  const once = (what, values) => {
    const seen = new Map();
    for (const [i, v] of values.entries()) {
      assert.ok(!seen.has(v), `${what} "${v}" is on card ${seen.get(v)} and card ${i}`);
      seen.set(v, i);
    }
  };
  once('place', POSTCARDS.map(c => c.place.toLowerCase()));
  once('verse reference', POSTCARDS.map(c => c.ref));
  once('verse', POSTCARDS.map(c => c.verse.toLowerCase()));
  once('note', POSTCARDS.map(c => c.note.toLowerCase()));
  // and no two notes open with the same five words, which is how a repeat is noticed
  once('opening', POSTCARDS.map(c => c.note.toLowerCase().split(/\s+/).slice(0, 5).join(' ')));
});

/* ------------------------------ slow reading ------------------------------ */

test('slow reading: each phone walks the passages in its own order, none twice until all have come', () => {
  const { PASSAGES } = load('experiments/reading/lectio.ts');
  const n = PASSAGES.length;
  let turn = pick.turnToday(null, '2026-12-19', () => 0.31);
  const seen = new Set();
  const d = new Date(Date.UTC(2026, 11, 19));
  for (let i = 0; i < n; i++) {
    seen.add(PASSAGES[pick.turnIndex(turn, n)].ref);
    d.setUTCDate(d.getUTCDate() + 1);
    turn = pick.turnToday(turn, d.toISOString().slice(0, 10));
  }
  assert.equal(seen.size, n);
  // "Another passage" moves on for good, so tomorrow does not bring back what was skipped to today
  const moved = pick.stepOn(pick.turnToday(null, '2026-12-19', () => 0.31));
  const tomorrow = pick.turnToday(moved, '2026-12-20');
  assert.notEqual(PASSAGES[pick.turnIndex(tomorrow, n)].ref, PASSAGES[pick.turnIndex(moved, n)].ref);
  const screen = readFileSync(path.join(__dirname, '../src/app/labs/reading.tsx'), 'utf8');
  assert.match(screen, /turnIndex\(turn, PASSAGES\.length\)/);
  assert.match(screen, /saint\.labs\.reading\.turn/);
});
