// How the day's verse is fitted into the sky over the room. Plain TypeScript with no React, so that it can be tested as it is.

/** The line under the verse, with the air over it. */
const REF = 26;
/** `width` is the box it is set in, `long` about how far the words in it reach, and `foot` where the reference under it ends. */
type InTheSky = { size: number; line: number; width: number; long: number; foot: number };
/** What is tried for it, best first: how large, and on how many lines at most. */
const TRIED = [[28, 1], [25, 1], [28, 2], [25, 2], [23, 2], [26, 3], [23, 3], [20, 3], [18, 4]] as const;
/**
 * How the day's verse is set in the sky, as large as it goes: right across it when your pal stands below the words, and
 * otherwise in a narrower column beside your pal. `top` is where the words begin and `head` what they have to end above,
 * which is the top of your pal's; `letter` is how wide a letter is on the whole, as a share of its size, and `k` how much
 * larger than usual words are. Null when there is no room for it up there.
 */
export function inTheSky(quote: string, { top, head, width, beside, letter, k }: { top: number; head: number; width: number; beside: number; letter: number; k: number }): InTheSky | null {
  for (const [base, most] of TRIED) {
    const size = base * k;
    const long = quote.length * size * letter;
    const line = Math.round(size * 1.22);
    for (const across of [width, beside]) {
      const lines = Math.ceil(long / (across * 0.95));
      const foot = top + lines * line + REF * Math.max(1, k);
      if (across < 150 || lines > most || (across === width && foot > head)) continue;
      // (no wider than it needs: two lines of one length, and not a long one with a single word under it)
      return { size, line, foot, long: long / lines, width: lines === 1 ? across : Math.min(across, (long / lines) * (lines > 2 ? 1.24 : 1.16) + size) };
    }
  }
  return null;
}
