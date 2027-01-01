// The Quests page: walking along the road. Nothing is drawn here.
// Every place has a piece of the road; put one after the other they are one line, from the door to the town. Where the
// pal is on it is one number: 0 at home, 1 at the first place, 2 at the next, and anything between while it walks. So
// when something on the page grows or shrinks, only the ground moves under it, and when it is called somewhere else on
// the way, it turns round where it is.
// (After Crossroads, where everybody walks like that: src/games/crossroads/road.ts.)
// Plain TypeScript with no React: the tests run it as it is.

import { STOPS, type Spot, type StopId } from './parts';
import { STEP } from './road';

export type Spots = Partial<Record<StopId, Spot>>;

export type Line = {
  /** The middle of the whole road, as points on the page: x, y, x, y and so on, STEP apart. */
  mid: readonly number[];
  /** How far along it somebody stands at each of the STOPS. A place that is not there counts as the end of the one before. */
  stops: readonly number[];
};

export function lineOf(spots: Spots): Line {
  const mid: number[] = [];
  const stops: number[] = [];
  for (const id of STOPS) {
    const spot = spots[id];
    const from = Math.max(0, mid.length / 2 - 1) * STEP;
    stops.push(spot ? from + spot.far : from);
    // (the last point of a place is the first one of the next)
    if (spot) for (let i = mid.length ? 2 : 0; i < spot.mid.length; i += 2) mid.push(spot.mid[i], spot.y + spot.mid[i + 1]);
  }
  return { mid, stops };
}

/** How far along the road that number is. */
export function farAlong(stops: readonly number[], at: number): number {
  'worklet';
  const last = stops.length - 1;
  if (last < 0) return 0;
  const k = at <= 0 ? 0 : at >= last ? last : Math.floor(at);
  return k === last ? stops[last] : stops[k] + (stops[k + 1] - stops[k]) * (at - k);
}

/** And the other way round: the number for a place on the road. */
export function numberAt(stops: readonly number[], far: number): number {
  'worklet';
  for (let k = 0; k + 1 < stops.length; k++) {
    if (far < stops[k + 1]) return stops[k + 1] === stops[k] || far <= stops[k] ? k : k + (far - stops[k]) / (stops[k + 1] - stops[k]);
  }
  return Math.max(0, stops.length - 1);
}

/** About how far it gets in one hop. */
const HOP = 46;

/** One walk: from one number to another, in so many hops. `phase` is how much of a hop it is in as it sets off. */
export type Leg = { from: number; to: number; hops: number; phase: number };
export const standingAt = (at: number): Leg => ({ from: at, to: at, hops: 0, phase: 0 });

/** How high it is in its hop, 0 to 1, when `part` of the walk is behind it. On the ground at the end, whatever happens. */
export function hopAt(leg: Leg, part: number): number {
  'worklet';
  return part >= 1 ? 0 : Math.abs(Math.sin(Math.PI * (leg.phase + leg.hops * Math.max(0, part))));
}

/** A longer way takes longer, but never long: the next thing to do is waiting at the other end. */
export const howLong = (long: number): number => Math.round(Math.min(2400, Math.max(700, 520 + long * 2.4)));

/** The walk from where it is now (`part` of the way through `now`) to the place `to`. */
export function setOff(stops: readonly number[], now: Leg, part: number, to: number): Leg & { ms: number } {
  const [a, b] = [farAlong(stops, now.from), farAlong(stops, now.to)];
  const here = a + (b - a) * Math.min(1, Math.max(0, part));
  const long = Math.abs(farAlong(stops, to) - here);
  // (in the air it goes on with the hop it is in, so that it does not drop to the ground at once)
  const phase = Math.asin(Math.min(1, hopAt(now, part))) / Math.PI;
  const hops = Math.max(1, Math.round(long / HOP + phase)) - phase;
  return { from: numberAt(stops, here), to, hops, phase, ms: howLong(long) };
}
