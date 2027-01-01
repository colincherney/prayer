import { supabase } from './supabase';

// Coalesce refreshes from multiple mounted screens without caching a purchase
// result across accounts or retaining inactive state after a new purchase.
const requests = new Map<string, Promise<void>>();

// RevenueCat only answers our server so many questions a minute, for everybody together. So just looking at a page does not
// ask again within ten minutes; a purchase, a restore and coming back to the app do (`now`).
const answeredAt = new Map<string, number>();
const STILL_GOOD = 10 * 60 * 1000;

export function syncSubscription(userId: string, now = false): Promise<void> {
  const pending = requests.get(userId);
  if (pending) return pending;
  if (!now && Date.now() - (answeredAt.get(userId) ?? 0) < STILL_GOOD) return Promise.resolve();
  const request = (async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session || session.user.id !== userId || session.user.is_anonymous) return;
    const { error } = await supabase.functions.invoke('revenuecat-subscription-sync', { body: {} });
    if (error) throw error;
    answeredAt.set(userId, Date.now());
  })().finally(() => { requests.delete(userId); });
  requests.set(userId, request);
  return request;
}
