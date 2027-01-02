// Where the Home page puts things. The page itself is run here (HomePage, Ledge and HomePet with made-up phones), and what it
// says about places and sizes is read from it: your pal's name hangs where it can be read and tapped, in every room, on every
// phone and with every text size, and the page says nothing in the same place twice.
'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const React = require('react');

const { load, nothing } = require('./helpers/gamesLoad.cjs');

const contrast = load('src/components/saint/contrast.ts');
const months = load('src/components/saint/monthlyRooms.ts');
const { PRAYER_ROOMS } = load('src/components/saint/prayerRoom.ts', { './contrast': contrast, './monthlyRooms': months });
const theme = load('src/components/saint/theme.ts', { './contrast': contrast });
const words = load('src/components/home/words.ts', { '@/components/saint/theme': theme, '@/components/saint/monthlyRooms': months });
const sky = load('src/components/home/sky.ts');
const { lookOfRoom, lookOfTheme } = load('src/components/home/look.ts', { '@/components/saint/contrast': contrast, '@/components/saint/theme': theme });
const { hangingOf } = load('src/components/home/rooms.ts', { '@/components/saint/monthlyScenes': { MONTHLY_SCENES: {} } });

/** The phone the page is on. */
let on = {};
const named = known => new Proxy({ __esModule: true, ...known }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' && /^[A-Z]/.test(k) ? k : nothing) });
const base = {
  react: React,
  'react-native': named({
    StyleSheet: { create: x => x, absoluteFill: {} },
    Platform: { OS: 'ios', Version: '26.0', isPad: false, select: o => o.ios ?? o.default },
    useWindowDimensions: () => ({ width: on.width, height: on.height, fontScale: on.text }),
  }),
  'react-native-svg': named({ default: 'Svg' }),
  'react-native-reanimated': named({ default: { View: 'Animated.View', ScrollView: 'Animated.ScrollView' }, useReducedMotion: () => true, useAnimatedStyle: () => ({}), useAnimatedScrollHandler: () => null, useSharedValue: v => ({ get: () => v, set() {} }) }),
  'react-native-safe-area-context': { useSafeAreaInsets: () => ({ top: on.top, bottom: on.bottom + 49 }) },
  'expo-linear-gradient': { LinearGradient: 'LinearGradient' },
  '@/components/saint/theme': theme,
  './sky': sky,
  './words': words,
  './motion': { useArrival: () => ({}), useGlide: () => ({}) },
};
const Pet = load('src/components/pets/HomePet.tsx', {
  ...base,
  '@/components/saint/monthlyRooms': months,
  '@/components/home/PalTag': { PalTag: 'PalTag' },
  '@/lib/pet': { usePetProgress: () => ({ petId: 'lamb', name: on.name ?? 'Pip', progress: { stage: 1, level: 1 } }) },
  './FrostLordPet': { FullSizePals: { Provider: 'Provider' } },
  './petMotion': { OnItsGround: { Provider: 'Provider' } },
  './registry': { Pet: 'Pet' },
});
const Ledge = load('src/components/home/Ledge.tsx', { ...base, './ledgeArt': load('src/components/home/ledgeArt.tsx', base), './EventRibbon': { RIBBON: 44, EventRibbon: 'EventRibbon' } });
const { HomePage } = load('src/components/home/HomePage.tsx', {
  ...base,
  '@/components/pets/HomePet': { ...Pet, HomePet: 'HomePet' },
  '@/components/saint/FocusedOnly': { FocusedOnly: 'FocusedOnly' },
  '@/components/saint/motion': { EASE_OUT: null },
  '@/components/saint/useFonts': { saintWidgetFontDesign: () => on.face },
  '@/components/winter/winterUi': { useEventOnHome: () => (on.event ? { state: { event: { title: on.event } } } : null) },
  './Ledge': { ...Ledge, Ledge: 'Ledge' },
  './today': { useDay: () => ({ prayed: null, kept: !!on.kept, doors: [], crumbs: 0, lit: 0 }) },
  './useNow': { useNow: () => on.now },
});

const LOOKS = [...Object.keys(PRAYER_ROOMS), 'theme'];
const wordsOf = new Map(LOOKS.map(name => [name, words.wordsOfRoom(name === 'theme' ? null : name)]));
const styleOf = element => Object.assign({}, ...[element.props.style].flat(9).filter(Boolean));
const PHONES = { '375x667': [20, 0], '375x812': [50, 34], '390x844': [47, 34], '393x852': [59, 34], '402x874': [62, 34], '430x932': [59, 34], '820x1180': [24, 20], '1180x820': [24, 20] };
/** The steps of the phone's own text-size setting, the larger ones of which are under Accessibility. */
const TEXTS = [1, 1.118, 1.353, 1.786, 2.143, 2.643, 3.143];

/** Opens the page in a room, and tells where everything is, from the top of the screen. */
function open({ room, phone, text = 1, face = 'default', ...rest }) {
  const [width, height] = phone.split('x').map(Number);
  const [top, bottom] = PHONES[phone];
  on = { width, height, top, bottom, text, face, now: new Date(2027, 0, 2, 10), ...rest };
  const look = room === 'theme' ? lookOfTheme(Object.values(theme.THEMES)[0]) : lookOfRoom(PRAYER_ROOMS[room].palette ?? PRAYER_ROOMS[room]);
  const tree = HomePage({ variant: room, look, words: wordsOf.get(room), scene: null, hanging: room === 'theme' ? { low: 0, zoom: 1 } : hangingOf(room) });
  const all = [];
  (function walk(e, parent) {
    if (Array.isArray(e)) return e.forEach(x => walk(x, parent));
    if (!e?.props) return;
    all.push({ e, parent });
    walk(e.props.children, e);
  })(tree, null);
  const the = type => all.find(({ e }) => e.type === type);
  const { sizes: s, board } = the('Ledge').e.props;
  const pet = the('HomePet');
  const hung = styleOf(pet.parent).top;
  const spot = Pet.spotOnPage(room, pet.e.props.page);
  const tag = Pet.HomePet(pet.e.props).props.children.find(c => c?.type === 'PalTag').props;
  // the tag as it is drawn (PalTag.tsx)
  const grown = Math.min(text, 1.5);
  const [w, h] = [Math.min(tag.wide, sky.reach(tag.name, 13 * grown, face) + 30) * tag.zoom, (18 * grown + 6) * tag.zoom];
  const left = tag.beside ? tag.x - w : tag.x - w / 2;
  // the words in the sky, line by line
  const lines = [];
  let y = top + 6;
  for (const { e, parent } of all) {
    const style = styleOf(e);
    if (e.type !== 'Text' || styleOf(parent).backgroundColor === look.wood) continue;
    const verse = style.letterSpacing !== undefined;
    const [size, line] = [style.fontSize * text, style.lineHeight * text];
    y += verse ? 10 * s.t : (style.marginTop ?? 0);
    const edge = Math.round(22 * s.t);
    for (const words of verse ? e.props.children.split('\n') : sky.linesIn(e.props.children, style.maxWidth ?? width - edge * 2, size, face)) {
      lines.push({ words, left: edge, right: edge + sky.reach(words, size, face, verse ? 0.5 : 0), top: y + line / 2 - size * 0.45, bottom: y + line / 2 + size * 0.45 });
      y += line;
    }
  }
  return { s, board, clear: board - s.above, lines, spot, head: spot.top + hung, feet: spot.feet + hung, right: width, tag: { left, right: left + w, top: tag.y + hung - h / 2, bottom: tag.y + hung + h / 2 } };
}
/** How far two boxes lie over each other, to the side and up and down. */
const over = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
/** Where the letters and the candle stand on the board (Ledge.tsx): each in the middle over its plate. (`half`: of the candle with its dish, or without.) */
function things({ s, board, clear, right }, half = 0.3) {
  if (!s.thing) return [];
  const from = (right - s.wide) / 2 + s.side;
  const plates = s.wide - s.side * 2 - 9;
  const at = (x, side, top) => ({ left: x - s.thing * side, right: x + s.thing * side, top, bottom: board });
  return [at(from + plates * 0.27, 0.4, board + s.top * 0.56 - s.thing * 0.61), at(from + plates * 0.77 + 9, half, clear)];
}
/** Every look on every phone with every text size, and with its longest and its shortest verse over it. */
function everywhere(check, verses = 2) {
  const wrong = [];
  for (const room of LOOKS) {
    const days = Array.from({ length: 12 }, (_, i) => new Date(2027, 0, 1 + i, 10)).map(day => [words.verseFor(wordsOf.get(room).verses, day), day]).sort(([a], [b]) => b.text.length - a.text.length);
    for (const phone of Object.keys(PHONES)) for (const text of TEXTS) for (const [{ ref }, now] of [days[0], days.at(-1)].slice(0, verses)) {
      const said = check(open({ room, phone, text, now, face: room === 'winter' ? 'serif' : 'default', event: room === 'winter' ? 'The Long Winter' : null }));
      if (said) wrong.push(`${room} ${phone} x${text} ${ref}: ${said}`);
    }
  }
  return wrong;
}

test('your pal\u2019s name is never behind the board, nor behind what stands on it', () => {
  assert.deepEqual(everywhere(page => {
    if (page.tag.bottom > page.board + 1) return `${Math.round(page.tag.bottom - page.board)} under the edge of the board`;
    const hidden = Math.max(0, ...things(page).map(thing => over(page.tag, thing)));
    return hidden > 2 ? `${Math.round(hidden)} behind the things on the board` : null;
  }, 1), []);
});

test('a long name keeps out from behind the letters and the candle too, and is not cut short where there is room for it', () => {
  const name = 'Bartholomew Bean';
  const wrong = [];
  for (const room of LOOKS) for (const phone of Object.keys(PHONES)) for (const text of [1, 1.118, 1.353]) for (const event of [null, 'The Long Winter']) {
    const page = open({ room, phone, text, event, name });
    const hidden = Math.max(0, ...things(page, 0.2).map(thing => over(page.tag, thing)));
    if (hidden > 4) wrong.push(`${room} ${phone} x${text}${event ? ' with the ribbon' : ''}: ${Math.round(hidden)} behind the things on the board`);
  }
  assert.deepEqual(wrong, []);
  for (const phone of ['390x844', '393x852', '402x874', '430x932']) {
    const { tag } = open({ room: 'lamp', phone, name });
    assert.ok(tag.right - tag.left > sky.reach(name, 13 * 0.85, 'default') + 30, phone);
  }
});

test('your pal\u2019s name never lies over the words in the sky', () => {
  assert.deepEqual(everywhere(page => {
    const line = page.lines.find(l => over(page.tag, l) > 2);
    return line ? `over "${line.words}"` : null;
  }), []);
});

test('in the middle of a room the name hangs under your pal, on what it stands on', () => {
  for (const phone of ['375x667', '375x812', '390x844', '393x852', '402x874', '430x932']) {
    const { tag, spot } = open({ room: 'lamp', phone });
    assert.ok(Math.abs((tag.left + tag.right) / 2 - spot.x) < 2, `${phone}: beside the chair`);
  }
});

test('the words keep clear of your pal: they end over its head, or stand beside it', () => {
  // (the closing line is the longest there is; your pal is seldom wider than 0.42 of its size to each side)
  for (const kept of [false, true]) for (const room of LOOKS) for (const phone of ['375x667', '375x812', '393x852', '430x932']) for (const text of [1, 1.118, 1.353]) {
    const { lines, head, spot } = open({ room, phone, text, kept });
    for (const line of lines) assert.ok(line.bottom <= head + 3 || line.right <= spot.x - spot.size * 0.42 + 3, `${room} ${phone} x${text}: "${line.words}"`);
  }
});
