import { useIsFocused } from 'expo-router';
import { createContext, createElement, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import {
  makeMutable,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type FrameInfo,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

/**
 * Piecewise-linear keyframes with an ease-in-out curve between stops, the way the
 * CSS keyframes in design/*.dc.html behave. `p` is loop progress in 0..1.
 */
export function keyframe(p: number, stops: readonly number[], vals: readonly number[]): number {
  'worklet';
  if (p <= stops[0]) return vals[0];
  for (let i = 0; i < stops.length - 1; i++) {
    if (p <= stops[i + 1]) {
      const t = (p - stops[i]) / (stops[i + 1] - stops[i]);
      const e = (1 - Math.cos(Math.PI * t)) / 2;
      return vals[i] + (vals[i + 1] - vals[i]) * e;
    }
  }
  return vals[vals.length - 1];
}

/** The same without the easing: straight lines between stops. */
export function linearKeyframe(p: number, stops: readonly number[], vals: readonly number[]): number {
  'worklet';
  if (p <= stops[0]) return vals[0];
  for (let i = 0; i < stops.length - 1; i++) {
    if (p <= stops[i + 1]) {
      const t = (p - stops[i]) / (stops[i + 1] - stops[i]);
      return vals[i] + (vals[i + 1] - vals[i]) * t;
    }
  }
  return vals[vals.length - 1];
}

/**
 * There and back once a round (0 to 1 to 0), slow at both ends. It is exactly what a withTiming of D ms with
 * Easing.inOut(Easing.sin) draws when withRepeat plays it there and back for ever. That one moves on every frame of the
 * screen, 120 times a second on newer iPhones. For the same at a pace of your choice: sway(useLoop(2 * D, ...).get()).
 */
export function sway(p: number): number {
  'worklet';
  return (1 - Math.cos(p * 2 * Math.PI)) / 2;
}

/* ------------------------------ is anyone looking ------------------------------ */

/**
 * The one question every endless animation in the app asks before it moves: is this worth animating right now? Yes
 * only while the caller wants it, the OS reduce-motion setting is off, its screen is the one showing, the app itself
 * is on screen, and nothing is covering it. Tabs stay mounted, and so do screens under a pushed one, so without this
 * they would all keep animating (and using the battery) out of sight.
 *
 * Anything that repeats for ever (withRepeat, setInterval that only moves something) must wait for this, and cancel
 * when it turns false. tests/motion-gate.test.cjs checks that every file with an endless loop uses it.
 *
 * (Low Power Mode isn't part of it: nothing the app already has can read it, and adding a package needs a decision.
 * The clock further down notices what it does to the screen, and slows down with it.)
 */
export function useMotionEnabled(animated: boolean): boolean {
  const reduce = useReducedMotion();
  const showing = useOnShow();
  return animated && !reduce && showing;
}

/** Just the "is anyone looking" half: for a timer, or a gentle fade that is allowed under Reduce Motion. */
export function useOnShow(): boolean {
  const focused = useIsFocused();
  const hidden = useHidden();
  return focused && !hidden;
}

/** Out of sight although its screen is the one showing: something is in front of it, or the whole app is put away. */
function useHidden(): boolean {
  const level = useContext(Level);
  const folded = useContext(AtRest);
  const behind = () => backgroundPaused || appAway || level < coveredBelow;
  const covered = useSyncExternalStore(subscribePause, behind, behind);
  return folded || covered;
}

// How far forward something is: 0 on the page itself, 1 on a sheet over the page, 2 on a question over the sheet.
const Level = createContext(0);
const covers = new Map<object, number>();
/** Everything further back than this has something in front of it. */
let coveredBelow = 0;
function cover(level: number) {
  const mine = {};
  const recount = () => {
    const now = Math.max(0, ...covers.values());
    if (now === coveredBelow) return;
    coveredBelow = now;
    pauseListeners.forEach(fn => fn());
  };
  covers.set(mine, level);
  recount();
  return () => {
    covers.delete(mine);
    recount();
  };
}

/**
 * Put this around a sheet, a full-screen Modal or a page drawn over the page: while `on`, everything behind it stops
 * where it is, and what is inside keeps moving. (A Modal doesn't take the focus from the screen it belongs to, so that
 * screen can't know.) Afterwards it all carries on from there, so nothing jumps behind a see-through sheet. `on` may turn
 * false before the children are gone, so that the page is moving again by the time a closing fade lets it be seen.
 * Only inside a screen; at the root of the app there is pauseBackgroundMotion.
 */
export function InFront({ on, children }: { on: boolean; children?: ReactNode }) {
  const level = useContext(Level) + 1;
  // A screen that is itself out of sight covers nothing.
  const showing = useIsFocused();
  useEffect(() => (on && showing ? cover(level) : undefined), [on, showing, level]);
  return createElement(Level.Provider, { value: level }, children);
}

// Inside a part that nobody can see although its screen is showing.
const AtRest = createContext(false);

/** Everything inside stops while `on`: a part that is scrolled away, folded up, or on a page of a pager not in front. */
export function Resting({ on, children }: { on: boolean; children?: ReactNode }) {
  const around = useContext(AtRest);
  return createElement(AtRest.Provider, { value: on || around }, children);
}

// A full-screen moment (the winter intro clip) covers the screen underneath, which would otherwise keep animating
// behind it and compete with the video. While one is up, every loop that uses useMotionEnabled rests.
let backgroundPaused = false;
// The app put away. 'inactive' alone doesn't count: that is a system sheet or Control Center half over the app, with the
// app still in view behind it. But after a moment it does: by then it is a call ringing, or someone reading their
// notifications, and nobody is looking at what is behind.
let appAway = AppState.currentState === 'background';
const INACTIVE_MS = 2000;
let watchingApp = false;
const pauseListeners = new Set<() => void>();
function setAppAway(away: boolean) {
  if (away === appAway) return;
  appAway = away;
  pauseListeners.forEach(l => l());
}
function subscribePause(fn: () => void) {
  if (!watchingApp) {
    watchingApp = true;
    // Asked again: an iPhone can say 'background' while the app opens, and be active before anyone listens here.
    appAway = AppState.currentState === 'background';
    let soon: ReturnType<typeof setTimeout> | undefined;
    AppState.addEventListener('change', state => {
      clearTimeout(soon);
      setAppAway(state === 'background');
      if (state === 'inactive') soon = setTimeout(() => setAppAway(true), INACTIVE_MS);
    });
  }
  pauseListeners.add(fn);
  return () => {
    pauseListeners.delete(fn);
  };
}

/** Pauses (or resumes) background motion app-wide. */
export function pauseBackgroundMotion(paused: boolean) {
  if (backgroundPaused === paused) return;
  backgroundPaused = paused;
  pauseListeners.forEach(fn => fn());
}

/* ------------------------------ the one clock that moves every loop ------------------------------ */

/** Loops inside it move 60 times a second instead of 30, for the page where a pet is the main event. */
export const SmoothMotion = createContext(false);

/** How many times a second something moves. `true` is 60 and `false` is 30. */
export type Pace = boolean | 60 | 30 | 15;
type Rate = 60 | 30 | 15;
const rateOf = (pace: Pace): Rate => (pace === true ? 60 : pace === false ? 30 : pace);

// Every change to an SVG redraws its whole drawing, and every change to a view has the phone put the screen together
// again. When each loop kept its own time, a drawing with several loops was redrawn nearly every frame of the screen
// (up to 120 a second on newer iPhones), because each loop changed at its own moment. That was most of the heat.
//
// Now one clock moves them all. It keeps a list of what is moving and goes down it once per tick, so everything that
// changes changes on the same frame; a loop that is switched off isn't on the list and costs nothing; and a loop that
// is in a still stretch keeps its value, which wakes nobody.
//
// The three ticks fall together: each of the 30 is also one of the 60, and each of the 15 one of the 30. So a page with
// quick and slow things on it is put together 60 times a second and not 90, and one with only slow things 15 times.
//
// The gaps sit a little under 1000/30 and 1000/60 so a frame that lands a hair early still counts as a tick.
const TICK_MS = 30;
const SMOOTH_TICK_MS = 14;
/** The next frame is this close only on a 120 screen. */
const FAST_FRAME_MS = 9;
const RESYNC_MS = 1000;

/** One thing that is moving. */
type Mover = {
  out: SharedValue<number>;
  /** How long a round takes. 0: no rounds, `out` is simply the milliseconds it has been moving. */
  round: number;
  wait: number;
  rate: Rate;
  /** The stretches of a round in which nothing changes: from, to, from, to... */
  still: readonly number[] | null;
  /** When it began, on the clock's own time. */
  from: number;
};
type Clock = {
  movers: Map<number, Mover>;
  /** How long a thing that was taken off the list had been moving, so that it can carry on from there. */
  left: WeakMap<object, number>;
  /** The last frame, and the last frame that was a tick of each kind, on the frames' own time. */
  frame: number;
  at60: number;
  at30: number;
  even: boolean;
  // A loop's start is taken from performance.now(); a frame brings its own, evenly spaced, timestamp. While the phone
  // is awake the two differ by a fixed amount, measured on the first frame. They are not the same clock, though: on an
  // iPhone the frames' clock stops while the phone sleeps and performance.now() keeps counting. Left alone, every loop
  // started after a night's sleep would wait that whole night before it moved. So the amount is measured again
  // whenever it has shifted by more than a late frame could explain.
  offset: number;
  /** How far apart frames usually are lately, the closest they usually were, and how many it took to know. */
  usual: number;
  best: number;
  seen: number;
  tiredUntil: number;
};
// Only the UI thread ever looks inside, and it makes it itself, so it is an ordinary list there and can be changed in place.
const clock = makeMutable<Clock | null>(null);
function theClock(): Clock {
  'worklet';
  let c = clock.get();
  if (!c) {
    c = { movers: new Map(), left: new WeakMap(), frame: 0, at60: 0, at30: 0, even: false, offset: 0, usual: 0, best: Infinity, seen: 0, tiredUntil: 0 };
    clock.set(c);
  }
  return c;
}

// Low Power Mode, and a phone that is getting hot, both hold the screen of a 120 iPhone down to 60. Nothing here can
// read either of them, but the clock sees the frames: when they have been coming much further apart than this phone has
// shown it can, for a second or so, the quick things move at 30 too. (A phone that was in Low Power Mode before the app
// opened looks like any other 60 phone. Android screens slow down by themselves when nobody touches them, which means
// nothing of the kind, so there it isn't asked.)
const CAN_TIRE = Platform.OS === 'ios';
const TIRED_MS = 10000;
function isTired(c: Clock, gap: number): boolean {
  'worklet';
  if (!CAN_TIRE || gap <= 0 || gap > 250) return c.tiredUntil > 0;
  c.usual = c.seen === 0 ? gap : c.usual + (gap - c.usual) * 0.03;
  c.seen += 1;
  if (c.seen > 90 && c.usual < c.best) c.best = c.usual;
  if (c.usual > c.best * 1.6) c.tiredUntil = c.frame + TIRED_MS;
  else if (c.frame > c.tiredUntil && c.usual < c.best * 1.25) c.tiredUntil = 0;
  return c.tiredUntil > 0;
}

/** The same value all through a still stretch, so that nothing that follows it is woken. */
function held(p: number, still: readonly number[]): number {
  'worklet';
  for (let i = 0; i < still.length; i += 2) if (p > still[i] && p < still[i + 1]) return still[i];
  return p;
}

function onFrame(frame: FrameInfo) {
  'worklet';
  const c = theClock();
  const gap = frame.timestamp - c.frame;
  c.frame = frame.timestamp;
  const tired = isTired(c, gap);
  let tick = gap < 0 || frame.timestamp - c.at30 >= TICK_MS;
  const quick = tired ? tick : gap < 0 || frame.timestamp - c.at60 >= SMOOTH_TICK_MS;
  // One dropped frame can leave the two a frame apart for good on a 120 screen. The slower one waits for the other.
  if (tick && !quick && gap < FAST_FRAME_MS) tick = false;
  if (!tick && !quick) return;
  if (quick) c.at60 = frame.timestamp;
  if (tick) {
    c.at30 = frame.timestamp;
    c.even = !c.even;
  }
  const slow = tick && c.even;

  const apart = performance.now() - frame.timestamp;
  if (c.offset === 0 || Math.abs(apart - c.offset) > RESYNC_MS) c.offset = apart;
  const now = frame.timestamp + c.offset;
  c.movers.forEach(m => {
    if (m.rate === 60 ? !quick : m.rate === 30 ? !tick : !slow) return;
    const at = now - m.from - m.wait;
    if (at <= 0) m.out.set(0);
    else if (m.round === 0) m.out.set(at);
    else {
      const p = (at % m.round) / m.round;
      m.out.set(m.still ? held(p, m.still) : p);
    }
  });
}

function begin(id: number, out: SharedValue<number>, round: number, wait: number, rate: Rate, still: readonly number[] | null, carryOn: boolean) {
  'worklet';
  const c = theClock();
  // (Not read off `out`: in a still stretch that says only where the stretch began, and a mote that was waiting its turn
  // would wait all over again every time you come back.)
  const done = !carryOn ? 0 : c.left.get(out) ?? (round === 0 ? out.get() : wait + out.get() * round);
  c.movers.set(id, { out, round, wait, rate, still, from: performance.now() - done });
}
function change(id: number, round: number, wait: number, rate: Rate, still: readonly number[] | null) {
  'worklet';
  const m = theClock().movers.get(id);
  if (!m) return;
  m.round = round;
  m.wait = wait;
  m.rate = rate;
  m.still = still;
}
function end(id: number) {
  'worklet';
  const c = theClock();
  const m = c.movers.get(id);
  if (!m) return;
  c.movers.delete(id);
  c.left.set(m.out, performance.now() - m.from);
}

let loopsRunning = 0;
let clockMounted = false;
const runListeners = new Set<() => void>();
function subscribeRunning(fn: () => void) {
  runListeners.add(fn);
  return () => {
    runListeners.delete(fn);
  };
}
function countLoop(by: 1 | -1) {
  const was = loopsRunning > 0;
  loopsRunning += by;
  if (was !== loopsRunning > 0) runListeners.forEach(fn => fn());
  if (__DEV__ && by === 1 && !clockMounted) console.warn('A pet loop started but <MotionClock /> is not mounted, so it will not move.');
}

/**
 * Mounted once at the root. Runs the clock only while something on screen is looping, so a screen with nothing
 * moving does no work per frame at all.
 */
export function MotionClock() {
  const wanted = useSyncExternalStore(subscribeRunning, () => loopsRunning > 0);
  const frame = useFrameCallback(onFrame, false);
  useEffect(() => {
    clockMounted = true;
    return () => {
      clockMounted = false;
    };
  }, []);
  useEffect(() => {
    frame.setActive(wanted);
  }, [frame, wanted]);
  return null;
}

/** What the clock was last told about a loop, so that it is only told what is new. */
type Told = { id: number; on: boolean; round: number; wait: number; rate: Rate; still: readonly number[] | null; rest: number | null; /** It has a place to carry on from. */ begun: boolean };
const toldAbout = new WeakMap<object, Told>();
let lastId = 0;

/**
 * Puts `out` on the clock's list while `enabled`. Taken off it because it is switched off, it goes to `rest`. Taken off
 * because something is in front of it or the app is put away, it stays where it is and carries on from there. So does
 * one without a `rest`.
 */
function useMover(out: SharedValue<number>, enabled: boolean, round: number, wait: number, rate: Rate, still: readonly number[] | null, rest: number | null) {
  const hidden = useHidden();
  useEffect(() => {
    const told = toldAbout.get(out);
    toldAbout.set(out, { id: told?.id ?? ++lastId, on: !!told?.on, begun: !!told?.begun, round, wait, rate, still, rest });
    if (told?.on) scheduleOnUI(change, told.id, round, wait, rate, still);
    else if (told && !told.begun && rest !== null && rest !== told.rest) out.set(rest);
  }, [out, round, wait, rate, still, rest]);
  useEffect(() => {
    const told = toldAbout.get(out)!;
    if (!enabled) {
      if (told.begun && told.rest !== null && !hidden) {
        told.begun = false;
        out.set(told.rest);
      }
      return;
    }
    scheduleOnUI(begin, told.id, out, told.round, told.wait, told.rate, told.still, told.begun);
    told.on = true;
    told.begun = true;
    countLoop(1);
    return () => {
      toldAbout.get(out)!.on = false;
      scheduleOnUI(end, told.id);
      countLoop(-1);
    };
  }, [out, enabled, hidden]);
}

/**
 * A looping 0..1 progress value (like one CSS animation with `infinite`).
 * When disabled it parks at `rest`, the progress whose pose looks right when still, and costs nothing. (When it only
 * stops because something is in front of it, it waits where it is.)
 * It moves 30 times a second, or 60 inside <SmoothMotion> (or with `smooth`, for things that travel across the screen).
 * `smooth` can also be the number itself: 60, 30, or 15 for what is slow enough for that (a breath, a glow).
 * `still` lists the stretches of the round in which nothing changes, as from, to, from, to (see stillStretches). Keep the
 * list outside the component.
 */
export function useLoop(
  durationMs: number,
  delayMs: number,
  enabled: boolean,
  rest = 0,
  smooth?: Pace,
  still: readonly number[] | null = null,
): SharedValue<number> {
  const around = useContext(SmoothMotion);
  const out = useSharedValue(enabled ? 0 : rest);
  useMover(out, enabled, durationMs, delayMs, rateOf(smooth ?? around), still, rest);
  return out;
}

/**
 * Milliseconds this layer has been moving, for a whole layer of drifting things (dust, leaves, a line of scrolling
 * text) that each work out their own place from it: one clock for the lot, instead of one animation per piece. It
 * stops when `enabled` is false and carries on from the same moment afterwards, so nothing jumps.
 * It moves 60 times a second at most, or as often as `pace` says. A run of withTiming moves once per screen frame, 120
 * times a second on newer iPhones, which nobody can see in something drifting this slowly but which keeps the whole
 * screen being redrawn.
 */
export function useMotionTime(enabled: boolean, pace: Pace = 60): SharedValue<number> {
  const out = useSharedValue(0);
  useMover(out, enabled, 0, 0, rateOf(pace), null, null);
  return out;
}

/* ------------------------------ how often a loop has to move ------------------------------ */

/**
 * The slowest pace at which nobody can see it step, for something that at its fastest moves this many points a second
 * and fades by this much a second (1 is from nothing to solid). A step under about half a point, or a fade of less than
 * 8%, doesn't show. (LayeredSvg works by the same two numbers: see pace in svgSplit.ts.)
 */
export function paceFor(pointsPerSecond: number, fadePerSecond = 0): 60 | 30 | 15 {
  const times = Math.max(pointsPerSecond / 0.55, fadePerSecond / 0.08);
  return times <= 15 ? 15 : times <= 30 ? 30 : 60;
}

/** Keyframes as the scenes write them (everything at each stop), or as the pets' acting does (a list for each property). */
type Poses = { stops: readonly number[]; poses: readonly { readonly [property: string]: number | undefined }[] };
const PROPERTIES = ['o', 'tx', 'ty', 'rot', 's', 'sx', 'sy'] as const;
type Lists = { stops: readonly number[] } & { readonly [P in (typeof PROPERTIES)[number]]?: readonly number[] };

/**
 * The stretches of a loop in which nothing can be seen to change, for useLoop's `still`: every property is the same at
 * both ends, or it is invisible at both. An ear that flicks once in three seconds is still for most of them.
 */
export function stillStretches(keys: Poses | Lists): readonly number[] | null {
  const { stops } = keys;
  const poses: Poses['poses'] = 'poses' in keys ? keys.poses : stops.map((_, i) => Object.fromEntries(PROPERTIES.map(p => [p, keys[p]?.[i]])));
  const out: number[] = [];
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [poses[i], poses[i + 1]];
    const unseen = a.o === 0 && b.o === 0;
    if (!unseen && [...Object.keys(a), ...Object.keys(b)].some(k => a[k] !== b[k])) continue;
    if (out.length && out[out.length - 1] === stops[i]) out[out.length - 1] = stops[i + 1];
    else out.push(stops[i], stops[i + 1]);
  }
  return out.length ? out : null;
}
