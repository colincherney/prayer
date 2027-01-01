// What to say when something a person wrote could not be sent. The library's own words for it are not for people ("Edge
// Function returned a non-2xx status code"), and the server answers in code words ('rate_limited'), so neither is shown.

/** Why the server would not take it, in its own code word, or null when it did not say. */
async function reasonFor(error: unknown): Promise<string | null> {
  // A request that was refused comes back as an error, with the whole answer in `context`.
  const answer = (error as { context?: { json?: () => Promise<unknown> } } | null)?.context;
  try {
    const reason = ((await answer?.json?.()) as { error?: unknown } | null | undefined)?.error;
    return typeof reason === 'string' ? reason : null;
  } catch {
    return null;
  }
}

/**
 * A sentence for a request to one of our functions that failed. `known` has the sentences for the code words that mean
 * something on the screen that is asking, and `failed` says what did not work where nothing is being sent to anybody.
 */
export async function sendErrorWords(error: unknown, known: Readonly<Record<string, string>> = {}, failed = 'Couldn’t send.'): Promise<string> {
  if ((error as { name?: unknown } | null)?.name === 'FunctionsFetchError') return `${failed} Check your connection and try again.`;
  const reason = await reasonFor(error);
  if (reason && Object.hasOwn(known, reason)) return known[reason];
  if (reason === 'rate_limited') return 'That’s a lot in a short time. Wait a little while, then try again.';
  return `${failed} Try again.`;
}
