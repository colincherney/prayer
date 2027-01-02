// How often the list of what is out is fetched (ReleasesProvider in src/lib/releases.ts). It is asked for on opening
// the app, when somebody else signs in, and on coming back to the app: but not for every glance at another app, as each
// time is three requests and a new look at every screen that uses the list.
'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { load } = require('./helpers/gamesLoad.cjs');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const realNow = Date.now;
const MINUTE = 60_000;
const breathe = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };

/** The app, open and signed in, with a server that counts how often it is asked. */
async function open({ online = true } = {}) {
  const world = { now: realNow(), online, asked: 0, out: ['pet:turkey'], state: null, auth: null, later: [] };
  Date.now = () => world.now;
  const runtime = createRuntime(assert.fail);
  const answer = table => {
    if (table === 'content_releases') world.asked++;
    if (!world.online) return Promise.resolve({ data: null, error: new Error('offline') });
    return Promise.resolve({ error: null, data: table === 'content_releases' ? world.out.map(id => ({ id })) : [] });
  };
  const supabase = {
    from: table => ({ select: () => answer(table) }),
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'me' } } } }),
      onAuthStateChange: fn => { world.auth = fn; return { data: { subscription: { unsubscribe() {} } } }; },
    },
  };
  const react = { ...runtime.api, __esModule: true, default: runtime.api };
  const real = load('src/lib/releases.ts', {
    react,
    'react-native': { AppState: { addEventListener: (_e, fn) => { world.state = fn; return { remove() {} }; } } },
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async () => null, setItem: async () => {} } },
    '@/components/pets/collectionData': { COLLECTION_RELEASES: {} },
    '@/lib/supabase': { supabase },
  });
  const Who = () => ((world.value = real.useReleases()).isReleased('pet:later') ? 'out' : 'not yet');
  const tree = runtime.api.createElement(real.ReleasesProvider, null, runtime.api.createElement(Who));
  const showing = async () => { runtime.settle(tree); await breathe(); return runtime.settle(tree); };
  await showing();
  const tell = async (...args) => { world.auth(...args); await new Promise(r => setTimeout(r, 2)); return showing(); };
  await tell('INITIAL_SESSION', { user: { id: 'me' } });
  return { world, showing, tell, back: async () => { world.state('inactive'); world.state('active'); return showing(); } };
}
const done = () => { Date.now = realNow; };

test('opening the app asks once', async t => {
  t.after(done);
  const { world } = await open();
  assert.equal(world.asked, 1);
});

test('going to another app and back asks again after a minute, and not before', async t => {
  t.after(done);
  const { world, back } = await open();
  for (let i = 0; i < 5; i++) { world.now += 5000; await back(); }
  assert.equal(world.asked, 1);
  world.out.push('pet:later');
  world.now += MINUTE;
  assert.equal(await back(), 'out');
  assert.equal(world.asked, 2);
});

test('a phone that was offline asks each time until it has an answer', async t => {
  t.after(done);
  const { world, back } = await open({ online: false });
  const before = world.asked;
  world.now += 2000; await back();
  assert.equal(world.asked, before + 1);
  world.online = true; world.out.push('pet:later');
  world.now += 2000;
  assert.equal(await back(), 'out');
  const then = world.asked;
  world.now += 2000; await back();
  assert.equal(world.asked, then);
});

test('somebody else signing in asks at once', async t => {
  t.after(done);
  const { world, tell } = await open();
  await tell('SIGNED_IN', { user: { id: 'somebody else' } });
  assert.equal(world.asked, 2);
  await tell('SIGNED_OUT', null);
  assert.equal(world.asked, 3);
  await tell('TOKEN_REFRESHED', null);
  assert.equal(world.asked, 3);
});

test('the same lists again draw nothing, and a new day is looked at even then', async t => {
  t.after(done);
  const { world, back } = await open();
  let kept = null;
  const again = async () => { await back(); const { value } = world; const same = value === kept; kept = value; return same; };
  await again();
  world.now += MINUTE * 2;
  assert.equal(await again(), true, 'the same lists');
  assert.equal(world.asked, 2);
  const RealDate = Date;
  // (the day as the phone writes it, a day later)
  const later = world.now + 24 * 60 * MINUTE;
  global.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [later])); } static now() { return later; } };
  t.after(() => { global.Date = RealDate; });
  assert.equal(await again(), false, 'a new day');
});
