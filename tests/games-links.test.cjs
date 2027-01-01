// Invitations to a game room (src/lib/roomInvite.ts, src/lib/roomLinks.ts), the way in from a tapped link through the
// welcome, the age page and the sign-in wall (src/app/_layout.tsx), the quiet way to play from a circle
// (src/app/group/[id].tsx), and who is told that Prayer Island has grown (src/lib/drops.ts, src/components/drops).
/* global __dirname */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const { load, nothing } = require('./helpers/gamesLoad.cjs');

globalThis.__DEV__ = false;
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const APP = 'https://apps.apple.com/app/id6742437524';

const Invite = load('src/lib/roomInvite.ts');
const Words = load('src/games/party/ui/words.ts');
const Messages = load('src/games/party/messages.ts');

/* ------------------------------ the code, the link, the message ------------------------------ */

test('a code is four of the letters a room can have, and nothing else is one', () => {
  assert.equal(Invite.ROOM_LETTERS, Messages.CODE_LETTERS);
  for (const yes of ['KTRW', 'ktrw', ' k t r w ', 'KTRW.', 'K-T-R-W']) assert.equal(Invite.roomCode(yes), 'KTRW', yes);
  for (const no of ['', 'KTR', 'KTRWX', 'HELL', 'KTR1', 'KTRA', '<KT>', null, undefined, 7, ['KTRW'], {}, `KTRW${' '.repeat(60)}`]) {
    assert.equal(Invite.roomCode(no), null, JSON.stringify(no));
  }
});

test('four clean letters are all that is taken from a link', () => {
  for (const [link, code] of [
    ['prayer://games/party?code=KTRW', 'KTRW'],
    ['prayer:///games/party?code=ktrw', 'KTRW'],
    ['PRAYER://games/party/?code=KTRW#top', 'KTRW'],
    ['prayer://games/party?code=%20k%20t%20r%20w', 'KTRW'],
    ['prayer://games/party?game=potluck&practice=1&code=KTRW&x=<b>', 'KTRW'],
    // a room link with no proper code in it
    ['prayer://games/party', ''],
    ['prayer://games/party?code=', ''],
    ['prayer://games/party?code=HELL', ''],
    ['prayer://games/party?code=%E0%A4%A', ''],
    // and links that are somebody else's business
    ['prayer:///prayerRequest', null],
    ['prayer://games/partygoers?code=KTRW', null],
    ['prayer://group/12?next=prayer://games/party?code=KTRW', null],
    ['', null],
    [null, null],
  ]) assert.equal(Invite.codeInLink(link), code, String(link));
  for (let i = 0; i < 500; i++) {
    const code = Messages.newCode();
    assert.equal(Invite.codeInLink(Invite.roomLink(code)), code);
  }
});

test('what the app opens is written afresh, and a second tap on the same link counts', () => {
  const { redirectSystemPath } = load('src/app/+native-intent.ts');
  const open = link => redirectSystemPath({ path: link, initial: false });
  assert.match(open('prayer://games/party?code=ktrw&practice=1&x=<b>'), /^\/games\/party\?code=KTRW&tap=\d+$/);
  assert.notEqual(open('prayer://games/party?code=KTRW'), open('prayer://games/party?code=KTRW'));
  assert.equal(open('prayer://games/party?code=HELL&game=potluck'), '/games/party');
  for (const other of ['prayer:///prayerRequest', 'prayer:///explore', 'prayer://', 'https://saintcentral.app/', null, undefined]) assert.equal(open(other), other);
});

test('the invitation: the code first, how to use it, and the app last', () => {
  for (let i = 0; i < 1500; i++) {
    const code = Messages.newCode();
    for (const app of [APP, 'https://saintcentral.app']) {
      const text = Invite.inviteText(code, app);
      assert.equal(text.split('\n')[0], code);
      assert.ok(text.endsWith(app), 'the address is last, so that a chat shows its picture');
      // pasted whole into the page where codes are typed, in capitals or not
      assert.equal(Words.codeIn(text), code);
      assert.equal(Words.codeIn(text.toLowerCase()), code);
    }
  }
  const text = Invite.inviteText('KTRW', APP);
  assert.doesNotMatch(text, /prayer:\/\//, 'a chat does not make that into something to tap');
  assert.doesNotMatch(text, /circle|prayed|\bgroup\b/i, 'it gives nothing away');
  // the app is 18+, and a message like this is soon passed on to a family's children
  assert.ok(text.includes('For adults, 18 and up.'));
  // the buttons it names are really there
  assert.ok(text.includes('open Story, tap Party mode, then Join with a code'));
  assert.match(read('src/components/app-tabs.tsx'), /'Story'/);
  assert.match(read('scripts/build-long-way-home.js'), /Party mode<\/button>/);
  assert.match(read('src/games/party/ui/StartPage.tsx'), /title="Join with a code"/);
});

/* ------------------------------ from the link to the door ------------------------------ */

// The app's real root layout, with its effects run by hand (as tests/prayer-widget-navigation.test.cjs does).
function navigation() {
  let state;
  let cursor = 0;
  const hooks = [];
  const effects = [];
  const went = [];
  const react = {
    useRef: initial => (hooks[cursor++] ??= { current: initial }),
    useEffect(effect, dependencies) {
      const i = cursor++;
      const before = hooks[i];
      if (!before || dependencies.some((value, k) => !Object.is(value, before[k]))) {
        hooks[i] = dependencies;
        effects.push(effect);
      }
    },
    createContext: value => ({ value, Provider: 'RoomsOpen' }),
    useContext: context => context.value,
  };
  const noop = () => {};
  const expoRouter = {
    useSegments: () => state.segments,
    useGlobalSearchParams: () => state.params,
    useRouter: () => router,
    Stack: { Screen: noop, Protected: noop },
  };
  const router = Object.fromEntries(['replace', 'push', 'navigate', 'dismissTo'].map(how => [how, to => went.push([how, to])]));
  const AccountTour = () => {};
  const DropGate = () => {};
  const jsx = (type, props) => ({ type, props });
  const modules = {
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { AppState: { addEventListener: () => ({ remove: noop }) }, LogBox: { ignoreLogs: noop }, Appearance: { getColorScheme: () => 'light' }, Platform: { OS: 'android' }, useColorScheme: () => 'light' },
    'expo-router': expoRouter,
    'expo-notifications': { useLastNotificationResponse: () => null },
    'expo-splash-screen': { preventAutoHideAsync: async () => {}, hideAsync: async () => {} },
    'expo-system-ui': { setBackgroundColorAsync: async () => {} },
    '@/lib/auth': { useAuth: () => state.auth },
    '@/lib/legal': { useLegalRecord: () => state.agreed, isAccepted: agreed => agreed },
    '@/lib/notifications': { registerForPushNotifications: async () => null },
    '@/lib/roomLinks': load('src/lib/roomLinks.ts', { react, 'expo-router': expoRouter }),
    '@/components/saint/AccountTour': { AccountTour },
    '@/components/drops/DropGate': { DropGate },
    '@/components/saint/useFonts': { useSaintFonts: () => true },
    '@/components/saint/appDisplay': { useAppDisplay: () => ({ simple: state.simple }) },
    '@/components/saint/theme': { THEMES: { cream: {}, navy: {} }, useTheme: () => ({ theme: {} }) },
    '@/components/pets/registry': { PETS: [] },
  };
  const js = ts.transpileModule(read('src/app/_layout.tsx'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', `${js}\nexports.RootStack = RootStack; exports.RoomsGate = RoomsGate;`)(mod, mod.exports, name => modules[name] ?? nothing);
  let view;
  const shows = part => view.props.children.some(child => child?.type === part);
  return {
    /** Draws the app as it is now, and says where it went. `room`: the code in the address of the page on screen. */
    at(screen, { signedIn = false, loading = false, simple = false, agreed = true, tour = false, room } = {}) {
      state = {
        segments: screen.split('/'),
        params: room === undefined ? {} : { code: room, tap: '1' },
        auth: { session: signedIn ? { user: { id: 'me' } } : null, loading, accountTourPending: tour, finishAccountTour: noop },
        simple,
        agreed,
      };
      cursor = 0;
      went.length = 0;
      view = mod.exports.RootStack();
      for (const effect of effects.splice(0)) effect();
      return went.map(([, to]) => to);
    },
    how: () => went.map(([how]) => how),
    tour: () => shows(AccountTour),
    news: () => shows(DropGate),
    roomsOpen: () => mod.exports.RoomsGate({ children: null }).props.value,
  };
}
const ROOM = '/games/party?code=KTRW';
const IN = { signedIn: true };

test('signed in, an invitation opens its room and nothing else happens, from a cold start or a warm one', () => {
  for (const simple of [false, true]) {
    const nav = navigation();
    assert.deepEqual(nav.at('games/party', { ...IN, simple, room: 'KTRW', loading: true }), []);
    assert.deepEqual(nav.at('games/party', { ...IN, simple, room: 'KTRW' }), []);
    assert.deepEqual(nav.at('(tabs)', { ...IN, simple }), []);
    assert.deepEqual(nav.at('games/party', { ...IN, simple, room: 'KTRW' }), []);
    // another invitation, tapped in the room
    assert.deepEqual(nav.at('games/party', { ...IN, simple, room: 'BCDF' }), []);
    assert.deepEqual(nav.at('(tabs)', { ...IN, simple }), []);
  }
});

test('signed out, the room opens after the sign-in, once', () => {
  for (const simple of [false, true]) {
    const nav = navigation();
    assert.deepEqual(nav.at('games/party', { simple, room: 'KTRW', loading: true }), []);
    assert.deepEqual(nav.at('games/party', { simple, room: 'KTRW' }), ['/auth']);
    assert.deepEqual(nav.at('auth', { simple }), []);
    assert.deepEqual(nav.at('auth', { ...IN, simple }), [ROOM]);
    assert.deepEqual(nav.at('games/party', { ...IN, simple, room: 'KTRW' }), []);
    // leaving the room does not bring it back, and neither does signing in another time
    assert.deepEqual(nav.at('(tabs)', { ...IN, simple }), []);
    assert.deepEqual(nav.at('(tabs)', { simple }), ['/auth']);
    assert.deepEqual(nav.at('auth', { ...IN, simple }), ['/']);
  }
});

test('an invitation tapped on the welcome screen goes back to that screen, and the last one tapped counts', () => {
  const nav = navigation();
  assert.deepEqual(nav.at('auth'), []);
  assert.deepEqual(nav.at('games/party', { room: 'KTRW' }), ['/auth']);
  // (`replace` would leave two welcome screens, one behind the other)
  assert.deepEqual(nav.how(), ['dismissTo']);
  assert.deepEqual(nav.at('auth'), []);
  assert.deepEqual(nav.at('games/party', { room: 'BCDF' }), ['/auth']);
  assert.deepEqual(nav.at('auth'), []);
  assert.deepEqual(nav.at('auth', IN), ['/games/party?code=BCDF']);
});

test('only a proper code is kept for after the sign-in', () => {
  for (const room of [undefined, '', 'HELL', 'KTRWX', '<b>', '../store']) {
    const nav = navigation();
    assert.deepEqual(nav.at('games/party', { room }), ['/auth'], String(room));
    assert.deepEqual(nav.at('auth'), []);
    assert.deepEqual(nav.at('auth', IN), ['/'], String(room));
  }
  // a code on another page is not an invitation
  const nav = navigation();
  assert.deepEqual(nav.at('groups', { room: 'KTRW' }), ['/auth']);
  assert.deepEqual(nav.at('auth', IN), ['/']);
});

test('a new guest gets the room first, and the tour when they come home', () => {
  const nav = navigation();
  const fresh = { ...IN, tour: true };
  nav.at('games/party', { room: 'KTRW' });
  assert.deepEqual(nav.at('auth', fresh), [ROOM]);
  nav.at('games/party', { ...fresh, room: 'KTRW' });
  assert.equal(nav.tour(), false);
  nav.at('(tabs)', fresh);
  assert.equal(nav.tour(), true);
  assert.equal(nav.news(), false, 'and no news on top of the tour');
});

test('the door of a room stays shut until they are signed in and past the age and terms page', () => {
  const nav = navigation();
  for (const [how, open] of [
    [{ loading: true, signedIn: true }, false],
    [{ signedIn: false }, false],
    [{ signedIn: true, agreed: false }, false],
    [{ signedIn: true }, true],
  ]) {
    nav.at('games/party', { ...how, room: 'KTRW' });
    assert.equal(nav.roomsOpen(), open, JSON.stringify(how));
  }
  assert.match(read('src/app/games/party.tsx'), /if \(!useRoomsOpen\(\)\) return/);
});

/* ------------------------------ a circle plays together ------------------------------ */

test('a circle has one quiet way to play, for its members only, that carries nothing of the circle with it', () => {
  const page = read('src/app/group/[id].tsx');
  assert.equal(page.match(/\/games/g).length, 1);
  assert.match(page, /router\.push\('\/games\/party'\)/, 'no id, no name, no code of the circle goes along');
  const [share, play, notMember] = ['Share a prayer with this circle', 'Play together', ') : group.is_public ? ('].map(words => page.indexOf(words));
  assert.ok(share > 0 && share < play && play < notMember, 'after the prayer, and only for members');
});

/* ------------------------------ Prayer Island has grown ------------------------------ */

const DAY = 24 * 60 * 60 * 1000;
const ago = days => new Date(Date.now() - days * DAY).toISOString();

/** src/lib/drops.ts with a phone that remembers and a database with these releases in it. */
function drops(releases = []) {
  const kept = {};
  const dates = load('src/lib/winterDates.ts');
  return load('src/lib/drops.ts', {
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async k => kept[k] ?? null, setItem: async (k, v) => void (kept[k] = v), removeItem: async k => void delete kept[k] } },
    '@/components/pets/collectionData': { COLLECTION_SCENES: [] },
    '@/components/pets/collectionDecor': { isCollectionDecor: () => false },
    '@/components/pets/trinketArt': { TRINKET_INFO: {} },
    '@/components/pets/registry': { isPetId: id => ['rat', 'frostLord'].includes(id) },
    '@/components/saint/prayerRoom': { PRAYER_ROOMS: { m2027jan: {}, winter: {} } },
    '@/lib/releases': { RELEASE_SCHEDULE: {} },
    '@/lib/supabase': { supabase: { from: () => ({ select: async () => ({ data: releases, error: null }) }) } },
    '@/lib/winterEvent': { ...dates, realStart: event => event.starts_on },
  });
}
const keys = items => items.map(i => i.key);
const JANUARY = [
  { id: 'room:m2027jan', release_at: '2027-01-01T05:00:00Z' },
  { id: 'pet:rat', release_at: '2027-01-01T05:00:00Z' },
  // a row in the database can not make up a place
  { id: 'place:elsewhere', release_at: '2027-01-01T05:00:00Z' },
];

test('whoever was here before is told once that the island has grown, after everything else that is new', async () => {
  const D = drops(JANUARY);
  const first = await D.loadNewDrops('me', '2027-01-03', [], null, ago(90));
  assert.deepEqual(keys(first), ['pet:rat', 'room:m2027jan', 'place:games']);
  await D.markDropsSeen('me', keys(first));
  assert.deepEqual(await D.loadNewDrops('me', '2027-01-04', [], null, ago(91)), []);
  // once for each account
  assert.deepEqual(keys(await D.loadNewDrops('another', '2027-01-04', [], null, ago(400))), ['pet:rat', 'room:m2027jan', 'place:games']);
});

test('those who update late still hear of it, and after two months it is old news', async () => {
  const D = drops(JANUARY);
  assert.deepEqual(keys(await D.loadNewDrops('me', '2027-02-10', [], null, ago(90))), ['place:games']);
  assert.deepEqual(await D.loadNewDrops('me', '2027-03-15', [], null, ago(90)), []);
  assert.deepEqual(await D.loadNewDrops('me', '2026-12-31', [], null, ago(90)), [], 'not before it is out');
});

test('a brand-new account is left to settle in, and hears of it another day', async () => {
  const D = drops(JANUARY);
  assert.deepEqual(keys(await D.loadNewDrops('new', '2027-01-03', [], null, new Date().toISOString())), ['pet:rat', 'room:m2027jan']);
  assert.ok(keys(await D.loadNewDrops('new', '2027-01-05', [], null, ago(1.1))).includes('place:games'));
  // an account whose age is not known has been here a while
  assert.ok(keys(await D.loadNewDrops('old', '2027-01-03', [], null, undefined)).includes('place:games'));
});

test('it is in the patch notes too, once, on its own day', async () => {
  const D = drops(JANUARY);
  const weeks = await D.loadDropHistory('2027-02-20', [], null);
  const there = weeks.flatMap(w => w.items).filter(i => i.kind === 'place');
  assert.deepEqual(there, [{ key: 'place:games', kind: 'place', id: 'games', day: '2027-01-01' }]);
  assert.equal(await D.latestDropDay('2027-01-03', [], null), '2027-01-01');
  assert.match(read('src/app/patchNotes.tsx'), /item\.kind === 'place'/, 'with a picture of its own');
});

/** The real gate (src/components/drops/DropGate.tsx), drawn again and again until it settles, as React would. */
function gate({ items, busy = false, home = true }) {
  const state = [];
  const done = [];
  const went = [];
  const now = { busy, home };
  let i = 0;
  let again = false;
  let shown;
  const react = {
    useState(initial) {
      const k = i++;
      if (!(k in state)) state[k] = typeof initial === 'function' ? initial() : initial;
      return [state[k], next => {
        const value = typeof next === 'function' ? next(state[k]) : next;
        if (!Object.is(value, state[k])) {
          state[k] = value;
          again = true;
        }
      }];
    },
    useEffect(effect, dependencies) {
      const k = i++;
      if (!state[k] || dependencies.some((d, n) => !Object.is(d, state[k][n]))) {
        state[k] = dependencies;
        effect();
      }
    },
  };
  const DropShowcase = () => null;
  const { DropGate } = load('src/components/drops/DropGate.tsx', {
    react: { __esModule: true, ...react, default: { createElement: (type, props) => ({ type, props }) } },
    'expo-router': { useSegments: () => (now.home ? ['(tabs)'] : ['(tabs)', 'story']) },
    '@/lib/auth': { useAuth: () => ({ session: { user: { id: 'me', created_at: ago(90) } } }) },
    '@/lib/drops': { loadNewDrops: () => ({ then: f => (f(items), { catch() {} }) }), markDropsSeen: async (_who, k) => void done.push(...k) },
    '@/lib/nav': { router: { navigate: to => went.push(to) } },
    '@/lib/overlays': { setOverlayBusy() {}, useOtherOverlayBusy: () => now.busy },
    '@/lib/winterEvent': { EVENT_IDS: ['winter'], useEvents: () => ({ states: { winter: {} }, today: '2027-01-03', devToday: null }) },
    './DropShowcase': { DropShowcase },
  });
  const realTimeout = globalThis.setTimeout;
  const draw = next => {
    Object.assign(now, next);
    globalThis.setTimeout = f => (f(), 0);
    try {
      const outer = DropGate();
      do {
        i = 0;
        again = false;
        shown = outer.type(outer.props);
      } while (again);
    } finally {
      globalThis.setTimeout = realTimeout;
    }
    // (until something has been shown there is no page at all: it is read when it is first needed)
    return shown ? keys(shown.props.items) : [];
  };
  return { draw, done, went, press: what => shown.props[what]() };
}
const RAT = { key: 'pet:rat', kind: 'pet', id: 'rat', day: '2027-01-01' };
const ISLAND = { key: 'place:games', kind: 'place', id: 'games', day: '2027-01-01' };

test('it opens on the home screen only, and "Take me there" goes to the games\u2019 side of the island', () => {
  const g = gate({ items: [RAT, ISLAND], home: false });
  assert.deepEqual(g.draw(), []);
  assert.deepEqual(g.draw({ home: true }), ['pet:rat', 'place:games']);
  g.press('onGo');
  assert.deepEqual(g.went, [{ pathname: '/story', params: { side: 'games' } }]);
  assert.deepEqual(g.done, ['pet:rat', 'place:games']);
  assert.deepEqual(g.draw(), []);
  // and the Story tab knows what to do with that
  assert.match(read('src/app/(tabs)/story.tsx'), /side !== 'games'/);
});

test('"Later" is the end of it too', () => {
  const g = gate({ items: [ISLAND] });
  assert.deepEqual(g.draw(), ['place:games']);
  g.press('onDone');
  assert.deepEqual([g.done, g.went, g.draw()], [['place:games'], [], []]);
});

test('an event that has just had its moment is not followed by another big thing', () => {
  const g = gate({ items: [RAT, ISLAND], busy: true });
  assert.deepEqual(g.draw(), [], 'never on top of it');
  assert.deepEqual(g.draw({ busy: false }), ['pet:rat'], 'the small news goes on, the island keeps');
  g.press('onDone');
  assert.deepEqual(g.done, ['pet:rat'], 'so it is still new the next time');
});

test('the card says what there is in two short lines, without a label', () => {
  const { copyFor } = load('src/components/drops/DropShowcase.tsx');
  const { title, body, label } = copyFor(ISLAND);
  const plain = words => words.replace(/\u00a0/g, ' ');
  assert.equal(plain(title), 'Prayer Island has grown');
  const lines = plain(body).split('\n');
  assert.equal(lines.length, 2);
  for (const line of lines) assert.ok(line.length < 46, line);
  assert.match(lines[1], /fresh manna every morning/);
  assert.equal(label.replace('NEW ', ''), 'GAMES', 'for its line in the patch notes');
  const page = read('src/components/drops/DropShowcase.tsx');
  const place = page.slice(page.indexOf('function PlacePage'), page.indexOf('function Body'));
  assert.doesNotMatch(place, /copy\.label|kicker/);
  for (const words of ['Take me there', 'Later']) assert.ok(place.includes(`>${words}<`), words);
});

/* ------------------------------ whose circle a prayer goes to ------------------------------ */

test('the name of a circle on the page where a prayer is written comes from the phone, never from the address', () => {
  const store = { userId: 'me', data: { g1: { group: { name: 'Tuesday Group' } }, g2: { group: null } } };
  const { circleName } = load('src/lib/circleName.ts', {
    './localCache': { LOCAL_KEYS: { groupPages: 'pages' }, readForUser: (key, user) => (key === 'pages' && (!user || user === store.userId) ? store.data : undefined) },
  });
  assert.equal(circleName('g1', 'me'), 'Tuesday Group');
  assert.equal(circleName('g1', 'somebody else'), undefined);
  for (const id of ['g2', 'g3', 'constructor', '', undefined, ['g1']]) assert.equal(circleName(id, 'me'), undefined, String(id));
  for (const page of ['src/app/prayerRequest.tsx', 'src/app/labs/letter.tsx']) {
    const code = read(page);
    assert.doesNotMatch(code, /useLocalSearchParams<\{[^}]*groupName/, page);
    assert.match(code, /const groupName = circleName\(groupId, session\?\.user\.id\);/, page);
  }
});
