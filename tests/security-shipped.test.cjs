/* global __dirname, Buffer */
// The repo is public and the app can be taken apart, so: no key in any file, nothing private in the app, no testing
// switch left on. A failure names the kind of key, its first four characters and the file, never the key itself.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const root = path.join(__dirname, '..');
const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
// What is in the repo, and what the next `git add .` would put there.
const files = git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter(f => f && fs.existsSync(path.join(root, f)));

const KEYS = {
  'OpenAI or Anthropic key': /\bsk-(?:proj-|svcacct-|admin-|ant-)?[A-Za-z0-9_-]{20,}/g,
  'Stripe or RevenueCat secret key': /\b(?:sk|rk)_(?:live_|test_)?[A-Za-z0-9]{16,}/g,
  'Supabase secret key': /\bsb_secret_[A-Za-z0-9_-]{10,}/g,
  'Supabase access token': /\bsbp_[a-f0-9]{20,}/g,
  'RevenueCat app key': /\b(?:appl|goog|test)_[A-Za-z]{20,}/g,
  'Resend key': /\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{16,}/g,
  'GitHub token': /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/g,
  'npm token': /\bnpm_[A-Za-z0-9]{30,}/g,
  'AWS key': /\bAKIA[0-9A-Z]{16}\b/g,
  'Google key': /\bAIza[0-9A-Za-z_-]{35}/g,
  'private key': /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/g,
  'signed token': /\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/g,
  'database password': /postgres(?:ql)?:\/\/[^:\s/]+:(?!\[|<|YOUR|postgres@)[^@\s]{6,}@/gi,
};
// Meant to be public: Firebase's key for the Android app is in every copy of it. (It is limited in the Google Cloud console.)
const PUBLIC = { 'google-services.json': ['Google key'] };

function keysIn(text) {
  const found = [];
  for (const [kind, pattern] of Object.entries(KEYS)) {
    for (const m of text.matchAll(pattern)) found.push({ kind, start: m[0].slice(0, 4), line: text.slice(0, m.index).split('\n').length });
  }
  return found;
}

test('shipped: no key, token or password is in any file that goes to GitHub', () => {
  assert.ok(files.length > 400, `only ${files.length} files found`);
  const found = [];
  for (const f of files) {
    if (fs.statSync(path.join(root, f)).size > 8e6) continue;
    for (const k of keysIn(fs.readFileSync(path.join(root, f), 'latin1'))) {
      if (!PUBLIC[f]?.includes(k.kind)) found.push(`${k.kind} (${k.start}...) in ${f}, line ${k.line}`);
    }
  }
  assert.deepEqual(found, [], 'Replace the key where it was made. Taking it out of the file is not enough once it was pushed.');
});

test('shipped: the search for keys finds them', () => {
  // made up here, in pieces, so that this file does not look like a leak itself
  const x = 'aB3dE6gH9jK2mN5pQ8rS1tU4vW7x';
  const samples = [
    ['sk-', 'proj-', x], ['sk-', 'ant-', x], ['sk', '_', x], ['sb_', 'secret_', x], ['sbp', '_', '0123456789abcdef0123456789'], ['appl', '_', 'abcdefghijKLMNOPqrstuvwx'],
    ['re', '_', 'aB3dE6gH', '_', x], ['ghp', '_', x], ['AKIA', 'ABCDEFGH23456789'], ['AIza', x, '0123456'], ['-----BEGIN ', 'PRIVATE KEY-----'],
    ['eyJ', x, '.eyJ', x, '.', x], ['postgresql://postgres:', x, '@db.example.invalid:5432/postgres'],
  ];
  for (const s of samples) assert.ok(keysIn(s.join('')).length > 0, `not found: ${s[0]}${s[1]}...`);
  assert.deepEqual(keysIn('const key = process.env.OPENAI_API_KEY; // sk-... goes into the dashboard, appl_... into EAS'), []);
});

test('shipped: key files stay out under the names they are downloaded with', () => {
  const ignored = f => {
    try {
      git('check-ignore', '-q', '--no-index', f);
      return true;
    } catch {
      return false;
    }
  };
  for (const f of ['.env', '.env.local', '.env.production', 'supabase/functions/.env', 'AuthKey_ABC123.p8', 'upload.jks', 'upload.keystore', 'credentials.json', 'play-service-account.json',
    'saint-central-7d1f4-firebase-adminsdk-ab1cd-0123456789.json', 'saint-central-7d1f4-0123456789ab.json', '.claude/settings.local.json']) assert.ok(ignored(f), `${f} would go into the public repo`);
  for (const f of ['.env.example', 'google-services.json', 'app.json']) assert.ok(!ignored(f), `${f} is needed`);
});

test('shipped: only these values are built into the app, where anybody can read them', () => {
  const allowed = new Set(['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY', 'REVENUECAT_IOS_KEY', 'REVENUECAT_ANDROID_KEY', 'REVENUECAT_TEST_KEY',
    'REVENUECAT_TEST_PLUS_PRODUCT_ID', 'REVENUECAT_SUBSCRIPTION_OFFERING_ID', 'REVENUECAT_SUBSCRIPTION_ENTITLEMENT_ID']);
  const code = files.filter(f => /^src\/.*\.(ts|tsx|js)$/.test(f));
  for (const f of code) {
    const text = read(f);
    for (const [, name] of text.matchAll(/EXPO_PUBLIC_([A-Z0-9_]+)/g)) assert.ok(allowed.has(name), `EXPO_PUBLIC_${name} (${f}) would be readable by everybody. A secret belongs in the Edge Functions' secrets.`);
    assert.doesNotMatch(text, /service_role|SERVICE_ROLE|sb_secret/, `${f} speaks of the service key, which must never be near the app`);
    // the Test Store's key: read behind __DEV__, so that the build step drops it from the app people download
    for (const m of text.matchAll(/process\.env\.EXPO_PUBLIC_REVENUECAT_TEST_KEY/g)) assert.match(text.slice(0, m.index), /__DEV__ \? $/, `${f} ships the Test Store key`);
  }
});

test('shipped: a build stops when a secret key stands where a public one belongs', () => {
  const config = require('../app.config.js');
  const token = role => ['{"alg":"HS256"}', JSON.stringify({ role })].map(s => Buffer.from(s).toString('base64url')).join('.') + '.made-up';
  const build = value => {
    const before = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = value;
    try {
      return config({ config: { android: {} } });
    } finally {
      if (before === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
      else process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = before;
    }
  };
  for (const fine of [token('anon'), 'sb_publishable_' + 'made-up', 'appl_' + 'madeup', 'test_' + 'madeup', 'monthly_599', 'https://x.supabase.co', '']) assert.ok(build(fine).android, `refused: ${fine}`);
  for (const secret of [token('service_role'), ` ${token('service_role')}\n`, 'sb_secret_' + 'made-up', 'sk-' + 'made-up', 'sk_' + 'madeup', 're_' + 'madeup']) {
    assert.throws(() => build(secret), e => /EXPO_PUBLIC_SUPABASE_ANON_KEY holds a secret key/.test(e.message) && !e.message.includes(secret.trim()), `let through: ${secret.slice(0, 4)}...`);
  }
});

test('shipped: testing tools and testing mode are off', () => {
  const story = read('src/app/(tabs)/story.tsx');
  assert.doesNotMatch(story, /TESTER_TOOLS(: boolean)? = true/, 'the story shows its testing tools to everybody');
  // A new database runs these files in the order of their names, so for each event the last word has to be "off".
  const last = {};
  for (const f of files.filter(x => x.startsWith('supabase/migrations/')).sort()) {
    const sql = read(f).replace(/--.*$/gm, '');
    for (const part of sql.split(';')) {
      const to = part.match(/allow_test_dates\}?['"]?\s*[,:]\s*'?(true|false)/)?.[1];
      if (!to) continue;
      // the one that is for every event names none
      const ids = [...part.matchAll(/'((?:long-winter|beloved|swamp-king|sword)-20\d\d)'/g)].map(m => m[1]);
      for (const id of ids.length ? ids : Object.keys(last)) last[id] = { to, f };
    }
  }
  assert.deepEqual(Object.keys(last).sort(), ['beloved-2027', 'long-winter-2026', 'swamp-king-2027', 'sword-2027']);
  for (const [id, { to, f }] of Object.entries(last)) assert.equal(to, 'false', `${id} ends in testing mode: ${path.basename(f)} is the last file about it`);
});
