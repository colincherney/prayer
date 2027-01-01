// The small moments the pals have in the Prayer Nook (src/components/pets/moments, NookPal.tsx, nookMoments.ts):
// the rule that picks them, that every pal has its four and plays them properly, that nothing of a moment is mounted in
// between, and that with reduced motion (or behind something, or while decorating) the pal lies still and nobody waits
// for anything.
/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test, mock } = require('node:test');
const ts = require('typescript');
const React = require('react');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const SRC = path.join(__dirname, '..', 'src');
const PETS = path.join(SRC, 'components', 'pets');

/** Pals that have no moments of their own yet. Take one off when its file is in moments/index.ts. */
const STILL_TO_COME = ['rat', 'ox', 'tiger', 'rabbit', 'loong', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];

const SHAPES = ['Circle', 'ClipPath', 'Defs', 'Ellipse', 'G', 'Image', 'Line', 'LinearGradient', 'Mask', 'Path', 'Pattern', 'Polygon', 'Polyline', 'RadialGradient', 'Rect', 'Stop', 'Text', 'Use'];
const svg = Object.fromEntries(SHAPES.map(name => [name, Object.assign(() => null, { displayName: name })]));
svg.default = Object.assign(() => null, { displayName: 'Svg' });
svg.__esModule = true;
/** Something that accepts any use, for what these files import but never run here. */
const anything = () => new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === '__esModule' ? true : k === 'prototype' ? {} : anything()), apply: () => anything() });
const animated = new Proxy({ __esModule: true, default: { createAnimatedComponent: c => Object.assign(() => null, { of: c }) } }, { get: (t, k) => (k in t ? t[k] : anything()) });

/** Loads the real files, with stand-ins for the phone. `react` is the real one for drawings, a tiny one for the screen. */
function loader(react, extra = {}) {
  const cache = new Map();
  return function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} };
    cache.set(file, mod);
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
    new Function('require', 'module', 'exports', '__DEV__', js)(name => {
      if (name in extra) return extra[name];
      if (name === 'react') return react;
      if (name === 'react-native-svg') return svg;
      if (name === 'react-native-reanimated') return animated;
      if (name === 'react-native') return { ...anything(), StyleSheet: { create: s => s, absoluteFill: {} }, Platform: { OS: 'ios' }, View: 'view', AppState: { currentState: 'active' } };
      if (!name.startsWith('.')) return anything();
      const base = path.join(path.dirname(file), name);
      const found = ['.tsx', '.ts', '/index.ts'].map(ext => base + ext).find(f => fs.existsSync(f));
      return found && !/\/(registry|anim)\.tsx?$/.test(found) ? load(found) : anything();
    }, mod, mod.exports, false);
    return mod.exports;
  };
}

const load = loader(React);
const rule = load(path.join(PETS, 'nookMoments.ts'));
const { bake, LOOP_MS } = load(path.join(PETS, 'moments', 'types.ts'));
const split = load(path.join(PETS, 'svgSplit.ts'));
load(path.join(PETS, 'LayeredSvg.tsx')); // (it tells the splitter which shapes there are)
const { drawPal, NOOK_BOX } = load(path.join(PETS, 'moments', 'draw.tsx'));
const { Bit } = load(path.join(PETS, 'moments', 'kit.tsx'));
const { MOMENTS } = load(path.join(PETS, 'moments', 'index.ts'));
const KINDS = ['habit', 'sleep', 'play', 'joy'];
const pals = Object.keys(MOMENTS);

/** The ids in the registry's PETS list, read from its source. */
function registryIds() {
  const source = fs.readFileSync(path.join(PETS, 'registry.tsx'), 'utf8');
  return [...source.slice(source.indexOf('export const PETS: PetDef[]')).matchAll(/^ {4}id: '(\w+)'/gm)].map(m => m[1]);
}

/* ------------------------------ the rule ------------------------------ */

test('by day a habit or some play, at night mostly sleep, never the same twice running, and joy only for a reason', () => {
  for (const night of [false, true]) {
    const seen = { habit: 0, sleep: 0, play: 0, joy: 0 };
    let last;
    for (let turn = 0; turn < 4000; turn++) {
      const when = { day: 20000 + (turn % 9), minute: (turn * 7) % 1440, turn, night, last };
      const kind = rule.nextMoment(when);
      assert.equal(kind, rule.nextMoment({ ...when }), 'the same minute gives the same moment');
      assert.notEqual(kind, last);
      seen[kind]++;
      last = kind;
    }
    assert.equal(seen.joy, 0);
    if (night) assert.ok(seen.sleep > seen.habit && seen.sleep > seen.play * 2, JSON.stringify(seen));
    else assert.ok(seen.habit > seen.sleep && seen.play > seen.sleep && seen.sleep > 400, JSON.stringify(seen));
  }
});

test('the first comes soon after you arrive, and then one about every 25 to 45 seconds', () => {
  const waits = Array.from({ length: 500 }, (_, turn) => rule.waitFor({ day: 20454, minute: turn * 2, turn }, false));
  assert.ok(Math.min(...waits) >= 25000 && Math.max(...waits) <= 45000);
  assert.ok(Math.max(...waits) - Math.min(...waits) > 15000, 'they are spread out');
  for (let turn = 0; turn < 200; turn++) {
    const first = rule.waitFor({ day: 20454, minute: turn, turn }, true);
    assert.ok(first >= 4000 && first <= 7000);
  }
});

test('taps go round all four', () => {
  let last;
  const got = [];
  for (let i = 0; i < 8; i++) got.push((last = rule.tappedMoment({ day: 20454, last })));
  assert.deepEqual([...got.slice(0, 4)].sort(), [...KINDS].sort());
  assert.deepEqual(got.slice(0, 4), got.slice(4));
});

/** Time played by hand. */
function handClock(at = new Date(2027, 0, 1, 14, 0, 0).getTime()) {
  const due = new Map();
  let id = 0;
  return {
    due,
    clock: { now: () => new Date(at), later: (run, ms) => (due.set(++id, { run, at: at + ms }), id), cancel: n => void due.delete(n) },
    play(ms) {
      const until = at + ms;
      for (;;) {
        const next = [...due].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        due.delete(next[0]);
        at = next[1].at;
        next[1].run();
      }
      at = until;
    },
  };
}
const LENGTHS = { habit: 2000, sleep: 3000, play: 2500, joy: 1500 };

test('one moment at a time, one timer at a time, and none once it stops', () => {
  const hand = handClock();
  const shown = [];
  const keeper = rule.momentKeeper({ lengths: LENGTHS, night: false, breathMs: 3600, show: kind => shown.push([hand.clock.now().getTime(), kind]), clock: hand.clock });
  const from = hand.clock.now().getTime();
  keeper.start();
  assert.equal(hand.due.size, 1);
  for (let s = 0; s < 600; s++) {
    hand.play(1000);
    assert.equal(hand.due.size, 1, 'never more than one timer');
  }
  assert.ok(shown.length >= 24 && shown.length <= 50, `${shown.length / 2} moments in ten minutes`);
  assert.ok(shown[0][0] - from <= 9000, 'the first one soon');
  shown.forEach(([at, kind], i) => {
    if (i % 2) {
      assert.equal(kind, null, 'after each moment it goes back to breathing');
      const took = at - shown[i - 1][0];
      assert.ok(took >= LENGTHS[shown[i - 1][1]] && took <= LENGTHS[shown[i - 1][1]] + 150);
    } else if (i) {
      assert.notEqual(kind, shown[i - 2][1]);
      const rested = at - shown[i - 1][0];
      assert.ok(rested >= 23000 && rested <= 47000, `${rested} ms in between`);
      assert.equal(rested % 3600, 0, 'it starts between two breaths');
    }
  });
  keeper.stop();
  assert.equal(hand.due.size, 0);
  hand.play(120000);
  const n = shown.length;
  keeper.tap();
  hand.play(5000);
  assert.equal(shown.length, n, 'a tap does nothing while it is stopped');
});

test('a tap brings the next one, and one more after it when tapped again in the middle', () => {
  const hand = handClock();
  const shown = [];
  const keeper = rule.momentKeeper({ lengths: LENGTHS, night: true, breathMs: 5200, show: kind => shown.push(kind), clock: hand.clock });
  keeper.start();
  keeper.tap(850);
  hand.play(900);
  assert.equal(shown.length, 1);
  keeper.tap(850);
  assert.equal(shown.length, 1, 'the one that is playing is not cut short');
  hand.play(LENGTHS[shown[0]] + 400);
  assert.equal(shown.length, 3);
  assert.equal(shown[1], null);
  assert.ok(shown[2] && shown[2] !== shown[0]);
  keeper.stop();
});

test('joy when told: at once if the nook is in front, and otherwise as soon as you come', () => {
  const hand = handClock();
  const shown = [];
  const keep = () => rule.momentKeeper({ lengths: LENGTHS, night: false, breathMs: 3600, show: kind => shown.push(kind), clock: hand.clock });
  const keeper = keep();
  keeper.start();
  hand.play(1000);
  rule.tellJoy();
  hand.play(1000);
  assert.deepEqual(shown, ['joy']);
  hand.play(3000);
  keeper.stop();
  rule.tellJoy();
  rule.tellJoy();
  shown.length = 0;
  const later = keep();
  later.start();
  hand.play(1000);
  assert.deepEqual(shown, ['joy']);
  hand.play(20000);
  assert.deepEqual(shown, ['joy', null], 'once is enough');
  later.stop();
});

test('more XP than the nook remembers is a reason for joy, and less is not', () => {
  const hand = handClock();
  const shown = [];
  const visit = () => {
    shown.length = 0;
    const keeper = rule.momentKeeper({ lengths: LENGTHS, night: false, breathMs: 3600, show: kind => kind && shown.push(kind), clock: hand.clock });
    keeper.start();
    hand.play(1200);
    keeper.stop();
    return shown.join();
  };
  rule.rememberXp(120);
  rule.seenXp(120);
  assert.equal(visit(), '');
  rule.seenXp(130);
  assert.equal(visit(), 'joy');
  rule.seenXp(40); // another account
  assert.equal(visit(), '');
});

/* ------------------------------ every pal ------------------------------ */

test('every pal has its four, or is on the list of those still to come', () => {
  const without = registryIds().filter(id => !MOMENTS[id]);
  assert.deepEqual(without.sort(), [...STILL_TO_COME].sort());
  const lines = new Set();
  for (const id of pals) {
    assert.deepEqual(Object.keys(MOMENTS[id]).sort(), [...KINDS].sort(), id);
    for (const kind of KINDS) {
      const { says, ms, frames } = MOMENTS[id][kind];
      assert.ok(ms >= 1000 && ms <= 3200, `${id} ${kind} takes ${ms} ms`);
      assert.ok(says.length > 8 && says.length < 90 && !/[!]|\.$/.test(says), `${id} ${kind}: "${says}"`);
      assert.ok(!lines.has(says), `two moments say "${says}"`);
      lines.add(says);
      assert.ok(frames.length === 3 && frames.every((f, i) => f > (frames[i - 1] ?? 0) && f < ms), `${id} ${kind}: frames ${frames}`);
    }
  }
});

const AT_REST = { o: 1, tx: 0, ty: 0, rot: 0, s: 1, sx: 1, sy: 1 };
const PROPS = Object.keys(AT_REST);
const called = ({ stage, night, form }) => `stage ${stage}${form ? ` as ${form}` : ''}${night ? ' at night' : ''}`;
/** How each pal can lie there: every age, by day and at night. The Beloved has a second look at her last, with parts of its own. */
const castsOf = id => [1, 2, 3, ...(id === 'beloved' ? ['spirit'] : [])].flatMap(age => [false, true].map(night => (age === 'spirit' ? { stage: 3, night, form: age } : { stage: age, night })));
const byDay = id => castsOf(id).filter(cast => !cast.night);
const each = f => {
  for (const id of pals) for (const kind of KINDS) for (const cast of castsOf(id)) f(id, MOMENTS[id][kind], cast, `${id} ${kind}, ${called(cast)}`);
};
/** Every Bit in some drawing, with the Bits inside it. */
function bits(node) {
  if (Array.isArray(node)) return node.flatMap(bits);
  if (!React.isValidElement(node)) return [];
  const inside = bits(node.props.children);
  return node.type === Bit ? [{ t: node.props.t, inside }] : inside;
}
const isWhole = (t, ms, name) => {
  assert.ok(t.at.length > 0 && t.at.every((at, i) => Number.isFinite(at) && at >= (t.at[i - 1] ?? 0)), `${name}: times ${t.at}`);
  assert.ok(t.at[t.at.length - 1] <= ms + 60, `${name}: still moving at ${t.at[t.at.length - 1]}`);
  for (const p of PROPS) if (t[p]) assert.ok(t[p].length === t.at.length && t[p].every(Number.isFinite), `${name}: ${p} has ${t[p].length} values for ${t.at.length} times`);
  if (Array.isArray(t.ease)) assert.equal(t.ease.length, t.at.length - 1, `${name}: one ease for each step`);
  assert.deepEqual(Object.keys(t).filter(k => !['at', 'ease', 'from', ...PROPS].includes(k)), [], name);
};

test('a moment begins and ends just as the pal lies there, so that nothing jumps', () => {
  each((_id, moment, cast, name) => {
    const { parts = {}, looks = [] } = moment.scene(cast);
    for (const [part, t] of Object.entries(parts)) {
      isWhole(t, moment.ms, `${name}: ${part}`);
      for (const p of PROPS) {
        if (!t[p]) continue;
        const [first, end] = [t[p][0], t[p][t[p].length - 1]];
        // (a full turn is no turn; a flame burns low at night and a glow may be dim: then it ends as it began)
        if (p === 'rot') assert.ok(first % 360 === 0 && end % 360 === 0, `${name}: ${part} ends turned by ${end}`);
        else if (first !== AT_REST[p]) assert.equal(end, first, `${name}: ${part} ${p} begins at ${first} and ends at ${end}`);
        else assert.equal(end, AT_REST[p], `${name}: ${part} ${p} ends at ${end}`);
      }
    }
    assert.ok(looks.length > 1 && looks[0][0] === 0 && looks[0][1] === 'rest' && looks[looks.length - 1][1] === 'rest', `${name}: looks`);
    assert.ok(looks.every(([at], i) => i === 0 || at > looks[i - 1][0]) && looks[looks.length - 1][0] < moment.ms, `${name}: looks in order`);
  });
});

test('what is drawn for a moment comes out of nothing and is gone when it ends', () => {
  const gone = (t, i) => [t.o, t.s, t.sx, t.sy].some(v => v && Math.abs(v[i < 0 ? v.length + i : i]) < 0.12);
  each((_id, moment, cast, name) => {
    const { behind, front, onHead } = moment.scene(cast);
    for (const bit of bits([behind, front, onHead])) {
      const all = b => [b, ...b.inside.flatMap(all)];
      all(bit).forEach(b => isWhole(b.t, moment.ms, `${name}: something drawn for it`));
      const hidden = (b, i) => gone(b.t, i) || (b.inside.length > 0 && b.inside.every(one => hidden(one, i)));
      assert.ok(hidden(bit, 0), `${name}: something is there from the first frame on (${JSON.stringify(bit.t.at)})`);
      assert.ok(hidden(bit, -1), `${name}: something is still there at the end (${JSON.stringify(bit.t.at)})`);
    }
  });
});

test('a moment only names parts its pal has', () => {
  each((id, moment, cast, name) => {
    const asked = new Set();
    const act = { part: part => (asked.add(part), null), looks: null, since: 0 };
    drawPal({ id, ...cast, eyes: cast.night ? 'sleep' : 'open', act });
    const named = Object.keys(moment.scene(cast).parts ?? {});
    const unknown = named.filter(part => !asked.has(part));
    assert.ok(named.some(part => asked.has(part)), `${name}: nothing it moves is there`);
    // (a part may only come with age, or belong to the other look: then that one has it)
    const ever = new Set();
    for (const other of byDay(id)) drawPal({ id, ...other, eyes: 'open', act: { ...act, part: part => (ever.add(part), null) } });
    assert.deepEqual(unknown.filter(part => !ever.has(part)), [], `${name}: no such part`);
  });
});

/* ------------------------------ what the phone has to do ------------------------------ */

const W = 210;
const H = (W * NOOK_BOX.h) / NOOK_BOX.w;
const matrix = split.viewBoxMatrix(`${NOOK_BOX.x} ${NOOK_BOX.y} ${NOOK_BOX.w} ${NOOK_BOX.h}`, W, H, false);
/**
 * Every layer, by the way to it. (Its own key only tells it from the layers beside it: a loop with nothing but another
 * loop inside, like the sword's breath round its wing, has the same key as what it holds.)
 */
function layersOf(tree) {
  const out = new Map();
  const add = (name, l) => {
    assert.ok(!out.has(name), `two layers are called ${name}`);
    out.set(name, l);
    if (l.layers) walk(l.layers, name);
  };
  const walk = (list, inside) => list.forEach(l => {
    add(`${inside}/${l.key}`, l);
    (l.twins ?? []).forEach(twin => add(`${inside}/${twin.key}`, { ...twin, kind: 'move', mover: l.mover }));
  });
  walk(split.splitDrawing(tree, matrix, W, H).layers, '');
  return out;
}
const count = node => {
  if (Array.isArray(node)) return node.reduce((n, one) => n + count(one), 0);
  if (!React.isValidElement(node)) return 0;
  const shape = SHAPES.some(name => svg[name] === node.type && !['G', 'Defs'].includes(name));
  return (shape ? 1 : 0) + count(node.props.children);
};
const changes = ({ preset }) => preset.poses.some(pose => Object.keys(pose).some(k => pose[k] !== preset.poses[0][k]));

test('resting, a pal breathes and blinks and does nothing else', () => {
  for (const id of pals) {
    for (const cast of byDay(id)) {
      const layers = [...layersOf(drawPal({ id, ...cast, eyes: 'open' })).values()];
      assert.deepEqual(layers.filter(l => l.kind === 'live'), [], `${id}, ${called(cast)}: repaints itself`);
      const moving = layers.filter(l => l.kind === 'move' && changes(l.mover));
      assert.ok(moving.length >= 2 && moving.length <= 3, `${id}, ${called(cast)}: ${moving.length} things move while it rests`);
    }
  }
});

test('a moment moves the parts that are there, mounts a few more, and repaints nothing', () => {
  for (const id of pals) {
    for (const cast of byDay(id)) {
      const resting = [...layersOf(drawPal({ id, ...cast, eyes: 'open' })).keys()];
      for (const kind of KINDS) {
        const scene = MOMENTS[id][kind].scene(cast);
        const name = `${id} ${kind}, ${called(cast)}`;
        const layers = layersOf(drawPal({ id, ...cast, eyes: 'open', scene }));
        assert.deepEqual([...layers.values()].filter(l => l.kind === 'live'), [], `${name}: repaints`);
        const extra = count([scene.behind, scene.front, scene.onHead]);
        assert.ok(extra <= 30, `${name}: ${extra} shapes more`);
        const kept = resting.filter(key => layers.has(key)).length;
        assert.ok(kept >= resting.length * 0.75, `${name}: only ${kept} of ${resting.length} layers stay`);
      }
    }
  }
});

test('a track ends where it should, and stays there however late the phone is', () => {
  const preset = bake({ at: [0, 100, 400], tx: [0, 10, 0], o: [1, 0, 1], ease: ['hold', 'back'] });
  assert.equal(preset.dur, LOOP_MS);
  assert.ok(preset.stops.every((s, i) => i === 0 || s >= preset.stops[i - 1]));
  assert.deepEqual(preset.poses[preset.poses.length - 1], { o: 1, tx: 0 });
  assert.equal(preset.stops[preset.stops.length - 1], 1);
  // a jump is done by its own time, so a phone that only looks at the stop sees it done
  const at = preset.stops.findIndex(s => Math.abs(s * LOOP_MS - 100) < 1e-6);
  assert.deepEqual(preset.poses[at], { o: 0, tx: 10 });
  assert.ok(preset.poses.some(p => p.tx < 0), 'back goes a little too far');
});

/* ------------------------------ on the screen ------------------------------ */

/** The real NookPal, on a page where motion is allowed or not. */
function page({ moving = true, props = {} } = {}) {
  const runtime = createRuntime(assert.fail);
  const world = { moving, xp: 100, drawn: null };
  const LayeredSvg = ({ children }) => {
    world.drawn = children;
    return null;
  };
  const inside = loader(React);
  const screen = loader(runtime.api, {
    '@/lib/belovedForm': { useBelovedForm: () => 'marble' },
    '@/lib/pet': { useAccountLevel: () => ({ xp: world.xp }) },
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async () => null, setItem: async () => {} } },
    './anim': { useMotionEnabled: on => on && world.moving },
    './petMotion': { PetMotion: runtime.api.createContext(true) },
    './LayeredSvg': { LayeredSvg },
    './moments': inside(path.join(PETS, 'moments', 'index.ts')),
    './moments/draw': (inside(path.join(PETS, 'LayeredSvg.tsx')), inside(path.join(PETS, 'moments', 'draw.tsx'))),
  });
  const { NookPal } = screen(path.join(PETS, 'NookPal.tsx'));
  const now = { petId: 'lamb', stage: 2, size: 174, night: false, ...props };
  const draw = (more = {}) => {
    Object.assign(now, more);
    runtime.settle(React.createElement(NookPal, now));
    return count(world.drawn);
  };
  return { world, draw, close: runtime.unmount };
}

test('nothing of a moment is mounted in between', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2027, 0, 1, 14, 0, 0) });
  try {
    for (const petId of pals) {
      const { draw, close } = page({ props: { petId } });
      const resting = draw();
      const seen = [];
      for (let s = 0; s < 120; s++) {
        mock.timers.tick(500);
        seen.push(draw());
      }
      const more = seen.filter(n => n > resting);
      assert.ok(more.length >= 4 && more.length <= 40, `${petId}: drawing something extra in ${more.length} of 120 half seconds`);
      assert.ok(seen.filter(n => n === resting).length >= 70, `${petId}: at rest most of the time`);
      assert.equal(draw({ lively: false }), resting, 'in a picture (the store) it only lies there');
      close();
    }
  } finally {
    mock.timers.reset();
  }
});

test('with reduced motion, behind something or while decorating it lies still, and nothing is waiting', () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(2027, 0, 1, 14, 0, 0) });
  const waiting = mock.method(globalThis, 'setTimeout');
  try {
    const { world, draw, close } = page({ moving: false });
    const resting = draw();
    for (let s = 0; s < 60; s++) {
      mock.timers.tick(1000);
      assert.equal(draw({ taps: s % 5 }), resting, 'not even when it is tapped');
    }
    assert.equal(waiting.mock.callCount(), 0);
    // it comes into view: now it may
    world.moving = true;
    draw();
    assert.equal(waiting.mock.callCount(), 1);
    mock.timers.tick(9000);
    world.moving = false;
    assert.equal(draw(), resting, 'and when it is covered in the middle of one, it lies still again');
    const before = waiting.mock.callCount();
    mock.timers.tick(90000);
    assert.equal(draw(), resting);
    assert.equal(waiting.mock.callCount(), before);
    close();
  } finally {
    waiting.mock.restore();
    mock.timers.reset();
  }
});
