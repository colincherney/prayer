// A journal entry that the server did not take (no connection, or longer than it may be) must not look as if it were saved:
// the page says so, and the words are still there for another try. (src/app/biography.tsx)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { makeWorld, root } = require('./helpers/labsHarness.cjs');

const SAVED = { id: '7', title: 'A quiet morning', body: 'I sat by the window and prayed.', theme: 'gratitude', verse_ref: null, shared: false, created_at: '2027-01-01T08:00:00Z' };

/** The journal with one entry in it, after these steps, on a server that refuses to write the first `refuse` times. `answer` is the button that is tapped on every alert. */
async function journal({ refuse, answer, steps, rows = [SAVED] }) {
  const w = makeWorld({ tiny: true, data: 'empty', top: 59, bottom: 34 });
  const writes = [];
  const alerts = [];
  const from = table => {
    const call = { table, kind: 'read' };
    const q = {
      insert: row => ((call.kind = 'insert'), (call.row = row), q),
      update: row => ((call.kind = 'update'), (call.row = row), q),
      delete: () => ((call.kind = 'delete'), q),
      then(done, failed) {
        let out = { data: rows, error: null };
        if (call.kind !== 'read') {
          if (call.kind !== 'delete') writes.push({ kind: call.kind, id: call.id, ...call.row });
          out = call.kind !== 'delete' && refuse-- > 0 ? { data: null, error: { message: 'Network request failed' } } : { data: { id: '8', created_at: '2027-01-02T08:00:00Z' }, error: null };
        }
        return Promise.resolve(out).then(done, failed);
      },
    };
    for (const k of ['select', 'order', 'single']) q[k] = () => q;
    q.eq = (column, value) => ((call[column] = value), q);
    return q;
  };
  w.mocks['@/lib/supabase'] = { __esModule: true, supabase: { from } };
  w.mocks['react-native'].Alert.alert = (title, _message, buttons = []) => {
    if (title) alerts.push(title);
    (buttons.find(b => b.text === answer || b.text === 'Edit entry') ?? {}).onPress?.();
  };
  const session = { user: { id: 'user-1', is_anonymous: true } };
  w.mocks['@/lib/auth'] = { __esModule: true, useAuth: () => ({ session }) };
  w.mocks['@/components/saint/appDisplay'] = { __esModule: true, useAppDisplay: () => ({ simple: true }) };
  const { PressScale } = w.mocks['@/components/saint/GroupKit'];
  w.mocks['@/components/saint/Common'] = { __esModule: true, PrimaryButton: ({ label, onPress }) => w.hooks.createElement(PressScale, { accessibilityLabel: label, onPress }) };
  const { default: Page } = w.load(path.join(root, 'src/app/biography.tsx'));
  const text = await w.mount('the journal', w.hooks.createElement(Page), { steps });
  return { text, writes, alerts, problems: w.problems };
}

const WRITE = ['New entry', ['Title', 'Harbour'], ['Journal entry', 'The boats came in at noon.'], 'Save'];
const CHANGE = ['A quiet morning, January 1, 2027', 'Entry options', ['Journal entry', 'I sat by the window and sang.'], 'Update'];
const only = ({ kind, title, body }) => ({ kind, title, body });

test('a new entry that is not taken is asked about, and sent again with the same words', async () => {
  const r = await journal({ refuse: 2, answer: 'Try again', steps: WRITE });
  assert.deepEqual(r.alerts, ['Couldn\u2019t save your entry', 'Couldn\u2019t save your entry']);
  assert.deepEqual(r.writes.map(only), Array(3).fill({ kind: 'insert', title: 'Harbour', body: 'The boats came in at noon.' }));
  assert.equal(r.text.split('The boats came in at noon.').length, 2, 'it is on the page once');
  assert.deepEqual(r.problems, []);
});

test('a new entry that is thrown away after that is not on the page', async () => {
  const r = await journal({ refuse: 1, answer: 'Throw it away', steps: WRITE });
  assert.equal(r.writes.length, 1);
  assert.doesNotMatch(r.text, /The boats came in/);
  assert.match(r.text, /A quiet morning/);
});

test('a change that is not taken is asked about, and sent again with the same words', async () => {
  const r = await journal({ refuse: 2, answer: 'Try again', steps: [...CHANGE, 'Back'] });
  assert.deepEqual(r.alerts, ['Couldn\u2019t save your changes', 'Couldn\u2019t save your changes']);
  assert.deepEqual(r.writes.map(only), Array(3).fill({ kind: 'update', title: 'A quiet morning', body: 'I sat by the window and sang.' }));
  assert.match(r.text, /I sat by the window and sang\./);
  assert.deepEqual(r.problems, []);
});

test('a change that is undone after that leaves the entry as it was, in the list and where it is read', async () => {
  for (const steps of [CHANGE, [...CHANGE, 'Back']]) {
    const r = await journal({ refuse: 1, answer: 'Undo my changes', steps });
    assert.equal(r.writes.length, 1);
    assert.match(r.text, /I sat by the window and prayed\./);
    assert.doesNotMatch(r.text, /and sang/);
  }
});

test('nothing is asked when all is well', async () => {
  const r = await journal({ refuse: 0, answer: 'Try again', steps: [...CHANGE, 'Back', ...WRITE] });
  assert.deepEqual(r.alerts, []);
  assert.deepEqual(r.writes.map(w => w.kind), ['update', 'insert']);
  assert.deepEqual(r.problems, []);
});

test('no more can be written than the database takes', () => {
  const page = fs.readFileSync(path.join(root, 'src/app/biography.tsx'), 'utf8');
  const sql = fs.readFileSync(path.join(root, 'supabase/migrations/20270103_daily_limits.sql'), 'utf8');
  for (const [name, column, label] of [['LONGEST_TITLE', 'title', 'Title'], ['LONGEST_ENTRY', 'body', 'Journal entry']]) {
    const most = Number(page.match(new RegExp(`const ${name} = (\\d+);`))[1]);
    const taken = sql.split('biography_entries_size check')[1].match(new RegExp(`char_length\\(${column}\\) <= (\\d+)`));
    assert.equal(most, Number(taken[1]), column);
    assert.match(page, new RegExp(`accessibilityLabel="${label}"\\s+maxLength=\\{${name}\\}`));
  }
});
