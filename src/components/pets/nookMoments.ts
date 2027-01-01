// When a pal in the Prayer Nook does something, and which of its four moments it is (moments/).
//
// The rule, in words: one moment at a time. The first comes soon after you arrive, then one about every 25 to 45
// seconds. By day it is a habit or a bit of play, and now and then a nap; at night it is mostly asleep. Never the same
// kind twice running. Joy is only for when there is a reason: you have prayed, or finished a puzzle, since the nook saw
// you last. A tap asks for the next one, and taps go round all four. What comes depends on the day and the minute and
// nothing else, so it can be tested, and two phones side by side do the same.
//
// No drawing and no React in here.

import { KINDS, type MomentKind } from './moments/types';

/** A number from 0 up to 1 that is always the same for the same three numbers. */
export function luck(day: number, minute: number, turn: number): number {
  let n = (Math.imul(day | 0, 374761393) + Math.imul(minute | 0, 668265263) + Math.imul(turn | 0, 2147483647 ^ 0x5bd1e995)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
}

export type When = {
  /** Days since 1970 by the clock on the wall, the minute of that day, and how many moments there have been. */
  day: number;
  minute: number;
  turn: number;
  night: boolean;
  last?: MomentKind;
};

const BY_DAY: Partial<Record<MomentKind, number>> = { habit: 4, play: 4, sleep: 2 };
const AT_NIGHT: Partial<Record<MomentKind, number>> = { habit: 3, play: 1, sleep: 7 };

/** What it does next when nobody asks. */
export function nextMoment({ day, minute, turn, night, last }: When): MomentKind {
  const odds = Object.entries(night ? AT_NIGHT : BY_DAY).filter(([kind]) => kind !== last) as [MomentKind, number][];
  let at = luck(day, minute, turn) * odds.reduce((sum, [, n]) => sum + n, 0);
  for (const [kind, n] of odds) if ((at -= n) < 0) return kind;
  return odds[0][0];
}

/** What it does when it is tapped: the four in turn, starting somewhere else every day. */
export function tappedMoment({ day, last }: Pick<When, 'day' | 'last'>): MomentKind {
  const from = last ? KINDS.indexOf(last) + 1 : day;
  return KINDS[((from % 4) + 4) % 4];
}

const SECOND = 1000;
/** How long it waits before the next one. People stay in the nook for a little while only, so the first comes soon. */
export function waitFor({ day, minute, turn }: Pick<When, 'day' | 'minute' | 'turn'>, first: boolean): number {
  const k = luck(minute, day, turn + 7);
  return Math.round(first ? (4 + 3 * k) * SECOND : (25 + 20 * k) * SECOND);
}

/** The day and the minute by the clock on the wall. */
export function dayAndMinute(now: Date): { day: number; minute: number } {
  return { day: Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000), minute: now.getHours() * 60 + now.getMinutes() };
}

/* ------------------------------ a reason for joy ------------------------------ */

let glad = false;
const friends = new Set<() => void>();
/** Call it when somebody has prayed or finished today's puzzle: the pal shows its joy, now or when they come to the nook. */
export function tellJoy() {
  glad = true;
  friends.forEach(tell => tell());
}
/** The XP the nook knew of. More of it means a prayer, a chapter, a puzzle: whatever earns XP is a reason for joy. */
let knownXp: number | null = null;
/** What it knew when the app was last open. Without this the first number it hears is only where it starts from. */
export function rememberXp(xp: number) {
  knownXp ??= xp;
}
/** Tells the nook how much XP there is now. */
export function seenXp(xp: number) {
  const more = knownXp !== null && xp > knownXp;
  knownXp = xp;
  if (more) tellJoy();
}
/** Whether there is joy that has not been shown yet. Asking uses it up. */
function takeJoy(): boolean {
  const was = glad;
  glad = false;
  return was;
}

/* ------------------------------ keeping time ------------------------------ */

/** The clock and the timers it runs by: the real ones, or a test's. */
export type Clock = { now: () => Date; later: (run: () => void, ms: number) => unknown; cancel: (id: never) => void };
const REAL: Clock = { now: () => new Date(), later: (run, ms) => setTimeout(run, ms), cancel: id => clearTimeout(id) };

/** What it did last, so that it does not do it again when you come back in. */
let last: MomentKind | undefined;
let turn = 0;

export type Keeper = { start: () => void; stop: () => void; tap: (afterMs?: number) => void };
type Keeping = {
  /** How long each moment takes. */
  lengths: Record<MomentKind, number>;
  night: boolean;
  /** One breath: a moment begins between two of them, so that the body does not jump. */
  breathMs: number;
  /** Put this moment on, or (null) put it away and go back to breathing. */
  show: (kind: MomentKind | null) => void;
  clock?: Clock;
};

/** Room after a moment for a phone that runs late: by then every part lies as it lay before. */
const AFTER_MS = 90;
const JOY_MS = 900;

/**
 * Runs the moments of one pal while its nook is in front: one timer, and none at all once it is stopped. Between
 * moments there is only that timer, asleep for half a minute at a time.
 */
export function momentKeeper({ lengths, night, breathMs, show, clock = REAL }: Keeping): Keeper {
  let timer: unknown = null;
  let playing = false;
  let running = false;
  let restingSince = 0;
  let asked = false;
  const set = (run: () => void, ms: number) => {
    if (timer !== null) clock.cancel(timer as never);
    timer = clock.later(() => {
      timer = null;
      run();
    }, ms);
  };
  /** The next moment the breath is where a moment starts from. */
  const between = (ms: number) => {
    const since = clock.now().getTime() - restingSince + ms;
    return Math.max(0, Math.round(since / breathMs) * breathMs - (since - ms));
  };
  const play = (kind: MomentKind) => {
    playing = true;
    last = kind;
    turn += 1;
    show(kind);
    set(rest, lengths[kind] + AFTER_MS);
  };
  const rest = () => {
    playing = false;
    show(null);
    restingSince = clock.now().getTime();
    wait(false);
  };
  const wait = (first: boolean) => {
    const at = dayAndMinute(clock.now());
    if (asked) {
      asked = false;
      set(() => play(tappedMoment({ ...at, last })), 250);
    } else if (takeJoy()) set(() => play('joy'), JOY_MS);
    else set(() => play(nextMoment({ ...dayAndMinute(clock.now()), turn, night, last })), between(waitFor({ ...at, turn }, first)));
  };
  const onJoy = () => {
    if (running && !playing && takeJoy()) set(() => play('joy'), JOY_MS);
  };
  return {
    start() {
      if (running) return;
      running = true;
      playing = false;
      restingSince = clock.now().getTime();
      friends.add(onJoy);
      wait(true);
    },
    stop() {
      running = false;
      playing = false;
      friends.delete(onJoy);
      if (timer !== null) clock.cancel(timer as never);
      timer = null;
    },
    tap(afterMs = 0) {
      if (!running) return;
      if (playing) {
        asked = true;
        return;
      }
      const { day } = dayAndMinute(clock.now());
      set(() => play(takeJoy() ? 'joy' : tappedMoment({ day, last })), afterMs);
    },
  };
}
