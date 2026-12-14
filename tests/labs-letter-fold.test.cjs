// Letter to heaven (src/experiments/letter/fold.ts): where the letter and envelope sit while it is sealed, and when.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const source = readFileSync(path.join(__dirname, '../src/experiments/letter/fold.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compiled)(mod, mod.exports);
const { stageFor, FOLD, ENV_RATIO, FLAP_REACH } = mod.exports;

const SCREENS = [[320, 568, 20], [375, 667, 20], [390, 844, 47], [430, 932, 59], [820, 1180, 24]];
const HEIGHTS = [300, 330, 480, 760, 1100, 1500];

test('letter fold: folded, the letter always fits inside the envelope', () => {
  for (const [w, h, top] of SCREENS) {
    for (const sheetH of HEIGHTS) {
      const sheetW = Math.min(w - 36, 420);
      const g = stageFor(w, h, top, { w: sheetW, h: sheetH });
      const label = `${w}x${h}, a letter ${sheetH} tall`;
      const foldedW = sheetW * g.scale;
      const foldedH = g.panel * g.scale;
      assert.ok(g.scale > 0 && g.scale < 1, `${label}: it shrinks`);
      assert.ok(foldedW <= g.envW * 0.87, `${label}: narrower than the envelope`);
      assert.ok(foldedH <= g.envH * 0.85, `${label}: shorter than the envelope`);
      // once inside, none of it shows above or below the envelope
      assert.ok(g.tuckY - foldedH / 2 >= g.envTop, `${label}: nothing above the envelope`);
      assert.ok(g.tuckY + foldedH / 2 <= g.envTop + g.envH, `${label}: nothing below it`);
      assert.equal(g.envH, g.envW * ENV_RATIO);
      assert.equal(g.flapH, g.envH * FLAP_REACH);
    }
  }
});

test('letter fold: everything stays on the screen, for a letter of any length', () => {
  for (const [w, h, top] of SCREENS) {
    for (const sheetH of HEIGHTS) {
      const sheetW = Math.min(w - 36, 420);
      const g = stageFor(w, h, top, { w: sheetW, h: sheetH });
      const label = `${w}x${h}, a letter ${sheetH} tall`;
      const foldedH = g.panel * g.scale;
      // the whole letter, before it folds, hangs a third above and a third below its middle
      assert.ok(g.restY - 1.5 * foldedH >= top, `${label}: the top of the letter is under the status bar`);
      assert.ok(g.envTop + g.envH <= h - 20, `${label}: the envelope is on the screen`);
      assert.ok(g.envLeft >= 20 && Math.abs(g.envLeft * 2 + g.envW - w) < 0.001, `${label}: the envelope is centred`);
      assert.equal(g.restX, w / 2);
      // folded and waiting, the letter is clear of the envelope
      assert.ok(g.restY + foldedH / 2 < g.envTop, `${label}: the folded letter waits above the envelope`);
    }
  }
});

test('letter fold: each step waits for the one before it', () => {
  const end = ([start, length]) => start + length;
  assert.ok(FOLD.lower[0] >= FOLD.arrive, 'the letter arrives before it folds');
  assert.ok(FOLD.upper[0] >= FOLD.lower[0] + FOLD.lower[1] * 0.8, 'the top third follows the bottom third');
  // until the bottom third is up the letter hangs over the envelope's place, so the envelope must not be there yet
  assert.ok(FOLD.envelope[0] >= end(FOLD.lower), 'the envelope arrives after the bottom third is up');
  assert.ok(end(FOLD.envelope) <= FOLD.tuck[0], 'the envelope is there before the letter goes in');
  assert.ok(FOLD.tuck[0] >= end(FOLD.upper), 'the letter is folded before it goes in');
  assert.ok(FOLD.flap[0] >= end(FOLD.tuck), 'the flap closes on a letter that is inside');
  assert.ok(FOLD.seal >= end(FOLD.flap), 'the seal lands on a closed flap');
  assert.ok(FOLD.sealed >= FOLD.seal + 400, 'the seal has time to set');
  assert.ok(FOLD.sealed + FOLD.lift <= 4000, 'the whole thing is under four seconds');
});
