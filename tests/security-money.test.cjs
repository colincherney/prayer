// Everything paid, as the server functions handle it: what RevenueCat is asked, how often, and what the database is told. What the
// database does with it has tests of its own (supabase/tests/security_money.test.sql). The functions are the real ones
// (helpers/edgeFunctions.cjs); nothing here touches a network.
/* global __dirname */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { edge, FUNCTIONS } = require('./helpers/edgeFunctions.cjs');

const ann = { id: 'aaaaaaaa-0000-4000-8000-000000000001', email: 'ann@example.com', is_anonymous: false };
const people = { ann };
const PLAN = 'saintcentral_plus_monthly';
const config = { id: 'subscription', entitlement_id: 'pro', offering_id: 'o', product_ids: [PLAN], public_api_key: 'appl_x', allow_sandbox: true, allowed_stores: ['app_store', 'play_store'] };
const soon = new Date(Date.now() + 864e5).toISOString();
const SECRET = { REVENUECAT_SUBSCRIPTION_WEBHOOK_AUTH: 'the-webhook-secret' };
const renewal = { event: { type: 'RENEWAL', app_user_id: ann.id } };

/** What RevenueCat says about somebody who has this. */
const has = (product = PLAN, more = {}) => ({
  entitlements: { pro: { product_identifier: product, expires_date: soon } },
  subscriptions: { [product]: { expires_date: soon, is_sandbox: false, store: 'app_store', store_transaction_id: 'T-1', refunded_at: null, ...more } },
});

/** One function with a database that has the limits (`allow`: how many questions it still lets through) and a RevenueCat that says `subscriber`. */
function door(name, { subscriber = {}, allow = Infinity, rpc = {}, env = {}, fail } = {}) {
  const asked = [];
  const saved = [];
  let left = allow;
  const f = edge(name, {
    people, env, fail, tables: { revenuecat_subscription_config: [config] },
    rpc: { take_purchase_check: () => left-- > 0, apply_revenuecat_subscription: args => (saved.push(args), true), ...rpc },
    other: async url => (asked.push(url), Response.json({ request_date_ms: Date.now(), subscriber })),
  });
  return { f, asked, saved, limits: () => f.calls.filter(c => c.rpc === 'take_purchase_check') };
}

test('one account cannot use up what RevenueCat answers us: above its limit the app is told to go by what is written down', async () => {
  const d = door('revenuecat-subscription-sync', { subscriber: has(), allow: 40 });
  for (let i = 0; i < 300; i++) assert.equal((await d.f.run({}, 'ann')).status, 200);
  assert.equal(d.asked.length, 40);
  assert.equal(d.saved.length, 40);
  assert.deepEqual(d.limits()[0], { rpc: 'take_purchase_check', args: { p_user_id: ann.id, p_door: 'app' }, as: 'service' });
});

test('made-up notices have a room of their own, and real ones, with the secret, are never turned away', async () => {
  const open = door('revenuecat-subscription-webhook', { subscriber: has(), allow: 10 });
  const answers = [];
  for (let i = 0; i < 30; i++) answers.push((await open.f.run(renewal)).status);
  assert.equal(open.asked.length, 10);
  assert.equal(open.limits()[0].args.p_door, 'notice');
  // 503 and not 200: should it have been a real one, RevenueCat sends it again
  assert.deepEqual([...new Set(answers.slice(10))], [503]);
  const real = door('revenuecat-subscription-webhook', { subscriber: has(), allow: 0, env: SECRET });
  for (let i = 0; i < 30; i++) assert.equal((await real.f.run(renewal, 'the-webhook-secret')).status, 200);
  assert.equal(real.asked.length, 30);
  assert.equal(real.limits().length, 0);
});

test('the database hears that a purchase was a free test, or that somebody pays for a plan we do not know', async () => {
  const told = async subscriber => {
    const d = door('revenuecat-subscription-sync', { subscriber });
    assert.equal((await d.f.run({}, 'ann')).status, 200);
    assert.equal(d.saved.length, 1);
    return { active: d.saved[0].p_active, more: d.saved[0].p_more };
  };
  assert.deepEqual(await told(has()), { active: true, more: undefined });
  assert.deepEqual(await told(has(PLAN, { is_sandbox: true })), { active: true, more: { sandbox: true } });
  assert.deepEqual(await told(has('saintcentral_plus_yearly')), { active: false, more: { unlisted: true } });
  // none of these is somebody who pays and gets nothing
  for (const more of [{ refunded_at: soon }, { store: 'test_store' }, { store: 'promotional' }]) {
    assert.deepEqual(await told(has('saintcentral_plus_yearly', more)), { active: false, more: undefined });
    assert.deepEqual(await told(has(PLAN, more)), { active: false, more: undefined });
  }
  assert.deepEqual(await told({}), { active: false, more: undefined });
});

test('the new functions work with the database as it was before 20270103_security_money.sql', async () => {
  const missing = { error: { code: 'PGRST202', message: 'Could not find the function' } };
  for (const sandbox of [false, true]) {
    const saved = [];
    const d = door('revenuecat-subscription-sync', { subscriber: has(PLAN, { is_sandbox: sandbox }), rpc: {
      take_purchase_check: missing, apply_revenuecat_subscription: args => ('p_more' in args ? missing : (saved.push(args), true)),
    } });
    const { status, said } = await d.f.run({}, 'ann');
    assert.equal(status, 200);
    assert.equal(said.active, true);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].p_transaction_id, 'T-1');
  }
});

test('when the limits or the accounts cannot be looked up, nothing is taken for an answer', async () => {
  const broken = { error: { code: '57014', message: 'canceling statement due to statement timeout' } };
  const d = door('revenuecat-subscription-sync', { subscriber: has(), rpc: { take_purchase_check: broken } });
  assert.equal((await d.f.run({}, 'ann')).status, 503);
  assert.equal(d.saved.length, 0);
  for (const [status, expected] of [[500, 503], [0, 503], [403, 503], [404, 200]]) {
    const w = door('revenuecat-subscription-webhook', { subscriber: has(), env: SECRET, fail: { lookup: { status, message: 'x' } } });
    assert.equal((await w.f.run(renewal, 'the-webhook-secret')).status, expected, `looking up an account answered ${status}`);
    assert.equal(w.saved.length, 0);
  }
});

test('a notice under a name that RevenueCat made up finds the account behind it, and nobody is asked about twice', async () => {
  for (const event of [
    { app_user_id: '$RCAnonymousID:1', original_app_user_id: ann.id, aliases: ['$RCAnonymousID:1', ann.id] },
    { app_user_id: '$RCAnonymousID:1', original_app_user_id: '$RCAnonymousID:1', aliases: ['$RCAnonymousID:1', ann.id] },
    { app_user_id: ann.id, original_app_user_id: ann.id, aliases: [ann.id] },
    { app_user_id: ann.id, aliases: 'not a list', original_app_user_id: 7 },
  ]) {
    const d = door('revenuecat-subscription-webhook', { subscriber: has(), env: SECRET });
    assert.equal((await d.f.run({ event: { type: 'CANCELLATION', ...event } }, 'the-webhook-secret')).status, 200);
    assert.deepEqual(d.saved.map(s => s.p_user_id), [ann.id]);
  }
  const nobody = door('revenuecat-subscription-webhook', { subscriber: has(), env: SECRET });
  assert.deepEqual((await nobody.f.run({ event: { type: 'RENEWAL', app_user_id: '$RCAnonymousID:1', aliases: ['$RCAnonymousID:1'] } }, 'the-webhook-secret')).said, { ok: true, ignored: true });
});

test('there is one way for a purchase to be written down, and it asks RevenueCat first', () => {
  const files = fs.readdirSync(FUNCTIONS, { recursive: true }).map(String).filter(f => f.endsWith('.ts'));
  const writers = files.filter(f => /apply_revenuecat_subscription/.test(fs.readFileSync(path.join(FUNCTIONS, f), 'utf8')));
  assert.deepEqual(writers, [path.join('_shared', 'subscription.ts')]);
  for (const f of files) {
    const text = fs.readFileSync(path.join(FUNCTIONS, f), 'utf8');
    for (const m of text.matchAll(/from\(\s*['"](user_cosmetics|revenuecat_subscription_checks|revenuecat_subscription_config|cosmetic_products)['"]\s*\)[\s\S]{0,40}?\.(insert|upsert|update|delete)\(/g)) {
      assert.fail(`${f} writes to ${m[1]} by itself`);
    }
  }
});

test('the two things that keep a purchase honest are still in the database files', () => {
  const folder = path.join(__dirname, '../supabase/migrations');
  // Whoever writes this function again has to keep what 20270103_security_money.sql put into it. (A file about it that is older,
  // run again by itself, leaves two of that name, and then no purchase arrives at all: run the newest again after it.)
  const writers = fs.readdirSync(folder).sort().filter(f => /create (or replace )?function public\.apply_revenuecat_subscription/.test(fs.readFileSync(path.join(folder, f), 'utf8')));
  const newest = fs.readFileSync(path.join(folder, writers.at(-1)), 'utf8');
  for (const part of ['p_more jsonb', 'k.transaction_id = p_transaction_id and k.user_id <> p_user_id', 'k.checked_at <= excluded.checked_at', 'sandbox_accounts']) {
    assert.ok(newest.includes(part), `${writers.at(-1)} lost "${part}"`);
  }
  for (const f of fs.readdirSync(folder)) {
    const text = fs.readFileSync(path.join(folder, f), 'utf8');
    assert.doesNotMatch(text, /grant[^;]*(insert|update|delete|all)[^;]*on[^;]*(user_cosmetics|cosmetic_products|revenuecat_\w+)[^;]*to[^;]*(anon|authenticated)/i, `${f} lets the app write purchases`);
  }
});
