/* global __dirname */
// What the app does between the tap on its icon and a living Home, and what it may not go back to doing. Each of these was
// counted on 1 January 2027: the work was real, and nothing on the screen showed it.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

/** Loads one file with stand-ins for what it imports (anything not named is an empty module). */
function load(file, stubs = {}, globals = {}) {
  const js = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React },
  }).outputText;
  const mod = { exports: {} };
  const names = Object.keys(globals);
  new Function('require', 'module', 'exports', '__DEV__', ...names, js)(
    name => stubs[name] ?? new Proxy({}, { get: (_t, key) => (key === '__esModule' ? true : () => undefined) }),
    mod, mod.exports, false, ...names.map(n => globals[n]),
  );
  return mod.exports;
}

/* ------------------------------ what is read at the start ------------------------------ */

const EXT = ['', '.ios.tsx', '.ios.ts', '.native.tsx', '.native.ts', '.tsx', '.ts', '.json', '/index.tsx', '/index.ts'];
function found(from, name) {
  const base = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : name.startsWith('.') ? path.resolve(path.dirname(from), name) : null;
  const hit = base && EXT.map(e => base + e).find(f => fs.existsSync(f) && fs.statSync(f).isFile());
  return hit && /\.(tsx?|json)$/.test(hit) ? hit : null;
}
/** What a file brings in as it is read: its imports, and a require that isn't inside a function. */
function brings(file) {
  if (file.endsWith('.json')) return [];
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.ESNext, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  const onlyTypes = clause => {
    if (!clause) return false;
    if (clause.isTypeOnly) return true;
    const named = clause.namedBindings;
    return !clause.name && !!named && ts.isNamedImports(named) && named.elements.length > 0 && named.elements.every(e => e.isTypeOnly);
  };
  (function walk(node, inside) {
    if (ts.isImportDeclaration(node)) {
      if (!onlyTypes(node.importClause)) out.push(node.moduleSpecifier.text);
      return;
    }
    if (ts.isExportDeclaration(node) && node.moduleSpecifier && !node.isTypeOnly) out.push(node.moduleSpecifier.text);
    if (!inside && ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'require' && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) out.push(node.arguments[0].text);
    ts.forEachChild(node, child => walk(child, inside || ts.isFunctionLike(node)));
  })(source, false);
  return out;
}
/** Every file of the app's own that is read along with these. */
function readWith(...files) {
  const seen = new Set(files.map(f => path.join(root, f)));
  for (const file of seen) for (const name of brings(file)) {
    const next = found(file, name);
    if (next) seen.add(next);
  }
  return new Set([...seen].map(f => path.relative(root, f)));
}
const START = ['src/app/_layout.tsx', 'src/app/(tabs)/_layout.tsx', 'src/components/app-tabs.tsx', 'src/app/(tabs)/index.tsx'];

test('nothing big that is not on the first picture is read before it', () => {
  const start = readWith(...START);
  assert.ok(start.has('src/components/saint/StarlitGardenScene.tsx'), 'the list is a real one');
  for (const late of [
    'src/lib/longWayHomeHtml.ts', // the story, 1.6 MB
    'src/experiments/verses/bank.ts', 'src/experiments/home/HoursHome.tsx', 'src/experiments/home/IslandHome.tsx',
    'src/experiments/world/IslandWorld.tsx', 'src/components/drops/DropShowcase.tsx', 'src/components/pets/NookDecorator.tsx',
    'src/app/(tabs)/story.tsx', 'src/app/(tabs)/me.tsx', 'src/app/(tabs)/Pray.tsx',
  ]) assert.ok(!start.has(late), `${late} is read before the first picture`);
  for (const file of start) assert.doesNotMatch(file, /^src\/games\/(packs|manna\/guesses)/, 'the puzzles wait for a game to be opened');
  const size = [...start].reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0);
  // (it was 1.83 MB in 157 files)
  assert.ok(size < 1_650_000, `${Math.round(size / 1000)} KB in ${start.size} files is read before the first picture`);
});

test('the other tabs do not bring in what only a switch or a button opens', () => {
  assert.ok(!readWith('src/app/(tabs)/me.tsx').has('src/components/pets/NookDecorator.tsx'), 'the decorator waits for "Make it yours"');
  const others = readWith('src/app/(tabs)/Pray.tsx', 'src/app/(tabs)/story.tsx', 'src/app/(tabs)/me.tsx');
  assert.ok(!others.has('src/lib/longWayHomeHtml.ts'), 'the story is read when its tab is opened');
  for (const file of others) assert.doesNotMatch(file, /^src\/games\/packs/);
});

/* ------------------------------ the tabs behind the first one ------------------------------ */

function clock() {
  let now = 1_000_000;
  let next = 1;
  const timers = new Map();
  return {
    globals: {
      Date: class extends Date { static now() { return now; } },
      setTimeout: (fn, ms = 0) => { timers.set(next, { fn, at: now + ms }); return next++; },
      clearTimeout: id => void timers.delete(id),
    },
    pass(ms) {
      const until = now + ms;
      for (;;) {
        const due = [...timers].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = Math.max(now, due[1].at);
        due[1].fn();
      }
      now = until;
    },
    waiting: () => timers.size,
  };
}

test('big work nobody is waiting for takes turns, and only after the splash has gone', () => {
  const time = clock();
  const launch = load('src/lib/launch.ts', {}, time.globals);
  const done = [];
  launch.inTurn(1, () => done.push('second'));
  launch.inTurn(0, () => done.push('first'));
  const stop = launch.inTurn(0, () => done.push('never'));
  time.pass(20_000);
  assert.deepEqual(done, [], 'a slow start: the splash is still up');
  stop();
  launch.markLaunched();
  time.pass(400);
  assert.deepEqual(done, [], 'the first page has a moment to itself');
  time.pass(150);
  assert.deepEqual(done, ['first']);
  time.pass(400);
  assert.deepEqual(done, ['first', 'second'], 'not in the same breath');
  // somebody signs in long after the start: their first page has its moment too
  time.pass(60_000);
  launch.inTurn(0, () => done.push('later'));
  time.pass(400);
  assert.equal(done.length, 2);
  time.pass(150);
  assert.deepEqual(done.slice(2), ['later']);
  launch.markLaunched();
  assert.equal(time.waiting(), 0);
});

test('a tab behind the first is not made until its turn, or until it is tapped', () => {
  const made = { it: [] };
  const now = { focused: false, simple: false };
  const turns = [];
  const contexts = [];
  const react = {
    createContext: value => { const c = { value, Provider: 'Provider' }; contexts.push(c); return c; },
    createElement: (type, props, ...children) => ({ type, props: { ...props, ...(children.length ? { children: children.length > 1 ? children : children[0] } : {}) } }),
    Fragment: 'Fragment',
    startTransition: fn => fn(),
    useCallback: fn => fn,
    useContext: c => c.value,
    useEffect: fn => void fn(),
    useLayoutEffect: fn => void fn(),
    useMemo: fn => fn(),
    useState: () => [made.it, next => { made.it = typeof next === 'function' ? next(made.it) : next; }],
  };
  const { TabInTurn, TabTurns } = load('src/components/saint/TabInTurn.tsx', {
    react: { __esModule: true, ...react, default: react },
    'react-native': { StatusBar: 'StatusBar', View: 'View' },
    'expo-router': { useIsFocused: () => now.focused },
    '@/components/saint/appDisplay': { useAppDisplay: () => ({ simple: now.simple }) },
    '@/components/saint/theme': { useTheme: () => ({ theme: { bg: '#101010', isDark: true } }) },
    '@/lib/launch': { inTurn: (place, fn) => { turns[place] = fn; return () => {}; } },
  });
  const round = () => { const provider = TabTurns({ children: null }); contexts[0].value = provider.props.value; };
  const draw = name => { const out = TabInTurn({ name, children: 'page' }); return typeof out === 'object' ? out.type(out.props) : out; };
  round();
  assert.equal(draw('index'), 'page', 'Home is always there');
  for (const name of ['Pray', 'me', 'story']) {
    const empty = draw(name);
    assert.notEqual(empty, 'page', `${name} waits`);
    assert.deepEqual(empty.props.children.map(c => c.type), ['StatusBar', 'View'], 'an empty page in the right color');
  }
  turns[0]();
  round();
  assert.deepEqual(['Pray', 'me'].map(draw), ['page', 'page'], 'together: the last of the two made sets the status bar');
  assert.notEqual(draw('story'), 'page');
  now.focused = true;
  draw('story');
  round();
  assert.equal(draw('story'), 'page', 'tapped: made at once');
  // Simple display has no tab bar: nobody can get to the others, so they are never made ahead of time
  made.it = [];
  turns.length = 0;
  Object.assign(now, { focused: false, simple: true });
  round();
  assert.equal(turns.length, 0);
});

test('the tab bar hands every page to TabInTurn, and expo-router passes that on', () => {
  assert.match(read('src/components/app-tabs.tsx'), /<NativeTabs\s+\{\.\.\.IN_TURN\}/);
  assert.match(read('src/app/(tabs)/_layout.tsx'), /<TabTurns>\s*<AppTabs \/>\s*<\/TabTurns>/);
  const router = path.join(root, 'node_modules/expo-router/build');
  const standard = path.join(router, 'standard-navigation/index.js');
  // (if a newer expo-router drops this the app still works: all four tabs are then made at the start, as they used to be)
  if (fs.existsSync(standard)) assert.match(fs.readFileSync(standard, 'utf8'), /screenLayout/);
});

/* ------------------------------ sums that were done over and over ------------------------------ */

test('the day is asked for hundreds of times and a formatter is built twice', () => {
  let built = 0;
  const Real = Intl.DateTimeFormat;
  function Counted(...args) {
    built++;
    return new Real(...args);
  }
  const time = { now: Date.UTC(2027, 0, 1, 15) };
  const FakeDate = class extends Date { constructor(...a) { super(...(a.length ? a : [time.now])); } static now() { return time.now; } };
  const W = load('src/lib/winterDates.ts', {}, { Intl: { DateTimeFormat: Counted }, Date: FakeDate });
  for (let i = 0; i < 300; i++) W.eventDayFor(new FakeDate(), W.deviceTimeZone());
  assert.equal(built, 2, 'one to learn the time zone, one to write the day');
  assert.equal(W.eventDayFor(new Date('2026-12-02T04:30:00Z'), 'America/New_York'), '2026-12-01', 'and the day is still right');
  // somebody gets off a plane: asked again within the minute
  time.now += 61_000;
  W.deviceTimeZone();
  assert.ok(built <= 4);
});

test('a room\u2019s colors are worked out when it is worn, once, and every page gets the very same ones', () => {
  const contrast = load('src/components/saint/contrast.ts');
  let sums = 0;
  const counted = { ...contrast, readable: (...a) => { sums++; return contrast.readable(...a); } };
  const monthlyRooms = load('src/components/saint/monthlyRooms.ts');
  const { PRAYER_ROOMS } = load('src/components/saint/prayerRoom.ts', { './contrast': counted, './monthlyRooms': monthlyRooms, react: { createContext: v => ({ v }) } });
  assert.equal(sums, 0, 'reading the file works nothing out');
  const names = Object.keys(PRAYER_ROOMS);
  assert.ok(names.length > 20 && 'stars' in PRAYER_ROOMS && !('nowhere' in PRAYER_ROOMS));
  assert.equal(PRAYER_ROOMS.stars, PRAYER_ROOMS.stars);
  assert.equal(sums, 5, 'one room, five colors');
  const theme = read('src/components/saint/theme.ts');
  assert.match(theme, /roomThemes\.get\(p\)/);
  assert.match(theme, /sheets\.get\(factory\)/);
});

test('a day\u2019s quests are found without putting the other fourteen hundred together', () => {
  let parsed = 0;
  const refs = load('src/lib/bibleReferences.ts');
  const pool = load('src/lib/questPool.ts', { './bibleReferences': { findBibleReference: t => { parsed++; return refs.findBibleReference(t); } } });
  assert.equal(parsed, 0, 'reading the file puts nothing together');
  const rules = load('src/lib/questAdditionRules.ts');
  const { pickDaily } = load('src/lib/quests.ts', { '@/lib/questPool': pool, '@/lib/questAdditionRules': rules });
  const day = pickDaily('somebody', '2027-01-03', {});
  assert.deepEqual(day.map(q => q.slot), ['prayer', 'scripture', 'service', 'daily', 'bonus']);
  assert.equal(parsed, 5);
  // and they are the same quests the whole list would have given
  for (const q of day) assert.ok(['n', 'bonus'].some(t => pool.questsIn(q.category, t).some(x => x.id === q.id && x.text === q.text && x.tier === q.tier)));
});

test('yesterday\u2019s quest choices are kept, and older ones do not pile up on the phone', () => {
  const quests = read('src/lib/quests.ts');
  const of = new RegExp(/const OF_A_DAY = \/(.+)\/;/.exec(quests)[1]);
  assert.equal(of.exec('quests.accepted.2026-12-30')?.[1], '2026-12-30');
  assert.equal(of.exec('quests.rerolls.2026-12-30')?.[1], '2026-12-30');
  for (const other of ['quests.added.v1', 'quests.accepted.', 'nook.v1', 'longway.save.v1.2026-12-30']) assert.equal(of.exec(other), null, `${other} is left alone`);
});
