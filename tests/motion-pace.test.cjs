// Slow things are moved less often than quick ones (paceFor in src/components/pets/anim.ts). This plays every drifting
// piece of every room, the dust on Home, the snow and stars, and every loop a drawing can have, and measures what
// somebody could see of it: how far a thing ever is from where it ought to be, just before it is moved again.
// TABLE=1 prints how many moves a second each room's ambience takes, against 60 for every piece.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');

const SRC = path.join(__dirname, '..', 'src');
/** Half a point, and a little under a tenth of the way from nothing to solid. */
const STEP = 0.58;
const FADE = 0.085;

const run = (file, mocks) => {
  const js = ts.transpileModule(fs.readFileSync(path.join(SRC, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', '__DEV__', js)(name => mocks[name] ?? assert.fail(`${file} now needs ${name}`), mod, mod.exports, false);
  return mod.exports;
};
const nothing = () => ({});
const value = v => ({ get: () => v, set() {} });
const anim = run('components/pets/anim.ts', {
  react: React,
  'expo-router': { useIsFocused: () => true },
  'react-native': { Platform: { OS: 'ios' }, AppState: { currentState: 'active' } },
  'react-native-reanimated': { makeMutable: value },
  'react-native-worklets': {},
});

/** A clock the test turns: `ms` is the moment, and a loop reads how far round it is. */
const moment = { ms: 0 };
const asked = [];
const phone = {
  react: { ...React, default: React, useState: first => [first && typeof first === 'object' && 'height' in first ? { width: 390, height: 844 } : first, nothing], useMemo: make => make(), useContext: c => c._currentValue, useEffect: nothing },
  'expo-router': { useIsFocused: () => true },
  'react-native': { StyleSheet: { create: s => s, absoluteFill: {} }, View: 'View' },
  'react-native-svg': new Proxy({ __esModule: true, default: 'Svg' }, { get: (t, k) => t[k] ?? k }),
  'react-native-reanimated': {
    __esModule: true, default: { View: 'Animated.View', createAnimatedComponent: c => c }, Easing: {},
    useAnimatedStyle: fn => ({ fn }), useAnimatedProps: fn => ({ fn }), useReducedMotion: () => false, useSharedValue: value,
    interpolate: (x, from, to) => {
      for (let i = 1; i < from.length; i++) if (x <= from[i] || i === from.length - 1) return to[i - 1] + ((x - from[i - 1]) / (from[i] - from[i - 1])) * (to[i] - to[i - 1]);
    },
  },
  '@/components/pets/anim': {
    ...anim,
    useMotionEnabled: on => on,
    Resting: ({ children }) => children,
    useMotionTime: (_on, pace = 60) => ({ pace, get: () => moment.ms }),
    useLoop: (ms, _delay, _on, _rest, pace, still) => {
      const loop = { pace, ms, still, get: () => (((moment.ms % ms) + ms) % ms) / ms };
      asked.push(loop);
      return loop;
    },
  },
};
phone['./anim'] = phone['@/components/pets/anim'];
phone['./petMotion'] = { PetMotion: React.createContext(true) };
phone['./svgSplit'] = { markArt: nothing, markLive: nothing, markMover: nothing };
// The dust borrows CarryOn from the stars and snow.
Object.defineProperty(phone, './SceneParticles', { get: () => run('components/saint/SceneParticles.tsx', phone) });

/** Everything in a tree, with the components opened. */
function* inside(node) {
  if (Array.isArray(node)) for (const n of node) yield* inside(n);
  else if (React.isValidElement(node)) {
    yield node;
    yield* inside(typeof node.type === 'function' ? node.type(node.props) : node.props.children);
  }
}
/** The pieces in it that move: who is asking, and what it looks like at a moment. */
function movingParts(tree) {
  const parts = [];
  for (const el of inside(tree)) {
    if (typeof el.type !== 'function') continue;
    // A mote of dust has a loop of its own: it is the first thing it asks for.
    asked.length = 0;
    const drawn = el.props.time || el.props.clock || el.props.mote ? el.type(el.props) : null;
    const clock = el.props.time ?? el.props.clock ?? (el.props.mote ? asked[0] : null);
    if (!clock) continue;
    const style = [drawn.props.style].flat().find(s => s?.fn);
    parts.push({ pace: clock.pace, look: ms => { moment.ms = ms; return style.fn(); }, size: el.props.piece?.size ?? 8, round: el.props.piece?.duration ?? (el.props.mote ? el.props.mote.duration + el.props.mote.delay : clock.ms) });
  }
  return parts;
}
/** How far apart two looks are: in points at the edge of the piece, and in fade. */
function apart(a, b, size) {
  const read = look => Object.assign({ translateX: 0, translateY: 0, rotate: 0, scale: 1 }, ...(look.transform ?? []));
  const [p, q] = [read(a), read(b)];
  const turn = (Math.abs(parseFloat(p.rotate) - parseFloat(q.rotate)) * Math.PI) / 180;
  return { fade: Math.abs(a.opacity - b.opacity), way: Math.hypot(p.translateX - q.translateX, p.translateY - q.translateY) + (Math.min(turn, 2 * Math.PI - turn) + Math.abs(p.scale - q.scale)) * (size / 2) };
}
function check(parts, who) {
  for (const { pace, look, size, round } of parts) {
    assert.ok([60, 30, 15].includes(pace), `${who} moves ${pace} times a second`);
    if (pace === 60) continue;
    for (let i = 1; i <= 500; i++) {
      const ms = 1e6 + (round * i) / 500;
      const [shown, due] = [look(ms - 1000 / pace), look(ms)];
      // Where a round starts anew (a ring on the water) a piece jumps by itself, at any pace.
      const own = apart(look(ms - 1000 / 60), due, size);
      if (own.fade > FADE || apart(shown, look(ms - 1000 / 60), size).fade > FADE) continue;
      const { way, fade } = apart(shown, due, size);
      assert.ok(fade <= FADE, `${who}: a fade steps by ${fade.toFixed(3)} at ${pace} a second`);
      if (Math.min(shown.opacity ?? 1, due.opacity ?? 1) > 0.03) assert.ok(way <= STEP, `${who}: a piece steps ${way.toFixed(2)} points at ${pace} a second`);
    }
  }
}
/** What is sent to the phone in a second: a piece that can't be seen, and says only that, sends nothing. */
const sends = parts => parts.reduce((sum, { pace, look, round }) => {
  let seen = 0;
  for (let i = 0; i < 200; i++) if (look(1e6 + (round * i) / 200).transform) seen++;
  return sum + (pace * seen) / 200;
}, 0);

const { PageAmbience } = run('components/saint/PageAmbience.tsx', phone);
const ROOMS = [...fs.readFileSync(path.join(SRC, 'components/saint/PageAmbience.tsx'), 'utf8').split('const AMBIENCE')[1].split('\n};')[0].matchAll(/^ {2}(\w+): \[/gm)].map(m => m[1]);

test('in every room, nothing in the page\'s ambience can be seen to step', () => {
  assert.ok(ROOMS.length >= 24, `only found ${ROOMS.length} rooms`);
  for (const name of ROOMS) check(movingParts(PageAmbience({ name })), name);
});

test('and it never costs more than moving every piece 60 times a second, and mostly less', () => {
  const rows = ROOMS.map(room => {
    const parts = movingParts(PageAmbience({ name: room }));
    return { room, pieces: parts.length, before: parts.length * 60, now: Math.round(sends(parts)) };
  });
  if (process.env.TABLE) console.table(rows);
  for (const { room, before, now } of rows) assert.ok(now <= before, `${room}: ${now} a second, where it was ${before}`);
  const sum = key => rows.reduce((n, r) => n + r[key], 0);
  // (Falling leaves and rising embers really need 60. What is saved is saved on stars, mists, clouds and wandering lights.)
  assert.ok(sum('now') < 0.8 * sum('before'), `${sum('now')} in all, where it was ${sum('before')}`);
  for (const starry of ['navy', 'stars', 'm2027jul']) {
    const { now, before } = rows.find(r => r.room === starry);
    assert.ok(now < 0.45 * before, `${starry}: ${now} a second, where it was ${before}`);
  }
});

test('the dust on Home: no mote steps, and the ones that wait send nothing', () => {
  const { DustMotes } = run('components/saint/DustMotes.tsx', phone);
  const parts = movingParts(DustMotes({ count: 26 }));
  assert.strictEqual(parts.length, 26);
  check(parts, 'dust');
  const now = sends(parts);
  if (process.env.TABLE) console.log(`dust on Home: 26 motes, ${Math.round(now)} moves a second, where it was 1560`);
  assert.ok(now < 780, `${now} moves a second, where it was 1560`);
});

test('snow stays quick, stars and drifting mists are slow, and none of them steps', () => {
  const { SnowFall, Twinkles, DriftLayer } = run('components/saint/SceneParticles.tsx', phone);
  const snow = movingParts(SnowFall({ flakes: [[0.2, 2, 0.1], [0.7, 3, 0.6]] }));
  assert.deepStrictEqual(snow.map(p => p.pace), [60, 60]);
  for (const duration of [2200, 2600, 4000]) {
    const stars = movingParts(Twinkles({ stars: [[0.2, 0.1, 2, 0.1]], duration }));
    assert.deepStrictEqual(stars.map(p => p.pace), [15]);
    check(stars, `stars of ${duration}`);
  }
  for (const [reach, duration, breathe] of [[26, 28000], [-24, 36000, [0.6, 1]], [-18, 24000, [0.4, 0.9]]]) {
    asked.length = 0;
    const layer = DriftLayer({ children: null, reach, duration, breathe });
    const style = [layer.props.style].flat().find(s => s.fn);
    assert.strictEqual(asked[0].pace, 15);
    check([{ pace: 15, size: 0, round: duration, look: ms => { moment.ms = ms; return style.fn(); } }], `mist of ${duration}`);
  }
});

test('no loop in a drawing steps at the pace it is given, and its still stretches really are still', () => {
  const fx = run('components/pets/Fx.tsx', { ...phone, react: { ...phone.react, useContext: c => c === anim.SmoothMotion ? false : c._currentValue } });
  const kinds = [...fs.readFileSync(path.join(SRC, 'components/pets/Fx.tsx'), 'utf8').split('} satisfies Record<string, Preset>')[0].matchAll(/^ {2}(\w+): \{ dur: \d+, stops/gm)].map(m => m[1]);
  assert.ok(kinds.length > 200, `only found ${kinds.length} loops`);
  const count = { 15: 0, 30: 0, 'as its surroundings': 0, 'with still stretches': 0 };
  for (const kind of kinds) {
    const el = fx.Fx({ kind });
    if (typeof el.type !== 'function') continue; // switched off altogether
    asked.length = 0;
    const look = el.type(el.props).props.animatedProps.fn;
    const [{ pace, ms, still }] = asked;
    count[pace ?? 'as its surroundings']++;
    if (still) count['with still stretches']++;
    const at = p => { moment.ms = p * ms; return look(); };
    // a spot 100 units from the point it turns about
    const way = (a, b) => Math.hypot((a.translateX ?? 0) - (b.translateX ?? 0), (a.translateY ?? 0) - (b.translateY ?? 0))
      + ((Math.abs((a.rotation ?? 0) - (b.rotation ?? 0)) * Math.PI) / 180 + Math.max(...['scale', 'scaleX', 'scaleY'].map(k => Math.abs((a[k] ?? 1) - (b[k] ?? 1))))) * 100;
    for (let p = 1000 / (pace ?? 30) / ms; pace && p < 1; p += 0.002) {
      const [shown, due] = [at(p - 1000 / pace / ms), at(p)];
      assert.ok(Math.abs((shown.opacity ?? 1) - (due.opacity ?? 1)) <= FADE, `${kind} fades in steps at ${pace}`);
      if (Math.min(shown.opacity ?? 1, due.opacity ?? 1) > 0.03) assert.ok(way(shown, due) <= STEP, `${kind} steps ${way(shown, due).toFixed(2)} at ${pace}`);
    }
    for (let i = 0; still && i < still.length; i += 2) {
      const first = at(still[i]);
      for (const part of [0.01, 0.3, 0.5, 0.8, 0.99]) {
        const later = at(still[i] + (still[i + 1] - still[i]) * part);
        if (first.opacity === 0) assert.ok(later.opacity < 1e-9, `${kind} can be seen in a stretch that is skipped`);
        else assert.ok(Object.keys(first).every(k => Math.abs(first[k] - later[k]) < 1e-9), `${kind} moves in a stretch that is skipped`);
      }
    }
  }
  if (process.env.TABLE) console.log('loops in Fx by pace:', JSON.stringify(count));
  assert.ok(count[15] > 50);
});
