// What the tests of the nightly AI (supabase/functions/generate-games) play with: a database in memory that keeps the same
// rules as the real one (supabase/migrations/20270101_game_content.sql), the King James text or a made-up one, and a pretend
// model that is as clumsy and as sly as real ones. tests/games-generate.test.cjs says what has to come of it.
/* global Request, Response, DOMException, structuredClone */
'use strict';

const assert = require('node:assert/strict');

const DAILY = ['word', 'cross', 'who'];
const hash = text => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};
/** The same numbers every time, so that a night can be played again. */
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The Bible as the app's own table has it: some verses are in it twice, and the first is the right one. */
function makeBible(gen, kjv, own = []) {
  const tableName = b => (b === 'Revelation' ? 'Revelation of John' : b.replace(/^([123]) /, (_, d) => `${'I'.repeat(Number(d))} `));
  const names = new Map(Object.keys(gen.CHAPTERS).map(b => [tableName(b), b]));
  const kept = new Map();
  const real = new Map();
  for (const v of own) {
    const at = gen.refOf(v.ref);
    if (at && at.from === at.to) real.set(`${at.book} ${at.chapter}:${at.from}`, v.text);
  }
  const verse = (book, chapter, v) => (kjv ? kjv[`${book === 'Song of Solomon' ? "Solomon's Song" : book} ${chapter}:${v}`] : undefined);
  function chapter(book, number) {
    const id = `${book} ${number}`;
    if (kept.has(id)) return kept.get(id);
    const rows = [];
    if (kjv) for (let v = 1; verse(book, number, v); v++) rows.push({ verse: String(v), text: verse(book, number, v) });
    else {
      // made-up verses with plenty of good words in them (and the real ones that the app has)
      const next = dice(hash(id));
      const one = () => gen.WORDS[Math.floor(next() * gen.WORDS.length)];
      for (let v = 1; v <= 176; v++) rows.push({ verse: String(v), text: real.get(`${id}:${v}`) ?? `And the LORD saw the ${one()} and the ${one()} by the ${one()}, and the people of the village went home with ${one()} and lentils.` });
    }
    for (const r of rows.slice(0, 3)) rows.push({ verse: r.verse, text: 'A SECOND COPY that must never be used.' });
    kept.set(id, rows.map((r, i) => ({ id: i + 1, ...r })));
    return kept.get(id);
  }
  return {
    verse: (ref) => {
      const at = gen.refOf(ref);
      return chapter(at.book, at.chapter).filter(r => Number(r.verse) >= at.from && Number(r.verse) <= at.to && !r.text.startsWith('A SECOND COPY')).map(r => r.text);
    },
    read: (book, number) => (names.has(book) && typeof number === 'string' ? chapter(names.get(book), Number(number)) : []),
  };
}

/** `broken`: what does not work. { table: true } or { game_desk: true }, and `saving`: which rows the table does not take. */
function makeDatabase({ bible, rows = [], files = {}, broken = {}, purses = [] }) {
  const tables = { game_content: [], game_runs: [], notifications_config: [{ id: 1, service_role_key: 'the-scheduler-key' }] };
  const log = [];
  const unique = { day: new Map(), key: new Map() };
  const byMark = new Map();
  const money = new Map(purses.map(p => [p.name, { spent: 0, state: 'open', busy: false, calls: 0, ...p }]));
  const db = { tables, log, purses: money, now: new Date(), deepest: 0, asked: [] };
  let n = 0;
  let runs = 0;

  const save = row => {
    const daily = DAILY.includes(row.kind);
    const wrong =
      (row.day != null && !daily) || (row.day == null && (row.kind === 'word' || row.kind === 'cross')) || (row.day != null && row.live_on !== row.day) ||
      !row.key || row.key.length > 600 || !row.body || typeof row.body !== 'object' || !Array.isArray(row.marks);
    if (wrong) return { message: `breaks a rule of the table: ${JSON.stringify(row).slice(0, 200)}` };
    const kept = { n: ++n, live: true, made_at: db.now.toISOString(), ...row, body: structuredClone(row.body) };
    tables.game_content.push(kept);
    unique.key.set(`${row.kind} ${row.key}`, kept);
    if (row.day != null) unique.day.set(`${row.kind} ${row.day}`, kept);
    for (const m of row.marks) {
      const id = `${row.kind} ${m}`;
      byMark.set(id, [...(byMark.get(id) ?? []), kept]);
    }
    return null;
  };
  for (const r of rows) assert.equal(save({ key: `old ${n}`, body: {}, day: null, marks: [], made_at: '2026-12-01T00:00:00Z', ...r }), null);

  class Query {
    constructor(table) {
      this.table = table;
      this.tests = [];
      this.sorts = [];
    }
    select(columns) { this.columns = columns; return this; }
    eq(c, v) { this.tests.push(r => r[c] === v); this.at = { ...this.at, [c]: v }; return this; }
    in(c, list) { this.tests.push(r => list.includes(r[c])); return this; }
    gte(c, v) { this.tests.push(r => r[c] != null && r[c] >= v); return this; }
    order(c, { ascending = true } = {}) { this.sorts.push([c, ascending]); return this; }
    range(a, b) { this.from = a; this.to = b; return this; }
    limit(many) { this.from = 0; this.to = many - 1; return this; }
    maybeSingle() { this.single = true; return this; }
    then(done, fail) { return Promise.resolve().then(() => this.answer()).then(done, fail); }
    answer() {
      log.push(`read ${this.table}`);
      if (broken[this.table]) return { data: null, error: { message: `${this.table} is not there` } };
      let list = this.table === 'KJV' ? bible.read(this.at.book, this.at.chapter) : tables[this.table].filter(r => this.tests.every(t => t(r)));
      if (this.table === 'KJV' && !this.sorts.some(([c]) => c === 'id')) list = [...list].reverse();
      for (const [c, up] of this.sorts) list = [...list].sort((a, b) => ((a[c] < b[c] ? -1 : a[c] > b[c] ? 1 : 0) * (up ? 1 : -1)));
      if (this.from !== undefined) list = list.slice(this.from, this.to + 1);
      assert.ok(list.length <= 1000, `${list.length} rows at once`);
      db.deepest = Math.max(db.deepest, list.length);
      const names = this.columns.split(',').map(s => s.trim());
      for (const r of list.slice(0, 1)) for (const c of names) assert.ok(c in r, `${this.table} has no column ${c}`);
      const data = list.map(r => structuredClone(Object.fromEntries(names.map(c => [c, r[c]]))));
      return { data: this.single ? (data[0] ?? null) : data, error: null };
    }
  }

  const functions = {
    game_desk: ({ p_do, p_purse, p_usd, p_more }) => {
      let p = money.get(p_purse);
      if (p_do === 'begin') {
        if (!p && p_purse === 'first fill') return { go: false, why: 'nobody has asked for the shelves to be filled' };
        if (!p) money.set(p_purse, (p = { name: p_purse, most: p_usd, spent: 0, state: 'open', busy: false, calls: 0 }));
        if (p.state !== 'open') return { go: false, why: `this purse is ${p.state}` };
        if ([...money.values()].some(o => o.busy)) return { go: false, why: 'another call is at work' };
        Object.assign(p, { busy: true, calls: p.calls + 1, wanted: p_more });
        return { go: true };
      }
      assert.ok(p && p.busy, `${p_do} without a beginning`);
      if (p_do === 'take') {
        assert.ok(p_usd > 0);
        if (p.spent + p_usd > p.most) return { go: false };
        p.spent += p_usd;
        p.highest = Math.max(p.highest ?? 0, p.spent);
        return { go: true };
      }
      if (p_do === 'back') p.spent = Math.min(p.most, Math.max(0, p.spent - p_usd));
      else if (p_do === 'end') Object.assign(p, { busy: false, state: p_more?.state ?? p.state });
      else assert.fail(`the desk does not know ${p_do}`);
      return { go: true };
    },
    game_shelves: ({ p_day }) => {
      const out = { there: {}, tonight: {}, answers: {}, facts: { 1: { yes: 0, no: 0 }, 2: { yes: 0, no: 0 }, 3: { yes: 0, no: 0 } } };
      for (const r of tables.game_content) {
        if (r.live) out.there[r.kind] = (out.there[r.kind] ?? 0) + 1;
        if (r.made_at.slice(0, 10) >= p_day) out.tonight[r.kind] = (out.tonight[r.kind] ?? 0) + 1;
        if (r.kind === 'clue' && r.body.answer) out.answers[r.body.answer.toLowerCase()] = (out.answers[r.body.answer.toLowerCase()] ?? 0) + 1;
        if (r.kind === 'fact' && r.live) out.facts[r.body.level ?? 2][r.body.yes === true ? 'yes' : 'no']++;
      }
      return out;
    },
    game_seen: ({ p_kind, p_sets, p_least }) =>
      p_sets.map(set => {
        const shared = new Map();
        for (const m of new Set(set)) for (const r of byMark.get(`${p_kind} ${m}`) ?? []) shared.set(r, (shared.get(r) ?? 0) + 1);
        return [...shared].filter(([, k]) => k >= p_least).sort(([a, j], [b, k]) => k - j || a.n - b.n).slice(0, 40).map(([r]) => ({ text: r.body.say ?? r.body.clue ?? r.body.line ?? r.body.card ?? '', ref: r.body.ref ?? '', answer: r.body.answer ?? '' }));
      }),
    game_clues: ({ p_from, p_most }) => {
      const today = db.now.toISOString().slice(0, 10);
      const due = tables.game_content.filter(r => r.kind === 'clue' && r.live && r.live_on <= today).sort((a, b) => hash(`mix ${a.n}`) - hash(`mix ${b.n}`));
      const from = Math.floor(p_from * due.length);
      return structuredClone([...due.slice(from), ...due.slice(0, from)].slice(0, p_most).map(r => r.body));
    },
  };

  return Object.assign(db, {
    rpc: async (name, args) => {
      log.push(`call ${name}`);
      assert.ok(functions[name], `no function ${name}`);
      if (broken[name]) return { data: null, error: { message: `${name} is not there` } };
      return { data: functions[name](args), error: null };
    },
    from: table => {
      assert.ok(table === 'KJV' || table in tables, `no table ${table}`);
      const q = new Query(table);
      q.upsert = (list, { onConflict, ignoreDuplicates }) => ({
        select: async () => {
          log.push(`write ${table}`);
          assert.equal(ignoreDuplicates, true);
          assert.ok(Array.isArray(list));
          if (broken.saving && list.some(broken.saving)) return { data: null, error: { message: 'the table said no' } };
          const data = [];
          for (const row of list) {
            const same = { day: unique.day.get(`${row.kind} ${row.day}`), key: unique.key.get(`${row.kind} ${row.key}`) };
            if (same[onConflict.split(',')[1]]) continue;
            if (same.day || same.key) return { data: null, error: { message: 'duplicate key value violates unique constraint' } };
            const error = save(row);
            if (error) return { data: null, error };
            data.push({ n });
          }
          return { data, error: null };
        },
      });
      q.insert = async row => {
        log.push(`write ${table}`);
        if (broken[table]) return { error: { message: `${table} is not there` } };
        tables[table].push({ n: ++runs, ...structuredClone(row) });
        return { error: null };
      };
      return q;
    },
    storage: { from: bucket => ({ download: async name => (bucket === 'app-data' && files[name] !== undefined ? { data: { text: async () => files[name] }, error: null } : { data: null, error: { message: 'not found' } }) }) },
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// a pretend OpenAI

/** Which question it is, and what is in it, taken apart. */
function readQuestion(gen, system, user) {
  const all = { ...gen.ASK, check: gen.CHECK, manners: gen.MANNERS, guess: gen.GUESS, sort: gen.SORT, fair: gen.FAIR };
  const [kind] = Object.entries(all).find(([, text]) => text.split('@').every(part => system.includes(part)) && (text === system || text.includes('@'))) ?? [];
  assert.ok(kind, `a question that nobody knows: ${system.slice(0, 80)}`);
  const lines = user.split('\n').map(l => /^(\d+)\. (.*)$/.exec(l)).filter(Boolean).map(m => ({ n: Number(m[1]), text: m[2] }));
  const blocks = user.split('\n\n');
  if (kind === 'word') return { kind, many: Number(/Take the (\d+)/.exec(system)[1]), items: lines.map(({ n, text }) => ({ n, word: text.split(':')[0], text: text.slice(text.indexOf(':') + 2) })) };
  if (kind === 'clue') return { kind, items: lines.map(({ n, text }) => { const m = /^([a-z, ]+?)(?: \[(.*?)\])?: (.*)$/.exec(text); return { n, words: m[1].split(', '), had: m[2] ? m[2].split('; ') : [], text: m[3] }; }) };
  if (kind === 'fact') {
    return {
      kind,
      wish: /Most needed: (.*)\./.exec(user)?.[1] ?? '',
      items: blocks.filter(b => /^\d+\. /.test(b)).map(b => {
        const [head, words, told] = b.split('\n');
        const m = /^(\d+)\. (?:(.*), )?((?:[123] )?[A-Z][A-Za-z ]* \d+:[\d-]+): (\d+) cards, (\d+) true$/.exec(head);
        assert.ok(m, head);
        const verses = [...words.matchAll(/(?:^| )(\d+) (?=\S)(.*?)(?= \d+ [A-Z(]|$)/g)].map(v => ({ v: Number(v[1]), text: v[2] }));
        return { n: Number(m[1]), title: m[2] ?? '', ref: m[3], many: Number(m[4]), true: Number(m[5]), verses, told: told ? told.replace(/^told: /, '').split(/(?<=\.) (?=[A-Z\u201c])/) : [] };
      }),
    };
  }
  if (kind === 'who') return { kind, items: blocks.map(b => { const [head, text] = b.split('\n'); return { n: parseInt(head, 10), about: head.replace(/^\d+\. /, ''), text }; }) };
  if (kind === 'emoji') return { kind, items: blocks.map(b => { const m = /^(\d+)\. (.*?): (.*)$/s.exec(b); return { n: Number(m[1]), title: m[2], text: m[3] }; }) };
  if (kind === 'check' || kind === 'fair') {
    return { kind, items: blocks.flatMap(b => { const [about, words, ...rest] = b.split('\n'); return rest.map(l => { const m = /^(\d+)\. (.*)$/.exec(l); return { n: Number(m[1]), about, words, parts: m[2].split(' | '), text: m[2] }; }); }) };
  }
  if (kind === 'guess') return { kind, items: lines.map(({ n, text }) => ({ n, pictures: text.slice(0, text.indexOf(' a) ')), titles: /a\) (.*) b\) (.*) c\) (.*) d\) (.*)$/.exec(text).slice(1, 5) })) };
  if (kind === 'sort') return { kind, items: lines.map(({ n, text }) => ({ n, names: /A (.*?); B (.*?); C (.*?); D (.*?)\. Words: /.exec(text).slice(1, 5), words: /Words: (.*)$/.exec(text)[1].split(', ').map(w => w.replace(/^\d+ /, '')) })) };
  return { kind, items: lines, user };
}

/**
 * How many tokens there are in a question (by its letters), and in a line of each kind of answer as real ones are (measured with
 * OpenAI's own list of tokens on the puzzles that come with the app).
 */
const LETTERS_A_TOKEN = 3.95;
const A_LINE = { fact: 47.2, clue: 17.8, emoji: 32.9, who: 15.2, word: 32, baskets: 22, potluck: 10.7, road: 84 };
const read = text => Math.ceil(text.length / LETTERS_A_TOKEN) + 10;
const written = (text, kind) => Math.ceil(A_LINE[kind] ? text.split('\n').filter(l => l.includes('|')).length * A_LINE[kind] : (text.match(/\d+/g) ?? []).length * 2.95) + 2;

/**
 * One call of the function, with a pretend OpenAI behind it. `model`: what it answers to a question: a text, a Response, an
 * Error that is thrown, or { broken: text } for an answer that was cut off. What was asked is in db.asked.
 */
function makeCaller(gen, setAdmin) {
  return async function call(db, { model, day = '2027-01-05', at = '04:00:00', seed = 1, body = {}, key = 'service-key', env = {}, name = 'gpt-6-luna', clock, flex = () => true } = {}) {
    setAdmin(db);
    db.now = new Date(`${day}T${at}Z`);
    db.asked = [];
    const real = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      assert.equal(url, 'https://api.openai.com/v1/chat/completions');
      const sent = JSON.parse(init.body);
      assert.equal(init.headers.Authorization, 'Bearer openai-key');
      assert.deepEqual(Object.keys(sent).filter(k => k !== 'reasoning_effort' && k !== 'service_tier').sort(), ['max_completion_tokens', 'messages', 'model', 'store']);
      assert.equal(sent.model, name);
      assert.equal(sent.store, false);
      assert.ok(init.signal, 'nobody waits for ever');
      const [system, user] = sent.messages.map(m => m.content);
      const q = { ...readQuestion(gen, system, user), system, user, sent };
      db.asked.push(q);
      if (sent.service_tier === 'flex' && !flex()) return new Response('{"error":{"message":"Flex has no capacity","code":"flex_unavailable"}}', { status: 429 });
      const answer = await model(q);
      q.said = answer;
      if (answer instanceof Error || answer instanceof DOMException) throw answer;
      if (answer instanceof Response) return answer;
      const whole = typeof answer === 'string';
      const text = whole ? answer : answer.broken;
      // (who thinks first is paid for it: about forty tokens a line)
      const long = written(text, q.kind) + (sent.reasoning_effort === 'none' || q.kind !== 'fair' ? 0 : q.items.length * 40);
      const usage = { prompt_tokens: read(system + user), completion_tokens: Math.min(sent.max_completion_tokens, long) };
      q.usage = usage;
      // an answer that is longer than it may be breaks off
      const over = long > sent.max_completion_tokens;
      const content = over ? text.slice(0, Math.floor((text.length * sent.max_completion_tokens) / long)) : text;
      return new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: over || !whole ? 'length' : 'stop' }], usage, service_tier: sent.service_tier ?? 'default' }));
    };
    try {
      const secrets = { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service-key', OPENAI_API_KEY: 'openai-key', ...env };
      const req = new Request('https://x.supabase.co/functions/v1/generate-games', { method: 'POST', headers: key ? { Authorization: `Bearer ${key}` } : {}, body: JSON.stringify(body) });
      const res = await gen.handle(req, k => secrets[k], dice(seed), db.now, clock);
      return { status: res.status, ...(await res.json()) };
    } finally {
      globalThis.fetch = real;
    }
  };
}

const ODD = 'hat soup umbrella bicycle trumpet pancake blanket lantern pillow spoon kite ladder teapot pumpkin drum button'.split(' ');
const PICTURES = ['\u{1F411}', '\u{1F319}', '\u2B50', '\u26F5', '\u{1F30A}', '\u{1F41F}', '\u{1F3E0}', '\u{1F35E}', '\u{1F525}', '\u26F0', '\u{1F333}', '\u{1F54A}', '\u{1F451}', '\u{1F6AA}', '\u{1F4D6}', '\u{1F4B0}'];
const GOAT = 'goat cousin camel sandal onion umbrella scroll nap chicken tent fig bucket tambourine casserole donkey trumpet lentil robe pigeon ladder picnic map blanket pancake sheep uncle harp basket spoon kettle whistle cushion beard rooster oasis parade'.split(' ');
const LIKE = 'loud brave leftover suspicious tiny enormous borrowed wobbly secret polite sleepy famous second missing striped stubborn musical ancient nervous cheerful'.split(' ');
const DOES = 'with a plan|that nobody ordered|in the wrong tent|for thirty nine days|with opinions|under the folding chair|from my neighbour|on a very small boat|at the front of the line|without a lid|that smells of figs|in matching robes|who brought a flute|nobody will admit to|with a spare wheel'.split('|');

/** The parts of a verse that a line could be about. (A long part has two things to tell.) */
const partsOf = text =>
  text
    .split(/[,;:.?!()]+/)
    .flatMap(s => {
      const words = s.trim().split(' ');
      return words.length < 10 ? [words] : [words.slice(0, words.length >> 1), words.slice(words.length >> 1)];
    })
    .filter(words => words.length >= 4)
    .map(words => words.join(' '))
    .filter(s => s.length <= 74);
const capital = s => s[0].toUpperCase() + s.slice(1);
/** What a card or a clue is really about, which the code does not see: the verse and the part of it. And whether it is mistaken. */
const truth = new Map();

/**
 * A model that does its work. Answers depend on the question alone. `slips` from 0 (never wrong) to 1 (as clumsy as a cheap
 * model on a bad day): lines too long, claims that the verse does not bear out, the same thing told again in other words,
 * odd formats, answers that break off, and now and then nothing at all.
 */
function pretendModel(gen, { seed = 1, slips = 0 } = {}) {
  const next = dice(seed);
  const often = p => next() < p * slips;
  const pick = list => list[Math.floor(next() * list.length)];
  const facts = q => {
    const out = [];
    for (const p of q.items) {
      // the parts of each verse in the order in which a model would think of them: always much the same
      const all = p.verses.flatMap(({ v, text }) => partsOf(text).map(part => ({ v, part, id: `${p.ref.split(':')[0]}:${v} ${part}`, rank: hash(part) % 1000 }))).sort((a, b) => a.rank - b.rank);
      const told = p.told.map(gen.marksOf);
      const used = new Set();
      for (let k = 0; k < p.many; k++) {
        const free = all.filter(a => !used.has(a.v) && (often(0.12) || !told.some(t => gen.sameThing(t, gen.marksOf(a.part), 'passage'))));
        const a = free[Math.floor(next() * next() * free.length)];
        if (!a) break;
        used.add(a.v);
        const yes = k < p.true;
        // it is mistaken now and then, and then the line does not say what it thinks it says
        const mistaken = often(0.09);
        const words = a.part.split(' ');
        const odd = pick(ODD);
        const say = yes !== mistaken ? a.part : [...words.slice(0, -1), 'a', odd].join(' ');
        const levels = yes ? [1, 2, 2, 3, 3] : [1, 1, 2, 3];
        const level = q.wish.includes(yes ? 'true ones of level 1' : 'tall tales of level 1') && next() < 0.4 ? 1 : q.wish.includes(yes ? 'true ones of level 3' : 'tall tales of level 3') && next() < 0.4 ? 3 : pick(levels);
        const line = capital(often(0.3) ? say.replace(/\b(went|came|said|unto|and)\b/g, w => ({ went: 'walked', came: 'arrived', said: 'spoke', unto: 'to', and: 'then' })[w]) : say);
        truth.set(gen.sentence(line), { id: a.id, odd: yes === mistaken });
        out.push([p.n, often(0.03) ? 199 : a.v, yes ? 'T' : 'F', often(0.05) ? line.padEnd(130, ' and so on') : line, `The verse says: ${a.part}`.slice(0, 120), level].join('|'));
        if (often(0.04)) out.push(out.at(-1));
      }
    }
    return out.join('\n');
  };
  const answers = {
    fact: facts,
    word: q => q.items.slice(0, q.many).map(i => [i.n, often(0.15) ? `It is ${i.word}.` : 'You may need two guesses for it.', 'Say it aloud and it will come to you.'].join('|')).join('\n'),
    clue: q => q.items.map(i => {
      const word = i.words[Math.floor(next() * next() * i.words.length)];
      const part = partsOf(i.text).filter(p => !gen.givesAway(word, p)).sort((a, b) => (hash(a) % 97) - (hash(b) % 97))[Math.floor(next() * 2)] ?? partsOf(i.text)[0] ?? i.text.slice(0, 50);
      const clue = often(0.06) ? `It is ${word}` : `${capital(part.split(' ').slice(0, 9).join(' '))}`;
      truth.set(`${word} ${gen.titled(clue)}`, { id: `${word} ${part}`, odd: false });
      return [i.n, often(0.03) ? 'elephant' : word, clue, pick([1, 2, 2, 3])].join('|');
    }).join('\n'),
    who: q => q.items.flatMap(i => {
      const parts = partsOf(i.text);
      const own = new RegExp(`\\b(${i.about.split(', ')[0].replace(/ \(also (.*)\)/, ', $1').split(/[ ,]+/).filter(w => /^[A-Z]/.test(w)).join('|')})s?\\b`, 'g');
      const from = Math.floor(next() * parts.length);
      const lines = Array.from({ length: 7 }, (_, k) => `I ${['was there', 'remember it well', 'saw it all', 'never forgot it', 'tell it often', 'was surprised', 'was young then'][k]}: ${(parts[(from + k * 3) % parts.length] ?? 'it was a long day').replace(own, 'me')}.`.slice(0, 88));
      if (often(0.3)) lines[2] = `My name is ${i.about.split(/[,(]/)[0].trim()}.`;
      return lines.map(l => `${i.n}|${l}`);
    }).join('\n'),
    emoji: q => q.items.map(i => `${i.n}|${[0, 3, 7].map(k => PICTURES[(hash(i.title) + k) % PICTURES.length]).join('')}|${often(0.1) ? 'Oh my god, what a day' : `A good night for ${i.title.toLowerCase().replace(/[^a-z ]/g, '')}`}`).join('\n'),
    baskets: q => q.items.map(i => {
      const at = hash(i.text + seed) % 97;
      const what = /Think of (.*?)\. The other/.exec(i.text)[1];
      return [i.n, capital(`${pick(LIKE)} ${what}`.slice(0, 32).trim()), ...[0, 1, 2, 3].map(k => `${GOAT[(at + k * 7) % GOAT.length]}${often(0.05) ? 'andsomethinglonger' : ''}`)].join('|');
    }).join('\n'),
    potluck: () => [
      ...Array.from({ length: 7 }, () => `L|${pick(['My uncle traded his', 'The shepherd came home with a', 'There is always room for the', 'Nobody told Moses about the', 'The king could not sleep because of a', 'What fell off the cart was the'])} ${pick(LIKE)} ${pick(GOAT)} and ____.`),
      ...Array.from({ length: 20 }, () => `C|a ${pick(LIKE)} ${pick(GOAT)}${next() < 0.6 ? ` ${pick(DOES)}` : ''}`),
    ].join('\n'),
    road: () => [
      'S|It is early. The road is dusty, and everybody is hungry.',
      ...['first', 'second', 'third'].map((x, i) => `${i + 1}|What happens at the ${x} turn?|They go on (${x})|The road goes up a hill.|They ask a goat (${x})|The goat has no idea.`),
      `T|${often(0.15) ? 'They went home' : 'They went on, and they got there in the end'}.`,
    ].join('\n'),
    check: q => q.items.map(i => {
      const letter = part => {
        const right = ODD.some(o => new RegExp(`\\ba ${o}\\b`).test(part)) ? 'n' : 'y';
        return often(0.07) ? pick(['y', 'n', 'u', 'u']) : right;
      };
      return `${i.n}${i.parts.map(letter).join('')}`;
    }).join(often(0.1) ? '\n' : ' '),
    fair: q => q.items.map(i => `${i.n}${often(0.05) ? pick(['y', 'u']) : 'n'}`).join(' '),
    manners: q => q.items.map(i => `${i.n}${often(0.06) ? pick(['x', 'u']) : 'y'}`).join(' '),
    guess: q => q.items.map(i => {
      const right = i.titles.findIndex(t => i.pictures === gen.older([0, 3, 7].map(k => PICTURES[(hash(t) + k) % PICTURES.length]).join('')));
      return `${i.n}${often(0.3) ? '?' : ('abcd'[right] ?? '?')}`;
    }).join(' '),
    sort: q => q.items.map(i => {
      const home = w => i.names.findIndex(n => gen.LISTS.find(l => l.name === n)?.words.includes(w));
      const rest = i.names.findIndex(n => !gen.LISTS.some(l => l.name === n));
      return `${i.n}: ${i.words.map((w, k) => `${k + 1}${'ABCD'[often(0.02) ? 0 : home(w) >= 0 ? home(w) : rest]}`).join(' ')}`;
    }).join('\n'),
  };
  return q => {
    if (often(0.015)) return new DOMException('The operation timed out', 'TimeoutError');
    if (often(0.01)) return new Response('upstream', { status: 503 });
    if (often(0.005)) return '';
    const said = answers[q.kind](q);
    if (often(0.02)) return `Here you go!\n\n${said}\n\nI hope this helps {or not}.`;
    if (often(0.02)) return said.split('\n').map(l => `| ${l.split('|').join(' | ')} |`).join('\n');
    if (often(0.01)) return { broken: said.slice(0, said.length / 2) };
    return said;
  };
}

module.exports = { dice, hash, makeBible, makeDatabase, makeCaller, pretendModel, readQuestion, truth };
