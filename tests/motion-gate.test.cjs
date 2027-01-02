// The gate every endless animation asks before it moves (useMotionEnabled in src/components/pets/anim.ts), and the
// one clock that whole layers of drifting things read (useMotionTime). For battery: nothing may move on a tab nobody
// is looking at, behind a full-screen moment, with the app put away, or under Reduce Motion.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = path.join(__dirname, '..', 'src');

/** Loads anim.ts with stand-ins, with the focus, Reduce Motion and app state set by hand. */
function load(start = 'active') {
  const world = { now: 1000, focused: true, reduce: false, frame: null, active: null, app: null, listeners: 0, changes: 0 };
  const appState = { currentState: start, addEventListener: (_event, fn) => { world.listeners++; world.app = fn; return { remove() {} }; } };
  world.appState = appState;
  const mutable = v => ({ get: () => v, set: n => { v = n; } });
  const mocks = {
    'expo-router': { useIsFocused: () => world.focused },
    react: {
      createContext: v => ({ current: v }),
      useContext: ctx => ctx.current,
      useEffect: fn => { world.undo = fn(); },
      useSyncExternalStore: (subscribe, get) => {
        subscribe(() => { world.changes++; });
        return get();
      },
    },
    'react-native': {
      Platform: { OS: 'ios' },
      AppState: appState,
    },
    'react-native-reanimated': {
      makeMutable: mutable,
      useSharedValue: mutable,
      useDerivedValue: fn => ({ get: fn }),
      useReducedMotion: () => world.reduce,
      useFrameCallback: fn => { world.frame = fn; return { setActive: on => { world.active = on; } }; },
    },
    'react-native-worklets': { scheduleOnUI: (fn, ...args) => fn(...args) },
  };
  const js = ts.transpileModule(fs.readFileSync(path.join(SRC, 'components', 'pets', 'anim.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'performance', '__DEV__', js)(name => mocks[name], mod, mod.exports, { now: () => world.now }, false);
  return { anim: mod.exports, world };
}

test('things move only when wanted, on the showing screen, without Reduce Motion', () => {
  const { anim, world } = load();
  assert.strictEqual(anim.useMotionEnabled(true), true);
  assert.strictEqual(anim.useMotionEnabled(false), false);
  world.focused = false;
  assert.strictEqual(anim.useMotionEnabled(true), false, 'another tab is showing');
  world.focused = true;
  world.reduce = true;
  assert.strictEqual(anim.useMotionEnabled(true), false, 'Reduce Motion is on');
  assert.strictEqual(anim.useOnShow(), true, 'the screen is still on show under Reduce Motion');
});

test('putting the app away stops everything, and a system sheet over it does not', () => {
  const { anim, world } = load();
  assert.strictEqual(anim.useMotionEnabled(true), true);
  const before = world.changes;
  world.app('inactive');
  assert.strictEqual(anim.useMotionEnabled(true), true, 'Control Center is only half over the app');
  assert.strictEqual(world.changes, before);
  world.app('background');
  assert.ok(world.changes > before, 'the loops are told');
  assert.strictEqual(anim.useMotionEnabled(true), false);
  assert.strictEqual(anim.useOnShow(), false);
  world.app('active');
  assert.strictEqual(anim.useMotionEnabled(true), true);
  assert.strictEqual(world.listeners, 1, 'one listener for the whole app, however many loops ask');
});

test('an app started in the background (by a notification) starts out still', () => {
  const { anim } = load('background');
  assert.strictEqual(anim.useMotionEnabled(true), false);
});

test('an iPhone that says background while the app is still opening does not leave everything frozen', () => {
  const { anim, world } = load('background');
  world.appState.currentState = 'active'; // before anything on screen asked, so no change is announced to it
  assert.strictEqual(anim.useMotionEnabled(true), true);
});

test('a full-screen moment stops what is behind it, whatever the app state does meanwhile', () => {
  const { anim, world } = load();
  anim.useMotionEnabled(true);
  anim.pauseBackgroundMotion(true);
  assert.strictEqual(anim.useMotionEnabled(true), false);
  world.app('background');
  world.app('active');
  assert.strictEqual(anim.useMotionEnabled(true), false, 'the moment is still up');
  anim.pauseBackgroundMotion(false);
  assert.strictEqual(anim.useMotionEnabled(true), true);
});

test('a drifting layer moves 60 times a second at most and carries on from where it paused', () => {
  const { anim, world } = load();
  anim.MotionClock();
  const time = anim.useMotionTime(true);
  let seen = time.get();
  let moves = 0;
  const play = seconds => {
    for (let i = 0; i < 120 * seconds; i++) {
      world.now += 1000 / 120;
      world.frame({ timestamp: world.now - 500 });
      if (time.get() !== seen) moves++;
      seen = time.get();
    }
  };
  play(2);
  assert.ok(Math.abs(moves - 120) <= 2, `moved ${moves} times in 2s on a 120Hz screen`);
  assert.ok(Math.abs(seen - 2000) < 25, `2s in, it read ${seen}`);
  // the screen goes out of view for a minute
  world.undo();
  const paused = time.get();
  assert.ok(Math.abs(paused - 2000) < 25);
  world.now += 60000;
  world.frame({ timestamp: world.now - 500 });
  assert.strictEqual(time.get(), paused, 'it moved while nobody was looking');
});

test('every file with an endless loop asks the gate', () => {
  // These two stop by themselves: the hourglass's sand runs only during the sit you started, and the evolution moment
  // is a full-screen card outside the navigator that cancels its glow when it closes.
  const ALLOWED = new Set(['app/labs/hourglass.tsx', 'components/winter/EvolutionMoment.tsx']);
  const missing = [];
  const walk = dir => {
    for (const name of fs.readdirSync(dir)) {
      const file = path.join(dir, name);
      if (fs.statSync(file).isDirectory()) walk(file);
      else if (/\.tsx?$/.test(name) && name !== 'longWayHomeHtml.ts') {
        const code = fs.readFileSync(file, 'utf8');
        const rel = path.relative(SRC, file).split(path.sep).join('/');
        if (!/withRepeat\(/.test(code) || ALLOWED.has(rel)) continue;
        if (!/useMotionEnabled\(|useOnShow\(/.test(code) || !/cancelAnimation\(/.test(code)) missing.push(rel);
      }
    }
  };
  walk(SRC);
  assert.deepStrictEqual(missing, [], 'these loops keep running out of sight: use useMotionEnabled, and cancelAnimation when it turns false');
});

test('what covers a whole page lets the page behind it rest', () => {
  const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');
  // the Bible reader is a Modal: the page under it does not lose the focus, so somebody has to tell it
  assert.match(read('components/saint/BiblePassageReader.tsx'), /<InFront on>\s*<Modal visible/, 'people read in it for minutes, over a page full of moving things');
  // in the journal, writing and reading are drawn over the list, so neither the focus nor InFront knows of them
  const journal = read('app/biography.tsx');
  assert.match(journal, /<Resting on=\{view !== 'list'\}>\s*<ScrollView/);
  assert.match(journal, /<Resting on=\{pastDesk\}>\s*<JournalDesk/);
});

test('slow fades go by the shared clock, not by every frame of the screen', () => {
  for (const [file, names] of [['app/labs/island.tsx', ['Twinkles', 'Water']], ['app/labs/sky.tsx', ['Pulse']], ['app/pair.tsx', ['PrayingPhase']]]) {
    const code = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const name of names) {
      const from = code.search(new RegExp(`(function|const) ${name}\\b`)), body = code.slice(from, from + 1500).split(/\n\}\)?;?\n/)[0];
      assert.match(body, /useLoop\(/, `${file}: ${name}`);
      assert.doesNotMatch(body, /withRepeat\(/, `${file}: ${name}`);
    }
  }
});
