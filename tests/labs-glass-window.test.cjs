// The chapel window experiment's geometry (src/experiments/glass/window.ts): every piece is counted once, the
// order always ends on the medallion, and edge slivers belong to a real piece.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/glass/window.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const glass = mod.exports;

test('chapel window: a window is every pane plus the medallion', () => {
  assert.equal(glass.TOTAL, glass.PANES.length + 1);
  assert.ok(glass.TOTAL >= 24 && glass.TOTAL <= 40, `a window should take a few weeks of prayers, got ${glass.TOTAL}`);
});

test('chapel window: every pane can be seen inside the arch', () => {
  for (const pane of glass.PANES) assert.ok(glass.insideArch(pane.cx, pane.cy), `pane ${pane.ring}:${pane.k} sits outside`);
  assert.equal(glass.insideArch(0, 0), false);
  assert.equal(glass.insideArch(glass.VW / 2, 4), true);
  assert.equal(glass.insideArch(2, glass.VH - 2), true);
});

test('chapel window: the order sets each piece once, edge first, medallion last', () => {
  for (let w = 0; w < 14; w++) {
    const order = glass.orderFor(w);
    assert.equal(order.length, glass.TOTAL);
    assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: glass.TOTAL }, (_, i) => i));
    assert.equal(order[order.length - 1], glass.PANES.length);
    const rings = order.slice(0, -1).map(i => glass.PANES[i].ring);
    for (let i = 1; i < rings.length; i++) assert.ok(rings[i] <= rings[i - 1], 'pieces fill from the outer ring inward');
  }
  assert.notDeepEqual(glass.orderFor(0), glass.orderFor(1));
  assert.deepEqual(glass.orderFor(3), glass.orderFor(3));
});

test('chapel window: slivers light with a real pane, and every theme has a symbol', () => {
  for (const sliver of glass.SLIVERS) assert.ok(glass.PANES[sliver.owner], 'sliver has an owner');
  for (const theme of glass.THEMES) {
    assert.ok(glass.SYMBOLS[theme.symbol].startsWith('M'), `${theme.name} has a symbol path`);
    assert.equal(theme.rings.length, 4);
  }
  assert.equal(glass.themeFor(glass.THEMES.length).name, glass.THEMES[0].name);
});
