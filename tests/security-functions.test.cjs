/* global __dirname */
// What the database can be asked to do. The rules themselves are tried out in supabase/tests/security_functions.test.sql, on a
// database; this looks after the files, so that the next function somebody writes does not open a door by being forgotten.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const MIGRATIONS = 'supabase/migrations';
const files = fs.readdirSync(path.join(root, MIGRATIONS)).filter(f => f.endsWith('.sql')).sort();
const MINE = '20270103_security_functions.sql';
// (comments out, so that a function that is only talked about does not count)
const sql = Object.fromEntries(files.map(f => [f, read(`${MIGRATIONS}/${f}`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*--.*$/gm, '')]));

// every function that some file makes: its head (everything before the body) and its body, oldest first
const functions = files.flatMap(file =>
  [...sql[file].matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:(\w+)\.)?(\w+)\s*\(([\s\S]*?)\bas\s+(\$\w*\$)([\s\S]*?)\4([^;]*);/gi)].map(m => ({
    file, schema: (m[1] ?? 'public').toLowerCase(), name: m[2], head: `${m[3]} ${m[6]}`, body: m[5],
  })),
);
const newest = name => functions.filter(f => f.name === name).at(-1);
const list = (text, start) => [...text.slice(text.indexOf(start)).match(/array\[([\s\S]*?)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]).sort();

test('functions: whatever works with the database\'s own rights says where it looks for names', () => {
  assert.ok(functions.length > 60, `only ${functions.length} functions found in the migrations`);
  const open = functions.filter(f => /security\s+definer/i.test(f.head) && !/set\s+search_path/i.test(f.head)).map(f => `${f.schema}.${f.name} (${f.file})`);
  assert.deepEqual(open, [], 'add: set search_path = \'\'  and write every name in full');
});

test('functions: each one in "public" says who may call it', () => {
  // the last time somebody said so has to be no earlier than the day the function was first made
  const names = [...new Set(functions.filter(f => f.schema === 'public').map(f => f.name))];
  const silent = names.filter(name => {
    const first = functions.find(f => f.name === name).file;
    return !files.some(f => f >= first && (
      new RegExp(`revoke\\s+(?:all|execute)[^;]*on\\s+function[^;]*\\b${name}\\s*\\([^;]*from[^;]*\\bpublic\\b`, 'i').test(sql[f])
      // or in a loop over a list of names
      || (new RegExp(`'public\\.${name}\\([^']*\\)'`).test(sql[f]) && /'revoke (?:all|execute) on function ' \|\| \w+ \|\| ' from public/.test(sql[f]))));
  });
  assert.deepEqual(silent, [], 'add: revoke all on function public.<name>(...) from public, anon;  and grant it to authenticated only if the app calls it');
});

test('functions: the app calls only what the database keeps open for it', () => {
  const known = list(sql[MINE], 'the_app_calls constant');
  const called = new Set();
  const walk = dir => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).forEach(e => {
    const rel = `${dir}/${e.name}`;
    if (e.isDirectory()) walk(rel);
    else if (/\.tsx?$/.test(e.name)) for (const m of read(rel).matchAll(/\.rpc\(\s*'(\w+)'/g)) called.add(m[1]);
  });
  walk('src');
  assert.ok(called.size > 10, `only ${called.size} calls found`);
  const unknown = [...called].filter(name => !known.includes(name));
  assert.deepEqual(unknown, [], `put the name into both lists in ${MINE} (the_app_calls, and the check at the end), or the next run of that file closes it`);
  // the same list stands there twice
  const inCheck = [...sql[MINE].match(/not in \('claim_event_reward'[\s\S]*?\)/)[0].matchAll(/'(\w+)'/g)].map(m => m[1]).sort();
  assert.deepEqual(inCheck, known);
});

test('functions: circle codes come from the source that keys come from, and a wrong one is counted', () => {
  const make = newest('generate_invite_code');
  assert.doesNotMatch(make.body, /\brandom\s*\(\s*\)/, 'random() can be predicted');
  assert.match(make.body, /gen_random_uuid|gen_random_bytes/);
  const join = newest('join_group');
  // an error raised here would take the count back with everything else
  assert.doesNotMatch(join.body, /raise\s+exception\s+'invalid_code'/i);
  assert.match(join.body, /take\('wrong_code', me,[\s\S]*take\('wrong_code', null,[\s\S]*refuse\('invalid_code'\)/);
  assert.match(newest('refuse').body, /response\.status/);
});

test('functions: one thing at a time for each person, wherever something is counted first and written after', () => {
  for (const [name, looks] of [['complete_quest', /if exists \(select 1 from public\.quest_completions/], ['complete_game', /select count\(\*\) from public\.game_completions/], ['join_group', /tallied\('wrong_code'/]]) {
    const { body } = newest(name);
    const lock = body.search(/pg_advisory_xact_lock/);
    assert.ok(lock > 0 && lock < body.search(looks), `${name}() looks before it locks: two requests in the same moment both get through`);
  }
});

test('functions: the field for a circle\'s code takes six letters and eight, and finds them in a message', () => {
  for (const file of ['src/app/groups.tsx', 'src/app/labs/village.tsx']) {
    const body = read(file).match(/const onCode(?:Change)? = \(t: string\) => \{([\s\S]*?)\n {2}\};/);
    assert.ok(body, `${file}: the function behind the field`);
    let got;
    const type = new Function('t', 'setCode', body[1]);
    for (const [typed, code] of [
      ['k7dm3p', 'K7DM3P'], ['K7DM3P ', 'K7DM3P'], ['K7D M3P', 'K7DM3P'], ['k7d-m3p', 'K7DM3P'], ['K7DM3P thanks', 'K7DM3P'], ['K7DM3PAB', 'K7DM3PAB'], ['K7DM3PABCD', 'K7DM3PAB'],
      ['Join our prayer circle "St. Mary" on Saint Central — use code K7DM3P. Everyone stays anonymous.', 'K7DM3P'],
      ['Join our prayer circle "St. Mary" on Saint Central — use code K7DM3PAB. Everyone stays anonymous.', 'K7DM3PAB'],
    ]) {
      type(typed, c => { got = c; });
      assert.equal(got, code, `${file}: "${typed}"`);
    }
  }
});
