// The one clock that every looping pet and scene animation reads (src/components/pets/anim.ts).
// What matters for battery: however fast the screen refreshes, and however many loops share a drawing, their values
// only change on a tick, 30 times a second (60 inside <SmoothMotion>). So a drawing is redrawn once per tick.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const FILE = path.join(__dirname, '..', 'src', 'components', 'pets', 'anim.ts');

/** Loads anim.ts with stand-ins for React and Reanimated, and a clock the test moves by hand. */
function load() {
  const world = { now: 0, frame: null, active: null, cleanups: [], focused: true, warnings: [] };
  const mutable = v => ({ get: () => v, set: n => { v = n; } });
  const mocks = {
    'expo-router': { useIsFocused: () => world.focused },
    react: {
      createContext: v => ({ current: v }),
      useContext: ctx => ctx.current,
      useEffect: fn => {
        const undo = fn();
        if (undo) world.cleanups.push(undo);
      },
      useSyncExternalStore: (_subscribe, get) => get(),
    },
    'react-native-reanimated': {
      makeMutable: mutable,
      useSharedValue: mutable,
      useDerivedValue: fn => ({ get: fn }),
      useReducedMotion: () => false,
      useFrameCallback: fn => {
        world.frame = fn;
        return { setActive: on => { world.active = on; } };
      },
    },
    'react-native': {
      Platform: { OS: 'ios' },
      AppState: { currentState: 'active', addEventListener: (_event, fn) => { world.appState = fn; return { remove() {} }; } },
    },
    'react-native-worklets': { scheduleOnUI: (fn, ...args) => fn(...args) },
  };
  const js = ts.transpileModule(fs.readFileSync(FILE, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'performance', '__DEV__', 'console', js)(
    name => mocks[name],
    mod,
    mod.exports,
    { now: () => world.now },
    true,
    { warn: m => world.warnings.push(m) },
  );
  return { anim: mod.exports, world };
}

/**
 * Plays `seconds` of screen frames at `hz`, calling `each` after every frame. The frame's own time runs 5s behind
 * performance.now(), or `world.behind` ms once a test has set it.
 */
function play(world, hz, seconds, each) {
  const frames = Math.round(hz * seconds);
  const from = world.now;
  for (let i = 1; i <= frames; i++) {
    world.now = from + (i * 1000) / hz;
    world.frame({ timestamp: world.now - (world.behind ?? 5000), timeSincePreviousFrame: 1000 / hz, timeSinceFirstFrame: i });
    each(i);
  }
}

/** How many frames a value changed on. */
function changes(world, hz, seconds, read) {
  let last = read();
  let n = 0;
  play(world, hz, seconds, () => {
    const v = read();
    if (v !== last) n++;
    last = v;
  });
  return n;
}

for (const [hz, ambient, smooth] of [[60, 30, 60], [120, 30, 60], [90, 30, 45]]) {
  test(`on a ${hz}Hz screen a loop moves ${ambient} times a second, and ${smooth} inside SmoothMotion`, () => {
    const { anim, world } = load();
    anim.MotionClock();
    world.now = 100000;
    const slow = anim.useLoop(3000, 0, true);
    const fast = anim.useLoop(3000, 0, true, 0, true);
    const perSecondSlow = changes(world, hz, 4, () => slow.get()) / 4;
    const perSecondFast = changes(world, hz, 4, () => fast.get()) / 4;
    assert.ok(Math.abs(perSecondSlow - ambient) <= 1, `ambient loop changed ${perSecondSlow} times a second`);
    assert.ok(Math.abs(perSecondFast - smooth) <= 1, `smooth loop changed ${perSecondFast} times a second`);
  });
}

test('a drawing with many loops of different lengths still only changes on the tick', () => {
  const { anim, world } = load();
  anim.MotionClock();
  world.now = 5000;
  // The seven lengths read off a real trinket on the phone, with mixed delays.
  const loops = [1300, 2600, 7000, 3600, 4200, 4200, 3000].map((dur, i) => anim.useLoop(dur, (i * 370) % 1500, true));
  const perSecond = changes(world, 120, 10, () => loops.map(l => l.get()).join()) / 10;
  assert.ok(perSecond <= 31, `the drawing would be redrawn ${perSecond} times a second`);
  assert.ok(perSecond >= 29, `the drawing only moved ${perSecond} times a second`);
});

test('SmoothMotion around a loop puts it on the fast clock without the caller asking', () => {
  const { anim, world } = load();
  anim.MotionClock();
  anim.SmoothMotion.current = true;
  world.now = 5000;
  const loop = anim.useLoop(3000, 0, true);
  const perSecond = changes(world, 120, 4, () => loop.get()) / 4;
  assert.ok(Math.abs(perSecond - 60) <= 1, `changed ${perSecond} times a second`);
});

test('a loop starts at 0, waits out its delay, runs 0 to 1 over its length and starts again', () => {
  const { anim, world } = load();
  anim.MotionClock();
  world.now = 777000;
  const loop = anim.useLoop(2000, 500, true);
  assert.strictEqual(loop.get(), 0);
  const seen = [];
  play(world, 60, 4.5, i => seen.push([i / 60, loop.get()]));
  for (const [t, v] of seen) {
    assert.ok(v >= 0 && v < 1, `progress ${v} at ${t}s`);
    if (t <= 0.5) assert.strictEqual(v, 0, `moved during its delay, at ${t}s`);
  }
  const at = seconds => seen.find(([t]) => Math.abs(t - seconds) < 0.009)[1];
  assert.ok(Math.abs(at(1.5) - 0.5) < 0.03, `halfway through its first run it read ${at(1.5)}`);
  assert.ok(Math.abs(at(3.5) - 0.5) < 0.03, `halfway through its second run it read ${at(3.5)}`);
  assert.ok(at(2.6) < 0.1, `just after starting again it read ${at(2.6)}`);
});

test('after the phone has slept, a loop that starts then moves at once and the ones already running carry on', () => {
  // On an iPhone the frames' clock stops while the phone is asleep and performance.now() does not, so the two end
  // up further apart by the length of the sleep.
  const { anim, world } = load();
  anim.MotionClock();
  world.now = 50000;
  const before = anim.useLoop(2000, 0, true);
  play(world, 60, 1, () => {});
  const asleep = 20 * 60 * 1000;
  world.now += asleep;
  world.behind = 5000 + asleep;
  const after = anim.useLoop(2000, 0, true);
  const seen = [];
  play(world, 60, 1.5, i => seen.push([i / 60, after.get(), before.get()]));
  const at = seconds => seen.find(([t]) => Math.abs(t - seconds) < 0.009);
  assert.ok(Math.abs(at(1)[1] - 0.5) < 0.05, `a second after waking, the new loop read ${at(1)[1]} (0 means it is waiting out the sleep)`);
  assert.ok(new Set(seen.map(row => row[2])).size > 30, 'the loop that was running before the sleep stopped moving');
});

test('a frame that comes late does not throw the clock out', () => {
  const { anim, world } = load();
  anim.MotionClock();
  world.now = 9000;
  const loop = anim.useLoop(2000, 0, true);
  play(world, 60, 0.5, () => {});
  // one frame handled 300ms late: performance.now() has moved on, the frame's own time has not
  world.now += 300;
  world.frame({ timestamp: world.now - 5300, timeSincePreviousFrame: 16, timeSinceFirstFrame: 0 });
  world.now -= 300;
  const seen = [];
  play(world, 60, 1, i => seen.push(loop.get()));
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i] >= seen[i - 1], `the loop went backwards at frame ${i}: ${seen[i - 1]} then ${seen[i]}`);
  assert.ok(Math.abs(seen[seen.length - 1] - 0.75) < 0.03, `1.5s in, the loop read ${seen[seen.length - 1]}`);
});

test('a loop that is switched off parks at its rest pose and does not start the clock', () => {
  const { anim, world } = load();
  anim.MotionClock();
  assert.strictEqual(world.active, false);
  const still = anim.useLoop(2000, 0, false, 0.4);
  assert.strictEqual(still.get(), 0.4);
  assert.strictEqual(world.cleanups.length, 1, 'only the clock itself registered a cleanup');
});

test('the clock runs only while a loop is on', () => {
  const { anim, world } = load();
  anim.useLoop(2000, 0, true);
  anim.useLoop(900, 0, true);
  anim.MotionClock();
  assert.strictEqual(world.active, true);
  // Both loops leave the screen.
  world.cleanups.splice(0, 2).forEach(undo => undo());
  anim.MotionClock();
  assert.strictEqual(world.active, false);
});

test('a loop that starts with no clock mounted says so in development', () => {
  const { anim, world } = load();
  anim.useLoop(2000, 0, true);
  assert.strictEqual(world.warnings.length, 1);
  assert.match(world.warnings[0], /MotionClock/);
});

test('the root layout mounts the clock', () => {
  const layout = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '_layout.tsx'), 'utf8');
  assert.match(layout, /<MotionClock \/>/);
});
