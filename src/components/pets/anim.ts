import { useIsFocused } from 'expo-router';
import { createContext, useContext, useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import {
  makeMutable,
  useDerivedValue,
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
 * The one question every endless animation in the app asks before it moves: is this worth animating right now? Yes
 * only while the caller wants it, the OS reduce-motion setting is off, its screen is the one showing, the app itself
 * is on screen, and nothing full-screen is covering it. Tabs stay mounted, and so do screens under a pushed one, so
 * without this they would all keep animating (and using the battery) out of sight.
 *
 * Anything that repeats for ever (withRepeat, setInterval that only moves something) must wait for this, and cancel
 * when it turns false. tests/motion-gate.test.cjs checks that every file with an endless loop uses it.
 *
 * (Low Power Mode isn't part of it: nothing the app already has can read it, and adding a package needs a decision.)
 */
export function useMotionEnabled(animated: boolean): boolean {
  const reduce = useReducedMotion();
  const showing = useOnShow();
  return animated && !reduce && showing;
}

/** Just the "is anyone looking" half: for a timer, or a gentle fade that is allowed under Reduce Motion. */
export function useOnShow(): boolean {
  const focused = useIsFocused();
  const resting = useSyncExternalStore(subscribePause, isResting, isResting);
  return focused && !resting;
}

// A full-screen moment (the winter intro clip) covers the screen underneath, which would otherwise keep animating
// behind it and compete with the video. While one is up, every loop that uses useMotionEnabled rests.
let backgroundPaused = false;
// The app put away. Only a real 'background' counts: 'inactive' is a system sheet or Control Center half over the app,
// with the app still in view behind it.
let appAway = AppState.currentState === 'background';
let watchingApp = false;
const isResting = () => backgroundPaused || appAway;
const pauseListeners = new Set<() => void>();
function subscribePause(fn: () => void) {
  if (!watchingApp) {
    watchingApp = true;
    // Asked again: an iPhone can say 'background' while the app opens, and be active before anyone listens here.
    appAway = AppState.currentState === 'background';
    AppState.addEventListener('change', state => {
      const away = state === 'background';
      if (away === appAway) return;
      appAway = away;
      pauseListeners.forEach(l => l());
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

/* ------------------------------ the one clock every loop reads ------------------------------ */

/** Loops inside it move 60 times a second instead of 30, for the page where a pet is the main event. */
export const SmoothMotion = createContext(false);

// Every change to an SVG redraws its whole drawing. When each loop kept its own time, a drawing with several loops
// was redrawn nearly every frame of the screen (up to 120 a second on newer iPhones), because each loop changed at
// its own moment. That was most of the heat. Now every loop reads one clock, and the clock only moves on a tick, so
// everything in a drawing changes on the same frame and the drawing is redrawn once per tick.
//
// The gaps sit a little under 1000/30 and 1000/60 so a frame that lands a hair early still counts as a tick.
const TICK_MS = 30;
const SMOOTH_TICK_MS = 14;
const clock = makeMutable(0);
const smoothClock = makeMutable(0);
// A loop's start is taken from performance.now(); a frame brings its own, evenly spaced, timestamp. While the phone
// is awake the two differ by a fixed amount, measured on the first frame. They are not the same clock, though: on an
// iPhone the frames' clock stops while the phone sleeps and performance.now() keeps counting. Left alone, every loop
// started after a night's sleep would wait that whole night before it moved. So the amount is measured again
// whenever it has shifted by more than a late frame could explain.
const offset = makeMutable(0);
const RESYNC_MS = 1000;

function onFrame(frame: FrameInfo) {
  'worklet';
  const apart = performance.now() - frame.timestamp;
  if (offset.get() === 0 || Math.abs(apart - offset.get()) > RESYNC_MS) offset.set(apart);
  const now = frame.timestamp + offset.get();
  if (now - smoothClock.get() >= SMOOTH_TICK_MS) smoothClock.set(now);
  if (now - clock.get() >= TICK_MS) clock.set(now);
}

function markStart(start: SharedValue<number>) {
  'worklet';
  start.set(performance.now());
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

/**
 * A looping 0..1 progress value (like one CSS animation with `infinite`).
 * When disabled it parks at `rest`, the progress whose pose looks right when still.
 * It moves 30 times a second, or 60 inside <SmoothMotion> (or with `smooth`, for things that travel across the screen).
 */
export function useLoop(durationMs: number, delayMs: number, enabled: boolean, rest = 0, smooth?: boolean): SharedValue<number> {
  const around = useContext(SmoothMotion);
  const time = smooth ?? around ? smoothClock : clock;
  // When this loop began, on the clock's own time. -1 until that is known.
  const start = useSharedValue(-1);
  useEffect(() => {
    if (!enabled) return;
    scheduleOnUI(markStart, start);
    countLoop(1);
    return () => {
      countLoop(-1);
      start.set(-1);
    };
  }, [start, enabled]);
  return useDerivedValue(() => {
    if (!enabled) return rest;
    const from = start.get();
    if (from < 0) return 0;
    const at = time.get() - from - delayMs;
    return at <= 0 ? 0 : (at % durationMs) / durationMs;
  });
}

function bankTime(start: SharedValue<number>, banked: SharedValue<number>) {
  'worklet';
  const from = start.get();
  if (from >= 0) banked.set(banked.get() + Math.max(0, performance.now() - from));
  start.set(-1);
}

/**
 * Milliseconds this layer has been moving, for a whole layer of drifting things (dust, leaves, a line of scrolling
 * text) that each work out their own place from it: one clock for the lot, instead of one animation per piece. It
 * stops when `enabled` is false and carries on from the same moment afterwards, so nothing jumps.
 * It moves 60 times a second at most. A run of withTiming moves once per screen frame, 120 times a second on newer
 * iPhones, which nobody can see in something drifting this slowly but which keeps the whole screen being redrawn.
 */
export function useMotionTime(enabled: boolean): SharedValue<number> {
  const start = useSharedValue(-1);
  const banked = useSharedValue(0);
  useEffect(() => {
    if (!enabled) return;
    scheduleOnUI(markStart, start);
    countLoop(1);
    return () => {
      countLoop(-1);
      scheduleOnUI(bankTime, start, banked);
    };
  }, [start, banked, enabled]);
  return useDerivedValue(() => {
    const from = start.get();
    return banked.get() + (from < 0 ? 0 : Math.max(0, smoothClock.get() - from));
  });
}
