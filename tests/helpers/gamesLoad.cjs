// Loads the games' plain TypeScript files (rules, puzzles, grids) in Node, so that a test can run them as they are.
//
//   const { load, root } = require('./helpers/gamesLoad.cjs');
//   const { WORDS } = load('src/games/packs/word.ts');
//
// What a file imports from the app (@/...) or from beside it is loaded the same way. Anything from a library, and
// every screen file (.tsx), is a stand-in that accepts any use: keep what you want to test out of the screens.
/* global __dirname */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..', '..');
const nothing = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === Symbol.iterator ? function* () {} : k === '__esModule' ? true : nothing), apply: () => nothing, construct: () => nothing });
const cache = new Map();

/** `stubs`: module name -> what to hand over instead. A file loaded with stubs is not kept for the next load. */
function load(file, stubs) {
  const full = path.resolve(root, file);
  if (!stubs && cache.has(full)) return cache.get(full).exports;
  if (full.endsWith('.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(full, 'utf8')) };
  const js = ts.transpileModule(fs.readFileSync(full, 'utf8'), { fileName: full, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  if (!stubs) cache.set(full, mod);
  const need = name => {
    if (stubs && name in stubs) return stubs[name];
    const base = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : name.startsWith('.') ? path.resolve(path.dirname(full), name) : null;
    const hit = base && ['', '.ts', '.js', '.json', '/index.ts'].map(e => base + e).find(f => fs.existsSync(f) && fs.statSync(f).isFile());
    return hit && !hit.endsWith('.tsx') && !/[\\/]src[\\/](components|lib[\\/](auth|supabase|pet|sounds|nav|review|releases|winterEvent|cloudProgress))/.test(hit) ? load(path.relative(root, hit), stubs) : nothing;
  };
  new Function('module', 'exports', 'require', 'Deno', js)(mod, mod.exports, need, { serve() {}, env: { get() {} } });
  return mod.exports;
}

module.exports = { load, root, nothing };
