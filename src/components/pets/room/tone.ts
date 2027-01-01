// How the colours of the room change with the hour. The walls, the floor and the land are mixed here, before they are
// painted, so that the evening is rich and not just a grey glass over the day; light.tsx then lays one thin veil over
// everything, furniture and pal too. Plain functions.

import type { Lighting } from '../nookData';

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hex = (c: number[]) => `#${c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

/** `b` over `a`, this strong. */
export const blend = (a: string, b: string, k: number): string => {
  const [x, y] = [rgb(a), rgb(b)];
  return hex(x.map((v, i) => v + (y[i] - v) * k));
};

/** A wall, or wood, in the light of the hour: as if seen through coloured glass. Wood keeps more of its warmth. */
const GLASS: Record<Lighting, { wall: Rgb; wood: Rgb } | null> = {
  morning: null,
  afternoon: null,
  sunset: { wall: [1, 0.93, 0.85], wood: [1, 0.93, 0.85] },
  night: { wall: [0.62, 0.56, 0.75], wood: [0.74, 0.66, 0.73] },
};
/** The land in the air of the hour: it fades into it. */
export const AIR: Record<Lighting, [string, number] | null> = { morning: ['#FFD68C', 0.1], afternoon: null, sunset: ['#EE7850', 0.2], night: ['#1B2A62', 0.56] };

/** A wall, a floor, a beam at this hour. Anything that is not a plain six-figure colour stays as it is. */
export function inRoom<T>(paint: T, hour: Lighting, stuff: 'wall' | 'wood' = 'wood'): T {
  const glass = GLASS[hour]?.[stuff];
  return glass ? through(paint, c => hex(rgb(c).map((v, i) => v * glass[i]))) : paint;
}
/** Grass, sand, snow at this hour. */
export function inAir<T>(paint: T, hour: Lighting): T {
  const air = AIR[hour];
  return air ? through(paint, c => blend(c, air[0], air[1])) : paint;
}

/** Every colour in a box of paint, changed the same way. */
function through<T>(paint: T, change: (c: string) => string): T {
  if (typeof paint === 'string') return (/^#[0-9a-f]{6}$/i.test(paint) ? change(paint) : paint) as T;
  if (Array.isArray(paint)) return paint.map(p => through(p, change)) as T;
  if (paint && typeof paint === 'object') return Object.fromEntries(Object.entries(paint).map(([k, v]) => [k, through(v, change)])) as T;
  return paint;
}
