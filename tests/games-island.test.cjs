// The games' side of Prayer Island. First the page of the story game itself (src/lib/longWayHomeHtml.ts): its own script
// is run here, with just enough of a page around it, and played with: old islands and new ones, every game's portal, the
// hop from side to side, the ticks, coming back from a game, and the finale; that it does nothing at all when nobody is
// looking; and the story, every chapter of it played to the end, which has to be exactly what it was before the island
// had a games' side. Then the Story tab that shows the page: what it does when a game's portal is stepped through, how
// long it keeps the page for somebody who did, and when it tells the page that nobody is looking.
/* global __dirname */
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const ts = require('typescript');

const { createRuntime } = require('./helpers/tinyReact.cjs');
const { load } = require('./helpers/gamesLoad.cjs');

const root = path.resolve(__dirname, '..');
const PAGE = path.join(root, 'src', 'lib', 'longWayHomeHtml.ts');
const { GAMES } = load('src/games/list.ts');
const { SIZE, GREW, gamePlaces, storyPlaces } = require('../scripts/long-way-home-games.js');

const file = fs.readFileSync(PAGE, 'utf8').replace(/\r\n/g, '\n');
const html = JSON.parse(/LONG_WAY_HOME_HTML: string = (".*");\n/.exec(file)[1]);
const json = x => JSON.parse(JSON.stringify(x));

/* ------------------------------ a page to run the game in ------------------------------ */

/** An element that remembers what is put in it, and nothing more. (`drawn` is called for everything that is.) */
function element(id, drawn = () => {}) {
  const names = new Set(), at = {}, kids = [], heard = {};
  const does = f => (...a) => (drawn(), f(...a));
  let inside = '', text = '';
  return {
    id, kids, heard, dataset: {}, parentNode: null, nextElementSibling: null,
    style: new Proxy({ setProperty: does((k, v) => void (at[`style ${k}`] = String(v))) }, { set: (t, k, v) => (drawn(), (t[k] = v), true) }),
    get textContent() { return text; },
    set textContent(v) { drawn(); text = v; },
    get innerHTML() { return inside; },
    set innerHTML(v) { drawn(); inside = String(v); kids.length = 0; },
    get className() { return [...names].join(' '); },
    set className(v) { drawn(); names.clear(); String(v).split(/\s+/).filter(Boolean).forEach(n => names.add(n)); },
    classList: { add: does(n => names.add(n)), remove: does(n => names.delete(n)), contains: n => names.has(n), toggle: does((n, on = !names.has(n)) => (on ? names.add(n) : names.delete(n))) },
    setAttribute: does((k, v) => void (at[k] = String(v))), getAttribute: k => at[k] ?? null, removeAttribute: does(k => void delete at[k]), hasAttribute: k => k in at, attributes: at,
    addEventListener: (kind, f) => void (heard[kind] = (heard[kind] || []).concat(f)),
    appendChild: does(c => (kids.push(c), c)), insertBefore: does(c => c), insertAdjacentHTML: does((_where, more) => void (inside += more)), remove: does(() => {}),
    querySelector: () => null, querySelectorAll: () => [], closest: () => null, get children() { return kids; },
    get firstElementChild() { return kids[0] || null; }, get lastElementChild() { return kids[kids.length - 1] || element('last'); },
    getBoundingClientRect: () => ({ left: 0, top: 0, right: 360, bottom: 300, width: 360, height: 300 }), scrollIntoView() {},
  };
}

/**
 * Opens the game with a save. Time stands still until tick(ms). With `still`, motion is turned down: words are there at
 * once, and walks and hops are over as soon as they begin. With `clocks`, whatever the page does over and over (typing,
 * the pals' wandering, the loop clock) runs too. `source` is another page than the one in src/lib.
 */
function open({ save = null, still = true, clocks = false, source = html, ...boot } = {}) {
  const parts = [...source.matchAll(/<script>\n([\s\S]*?)<\/script>/g)].map(m => m[1]);
  const all = {}, waiting = [], said = [], heard = {}, phone = { hidden: false, drawn: 0, loops: 0 };
  let now = 0, n = 0;
  const later = (f, ms, every) => (waiting.push({ f, at: now + (ms || 0), id: ++n, every }), n);
  const drop = id => void waiting.splice(0, waiting.length, ...waiting.filter(w => w.id !== id));
  const drawn = () => void phone.drawn++;
  const el = id => all[id] || (all[id] = element(id, drawn));
  const hear = (kind, f) => void (heard[kind] = (heard[kind] || []).concat(f));
  const win = {
    document: {
      getElementById: el, createElement: id => element(id, drawn), querySelector: () => null, querySelectorAll: () => [], addEventListener: hear, documentElement: element('html', drawn), body: element('body', drawn), hidden: false,
      ...(clocks && { getAnimations: () => (phone.loops++, []) }),
    },
    performance: { now: () => now }, matchMedia: () => ({ matches: still }), MutationObserver: class { observe() {} }, Document: class { get hidden() { return phone.hidden; } },
    setTimeout: (f, ms) => later(f, ms), clearTimeout: drop, setInterval: (f, ms) => (clocks ? later(f, ms, ms) : ++n), clearInterval: drop,
    requestAnimationFrame: f => later(() => f(now), 16), cancelAnimationFrame: drop, addEventListener: hear, removeEventListener() {}, scrollTo() {},
    ReactNativeWebView: { postMessage: m => void said.push(JSON.parse(m)) },
  };
  win.window = win.parent = win;
  const page = vm.createContext(win);
  vm.runInContext(parts[0].split('"__LWH_BOOT__"').join(JSON.stringify({ save: save && JSON.stringify(save), ...boot })), page);
  const game = parts.find(p => p.includes('const HN='));
  const end = game.lastIndexOf('\n}');
  vm.runInContext(`${game.slice(0, end)}\nwindow.look=s=>eval(s);${game.slice(end)}`, page);
  const look = s => win.look(s);
  const tick = ms => {
    for (const stop = now + ms; ; ) {
      waiting.sort((a, b) => a.at - b.at || a.id - b.id);
      if (!waiting.length || waiting[0].at > stop) return void (now = stop);
      const next = waiting.shift();
      now = Math.max(now, next.at);
      if (next.every != null) waiting.push({ ...next, at: now + Math.max(1, next.every) });
      next.f();
    }
  };
  /** Taps through everything that is being said (and shown) until the island is quiet. Returns the lines. */
  const listen = async () => {
    const lines = [];
    for (let i = 0; i < 60; i++) {
      await null;
      await null;
      if (look('cutOn')) {
        el('cut').onclick();
        continue;
      }
      const line = `${el('who').textContent}: ${el('say').textContent}`;
      if (line !== lines[lines.length - 1]) lines.push(line);
      if (!look('advanceVN()')) return lines;
      tick(5);
    }
    throw new Error('they never stop talking');
  };
  return {
    look, tick, listen, el, win, said,
    /** How many timers and frames the phone has waiting for this page, how often the page drew, and ran its loop clock. */
    waiting: () => waiting.length, drawn: () => phone.drawn, loops: () => phone.loops,
    /** The phone calls the page hidden, or not. */
    hide: on => ((phone.hidden = on), heard.visibilitychange.forEach(f => f())),
    finger: () => heard.pointerdown.forEach(f => f({})),
    /** From here on chance is the same every time. */
    dice: seed => void look(`Math.random=(s=>()=>(s=s*16807%2147483647)/2147483647)(${seed});Date.now=()=>0`),
    begin: () => (el('tsGo').onclick(), tick(5)),
    /** A tap on something that stands on a tile. */
    tap: (r, c) => (el('board').heard.click.forEach(f => f({ target: { dataset: { r: String(r), c: String(c) } } })), tick(9000)),
    /** A tap on bare ground, at the place on the screen where the middle of a tile is (and a little off it). */
    touch: (r, c, dx = 0, dy = 0) => {
      const p = look(`(p=>({x:(p.x-CAM.x)*CAM.z+180,y:(p.y-CAM.y)*CAM.z+150}))(pos(${r},${c}))`);
      el('board').heard.click.forEach(f => f({ target: { dataset: {} }, clientX: p.x + dx, clientY: p.y + dy }));
      tick(9000);
    },
    choices: () => el('acts').kids.map(b => b.textContent),
    choose: label => (el('acts').kids.find(b => b.textContent === label).onclick(), tick(5)),
    kept: () => JSON.parse(said.filter(m => m.t === 'save').pop().v),
    pet: () => json(look('pet')),
    board: () => el('world').innerHTML,
  };
}

const key = p => `${p.r},${p.c}`;
const done = (...ids) => Object.fromEntries(ids.map(id => [id, true]));
const MID_STORY = { done: done('cana', 'eden', 'jonah', 'joseph'), mirror: { cana: 'fear' }, intro: true, pal: 'lion' };
/** What a save looks like once the island has grown and the Magi has said so. */
const SINCE = { nk: 1, portalsEdge: true, isle: SIZE, side: 1 };
const everyChapter = () => done(...open().look('CHAPTERS.map(c=>c.id)'));

/* ------------------------------ the page ------------------------------ */

test('the page in src/lib is what scripts/build-long-way-home.js makes now', () => {
  const made = require('../scripts/build-long-way-home.js').out;
  // (the four pictures are packed by zlib, which may pack them a little differently in another version of Node)
  const plain = s => s.replace(/data:image\/png;base64,[A-Za-z0-9+/=]+/g, 'a picture');
  assert.ok(plain(made) === plain(file), 'something it is made from has changed (the design, a script, src/games/list.ts or art.json): run  node scripts/build-long-way-home.js');
});

test('the story has the back of the island and the games the front, and nothing stands on anything else', () => {
  const g = open({ save: { ...MID_STORY, ...SINCE } });
  g.begin();
  const w = json(g.look('({n:N,portals:WORLD.portals,games:WORLD.games,gate:WORLD.gate,npcs:Object.values(WORLD.npcs),pet})'));
  assert.equal(w.n, SIZE);
  assert.equal(w.portals.length, 16);
  assert.deepEqual(w.games.map(p => p.id), GAMES.map(x => x.id), 'every game in src/games/list.ts has a portal');
  for (const p of [...w.portals, ...w.games]) assert.ok(p.r >= 0 && p.c >= 0 && p.r < SIZE && p.c < SIZE, `${key(p)} is on the island`);
  for (const p of w.portals) assert.ok(p.r === 0 || p.c === 0, `story portal on ${key(p)} is at the back`);
  for (const p of w.games) assert.ok(p.r === SIZE - 1 || p.c === SIZE - 1, `${p.id} on ${key(p)} is at the front`);
  const all = [...w.portals, ...w.games, w.gate, ...w.npcs, w.pet].map(key);
  assert.equal(new Set(all).size, all.length, 'every one of them has a tile of its own');
  // in order, left to right as you look at the board
  const across = w.portals.map(p => p.c - p.r);
  assert.deepEqual(across, [...across].sort((a, b) => a - b));
  // far enough apart for the arches, and for the names under them
  const apart = (list, least) => list.forEach((a, i) => list.slice(i + 1).forEach(b => assert.ok(Math.abs(a.r - b.r) + Math.abs(a.c - b.c) >= least, `${key(a)} and ${key(b)} are too close`)));
  apart(w.portals, 2);
  apart(w.games, 3);
  assert.equal(key(w.games[0]), `${SIZE - 1},${SIZE - 1}`, 'the first game has the near corner');
  assert.ok(g.look('islandReachable()'), 'and everything can be walked up to');
  // the names fit their boards, and clear the arch of the portal beside them
  const boards = [...html.matchAll(/<g id="gp-[a-z]+">[\s\S]*?<\/g>/g)].map(m => m[0]);
  assert.equal(boards.length, GAMES.length);
  for (const b of boards) assert.ok(+/textLength="([\d.]+)"/.exec(b)[1] + 8 < +/<rect [^>]*width="([\d.]+)"/.exec(b)[1]);
  for (const p of w.games) assert.ok(p.w <= 50, `the name of ${p.id} is too long for its place`);
});

test('party mode is on the title screen, beside the way into the story, and leaves that screen as it is', () => {
  for (const save of [null, { ...MID_STORY, ...SINCE }]) {
    const g = open({ save });
    assert.match(g.el('ts').innerHTML, /<button class="go" id="tsGo">[^<]+<\/button><button [^>]*id="tsParty"[^>]*>[\s\S]*?Party mode<\/button>/);
    g.el('tsParty').onclick();
    g.tick(50);
    assert.equal(g.said.filter(m => m.t === 'party').length, 1);
    assert.notEqual(g.el('ts').className, 'ts off', 'Begin is still there when they come back');
  }
  // every picture on that screen is stretched all over it, and would lie on top of Begin: this one is told not to
  assert.match(html, /\.ts \.lwhpm svg\{position:static;[^}]*width:20px;height:20px\}/);
});

test('there is room for more games, each with a place of its own', () => {
  for (let n = 1; n <= 19; n++) {
    const places = gamePlaces(SIZE, n), all = new Set([...places, ...storyPlaces(SIZE, 16)].map(p => p.join()));
    assert.equal(all.size, n + 16, `${n} games`);
    for (const [r, c] of places) assert.ok(r >= 0 && c >= 0 && Math.max(r, c) === SIZE - 1, `${n} games: ${r},${c}`);
  }
  assert.throws(() => gamePlaces(SIZE, 20));
});

test('an island from before is moved to the middle of the bigger one, once, with everything where it was', async () => {
  const island = { '0,0': 'pine', '12,12': 'well', '0,3': 'rock', '1,6': 'lantern', '5,5': 'cross', '6,0': 'path', '7,7': 'tent', '3,9': 'bluerug' };
  const g = open({ save: { ...MID_STORY, nk: 1, portalsEdge: true, island } });
  g.begin();
  const want = Object.fromEntries(Object.entries(island).map(([k, v]) => [k.split(',').map(x => +x + GREW).join(), v]));
  assert.deepEqual(g.kept().island, want);
  // the gate and the Magi went along, so from the gate nothing has moved
  assert.deepEqual(json(g.look('[WORLD.gate.r,WORLD.gate.c,WORLD.npcs.elder.r,WORLD.npcs.elder.c,pet.r,pet.c]')), [6, 6, 7, 9, 11, 6].map(x => x + GREW));
  assert.equal(g.look('WORLD.decor.length'), Object.keys(island).length, 'all of it is on the board');
  const lines = await g.listen();
  assert.equal(lines.filter(l => l.startsWith('The Magi: ')).length, 2, lines.join('\n'));
  assert.match(lines.join(' '), /grown[\s\S]*wooden/);
  const kept = g.kept();
  assert.deepEqual(kept.done, MID_STORY.done);
  assert.deepEqual(kept.mirror, MID_STORY.mirror);
  // opened again: nothing moves, and he doesn't say it twice
  const again = open({ save: kept });
  again.begin();
  assert.deepEqual(json(again.look('SAVE.island')), want);
  assert.ok((await again.listen()).every(l => !l.startsWith('The Magi')));
});

test('a piece that was left on the tile the Magi stands on now goes to the one he left, and is never lost', () => {
  const on = island => {
    const g = open({ save: { ...MID_STORY, nk: 1, portalsEdge: true, island } });
    g.begin();
    return [g.kept().island, g.look('WORLD.decor.length')];
  };
  assert.deepEqual(on({ '7,9': 'tent' }), [{ '10,10': 'tent' }, 1]);
  const [both, shown] = on({ '7,9': 'tent', '7,7': 'well' });
  assert.equal(both['10,10'], 'well');
  assert.deepEqual(Object.values(both).sort(), ['tent', 'well']);
  assert.equal(shown, 2);
});

test('a save from before the nook pieces, and from before the portals stood on the edge', () => {
  const g = open({ save: { done: done('cana'), mirror: {}, intro: true, island: { '0,3': 'treeR', '1,1': 'tallolive', '11,1': 'palm', '12,6': 'bench' } } });
  g.begin();
  const kept = g.kept();
  // (the old names are turned into the new ones, and a piece on the old edge can stay there: it is open land now)
  assert.deepEqual(kept.island, { '3,6': 'pine', '4,4': 'treeR', '14,4': 'palmtree', '15,9': 'gardenbench' });
  assert.deepEqual([kept.isle, kept.nk, kept.portalsEdge], [SIZE, 1, true]);
});

test('a new player gets a planted island, and one line about the games', async () => {
  const g = open();
  g.begin();
  const lines = await g.listen();
  const magi = lines.filter(l => l.startsWith('The Magi: '));
  assert.equal(magi.length, 5, 'the four he always said, and one more');
  assert.equal(magi.filter(l => /playing/.test(l)).length, 1);
  const kept = g.kept();
  assert.ok(kept.intro && kept.side && kept.isle === SIZE);
  const fixed = new Set(json(g.look('WORLD.portals.concat(WORLD.games,[WORLD.gate]).concat(Object.values(WORLD.npcs))')).map(key));
  const pieces = Object.entries(kept.island);
  assert.ok(pieces.length > 20);
  for (const [k, id] of pieces) {
    assert.ok(!fixed.has(k), `${id} on ${k} would be under something`);
    assert.ok(g.look(`!!isleArt(${JSON.stringify(id)})`), `${id} is a piece`);
  }
  // next time there is no news
  const again = open({ save: kept });
  again.begin();
  assert.equal((await again.listen()).length, 1);
});

test('starting over gives a new island, and the story from the start', async () => {
  const g = open({ save: { ...MID_STORY, ...SINCE, island: { '3,3': 'well' } } });
  g.begin();
  g.el('tReset').onclick();
  g.el('tReset').onclick();
  g.tick(5);
  await g.listen();
  const kept = g.kept();
  assert.deepEqual(kept.done, {});
  assert.equal(kept.pal, 'lion');
  assert.equal(kept.isle, SIZE);
  assert.ok(Object.keys(kept.island).length > 20 && !kept.island['3,3']);
});

test("a tap on a game's portal walks the pal up to it and asks; Play tells the app which game", () => {
  const g = open({ save: { ...MID_STORY, ...SINCE }, done: [] });
  g.begin();
  for (const game of json(g.look('WORLD.games'))) {
    g.tap(game.r, game.c);
    const pet = g.pet(), info = GAMES.find(x => x.id === game.id);
    assert.equal(Math.abs(pet.r - game.r) + Math.abs(pet.c - game.c), 1, `beside ${game.id}`);
    if (game.r !== game.c) assert.ok(pet.r < SIZE - 1 && pet.c < SIZE - 1, `up to ${game.id} from the boards, not in front of its name`);
    assert.equal(g.el('who').textContent, info.name);
    assert.equal(g.el('say').textContent, info.line);
    assert.match(g.el('por').innerHTML, new RegExp(`#ga-${game.id}"`), 'with its picture');
    assert.deepEqual(g.choices(), [`Play ${info.name}`, 'Not yet'], 'the button says which, for when the words above it are out of sight');
    g.choose(`Play ${info.name}`);
    assert.deepEqual(g.said.filter(m => m.t === 'game').pop(), { t: 'game', id: game.id });
  }
  assert.equal(g.said.filter(m => m.t === 'game').length, GAMES.length);
  g.tap(SIZE - 1, SIZE - 1);
  g.choose('Not yet');
  assert.equal(g.said.filter(m => m.t === 'game').length, GAMES.length, 'not yet is not yet');
});

test('every stone portal can be walked to and through, and you come out of it on the stones in front of it', async () => {
  const chapters = json(open().look('CHAPTERS.map(c=>({t:c.t,ref:c.ref}))'));
  const g = open({ save: { ...MID_STORY, ...SINCE, done: everyChapter() }, done: [] });
  g.begin();
  for (const [i, p] of json(g.look('WORLD.portals')).entries()) {
    g.el('sideBtn').onclick(); // (from the other side of the island, or from the last portal)
    g.tick(50);
    g.tap(p.r, p.c);
    assert.match(g.el('who').textContent, new RegExp(`^Portal ${i + 1} `));
    assert.ok(g.el('say').textContent.startsWith(chapters[i].t), chapters[i].t);
    assert.ok(g.el('ref').textContent.startsWith('Completed'));
    assert.deepEqual(g.choices(), ['Walk through again', 'Not yet']);
    g.choose('Walk through again');
    assert.deepEqual([g.look('MODE'), g.look('CHI')], ['chapter', i]);
    await g.listen();
    g.el('tHub').onclick();
    g.tick(50);
    assert.deepEqual(g.pet(), { r: p.r || 1, c: p.c || 1 });
    assert.equal(g.look('isleSide()'), 'story');
  }
  // the ones that are not open yet say so
  const fresh = open({ save: { ...MID_STORY, ...SINCE, done: {} }, done: [] });
  fresh.begin();
  for (const [i, p] of json(fresh.look('WORLD.portals')).entries()) {
    fresh.tap(p.r, p.c);
    assert.match(fresh.el('who').textContent, new RegExp(`^Portal ${i + 1} `));
    assert.deepEqual(fresh.choices(), i ? [] : ['Step through', 'Not yet']);
  }
  // something a player has put down on those stones: as near as there is room
  const full = open({ save: { ...MID_STORY, ...SINCE, island: { '9,1': 'well' } } });
  full.begin();
  const nine = json(full.look('WORLD.portals')).findIndex(p => p.r === 9 && p.c === 0);
  full.look(`enterHub(${nine})`);
  const pet = full.pet();
  assert.ok(key(pet) !== '9,1' && Math.abs(pet.r - 9) + pet.c <= 2, key(pet));
});

test('a tap on the ground goes to the tile under the finger, near or far', () => {
  const g = open({ save: { ...MID_STORY, ...SINCE, island: {} } });
  g.begin();
  for (const z of [1, 0.36, 1.4]) {
    for (const [r, c] of [[12, 9], [16, 2], [2, 15], [17, 17], [1, 1]]) {
      g.look(`CAM.z=${z};camApply()`);
      g.touch(r, c, 8 * z, -4 * z);
      assert.deepEqual(g.pet(), { r, c }, `at zoom ${z}`);
    }
  }
  const at = g.pet();
  g.look('CAM.z=.36;camApply()');
  g.el('board').heard.click.forEach(f => f({ target: { dataset: {} }, clientX: 4, clientY: 290 }));
  g.tick(5000);
  assert.deepEqual(g.pet(), at, 'the sea is not somewhere to walk');
});

test('the button hops the pal to the other side and back, and only when nothing else is going on', () => {
  const g = open({ save: { ...MID_STORY, ...SINCE }, still: false });
  g.begin();
  g.tick(3000);
  const button = g.el('sideBtn'), press = () => (button.onclick(), g.tick(1500)), start = g.pet();
  const side = () => g.look('isleSide()');
  assert.equal(button.textContent, 'Games');
  button.onclick();
  g.tick(200);
  assert.ok(g.look('busy'), 'in the air');
  press();
  assert.equal(side(), 'games');
  assert.equal(button.textContent, 'Story');
  const games = json(g.look('WORLD.games')), here = g.pet();
  assert.ok(games.every(p => !(p.r === here.r + 1 && p.c === here.c + 1)), 'not out of sight behind a portal');
  press();
  assert.equal(side(), 'story');
  const next = json(g.look('WORLD.portals[4]')), pet = g.pet();
  assert.ok(Math.abs(pet.r - next.r) + Math.abs(pet.c - next.c) <= 4, 'beside the portal that comes next');
  // somebody is speaking
  g.look("speak([['The Magi','One moment.'],['The Magi','There.']],()=>{})");
  press();
  assert.deepEqual(g.pet(), pet);
  g.look('advanceVN();advanceVN();advanceVN();advanceVN()');
  // decorating (the button isn't there then)
  g.look('toggleDeco()');
  assert.equal(button.style.display, 'none');
  press();
  assert.deepEqual(g.pet(), pet);
  g.look('toggleDeco()');
  assert.notEqual(button.style.display, 'none');
  // walking (and a tap on the board while the island's own words are still being written isn't lost)
  assert.equal(g.el('vn').dataset.state, 'typing');
  g.el('board').heard.click.forEach(f => f({ target: { dataset: { r: String(start.r), c: String(start.c) } } }));
  g.tick(60);
  assert.ok(g.look('busy'));
  button.onclick();
  g.tick(9000);
  assert.deepEqual(g.pet(), start, 'the walk went where it was going');
  // a scene
  g.look("cutIn({title:'A scene'})");
  button.onclick();
  assert.deepEqual(g.pet(), start);
  g.el('cut').onclick();
  // the island is entered afresh in the middle of a hop: it isn't stuck, and the hop is forgotten
  button.onclick();
  g.tick(100);
  g.look('enterHub()');
  g.tick(3000);
  assert.equal(g.look('busy'), false);
  assert.deepEqual(g.pet(), start);
});

test('with the gate open, the story side is the gate', () => {
  const g = open({ save: { done: everyChapter(), mirror: {}, intro: true, ...SINCE } });
  g.begin();
  g.el('sideBtn').onclick();
  g.tick(50);
  g.el('sideBtn').onclick();
  g.tick(50);
  const p = g.pet();
  assert.ok(Math.abs(p.r - 9) + Math.abs(p.c - 9) <= 3, key(p));
  assert.match(g.el('say').textContent, /gate/);
});

test('a daily game that is done has a tick, and the first of them is marked until it is', () => {
  const g = open({ save: { ...MID_STORY, ...SINCE }, done: [] });
  g.begin();
  const portal = id => new RegExp(`<g class="ent"[^>]* id="game_${id}"[\\s\\S]*?(?=<g class="ent"|$)`).exec(g.board())[0];
  const marked = id => />!</.test(portal(id)), ticked = id => /M12\.9 -43/.test(portal(id));
  assert.ok(marked('manna') && !ticked('manna'));
  assert.ok(GAMES.filter(x => x.id !== 'manna').every(x => !marked(x.id) && !ticked(x.id)));
  g.win.__lwhGames({ done: ['manna', 'whoami'] });
  g.tick(5);
  assert.ok(ticked('manna') && ticked('whoami') && !marked('manna') && !ticked('crossword'));
  // asked about it, the island says so first
  g.tap(SIZE - 1, SIZE - 1);
  assert.deepEqual([g.el('say').textContent, g.el('ref').textContent], ['Done for today. There is a new one in the morning.', GAMES[0].line]);
  // (a game with no daily puzzle never gets one, whatever it is told)
  g.win.__lwhGames({ done: ['mustard'] });
  g.tick(5);
  assert.ok(!ticked('mustard') && marked('manna'), 'and the next morning it is new again');
  // nothing silly breaks it
  for (const odd of [undefined, null, {}, { done: 'manna' }]) g.win.__lwhGames(odd);
  // before the app has said anything there is nothing to show
  const quiet = open({ save: { ...MID_STORY, ...SINCE } });
  quiet.begin();
  assert.ok(!/M12\.9 -43/.test(quiet.board()) && !/id="game_manna"[\s\S]*?>!<[\s\S]*?id=/.test(quiet.board().split('id="game_manna"')[1].split('class="ent"')[0]));
});

test('somebody who comes for the games before the story has begun is let straight in, and welcomed when they turn to it', async () => {
  const g = open({ at: 'games', done: [] });
  assert.equal(g.el('ts').className, 'ts off');
  assert.equal(g.look('isleSide()'), 'games');
  assert.deepEqual(await g.listen(), ['Prayer Island: The games\u2019 side. Tap a wooden portal to play.']);
  assert.ok(/id="game_manna"[\s\S]*?>!</.test(g.board()), 'with something new at the first of them');
  g.tap(15, 18);
  g.choose('Play Who Am I?');
  assert.equal(g.said.filter(m => m.t === 'game').length, 1);
  g.look('persist()');
  assert.equal(g.kept().intro, false);
  // over to the story: now the Magi has something to say, all of it
  g.el('sideBtn').onclick();
  g.tick(50);
  const lines = await g.listen();
  assert.equal(lines.filter(l => l.startsWith('The Magi: ')).length, 5);
  assert.ok(g.kept().intro);
  // the same if they get to a stone portal on foot
  const walker = open({ at: 'games' });
  walker.tap(15, 0);
  assert.match((await walker.listen()).join(), /Welcome home/);
  assert.equal(walker.look('MODE'), 'hub');
});

test('asked for while the page is open: over to the games, whatever is going on, but never out of a chapter', async () => {
  const save = { ...MID_STORY, ...SINCE };
  // on the title screen
  const title = open({ save });
  title.win.__lwhGo('games');
  assert.deepEqual([title.el('ts').className, title.look('isleSide()')], ['ts off', 'games']);
  // on the island
  const g = open({ save });
  g.begin();
  await g.listen();
  g.win.__lwhGo('games');
  g.tick(50);
  assert.equal(g.look('isleSide()'), 'games');
  const there = g.pet();
  g.win.__lwhGo('games');
  g.tick(50);
  assert.deepEqual(g.pet(), there, 'there already');
  // with somebody speaking, or a scene on
  for (const busy of ["speak([['The Magi','One'],['The Magi','Two']],()=>{})", "cutIn({title:'A scene'})"]) {
    const b = open({ save });
    b.begin();
    await b.listen();
    b.look(busy);
    b.win.__lwhGo('games');
    b.tick(50);
    assert.equal(b.look('isleSide()'), 'games');
    assert.equal(b.look('busy||cutOn'), false);
    assert.equal((await b.listen()).length, 1);
  }
  // in the middle of a chapter: nothing is lost, and the app is told
  const c = open({ save });
  c.begin();
  c.look('startChapter(4)');
  c.win.__lwhGo('games');
  assert.equal(c.look('MODE'), 'chapter');
  assert.equal(c.said.filter(m => m.t === 'games').length, 1);
  c.win.__lwhGo('elsewhere');
  c.win.__lwhGo();
  assert.equal(c.said.filter(m => m.t === 'games').length, 1);
});

test('back from a game: no title screen, and the pal is beside that portal', () => {
  for (const game of json(open({ save: { ...MID_STORY, ...SINCE } }).look('ISLE_GAMES'))) {
    const g = open({ save: { ...MID_STORY, ...SINCE }, at: 'games', game: game.id, done: ['manna'] });
    assert.equal(g.el('ts').className, 'ts off');
    const pet = g.pet();
    assert.equal(Math.abs(pet.r - game.r) + Math.abs(pet.c - game.c), 1, `${game.id}: ${key(pet)}`);
    assert.equal(g.look('isleSide()'), 'games');
    assert.equal(g.el('sideBtn').textContent, 'Story');
  }
  // a game nobody knows is still the games' side; and everybody else gets the title
  assert.equal(open({ save: { ...MID_STORY, ...SINCE }, at: 'games', game: 'chess' }).look('isleSide()'), 'games');
  assert.equal(open({ save: { ...MID_STORY, ...SINCE } }).el('ts').className, 'ts');
  assert.equal(open({ save: { ...MID_STORY, ...SINCE }, at: 'sea' }).el('ts').className, 'ts');
});

test('back from a game with the page still there: other words than the ones that saw them off', () => {
  const g = open({ save: { ...MID_STORY, ...SINCE }, still: false, done: [] }), { win } = g;
  const play = (id, name) => {
    const p = json(g.look('ISLE_GAMES')).find(x => x.id === id);
    g.tap(p.r, p.c);
    g.look('finishType()');
    g.choose(`Play ${name}`);
    assert.equal(g.el('say').textContent, 'Have fun. The island will keep your place.', 'all of it, before the game is in front');
    win.__lwhPause(true);
  };
  const back = () => {
    win.__lwhPause(false);
    g.look('finishType()');
    return [g.el('who').textContent, g.el('say').textContent];
  };
  g.begin();
  g.look('finishType()');
  play('mustard', 'Mustard Seed');
  assert.deepEqual(back(), ['Prayer Island', 'Welcome back. Tap a wooden portal to play another.']);
  // with the day's puzzle done (the page hears of it as it wakes)
  play('manna', 'Manna');
  win.__lwhGames({ done: ['manna'] });
  assert.deepEqual(back(), ['Manna', 'That is today\u2019s done. There is a new one in the morning.']);
  // and a look at another tab changes nothing that is being said
  win.__lwhPause(true);
  assert.equal(back()[0], 'Manna');
  g.look("speak([['The Magi','One moment.']],()=>{})");
  win.__lwhPause(true);
  assert.deepEqual(back(), ['The Magi', 'One moment.']);
});

test("decorating: nothing can be put on a game's portal, or shut one in", () => {
  const g = open({ save: { ...MID_STORY, ...SINCE, island: {} } });
  g.begin();
  g.look("toggleDeco();DECO.sel='rock'");
  const [r, c] = gamePlaces(SIZE, GAMES.length)[3];
  g.look(`decoTap(${r},${c})`);
  assert.equal(g.look('Object.keys(SAVE.island).length'), 0);
  g.look(`decoTap(${r},${c - 1});decoTap(${r},${c + 1})`);
  assert.equal(g.look('Object.keys(SAVE.island).length'), 2);
  g.look(`decoTap(${r - 1},${c})`);
  assert.equal(g.look('Object.keys(SAVE.island).length'), 2, 'the last way in stays open');
  assert.match(g.el('say').textContent, /block a portal/);
});

test('the pals keep to the middle, and never shut a portal in', () => {
  const g = open({ save: { ...MID_STORY, ...SINCE } });
  g.begin();
  const step = /setInterval\(\(\)=>\{(if\(MODE!='hub'\|\|busy[\s\S]*?)\},1700\)\}/.exec(html)[1];
  for (let i = 0; i < 400; i++) {
    g.look(`(()=>{${step}})()`);
    g.tick(1700);
  }
  assert.ok(g.look('islandReachable()'));
  for (const n of json(g.look('Object.values(WORLD.npcs)'))) assert.ok(Math.abs(n.r - 9) < 6 && Math.abs(n.c - 9) < 6, `${n.name} is on ${key(n)}`);
});

/* ------------------------------ the story is what it was ------------------------------ */

/**
 * The page as it is made when everything of ours is left out: the story with its old, small island. (Ours are the
 * scripts that build-long-way-home.js calls for the bigger island; the others were there before.)
 */
function withoutTheGames() {
  const dir = path.join(root, 'scripts'), build = path.join(dir, 'build-long-way-home.js');
  const ours = fs.readdirSync(dir).filter(f => /^long-way-home-(games|scenery|doors|cool)\.js$/.test(f)).map(f => path.join(dir, f));
  const real = new Map(ours.map(f => [f, require(f)])), kept = { ...require.cache };
  for (const f of ours) {
    const nothing = Object.fromEntries(Object.entries(real.get(f)).map(([k, v]) => [k, typeof v === 'function' ? () => undefined : v]));
    require.cache[f] = { ...kept[f], exports: { ...nothing, bigIsland: start => start } };
  }
  delete require.cache[build];
  try {
    return require(build).html;
  } finally {
    Object.assign(require.cache, kept);
  }
}
let plain = null;
const before = () => (plain ||= withoutTheGames());

/** Everything on the page outside the island itself that shows something, and what can be said of one of them. */
const SCENE = ['title', 'subtitle', 'trackHead', 'obj', 'steps', 'ts', 'sky', 'sea', 'world', 'atmo', 'cam', 'board', 'stageWrap', 'bars', 'duel', 'duBg', 'duMe', 'duFoe', 'duHud', 'duFx', 'castcard', 'cut', 'vn', 'who', 'say', 'ref', 'por', 'card'];
const WORDS = ['title', 'subtitle', 'obj', 'steps', 'duBg', 'duMe', 'duFoe', 'duHud', 'castcard', 'cut', 'vn', 'who', 'say', 'ref', 'por', 'card'];
const shows = e => [e.className, JSON.stringify(e.style), JSON.stringify(e.attributes), JSON.stringify(e.dataset), e.disabled, e.textContent, e.innerHTML, ...e.kids.map(k => `\n(${shows(k)})`)].join(' | ');
/** What the app is told, without what a save says about the island. */
const tells = m => JSON.stringify(m.t === 'save' ? { done: JSON.parse(m.v).done, mirror: JSON.parse(m.v).mirror, finale: JSON.parse(m.v).finale } : m);

/** Two pages side by side, on which the same things are done: whatever they show, say and offer has to be the same. */
function sideBySide(save, seed) {
  const [now, then] = [html, before()].map(source => open({ source, save }));
  const last = {}, print = createHash('sha256'), heard = [now.said.length, then.said.length];
  const both = f => [now, then].map(f)[0];
  both(g => (g.el('acts').className = 'acts')); // (as it is written in the page)
  const same = (ids, where) => {
    const parts = [...ids, 'acts'].map(id => [id, shows(now.el(id)), shows(then.el(id))]);
    parts.push(['what the app is told', now.said.slice(heard[0]).map(tells).join(), then.said.slice(heard[1]).map(tells).join()]);
    for (const [id, x, y] of parts) {
      if (x !== y) {
        let k = 0;
        while (x[k] === y[k]) k++;
        assert.fail(`${where}: "${id}" is not what it was. Now: ...${x.slice(Math.max(0, k - 90), k + 130)}... Before: ...${y.slice(Math.max(0, k - 90), k + 130)}...`);
      }
      if (last[id] !== x) print.update(`${id} ${(last[id] = x)}`.replace(/-?\d+\.\d{3,}/g, v => (+v).toFixed(2)));
    }
  };
  return {
    now, then, both, same,
    dice: () => (both(g => g.dice(seed)), (heard[0] = now.said.length), (heard[1] = then.said.length)),
    print: () => print.digest('hex').slice(0, 12),
  };
}

/** The best card that can be paid for (a heal when it is needed), or Pass. */
function card(g) {
  const { hand, pips, hp } = json(g.look('({hand:DU.hand.map(c=>[c.type,c.val||0,c.cost]),pips:DU.me.pips,hp:DU.me.hp})'));
  const worth = ([type, val, cost]) => (cost > pips ? -1 : type === 'heal' || type === 'rescue' || type === 'ward' ? (hp < 20 ? 40 : 1) : type === 'pray' ? 3 : type === 'blade' || type === 'dot' ? 9 : 5 + val);
  const best = hand.reduce((b, c, i) => (worth(c) > worth(hand[b] || ['', 0, 99]) ? i : b), -1);
  return best < 0 ? hand.length : best;
}

/**
 * Plays on both pages from where they are to the card at the end: everything that is said, every choice, every duel. In
 * a chapter everybody is spoken to at every stage, the one who carries the story on last of all.
 */
async function playToTheEnd({ now, both, same }, ids, answer) {
  let stage = -1, todo = [];
  for (let n = 0; n < 5000; n++) {
    for (let i = 0; i < 8; i++) await null;
    both(g => g.tick(40));
    const st = now.look('st'), where = `${now.el('title').textContent}, stage ${st}, ${now.el('who').textContent}: ${now.el('say').textContent}`;
    same(ids, where);
    if (now.look('cutOn')) both(g => g.el('cut').onclick());
    else if (now.el('card').style.display === 'block') return n;
    else if (now.look("$('vn').dataset.state") !== 'idle') both(g => g.look('advanceVN()'));
    else if (now.look('!!DU')) {
      if (now.el('who').textContent === 'Defeat') both(g => g.el('acts').kids.at(-1).onclick());
      else if (!now.look('DU.busy')) {
        const k = card(now);
        both(g => g.el('acts').kids[k].onclick());
      }
    } else if (now.look('busy') || st === 4 || now.look("MODE!='chapter'")) continue;
    else if (now.el('acts').kids.length) both(g => g.el('acts').kids[answer].onclick());
    else {
      if (st !== stage) {
        stage = st;
        const goal = ['A', 'B', 'K', null, null, 'elder'][st], all = ['A', 'B', 'K', 'F'].filter(x => x !== goal);
        const spots = json(now.look('WORLD.spots')).map(key);
        todo = [...all.map(x => key(json(now.look(`WORLD.npcs.${x}`)))), ...(st === 3 ? spots : spots.slice(0, 1)), ...(goal ? [key(json(now.look(`WORLD.npcs.${goal}`)))] : [])];
      }
      assert.ok(todo.length, `${where}: nothing left to do`);
      const [r, c] = todo.shift().split(',');
      both(g => tapOn(g, r, c));
    }
  }
  throw new Error('it never ends');
}
const tapOn = (g, r, c) => g.el('board').heard.click.forEach(f => f({ target: { dataset: { r: String(r), c: String(c) } } }));

/**
 * What the page that is in everybody's hands showed and said (commit 258675d of 31 December 2026, before the island
 * grew), boiled down to a few letters for the title screen, every chapter and the last one. They were taken from that
 * page itself. Only a change that is meant for the story may change them: then put in what this says it is now.
 * (The title screen's three are of 1 January 2027, when Party mode came to stand beside Begin. Nothing else in it changed.)
 */
const SHIPPED = {
  'the title screen, for somebody new': '021ec3b04617',
  'the title screen, half-way': 'fce0c13e7d38',
  'the title screen, at the end': '82a932e39432',
  cana: 'da07a409a717', eden: 'f5dd55619a7d', jonah: '8c97efc48820', joseph: '4cc55fa858da', moses: '79f9bdfe7c2a', david: '15a82c1fecc1', elijah: 'f34a6908692f', job: '8dafbbe1dc34',
  waves: '4cf990d15e52', martha: '65d836a89010', prodigal: 'c2fa70c1f1a5', zacchaeus: '7a4a3a55e07f', well: '6c0525099eb9', gethsemane: '1098604ecaaa', shore: 'f07fe45e763e', thomas: '01b814e119c9',
  'the last chapter': 'e6cd279d791f',
};
const asShipped = (what, two) => assert.equal(two.print(), SHIPPED[what], `${what} is not what people have played so far (with and without the games it is the same, so the story itself was changed)`);

test('the title screen is exactly what it was', () => {
  const finished = { done: everyChapter(), mirror: { cana: 'fear', eden: 'love' }, intro: true, finale: true, evolved: true, pal: 'dove' };
  for (const [who, save] of [['for somebody new', null], ['half-way', MID_STORY], ['at the end', finished]]) {
    const two = sideBySide(save, 1), what = `the title screen, ${who}`;
    two.same(SCENE, what);
    two.both(g => g.el('tsPal').onclick());
    two.same(SCENE, `${what}, picking a pal`);
    asShipped(what, two);
  }
});

test('every chapter is exactly what it was, from its first word to its last', async () => {
  const chapters = json(open().look('CHAPTERS.map(c=>c.id)'));
  assert.equal(chapters.length, 16);
  for (const [i, id] of chapters.entries()) {
    const two = sideBySide({ ...MID_STORY, done: everyChapter() }, i + 1);
    two.both(g => g.begin());
    await two.now.listen();
    await two.then.listen();
    two.dice();
    two.both(g => g.look(`startChapter(${i})`));
    await playToTheEnd(two, SCENE, i % 2);
    asShipped(id, two);
  }
});

test('so is the last chapter (only the island it is on has grown)', async () => {
  const two = sideBySide({ ...MID_STORY, done: everyChapter(), mirror: { cana: 'fear', eden: 'love', job: 'fear' } }, 17);
  two.both(g => g.begin());
  await two.now.listen();
  await two.then.listen();
  two.dice();
  two.both(g => g.look('startFinale()'));
  await playToTheEnd(two, WORDS);
  assert.ok(two.now.look('SAVE.finale'));
  asShipped('the last chapter', two);
});

/* ------------------------------ nobody is looking ------------------------------ */

/** The game as people play it: everything moves, and the clocks run. */
const live = () => open({ save: { ...MID_STORY, ...SINCE }, still: false, clocks: true, done: [] });
const onTheIsland = () => {
  const g = live();
  g.begin();
  g.tick(4000);
  return g;
};
const tapAndGo = (g, r, c) => g.el('board').heard.click.forEach(f => f({ target: { dataset: { r: String(r), c: String(c) } } }));
/** Something the page is in the middle of, what to look at in it, and what that has to come to in the end. */
const IN_THE_MIDDLE = {
  'the title screen': () => [live(), g => g.el('ts').className, 'ts'],
  'a quiet moment on the island': () => [onTheIsland(), g => g.look('busy'), false],
  'a walk': () => {
    const g = onTheIsland();
    tapAndGo(g, 12, 15);
    g.tick(700);
    assert.ok(g.look('busy'), 'on its way');
    return [g, () => key(g.pet()), '12,15'];
  },
  'a hop to the other side': () => {
    const g = onTheIsland();
    g.el('sideBtn').onclick();
    g.tick(300);
    assert.ok(g.look('HOP'), 'in the air');
    return [g, () => g.look('isleSide()'), 'games'];
  },
  'a sentence': () => {
    const g = onTheIsland(), words = 'I have walked through all of them myself, and I was afraid in every one.';
    g.look(`speak([['The Magi',${JSON.stringify(words)}]],()=>{})`);
    g.tick(400);
    assert.ok(g.el('say').textContent && g.el('say').textContent !== words, 'half of it is written');
    return [g, () => g.el('say').textContent, words];
  },
  'a duel': async () => {
    const g = onTheIsland();
    g.look('startChapter(1)');
    await g.listen();
    g.look('startBattle()');
    await g.listen();
    g.el('acts').kids.find(b => b.textContent === 'Pass').onclick();
    g.tick(60);
    return [g, () => g.el('say').textContent, 'Pip waits, gathering mana.'.replace('Pip', g.look('palName()'))];
  },
};

for (const [what, get] of Object.entries(IN_THE_MIDDLE)) {
  test(`nobody is looking: in the middle of ${what} the page stops, does nothing at all, and goes on when somebody is`, async () => {
    for (const [asleep, awake] of [
      [g => g.win.__lwhPause(true), g => g.win.__lwhPause(false)], // the app says so
      [g => g.hide(true), g => g.hide(false)], // the phone calls it hidden
    ]) {
      const [g, look, end] = await get();
      const state = () => [g.drawn(), g.loops(), g.said.length, look(g), g.look('[CAM.x,CAM.y,CAM.z].join()')];
      asleep(g);
      const was = state();
      assert.equal(g.waiting(), 0, 'no timer and no frame is left on the phone');
      g.tick(10 * 60 * 1000);
      assert.deepEqual([...state(), g.waiting()], [...was, 0], 'nothing was drawn, counted, said or moved');
      assert.ok(g.win.document.documentElement.className.includes('lwhPaused'), 'and the style sheet holds what moves by itself');
      awake(g);
      assert.ok(!g.win.document.documentElement.className.includes('lwhPaused'));
      g.tick(6000);
      assert.equal(look(g), end);
      assert.ok(g.loops() > was[1], 'alive again');
    }
  });
}

test('it sleeps for as long as either says so, and a finger on the glass wakes it whatever was said', () => {
  const g = onTheIsland(), sleeps = () => g.win.document.documentElement.className.includes('lwhPaused') && g.waiting() === 0;
  g.win.__lwhPause(true);
  g.hide(true);
  g.win.__lwhPause(false);
  assert.ok(sleeps(), 'still hidden');
  g.win.__lwhPause(true);
  g.hide(false);
  assert.ok(sleeps(), 'the app has not said that anybody is back');
  g.win.__lwhPause(false);
  assert.ok(!sleeps());
  // the word that they are back was lost
  g.win.__lwhPause(true);
  g.hide(true);
  g.finger();
  assert.ok(!sleeps());
  g.win.__lwhPause(true);
  assert.ok(sleeps(), 'and the next word counts as ever');
});

test('what waits has the time left that it had, and keeps its beat', () => {
  const g = onTheIsland(), heard = [], { win } = g;
  const note = name => () => void heard.push(name);
  win.setTimeout(note('once'), 1000);
  win.setInterval(note('beat'), 400);
  const gone = win.setTimeout(note('gone'), 1000), gone2 = win.setInterval(note('gone'), 1000);
  g.tick(500); // (one beat, and 100 into the next)
  win.__lwhPause(true);
  win.clearTimeout(gone);
  win.clearInterval(gone2);
  win.requestAnimationFrame(note('frame'));
  win.setTimeout(note('asked for while asleep'), 50);
  g.tick(5000);
  assert.deepEqual(heard, ['beat']);
  win.__lwhPause(false);
  g.tick(299);
  assert.deepEqual(heard, ['beat', 'frame', 'asked for while asleep']);
  g.tick(202);
  assert.deepEqual(heard.slice(3), ['beat', 'once']);
  g.tick(800);
  assert.deepEqual(heard.slice(5), ['beat', 'beat']);
});

test("the finale has the big island and the story's portals, and none of the games'", () => {
  const g = open({ save: { done: everyChapter(), mirror: {}, intro: true, ...SINCE } });
  g.begin();
  g.look('startFinale()');
  assert.deepEqual(json(g.look('[N,WORLD.portals.length,WORLD.games===undefined,WORLD.boss.r,WORLD.boss.c,pet.r,pet.c]')), [SIZE, 16, true, 9, 9, 12, 9]);
  assert.ok(!/gp-|game_/.test(g.board()));
  // no more twinkles in the dark than the small board had
  assert.ok((g.board().match(/class="tw"/g) || []).length <= 80);
});

test('the big island is no more work to draw than the small one was', () => {
  const g = open({ save: null, done: [] });
  g.begin();
  const inside = id => new RegExp(`<g id="${id}">([\\s\\S]*?)</g>(?=\\n|<radial|$)`).exec(html)[1];
  const shapes = s => (s.match(/<[a-z]/gi) || []).length + [...s.matchAll(/<use [^>]*href="#(g[ap]-[a-z]+)"/g)].reduce((n, m) => n + shapes(inside(m[1])), 0);
  // (the 13 by 13 island had 1,847 shapes on it for a new player)
  assert.ok(shapes(g.board()) < 1847, `${shapes(g.board())} shapes`);
});

test('the pictures in the page are the ones the app draws, and nothing in them can meet anything else', () => {
  const art = JSON.parse(fs.readFileSync(path.join(root, 'src/games/art.json'), 'utf8'));
  for (const g of GAMES) {
    assert.ok(html.includes(`<g id="ga-${g.id}">`) && html.includes(`<g id="gp-${g.id}">`), g.id);
    if (art[g.id] && !/ id="/.test(art[g.id])) assert.ok(html.includes(`<g id="ga-${g.id}">${art[g.id]}</g>`), `${g.id} has the picture from art.json`);
  }
  const ids = [...html.slice(html.indexOf('id="board"'), html.indexOf('<g id="sky">')).matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length);
});

/* ------------------------------ the Story tab ------------------------------ */

/** The Story tab on a phone, with a page that only writes down what it is told. Time and focus are in the test's hands. */
function tab({ storage = {}, os = 'ios' } = {}) {
  const problems = [], pages = [], told = [], went = [], waiting = new Map();
  const rt = createRuntime(m => problems.push(m));
  const R = rt.api;
  const env = { focused: true, now: Date.parse('2027-01-05T09:00:00'), day: '2027-01-05', pressure: 0, params: {}, barGone: false };
  const box = name => Object.defineProperty(p => R.createElement(R.Fragment, null, p.children), 'name', { value: name });
  const appState = new Set(), onBack = new Set();
  let open = null; // the page that is open (so that the same page closed and opened again counts as two)
  const WebView = p => {
    if (open !== p.source.html) pages.push((open = p.source.html));
    WebView.now = p;
    WebView.drawn = true;
    if (p.ref) p.ref.current = { injectJavaScript: js => void told.push(js) };
    return null;
  };
  const any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : any), apply: () => any });
  const mocks = {
    react: R,
    'react-native': { AppState: { currentState: 'active', addEventListener: (_k, f) => (appState.add(f), { remove: () => appState.delete(f) }) }, BackHandler: { addEventListener: (_k, f) => (onBack.add(f), { remove: () => onBack.delete(f) }) }, Platform: { OS: os }, Pressable: box('Pressable'), StatusBar: () => null, StyleSheet: { create: s => s }, Text: box('Text'), View: box('View'), TurboModuleRegistry: { get: () => ({}) } },
    'react-native-webview': { WebView },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 47, bottom: 34, left: 0, right: 0 }) },
    'expo-router': { useFocusEffect: cb => R.useEffect(() => (env.focused ? cb() : undefined), [cb, env.focused]), useLocalSearchParams: () => env.params },
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async k => storage[k] ?? null, setItem: async (k, v) => void (storage[k] = v), removeItem: async k => void delete storage[k] } },
    '@/components/saint/authHaptics': { authHaptic() {}, gameHaptic() {} },
    '@/components/saint/theme': { FONTS: {}, mixColors: a => a, relativeLuminance: () => 0.3, useTheme: () => ({ theme: THEME }) },
    '@/experiments/flags': { useFlag: () => false },
    '@/experiments/safety': { ExperimentBoundary: box('ExperimentBoundary') },
    '@/experiments/world/door': { setStoryOpen() {}, useStoryOpen: () => false },
    '@/experiments/world/IslandWorld': { IslandBar: () => null, IslandWorld: () => null },
    '@/games/day': { localDay: () => env.day },
    '@/lib/auth': { useAuth: () => ({ session: { user: { id: 'me' } } }) },
    '@/lib/memoryPressure': { useMemoryPressure: () => env.pressure },
    '@/lib/nav': { router: { push: to => void went.push(to), setParams: p => void (env.params = { ...env.params, ...p }) } },
    '@/lib/pet': { loadPetId: async () => 'lamb' },
    '@/lib/releases': { RELEASE_SCHEDULE: {}, useReleases: () => ({ isDev: false, isAvailable: () => true }) },
    '@/lib/store': { PLUS_PRODUCT: 'plus', itemProductId: id => `item.${id}`, useOwned: () => ({ owned: NOTHING }) },
    '@/lib/sounds': { setMusicBlocked() {} },
    '@/lib/storyFull': { setStoryFull: on => void (env.barGone = on) },
    '@/lib/longWayHomeHtml': { LONG_WAY_HOME_HTML: '[["__LWH_BOOT__"]]', LONG_WAY_HOME_BOOT_MARK: '"__LWH_BOOT__"', LONG_WAY_HOME_PALS: ['lamb'] },
    '@/games/list': load('src/games/list.ts'),
  };
  const run = (name, need) => {
    const js = ts.transpileModule(fs.readFileSync(path.join(root, name), 'utf8'), { fileName: name, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
    const mod = { exports: {} };
    const clock = class extends Date { static now() { return env.now; } };
    const later = (f, ms) => (waiting.set(f, env.now + ms), f);
    new Function('module', 'exports', 'require', 'setTimeout', 'clearTimeout', 'Date', '__DEV__', js)(mod, mod.exports, need, later, f => void waiting.delete(f), clock, false);
    return mod.exports;
  };
  // (what was finished today is kept by the real thing, so that a game calling markPlayed is what the tab hears)
  const saved = run('src/games/saved.ts', name => mocks[name] || { './day': mocks['@/games/day'], '@/experiments/saved': load('src/experiments/saved.ts') }[name] || any);
  const Tab = run('src/app/(tabs)/story.tsx', name => mocks[name] || (name === '@/games/saved' ? saved : assert.fail(`the tab imports ${name}`))).default;
  const settle = async () => {
    for (let i = 0; i < 6; i++) {
      WebView.drawn = false;
      rt.settle(R.createElement(Tab));
      if (!WebView.drawn) open = null;
      await new Promise(r => setImmediate(r));
    }
  };
  return {
    saved, went, told, pages, problems, settle, env,
    say: async m => (WebView.now.onMessage({ nativeEvent: { data: JSON.stringify(m) } }), settle()),
    focus: async on => ((env.focused = on), settle()),
    /** The app goes away or comes back ('active', 'inactive', 'background'). */
    app: async state => (appState.forEach(f => f(state)), settle()),
    loaded: async () => (WebView.now.onLoadEnd(), settle()),
    /** Android's Back. True when this tab did something with it. */
    back: async () => {
      const mine = [...onBack].some(f => f());
      await settle();
      return mine;
    },
    /** What the page was last told about whether anybody is looking, and how it was last told to fill the screen. */
    asleep: () => told.filter(x => x.includes('__lwhPause(')).pop().includes('(true)'),
    filled: () => told.filter(x => x.includes('__lwhFull(')).pop().includes('(true,'),
    squeeze: async () => (env.pressure++, settle()),
    thrownAway: async () => (WebView.now.onContentProcessDidTerminate(), settle()),
    wait: async ms => {
      env.now += ms;
      for (const [f, at] of [...waiting]) if (at <= env.now) { waiting.delete(f); f(); }
      await settle();
    },
    boot: () => JSON.parse(/\[\[(.*)\]\]/.exec(pages[pages.length - 1])[1]),
    /** What router.navigate({ pathname: '/story', params: { side: 'games' } }) does, from another tab. */
    send: async () => ((env.params = { side: 'games' }), (env.focused = true), settle()),
    shown: () => told.filter(x => x.includes('__lwhGo(')).length,
    ticks: () => JSON.parse(/__lwhGames\((.*)\);true/.exec(told.filter(t => t.includes('__lwhGames')).pop())[1]).done,
    close: () => rt.unmount(),
  };
}
const THEME = { isDark: false, bg: '#F5EFE6', cardDark: '#3A4860', accent: '#C8643C', pillInk: '#1F2A44' };
const NOTHING = new Set();
const MINUTE = 60 * 1000;

test('the tab opens the game whose portal was stepped through, and nothing else', async () => {
  const t = tab();
  await t.settle();
  await t.say({ t: 'ready', ok: true });
  for (const g of GAMES) await t.say({ t: 'game', id: g.id });
  assert.deepEqual(t.went, GAMES.map(g => g.route));
  for (const id of ['chess', '', null, 7, undefined, '__proto__', '/settings']) await t.say({ t: 'game', id });
  await t.focus(false);
  await t.say({ t: 'game', id: 'manna' });
  assert.equal(t.went.length, GAMES.length, 'not an unknown one, and not from a tab nobody is looking at');
  assert.deepEqual(t.problems, []);
  t.close();
});

test('party mode goes straight to the rooms, and only from a tab somebody is looking at', async () => {
  const t = tab();
  await t.settle();
  await t.say({ t: 'party' });
  assert.deepEqual(t.went, ['/games/party']);
  await t.focus(false);
  await t.say({ t: 'party' });
  assert.equal(t.went.length, 1);
  assert.deepEqual(t.problems, []);
  t.close();
  // and by ear, where the page is only pictures
  assert.match(fs.readFileSync(path.join(root, 'src/app/(tabs)/story.tsx'), 'utf8'), /onPress=\{\(\) => router\.push\('\/games\/party'\)\}\s*accessibilityRole="button"\s*accessibilityLabel="Party mode"/);
});

test('the page is kept for ten minutes for somebody who is off at a game, and for three otherwise', async () => {
  const t = tab();
  await t.settle();
  assert.equal(t.pages.length, 1);
  assert.equal(t.boot().at, undefined, 'the first time: the title screen');
  // off to another tab
  await t.focus(false);
  await t.wait(2.9 * MINUTE);
  await t.focus(true);
  assert.equal(t.pages.length, 1, 'still there');
  await t.focus(false);
  await t.wait(3.1 * MINUTE);
  await t.focus(true);
  assert.equal(t.pages.length, 2, 'opened afresh');
  assert.equal(t.boot().at, undefined, 'on its title screen');
  // off to a game
  await t.say({ t: 'game', id: 'pairs' });
  await t.focus(false);
  await t.wait(9.9 * MINUTE);
  await t.focus(true);
  assert.equal(t.pages.length, 2, 'the very same page');
  await t.say({ t: 'game', id: 'pairs' });
  await t.focus(false);
  await t.wait(10.1 * MINUTE);
  await t.focus(true);
  assert.equal(t.pages.length, 3);
  assert.deepEqual([t.boot().at, t.boot().game], ['games', 'pairs'], 'beside the portal they left by');
  // and after that, off to another tab again
  await t.wait(MINUTE);
  await t.focus(false);
  await t.wait(4 * MINUTE);
  await t.focus(true);
  assert.equal(t.boot().at, undefined);
  t.close();
});

test('the page is told when nobody is looking, and is left in peace until somebody is', async () => {
  const t = tab();
  await t.settle();
  await t.say({ t: 'ready', ok: true });
  await t.loaded();
  assert.equal(t.asleep(), false);
  const games = GAMES.filter(g => g.daily).map(g => g.id);
  for (const [what, leave, back] of [
    ['another tab, or a screen over this one', () => t.focus(false), () => t.focus(true)],
    ['the app put away', async () => (await t.app('inactive'), t.app('background')), () => t.app('active')],
    ['only a pull at the top of the screen', () => t.app('inactive'), () => t.app('active')],
  ]) {
    await leave();
    assert.equal(t.asleep(), true, what);
    const told = t.told.length, game = games.pop();
    t.saved.markPlayed(game, t.env.day);
    await t.settle();
    await t.wait(MINUTE);
    assert.equal(t.told.length, told, `${what}: not a word, though there is news`);
    await back();
    assert.equal(t.asleep(), false);
    assert.ok(t.ticks().includes(game), 'now it hears');
    const last = name => t.told.findLastIndex(x => x.includes(name));
    assert.ok(last('__lwhGames(') < last('__lwhPause('), 'before it is woken, so that the first thing it draws is right');
  }
  // the app comes back, but with another tab in front
  await t.focus(false);
  await t.app('background');
  await t.app('active');
  assert.equal(t.asleep(), true);
  await t.focus(true);
  assert.equal(t.asleep(), false);
  // somebody comes back to the tab from a link while the app is still on its way to the front
  await t.app('inactive');
  await t.focus(false);
  await t.focus(true);
  assert.equal(t.asleep(), true);
  await t.app('active');
  assert.equal(t.asleep(), false);
  assert.deepEqual(t.problems, []);
  t.close();
});

test('a page that is there only after they have left starts out asleep', async () => {
  const t = tab();
  await t.settle();
  await t.focus(false);
  t.told.length = 0; // (whatever it was told while it was loading, it did not hear)
  await t.say({ t: 'ready', ok: true });
  await t.loaded();
  assert.equal(t.asleep(), true);
  assert.equal(t.told.filter(x => !x.includes('__lwhPause')).length, 0);
  await t.focus(true);
  assert.equal(t.asleep(), false);
  t.close();
});

test('full screen is still there when they come back from a game, and nowhere else in the app', async () => {
  const t = tab({ os: 'android' });
  await t.settle();
  await t.say({ t: 'ready', ok: true });
  await t.say({ t: 'full', on: true });
  assert.deepEqual([t.env.barGone, t.filled()], [true, true]);
  // through a game's portal: the game has the tab bar and the Back button to itself
  await t.say({ t: 'game', id: 'manna' });
  await t.focus(false);
  assert.equal(t.env.barGone, false);
  assert.equal(await t.back(), false);
  await t.focus(true);
  assert.deepEqual([t.env.barGone, t.filled()], [true, true]);
  // Back leaves it
  assert.equal(await t.back(), true);
  assert.deepEqual([t.env.barGone, t.filled(), await t.back()], [false, false, false]);
  // off to another tab: it is over
  await t.say({ t: 'full', on: true });
  await t.focus(false);
  assert.equal(t.env.barGone, false);
  await t.focus(true);
  assert.deepEqual([t.env.barGone, t.filled()], [false, false]);
  assert.deepEqual(t.problems, []);
  t.close();
});

test("sent to the games' side from somewhere else in the app", async () => {
  // never opened before: the page starts there
  const t = tab();
  t.env.focused = false;
  await t.settle();
  assert.equal(t.pages.length, 0);
  await t.send();
  assert.equal(t.pages.length, 1);
  assert.deepEqual([t.boot().at, t.boot().game], ['games', undefined]);
  assert.equal(t.env.params.side, undefined, 'the asking is taken away');
  await t.say({ t: 'ready', ok: true });
  assert.equal(t.shown(), 0, 'and not done twice');
  // open already: it is told to go there, once
  await t.focus(false);
  await t.send();
  await t.say({ t: 'save', v: '{}' });
  assert.deepEqual([t.pages.length, t.shown()], [1, 1]);
  // in the middle of a chapter the page says so, and the list of games comes up instead
  await t.say({ t: 'games' });
  assert.deepEqual(t.went, ['/games']);
  // the next ordinary visit is an ordinary one
  await t.focus(false);
  await t.wait(4 * MINUTE);
  await t.focus(true);
  assert.deepEqual([t.pages.length, t.boot().at], [2, undefined]);
  // asked for while a page is still on its way: as soon as it is there
  await t.focus(false);
  await t.send();
  assert.equal(t.shown(), 1);
  await t.say({ t: 'ready', ok: true });
  assert.equal(t.shown(), 2);
  assert.deepEqual(t.problems, []);
  t.close();
});

test('a page the phone had to take away comes back where they were', async () => {
  const t = tab();
  await t.settle();
  // short of memory while they play
  await t.say({ t: 'game', id: 'emoji' });
  await t.focus(false);
  await t.squeeze();
  await t.wait(MINUTE);
  await t.focus(true);
  assert.deepEqual([t.pages.length, t.boot().game], [2, 'emoji']);
  // the page's own process was ended, and that is only heard once they are back
  await t.say({ t: 'game', id: 'ark' });
  await t.focus(false);
  await t.wait(MINUTE);
  await t.focus(true);
  await t.wait(1000);
  await t.thrownAway();
  assert.deepEqual([t.pages.length, t.boot().game], [3, 'ark']);
  // ended much later, in the middle of something else: the title screen, as ever
  await t.wait(5 * MINUTE);
  await t.thrownAway();
  assert.equal(t.pages.length, 4);
  assert.equal(t.boot().at, undefined);
  // a portal that led nowhere (the app was busy opening something) doesn't count when they change tab later on
  await t.say({ t: 'game', id: 'ark' });
  await t.wait(MINUTE);
  await t.focus(false);
  await t.squeeze();
  await t.focus(true);
  assert.equal(t.boot().at, undefined);
  t.close();
});

test('the tab tells the page which daily games are done, whenever that changes', async () => {
  const t = tab({ storage: { 'saint.games.played': JSON.stringify({ crossword: '2027-01-05', manna: '2027-01-04', mustard: '2027-01-05' }) } });
  await t.settle();
  await t.say({ t: 'ready', ok: true });
  assert.deepEqual(t.ticks(), ['crossword'], "today's only, and only the daily ones");
  t.saved.markPlayed('manna', '2027-01-05');
  await t.settle();
  assert.deepEqual(t.ticks(), ['manna', 'crossword']);
  // a page opened from now on knows from the start
  await t.focus(false);
  await t.wait(4 * MINUTE);
  await t.focus(true);
  assert.deepEqual(t.boot().done, ['manna', 'crossword']);
  // tomorrow they are all new
  await t.focus(false);
  t.env.day = '2027-01-06';
  await t.focus(true);
  assert.deepEqual(t.ticks(), []);
  assert.deepEqual(t.problems, []);
  t.close();
});
