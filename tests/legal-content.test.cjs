// What people post: what the app says about it has to be true, and somebody whose words sound as if they were in danger is told who to
// call, also when those words could not be posted. The real server functions and the real screens run here, with everything around them
// stood in for. What happens to a report afterwards: supabase/tests/legal_reports.test.sql.
/* global __dirname */
'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { setImmediate: turn } = require('node:timers/promises');
const { test } = require('node:test');
const ts = require('typescript');

const { edge } = require('./helpers/edgeFunctions.cjs');
const { anything } = require('./helpers/labsHarness.cjs');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const ROOT = path.join(__dirname, '..');
const read = file => readFileSync(path.join(ROOT, file), 'utf8');
const compiled = new Map();
const compile = file => {
  if (!compiled.has(file)) {
    compiled.set(file, ts.transpileModule(read(file), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true },
    }).outputText);
  }
  return compiled.get(file);
};

/** A screen of the app on a phone that is not there. `answer`: what the server says to whatever is posted. */
function screen(file, { answer = { ok: true }, os = 'ios', props = {}, name = 'default' } = {}) {
  const runtime = createRuntime(assert.fail);
  const { api } = runtime;
  const said = [];
  const opened = [];
  const posted = [];
  let touch = [];
  const wordsIn = node => (node == null || typeof node === 'boolean' ? '' : Array.isArray(node) ? node.map(wordsIn).join('') : typeof node === 'object' ? wordsIn(node.props?.children) : `${node}`);
  const box = kind => Object.defineProperty(p => {
    if (typeof p.onPress === 'function' && !p.disabled) touch.push({ label: p.accessibilityLabel ?? wordsIn(p.children), press: p.onPress });
    if (typeof p.onChangeText === 'function') touch.push({ label: 'type', press: p.onChangeText });
    return p.visible === false ? null : api.createElement(api.Fragment, null, typeof p.children === 'function' ? p.children({ pressed: false }) : p.children);
  }, 'name', { value: kind });
  const words = kind => Object.defineProperty(p => api.createElement(box(kind), p, p.title, p.subtitle, p.label, p.children), 'name', { value: kind });
  const boxes = new Map();
  const native = new Proxy({ Platform: { OS: os, Version: '26.1' }, StyleSheet: { create: s => s, absoluteFill: {}, hairlineWidth: 1 }, Dimensions: { get: () => ({ width: 390, height: 844 }) }, Linking: { openURL: async url => void opened.push(url) } },
    { get: (t, k) => t[k] ?? (/^[A-Z]/.test(String(k)) ? boxes.get(k) ?? boxes.set(k, box(String(k))).get(k) : anything(`react-native.${String(k)}`)) });
  const flat = new Proxy({ __esModule: true }, { get: (t, k) => t[k] ?? (boxes.get(k) ?? boxes.set(k, words(String(k))).get(k)) });
  const look = { FONTS: {}, useTheme: () => ({ theme: {} }), useThemedStyles: make => make({}) };
  const modules = {
    react: api, 'react-native': native,
    'react-native-reanimated': { __esModule: true, default: { View: box('Animated.View') }, useSharedValue: v => ({ get: () => v, set() {} }), useAnimatedStyle: () => ({}), useReducedMotion: () => true, interpolate: () => 0, Easing: anything('Easing'), withTiming: v => v, withDelay: (_, v) => v, withRepeat: v => v, cancelAnimation() {} },
    'expo-web-browser': { openBrowserAsync: async url => void opened.push(url) },
    'expo-router': { useLocalSearchParams: () => ({}) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) },
    '@/components/saint/Common': flat, '@/components/saint/theme': look,
    '@/components/saint/HapticPressable': { Pressable: box('Pressable') }, '@/components/saint/SafeArea': { SafeAreaView: box('SafeAreaView') },
    '@/components/saint/useFonts': { useSaintFonts: () => true }, '@/components/saint/appDisplay': { useAppDisplay: () => ({ simple: false }) },
    '@/components/saint/authHaptics': { authHaptic() {}, prayerHaptic() {}, softHaptic() {} },
    '@/components/pets/anim': { useOnShow: () => false }, '@/components/pets/LyingPets': { lyingFeetOffset: () => 0 },
    '@/components/pets/ScreenPet': { ScreenPet: box('ScreenPet'), PopHearts: box('PopHearts'), petFeetOffset: () => 0 },
    '@/lib/auth': { useAuth: () => ({ session: { user: { id: 'anna' } } }) }, '@/lib/pet': { usePetChoice: () => ({ name: 'Woolly' }) },
    '@/lib/say': { say: t => void said.push(t), useSay() {}, useSayStep() {} },
    '@/lib/supabase': { supabase: { functions: { invoke: async (fn, { body }) => (posted.push({ fn, body }), { data: answer, error: null }) } } },
    '@/lib/safety': { REPORT_REASONS: run('src/lib/safety.ts', { '@/lib/localCache': {}, '@/lib/supabase': {} }).REPORT_REASONS, reportContent: async (...asked) => (posted.push(asked), null) },
  };
  function run(f, given) {
    const mod = { exports: {} };
    const need = id => {
      if (id in given) return given[id];
      if (id === '@/components/saint/CrisisHelp' || id === '@/components/saint/ReportSheet') return run(`src/components/saint/${id.split('/').pop()}.tsx`, given);
      return given === modules ? new Proxy({}, { get: (_, k) => (k === '__esModule' ? true : /^[A-Z]/.test(String(k)) ? box(String(k)) : anything(`${id}.${String(k)}`)) }) : assert.fail(`unexpected import ${id} in ${f}`);
    };
    // the wait of two and a half seconds while it looks is over at once
    new Function('require', 'module', 'exports', 'setTimeout', 'setInterval', 'clearInterval', compile(f))(need, mod, mod.exports, done => void queueMicrotask(done), () => 0, () => {});
    return mod.exports;
  }
  const Page = run(file, modules)[name];
  const element = api.createElement(Page, props);
  const show = () => ((touch = []), runtime.settle(element).replace(/\s+/g, ' '));
  let text = show();
  return {
    said, opened, posted,
    text: () => text,
    has: label => touch.some(t => t.label.includes(label)),
    press: async (label, value) => {
      // (the innermost one: what lies around a button holds its words too)
      const found = touch.filter(t => t.label.includes(label)).sort((a, b) => a.label.length - b.label.length)[0];
      assert.ok(found, `no \u201c${label}\u201d among ${touch.map(t => t.label).join(' | ')}`);
      found.press(value ?? {});
      // what is drawn starts something, and that brings up something else
      for (let i = 0; i < 4; i++) {
        text = show();
        await turn();
      }
      return (text = show());
    },
  };
}

const HELP = /You are not alone/;
const DANGER = { sensitive: 'self-harm' };
const PARTNER = { partner: { id: 'p1', body: 'For my brother' } };
const OURS = { partner: { id: null, body: 'For my mom. She is lonely.' } };
const REFUSED = { ok: false, reason: 'moderation_blocked' };
const pair = async answer => {
  const s = screen('src/app/pair.tsx', { answer });
  await s.press('type', 'For my mother');
  await s.press('Find someone to pray for');
  return s;
};

/* ------------------------------ who to call ------------------------------ */

test('the server says that somebody may be in danger, also about words it does not let through', async () => {
  const ann = { id: 'aaaaaaaa-0000-4000-8000-000000000001', is_anonymous: true };
  const prayer = '11111111-1111-4111-8111-111111111111';
  const post = async (fn, body, answer) => {
    const f = edge(fn, { people: { ann }, tables: { prayers: [{ id: prayer, user_id: ann.id, body: 'For my mother', approved: 'y' }], prayer_updates: [], pair_intents: [], pair_matches: [], user_blocks: [], prayer_interaction_schedule: [] }, ai: { say: () => JSON.stringify(answer) } });
    return (await f.run(body, 'ann')).said;
  };
  const posts = { 'submit-prayer': { body: 'x' }, 'submit-pair-intent': { body: 'x' }, 'submit-prayer-update': { prayer_id: prayer, kind: 'setback', note: 'x' } };
  for (const [fn, body] of Object.entries(posts)) {
    for (const allow of [true, false]) {
      const danger = await post(fn, body, { allow, reason: 'methods', ...DANGER });
      assert.deepEqual([danger.ok, danger.sensitive], [allow, 'self-harm'], `${fn}, ${allow ? 'posted' : 'refused'}`);
      const calm = await post(fn, body, { allow, reason: 'spam' });
      assert.equal('sensitive' in calm, false, `${fn}: no help where none is needed`);
      assert.equal('sensitive' in (await post(fn, body, { allow, sensitive: 'Call Jane on 555 0100' })), false, 'nothing of the moderator\u2019s own words reaches the phone');
    }
    // and the moderator is told that it may say so about both
    assert.match(read(`supabase/functions/${fn}/index.ts`), /\{"allow": false, "reason": "<one short phrase>", "sensitive": "self-harm"\}/);
  }
});

test('the help box: three ways, in words that promise nobody', async () => {
  for (const [os, sms] of [['ios', 'sms:741741&body=HOME'], ['android', 'sms:741741?body=HOME']]) {
    const s = screen('src/components/saint/CrisisHelp.tsx', { os, name: 'CrisisHelp' });
    for (const way of ['Call 988', 'Text HOME', 'Find a helpline']) await s.press(way);
    assert.deepEqual(s.opened, ['tel:988', sms, 'https://findahelpline.com']);
    assert.match(s.text(), /911/);
    assert.doesNotMatch(s.text(), /\b(we|us|our|we\u2019ll|help is on|someone will)\b/i, 'nobody of ours is there, and nobody is sent');
    assert.equal(s.said.length, 1, 'somebody who cannot see hears that it is there');
  }
});

test('a prayer that sounds like danger brings up the help box, posted or refused', async () => {
  const write = async answer => {
    const s = screen('src/app/prayerRequest.tsx', { answer });
    await s.press('type', 'I have the pills next to me');
    assert.doesNotMatch(s.text(), HELP);
    await s.press('Offer this prayer');
    assert.equal(s.posted.length, 1);
    return s.text();
  };
  assert.match(await write({ ok: true, id: 'x', ...DANGER }), HELP);
  const refused = await write({ ...REFUSED, ...DANGER });
  assert.match(refused, HELP);
  assert.doesNotMatch(refused, /guidelines/, 'nobody in danger is sent away with the house rules');
  assert.doesNotMatch(await write({ ok: true, id: 'x' }), HELP);
  const rude = await write(REFUSED);
  assert.match(rude, /guidelines/);
  assert.doesNotMatch(rude, HELP);
});

test('the same while pairing up', async () => {
  assert.match((await pair({ ok: true, ...PARTNER, ...DANGER })).text(), HELP);
  assert.doesNotMatch((await pair({ ok: true, ...PARTNER })).text(), HELP);
  const refused = await pair({ ...REFUSED, ...DANGER });
  assert.match(refused.text(), HELP);
  assert.doesNotMatch(refused.text(), /guidelines/);
  // and it is gone with the next try
  assert.match((await pair(REFUSED)).text(), /guidelines/);
});

test('the same for an update to a prayer, and in the letter', () => {
  const sheet = read('src/app/myPrayers.tsx');
  assert.match(sheet, /const inDanger = data\?\.sensitive === 'self-harm';\n\s+if \(data\?\.ok === false\) \{\n\s+if \(inDanger\) setHelp\('refused'\);/);
  assert.match(sheet, /if \(inDanger\) \{\n\s+setHelp\('saved'\);/);
  assert.equal(sheet.match(/<CrisisHelp/g).length, 2);
  const letter = read('src/app/labs/letter.tsx');
  assert.ok(letter.indexOf('setSensitive(typeof data') < letter.indexOf('data?.ok === false'), 'known before it is refused');
  assert.equal(letter.match(/<CrisisHelp/g).length, 2);
});

/* ------------------------------ nothing that is not so ------------------------------ */

test('pairing says what it is: words that somebody left, and not a person who is there now', async () => {
  const pages = [];
  for (const answer of [{ ok: true, ...PARTNER }, { ok: true, ...OURS }]) {
    const s = await pair(answer);
    pages.push(screen('src/app/pair.tsx').text(), s.text(), await s.press('Begin praying'), await s.press('End early'));
  }
  for (const page of pages) assert.doesNotMatch(page, /exact moment|right at this|each other|pray(ing)? together|held you up|not saved|one other person/i);
  assert.match(pages[0], /up to 90 days/, 'how long it is kept (supabase/migrations/20270104_privacy_keep_less.sql)');
});

test('a starter intention of ours says that it is ours, and only somebody\u2019s own can be reported', async () => {
  const theirs = await pair({ ok: true, ...PARTNER });
  assert.match(theirs.text(), /SOMEBODY WROTE/);
  assert.ok(theirs.has('Report this intention'));
  const ours = await pair({ ok: true, ...OURS });
  assert.match(ours.text(), /Nobody is waiting right now/);
  assert.match(ours.text(), /WRITTEN BY SAINT CENTRAL/);
  assert.doesNotMatch(ours.text(), /SOMEBODY WROTE/);
  assert.ok(!ours.has('Report this intention'));
});

test('the report sheet promises nothing that we may not be able to keep', async () => {
  const seen = [];
  for (const reason of ['Bullying', 'Sexual content', 'Someone may be in danger', 'Uses my work']) {
    const s = screen('src/components/saint/ReportSheet.tsx', { name: 'ReportSheet', props: { target: { type: 'prayer', id: 'p1' }, onClose() {} } });
    seen.push(s.text(), await s.press(reason), await s.press('Send report'));
    assert.equal(s.posted.length, 1);
    if (reason === 'Sexual content') assert.match(seen.at(-2), /48 hours/, 'the Take It Down Act: how to ask, and how long it takes');
    if (reason === 'Uses my work') assert.match(seen.at(-2), /DMCA/);
    if (reason === 'Someone may be in danger') assert.match(seen.at(-1), /None of us can reach the person.*911.*988/);
  }
  for (const words of seen) assert.doesNotMatch(words, /anonymous|remove anything|zero tolerance|24 hours|will be (banned|removed)|always|never/i);
});
