const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const { createClient } = require('@supabase/supabase-js');
const ts = require('typescript');

const source = ts.transpileModule(fs.readFileSync(require.resolve('../src/lib/prayerFeed.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function setup(rows, { prayed = [], disk = new Map() } = {}) {
  const queries = [];
  const supabase = createClient('https://prayer-feed.example.test', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async input => {
        const { pathname, searchParams } = new URL(input);
        queries.push(searchParams);
        if (pathname.endsWith('/prayer_interactions')) return Response.json(prayed);
        const visible = rows.filter(row => searchParams.getAll('id').every(filter => {
          const [op, id] = filter.split('.');
          if (op === 'gt') return row.id > id;
          if (op === 'gte') return row.id >= id;
          if (op === 'lt') return row.id < id;
          if (op === 'in') return id.slice(1, -1).split(',').includes(row.id);
          throw new Error(`Unexpected ID filter ${filter}`);
        }));
        return Response.json(visible.slice(0, Number(searchParams.get('limit') ?? Infinity)));
      },
    },
  });
  const exports = {};
  const math = Object.assign(Object.create(Math), { random: () => 0 });
  // The vigil's history lives in the same file, and keeps the prayers that were swiped past on the phone.
  const modules = {
    './supabase': { supabase },
    '@react-native-async-storage/async-storage': {
      __esModule: true,
      default: { getItem: async key => disk.get(key) ?? null, setItem: async (key, value) => void disk.set(key, value) },
    },
  };
  new Function('require', 'exports', 'Math', source)(name => {
    assert.ok(Object.hasOwn(modules, name), `prayerFeed.ts imports ${name}, which this test does not know`);
    return modules[name];
  }, exports, math);
  return { ...exports, queries };
}

const idFor = n => `${n.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`;
const signal = new AbortController().signal;

test('a visit can reach every request across the wrap without repeats or a 200-row cutoff', async () => {
  const rows = Array.from({ length: 243 }, (_, index) => ({ id: idFor(index + 1) }));
  const { fetchPrayerFeedPage, queries, startPrayerFeed } = setup(rows);
  const seen = [];
  const cursor = { ...startPrayerFeed(), start: idFor(240) };
  const first = await fetchPrayerFeedPage(cursor, undefined, signal);
  const firstIds = first.requests.map(request => request.id);
  assert.deepEqual(firstIds.toSorted(), [1, 2, 3, 4, 5, 6, 240, 241, 242, 243].map(idFor));
  assert.notEqual(firstIds[0], idFor(240));
  seen.push(...firstIds);
  let next = first.next;
  for (let page = 1; next && page < 30; page++) {
    const result = await fetchPrayerFeedPage(next, undefined, signal);
    seen.push(...result.requests.map(request => request.id));
    next = result.next;
  }
  assert.equal(next, null);
  assert.deepEqual(seen.toSorted(), rows.map(row => row.id));
  assert.ok(queries.every(query => query.get('order') === 'id.asc' && Number(query.get('limit')) <= 10));
});

test('the feed filters eligible requests on the server before taking a batch', async () => {
  const userId = '00000000-0000-4000-8000-000000000001';
  const { fetchPrayerFeedPage, queries, startPrayerFeed } = setup([
    { id: idFor(1), body: 'A request', category: null, prayer_interactions: [{ count: 2 }] },
  ]);
  const { requests, next } = await fetchPrayerFeedPage(startPrayerFeed(), userId, signal);
  assert.deepEqual(requests, [{ id: idFor(1), text: 'A request', category: 'Other', prayedCount: 2 }]);
  assert.equal(next, null);
  const [query] = queries;
  assert.equal(query.get('approved'), 'eq.y');
  assert.equal(query.get('group_id'), 'is.null');
  assert.equal(query.get('or'), '(status.neq.answered,status.is.null)');
  assert.equal(query.get('user_id'), `neq.${userId}`);
  assert.equal(query.get('prayed_by_me'), 'is.null');
  assert.equal(query.get('prayed_by_me.user_id'), `eq.${userId}`);
  assert.equal(query.get('prayed_by_me.action'), 'eq.prayed');
  assert.equal(query.get('prayer_interactions.action'), 'eq.prayed');
});

test('the vigil keeps what was swiped past on the phone, and lists it with what was prayed for, latest first', async t => {
  const userId = '00000000-0000-4000-8000-000000000001';
  const at = minute => new Date(Date.UTC(2026, 11, 4, 12, minute));
  t.mock.timers.enable({ apis: ['Date'], now: at(0) });
  const disk = new Map();
  const { fetchVigilHistory, recordSeenPrayer } = setup(
    [1, 2, 3].map(n => ({ id: idFor(n), body: `Request ${n}`, category: 'Health', prayer_interactions: [{ count: n }] })),
    { disk, prayed: [{ prayer_id: idFor(3), created_at: at(2).toISOString() }, { prayer_id: idFor(1), created_at: at(0).toISOString() }] },
  );
  // 4 has been deleted since, and 1 came up twice.
  for (const [minute, n] of [[1, 1], [3, 2], [4, 4], [5, 1]]) {
    t.mock.timers.setTime(at(minute).getTime());
    recordSeenPrayer(userId, idFor(n));
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(disk.size, 1);
  const [[key, kept]] = disk;
  assert.ok(key.includes(userId), 'somebody else on the same phone does not see it');
  assert.deepEqual(JSON.parse(kept).map(entry => entry.id), [1, 4, 2].map(idFor));

  const { requests, prayedIds } = await fetchVigilHistory(userId, signal);
  assert.deepEqual(requests, [1, 2, 3].map(n => ({ id: idFor(n), text: `Request ${n}`, category: 'Health', prayedCount: n })));
  assert.deepEqual(prayedIds, new Set([3, 1].map(idFor)));

  // What the phone kept cannot be read: what was prayed for is still listed.
  disk.set(key, '{not json');
  const after = await fetchVigilHistory(userId, signal);
  assert.deepEqual(after.requests.map(request => request.id), [3, 1].map(idFor));
});
