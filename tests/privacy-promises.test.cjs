// What the privacy policy and the app itself promise about somebody's own words, held against the code: you can take back one
// prayer or one note, nothing arrives on a phone that has been signed out, a deleted account leaves nothing on the phone, and
// what you are asked to agree to is what you are told. (Who can see what on the server: supabase/tests/security_*.test.sql.)
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { setImmediate: turn } = require('node:timers/promises');
const { test } = require('node:test');
const ts = require('typescript');
const { load: loadGame } = require('./helpers/gamesLoad.cjs');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const ROOT = path.join(__dirname, '..');
const read = file => readFileSync(path.join(ROOT, file), 'utf8');
const compile = file => ts.transpileModule(read(file), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
}).outputText;
/** Runs a file of the app with the given modules in place of the real ones. Any other import is a failure. */
function run(file, modules, globals = {}) {
  const mod = { exports: {} };
  const req = id => {
    assert.ok(id in modules, `unexpected import ${id} in ${file}`);
    return modules[id];
  };
  new Function('require', 'module', 'exports', ...Object.keys(globals), compile(file))(req, mod, mod.exports, ...Object.values(globals));
  return mod.exports;
}

/* ------------------------------ one prayer, one note ------------------------------ */

/** A server that answers `answer` to a delete, and writes down what it was asked. */
function server(answer) {
  const asked = [];
  const supabase = {
    from: table => ({
      delete: () => {
        const ask = { table, where: {} };
        asked.push(ask);
        const query = {
          eq: (column, value) => ((ask.where[column] = value), query),
          select: columns => ((ask.back = columns), Promise.resolve(answer)),
          then: (ok, no) => Promise.resolve(answer).then(ok, no),
        };
        return query;
      },
    }),
  };
  return { supabase, asked };
}

test('one prayer and one note can be taken back, and only what really went is called deleted', async () => {
  const gone = server({ data: [{ id: 'p1' }], error: null });
  const own = run('src/lib/prayerHistory.ts', { './supabase': gone });
  assert.equal(await own.deletePrayer('p1'), true);
  assert.equal(await own.deleteNote('n1'), true);
  assert.deepEqual(gone.asked, [
    { table: 'prayers', where: { id: 'p1' }, back: 'id' },
    { table: 'reflections', where: { id: 'n1' }, back: 'id' },
  ]);
  for (const answer of [{ data: [], error: null }, { data: null, error: { message: 'offline' } }]) {
    const not = run('src/lib/prayerHistory.ts', { './supabase': server(answer) });
    assert.equal(await not.deletePrayer('p1'), false, JSON.stringify(answer));
  }
});

test('the prayer calendar has a button for each', () => {
  const screen = read('src/app/myPrayers.tsx');
  assert.match(screen, /remove: \(\) => deletePrayer\(displayPrayer\.id\)/);
  assert.match(screen, /remove: \(\) => deleteNote\(n\.id\)/);
});

/* ------------------------------ signing out ------------------------------ */

/** The phone's side of notifications. `stopped` counts how often this phone was told to take nothing in any more. */
const phone = stopped => ({
  'expo-constants': {}, 'expo-device': {}, 'react-native': { Platform: { OS: 'ios' } },
  'expo-notifications': { setNotificationHandler() {}, unregisterForNotificationsAsync: async () => void stopped.push(1) },
});

test('signing out takes the account off every phone of its own, and never waits long for it', async () => {
  const stopped = [];
  const s = server({ error: null });
  await run('src/lib/notifications.ts', { ...phone(stopped), './supabase': s }).forgetPhones('anna');
  assert.deepEqual(s.asked, [{ table: 'push_tokens', where: { user_id: 'anna' } }]);
  assert.equal(stopped.length, 0, 'the server knows: this phone signs up again with the next login');
  // no connection, an error, or no answer at all: signing out goes on, and this phone stops taking them in by itself
  const quiet = { console: { warn() {} }, setTimeout: done => void done() };
  const answers = [() => ({ error: { message: 'no' } }), () => Promise.reject(new Error('offline')), () => new Promise(() => {})];
  for (const [i, answer] of answers.entries()) {
    await run('src/lib/notifications.ts', { ...phone(stopped), './supabase': server(answer()) }, quiet).forgetPhones('anna');
    assert.equal(stopped.length, i + 1, `answer ${i}`);
  }
});

test('it happens while the login still stands', () => {
  const body = /const signOut = async \(\) => \{([\s\S]*?)\n  \};/.exec(read('src/lib/auth.tsx'))[1];
  const order = ['forgetPhones(sessionUserId)', 'putWordsAway(sessionUserId, isGuest)', 'signOutOfPurchases()', 'supabase.auth.signOut()'].map(call => body.indexOf(call));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), `${order}`);
});

/* ------------------------------ deleting the account ------------------------------ */

/** A phone's storage, with `keys` on it. */
function phoneStorage(keys = []) {
  const store = new Map(keys.map(key => [key, '{}']));
  const storage = {
    getItem: async key => store.get(key) ?? null,
    setItem: async (key, value) => void store.set(key, value),
    removeItem: async key => void store.delete(key),
    getAllKeys: async () => [...store.keys()],
    multiRemove: async keys => keys.forEach(key => store.delete(key)),
    multiGet: async keys => keys.map(key => [key, store.get(key) ?? null]),
    multiSet: async rows => rows.forEach(([key, value]) => store.set(key, value)),
  };
  return { store, storage, module: { default: storage, __esModule: true } };
}
const STORAGE = '@react-native-async-storage/async-storage';

test('deleting the account clears the phone, except the answer about age, how the app looks and sounds, and what somebody else keeps here', async () => {
  const { LOCAL_KEYS } = run('src/lib/localCache.ts', { [STORAGE]: { default: {}, __esModule: true } });
  const looks = ['saint.theme', 'saint.prayerRoom', 'saint.appearanceMode', 'saint.haptics', 'saint.sound.effects', 'saint.sound.music', 'saint.sound.quiet'];
  const bens = ['words.aside.ben.saint.labs.jar', 'words.aside.ben.saint.labs.candles.mine'];
  const stays = [LOCAL_KEYS.legal, LOCAL_KEYS.cloudOwner, LOCAL_KEYS.appDisplay, LOCAL_KEYS.bibleVersion, ...looks, ...bens];
  const words = ['saint.labs.jar', 'saint.labs.reading', 'saint.labs.candles.mine', 'words.aside.anna.saint.labs.jar', 'words.owner', 'vigil_seen_v1:anna', 'saint.games.manna', 'saint.games.fed', 'pet.name', 'sb-test-auth-token'];
  const { store, module } = phoneStorage([...Object.values(LOCAL_KEYS), ...looks, ...bens, ...words]);
  const real = run('src/lib/localCache.ts', { [STORAGE]: module });
  await real.preloadLocal();
  const own = run('src/lib/ownWords.ts', { [STORAGE]: module, './localCache': real });
  const forget = run('src/lib/forget.ts', {});
  let gone = 0;
  forget.onForget(() => gone++);
  const { clearThisPhone } = run('src/lib/clearPhone.ts', { [STORAGE]: module, './forget': forget, './localCache': real, './ownWords': own });
  await clearThisPhone('anna');
  assert.deepEqual([...store.keys()].sort(), stays.sort());
  assert.equal(gone, 1, 'and what was read from it is let go');
  assert.equal(real.readLocal(LOCAL_KEYS.groupPages), undefined, 'gone from memory too');
  assert.deepEqual(real.readLocal(LOCAL_KEYS.legal), {});

  // a phone that cannot be read does not stop anything: the account is gone by then
  const broken = { default: { ...module.default, getAllKeys: async () => { throw new Error('no'); } }, __esModule: true };
  await run('src/lib/clearPhone.ts', { [STORAGE]: broken, './forget': forget, './localCache': real, './ownWords': own }, { console: { warn() {} } }).clearThisPhone('anna');
});

test('a deleted account takes its ticks and its answers about the games along, also without closing the app', async () => {
  const day = new Date().toLocaleDateString('en-CA');
  const { store, module } = phoneStorage();
  store.set('saint.games.played', JSON.stringify({ manna: day })).set('saint.games.nudge', JSON.stringify({ who: 'anna', asked: true, times: 3, last: day }));
  const seen = [];
  const useSyncExternalStore = (listen, get) => (listen(() => {}), get());
  const forget = run('src/lib/forget.ts', {});
  const stubs = { react: { useEffect: f => void f(), useSyncExternalStore, useCallback: f => f, useRef: x => ({ current: x }), useState: x => [x, () => {}] }, 'react-native': { Platform: { OS: 'ios' } }, [STORAGE]: module, '@/lib/forget': forget };
  const saved = loadGame('src/games/saved.ts', stubs);
  const nudge = loadGame('src/games/nudge.ts', stubs);
  const look = async () => {
    saved.usePlayed();
    nudge.useNudge('anna');
    await turn();
    await turn();
    seen.push([saved.usePlayed().manna === day, nudge.useNudge('anna').asked]);
  };
  await look();
  store.clear();
  await look();
  forget.forgetAll();
  await look();
  assert.deepEqual(seen, [[true, true], [true, true], [false, false]]);
});

/* ------------------------------ a phone two people use ------------------------------ */

test('what is written only on the phone is shown to the one who wrote it, and to nobody who signs in after them', async () => {
  const { store, module } = phoneStorage();
  const cache = { LOCAL_KEYS: { cloudOwner: 'cloudOwner', groupsList: 'groupsList', groupPages: 'groupPages' }, readLocal: () => undefined, clearLocal: async key => void store.delete(key) };
  const own = run('src/lib/ownWords.ts', { [STORAGE]: module, './localCache': cache });
  const [jar, reading, candles] = own.OWN_WORDS;
  const open = () => Object.fromEntries(own.OWN_WORDS.filter(key => store.has(key)).map(key => [key, store.get(key)]));

  await own.bringOutWords('anna');
  store.set(jar, 'anna is thankful').set(candles, 'for my mother');
  await own.putWordsAway('anna', false);
  assert.deepEqual(open(), {}, 'signed out: nothing lies open');

  await own.bringOutWords('ben');
  assert.deepEqual(open(), {}, 'ben sees nothing of anna');
  store.set(reading, 'ben answers');
  await own.putWordsAway('ben', false);

  await own.bringOutWords('anna');
  assert.deepEqual(open(), { [jar]: 'anna is thankful', [candles]: 'for my mother' }, 'anna has hers back, and none of ben');

  // somebody signs in over her without her signing out (the login ran out)
  await own.bringOutWords('ben');
  assert.deepEqual(open(), { [reading]: 'ben answers' });
  await own.putWordsAway('ben', false);

  // a guest cannot come back: nothing is kept for one
  await own.bringOutWords('guest');
  store.set(jar, 'a guest is thankful');
  await own.putWordsAway('guest', true);
  assert.equal([...store.values()].includes('a guest is thankful'), false);
  assert.equal(own.isOthersWords('words.aside.anna.' + jar, 'ben'), true);
  assert.equal(own.isOthersWords('words.aside.ben.' + jar, 'ben'), false);
  assert.equal(own.isOthersWords(jar, 'ben'), false);

  // a phone from before this: what lies open belongs to the account whose things are on it, not to whoever signs in next
  const before = phoneStorage();
  before.store.set(jar, 'from before');
  const old = run('src/lib/ownWords.ts', { [STORAGE]: before.module, './localCache': { ...cache, readLocal: () => 'anna' } });
  await old.bringOutWords('ben');
  assert.equal(before.store.has(jar), false);
  await old.putWordsAway('ben', false);
  await old.bringOutWords('anna');
  assert.equal(before.store.get(jar), 'from before');
});

test('those are the names under which the screens keep them, and the prayers of a circle go with the login', () => {
  assert.match(read('src/app/labs/jar.tsx'), /const KEY = 'saint\.labs\.jar';/);
  assert.match(read('src/experiments/reading/lectio.ts'), /export const KEPT_KEY = 'saint\.labs\.reading';/);
  assert.match(read('src/experiments/candles/service.ts'), /const MINE_KEY = 'saint\.labs\.candles\.mine';/);
  const auth = read('src/lib/auth.tsx');
  assert.match(auth, /if \(event === 'SIGNED_OUT'\) forgetCircles\(\);/);
  assert.match(auth, /if \(nextId && nextId !== userId\) bringOutWords\(nextId\);/);
});

test('the screen that deletes an account says so, and does it last', () => {
  const screen = read('src/app/deleteAccount.tsx');
  assert.match(screen, /Any group you started goes too/);
  assert.ok(screen.indexOf('await signOut();') < screen.indexOf('await clearThisPhone(who);'));
});

/* ------------------------------ what you agree to ------------------------------ */

/** The page with the two boxes, as somebody sees it who agreed to an older version. */
async function papers() {
  const runtime = createRuntime(assert.fail);
  const { api } = runtime;
  const boxes = [];
  const opened = [];
  const box = name => Object.defineProperty(props => api.createElement(api.Fragment, null, props.children), 'name', { value: name });
  const Pressable = props => {
    if (props.accessibilityRole === 'checkbox') boxes.push(props);
    return api.createElement(api.Fragment, null, props.children);
  };
  const native = { Platform: { OS: 'ios', Version: '26.1' }, StyleSheet: { create: s => s } };
  for (const name of ['ActivityIndicator', 'Modal', 'ScrollView', 'Text', 'TextInput', 'View']) native[name] = box(name);
  const saved = { ageBand: '18_plus', ageSource: 'self', termsVersion: 'older', healthVersion: 'older' };
  const legal = run('src/lib/legal.ts', {
    expo: { isRunningInExpoGo: () => false, requireOptionalNativeModule: () => assert.fail('the phone was asked for an age again') },
    'react-native': native, react: api, '@/lib/supabase': {},
    '@/lib/localCache': { LOCAL_KEYS: { legal: 'legal' }, readLocal: () => saved, writeLocal: async () => {} },
  });
  const { LegalGate } = run('src/components/saint/LegalGate.tsx', {
    'expo-web-browser': { openBrowserAsync: async url => void opened.push(url) },
    react: api, 'react-native': native,
    '@/components/saint/HapticPressable': { Pressable }, '@/components/saint/Icons': { CheckIcon: box('CheckIcon') },
    '@/components/saint/SafeArea': { SafeAreaView: box('SafeAreaView') },
    '@/components/saint/theme': { FONTS: {}, useTheme: () => ({ theme: {} }), useThemedStyles: make => make({}) },
    '@/lib/auth': { useAuth: () => ({ session: null }) }, '@/lib/legal': legal, '@/lib/say': { useSay() {}, useSayStep() {} }, '@/lib/supabase': {},
  });
  await turn();
  boxes.length = 0;
  const page = runtime.settle(api.createElement(LegalGate));
  return { page, boxes: boxes.slice(0, 2), opened };
}
/** All the words inside an element. */
const text = node => (node == null || typeof node === 'boolean' ? '' : Array.isArray(node) ? node.map(text).join('') : typeof node === 'object' ? text(node.props.children) : `${node}`);
const plain = words => words.replace(/\s+/g, ' ').trim();

test('a blind person hears every word of what they agree to, and can open the papers', async () => {
  const { page, boxes, opened } = await papers();
  assert.match(page, /Our papers have changed/, 'somebody who said they are 18 is not asked for their birthday again');
  assert.equal(boxes.length, 2);
  for (const box of boxes) assert.equal(plain(box.accessibilityLabel), plain(text(box.children)));
  assert.deepEqual(boxes.flatMap(b => b.accessibilityActions.map(a => a.label)), ['Open the Terms of Use', 'Open the Privacy Policy', 'Open the Consumer Health Data Privacy Policy']);
  for (const box of boxes) for (const { name } of box.accessibilityActions) box.onAccessibilityAction({ nativeEvent: { actionName: name } });
  assert.deepEqual(opened, ['https://saintcentral.app/terms', 'https://saintcentral.app/privacy', 'https://saintcentral.app/health-data']);
});

test('whoever reads what people post is named where they agree to it', async () => {
  const { boxes } = await papers();
  const sends = ['submit-prayer', 'submit-prayer-update', 'submit-reflection', 'submit-pair-intent', 'create-group'];
  for (const name of sends) assert.match(read(`supabase/functions/${name}/index.ts`), /https:\/\/api\.openai\.com\//, name);
  assert.match(boxes[1].accessibilityLabel, /an AI service from another company, OpenAI, reads what I post before others see it/);
});
