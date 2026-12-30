// Hopping between tabs must not load the same counts again and again (src/lib/freshness.ts), and nothing the person
// just did may be missed because of it.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load() {
  const js = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', 'src', 'lib', 'freshness.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const clock = { now: 1_000_000 };
  const mod = { exports: {} };
  new Function('module', 'exports', 'Date', js)(mod, mod.exports, { now: () => clock.now });
  return { ...mod.exports, clock };
}
const API = 'https://x.supabase.co';

test('a load stays good for a minute, for the same account only', () => {
  const f = load();
  const l = f.startLoad('me');
  f.clock.now += 5000;
  assert.strictEqual(f.isFresh(l, 'me'), true);
  assert.strictEqual(f.isFresh(l, 'someone else'), false);
  assert.strictEqual(f.isFresh(null, 'me'), false);
  f.clock.now += f.FRESH_MS;
  assert.strictEqual(f.isFresh(l, 'me'), false);
});

test('a phone clock set back does not make a load good for ever', () => {
  const f = load();
  const l = f.startLoad('me');
  f.clock.now -= 60 * 60 * 1000;
  assert.strictEqual(f.isFresh(l, 'me'), false);
});

test('saving anything makes earlier loads stale, reading does not', async () => {
  for (const [method, url, stale] of [
    ['POST', '/rest/v1/prayer_interactions', true], ['PATCH', '/rest/v1/prayers', true], ['DELETE', '/rest/v1/bible_notes', true],
    ['POST', '/rest/v1/rpc/earn_trinket', true], ['POST', '/functions/v1/submit-prayer', true],
    ['GET', '/rest/v1/prayers', false], ['HEAD', '/rest/v1/prayers', false], ['POST', '/auth/v1/token', false], ['POST', '/rest/v1/rpc/winter_event_state', false],
  ]) {
    const f = load();
    const l = f.startLoad('me');
    f.clock.now += 1000;
    const send = f.noteRequests(async () => ({ ok: true }));
    assert.deepStrictEqual(await send(API + url, { method }), { ok: true });
    f.clock.now += 1000;
    assert.strictEqual(f.isFresh(l, 'me'), !stale, `${method} ${url}`);
    assert.strictEqual(f.isFresh(f.startLoad('me'), 'me'), true, 'a load after it is good');
  }
});

test('a load that began while something was still being saved is not trusted, even if the save failed', async () => {
  const f = load();
  let fail;
  const saving = f.noteRequests(() => new Promise((_ok, no) => { fail = no; }))(API + '/rest/v1/prayers', { method: 'POST' });
  f.clock.now += 100;
  const l = f.startLoad('me');
  f.clock.now += 100;
  fail(new Error('timed out'));
  await assert.rejects(saving);
  f.clock.now += 100;
  assert.strictEqual(f.isFresh(l, 'me'), false);
});

test('the method is read from a Request, and a URL object works', async () => {
  const f = load();
  const l = f.startLoad('me');
  f.clock.now += 10;
  await f.noteRequests(async () => null)(new URL(API + '/rest/v1/prayers'));
  assert.strictEqual(f.isFresh(l, 'me'), true);
  await f.noteRequests(async () => null)({ url: API + '/rest/v1/prayers', method: 'POST' });
  assert.strictEqual(f.isFresh(l, 'me'), false);
});

test('every request the app sends goes through it', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'src', 'lib', 'supabase.ts'), 'utf8');
  assert.match(code, /global: \{ fetch: noteRequests\(/);
});
