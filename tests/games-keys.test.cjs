// The little keyboard under the word games (src/games/Keys.tsx), as fingers use it: two thumbs that overlap, a finger that
// slides off, VoiceOver, which never touches anything, and a browser that sends its click after the touch.
/* global __dirname */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { afterEach, beforeEach, mock, test } = require('node:test');
const React = require('react');

const { load, nothing } = require('./helpers/gamesLoad.cjs');

beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => mock.timers.reset());

/** The keyboard, as it is drawn. `key(name)` is what a finger finds there; drawn again, it still knows what it knew. */
function keyboard(more = {}, OS = 'ios') {
  const wrote = [];
  const kept = [];
  let at = 0;
  const { Keys } = load('src/games/Keys.tsx', {
    react: { ...React, useRef: first => (kept[at++] ??= { current: first }), useEffect() {} },
    'react-native': { Platform: { OS }, StyleSheet: { create: x => x, hairlineWidth: 1 }, Text: 'Text', View: 'View', useWindowDimensions: () => ({ width: 390, height: 844 }) },
    '@/components/saint/GroupKit': { PressScale: 'PressScale' },
    '@/components/saint/theme': { useTheme: () => ({ theme: { ink: '#000', bg: '#fff', surface: '#eee', line: '#ccc' } }) },
    'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path' },
    './ui': nothing,
  });
  const key = name => {
    at = 0;
    const all = [];
    const walk = el => {
      if (Array.isArray(el)) return el.forEach(walk);
      if (!React.isValidElement(el)) return;
      if (el.type === 'PressScale') all.push(el.props);
      walk(el.props.children);
    };
    walk(Keys({ onLetter: l => wrote.push(l), onDelete: () => wrote.push('<'), onEnter: () => wrote.push('!'), enterLabel: 'Enter', ...more }));
    const hit = all.find(k => k.accessibilityLabel === name);
    assert.ok(hit, `there is a key "${name}"`);
    return hit;
  };
  return { key, wrote };
}

test('two thumbs that overlap write two letters, in the order they landed', () => {
  const { key, wrote } = keyboard();
  // the second is down before the first is up. React Native then gives its onPress to one of them only.
  key('m').onTouchStart();
  key('a').onTouchStart();
  key('m').onTouchEnd();
  key('m').onPress();
  key('a').onTouchEnd();
  assert.deepEqual(wrote, ['m', 'a']);
});

test('a tap is one letter, and a second tap on the same key another', () => {
  const { key, wrote } = keyboard();
  for (const name of ['n', 'n', 'Delete', 'Enter']) {
    const finger = { nativeEvent: { pageX: 20, pageY: 700 } };
    key(name).onTouchStart(finger);
    mock.timers.tick(60);
    key(name).onTouchEnd(finger);
    key(name).onPress();
    mock.timers.tick(90);
  }
  assert.deepEqual(wrote, ['n', 'n', '<', '!']);
});

test('Enter waits until the finger leaves it, and a finger that swiped the page back or slid away sends nothing', () => {
  const at = (pageX, pageY = 700) => ({ nativeEvent: { pageX, pageY } });
  const { key, wrote } = keyboard();
  key('Enter').onTouchStart(at(12));
  assert.deepEqual(wrote, [], 'not yet');
  key('Enter').onTouchCancel(); // (the page took the finger: it is a swipe back)
  mock.timers.tick(1000);
  key('Enter').onTouchStart(at(12));
  key('Enter').onTouchEnd(at(150));
  key('Enter').onPress();
  assert.deepEqual(wrote, []);
  mock.timers.tick(1000);
  key('Enter').onTouchStart(at(20));
  key('Enter').onPress(); // (an iPhone says this before the finger is gone)
  key('Enter').onTouchEnd(at(23, 704));
  assert.deepEqual(wrote, ['!']);
});

test('in a browser the place of a finger is only known of each finger, and Enter works all the same', () => {
  const at = pageX => ({ nativeEvent: { changedTouches: [{ pageX, pageY: 700 }] } });
  const { key, wrote } = keyboard({}, 'web');
  key('Enter').onTouchStart(at(30));
  key('Enter').onTouchEnd(at(33));
  key('Enter').onPress();
  assert.deepEqual(wrote, ['!'], 'once');
  mock.timers.tick(1000);
  key('Enter').onTouchStart(at(30));
  key('Enter').onTouchEnd(at(150));
  assert.deepEqual(wrote, ['!'], 'slid away');
});

test('on Android a key listens to its press alone', () => {
  // (a second finger that comes down elsewhere is told to the key under the first one)
  const { key, wrote } = keyboard({}, 'android');
  assert.deepEqual([key('t').onTouchStart, key('t').onTouchEnd], [undefined, undefined]);
  key('t').onPress();
  key('Enter').onPress();
  assert.deepEqual(wrote, ['t', '!']);
});

test('on the pages with these keys a swipe over them does not go back, because it would write a letter first', () => {
  const src = path.resolve(__dirname, '../src');
  const pages = fs.readdirSync(src, { recursive: true }).filter(f => f.endsWith('.tsx') && /from '(@\/games|\.|\.\.)\/Keys'/.test(fs.readFileSync(path.join(src, f), 'utf8')));
  assert.ok(pages.length >= 2);
  for (const f of pages) assert.match(fs.readFileSync(path.join(src, f), 'utf8'), /<Stack\.Screen options=\{\{ fullScreenGestureEnabled: false \}\} \/>/, f);
});

test('the click a browser sends a little after the touch is the same tap', () => {
  const { key, wrote } = keyboard();
  key('e').onTouchStart();
  key('e').onTouchEnd();
  mock.timers.tick(300);
  key('e').onPress();
  assert.deepEqual(wrote, ['e']);
});

test('VoiceOver and a mouse press without touching, and that works every time, also after a finger', () => {
  const { key, wrote } = keyboard();
  key('s').onPress();
  key('s').onPress();
  key('s').onTouchStart();
  key('s').onTouchCancel(); // (the finger slid away)
  mock.timers.tick(1000);
  key('s').onPress();
  assert.deepEqual(wrote, ['s', 's', 's', 's']);
});

test('while the tiles turn no key does anything', () => {
  const { key, wrote } = keyboard({ disabled: true });
  key('q').onTouchStart();
  key('q').onTouchEnd();
  assert.deepEqual(wrote, []);
  assert.equal(key('q').disabled, true, 'and a press does not come through either');
});
