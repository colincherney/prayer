// The day an event is shown for, when the app was left open overnight (src/lib/winterEvent.ts). The React Compiler keeps
// what a hook worked out the last time unless something it was worked out FROM has changed, and the clock is not such a
// thing: `new Date()` in a hook stays on the day it was first drawn. So the day has to come out of the store. The source as it
// is written passes either way: here it runs as the phone gets it, compiled, with the real React.
/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const babel = require('@babel/core');

const root = path.join(__dirname, '..');
global.__DEV__ = false;
/** Just enough of a page for React to draw nothing on. */
const node = () => {
  const n = { nodeType: 1, nodeName: 'DIV', tagName: 'DIV', namespaceURI: 'http://www.w3.org/1999/xhtml', style: {}, childNodes: [], firstChild: null, lastChild: null, textContent: '', hasAttribute: () => false };
  for (const k of ['addEventListener', 'removeEventListener', 'removeChild', 'insertBefore', 'setAttribute', 'removeAttribute', 'appendChild']) n[k] = () => {};
  return Object.defineProperty(n, 'ownerDocument', { get: () => page });
};
const page = { nodeType: 9, addEventListener() {}, removeEventListener() {}, activeElement: null, createElement: node, defaultView: global };
Object.assign(page, { documentElement: node(), body: node() });
Object.assign(global, { window: global, document: page, addEventListener() {}, removeEventListener() {}, HTMLIFrameElement: class {} });
const React = require('react');
const { createRoot } = require('react-dom/client');
const { flushSync } = require('react-dom');

const build = (source, filename) =>
  babel.transformSync(source, {
    filename, cwd: root, root, babelrc: false, configFile: false,
    caller: { name: 'metro', bundler: 'metro', platform: 'ios', engine: 'hermes', isServer: false, isReactServer: false, isNodeModule: false, isDev: false, projectRoot: root, supportsReactCompiler: true, supportsStaticESM: false, routerRoot: 'src/app' },
    presets: [[require.resolve('babel-preset-expo'), {}]],
  }).code;

const RealDate = Date;
const settle = async () => { for (let i = 0; i < 25; i++) await new Promise(r => setTimeout(r, 1)); };

/** The app with an event that begins on 3 January, and a clock and a connection that are set by hand. */
function app() {
  let now = 0;
  let offline = false;
  const front = new Set();
  const event = id => ({ id, title: id, starts_on: id === 'beloved-2027' ? '2027-01-03' : '2026-12-20', ends_on: '2027-01-20', is_active: true, config: { chapters: [], challenges: [] } });
  const stubs = {
    react: React,
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } },
    'react-native': { AppState: { addEventListener: (_what, f) => (front.add(f), { remove: () => front.delete(f) }) } },
    '@/lib/supabase': { supabase: { rpc: async (_name, { p_event }) => {
      if (offline) throw new Error('Network request failed');
      return { error: null, data: { found: true, event: event(p_event), progress: { prayer_days: ['2027-01-02'], evaluated_on: null }, community: { value: 1, target: 2, rewarded: false } } };
    } } },
  };
  const load = file => {
    const module = { exports: {} };
    new Function('module', 'exports', 'require', build(fs.readFileSync(file, 'utf8'), file))(module, module.exports, name => stubs[name] ?? (name.startsWith('./') ? load(`${path.join(path.dirname(file), name)}.ts`) : require(name)));
    return module.exports;
  };
  global.Date = class extends RealDate {
    constructor(...given) { if (given.length) super(...given); else super(now); }
    static now() { return now; }
  };
  const at = time => { now = new RealDate(time).getTime(); };
  return { at, load, goOffline: () => { offline = true; }, toFront: () => [...front].forEach(f => f('active')) };
}

for (const offline of [false, true]) {
  test(`left open overnight, the pages know the new day${offline ? ', with no connection too' : ''}`, async () => {
    const a = app();
    a.at('2027-01-02T20:00:00');
    const { useEvent, useEvents } = a.load(path.join(root, 'src/lib/winterEvent.ts'));
    const seen = {};
    const Part = ({ name, use }) => { const value = use(); React.useLayoutEffect(() => { seen[name] = value; }); return null; };
    const useOne = () => useEvent('beloved-2027');
    const useAll = () => useEvents();
    const top = createRoot(node());
    const draw = more => flushSync(() => top.render(React.createElement(React.Fragment, null, React.createElement(Part, { name: 'one', use: useOne }), React.createElement(Part, { name: 'all', use: useAll }), more ? React.createElement(Part, { name: 'late', use: useAll }) : null)));
    try {
      draw(false);
      await settle();
      assert.deepEqual([seen.one.today, seen.one.phase, seen.one.visible, seen.all.today], ['2027-01-02', 'before', false, '2027-01-02']);

      // the next morning, the app comes back to the front
      if (offline) a.goOffline();
      a.at('2027-01-03T08:00:00');
      a.toFront();
      await settle();
      assert.deepEqual([seen.one.today, seen.one.realToday, seen.one.phase, seen.one.visible], ['2027-01-03', '2027-01-03', 'live', true]);
      assert.equal(seen.all.today, '2027-01-03');

      // it stays open past midnight, and then another page is opened
      a.at('2027-01-04T00:05:00');
      draw(true);
      await settle();
      assert.deepEqual([seen.late.today, seen.all.today, seen.one.today], ['2027-01-04', '2027-01-04', '2027-01-04']);
    } finally {
      flushSync(() => top.unmount());
      await settle();
      global.Date = RealDate;
    }
  });
}

test('the ribbon on Home comes and goes while nobody is looking, or with a new day', async () => {
  const file = path.join(root, 'src/components/winter/winterUi.tsx');
  const whole = fs.readFileSync(file, 'utf8');
  const from = whole.indexOf('export function useEventOnHome');
  assert.ok(from > 0);
  const source = `import { useState } from 'react';
import { useIsFocused, useEvents, readLocal, writeLocal, LOCAL_KEYS, SKINS } from 'stand-ins';
${whole.slice(from, whole.indexOf('\n}\n', from) + 3)}`;
  const A = 'winter-2026';
  let world = { looking: true, liveId: null, today: '2027-01-30' };
  const kept = {};
  const stand = {
    useIsFocused: () => world.looking, useEvents: () => ({ liveId: world.liveId, today: world.today, states: { [A]: { event: { title: A } } } }),
    readLocal: key => kept[key], writeLocal: async (key, value) => { kept[key] = value; }, LOCAL_KEYS: { eventsAway: 'away' }, SKINS: { [A]: 'skin' },
  };
  const module = { exports: {} };
  new Function('module', 'exports', 'require', build(source, file))(module, module.exports, name => (name === 'stand-ins' ? stand : name === 'react' ? React : require(name)));
  let seen;
  const Home = ({ use }) => { const value = use(); React.useLayoutEffect(() => { seen = value; }); return null; };
  const top = createRoot(node());
  const draw = change => {
    world = { ...world, ...change };
    flushSync(() => top.render(React.createElement(Home, { use: () => module.exports.useEventOnHome() })));
    return seen?.state.event.title ?? null;
  };
  try {
    assert.equal(draw({}), null);
    assert.equal(draw({ liveId: A }), null, 'heard of with Home in front of you: nothing moves under your finger');
    draw({ looking: false });
    assert.equal(draw({ looking: true }), A, 'there when you come back');
    flushSync(() => seen.putAway());
    assert.equal(draw({}), null, 'put away: gone at once');
    draw({ looking: false });
    assert.equal(draw({ looking: true }), null, 'and for the rest of the day');
    assert.equal(draw({ today: '2027-01-31' }), A, 'the next morning it is back, also when Home was left open');
    assert.equal(draw({ today: '2027-02-01', liveId: null }), null, 'the event is over: it does not stay on a Home that was left open');
  } finally {
    flushSync(() => top.unmount());
    await settle();
  }
});
