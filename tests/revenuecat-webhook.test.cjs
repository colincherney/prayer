// The first webhook for purchases is shut (supabase/functions/revenuecat-webhook). Whatever still sends something there, with the
// right secret or without, gets "gone", and nothing is read, written or asked. What counts is in security-money.test.cjs.
const assert = require('node:assert/strict');
const { test } = require('node:test');

const { edge } = require('./helpers/edgeFunctions.cjs');

const ann = { id: '12345678-1234-4234-8234-123456789012', is_anonymous: false };

test('nothing that is sent to the first webhook opens anything', async () => {
  for (const type of ['INITIAL_PURCHASE', 'NON_RENEWING_PURCHASE', 'RENEWAL', 'REFUND_REVERSED', 'CANCELLATION', 'EXPIRATION', 'TRANSFER', 'TEST']) {
    for (const token of [undefined, 'wrong', 'the-old-secret']) {
      const f = edge('revenuecat-webhook', {
        people: { ann }, env: { REVENUECAT_WEBHOOK_AUTH: 'the-old-secret', REVENUECAT_TEST_PLUS_PRODUCT_ID: 'monthly' },
        tables: { cosmetic_products: [{ id: 'plus', billing_interval: 'month', store_product_id: 'saintcentral_plus_monthly' }], user_cosmetics: [] },
      });
      const { status, said } = await f.run({ event: { type, app_user_id: ann.id, product_id: 'saintcentral_plus_monthly', store: 'APP_STORE', cancel_reason: 'CUSTOMER_SUPPORT' } }, token);
      assert.equal(status, 410);
      assert.deepEqual(said, { error: 'gone' });
      assert.deepEqual(f.calls, []);
    }
  }
});
