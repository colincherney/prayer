// Who sees the birthday question, and when: on iPhone only after Apple's age check ends without an answer. And what a
// phone's answer does to somebody who is in already.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { setImmediate: turn } = require('node:timers/promises');
const { test } = require('node:test');
const ts = require('typescript');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const compile = file => ts.transpileModule(readFileSync(path.join(__dirname, '../src', file), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
}).outputText;
const GATE = compile('components/saint/LegalGate.tsx');
const LEGAL = compile('lib/legal.ts');

const BIRTHDAY = /when were you born/;
const CONSENT = /A few things first/;
const SKIP = /Continue without sharing/;

/**
 * Opens the app on a phone; `ask` is the OS's age check. For the first time, or with what an earlier opening `saved`.
 * `law`: what Apple answers when it is asked whether an age law applies here. `needs`: what such a law asks for.
 */
async function open({ os = 'ios', version = '26.1', ask, saved = null, law = null, needs = null }) {
  const runtime = createRuntime(assert.fail);
  const { api } = runtime;
  const timers = [];
  const presses = [];
  let asked = 0;
  const told = [];
  const kept = [];
  const box = name => Object.defineProperty(props => api.createElement(api.Fragment, null, props.children), 'name', { value: name });
  const Pressable = props => {
    presses.push(props);
    return api.createElement(api.Fragment, null, props.children);
  };
  const run = (code, modules) => {
    const mod = { exports: {} };
    const req = id => {
      assert.ok(id in modules, `unexpected import ${id}`);
      return modules[id];
    };
    new Function('require', 'module', 'exports', 'setTimeout', code)(req, mod, mod.exports, (fn, ms) => timers.push({ fn, ms }));
    return mod.exports;
  };
  const native = {
    Platform: { OS: os, Version: version },
    StyleSheet: { create: s => s },
    ActivityIndicator: box('Spinner'), Modal: box('Modal'), ScrollView: box('ScrollView'),
    Text: box('Text'), TextInput: box('TextInput'), View: box('View'),
  };
  const supabase = { supabase: {} };
  const legal = run(LEGAL, {
    expo: { isRunningInExpoGo: () => false, requireOptionalNativeModule: () => ({}) },
    'react-native': native,
    react: api,
    '@/lib/localCache': { LOCAL_KEYS: { legal: 'legal' }, readLocal: () => saved, writeLocal: async (_key, value) => void kept.push(value) },
    '@/lib/supabase': supabase,
    'expo-age-range': {
      requestAgeSignalsAccessAsync: async () => 'SHARED',
      requestAgeRangeAsync: () => (asked++, ask()),
      isEligibleForAgeFeaturesAsync: async () => law,
      getRequiredRegulatoryFeaturesAsync: async () => needs,
      showSignificantUpdateAcknowledgmentAsync: async words => void told.push(words),
    },
  });
  const { LegalGate } = run(GATE, {
    'expo-web-browser': {},
    react: api,
    'react-native': native,
    '@/components/saint/HapticPressable': { Pressable },
    '@/components/saint/Icons': { CheckIcon: box('CheckIcon') },
    '@/components/saint/SafeArea': { SafeAreaView: box('SafeAreaView') },
    '@/components/saint/theme': { FONTS: {}, useTheme: () => ({ theme: {} }), useThemedStyles: make => make({}) },
    '@/lib/auth': { useAuth: () => ({ session: null }) },
    '@/lib/legal': legal,
    '@/lib/say': { say() {}, useSay() {}, useSayStep() {} },
    '@/lib/supabase': supabase,
  });
  const element = api.createElement(LegalGate);
  const see = async () => {
    for (let i = 0; i < 5; i++) await turn();
    presses.length = 0;
    return runtime.settle(element);
  };
  await see();
  return {
    see,
    asked: () => asked,
    told,
    kept: () => kept.at(-1),
    legal,
    wait: async () => (timers.splice(0).forEach(t => t.fn()), see()),
    pressLast: async () => (presses.at(-1).onPress(), see()),
  };
}

const later = () => {
  let settle;
  const promise = new Promise((resolve, reject) => (settle = { resolve, reject }));
  return { ask: () => promise, ...settle };
};
const adult = { lowerBound: 18, upperBound: null, ageRangeDeclaration: 'selfDeclared' };
const refuse = code => async () => { throw Object.assign(new Error(code), { code }); };

test('iPhone: however long Apple\'s sheet is up, the birthday question stays away, and sharing 18+ skips it', async () => {
  const apple = later();
  const app = await open({ ask: apple.ask });
  assert.equal(app.asked(), 1);
  assert.doesNotMatch(await app.see(), BIRTHDAY);
  const waited = await app.wait();
  assert.doesNotMatch(waited, BIRTHDAY);
  assert.match(waited, SKIP);
  apple.resolve(adult);
  assert.match(await app.see(), CONSENT);
});

test('iPhone: declining, or not being signed in to Apple, brings up the birthday question', async () => {
  for (const code of ['ERR_AGE_RANGE_USER_DECLINED', 'ERR_AGE_RANGE_NOT_AVAILABLE']) {
    const app = await open({ ask: refuse(code) });
    assert.match(await app.see(), BIRTHDAY, code);
  }
});

test('iPhone before iOS 26: straight to the birthday question, without asking Apple', async () => {
  const app = await open({ version: '18.6', ask: () => assert.fail('asked') });
  assert.match(await app.see(), BIRTHDAY);
  assert.equal(app.asked(), 0);
});

test('iPhone: if Apple never answers, the button leads to the birthday question', async () => {
  const app = await open({ ask: later().ask });
  await app.wait();
  assert.match(await app.pressLast(), BIRTHDAY);
});

test('iPhone: Apple saying under 18 closes the app, even after the button was pressed', async () => {
  const apple = later();
  const app = await open({ ask: apple.ask });
  await app.wait();
  await app.pressLast();
  apple.resolve({ lowerBound: 13, upperBound: 17, ageRangeDeclaration: 'guardianDeclared' });
  assert.match(await app.see(), /Sorry, not yet/);
});

test('Android is as before: the birthday question opens by itself after the wait', async () => {
  const app = await open({ os: 'android', version: 36, ask: later().ask });
  assert.doesNotMatch(await app.see(), BIRTHDAY);
  assert.match(await app.wait(), BIRTHDAY);
});

test('iPhone: under 18 closes the app even when Apple does not say who declared it; 18 or over without that is asked', async () => {
  for (const range of [{ lowerBound: 13, upperBound: 17 }, { lowerBound: null, upperBound: 12 }, { lowerBound: 16, upperBound: 17, ageRangeDeclaration: null }]) {
    const app = await open({ ask: async () => range });
    assert.match(await app.see(), /Sorry, not yet/, JSON.stringify(range));
  }
  const app = await open({ ask: async () => ({ lowerBound: 18, upperBound: null }) });
  assert.match(await app.see(), BIRTHDAY);
});

/* ------------------------------ somebody who is in already ------------------------------ */

const TERMS = /TERMS_VERSION = '([^']+)'/.exec(LEGAL)[1];
const HEALTH = /HEALTH_CONSENT_VERSION = '([^']+)'/.exec(LEGAL)[1];
const inside = { ageBand: '18_plus', ageSource: 'self', termsVersion: TERMS, healthVersion: HEALTH, acceptedAt: '2026-12-10T00:00:00.000Z', syncedUsers: [] };
const teen = { lowerBound: 16, upperBound: 17, ageRangeDeclaration: 'confirmed' };
const no = () => assert.fail('asked');

test('where an age law applies, the phone is asked once for somebody who had answered for themselves', async () => {
  const app = await open({ saved: inside, law: true, ask: async () => adult });
  assert.equal(await app.see(), '', 'they notice nothing');
  assert.equal(app.asked(), 1);
  assert.ok(app.kept().osAskedAt);
  assert.equal(app.kept().ageSource, 'self');
  const again = await open({ saved: app.kept(), law: true, ask: no });
  assert.equal(await again.see(), '');
  assert.equal(again.asked(), 0);
});

test('an under-18 answer closes the app for them, and no answer leaves them in', async () => {
  const young = await open({ saved: inside, law: true, ask: async () => teen });
  assert.match(await young.see(), /Sorry, not yet/);
  assert.deepEqual(young.kept(), { underMinimum: true });
  const small = await open({ saved: inside, law: true, ask: async () => ({ lowerBound: null, upperBound: 12 }) });
  assert.match(await small.see(), /Sorry, not yet/);
  assert.deepEqual(small.kept(), { underMinimum: true, child: true });
  const quiet = await open({ saved: inside, law: true, ask: refuse('ERR_AGE_RANGE_USER_DECLINED') });
  assert.equal(await quiet.see(), '');
  assert.ok(quiet.kept().osAskedAt);
});

test('nobody else who is in is asked anything', async () => {
  for (const [why, how] of [
    ['no law here', { law: false }],
    ['Apple does not know', { law: null }],
    ['the phone had answered', { law: true, saved: { ...inside, ageSource: 'apple' } }],
    ['an iPhone before iOS 26', { law: true, version: '18.6' }],
    ['Android', { law: true, os: 'android', version: 36 }],
  ]) {
    const app = await open({ saved: inside, ask: no, ...how });
    assert.equal(await app.see(), '', why);
    assert.equal(app.asked(), 0, why);
  }
});

test('Apple tells them of a big change once, and only where that is asked for', async () => {
  const needs = ['declaredAgeRangeRequired', 'significantAppChangeRequiresAdultNotification'];
  const app = await open({ saved: { ...inside, ageSource: 'apple' }, needs, ask: no });
  await app.see();
  assert.deepEqual(app.told, [app.legal.BIG_CHANGE.words]);
  const again = await open({ saved: app.kept(), needs, ask: no });
  await again.see();
  assert.deepEqual(again.told, []);
  const elsewhere = await open({ saved: { ...inside, ageSource: 'apple' }, needs: [], ask: no });
  await elsewhere.see();
  assert.deepEqual(elsewhere.told, []);
});

test('somebody new is not told of a change to an app they have never seen; somebody who agrees again still is', async () => {
  const fresh = await open({ ask: async () => adult });
  fresh.legal.acceptLegal('18_plus', 'apple');
  assert.equal(fresh.kept().changeSeen, fresh.legal.BIG_CHANGE.id);
  const back = await open({ saved: { ...inside, termsVersion: 'older' }, ask: async () => adult });
  back.legal.acceptLegal('18_plus', 'apple');
  assert.equal(back.kept().changeSeen, undefined);
});
