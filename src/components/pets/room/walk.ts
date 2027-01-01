// One outing of the pal: it gets up, goes where it wants to be, jumps up if that is a bed or a sill, has a look, and lies
// down again. An outing is planned once, in plain numbers (planOuting), and then played on the animation thread: whereAt
// says where the pal is at any instant and what its body and its legs do there. Nothing here draws, and nothing here
// knows React, so the tests can play every outing of every pal to the end.
//
// Its feet stay where they are on the floor while it passes over them: the stride is fitted to the way, and the step
// follows how far it has come, not the clock.

import { ART, stepAt, type Gait, type Way } from './gaits';

/** Somewhere in the room: across, how far forward, and how high above the floor there. */
export type Place = { x: number; z: number; up: number };

/** Going away from you looks shorter than going sideways. This much (a little less than it really is, or it would creep). */
const DEPTH = 0.6;
/** How far that is for somebody who walks, in units across. */
export const farFrom = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(b.x - a.x, (b.z - a.z) / DEPTH);

type Walking = {
  kind: 'walk';
  at: number;
  ms: number;
  /** The corners of its way, and how far along each of them is. */
  x: number[];
  z: number[];
  d: number[];
  long: number;
  /** Whole strides, and how long it takes to get going and to stop. */
  steps: number;
  each: number;
  ramp: number;
};
type Leaping = { kind: 'leap'; at: number; ms: number; from: Place; to: Place; /** How high above the straight line. */ peak: number; flies?: boolean };
type Staying = { kind: 'stay'; at: number; ms: number; p: Place };
export type Part = Walking | Leaping | Staying;

export type Outing = {
  gait: Gait;
  lift: number;
  bounce: number;
  roll: number;
  round: boolean;
  /** What it does, one after the other. They follow each other without a gap. */
  parts: Part[];
  /** When it turns round, and to which side: 1 is to the left, the way it is drawn. */
  turns: { at: number; to: 1 | -1 }[];
  /** The way it looks at first, and whether it lay down. */
  face: 1 | -1;
  lay: boolean;
  /** When it has come to where it wanted to be, when it lies down there, and when all is done. */
  there: number;
  sit: number;
  end: number;
  to: Place;
  /** How long a stride is on this way, in units of the drawing. */
  stride: number;
};

export const RISE = 260;
export const SIT = 300;
export const TURN = 180;
/** It gathers itself before a jump, and the landing takes this long to go through it. */
const GATHER = 130;
const LAND = 180;
/** A leap that is no higher than a bed, and how much longer a higher or a longer one takes. */
const leapMs = (from: Place, to: Place, flies: boolean) => {
  const far = farFrom(from, to);
  const high = Math.abs(to.up - from.up);
  return Math.round(flies ? Math.max(520, 260 + far * 2.5 + high * 1.1) : Math.min(640, 330 + high * 0.9 + Math.max(0, far - 60) * 0.9));
};

export type Plan = {
  way: Way;
  from: Place;
  /** The corners between here and there. The last one is where it stands on the floor at the end. */
  over: { x: number; z: number }[];
  to: Place;
  face: 1 | -1;
  /** It looks this way when it is there. */
  look?: 1 | -1;
  /** It stands already. */
  stands?: boolean;
  /** How long it stays on its feet when it is there. */
  stay: number;
  /** Faster than usual, when it is far or somebody is waiting (1). */
  hurry?: number;
  /** It can fly, and does when it is far or high. */
  flies?: boolean;
};

/** Everything the animation needs to know about one outing. */
export function planOuting({ way, from, over, to, face, look, stands, stay, hurry = 1, flies }: Plan): Outing {
  const parts: Part[] = [];
  const turns: Outing['turns'] = [];
  let t = stands ? 0 : RISE;
  let now = face;
  let here: Place = from;
  let stride = way.stride;
  const add = (part: Part) => {
    parts.push(part);
    t += part.ms;
  };
  const turn = (to1: 1 | -1, at: number) => {
    if (to1 === now || way.round) return;
    turns.push({ at, to: to1 });
    now = to1;
  };
  const sideOf = (a: { x: number }, b: { x: number }): 1 | -1 | 0 => (b.x < a.x - 3 ? 1 : b.x > a.x + 3 ? -1 : 0);
  const stop = (ms: number) => add({ kind: 'stay', at: t, ms, p: here });
  const leap = (goal: Place, wings = false) => {
    stop(GATHER);
    const high = goal.up - here.up;
    const peak = wings ? 26 + farFrom(here, goal) * 0.1 : Math.max(12, high > 0 ? 12 + high * 0.16 : 9);
    add({ kind: 'leap', at: t, ms: leapMs(here, goal, wings), from: here, to: goal, peak, flies: wings });
    here = goal;
  };
  if (!stands) parts.push({ kind: 'stay', at: 0, ms: RISE, p: from });

  if (flies) {
    const side = sideOf(from, to);
    if (side) turn(side, Math.max(0, t - 90));
    leap(to, true);
  } else {
    const first = over[0];
    if (from.up > 0 && first) {
      const side = sideOf(from, first);
      if (side) turn(side, Math.max(0, t - 100));
      leap({ x: first.x, z: first.z, up: 0 });
      stop(LAND);
    }
    const way0 = from.up > 0 ? over : [{ x: from.x, z: from.z }, ...over];
    const x = way0.map(p => p.x);
    const z = way0.map(p => p.z);
    const d = [0];
    for (let i = 1; i < way0.length; i++) d.push(d[i - 1] + farFrom(way0[i - 1], way0[i]));
    const long = d[d.length - 1];
    if (long > 4) {
      const steps = Math.max(1, Math.round(long / (way.stride * ART)));
      const each = way.ms / hurry;
      stride = long / steps / ART;
      const jumps = way.gait === 'hop' || way.gait === 'bound';
      const ramp = jumps ? 0 : way.gait === 'drift' ? Math.min(420, steps * each * 0.5) : Math.min(160, each * 0.4);
      const walk: Walking = { kind: 'walk', at: t, ms: steps * each + ramp, x, z, d, long, steps, each, ramp };
      // it looks where it goes: on every corner it turns, a little before it is there
      for (let i = 1; i < x.length; i++) {
        const side = sideOf({ x: x[i - 1] }, { x: x[i] });
        if (side) turn(side, Math.max(stands ? 0 : RISE * 0.4, i === 1 ? t - 110 : timeAt(walk, way.gait, d[i - 1]) - TURN / 2));
      }
      add(walk);
      here = { x: x[x.length - 1], z: z[z.length - 1], up: 0 };
    }
    if (to.up > 0) {
      const side = sideOf(here, to);
      if (side) turn(side, t);
      leap(to);
    }
  }
  const there = t;
  const last = parts[parts.length - 1];
  const wait = (last?.kind === 'leap' ? LAND : 60) + stay;
  if (look) turn(look, t + 40);
  add({ kind: 'stay', at: t, ms: wait, p: to });
  const sit = t;
  add({ kind: 'stay', at: t, ms: SIT, p: to });
  return {
    gait: way.gait, lift: way.lift, bounce: way.bounce ?? 1, roll: way.roll ?? 1, round: !!way.round,
    parts, turns, face, lay: !stands, there, sit, end: t, to, stride,
  };
}

/** How many strides it has done `t` ms after setting off. It gets going, and it stops: it does not start at full speed. */
export function stridesAt(w: { ms: number; steps: number; ramp: number }, t: number): number {
  'worklet';
  const { ms, steps, ramp } = w;
  if (t <= 0) return 0;
  if (t >= ms) return steps;
  const v = steps / (ms - ramp);
  if (t < ramp) return (v * t * t) / (2 * ramp);
  if (t > ms - ramp) return steps - (v * (ms - t) * (ms - t)) / (2 * ramp);
  return v * (t - ramp / 2);
}

/** When it has done so many strides, in ms from the start of the outing. */
export function strideTime(w: Walking, strides: number): number {
  const { ms, steps, ramp } = w;
  const v = steps / (ms - ramp);
  const slow = (v * ramp) / 2;
  const t = strides <= slow && ramp > 0 ? Math.sqrt((2 * ramp * Math.max(0, strides)) / v)
    : strides >= steps - slow && ramp > 0 ? ms - Math.sqrt((2 * ramp * Math.max(0, steps - strides)) / v)
    : strides / v + ramp / 2;
  return w.at + t;
}

/** When it comes past this far along its way. */
function timeAt(w: Walking, gait: Gait, far: number): number {
  for (let t = 0; t < w.ms; t += 20) {
    const s = stridesAt(w, t);
    const n = Math.min(w.steps - 1, Math.floor(s));
    if (((n + stepAt(gait, s - n).go) / w.steps) * w.long >= far) return w.at + t;
  }
  return w.at + w.ms;
}

/** The pal at one instant. */
export type Now = {
  x: number;
  z: number;
  up: number;
  /** 1 as it is drawn, -1 mirrored, and in between while it turns round. */
  flip: number;
  /** 0 lying down, 1 on its feet. */
  stand: number;
  /** How far off the ground it is, all of it, in units of the drawing. */
  air: number;
  /** The body, from where it stands: up is minus. */
  dy: number;
  rot: number;
  sx: number;
  sy: number;
  a: number;
  b: number;
  liftA: number;
  liftB: number;
};

const soft = (t: number) => {
  'worklet';
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};
/** Up, a little too far, and back. */
const spring = (t: number) => {
  'worklet';
  const u = Math.min(1, Math.max(0, t)) - 1;
  return 1 + 2.5 * u * u * u + 1.5 * u * u;
};
const hump = (t: number) => {
  'worklet';
  return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t);
};

export function whereAt(o: Outing, time: number): Now {
  'worklet';
  const t = Math.min(o.end, Math.max(0, time));
  let i = 0;
  while (i < o.parts.length - 1 && t >= o.parts[i + 1].at) i++;
  const part = o.parts[i];
  const out: Now = { x: o.to.x, z: o.to.z, up: o.to.up, flip: o.face, stand: 1, air: 0, dy: 0, rot: 0, sx: 1, sy: 1, a: 0, b: 0, liftA: 0, liftB: 0 };

  for (const turn of o.turns) {
    if (t < turn.at) break;
    const q = (t - turn.at) / TURN;
    out.flip = q >= 1 ? turn.to : -turn.to * Math.cos(Math.PI * q);
    if (q < 1) out.dy -= 2.4 * Math.sin(Math.PI * q);
  }

  if (o.lay && t < RISE) {
    const u = t / RISE;
    out.stand = spring((u - 0.2) / 0.8);
    out.sy -= 0.07 * hump(u / 0.45);
    out.sx += 0.03 * hump(u / 0.45);
  } else if (t > o.sit) {
    const u = (t - o.sit) / SIT;
    out.stand = 1 - soft(u / 0.72);
    out.sy -= 0.06 * hump((u - 0.5) / 0.5);
    out.sx += 0.03 * hump((u - 0.5) / 0.5);
  }

  if (part.kind === 'stay') {
    out.x = part.p.x;
    out.z = part.p.z;
    out.up = part.p.up;
    const next = o.parts[i + 1];
    const before = o.parts[i - 1];
    let low = 0;
    if (next && next.kind === 'leap') low = soft((t - part.at) / part.ms);
    if (before && before.kind === 'leap') low = Math.max(low, (1 - soft((t - part.at) / LAND)) * 0.9);
    // (the knees bend: the body comes down a third of the way, and gets broader)
    out.dy += low * Math.min(5, o.lift * 0.35);
    out.sy -= 0.07 * low;
    out.sx += 0.035 * low;
    return out;
  }

  if (part.kind === 'leap') {
    const q = (t - part.at) / part.ms;
    // (a jump is quick at both ends and hangs in the middle; who flies takes off and lands softly)
    const along = part.flies ? soft(q) : q;
    out.x = part.from.x + (part.to.x - part.from.x) * along;
    out.z = part.from.z + (part.to.z - part.from.z) * along;
    out.up = part.from.up + (part.to.up - part.from.up) * (part.flies ? soft(q) : along);
    const arc = 4 * q * (1 - q);
    out.air = part.peak * (part.flies ? Math.min(1, arc * 1.25) : arc);
    const rising = Math.cos(Math.PI * q);
    out.rot = part.flies ? 5 * rising : 7 * rising;
    out.sy += 0.05 * Math.abs(rising) * hump(q);
    out.a = 0.7;
    out.b = -0.7;
    out.liftA = 0.5 * hump(q);
    out.liftB = 0.5 * hump(q);
    return out;
  }

  const s = stridesAt(part, t - part.at);
  const n = Math.min(part.steps - 1, Math.floor(s));
  const step = stepAt(o.gait, s - n, o.bounce, o.roll);
  const far = ((n + step.go) / part.steps) * part.long;
  let k = 1;
  while (k < part.d.length - 1 && far > part.d[k]) k++;
  const f = part.d[k] > part.d[k - 1] ? Math.min(1, (far - part.d[k - 1]) / (part.d[k] - part.d[k - 1])) : 1;
  out.x = part.x[k - 1] + (part.x[k] - part.x[k - 1]) * f;
  out.z = part.z[k - 1] + (part.z[k] - part.z[k - 1]) * f;
  out.up = 0;
  // out of standing into the step, and back
  const jumps = part.ramp === 0;
  const amp = jumps ? 1 : soft(Math.min((t - part.at) / 150, (part.at + part.ms - t) / 150));
  out.air = step.air * amp;
  out.dy += step.dy * amp;
  out.rot = step.rot * amp;
  out.sx *= 1 + (step.sx - 1) * amp;
  out.sy *= 1 + (step.sy - 1) * amp;
  // (somebody who walks towards you hardly moves the legs to the side)
  const aside = Math.abs(part.x[k] - part.x[k - 1]);
  const sideways = Math.max(0.4, aside / Math.max(1, part.d[k] - part.d[k - 1]));
  out.a = step.a * amp * sideways;
  out.b = step.b * amp * sideways;
  out.liftA = step.liftA * amp;
  out.liftB = step.liftB * amp;
  return out;
}

/** The times of every eighth of a stride, from one end of the way to the other. */
export function eighths(o: Outing): number[] {
  const out: number[] = [];
  for (const part of o.parts) if (part.kind === 'walk') for (let i = 0; i <= part.steps * 8; i++) out.push(Math.round(strideTime(part, i / 8)));
  return out;
}
