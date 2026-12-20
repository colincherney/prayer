// The Labs list (src/experiments/flags.ts): every experiment has a screen to open, a picture, and a name of its own.
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const flags = readFileSync(path.join(root, 'src/experiments/flags.ts'), 'utf8');
const pictures = readFileSync(path.join(root, 'src/experiments/labPictures.tsx'), 'utf8');
const list = flags.slice(flags.indexOf('export const EXPERIMENTS'));
const entries = [...list.matchAll(/\{\s*id: '(\w+)',[\s\S]*?route: '([^']+)',[\s\S]*?\n  \},/g)].map(m => ({ id: m[1], route: m[2], text: m[0] }));

test('labs: every experiment opens a screen that exists', () => {
  assert.ok(entries.length >= 19, `found ${entries.length} experiments`);
  for (const e of entries) {
    const file = path.join(root, 'src/app', `${e.route}.tsx`);
    assert.ok(existsSync(file), `${e.id} opens ${e.route}, which has no screen`);
  }
});

test('labs: ids and routes are not shared', () => {
  assert.equal(new Set(entries.map(e => e.id)).size, entries.length);
  assert.equal(new Set(entries.map(e => e.route)).size, entries.length);
});

test('labs: every experiment has a picture for the list', () => {
  for (const e of entries) {
    assert.match(pictures, new RegExp(`\\n  ${e.id}: `), `${e.id} has no picture in labPictures.tsx`);
  }
});
