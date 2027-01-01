// How each pal gets about in its room: on what legs, how fast, how high it stands up, and what its body does on the way.
//
// A pal has one body here, the lying-down drawing it also has its small moments in (LyingPets.tsx, moments/). To walk it
// gets up: the drawing rises and its own legs come out from under it (PalPuppet.tsx). So nothing is swapped, and every pal
// walks as itself: a lamb trots, a lion prowls, a rat scurries, a snake slides, a dove hops.
//
// Plain numbers and sums, no React. The functions marked 'worklet' run on the animation thread while it walks. Sizes of a
// body are in the units of that drawing (170 by 100, feet on y 97, its head to the left); ways are in room units.

import type { PipStage } from '../PipLamb';
import type { PetId } from '../registry';
import { PAL } from './space';

/** One unit of the drawing in room units. It is as big as in the old nook, where the drawing filled the pal's box. */
export const ART = (PAL * 1.1) / 182;

export type Gait = 'trot' | 'plod' | 'prowl' | 'scurry' | 'hop' | 'bound' | 'strut' | 'slide' | 'drift' | 'waddle';

export type Legs = {
  /** What it stands on: hooves, soft paws, a bird's toes, or two little stumps. */
  kind: 'hoof' | 'paw' | 'toes' | 'stump';
  /** How thick a leg is. */
  w: number;
  fur: string;
  /** The hoof, or the paw. */
  end: string;
  /** Where they are under the body, from its nose to its tail: the near one and the far one. */
  front: readonly [near: number, far: number];
  hind?: readonly [near: number, far: number];
};

export type Way = {
  gait: Gait;
  /** How far the body rises when it gets up. */
  lift: number;
  /** It lies on something in the drawing, this high above the floor: the kid on its pebble. */
  high?: number;
  /** One round of its step: how long it takes, in ms, and how far that brings it, in units of the drawing. */
  ms: number;
  stride: number;
  legs?: Legs;
  /** How much of the gait's own bounce and roll it has (1). A heavy pal has less. */
  bounce?: number;
  roll?: number;
  /** Its front is this much higher than its back while it stands, in degrees, so that its chest is not on the floor. */
  chest?: number;
  /** It looks the same from both sides and never turns round. */
  round?: true;
};

const legs = (kind: Legs['kind'], w: number, fur: string, end: string, front: Legs['front'], hind?: Legs['hind']): Legs => ({ kind, w, fur, end, front, hind });
/** Where most of them have their legs: the head is over the first third of the drawing. */
const FRONT = [54, 68] as const;
const HIND = [122, 136] as const;

type Ways = Way | ((stage: PipStage) => Way);
const WAYS: Record<PetId, Ways> = {
  // ---- on four legs ----
  lamb: stage => ({ gait: 'trot', lift: 13, ms: 400, stride: 27, legs: legs('hoof', 10, stage === 3 ? '#F3EAD9' : '#EBE2D0', '#4A3F3A', [80, 91], [122, 135]) }),
  goat: stage => ({ gait: 'trot', lift: stage === 1 ? 2 : stage === 3 ? 10 : 15, high: stage === 1 ? 12 : stage === 3 ? 5 : 0, ms: 410, stride: 30, legs: legs('hoof', 9, '#E6DCC4', '#6B5E52', FRONT, [122, 135]), chest: 6 }),
  donkey: { gait: 'trot', lift: 17, ms: 560, stride: 34, legs: legs('hoof', 9.6, '#A89A8C', '#5C5048', FRONT, [126, 140]), bounce: 0.7, chest: 6 },
  horse: { gait: 'trot', lift: 21, ms: 460, stride: 42, legs: legs('hoof', 9.6, '#B0703A', '#3A2A22', FRONT, [126, 140]), chest: 7 },
  dog: { gait: 'trot', lift: 14, ms: 360, stride: 29, legs: legs('paw', 10, '#D9A86A', '#F3E2C8', FRONT, HIND), chest: 6 },
  ox: { gait: 'plod', lift: 13, ms: 820, stride: 27, legs: legs('hoof', 13, '#7E5036', '#3A2A22', [54, 71], [124, 140]), chest: 6 },
  pig: { gait: 'plod', lift: 9, ms: 520, stride: 23, legs: legs('hoof', 11.6, '#EBA9AC', '#C97F84', [53, 68], [124, 138]), roll: 1.3, chest: 8 },
  frostLord: { gait: 'plod', lift: 11, ms: 820, stride: 27, legs: legs('paw', 14, '#E6E2DA', '#F7F5F0', [50, 68], [122, 140]), chest: 3 },
  lion: { gait: 'prowl', lift: 13, ms: 760, stride: 36, legs: legs('paw', 12, '#E3A957', '#EDB565', [72, 88], [122, 137]) },
  tiger: stage => ({ gait: 'prowl', lift: 13, ms: 660, stride: 36, legs: stage === 3 ? legs('paw', 12, '#D2D4DD', '#FFFFFF', FRONT, HIND) : legs('paw', 12, '#E8913A', '#FFF3E2', FRONT, HIND), chest: 6 }),
  rat: stage => ({ gait: 'scurry', lift: stage === 1 ? 5 : 6, ms: 220, stride: 23, legs: legs('paw', 6, '#E8A9B4', '#E8A9B4', [74, 86], [118, 132]), chest: stage === 1 ? 0 : 4 }),
  monkey: { gait: 'bound', lift: 14, ms: 560, stride: 42, legs: legs('paw', 9, '#7A4E34', '#F0CFA8', FRONT, [124, 138]), chest: 7 },
  rabbit: stage => ({ gait: 'hop', lift: stage === 1 ? 3 : 4, ms: 460, stride: 40, legs: stage === 1 ? undefined : legs('paw', 9, '#F4F1EA', '#FFFFFF', [68, 78], [120, 132]), chest: stage === 1 ? 0 : 3 }),
  // ---- on two ----
  dove: { gait: 'hop', lift: 9, ms: 330, stride: 20, legs: legs('toes', 2.6, '#E8A24B', '#E8A24B', [95, 105]), bounce: 0.6, roll: 0.5 },
  rooster: { gait: 'strut', lift: 15, ms: 620, stride: 27, legs: legs('toes', 3.2, '#E8A24B', '#E8A24B', [94, 108]), chest: 11 },
  turkey: { gait: 'strut', lift: 14, ms: 720, stride: 26, legs: legs('toes', 3.4, '#E8A24B', '#E8A24B', [92, 107]), chest: 13 },
  // ---- on next to none ----
  dragon: stage => (stage === 3
    ? { gait: 'slide', lift: 0, ms: 1100, stride: 40 }
    : { gait: 'prowl', lift: 5, ms: 560, stride: 24, legs: legs('paw', 9, '#178985', '#1C9C98', [60, 74], [112, 138]) }),
  snake: { gait: 'slide', lift: 0, ms: 1050, stride: 56 },
  ember: { gait: 'waddle', lift: 4, ms: 420, stride: 16, legs: legs('stump', 12, '#EBE0CB', '#F3EBDD', [70, 82], [118, 130]) },
  // (Gourdy walks on the two vines he has)
  pumpkin: { gait: 'waddle', lift: 1, ms: 640, stride: 20, round: true },
  // ---- and some do not touch the floor at all ----
  loong: { gait: 'drift', lift: 13, ms: 2200, stride: 120 },
  gladi: { gait: 'drift', lift: 14, ms: 2000, stride: 125 },
  beloved: stage => ({ gait: 'drift', lift: stage === 1 ? 14 : 6, ms: 2200, stride: 105 }),
  vesper: { gait: 'drift', lift: 2, ms: 2000, stride: 96 },
};

export function wayOf(id: PetId, stage: PipStage): Way {
  const way = WAYS[id];
  return typeof way === 'function' ? way(stage) : way;
}

/** How fast that is, in room units a second across the floor. */
export const speedOf = (way: Way): number => (way.stride * ART * 1000) / way.ms;

/* ------------------------------ one step ------------------------------ */

/**
 * What the body and the legs do at one instant of a step. Lengths are in the units of the drawing, turns in degrees.
 * There are never more than two things the legs do: `a` is the near front leg and the far hind one (or both front legs,
 * in a hop), `b` the other two.
 */
export type Step = {
  /** All of it off the ground, legs too: somebody who hops, or floats. */
  air: number;
  /** The body: up is minus, a turn is clockwise about its middle on the ground. */
  dy: number;
  rot: number;
  sx: number;
  sy: number;
  /** How far each pair reaches forward (1) or back (-1), and how far it is off the ground (0 to 1). */
  a: number;
  b: number;
  liftA: number;
  liftB: number;
  /** How much of this stride lies behind it. Somebody who hops only gets on while in the air. */
  go: number;
};

const TURN = Math.PI * 2;

/** A foot that stands on the floor while the body passes over it, for `down` of the round, and swings forward for the rest. */
function foot(p: number, down: number): { reach: number; lift: number } {
  'worklet';
  const q = p - Math.floor(p);
  if (q < down) return { reach: 1 - (2 * q) / down, lift: 0 };
  const t = (q - down) / (1 - down);
  return { reach: -Math.cos(Math.PI * t), lift: Math.sin(Math.PI * t) };
}

/** How long a foot stays down: half the time in a trot, longer for the heavy and the careful. */
export const downFor = (gait: Gait): number => {
  'worklet';
  return gait === 'plod' ? 0.62 : gait === 'prowl' || gait === 'strut' ? 0.6 : gait === 'waddle' ? 0.55 : 0.5;
};

const ease = (t: number) => {
  'worklet';
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/** The instant `p` (0 to 1) of a step. */
export function stepAt(gait: Gait, p: number, bounce = 1, roll = 1): Step {
  'worklet';
  const out: Step = { air: 0, dy: 0, rot: 0, sx: 1, sy: 1, a: 0, b: 0, liftA: 0, liftB: 0, go: p };
  if (gait === 'hop' || gait === 'bound') {
    // gathers itself, is in the air, lands on its front feet and brings the hind ones after
    const long = gait === 'bound' ? 0.16 : 0.24;
    const t = Math.min(1, Math.max(0, (p - long) / (0.82 - long)));
    const up = 4 * t * (1 - t);
    const crouch = p < long ? Math.sin((Math.PI * p) / long) : p > 0.82 ? Math.sin((Math.PI * (p - 0.82)) / 0.18) : 0;
    out.air = (gait === 'bound' ? 9 : 13) * up * bounce;
    out.dy = 2.4 * crouch * bounce;
    out.rot = (t > 0 && t < 1 ? Math.cos(Math.PI * t) * 8 : 0) * roll;
    out.sx = 1 + 0.05 * crouch - 0.02 * up;
    out.sy = 1 - 0.08 * crouch + 0.03 * up;
    out.a = t > 0 && t < 1 ? 1 - 1.6 * t : 0.2 - 0.6 * (p > 0.82 ? (p - 0.82) / 0.18 : 0);
    out.b = t > 0 && t < 1 ? -1 + 2 * t : 0;
    out.liftA = up * 0.5;
    out.liftB = up * 0.35;
    out.go = ease(t);
    return out;
  }
  if (gait === 'slide') {
    // the front goes, the rest follows
    const w = Math.sin(TURN * p);
    out.sx = 1 + 0.045 * w;
    out.sy = 1 - 0.05 * w;
    out.rot = 1.2 * Math.sin(TURN * p + 1) * roll;
    out.go = p - (0.55 * Math.sin(TURN * p)) / TURN;
    return out;
  }
  if (gait === 'drift') {
    out.air = 2.2 * Math.sin(TURN * p) * bounce;
    out.rot = 1.6 * Math.sin(TURN * p + 0.9) * roll;
    return out;
  }
  const down = downFor(gait);
  const one = foot(p, down);
  const two = foot(p + 0.5, down);
  out.a = one.reach;
  out.b = two.reach;
  out.liftA = one.lift;
  out.liftB = two.lift;
  // twice in a round its weight comes down
  const beat = Math.abs(Math.sin(TURN * p));
  switch (gait) {
    case 'trot':
      out.dy = -3.4 * beat * bounce;
      out.rot = 1.5 * Math.sin(TURN * p) * roll;
      break;
    case 'plod':
      out.dy = -1.3 * beat * bounce;
      out.rot = 1.7 * Math.sin(TURN * p) * roll;
      break;
    case 'prowl':
      out.dy = -1.1 * beat * bounce;
      out.rot = 0.9 * Math.sin(TURN * p) * roll;
      out.sx = 1 + 0.014 * Math.cos(TURN * 2 * p);
      break;
    case 'scurry':
      out.dy = -0.8 * beat * bounce;
      break;
    case 'strut':
      out.dy = -1.8 * beat * bounce;
      out.rot = 1.4 * Math.sin(TURN * p) * roll;
      break;
    case 'waddle':
      out.dy = -2.2 * beat * bounce;
      out.rot = 4.2 * Math.sin(TURN * p) * roll;
      break;
  }
  return out;
}

/* ------------------------------ where a leg is ------------------------------ */

/** A leg turns about a point this far above where it comes out from under the body, or a short one would have to do the splits. */
export const HIP = 7;
/** The far legs stand this much further back, so their feet are a little higher in the picture. */
export const FAR = 2.6;

/** How long a leg is, from under the body to the floor. */
export const legLong = (way: Way): number => way.lift + (way.high ?? 0) + 1.5;
/** How far a foot reaches forward from under its hip, when a stride is this long: just so far that it stands still on the floor. */
export const reachFor = (way: Way, stride: number): number => (way.gait === 'hop' || way.gait === 'bound' ? way.stride * 0.3 : (stride * downFor(way.gait)) / 2);

/** How one leg is held: turned this much about its hip (to the left is forward), and lifted this much. */
export function legAt(swing: number, lift: number, reach: number, long: number): { deg: number; up: number } {
  'worklet';
  const far = Math.max(-0.85, Math.min(0.85, (swing * reach) / (long + HIP)));
  return { deg: (Math.asin(far) * 180) / Math.PI, up: lift * Math.min(6, long * 0.36) };
}

/* ------------------------------ the snake ------------------------------ */

/**
 * Ribbon does not slide along as a heap: she uncoils, and her body follows her head in one long wave that lies still on
 * the floor while she passes along it. From where to where in the drawing that body is, and how high the wave.
 */
export const WAVE = { neck: 114, from: 114, to: 163, y: 86.5, high: 4.8 } as const;
/** The wave, this far along the drawing, when a stride (which is one wave) is so long and `gone` of it is done (0 to 1). */
export const waveAt = (x: number, long: number, gone = 0): number => WAVE.high * Math.sin((x / long - gone) * TURN);
