// The line about the games on the Home tab (src/games/homeLine.ts and TodayLine.tsx): what it says in each state, that it
// only reads what is on the phone, that it can be read in every look, and that it leaves the prayer cards where they were.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');
const { makeWorld, atHour } = require('./helpers/labsHarness.cjs');

const contrast = load('src/components/saint/contrast.ts');
const { homeLine, crumbColors } = load('src/games/homeLine.ts', { '@/components/saint/contrast': contrast });
const M = load('src/games/manna/rules.ts');
const { GAMES } = load('src/games/list.ts');
const { THREE_DONE, TODAYS } = load('src/games/today.ts');
const { WORDS } = load('src/games/packs/word.ts');

const DAY = '2026-12-14';
const ITEM = { word: 'grace', ref: 'Psalm 23:1', text: 'Here is grace in a verse.', hint: 'A gift.' };
const TRIED = ['light', 'crown', 'sheep', 'plant', 'stone', 'flood'];
const round = (rows, day = DAY, item = ITEM) => ({ ...M.begin(item, day), rows });
const done = (...ids) => Object.fromEntries(ids.map(id => [id, DAY]));

test('before the first try it is today\u2019s Manna, with six empty crumbs', () => {
  const fresh = { words: 'Today\u2019s Manna', few: 'Today\u2019s Manna', say: 'Today\u2019s Manna. A new five-letter word from the Bible.', route: '/games/manna', crumbs: 0 };
  assert.deepEqual(homeLine({}, null, DAY), fresh);
  assert.deepEqual(homeLine({}, { ...round([]), typing: 'gr' }, DAY), fresh, 'letters typed and not sent are not a try');
  assert.deepEqual(homeLine({ manna: '2026-12-13' }, round(['light', 'grace'], '2026-12-13'), DAY), fresh, 'yesterday\u2019s is over and gone');
  assert.deepEqual(homeLine(done('crossword', 'whoami'), null, DAY), fresh, 'whatever else has been played');
});

test('in the middle it says how many tries are left, and as many crumbs are filled as were used', () => {
  const left = ['Five tries left', 'Four tries left', 'Three tries left', 'Two tries left', 'One try left'];
  left.forEach((words, i) => {
    const line = homeLine({}, round(TRIED.slice(0, i + 1)), DAY);
    assert.equal(line.words, words);
    assert.equal(line.crumbs, i + 1);
    assert.equal(line.route, '/games/manna');
  });
  assert.equal(homeLine({}, round(TRIED.slice(0, 1)), DAY).say, 'Today\u2019s Manna. One try in, five to go.');
  assert.equal(homeLine({}, round(TRIED.slice(0, 5)), DAY).say, 'Today\u2019s Manna. Five tries in, one to go.');
});

test('once Manna is over it says so, and offers the next of today\u2019s that is still open', () => {
  const crossword = { words: 'Gathered. Crossword?', few: 'Crossword?', say: 'Today\u2019s Manna is gathered. Play today\u2019s crossword.', route: '/games/crossword', crumbs: 'heap' };
  assert.deepEqual(homeLine(done('manna'), round(['light', 'grace']), DAY), crossword);
  assert.deepEqual(homeLine(done('manna'), round(TRIED), DAY), crossword, 'the same when the word got away: nobody is told off');
  assert.deepEqual(homeLine({}, round(['grace']), DAY), crossword, 'the round alone is enough');
  assert.deepEqual(homeLine(done('manna'), null, DAY), crossword, 'and so is the tick alone');
  assert.deepEqual(homeLine(done('manna', 'whoami'), null, DAY), crossword);
  assert.deepEqual(homeLine(done('manna', 'crossword'), null, DAY), { words: 'Gathered. Who Am I?', few: 'Who Am I?', say: 'Today\u2019s Manna is gathered. Play today\u2019s Who Am I?', route: '/games/whoami', crumbs: 'heap' });
});

test('when all three are done it says the same as the Games page, and leads there', () => {
  assert.deepEqual(homeLine(done(...TODAYS.map(g => g.id)), null, DAY), { words: THREE_DONE, few: THREE_DONE, say: 'That\u2019s today\u2019s three. More in the morning. See all the games.', route: '/games', crumbs: 'heap' });
});

test('every tap leads to a page that is there, and the words stay short', () => {
  const states = [homeLine({}, null, DAY), homeLine({}, round(TRIED.slice(0, 3)), DAY), homeLine(done('manna'), null, DAY), homeLine(done('manna', 'crossword'), null, DAY), homeLine(done('manna', 'crossword', 'whoami'), null, DAY)];
  for (const { words, few, route } of states) {
    assert.ok(['.tsx', '/index.tsx'].some(end => fs.existsSync(path.join(root, 'src/app', `${route}${end}`))), `${route} is not a page`);
    assert.ok(words.length <= 21, `"${words}" would reach your pal`);
    assert.ok(few.length <= (few === THREE_DONE ? 21 : 16), `"${few}" is long for a narrow phone`);
    assert.doesNotMatch(words, /!|wordle/i);
  }
  // another daily game, if one is ever added, is offered by its own name
  for (const g of TODAYS.filter(x => x.id !== 'manna')) {
    const played = done(...TODAYS.filter(x => x !== g).map(x => x.id));
    assert.equal(homeLine(played, null, DAY).route, GAMES.find(x => x.id === g.id).route);
  }
});

test('it never gives the word away, nor its verse, nor whether it was found', () => {
  const says = (rows, item) => JSON.stringify(homeLine({}, round(rows, DAY, item), DAY));
  // everything it can say, which is the same whatever the word is
  const all = new Set([...[0, 1, 2, 3, 4, 5, 6].map(n => says(TRIED.slice(0, n), ITEM)), says(['light', 'grace'], ITEM)]);
  assert.equal(all.size, 7, 'found or not, it says the same');
  for (const item of WORDS) {
    const tried = TRIED.filter(w => w !== item.word);
    for (const rows of [[], tried.slice(0, 2), tried.slice(0, 5), [tried[0], item.word]]) assert.ok(all.has(says(rows, item)), `${item.word}: ${says(rows, item)}`);
  }
});

test('the crumbs can be seen, and the words read, in every scene and every theme', () => {
  const { PRAYER_ROOMS } = load('src/components/saint/prayerRoom.ts', { './contrast': contrast, './monthlyRooms': load('src/components/saint/monthlyRooms.ts') });
  const { THEMES } = load('src/components/saint/theme.ts');
  const looks = [...Object.entries(PRAYER_ROOMS), ...Object.entries(THEMES)];
  assert.ok(looks.length >= 15, `only ${looks.length} looks were read`);
  for (const [name, { bg, ink }] of looks) {
    const { crust } = crumbColors(bg);
    assert.ok(contrast.contrast(crust, bg) >= 3, `${name}: a crumb is ${contrast.contrast(crust, bg).toFixed(2)} to 1 on the page`);
    assert.ok(contrast.contrast(ink, bg) >= 4.5, `${name}: the words are ${contrast.contrast(ink, bg).toFixed(2)} to 1 on the page`);
  }
});

/* ------------------------------ on the page ------------------------------ */

const phone = { width: 390, height: 844, top: 47, bottom: 34, dark: false, reduced: false, questsDone: 1, event: false, data: 'empty', tiny: true };
const keep = (kept, played) => ({
  ...(kept ? { [M.KEEP.today]: typeof kept === 'string' ? kept : JSON.stringify(kept) } : {}),
  ...(played ? { 'saint.games.played': JSON.stringify(played) } : {}),
});
/** The line as it is drawn at 8:20 on 14 December 2026, with this kept on the phone. */
async function drawn(storage, env = {}, presses = 0) {
  const before = JSON.stringify(storage);
  const w = makeWorld({ ...phone, ...env, storage });
  const text = await atHour(8, async () => w.mount('the line', w.React.createElement(w.load(path.join(root, 'src/games/TodayLine.tsx')).TodayLine, { ink: '#1F2633', ground: '#F5EFE4', narrow: 360 }), { presses }));
  assert.deepEqual(w.problems, []);
  assert.equal(JSON.stringify(storage), before, 'it only reads');
  return { text, did: w.mount.did };
}

test('it is drawn from what the games keep on the phone', async () => {
  assert.equal((await drawn({})).text, 'Today\u2019s Manna');
  assert.equal((await drawn(keep('not json'))).text, 'Today\u2019s Manna');
  assert.equal((await drawn(keep(round(['light', 'crown'])))).text, 'Four tries left');
  assert.equal((await drawn(keep(round(['light', 'grace']), done('manna')))).text, 'Gathered. Crossword?');
  assert.equal((await drawn(keep(round(['light', 'grace']), done('manna', 'crossword')))).text, 'Gathered. Who Am I?');
  assert.equal((await drawn(keep(null, done('manna', 'crossword', 'whoami')))).text, THREE_DONE);
  assert.equal((await drawn(keep(round(['light', 'grace'], '2026-12-13'), { manna: '2026-12-13' }))).text, 'Today\u2019s Manna', 'a new morning');
  // with reduced motion, and in fewer words on a narrow phone
  assert.equal((await drawn(keep(null, done('manna')), { width: 320, height: 568, top: 20, bottom: 0, reduced: true })).text, 'Crossword?');
});

test('it is one button, and VoiceOver is told what the crumbs show', async () => {
  assert.deepEqual((await drawn(keep(round(['light', 'crown'])), {}, 1)).did, ['press "Today\u2019s Manna. Two tries in, four to go."']);
  assert.deepEqual((await drawn(keep(null, done('manna')), {}, 1)).did, ['press "Today\u2019s Manna is gathered. Play today\u2019s crossword."']);
});

test('it takes up no more of Home than the squiggle it replaced, and is as tall as a thumb', () => {
  const src = fs.readFileSync(path.join(root, 'src/games/TodayLine.tsx'), 'utf8');
  const n = name => Number(src.match(new RegExp(`const ${name} = ([\\d.]+);`))[1]);
  const [space, squiggle, thumb] = ['SPACE', 'SQUIGGLE', 'THUMB'].map(n);
  assert.equal(space + squiggle, 18, '8 of space and a squiggle 10 tall');
  assert.ok(thumb >= 44);
  const [, top, bottom] = src.match(/inPlace: \{ height: THUMB, marginTop: ([^,]+), marginBottom: ([^}]+) \}/);
  const at = sum => new Function('SPACE', 'SQUIGGLE', 'THUMB', `return ${sum}`)(space, squiggle, thumb);
  assert.equal(at(top) + thumb + at(bottom), space + squiggle, 'what comes under it does not move');
  assert.match(src, /<View style=\{\{ height: SPACE \+ SQUIGGLE \}\} \/>/, 'nor while the phone is being read');
});

test('Home shows it in every look but Simple mode, above the prayer cards and once', () => {
  const home = fs.readFileSync(path.join(root, 'src/app/(tabs)/index.tsx'), 'utf8');
  const [, theme, room] = home.split(/function (?:Theme|Room)HomeScreen\(\)/);
  for (const page of [theme, room]) {
    assert.equal(page.match(/<TodayLine /g)?.length, 1);
    assert.ok(page.indexOf('<TodayLine ') < page.indexOf("router.push('/explore')"));
  }
  assert.match(home, /if \(simple\) return <SimpleHome \/>;/);
  assert.doesNotMatch(fs.readFileSync(path.join(root, 'src/components/saint/SimpleHome.tsx'), 'utf8'), /games|Manna|TodayLine/, 'Simple mode is for prayer and the journal');
});

test('nothing in it ticks, polls or goes online', () => {
  const src = fs.readFileSync(path.join(root, 'src/games/TodayLine.tsx'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  assert.doesNotMatch(src, /setInterval|setTimeout|withRepeat|useFrameCallback|requestAnimationFrame|fetch\(|supabase|useSaved|useDaily|usePool|setItem/);
  assert.match(src, /back\.remove\(\)/, 'it stops listening when Home is left');
});
