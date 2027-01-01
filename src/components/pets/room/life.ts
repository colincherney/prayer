// What the pal does with its day in the room: where it likes to be, how it gets there round the furniture, and how long it
// stays. Plain rules: no React, no drawing, no clock of its own. What comes next depends on the day, the minute and how
// often it has been up, and on nothing else, so it can be tested. PalInRoom.tsx plays it.
//
// The rule, in words: it rests. Every three quarters of a minute or so it gets up once, goes a little way, and lies down
// again: in the sun on the floor, by the fire, under the window, on another rug, or back home. After two outings it
// goes home. When you come in it comes to you. What you have put down last it goes and sniffs. At night it goes to bed,
// once, and stays there.

import type { Lighting } from '../nookData';
import { luck } from '../nookMoments';
import { crowded, fieldFor, floorSpot, handOf, ledgeSpot, PAL_KEY, type Field, type Hand, type Ledge, type Placed, type Room, type Shell, type Solid, type Spot } from './model';
import type { Doing } from './palActs';
import { WINDOW } from './setup';
import { sizeOf } from './sizes';
import { scaleAt, STAGE } from './space';
import { farFrom, type Place } from './walk';

/** How it lies there: awake, looking up at something, with its eyes shut in the sun, dozing, or asleep for the night. */
export type Lying = 'awake' | 'gaze' | 'bask' | 'doze' | 'sleep';

export type Why = 'home' | 'sun' | 'window' | 'sill' | 'fire' | 'light' | 'rug' | 'stroll' | 'bed' | 'hello' | 'sniff' | 'call' | 'follow' | 'aside';

/** Somewhere it wants to be. */
export type Goal = {
  why: Why;
  at: Place;
  /** What it lies on there, if that is not the floor. */
  on: string;
  /** Where it jumps up from, then. */
  floor?: { x: number; z: number };
  /** It looks to this side: 1 is to the left, -1 to the right, 0 whichever way it came. */
  side: 1 | -1 | 0;
  doing: Doing;
  lying: Lying;
  /** How much it likes it there. */
  odds: number;
};

export type World = {
  room: Room;
  shell: Shell;
  /** Everything that is in the room now, as it is drawn (model.ts, layOut). */
  placed: readonly Placed[];
  home: Place & { on: string };
  hour: Lighting;
  /** There are walls, and with them the light of the window on the floor. */
  inside: boolean;
  /** It can get up on a window sill. */
  climbs: boolean;
  /** The x in the middle of the picture, and how much of the room can be seen to each side of it at the front. */
  look: number;
  half: number;
  /** Only the small window on the Me tab: then it stays near home. */
  small: boolean;
};

/** From its middle to the tip of its nose, and how wide it is when it lies there. */
const NOSE = 66;
const WIDE = 146;
/** The front of the floor, where it comes to say hello. */
const FRONT = 284;

/** What is in its way, and what it can get up on. */
export function fieldOf(w: World): Field {
  const here = new Set(w.placed.map(p => p.key));
  return fieldFor(w.room, PAL_KEY, w.shell, key => here.has(key));
}

const wideHand = (w: World): Hand => ({ ...handOf(w.room, PAL_KEY), foot: WIDE });

/** The nearest free place on the floor to where it would like to be. Nothing, when that is somewhere else altogether. */
function free(w: World, field: Field, x: number, z: number, give = 46): Place | null {
  const spot = floorSpot(wideHand(w), field, x, z);
  return farFrom({ x, z }, spot) <= give && !crowded(wideHand(w), field, spot) ? { x: spot.x, z: spot.z, up: 0 } : null;
}

/** Beside a thing, its nose to it, on the side it can get to: first the one it comes from. */
function beside(w: World, field: Field, t: { x: number; z: number; foot: number }, from: Place, gap: number, dz = 5): { at: Place; side: 1 | -1 } | null {
  const sides: (1 | -1)[] = from.x >= t.x ? [1, -1] : [-1, 1];
  for (const side of sides) {
    const at = free(w, field, t.x + side * (t.foot / 2 + NOSE + gap), Math.min(STAGE.depth - 4, t.z + dz), 24);
    if (at) return { at, side };
  }
  return null;
}

/** On top of something: where its feet are then, and where it jumps up from. */
function onto(w: World, ledge: Ledge, at = 0, back = 0.4): { at: Place; floor: { x: number; z: number } } {
  const spot: Spot = ledgeSpot(handOf(w.room, PAL_KEY), ledge, at, -ledge.d * back);
  const wall = ledge.Y < STAGE.backY;
  const z = wall ? 0 : ledge.Y - STAGE.backY;
  const x = spot.X + spot.dx;
  const up = spot.dy + (wall ? (STAGE.backY - spot.Y) / spot.s : 0);
  // from in front of it, or from behind when it stands at the very front
  const before = z + 24;
  return { at: { x, z, up }, floor: { x, z: wall ? 34 : before <= STAGE.depth ? before : Math.max(20, z - 60) } };
}

const BEDS = ['palbed', 'pillowpile', 'cushion', 'rocker'];
/** The best bed there is: its own, or else something soft. */
export function bedIn(w: World, field: Field): Goal | null {
  const soft = field.ledges.filter(l => l.pal && !l.taken.length).sort((a, b) => BEDS.indexOf(a.key) - BEDS.indexOf(b.key));
  const bed = soft[0];
  if (!bed) return null;
  return { why: 'bed', ...onto(w, bed), on: bed.key, side: 0, doing: 'yawn', lying: 'sleep', odds: 1 };
}

const isLit = (w: World, key: string) => w.room.things[key]?.lit !== false;
/** Everything that burns and is lit, the fire first. */
const burning = (w: World, tones: readonly string[]) => w.placed.filter(p => p.key !== PAL_KEY && tones.includes(sizeOf(p.key).glow?.tone ?? '') && isLit(w, p.key));

/** How the light of the window lies on the floor (light.tsx, SUN): how far it reaches, and how far it leans to the side. */
const SUN: Record<Lighting, { slant: number; long: number } | null> = {
  morning: { slant: 74, long: 168 }, afternoon: { slant: 34, long: 118 }, sunset: { slant: 112, long: 208 }, night: null,
};

/** Home, as it is now: where somebody put it, or beside that when something stands there. */
export function homeIn(w: World, field: Field): Goal {
  const { on, ...at } = w.home;
  const night = w.hour === 'night';
  const base = { why: 'home' as const, side: 0 as const, doing: 'none' as const, lying: night ? 'sleep' as const : 'awake' as const, odds: 3 };
  if (on) {
    const ledge = field.ledges.find(l => l.key === on);
    return { ...base, at, on, floor: ledge ? onto(w, ledge).floor : { x: at.x, z: Math.min(STAGE.depth, at.z + 24) } };
  }
  const hand = handOf(w.room, PAL_KEY);
  const spot = floorSpot(hand, field, at.x, at.z);
  return { ...base, at: at.up > 0 ? at : { x: spot.x, z: spot.z, up: 0 }, on: '' };
}

/** Everywhere it would like to be by day, from where it is now. */
export function goalsIn(w: World, here: Place): Goal[] {
  const field = fieldOf(w);
  const out: Goal[] = [];
  const evening = w.hour === 'sunset' || w.hour === 'night';
  const add = (g: Goal | null | false | undefined) => {
    if (g) out.push(g);
  };

  const pane = w.inside ? w.placed.find(p => p.key === WINDOW) : undefined;
  if (pane) {
    const sun = SUN[w.hour];
    if (sun) {
      // in the middle of the light, if nothing stands there
      const v = 0.52;
      const z = 26 + sun.long * v;
      const at = free(w, field, pane.X + (sun.slant * v * scaleAt(26)) / scaleAt(z), z, 60);
      add(at && { why: 'sun', at, on: '', side: 0, doing: 'none', lying: 'bask', odds: 4 });
    }
    for (const side of [1, -1] as const) {
      const at = free(w, field, pane.X + side * 84, 46, 40);
      if (!at) continue;
      add({ why: 'window', at, on: '', side, doing: 'lookup', lying: 'gaze', odds: 1.6 });
    }
    const sill = w.climbs && field.ledges.find(l => l.key === WINDOW);
    if (sill) add({ why: 'sill', ...onto(w, sill, here.x < pane.X ? -36 : 36, 0), on: WINDOW, side: 0, doing: 'none', lying: 'gaze', odds: 4 });
  } else {
    // outside: to the edge of it, to look at the land
    const at = free(w, field, w.home.x + (luckySide(here) * 110), 40, 80);
    add(at && { why: 'window', at, on: '', side: 0, doing: 'lookup', lying: 'gaze', odds: 2.5 });
  }

  for (const fire of burning(w, ['fire'])) {
    const by = beside(w, field, { x: fire.X + fire.dx, z: fire.depth, foot: fire.shape.foot }, here, 12, 0);
    add(by && { why: 'fire', at: by.at, on: '', side: by.side, doing: 'none', lying: 'doze', odds: evening ? 7 : 3 });
  }
  for (const rug of w.placed) {
    if (rug.layer !== 'flat' || farFrom(w.home, { x: rug.X, z: rug.depth }) < 90) continue;
    const at = free(w, field, rug.X, Math.min(STAGE.depth - 2, rug.depth + 6), 30);
    add(at && { why: 'rug', at, on: '', side: 0, doing: 'none', lying: 'awake', odds: 1.6 });
  }
  for (const [dx, dz] of [[-150, 40], [165, -50], [-210, -70], [230, 56]] as const) {
    const at = free(w, field, w.home.x + dx, Math.min(300, Math.max(70, (w.home.up > 0 ? 190 : w.home.z) + dz)), 70);
    add(at && { why: 'stroll', at, on: '', side: 0, doing: 'none', lying: 'awake', odds: 0.7 });
  }
  return out;
}
const luckySide = (here: Place) => (here.x > 0 ? -1 : 1);

/** Where it can be seen from: what is out of the picture is worth less to go to, nobody would see it. */
export const inSight = (w: World, x: number, z: number, room = 40): boolean => Math.abs(x - w.look) <= w.half / scaleAt(z) - room;

/** When it asks: the day, the minute, how often it has been up, and what it did last. */
export type Asks = { day: number; minute: number; turn: number; last?: Why; /** How many outings since it was home. */ away: number };

/** How far it goes at most when nobody has called it. */
const LEASH = 470;
const SMALL_LEASH = 128;

/** What it does next when nothing has happened. Null: it stays where it is. */
export function nextGoal(w: World, here: Place & { on: string }, asks: Asks): Goal | null {
  const field = fieldOf(w);
  const home = homeIn(w, field);
  const atHome = here.on === home.on && farFrom(here, home.at) < 12;
  if (w.hour === 'night' && !w.small) {
    // to bed, or to the fire, or home, and there it stays
    const bed = nightGoal(w, here);
    return farFrom(here, bed.at) < 12 && here.on === bed.on ? null : bed;
  }
  if (w.hour === 'night') return atHome ? null : home;
  if (!atHome && asks.away >= 2) return home;
  const near = (g: Goal) => farFrom(here, g.at) > 60 && (w.small ? Math.abs(g.at.x - w.home.x) <= SMALL_LEASH && !g.on : Math.abs(g.at.x - here.x) <= LEASH);
  const list = [...goalsIn(w, here), ...(atHome ? [] : [home])]
    .filter(g => (g.why === 'home' || (g.why !== asks.last && near(g))))
    .map(g => ({ g, odds: g.odds * (inSight(w, g.at.x, g.at.z) ? 1 : 0.15) }))
    .filter(({ g }) => g.floor || g.on || wayTo(here, g.at, field.solids, w.shell.floor));
  let at = luck(asks.day, asks.minute, asks.turn) * list.reduce((sum, { odds }) => sum + odds, 0);
  for (const { g, odds } of list) if ((at -= odds) < 0) return g;
  return list[0]?.g ?? null;
}

/** Where it sleeps. */
export function nightGoal(w: World, here: Place): Goal {
  const field = fieldOf(w);
  const bed = bedIn(w, field);
  if (bed) return bed;
  const home = homeIn(w, field);
  const asleep = { on: '', doing: 'yawn' as const, lying: 'sleep' as const, odds: 1 };
  for (const fire of burning(w, ['fire'])) {
    const by = beside(w, field, { x: fire.X + fire.dx, z: fire.depth, foot: fire.shape.foot }, here, 12, 0);
    if (by) return { why: 'fire', at: by.at, side: by.side, ...asleep };
  }
  return { ...home, doing: 'yawn', lying: 'sleep' };
}

/** You have just come in: to the front of the room, a little to the side of the middle, its face to you. */
export function helloGoal(w: World, here: Place): Goal | null {
  const field = fieldOf(w);
  const mine: (1 | -1)[] = here.x >= w.look ? [1, -1] : [-1, 1];
  for (const [side, off] of [[mine[0], 70], [mine[1], 70], [mine[0], 120], [mine[1], 120], [mine[0], 8]] as const) {
    const at = free(w, field, w.look + side * off, FRONT, 40);
    if (at && wayTo(here, at, field.solids, w.shell.floor)) return { why: 'hello', at, on: '', side, doing: 'hello', lying: 'awake', odds: 1 };
  }
  return null;
}

/** Somebody has called it: to there, as near as it gets. */
export function callGoal(w: World, call: { x: number; z: number }): Goal {
  const field = fieldOf(w);
  const spot = floorSpot(wideHand(w), field, call.x, Math.min(STAGE.depth - 4, call.z + 8));
  return { why: 'call', at: { x: spot.x, z: spot.z, up: 0 }, on: '', side: 0, doing: 'hello', lying: 'awake', odds: 1 };
}

/** You look at another part of the room: it comes along. */
export function followGoal(w: World, here: Place): Goal | null {
  const field = fieldOf(w);
  const from: 1 | -1 = here.x >= w.look ? 1 : -1;
  for (const [off, z] of [[60, 236], [-60, 236], [110, 190], [0, 270]] as const) {
    const at = free(w, field, w.look + from * off, z, 60);
    if (at && wayTo(here, at, field.solids, w.shell.floor)) return { why: 'follow', at, on: '', side: 0, doing: 'none', lying: 'awake', odds: 1 };
  }
  return null;
}

/** Something new in the room: it has to be looked at, and sniffed, or lain on. */
export function sniffGoal(w: World, here: Place, key: string): Goal | null {
  const p = w.placed.find(q => q.key === key);
  if (!p || key === PAL_KEY) return null;
  const field = fieldOf(w);
  const night = w.hour === 'night';
  const lying: Lying = night ? 'sleep' : 'awake';
  const base = { why: 'sniff' as const, on: '', lying, odds: 1 };
  const soft = field.ledges.find(l => l.key === key && l.pal && !l.taken.length);
  if (soft) return { ...base, ...onto(w, soft), on: key, side: 0, doing: 'hello' };
  if (p.layer === 'flat') {
    const at = free(w, field, p.X, Math.min(STAGE.depth - 2, p.depth + 8), 60);
    return at && { ...base, at, side: 0, doing: 'sniff' };
  }
  // what it stands on is what its nose comes to
  const root = w.placed.find(q => q.key === p.root) ?? p;
  if (root.shape.place === 'ground') {
    const high = p.key !== root.key && p.dy > 60;
    const by = beside(w, field, { x: root.X, z: root.depth, foot: root.shape.foot }, here, high ? 14 : 2);
    return by && { ...base, at: by.at, side: by.side, doing: high ? 'lookup' : 'sniff' };
  }
  // on the wall, or in the air: from below
  const z = root.shape.place === 'wall' ? 48 : STAGE.beamZ + 26;
  for (const side of here.x >= p.X ? [1, -1] as const : [-1, 1] as const) {
    const at = free(w, field, p.X + p.dx + side * 70, z, 70);
    if (at) return { ...base, at, side, doing: 'lookup' };
  }
  return null;
}

/** Something has been put where it lies: it makes room. */
export function asideGoal(w: World, here: Place & { on: string }): Goal | null {
  if (here.on) return null;
  const field = fieldOf(w);
  const hand = handOf(w.room, PAL_KEY);
  const spot: Spot = { place: 'ground', x: here.x, z: here.z, y: 0, on: '', top: 0, X: here.x, Y: STAGE.backY + here.z, s: scaleAt(here.z), dx: 0, dy: 0 };
  if (!crowded(hand, field, spot)) return null;
  const next = floorSpot(hand, field, here.x, here.z);
  return farFrom(here, next) < 3 ? null : { why: 'aside', at: { x: next.x, z: next.z, up: 0 }, on: '', side: 0, doing: 'none', lying: 'awake', odds: 1 };
}

const SECOND = 1000;
/** How long it stays where it has gone, before it thinks of something else. */
export function stayFor(why: Why | 'start', { day, minute, turn }: Pick<Asks, 'day' | 'minute' | 'turn'>, { night, small }: { night: boolean; small: boolean }): number {
  const k = luck(minute, day, turn + 31);
  const [from, to] = why === 'start' ? (small ? [24, 40] : [9, 14])
    : why === 'hello' ? (night ? [6, 8] : [15, 22])
    : why === 'sniff' || why === 'aside' || why === 'follow' ? [18, 28]
    : why === 'call' ? [24, 36]
    : [38, 66];
  return Math.round((from + (to - from) * k) * SECOND * (small && why !== 'start' ? 1.5 : 1));
}

/* ------------------------------ round the furniture ------------------------------ */

/** Half of the room it needs to pass something, and how close before and behind it. */
const BODY = 44;
const BEFORE = 12;
const BEHIND = 5;
type Block = { x0: number; x1: number; z0: number; z1: number };

/** Does the straight way from a to b go through it? */
function through(a: { x: number; z: number }, b: { x: number; z: number }, r: Block): boolean {
  let t0 = 0;
  let t1 = 1;
  const clip = (d: number, lo: number, hi: number) => {
    // (d: how far it goes that way, lo and hi: how far off the two edges are)
    if (Math.abs(d) < 1e-9) return lo < 0 && hi > 0;
    const [p, q] = d > 0 ? [lo / d, hi / d] : [hi / d, lo / d];
    t0 = Math.max(t0, p);
    t1 = Math.min(t1, q);
    return t0 < t1;
  };
  return clip(b.x - a.x, r.x0 - a.x, r.x1 - a.x) && clip(b.z - a.z, r.z0 - a.z, r.z1 - a.z);
}
const inside = (p: { x: number; z: number }, r: Block) => p.x > r.x0 && p.x < r.x1 && p.z > r.z0 && p.z < r.z1;

/** With more than this in the way it does not go there. */
const MOST = 14;

/**
 * The corners of the shortest way round everything that stands between, the last of them the place itself. Null when
 * there is no way, or it would be a maze. What it stands in already, and what it goes right up to, it may walk through.
 */
export function wayTo(from: { x: number; z: number }, to: { x: number; z: number }, solids: readonly Solid[], floor: { x0: number; x1: number }): { x: number; z: number }[] | null {
  const lo = Math.min(from.x, to.x) - 190;
  const hi = Math.max(from.x, to.x) + 190;
  const blocks: Block[] = [];
  for (const o of solids) {
    const r = { x0: o.x - o.foot / 2 - BODY, x1: o.x + o.foot / 2 + BODY, z0: o.z - o.d * scaleAt(o.z) - BEHIND, z1: o.z + BEFORE };
    if (r.x1 < lo || r.x0 > hi || inside(from, r) || inside(to, r)) continue;
    blocks.push(r);
  }
  const clear = (a: { x: number; z: number }, b: { x: number; z: number }) => !blocks.some(r => through(a, b, r));
  const end = { x: to.x, z: to.z };
  if (clear(from, end)) return [end];
  if (blocks.length > MOST) return null;
  const nodes: { x: number; z: number }[] = [end];
  for (const r of blocks) {
    for (const x of [r.x0 - 0.5, r.x1 + 0.5]) {
      for (const z of [r.z0 - 0.5, r.z1 + 0.5]) {
        const p = { x, z };
        if (x >= floor.x0 + 52 && x <= floor.x1 - 52 && z >= 12 && z <= STAGE.depth && !blocks.some(b => inside(p, b))) nodes.push(p);
      }
    }
  }
  // the nearest first, always (Dijkstra): a handful of corners, so a plain list will do
  const far = nodes.map(p => (clear(from, p) ? farFrom(from, p) : Infinity));
  const before = nodes.map(() => -1);
  const done = nodes.map(() => false);
  for (;;) {
    let k = -1;
    for (let i = 0; i < nodes.length; i++) if (!done[i] && far[i] < Infinity && (k < 0 || far[i] < far[k])) k = i;
    if (k < 0) return null;
    if (k === 0) break;
    done[k] = true;
    for (let i = 0; i < nodes.length; i++) {
      if (done[i]) continue;
      const d = far[k] + farFrom(nodes[k], nodes[i]);
      if (d < far[i] && clear(nodes[k], nodes[i])) {
        far[i] = d;
        before[i] = k;
      }
    }
  }
  const way: { x: number; z: number }[] = [];
  for (let i = 0; i >= 0; i = before[i]) way.unshift(nodes[i]);
  return way;
}

/* ------------------------------ one thing after the other ------------------------------ */

/** The clock and the timer it runs by: the real ones, or a test's. */
export type Clock = { now: () => Date; later: (run: () => void, ms: number) => unknown; cancel: (id: never) => void };
const REAL: Clock = { now: () => new Date(), later: (run, ms) => setTimeout(run, ms), cancel: id => clearTimeout(id) };

export type Mind = {
  /** The room is in front and nobody is decorating. `entered`: somebody has just come in. */
  start: (entered: boolean) => void;
  /** Nothing is waiting any more, and nobody goes anywhere. */
  stop: () => void;
  /** Something has been put down. It is looked at as soon as there is time. */
  news: (key: string) => void;
  /** Somebody wants it there, now. */
  call: (at: { x: number; z: number }) => void;
  /** Somebody looks at another part of the room, or something in it has changed. */
  changed: () => void;
};

type Mindful = {
  world: () => World;
  /** Where it is, and on what. */
  here: () => Place & { on: string };
  /** Sends it there. Gives how long that takes, all in all, or 0 when it does not go. */
  go: (goal: Goal) => number;
  clock?: Clock;
};

/** How often it has been up since the app was opened, so that it does not do the same again when you come back. */
let turn = 0;
/** After this long it notices that you look somewhere else, that there is something new, that you are there. */
const NOTICE = { follow: 2600, news: 550, hello: 650, call: 60, aside: 200 };

/**
 * What it has in mind: one timer, asleep for most of a minute at a time, and none at all once it is stopped. What happens
 * to it goes first: a call, then something new, then you, and only then its own ideas.
 */
export function palMind({ world, here, go, clock = REAL }: Mindful): Mind {
  let timer: unknown = null;
  let running = false;
  let busyUntil = 0;
  /** When it wants to get up by itself. */
  let due = 0;
  let last: Why | undefined;
  let away = 0;
  let wanted: { x: number; z: number } | null = null;
  let fresh: string | null = null;
  let guest = false;
  const now = () => clock.now().getTime();
  const when = () => {
    const at = clock.now();
    return { day: Math.floor((at.getTime() - at.getTimezoneOffset() * 60_000) / 86_400_000), minute: at.getHours() * 60 + at.getMinutes(), turn };
  };
  const wake = (ms: number) => {
    if (timer !== null) clock.cancel(timer as never);
    timer = running ? clock.later(() => {
      timer = null;
      think();
    }, Math.max(0, Math.round(ms))) : null;
  };
  const restFor = (why: Why | 'start') => {
    const w = world();
    due = Math.max(now(), busyUntil) + stayFor(why, when(), { night: w.hour === 'night', small: w.small });
  };
  /** Waits for what comes next: the end of this outing, something that has happened, or its own time. */
  const wait = () => {
    const t = now();
    if (t < busyUntil) return wake(busyUntil - t);
    if (wanted) return wake(NOTICE.call);
    if (fresh) return wake(NOTICE.news);
    if (guest) return wake(NOTICE.hello);
    const w = world();
    const at = here();
    if (asideGoal(w, at)) return wake(NOTICE.aside);
    if (!w.small && !inSight(w, at.x, at.z, -20) && !(w.hour === 'night' && last === 'bed')) return wake(Math.min(NOTICE.follow, Math.max(0, due - t)));
    return wake(due - t);
  };
  const off = (goal: Goal | null): boolean => {
    const ms = goal ? go(goal) : 0;
    if (!goal || !ms) return false;
    turn += 1;
    last = goal.why;
    away = goal.why === 'home' ? 0 : away + 1;
    busyUntil = now() + ms;
    restFor(goal.why);
    return true;
  };
  const think = () => {
    if (!running) return;
    const t = now();
    if (t < busyUntil) return wait();
    const w = world();
    const at = here();
    if (wanted) {
      const goal = callGoal(w, wanted);
      wanted = null;
      off(goal);
      return wait();
    }
    if (fresh) {
      const key = fresh;
      fresh = null;
      guest = false;
      if (off(sniffGoal(w, at, key))) return wait();
    }
    if (guest) {
      guest = false;
      if (off(helloGoal(w, at))) return wait();
    }
    if (off(asideGoal(w, at))) return wait();
    if (!w.small && !inSight(w, at.x, at.z, -20) && !(w.hour === 'night' && last === 'bed') && off(followGoal(w, at))) return wait();
    if (t + 30 < due) return wait();
    if (!off(nextGoal(w, at, { ...when(), last, away }))) restFor('home');
    return wait();
  };
  return {
    start(entered) {
      if (running) return;
      running = true;
      busyUntil = 0;
      guest = entered;
      last = undefined;
      away = 0;
      restFor('start');
      wait();
    },
    stop() {
      running = false;
      busyUntil = 0;
      wanted = null;
      guest = false;
      if (timer !== null) clock.cancel(timer as never);
      timer = null;
    },
    news(key) {
      fresh = key;
      if (running) wait();
    },
    call(at) {
      if (!running) return;
      wanted = at;
      busyUntil = 0;
      wake(NOTICE.call);
    },
    changed() {
      if (running) wait();
    },
  };
}
