// The small moments a pal has in the Prayer Nook: one file for each pal beside this one, four moments in each.
//
// A moment is played by the pal's own lying-down drawing (LyingPets.tsx and its neighbours). That drawing names its
// parts ("head", "tail", "earL", "body"), and a moment says how some of them move, what the eyes do, and what else is
// drawn while it lasts. Between moments none of this is mounted (see NookPal.tsx).
//
// How to write one: lamb.tsx is the example. Time is in milliseconds from the start of the moment. Every track starts
// and ends in the resting pose (0 for places and turns, 1 for sizes), so that going in and out of a moment cannot be
// seen. Only places, turns, sizes and fades: nothing that makes the phone draw a picture again.

import type { ReactNode } from 'react';

import type { BelovedForm } from '@/lib/belovedForm';

import type { Preset } from '../Fx';
import type { PipStage } from '../PipLamb';

/** What a pal does by itself, how it falls asleep or wakes, how it plays, and how glad it is that you prayed. */
export type MomentKind = 'habit' | 'sleep' | 'play' | 'joy';
export const KINDS: readonly MomentKind[] = ['habit', 'sleep', 'play', 'joy'];

/**
 * How a part gets from one stop to the next: eased at both ends (the usual), gathering speed (a fall), slowing down
 * (a jump, a throw), going a little too far and coming back, at one speed, or all at once when the next stop comes.
 */
export type Ease = 'soft' | 'in' | 'out' | 'back' | 'line' | 'hold';

/** How one part moves. Every list is as long as `at`. What is left out stays as it is. */
export type Track = {
  at: readonly number[];
  /** Fade, places (in the units of the 170x100 drawing), turn in degrees (clockwise), and size. */
  o?: readonly number[];
  tx?: readonly number[];
  ty?: readonly number[];
  rot?: readonly number[];
  s?: readonly number[];
  sx?: readonly number[];
  sy?: readonly number[];
  /** One for the whole track, or one for each step (so one fewer than `at`). */
  ease?: Ease | readonly Ease[];
  /** The point it turns and grows about, when that is not the part's own. */
  from?: readonly [number, number];
};

/**
 * What the eyes do. 'rest' is how they were: open by day, closed at night. 'glad' are two little arches, 'tight' is
 * screwed up, 'half' is heavy with sleep, and 'nose' looks at something on the nose.
 */
export type Look = 'rest' | 'open' | 'shut' | 'glad' | 'wide' | 'up' | 'down' | 'left' | 'right' | 'half' | 'tight' | 'wink' | 'nose';
export type Looks = readonly (readonly [at: number, look: Look])[];

/** Everything that happens in one moment. */
export type Scene = {
  /** By the names the pal's drawing gives its parts. "all" is the whole pal and "shadow" what it throws on the rug. */
  parts?: Record<string, Track>;
  looks?: Looks;
  /** Drawn only while the moment lasts, in the drawing's own units: under the pal, over it, and on its head (going along with every nod). */
  behind?: ReactNode;
  front?: ReactNode;
  onHead?: ReactNode;
};

/**
 * Who is playing: how far it has grown, and whether it is night (the eyes start and end closed, and a pillow is out).
 * `form` is the look picked for The Beloved's last stage; the others have no use for it.
 */
export type Cast = { stage: PipStage; night: boolean; form?: BelovedForm };

export type Moment = {
  /** One plain line about it, for the animation sheet. */
  says: string;
  /** How long it takes: 1000 to 3200. */
  ms: number;
  /** The three instants that tell it best, for the sheet. */
  frames: readonly [number, number, number];
  scene: (cast: Cast) => Scene;
};
export type PalMoments = Record<MomentKind, Moment>;

/* ------------------------------ from a track to something that can be played ------------------------------ */

/**
 * A moment is played by the same machinery as every loop in the app (Fx.tsx, LayeredSvg.tsx), as a loop so long that
 * it never comes round: what a part did last is how it stays until the moment is put away.
 */
export const LOOP_MS = 12000;

const CURVES: Record<Ease, (t: number) => number> = {
  soft: t => (1 - Math.cos(Math.PI * t)) / 2,
  in: t => t * t,
  out: t => 1 - (1 - t) * (1 - t),
  back: t => 1 + 2.9 * (t - 1) ** 3 + 1.9 * (t - 1) ** 2,
  line: t => t,
  hold: t => (t < 1 ? 0 : 1),
};
/** In how many straight pieces a curve is drawn: enough that nobody sees the corners. */
const PIECES: Record<Ease, number> = { soft: 8, in: 5, out: 5, back: 10, line: 1, hold: 1 };
const PROPS = ['o', 'tx', 'ty', 'rot', 's', 'sx', 'sy'] as const;

const baked = new WeakMap<Track, Preset>();
/** The track as straight pieces between many stops, worked out once. */
export function bake(track: Track): Preset {
  const known = baked.get(track);
  if (known) return known;
  const { at, ease = 'soft' } = track;
  const used = PROPS.filter(p => track[p]);
  const stops: number[] = [];
  const poses: Record<string, number>[] = [];
  const put = (ms: number, read: (list: readonly number[]) => number) => {
    stops.push(ms / LOOP_MS);
    poses.push(Object.fromEntries(used.map(p => [p, Math.round(read(track[p]!) * 1000) / 1000])));
  };
  put(at[0], list => list[0]);
  for (let i = 1; i < at.length; i++) {
    const how = typeof ease === 'string' ? ease : ease[i - 1];
    const same = used.every(p => track[p]![i] === track[p]![i - 1]);
    // (a jump takes its last millisecond: the player rests on the stop itself, which must be after the jump)
    if (how === 'hold' && !same) put(Math.max(at[i - 1], at[i] - 1), list => list[i - 1]);
    const pieces = same ? 1 : PIECES[how];
    for (let n = 1; n <= pieces; n++) {
      const t = n / pieces;
      const k = CURVES[how](t);
      put(at[i - 1] + (at[i] - at[i - 1]) * t, list => (n === pieces ? list[i] : list[i - 1] + (list[i] - list[i - 1]) * k));
    }
  }
  put(LOOP_MS, list => list[list.length - 1]);
  const preset: Preset = { dur: LOOP_MS, stops, poses, rest: 0, linear: true };
  baked.set(track, preset);
  return preset;
}

/** What a pal's drawing is given to play instead of its usual loops (see Part in lyingParts.tsx). */
export type Act = {
  /** A part's moves; 'own' for the loop it always has; null when it holds still. */
  part: (name: string) => Track | 'own' | null;
  /** What the eyes do; null while nothing is played. */
  looks: Looks | null;
  onHead?: ReactNode;
  /**
   * How long the pal has been lying there when this begins, in ms. Its parts are mounted once and stay: a moment only
   * gives them something else to do. Their clocks have been running all that time, so they are told to wait for it.
   */
  since: number;
};

/** Between moments a pal only breathes and blinks. */
export const restFrom = (since: number): Act => ({ part: name => (name === 'body' || name === 'eyes' ? 'own' : null), looks: null, since });

export const actOf = (scene: Scene, since = 0): Act => ({
  part: name => scene.parts?.[name] ?? null,
  looks: scene.looks ?? [[0, 'rest']],
  onHead: scene.onHead,
  since,
});

const holds = new Map<string, Preset>();
/**
 * What a part plays that has nothing to do. It is a layer of its own all the same, so that a moment can move it without
 * painting anything again; and a loop that never changes costs nothing. (Each has its own length, or LayeredSvg would
 * put the parts that hold still together in one picture.)
 */
export function holdStill(name: string): Preset {
  let preset = holds.get(name);
  if (!preset) {
    preset = { dur: LOOP_MS + 1 + holds.size, stops: [0, 1], poses: [{ tx: 0 }, { tx: 0 }], rest: 0, linear: true };
    holds.set(name, preset);
  }
  return preset;
}
