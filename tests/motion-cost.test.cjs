// What the one clock (src/components/pets/anim.ts) costs when nobody touches the screen, and whether it would run on a
// phone. The file is put through the app's own compiler for worklets and then run the way a phone runs it: the clock's
// functions live in a world of their own, built from their text, with nothing but copies of the values they captured.
// So something that only works because a browser has one world for everything (a plain object both sides change, a
// function that was never captured) fails here. What is counted is how often a follower (a style) is woken.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');

const SRC = path.join(__dirname, '..', 'src');
const FILE = process.env.ANIM || path.join(SRC, 'components', 'pets', 'anim.ts');
const compile = file => babel.transformSync(fs.readFileSync(file, 'utf8'), {
  filename: file, babelrc: false, configFile: false,
  presets: [[require.resolve('@babel/preset-typescript'), {}]],
  plugins: [[require.resolve('react-native-worklets/plugin'), {}], require.resolve('@babel/plugin-transform-modules-commonjs')],
}).code;
const code = compile(FILE);

/** A phone: the app's side, the UI thread's side, and a screen whose frames the test plays by hand. */
function phone(os = 'ios') {
  const w = { now: 50000, asleep: 0, focused: true, reduce: false, active: false, frame: null, timers: [], wokenBy: 0 };
  // The UI thread's own world: it has these and nothing else.
  const ui = vm.createContext({ performance: { now: () => w.now } });
  const made = new Map();
  const makeThere = text => vm.runInContext(text, ui);
  /** How a value crosses over: shared values are the same one, functions are rebuilt from text, the rest is copied. */
  function cross(v) {
    if (v === null || typeof v !== 'object' && typeof v !== 'function') return v;
    if (v.__shared) return v.there;
    if (made.has(v)) return made.get(v);
    if (typeof v === 'function') {
      assert.ok(v.__workletHash, `a function that is no worklet was handed to the UI thread: ${v.name}`);
      const self = makeThere('({})');
      const fn = vm.runInContext(`(${v.__initData.code}\n)`, ui).bind(self);
      made.set(v, fn); // before what it captured: two functions may know each other
      self.__closure = cross(v.__closure);
      return fn;
    }
    const proto = Object.getPrototypeOf(v);
    assert.ok(Array.isArray(v) || proto === Object.prototype || proto === null, `this can't cross to the UI thread: ${proto?.constructor?.name}`);
    const copy = makeThere(Array.isArray(v) ? '[]' : '({})');
    for (const [k, x] of Object.entries(v)) copy[k] = cross(x);
    return copy;
  }
  let batch = [];
  const scheduleOnUI = (fn, ...args) => { batch.push(() => cross(fn)(...args.map(cross))); };
  const flush = () => { const run = batch; batch = []; run.forEach(f => f()); };
  function makeMutable(first) {
    let value = cross(first);
    const followers = new Set();
    const there = makeThere('({})');
    there.get = () => value;
    there.set = next => { if (next === value) return; value = next; followers.forEach(f => f()); };
    return { __shared: true, there, get: () => value, set: next => scheduleOnUI(Object.assign(function () {}, { __workletHash: 1, __initData: { code: 'function(){const{there,next}=this.__closure;there.set(next)}' }, __closure: { there: { __shared: true, there }, next } })), followers };
  }
  const { createElement } = require('react');
  const mocks = {
    'expo-router': { useIsFocused: () => w.focused },
    react: {
      createContext: v => ({ now: v, Provider: {} }), useContext: c => c.now, createElement,
      useEffect: (fn, deps) => w.effect(fn, deps),
      useSyncExternalStore: (subscribe, get) => { w.effect(() => subscribe(() => { w.stale = true; }), [subscribe]); return get(); },
    },
    'react-native': { Platform: { OS: os }, AppState: { currentState: 'active', addEventListener: (_e, fn) => { w.app = fn; return { remove() {} }; } } },
    'react-native-reanimated': {
      makeMutable, useSharedValue: v => w.keep(() => makeMutable(v)), useReducedMotion: () => w.reduce,
      useFrameCallback: fn => { w.frame = fn; return w.keep(() => ({ setActive: on => { w.active = on; } })); },
    },
    'react-native-worklets': { scheduleOnUI },
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'performance', '__DEV__', 'setTimeout', 'clearTimeout', code)(
    name => mocks[name] ?? assert.fail(`anim.ts now needs ${name}`), mod, mod.exports, { now: () => w.now }, false,
    (fn, ms) => { w.timers.push({ fn, at: w.now + ms }); return w.timers.at(-1); }, t => { w.timers = w.timers.filter(x => x !== t); });
  w.anim = mod.exports;

  // Components, as small as they can be: a list of kept values and effects that run again when what they depend on changes.
  w.mount = component => {
    const slots = [];
    let at = 0;
    const me = { value: undefined, render() {
      at = 0;
      const before = [w.keep, w.effect];
      const due = [];
      w.keep = make => { const i = at++; return i in slots ? slots[i] : (slots[i] = make()); };
      w.effect = (fn, deps) => { const i = at++; const s = slots[i] ??= {}; if (!s.deps || deps.some((d, j) => !Object.is(d, s.deps[j]))) due.push([s, fn, deps]); };
      me.value = component();
      [w.keep, w.effect] = before;
      due.forEach(([s]) => s.undo?.());
      due.forEach(([s, fn, deps]) => { s.deps = deps; s.undo = fn(); });
      return me.value;
    }, unmount() { slots.forEach(s => s?.undo?.()); } };
    me.render();
    w.all.push(me);
    return me;
  };
  w.all = [];
  /** Draws everything anew, and again for as long as that changed something somebody listens to. */
  w.again = () => { do { w.stale = false; w.all.forEach(m => m.render()); } while (w.stale); };
  /** Plays `seconds` of frames. `each` runs after every frame. */
  w.play = (seconds, hz = 60, each = () => {}) => {
    w.again();
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      w.now += 1000 / hz;
      w.timers.filter(t => t.at <= w.now).forEach(t => { w.timers = w.timers.filter(x => x !== t); t.fn(); });
      if (w.stale) w.again();
      flush();
      if (w.active) cross(w.frame)(cross({ timestamp: w.now - 5000 - w.asleep, timeSincePreviousFrame: 1000 / hz, timeSinceFirstFrame: 0 }));
      each(i);
    }
  };
  /** A style that reads `value`: how many times a second it is woken, and on which frames. */
  w.follow = value => {
    const f = { woken: 0, frames: new Set(), at: 0 };
    value.followers.add(() => { f.woken++; f.frames.add(w.now); });
    return f;
  };
  w.mount(() => w.anim.MotionClock());
  return w;
}

const near = (a, b, slack, why) => assert.ok(Math.abs(a - b) <= slack, `${why}: ${a}, not ${b}`);

test('a loop runs on the phone\'s own side: 0 to 1 over its length, after its delay', () => {
  const w = phone();
  const loop = w.mount(() => w.anim.useLoop(2000, 500, true)).value;
  w.play(0.5);
  assert.strictEqual(loop.get(), 0);
  w.play(1);
  near(loop.get(), 0.5, 0.03, 'halfway');
  w.play(1.1);
  near(loop.get(), 0.05, 0.03, 'round again');
});

for (const [hz, per] of [[60, [60, 30, 15]], [120, [60, 30, 15]], [90, [45, 30, 15]]]) {
  test(`on a ${hz} screen: 60, 30 and 15 a second, and never on a frame of their own`, () => {
    const w = phone();
    const loops = [60, 30, 15].map(pace => w.follow(w.mount(() => w.anim.useLoop(7000, 0, true, 0, pace)).value));
    w.play(10, hz);
    loops.forEach((f, i) => near(f.woken / 10, per[i], 1, `asked for ${[60, 30, 15][i]}`));
    const [quick, middle, slow] = loops.map(f => f.frames);
    if (hz !== 90) assert.ok([...middle].every(t => quick.has(t)), 'the 30 ticks are among the 60');
    assert.ok([...slow].every(t => middle.has(t)), 'the 15 ticks are among the 30');
  });
}

test('a dropped frame on a 120 screen does not leave two clocks taking turns', () => {
  // wherever in the four frames of a 30 tick the missing one falls
  for (const place of [0, 1, 2, 3]) {
    const w = phone();
    const [quick, middle] = [60, 30].map(pace => w.follow(w.mount(() => w.anim.useLoop(7000, 0, true, 0, pace)).value));
    w.play((60 + place) / 120, 120);
    w.now += 1000 / 120; // a frame that never came
    w.play(0.1, 120);
    quick.frames.clear();
    middle.frames.clear();
    w.play(2, 120);
    const alone = [...middle.frames].filter(t => !quick.frames.has(t)).length;
    assert.strictEqual(alone, 0, `the screen is put together ${alone / 2} extra times a second`);
  }
});

test('loops that are switched off cost nothing, however many there are', () => {
  const w = phone();
  const on = w.follow(w.mount(() => w.anim.useLoop(3000, 0, true)).value);
  const off = Array.from({ length: 149 }, () => w.mount(() => w.anim.useLoop(3000, 0, false, 0.4)).value);
  const woken = off.map(w.follow);
  w.play(5);
  near(on.woken / 5, 30, 1, 'the one that is on');
  assert.strictEqual(woken.reduce((n, f) => n + f.woken, 0), 0);
  assert.ok(off.every(v => v.get() === 0.4), 'they stand at their resting pose');
});

test('a loop reads exactly its rest while it is switched off, and 0 or more while it runs (LayeredSvg tells them apart by that)', () => {
  const w = phone();
  let on = false;
  const loop = w.mount(() => w.anim.useLoop(1e12, 0, on, -1, 15)).value;
  w.play(1);
  assert.strictEqual(loop.get(), -1);
  on = true;
  w.play(2);
  near(loop.get() * 1e12, 2000, 80, 'milliseconds since it began');
  on = false;
  w.play(0.1);
  assert.strictEqual(loop.get(), -1);
  on = true;
  w.play(1);
  near(loop.get() * 1e12, 1000, 80, 'it begins again from the top');
});

test('in the still stretches of a loop nobody is woken', () => {
  const w = phone();
  // an ear: still for 78% of its loop, then a flick
  const ear = { stops: [0, 0.78, 0.86, 1], poses: [{ rot: 0 }, { rot: 0 }, { rot: -16 }, { rot: 0 }] };
  const still = w.anim.stillStretches(ear);
  assert.deepStrictEqual([...still], [0, 0.78]);
  const plain = w.follow(w.mount(() => w.anim.useLoop(2800, 0, true)).value);
  const loop = w.mount(() => w.anim.useLoop(2800, 0, true, 0, undefined, still)).value;
  const flick = w.follow(loop);
  w.play(28);
  near(plain.woken / 28, 30, 1, 'without it');
  near(flick.woken / 28, 30 * 0.22, 1, 'with it');
});

test('what counts as still: the same pose at both ends, or out of sight at both', () => {
  const { stillStretches } = phone().anim;
  const of = (stops, poses) => { const s = stillStretches({ stops, poses }); return s && [...s]; };
  assert.strictEqual(of([0, 0.5, 1], [{ s: 1 }, { s: 1.03 }, { s: 1 }]), null);
  assert.deepStrictEqual(of([0, 0.3, 0.4, 1], [{ o: 0, ty: 0 }, { o: 0, ty: 0 }, { o: 1, ty: 5 }, { o: 1, ty: 5 }]), [0, 0.3, 0.4, 1]);
  assert.deepStrictEqual(of([0, 0.1, 0.5, 1], [{ o: 1, tx: 0 }, { o: 0, tx: 4 }, { o: 0, tx: 90 }, { o: 0, tx: 0 }]), [0.1, 1], 'it moves where nobody sees it');
  assert.deepStrictEqual(of([0, 0.5, 1], [{ tx: 0 }, { tx: 0, ty: 3 }, { tx: 0, ty: 3 }]), [0.5, 1], 'a property only one of them has is a change');
  // written as the pets' acting writes it: a list for each property
  assert.deepStrictEqual([...stillStretches({ dur: 9600, stops: [0, 0.82, 0.88, 0.95, 1], sx: [1, 1, 1.12, 1.12, 1], sy: [1, 1, 1.06, 1.06, 1] })], [0, 0.82, 0.88, 0.95]);
});

test('something in front: what is behind stops where it is and carries on from there, what is inside keeps moving', () => {
  const w = phone();
  const behind = w.mount(() => w.anim.useLoop(4000, 0, w.anim.useMotionEnabled(true), 0.25));
  w.play(1);
  const at = behind.value.get();
  near(at, 0.25, 0.02, 'a second in');
  // a sheet opens: InFront tells the clock, and hands its children a level of their own
  let open = true;
  const sheet = w.mount(() => w.anim.InFront({ on: open, children: null }));
  const level = sheet.value.props.value;
  assert.strictEqual(level, 1);
  w.again();
  const follow = w.follow(behind.value);
  w.play(3);
  assert.strictEqual(follow.woken, 0, 'it kept moving behind the sheet');
  assert.strictEqual(behind.value.get(), at, 'it jumped when the sheet opened');
  open = false; // the sheet may still be fading out
  w.again();
  w.play(1);
  near(behind.value.get(), at + 0.25, 0.03, 'it carried on from where it stopped');
});

test('one that was waiting its turn when it was hidden does not wait all over again', () => {
  const w = phone();
  // a mote: 8 seconds of waiting, then 2 of flight
  const mote = w.mount(() => w.anim.useLoop(10000, 0, w.anim.useMotionEnabled(true), 0, 30, [0, 0.8]));
  w.play(6);
  assert.strictEqual(mote.value.get(), 0);
  let open = true;
  w.mount(() => w.anim.InFront({ on: open, children: null }));
  w.again();
  w.play(20);
  open = false;
  w.again();
  w.play(1.5);
  assert.strictEqual(mote.value.get(), 0, 'not yet');
  w.play(1.5);
  near(mote.value.get(), 0.9, 0.02, 'nine seconds into its round');
});

test('the screen of a phone in Low Power Mode slows down, and the quick things with it', () => {
  const w = phone();
  const quick = w.follow(w.mount(() => w.anim.useMotionTime(true)).value);
  const per = (seconds, hz) => { const from = quick.woken; w.play(seconds, hz); return (quick.woken - from) / seconds; };
  near(per(5, 120), 60, 1, 'at first');
  per(2, 60);
  near(per(5, 60), 30, 1, 'once the screen has gone from 120 to 60');
  per(12, 120);
  near(per(5, 120), 60, 1, 'and back');
  const plain = phone();
  const same = plain.follow(plain.mount(() => plain.anim.useMotionTime(true)).value);
  plain.play(20, 60);
  near(same.woken / 20, 60, 1, 'a phone that only ever did 60 is not tired');
  const android = phone('android');
  const there = android.follow(android.mount(() => android.anim.useMotionTime(true)).value);
  android.play(5, 120);
  there.woken = 0;
  android.play(10, 60);
  near(there.woken / 10, 60, 1, 'an Android screen that slows down by itself');
});

test('after the phone has slept nothing waits out the night', () => {
  const w = phone();
  const before = w.mount(() => w.anim.useLoop(2000, 0, true)).value;
  w.play(1);
  w.now += 8 * 3600 * 1000;
  w.asleep = 8 * 3600 * 1000;
  const after = w.mount(() => w.anim.useLoop(2000, 0, true)).value;
  w.play(1);
  near(after.get(), 0.5, 0.05, 'one that starts after waking');
  const seen = w.follow(before);
  w.play(1);
  assert.ok(seen.woken > 25, 'one that was running before');
});

test('a loop that is changed while it runs keeps its place, and one that is gone is off the list', () => {
  const w = phone();
  let ms = 4000;
  const loop = w.mount(() => w.anim.useLoop(ms, 0, true));
  w.play(1);
  ms = 2000;
  w.play(0.5);
  near(loop.value.get(), 0.75, 0.03, '1.5s into rounds of 2s');
  const follow = w.follow(loop.value);
  loop.unmount();
  w.all = w.all.filter(m => m !== loop);
  w.play(1);
  assert.strictEqual(follow.woken, 0);
  assert.strictEqual(w.active, false, 'with nothing left to move the clock stops');
});

test('a call coming in: nothing moves once the app has been covered for two seconds', () => {
  const w = phone();
  const loop = w.mount(() => w.anim.useLoop(3000, 0, w.anim.useMotionEnabled(true)));
  const follow = w.follow(loop.value);
  w.play(1);
  w.app('inactive');
  follow.woken = 0;
  w.play(1);
  assert.ok(follow.woken > 25, 'Control Center half over the app stops nothing');
  w.play(1.2);
  follow.woken = 0;
  w.play(3);
  assert.strictEqual(follow.woken, 0, 'it went on behind the call');
  w.app('active');
  w.play(1);
  assert.ok(follow.woken > 25, 'and starts again at once afterwards');
});

test('sway is the curve of a withRepeat there and back', () => {
  const { sway } = phone().anim;
  const sin = t => 1 - Math.cos((t * Math.PI) / 2);
  const inOut = t => (t < 0.5 ? sin(t * 2) / 2 : 1 - sin((1 - t) * 2) / 2);
  for (let p = 0; p < 1; p += 0.01) near(sway(p), p < 0.5 ? inOut(p * 2) : 1 - inOut(p * 2 - 1), 1e-9, `at ${p}`);
});
