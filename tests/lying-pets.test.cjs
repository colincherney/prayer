// Every companion in the registry must have its own lying-down drawing (src/components/pets/LyingPets.tsx), at all
// three stages. A new companion added without one would quietly show up as a plain generic blob on the groups card,
// the prayer button, the hearth rug and the journal. The real drawings are run; only the phone parts are stood in for.
/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const pets = path.join(__dirname, '..', 'src/components/pets');

const svg = new Proxy({}, { get: (_t, k) => (k === '__esModule' ? true : k === 'default' ? 'svg' : String(k)) });
const h = React.createElement;
const fx = {
  __esModule: true,
  PetMotion: React.createContext(true),
  Fx: ({ kind, ox, oy, children }) => h('g', { 'data-fx': kind, 'data-o': `${ox ?? ''},${oy ?? ''}` }, children),
  SoftGlow: ({ color }) => h('glow', { color }),
  TwinkleStar: ({ x, y }) => h('star', { x, y }),
};
let belovedForm = 'marble';
const stubs = { 'react-native-svg': svg, './LayeredSvg': { LayeredSvg: 'svg' }, '@/lib/belovedForm': { useBelovedForm: () => belovedForm }, react: React, 'react/jsx-runtime': require('react/jsx-runtime') };

const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  }).outputText;
  const req = name => {
    if (stubs[name]) return stubs[name];
    if (name === './Fx') return fx;
    const at = [`${name}.tsx`, `${name}.ts`].map(f => path.join(path.dirname(file), f)).find(f => fs.existsSync(f));
    assert.ok(name.startsWith('.') && at, `${path.basename(file)} imports ${name}, which this test does not know`);
    return load(at);
  };
  new Function('require', 'module', 'exports', js)(req, mod, mod.exports);
  return mod.exports;
}

/** The ids in the registry's PETS list, read from its source (loading it would pull in the whole app). */
function registryIds() {
  const file = path.join(pets, 'registry.tsx');
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.ES2020, true, ts.ScriptKind.TSX);
  const ids = [];
  source.forEachChild(node => {
    if (!ts.isVariableStatement(node)) return;
    for (const d of node.declarationList.declarations) {
      if (d.name.getText() !== 'PETS') continue;
      for (const pet of d.initializer.elements) {
        ids.push(pet.properties.find(p => p.name.getText() === 'id').initializer.text);
      }
    }
  });
  return ids;
}

const { LyingPet, LYING_ART } = load(path.join(pets, 'LyingPets.tsx'));
const draw = (id, stage, eyes) => renderToStaticMarkup(h(LyingPet, { id, stage, eyes }));
const ids = registryIds();

test('the registry list was read', () => {
  assert.ok(ids.length >= 24, `only ${ids.length} companions were found`);
  assert.ok(ids.includes('lamb') && ids.includes('gladi'));
});

test('every companion in the registry has its own lying-down drawing', () => {
  const missing = ids.filter(id => typeof LYING_ART[id] !== 'function');
  assert.deepEqual(missing, [], `no lying-down drawing for: ${missing.join(', ')}. Add one to LYING_ART in LyingPets.tsx`);
  const drawings = ids.map(id => LYING_ART[id]);
  assert.equal(new Set(drawings).size, ids.length, 'two companions share one drawing');
});

test('each stage looks different, and the eyes close and look up', () => {
  for (const id of ids) {
    const open = [1, 2, 3].map(stage => draw(id, stage, 'open').replace('<g transform="translate(8.5 9.6) scale(0.9)">', '<g>'));
    // Olive, Judah and the rest of the first six share a body between stages but always add something.
    assert.equal(new Set(open).size, 3, `${id}: two stages are drawn the same`);
    for (const stage of [1, 2, 3]) {
      const looks = ['open', 'up', 'sleep'].map(eyes => draw(id, stage, eyes));
      assert.equal(new Set(looks).size, 3, `${id} stage ${stage}: open, up and sleep are not three different looks`);
      for (const markup of looks) assert.doesNotMatch(markup, /NaN|undefined|Infinity/, `${id} stage ${stage} has a broken number`);
    }
  }
});

test('the Beloved lies down in whichever form was picked', () => {
  const marble = draw('beloved', 3, 'open');
  belovedForm = 'spirit';
  const spirit = draw('beloved', 3, 'open');
  belovedForm = 'marble';
  assert.notEqual(marble, spirit);
});

test('a lying companion stays cheap to draw', () => {
  for (const id of ids) {
    for (const stage of [1, 2, 3]) {
      const markup = draw(id, stage, 'open');
      const shapes = (markup.match(/<(Path|Circle|Ellipse|Rect|Polygon)\b/gi) || []).length;
      const loops = (markup.match(/data-fx=/g) || []).length;
      assert.ok(shapes <= 75, `${id} stage ${stage} draws ${shapes} shapes`);
      assert.ok(loops <= 11, `${id} stage ${stage} runs ${loops} loops`);
    }
  }
});
