// Renders Labs screens in Node, with real React, so a test can catch what only shows up when a screen is drawn:
// a screen that throws, text placed straight inside a View (an error on a phone), and sizes or SVG numbers that
// come out as NaN, undefined or negative (which misdraw or crash natively).
//
// How: every file under src/experiments and src/app/labs is loaded for real. React is the real React, rendered with
// react-dom/server, so hooks behave. Everything else is stood in for: react-native and react-native-svg are
// components that check their props and pass their children through; Reanimated runs each animated style once;
// the app's own hooks (pet, quests, theme, events) return fixed, realistic data; anything not listed is a stand-in
// that accepts any use. render() draws a first frame with the real React (no effects). mount() opens the screen on
// the small React in tinyReact.cjs, which does run effects, and can then type, press and drag everything on it.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const { onAPhone, ownLayer, TOP, turnsInDepth } = require('./phoneLayout.cjs');
const { createRuntime } = require('./tinyReact.cjs');

const root = path.join(__dirname, '..', '..');
const REAL = ['/src/experiments/', '/src/app/labs/', '/src/games/', '/src/app/games/', '/src/components/pets/nookData', '/src/lib/prayerStreak.'];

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

/** The words inside an element, for naming a button that has no accessibility label. */
function wordsIn(children, depth = 0) {
  let out = '';
  if (depth > 4) return out;
  React.Children.forEach(children, c => {
    if (typeof c === 'string' || typeof c === 'number') out += String(c);
    else if (React.isValidElement(c) && c.props) out += wordsIn(c.props.children, depth + 1);
  });
  return out;
}

const WAY_OUT = 'the back button on a sheet';
/** Everything a finger (or the phone itself) can do to this element is noted, so a test can do it. */
function noteTouch(env, name, props, children) {
  const touch = { nativeEvent: { locationX: 10, locationY: 10, pageX: 10, pageY: 10 } };
  if (!props.disabled) {
    const label = String(props.accessibilityLabel || wordsIn(children) || name).slice(0, 60);
    if (typeof props.onPress === 'function') {
      env.touch.presses.push({
        label,
        press: () => {
          if (typeof props.onPressIn === 'function') props.onPressIn(touch);
          const result = props.onPress(touch);
          if (typeof props.onPressOut === 'function') props.onPressOut(touch);
          return result;
        },
      });
    }
    if (typeof props.onLongPress === 'function') env.touch.presses.push({ label: `${label} (held)`, press: () => props.onLongPress(touch) });
  }
  // the hardware back button on a sheet
  if (name === 'Modal' && typeof props.onRequestClose === 'function') env.touch.presses.push({ label: WAY_OUT, press: () => props.onRequestClose() });
  // what the phone does by itself once the element is on screen
  if (typeof props.onLayout === 'function') env.touch.autos.push({ of: env.here(), what: 'laid out', run: () => props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: env.width, height: Math.round(env.height * 0.4) } } }) });
  if (typeof props.onContentSizeChange === 'function') env.touch.autos.push({ of: env.here(), what: 'content measured', run: () => props.onContentSizeChange(env.width, env.height * 2) });
}

/**
 * Stand-ins for react-native-gesture-handler's builders that remember their callbacks, so a test can drag.
 * A pan is dragged up and to the left, let go, then down and to the right, as two separate drags.
 */
function makeGestures(env) {
  const HOOKS = ['onBegin', 'onStart', 'onUpdate', 'onChange', 'onEnd', 'onFinalize', 'onTouchesDown', 'onTouchesMove', 'onTouchesUp', 'onTouchesCancelled'];
  const make = kind => () => {
    const hooks = {};
    const g = new Proxy(
      { kind, hooks, parts: null },
      {
        get(t, k) {
          if (k in t) return t[k];
          if (typeof k === 'symbol') return undefined;
          if (HOOKS.includes(k)) return f => ((hooks[k] = f), g);
          return () => g; // activeOffsetY, minDistance, enabled, hitSlop ...
        },
      },
    );
    return g;
  };
  const compose = (...parts) => ({ kind: 'group', hooks: {}, parts });
  const flat = g => (!g ? [] : g.parts ? g.parts.flatMap(flat) : [g]);
  const at = (dx, dy, vx, vy, cx, cy) => ({ x: 160 + dx, y: 300 + dy, absoluteX: 160 + dx, absoluteY: 300 + dy, translationX: dx, translationY: dy, changeX: cx, changeY: cy, velocityX: vx, velocityY: vy, numberOfPointers: 1, state: 4, handlerTag: 1 });
  const drag = (g, sx, sy) => () => {
    const h = g.hooks;
    const call = (name, ...args) => typeof h[name] === 'function' && h[name](...args);
    call('onBegin', at(0, 0, 0, 0, 0, 0));
    call('onStart', at(0, 0, 0, 0, 0, 0));
    let last = [0, 0];
    for (const step of [12, 60, 140, 260]) {
      const now = [sx * step * 0.4, sy * step];
      const e = at(now[0], now[1], sx * 300, sy * 900, now[0] - last[0], now[1] - last[1]);
      call('onUpdate', e);
      call('onChange', e);
      last = now;
    }
    call('onEnd', at(last[0], last[1], sx * 300, sy * 900, 0, 0), true);
    call('onFinalize', at(last[0], last[1], 0, 0, 0, 0), true);
  };
  const tap = g => () => {
    const h = g.hooks;
    const call = (name, ...args) => typeof h[name] === 'function' && h[name](...args);
    call('onBegin', at(0, 0, 0, 0, 0, 0));
    call('onStart', at(0, 0, 0, 0, 0, 0));
    call('onEnd', at(0, 0, 0, 0, 0, 0), true);
    call('onFinalize', at(0, 0, 0, 0, 0, 0), true);
  };
  const Detector = props => {
    if (env.touch) {
      for (const g of flat(props.gesture)) {
        if (g.kind === 'Pan' || g.kind === 'Fling' || g.kind === 'Pinch' || g.kind === 'Rotation') {
          env.touch.presses.push({ label: `drag up (${g.kind})`, press: drag(g, -1, -1) });
          env.touch.presses.push({ label: `drag down (${g.kind})`, press: drag(g, 1, 1) });
        } else env.touch.presses.push({ label: `gesture (${g.kind})`, press: tap(g) });
      }
    }
    return React.createElement(React.Fragment, null, props.children);
  };
  const Gesture = { Pan: make('Pan'), Tap: make('Tap'), LongPress: make('LongPress'), Fling: make('Fling'), Pinch: make('Pinch'), Rotation: make('Rotation'), Native: make('Native'), Manual: make('Manual'), Hover: make('Hover'), Race: compose, Simultaneous: compose, Exclusive: compose };
  return { Gesture, GestureDetector: Detector };
}

/**
 * What the app's servers would answer. env.data is 'full' (a person who has used the app for a while), 'empty'
 * (a first day) or 'offline' (every request fails). Times are counted back from now.
 */
function makeData(env) {
  const mode = env.data || 'empty';
  const offline = mode === 'offline';
  const full = mode === 'full';
  const ago = (days, hours = 0) => new Date(Date.now() - days * 86400000 - hours * 3600000).toISOString();
  const netError = () => Object.assign(new Error('Network request failed'), { code: '' });
  const WORDS = [
    'Please pray for my mother, who goes in for surgery on Thursday morning.',
    'I lost my job last week and I am afraid of what comes next.',
    'Thank you, Lord. My brother came home after three years away.',
    'For my daughter, who is finding it hard to make friends at her new school.',
    'I have been angry with God for months. Pray that I can pray again.',
    'For peace in my marriage. We are both tired.',
    'A very long request that keeps going so that cards and lanterns have to cope with a lot of words: for my grandfather in the hospital, for the nurses on the night shift, for my aunt who is driving six hours to be there, for my cousins who have not spoken in years, and for me, because I do not know how to be strong for all of them at once and I am running out of ways to say it.',
    'Help.',
    'For everyone who is alone tonight.',
    'For a friend who has stopped believing, and for patience while I wait with him.',
  ];
  const TOPICS = ['family', 'health', 'work', 'grief', 'gratitude', 'faith', 'relationships', 'other'];
  const requests = full ? WORDS.map((text, i) => ({ id: `${String(i).padStart(8, '0')}-aaaa-4bbb-8ccc-0000000000${String(10 + i)}`, category: TOPICS[i % TOPICS.length], prayedCount: [0, 1, 4, 12, 37, 2, 108, 0, 5, 9][i], text })) : [];
  // prayers offered: 47 over the last twelve days, some today, so the streak is alive and one window is finished
  const offered = full ? Array.from({ length: 47 }, (_, i) => ({ prayer_id: `p${i}`, created_at: ago(Math.floor(i / 4), i % 4) })) : [];
  const mine = full
    ? [
        { id: 'm1', text: WORDS[0], createdAt: ago(1), status: 'active', prayedCount: 6, reflections: [{ id: 'r1', content: 'Praying with you tonight.', createdAt: ago(0, 3) }], updates: [], groupName: null },
        { id: 'm2', text: WORDS[2], createdAt: ago(9), status: 'answered', prayedCount: 31, reflections: [], updates: [{ id: 'u1', kind: 'answered', note: 'He is home.', visibility: 'public', createdAt: ago(2) }], groupName: 'Tuesday circle' },
        { id: 'm3', text: WORDS[6], createdAt: ago(40), status: 'progress', prayedCount: 0, reflections: [], updates: [], groupName: null },
        { id: 'm4', text: WORDS[7], createdAt: ago(200), status: 'setback', prayedCount: 2, reflections: [], updates: [], groupName: null },
      ]
    : [];
  const stats = full ? { offered: 47, offeredThisWeek: 21, shared: 4, answered: 1, prayersReceived: 39, notesSent: 3, notesReceived: 1 } : { offered: 0, offeredThisWeek: 0, shared: 0, answered: 0, prayersReceived: 0, notesSent: 0, notesReceived: 0 };
  const group = (id, name, n, open, about) => ({ id, name, description: about, is_public: open, group_members: [{ count: n }] });
  const groups = full
    ? [group('g-1', 'Tuesday circle', 6, false, 'We meet after work.'), group('g-2', 'A group with a much longer name than fits on one door', 1, true, null), group('g-3', 'Night watch', 240, true, 'Anyone awake.'), group('g-4', 'Mothers', 12, true, '')]
    : [];
  const tables = {
    prayer_interactions: () => offered,
    group_members: () => groups.slice(0, 2).map(g => ({ group_id: g.id, groups: g })),
    groups: () => groups,
  };
  const answer = rows => (offline ? { data: null, error: netError(), count: null } : { data: rows, error: null, count: Array.isArray(rows) ? rows.length : null });
  const from = table => {
    const state = { one: false };
    const q = new Proxy(state, {
      get(t, k) {
        if (k === 'then') {
          return (done, failed) => {
            const rows = table in tables ? tables[table]() : [];
            return Promise.resolve(answer(t.one ? (rows[0] ?? null) : rows)).then(done, failed);
          };
        }
        if (typeof k === 'symbol') return undefined;
        if (k === 'single' || k === 'maybeSingle') return () => ((t.one = true), q);
        return () => q; // select, eq, in, order, limit, gte ...
      },
    });
    return q;
  };
  const supabase = {
    from,
    rpc: async name => answer(name === 'join_group' ? 'g-3' : name === 'complete_quest' ? { ok: true, xp: 10 } : null),
    functions: { invoke: async () => (offline ? { data: null, error: netError() } : { data: { ok: true, id: 'new-1' }, error: null }) },
    auth: { getSession: async () => ({ data: { session: { user: { id: 'user-1', is_anonymous: true } } }, error: null }), getUser: async () => ({ data: { user: { id: 'user-1', is_anonymous: true } }, error: null }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) },
    channel: () => {
      const c = { on: () => c, subscribe: () => c, unsubscribe: async () => {}, send: async () => {} };
      return c;
    },
    removeChannel: async () => {},
    getChannels: () => [],
    // (nobody ever answers on it: the rooms themselves are played in games-party.test.cjs)
    realtime: { connect() {}, disconnect: async () => {}, isConnected: () => false, onHeartbeat() {}, sendHeartbeat: async () => {}, setAuth: async () => {}, pendingHeartbeatRef: null },
  };
  const failIfOffline = () => {
    if (offline) throw netError();
  };
  const TRINKETS = ['firstLightCandle', 'olivewoodRosary', 'mustardSeedJar', 'pilgrimLantern', 'shepherdBell', 'starOfBethlehem'];
  const RARITY = ['common', 'common', 'common', 'rare', 'epic', 'legendary'];
  const trinkets = mode === 'empty' ? TRINKETS.map(id => ({ id, earned: false, honor: false, quest: false, progress: [0, 7] })) : TRINKETS.map((id, i) => ({ id, earned: i < 3, honor: i === 4, quest: i === 3, progress: i === 3 ? [12, 30] : i === 5 ? [3, 3] : undefined }));
  return {
    supabase,
    trinkets,
    trinketInfo: id => ({ name: `Keepsake ${id}`, rarity: RARITY[Math.max(0, TRINKETS.indexOf(id))] || 'common', goal: 'Pray 7 days in a row', sound: 'Amen!' }),
    modules: {
      '@/lib/supabase': { __esModule: true, supabase },
      '@/lib/prayerFeed': {
        __esModule: true,
        startPrayerFeed: () => ({ start: '00000000-0000-4000-8000-000000000000', wrapped: false }),
        fetchPrayerFeedPage: async () => (failIfOffline(), { requests, next: null }),
        fetchVigilHistory: async () => (failIfOffline(), { requests: requests.slice(0, 6), prayedIds: new Set(requests.slice(0, 4).map(r => r.id)) }),
      },
      '@/lib/prayerHistory': {
        __esModule: true,
        PRAYER_PAGE_SIZE: 20,
        fetchOfferedPrayerHistory: () => from('prayer_interactions'),
        fetchPrayerHistory: async () => (failIfOffline(), { prayers: mine, total: mine.length }),
        fetchPrayerStats: async () => (failIfOffline(), stats),
      },
      '@/lib/safety': { __esModule: true, isReportedContentHidden: (_kind, id) => full && String(id).endsWith('19'), hideReportedContent: async () => {} },
      '@/lib/localCache': { __esModule: true, LOCAL_KEYS: new Proxy({}, { get: (_t, k) => (typeof k === 'symbol' ? undefined : `local.${String(k)}`) }), readLocal: () => undefined, readForUser: () => undefined, writeLocal: async () => {}, writeForUser() {}, clearLocal: async () => {}, preloadLocal: async () => {} },
    },
  };
}

// ---- the stand-ins for the libraries -------------------------------------------------------------------------------
function makeMocks(env, R) {
  const data = makeData(env);
  const gestures = makeGestures(env);
  const kids = c => (typeof c === 'function' ? c({ pressed: false }) : c);
  /** What the element around this one leaves it to go by on a phone (phoneLayout.cjs). */
  const Around = R.createContext(TOP);
  const usePlace = (name, props) => {
    const flat = s => Object.assign({}, ...flattenStyle(s));
    const around = R.useContext(Around);
    const style = flat(props.style);
    const scroll = /ScrollView$/.test(name);
    const { me, wrong } = onAPhone(around, style, { scroll, horizontal: props.horizontal, content: flat(props.contentContainerStyle) });
    const who = `<${name}>${props.accessibilityLabel ? ` "${String(props.accessibilityLabel).slice(0, 40)}"` : ''}`;
    if (wrong) env.problem(`${who} has ${wrong}`);
    const turns = turnsInDepth(style);
    if (turns && !around.layer) env.problem(`${who} turns in depth among its neighbours: give it a box of its own (collapsable={false})`);
    // (something to press is one thing to a screen reader, and that alone makes it a layer)
    const button = /Press|Touchable/.test(name) && props.accessible !== false;
    const layer = scroll || button || ownLayer(style, props);
    // And nothing flat is in that box with it, or the two would cut through each other there. (The letter in Labs folds
    // over its own paper, and every part of it turns towards you and not through anything.)
    const box = around.box ?? {};
    if (turns) box.turns = who;
    else if (layer || style.backgroundColor) box.flat = who;
    if (box.turns && box.flat && !/letter\.tsx/.test(env.where())) env.problem(`${box.turns} turns in depth in one box with ${box.flat}`);
    return { ...me, layer, box: layer ? {} : box };
  };
  const view = name =>
    function View(props) {
      const me = usePlace(name, name === 'Modal' ? { style: { position: 'absolute', inset: 0 } } : props);
      checkStyle(env, name, props.style);
      checkStyle(env, name, props.contentContainerStyle);
      const children = kids(props.children);
      checkNoBareText(env, name, children);
      // Anything that can be pressed is noted, so a test can press it.
      if (env.touch) noteTouch(env, name, props, children);
      return React.createElement(Around.Provider, { value: me }, children);
    };
  const text = name =>
    function Text(props) {
      checkStyle(env, name, props.style);
      return React.createElement(React.Fragment, null, props.children);
    };
  const Pressed = view('PressScale');
  /** How many of them were taken away is counted: a button that only looks different now should still be the same one. */
  const PressScale = props => {
    R.useEffect(() => () => void env.gone.PressScale++, []);
    return React.createElement(Pressed, props);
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
      Platform: { OS: env.os || 'ios', Version: 18, select: o => (o[env.os || 'ios'] !== undefined ? o[env.os || 'ios'] : o.default) },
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
      TextInput: props => {
        checkStyle(env, 'TextInput', props.style);
        const label = String(props.accessibilityLabel || props.placeholder || 'text').slice(0, 60);
        if (env.touch && props.editable !== false && typeof props.onChangeText === 'function') env.touch.inputs.push({ label, value: props.value, type: props.onChangeText });
        if (env.touch && props.editable !== false && typeof props.onSubmitEditing === 'function') env.touch.presses.push({ label: `return key in "${label}"`, press: () => props.onSubmitEditing({ nativeEvent: { text: String(props.value ?? '') } }) });
        return null;
      },
      Image: props => (checkStyle(env, 'Image', props.style), null),
      Switch: props => {
        if (env.touch && !props.disabled && typeof props.onValueChange === 'function') env.touch.presses.push({ label: `switch ${String(props.accessibilityLabel || '')}`.trim(), press: () => props.onValueChange(!props.value) });
        return null;
      },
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
      if (env.touch && typeof props.onPress === 'function') noteTouch(env, `Svg.${name}`, props, null);
      return React.createElement(React.Fragment, null, props.children);
    };
  const svgNames = ['Svg', 'G', 'Path', 'Rect', 'Circle', 'Ellipse', 'Line', 'Polygon', 'Polyline', 'Defs', 'ClipPath', 'LinearGradient', 'RadialGradient', 'Stop', 'Mask', 'Use', 'Symbol', 'Pattern', 'Image', 'SvgXml'];
  const svg = Object.fromEntries(svgNames.map(n => [n, svgTag(n)]));
  svg.Text = text('Svg.Text');
  svg.TSpan = text('Svg.TSpan');
  svg.default = svg.Svg;
  svg.__esModule = true;

  const finish = done => {
    if (typeof done === 'function' && env.tiny) setTimeout(() => done(true), 300);
  };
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
      // The value jumps to where it is going. What the screen asked to happen when the animation finishes is put
      // on a timer, as on a phone it comes later; a test that fires timers runs it.
      withTiming: (to, config, done) => (finish(typeof config === 'function' ? config : done), to),
      withSpring: (to, config, done) => (finish(typeof config === 'function' ? config : done), to),
      withDecay: (_config, done) => (finish(done), 0),
      withDelay: (_d, x) => x,
      withRepeat: (x, times, _reverse, done) => (times > 0 && finish(done), x),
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
  const place = q => quests.findIndex(x => x.id === q.id);
  const statusOf = q => (q.slot === 'bonus' ? 'new' : place(q) < env.questsDone ? 'done' : place(q) === env.questsDone ? 'active' : 'new');
  const pad = n => String(n).padStart(2, '0');
  const record = make => new Proxy({}, { get: (_t, k) => (typeof k === 'symbol' ? undefined : make(String(k))), has: () => true });

  // With env.unstable, every app hook hands back brand-new objects, lists and functions each time it is called: the
  // worst a hook may do. A screen whose effect depends on getting the very same object back, and sets state, then
  // re-draws for ever, which is how "Maximum update depth exceeded" happens on a phone.
  const fresh = v => {
    if (!env.unstable) return v;
    if (Array.isArray(v)) return v.map(fresh);
    if (typeof v === 'function') return (...args) => v(...args);
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fresh(x)]));
    return v;
  };
  const hook = make => () => fresh(make());

  const mocks = {
    react: R,
    'react-native': reactNative,
    'react-native-svg': svg,
    'react-native-reanimated': reanimated,
    // Going back to the ordinary thread really calls the function, so what a gesture or a finished animation sets off is run.
    'react-native-worklets': { __esModule: true, scheduleOnRN: (fn, ...args) => void fn(...args), scheduleOnUI: (fn, ...args) => void fn(...args), runOnJS: fn => (...args) => void fn(...args), runOnUI: fn => (...args) => void fn(...args) },
    'react-native-gesture-handler': { __esModule: true, Gesture: gestures.Gesture, GestureDetector: gestures.GestureDetector, GestureHandlerRootView: view('GestureHandlerRootView') },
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
    'expo-router': { __esModule: true, useFocusEffect: cb => R.useEffect(() => cb(), [cb]), useIsFocused: () => env.focused !== false, usePathname: () => env.path || '/labs', useLocalSearchParams: () => ({}), useRouter: () => anything('router'), router: anything('router'), Stack: Object.assign(() => null, { Screen: () => null }), Link: view('Link') },
    'expo-font': { __esModule: true, useFonts: () => [true, null] },
    'expo-linear-gradient': { __esModule: true, LinearGradient: view('LinearGradient') },
    'expo-keep-awake': { __esModule: true, activateKeepAwakeAsync: async () => {}, deactivateKeepAwake: async () => {}, useKeepAwake: () => {} },
    'expo-haptics': { __esModule: true, impactAsync: async () => {}, notificationAsync: async () => {}, selectionAsync: async () => {}, ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy', Soft: 'soft', Rigid: 'rigid' }, NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' } },
    '@/components/saint/GroupKit': { __esModule: true, PressScale },
    // The app's own Bible, with the place it was opened at and the way back. It is a page of its own over the one that
    // opened it: while it is there, nothing under it can be touched.
    '@/components/saint/BiblePassageReader': {
      __esModule: true,
      BiblePassageReader: ({ references, onClose, backLabel = 'Back to Quests' }) => {
        if (!Array.isArray(references) || !references.length) env.problem(`the Bible was opened at no place: ${JSON.stringify(references)}`);
        if (env.touch) env.touch.presses.length = env.touch.inputs.length = 0;
        const { Modal, Pressable, Text } = reactNative;
        return React.createElement(Modal, { onRequestClose: onClose }, React.createElement(Text, null, references.join(', ')), React.createElement(Pressable, { accessibilityLabel: backLabel, onPress: onClose }, React.createElement(Text, null, backLabel)));
      },
    },
    '@/components/saint/authHaptics': { __esModule: true, authHaptic: () => {}, softHaptic: () => {}, prayerHaptic: () => {} },
    // Sound and haptic settings (src/lib/sounds.ts): everything on, and a screen's own music button plays.
    '@/lib/sounds': {
      __esModule: true,
      playSound: () => {},
      setMusicBlocked: () => {},
      hapticsAllowed: () => true,
      useSoundSettings: hook(() => ({ effects: true, music: true, haptics: true, quiet: [] })),
      useScreenMusic: hook(() => ({ playing: env.musicOff !== true, toggle() {} })),
    },
    '@/components/saint/FocusedOnly': { __esModule: true, FocusedOnly: p => React.createElement(React.Fragment, null, p.children) },
    '@/components/saint/theme': { __esModule: true, useTheme: hook(() => ({ theme, name: env.dark ? 'navy' : 'cream' })), useThemedStyles: make => make(theme), mixColors: a => a, relativeLuminance: hex => (parseInt(String(hex).slice(1, 3), 16) * 0.2126 + parseInt(String(hex).slice(3, 5), 16) * 0.7152 + parseInt(String(hex).slice(5, 7), 16) * 0.0722) / 255 || 0, FONTS: record(k => `Font-${k}`) },
    '@/components/pets/ScreenPet': { __esModule: true, ScreenPet: p => ((!Number.isFinite(p.size) || p.size <= 0) && env.problem(`<ScreenPet> size is ${p.size}`), null), petFeetOffset: size => 0.86 * ((size * 260) / 240), petHeight: size => (size * 260) / 240, PopHearts: nothing },
    // The app's one clock (src/components/pets/anim.ts). Here a loop stands still part-way round, or at its rest when it
    // is off, so whatever is drawn from it is drawn and checked.
    '@/components/pets/anim': {
      __esModule: true,
      keyframe: (p, stops, vals) => {
        if (p <= stops[0]) return vals[0];
        for (let i = 0; i < stops.length - 1; i++) {
          if (p <= stops[i + 1]) {
            const t = (p - stops[i]) / (stops[i + 1] - stops[i]);
            return vals[i] + (vals[i + 1] - vals[i]) * ((1 - Math.cos(Math.PI * t)) / 2);
          }
        }
        return vals[vals.length - 1];
      },
      useLoop: (_ms, _delay, on, rest = 0) => R.useState(() => sv(on ? 0.3 : rest))[0],
      useMotionEnabled: on => !!on && !env.reduced && env.focused !== false,
      useOnShow: () => env.focused !== false,
      useMotionTime: on => R.useState(() => sv(on ? 300 : 0))[0],
      pauseBackgroundMotion: () => {},
      sway: p => (1 - Math.cos(p * 2 * Math.PI)) / 2,
      stillStretches: () => null,
      InFront: p => React.createElement(React.Fragment, null, p.children),
      Resting: p => React.createElement(React.Fragment, null, p.children),
      MotionClock: () => null,
      SmoothMotion: React.createContext(false),
    },
    '@/components/pets/LyingPets': { __esModule: true, lyingFeetOffset: size => 0.5 * size, lyingHeight: size => 0.6 * size },
    '@/components/pets/registry': { __esModule: true, Pet: nothing, petStageName: () => 'Fledgling', getPet: () => anything('pet') },
    '@/components/pets/trinketArt': { __esModule: true, TRINKET_ART: record(() => nothing), TRINKET_INFO: record(id => data.trinketInfo(id)) },
    '@/components/pets/Trinket': {
      __esModule: true,
      RARITY_COLOR: { common: '#8FC6A9', rare: '#6E9BEA', epic: '#B98AF0', legendary: '#F2C462' },
      TrinketArt: p => ((!Number.isFinite(p.size) || p.size <= 0) && env.problem(`<TrinketArt> size is ${p.size}`), null),
      TapTrinket: p => React.createElement(React.Fragment, null, p.children),
    },
    ...data.modules,
    // The same methods as expo-router's router, and nothing more.
    '@/lib/nav': { __esModule: true, router: { push() {}, back() {}, replace() {}, navigate() {}, dismiss() {}, dismissAll() {}, dismissTo() {}, setParams() {}, prefetch() {}, canGoBack: () => true, canDismiss: () => true } },
    '@/lib/pet': {
      __esModule: true,
      XP: { share: 20, prayed: 10, journal: 5, bibleRead: 3, bibleNote: 5, bibleHighlight: 2 },
      XP_PER_LEVEL: 50,
      petProgressFromXp: xp => ({ xp, level: 1 + Math.floor(xp / 50), xpInLevel: xp % 50, stage: 1 }),
      usePetProgress: hook(() => ({ name: 'Pip', petId: 'pip', progress: { xp: 132, level: 3, xpInLevel: 32, stage: 1 }, leveledUp: false, owned: ['pip'], xpByPet: { pip: 132 }, reload: async () => {}, setName() {}, setPetId() {} })),
      usePetChoice: hook(() => ({ petId: 'pip', name: 'Pip', setName() {}, setPetId() {} })),
      savePetName: async () => {},
    },
    '@/lib/quests': {
      __esModule: true,
      CATEGORY_INFO: record(k => ({ label: k, ring: k, color: '#C8643C' })),
      QUEST_XP: record(() => 10),
      MAX_REROLLS: 1,
      localDay: (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      // statusOf goes by the quest's id, so it still answers when the quests are fresh copies
      useQuests: hook(() => ({ quests, statusOf, accept: async () => {}, complete: async () => ({ ok: true, xp: 10 }), reroll: async () => true, rerolls: {}, loading: false })),
    },
    '@/lib/trinkets': { __esModule: true, useTrinkets: hook(() => ({ trinkets: data.trinkets, claim: async () => true, reload: async () => data.trinkets, info: Object.fromEntries(data.trinkets.map(t => [t.id, data.trinketInfo(t.id)])), currentStreak: env.questsDone ? 5 : 0 })) },
    // The app's Bible. With no connection the passage does not arrive, as on a phone in a tunnel.
    '@/lib/biblePassages': {
      __esModule: true,
      fetchBiblePassages: async refs => {
        if (env.data === 'offline') throw new Error('Network request failed');
        return refs.map(ref => ({
          key: `${ref}:1`,
          title: ref,
          book: 'John',
          chapter: 15,
          partial: true,
          data: [
            { number: 3, text: 'Now ye are clean through the word which I have spoken unto you.', inReading: false },
            { number: 4, text: 'Abide in me, and I in you. As the branch cannot bear fruit of itself, except it abide in the vine; no more can ye, except ye abide in me.', inReading: true },
            { number: 5, text: 'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.', inReading: true },
            { number: 6, text: 'Yea, amen.', inReading: true },
          ],
        }));
      },
    },
    '@/lib/bibleVersion': {
      __esModule: true,
      BIBLE_VERSIONS: [{ key: 'KJV', label: 'KJV', name: 'King James Version' }, { key: 'CPVD', label: 'CPDV', name: 'Catholic Public Domain Version' }],
      bibleVersionName: v => (v === 'CPVD' ? 'Catholic Public Domain Version' : 'King James Version'),
      useBibleVersion: () => [env.dark ? 'CPVD' : 'KJV', () => {}],
      setBibleVersion() {},
    },
    '@/lib/auth': { __esModule: true, useAuth: hook(() => ({ session: { user: { id: 'user-1', is_anonymous: true } }, userId: 'user-1', loading: false })) },
    '@/lib/releases': { __esModule: true, useReleases: hook(() => ({ isAvailable: () => true, isReleased: () => true, isDev: false })) },
    '@/lib/winterEvent': { __esModule: true, refreshAllEvents: async () => {}, useEvents: hook(() => (env.event ? { states: { winter: { event: { title: 'The Long Winter', config: {} } } }, liveId: 'winter', today: '2026-12-14', devToday: null } : { states: {}, liveId: null, today: '2026-12-14', devToday: null })) },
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

/** What gets typed into text boxes: ordinary words, something very long with emoji, and nothing but spaces. */
const TYPED = [
  'Lord, be near to my family tonight.',
  `${'For my mother and my father and everyone I have ever loved, and for the ones I have not. '.repeat(12)}\u{1F64F}\u{1F54A}\uFE0F`,
  '   ',
];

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
  env.gone = { PressScale: 0 };
  env.where = () => where;
  env.problem = msg => {
    const line = `${where}: ${msg}`;
    if (!problems.includes(line)) problems.push(line);
  };
  const short = e => (e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e));
  env.touch = env.tiny ? { presses: [], inputs: [], autos: [] } : null;
  const runtime = env.tiny
    ? createRuntime(
        msg => env.problem(msg),
        // each pass starts a fresh list of what can be pressed
        () => {
          env.touch.presses = [];
          env.touch.inputs = [];
          env.touch.autos = [];
        },
      )
    : null;
  env.here = runtime ? runtime.here : () => null;
  const R = runtime ? runtime.api : Object.assign({}, React, { __esModule: true, useSyncExternalStore: (sub, get, server) => React.useSyncExternalStore(sub, get, server || get) });
  R.default = R;
  const mocks = makeMocks(env, R);
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    if (file.endsWith('.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(file, 'utf8')) };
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
   * `presses`: so many things are tried, each in its turn. `steps`: just these, such as ['New entry', ['Title', 'what is typed']].
   */
  async function mount(label, element, { steps = null, presses = steps ? steps.length : 0 } = {}) {
    where = label;
    const did = [];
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
      const tick = async () => {
        timers.fire(e => env.problem(`a timer threw ${short(e)}`));
        if (runtime.isDirty()) text = runtime.settle(element);
        await arrive();
      };
      // What the phone does by itself as soon as something is on screen (measuring it), once for each thing. What comes
      // later is measured when it comes: a page that waits for that before it shows its words would stay empty.
      const measured = { 'laid out': new Set(), 'content measured': new Set() };
      const measure = async () => {
        for (let round = 0; round < 4; round++) {
          const todo = env.touch.autos.filter(a => !measured[a.what].has(a.of));
          if (!todo.length) return;
          for (const a of todo) {
            measured[a.what].add(a.of);
            a.run();
          }
          if (runtime.isDirty()) text = runtime.settle(element);
          await arrive();
        }
      };
      await measure();
      await tick();
      await tick();
      // Then use the screen: type into every box, and press or drag everything that can be, taking whatever appears
      // next (a sheet, the next step) into account. What has been pressed least goes first, and nothing is pressed
      // more than three times (a bell is rung three times; "Go on" is pressed until the prayer ends). Each press
      // is followed by its timers.
      const pressed = new Map();
      const typed = new Set();
      for (let n = 0; n < presses; n++) {
        await measure();
        const step = steps?.[n];
        const box = steps ? Array.isArray(step) && env.touch.inputs.find(i => i.label === step[0]) : env.touch.inputs.find(i => !typed.has(i.label));
        if (steps && box) {
          did.push(`type in "${box.label}"`);
          box.type(step[1]);
        } else if (steps) {
          const button = env.touch.presses.find(b => b.label === step);
          if (!button) throw new Error(`there is no "${step}" to ${Array.isArray(step) ? 'type in' : 'press'}`);
          did.push(`press "${step}"`);
          button.press();
        } else if (box) {
          typed.add(box.label);
          did.push(`type in "${box.label}"`);
          box.type(TYPED[typed.size % TYPED.length]);
        } else {
          const count = {};
          const all = env.touch.presses.map(b => ({ ...b, key: `${b.label}#${(count[b.label] = (count[b.label] || 0) + 1)}` }));
          let next = null;
          for (const b of all) {
            const times = pressed.get(b.key) || 0;
            if (times < 3 && (!next || times < (pressed.get(next.key) || 0))) next = b;
          }
          // (whoever has done everything on a sheet can still leave it, however often that was)
          next ??= all.find(b => b.label === WAY_OUT);
          if (!next) break;
          pressed.set(next.key, (pressed.get(next.key) || 0) + 1);
          did.push(`press "${next.label}"`);
          // A handler may wait on a timer of its own, so it is not awaited here: the timers below move it along.
          const result = next.press();
          const name = next.label;
          if (result && typeof result.then === 'function') result.then(null, e => env.problem(`after press "${name}": the handler failed: ${short(e)}`));
        }
        if (runtime.isDirty()) text = runtime.settle(element);
        await arrive();
        await tick();
      }
    } catch (e) {
      env.problem(`${did.length ? `after ${did.slice(-3).join(', then ')}: ` : ''}threw ${short(e)}`);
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
    mount.did = did;
    return text;
  }
  // (mocks: a test that looks at one screen closely can put its own stand-in for a module in there before it loads the screen)
  return { load, render, mount, problems, React, hooks: R, gone: env.gone, mocks };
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
