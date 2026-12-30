// Hopping between tabs used to load the same counts again on every hop: 9 to 20 requests each time, each one waking
// the phone's radio, which is one of the most expensive things a phone does. Screens still refresh when you come back
// to them, but not when they loaded less than a minute ago and this phone hasn't saved anything since.
//
// "Saved anything" is noticed in one place: every request the app sends goes through noteRequests (lib/supabase.ts),
// so a new screen that writes something can't forget to say so.

/** How long a load stays good if nothing has been saved. Long enough for a hop round the tabs and back. */
export const FRESH_MS = 60_000;

/** Requests that are sent as writes but only read. */
const READS = ['/rpc/winter_event_state'];

let savedAt = 0;

/** Wraps fetch so that anything which may change the account's data makes every earlier load stale. */
export function noteRequests(send: typeof fetch): typeof fetch {
  return async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase();
    const writes = method !== 'GET' && method !== 'HEAD' && !url.includes('/auth/v1/') && !READS.some(r => url.includes(r));
    if (!writes) return send(input, init);
    // Before it's sent and after it's answered: a load that overlaps the save may have missed it.
    savedAt = Date.now();
    try {
      return await send(input, init);
    } finally {
      savedAt = Date.now();
    }
  };
}

export type Load = { who: string; at: number };

/** Call as a load starts; keep the result once it has worked. */
export const startLoad = (who: string): Load => ({ who, at: Date.now() });

/** Whether that load is still good for this account. */
export function isFresh(load: Load | null, who: string): boolean {
  if (!load || load.who !== who) return false;
  const age = Date.now() - load.at;
  return load.at > savedAt && age >= 0 && age < FRESH_MS;
}
