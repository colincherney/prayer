-- Let Google Play subscriptions grant Saint Central+ alongside the App Store.
-- The edge functions (_shared/subscription.ts) read allowed_stores; when it's empty they fall back to the
-- store implied by public_api_key, which is how they behaved before this migration.
-- The Play subscription must use the same product id as iOS, saintcentral_plus_monthly (any base plan id):
-- RevenueCat reports it as "saintcentral_plus_monthly:<base plan>" and the server matches on the part before ":".
alter table public.revenuecat_subscription_config
  add column if not exists allowed_stores text[] not null default '{}';

alter table public.revenuecat_subscription_config
  drop constraint if exists revenuecat_subscription_config_allowed_stores_check;
alter table public.revenuecat_subscription_config
  add constraint revenuecat_subscription_config_allowed_stores_check
  check (allowed_stores <@ array['app_store', 'play_store', 'test_store']::text[]);

update public.revenuecat_subscription_config
set allowed_stores = array['app_store', 'play_store']
where id = 'subscription';

-- Rollback:
--   alter table public.revenuecat_subscription_config drop column allowed_stores;
