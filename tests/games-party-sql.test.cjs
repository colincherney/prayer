// The doors of the party rooms in the database (supabase/migrations/20270103_party_rooms.sql), as far as its text can show
// them: that it speaks of the same letters, functions and channels as the app does, and that every guard is in its place.
// What the functions do is tried out on a real database by supabase/tests/party_rooms.test.sql.
/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, test } = require('node:test');

const { load } = require('./helpers/gamesLoad.cjs');

const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
/** The file without what it says to people, so that a word in a comment never counts as a guard. */
const sql = read('supabase/migrations/20270103_party_rooms.sql')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/--.*$/gm, '');
const functions = [...sql.matchAll(/create or replace function (public\.(\w+)\([^)]*\))([\s\S]*?)\$\$([\s\S]*?)\$\$;/g)].map(([, signature, name, head, body]) => ({ signature, name, head, body }));
const called = name => functions.find(f => f.name === name);

describe('the party rooms in the database', () => {
  test('the app asks for functions that are there, under the names it gives their parameters', () => {
    const asked = [...read('src/games/party/wire.ts').matchAll(/supabase\.rpc\('(\w+)', \{ (\w+):/g)].map(m => [m[1], m[2]]);
    assert.deepEqual(asked.map(a => a[0]).sort(), ['find_party', 'open_party']);
    for (const [name, parameter] of asked) assert.equal(called(name)?.signature, `public.${name}(${parameter} text)`);
  });

  test('a code is made of the same letters as in the app, wherever the file says what a code is', () => {
    const { CODE_LETTERS } = load('src/games/party/messages.ts');
    const said = [...sql.matchAll(/'\^\[([A-Z]+)\]\{(\d)\}\$'/g)].map(m => [m[1], m[2]]);
    assert.equal(said.length, 3); // the table, opening a room, finding one
    for (const [letters, length] of said) assert.deepEqual([letters, length], [[...CODE_LETTERS].join(''), '4']);
  });

  test('every function says who it works for, looks for nothing outside, and is for people who are signed in only', () => {
    assert.deepEqual(functions.map(f => f.name).sort(), ['find_party', 'open_party', 'party_is_open']);
    for (const { name, head, signature } of functions) {
      assert.match(head, /security definer/, name);
      assert.match(head, /set search_path = ''/, name);
      assert.ok(sql.includes(`'${signature.replace(/\(\w+ /, '(')}'`), `${name} is in the list of grants`);
    }
    for (const name of ['open_party', 'find_party']) assert.match(called(name).body, /if me is null then\s+raise exception 'not_signed_in'/);
    assert.match(sql, /'revoke all on function ' \|\| f \|\| ' from public, anon, authenticated'/);
    assert.deepEqual(sql.match(/grant .*/g), ["grant execute on function ' || f || ' to authenticated';"]);
  });

  test('both ways in have a limit, and it is counted one call at a time', () => {
    for (const [name, kind] of [['open_party', 'room'], ['find_party', 'room_miss']]) {
      const { body } = called(name);
      const at = part => body.search(part);
      const [lock, count, note] = [at(/pg_advisory_xact_lock/), at(new RegExp(`count\\(\\*\\)[^;]*kind = '${kind}'`)), at(new RegExp(`insert into private\\.rate_events[^;]*'${kind}'`))];
      assert.ok(lock > 0 && lock < count && count < note, `${name}: the lock, then the count, then the note`);
    }
  });

  test('nobody can read the codes through the app, and a channel is open only while its room is', () => {
    assert.match(sql, /alter table private\.party_room_codes enable row level security/);
    assert.match(sql, /revoke all on private\.party_room_codes from public, anon, authenticated, service_role/);
    const policies = [...sql.matchAll(/create policy ([\s\S]*?);/g)].map(m => m[1].replace(/\s+/g, ' '));
    assert.deepEqual(policies.map(p => p.match(/for (\w+) to (\w+)/).slice(1)), [['select', 'authenticated'], ['insert', 'authenticated']]);
    for (const p of policies) assert.match(p, /on realtime\.messages .*extension = 'broadcast' and public\.party_is_open\(\(select realtime\.topic\(\)\)\)/);
  });

  test('it can be run twice, and takes nothing away that it did not put there', () => {
    assert.doesNotMatch(sql, /create (table|index|schema) (?!if not exists)/);
    assert.doesNotMatch(sql, /create function|drop (table|function|schema)|truncate|disable row level security/);
    const made = [...sql.matchAll(/create policy ("[^"]+")/g)].map(m => m[1]);
    assert.deepEqual([...sql.matchAll(/drop policy if exists ("[^"]+")/g)].map(m => m[1]), made);
    for (const [gone] of sql.matchAll(/delete from [^;]*;/g)) assert.match(gone, / where /);
  });
});
