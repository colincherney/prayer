// The time, and being called later, for everything that runs behind a party room. The tests hand over a clock of their
// own, so that a whole evening goes by in a blink. No imports.

/** `after` gives back a way to call it off. */
export type Clock = { now: () => number; after: (ms: number, run: () => void) => () => void };

export const CLOCK: Clock = {
  now: () => Date.now(),
  after: (ms, run) => {
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  },
};

/** A timer that is this late was held up because the phone was asleep, not because it was busy. */
export const ASLEEP_MS = 2500;

export type Timers = {
  /** Calls `run` in `ms`. A timer of the same name that was still waiting is called off. */
  set: (name: string, ms: number, run: () => void) => void;
  /** The same, for waiting on somebody else: only the time that this phone is awake counts, and after a sleep it starts again. */
  wait: (name: string, ms: number, run: () => void) => void;
  has: (name: string) => boolean;
  stop: (name: string) => void;
  /** Calls them all off. After this nothing is ever called again. */
  end: () => void;
};

export function timers(clock: Clock): Timers {
  const waiting = new Map<string, () => void>();
  let ended = false;
  const stop = (name: string) => {
    waiting.get(name)?.();
    waiting.delete(name);
  };
  const set = (name: string, ms: number, run: () => void) => {
    stop(name);
    if (ended) return;
    waiting.set(
      name,
      clock.after(Math.max(0, ms), () => {
        waiting.delete(name);
        if (!ended) run();
      }),
    );
  };
  // (a little at a time, so that it is noticed when the phone slept through a part of it)
  const wait = (name: string, ms: number, run: () => void, left = ms) => {
    const some = Math.min(left, 500);
    const until = clock.now() + some;
    set(name, some, () => {
      const rest = clock.now() - until > ASLEEP_MS ? ms : left - some;
      if (rest > 0) wait(name, ms, run, rest);
      else run();
    });
  };
  return {
    set,
    wait,
    has: name => waiting.has(name),
    stop,
    end: () => {
      ended = true;
      for (const name of [...waiting.keys()]) stop(name);
    },
  };
}
