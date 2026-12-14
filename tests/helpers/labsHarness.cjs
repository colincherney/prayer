// Renders Labs screens in Node, with real React, so a test can catch what only shows up when a screen is drawn:
// a screen that throws, text placed straight inside a View (an error on a phone), and sizes or SVG numbers that
// come out as NaN, undefined or negative (which misdraw or crash natively).
//
// How: every file under src/experiments and src/app/labs is loaded for real. React is the real React, rendered with
// react-dom/server, so hooks behave. Everything else is stood in for: react-native and react-native-svg are
// components that check their props and pass their children through; Reanimated runs each animated style once;
// the app's own hooks (pet, quests, theme, events) return fixed, realistic data; anything not listed is a stand-in
// that accepts any use. Effects do not run, so this is each screen's first frame only.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const { createRuntime } = require('./tinyReact.cjs');

const root = path.join(__dirname, '..', '..');
const REAL = ['/src/experiments/', '/src/app/labs/', '/src/components/pets/nookData', '/src/lib/prayerStreak.'];

// ---- a stand-in that accepts any use -------------------------------------------------------------------------------
const EMPTY_LIST = new Set(['map', 'filter', 'slice', 'flatMap', 'concat', 'sort', 'reverse', 'keys', 'values', 'entries', 'split']);
function anything(label, settled = false) {
  const lastName = label.split('.').pop() || '';
  const isComponent = /^[A-Z]/.test(lastName);
  return new Proxy(function () {}, {
    get(_t, k) {
      if (k === Symbol.toPrimitive) return hint => (hint === 'number' ? 0 : '');
      if (k === Symbol.iterator) return function* () {};
      // Awaiting a stand-in gives another one (so `await fetchSomething()` and `.then(({ data }) => ...)` both work).
      if (k === 'then') return settled ? undefined : (done, failed) => Promise.resolve(anything(`${label}.resolved`, true)).then(done, failed);
      if (k === 'catch') return settled ? undefined : () => Promise.resolve(anything(`${label}.resolved`, true));
      if (k === 'finally') return settled ? undefined : f => Promise.resolve(anything(`${label}.resolved`, true)).finally(f);
      if (typeof k === 'symbol' || k === '$$typeof' || k === 'prototype' || k === 'displayName' || k === 'defaultProps' || k === 'contextTypes' || k === 'childContextTypes' || k === 'getDerivedStateFromProps') return undefined;
      if (k === 'length') return 0;
      if (EMPTY_LIST.has(k)) return () => [];
      if (k === 'find' || k === 'at' || k === 'forEach' || k === 'get') return () => undefined;
      if (k === 'some' || k === 'includes' || k === 'has' || k === 'startsWith' || k === 'endsWith') return () => false;
      if (k === 'every') return () => true;
      if (k === 'reduce') return (_f, init) => init;
      if (k === 'join' || k === 'toString' || k === 'trim' || k === 'toLowerCase' || k === 'toUpperCase' || k === 'replace') return () => '';
      if (k === 'valueOf') return () => 0;
      if (k === 'toJSON') return () => null;
      return anything(`${label}.${k}`);
    },
    apply: () => (isComponent ? null : anything(`${label}()`)),
    construct: () => anything(`new ${label}`),
    has: () => false,
    ownKeys: () => ['prototype'],
    getOwnPropertyDescriptor: (t, k) => (k === 'prototype' ? Object.getOwnPropertyDescriptor(t, k) : undefined),
  });
}
const anyModule = name =>
  new Proxy(
    {},
    {
      get: (_t, k) => (k === '__esModule' ? true : typeof k === 'symbol' ? undefined : anything(`${name}.${String(k)}`)),
    },
  );
/** Something whose every method returns itself: FadeIn.duration(200).delay(50), Gesture.Pan().onUpdate(...). */
function chain() {
  const p = new Proxy(function () {}, {
    get: (_t, k) => (typeof k === 'symbol' || k === 'then' || k === '$$typeof' ? undefined : p),
    apply: () => p,
    construct: () => p,
  });
  return p;
}

// ---- checks on what a screen draws ---------------------------------------------------------------------------------
const BAD_TEXT = /NaN|undefined|Infinity|null/;
function flattenStyle(style, out = []) {
  if (!style) return out;
  if (typeof style === 'function') return flattenStyle(style({ pressed: false }), out);
  if (Array.isArray(style)) {
    for (const s of style) flattenStyle(s, out);
    return out;
  }
  if (typeof style === 'object') out.push(style);
  return out;
}
function checkStyle(env, name, style) {
  for (const s of flattenStyle(style)) {
    for (const [key, v] of Object.entries(s)) {
      if (typeof v === 'number') {
        if (!Number.isFinite(v)) env.problem(`<${name}> style ${key} is ${v}`);
        else if (v < 0 && /^(width|height|minWidth|minHeight|maxWidth|maxHeight|borderRadius|borderWidth|fontSize|lineHeight|gap|rowGap|columnGap|flexBasis)$/.test(key)) env.problem(`<${name}> style ${key} is negative (${v})`);
      } else if (typeof v === 'string' && BAD_TEXT.test(v) && key !== 'fontFamily') env.problem(`<${name}> style ${key} is "${v}"`);
      else if (key === 'transform' && Array.isArray(v)) {
        for (const t of v) for (const [tk, tv] of Object.entries(t || {})) if ((typeof tv === 'number' && !Number.isFinite(tv)) || (typeof tv === 'string' && BAD_TEXT.test(tv))) env.problem(`<${name}> transform ${tk} is ${tv}`);
      }
    }
  }
}
function checkSvg(env, name, props) {
  for (const [key, v] of Object.entries({ ...props, ...(props.animatedProps || {}) })) {
    if (key === 'children' || key === 'style' || key === 'animatedProps' || typeof v === 'function' || (v && typeof v === 'object')) continue;
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) env.problem(`<${name}> ${key} is ${v}`);
      else if (v < 0 && /^(width|height|r|rx|ry|strokeWidth|fontSize)$/.test(key)) env.problem(`<${name}> ${key} is negative (${v})`);
    } else if (typeof v === 'string' && /^(d|points|transform|viewBox|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|strokeDasharray|offset)$/.test(key) && BAD_TEXT.test(v)) env.problem(`<${name}> ${key} contains ${BAD_TEXT.exec(v)[0]}: "${v.slice(0, 60)}"`);
  }
  checkStyle(env, name, props.style);
}
/** Text and numbers placed straight inside a view are an error on a phone ("Text strings must be rendered within a <Text>"). */
function checkNoBareText(env, name, children) {
  React.Children.forEach(children, c => {
    if ((typeof c === 'string' && c.trim() !== '') || typeof c === 'number') env.problem(`<${name}> has text straight inside it: "${String(c).slice(0, 40)}"`);
  });
}

// ---- the stand-ins for the libraries -------------------------------------------------------------------------------
function makeMocks(env, R) {
  const kids = c => (typeof c === 'function' ? c({ pressed: false }) : c);
  const view = name =>
    function View(props) {
      checkStyle(env, name, props.style);
      checkStyle(env, name, props.contentContainerStyle);
      const children = kids(props.children);
      checkNoBareText(env, name, children);
      return React.createElement(React.Fragment, null, children);
    };
  const text = name =>
    function Text(props) {
      checkStyle(env, name, props.style);
      return React.createElement(React.Fragment, null, props.children);
    };
  const nothing = () => null;
  const sv = init => {
    let v = init;
    return { get: () => v, set: n => void (v = typeof n === 'function' ? n(v) : n), get value() { return v; }, set value(n) { v = n; } };
  };

  const StyleSheet = { create: s => s, absoluteFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, absoluteFillObject: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, hairlineWidth: 1, flatten: s => Object.assign({}, ...flattenStyle(s)) };
  const listOf = name =>
    function List(props) {
      checkStyle(env, name, props.style);
      checkStyle(env, name, props.contentContainerStyle);
      const part = p => (!p ? null : React.isValidElement(p) ? p : React.createElement(p));
      const data = Array.isArray(props.data) ? props.data : [];
      const rows = data.map((item, index) => React.createElement(React.Fragment, { key: props.keyExtractor ? props.keyExtractor(item, index) : index }, props.renderItem({ item, index, separators: {} })));
      return React.createElement(React.Fragment, null, part(props.ListHeaderComponent), rows.length ? rows : part(props.ListEmptyComponent), part(props.ListFooterComponent));
    };
  const reactNative = new Proxy(
    {
      __esModule: true,
      StyleSheet,
      Platform: { OS: 'ios', Version: 18, select: o => (o.ios !== undefined ? o.ios : o.default) },
      useWindowDimensions: () => ({ width: env.width, height: env.height, fontScale: 1, scale: 3 }),
      Dimensions: { get: () => ({ width: env.width, height: env.height, fontScale: 1, scale: 3 }), addEventListener: () => ({ remove() {} }) },
      PixelRatio: { get: () => 3, roundToNearestPixel: n => n },
      Keyboard: { addListener: () => ({ remove() {} }), dismiss() {} },
      AccessibilityInfo: { isReduceMotionEnabled: async () => env.reduced, isScreenReaderEnabled: async () => false, addEventListener: () => ({ remove() {} }), announceForAccessibility() {} },
      Linking: { openURL: async () => {}, canOpenURL: async () => true },
      Alert: { alert() {}, prompt() {} },
      View: view('View'),
      ScrollView: view('ScrollView'),
      KeyboardAvoidingView: view('KeyboardAvoidingView'),
      Pressable: view('Pressable'),
      TouchableOpacity: view('TouchableOpacity'),
      SafeAreaView: view('SafeAreaView'),
      Modal: props => (props.visible === false ? null : view('Modal')(props)),
      Text: text('Text'),
      TextInput: props => (checkStyle(env, 'TextInput', props.style), null),
      Image: props => (checkStyle(env, 'Image', props.style), null),
      Switch: nothing,
      StatusBar: nothing,
      ActivityIndicator: nothing,
      FlatList: listOf('FlatList'),
    },
    { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : anything(`react-native.${String(k)}`)) },
  );

  const svgTag = name =>
    function SvgTag(props) {
      checkSvg(env, name, props);
      checkNoBareText(env, name, props.children);
      return React.createElement(React.Fragment, null, props.children);
    };
  const svgNames = ['Svg', 'G', 'Path', 'Rect', 'Circle', 'Ellipse', 'Line', 'Polygon', 'Polyline', 'Defs', 'ClipPath', 'LinearGradient', 'RadialGradient', 'Stop', 'Mask', 'Use', 'Symbol', 'Pattern', 'Image'];
  const svg = Object.fromEntries(svgNames.map(n => [n, svgTag(n)]));
  svg.Text = text('Svg.Text');
  svg.TSpan = text('Svg.TSpan');
  svg.default = svg.Svg;
  svg.__esModule = true;

  const first = x => x;
  const Animated = { View: view('Animated.View'), Text: text('Animated.Text'), ScrollView: view('Animated.ScrollView'), Image: reactNative.Image, FlatList: listOf('Animated.FlatList'), createAnimatedComponent: c => c };
  const reanimated = new Proxy(
    {
      __esModule: true,
      default: Animated,
      createAnimatedComponent: c => c,
      useSharedValue: init => R.useState(() => sv(init))[0],
      // Each of these runs its function once, here, so the code inside is exercised and what it returns is checked.
      useAnimatedStyle: f => f(),
      useAnimatedProps: f => f(),
      useDerivedValue: f => sv(f()),
      useAnimatedReaction: (prepare, react) => void react(prepare(), null),
      useAnimatedRef: () => ({ current: null }),
      useReducedMotion: () => env.reduced,
      withTiming: first,
      withSpring: first,
      withDecay: () => 0,
      withDelay: (_d, x) => x,
      withRepeat: first,
      withSequence: (...xs) => xs[xs.length - 1],
      cancelAnimation: () => {},
      interpolate: (v, i, o) => {
        let n = 1;
        while (n < i.length - 1 && v > i[n]) n++;
        const t = (v - i[n - 1]) / (i[n] - i[n - 1]);
        return o[n - 1] + Math.min(1, Math.max(0, t)) * (o[n] - o[n - 1]);
      },
      interpolateColor: (_v, _i, o) => o[0],
      Extrapolation: { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' },
      Easing: chain(),
    },
    // layout animations: FadeIn, SlideInDown, ZoomIn, LinearTransition ...
    { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : chain()) },
  );

  const theme = env.dark
    ? { name: 'Navy', isDark: true, bg: '#0F1A33', bgSoft: '#172645', surface: '#1C2D52', ink: '#EAEFFA', inkSoft: '#BCC9E2', muted: '#7A88A8', line: 'rgba(234,239,250,0.12)', cardDark: '#0A1224', cardDarkInk: '#EAEFFA', accent: '#D4A574', accentInk: '#EAEFFA', accentSoft: '#9F7B54', pillBg: '#1C2D52', pillInk: '#D4A574' }
    : { name: 'Cream', isDark: false, bg: '#F5EFE6', bgSoft: '#EDE5D7', surface: '#FBF7EF', ink: '#1F2A44', inkSoft: '#3A4663', muted: '#8A8470', line: 'rgba(31,42,68,0.10)', cardDark: '#3A4860', cardDarkInk: '#F5EFE6', accent: '#C8643C', accentInk: '#F5EFE6', accentSoft: '#E5B697', pillBg: '#EFE5D2', pillInk: '#A4582C' };

  const categories = ['prayer', 'scripture', 'kindness', 'gratitude'];
  const quests = [0, 1, 2, 3].map(i => ({ id: `q${i}`, slot: `slot${i}`, category: categories[i], tier: 'easy', text: 'Pray for someone who is hard to love.', reading: i === 1 ? ['Psalm 23'] : undefined }));
  quests.push({ id: 'qb', slot: 'bonus', category: 'prayer', tier: 'hard', text: 'Fast from one meal and pray in its place.' });
  const statusOf = q => (q.slot === 'bonus' ? 'new' : quests.indexOf(q) < env.questsDone ? 'done' : quests.indexOf(q) === env.questsDone ? 'active' : 'new');
  const pad = n => String(n).padStart(2, '0');
  const record = make => new Proxy({}, { get: (_t, k) => (typeof k === 'symbol' ? undefined : make(String(k))), has: () => true });

  const mocks = {
    react: R,
    'react-native': reactNative,
    'react-native-svg': svg,
    'react-native-reanimated': reanimated,
    'react-native-worklets': { __esModule: true, scheduleOnRN: () => {}, runOnJS: () => () => {}, runOnUI: () => () => {} },
    'react-native-gesture-handler': { __esModule: true, Gesture: chain(), GestureDetector: p => React.createElement(React.Fragment, null, p.children), GestureHandlerRootView: view('GestureHandlerRootView') },
    'react-native-safe-area-context': { __esModule: true, useSafeAreaInsets: () => ({ top: env.top, bottom: env.bottom, left: 0, right: 0 }), SafeAreaView: view('SafeAreaView') },
    '@react-native-async-storage/async-storage': {
      __esModule: true,
      default: {
        // env.saved, when given, answers for any key not written during the run (what an older build left behind)
        getItem: async k => (k in env.storage ? env.storage[k] : env.saved ? env.saved(k) : null),
        setItem: async (k, v) => void (env.storage[k] = String(v)),
        removeItem: async k => void delete env.storage[k],
        multiGet: async keys => keys.map(k => [k, k in env.storage ? env.storage[k] : env.saved ? env.saved(k) : null]),
        multiSet: async pairs => void pairs.forEach(([k, v]) => (env.storage[k] = String(v))),
        getAllKeys: async () => Object.keys(env.storage),
      },
    },
    // A screen coming into focus runs its focus effect, as it does when you open it.
    'expo-router': { __esModule: true, useFocusEffect: cb => R.useEffect(() => cb(), [cb]), useLocalSearchParams: () => ({}), useRouter: () => anything('router'), router: anything('router'), Stack: Object.assign(() => null, { Screen: () => null }), Link: view('Link') },
    'expo-font': { __esModule: true, useFonts: () => [true, null] },
    'expo-linear-gradient': { __esModule: true, LinearGradient: view('LinearGradient') },
    'expo-keep-awake': { __esModule: true, activateKeepAwakeAsync: async () => {}, deactivateKeepAwake: () => {}, useKeepAwake: () => {} },
    'expo-haptics': { __esModule: true, impactAsync: async () => {}, notificationAsync: async () => {}, selectionAsync: async () => {}, ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Soft: 'soft', Rigid: 'rigid' }, NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' } },
    '@/components/saint/GroupKit': { __esModule: true, PressScale: view('PressScale') },
    '@/components/saint/authHaptics': { __esModule: true, authHaptic: () => {}, softHaptic: () => {}, prayerHaptic: () => {} },
    '@/components/saint/FocusedOnly': { __esModule: true, FocusedOnly: p => React.createElement(React.Fragment, null, p.children) },
    '@/components/saint/theme': { __esModule: true, useTheme: () => ({ theme, name: env.dark ? 'navy' : 'cream' }), useThemedStyles: make => make(theme), mixColors: a => a, FONTS: record(k => `Font-${k}`) },
    '@/components/pets/ScreenPet': { __esModule: true, ScreenPet: p => ((!Number.isFinite(p.size) || p.size <= 0) && env.problem(`<ScreenPet> size is ${p.size}`), null), petFeetOffset: size => 0.86 * ((size * 260) / 240), petHeight: size => (size * 260) / 240 },
    '@/components/pets/LyingPets': { __esModule: true, lyingFeetOffset: size => 0.5 * size, lyingHeight: size => 0.6 * size },
    '@/components/pets/registry': { __esModule: true, Pet: nothing, petStageName: () => 'Fledgling', getPet: () => anything('pet') },
    '@/components/pets/trinketArt': { __esModule: true, TRINKET_ART: record(() => nothing), TRINKET_INFO: record(() => ({ name: 'Pilgrim’s lantern', goal: 'Finish thirty quests.' })) },
    '@/lib/nav': { __esModule: true, router: { push() {}, back() {}, replace() {}, navigate() {}, canGoBack: () => true } },
    '@/lib/pet': {
      __esModule: true,
      XP: { share: 20, prayed: 10, journal: 5, bibleRead: 3, bibleNote: 5, bibleHighlight: 2 },
      XP_PER_LEVEL: 50,
      petProgressFromXp: xp => ({ xp, level: 1 + Math.floor(xp / 50), xpInLevel: xp % 50, stage: 1 }),
      usePetProgress: () => ({ name: 'Pip', petId: 'pip', progress: { xp: 132, level: 3, xpInLevel: 32, stage: 1 }, leveledUp: false, owned: ['pip'], xpByPet: { pip: 132 }, reload: async () => {}, setName() {}, setPetId() {} }),
      usePetChoice: () => ({ petId: 'pip', name: 'Pip', setName() {}, setPetId() {} }),
      savePetName: async () => {},
    },
    '@/lib/quests': {
      __esModule: true,
      CATEGORY_INFO: record(k => ({ label: k, ring: k, color: '#C8643C' })),
      QUEST_XP: record(() => 10),
      MAX_REROLLS: 1,
      localDay: (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      useQuests: () => ({ quests, statusOf, accept: async () => {}, complete: async () => ({ ok: true, xp: 10 }), reroll: async () => true, rerolls: {}, loading: false }),
    },
    '@/lib/trinkets': { __esModule: true, useTrinkets: () => ({ trinkets: [], currentStreak: env.questsDone ? 5 : 0, reload: async () => [] }) },
    '@/lib/auth': { __esModule: true, useAuth: () => ({ session: { user: { id: 'user-1', is_anonymous: true } }, userId: 'user-1', loading: false }) },
    '@/lib/releases': { __esModule: true, useReleases: () => ({ isAvailable: () => true, isDev: false }) },
    '@/lib/winterEvent': { __esModule: true, refreshAllEvents: async () => {}, useEvents: () => (env.event ? { states: { winter: { event: { title: 'The Long Winter', config: {} } } }, liveId: 'winter', today: '2026-12-14', devToday: null } : { states: {}, liveId: null, today: '2026-12-14', devToday: null }) },
    '@/components/winter/winterUi': { __esModule: true, SKINS: record(() => ({ route: '/winter', palLine: 'frostLord', palette: { navy: '#14233F', ice: '#BFE0F2', gold: '#F2C462', cream: '#F2E9D8' } })) },
  };
  return mocks;
}

// ---- the loader ----------------------------------------------------------------------------------------------------
function resolveFile(from, spec) {
  const base = spec.startsWith('@/') ? path.join(root, 'src', spec.slice(2)) : spec.startsWith('.') ? path.join(path.dirname(from), spec) : null;
  if (!base) return null;
  for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) if (fs.existsSync(base + ext) && fs.statSync(base + ext).isFile()) return base + ext;
  return null;
}
const compiled = new Map();
function compile(file) {
  if (!compiled.has(file)) {
    const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      fileName: file,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, jsxFactory: '__h', jsxFragmentFactory: '__F', esModuleInterop: true },
    }).outputText;
    compiled.set(file, new Function('require', 'module', 'exports', '__h', '__F', `${out}\n//# sourceURL=${file.replace(/\\/g, '/')}`));
  }
  return compiled.get(file);
}

/** Timers that do not run by themselves: a test fires them when it wants to see what a screen does next. */
function fakeTimers() {
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval, raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame };
  let id = 0;
  const pending = new Map();
  const add = repeat => (fn, ms, ...args) => {
    pending.set(++id, { fn, args, ms: ms || 0, repeat });
    return id;
  };
  globalThis.setTimeout = add(false);
  globalThis.setInterval = add(true);
  globalThis.clearTimeout = globalThis.clearInterval = i => void pending.delete(i);
  globalThis.requestAnimationFrame = fn => globalThis.setTimeout(fn, 16);
  globalThis.cancelAnimationFrame = globalThis.clearTimeout;
  return {
    /** Run everything that is waiting, once, soonest first. Returns how many ran. */
    fire(onError) {
      const batch = [...pending].sort((a, b) => a[1].ms - b[1].ms);
      let n = 0;
      for (const [key, t] of batch) {
        if (!pending.has(key)) continue; // cancelled by something that ran before it
        if (!t.repeat) pending.delete(key);
        n++;
        try {
          t.fn(...t.args);
        } catch (e) {
          onError(e);
        }
      }
      return n;
    },
    left: () => pending.size,
    clear: () => pending.clear(),
    restore() {
      globalThis.setTimeout = real.setTimeout;
      globalThis.clearTimeout = real.clearTimeout;
      globalThis.setInterval = real.setInterval;
      globalThis.clearInterval = real.clearInterval;
      globalThis.requestAnimationFrame = real.raf;
      globalThis.cancelAnimationFrame = real.caf;
    },
  };
}

/**
 * A fresh copy of the Labs code for one phone and one situation.
 * env: { width, height, top, bottom, dark, reduced, questsDone, event, storage?, tiny? }.
 * With `tiny`, screens run on the small React in tinyReact.cjs, so effects, loading and timers happen: use mount().
 * Without it they are drawn once by the real React: use render().
 */
function makeWorld(env) {
  const problems = [];
  let where = '';
  env.storage = env.storage || {};
  env.problem = msg => {
    const line = `${where}: ${msg}`;
    if (!problems.includes(line)) problems.push(line);
  };
  const short = e => (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e));
  const runtime = env.tiny ? createRuntime(msg => env.problem(msg)) : null;
  const R = runtime ? runtime.api : Object.assign({}, React, { __esModule: true, useSyncExternalStore: (sub, get, server) => React.useSyncExternalStore(sub, get, server || get) });
  R.default = R;
  const mocks = makeMocks(env, R);
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = spec => {
      if (spec in mocks) return mocks[spec];
      const target = resolveFile(file, spec);
      const posix = target ? target.replace(/\\/g, '/') : '';
      if (target && REAL.some(r => posix.includes(r))) return load(target);
      return anyModule(spec);
    };
    compile(file)(req, mod, mod.exports, React.createElement, React.Fragment);
    return mod.exports;
  }

  /** The first frame, drawn by the real React. */
  function render(label, element) {
    where = label;
    const errors = [];
    const realError = console.error;
    console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 300));
    try {
      renderToStaticMarkup(element);
    } catch (e) {
      env.problem(`threw ${short(e)}`);
    } finally {
      console.error = realError;
    }
    for (const e of errors) env.problem(`React reported: ${e}`);
  }

  /**
   * Open a screen and let it run: draw, run effects, let what it loads arrive, fire its timers twice, then leave.
   * Returns the text on screen at the end. Needs a world made with `tiny`.
   */
  async function mount(label, element) {
    where = label;
    const immediate = globalThis.setImmediate;
    const wait = async () => {
      for (let i = 0; i < 8; i++) await new Promise(r => immediate(r));
    };
    const timers = fakeTimers();
    // Whatever fails in the background while this screen is open belongs to this screen. The test runner's own
    // listeners are set aside meanwhile, or the first such failure would end the test and hide the rest.
    const rejected = e => env.problem(`something it started failed: ${short(e)}`);
    const others = ['unhandledRejection', 'uncaughtException'].map(ev => [ev, process.listeners(ev)]);
    for (const [ev] of others) {
      process.removeAllListeners(ev);
      process.on(ev, rejected);
    }
    let text = '';
    try {
      text = runtime.settle(element);
      const arrive = async () => {
        for (let round = 0; round < 8; round++) {
          await wait();
          if (!runtime.isDirty()) return;
          text = runtime.settle(element);
        }
        throw new Error('the screen was still changing after eight rounds of loading');
      };
      await arrive();
      for (let round = 0; round < 2; round++) {
        timers.fire(e => env.problem(`a timer threw ${short(e)}`));
        if (runtime.isDirty()) text = runtime.settle(element);
        await arrive();
      }
    } catch (e) {
      env.problem(`threw ${short(e)}`);
    } finally {
      try {
        runtime.unmount();
      } catch (e) {
        env.problem(`threw while closing ${short(e)}`);
      }
      await wait();
      timers.restore();
      for (const [ev, listeners] of others) {
        process.removeAllListeners(ev);
        for (const l of listeners) process.on(ev, l);
      }
    }
    return text;
  }
  return { load, render, mount, problems, React };
}

/** Run `fn` with the clock fixed at an hour of the day (screens that follow the hour read the time when they draw). */
function atHour(hour, fn) {
  const RealDate = Date;
  const fixed = new RealDate(2026, 11, 14, hour, 20, 0).getTime();
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(fixed);
    }
    static now() {
      return fixed;
    }
  }
  globalThis.Date = FakeDate;
  const back = () => void (globalThis.Date = RealDate);
  let result;
  try {
    result = fn();
  } catch (e) {
    back();
    throw e;
  }
  // an async run keeps the clock fixed until it finishes
  if (result && typeof result.then === 'function') return result.finally(back);
  back();
  return result;
}

module.exports = { makeWorld, atHour, root, anything };
