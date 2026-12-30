// During an event (the Long Winter), picking another wallpaper or a theme has to show at once. It didn't: the app is
// built with the React Compiler, which keeps a component's last result until a value it can see changes, and the looks
// people switched off were kept where it couldn't see them. So this runs the code the way the app does: compiled.
const assert = require('node:assert/strict');
const path = require('node:path');
const { test } = require('node:test');
const babel = require('@babel/core');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const compiled = babel.transformFileSync(path.join(__dirname, '../src/components/saint/winterLord.ts'), {
  babelrc: false,
  configFile: false,
  plugins: [
    [require.resolve('babel-plugin-react-compiler'), { target: '19' }],
    require.resolve('@babel/plugin-transform-typescript'),
    require.resolve('@babel/plugin-transform-modules-commonjs'),
  ],
}).code;

const WINTER = 'event:winterLord';

/** The app, open in the middle of the Long Winter, on a phone with `saved` in its storage. */
async function open(saved = {}) {
  const runtime = createRuntime(assert.fail);
  const { api } = runtime;
  const storage = { ...saved };
  const isEventOn = id => id === WINTER;
  const releases = { isEventOn };
  const empty = Symbol.for('react.memo_cache_sentinel');
  const modules = {
    react: api,
    'react/compiler-runtime': { c: size => api.useRef(new Array(size).fill(empty)).current },
    '@react-native-async-storage/async-storage': { __esModule: true, default: {
      getItem: async key => storage[key] ?? null,
      setItem: async (key, value) => { storage[key] = value; },
    } },
    '@/lib/releases': { useReleases: () => releases, isEventOnAtLaunch: isEventOn },
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', '__DEV__', compiled)(id => {
    assert.ok(id in modules, `unexpected import ${id}`);
    return modules[id];
  }, mod, mod.exports, false);
  const look = mod.exports;
  await look.preloadWinterLook();
  const Screen = () => {
    const room = look.useEventLookRoom();
    return `${room ?? 'own pick'}, ${look.useWinterLordActive() ? 'look on' : 'look off'}`;
  };
  const showing = () => runtime.settle(api.createElement(Screen));
  showing();
  return { showing, storage, pick: room => look.setLookChoice(room, [WINTER]) };
}

test('the React Compiler works on this file, as it does in the app', () => {
  assert.match(compiled, /react\/compiler-runtime/);
});

test('in an event, another wallpaper shows as soon as it is picked, and so does the next one', async () => {
  const app = await open();
  assert.equal(app.showing(), 'winter, look on');
  app.pick('stars');
  assert.equal(app.showing(), 'own pick, look off');
  app.pick('lamp');
  assert.equal(app.showing(), 'own pick, look off');
  assert.equal(app.storage['saint.winterLookOff'], '1');
});

test('a theme switches the look off too, and the event wallpaper switches it back on', async () => {
  const app = await open();
  app.pick(null);
  assert.equal(app.showing(), 'own pick, look off');
  app.pick('winter');
  assert.equal(app.showing(), 'winter, look on');
  app.pick('stars');
  assert.equal(app.showing(), 'own pick, look off');
});

test('someone who had switched the look off, and goes back and forth', async () => {
  const app = await open({ 'saint.winterLookOff': '1' });
  assert.equal(app.showing(), 'own pick, look off');
  app.pick('winter');
  assert.equal(app.showing(), 'winter, look on');
  app.pick('jungle');
  assert.equal(app.showing(), 'own pick, look off');
});
