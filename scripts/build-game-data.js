// Gets ready what the nightly AI (Edge Function `generate-games`) needs from the games that come with the app:
//
// 1. Writes supabase/app-data/game-clues.json, which is uploaded by hand to the private Storage bucket `app-data` (same
//    name). It holds the crossword clues built into the app (src/games/packs/clue.ts), which the little crossword of each
//    day is made from until the table has enough of its own, and what the other built-in puzzles say, so that nothing new
//    says the same again. Without the file the function goes on with what is in the table.
// 2. Copies the crossword builder (src/games/cross/grid.ts, between its <grid> marks) into the function again, word for
//    word: the function stands alone, so it has its own copy.
//
// Run it again after changing the packs or the crossword builder, then upload the file, and deploy the function if it
// says that the builder had changed:   node scripts/build-game-data.js

/* global __dirname */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const OUT = path.join(root, 'supabase', 'app-data', 'game-clues.json');
const GRID = path.join(root, 'src', 'games', 'cross', 'grid.ts');
const FUNCTION = path.join(root, 'supabase', 'functions', 'generate-games', 'index.ts');

const cache = new Map();
/** Loads one of the packs, following its imports of the files beside it. */
function load(file) {
  const full = path.resolve(root, 'src', 'games', file);
  if (cache.has(full)) return cache.get(full);
  const js = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  cache.set(full, mod.exports);
  const near = name => {
    if (!name.startsWith('.')) throw new Error(`build-game-data: ${file} imports ${name}, which this script cannot load`);
    return load(path.relative(path.resolve(root, 'src', 'games'), path.resolve(path.dirname(full), `${name}.ts`)));
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, near);
  cache.set(full, mod.exports);
  return mod.exports;
}

/** What goes into the file: the clues, and what every other kind of built-in puzzle says. */
function gameData() {
  const { CLUES } = load('packs/clue.ts');
  const { POTCARDS, POTLINES } = load('packs/potluck.ts');
  return {
    clues: CLUES.map(({ answer, clue, ref }) => ({ answer, clue, ...(ref ? { ref } : null) })),
    said: {
      // a card with its place, so that the same thing in new words is found out
      fact: load('packs/fact.ts').FACTS.map(({ say, ref }) => ({ say, ref })),
      // a story is known by its title and by where it is
      emoji: load('packs/emoji.ts').EMOJI.flatMap(e => [e.title, e.ref]),
      road: load('packs/road.ts').ROADS.flatMap(r => [r.title, r.ref]),
      potline: POTLINES.map(p => p.line),
      potcard: POTCARDS.map(p => p.card),
    },
  };
}

const marked = /^\/\/ <grid>\n[\s\S]*?^\/\/ <\/grid>$/m;
/** The function's file with the crossword builder as it is now. */
function withGrid(source, grid) {
  const now = marked.exec(grid.replace(/\r\n/g, '\n'));
  if (!now || !marked.test(source)) throw new Error('build-game-data: the <grid> marks are missing');
  return source.replace(marked, () => now[0]);
}

module.exports = { gameData, withGrid };

if (require.main === module) {
  const data = gameData();
  const text = JSON.stringify(data);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, text);
  const others = Object.values(data.said).reduce((n, list) => n + list.length, 0);
  console.log(`game-clues.json: ${data.clues.length} clues, and ${others} lines that are taken, ${(new TextEncoder().encode(text).length / 1024).toFixed(1)} KB`);

  const before = fs.readFileSync(FUNCTION, 'utf8').replace(/\r\n/g, '\n');
  const after = withGrid(before, fs.readFileSync(GRID, 'utf8'));
  if (after !== before) fs.writeFileSync(FUNCTION, after);
  console.log(after === before ? 'generate-games: the crossword builder is up to date' : 'generate-games: the crossword builder had changed, and was copied again: deploy the function');
}
