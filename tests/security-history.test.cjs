/* global __dirname */
// What really leaked in the past (security pass, January 2027), so that it does not happen again: a test account written down
// as "address / password", and a version of the app that worked passwords out instead of asking for one. Keys of every other
// kind are looked for in security-shipped.test.cjs. A failure names the file and the line, never the password.
// (A sentence about passwords is fine: a recipe has no spaces in it.)
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
// What is in the repo, and what the next `git add .` would put there.
const files = execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', '-z'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  .split('\0')
  .filter(f => f && !/\.(png|jpe?g|webp|mp4|mp3|wav|ttf|otf)$|^package-lock\.json$/i.test(f) && fs.existsSync(path.join(root, f)) && fs.statSync(path.join(root, f)).size < 8e6);

const LOGIN = /[\w.%+-]+@[\w-]+(?:\.[\w-]+)+["'`]?\s*(?:\/|\||:|;|,|->|=>|\u2013|\u2014|\band\b|\bwith\b|\bpw\b|\bpass(?:word)?\b)\s*(?:pw|pass(?:word)?)?\s*[:=]?\s*["'`]?([^\s"'`<>(){}]{6,60})/gi;
const looksLikeAPassword = v => /\d/.test(v) && /[a-z]/i.test(v) && !/@|^https?:|^\d{4}-\d\d|^[0-9a-f-]{36}$/i.test(v);
const WORKED_OUT = /\b\w*password\w*["']?\s*[:=]\s*(?:`[^`\s]*\$\{[^`\s]*`|["'][^"']+["']\s*\+|[\w.]+\s*\+\s*["'])/gi;

const lineOf = (text, at) => text.slice(0, at).split('\n').length;
const logins = text => [...text.matchAll(LOGIN)].filter(m => looksLikeAPassword(m[1].replace(/[.,;:]+$/, ''))).map(m => lineOf(text, m.index));
const workedOut = text => [...text.matchAll(WORKED_OUT)].map(m => lineOf(text, m.index));

test('history: nobody has written down a login in a file that goes to GitHub', () => {
  assert.ok(files.length > 400, `only ${files.length} files found`);
  const found = files.flatMap(f => logins(fs.readFileSync(path.join(root, f), 'utf8')).map(line => `${f}, line ${line}`));
  assert.deepEqual(found, [], 'Delete that account or change its password. Taking the line out is not enough once it was pushed.');
});

test('history: the app never makes up a password by a recipe', () => {
  const found = files
    .filter(f => /^(src|supabase\/functions)\/.*\.tsx?$/.test(f))
    .flatMap(f => workedOut(fs.readFileSync(path.join(root, f), 'utf8')).map(line => `${f}, line ${line}`));
  assert.deepEqual(found, [], 'Whoever reads the code can work it out too. Use signInAnonymously for somebody without an address.');
});

test('history: both searches find what they are for', () => {
  const at = ['teacher', 'example.org'].join('@');
  for (const s of [`-- ${at} / Zebra77Crossing! -- already made`, `${at}: zebra77crossing`, `login ${at} with zebra77crossing`, `${at} password: "zebra77crossing"`]) {
    assert.equal(logins(s).length, 1, s.replace(/zebra\S*/i, '[password]'));
  }
  for (const s of [`write to ${at}, and we answer`, `${at} / https://example.org/2027`, `${at}, 2027-01-01`, `{ email: '${at}', id: 7 }`]) assert.equal(logins(s).length, 0, s);
  for (const s of ['const guestPassword = `guest${now}`;', "password: 'guest' + now", "password = id + 'x'"]) assert.equal(workedOut(s).length, 1, s);
  for (const s of ['signUp({ email, password })', "password: ''", 'const password = form.password;', 'passwordHint = `At least ${n} letters`']) assert.equal(workedOut(s).length, 0, s);
});
