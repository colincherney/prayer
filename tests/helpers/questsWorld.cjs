// The Quests page on a phone that is not there: for tests that open it, press what is on it and come back tomorrow.
//
//   const w = world({ at: '2027-01-06T09:30', rows: [done('prayer')] });
//   await w.open();            // mounts src/app/quests.tsx, lets it load what it loads
//   w.says();                  // what a screen reader would find on it, in order
//   await w.press(/I did it/); // presses the button with that name, and lets what it started finish
//
// Everything that decides something is the app's real code: the quests and how they are picked, what is saved on the
// phone, the words, the painted parts of the page, the keepsakes and their goals. Stood in for are the libraries, the
// phone itself, and the server, which has the rules of public.complete_quest written out again below
// (supabase/migrations/20261020_quests.sql). The screens run on the small React in tinyReact.cjs.
// A file that is not stood in for and cannot be loaded is an error, so that nothing is left out without anybody noticing.
/* global __dirname */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');

const { createRuntime } = require('./tinyReact.cjs');

const root = path.resolve(__dirname, '..', '..');
const compiled = new Map();
function compile(file) {
  if (!compiled.has(file)) {
    const out = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      fileName: file,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, jsxFactory: '__h', jsxFragmentFactory: '__F', esModuleInterop: true },
    }).outputText;
    compiled.set(file, new Function('require', 'module', 'exports', '__h', '__F', `${out}\n//# sourceURL=${file}`));
  }
  return compiled.get(file);
}
function resolveFile(from, spec) {
  const base = spec.startsWith('@/') ? path.join(root, 'src', spec.slice(2)) : spec.startsWith('.') ? path.join(path.dirname(from), spec) : null;
  if (!base) return null;
  for (const ext of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) if (fs.existsSync(base + ext) && fs.statSync(base + ext).isFile()) return base + ext;
  return null;
}

/** Anything at all: FadeIn.duration(200).delay(50), a picture's helpers. */
function chain() {
  const p = new Proxy(function () {}, { get: (_t, k) => (typeof k === 'symbol' || k === 'then' || k === '$$typeof' ? undefined : p), apply: () => p, construct: () => p });
  return p;
}

const pad = n => String(n).padStart(2, '0');
const dayOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function weekOf(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  return `${t.getUTCFullYear()}-W${pad(Math.ceil(((t - Date.UTC(t.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7))}`;
}

const BAD = /NaN|undefined|Infinity/;
const flat = style => (!style ? [] : Array.isArray(style) ? style.flatMap(flat) : typeof style === 'function' ? flat(style({ pressed: false })) : typeof style === 'object' ? [style] : []);
const wordsIn = children => {
  let out = '';
  React.Children.forEach(children, c => {
    if (typeof c === 'string' || typeof c === 'number') out += String(c);
    else if (React.isValidElement(c)) out += `${wordsIn(c.props.children)}`;
  });
  return out;
};

const USER = '00000000-0000-4000-8000-000000000001';
const NAVY = { name: 'Navy', isDark: true, bg: '#0F1A33', bgSoft: '#172645', surface: '#1C2D52', ink: '#EAEFFA', inkSoft: '#BCC9E2', muted: '#9AA6C0', line: 'rgba(234,239,250,0.12)', cardDark: '#0A1224', cardDarkInk: '#EAEFFA', accent: '#D4A574', accentInk: '#0F1A33', accentSoft: '#9F7B54', pillBg: '#1C2D52', pillInk: '#D4A574' };
const CREAM = { name: 'Cream', isDark: false, bg: '#F5EFE6', bgSoft: '#EDE5D7', surface: '#FBF7EF', ink: '#1F2A44', inkSoft: '#3A4663', muted: '#6E6958', line: 'rgba(31,42,68,0.10)', cardDark: '#3A4860', cardDarkInk: '#F5EFE6', accent: '#A5502F', accentInk: '#F5EFE6', accentSoft: '#E5B697', pillBg: '#EFE5D2', pillInk: '#A4582C' };

/**
 * `at`: the phone's own clock. `rows`: what was finished before (see `done` and `evening` below). `store`: what is kept
 * on the phone. `offline`: nothing gets through. `slow`: what was finished before only arrives with `arrive()`.
 * `guest`: nobody is signed in. `earned`: keepsakes that are yours. `listening`: a screen reader is on.
 */
function world({ page = 'src/app/quests.tsx', at = '2027-01-06T09:30', rows = [], store = {}, offline = false, slow = false, guest = false, xp = 345, stage = 2, earned = [], dark = false, reduced = false, listening = false, width = 390, height = 844, top = 47, bottom = 34, fontScale = 1 } = {}) {
  const problems = [];
  const problem = m => void (problems.includes(m) || problems.push(m));
  const phone = { now: new Date(at).getTime(), storage: { ...store }, online: !offline, focused: true, loops: 0 };
  const log = { went: [], haptics: [], said: [], rpc: [], cloud: [], happy: 0, scrolled: [] };
  const server = { rows: rows.map(r => ({ ...r })), trinkets: [...earned], lantern: false };
  const today = () => dayOf(new Date(phone.now));

  /* ---- the clock and its timers ---- */
  const RealDate = Date;
  class PhoneDate extends RealDate {
    constructor(...args) {
      if (args.length) super(...args);
      else super(phone.now);
    }
    static now() {
      return phone.now;
    }
  }
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval, setImmediate: globalThis.setImmediate };
  let ids = 0;
  const timers = new Map();
  const add = every => (fn, ms = 0, ...args) => {
    timers.set(++ids, { fn, args, due: phone.now + (ms || 0), every: every ? ms || 1 : 0 });
    return ids;
  };
  const clear = id => void timers.delete(id);
  const phoneOn = () => {
    globalThis.Date = PhoneDate;
    globalThis.setTimeout = add(false);
    globalThis.setInterval = add(true);
    globalThis.clearTimeout = clear;
    globalThis.clearInterval = clear;
    globalThis.requestAnimationFrame = fn => globalThis.setTimeout(fn, 16);
    globalThis.cancelAnimationFrame = clear;
  };
  const phoneOff = () => {
    globalThis.Date = RealDate;
    Object.assign(globalThis, real);
  };

  /* ---- the small React, and what is on the screen ---- */
  let nodes = [];
  /** What is only there to be looked at (words in a picture), and whatever wants to know how large it turned out. */
  let pictured = [];
  let measured = [];
  let hidden = 0;
  let inside = 0;
  const runtime = createRuntime(problem, () => {
    nodes = [];
    pictured = [];
    measured = [];
    hidden = 0;
    inside = 0;
  });
  const R = runtime.api;
  const Enter = ({ hide, one }) => void ((hidden += hide ? 1 : 0), (inside += one ? 1 : 0)) ?? null;
  const Leave = ({ hide, one }) => void ((hidden -= hide ? 1 : 0), (inside -= one ? 1 : 0)) ?? null;
  const check = (name, props) => {
    for (const s of [...flat(props.style), ...flat(props.contentContainerStyle)]) {
      for (const [k, v] of Object.entries(s)) {
        if (typeof v === 'number' && !Number.isFinite(v)) problem(`<${name}> style ${k} is ${v}`);
        else if (typeof v === 'number' && v < 0 && /^(width|height|min\w+|max\w+|border\w*Radius|border\w*Width|fontSize|lineHeight|gap)$/.test(k)) problem(`<${name}> style ${k} is negative (${v})`);
        else if (typeof v === 'string' && BAD.test(v)) problem(`<${name}> style ${k} is "${v}"`);
        else if (k === 'transform' && Array.isArray(v)) for (const t of v) for (const [tk, tv] of Object.entries(t || {})) if (typeof tv === 'number' ? !Number.isFinite(tv) : BAD.test(String(tv))) problem(`<${name}> transform ${tk} is ${tv}`);
      }
    }
  };
  const host = name =>
    function Host(props) {
      check(name, props);
      const children = typeof props.children === 'function' ? props.children({ pressed: false }) : props.children;
      if (name !== 'Text') React.Children.forEach(children, c => ((typeof c === 'string' && c.trim()) || typeof c === 'number') && problem(`<${name}> has text straight inside it: "${c}"`));
      const hide = props.accessibilityElementsHidden === true || props.importantForAccessibility === 'no-hide-descendants' || props['aria-hidden'] === true;
      // one thing to a screen reader, whatever is in it
      const one = props.accessible === true || (name === 'Pressable' && props.accessible !== false);
      if (!hidden && !hide) {
        if (one && !inside) nodes.push({ name, props, role: props.accessibilityRole ?? props.role, label: props.accessibilityLabel ?? wordsIn(children), state: props.accessibilityState });
        else if (!one && !inside && props.accessibilityLabel && name !== 'Text') nodes.push({ name, props, role: props.accessibilityRole, label: props.accessibilityLabel, group: true });
        else if (name === 'Text' && !inside && props.accessible !== false) nodes.push({ name, props, role: props.accessibilityRole, label: props.accessibilityLabel ?? wordsIn(children) });
      }
      // (a thing that can be pressed but that nobody can find would be a fault)
      if (name === 'Pressable' && typeof props.onPress === 'function' && (hidden || hide)) problem(`something that can be pressed is hidden from screen readers: "${props.accessibilityLabel ?? wordsIn(children)}"`);
      const ref = props.ref;
      if (ref && typeof ref === 'object') ref.current ??= { scrollTo: o => log.scrolled.push(o), measureInWindow: f => f(0, 0, width, 100), measureLayout() {}, setNativeProps() {} };
      if (hidden && name === 'Text') pictured.push(wordsIn(children));
      if (typeof props.onLayout === 'function') measured.push(props);
      // (the words of a <Text> are its own: one inside another is not a second line)
      const within = one || name === 'Text';
      return React.createElement(React.Fragment, null, React.createElement(Enter, { hide, one: within }), children, React.createElement(Leave, { hide, one: within }));
    };
  const nothing = () => null;

  const appState = new Set();
  const StyleSheet = { create: s => s, absoluteFill: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, hairlineWidth: 1, flatten: s => Object.assign({}, ...flat(s)) };
  const reactNative = new Proxy(
    {
      __esModule: true,
      StyleSheet,
      Platform: { OS: 'ios', Version: 18, select: o => o.ios ?? o.default },
      useWindowDimensions: () => ({ width, height, fontScale, scale: 3 }),
      Dimensions: { get: () => ({ width, height, fontScale, scale: 3 }), addEventListener: () => ({ remove() {} }) },
      PixelRatio: { get: () => 3, getFontScale: () => fontScale, roundToNearestPixel: n => n },
      AppState: { currentState: 'active', addEventListener: (_what, f) => (appState.add(f), { remove: () => void appState.delete(f) }) },
      AccessibilityInfo: { announceForAccessibility() {}, announceForAccessibilityWithOptions() {}, isScreenReaderEnabled: async () => listening, addEventListener: () => ({ remove() {} }) },
      View: host('View'),
      Text: host('Text'),
      ScrollView: host('ScrollView'),
      Pressable: host('Pressable'),
      ActivityIndicator: p => (hidden || nodes.push({ name: 'ActivityIndicator', props: p, role: 'progressbar', label: p.accessibilityLabel ?? '' }), null),
      StatusBar: p => (nodes.push({ name: 'StatusBar', props: p, label: '', quiet: true }), null),
    },
    { get: (t, k) => (k in t || typeof k === 'symbol' ? t[k] : problem(`react-native has no stand-in for ${String(k)}`)) },
  );

  const svgHost = name =>
    function Shape(props) {
      for (const [k, v] of Object.entries({ ...props, ...props.animatedProps })) {
        if (k === 'children' || k === 'style' || (v && typeof v === 'object')) continue;
        if (typeof v === 'number' && !Number.isFinite(v)) problem(`<${name}> ${k} is ${v}`);
        else if (typeof v === 'number' && v < 0 && /^(width|height|r|rx|ry|strokeWidth)$/.test(k)) problem(`<${name}> ${k} is negative (${v})`);
        else if (typeof v === 'string' && /^(d|points|transform|viewBox|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|offset|fill|stroke)$/.test(k) && BAD.test(v)) problem(`<${name}> ${k} has ${BAD.exec(v)[0]} in it`);
      }
      check(name, props);
      phone.shapes = (phone.shapes ?? 0) + 1;
      return React.createElement(React.Fragment, null, props.children);
    };
  const svg = Object.fromEntries(['Svg', 'G', 'Path', 'Rect', 'Circle', 'Ellipse', 'Line', 'Polygon', 'Polyline', 'Defs', 'ClipPath', 'LinearGradient', 'RadialGradient', 'Stop', 'Mask', 'Use', 'Symbol', 'Pattern'].map(n => [n, svgHost(n)]));

  const value = v => ({ get: () => v, set: n => void (v = typeof n === 'function' ? n(v) : n), modify() {}, get value() { return v; }, set value(n) { v = n; } });
  const later = done => typeof done === 'function' && globalThis.setTimeout(() => done(true), 400);
  const Animated = { View: reactNative.View, Text: reactNative.Text, ScrollView: reactNative.ScrollView, createAnimatedComponent: c => c };
  const reanimated = new Proxy(
    {
      __esModule: true,
      default: Animated,
      createAnimatedComponent: c => c,
      useSharedValue: v => R.useState(() => value(v))[0],
      makeMutable: value,
      useAnimatedStyle: f => f(),
      useAnimatedProps: f => f(),
      useDerivedValue: f => value(f()),
      useAnimatedReaction: (prepare, react) => void react(prepare(), null),
      useAnimatedRef: () => R.useRef(null),
      useAnimatedScrollHandler: h => e => (typeof h === 'function' ? h : (h.onScroll ?? (() => {})))(e?.nativeEvent ?? e),
      useReducedMotion: () => reduced,
      scrollTo: (_ref, x, y, animated) => log.scrolled.push({ x, y, animated }),
      withTiming: (to, a, b) => (later(typeof a === 'function' ? a : b), to),
      withSpring: (to, a, b) => (later(typeof a === 'function' ? a : b), to),
      withDelay: (_ms, x) => x,
      withSequence: (...xs) => xs[xs.length - 1],
      withRepeat: () => (problem('something on the page repeats for ever'), 0),
      cancelAnimation: () => {},
      interpolate: (v, i, o) => o[0] + ((v - i[0]) / (i[i.length - 1] - i[0])) * (o[o.length - 1] - o[0]),
      interpolateColor: (_v, _i, o) => o[0],
      runOnJS: f => f,
      runOnUI: f => f,
      Extrapolation: { CLAMP: 'clamp' },
      Easing: chain(),
      ReduceMotion: { System: 'system', Never: 'never', Always: 'always' },
    },
    { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' ? undefined : chain()) },
  );

  /* ---- the server ---- */
  const answer = (data, error = null) => Promise.resolve({ data: error ? null : data, error, count: Array.isArray(data) ? data.length : null });
  const refused = message => answer(null, { message });
  const NO_LINE = { message: 'TypeError: Network request failed' };
  const tables = {
    quest_completions: () => server.rows,
    user_trinkets: () => server.trinkets.map(trinket_id => ({ trinket_id })),
    quest_additions: () => [],
  };
  let arrive = () => {};
  const arrived = slow ? new Promise(ok => (arrive = ok)) : null;
  const from = table => {
    const now = () => (phone.online ? answer((tables[table]?.() ?? []).map(r => ({ ...r }))) : answer(null, NO_LINE));
    const q = new Proxy(
      {},
      {
        get: (_t, k) => {
          if (k === 'then') return (ok, no) => (arrived && table === 'quest_completions' ? arrived.then(now) : now()).then(ok, no);
          return typeof k === 'symbol' ? undefined : () => q;
        },
      },
    );
    return q;
  };
  /** public.complete_quest, as it stands in the database. */
  const completeQuest = ({ p_quest_id, p_category, p_tier, p_day }) => {
    if (guest) return refused('not_signed_in');
    const mine = server.rows;
    let [worth, steps, rewarded] = [0, 0, false];
    if (p_category === 'journey') {
      if (!/^j:\d{4}-W\d{2}$/.test(p_quest_id)) return refused('bad_quest');
      if (mine.some(r => r.day === p_day && r.category === 'journey')) return refused('already_done_today');
      steps = mine.filter(r => r.quest_id === p_quest_id).length + 1;
      if (steps > 5) return refused('journey_complete');
      worth = steps === 5 ? 85 : 5;
      rewarded = steps === 5;
    } else {
      if (!['prayer', 'scripture', 'service', 'daily'].includes(p_category)) return refused('bad_category');
      if (!/^([psfl]:\d{1,3}|g:\d{1,9})$/.test(p_quest_id)) return refused('bad_quest');
      if (p_tier === 'n' ? mine.some(r => r.day === p_day && r.category === p_category && r.tier === 'n') : mine.some(r => r.day === p_day && r.category !== 'journey' && r.tier !== 'n')) return refused('already_done_today');
      worth = { n: 10, A: 30, S: 60 }[p_tier];
      if (!worth) return refused('bad_tier');
    }
    mine.push({ quest_id: p_quest_id, category: p_category, tier: p_tier, xp: worth, day: p_day });
    return answer({ xp: worth, journey_steps: steps, rewarded });
  };
  const supabase = {
    from,
    rpc: (name, args) => {
      log.rpc.push([name, args]);
      if (!phone.online) return answer(null, NO_LINE);
      if (name === 'complete_quest') return completeQuest(args);
      if (name === 'earn_trinket') return server.trinkets.push(args.p_trinket), answer(null);
      return answer(null);
    },
  };

  /* ---- the app around the page ---- */
  const session = guest ? null : { user: { id: USER, is_anonymous: true } };
  const auth = { session, loading: false };
  const startXp = xp - server.rows.reduce((n, r) => n + r.xp, 0);
  const petListeners = new Set();
  let counted = xp;
  const pet = { petId: 'lamb', name: 'Pip' };
  const focusListeners = new Set();
  const useFocused = () => R.useSyncExternalStore(f => (focusListeners.add(f), () => focusListeners.delete(f)), () => phone.focused);
  const theme = dark ? NAVY : CREAM;
  const FONTS = { display: 'D', displaySemi: 'DS', displayItalic: 'DI', body: 'B', bodyMed: 'BM', bodySemi: 'BS', bodyBold: 'BB' };

  const mocks = {
    react: R,
    'react-native': reactNative,
    'react-native-svg': { __esModule: true, default: svg.Svg, ...svg, Text: reactNative.Text },
    'react-native-reanimated': reanimated,
    'react-native-worklets': { __esModule: true, scheduleOnRN: (f, ...a) => void f(...a), scheduleOnUI: (f, ...a) => void f(...a) },
    'react-native-safe-area-context': { __esModule: true, useSafeAreaInsets: () => ({ top, bottom, left: 0, right: 0 }), SafeAreaView: reactNative.View },
    '@react-native-async-storage/async-storage': {
      __esModule: true,
      default: {
        getItem: async k => phone.storage[k] ?? null,
        setItem: async (k, v) => void (phone.storage[k] = String(v)),
        removeItem: async k => void delete phone.storage[k],
        multiGet: async ks => ks.map(k => [k, phone.storage[k] ?? null]),
      },
    },
    'expo-router': {
      __esModule: true,
      useFocusEffect: cb => {
        const on = useFocused();
        R.useEffect(() => (on ? cb() : undefined), [cb, on]);
      },
      useIsFocused: useFocused,
      usePathname: () => '/quests',
      useLocalSearchParams: () => ({}),
    },
    '@/lib/nav': { __esModule: true, router: { push: to => void log.went.push(to), back: () => void log.went.push('back') } },
    '@/lib/supabase': { __esModule: true, supabase },
    '@/lib/auth': { __esModule: true, useAuth: () => auth },
    '@/lib/releases': { __esModule: true, useReleases: () => R.useState(() => ({ isReleased: () => true }))[0] },
    '@/lib/cloudProgress': { __esModule: true, saveToCloud: (key, v) => void log.cloud.push([key, v]), saveEntryToCloud() {}, useCloudVersion: () => 0 },
    '@/lib/localCache': { __esModule: true, LOCAL_KEYS: new Proxy({}, { get: (_t, k) => (typeof k === 'symbol' ? undefined : String(k)) }), readLocal: () => undefined, readForUser: () => undefined, writeLocal: async () => {}, writeForUser() {} },
    '@/lib/launch': { __esModule: true, afterLaunch: f => (f(), () => {}) },
    '@/lib/prayerHistory': { __esModule: true, fetchOfferedPrayerHistory: async () => ({ data: [] }) },
    '@/lib/review': { __esModule: true, happyMoment: () => void log.happy++ },
    '@/lib/say': { __esModule: true, say: t => void log.said.push(t), useSay: t => R.useEffect(() => void (t && log.said.push(t)), [t]) },
    '@/games/reward': { __esModule: true, finishedToday() {}, feedWaiting() {} },
    '@/lib/pet': {
      __esModule: true,
      XP_PER_LEVEL: 50,
      usePetProgress: () => {
        const now = R.useSyncExternalStore(f => (petListeners.add(f), () => petListeners.delete(f)), () => counted);
        const reload = R.useCallback(async () => {
          if (!phone.online) return;
          counted = startXp + server.rows.reduce((n, r) => n + r.xp, 0);
          petListeners.forEach(f => f());
        }, []);
        return { ...pet, progress: { xp: now, level: 1 + Math.floor(now / 50), xpInLevel: now % 50, stage }, reload };
      },
    },
    '@/components/pets/registry': { __esModule: true, petStageName: () => 'Little Lamb' },
    '@/components/pets/PilgrimPets': { __esModule: true, PilgrimPet: p => (Number.isFinite(p.size) && p.size > 0 ? null : problem(`<PilgrimPet> size is ${p.size}`)) ?? null },
    '@/components/pets/Trinket': { __esModule: true, RARITY_COLOR: { common: '#8FC6A9', rare: '#6E9BEA', epic: '#B98AF0', legendary: '#F2C462' }, TrinketArt: nothing },
    '@/components/pets/anim': {
      __esModule: true,
      keyframe: (_p, _s, v) => v[0],
      useLoop: (_ms, _delay, on, rest = 0) => {
        R.useEffect(() => {
          if (!on) return;
          phone.loops++;
          return () => void phone.loops--;
        }, [on]);
        return R.useState(() => value(rest))[0];
      },
      useMotionTime: () => R.useState(() => value(0))[0],
      useMotionEnabled: on => useFocused() && !!on && !reduced,
      useOnShow: useFocused,
      SmoothMotion: R.createContext(false),
      pauseBackgroundMotion: () => {},
    },
    '@/components/pets/Fx': { __esModule: true, Fx: p => p.children ?? null, SoftGlow: nothing, TwinkleDot: nothing, SmoothMotion: R.createContext(false) },
    '@/components/pets/LayeredSvg': { __esModule: true, LayeredSvg: svg.Svg },
    '@/components/saint/GroupKit': {
      __esModule: true,
      PressScale: ({ haptic = 'press', onPress, scaleTo: _s, ...p }) => React.createElement(reactNative.Pressable, { ...p, onPress: onPress && (e => (haptic && log.haptics.push(haptic), onPress(e))) }),
    },
    '@/components/saint/HapticPressable': { __esModule: true, Pressable: ({ haptic = 'select', onPress, ...p }) => React.createElement(reactNative.Pressable, { ...p, onPress: onPress && (e => (haptic && log.haptics.push(haptic), onPress(e))) }) },
    '@/components/saint/authHaptics': { __esModule: true, authHaptic: k => void log.haptics.push(k), softHaptic: () => void log.haptics.push('soft'), prayerHaptic: () => void log.haptics.push('prayer') },
    '@/components/saint/BiblePassageReader': {
      __esModule: true,
      BiblePassageReader: ({ references, onClose }) => React.createElement(reactNative.Pressable, { accessibilityRole: 'button', accessibilityLabel: `READER OPEN: ${references.join(' + ')}`, onPress: onClose }),
    },
    '@/components/saint/Icons': new Proxy({ __esModule: true }, { get: (t, k) => (k in t || typeof k === 'symbol' ? t[k] : nothing) }),
    '@/components/saint/PageLoader': { __esModule: true, PageLoader: p => React.createElement(reactNative.ActivityIndicator, { accessibilityLabel: p.accessibilityLabel ?? 'Loading' }) },
    '@/components/saint/SafeArea': { __esModule: true, SafeAreaView: reactNative.View },
    '@/components/saint/theme': {
      __esModule: true,
      FONTS,
      useTheme: () => ({ name: dark ? 'navy' : 'cream', theme }),
      useThemedStyles: make => make(theme),
      mixColors: a => a,
    },
    '@/components/saint/useFonts': { __esModule: true, useSaintFonts: () => true },
    '@/games/ui': { __esModule: true, GF: { medium: 'GM', semi: 'GS', bold: 'GB' }, useGameFonts: () => true, useGameColors: () => ({ main: '#8A6BB0', ink: '#6A4B90', wash: 'rgba(138,107,176,0.16)', on: '#FFFFFF' }) },
    '@/experiments/safety': { __esModule: true, ExperimentBoundary: p => p.children },
  };

  /* ---- loading the real files ---- */
  const cache = new Map();
  function load(file) {
    const full = path.resolve(root, file);
    if (cache.has(full)) return cache.get(full).exports;
    if (full.endsWith('.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(full, 'utf8')) };
    const mod = { exports: {} };
    cache.set(full, mod);
    const need = spec => {
      if (spec in mocks) return mocks[spec];
      const target = resolveFile(full, spec);
      if (!target) throw new Error(`${path.relative(root, full)} needs ${spec}, which this test has no stand-in for`);
      // (the same module by another road: './theme' from beside it)
      const alias = `@/${path.relative(path.join(root, 'src'), target).replace(/\\/g, '/').replace(/(\/index)?\.tsx?$/, '')}`;
      return alias in mocks ? mocks[alias] : load(target);
    };
    compile(full)(need, mod, mod.exports, React.createElement, React.Fragment);
    return mod.exports;
  }

  /* ---- using it ---- */
  let element = null;
  const breathe = async () => {
    for (let i = 0; i < 12; i++) await new Promise(r => real.setImmediate(r));
  };
  /** Draws until nothing changes: what was asked for has arrived, and what has come has been measured. */
  async function settle() {
    for (let round = 0; round < 14; round++) {
      runtime.settle(element);
      await breathe();
      if (!runtime.isDirty()) return;
    }
    problem('the page was still changing after fourteen rounds');
  }
  async function inPhone(what) {
    phoneOn();
    const others = process.listeners('unhandledRejection');
    process.removeAllListeners('unhandledRejection');
    const failed = e => problem(`something it started failed: ${e?.stack ?? e}`);
    process.on('unhandledRejection', failed);
    try {
      const out = await what();
      await settle();
      return out;
    } finally {
      process.removeListener('unhandledRejection', failed);
      others.forEach(l => process.on('unhandledRejection', l));
      phoneOff();
    }
  }
  /** Lets time pass: every timer that comes due runs, in order. */
  const wait = ms =>
    inPhone(async () => {
      const until = phone.now + ms;
      for (let n = 0; n < 2000; n++) {
        const next = [...timers].filter(([, t]) => t.due <= until).sort((a, b) => a[1].due - b[1].due)[0];
        if (!next) break;
        const [id, t] = next;
        phone.now = Math.max(phone.now, t.due);
        if (t.every) t.due += t.every;
        else timers.delete(id);
        t.fn(...t.args);
        await settle();
      }
      phone.now = until;
    });
  const listed = () => nodes.filter(n => !n.quiet && (n.label || n.role));
  const find = what => listed().filter(n => n.role && n.name === 'Pressable' && (typeof what === 'string' ? n.label === what : what.test(n.label)));

  return {
    problems,
    phone,
    log,
    server,
    load,
    today,
    /** Where the two games on the road keep what they keep. */
    keys: { manna: load('src/games/manna/rules.ts').KEEP.today, crossroads: load('src/games/saved.ts').keyOf('crossroads'), played: load('src/games/saved.ts').keyOf('played') },
    arrive: () => inPhone(async () => arrive()),
    nodes: () => nodes,
    open: async make => {
      await inPhone(async () => {
        element = React.createElement(make ? () => make(load) : load(page).default);
      });
      return wait(600);
    },
    wait,
    settle: () => inPhone(async () => {}),
    /** Every line a screen reader would find, in the order of the page. */
    says: () => listed().map(n => `${n.role ? `[${n.role}] ` : ''}${n.label}${n.state?.disabled ? ' (off)' : ''}`),
    text: () => listed().map(n => n.label).join('\n'),
    buttons: () => listed().filter(n => n.name === 'Pressable'),
    has: what => find(what).length,
    press: async (what, { wait: ms = 600, nth = 0 } = {}) => {
      const hits = find(what);
      if (!hits[nth]) throw new Error(`there is nothing to press called ${what}. On the page:\n${listed().filter(n => n.name === 'Pressable').map(n => n.label).join('\n')}`);
      const { props } = hits[nth];
      if (props.disabled) throw new Error(`${what} cannot be pressed now`);
      await inPhone(() => void props.onPress({ nativeEvent: {} }));
      if (ms) await wait(ms);
    },
    /** The words in the picture: what the pal says on its slip of paper, while it can be seen. */
    pictured: () => pictured,
    /** The phone lays the places out, one under the other, each so tall. */
    layOut: async (tall = 340) => {
      for (let round = 0; round < 3; round++) {
        await inPhone(async () => {
          let y = 0;
          for (const { style, onLayout } of measured) {
            if (flat(style).some(s => s.width === width)) {
              const h = flat(style).find(s => s.height)?.height ?? tall;
              onLayout({ nativeEvent: { layout: { x: 0, y, width, height: h } } });
              y += h;
            }
          }
        });
      }
    },
    /** Somebody opens another page on top, and comes back. */
    leave: () => inPhone(async () => void ((phone.focused = false), focusListeners.forEach(f => f()))),
    back: async () => {
      await inPhone(async () => void ((phone.focused = true), focusListeners.forEach(f => f())));
      await wait(600);
    },
    /** The app is put away and opened again at another time. */
    reopen: async when => {
      await inPhone(async () => void ((phone.now = new RealDate(when).getTime()), appState.forEach(f => f('active'))));
      await wait(600);
    },
    close: () => inPhone(async () => void ((element = null), runtime.unmount())),
    running: () => ({ loops: phone.loops, timers: timers.size }),
  };
}

/** A quest finished before: on `day`, or on the day the tests mostly play on. */
const done = (category, day = '2027-01-06', tier = 'n') => ({ quest_id: `${category[0] === 'd' ? 'l' : category[0] === 's' ? (category === 'scripture' ? 's' : 'f') : 'p'}:1`, category, tier, xp: { n: 10, A: 30, S: 60 }[tier], day });
/** An evening of the week's journey. */
const evening = day => ({ quest_id: `j:${weekOf(new Date(`${day}T12:00:00`))}`, category: 'journey', tier: 'n', xp: 5, day });

module.exports = { world, done, evening, root, USER };
