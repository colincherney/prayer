// Runs the real Edge Functions (supabase/functions) in Node. Everything around them is stood in for: Deno, the database (a
// few tables in memory), the sign-in, OpenAI, Expo's push service and RevenueCat. Nothing here touches a network.
//
//   const { run } = edge('submit-prayer', { people: { 'token-of-ann': ann }, tables: { prayers: [] } });
//   const answer = await run({ body: 'Pray for my friend' }, 'token-of-ann');
//
// EDGE_FUNCTIONS=/some/folder runs the same on another copy of supabase/functions.
/* global __dirname */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const FUNCTIONS = process.env.EDGE_FUNCTIONS || path.join(__dirname, '../../supabase/functions');
const SERVICE_KEY = 'the-service-key-of-this-test';
const compiled = new Map();
const compile = file => {
  if (!compiled.has(file)) {
    compiled.set(file, ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText);
  }
  return compiled.get(file);
};

/** A few tables in memory, asked the way supabase-js asks them. `fail`: { prayers: error } makes writing to a table fail. */
function database(tables, { rpc = {}, fail = {}, people = {}, calls, missing = [], files = {} }) {
  const api = key => {
    /** Whoever holds the token is who asks. */
    const who = people[key.token];
    const from = name => {
      const wants = [];
      let action = 'select';
      let values;
      let options = {};
      let most = Infinity;
      let one = false;
      const rows = () => (tables[name] ??= []);
      const answer = () => {
        calls.push({ table: name, action, values, as: key.service ? 'service' : (who?.id ?? null) });
        if (missing.includes(name)) return { data: null, error: { code: 'PGRST205', message: `no table ${name}` } };
        if (fail[name] && action !== 'select') return { data: null, error: fail[name] };
        if (fail[name]?.reading) return { data: null, error: fail[name] };
        if (action === 'insert' || action === 'upsert') {
          const added = (Array.isArray(values) ? values : [values]).map(v => ({ id: `${name}-${rows().length + 1}`, ...v }));
          rows().push(...added);
          return { data: one ? added[0] : added, error: null };
        }
        const found = rows().filter(row => wants.every(w => w(row)));
        if (action === 'update') found.forEach(row => Object.assign(row, values));
        if (action === 'delete') tables[name] = rows().filter(row => !found.includes(row));
        if (options.head) return { count: found.length, data: null, error: null };
        const some = found.slice(0, most);
        if (one && some.length > 1) return { data: null, error: { code: 'PGRST116', message: 'more than one row' } };
        return { data: one ? (some[0] ?? null) : some, error: null };
      };
      const query = {
        select: (_columns, o) => ((options = o ?? options), query),
        insert: v => ((action = 'insert'), (values = v), query),
        upsert: v => ((action = 'upsert'), (values = v), query),
        update: v => ((action = 'update'), (values = v), query),
        delete: () => ((action = 'delete'), query),
        eq: (k, v) => (wants.push(r => r[k] === v), query),
        neq: (k, v) => (wants.push(r => r[k] !== v), query),
        in: (k, v) => (wants.push(r => v.includes(r[k])), query),
        is: (k, v) => (wants.push(r => (r[k] ?? null) === v), query),
        lt: (k, v) => (wants.push(r => r[k] < v), query),
        lte: (k, v) => (wants.push(r => r[k] <= v), query),
        gte: (k, v) => (wants.push(r => r[k] >= v), query),
        order: () => query,
        range: (a, b) => (wants.push(r => rows().indexOf(r) >= a && rows().indexOf(r) <= b), query),
        limit: n => ((most = n), query),
        single: () => ((one = true), query),
        maybeSingle: () => ((one = true), query),
        then: (yes, no) => Promise.resolve().then(answer).then(yes, no),
      };
      return query;
    };
    return {
      from,
      storage: { from: () => ({ download: async file => (file in files ? { data: new Blob([files[file]]), error: null } : { data: null, error: { message: 'no such file' } }) }) },
      rpc: async (name, args) => {
        calls.push({ rpc: name, args, as: key.service ? 'service' : (who?.id ?? null) });
        const job = name in rpc ? rpc[name] : name === 'take_rate_limit' ? () => true : undefined;
        if (!job) return { data: null, error: { code: 'PGRST202', message: `Could not find the function public.${name}` } };
        const out = typeof job === 'function' ? await job(args, who) : job;
        return out && typeof out === 'object' && 'error' in out ? { data: null, ...out } : { data: out, error: null };
      },
      auth: {
        getUser: async token => {
          const user = token ? people[token] : who;
          return user ? { data: { user }, error: null } : { data: { user: null }, error: { message: 'no such session' } };
        },
        verifyOtp: async ({ email, token }) => (token === '123456' ? { data: { user: Object.values(people).find(p => p.email === email) }, error: null } : { data: {}, error: { message: 'wrong code' } }),
        admin: {
          getUserById: async id => {
            calls.push({ looked: id });
            if (fail.lookup) return { data: {}, error: fail.lookup };
            const user = Object.values(people).find(p => p.id === id);
            return user ? { data: { user }, error: null } : { data: {}, error: { message: 'no such user' } };
          },
          deleteUser: async id => (calls.push({ deleted: id }), { error: fail.auth ?? null }),
        },
      },
    };
  };
  return (_url, key, settings) => {
    const sent = settings?.global?.headers?.Authorization ?? '';
    return api({ service: key === SERVICE_KEY, token: sent.replace(/^Bearer /, '') });
  };
}

/**
 * OpenAI, as its documentation of December 2026 says it behaves (developers.openai.com: deprecations, the page of
 * gpt-6-luna, the deployment checklist, JSON mode). `say` gives the words of the answer.
 */
function openai({ today = '2027-01-01', say = () => '{"allow": true}' } = {}) {
  const no = (status, code, message) => Response.json({ error: { code, message } }, { status });
  return sent => {
    const gone = today >= '2027-01-14' ? ['gpt-4o-mini'] : [];
    if (!['gpt-4o-mini', 'gpt-6-luna'].includes(sent.model) || gone.includes(sent.model)) return no(404, 'model_not_found', `The model \`${sent.model}\` does not exist or you do not have access to it.`);
    if (sent.model === 'gpt-4o-mini') {
      if ('reasoning_effort' in sent) return no(400, 'unknown_parameter', 'Unrecognized request argument supplied: reasoning_effort');
    } else {
      if ('max_tokens' in sent) return no(400, 'unsupported_parameter', "Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead.");
      const effort = sent.reasoning_effort ?? 'medium';
      if (!['none', 'low', 'medium', 'high', 'xhigh', 'max'].includes(effort)) return no(400, 'unsupported_value', `reasoning_effort ${effort}`);
      if (effort !== 'none' && ('temperature' in sent || 'top_p' in sent)) return no(400, 'unsupported_value', "Unsupported value: 'temperature' does not support 0 with this model.");
      // it thinks first, and the thinking uses up a small limit: an empty answer, and no error
      if (effort !== 'none' && sent.max_completion_tokens < 1000) return Response.json({ choices: [{ finish_reason: 'length', message: { role: 'assistant', content: '' } }] });
    }
    if (sent.response_format?.type === 'json_object' && !JSON.stringify(sent.messages).includes('JSON')) return no(400, 'invalid_request_error', "'messages' must contain the word 'json' in some form");
    const words = say(sent);
    if (words instanceof Response) return words;
    return Response.json({ choices: [{ finish_reason: 'stop', message: { role: 'assistant', content: words } }] });
  };
}

/** Expo: an address of another project in a request makes it refuse the whole request. */
function expo({ gone = [], credentials = false } = {}) {
  return batch => {
    const projects = new Set(batch.map(m => (m.to.includes('another-project') ? 'theirs' : 'ours')));
    if (projects.size > 1) return Response.json({ errors: [{ code: 'PUSH_TOO_MANY_EXPERIENCE_IDS' }] }, { status: 400 });
    return Response.json({
      data: batch.map(m => (gone.includes(m.to) ? { status: 'error', details: { error: 'DeviceNotRegistered' } } : credentials ? { status: 'error', details: { error: 'InvalidCredentials' } } : { status: 'ok', id: `ticket-${m.to}` })),
    });
  };
}

/** One function, ready to be called. */
function edge(name, { people = {}, tables = {}, rpc, fail, missing, files, env = {}, ai = {}, push = {}, other } = {}) {
  const calls = [];
  const asked = [];
  const pushed = [];
  const logs = [];
  let handler;
  const settings = { SUPABASE_URL: 'https://test.supabase.co', SUPABASE_ANON_KEY: 'the-public-key', SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, OPENAI_API_KEY: 'the-openai-key', ...env };
  const createClient = database(tables, { rpc, fail, people, calls, missing, files });
  const model = openai(ai);
  const phones = expo(push);
  const fetcher = async (url, init = {}) => {
    const sent = init.body ? JSON.parse(init.body) : null;
    if (String(url).startsWith('https://api.openai.com/v1/chat/completions')) {
      asked.push(sent);
      return model(sent);
    }
    if (String(url).startsWith('https://exp.host/--/api/v2/push/send')) {
      const answer = phones(sent);
      if (answer.ok) pushed.push(...sent);
      return answer;
    }
    if (other) return other(String(url), init, sent);
    throw new Error(`nobody stands in for ${url}`);
  };
  const line = level => (...words) => logs.push(`${level}: ${words.map(w => (w instanceof Error ? `${w.message}` : typeof w === 'string' ? w : JSON.stringify(w))).join(' ')}`);
  const quiet = { log: line('log'), info: line('info'), warn: line('warn'), error: line('error') };
  const Deno = { env: { get: key => settings[key] }, serve: callback => void (handler = callback) };
  const loaded = new Map();
  const load = file => {
    if (loaded.has(file)) return loaded.get(file).exports;
    const mod = { exports: {} };
    loaded.set(file, mod);
    const need = what => {
      if (what.startsWith('.')) return load(path.resolve(path.dirname(file), what));
      if (/^(https:\/\/esm\.sh\/|npm:)@supabase\/supabase-js@/.test(what)) return { createClient };
      throw new Error(`${name} imports ${what}, which this test cannot stand in for`);
    };
    new Function('require', 'module', 'exports', 'Deno', 'fetch', 'console', compile(file))(need, mod, mod.exports, Deno, fetcher, quiet);
    return mod.exports;
  };
  load(path.join(FUNCTIONS, name, 'index.ts'));
  /** Sends a request as the app does. `body`: an object, or a text to send as it is. */
  const run = async (body, token, { method = 'POST', headers = {} } = {}) => {
    const answer = await handler(new Request(`https://test.supabase.co/functions/v1/${name}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body ?? {})) : undefined,
    }));
    const text = await answer.text();
    let said = text;
    try {
      said = JSON.parse(text);
    } catch {}
    return { status: answer.status, said };
  };
  return { run, tables, calls, asked, pushed, logs };
}

module.exports = { edge, openai, FUNCTIONS, SERVICE_KEY };
