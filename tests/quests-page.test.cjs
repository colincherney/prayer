// The Quests page, opened and used from morning to night (src/app/quests.tsx and src/lib/useQuestRoad.ts). It became a
// road on 1 January 2027, and everything the page could do before, it has to do still: this is the list, made by opening
// the page as it was in the same test world (tests/helpers/questsWorld.cjs) and writing down all that it said and did.
// What is saved, and what is sent to the server, is written out here in full, because that did not change at all.
// Where your pal stands and what the signs say is tested without a page in tests/quests-road.test.cjs.
/* global __dirname */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { world, done, evening } = require('./helpers/questsWorld.cjs');

const DAY = '2027-01-06'; // a Wednesday
const LANTERNS = ['prayer', 'scripture', 'service', 'daily'];
/** The quests this person has on that day, as the app picks them. */
const Q = {
  prayer: 'Say a prayer after completing a difficult assignment.',
  scripture: 'Read Romans 5:1\u20135 and reflect on hope during suffering.',
  service: 'Acknowledge when another person\u2019s concern is reasonable.',
  daily: 'Choose a spiritual goal that can be practiced in under five minutes.',
  bonus: 'Memorize ten short Bible verses and practice reciting them.',
};
const take = stop => new RegExp(`^I\u2019ll do this: ${Q[stop].slice(0, 30)}`);
const finish = stop => new RegExp(`^I did it: ${Q[stop].slice(0, 30)}`);
const swap = stop => new RegExp(`^Ask for another path instead of: ${Q[stop].slice(0, 30)}`);
const says = (w, what) => assert.match(w.text(), what);
/** What the pal says just now. */
const pal = w => w.says().find(l => / says: /.test(l))?.split(' says: ')[1];
const json = (w, key) => JSON.parse(w.phone.storage[key] ?? 'null');
async function opened(set) {
  const w = world(set);
  await w.open();
  return w;
}
const fine = w => assert.deepEqual(w.problems, [], `\n${w.problems.join('\n')}\n`);

/* ------------------------------ what is on it ------------------------------ */

test('a fresh morning: all that the page ever showed is on it', async () => {
  const w = await opened();
  says(w, /^Quests$/m);
  says(w, /Four small lanterns\. Even one is plenty\./);
  assert.equal(pal(w), 'Good morning, traveler. Pick a place, and I will come with you.');
  says(w, /Elder Pip, level 7\. Little Lamb\. 45 of 50 XP\./);
  for (const stop of LANTERNS) assert.ok(w.text().includes(`${Q[stop]} Not begun.`), stop);
  // what each is worth, the rhythm it belongs to, and the keepsake it counts toward
  for (const [rhythm, keepsake] of [['Prayer', 'Harbor Lighthouse'], ['Scripture', 'Psalm Harp'], ['Service', 'Loaves & Fishes Basket'], ['Daily faith', 'Olive Branch Vase']]) says(w, new RegExp(`^${rhythm}\n10 XP, toward ${keepsake}$`, 'm'));
  says(w, new RegExp(`${Q.bonus} Not begun`));
  says(w, /^A harder road, if you like\n30 XP and a day of scripture, toward Rose Window Suncatcher$/m);
  says(w, /Today\u2019s Manna\. Today\u2019s five-letter word is ready to gather\. 0 of 6 tries used\. Play\./);
  // this week's journey
  for (const line of [/This week: Where You Go/, /Walk with Ruth: loyalty, kindness, and a home made new\./, /Ruth 1\u20134\./, /Tonight\nRead Ruth 1\. Who has stayed beside you\?/, /At the top: 80 XP, and the Pilgrim\u2019s lantern for your nook\. Finishing it also earns the Ark in a Bottle\./]) says(w, line);
  assert.ok(w.has('Reflect tonight') && w.has('Read Ruth 1') && w.has(/reflection in your journal/));
  // the keepsakes that are nearest
  says(w, /Loaves & Fishes Basket\. Complete 5 Love & Service quests\. 0 of 5\./);
  assert.equal(w.says().filter(l => /^\[link\] .*\d of \d+\.$/.test(l)).length, 3);
  says(w, /Missing a day never takes anything away\./);
  says(w, /Thy word is a lamp unto my feet, and a light unto my path\.\u201D\nPsalm 119:105/);
  fine(w);
});

test('the days of this week, the lanterns and the level are told as they are', async () => {
  const w = await opened({ xp: 348, rows: [done('prayer'), done('prayer', '2027-01-04'), done('prayer', '2027-01-03'), done('service', '2027-01-05'), done('service', DAY, 'A'), evening('2027-01-05')] });
  says(w, /One of four lanterns is lit\./);
  says(w, /^Prayer, 2 days this week$/m, 'last Sunday belongs to last week');
  says(w, /^Service, 2 days this week$/m, 'the harder road counts for its own rhythm');
  says(w, /^Scripture$/m, 'and nothing is said about a rhythm with no days');
  says(w, new RegExp(`${Q.prayer} Done\\. Its lantern is lit\\.`));
  says(w, /1 of 5 evenings walked/);
  says(w, /level 7\. Little Lamb\. 48 of 50 XP/);
  fine(w);
});

test('the greeting goes with the hour, and with what is done', async () => {
  const at = async (time, rows) => pal(await opened({ at: `${DAY}T${time}`, rows }));
  assert.match(await at('08:00'), /^Good morning/);
  assert.match(await at('14:00'), /^Peace to you/);
  assert.match(await at('21:30'), /^The lamps are lit/);
  assert.match(await at('21:30', LANTERNS.map(c => done(c))), /^All four lanterns are lit\. Rest now/);
});

/* ------------------------------ the day's quests ------------------------------ */

test('two taps for a quest, as ever: taking it, and saying that it is done', async () => {
  const w = await opened();
  await w.press(take('prayer'));
  assert.equal(pal(w), 'A worthy path. Go gently. I will keep the lantern lit.');
  const kept = json(w, `quests.accepted.${DAY}`);
  assert.equal(kept.length, 1);
  const [id] = kept;
  assert.match(id, /^p:\d+$/);
  assert.deepEqual(w.log.cloud.at(-1), ['quest_day', { day: DAY, accepted: [id], rerolls: {} }]);
  says(w, new RegExp(`${Q.prayer} You are on it\\.`));
  assert.equal(w.has(swap('prayer')), 0, 'a quest that was taken is not swapped');

  await w.press(finish('prayer'));
  assert.deepEqual(w.log.rpc.filter(([n]) => n === 'complete_quest'), [['complete_quest', { p_quest_id: id, p_category: 'prayer', p_tier: 'n', p_day: DAY }]]);
  says(w, new RegExp(`${Q.prayer} Done\\.`));
  says(w, /One of four lanterns is lit\./);
  says(w, /^Prayer, 1 day this week$/m);
  assert.ok(w.log.haptics.includes('success'));
  assert.equal(w.has(finish('prayer')), 0);
  fine(w);
});

test('a reading: one tap takes it and opens the passage, and it can be opened again', async () => {
  const w = await opened();
  await w.press(/^Read Romans 5:1\u20135 now/);
  assert.ok(w.has('READER OPEN: Romans 5:1\u20135'));
  assert.match(json(w, `quests.accepted.${DAY}`)[0], /^s:\d+$/);
  await w.press(/^READER OPEN/);
  assert.equal(w.has(/^READER OPEN/), 0);
  await w.press('Read Romans 5:1\u20135');
  assert.ok(w.has('READER OPEN: Romans 5:1\u20135'), 'while it is under way');
  await w.press(/^READER OPEN/);
  await w.press(finish('scripture'));
  await w.press('Read Romans 5:1\u20135');
  assert.ok(w.has('READER OPEN: Romans 5:1\u20135'), 'and after it is done');
  fine(w);
});

test('another path: twice a day for each place, and the sign says how many are left', async () => {
  const w = await opened();
  const sign = () => w.says()[w.says().findIndex(l => /^\[button\] I\u2019ll do this/.test(l)) - 1];
  const first = sign();
  says(w, /Ask for another path instead of: Say a prayer after completing a difficult assignment\. 2 left today\./);
  await w.press(swap('prayer'));
  assert.equal(pal(w), 'Then take this road instead. Every path leads home.');
  assert.notEqual(sign(), first);
  assert.deepEqual(json(w, `quests.rerolls.${DAY}`), { prayer: 1 });
  assert.deepEqual(w.log.cloud.at(-1), ['quest_day', { day: DAY, accepted: [], rerolls: { prayer: 1 } }]);
  const [again] = w.buttons().filter(b => /^Ask for another path/.test(b.label));
  assert.match(again.label, /1 left today\.$/);
  await w.press(again.label);
  assert.deepEqual(json(w, `quests.rerolls.${DAY}`), { prayer: 2 });
  assert.equal(w.buttons().filter(b => /^Ask for another path/.test(b.label)).length, 4, 'the other places still have theirs');
  fine(w);
});

test('all four, one after the other: each has its cheer, the last one its rest, and a good moment is counted once', async () => {
  // (every keepsake is theirs already, so that no news comes in between)
  const w = await opened({ xp: 300, earned: world().load('src/lib/trinkets.ts').TRINKET_ORDER });
  assert.equal(w.has('See all keepsakes'), 0, 'and with none left to earn there is no shelf of them');
  const heard = [];
  for (const stop of LANTERNS) {
    await w.press(stop === 'scripture' ? /^Read Romans 5:1\u20135 now/ : take(stop));
    if (stop === 'scripture') await w.press(/^READER OPEN/);
    assert.equal(w.log.happy, 0);
    await w.press(finish(stop));
    heard.push(pal(w));
  }
  assert.deepEqual(heard, [
    'Well done, faithful one. Your light grows brighter.',
    'That is how roads are walked: one faithful step.',
    'I saw that. Heaven did too.',
    'Every quest is complete. Rest now, faithful one. Tomorrow brings a new road.',
  ]);
  assert.equal(w.log.happy, 1);
  says(w, /All four lanterns are lit\./);
  says(w, /level 7\. Little Lamb\. 40 of 50 XP/);
  fine(w);
});

test('the harder road: counted by nobody, worth more, and on Sundays there is another', async () => {
  const w = await opened();
  await w.press(take('bonus'));
  await w.press(finish('bonus'));
  assert.deepEqual(w.log.rpc.find(([n]) => n === 'complete_quest')[1].p_tier, 'A');
  assert.equal(w.log.rpc.find(([n]) => n === 'complete_quest')[1].p_category, 'scripture', 'it is a day of that rhythm');
  says(w, /Four small lanterns/);
  says(w, /^Scripture, 1 day this week$/m);
  assert.equal(w.log.happy, 0);
  fine(w);
  const sunday = await opened({ at: '2027-01-10T09:30' });
  says(sunday, /^A Sabbath challenge, if you like\n60 XP/m);
  fine(sunday);
});

test('news in one breath: a new level, and a keepsake', async () => {
  // 345 and 10 more is level 8, and the first quest ever finished earns the Shepherd Lamb Plush
  const w = await opened();
  await w.press(take('prayer'));
  await w.press(finish('prayer'));
  assert.equal(pal(w), 'Pip reached level 8, and the Shepherd Lamb Plush is yours. It waits on your shelf.');
  assert.ok(w.server.trinkets.includes('shepherdLambPlush'));
  says(w, /level 8\. Little Lamb\. 5 of 50 XP/);
  assert.ok(w.log.said.some(t => /reached level 8/.test(t)), 'it is read out as well');
  fine(w);
});

test('the pal says it where it stands, then walks, and says it again where it comes to', async () => {
  const w = await opened({ xp: 300, earned: world().load('src/lib/trinkets.ts').TRINKET_ORDER });
  const slip = () => w.pictured().join(' ');
  await w.layOut();
  assert.match(slip(), /^Good morning/);
  await w.press(take('prayer'), { wait: 100 });
  assert.equal(slip(), '', 'it has been called over: nothing is said on the way');
  await w.wait(3000);
  assert.match(slip(), /^A worthy path/);
  await w.press(finish('prayer'), { wait: 400 });
  assert.match(slip(), /^Well done/, 'glad where it is, before it goes anywhere');
  await w.wait(1000);
  assert.equal(slip(), '', 'on its way');
  await w.wait(3000);
  assert.match(slip(), /^Well done/);
  // called somewhere else while it walks: it goes there instead, and whatever was waiting to happen does not
  await w.press(take('service'), { wait: 300 });
  await w.press(take('daily'), { wait: 300 });
  assert.equal(slip(), '');
  await w.wait(4000);
  assert.match(slip(), /^A worthy path/);
  assert.deepEqual(w.running(), { loops: 0, timers: 0 });
  fine(w);
});

test('the page opens where your pal stands, and never moves by itself under a screen reader', async () => {
  const opens = async set => {
    const w = await opened({ reduced: true, rows: [done('prayer'), done('scripture')], ...set });
    await w.layOut();
    await w.wait(500);
    fine(w);
    return w.log.scrolled;
  };
  const [there, ...more] = await opens();
  assert.ok(there.y > 1000 && there.animated === false, `at the third quest, without a glide for whoever wants less motion: ${JSON.stringify(there)}`);
  assert.deepEqual(more, [], 'once');
  assert.deepEqual(await opens({ listening: true }), []);
  assert.deepEqual(await opens({ rows: [] }), [], 'a fresh day opens at the top');
});

test('the land is painted again when the light changes, and not when somebody only comes back a little later', async () => {
  const { lightAt, partOf } = world().load('src/components/pets/quests/light.ts');
  const code = readFileSync(path.join(__dirname, '../src/app/quests.tsx'), 'utf8');
  const hours = Object.entries(Function(`return ${/const LIGHT_AT = (\{[^}]+\})/.exec(code)[1]}`)());
  assert.equal(hours.length, 4);
  for (const [part, hour] of hours) assert.equal(partOf(hour), part);
  for (let h = 0; h < 24; h += 0.25) assert.deepEqual(lightAt(h, false), lightAt(Object.fromEntries(hours)[partOf(h)], false), `at ${h}`);
  assert.match(code, /hour=\{hour\}/);
});

/* ------------------------------ when something is in the way ------------------------------ */

test('no connection: nothing is lost, and the pal says so where you tapped', async () => {
  const w = await opened({ offline: true });
  for (const stop of LANTERNS) says(w, new RegExp(Q[stop].slice(0, 30)), 'the quests are there without one');
  await w.press(take('service'));
  await w.press(finish('service'));
  assert.equal(pal(w), 'Could not save that. Please try again.');
  assert.equal(w.log.haptics.at(-1), 'error');
  says(w, new RegExp(`${Q.service} You are on it`));
  w.phone.online = true;
  await w.press(finish('service'));
  says(w, new RegExp(`${Q.service} Done`));
  fine(w);
});

test('nobody signed in: the page is all there, and says what it needs to keep a quest', async () => {
  const w = await opened({ guest: true });
  await w.press(/^I\u2019ll do this/);
  await w.press(/^I did it/);
  assert.equal(pal(w), 'Sign in to keep your quests.');
  fine(w);
});

test('finished on another phone in the meantime: it is not counted twice', async () => {
  const w = await opened();
  await w.press(take('prayer'));
  w.server.rows.push(done('prayer'));
  await w.press(finish('prayer'));
  assert.equal(pal(w), 'You already finished one of these today. A new path opens tomorrow.');
  await w.leave();
  await w.back();
  says(w, new RegExp(`${Q.prayer} Done`));
  fine(w);
});

test('two quick taps are one', async () => {
  const w = await opened();
  await w.press(take('prayer'));
  const [b] = w.buttons().filter(x => finish('prayer').test(x.label));
  b.props.onPress({});
  b.props.onPress({});
  await w.wait(600);
  assert.equal(w.server.rows.length, 1);
  fine(w);
});

test('until the quests are there, the signs are blank and nothing can be tapped by mistake', async () => {
  const w = await opened({ slow: true, rows: [done('prayer')] });
  assert.equal(w.says().filter(l => /^\[text\] Loading$/.test(l)).length, 5);
  for (const stop of LANTERNS) assert.ok(!w.text().includes(Q[stop].slice(0, 30)));
  assert.equal(w.has(/I\u2019ll do this|Read now|Ask for another/), 0);
  assert.equal(pal(w), undefined, 'nobody is on the road yet');
  await w.arrive();
  says(w, new RegExp(`${Q.prayer} Done`));
  says(w, new RegExp(`${Q.scripture} Not begun`));
  fine(w);
});

/* ------------------------------ on the way ------------------------------ */

test('Manna on the road: one tap, and how far you are with it, also when you come back from it', async () => {
  const w = await opened();
  await w.press(/^Today\u2019s Manna/);
  assert.deepEqual(w.log.went, ['/games/manna']);
  await w.leave();
  const item = { word: 'grace', ref: 'Psalm 23:1', text: 'Here is grace in a verse.', hint: '' };
  w.phone.storage[w.keys.manna] = JSON.stringify({ day: DAY, item, rows: ['light', 'crown'], typing: '', nudged: false });
  await w.back();
  says(w, /Two tries in\. Four to go\. 2 of 6 tries used\. Keep going\./);
  assert.doesNotMatch(w.text(), /grace/i, 'it gives nothing away');
  await w.leave();
  w.phone.storage[w.keys.manna] = JSON.stringify({ day: DAY, item, rows: ['light', 'crown', 'grace'], typing: '', nudged: false });
  await w.back();
  says(w, /Today\u2019s Manna\. Here is grace in a verse\. Psalm 23:1\. Found on try 3 of 6\. See the verse\./);
  says(w, /Four small lanterns/, 'and it is not counted');
  fine(w);
  const other = await opened({ store: { [w.keys.manna]: JSON.stringify({ day: '2027-01-05', item, rows: ['grace'] }) } });
  says(other, /ready to gather/, 'yesterday\u2019s is over');
});

test('the fork: opens Crossroads at a story that suits the week, and remembers the one you left', async () => {
  const w = await opened();
  says(w, /A fork in a Bible story\. \u201CNaaman and the muddy river\u201D\. What does Naaman do\? Choose\./);
  await w.press(/^A fork in a Bible story/);
  assert.deepEqual(w.log.went, [{ pathname: '/games/crossroads', params: { story: 'Naaman and the muddy river|2 Kings 5:1-16' } }]);
  await w.leave();
  const id = 'Jonah buys a ticket|Jonah 1:1-17';
  w.phone.storage[w.keys.crossroads] = JSON.stringify({ read: [], now: { id, picks: [2], tried: [[2], [], []], told: false } });
  await w.back();
  says(w, /\u201CJonah buys a ticket\u201D\. You stopped at the second fork\. Carry on\./);
  await w.press(/^A fork in a Bible story/);
  assert.equal(w.log.went.at(-1).params.story, id);
  says(w, /Four small lanterns/, 'and it is not counted');
  fine(w);
});

test('the fork: a story walked today is only remembered, and another one can be had', async () => {
  const told = JSON.stringify({ read: ['Jonah buys a ticket|Jonah 1:1-17'], now: { id: 'Jonah buys a ticket|Jonah 1:1-17', picks: [2, 0, 0], tried: [[2], [0], [0]], told: true } });
  const { keys } = world();
  const w = await opened({ store: { [keys.crossroads]: told, [keys.played]: JSON.stringify({ crossroads: DAY }) } });
  says(w, /You walked \u201CJonah buys a ticket\u201D today\. Another story\./);
  await w.press(/^A fork in a Bible story/);
  assert.deepEqual(w.log.went, ['/games/crossroads'], 'the game knows best which one is next');
  const next = await opened({ at: '2027-01-07T09:00', store: { [keys.crossroads]: told, [keys.played]: JSON.stringify({ crossroads: DAY }) } });
  says(next, /\u201CRhoda at the gate\u201D\. What does Rhoda do\? Choose\./);
  fine(w);
});

/* ------------------------------ this week's journey ------------------------------ */

test('the journey: its passage, its question, and one evening a day', async () => {
  const w = await opened({ at: `${DAY}T20:00`, rows: [evening('2027-01-04'), evening('2027-01-05')] });
  await w.press('Read Ruth 3');
  assert.ok(w.has('READER OPEN: Ruth 3'));
  await w.press(/^READER OPEN/);
  await w.press('Reflect tonight');
  assert.deepEqual(w.log.rpc.filter(([n]) => n === 'complete_quest'), [['complete_quest', { p_quest_id: 'j:2027-W01', p_category: 'journey', p_tier: 'n', p_day: DAY }]]);
  says(w, /3 of 5 evenings walked/);
  assert.ok(w.says().includes('[button] Reflected today (off)'));
  says(w, /Next time\nRead Ruth 4\./);
  fine(w);
});

test('the fifth evening: the town is reached, and the lantern is yours', async () => {
  const w = await opened({ at: '2027-01-08T20:00', xp: 300, rows: ['04', '05', '06', '07'].map(d => evening(`2027-01-${d}`)) });
  await w.press('Reflect tonight');
  says(w, /All five evenings walked\./);
  assert.match(pal(w), /level 8, and the Ark in a Bottle is yours/);
  says(w, /The Pilgrim\u2019s lantern hangs in your nook now\./);
  assert.ok(w.says().includes('[button] You are here (off)'));
  assert.doesNotMatch(w.text(), /Tonight|Next time/);
  fine(w);
});

/* ------------------------------ where it leads, and tomorrow ------------------------------ */

test('the ways out: back, the journal, the keepsakes', async () => {
  const w = await opened();
  for (const b of ['Back', /reflection in your journal/, 'See all keepsakes', /^Shepherd Lamb Plush/]) await w.press(b, { wait: 0 });
  assert.deepEqual(w.log.went, ['back', '/biography', '/trinkets', '/trinkets']);
  fine(w);
});

test('left open overnight: a new day has new quests, and the pal is at home again', async () => {
  const w = await opened({ rows: LANTERNS.map(c => done(c)) });
  says(w, /All four lanterns are lit/);
  await w.reopen('2027-01-07T07:10');
  says(w, /Four small lanterns/);
  assert.match(pal(w), /^Good morning/);
  for (const stop of LANTERNS) assert.ok(!w.text().includes(Q[stop]), 'yesterday\u2019s quest is gone');
  says(w, /^Prayer, 1 day this week$/m);
  fine(w);
});

test('it opens as it was left: what was taken is still taken', async () => {
  const first = await opened();
  await first.press(take('service'));
  const again = await opened({ store: first.phone.storage });
  says(again, new RegExp(`${Q.service} You are on it`));
  assert.ok(again.has(finish('service')));
  fine(again);
});

/* ------------------------------ still, readable, and the right way round ------------------------------ */

test('still when settled, and nothing runs when nobody is looking', async () => {
  const w = await opened({ rows: [done('prayer')] });
  await w.press(/^Read Romans 5:1\u20135 now/);
  await w.press(/^READER OPEN/);
  await w.press(finish('scripture'));
  await w.wait(6000);
  assert.deepEqual(w.running(), { loops: 0, timers: 0 });
  await w.leave();
  assert.deepEqual(w.running(), { loops: 0, timers: 0 });
  await w.back();
  await w.close();
  assert.deepEqual(w.running(), { loops: 0, timers: 0 });
  for (const file of ['src/app/quests.tsx', 'src/lib/useQuestRoad.ts', 'src/lib/questRoad.ts']) {
    const code = readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.doesNotMatch(code, /withRepeat|setInterval|requestAnimationFrame|useFrameCallback/, file);
  }
});

test('on every phone, by day and by night, with large words, and with less motion', async () => {
  const rows = [done('prayer'), done('service', '2027-01-04'), evening('2027-01-05')];
  for (const phone of [
    { width: 320, height: 568, top: 20, bottom: 0 },
    { width: 320, height: 568, top: 20, bottom: 0, fontScale: 1.35, dark: true, reduced: true, at: `${DAY}T22:40` },
    { width: 430, height: 932, top: 59, at: `${DAY}T18:30` },
    { width: 430, height: 932, top: 59, dark: true, at: `${DAY}T13:00`, rows: LANTERNS.map(c => done(c)) },
    { width: 820, height: 1180, top: 24, bottom: 20 },
  ]) {
    const w = await opened({ rows, ...phone });
    says(w, /Quests/);
    for (const b of w.buttons().filter(x => /^(I\u2019ll do this|Read .* now)/.test(x.label)).slice(0, 2)) {
      await w.press(b.label);
      if (w.has(/^READER OPEN/)) await w.press(/^READER OPEN/);
    }
    fine(w);
  }
});

test('everything that can be tapped says what it is, and the page reads from the top of the road to its foot', async () => {
  const w = await opened();
  for (const b of w.buttons()) assert.ok(b.role && b.label.length > 2, `${b.role} "${b.label}"`);
  const order = [/^\[button\] Back$/, /^\[header\] Quests$/, new RegExp(Q.prayer.slice(0, 20)), new RegExp(Q.scripture.slice(0, 20)), /Manna/, /fork/i, new RegExp(Q.service.slice(0, 20)), new RegExp(Q.daily.slice(0, 20)), new RegExp(Q.bonus.slice(0, 20)), /town/, /^\[header\] This week/, /^\[header\] Keepsakes/];
  const at = order.map(what => w.says().findIndex(l => what.test(l)));
  assert.ok(at.every((n, i) => n >= 0 && (i === 0 || n > at[i - 1])), `out of order: ${at}`);
});

test('no capitals, no chips, no gold labels', async () => {
  const w = await opened({ rows: [done('prayer')] });
  for (const line of w.says()) assert.doesNotMatch(line.replace(/\bXP\b/g, ''), /\b[A-Z]{3,}\b/, line);
  const code = readFileSync(path.join(__dirname, '../src/app/quests.tsx'), 'utf8');
  assert.doesNotMatch(code, /letterSpacing: [1-9]|toUpperCase|textTransform|borderRadius: 999|'line-through'/);
});
