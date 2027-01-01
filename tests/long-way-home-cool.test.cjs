// The story page and the phone's battery (scripts/long-way-home-cool.js): one beat for everything that moves for ever, that
// slows down by itself and stops; nothing moved that can't be seen or hasn't changed; and the board in layers, so that a
// change in one isn't a change in all. Counted here with animations and a page that only write down what is done to them.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const vm = require('node:vm');

const { beatClock, runtime, css, coolPage, MOODS, STILL_AFTER, RAIN, STROLLS } = require('../scripts/long-way-home-cool.js');

/* ------------------------------ a phone with a clock that is moved by hand ------------------------------ */
function phone() {
  let now = 0, n = 0;
  const waiting = [], heard = {}, eyes = [];
  const later = (f, ms) => (waiting.push({ f, at: now + (ms || 0), id: ++n }), n);
  const hear = (kind, f) => void (heard[kind] = (heard[kind] || []).concat(f));
  const win = {
    performance: { now: () => now }, setTimeout: later, clearTimeout: id => void waiting.splice(0, waiting.length, ...waiting.filter(w => w.id !== id)), requestAnimationFrame: f => later(() => f(now), 16), addEventListener: hear, innerWidth: 390, innerHeight: 800,
    MutationObserver: class { constructor(f) { this.f = f; } observe(el, what) { eyes.push({ el, what, f: this.f }); } },
  };
  win.window = win;
  return {
    win, waiting, heard, eyes,
    /** Lets time pass. Returns how many timers and frames went off. */
    pass(ms) {
      let ran = 0;
      for (const stop = now + ms; ; ran++) {
        waiting.sort((a, b) => a.at - b.at || a.id - b.id);
        if (!waiting.length || waiting[0].at > stop) { now = stop; return ran; }
        const next = waiting.shift();
        now = Math.max(now, next.at);
        next.f();
      }
    },
  };
}

/* ------------------------------ the beat ------------------------------ */
const KEYS = {
  tw: { ms: 3000, easing: 'steps(3)', frames: [{ opacity: '.25' }, { opacity: '1' }, { opacity: '.25' }] },
  glow: { ms: 2600, easing: 'steps(12)', frames: [{ opacity: '.4' }, { opacity: '.85' }, { opacity: '.4' }] },
  'pa-bob': { ms: 3200, easing: 'ease-in-out', frames: [{ transform: 'a' }, { transform: 'b' }, { transform: 'a' }] },
  'pa-blink': { ms: 4200, easing: 'ease', frames: [{ transform: 'open' }, { transform: 'open', at: 0.91 }, { transform: 'shut', at: 0.94 }, { transform: 'open' }] },
  fall: { ms: 1600, easing: 'linear', frames: [{ transform: 'a' }, { transform: 'b' }] },
  tapfx: { ms: 550, easing: 'ease-out', once: true, frames: [{ opacity: '1' }, { opacity: '0' }] },
};

/** A page with these things moving in it: [class, { at: [left, top] on the screen, in: 'board' | 'ts' | 'duel' | 'sheet' | 'lay' }] */
function page(things) {
  const p = phone(), names = { ts: new Set(['ts', 'off']), duel: new Set(['duel']), html: new Set() };
  const list = k => ({ contains: c => names[k].has(c) });
  const homes = { ts: ['ts', 'stage'], duel: ['duel', 'stage'], board: ['stage'], lay: ['stage'], sheet: ['sheet'], words: [] };
  const at = id => ({ id, classList: names[id] && list(id), contains: el => (homes[el.in] || []).includes(id), getBoundingClientRect: () => ({ left: 15, top: 80, right: 375, bottom: 380 }) });
  const byId = { stageWrap: at('stage'), ts: at('ts'), duel: at('duel'), lwhSheet: at('sheet') };
  const moves = {};
  let asked = 0;
  const all = things.map(([cls, o = {}], i) => {
    const k = KEYS[cls], el = {
      in: o.in || 'board', getAttribute: () => cls, closest: q => ((q === '.lwhlay' && el.in === 'lay') || (q === '#duRing' && o.ring) ? el : null),
      getBoundingClientRect: () => ({ left: (o.at || [200, 200])[0], top: (o.at || [200, 200])[1], right: (o.at || [200, 200])[0] + 20, bottom: (o.at || [200, 200])[1] + 20 }),
    };
    let t = 0;
    const a = {
      animationName: cls, playState: 'running', writes: [], paused: 0,
      get currentTime() { return t; },
      set currentTime(v) { t = v; a.writes.push(v); moves[p.win.performance.now()] = (moves[p.win.performance.now()] || 0) + 1; },
      pause() { a.playState = 'paused'; a.paused++; }, play() { a.playState = 'running'; },
      effect: {
        target: el, getComputedTiming: () => ({ iterations: k.once ? 1 : Infinity, duration: k.ms, delay: o.delay || 0, direction: 'normal' }),
        getKeyframes: () => k.frames.map(({ at: x, ...f }, j) => ({ ...f, computedOffset: x ?? j / (k.frames.length - 1), easing: k.easing, composite: 'auto', offset: null })),
      },
    };
    return Object.assign(a, { o, i });
  });
  const html = { classList: list('html') };
  Object.assign(p.win, { document: { getElementById: id => byId[id] || null, getAnimations: () => (asked++, all.slice()), documentElement: html, body: {}, addEventListener: p.win.addEventListener } });
  vm.runInContext(`(${beatClock})(${JSON.stringify(MOODS)},${STILL_AFTER},${RAIN})`, vm.createContext(p.win));
  const changed = id => p.eyes.forEach(e => e.f([{ target: { id } }]));
  return Object.assign(p, {
    all, names, changed, asked: () => asked,
    touch: () => p.heard.pointerdown.forEach(f => f({})),
    /** What happens in this long: how often anything moved at all (each of these is a picture the phone has to paint), and how many things were moved. */
    count(ms) {
      for (const k in moves) delete moves[k];
      const timers = p.pass(ms);
      return { paints: Object.keys(moves).length, moves: Object.values(moves).reduce((a, b) => a + b, 0), timers };
    },
  });
}

test('everything that moves for ever keeps one beat, which slows down when nobody touches the page, and stops', () => {
  const g = page([['pa-bob'], ['pa-bob'], ['glow'], ['tw']]);
  const near = (n, want) => assert.ok(Math.abs(n - want) <= 1, `${n} a second, and not ${want}`);
  g.pass(1000);
  near(g.count(2000).paints / 2, 15);
  assert.ok(g.all.every(a => a.paused === 1), 'each of them is held once, and never let go');
  g.pass(7000);
  near(g.count(5000).paints / 5, 8.5);
  g.pass(40000);
  near(g.count(5000).paints / 5, 4.3);
  g.pass(STILL_AFTER);
  assert.deepEqual([g.count(600000), g.waiting.length], [{ paints: 0, moves: 0, timers: 0 }, 0], 'the phone is lying there: nothing at all');
  g.touch();
  near(g.count(2000).paints / 2, 15);
});

test('a page that is in the middle of something keeps its full pace, touched or not', () => {
  const g = page([['pa-bob']]);
  g.win.__lwhBusy = () => true;
  g.pass(20000);
  assert.ok(g.count(1000).paints >= 14);
});

test('only what looks different is touched', () => {
  const g = page([['tw', { in: 'board' }], ['pa-blink'], ['glow'], ['pa-bob']]);
  g.win.__lwhBusy = () => true; // (at full pace)
  g.pass(1000);
  const [tw, blink, glow, bob] = g.all;
  for (const a of g.all) a.writes.length = 0;
  g.pass(12600);
  assert.ok(tw.writes.length <= 27, `a twinkle has two pictures a second, and was moved ${tw.writes.length} times in 12.6 s`);
  assert.ok(blink.writes.length <= 24, `an eye that is open is left alone: ${blink.writes.length}`);
  assert.ok(blink.writes.length >= 9, 'and it does blink');
  assert.ok(glow.writes.length <= 120, `a glow has 24 pictures in 2.6 s: ${glow.writes.length}`);
  assert.ok(bob.writes.length > 180, 'what is never the same is moved on every beat');
  // and each has come to where it would be by itself
  for (const a of g.all) assert.ok(13600 - a.writes.at(-1) < 4200);
});

test('what nobody can see is not moved: off the screen, behind the title, behind a duel, under the options', () => {
  const g = page([['pa-bob', { in: 'board' }], ['pa-bob', { in: 'board', at: [900, 200] }], ['pa-bob', { in: 'board', at: [200, 600] }], ['glow', { in: 'ts' }], ['glow', { in: 'duel' }], ['pa-bob', { in: 'sheet' }]]);
  const who = () => { g.win.__lwhBusy = () => true; g.changed('x'); g.pass(300); g.all.forEach(a => { a.writes.length = 0; }); g.pass(2000); return g.all.map(a => (a.writes.length ? 1 : 0)).join(''); };
  assert.equal(who()[0], '1', 'the one in front of you');
  assert.equal(who().slice(1, 3), '00', 'the ones beside and below the board');
  g.names.ts.delete('off');
  assert.equal(who().slice(0, 5), '00010', 'the title screen is up');
  g.names.ts.add('off');
  g.names.duel.add('on');
  assert.equal(who().slice(0, 5), '00001', 'a duel is on');
  g.names.html.add('lwhOpts');
  assert.equal(who(), '000001', 'the options are open: only the pals in them');
});

test('the view moves on: who comes into it moves, who leaves it stops', () => {
  const g = page([['pa-bob', { at: [900, 200] }]]), a = g.all[0];
  g.pass(1000);
  assert.equal(a.writes.length, 0);
  assert.equal(g.waiting.length, 0, 'nobody in sight: no timer either');
  a.o.at = [200, 200];
  g.win.__lwhMoved();
  g.pass(1000);
  assert.ok(a.writes.length > 10);
});

test('nothing moves for ever (as with motion turned down): no timer is left, and what moves once is let be', () => {
  const g = page([['tapfx']]);
  g.pass(500);
  assert.equal(g.waiting.length, 0);
  assert.equal(g.count(60000).timers, 0);
  assert.deepEqual([g.all[0].paused, g.all[0].writes.length], [0, 0]);
});

test('the list of what moves is not asked for on every beat, and not for words being written', () => {
  const g = page([['pa-bob']]);
  g.win.__lwhBusy = () => true;
  g.pass(1000);
  const was = g.asked();
  for (let i = 0; i < 100; i++) { g.changed('say'); g.pass(18); }
  assert.ok(g.asked() - was <= 2, `${g.asked() - was} times`);
  g.changed('world');
  g.pass(70);
  assert.ok(g.asked() - was >= 1, 'something was drawn');
});

test('the sky, the sea and the air go along on every few beats, and rain has a beat of its own', () => {
  const g = page([['tw', { in: 'lay' }], ['pa-bob', { in: 'lay' }]]);
  g.pass(1000);
  g.win.__lwhBusy = () => true;
  assert.ok(g.count(4000).paints <= 11, 'two and a half times a second');
  const wet = page([['fall', { in: 'lay' }], ['fall', { in: 'lay' }]]);
  wet.pass(1000);
  // (the ring of a duel is a layer of its own, but it turns evenly)
  const ring = page([['glow', { in: 'lay', ring: true }]]);
  ring.win.__lwhBusy = () => true;
  ring.pass(1000);
  assert.ok(ring.count(4000).paints >= 30);
  const { paints, moves } = wet.count(1000);
  assert.ok(paints >= 28 && paints <= 31, `${paints}`);
  assert.equal(moves, paints * 2, 'all the drops together');
});

test('something goes wrong: everything is handed back to the browser', () => {
  const g = page([['pa-bob'], ['glow']]);
  g.pass(1000);
  Object.defineProperty(g.all[0], 'currentTime', { get: () => 0, set() { throw new Error('no'); } });
  g.pass(1000);
  assert.deepEqual(g.all.map(a => a.playState), ['running', 'running']);
  assert.equal(g.waiting.length, 0);
});

/* ------------------------------ the layers ------------------------------ */
/** An element that knows its children, its attributes and no more. */
class El {
  constructor(tag, id) { Object.assign(this, { tag, at: {}, kids: [], parentNode: null, style: {}, dataset: {}, written: 0 }); if (id) this.id = id; }
  get id() { return this.at.id || ''; }
  set id(v) { this.at.id = v; }
  get firstElementChild() { return this.kids[0] || null; }
  get firstChild() { return this.kids[0] || null; }
  get children() { return this.kids; }
  get nextSibling() { const k = this.parentNode ? this.parentNode.kids : []; return k[k.indexOf(this) + 1] || null; }
  getAttribute(k) { return this.at[k] ?? null; }
  setAttribute(k, v) { this.at[k] = String(v); }
  removeAttribute(k) { delete this.at[k]; }
  remove() { if (this.parentNode) this.parentNode.kids.splice(this.parentNode.kids.indexOf(this), 1); this.parentNode = null; }
  appendChild(e) { return this.insertBefore(e, null); }
  insertBefore(e, next) { e.remove(); this.kids.splice(next ? this.kids.indexOf(next) : this.kids.length, 0, e); e.parentNode = this; return e; }
  /** Good enough for this: every element that is written, in its place, with its attributes. */
  set innerHTML(text) {
    this.kids.forEach(k => { k.parentNode = null; });
    this.kids = []; this.text = text; this.written++;
    let in_ = this;
    for (const [, shut, tag, text_, alone] of text.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
      if (shut) { in_ = in_.parentNode; continue; }
      const e = in_.appendChild(new El(tag));
      for (const [, k, v] of text_.matchAll(/([\w-]+)="([^"]*)"/g)) { e.at[k] = v; if (k.startsWith('data-')) e.dataset[k.slice(5)] = v; }
      if (!alone) in_ = e;
    }
  }
  get innerHTML() { return this.text || ''; }
  find(f) { for (const k of this.kids) { const hit = f(k) ? k : k.find(f); if (hit) return hit; } return null; }
  querySelector(q) { return this.find(e => (q === '[class]' ? e.at.class : e.at.class === q.slice(1))); }
  get clientWidth() { return 360; }
  getBBox() { return { x: -280, y: -80, width: 920, height: 480 }; }
}

/** The part of the game that the layers are built on: a stage with a duel and a board in it. */
function stage({ svg = true } = {}) {
  const p = phone(), root = new El('div', 'stageWrap'), add = (to, tag, id, at = {}) => { const e = to.appendChild(new El(tag, id)); Object.assign(e.at, at); return e; };
  add(root, 'div', 'ts');
  const duel = add(root, 'div', 'duel'), duSvg = add(duel, 'svg', 'duSvg', { viewBox: '0 0 360 300' });
  for (const id of ['duBg', 'duFoe', 'duMe', 'duFx', 'duHud']) add(duSvg, 'g', id);
  const board = add(root, 'svg', 'board', { viewBox: '0 0 360 300' });
  add(board, 'g', 'sky'); const cam = add(board, 'g', 'cam'); add(cam, 'g', 'sea'); add(cam, 'g', 'world'); add(board, 'g', 'atmo');
  const moved = [];
  Object.assign(p.win, {
    $: id => (root.id === id ? root : root.find(e => e.id === id)), document: { createElementNS: (_ns, tag) => new El(tag) }, ...(svg && { SVGSVGElement: class {} }),
    N: 19, LAND: { k: 'meadow', s: '<path d="the land"/>' }, CAM: { x: 180, y: 150, z: 1 }, busy: false, cutOn: false, DU: null, RM: false, SND: { on: true, ac: null, master: null }, NBUF: null, tweens: moved,
  });
  vm.runInContext(`function isleShow(ground,rest){$('world').innerHTML=ground+rest}
function duBg(){$('duBg').innerHTML='<rect height="300"/><circle class="tw"/><ellipse id="arena"/><g class="ring"/><circle id="dot"/>'}
function tween(el,from,to){tweens.push([from,to])}
${runtime}
window.page={isleShow:(a,b)=>isleShow(a,b),duBg:()=>duBg(),coolStroll,coolRest,coolHush}`, vm.createContext(p.win));
  const $ = p.win.$;
  /** What the browser does at the end of a turn: whoever watches something is told that it changed. */
  const told = () => p.eyes.forEach(e => e.f([]));
  return { ...p, $, told, moved, page: p.win.page, order: () => root.kids.map(e => e.id), layerOf: id => { let e = $(id); while (e.tag !== 'svg') e = e.parentNode; return e.id; } };
}

test('the board is four drawings, and a duel three, and the game finds every part where it looks for it', () => {
  const g = stage();
  assert.deepEqual(g.order(), ['ts', 'duel', 'lwhFar', 'lwhLand', 'lwhNear', 'board']);
  assert.deepEqual(['sky', 'sea', 'world', 'atmo'].map(g.layerOf), ['lwhFar', 'lwhFar', 'board', 'lwhNear']);
  assert.deepEqual(g.$('duel').kids.map(e => e.id), ['duBack', 'duRing', 'duSvg']);
  g.page.duBg();
  assert.deepEqual([g.$('duBack').find(e => e.id === 'arena') !== null, g.$('duRing').kids.map(e => e.at.class || e.id)], [true, ['ring', 'dot']], 'the ring, and what is drawn over it');
  g.page.duBg();
  assert.equal(g.$('duRing').kids.length, 2, 'the next duel has one ring, too');
  // (on top of each other as they were drawn: the sky and sea, the land, what stands on it, the air)
  const z = id => +new RegExp(`#${id}\\{[^}]*z-index:(\\d)`).exec(css)[1];
  assert.deepEqual(['lwhFar', 'lwhLand', 'board', 'lwhNear'].map(z), [0, 1, 2, 3]);
});

test('the layers never part: they have the same view, and the same size', () => {
  const g = stage();
  g.$('cam').setAttribute('transform', 'translate(1 2)');
  g.$('board').setAttribute('viewBox', '0 -40 360 380');
  g.$('duSvg').setAttribute('viewBox', '0 0 360 380');
  g.told();
  assert.deepEqual(['camFar', 'camLand'].map(id => g.$(id).getAttribute('transform')), ['translate(1 2)', 'translate(1 2)']);
  assert.deepEqual(['lwhFar', 'lwhLand', 'lwhNear'].map(id => g.$(id).getAttribute('viewBox')), Array(3).fill('0 -40 360 380'));
  assert.deepEqual(['duBack', 'duRing'].map(id => g.$(id).getAttribute('viewBox')), Array(2).fill('0 0 360 380'));
  // a chapter's small board has no camera
  g.$('cam').removeAttribute('transform');
  g.told();
  assert.equal(g.$('camFar').getAttribute('transform'), null);
  // what has to be watched for that is watched
  for (const [id, what] of [['cam', 'transform'], ['board', 'viewBox'], ['duSvg', 'viewBox']]) assert.ok(g.eyes.some(e => e.el === g.$(id) && e.what.attributeFilter.includes(what)), id);
});

test('the land is drawn once for as long as it looks the same, and is gone in a chapter', () => {
  const g = stage(), land = g.$('camLand');
  for (let i = 0; i < 5; i++) g.page.isleShow('', `<g id="ent${i}"/>`);
  assert.equal(land.written, 1);
  assert.equal(g.$('world').innerHTML, '<g id="ent4"/>', 'what stands on it is drawn each time');
  assert.equal(g.$('lwhLand').style.display, '');
  land.appendChild(new El('ellipse', 'hopShade'));
  g.page.isleShow('', '');
  assert.equal(g.$('hopShade'), null, "a hop's shadow goes when it is over");
  g.win.LAND.k = 'frost';
  g.win.LAND.s = '<path d="snow"/><g class="bob"><path d="boat"/></g><path d="jetty"/><g><path class="tw"/></g>';
  g.page.isleShow('', '<g id="pal"/>');
  assert.equal(land.written, 2, 'another colour');
  // what moves on it isn't in the picture of the land: it is under everything that stands on it, each time that is drawn
  for (let i = 0; i < 2; i++) {
    assert.deepEqual([g.$('land').kids.map(e => e.at.d), g.$('world').kids.map(e => e.id), g.$('landAlive').kids.length], [['snow', 'jetty'], ['landAlive', 'pal'], 2]);
    g.page.isleShow('', '<g id="pal"/>');
  }
  g.win.N = 7;
  g.page.isleShow('the ground ', '<g/>');
  assert.deepEqual([land.kids.length, g.$('lwhLand').style.display, g.$('world').innerHTML], [0, 'none', 'the ground <g/>'], 'a chapter keeps its ground on its own board');
});

test('the land slides under the view as one ready picture: a walk or a drag paints nothing of it again', () => {
  const g = stage(), svg = g.$('lwhLand'), land = g.$('camLand');
  g.win.devicePixelRatio = 3;
  const look = (x, y, z = 1) => { g.$('cam').setAttribute('transform', `translate(180 150) scale(${z.toFixed(3)}) translate(${(-x).toFixed(1)} ${(-y).toFixed(1)})`); g.told(); };
  /** Where a spot of the board is on the stage, by what the land's layer says and by what the board says. */
  const spot = (x, y) => {
    const [vx, vy, vw] = svg.at.viewBox.split(' ').map(Number), [, sx, sy] = /translate3d\((\S+)px,(\S+)px,0\)/.exec(svg.style.transform).map(Number);
    return [sx + (x - vx) * parseFloat(svg.style.width) / vw, sy + (y - vy) * parseFloat(svg.style.width) / vw];
  };
  const close = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= 0.22, `${a} and not ${b}`)); // (half a dot of the phone's screen, and the camera rounds a little itself)
  g.page.isleShow('', '');
  look(200, 180);
  assert.equal(land.getAttribute('transform'), 'translate(180 150) scale(1.000) translate(-200.0 -180.0)', 'at first it is painted where it is looked at');
  g.pass(400);
  assert.equal(land.getAttribute('transform'), null, 'and a moment later all of it, once');
  const [box, width] = [svg.at.viewBox, svg.style.width];
  assert.ok(parseFloat(width) >= 920 && parseFloat(svg.style.height) >= 480, 'the whole land');
  for (let i = 0; i <= 60; i++) {
    look(200 + i * 3.37, 180 - i * 1.21);
    close(spot(224, 162), [224 - (200 + i * 3.37) + 180, 162 - (180 - i * 1.21) + 150]);
    assert.deepEqual([land.getAttribute('transform'), svg.at.viewBox, svg.style.width, land.written], [null, box, width, 1], 'nothing of it is painted again');
  }
  // the board grows taller (full screen): it goes along
  g.$('board').setAttribute('viewBox', '0 -40 360 380');
  g.told();
  close(spot(224, 162), [224 - 402.2 + 180, 162 - 107.4 + 190]);
  // zoomed: painted as it goes while the fingers are at it, and a picture again when they have stopped
  look(300, 180, 0.62);
  assert.deepEqual([land.getAttribute('transform'), svg.style.width, svg.at.viewBox], ['translate(180 150) scale(0.620) translate(-300.0 -180.0)', '', '0 -40 360 380']);
  g.pass(200);
  look(300, 180, 0.6);
  g.pass(200);
  assert.ok(land.getAttribute('transform'), 'still zooming');
  g.pass(200);
  assert.equal(land.getAttribute('transform'), null);
  close(spot(224, 162), [(224 - 300) * 0.6 + 180, (162 - 180) * 0.6 + 190]);
  // zoomed in past its own size it stays sharp: it is not blown up
  look(300, 180, 1.4);
  g.pass(2000);
  assert.deepEqual([land.getAttribute('transform'), svg.style.width], ['translate(180 150) scale(1.400) translate(-300.0 -180.0)', '']);
  // into a story and back: a picture again
  look(300, 180, 1);
  g.pass(400);
  g.win.N = 7;
  g.$('cam').removeAttribute('transform');
  g.page.isleShow('ground', '');
  g.told();
  assert.deepEqual([svg.style.display, svg.style.width, land.kids.length], ['none', '', 0]);
  g.win.N = 19;
  g.page.isleShow('', '');
  look(300, 180, 1);
  g.pass(400);
  assert.deepEqual([svg.style.display, land.getAttribute('transform')], ['', null]);
});

test('there is no layer for an empty sky, and none where there can be none', () => {
  const g = stage();
  assert.equal(g.$('lwhNear').style.display, 'none');
  g.$('atmo').innerHTML = '<line class="fall"/>';
  g.told();
  assert.equal(g.$('lwhNear').style.display, '');
  const plain = stage({ svg: false });
  assert.deepEqual([plain.order(), plain.layerOf('sky')], [['ts', 'duel', 'board'], 'board'], 'the board stays one drawing');
});

test('behind the title and behind a duel the board is not drawn at all', () => {
  assert.match(css, /\.ts:not\(\.off\)~#board,\.duel\.on~#board\{visibility:hidden\}/);
  assert.match(css, /\.ts:not\(\.off\)~\.lwhlay,\.duel\.on~\.lwhlay\{display:none!important\}/);
});

/* ------------------------------ the small things ------------------------------ */
test('a stroll that nobody sees is over at once, and one that is seen is drawn 30 times a second', () => {
  const g = stage(), el = new El('g');
  let over = 0;
  g.page.coolStroll(el, { x: 800, y: 150 }, { x: 824, y: 162 }, () => over++);
  assert.deepEqual([el.at.transform, over, g.waiting.length], ['translate(824 162)', 1, 0]);
  let drawn = 0;
  el.setAttribute = (k, v) => { drawn++; el.at[k] = v; };
  g.page.coolStroll(el, { x: 180, y: 150 }, { x: 204, y: 162 }, () => over++);
  g.pass(1000);
  assert.ok(drawn >= 14 && drawn <= 18, `${drawn} times in half a second`);
  assert.deepEqual([el.at.transform, over, g.waiting.length], ['translate(204.00 162.00)', 2, 0]);
});

test('the pals stroll less the longer nobody is there, and not at all on a page that stands still', () => {
  const g = stage(), strolls = m => { g.win.__lwhMood = () => m; return Array.from({ length: 8 }, () => g.page.coolRest()).filter(rest => !rest).length; };
  assert.deepEqual([0, 1, 2, -1].map(strolls), [...STROLLS.map(n => 8 / n), 0]);
});

test('with the sound off the phone\'s sound is let go of, once the music has faded', () => {
  const g = stage();
  let closed = 0;
  g.win.SND.ac = { close: () => closed++ };
  g.win.SND.on = false;
  g.page.coolHush();
  g.pass(2500);
  assert.equal(closed, 0);
  g.pass(200);
  assert.deepEqual([closed, g.win.SND.ac], [1, null]);
  // turned on again before it was gone: it stays
  g.win.SND.ac = { close: () => closed++ };
  g.page.coolHush();
  g.win.SND.on = true;
  g.pass(5000);
  assert.equal(closed, 1);
});

test('every change is checked: a page it does not fit is refused', () => {
  assert.throws(() => coolPage((from, _to, what) => { if (what === 'the loop clock') throw new Error('not once'); }));
  const swaps = [];
  coolPage((from, to, what) => swaps.push([from, to, what]));
  assert.ok(swaps.length >= 9);
  const words = swaps.find(s => s[2] === 'words as they are written');
  // as fast as before: one letter in 18 ms is two in 36
  assert.match(words[0], /i\+=1;[\s\S]*\?24:18\)/);
  assert.match(words[1], /i\+=2;[\s\S]*\?48:36\)/);
});

/* ------------------------------ whether it came up ------------------------------ */
test('the page says it is ready with its title up, and also when it goes straight past it to the games', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/lib/longWayHomeHtml.ts'), 'utf8');
  const rule = html.match(/post\(\{t:'ready',ok:(.+?)\}\)/)[1];
  const ok = (title, island, ...classes) => vm.runInNewContext(rule, { ts: { firstElementChild: title, classList: { contains: c => classes.includes(c) } }, document: { getElementById: id => (id === 'world' ? { firstElementChild: island } : null) } });
  assert.equal(ok({}, null), true, 'the title is drawn');
  assert.equal(ok(null, {}, 'off'), true, 'there is no title, because it was opened for the games');
  assert.equal(ok(null, null, 'off'), false, 'past the title, and then the island did not come');
  assert.equal(ok(null, {}), false, 'nothing came');
  assert.equal(vm.runInNewContext(rule, { ts: null }), false);
});
