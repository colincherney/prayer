// Asks the database whether this person may post another item of this kind (limits live in take_rate_limit).
// Call it before moderation, which costs money per call. If the check itself fails, posting is allowed: a broken
// limiter must not stop people praying.
// deno-lint-ignore no-explicit-any
export async function withinRateLimit(userClient: any, kind: 'prayer' | 'note' | 'update' | 'pair' | 'group'): Promise<boolean> {
  try {
    const { data, error } = await userClient.rpc('take_rate_limit', { p_kind: kind });
    if (error) {
      console.error('rate limit check failed', error.message);
      return true;
    }
    return data !== false;
  } catch (e) {
    console.error('rate limit check failed', e);
    return true;
  }
}
