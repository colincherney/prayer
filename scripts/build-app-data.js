// Writes the files the server-side AI reads, into supabase/app-data/. They are uploaded by hand to the private Storage
// bucket `app-data` (same names).
//
//   quest-reference.json     every quest built into the app (src/lib/questPool.ts). The Edge Function
//                            `generate-quests` shows the model a sample of them as the style to follow, and drops
//                            any new quest that says the same as one of them.
//   review-verses.json       the verse bank, the postcards and the breath lines, as the proof-reader
//   review-postcards.json    (Edge Function `review-content`) wants them.
//   review-breath.json
//
// Run it again, and upload again, after changing the built-in quests, the verse bank, the postcards or the breath
// lines:   node scripts/build-app-data.js

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = process.cwd();
if (!fs.existsSync(path.join(root, 'src', 'lib', 'questPool.ts'))) throw new Error('build-app-data: run it from the app folder');
const out = path.join(root, 'supabase', 'app-data');

const cache = new Map();
/** Loads one of the app's TypeScript files, following its imports of the files beside it. */
function load(file) {
  const full = path.resolve(root, 'src', file);
  if (cache.has(full)) return cache.get(full);
  const js = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  cache.set(full, mod.exports);
  const near = name => {
    if (!name.startsWith('.')) throw new Error(`build-app-data: ${file} imports ${name}, which this script cannot load`);
    return load(path.relative(path.resolve(root, 'src'), path.resolve(path.dirname(full), `${name}.ts`)));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, near);
  cache.set(full, mod.exports);
  return mod.exports;
}

function write(name, data, count) {
  const file = path.join(out, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const text = JSON.stringify(data);
  fs.writeFileSync(file, text);
  console.log(`${name}: ${count}, ${(new TextEncoder().encode(text).length / 1024).toFixed(1)} KB`);
}

// the built-in quests ---------------------------------------------------------------------------------------------------

const { questsIn } = load('lib/questPool.ts');
const CATEGORIES = ['prayer', 'scripture', 'service', 'daily'];
const regular = {};
let bonus = [];
for (const category of CATEGORIES) {
  regular[category] = questsIn(category, 'n').map(q => q.text);
  bonus = bonus.concat(questsIn(category, 'bonus').map(q => q.text));
}
const total = CATEGORIES.reduce((n, c) => n + regular[c].length, 0) + bonus.length;
if (total < 1000) throw new Error(`build-app-data: only ${total} built-in quests were found`);
write('quest-reference.json', { regular, bonus }, `${total} quests`);

// what the proof-reader reads ------------------------------------------------------------------------------------------

const { BANK } = load('experiments/verses/bank.ts');
const { POSTCARDS } = load('experiments/verses/postcards.ts');
const { BREATH_LINES } = load('experiments/verses/breath.ts');

const items = (name, list) => {
  const seen = new Set();
  for (const item of list) {
    if (!item.id || !item.text || item.id.length > 80 || item.text.length > 700) throw new Error(`build-app-data: ${name} has an item the proof-reader will not take: ${item.id}`);
    if (seen.has(item.id)) throw new Error(`build-app-data: ${name} has ${item.id} twice`);
    seen.add(item.id);
  }
  if (list.length > 800) throw new Error(`build-app-data: ${name} has ${list.length} items, and the proof-reader takes 800`);
  write(`review-${name}.json`, list, `${list.length} items`);
};

items('verses', BANK.map(v => ({ id: v.ref, text: v.text })));
items('postcards', POSTCARDS.map(p => ({ id: p.place, text: `Picture: ${p.scene}\nNote: ${p.note}\nVerse: ${p.verse} (${p.ref})` })));
items('breath', BREATH_LINES.map(b => ({ id: b.id, text: `IN: ${b.inhale}\nOUT: ${b.exhale}\nFrom: ${b.source}` })));
