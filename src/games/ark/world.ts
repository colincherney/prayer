// Everything that moves in Ark Stack, as plain numbers: the dove going to and fro, what is falling, how the pile rocks,
// where the camera is, and who is bobbing about in the water. There is no drawing in here, so the tests can play whole
// games. step() moves it all on to the time it is given and tap() lets go of whoever is hanging; what a landing does
// to the pile is decided in rules.ts.
//
// It runs on the UI thread, once per frame (Scene.tsx), so every function is a worklet, and is written above the ones
// that use it (a worklet takes along what it needs at the moment it is made).
//
// Lengths are in the game's own units: a phone is about 310 of them across, and the same game is played on every
// screen. Heights go up from the surface of the water, which is 0. Turns are in degrees, clockwise.

import type { Level } from '../level';
import { FEEL, land, newPile, type Pile, reachFor, snugFor } from './rules';

/** How many pals exist at once: one waiting, one on the string, and the last twelve to be dropped. */
export const SLOTS = 14;
/** How much water there is under the boat while you play. */
export const WATER = 130;
/** The boat's roof, where the first one stands: its height, and half its width. */
export const ROOF = 62;
const ROOF_HALF = 44;
/** How far the dove goes to each side. */
export const GLIDE = 126;
/** From the top of a pal's head up to the dove. */
export const STRING = 17;
/** The top of the pile is kept at least this far under the feet of the one hanging. */
const ROOM = 124;
const GRAVITY = 2300;
/** Those that tumble come down more gently than those that are dropped. */
const LOOSE = 0.62;
/** How far the top of a tall pile goes to the side, at the worst of its lean and the worst of its sway. */
const LEAN = 36;
const SWAY = 20;
/** One sway, there and back. */
const ROCK = (2 * Math.PI) / 2.7;
/** A gust of wind (on Hard): how hard it leans on a tall pile, when it gets to it, and for how long. It crosses the screen in GUSTING. */
const GUST = 120;
const GUST_FROM = 0.2;
const GUST_FOR = 0.6;
export const GUSTING = 1;
/** Only this many at the top of a pile bend with it. */
const BENDY = 11;
/** The longest fall at the end. From higher up, the middle of the way down is left out. */
const LONG = 900;
/** Splashes that can be seen at the same time. */
export const SPLASHES = 5;
/** The next one is there this long after the last has landed, which has the eye to itself until then. */
export const READY = 0.2;
/** How long everybody waves at the end. */
const WAVING = 2;
/** With nobody playing for this long, the dove has a rest. Where it waits anyway (a screen reader is on), it only needs to have got there. */
const REST = 30;
const SETTLED = 4;
/** When there is nothing more to see, time itself runs down, so that nothing stops in mid-air. This long, and this long to get going again. */
const RUN_DOWN = 0.9;
const RUN_UP = 0.35;

/** Places in the water, nearest the boat first: how far to the side, and how far towards you. One for each that can be there. */
export const SPOTS: readonly (readonly [number, number])[] = [
  [-116, 8], [116, 10], [-104, 66], [104, 64], [-35, 62], [36, 68], [-70, 122], [72, 118], [0, 126], [-106, 178], [106, 174], [-35, 182], [36, 178],
];

/** A pal, as far as the moving goes. */
export type Body = { rise: number; half: number };

export type Mate = {
  /** Which drop of this game it is, counted from 0. */
  k: number;
  at: 'wait' | 'hang' | 'fall' | 'stand' | 'slip' | 'afloat';
  /** Seconds since that began. */
  t: number;
  /** In the pile: how many up it stands, how high its feet are above the roof, and its place from side to side. */
  level: number;
  up: number;
  own: number;
  /** What is left of a shuffle towards its place, and of the wobble it landed with. */
  off: number;
  wob: number;
  /** Loose in the air: its middle, and how fast it goes and turns. */
  cx: number;
  cy: number;
  vx: number;
  vy: number;
  vr: number;
  /** Its place in the water (SPOTS). */
  spot: number;
  /** Where to draw it: its feet (or, in the water, its waist), its turn, its squash, and how much of it can be seen. */
  x: number;
  y: number;
  r: number;
  sx: number;
  sy: number;
  o: number;
  /** Its eyes are happily shut while this is more than 0. */
  glad: number;
};

/** What the screen wants to hear about: who did what. */
export type News =
  /** still, asleep: nothing moves any more, at the end of a game or because nobody is playing. */
  | { kind: 'begun' | 'tipped' | 'still' | 'asleep' | 'gust' }
  /** A new one is on the string: drop number `turn`. */
  | { kind: 'next'; turn: number }
  | { kind: 'over'; score: number; level: Level }
  | { kind: 'landed'; how: 'snug' | 'held' | 'slid'; pile: Pile; level: Level }
  | { kind: 'plop'; k: number; spot: number }
  /** For a screen reader: how far off the middle the next one hangs (within 1 it holds), and whether the dove can still move over. */
  | { kind: 'hangs'; off: number; snug: boolean; stuck: boolean };

/** What the world is told about the phone it is on, and who is playing. */
export type Setting = {
  /** How tall the screen is, and how far down it the feet of the one hanging are, at first and once under way. */
  tall: number;
  hangFirst: number;
  hangPlay: number;
  /** How much of the foot of the screen is water once everybody is in it. */
  sea: number;
  /** Reduced motion: nothing sways, squashes or tumbles. */
  calm: boolean;
  /** A screen reader is on: the dove waits in one place until it is asked to move. */
  steady: boolean;
  /** A game that has begun keeps the level it began with. */
  level: Level;
};

export type World = Setting & {
  /** How far down the screen the feet of the one hanging are just now. */
  hang: number;
  bodies: readonly Body[];
  order: readonly number[];
  /** Seconds played, the clock at the last step, and seconds since the last tap. */
  t: number;
  clock: number;
  idle: number;
  /** How fast time goes: 1 while there is something to see, and down to 0 when everything comes to rest. */
  flow: number;
  /** play: pals are dropped. tipping: the last one has gone wrong. swim: everybody is on the way in. done: all in. */
  stage: 'play' | 'tipping' | 'swim' | 'done';
  /** Seconds since that began. */
  staged: number;
  begun: boolean;
  told: boolean;
  pile: Pile;
  /** The newest drop: the one hanging, falling, or last to go. */
  turn: number;
  /** The dove: how far round its loop, its place and speed across the screen, which way it faces, and how far home. */
  loop: number;
  pace: number;
  x: number;
  vx: number;
  facing: number;
  birdX: number;
  birdY: number;
  birdR: number;
  home: number;
  /** For a steady dove: how far off the top of the pile it waits, and how many times it has moved over with this one. */
  goal: number;
  moved: number;
  seed: number;
  mates: Mate[];
  /** The pile: its height above the roof, the one on top (its place and half its width), and how many it bends as. */
  high: number;
  top: number;
  topHalf: number;
  crown: number;
  /** How far its top is bent to the side, and how fast that is changing. */
  bend: number;
  push: number;
  since: number;
  cheer: number;
  /** The last gust of wind: seconds since it began, which way it went and how high. And when the next one is due. */
  gustT: number;
  gustWay: number;
  gustY: number;
  gustAt: number;
  /** The boat: pushed down by who is on it, riding the swell, and tipped to the side the pile leans. */
  dip: number;
  dipV: number;
  ride: number;
  tilt: number;
  /** The camera: how high, how fast, and how far to the side. `skip` is height left out of a very long fall. */
  cam: number;
  camV: number;
  side: number;
  skip: number;
  skipped: number;
  /** The last snug landing, for the hearts: seconds since, and where. */
  heartT: number;
  heartX: number;
  heartY: number;
  splashes: { t: number; x: number; y: number }[];
  plop: number;
  /** Under reduced motion the scene fades to the water instead of falling to it: 0 is clear, 1 is covered. */
  veil: number;
  /** What happened in the last step, and what happened since it (at the start, and between two frames). */
  news: News[];
  early: News[];
};

function clamp(v: number, low: number, high: number): number {
  'worklet';
  return v < low ? low : v > high ? high : v;
}

/** To and fro: a steady glide with a soft turn at each end. 0 is the middle going right; 1 is there again. */
export function glide(p: number): number {
  'worklet';
  return Math.asin(0.94 * Math.sin(2 * Math.PI * p)) / 1.22263;
}

function newMate(k: number): Mate {
  'worklet';
  return { k, at: 'wait', t: 0, level: 0, up: 0, own: 0, off: 0, wob: 0, cx: 0, cy: 0, vx: 0, vy: 0, vr: 0, spot: -1, x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 0, glad: 0 };
}

function bodyOf(w: World, k: number): Body {
  'worklet';
  return w.bodies[w.order[k % w.order.length]];
}

/** How far the pile's bend carries the one standing `level` up. */
function bentAt(w: World, level: number): number {
  'worklet';
  const still = Math.max(0, w.crown - BENDY);
  const u = Math.max(0, level - still) / Math.max(1, w.crown - still);
  return w.bend * Math.pow(u, 1.5);
}

/** Where the middle of the top of the pile is, from side to side. */
export function topX(w: World): number {
  'worklet';
  return w.pile.aboard === 0 ? 0 : w.top + bentAt(w, w.pile.aboard);
}

/** How high the next one lands. */
export function topY(w: World): number {
  'worklet';
  return ROOF + w.ride + w.high;
}

/** The height, above the water, of a place this far down the screen. */
function heightAt(w: World, down: number): number {
  'worklet';
  return w.cam + w.tall - WATER - down;
}

/** How far off the middle the next one may land and hold. */
export function reachNow(w: World): number {
  'worklet';
  return reachFor(w.pile.aboard === 0 ? ROOF_HALF : w.topHalf, bodyOf(w, w.turn).half, w.pile.aboard, w.level);
}

/** A number from 0 to 1: always the same ones, in the same order, from the same seed. */
function chance(w: World): number {
  'worklet';
  w.seed = (w.seed * 16807) % 2147483647;
  return w.seed / 2147483647;
}

/** The steady dove picks a new place to wait: often good, sometimes not, and never the same twice. */
function roam(w: World): void {
  'worklet';
  const r = chance(w);
  const reach = reachNow(w);
  const places = [0, 0.15, -0.15, 0.6, -0.6, 0.9, -0.9, 1.7, -1.7, 2.6, -2.6];
  let off = places[Math.floor(r * places.length)] * reach;
  if (Math.abs(off - w.goal) < reach * 0.1) off = Math.abs(off) < reach * 0.2 ? reach * 0.6 : -off;
  w.goal = off;
  const moves = FEEL[w.level].moves;
  w.news.push({ kind: 'hangs', off: off / reach, snug: Math.abs(off) <= snugFor(reach), stuck: moves > 0 && w.moved >= moves });
}

/** The next pal is on the string, and the one after it gets ready where nobody can see. */
function bringNext(w: World): void {
  'worklet';
  w.turn += 1;
  const m = w.mates[w.turn % SLOTS].k === w.turn ? w.mates[w.turn % SLOTS] : newMate(w.turn);
  m.at = 'hang';
  m.t = 0;
  w.mates[w.turn % SLOTS] = m;
  w.mates[(w.turn + 1) % SLOTS] = newMate(w.turn + 1);
  w.news.push({ kind: 'next', turn: w.turn });
  w.moved = 0;
  if (w.steady) roam(w);
}

export function newWorld(s: Setting, bodies: readonly Body[], order: readonly number[], seed: number): World {
  'worklet';
  const w: World = {
    ...s, calm: s.calm || s.steady, hang: s.hangFirst, bodies, order,
    t: 0, clock: -1, idle: 0, flow: 1, stage: 'play', staged: 0, begun: false, told: false, pile: newPile(s.level), turn: -1,
    loop: 0.2, pace: newPile(s.level).pace, x: 0, vx: 0, facing: 1, birdX: 0, birdY: 0, birdR: 0, home: 0, goal: 0, moved: 0, seed: (Math.abs(Math.floor(seed)) % 2147483646) + 1,
    mates: [], high: 0, top: 0, topHalf: ROOF_HALF, crown: 0, bend: 0, push: 0, since: 9, cheer: 9, gustT: 9, gustWay: 1, gustY: 0, gustAt: 0, dip: 0, dipV: 0, ride: 0, tilt: 0,
    cam: 0, camV: 0, side: 0, skip: 0, skipped: 0, heartT: 9, heartX: 0, heartY: 0, splashes: [], plop: 0, veil: 0, news: [], early: [],
  };
  for (let i = 0; i < SLOTS; i++) w.mates.push(newMate(i - SLOTS));
  for (let i = 0; i < SPLASHES; i++) w.splashes.push({ t: 9, x: 0, y: 0 });
  w.mates[0] = newMate(0);
  bringNext(w);
  w.x = w.steady ? w.goal : GLIDE * glide(w.loop);
  w.early = w.news;
  w.news = [];
  return w;
}

/** Into the water: a splash, and a free place to float. */
function plop(w: World, m: Mate): void {
  'worklet';
  let best = -1;
  let near = 1e9;
  for (let s = 0; s < SPOTS.length; s++) {
    let taken = false;
    for (let i = 0; i < SLOTS; i++) if (w.mates[i] !== m && w.mates[i].at === 'afloat' && w.mates[i].spot === s) taken = true;
    const away = Math.abs(SPOTS[s][0] - m.cx) + s * 14;
    if (!taken && away < near) {
      near = away;
      best = s;
    }
  }
  m.at = 'afloat';
  m.t = 0;
  m.spot = Math.max(0, best);
  m.cx = clamp(m.cx, w.side - 160, w.side + 160);
  // While the water is out of sight, the splash comes up over the foot of the screen.
  const unseen = w.stage === 'play' || w.stage === 'tipping' ? Math.max(0, w.cam - WATER) : 0;
  w.splashes[w.plop % SPLASHES] = { t: 0, x: m.cx, y: unseen };
  w.plop += 1;
  w.news.push({ kind: 'plop', k: m.k, spot: m.spot });
}

/** The one falling has come down as far as the top of the pile. */
function arrive(w: World, m: Mate): void {
  'worklet';
  const body = bodyOf(w, m.k);
  const below = w.pile.aboard === 0 ? ROOF_HALF : w.topHalf;
  const at = topX(w);
  const off = m.cx - at;
  const reach = reachFor(below, body.half, w.pile.aboard, w.level);
  const was = w.pile;
  const landing = land(was, off, reach, w.level);
  const far = Math.min(1, Math.abs(off) / reach);
  w.pile = landing.pile;
  m.t = 0;
  if (landing.how === 'slid') {
    const way = off < 0 ? -1 : 1;
    const bumps = Math.abs(off) < (below + body.half) * 0.9;
    m.at = 'slip';
    m.vx = way * (bumps ? 105 : 46);
    if (bumps) m.vy = 170;
    m.vr = way * (bumps ? 290 : 110);
    if (bumps && !w.calm) w.push += way * 22;
  } else {
    const level = was.aboard + 1;
    const base = was.aboard === 0 ? 0 : w.top;
    const here = m.cx - bentAt(w, level);
    m.at = 'stand';
    m.level = level;
    m.up = w.high;
    // Snug ones settle straight above the one below. The others shuffle nearer, until they have something to stand on.
    const rim = below * 0.5 + 4;
    m.own = landing.how === 'snug' ? base : base + clamp((here - base) * 0.6, -rim, rim);
    m.off = here - m.own;
    m.wob = landing.how === 'snug' ? 0 : landing.side * far * 9;
    m.glad = 0.8;
    w.top = m.own;
    w.topHalf = body.half;
    if (!w.calm) {
      w.push = landing.how === 'snug' ? w.push * 0.5 : w.push + landing.side * far * 60;
      w.dipV -= 70 * Math.min(1, 3 / level);
    }
    w.since = 0;
    if (landing.how === 'snug') {
      w.heartT = 0;
      w.heartX = m.cx;
      w.heartY = ROOF + w.high + body.rise;
    }
    w.high += body.rise;
    if (level % 10 === 0) w.cheer = 0;
  }
  w.news.push({ kind: 'landed', how: landing.how, pile: landing.pile, level: w.level });
  if (w.pile.over === '') bringNext(w);
  else {
    w.stage = 'tipping';
    w.staged = 0;
  }
}

/** Over it goes: whoever is still standing comes loose and lands in the water to that side, the top ones furthest out. */
function tip(w: World): void {
  'worklet';
  const way = w.pile.lean < 0 || (w.pile.lean === 0 && w.bend < 0) ? -1 : 1;
  const skip = w.calm ? 0 : Math.max(0, w.cam - LONG);
  w.cam -= skip;
  w.skip = skip;
  w.skipped = skip;
  w.stage = 'swim';
  w.staged = 0;
  for (let i = 0; i < SLOTS; i++) {
    const m = w.mates[i];
    if (m.at !== 'stand') continue;
    const u = clamp((m.level - w.pile.aboard + BENDY) / BENDY, 0, 1);
    const body = bodyOf(w, m.k);
    m.at = 'slip';
    m.t = 0;
    m.cx = m.x;
    m.cy = m.y - skip + body.rise / 2;
    m.vy = 40 + 150 * u + ((m.k * 53) % 60);
    m.vr = way * (90 + 160 * u) + ((m.k * 71) % 120) - 60;
    const drop = GRAVITY * LOOSE;
    const secs = (m.vy + Math.sqrt(m.vy * m.vy + 2 * drop * m.cy)) / drop;
    m.vx = (way * (20 + 100 * u) + ((m.k * 37) % 40) - 20 - m.cx) / secs;
  }
  w.news.push({ kind: 'tipped' });
}

function moveDove(w: World, dt: number): void {
  'worklet';
  const was = w.x;
  if (w.stage === 'swim' || w.stage === 'done') {
    // It has nothing left to carry. It comes down and sits on the roof.
    w.home = w.calm ? (w.staged < 0.35 ? 0 : 1) : Math.min(1, w.home + dt / 1.5);
    return;
  }
  if (w.steady) {
    w.x += (topX(w) - w.side + w.goal - w.x) * Math.min(1, dt * 7);
    return;
  }
  w.pace += (w.pile.pace * (w.calm ? 1.5 : 1) - w.pace) * Math.min(1, dt * 2);
  w.loop = (w.loop + dt / w.pace) % 1;
  w.x = GLIDE * glide(w.loop);
  if (dt > 0) w.vx = (w.x - was) / dt;
  w.facing = clamp(w.facing + (w.vx > 0 ? 1 : -1) * dt * 14, -1, 1);
}

/** Now and then, on Hard: a gust of wind, once there is something for it to rock. */
function blow(w: World, dt: number): void {
  'worklet';
  w.gustT += dt;
  const every = w.calm ? 0 : FEEL[w.level].gusts;
  if (every === 0 || w.stage !== 'play' || w.pile.aboard < 2 || w.t < w.gustAt) return;
  const waited = w.gustAt > 0;
  w.gustAt = w.t + every * (waited ? 0.75 + 0.5 * chance(w) : 0.3);
  if (!waited) return;
  w.gustT = 0;
  w.gustWay = chance(w) < 0.5 ? -1 : 1;
  w.gustY = topY(w);
  w.news.push({ kind: 'gust' });
}

/** The pile leans where the rules say, and rocks about that, no wider and no less than they say. */
function rock(w: World, dt: number): void {
  'worklet';
  const short = Math.min(1, w.pile.aboard / 5);
  const over = w.stage === 'tipping' && w.pile.over === 'topple' ? 1.7 : 1;
  const rest = w.pile.lean * LEAN * short * over;
  w.crown += (w.pile.aboard - w.crown) * Math.min(1, dt * 7);
  if (w.calm) {
    w.bend += (rest - w.bend) * Math.min(1, dt * 6);
    return;
  }
  const wide = w.pile.sway * SWAY * short;
  const gone = w.bend - rest;
  const now = Math.sqrt(gone * gone + (w.push / ROCK) * (w.push / ROCK));
  const calmed = 1.8 * clamp((now - wide) / 6, -1, 1);
  // a breath of wind, so that a tall pile never stands quite still
  const breeze = wide > 0 ? 14 * Math.sin(w.t * 0.9) : 0;
  const blown = (w.gustT - GUST_FROM) / GUST_FOR;
  const gust = blown > 0 && blown < 1 ? w.gustWay * GUST * short * Math.sin(Math.PI * blown) : 0;
  w.push += (breeze + gust - ROCK * ROCK * gone - calmed * w.push) * dt;
  w.bend += w.push * dt;
}

function rideWater(w: World, dt: number): void {
  'worklet';
  const sits = w.stage === 'play' || w.stage === 'tipping' ? -Math.min(8, w.pile.aboard * 1.1) : 0;
  w.dipV += ((sits - w.dip) * 70 - w.dipV * 7) * dt;
  w.dip += w.dipV * dt;
  w.ride = w.calm ? sits : w.dip + 1.6 * Math.sin(w.t * 1.35);
  const heel = w.stage === 'play' || w.stage === 'tipping' ? w.pile.lean * 6 * Math.min(1, w.pile.aboard / 3) + w.bend * 0.05 : 0;
  w.tilt += (heel + (w.calm ? 0 : 0.9 * Math.sin(w.t * 1.35 + 1)) - w.tilt) * Math.min(1, dt * 4);
}

function moveCamera(w: World, dt: number): void {
  'worklet';
  const play = w.stage === 'play' || w.stage === 'tipping';
  const goal = play ? Math.max(0, ROOF + w.high - (w.tall - WATER - w.hangPlay - ROOM)) : WATER - w.sea;
  const aside = play ? w.top * Math.min(1, w.pile.aboard / 6) : 0;
  if (!play && w.calm) {
    // Cover, move, uncover.
    w.veil = w.staged < 0.35 ? w.staged / 0.35 : Math.max(0, 1 - (w.staged - 0.5) / 0.4);
    if (w.staged < 0.35) return;
    w.cam = goal;
    w.side = 0;
    w.skipped = 0;
    return;
  }
  const quick = play ? 5 : 3.6;
  w.camV += (quick * quick * (goal - w.cam) - 2 * quick * w.camV) * dt;
  w.cam += w.camV * dt;
  w.side += (aside - w.side) * Math.min(1, dt * (play ? 1.6 : 3));
  if (w.skip > 0) w.skipped = w.skip * clamp((w.cam - goal) / (LONG - goal), 0, 1);
  w.hang += ((w.begun ? w.hangPlay : w.hangFirst) - w.hang) * Math.min(1, dt * 3);
}

/** One pal, moved on and given its place on the screen. `sunk` is how far those under it are squashed just now. */
function moveMate(w: World, m: Mate, dt: number, sunk: number): number {
  'worklet';
  const body = bodyOf(w, m.k);
  m.t += dt;
  m.glad = Math.max(0, m.glad - dt);

  if (m.at === 'hang') {
    const age = Math.max(0, m.t - READY);
    const pop = w.calm ? Math.min(1, age * 6) : 1 - Math.exp(-13 * age) * Math.cos(15 * age);
    m.r = w.calm ? 0 : clamp((w.vx / 190) * 6, -8, 8);
    m.cx = w.side + w.x;
    m.y = heightAt(w, w.hang);
    m.x = m.cx - Math.sin((m.r * Math.PI) / 180) * (body.rise / 2);
    m.sx = m.sy = w.calm ? 1 : pop;
    m.o = w.calm ? pop : 1;
    return sunk;
  }

  if (m.at === 'fall') {
    m.vy -= GRAVITY * dt;
    m.y += m.vy * dt;
    m.r *= Math.exp(-9 * dt);
    m.x = m.cx - Math.sin((m.r * Math.PI) / 180) * (body.rise / 2);
    m.sx = m.sy = m.o = 1;
    m.cy = m.y + body.rise / 2;
    // (only how low it is now counts: the boat may have bobbed up past it since the last frame)
    const ground = topY(w);
    if (m.y <= ground) {
      m.y = ground;
      m.cy = ground + body.rise / 2;
      arrive(w, m);
    }
    return sunk;
  }

  if (m.at === 'stand') {
    const under = w.pile.aboard - m.level;
    const after = w.since - under * 0.035;
    const squash = w.calm || after <= 0 ? 0 : (under === 0 ? 0.36 : 0.13 * Math.pow(0.62, under)) * Math.sin(24 * after) * Math.exp(-9 * after);
    const joy = w.cheer - Math.min(BENDY, under) * 0.05;
    const hop = w.calm || joy <= 0 || joy >= 0.36 ? 0 : 11 * Math.sin((Math.PI * joy) / 0.36);
    const lean = ((w.bend * 1.5) / (BENDY * 48)) * (180 / Math.PI) * clamp(m.level / Math.max(1, w.crown), 0, 1);
    m.off *= Math.exp(-(m.wob === 0 ? 14 : 5) * dt);
    m.x = m.own + m.off + bentAt(w, m.level);
    m.y = ROOF + w.ride + m.up + sunk + hop;
    m.r = lean + (w.calm ? 0 : m.wob * Math.cos(15 * m.t) * Math.exp(-4.5 * m.t));
    m.sy = 1 - squash;
    m.sx = 1 + squash * 0.7;
    // those that have sunk below the foot of the screen are not drawn
    m.o = m.y + body.rise + 20 < w.cam - WATER ? 0 : 1;
    return sunk - body.rise * squash;
  }

  if (m.at === 'slip') {
    if (w.calm) {
      // No tumbling: it fades from where it was, and turns up in the water.
      m.o = Math.max(0, m.o - dt * 3);
      if (m.o === 0) plop(w, m);
      return sunk;
    }
    m.vy -= GRAVITY * LOOSE * dt;
    m.cx += m.vx * dt;
    m.cy += m.vy * dt;
    m.r += m.vr * dt;
    const turn = (m.r * Math.PI) / 180;
    m.x = m.cx - Math.sin(turn) * (body.rise / 2);
    m.y = m.cy - Math.cos(turn) * (body.rise / 2);
    m.sx = m.sy = m.o = 1;
    const gone = w.stage === 'play' || w.stage === 'tipping' ? Math.max(body.rise * 0.1, w.cam - WATER - 40) : body.rise * 0.1;
    if (m.vy < 0 && m.cy < gone) plop(w, m);
    return sunk;
  }

  if (m.at === 'afloat') {
    const spot = SPOTS[m.spot];
    const up = m.t - 0.14;
    const waves = w.stage === 'done' && !w.calm ? Math.min(1, w.staged / 0.3) * clamp((WAVING - w.staged) / 0.6, 0, 1) : 0;
    const bob = w.calm ? 0 : Math.sin(w.t * 1.7 + m.k * 2.1);
    m.cx += (spot[0] - m.cx) * Math.min(1, dt * (w.calm ? 99 : 2));
    m.x = m.cx;
    m.y = -spot[1] + (w.calm ? 0 : bob * 1.6 - (up < 0 ? 24 : 24 * Math.exp(-7 * up) * Math.cos(10 * up)));
    m.r = bob * 3 * (1 - waves) + waves * 13 * Math.sin(w.t * 6.2 + m.k * 1.7);
    m.sx = m.sy = 0.86 + spot[1] * 0.0011;
    m.o = w.calm ? Math.min(1, Math.max(0, m.t - (w.stage === 'play' ? 0 : 0.5)) * 3) : up < 0 ? 0 : 1;
    m.glad = 1;
    return sunk;
  }

  m.o = 0;
  return sunk;
}

/** Where the dove is drawn: over the one it carries, or on its way down to sit on the boat. */
function placeDove(w: World): void {
  'worklet';
  const m = w.mates[w.turn % SLOTS];
  const body = bodyOf(w, w.turn);
  const tilt = w.calm ? 0 : clamp((w.vx / 190) * 6, -8, 8);
  const light = m.at === 'hang' ? 0 : 7;
  const x = w.side + w.x + Math.sin((tilt * Math.PI) / 180) * (body.rise / 2 + STRING);
  const y = heightAt(w, w.hang) + body.rise + STRING + light + (w.calm ? 0 : 1.5 * Math.sin(w.t * 5));
  if (w.home <= 0) {
    w.birdX = x;
    w.birdY = y;
    w.birdR = tilt * 0.5;
    return;
  }
  const e = w.home * w.home * (3 - 2 * w.home);
  // Until the boat is back in sight it stays in the middle of the screen.
  const seat = Math.max(ROOF + w.ride, heightAt(w, w.tall * 0.6));
  w.birdX = x + (0 - x) * e;
  w.birdY = y + (seat - y) * e;
  w.birdR = tilt * 0.5 * (1 - e);
}

function tick(w: World, dt: number): void {
  'worklet';
  w.t += dt;
  w.staged += dt;
  w.since += dt;
  w.cheer += dt;
  w.heartT += dt;
  for (let i = 0; i < SPLASHES; i++) w.splashes[i].t += dt;
  moveDove(w, dt);
  blow(w, dt);
  rock(w, dt);
  rideWater(w, dt);
  moveCamera(w, dt);

  // From the oldest up, so that each one in the pile knows how far those under it are squashed.
  let sunk = 0;
  let loose = false;
  for (let k = Math.max(0, w.turn - SLOTS + 2); k <= w.turn; k++) {
    const m = w.mates[k % SLOTS];
    if (m.k !== k) continue;
    sunk = moveMate(w, m, dt, sunk);
    if (m.at === 'slip' || m.at === 'fall') loose = true;
  }
  placeDove(w);

  if (w.stage === 'tipping') {
    // A toppling pile leans past the point of no return first. The third swimmer gets to make a splash first.
    if (w.pile.over === 'topple' ? w.staged > 0.42 : !loose || w.staged > 1.2) tip(w);
  } else if (w.stage === 'swim' && !loose && w.staged > 1.2 && Math.abs(w.cam - (WATER - w.sea)) < 6) {
    w.stage = 'done';
    w.staged = 0;
    w.news.push({ kind: 'over', score: w.pile.aboard, level: w.level });
  }
}

/** Moves the world on to the time `now` (in milliseconds). Hands back a fresh copy of its outside, so that whoever is watching it sees that it changed. */
export function step(before: World, now: number): World {
  'worklet';
  const w: World = { ...before, news: before.early, early: [] };
  const gap = before.clock < 0 ? 0 : now - before.clock;
  w.clock = now;
  // After a pause it goes on from where it was. A slow frame is taken in small steps.
  const time = gap < 0 || gap > 400 ? 1 / 60 : Math.min(gap, 100) / 1000;
  w.idle += time;
  const enough = w.stage === 'done' ? w.staged > WAVING : w.stage === 'play' && w.idle > (w.steady ? SETTLED : REST);
  w.flow = clamp(w.flow + (enough ? -time / RUN_DOWN : time / RUN_UP), 0, 1);
  const parts = Math.max(1, Math.ceil(time / 0.018));
  for (let i = 0; i < parts; i++) tick(w, (time / parts) * w.flow);
  if (w.begun && !w.told) {
    w.told = true;
    w.news.push({ kind: 'begun' });
  }
  // The loop on the screen can stop now: nothing moves any more, until somebody taps.
  if (w.flow === 0 && before.flow > 0) w.news.push({ kind: w.stage === 'done' ? 'still' : 'asleep' });
  return w;
}

/** Somebody is there again: time gets going, and nobody is let go by it. */
export function rouse(before: World): World {
  'worklet';
  return { ...before, idle: 0 };
}

/** Lets go of the one that is hanging, right where it is. */
export function tap(before: World): World {
  'worklet';
  const m = before.mates[before.turn % SLOTS];
  const w: World = { ...before, idle: 0 };
  if (w.stage !== 'play' || m.at !== 'hang' || m.t < READY) return w;
  m.at = 'fall';
  m.t = 0;
  m.vy = -60;
  m.cx = w.steady ? topX(w) + w.goal : w.side + w.x;
  w.begun = true;
  return w;
}

/** The phone was turned, or a setting was changed half-way: the same game goes on, at the level it began with. */
export function refit(before: World, s: Setting): World {
  'worklet';
  const w: World = { ...before, ...s, calm: s.calm || s.steady, level: before.begun ? before.level : s.level, idle: 0, news: [] };
  if (!before.begun) {
    w.hang = w.hangFirst;
    w.pile = newPile(w.level);
  }
  if (w.steady && !before.steady && w.stage === 'play') roam(w);
  w.early = before.early.concat(w.news);
  return w;
}

/** For the steady dove: move somewhere else. */
export function wander(before: World): World {
  'worklet';
  const w: World = { ...before, idle: 0, news: [] };
  const moves = FEEL[w.level].moves;
  if (w.steady && w.stage === 'play' && w.mates[w.turn % SLOTS].at === 'hang' && (moves === 0 || w.moved < moves)) {
    w.moved += 1;
    roam(w);
  }
  w.early = before.early.concat(w.news);
  return w;
}
