// Finishing a daily puzzle feeds your pal:
// - the phone's side (src/games/reward.ts), on a made-up phone with a made-up server behind it,
// - the guards in the database (supabase/migrations/20270102_game_rewards.sql), as far as its text can show them,
// - that the app and the database agree on which games count, and on what they are worth.
/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, test } = require('node:test');
const React = require('react');

const { load } = require('./helpers/gamesLoad.cjs');
const { createRuntime } = require('./helpers/tinyReact.cjs');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const { GAMES } = load('src/games/list.ts');
const DAILY = GAMES.filter(g => g.daily).map(g => g.id);
const KEY = 'saint.games.fed';

// ---------------------------------------------------------------------------------------------------------------------
// a made-up server, which keeps the same rules as public.complete_game()

function makeServer() {
  const server = { mode: 'fine', who: 'ann', asked: [], rows: new Map() };
  const DAY = 86400000;
  const give = (who, game, day) => {
    const today = Math.floor(Date.now() / DAY);
    if (!who) return { data: null, error: { code: '42501', message: 'permission denied for function complete_game' } };
    if (!DAILY.includes(game)) return { data: null, error: { code: 'P0001', message: 'bad_game' } };
    if (Math.abs(Date.parse(`${day}T00:00:00Z`) / DAY - today) > 1) return { data: null, error: { code: 'P0001', message: 'bad_day' } };
    const had = server.rows.get(who) ?? new Set();
    server.rows.set(who, had);
    if (had.has(`${day} ${game}`) || [...had].filter(r => r.startsWith(day)).length >= 3) return { data: 0, error: null };
    had.add(`${day} ${game}`);
    return { data: 5, error: null };
  };
  const answers = {
    fine: give,
    offline: () => ({ data: null, error: { code: '', message: 'TypeError: Network request failed' } }),
    // what the app is told while the SQL has not been run
    'no function': () => ({ data: null, error: { code: 'PGRST202', message: 'Could not find the function public.complete_game(p_day, p_game, p_solved) in the schema cache' } }),
    // it arrives, and the answer gets lost on the way back
    lost: (...a) => (give(...a), answers.offline()),
    throws: () => {
      throw new Error('boom');
    },
  };
  server.client = {
    auth: { getSession: async () => ({ data: { session: server.who ? { user: { id: server.who } } : null }, error: null }) },
    rpc: (name, { p_game, p_day, p_solved, ...rest }) => {
      assert.equal(name, 'complete_game');
      assert.deepEqual(rest, {});
      server.asked.push(`${p_game} ${p_day} ${p_solved}`);
      if (server.mode === 'hangs') return new Promise(() => {});
      return new Promise(done => setImmediate(() => done())).then(() => answers[server.mode](server.who, p_game, p_day));
    },
  };
  return server;
}

// a made-up phone: what it has on its disk, and the app, which can be started again and again

const turn = async () => {
  for (let i = 0; i < 30; i++) await new Promise(done => setImmediate(done));
};
function makePhone(t, server, now = '2027-01-05T09:00:00', zone = 'America/New_York') {
  process.env.TZ = zone;
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: new Date(now).getTime() });
  const phone = { disk: new Map(), touched: 0, broken: false, rings: 0, pal: 'Pip', said: [] };
  // (Node has something to say about its own made-up clock)
  for (const way of ['log', 'warn', 'error']) t.mock.method(console, way, (...a) => void (/ExperimentalWarning/.test(a[0]) || phone.said.push(a.join(' '))));
  const fail = e => phone.said.push(`not caught: ${e.stack}`);
  process.on('unhandledRejection', fail);
  t.after(() => process.removeListener('unhandledRejection', fail));
  const storage = {
    getItem: async key => {
      phone.touched++;
      if (phone.broken) throw new Error('no storage');
      return phone.disk.get(key) ?? null;
    },
    setItem: async (key, value) => {
      phone.touched++;
      if (phone.broken) throw new Error('no storage');
      phone.disk.set(key, value);
    },
  };
  /** The app is opened from nothing. What it had in memory is gone. */
  phone.start = () => {
    const runtime = createRuntime(message => assert.fail(message));
    phone.app = load('src/games/reward.ts', {
      react: runtime.api,
      '@react-native-async-storage/async-storage': { __esModule: true, default: storage },
      '@/experiments/saved': load('src/experiments/saved.ts'),
      '@/lib/auth': { useAuth: () => ({ session: server.who ? { user: { id: server.who } } : null }) },
      '@/lib/pet': { refreshXpSoon: () => void phone.rings++, usePetChoice: () => ({ petId: 'lamb', name: phone.pal }) },
      '@/lib/supabase': { supabase: server.client },
      './day': load('src/games/day.ts'),
      './list': load('src/games/list.ts'),
    });
    phone.runtime = runtime;
  };
  /** Opens the page that comes after a puzzle, and returns what is on it once everything has arrived. */
  phone.after = async (game, day) => {
    let fed;
    const page = React.createElement(function After() {
      fed = phone.app.useFed(game, day);
      return null;
    });
    for (let i = 0; i < 10; i++) {
      phone.runtime.settle(page);
      await turn();
      if (!phone.runtime.isDirty()) return fed;
    }
    assert.fail('the page never comes to rest');
  };
  /** A game is opened (saved.ts calls this). */
  phone.open = () => phone.app.feedWaiting();
  phone.kept = () => JSON.parse(phone.disk.get(KEY) ?? '[]');
  phone.at = when => t.mock.timers.tick(new Date(when).getTime() - Date.now());
  phone.start();
  return phone;
}
const meal = (game, more = {}) => ({ who: 'ann', game, day: '2027-01-05', solved: true, xp: 5, ...more });

describe('the phone', () => {
  test('a finished puzzle is sent once a day, and your pal is given what the server says', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    assert.equal(await phone.after('manna'), null, 'not finished yet');
    assert.deepEqual([server.asked.length, phone.rings], [0, 0]);

    assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 5 });
    assert.deepEqual(server.asked, ['manna 2027-01-05 true']);
    assert.equal(phone.rings, 1, 'the level ring is asked to catch up');
    assert.deepEqual(await phone.after('manna'), { xp: 5, line: 'Pip had some too. +5\u00A0XP' });
    assert.equal(await phone.after('crossword'), null, 'the crossword has given nothing');
    assert.deepEqual(phone.kept(), [meal('manna')]);

    // again, and again after the app was closed
    for (let i = 0; i < 2; i++) {
      assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 5 });
      await phone.open();
      assert.deepEqual(await phone.after('manna'), { xp: 5, line: 'Pip had some too. +5\u00A0XP' });
      phone.start();
    }
    assert.equal(server.asked.length, 1);
    assert.equal(phone.rings, 1);
    assert.deepEqual(phone.said, []);
  });

  test('not solving it counts as much', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    assert.deepEqual(await phone.app.finishedToday('whoami', false), { xp: 5 });
    assert.deepEqual(server.asked, ['whoami 2027-01-05 false']);
    assert.match((await phone.after('whoami')).line, /\+5\u00A0XP$/);
  });

  test('the games without a puzzle of the day feed nobody, and nothing is asked or written for them', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    for (const { id } of GAMES) if (!DAILY.includes(id)) assert.deepEqual(await phone.app.finishedToday(id, true), { xp: 0 }, id);
    assert.deepEqual([server.asked.length, phone.touched], [0, 0]);
  });

  test('offline it waits, says nothing, and goes out the next time a game is opened', async t => {
    const server = makeServer();
    server.mode = 'offline';
    const phone = makePhone(t, server, '2027-01-05T18:00:00');
    assert.deepEqual(await phone.app.finishedToday('manna', false), { xp: 0 });
    assert.equal(await phone.after('manna'), null, 'no XP is shown that was not given');
    assert.equal(phone.rings, 0);
    assert.deepEqual(phone.kept(), [meal('manna', { solved: false, xp: null })]);

    // the app is closed, and opened the next morning with a connection
    server.mode = 'fine';
    phone.at('2027-01-06T08:00:00');
    phone.start();
    await phone.open();
    assert.equal(server.asked.at(-1), 'manna 2027-01-05 false', 'the day is the one it was played on');
    assert.deepEqual([...server.rows.get('ann')], ['2027-01-05 manna']);
    assert.equal(phone.rings, 1);
    assert.equal(await phone.after('manna'), null, 'yesterday\u2019s meal is not today\u2019s news');
    assert.deepEqual(phone.said, []);
  });

  test('back online on the same page: the page after the puzzle asks again, and then has something to say', async t => {
    const server = makeServer();
    server.mode = 'offline';
    const phone = makePhone(t, server);
    await phone.app.finishedToday('crossword', true);
    server.mode = 'fine';
    phone.start();
    assert.deepEqual(await phone.after('crossword'), { xp: 5, line: 'Pip ate the leftover letters. +5\u00A0XP' });
  });

  test('before the SQL has been run it is just as quiet, and nothing is lost when it is', async t => {
    const server = makeServer();
    server.mode = 'no function';
    const phone = makePhone(t, server);
    for (const game of DAILY) assert.deepEqual(await phone.app.finishedToday(game, true), { xp: 0 });
    assert.equal(await phone.after('manna'), null);
    assert.equal(phone.rings, 0);
    const before = server.asked.length;
    await phone.open();
    assert.equal(server.asked.length, before + 1, 'one question for each game that is opened, not one for each that waits');
    assert.deepEqual(phone.said, []);

    server.mode = 'fine';
    await phone.open();
    assert.equal(server.rows.get('ann').size, 3);
    assert.equal(phone.rings, 1, 'the ring catches up once for all three');
    assert.match((await phone.after('manna')).line, /^Pip /);
  });

  test('two games at the same moment: both count, and neither is forgotten', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    const got = await Promise.all([phone.app.finishedToday('manna', true), phone.app.finishedToday('whoami', true), phone.app.finishedToday('manna', true), phone.open()]);
    assert.deepEqual(got.slice(0, 3), [{ xp: 5 }, { xp: 5 }, { xp: 5 }]);
    assert.deepEqual([...server.asked].sort(), ['manna 2027-01-05 true', 'whoami 2027-01-05 true'], 'each was sent once');
    assert.deepEqual(phone.kept().map(m => `${m.who} ${m.game} ${m.xp}`).sort(), ['ann manna 5', 'ann whoami 5']);
    // one that is finished while another is on its way
    const first = phone.app.finishedToday('crossword', true);
    assert.deepEqual(await first, { xp: 5 });
    assert.equal(server.asked.length, 3);
  });

  test('the third puzzle of the day is the last one your pal has room for', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    await phone.app.finishedToday('whoami', true);
    await phone.app.finishedToday('crossword', true);
    assert.equal((await phone.after('whoami')).line, 'Pip had a snack while you guessed. +5\u00A0XP');
    await phone.app.finishedToday('manna', true);
    assert.equal((await phone.after('manna')).line, 'Three puzzles, and Pip is full. +5\u00A0XP');
    assert.equal((await phone.after('whoami')).line, 'Pip had a snack while you guessed. +5\u00A0XP', 'the others still say what they said');
  });

  test('a new day is a new puzzle, and what is older than yesterday is forgotten', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    for (const day of ['05', '06', '07']) {
      phone.at(`2027-01-${day}T09:00:00`);
      assert.equal(await phone.after('manna'), null, day);
      assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 5 }, day);
      assert.ok(await phone.after('manna'), day);
    }
    assert.equal(server.rows.get('ann').size, 3);
    assert.deepEqual(phone.kept().map(m => m.day), ['2027-01-06', '2027-01-07']);
  });

  test('finished just after midnight, it is still the puzzle of the day it was begun', async t => {
    const server = makeServer();
    const phone = makePhone(t, server, '2027-01-06T00:04:00');
    assert.deepEqual(await phone.app.finishedToday('manna', true, '2027-01-05'), { xp: 5 });
    assert.ok(await phone.after('manna', '2027-01-05'));
    assert.equal(await phone.after('manna'), null);
    assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 5 }, 'and the new day\u2019s counts too');
    assert.deepEqual(server.asked, ['manna 2027-01-05 true', 'manna 2027-01-06 true']);
  });

  test('away from a connection for days: it is let go without bothering the server', async t => {
    const server = makeServer();
    server.mode = 'offline';
    const phone = makePhone(t, server);
    await phone.app.finishedToday('manna', true);
    server.mode = 'fine';
    server.asked.length = 0;
    phone.at('2027-01-08T09:00:00');
    phone.start();
    await phone.open();
    assert.deepEqual([server.asked.length, phone.rings], [0, 0]);
  });

  test('the server will not have it: it is not asked a second time', async t => {
    // ten in the evening in New York is the next day by the server's clock, so yesterday's is two days old there
    const server = makeServer();
    server.mode = 'offline';
    const phone = makePhone(t, server, '2027-01-05T20:00:00');
    await phone.app.finishedToday('manna', true);
    server.mode = 'fine';
    phone.at('2027-01-06T22:00:00');
    phone.start();
    await phone.app.finishedToday('crossword', true);
    assert.deepEqual(server.asked.slice(1), ['crossword 2027-01-06 true', 'manna 2027-01-05 true'], 'the one that somebody is looking at goes first');
    assert.deepEqual(phone.kept().map(m => m.game), ['crossword']);
    await phone.open();
    assert.equal(server.asked.length, 3);
    assert.deepEqual(phone.said, []);
  });

  test('done on another phone already: nothing is given, so nothing is said', async t => {
    const server = makeServer();
    server.rows.set('ann', new Set(['2027-01-05 manna']));
    const phone = makePhone(t, server);
    assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 0 });
    assert.equal(await phone.after('manna'), null);
    phone.start();
    await phone.app.finishedToday('manna', true);
    await phone.open();
    assert.equal(server.asked.length, 1);
  });

  test('an answer that got lost: it is asked again, never counted twice, and the ring is right', async t => {
    const server = makeServer();
    server.mode = 'lost';
    const phone = makePhone(t, server);
    assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 0 });
    server.mode = 'fine';
    await phone.open();
    assert.equal(server.rows.get('ann').size, 1);
    assert.equal(phone.rings, 1);
    await phone.open();
    assert.equal(server.asked.length, 2);
  });

  test('a server that never answers is given up after a while, and the next game gets through', async t => {
    const server = makeServer();
    server.mode = 'hangs';
    const phone = makePhone(t, server);
    const first = phone.app.finishedToday('manna', true);
    await turn();
    assert.deepEqual(phone.kept(), [meal('manna', { xp: null })], 'it was written down before the server was asked');
    t.mock.timers.tick(15_000);
    assert.deepEqual(await first, { xp: 0 });
    server.mode = 'fine';
    assert.deepEqual(await phone.app.finishedToday('crossword', true), { xp: 5 });
    assert.equal(server.rows.get('ann').size, 2, 'and the first one went along');
  });

  test('one account never gets, or sees, what belongs to another on the same phone', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    await phone.app.finishedToday('manna', true);
    server.mode = 'offline';
    await phone.app.finishedToday('crossword', true);
    server.mode = 'fine';
    server.who = 'bea';
    await phone.open();
    assert.equal(await phone.after('manna'), null, 'her pal did not eat');
    assert.equal(server.rows.has('bea'), false);
    phone.start();
    assert.equal(await phone.after('crossword'), null);
    assert.deepEqual(await phone.app.finishedToday('whoami', true), { xp: 5 });
    assert.equal((await phone.after('whoami')).line, 'Pip had a snack while you guessed. +5\u00A0XP');
    assert.deepEqual([...server.rows.get('bea')], ['2027-01-05 whoami']);
    // and the first one comes back to what is theirs
    server.who = 'ann';
    await phone.open();
    assert.deepEqual([...server.rows.get('ann')], ['2027-01-05 manna', '2027-01-05 crossword']);
    assert.ok(await phone.after('manna'));
  });

  test('nobody is signed in, or it cannot be told: it is kept, and counts for whoever is there next', async t => {
    const server = makeServer();
    server.who = '';
    const phone = makePhone(t, server);
    assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 0 });
    assert.equal(await phone.after('manna'), null);
    assert.deepEqual(server.asked, [], 'the server is not asked without a sign-in');
    assert.deepEqual(phone.kept(), [meal('manna', { who: '', xp: null })]);
    server.who = 'ann';
    phone.start();
    await phone.open();
    assert.ok(await phone.after('manna'));
    // a sign-in that cannot be read is no different
    server.client.auth.getSession = async () => {
      throw new Error('no sign-in');
    };
    assert.deepEqual(await phone.app.finishedToday('whoami', true), { xp: 0 });
    assert.deepEqual(phone.said, []);
  });

  test('a phone that cannot write, and one with rubbish on its disk', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    phone.broken = true;
    assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 5 });
    assert.ok(await phone.after('manna'));
    phone.broken = false;
    for (const rubbish of ['', 'not json', '{}', '[1, null, "x"]', JSON.stringify([meal('manna', { xp: 'a lot' }), meal('ark'), meal('crossword', { day: 'today' }), { game: 'whoami' }, meal('whoami', { who: 7 })])]) {
      phone.disk.set(KEY, rubbish);
      phone.start();
      for (const game of DAILY) assert.equal(await phone.after(game), null, rubbish);
    }
    server.mode = 'throws';
    assert.deepEqual(await phone.app.finishedToday('whoami', true), { xp: 0 });
    assert.equal(server.asked.length, 2);
    assert.deepEqual(phone.said, []);
  });

  test('on the other side of the world the day is the phone\u2019s own', async t => {
    const server = makeServer();
    // eight in the morning in Tokyo: still yesterday by the server's clock
    const phone = makePhone(t, server, '2027-01-05T08:00:00+09:00', 'Asia/Tokyo');
    assert.deepEqual(await phone.app.finishedToday('manna', true), { xp: 5 });
    assert.deepEqual(server.asked, ['manna 2027-01-05 true']);
  });

  test('the words: your own pal\u2019s name, what it ate, and the XP that cannot be torn in two', async t => {
    const server = makeServer();
    const phone = makePhone(t, server);
    phone.pal = 'Sir Woolly';
    for (const game of DAILY) await phone.app.finishedToday(game, game !== 'manna');
    const lines = [];
    for (const game of DAILY) lines.push((await phone.after(game)).line);
    assert.equal(new Set(lines).size, 3);
    for (const line of lines) {
      assert.match(line, /Sir Woolly/);
      assert.match(line, /\. \+5\u00A0XP$/);
      assert.doesNotMatch(line, /!|'|solved|lost|failed/);
      assert.ok(line.length <= 60, line);
    }
  });
});

// ---------------------------------------------------------------------------------------------------------------------

describe('the database', () => {
  const sql = read('supabase/migrations/20270102_game_rewards.sql');
  const code = sql.replace(/\/\*[\s\S]*?\*\//g, '').replace(/--.*$/gm, '');
  const fn = code.slice(code.indexOf('create or replace function public.complete_game'));

  test('people can only read their own, and nobody can write', () => {
    assert.match(code, /alter table public\.game_completions enable row level security/);
    assert.equal(code.match(/create policy/g).length, 1, 'one rule, for reading');
    assert.match(code, /for select\s+to authenticated\s+using \(user_id = \(select auth\.uid\(\)\)\)/);
    assert.match(code, /revoke all on public\.game_completions from public, anon, authenticated/);
    assert.deepEqual(code.match(/grant [^;]+/g), ['grant select on public.game_completions to authenticated', 'grant execute on function public.complete_game(text, date, boolean) to authenticated']);
  });

  test('one row for each person, day and game, which goes when the account goes', () => {
    assert.match(code, /user_id uuid not null references auth\.users\(id\) on delete cascade/);
    assert.match(code, /primary key \(user_id, day, game\)/);
  });

  test('complete_game(): signed in, a daily game, today give or take a day, once, and three a day', () => {
    assert.match(fn, /returns integer[\s\S]*security definer\s+set search_path = ''/);
    assert.match(fn, /uid uuid := auth\.uid\(\)/);
    assert.match(fn, /if uid is null then\s+raise exception 'not_signed_in'/);
    assert.match(fn, /p_game is null or p_game not in \([^)]+\) then\s+raise exception 'bad_game'/);
    assert.match(fn, /p_day is null or p_day < today - 1 or p_day > today \+ 1 then\s+raise exception 'bad_day'/);
    assert.match(fn, /today date := \(now\(\) at time zone 'utc'\)::date/);
    assert.doesNotMatch(code, /current_date|localtime/, 'these follow the time zone that a request may ask for');
    assert.match(fn, /pg_advisory_xact_lock\([^;]*uid[^;]*\);\s+if \(select count\(\*\) from public\.game_completions c where c\.user_id = uid and c\.day = p_day\) >= 3 then\s+return 0/);
    assert.match(fn, /values \(uid, p_game, p_day, coalesce\(p_solved, false\)\)\s+on conflict do nothing/);
    assert.match(fn, /revoke all on function public\.complete_game\(text, date, boolean\) from public, anon, authenticated/);
    // with an empty search_path every table has to be called by its full name
    for (const [, name] of fn.matchAll(/(?:from|into|join|update)\s+([a-z_.]+)/g)) if (name !== 'public') assert.match(name, /^public\./, name);
  });

  test('the XP goes into the one sum everything else uses, by adding a line to whatever is live', () => {
    assert.match(code, /pg_get_functiondef\('public\.account_xp\(uuid\)'::regprocedure\)/);
    assert.match(code, /raise exception 'account_xp\(\) no longer has/);
    assert.doesNotMatch(code, /create or replace function public\.account_xp/);
    // the line it looks for is in the newest version of the function in this repo, once
    const known = code.match(/known constant text := '([^']+)'/)[1];
    const files = fs.readdirSync(path.join(root, 'supabase/migrations')).sort();
    const newest = files.filter(f => /create or replace function public\.account_xp/.test(read(`supabase/migrations/${f}`))).pop();
    assert.equal(read(`supabase/migrations/${newest}`).split(known).length, 2, newest);
  });

  test('safe to run twice', () => {
    assert.match(code, /create table if not exists/);
    assert.match(code, /drop policy if exists/);
    assert.match(code, /position\('game_completions' in def\) > 0 then\s+return/);
    assert.doesNotMatch(code, /drop table|truncate|delete from|update /);
  });

  test('the way back takes out exactly the line that was put in', () => {
    const notes = read('supabase/SQL_CHANGES.md');
    const at = notes.indexOf('## Daily puzzles feed your pal');
    assert.ok(at > 0, 'there is a section on it');
    const section = notes.slice(at).split(/\n## /)[0];
    const added = code.match(/known \|\| E'([^']+)'/)[1];
    assert.ok(section.includes(`E'${added}'`), 'SQL_CHANGES.md takes out the same words');
    for (const part of ['drop function if exists public.complete_game(text, date, boolean);', 'drop table if exists public.game_completions;', 'from public.game_completions']) assert.ok(section.includes(part), part);
    // what an earlier pal ate comes out of the number that the pal of today counts from, while the rows are still there
    const fix = section.search(/update public\.pet_state s\s+set active_since_xp = greatest\(0, s\.active_since_xp - 5 \* \(/);
    assert.ok(fix > 0 && fix < section.indexOf('drop table if exists public.game_completions'), 'the pal of today does not pay for the one before');
  });
});

// ---------------------------------------------------------------------------------------------------------------------

describe('the two agree', () => {
  const sql = read('supabase/migrations/20270102_game_rewards.sql');
  const worth = Number(sql.match(/return case when found then (\d+) else 0 end/)[1]);

  test('on which games count: the ones with a puzzle of the day', () => {
    const lists = [...sql.matchAll(/(?:game|p_game not) in \(('[^)]+)\)/g)].map(m => m[1].match(/[a-z]+/g));
    assert.equal(lists.length, 2, 'the table\u2019s rule and the function\u2019s');
    for (const list of lists) assert.deepEqual(list.sort(), [...DAILY].sort());
  });

  test('on what the question is called: the database finds a function by the names of what it is given', () => {
    const [, takes] = sql.match(/function public\.complete_game\(([^)]+)\)\s+returns/);
    const [, gives] = read('src/games/reward.ts').match(/\.rpc\('complete_game', \{([^}]+)\}/);
    assert.deepEqual(gives.match(/p_\w+/g), takes.match(/p_\w+/g));
  });

  test('on what one is worth', () => {
    assert.equal(worth, 5);
    assert.equal(Number(sql.match(/from game_completions where user_id = uid\) \* (\d+)/)[1]), worth, 'account_xp() and complete_game()');
  });

  const pet = read('src/lib/pet.ts');
  test('and the level ring, which the phone adds up by itself', { skip: !pet.includes('game_completions') && 'src/lib/pet.ts does not count the puzzles yet' }, () => {
    const { XP, xpFromCounts } = load('src/lib/pet.ts', {});
    assert.equal(XP.game, worth);
    const none = { prayed: 1, shared: 1, journal: 1 };
    assert.equal(xpFromCounts({ ...none, games: 3 }) - xpFromCounts(none), 15);
  });

  test('on all the rest of what a pal is worth, too: every table in account_xp() has the weight that the phone gives it', () => {
    const { XP } = load('src/lib/pet.ts', {});
    const weights = dbWeights();
    assert.deepEqual(weights, {
      prayer_interactions: XP.prayed,
      prayers: XP.share,
      biography_entries: XP.journal,
      quest_completions: 'xp',
      bible_reads: XP.bibleRead,
      bible_notes: XP.bibleNote,
      bible_highlights: XP.bibleHighlight,
      game_completions: XP.game,
    });
    // and the phone asks each of them once
    for (const table of Object.keys(weights)) assert.equal(pet.match(new RegExp(`from\\('${table}'\\)`, 'g'))?.length, 1, table);
  });

  const saved = read('src/games/saved.ts');
  test('and a game only has to say that it is finished', { skip: !saved.includes('finishedToday') && 'src/games/saved.ts does not pass it on yet' }, async () => {
    const told = [];
    const { markPlayed } = load('src/games/saved.ts', {
      '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async () => null, setItem: async () => {} } },
      './reward': { feedWaiting: async () => {}, finishedToday: async (...a) => void told.push(a) },
    });
    markPlayed('manna', '2027-01-05', false);
    markPlayed('manna', '2027-01-05', true); // the same puzzle again
    markPlayed('crossword', '2027-01-05');
    assert.deepEqual(told, [['manna', false, '2027-01-05'], ['crossword', true, '2027-01-05']]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------

/** What account_xp() gives for each table once the migration has run: its newest version in the repo, and the new line. */
function dbWeights() {
  const dir = path.join(root, 'supabase/migrations');
  const files = fs.readdirSync(dir).sort();
  const whole = /create or replace function public\.account_xp[\s\S]*?\$function\$;/;
  const newest = files.map(f => read(`supabase/migrations/${f}`).match(whole)?.[0]).filter(Boolean).pop();
  const added = read('supabase/migrations/20270102_game_rewards.sql').match(/known \|\| E'([^']+)'/)[1];
  const out = {};
  for (const [, sum, table, times] of `${newest}${added}`.matchAll(/\(select (count\(\*\)|coalesce\(sum\(xp\), 0\)) from (\w+) where user_id = uid[^)]*\)(?: \* (\d+))?/g)) {
    assert.ok(!(table in out), `${table} is counted twice`);
    out[table] = /sum/.test(sum) ? 'xp' : Number(times);
  }
  return out;
}

describe('the level ring', () => {
  // src/lib/pet.ts as the app runs it, with a made-up server that keeps the pals the way switch_pet() does

  function makeRing(rows) {
    const weights = dbWeights();
    const server = { rows, state: null, banked: {}, down: new Set() };
    const earned = () => Object.entries(weights).reduce((sum, [table, w]) => sum + (w === 'xp' ? 1 : w) * (rows[table] ?? 0), 0);
    const ask = table => {
      if (server.down.has(table)) return { data: null, count: null, error: { message: 'TypeError: Network request failed' } };
      if (table === 'pet_state') return { data: server.state, error: null };
      if (table === 'pet_xp') return { data: Object.entries(server.banked).map(([pet_id, banked_xp]) => ({ pet_id, banked_xp })), error: null };
      if (table === 'quest_completions') return { data: [{ xp: rows[table] ?? 0 }], error: null };
      // a table that is not there yet has no count, and that is no error either (the real client was asked)
      return { data: null, count: rows[table] ?? null, error: null };
    };
    const supabase = {
      auth: { onAuthStateChange() {} },
      from: table => {
        const query = { select: () => query, eq: () => query, maybeSingle: () => query, then: (...a) => Promise.resolve(ask(table)).then(...a) };
        return query;
      },
      rpc: async (name, { p_from, p_to }) => {
        assert.equal(name, 'switch_pet');
        server.state ??= { active_pet: p_from, active_since_xp: 0 };
        const { active_pet: was, active_since_xp: since } = server.state;
        if (was !== p_to) {
          server.banked[was] = (server.banked[was] ?? 0) + Math.max(earned() - since, 0);
          server.state = { active_pet: p_to, active_since_xp: earned() };
        }
        return { error: null };
      },
    };
    const PETS = [{ id: 'lamb', name: 'Pip' }, { id: 'dove', name: 'Olive' }];
    const session = { user: { id: 'ann' } };
    const disk = new Map();
    const runtime = createRuntime(message => assert.fail(message));
    const pet = load('src/lib/pet.ts', {
      react: runtime.api,
      'expo-router': { useFocusEffect: f => runtime.api.useEffect(f, [f]) },
      '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async k => disk.get(k) ?? null, setItem: async (k, v) => void disk.set(k, v) } },
      '@/components/pets/PipLamb': { pipStageForLevel: () => 1 },
      '@/components/pets/registry': { DEFAULT_PET: 'lamb', PETS, getPet: id => PETS.find(p => p.id === id), isPetId: id => PETS.some(p => p.id === id), useAvailablePets: () => PETS },
      '@/lib/auth': { useAuth: () => ({ session }) },
      '@/lib/cloudProgress': { saveEntryToCloud() {}, saveToCloud() {} },
      '@/lib/launch': { afterLaunch: f => (f(), () => {}) },
      '@/lib/localCache': { LOCAL_KEYS: {}, readLocal: () => null, writeLocal: async () => {} },
      '@/lib/supabase': { supabase },
      '@/lib/winterEvent': { usePalStage: () => null, usePalStages: () => ({}) },
    });
    let now;
    const page = React.createElement(function Ring() {
      now = { ...pet.usePetProgress(), account: pet.useAccountLevel() };
      return null;
    });
    const look = async () => {
      for (let i = 0; i < 4; i++) {
        runtime.settle(page);
        await turn();
      }
      return now;
    };
    return { server, earned, look, again: async () => (pet.refreshXpSoon(), look()), change: async to => (await now.setPetId(to), look()) };
  }

  test('a puzzle goes to the pal that walks with you, and changing pals loses nothing and doubles nothing', async () => {
    const ring = makeRing({ prayers: 10, prayer_interactions: 3, bible_highlights: 2, quest_completions: 30, game_completions: 2 });
    const all = now => Object.values(now.xpByPet).reduce((a, b) => a + b, 0);
    let now = await ring.look();
    assert.deepEqual([now.petId, now.xpByPet], ['lamb', { lamb: 274, dove: 0 }]);
    const puzzle = async () => (ring.server.rows.game_completions++, ring.again());
    now = await puzzle();
    assert.equal(now.xpByPet.lamb, 279, '+5, once');
    now = await ring.change('dove');
    assert.deepEqual([now.petId, now.xpByPet], ['dove', { lamb: 279, dove: 0 }], 'the lamb keeps what it ate');
    now = await puzzle();
    assert.deepEqual(now.xpByPet, { lamb: 279, dove: 5 });
    now = await ring.change('lamb');
    now = await puzzle();
    assert.deepEqual(now.xpByPet, { lamb: 284, dove: 5 });
    for (const to of ['dove', 'lamb', 'dove']) now = await ring.change(to);
    assert.deepEqual(now.xpByPet, { lamb: 284, dove: 5 });
    assert.equal(all(now), ring.earned(), 'the pals together have what account_xp() says');
    assert.equal(now.account.xp, ring.earned());
  });

  test('before the SQL has been run there is nothing to count, and everything else is as it was', async () => {
    const ring = makeRing({ prayers: 10 });
    assert.equal((await ring.look()).xpByPet.lamb, 200);
  });

  test('when only the count of the puzzles does not come through, the level stays, and is not celebrated twice', async () => {
    const ring = makeRing({ prayers: 10, game_completions: 12 });
    let now = await ring.look();
    assert.deepEqual([now.progress.level, now.leveledUp], [6, false]);
    ring.server.down.add('game_completions');
    now = await ring.again();
    assert.equal(now.progress.level, 6, 'not a level down because a request got lost');
    ring.server.down.clear();
    now = await ring.again();
    assert.deepEqual([now.progress.level, now.leveledUp], [6, false], 'and no party for a level it had already');
  });
});
