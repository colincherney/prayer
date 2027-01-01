// What people are told when something they wrote could not be sent (src/lib/sendError.ts), with the real library and a
// made-up network: its errors are what the sentences are chosen by, so they have to be its own.
/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { createClient } = require('@supabase/supabase-js');

const { load } = require('./helpers/gamesLoad.cjs');

const { sendErrorWords } = load('src/lib/sendError.ts');
const SRC = path.resolve(__dirname, '../src');

/** The error the app gets from a function when the network does this. */
async function errorFrom(fetch) {
  const supabase = createClient('https://send-error.example.test', 'test-key', { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch } });
  const { error } = await supabase.functions.invoke('submit-prayer', { body: { body: 'a prayer' } });
  assert.ok(error);
  return error;
}
const refusal = (status, body) => errorFrom(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));

test('a phone with no connection is told to look at its connection', async () => {
  const error = await errorFrom(async () => {
    throw new TypeError('Network request failed');
  });
  assert.equal(await sendErrorWords(error), 'Couldn’t send. Check your connection and try again.');
});

test('somebody who sends too much is told to wait, and not that something is broken', async () => {
  assert.equal(await sendErrorWords(await refusal(429, { error: 'rate_limited' })), 'That’s a lot in a short time. Wait a little while, then try again.');
});

test('a screen can have its own sentence for a reason, and only that reason gets it', async () => {
  const known = { invalid_name: 'Name must be 3–60 characters.' };
  assert.equal(await sendErrorWords(await refusal(400, { error: 'invalid_name' }), known), known.invalid_name);
  assert.equal(await sendErrorWords(await refusal(400, { error: 'invalid_json' }), known), 'Couldn’t send. Try again.');
  assert.equal(await sendErrorWords(await refusal(400, { error: 'toString' }), known), 'Couldn’t send. Try again.');
});

test('a screen that sends nothing to anybody says what did not work', async () => {
  assert.equal(await sendErrorWords(await refusal(502, ''), {}, 'Couldn’t save your update.'), 'Couldn’t save your update. Try again.');
  const offline = await errorFrom(async () => {
    throw new TypeError('Network request failed');
  });
  assert.equal(await sendErrorWords(offline, {}, 'Couldn’t create your group.'), 'Couldn’t create your group. Check your connection and try again.');
});

test('nothing of what the server or the library says about itself is ever shown', async () => {
  const errors = [
    await refusal(500, { error: 'duplicate key value violates unique constraint' }),
    await refusal(502, '<html>Bad gateway</html>'),
    await refusal(500, { error: { code: 1 } }),
    await refusal(500, 'null'),
    new Error('Edge Function returned a non-2xx status code'),
    null,
    undefined,
    'boom',
  ];
  for (const error of errors) assert.equal(await sendErrorWords(error), 'Couldn’t send. Try again.');
});

test('no screen puts an error’s own message in front of people', () => {
  const screens = fs.readdirSync(SRC, { recursive: true }).filter(file => file.endsWith('.tsx'));
  const shown = screens.flatMap(file => {
    const text = fs.readFileSync(path.join(SRC, file), 'utf8');
    return [...text.matchAll(/set\w*Error\([^;]*?\b(?:e|error)\??\.message\b[^;]*;/g)].map(m => `${file}: ${m[0].replace(/\s+/g, ' ')}`);
  });
  // (too many wrong codes for a circle: the server's own sentence says how long to wait, and it is written for people)
  assert.deepEqual(shown.filter(s => !/^app.(labs.village|groups)\.tsx: .*\?\.startsWith\('too_many'\) \? e\.message : '/.test(s)), []);
});
