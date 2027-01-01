// The Quests page as a road, the part that can be said without drawing it (src/lib/questRoad.ts): where your pal stands,
// what the signs and their buttons say, the story at the fork, and this week's journey. The page itself is opened and
// used in tests/quests-page.test.cjs.
const assert = require('node:assert/strict');
const { test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');

const road = load('src/lib/questRoad.ts');
const { JOURNEYS, MAX_REROLLS } = load('src/lib/quests.ts');
const pool = load('src/lib/questPool.ts');
const { ROADS } = load('src/games/packs/road.ts');
const crossroads = load('src/games/crossroads/rules.ts');

const LANTERNS = ['prayer', 'scripture', 'service', 'daily'];
/** What is done and what is under way, as the page asks for it. */
const today = (done = [], active = []) => stop => (done.includes(stop) ? 'done' : active.includes(stop) ? 'active' : 'new');
const quest = (category, text, more = {}) => ({ id: 'p:1', slot: category, category, tier: 'n', text, ...more });

/* ------------------------------ where everybody stands ------------------------------ */

test('your pal: at home on a fresh morning, then at the next place, and below the town when all four are lit', () => {
  assert.equal(road.standsAt(today(), []), 'home');
  assert.equal(road.standsAt(today(['prayer']), []), 'scripture');
  assert.equal(road.standsAt(today(['prayer', 'scripture']), []), 'service', 'the two games on the way are no quests');
  assert.equal(road.standsAt(today(['scripture']), []), 'service', 'the next one farther on, not the one that was passed by');
  assert.equal(road.standsAt(today(['daily']), []), 'prayer', 'nothing farther on: the first that is still dark');
  assert.equal(road.standsAt(today(LANTERNS), []), 'town');
});

test('your pal: the quest you took last and have not finished comes first', () => {
  assert.equal(road.standsAt(today([], ['service']), ['service']), 'service');
  assert.equal(road.standsAt(today([], ['prayer', 'daily']), ['daily', 'prayer']), 'prayer');
  assert.equal(road.standsAt(today([], ['prayer', 'daily']), ['prayer', 'daily']), 'daily');
  assert.equal(road.standsAt(today(['prayer'], ['bonus']), ['prayer', 'bonus']), 'bonus');
  assert.equal(road.standsAt(today(['service'], ['daily']), ['daily', 'service']), 'daily', 'a finished one is not waiting for anybody');
  assert.equal(road.standsAt(today([], ['service']), []), 'service', 'also when nobody knows any more in which order');
});

test('your pal: goes on to the next dark lantern, and stays after the harder road', () => {
  assert.equal(road.goesOnTo(today(), 'prayer'), 'scripture');
  assert.equal(road.goesOnTo(today(['scripture']), 'prayer'), 'service');
  assert.equal(road.goesOnTo(today(['prayer', 'scripture', 'service']), 'daily'), 'town');
  assert.equal(road.goesOnTo(today(['scripture', 'service', 'daily']), 'prayer'), 'town');
  assert.equal(road.goesOnTo(today(['scripture']), 'daily'), 'prayer', 'back up for the one that was left');
  assert.equal(road.goesOnTo(today(['prayer']), 'bonus'), 'bonus');
  assert.equal(road.goesOnTo(today(LANTERNS), 'bonus'), 'town');
  assert.equal(road.standsAt(today(['bonus']), []), 'bonus');
});

test('there is always one thing to do next, and never more than one', () => {
  assert.equal(road.nextToDo(today(), 'home'), 'prayer');
  assert.equal(road.nextToDo(today(['prayer']), 'scripture'), 'scripture');
  assert.equal(road.nextToDo(today([], ['bonus']), 'bonus'), 'bonus');
  assert.equal(road.nextToDo(today(['prayer', 'bonus']), 'bonus'), 'scripture');
  assert.equal(road.nextToDo(today(['prayer']), 'town'), 'scripture');
  assert.equal(road.nextToDo(today(LANTERNS), 'town'), null, 'nobody is sent on to the harder road');
});

test('the boards stand on one side of the road and then on the other, all the way down', () => {
  const places = road.ROAD.slice(1);
  places.forEach((stop, i) => assert.equal(road.sideOf(stop), i % 2 ? 'right' : 'left', stop));
  assert.deepEqual(road.ROAD.filter(s => LANTERNS.includes(s)), LANTERNS);
});

/* ------------------------------ walking ------------------------------ */

const parts = load('src/components/pets/quests/parts.ts');
const lay = load('src/components/pets/quests/road.ts');
const walk = load('src/components/pets/quests/walk.ts', { './parts': parts, './road': lay });
const { STOPS } = parts;

/** The places laid out one under the other at a width, each `tall`, the way the page does it. */
function laidOut(width, tall) {
  const frame = lay.frameFor(width);
  const spots = {};
  let y = 0;
  for (const id of STOPS) {
    const h = tall[id] ?? 360;
    const mid = id === 'home' ? lay.smooth([{ x: 200, y: h - 176 }, { x: 190, y: h - 128 }, { x: frame.rail.left, y: h - 50 }, { x: frame.rail.left, y: h }, { x: frame.rail.left, y: h + 60 }]) : lay.throughPlace(frame, h, road.sideOf(id));
    spots[id] = { y, h, mid, far: lay.farAt(mid, id === 'home' ? h - 30 : 190), flip: false };
    y += h;
  }
  return spots;
}

test('the page and its picture agree on what stands where', () => {
  assert.deepEqual(STOPS, road.ROAD);
});

test('the road is one line from the door to the town, without a gap', () => {
  for (const width of [320, 390, 430, 820]) {
    const spots = laidOut(width, { prayer: 410, rest: 300 });
    const { mid, stops } = walk.lineOf(spots);
    for (let i = 2; i < mid.length; i += 2) assert.ok(Math.hypot(mid[i] - mid[i - 2], mid[i + 1] - mid[i - 1]) < 7, `a gap at ${mid[i + 1]} (${width} wide)`);
    STOPS.forEach((id, k) => {
      const [x, y] = lay.pointAt(mid, stops[k]);
      const [a, b] = lay.pointAt(spots[id].mid, spots[id].far);
      assert.ok(Math.hypot(x - a, y - spots[id].y - b) < 7, `${id}: it stands where the place says (${width} wide)`);
      assert.ok(k === 0 || stops[k] > stops[k - 1]);
    });
  }
});

test('a place that is not there, or not laid out yet, is walked past', () => {
  const { bonus: _gone, ...spots } = laidOut(390, {});
  const { stops } = walk.lineOf(spots);
  assert.equal(stops.length, STOPS.length);
  assert.ok(stops.every((n, k) => Number.isFinite(n) && (k === 0 || n >= stops[k - 1])));
  assert.deepEqual(walk.lineOf({}), { mid: [], stops: STOPS.map(() => 0) });
  assert.equal(walk.farAlong([], 2), 0);
});

test('called somewhere else on the way, it turns round where it is', () => {
  const { stops } = walk.lineOf(laidOut(390, {}));
  const where = (leg, part) => { const [a, b] = [walk.farAlong(stops, leg.from), walk.farAlong(stops, leg.to)]; return a + (b - a) * part; };
  const first = walk.setOff(stops, walk.standingAt(0), 1, 4);
  assert.deepEqual([first.from, first.to], [0, 4]);
  for (const part of [0.13, 0.4, 0.77, 0.99]) {
    for (const to of [1, 6, 4]) {
      const next = walk.setOff(stops, first, part, to);
      assert.ok(Math.abs(where(next, 0) - where(first, part)) < 0.01, 'it goes on from the very same spot');
      assert.ok(Math.abs(walk.hopAt(next, 0) - walk.hopAt(first, part)) < 1e-6, 'and from the same height in its hop');
      assert.ok(Math.abs(Math.sin(Math.PI * (next.phase + next.hops))) < 1e-9, 'and comes down on its feet');
      assert.equal(walk.hopAt(next, 1), 0);
      assert.ok(next.ms >= 700 && next.ms <= 2400);
    }
  }
  for (let n = 0; n <= 7; n += 0.25) assert.ok(Math.abs(walk.numberAt(stops, walk.farAlong(stops, n)) - n) < 1e-9);
});

/* ------------------------------ the words ------------------------------ */

test('the signs: what each button says and does, for every state a quest can be in', () => {
  const plain = quest('prayer', 'Pray for a friend by name.');
  const fresh = road.buttonsFor(plain, 'new', 0);
  assert.deepEqual([fresh.action.label, fresh.action.does], ['I\u2019ll do this', 'take']);
  assert.deepEqual([fresh.other.label, fresh.other.note], ['Another path', `${MAX_REROLLS} left`]);
  assert.equal(fresh.read, undefined);
  assert.equal(road.buttonsFor(plain, 'new', 1).other.note, '1 left');
  assert.equal(road.buttonsFor(plain, 'new', MAX_REROLLS).other, undefined, 'no button that only says no');
  const begun = road.buttonsFor(plain, 'active', 0);
  assert.deepEqual([begun.action.label, begun.action.does, begun.other, begun.read], ['I did it', 'finish', undefined, undefined]);
  assert.deepEqual(road.buttonsFor(plain, 'done', 0), { read: undefined });

  const reading = quest('scripture', 'Read Romans 5:1\u20135 and reflect.', { reading: ['Romans 5:1\u20135'] });
  assert.deepEqual([road.buttonsFor(reading, 'new', 0).action.label, road.buttonsFor(reading, 'new', 0).action.does], ['Read now', 'read'], 'one tap takes it and opens the passage');
  for (const state of ['active', 'done']) assert.deepEqual([road.buttonsFor(reading, state, 0).read.label, road.buttonsFor(reading, state, 0).read.said], ['Read it again', 'Read Romans 5:1\u20135']);
  const four = quest('bonus', 'Compare all four Gospel accounts.', { tier: 'S', category: 'scripture', reading: ['Matthew 26\u201327', 'Mark 14\u201315', 'Luke 22\u201323', 'John 18\u201319'] });
  assert.equal(road.buttonsFor(four, 'active', 0).read.label, 'Read them again');
  assert.equal(road.passagesOf(four), 'Matthew 26\u201327 \u00B7 Mark 14\u201315 \u00B7 Luke 22\u201323 \u00B7 John 18\u201319');
  assert.equal(road.passagesOf(reading), undefined, 'its words have named the passage already');
  assert.equal(road.passagesOf(quest('scripture', 'Read about David and Goliath.', { reading: ['1 Samuel 17'] })), '1 Samuel 17');
  assert.equal(road.wordsOf({ text: "Hear another person's concern in your neighbors' words." }), 'Hear another person\u2019s concern in your neighbors\u2019 words.');
  // whoever only hears a button knows which sign it hangs under
  for (const state of ['new', 'active']) for (const b of Object.values(road.buttonsFor(reading, state, 0))) if (b) assert.match(b.said, /Romans 5/);
});

test('the signs: what a quest is worth, and the days of this week', () => {
  assert.equal(road.worthWords(quest('prayer', 'x')), '10 XP');
  assert.equal(road.worthWords(quest('prayer', 'x'), 'Harbor Lighthouse'), '10 XP, toward Harbor Lighthouse');
  assert.equal(road.worthWords(quest('bonus', 'x', { tier: 'A', category: 'service' })), '30 XP and a day of service');
  assert.equal(road.worthWords(quest('bonus', 'x', { tier: 'S', category: 'daily' }), 'Psalm Harp'), '60 XP and a day of daily faith, toward Psalm Harp');
  assert.equal(road.rhythmWords('prayer', 1), 'Prayer, 1 day this week');
  assert.equal(road.rhythmWords('daily', 4), 'Daily faith, 4 days this week');
  assert.equal(road.rhythmWords('scripture', 7), 'Scripture, every day this week');
  assert.equal(road.rhythmWords('service', 0), 'Service', 'nothing is said about days that have none');
});

test('what a screen reader says ends each sentence, and ends it once', () => {
  assert.equal(road.spoken('Today\u2019s Manna', undefined, 'Is it ready?', '0 of 6', 'Play'), 'Today\u2019s Manna. Is it ready? 0 of 6. Play.');
  assert.equal(road.spoken('You walked \u201CRhoda at the gate\u201D today.', 'Another story'), 'You walked \u201CRhoda at the gate\u201D today. Another story.');
  assert.equal(road.spoken('\u201CRhoda at the gate\u201D', 'What does Rhoda do?'), '\u201CRhoda at the gate\u201D. What does Rhoda do?');
  assert.equal(road.spoken('She said, \u201CGo.\u201D', 'Done'), 'She said, \u201CGo.\u201D Done.');
});

test('nobody is told off, and nothing is counted but what was done', () => {
  const all = [
    ...[0, 1, 2, 3, 4].map(road.lanternLine),
    ...[7, 13, 21].flatMap(h => [0, 2, 4].map(n => road.greeting(h, n))),
    ...Object.values(road.SAID),
    ...['prayer', 'bonus'].flatMap(s => [0, 1, 2, 3].map(n => road.finished(s, 2, n))),
    road.finished('daily', 0, 0),
    ...['A', 'S'].map(tier => road.bonusWords({ tier })),
    ...JOURNEYS.flatMap(j => [0, 1, 4, 5].flatMap(n => [false, true].map(r => Object.values(road.journeyNow(j, n, r)).filter(v => typeof v === 'string').join(' ')))),
  ];
  for (const line of all) {
    assert.doesNotMatch(line, /only \d|missed|behind|streak|lost|don\u2019t|must|should|still have|hurry|yet\b/i, line);
    assert.doesNotMatch(line, /[A-Z]{4,}/, `no capitals: ${line}`);
    assert.doesNotMatch(line, /[a-z]'[a-z]|"|--|\u2014/i, `curly quotes, no dashes: ${line}`);
    assert.ok(line.length <= 130, `short enough for a slip of paper: ${line}`);
  }
  assert.match(road.lanternLine(0), /Even one is plenty/);
  assert.equal(road.lanternLine(1), 'One of four lanterns is lit.');
  assert.equal(road.lanternLine(3), 'Three of four lanterns are lit.');
});

test('news: a level, a keepsake, or both in one breath', () => {
  assert.equal(road.wonWords('Pip', null, null), null);
  assert.match(road.wonWords('Pip', 8, null), /^Pip reached level 8!/);
  assert.match(road.wonWords('Pip', null, 'Psalm Harp'), /Psalm Harp is yours\. It waits on your shelf\./);
  assert.match(road.wonWords('Pip', 8, 'Psalm Harp'), /level 8, and the Psalm Harp is yours/);
  assert.equal(road.newLevel(345, 10, 50), 8);
  assert.equal(road.newLevel(345, 4, 50), null);
  assert.equal(road.newLevel(300, 60, 50), 8);
});

/* ------------------------------ the fork ------------------------------ */

const fresh = { read: [], now: null };
const MONDAY = '2027-01-04';
const dayAfter = n => new Date(Date.UTC(2027, 0, 4 + n)).toISOString().slice(0, 10);

test('the fork: every story it can name is in the game, under that very name', () => {
  const named = new Set();
  const asks = new Map(ROADS.map(x => [crossroads.idOf(x), crossroads.questionIn(x.steps[0].ask)]));
  for (const journey of JOURNEYS) {
    const week = Array.from({ length: 7 }, (_, n) => road.forkFor(journey, dayAfter(n), fresh, false));
    for (const { story, line } of week) {
      assert.ok(asks.has(story), `${journey.title}: Crossroads has no story "${story}"`);
      assert.equal(line, asks.get(story), 'and the question on the sign is the one it begins with');
      assert.ok(line.length <= 30, 'one line of a board');
    }
    assert.equal(new Set(week.map(f => f.story)).size, 7, `${journey.title}: another story every day of the week`);
    week.forEach(f => named.add(f.story));
  }
  assert.ok(named.size >= 20, `only ${named.size} of the ${ROADS.length} stories ever come up`);
  // one after the other, until all of them have been walked: then the game decides
  const read = [];
  for (let n = 0; n < ROADS.length; n++) {
    const { story } = road.forkFor(JOURNEYS[0], dayAfter(n % 7), { read, now: null }, false);
    assert.ok(story && !read.includes(story), `story ${n + 1}`);
    read.push(story);
  }
  const end = road.forkFor(JOURNEYS[0], MONDAY, { read, now: null }, false);
  assert.equal(end.story, undefined);
  assert.equal(end.button, 'Choose');
});

test('the fork: the first story of a journey belongs to it', () => {
  const first = title => road.forkFor({ title }, MONDAY, fresh, false).story.split('|')[1];
  assert.equal(first('Lost and Found'), 'Luke 15:3-7');
  assert.equal(first('Where You Go'), 'Ruth 1:6-22');
  assert.equal(first('The Road to Emmaus'), 'John 21:1-14');
  assert.ok(road.forkFor({ title: 'A journey nobody has written' }, MONDAY, fresh, false).story, 'a new journey still has a fork');
});

test('the fork: a story left in the middle waits there, and one walked today is only remembered', () => {
  const id = crossroads.idOf(ROADS[1]);
  let saved = crossroads.setOff(crossroads.readSaved(null), ROADS[1]);
  const say = () => road.forkFor(JOURNEYS[0], MONDAY, saved, false);
  assert.deepEqual(say(), { story: id, words: '\u201CJonah buys a ticket\u201D', line: 'You stopped at the first fork.', button: 'Carry on', walked: false });
  saved = crossroads.take(crossroads.take(saved, ROADS[1], 0), ROADS[1], 0);
  assert.match(say().line, /the third fork/);
  saved = crossroads.take(saved, ROADS[1], 0);
  assert.deepEqual([say().words, say().line, say().button], ['\u201CJonah buys a ticket\u201D', 'You walked it to the end. What really happened?', 'Find out']);
  saved = crossroads.tell(saved);
  assert.deepEqual(road.forkFor(JOURNEYS[0], MONDAY, saved, true), { words: 'You walked \u201CJonah buys a ticket\u201D today.', button: 'Another story', walked: true });
  assert.notEqual(road.forkFor(JOURNEYS[0], dayAfter(1), saved, false).story, id, 'tomorrow there is another');
});

/* ------------------------------ this week's journey ------------------------------ */

test('the journey: five evenings, tonight\u2019s question and its passage, and no more once you are there', () => {
  const ruth = JOURNEYS.find(j => j.title === 'Where You Go');
  const first = road.journeyNow(ruth, 0, false);
  assert.deepEqual(first.prompt, { when: 'Tonight', text: ruth.prompts[0] });
  assert.equal(first.passage, 'Ruth 1');
  assert.deepEqual(first.button, { label: 'Reflect tonight', off: false });
  assert.equal(road.journeyNow(ruth, 4, false).passage, 'Ruth 1\u20134', 'a question without a passage of its own has the whole journey\u2019s');
  const tonight = road.journeyNow(ruth, 2, true);
  assert.deepEqual([tonight.button.label, tonight.button.off, tonight.prompt.when, tonight.prompt.text], ['Reflected today', true, 'Next time', ruth.prompts[2]]);
  const there = road.journeyNow(ruth, 5, true);
  assert.equal(there.prompt, undefined);
  assert.ok(there.arrived && there.button.off);
  for (const j of JOURNEYS) assert.equal(j.prompts.length, road.EVENINGS);
  assert.equal(road.journeyNow(ruth, 99, false).steps, road.EVENINGS);
});

test('keepsakes: the three that quests can earn and that are nearest', () => {
  const t = (id, n, of, more = {}) => ({ id, earned: false, honor: false, quest: true, progress: [n, of], ...more });
  const list = [t('a', 1, 10), t('b', 4, 5), t('c', 0, 3), t('d', 9, 10, { earned: true }), t('e', 1, 2), t('f', 1, 1, { quest: false }), { id: 'g', earned: false, quest: true }];
  assert.deepEqual(road.nearest(list).map(x => x.id), ['b', 'e', 'a']);
  assert.deepEqual(road.nearest([]), []);
});

test('the longest quests there are, and how long they can get', () => {
  // (for whoever paints the boards: a quest added by the app's AI may have 110 letters)
  const long = tiers => Math.max(...LANTERNS.flatMap(c => pool.questsIn(c, tiers).map(q => q.text.length)));
  assert.ok(long('n') <= 110);
  assert.ok(Math.max(long('A'), long('S')) <= 150);
});
