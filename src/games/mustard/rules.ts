// Mustard Seed: the rules. A garden bed of sixteen plots, four by four. A move slides everything one way as far as it
// will go, and two of a kind that meet become one of the next kind. Then a new seed is planted in a free plot.
// The sliding and joining is the idea of 2048, which is free and open to all; the growing is the parable's own.
// Easy has a bigger bed, five by five. Hard has a stone in one of its sixteen plots ("some fell upon stony places"):
// nothing can stand there, and nothing can slide past. Each of the three has a garden of its own.
// Nothing here draws anything, and nothing here is left to chance: where the next seed lands comes from a number kept
// with the garden. The tests (tests/games-mustard.test.cjs) run this file as it is.

import { isRecord } from '@/experiments/saved';

import { stream } from '../day';
import type { Level } from '../level';

/** How many plots there are along each side of the bed, and in all of it. (Medium's: see `sideOf` and `roomIn`.) */
export const SIDE = 4;
export const PLOTS = SIDE * SIDE;

/** What a seed grows into, in order. `a` is how it is said in a sentence; `line` is said when the garden is full. */
export const STAGES: readonly { a: string; line: string }[] = [
  { a: 'a seed', line: 'Every tree starts this small.' },
  { a: 'a cracked seed', line: 'It opened up. That is the hard part.' },
  { a: 'a sprout', line: 'Small, green and very brave.' },
  { a: 'a seedling', line: 'Every big tree was one of these once.' },
  { a: 'a leafy stem', line: 'Tall enough to wave at people.' },
  { a: 'a little bush', line: 'A snail could live here for years.' },
  { a: 'a flowering bush', line: 'The bees have already heard about it.' },
  { a: 'a sapling', line: 'It leans on a stick. Some days we all need one.' },
  { a: 'a young tree', line: 'One bird has already asked about the rent.' },
  { a: 'a great tree', line: 'There is shade for everybody now.' },
  { a: 'a great tree full of birds', line: 'The birds came. They are loud, and it is lovely.' },
];
/** The last stage. It is as far as a seed goes, so two of them stand side by side and do not join. */
export const TOP = STAGES.length - 1;
/** From this stage on it is a tree. */
export const TREE = 8;
/** "Leafy stem". */
export const nameOf = (stage: number): string => {
  const plain = STAGES[stage].a.replace(/^an? /, '');
  return plain[0].toUpperCase() + plain.slice(1);
};

export const DIRS = ['left', 'up', 'right', 'down'] as const;
export type Dir = (typeof DIRS)[number];

/** One plant. Its `id` is its own for as long as it lives, wherever it slides to, so that the drawing can follow it. */
export type Tile = { id: number; /** Which plot: from 0, along the rows from the top left. */ at: number; stage: number };
export type Garden = {
  tiles: readonly Tile[];
  /** The number the next new seed is worked out from. */
  seed: number;
  /** The id for the next new plant. Never goes back, not even when a move is taken back. */
  next: number;
  /** How many plots there are along each side, where it is not SIDE. */
  side?: number;
  /** The plot with a stone in it, where there is one. */
  stone?: number;
};
type Ground = Pick<Garden, 'side' | 'stone'>;
/** How many plots there are along each side of a garden, and how many plants there is room for. */
export const sideOf = (ground: Ground): number => ground.side ?? SIDE;
export const roomIn = (ground: Ground): number => sideOf(ground) ** 2 - (ground.stone === undefined ? 0 : 1);

/** "row 2, column 3". */
export const placeOf = (at: number, side = SIDE): string => `row ${Math.floor(at / side) + 1}, column ${(at % side) + 1}`;
/** "Seedling, row 2, column 3". */
export const labelOf = (t: Tile, side = SIDE): string => `${nameOf(t.stage)}, ${placeOf(t.at, side)}`;

export const biggest = (garden: Garden): number => garden.tiles.reduce((most, t) => Math.max(most, t.stage), 0);

/** The lines of plots that things slide along, each one starting at the edge they slide towards. */
function linesIn(side: number): Record<Dir, number[][]> {
  const lines = (plot: (line: number, step: number) => number) => Array.from({ length: side }, (_, l) => Array.from({ length: side }, (_, k) => plot(l, k)));
  return {
    left: lines((l, k) => l * side + k),
    right: lines((l, k) => l * side + (side - 1 - k)),
    up: lines((l, k) => k * side + l),
    down: lines((l, k) => (side - 1 - k) * side + l),
  };
}
const LINES = new Map([SIDE, SIDE + 1].map(side => [side, linesIn(side)]));

export type Slid = {
  /** What stands in the garden afterwards, before a new seed is planted. */
  tiles: Tile[];
  /** Where each plant of before ended up, by its id. Two that joined end up in the same plot. */
  to: Map<number, number>;
  /** The plants that came of a join. They are in `tiles` too. */
  made: Tile[];
  next: number;
  moved: boolean;
};

/** Slides everything one way. A plant that has just come of a join does not join again in the same move. */
export function slide(garden: Garden, dir: Dir): Slid {
  const byPlot = new Map(garden.tiles.map(t => [t.at, t]));
  const out: Slid = { tiles: [], to: new Map(), made: [], next: garden.next, moved: false };
  const side = sideOf(garden);
  for (const line of (LINES.get(side) ?? linesIn(side))[dir]) {
    let free = 0;
    // the last plant put down in this line, for as long as it may still join with the next one to arrive
    let waiting: Tile | null = null;
    for (const [k, plot] of line.entries()) {
      if (plot === garden.stone) {
        // the stone is the end of the way for whatever comes up to it
        free = k + 1;
        waiting = null;
        continue;
      }
      const t = byPlot.get(plot);
      if (!t) continue;
      if (waiting && waiting.stage === t.stage && t.stage < TOP) {
        const grown: Tile = { id: out.next++, at: waiting.at, stage: t.stage + 1 };
        out.tiles[out.tiles.length - 1] = grown;
        out.made.push(grown);
        out.to.set(t.id, grown.at);
        waiting = null;
      } else {
        waiting = { ...t, at: line[free++] };
        out.tiles.push(waiting);
        out.to.set(t.id, waiting.at);
      }
      if (out.to.get(t.id) !== plot) out.moved = true;
    }
  }
  return out;
}

/** Whether nothing can move any more: no free plot, and no two of a kind side by side. */
export function isFull(garden: Garden): boolean {
  return garden.tiles.length >= roomIn(garden) && DIRS.every(dir => !slide(garden, dir).moved);
}

/** One new seed in one of the free plots. One in ten has already cracked open, unless it has to be a `plain` one. */
function plant(garden: Garden, plain = false): Garden {
  const taken = new Set([garden.stone, ...garden.tiles.map(t => t.at)]);
  const free = Array.from({ length: sideOf(garden) ** 2 }, (_, i) => i).filter(i => !taken.has(i));
  if (!free.length) return garden;
  const pick = stream(garden.seed);
  const at = free[Math.floor(pick() * free.length)];
  const stage = pick() < 0.1 && !plain ? 1 : 0;
  return { ...garden, tiles: [...garden.tiles, { id: garden.next, at, stage }], seed: Math.floor(pick() * 4294967296), next: garden.next + 1 };
}

/* ------------------------------ playing ------------------------------ */

/** How far back a garden can be taken, a move at a time. */
export const BACK = 100;
/** Where a stone can be: one of the four plots in the middle, where there is no going round it. */
export const STONES: readonly number[] = [5, 6, 9, 10];

/**
 * A garden from before, kept to go back to, as plain numbers because a hundred of them are saved after every move:
 * which way it was slid (its place in DIRS, or -1 when a new garden was planted instead), its `seed`, and then
 * id, plot and stage for each plant. A stone comes last, as if it were a plant with id 0 and stage -1.
 */
type Before = number[];
const pack = (garden: Garden, dir: Dir | null): Before => [
  dir ? DIRS.indexOf(dir) : -1,
  garden.seed,
  ...garden.tiles.flatMap(t => [t.id, t.at, t.stage]),
  ...(garden.stone === undefined ? [] : [0, garden.stone, -1]),
];

export type Play = {
  now: Garden;
  /** The newest last. */
  past: readonly Before[];
  /** The biggest stage seen in this garden. */
  top: number;
  /** The biggest stage ever. */
  best: number;
  /** Whether that was grown for the first time in this garden. */
  record: boolean;
  /** Only in Medium's: the biggest stage ever grown at another level, where that is bigger. (For the shelf on the Me tab.) */
  ever?: number;
};

/** A plant as it should be drawn after a move, and how it came to be there. */
export type Show = Tile & {
  /**
   * stay: it is here, and slides here if it was somewhere else. seed: it grows in. join: it pops up where two met.
   * into: it slides to the plot where it joined another, and is gone. away: it shrinks where it stands, and is gone.
   */
  how: 'stay' | 'seed' | 'join' | 'into' | 'away';
  /** The plot it comes from, in case it was not being drawn a moment ago. */
  from?: number;
  /** The first of its kind that was ever grown. */
  first?: boolean;
};

export type Step = {
  play: Play;
  /** In the order of their ids, so that the drawings never have to change places with each other. */
  show: Show[];
  /** The stage of each plant that came of a join. */
  made: number[];
  /** Something bigger than anything in this garden before. */
  grew: boolean;
  /** Something bigger than anything ever. */
  first: boolean;
};

const inOrder = (show: Show[]): Show[] => show.sort((a, b) => a.id - b.id);

/** The garden as it stands, for when a screen has just opened. */
export const still = (garden: Garden): Show[] => inOrder(garden.tiles.map(t => ({ ...t, how: 'stay' })));

/** Slides the garden one way and plants a seed. Null when nothing can go that way: then nothing happens at all. */
export function move(play: Play, dir: Dir): Step | null {
  const slid = slide(play.now, dir);
  if (!slid.moved) return null;
  const now = plant({ ...play.now, tiles: slid.tiles, next: slid.next });
  const made = new Set(slid.made.map(t => t.id));
  const before = new Map(play.now.tiles.map(t => [t.id, t.at]));
  const here = new Set(now.tiles.map(t => t.id));
  const most = biggest(now);
  return {
    play: { ...play, now, past: [...play.past, pack(play.now, dir)].slice(-BACK), top: Math.max(play.top, most), best: Math.max(play.best, most), record: play.record || most > play.best },
    show: inOrder([
      ...now.tiles.map((t): Show => (made.has(t.id) ? { ...t, how: 'join', first: t.stage > play.best } : before.has(t.id) ? { ...t, how: 'stay', from: before.get(t.id) } : { ...t, how: 'seed' })),
      ...play.now.tiles.filter(t => !here.has(t.id)).map((t): Show => ({ ...t, at: slid.to.get(t.id)!, how: 'into', from: t.at })),
    ]),
    made: slid.made.map(t => t.stage),
    grew: most > play.top,
    first: most > play.best,
  };
}

/** The garden as it was before the last move. The same move again brings the same new seed. Null when there is none. */
export function takeBack(play: Play): Step | null {
  const was = play.past.length ? unpack(play.past[play.past.length - 1], play.now.side) : null;
  if (!was) return null;
  const now: Garden = { ...was.garden, next: play.now.next };
  const back = new Set(now.tiles.map(t => t.id));
  // everything goes back the way it came: two that had joined come out of the same plot
  const slid = was.dir ? slide(was.garden, was.dir) : null;
  const stood = new Set(slid?.tiles.map(t => t.at));
  return {
    play: { ...play, now, past: play.past.slice(0, -1), top: slid ? play.top : biggest(now), record: !!slid && play.record },
    show: inOrder([
      ...now.tiles.map((t): Show => (slid ? { ...t, how: 'stay', from: slid.to.get(t.id) } : { ...t, how: 'seed' })),
      ...play.now.tiles.filter(t => !stood.has(t.at) && !back.has(t.id)).map((t): Show => ({ ...t, how: 'away' })),
    ]),
    made: [],
    grew: false,
    first: false,
  };
}

/** A new garden with two seeds in it, and its stone somewhere else. The old one can still be taken back. `seed` is any whole number. */
export function plantAgain(play: Play, seed: number): Step {
  const { side, stone, next } = play.now;
  const bare: Garden = { tiles: [], seed: seed >>> 0, next, ...(side === undefined ? {} : { side }), ...(stone === undefined ? {} : { stone: STONES[Math.floor(stream(seed + 7)() * STONES.length)] }) };
  const now = plant(plant(bare, true), true);
  return {
    play: { ...play, now, past: [...play.past, pack(play.now, null)].slice(-BACK), top: biggest(now), record: false },
    show: inOrder([...now.tiles.map((t): Show => ({ ...t, how: 'seed' })), ...play.now.tiles.map((t): Show => ({ ...t, how: 'away' }))]),
    made: [],
    grew: false,
    first: false,
  };
}

/** Where the plants of a level can go on growing when it gets too full, or too stony. */
export const EASIER: Partial<Record<Level, Level>> = { medium: 'easy', hard: 'medium' };

/**
 * The same plants in the easier bed: each in its row and its column, with room round them again. `into` is what grew there
 * before; that can be taken back to. (The bed they came from stays as it was.)
 */
export function moveOver(from: Play, into: Play): Step {
  const [a, b] = [sideOf(from.now), sideOf(into.now)];
  const first = into.now.next;
  const tiles = from.now.tiles.map((t, i): Tile => ({ id: first + i, at: Math.floor(t.at / a) * b + (t.at % a), stage: t.stage }));
  const now: Garden = { ...into.now, tiles, seed: from.now.seed, next: first + tiles.length };
  const most = biggest(now);
  return {
    play: { ...into, now, past: [...into.past, pack(into.now, null)].slice(-BACK), top: most, best: Math.max(into.best, most), record: false },
    show: still(now),
    made: [],
    grew: false,
    first: false,
  };
}

/* ------------------------------ what was saved ------------------------------ */

/** Everybody's very first garden at each level: two seeds in one row, so that the first swipe along it joins them. */
const FIRST: Readonly<Record<Level, Garden>> = {
  easy: { tiles: [{ id: 1, at: 10, stage: 0 }, { id: 2, at: 14, stage: 0 }], seed: 1331, next: 3, side: SIDE + 1 },
  medium: { tiles: [{ id: 1, at: 8, stage: 0 }, { id: 2, at: 11, stage: 0 }], seed: 1331, next: 3 },
  hard: { tiles: [{ id: 1, at: 8, stage: 0 }, { id: 2, at: 11, stage: 0 }], seed: 1331, next: 3, stone: 6 },
};

const whole = (v: unknown, from: number, to: number): v is number => Number.isInteger(v) && (v as number) >= from && (v as number) <= to;
const MOST_ID = 2 ** 50;

/** The plants, if every one of them makes sense. A garden with a plant missing would not be the one that was left. */
function readTiles(list: unknown, ground: Ground): Tile[] | null {
  if (!Array.isArray(list) || !list.length || list.length > roomIn(ground)) return null;
  const tiles: Tile[] = [];
  for (const t of list as unknown[]) {
    if (!isRecord(t) || !whole(t.id, 1, MOST_ID) || !whole(t.at, 0, sideOf(ground) ** 2 - 1) || !whole(t.stage, 0, TOP)) return null;
    const { id, at, stage } = t;
    if (at === ground.stone || tiles.some(o => o.id === id || o.at === at)) return null;
    tiles.push({ id, at, stage });
  }
  return tiles;
}

/** A garden from before, opened up again. Null when it makes no sense. Its `next` is for the caller to fill in. */
function unpack(before: unknown, side?: number): { garden: Garden; dir: Dir | null } | null {
  if (!Array.isArray(before) || before.length < 5 || (before.length - 2) % 3 || !whole(before[0], -1, DIRS.length - 1) || !whole(before[1], 0, 4294967295)) return null;
  const [way, seed, ...rest] = before as number[];
  const stony = rest[rest.length - 1] === -1;
  const stone = stony ? rest[rest.length - 2] : undefined;
  if (stone !== undefined && !STONES.includes(stone)) return null;
  const ground: Ground = { ...(side === undefined ? {} : { side }), ...(stone === undefined ? {} : { stone }) };
  const tiles = readTiles(Array.from({ length: rest.length / 3 - (stony ? 1 : 0) }, (_, i) => ({ id: rest[i * 3], at: rest[i * 3 + 1], stage: rest[i * 3 + 2] })), ground);
  return tiles && { garden: { tiles, seed, next: 0, ...ground }, dir: way < 0 ? null : DIRS[way] };
}

/** What was saved for a level, whatever it is, as a garden to play on with. With nothing saved it is the very first one. */
export function readPlay(raw: unknown, level: Level = 'medium'): Play {
  const first = FIRST[level];
  const r = isRecord(raw) ? raw : {};
  const best = whole(r.best, 0, TOP) ? r.best : 0;
  const ever = level === 'medium' && whole(r.ever, 1, TOP) ? { ever: r.ever } : {};
  const saved = isRecord(r.now) ? r.now : {};
  const ground: Ground = { ...(first.side === undefined ? {} : { side: first.side }), ...(first.stone === undefined ? {} : { stone: STONES.find(at => at === saved.stone) ?? first.stone }) };
  const tiles = readTiles(saved.tiles, ground);
  if (!tiles) return { now: first, past: [], top: 0, best, record: false, ...ever };
  // going back is a move at a time, so what came before something broken is out of reach
  const past: Before[] = [];
  for (const before of (Array.isArray(r.past) ? r.past : []).slice(-BACK).reverse()) {
    const was = unpack(before, ground.side);
    if (!was || (was.garden.stone === undefined) !== (ground.stone === undefined)) break;
    past.unshift(before);
  }
  const ids = [...tiles.map(t => t.id), ...past.flatMap(b => b.filter((_, i) => i >= 2 && (i - 2) % 3 === 0))];
  const next = Math.max(whole(saved.next, 1, MOST_ID) ? saved.next : 1, ...ids.map(id => id + 1));
  const now: Garden = { tiles, seed: whole(saved.seed, 0, 4294967295) ? saved.seed : first.seed, next, ...ground };
  const top = Math.max(whole(r.top, 0, TOP) ? r.top : 0, biggest(now));
  return { now, past, top, best: Math.max(best, top), record: r.record === true, ...ever };
}
