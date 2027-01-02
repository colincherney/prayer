// The day's verse is fitted into the sky over Home before anything is drawn (src/components/home/sky.ts). These go through
// every verse of every room: each has a place beside your pal, whole, and never with one short word left on its last line.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = path.join(path.dirname(require.resolve('../package.json')), 'src');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const from = name => (name.startsWith('@/') ? path.join(SRC, name.slice(2)) : path.join(path.dirname(file), name));
  new Function('require', 'module', 'exports', '__DEV__', js)(name => (/(home|saint)\/(sky|words|theme|monthlyRooms|contrast)$/.test(from(name)) && fs.existsSync(`${from(name)}.ts`) ? load(`${from(name)}.ts`) : { createContext: () => null }), mod, mod.exports, false);
  return mod.exports;
}
const sky = load(path.join(SRC, 'components/home/sky.ts'));
const { wordsOfRoom } = load(path.join(SRC, 'components/home/words.ts'));
const { MONTHLY_ROOMS } = load(path.join(SRC, 'components/saint/monthlyRooms.ts'));
const ROOMS = [null, 'halloween', 'thanksgiving', 'christmas', 'winter', 'beloved', 'swamp', 'sword', ...Object.keys(MONTHLY_ROOMS)];
const VERSES = ROOMS.flatMap(room => wordsOfRoom(room).verses.map(v => ({ room, ...v })));

// A phone 393 and one 320 wide, with your pal at the right.
const PHONES = [
  { top: 110, head: 190, floor: 560, width: 262, beside: 190, k: 1 },
  { top: 75, head: 100, floor: 260, width: 262, beside: 150, k: 0.86 },
];

test('every verse has a place in the sky', () => {
  assert.ok(VERSES.length > 100);
  for (const face of ['serif', 'default']) for (const phone of PHONES) for (const { room, text, ref } of VERSES) {
    const set = sky.inTheSky(text, ref, { ...phone, face, small: 1, must: true });
    assert.ok(set, `${room}: ${ref}`);
    assert.equal(set.lines.join(' '), text);
    const wide = set.lines.map(l => sky.reach(l, set.size, face, 0.5));
    assert.ok(Math.max(...wide) <= (set.foot <= phone.head ? phone.width : phone.beside), `${ref} is too wide`);
    assert.ok(wide.at(-1) >= Math.max(...wide) * 0.42, `${ref} leaves a word alone`);
  }
});

test('a line never falls out of its column', () => {
  for (const { text } of VERSES) for (const width of [120, 180, 262]) {
    const lines = sky.linesIn(text, width, 20, 'serif');
    const even = sky.evenLines(text, width, 20, 'serif');
    assert.equal(even.length, lines.length);
    assert.equal(even.join(' '), text);
  }
});

test('a space that holds two words together is as wide as any other', () => {
  for (const face of ['serif', 'default']) assert.equal(sky.reach('No\u00A0names', 20, face), sky.reach('No names', 20, face));
});
