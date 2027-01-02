// Today's Manna on the Home tab (src/games/homeLine.ts, on its door in src/components/home): what it says in each state,
// that the door keeps its name, that it only reads what is on the phone, and that it can be read in every look.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');

const contrast = load('src/components/saint/contrast.ts');
const months = load('src/components/saint/monthlyRooms.ts');
const { PRAYER_ROOMS } = load('src/components/saint/prayerRoom.ts', { './contrast': contrast, './monthlyRooms': months });
const theme = load('src/components/saint/theme.ts', { './contrast': contrast });
const saint = { '@/components/saint/contrast': contrast, '@/components/saint/theme': theme, '@/components/saint/monthlyRooms': months };
const { lookOfRoom, lookOfTheme } = load('src/components/home/look.ts', saint);
const { doorsFor } = load('src/components/home/words.ts', saint);
const { homeLine } = load('src/games/homeLine.ts');
const M = load('src/games/manna/rules.ts');
const { WORDS } = load('src/games/packs/word.ts');

const DAY = '2026-12-14';
const ITEM = { word: 'grace', ref: 'Psalm 23:1', text: 'Here is grace in a verse.', hint: 'A gift.' };
const TRIED = ['light', 'crown', 'sheep', 'plant', 'stone', 'flood'];
const round = (rows, day = DAY, item = ITEM) => ({ ...M.begin(item, day), rows });
const done = (...ids) => Object.fromEntries(ids.map(id => [id, DAY]));
const source = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');

test('before the first try it is new, with six empty crumbs', () => {
  const fresh = { line: 'New today', say: 'Today\u2019s Manna. A new five-letter word from the Bible.', route: '/games/manna', crumbs: 0 };
  assert.deepEqual(homeLine({}, null, DAY), fresh);
  assert.deepEqual(homeLine({}, { ...round([]), typing: 'gr' }, DAY), fresh, 'letters typed and not sent are not a try');
  assert.deepEqual(homeLine({ manna: '2026-12-13' }, round(['light', 'grace'], '2026-12-13'), DAY), fresh, 'yesterday\u2019s is over and gone');
  assert.deepEqual(homeLine(done('crossword', 'whoami'), null, DAY), fresh, 'whatever else has been played');
});

test('in the middle it says how many tries are left, and as many crumbs are filled as were used', () => {
  const left = ['5 tries left', '4 tries left', '3 tries left', '2 tries left', '1 try left'];
  left.forEach((words, i) => {
    const { line, crumbs, route } = homeLine({}, round(TRIED.slice(0, i + 1)), DAY);
    assert.deepEqual([line, crumbs, route], [words, i + 1, '/games/manna']);
  });
  assert.equal(homeLine({}, round(TRIED.slice(0, 1)), DAY).say, 'Today\u2019s Manna. One try in, five to go.');
  assert.equal(homeLine({}, round(TRIED.slice(0, 5)), DAY).say, 'Today\u2019s Manna. Five tries in, one to go.');
});

test('once it is over it is gathered, and all the games are one tap away', () => {
  const gathered = { line: 'Gathered', say: 'Today\u2019s Manna is gathered. See all the games.', route: '/games', crumbs: 'heap' };
  assert.deepEqual(homeLine(done('manna'), round(['light', 'grace']), DAY), gathered);
  assert.deepEqual(homeLine(done('manna'), round(TRIED), DAY), gathered, 'the same when the word got away: nobody is told off');
  assert.deepEqual(homeLine({}, round(['grace']), DAY), gathered, 'the round alone is enough');
  assert.deepEqual(homeLine(done('manna'), null, DAY), gathered, 'and so is the tick alone');
  assert.deepEqual(homeLine(done('manna', 'crossword', 'whoami'), null, DAY), gathered);
  // what is still new today is offered there, by name
  assert.match(source('src/app/games/index.tsx'), /\{TODAYS\.map\(g => <Daily /);
});

test('the door is called Manna in every state, and leads to a page that is there', () => {
  for (const line of [homeLine({}, null, DAY), homeLine({}, round(TRIED.slice(0, 3)), DAY), homeLine(done('manna'), null, DAY), homeLine(done('manna', 'crossword', 'whoami'), null, DAY)]) {
    const doors = doorsFor(line, { lit: null, prayed: null, wrote: null }, null).filter(d => d.art === 'manna');
    assert.equal(doors.length, 1);
    assert.equal(doors[0].name, 'Manna');
    assert.deepEqual([doors[0].line, doors[0].said, doors[0].route], [line.line, line.say, line.route]);
    assert.ok(['.tsx', '/index.tsx'].some(end => fs.existsSync(path.join(root, 'src/app', `${line.route}${end}`))), `${line.route} is not a page`);
    assert.ok(line.line.length <= 13, `"${line.line}" is long for the door`);
    assert.doesNotMatch(`${line.line} ${line.say}`, /!|wordle/i);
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
  const looks = [...Object.entries(PRAYER_ROOMS).map(([name, p]) => [name, lookOfRoom(p)]), ...Object.entries(theme.THEMES).map(([name, t]) => [name, lookOfTheme(t)])];
  assert.ok(looks.length >= 27, `only ${looks.length} looks were read`);
  const [, crust] = source('src/components/home/ledgeArt.tsx').match(/const CRUST = '(#\w{6})'/);
  for (const [name, { wood, woodDeep, woodInk, woodSoft }] of looks) {
    const enough = (on, ground, least, what) => assert.ok(contrast.contrast(on, ground) >= least, `${name}: ${what} ${contrast.contrast(on, ground).toFixed(2)} to 1`);
    enough(crust, woodDeep, 3, 'a crumb in the hollow is');
    for (const ink of [woodInk, woodSoft]) enough(ink, wood, 4.5, 'the words on the door are');
  }
});

/* ------------------------------ on the page ------------------------------ */

test('Home has it in every look but Simple mode, once, in one tap', () => {
  const home = source('src/app/(tabs)/index.tsx');
  const [, themed, room] = home.split(/function (?:Theme|Room)HomeScreen\(\)/);
  for (const page of [themed, room]) assert.equal(page.match(/<HomePage\b/g)?.length, 1);
  // the page has one ledge, which makes a button of every door it is given
  const page = source('src/components/home/HomePage.tsx');
  assert.equal(page.match(/<Ledge\b/g)?.length, 1);
  assert.match(page, /doors=\{day\.doors\}/);
  const ledge = source('src/components/home/Ledge.tsx');
  assert.match(ledge, /doors\.map\(/);
  assert.match(ledge, /router\.push\(door\.route\)/);
  // and Simple mode is for prayer and the journal
  assert.match(home, /if \(simple\) return <SimpleHome \/>;/);
  assert.doesNotMatch(source('src/components/saint/SimpleHome.tsx'), /games|Manna|components\/home/);
});

test('nothing in it ticks or polls, and what it knows of the games is on the phone', () => {
  for (const file of fs.readdirSync(path.join(root, 'src/components/home'))) {
    assert.doesNotMatch(source(`src/components/home/${file}`), /setInterval|withRepeat|useFrameCallback|requestAnimationFrame|\.channel\(|realtime/i, file);
  }
  for (const file of ['today.ts', 'useNow.ts', 'words.ts']) assert.doesNotMatch(source(`src/components/home/${file}`), /setTimeout|useLoop/, file);
  assert.match(source('src/components/home/useNow.ts'), /back\.remove\(\)/, 'it stops listening when Home is left');
  const [manna] = source('src/components/home/today.ts').match(/function useManna\([\s\S]*?\n\}\n/);
  assert.doesNotMatch(manna, /supabase|fetch|useSaved|useDaily|usePool|setItem/, 'it only reads');
  assert.doesNotMatch(source('src/games/homeLine.ts'), /supabase|fetch|react/i);
});
