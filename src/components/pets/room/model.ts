// The rules of the room: what stands where, what can stand on what, what is under a finger, and where the thing in your
// hand would stand if you let go now. Nothing here draws and nothing here knows React, so tests/nook-room.test.cjs can
// run all of it. The functions marked 'worklet' also run on the animation thread, while a finger moves.
//
// Nothing is ever refused. Whatever you do with a thing, it ends up in a place that makes sense for it: on the floor
// beside what stands there already, on a table if you hold it over one, on the wall, under the beam.

import { PAL, STAGE, scaleAt, type View } from './space';
import { sizeOf, type PieceSize, type Place, type Top } from './sizes';

/** The pal is a piece too: you can pick it up and put it anywhere. */
export const PAL_KEY = 'pal';
const PAL_SIZE: PieceSize = { place: 'ground', w: PAL, h: 138, d: 40, foot: 112, sides: 1 };

/** Keepsakes come into the room under this, so that the brass censer on the shelf and the nook's own can both be there. */
export const KEEP = 'k:';

/** Where one thing stands. All in room units (space.ts). */
export type Thing = {
  /** Across: from the middle of the room, or from the middle of the top it stands on. */
  x: number;
  /** On the floor: how far forward its foot is (a flat thing: its middle). On a top: 0 at the front edge, minus going back. */
  z?: number;
  /** On the wall: how high its middle hangs. On the beam: how far under it. */
  y?: number;
  /** What it stands on, when that is not the floor, and on which of its tops. */
  on?: string;
  top?: number;
  /** How often it has been turned. */
  turn?: number;
  /** A light somebody has lit or put out by hand. Otherwise it goes by the hour. */
  lit?: boolean;
};

/** The room as it is saved, beside the old nook in the same field. Later things in the list lie on top of earlier ones. */
export type Room = {
  v: 1;
  /** Inside, with a wall behind, or outside. */
  walls: boolean;
  things: Record<string, Thing>;
  /** What was in the old nook when it was last looked at, so that a piece added there later still finds its way in here. */
  took: string[];
  /** Somebody has been shown, once, that the room goes on to both sides. */
  toured?: true;
};

/** Where things may be (shells.ts). */
export type Area = { x0: number; x1: number; y0: number; y1: number };
export type Span = { x0: number; x1: number };
export type Shell = { walls: Area[]; beam: Span; floor: Span };

/* ------------------------------ what a piece looks like, turned ------------------------------ */

/** Turning these shows nothing new: they are the same both ways, or there are words or hours on them. */
const ONE_WAY = new Set([
  'bluerug', 'rug', 'wreath', 'roundrug', 'starrug', 'reedmat', 'cushion', 'cross', 'rose', 'glass', 'tapestry', 'autumnwreath', 'web', 'greatweb',
  'prayerlights', 'prayerweb', 'lights', 'garland', 'fairycurtain', 'flagbunting', 'canopy', 'skylight', 'chandelier', 'lanterntrio', 'sampler',
  'moonwindow', 'wallclock', 'map', 'lancet', 'quilt', 'noteboard', 'mirror', 'shelf', 'window', 'curtain', 'palbed', 'candelabra', 'mobile', 'chimes',
]);

export type Side = 'front' | 'side' | 'back';
export type Shape = {
  place: Place;
  w: number;
  h: number;
  d: number;
  /** How wide it is on the floor. */
  foot: number;
  small: boolean;
  tops: Top[];
  side: Side;
  /** Drawn mirrored. */
  flip: boolean;
};

const WAYS: Record<1 | 2 | 3, [Side, boolean][]> = {
  1: [['front', false], ['front', true]],
  2: [['front', false], ['side', false], ['front', true], ['side', true]],
  3: [['front', false], ['side', false], ['back', false], ['side', true]],
};

const rawSize = (key: string): PieceSize => (key === PAL_KEY ? PAL_SIZE : sizeOf(key));
/** How many different ways a piece can be turned. 1 means there is no point in turning it. */
export const waysOf = (key: string): number => (ONE_WAY.has(key) ? 1 : WAYS[rawSize(key).sides].length);

const shapes = new Map<string, Shape>();
export function shapeOf(key: string, turn = 0): Shape {
  const ways = waysOf(key);
  const at = ((Math.round(turn) % ways) + ways) % ways;
  const id = `${key} ${at}`;
  const known = shapes.get(id);
  if (known) return known;
  const size = rawSize(key);
  const [side, flip]: [Side, boolean] = ways === 1 ? ['front', false] : WAYS[size.sides][at];
  const turned = side === 'side' ? size.side : undefined;
  const tops = (turned ? turned.tops : size.tops) ?? [];
  const w = turned?.w ?? size.w;
  const made: Shape = {
    place: size.place,
    w,
    h: turned?.h ?? size.h,
    d: turned?.d ?? size.d,
    foot: turned ? w : size.foot ?? w,
    small: !!size.small,
    tops: flip ? tops.map(t => (t.x ? { ...t, x: -t.x } : t)) : tops,
    side,
    flip,
  };
  shapes.set(id, made);
  return made;
}

/* ------------------------------ where everything is ------------------------------ */

/**
 * A place in the picture: the foot of the thing that carries it all (itself, or the table it stands on), how small that
 * is there, and from there how far to the right and how far up. Y is down the picture, in stage units.
 */
export type Pose = { X: number; Y: number; s: number; dx: number; dy: number };

export type Placed = Pose & {
  key: string;
  /** What carries it: itself, or the thing at the bottom of the pile. */
  root: string;
  shape: Shape;
  /** The wall, then what lies flat, then everything that stands or hangs, by how near it is. */
  layer: 'wall' | 'flat' | 'stand';
  /** How far forward its root stands, for the order. */
  depth: number;
  /** The place in this list of the last thing that stands on it (its own, when nothing does). */
  last: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

export function rootPose(place: Place, t: Thing): Pose {
  if (place === 'wall') return { X: t.x, Y: STAGE.backY - (t.y ?? 0) * STAGE.far, s: STAGE.far, dx: 0, dy: 0 };
  if (place === 'beam') {
    const s = scaleAt(STAGE.beamZ);
    return { X: t.x, Y: STAGE.beamY + (t.y ?? 0) * s, s, dx: 0, dy: 0 };
  }
  const z = t.z ?? 0;
  return { X: t.x, Y: STAGE.backY + z, s: scaleAt(z), dx: 0, dy: 0 };
}

const depthOf = (place: Place, t: Thing) => (place === 'wall' ? 0 : place === 'beam' ? STAGE.beamZ : t.z ?? 0);
const everything = () => true;

/** Everything in the room, from the back to the front. `has` leaves out what may not be shown (not yours any more). */
export function layOut(room: Room, has: (key: string) => boolean = everything): Placed[] {
  const keys = Object.keys(room.things).filter(has);
  const here = new Set(keys);
  const on = new Map<string, string[]>();
  const roots: Placed[] = [];
  for (const key of keys) {
    const t = room.things[key];
    const owner = t.on;
    if (owner && here.has(owner) && !standsOnItself(room, key) && shapeOf(owner, room.things[owner].turn).tops[t.top ?? 0]) {
      const list = on.get(owner);
      if (list) list.push(key);
      else on.set(owner, [key]);
      continue;
    }
    const at = standing(room, key);
    const shape = shapeOf(key, at.turn);
    roots.push({ ...rootPose(shape.place, at), key, root: key, shape, layer: shape.place === 'wall' ? 'wall' : shape.place === 'flat' ? 'flat' : 'stand', depth: depthOf(shape.place, at), last: 0 });
  }
  const out: Placed[] = [];
  const add = (p: Placed) => {
    const me = out.push(p) - 1;
    const riders = (on.get(p.key) ?? []).map(key => ({ key, t: room.things[key] }));
    riders.sort((a, b) => (a.t.z ?? 0) - (b.t.z ?? 0));
    for (const { key, t } of riders) {
      const top = p.shape.tops[t.top ?? 0];
      add({ ...p, key, shape: shapeOf(key, t.turn), dx: p.dx + (top.x ?? 0) + t.x, dy: p.dy + top.y - (t.z ?? 0) });
    }
    out[me].last = out.length - 1;
  };
  roots.filter(p => p.layer === 'wall').forEach(add);
  roots.filter(p => p.layer === 'flat').forEach(add);
  roots.filter(p => p.layer === 'stand').sort((a, b) => a.depth - b.depth).forEach(add);
  return out;
}

/** A thing whose table is not there (put away, or not yours any more) stands on the floor where the table was. */
function standing(room: Room, key: string): Thing {
  const t = room.things[key];
  if (!t.on) return t;
  const seen = new Set([key]);
  let x = t.x;
  let name = t.on;
  while (room.things[name]?.on && !seen.has(name)) {
    seen.add(name);
    x += room.things[name].x;
    name = room.things[name].on!;
  }
  const at = room.things[name];
  const { on: _on, top: _top, ...rest } = t;
  return { ...rest, x: x + (at?.x ?? 0), z: at && shapeOf(name).place === 'ground' ? at.z ?? 0 : 40 };
}

/** True when a thing would stand, in the end, on itself. */
function standsOnItself(room: Room, key: string): boolean {
  const seen = new Set([key]);
  for (let at = room.things[key].on; at; at = room.things[at]?.on) {
    if (seen.has(at)) return true;
    seen.add(at);
  }
  return false;
}

/** The thing itself and everything that stands on it, and on that. */
export function withRiders(room: Room, key: string): string[] {
  const all = [key];
  for (let i = 0; i < all.length; i++) for (const k of Object.keys(room.things)) if (room.things[k].on === all[i] && !all.includes(k)) all.push(k);
  return all;
}

/* ------------------------------ what is under a finger ------------------------------ */

export type Box = { x: number; y: number; w: number; h: number };

/** The box a thing's picture takes up in the view, in points. */
export function boxOf(p: Placed, cam: number, view: View): Box {
  const k = p.s * view.px;
  const w = p.shape.w * k;
  const h = p.shape.h * k;
  const up = p.shape.place === 'ground' ? h : p.shape.place === 'beam' ? 0 : h / 2;
  return { x: view.w / 2 + (p.X - cam + p.dx) * k - w / 2, y: view.top + p.Y * view.px - p.dy * k - up, w, h };
}

/** Airy things that would otherwise be in the way of everything behind them: only their middle can be taken hold of. */
const AIRY: Record<string, number> = { greatweb: 0.45, prayerlights: 0.4, fairycurtain: 0.5, canopy: 0.7, skylight: 0.7 };
/** The smallest thing a finger can find, in points. */
const FINGER = 44;

/** Is the point on the thing (1), close enough to it (less), or not (0)? Leafy things are wide above and narrow below. */
function touch(p: Placed, sx: number, sy: number, cam: number, view: View): number {
  const b = boxOf(p, cam, view);
  const u = Math.abs(sx - (b.x + b.w / 2)) / (b.w / 2);
  const v = (sy - b.y) / b.h;
  const airy = AIRY[p.key];
  if (airy) return u <= airy && Math.abs(v - 0.5) <= airy / 2 ? 1 : 0;
  if (v >= 0 && v <= 1 && u <= 1) {
    if (p.shape.place === 'flat') return u * u + (2 * v - 1) * (2 * v - 1) <= 1.15 ? 1 : 0.4;
    // a tree: its crown, then its trunk and its pot
    const narrow = p.shape.foot / p.shape.w;
    return narrow < 0.75 && v > 0.62 && u > narrow + 0.1 ? 0.4 : 1;
  }
  const roomX = Math.max(0, (FINGER - b.w) / 2) + 6;
  const roomY = Math.max(0, (FINGER - b.h) / 2) + 6;
  return sx >= b.x - roomX && sx <= b.x + b.w + roomX && sy >= b.y - roomY && sy <= b.y + b.h + roomY ? 0.5 : 0;
}

/** Everything under the finger, what you would expect to pick up first. */
export function thingsAt(placed: Placed[], sx: number, sy: number, cam: number, view: View): string[] {
  const near = placed.map((p, i) => ({ key: p.key, at: touch(p, sx, sy, cam, view), i })).filter(t => t.at > 0);
  near.sort((a, b) => Number(b.at >= 1) - Number(a.at >= 1) || b.i - a.i);
  return near.map(t => t.key);
}

/** Tapping the same spot again takes the next thing there. After the last one the hand is empty. */
export function nextAt(under: string[], held: string | null): string | null {
  const at = held ? under.indexOf(held) : -1;
  return under[at + 1] ?? null;
}

/* ------------------------------ where the thing in your hand would stand ------------------------------ */

export type Hand = { key: string; place: Place; w: number; h: number; d: number; foot: number; small: boolean; pal: boolean };
/** A top something could stand on. Its pose is the middle of its front edge. */
export type Ledge = Pose & {
  key: string;
  top: number;
  w: number;
  d: number;
  pal: boolean;
  /** How far the piece goes on down below this top: a thing held over its front still means its top. */
  front: number;
  /** What stands on it already. */
  taken: { x: number; z: number; foot: number }[];
};
export type Solid = { x: number; z: number; foot: number; d: number };
export type Field = Shell & { ledges: Ledge[]; solids: Solid[] };

/** A place for the thing in your hand, and where that is in the picture. */
export type Spot = Pose & { place: Place; x: number; z: number; y: number; on: string; top: number };

export function handOf(room: Room, key: string): Hand {
  const s = shapeOf(key, room.things[key]?.turn);
  return { key, place: s.place, w: s.w, h: s.h, d: s.d, foot: s.foot, small: s.small, pal: key === PAL_KEY };
}

/** All that the thing in the hand could stand on, or bump into. Worked out once, when it is picked up. */
export function fieldFor(room: Room, key: string, shell: Shell, has?: (key: string) => boolean): Field {
  const mine = new Set(withRiders(room, key));
  const others = layOut(room, has).filter(p => !mine.has(p.key));
  const ledges: Ledge[] = [];
  const solids: Solid[] = [];
  for (const p of others) {
    p.shape.tops.forEach((top, i) => {
      const taken = others
        .filter(q => q.root === p.root && q.key !== p.key && room.things[q.key].on === p.key && (room.things[q.key].top ?? 0) === i)
        .map(q => ({ x: room.things[q.key].x, z: room.things[q.key].z ?? 0, foot: q.shape.foot }));
      ledges.push({ key: p.key, top: i, X: p.X, Y: p.Y, s: p.s, dx: p.dx + (top.x ?? 0), dy: p.dy + top.y, w: top.w, d: top.d, pal: !!top.pal, front: p.shape.place === 'ground' ? top.y : 24, taken });
    });
    // (the pal is nobody's obstacle: it steps aside by itself)
    if (p.root === p.key && p.shape.place === 'ground' && p.key !== PAL_KEY) solids.push({ x: p.X, z: p.depth, foot: p.shape.foot, d: p.shape.d });
  }
  return { ...shell, ledges, solids };
}

function clamp(v: number, lo: number, hi: number): number {
  'worklet';
  return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
}

/** Standing things may lean into each other by this much before one makes room: across, and in depth. */
const LEAN_X = 8;
const LEAN_Z = 5;
/** Going round something in depth counts for a little more than going round it sideways. */
const ROUND = 1.25;

/** Where the foot of a thing `d` deep is when its back is at `back`. */
function footFor(back: number, d: number): number {
  'worklet';
  return (back + d * STAGE.far) / (1 - (d * (1 - STAGE.far)) / STAGE.depth);
}

/** Steps aside for what stands there already, the shortest way. Where there is no room at all it stays where you want it. */
function makeRoom(x: number, z: number, hand: Hand, solids: Solid[], floor: Span): { x: number; z: number } {
  'worklet';
  const lo = floor.x0 + hand.foot / 2;
  const hi = floor.x1 - hand.foot / 2;
  const first = hand.d * STAGE.far;
  let bx = x;
  let bz = z;
  for (let round = 0; round < 8; round++) {
    let free = true;
    for (const o of solids) {
      const reach = (hand.foot + o.foot) / 2 - LEAN_X;
      if (Math.abs(bx - o.x) >= reach) continue;
      const oBack = o.z - o.d * scaleAt(o.z);
      if (o.z - (bz - hand.d * scaleAt(bz)) <= LEAN_Z || bz - oBack <= LEAN_Z) continue;
      free = false;
      // four ways out: to either side, in front of it, behind it
      const ways = [o.x + reach + 0.5, bz, o.x - reach - 0.5, bz, bx, footFor(o.z - LEAN_Z + 0.5, hand.d), bx, oBack + LEAN_Z - 0.5];
      let best = Infinity;
      let tx = bx;
      let tz = bz;
      for (let i = 0; i < 8; i += 2) {
        const wx = ways[i];
        const wz = ways[i + 1];
        if (wx < lo || wx > hi || wz > STAGE.depth || wz < first) continue;
        // measured from where you hold it, so that going round one thing does not send it round the whole room
        const far = Math.abs(wx - x) + Math.abs(wz - z) * ROUND;
        if (far < best) {
          best = far;
          tx = wx;
          tz = wz;
        }
      }
      bx = tx;
      bz = tz;
    }
    if (free) return { x: bx, z: bz };
  }
  return { x, z };
}

export function floorSpot(hand: Hand, field: Field, wx: number, wz: number): Spot {
  'worklet';
  const z0 = clamp(wz, hand.d * STAGE.far, STAGE.depth);
  const x0 = clamp(wx, field.floor.x0 + hand.foot / 2, field.floor.x1 - hand.foot / 2);
  const { x, z } = makeRoom(x0, z0, hand, field.solids, field.floor);
  return { place: 'ground', x, z, y: 0, on: '', top: 0, X: x, Y: STAGE.backY + z, s: scaleAt(z), dx: 0, dy: 0 };
}

export function flatSpot(hand: Hand, field: Field, wx: number, wz: number): Spot {
  'worklet';
  const z = clamp(wz, (hand.h / 2) * STAGE.far, STAGE.depth - 6);
  const x = clamp(wx, field.floor.x0 + hand.w * 0.42, field.floor.x1 - hand.w * 0.42);
  return { place: 'flat', x, z, y: 0, on: '', top: 0, X: x, Y: STAGE.backY + z, s: scaleAt(z), dx: 0, dy: 0 };
}

export function wallSpot(hand: Hand, field: Field, wx: number, wy: number): Spot {
  'worklet';
  let best = Infinity;
  let x = wx;
  let y = wy;
  for (const a of field.walls) {
    const ax = clamp(wx, a.x0 + hand.w / 2, a.x1 - hand.w / 2);
    const ay = clamp(wy, a.y0 + hand.h / 2, a.y1 - hand.h / 2);
    const far = Math.abs(ax - wx) + Math.abs(ay - wy);
    if (far < best) {
      best = far;
      x = ax;
      y = ay;
    }
  }
  return { place: 'wall', x, z: 0, y, on: '', top: 0, X: x, Y: STAGE.backY - y * STAGE.far, s: STAGE.far, dx: 0, dy: 0 };
}

/** What is as wide as this is tied to the beam at both ends, and cannot hang lower. */
export const TIED = 300;
/** The lowest the foot of a hanging thing may come, down the picture: just above where the floor begins. */
const LOWEST = 490;

export function beamSpot(hand: Hand, field: Field, wx: number, drop: number): Spot {
  'worklet';
  const s = scaleAt(STAGE.beamZ);
  const x = clamp(wx, field.beam.x0 + hand.w / 2, field.beam.x1 - hand.w / 2);
  const y = hand.w >= TIED ? 0 : clamp(drop, 0, Math.max(0, (LOWEST - STAGE.beamY) / s - hand.h));
  return { place: 'beam', x, z: STAGE.beamZ, y, on: '', top: 0, X: x, Y: STAGE.beamY + y * s, s, dx: 0, dy: 0 };
}

/** Does it fit on there? Only small things and the pal stand on things, and the pal's own bed is only for the pal. */
export function fits(hand: Hand, ledge: { w: number; pal: boolean }): boolean {
  'worklet';
  if (hand.place !== 'ground') return false;
  if (hand.pal) return ledge.w >= 96;
  return hand.small && !ledge.pal && hand.foot <= ledge.w + 6;
}

export function ledgeSpot(hand: Hand, ledge: Ledge, lx: number, lz: number): Spot {
  'worklet';
  const side = Math.max(0, (ledge.w - hand.foot) / 2);
  let x = clamp(lx, -side, side);
  const z = clamp(lz, -ledge.d, 0);
  // beside what stands there already, if there is room beside it
  for (let round = 0; round < 4; round++) {
    let free = true;
    for (const o of ledge.taken) {
      const reach = (hand.foot + o.foot) * 0.42;
      if (Math.abs(z - o.z) > 12 || Math.abs(x - o.x) >= reach) continue;
      const right = o.x + reach + 0.5;
      const left = o.x - reach - 0.5;
      const to = x >= o.x ? (right <= side ? right : left) : left >= -side ? left : right;
      if (Math.abs(to) > side + 0.5) continue;
      x = to;
      free = false;
    }
    if (free) break;
  }
  return { place: 'ground', x, z, y: 0, on: ledge.key, top: ledge.top, X: ledge.X, Y: ledge.Y, s: ledge.s, dx: ledge.dx + x, dy: ledge.dy - z };
}

/** The top the finger means: the one it is over, or over the front of. */
function ledgeUnder(hand: Hand, ledges: Ledge[], gx: number, gy: number, cam: number, view: View): Ledge | null {
  'worklet';
  let best = Infinity;
  let found: Ledge | null = null;
  for (const l of ledges) {
    if (!fits(hand, l)) continue;
    const k = l.s * view.px;
    const across = Math.abs(gx - (view.w / 2 + (l.X - cam + l.dx) * k)) - (l.w / 2) * k;
    if (across > 14) continue;
    const edge = view.top + l.Y * view.px - l.dy * k;
    const over = edge - l.d * k - gy;
    const under = gy - edge;
    if (over > 34 || under > Math.min(l.front * k * 0.72, 84)) continue;
    const far = Math.max(0, across) + Math.max(0, over, under);
    // (<=: of two just as close, the one that is drawn later, which is the nearer one)
    if (far <= best) {
      best = far;
      found = l;
    }
  }
  return found;
}

/** Where the thing in your hand would stand if its foot (or its middle, or its cord's end) were at this point of the view. */
export function spotFor(hand: Hand, field: Field, gx: number, gy: number, cam: number, view: View): Spot {
  'worklet';
  const down = (gy - view.top) / view.px;
  const across = (gx - view.w / 2) / view.px;
  if (hand.place === 'wall') return wallSpot(hand, field, cam + across / STAGE.far, (STAGE.backY - down) / STAGE.far);
  if (hand.place === 'beam') {
    const s = scaleAt(STAGE.beamZ);
    return beamSpot(hand, field, cam + across / s, (down - STAGE.beamY) / s);
  }
  const z = clamp(down - STAGE.backY, 0, STAGE.depth);
  const x = cam + across / scaleAt(z);
  if (hand.place === 'flat') return flatSpot(hand, field, x, z);
  const ledge = hand.small || hand.pal ? ledgeUnder(hand, field.ledges, gx, gy, cam, view) : null;
  if (ledge) return ledgeSpot(hand, ledge, cam + across / ledge.s - ledge.X - ledge.dx, (down - ledge.Y) / ledge.s + ledge.dy);
  return floorSpot(hand, field, x, z);
}

/* ------------------------------ changing the room ------------------------------ */

const thingFrom = (spot: Spot, old?: Thing): Thing => {
  const t: Thing = { x: r1(spot.x) };
  if (spot.place === 'wall' || spot.place === 'beam') t.y = r1(spot.y);
  else t.z = r1(spot.z);
  if (spot.on) {
    t.on = spot.on;
    if (spot.top) t.top = spot.top;
  }
  if (old?.turn) t.turn = old.turn;
  if (old?.lit !== undefined) t.lit = old.lit;
  return t;
};

const same = (a: Thing | undefined, b: Thing) => !!a && a.x === b.x && a.y === b.y && a.z === b.z && a.on === b.on && a.top === b.top && a.turn === b.turn && a.lit === b.lit;

/** Puts a thing down. It comes to lie on top of what is there. Put down where it was, nothing has changed. */
export function put(room: Room, key: string, spot: Spot): Room {
  const { [key]: old, ...rest } = room.things;
  const now = thingFrom(spot, old);
  return same(old, now) ? room : { ...room, things: { ...rest, [key]: now } };
}

/** Into the basket. What stood on it comes down to the floor where it was. The pal does not go into a basket. */
export function putAway(room: Room, key: string, shell: Shell): Room {
  if (!room.things[key] || key === PAL_KEY) return room;
  const riders = Object.keys(room.things).filter(k => room.things[k].on === key);
  const landed = riders.map(k => ({ k, at: standing(room, k) }));
  const { [key]: _gone, ...rest } = room.things;
  let next: Room = { ...room, things: rest };
  for (const { k, at } of landed) next = put(next, k, floorSpot(handOf(next, k), fieldFor(next, k, shell), at.x, at.z ?? 0));
  return next;
}

/** One turn on. What stands on it turns with it. */
export function turnIt(room: Room, key: string, shell: Shell): Room {
  const t = room.things[key];
  const ways = t ? waysOf(key) : 1;
  if (ways < 2) return room;
  const was = shapeOf(key, t.turn);
  const turn = ((t.turn ?? 0) + 1) % ways;
  const now = shapeOf(key, turn);
  const turned: Thing = { ...t, turn };
  if (!turn) delete turned.turn;
  const things: Record<string, Thing> = { ...room.things, [key]: turned };
  for (const k of Object.keys(things)) {
    const r = things[k];
    const a = was.tops[r.top ?? 0];
    const b = now.tops[r.top ?? 0];
    if (r.on !== key || !a || !b) continue;
    const x = was.side === now.side && was.flip !== now.flip ? -r.x : r.x;
    const half = Math.max(0, (b.w - shapeOf(k, r.turn).foot) / 2);
    things[k] = { ...r, x: r1(clamp((x * b.w) / a.w, -half, half)), z: r1(clamp(((r.z ?? 0) * b.d) / (a.d || 1), -b.d, 0)) };
  }
  const next: Room = { ...room, things };
  // this side of it may be wider: it makes room again where it stands
  if (now.place !== 'ground' || t.on) return next;
  return { ...next, things: { ...things, [key]: thingFrom(floorSpot(handOf(next, key), fieldFor(next, key, shell), t.x, t.z ?? 0), turned) } };
}

export function setLit(room: Room, key: string, lit: boolean): Room {
  const t = room.things[key];
  return t && t.lit !== lit ? { ...room, things: { ...room.things, [key]: { ...t, lit } } } : room;
}

/** Where a piece of its kind likes to be when nobody has said where. */
const likes = (hand: Hand): { z: number; y: number } =>
  hand.place === 'wall' ? { z: 0, y: 330 } : hand.place === 'beam' ? { z: 0, y: 90 } : { z: hand.place === 'flat' ? 200 : hand.small ? 262 : hand.h > 180 ? 90 : 160, y: 0 };
/** How much of the picture a phone shows to each side of where you look, in units of the stage. */
const IN_VIEW = 176;

/**
 * Out of the basket: near the middle of what you are looking at, where it covers as little as possible and least of all
 * the pal.
 */
export function takeOut(room: Room, key: string, cam: number, shell: Shell, has?: (key: string) => boolean): Room {
  if (room.things[key]) return room;
  const probe: Room = { ...room, things: { ...room.things, [key]: { x: cam } } };
  const hand = handOf(probe, key);
  const field = fieldFor(probe, key, shell, has);
  const like = likes(hand);
  // everything there is, as it covers the picture when you look from here
  const flat: View = { w: 0, h: 0, px: 1, top: 0 };
  const others = layOut(room, has).filter(p => (hand.place === 'wall') === (p.layer === 'wall') && (hand.place === 'flat') === (p.layer === 'flat')).map(p => ({ b: boxOf(p, cam, flat), worth: p.key === PAL_KEY ? 5 : 1.6 }));
  const shape = shapeOf(key);
  let best: Spot | null = null;
  let least = Infinity;
  const rows = hand.place === 'wall' ? [like.y, like.y - 50, like.y + 50, like.y + 100, like.y - 100] : hand.place === 'beam' ? [like.y, 40, 150] : [0, -34, 34, -68, 68, -102, 102].map(d => like.z + d);
  for (const row of rows) {
    for (let step = 0; step <= 18; step++) {
      const x = cam + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 30;
      const spot = hand.place === 'wall' ? wallSpot(hand, field, x, row) : hand.place === 'beam' ? beamSpot(hand, field, x, row) : hand.place === 'flat' ? flatSpot(hand, field, x, row) : floorSpot(hand, field, x, row);
      const b = boxOf({ ...spot, key, root: key, shape, layer: 'stand', depth: spot.z, last: 0 }, cam, flat);
      const mid = b.x + b.w / 2;
      let cost = Math.abs(mid) / 260 + Math.abs(row - (hand.place === 'ground' || hand.place === 'flat' ? like.z : like.y)) / 420 + Math.max(0, Math.abs(mid) + Math.min(b.w / 2, 80) - IN_VIEW) / 60;
      if (hand.place === 'ground' && crowded(hand, field, spot)) cost += 6;
      for (const o of others) {
        const wide = Math.min(b.x + b.w, o.b.x + o.b.w) - Math.max(b.x, o.b.x);
        const high = Math.min(b.y + b.h, o.b.y + o.b.h) - Math.max(b.y, o.b.y);
        if (wide > 0 && high > 0) cost += (o.worth * wide * high) / Math.min(b.w * b.h, o.b.w * o.b.h);
      }
      if (cost < least - 1e-9) {
        least = cost;
        best = spot;
      }
    }
  }
  return put(room, key, best ?? floorSpot(hand, field, cam, like.z));
}

/** Does it stand inside something? */
export function crowded(hand: Hand, field: { solids: Solid[] }, spot: Spot): boolean {
  const back = spot.z - hand.d * scaleAt(spot.z);
  return field.solids.some(o => Math.abs(spot.x - o.x) < (hand.foot + o.foot) / 2 - LEAN_X - 1 && o.z - back > LEAN_Z + 1 && spot.z - (o.z - o.d * scaleAt(o.z)) > LEAN_Z + 1);
}

/* ------------------------------ without a finger: one step at a time, in words ------------------------------ */

export type Step = 'left' | 'right' | 'nearer' | 'further';
const STEP_X = 36;
const STEP_Z = 28;

/** The next place that way. It steps past what is in the way. Where there is none the room stays as it is. */
export function nudge(room: Room, key: string, step: Step, shell: Shell, has?: (key: string) => boolean): Room {
  const t = room.things[key];
  const now = t && layOut(room, has).find(p => p.key === key);
  if (!t || !now) return room;
  const hand = handOf(room, key);
  const field = fieldFor(room, key, shell, has);
  const ledge = t.on ? field.ledges.find(l => l.key === t.on && l.top === (t.top ?? 0)) : undefined;
  const side = step === 'left' ? -1 : step === 'right' ? 1 : 0;
  const near = step === 'nearer' ? 1 : step === 'further' ? -1 : 0;
  // on the wall and under the beam, nearer is lower and further is higher
  const from = { x: ledge ? t.x : now.X, z: ledge ? t.z ?? 0 : hand.place === 'wall' ? -(t.y ?? 0) : hand.place === 'beam' ? t.y ?? 0 : now.depth };
  for (let i = 1; i <= 26; i++) {
    const x = from.x + side * STEP_X * i * (ledge ? 0.6 : 1);
    const z = from.z + near * STEP_Z * i * (ledge ? 0.35 : 1);
    const spot = ledge ? ledgeSpot(hand, ledge, x, z)
      : hand.place === 'wall' ? wallSpot(hand, field, x, -z)
      : hand.place === 'beam' ? beamSpot(hand, field, x, z)
      : hand.place === 'flat' ? flatSpot(hand, field, x, z)
      : floorSpot(hand, field, x, z);
    const z1 = hand.place === 'wall' ? -spot.y : hand.place === 'beam' ? spot.y : spot.z;
    const went = side ? (spot.x - from.x) * side : (z1 - from.z) * near;
    const drift = side ? Math.abs(z1 - from.z) : Math.abs(spot.x - from.x);
    if (went > 1.5 && drift <= 44) return put(room, key, spot);
  }
  return room;
}

/** What it could be put on, nearest first: for "onto the table". */
export function couldStandOn(room: Room, key: string, shell: Shell, has?: (key: string) => boolean): { key: string; top: number }[] {
  const t = room.things[key];
  const now = t && layOut(room, has).find(p => p.key === key);
  if (!t || !now) return [];
  const hand = handOf(room, key);
  const far = (l: Ledge) => Math.abs((l.X + l.dx - now.X - now.dx) * l.s);
  return fieldFor(room, key, shell, has)
    .ledges.filter(l => fits(hand, l) && !(t.on === l.key && (t.top ?? 0) === l.top))
    .sort((a, b) => far(a) - far(b))
    .map(l => ({ key: l.key, top: l.top }));
}

export function putOn(room: Room, key: string, owner: string, top: number, shell: Shell, has?: (key: string) => boolean): Room {
  const ledge = fieldFor(room, key, shell, has).ledges.find(l => l.key === owner && l.top === top);
  return ledge ? put(room, key, ledgeSpot(handOf(room, key), ledge, 0, -ledge.d * 0.35)) : room;
}

/** Back down to the floor, in front of what it stands on. */
export function putDown(room: Room, key: string, shell: Shell, has?: (key: string) => boolean): Room {
  const now = room.things[key]?.on ? layOut(room, has).find(p => p.key === key) : undefined;
  if (!now) return room;
  return put(room, key, floorSpot(handOf(room, key), fieldFor(room, key, shell, has), now.X + now.dx, (now.layer === 'wall' ? 0 : now.depth) + 36));
}

/** Where a thing is, in words, for somebody who does not see it. */
export function whereIs(room: Room, key: string, name: (key: string) => string): string {
  const t = room.things[key];
  if (!t) return 'in the basket';
  const shape = shapeOf(key, t.turn);
  const at = standing(room, key);
  const across = at.x < -300 ? 'far left' : at.x < -90 ? 'left' : at.x <= 90 ? 'in the middle' : at.x <= 300 ? 'right' : 'far right';
  if (t.on && room.things[t.on]) return `on the ${name(t.on).toLowerCase()}, ${across}`;
  if (shape.place === 'wall') return `on the wall, ${across}, ${(t.y ?? 0) > 400 ? 'high' : (t.y ?? 0) < 250 ? 'low' : 'at eye height'}`;
  if (shape.place === 'beam') return `hanging from the beam, ${across}`;
  const z = t.z ?? 0;
  return `on the floor, ${across}, ${z < 105 ? 'at the back' : z < 215 ? 'halfway' : 'at the front'}`;
}

/* ------------------------------ undo and redo ------------------------------ */

export type History<T> = { past: T[]; now: T; next: T[] };
const REMEMBERED = 60;
export const begin = <T>(now: T): History<T> => ({ past: [], now, next: [] });
export const change = <T>(h: History<T>, now: T): History<T> => (now === h.now ? h : { past: [...h.past.slice(-(REMEMBERED - 1)), h.now], now, next: [] });
export const undo = <T>(h: History<T>): History<T> => (h.past.length ? { past: h.past.slice(0, -1), now: h.past[h.past.length - 1], next: [h.now, ...h.next] } : h);
export const redo = <T>(h: History<T>): History<T> => (h.next.length ? { past: [...h.past, h.now], now: h.next[0], next: h.next.slice(1) } : h);

/* ------------------------------ reading what was saved ------------------------------ */

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const PAL_HOME: Thing = { x: 0, z: 200 };

/** Anything at all, turned into a room, or null when there is none in it. A piece it does not know yet stays in it. */
export function readRoom(raw: unknown): Room | null {
  const r = raw as Partial<Room> | null | undefined;
  if (!r || typeof r !== 'object' || !r.things || typeof r.things !== 'object' || Array.isArray(r.things)) return null;
  const things: Record<string, Thing> = {};
  for (const [key, t] of Object.entries(r.things as Record<string, Partial<Thing> | null>)) {
    if (!t || typeof t !== 'object' || !num(t.x)) continue;
    const one: Thing = { x: t.x };
    if (num(t.z)) one.z = t.z;
    if (num(t.y)) one.y = t.y;
    if (typeof t.on === 'string' && t.on && t.on !== key) {
      one.on = t.on;
      if (num(t.top) && t.top > 0) one.top = Math.round(t.top);
    }
    if (num(t.turn) && t.turn) one.turn = Math.round(t.turn);
    if (typeof t.lit === 'boolean') one.lit = t.lit;
    things[key] = one;
  }
  if (!things[PAL_KEY]) things[PAL_KEY] = { ...PAL_HOME };
  return { v: 1, walls: r.walls !== false, things, took: Array.isArray(r.took) ? r.took.filter((i): i is string => typeof i === 'string') : [], ...(r.toured ? { toured: true } : null) };
}

/**
 * Everything inside the room and on something that is there: for a room saved by another version, for a piece that is
 * drawn another size now, and for a place whose wall is shaped differently. What is fine stays exactly where it is, also
 * when it is a little crowded: that is how somebody wanted it.
 */
export function settle(room: Room, shell: Shell): Room {
  const alone: Field = { ...shell, ledges: [], solids: [] };
  const things: Record<string, Thing> = {};
  let changed = false;
  for (const key of Object.keys(room.things)) {
    const t = room.things[key];
    const shape = shapeOf(key, t.turn);
    const hand = handOf(room, key);
    const owner = t.on ? room.things[t.on] : undefined;
    const top = owner && !standsOnItself(room, key) ? shapeOf(t.on!, owner.turn).tops[t.top ?? 0] : undefined;
    let now: Thing;
    if (top && fits(hand, { w: top.w, pal: !!top.pal })) {
      const half = Math.max(0, (top.w - shape.foot) / 2);
      now = { ...t, x: clamp(t.x, -half, half), z: clamp(t.z ?? 0, -top.d, 0) };
    } else {
      const at = standing(room, key);
      const spot = shape.place === 'wall' ? wallSpot(hand, alone, at.x, at.y ?? 0)
        : shape.place === 'beam' ? beamSpot(hand, alone, at.x, at.y ?? 0)
        : shape.place === 'flat' ? flatSpot(hand, alone, at.x, at.z ?? 0)
        : floorSpot(hand, alone, at.x, at.z ?? 0);
      now = thingFrom(spot, t);
    }
    const stays = now.on === t.on && Math.abs(now.x - t.x) < 0.6 && Math.abs((now.z ?? 0) - (t.z ?? 0)) < 0.6 && Math.abs((now.y ?? 0) - (t.y ?? 0)) < 0.6;
    things[key] = stays ? t : now;
    if (!stays) changed = true;
  }
  return changed ? { ...room, things } : room;
}

/* ------------------------------ the page at the side ------------------------------ */

/** The shelves of the page at the side while you decorate, from the top down. */
export const SHELVES = ['floor', 'small', 'wall', 'beam', 'flat', 'keep'] as const;
export type Shelf = (typeof SHELVES)[number];

export const shelfOf = (key: string): Shelf => {
  if (key.startsWith(KEEP)) return 'keep';
  const shape = shapeOf(key);
  return shape.place === 'ground' ? (shape.small ? 'small' : 'floor') : shape.place;
};

/**
 * What lies on the page at the side: every piece that is not in the room, each on one shelf and only once, mine first.
 * Pieces that are still in the store are only there when `everything` is asked for. A shelf with nothing on it is left out.
 */
export function shelvesOf(all: readonly string[], room: Room, has: (key: string) => boolean, everything: boolean): { id: Shelf; keys: string[] }[] {
  const out = [...new Set(all)].filter(key => key !== PAL_KEY && !room.things[key] && (everything || has(key)));
  return SHELVES.map(id => {
    const keys = out.filter(key => shelfOf(key) === id);
    return { id, keys: [...keys.filter(has), ...keys.filter(key => !has(key))] };
  }).filter(shelf => shelf.keys.length > 0);
}

/**
 * Where you are looking when `covered` points at the left of the screen are under the page: the middle of what is left
 * to see. Something that comes out of the page goes there, and never under it.
 */
export const lookBeside = (cam: number, covered: number, zoom: number, px: number): number => cam + covered / (2 * zoom * px * 0.85);
