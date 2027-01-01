// The host's table: the room (engine.ts) with a clock beside it. It brings out the clues, plays for the pals, and goes
// on when the time is up. There is one timer for all of that, always set for the next thing that is due.
// A practice room is this and nothing else. A live room is this with a connection to the other phones (live.ts).
// Plain TypeScript, no React: the tests run it with a clock of their own.

import { turns } from './bots';
import { ASLEEP_MS, CLOCK, timers, type Clock } from './clock';
import { clueEvery, seen, step, wanted, type Deal, type HostRoom, type RoomAct } from './engine';
import type { Room } from './types';

/** How long an answer stays up before the game goes on by itself, in seconds. The host's Next is quicker. */
export const LINGER = 15;
/** In Crossroads the votes, the coin and the sign come first, and then there is a paragraph to read. */
export const LINGER_ROAD = 24;
/** In Potluck somebody reads the winning sentence out, and people are still laughing. */
export const LINGER_POTLUCK = 20;
/** A tap in the very last moment still has to get here. */
const GRACE_MS = 700;
/** A room where nobody has done anything for so many minutes is closed. */
export const IDLE_MINUTES = 30;
/** A tap on Next this soon after the page changed was meant for the page before. */
const STRAY_MS = 450;
/** When all the people are done, the pals that are still thinking follow this soon, one after the other. */
const PAL_MS = 480;
/**
 * The screen stays on in a room, so a phone that was left on the sofa looks just like one in somebody's hand. Whoever
 * has let so many pages in a row go by is waited for only this part of the time, until they tap something again: long
 * enough to come back in, and the others do not sit there every round.
 */
const DOZES = 2;
const NAP = 0.35;

export type Table = {
  /** The room as it may be shown and sent out. */
  room: () => Room;
  /** How long the page that is up has been so, in milliseconds. */
  up: () => number;
  /** What `from` did (`step` in engine.ts). */
  act: (act: RoomAct, from: string) => void;
  /** Stops the clock while nobody is looking, and starts it again where it was. */
  pause: () => void;
  resume: () => void;
  close: () => void;
};

export function openTable({
  room: first,
  deal,
  clock = CLOCK,
  onChange,
  onIdle,
}: {
  room: HostRoom;
  deal: Deal;
  clock?: Clock;
  /** The room has changed. */
  onChange: (room: Room) => void;
  /** Nobody has touched anything for half an hour. */
  onIdle?: () => void;
}): Table {
  const timer = timers(clock);
  let h = first;
  let closed = false;
  let pausedAt: number | null = null;
  const pageOf = (x: HostRoom) => `${x.games}.${x.room.round}.${x.room.stage.at}`;
  /** Which page is up, and since when. */
  let page = pageOf(h);
  let since = clock.now();
  /** Once the people are done on this page: when the last thing happened on it (counted from when it came up). */
  let hurry: number | null = null;
  /** The page the host is holding on to. */
  let held = '';
  let touched = clock.now();

  /** Everybody who is here, except the pals and those who have put their phone down, has done what there is to do on this page. */
  const peopleDone = () => {
    const people = h.room.players.filter(p => !p.bot && p.here && h.playing.includes(p.id));
    const awake = people.filter(p => (h.missed[p.id] ?? 0) < DOZES);
    return !(awake.length ? awake : people).some(p => wanted(h.room, p.id));
  };

  /** The next thing that will happen by itself, and when (counted from when the page came up). */
  function due(): { at: number; act: RoomAct; from: string } | null {
    const { stage, host, game } = h.room;
    const all: { at: number; act: RoomAct; from: string }[] = [];
    if ((stage.at === 'shown' || stage.at === 'won') && held !== page) all.push({ at: (game === 'crossroads' ? LINGER_ROAD : game === 'potluck' ? LINGER_POTLUCK : LINGER) * 1000, act: { do: 'next' }, from: host });
    if (stage.at === 'ask' || stage.at === 'lay' || stage.at === 'vote') {
      const pals = turns(h);
      for (const t of pals) all.push({ at: hurry === null ? t.at : Math.min(t.at, hurry + PAL_MS), act: t.act, from: t.id });
      if (hurry !== null && !pals.length) all.push({ at: Math.max(hurry, stage.seconds * 1000 * NAP), act: { do: 'next', late: true }, from: host });
      if (stage.at === 'ask' && stage.ask.show === 'clues' && h.clues < (stage.ask.lines?.length ?? 0)) all.push({ at: h.clues * clueEvery(h) * 1000, act: { do: 'clue' }, from: host });
      all.push({ at: stage.seconds * 1000 + GRACE_MS, act: { do: 'next', late: true }, from: host });
    }
    return all.length ? all.reduce((a, b) => (b.at < a.at ? b : a)) : null;
  }

  function arm() {
    if (closed || pausedAt !== null) return timer.stop('next');
    const idle = touched + IDLE_MINUTES * 60_000;
    const next = due();
    const at = next ? since + next.at : Infinity;
    const wake = Math.min(at, idle);
    timer.set('next', wake - clock.now(), () => {
      const late = clock.now() - wake;
      // the phone was asleep: as far as anyone is concerned the page has not been up for that long
      if (late > ASLEEP_MS) since += late;
      if (next && at <= idle) apply(next.act, next.from);
      else onIdle?.();
    });
  }

  function apply(act: RoomAct, from: string) {
    const before = h;
    h = step(h, act, from, deal);
    if (h !== before) {
      if (pageOf(h) !== page) {
        page = pageOf(h);
        since = clock.now();
        timer.set('stray', STRAY_MS, () => {});
      }
      hurry = peopleDone() ? clock.now() - since : null;
      onChange(seen(h));
    }
    arm();
  }

  arm();
  return {
    room: () => seen(h),
    up: () => (pausedAt ?? clock.now()) - since,
    act: (act, from) => {
      if (closed) return;
      if (act.do !== 'here') touched = clock.now();
      if (act.do === 'hold' && from === h.room.host) held = page;
      if (act.do === 'next' && timer.has('stray')) return;
      apply(act, from);
    },
    pause: () => {
      if (closed || pausedAt !== null) return;
      pausedAt = clock.now();
      timer.stop('next');
    },
    resume: () => {
      if (closed || pausedAt === null) return;
      since += clock.now() - pausedAt;
      pausedAt = null;
      arm();
    },
    close: () => {
      closed = true;
      timer.end();
    },
  };
}
