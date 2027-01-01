// The first moments after the splash screen are when animations are most likely to stutter, because so much is being made.
// So the tabs behind the first page are made in turn (inTurn), and background refreshes wait until all that is done;
// screens draw from the saved copies (localCache, the pet cache) in the meantime, so nothing looks empty.

/** How long after the splash hides that background refreshes wait. */
const SETTLE_MS = 1500;

/** How long the page on screen has to itself before the tabs behind it are made, and how long from each turn to the next. */
const TURNS_FROM_MS = 500;
const TURN_MS = 350;

let quietUntil = Number.POSITIVE_INFINITY;
/** Those waiting for a turn since before the splash hid. */
const waiting = new Set<() => void>();

/** Called when the splash screen hides. */
export function markLaunched() {
  if (quietUntil !== Number.POSITIVE_INFINITY) return;
  quietUntil = Date.now() + SETTLE_MS;
  waiting.forEach(start => start());
  waiting.clear();
}

/**
 * Runs `fn` when it is its turn: once the splash has gone and the page on screen has had a moment to itself, and then one
 * at a time (`place` 0 first, then 1, ...). For big pieces of work that nobody is waiting for. Returns a cancel function.
 */
export function inTurn(place: number, fn: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const start = () => {
    timer = setTimeout(fn, TURNS_FROM_MS + place * TURN_MS);
  };
  if (quietUntil === Number.POSITIVE_INFINITY) waiting.add(start);
  else start();
  return () => {
    waiting.delete(start);
    clearTimeout(timer);
  };
}

/** Runs `fn` now, or once the app has settled after launch. Returns a cancel function. */
export function afterLaunch(fn: () => void): () => void {
  const wait = quietUntil === Number.POSITIVE_INFINITY ? SETTLE_MS : quietUntil - Date.now();
  if (wait <= 0) {
    fn();
    return () => {};
  }
  const timer = setTimeout(fn, wait);
  return () => clearTimeout(timer);
}
