/* global __dirname */
// Who may see what in the database (supabase/migrations/20270103_security_tables.sql). Two ways in which that could go wrong
// later are caught here, without a database: the app asks for a column it may not read (then the screen stays empty), or a
// newer SQL file opens a door again. The rules themselves are proved by supabase/tests/security_tables.test.sql.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const SQL = '20270103_security_tables.sql';
const sql = fs.readFileSync(path.join(root, 'supabase/migrations', SQL), 'utf8');
const words = text => text.split(',').map(w => w.trim().replace(/['"]/g, '')).filter(Boolean);

// What the SQL file lets the app read, per table.
const readable = {};
for (const [, columns, table] of sql.matchAll(/grant select \(([^)]+)\)[^;]* on public\.(\w+) to authenticated/g)) readable[table] = new Set(words(columns));
for (const [, view, columns] of sql.matchAll(/\('(\w+)', array\[([^\]]+)\]\)/g)) readable[view] = new Set(words(columns));
const SEALED = ['prayers', 'prayer_interactions', 'reflections', 'group_members'];

test('the SQL file says for every table it narrows what the app may read', () => {
  assert.deepEqual(Object.keys(readable).sort(), [...SEALED, 'group_nooks', 'groups', 'prayer_updates'].sort());
  for (const [table, secret] of [['groups', 'created_by'], ['group_nooks', 'updated_by'], ['prayer_updates', 'user_id'], ['group_members', 'joined_at']]) {
    assert.ok(!readable[table].has(secret), `${table}.${secret} must stay closed`);
  }
});

/** The app's own source files. */
function sources(dir = path.join(root, 'src'), out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) sources(full, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !/Html\.ts$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** Every chain that starts with .from('table'), up to where the expression ends. */
function requests() {
  const found = [];
  for (const file of sources()) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\.from\(\s*['"](\w+)['"]\s*\)/g)) {
      let depth = 0; let quote = ''; let end = match.index;
      for (; end < text.length; end++) {
        const c = text[end];
        if (quote) { if (c === '\\') end++; else if (c === quote) quote = ''; continue; }
        if (c === "'" || c === '"' || c === '`') quote = c;
        else if (c === '/' && text[end + 1] === '/') end = text.indexOf('\n', end);
        else if ('([{'.includes(c)) depth++;
        else if (')]}'.includes(c)) { if (--depth < 0) break; } else if (depth === 0 && (c === ';' || c === ',')) break;
      }
      // (a query that is built up over several lines: `query = query.eq(...)` a little further down belongs to it too)
      const more = /\blet query\b/.test(text.slice(Math.max(0, match.index - 60), match.index)) ? [...text.slice(end, end + 1500).matchAll(/query = query([^;]+);/g)].map(m => m[1]).join('') : '';
      found.push({ file: path.relative(root, file), table: match[1], chain: text.slice(match.index, end) + more });
    }
  }
  return found;
}

/** 'id, groups(name), mine:prayer_interactions(count)' -> which columns of which tables, and what each short name stands for. */
function asked(select, table, out = [], names = {}) {
  let depth = 0; let item = '';
  const take = () => {
    const one = item.trim(); item = '';
    if (!one) return;
    const nested = one.match(/^(?:(\w+):)?(\w+)(?:!\w+)*\s*\((.*)\)$/s);
    if (nested) { names[nested[1] ?? nested[2]] = nested[2]; asked(nested[3], nested[2], out, names); } else if (one !== 'count') out.push([table, one.replace(/^\w+:/, '').split('::')[0]]);
  };
  for (const c of select) { if (c === '(') depth++; if (c === ')') depth--; if (c === ',' && depth === 0) take(); else item += c; }
  take();
  return { columns: out, names };
}

test('the app asks for nothing it may not read', () => {
  const wrong = []; let looked = 0;
  for (const { file, table, chain } of requests()) {
    const select = chain.match(/\.select\(\s*(['"`])([\s\S]*?)\1/)?.[2] ?? '';
    const { columns, names } = asked(select, table);
    // and what it filters and sorts by, which needs the same right: 'user_id' or 'prayer_interactions.action'
    for (const [, name] of chain.matchAll(/\.(?:eq|neq|in|is|gt|gte|lt|lte|ilike|like|order)\(\s*['"]([\w.]+)['"]/g)) {
      const [first, second] = name.split('.');
      if (second) columns.push([names[first] ?? first, second]); else if (!names[first]) columns.push([table, first]);
    }
    for (const [, either] of chain.matchAll(/\.or\(\s*['"]([^'"]+)['"]/g)) for (const part of either.split(',')) columns.push([table, part.split('.')[0]]);
    for (const [t, column] of columns) {
      if (!readable[t]) continue;
      looked++;
      if (!readable[t].has(column)) wrong.push(`${file}: ${t}.${column}`);
    }
  }
  assert.ok(looked > 60, `only ${looked} columns found: is this test still reading the code rightly?`);
  assert.deepEqual(wrong, [], 'the database refuses these (see section 5 of the SQL file)');
});

test('what the app writes into the sealed tables goes through: three columns, no upsert', () => {
  const into = requests().filter(r => SEALED.includes(r.table) && /\.(insert|upsert|update)\(/.test(r.chain));
  assert.ok(into.length >= 3);
  for (const { file, table, chain } of into) {
    assert.equal(table, 'prayer_interactions', `${file}: the app may not write to ${table}, only the server's functions do`);
    assert.ok(!/\.(upsert|update)\(/.test(chain), `${file}: a view takes no upsert, and nobody changes a prayer that was prayed`);
    const given = chain.match(/\.insert\(\{([^}]*)\}/)[1].split(',').map(x => x.split(':')[0].trim()).filter(Boolean);
    assert.deepEqual(given.sort(), ['action', 'prayer_id', 'user_id'], file);
  }
});

test('the SQL file knows every table that our files make (it closes all others to the app)', () => {
  const known = new Set(words(sql.match(/ours constant text\[\] := array\[([^\]]+)\]/)[1]));
  const dir = path.join(root, 'supabase/migrations');
  for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.sql') && f <= SQL)) {
    for (const [, schema, table] of fs.readFileSync(path.join(dir, file), 'utf8').matchAll(/^\s*create table (?:if not exists )?(?:(\w+)\.)?"?(\w+)"?/gim)) {
      if (!schema || schema === 'public') assert.ok(known.has(table), `${file} makes ${table}: add it to "ours" in section 6 of ${SQL}`);
    }
  }
});

test('no later SQL file opens a door again', () => {
  const names = SEALED.join('|');
  const later = fs.readdirSync(path.join(root, 'supabase/migrations')).filter(f => f.endsWith('.sql') && f > SQL);
  for (const file of later) {
    const text = fs.readFileSync(path.join(root, 'supabase/migrations', file), 'utf8').replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '');
    const say = why => `${file}: ${why}`;
    assert.ok(!new RegExp(`(alter table( if exists)?( only)?|references|\\bon)\\s+(public\\.)?(${names})\\b(?!\\s*\\.)`, 'i').test(text.replace(/grant[^;]*;|revoke[^;]*;|comment on[^;]*;|\bjoin\b[^;]*?\bon\b/gi, '')),
      say('prayers, prayer_interactions, reflections and group_members are views now: write sealed.prayers and so on'));
    assert.ok(!/security_invoker\s*=\s*(false|off|0)/i.test(text), say('a view without security_invoker shows everything to everybody'));
    assert.ok(!/grant[^;]*\bon\b[^;]*\bsealed\.[^;]*\bto\b[^;]*\b(anon|public)\b/i.test(text), say('nobody who is not signed in gets at the sealed tables'));
    assert.ok(!/disable row level security/i.test(text), say('row level security stays on'));
    for (const [, view] of text.matchAll(/create (?:or replace )?view\s+(public\.\w+)/gi)) assert.match(text, new RegExp(`${view}[^;]*security_invoker\\s*=\\s*(true|on)`, 'i'), say(`${view} needs "with (security_invoker = true)"`));
    for (const [, table] of text.matchAll(/create table (?:if not exists )?public\."?(\w+)"?/gi)) {
      assert.match(text, new RegExp(`alter table (if exists )?public\\."?${table}"? enable row level security`, 'i'), say(`public.${table} needs row level security`));
      assert.match(text, new RegExp(`(grant|revoke)[^;]*public\\."?${table}"?`, 'i'), say(`public.${table} is closed to the app until the file grants what the app may do with it`));
    }
  }
});

// With a local copy of the database at hand (TABLES_TEST_DB=name, and PGHOST, PGPORT and PGUSER as psql takes them).
test('the rules themselves, in a real database', { skip: process.env.TABLES_TEST_DB ? false : 'no local database given' }, () => {
  const run = spawnSync('psql', ['-X', '-q', '-d', process.env.TABLES_TEST_DB, '-f', path.join(root, 'supabase/tests/security_tables.test.sql')], { encoding: 'utf8' });
  assert.match(run.stderr, /TABLES TESTS PASSED \(\d+ checks\)/, run.stderr.slice(0, 4000));
});
