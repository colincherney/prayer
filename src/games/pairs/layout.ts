// Two by Two: where everything goes. The whole game is laid out with plain sums, from the size of the screen, so that
// nothing has to be measured first, every card is big enough to tap, the board never scrolls, and an animal can hop
// from its card to its place on the ark.
// Plain TypeScript with no React in it, so that the tests can try every phone.

import { sizeOf, type SizeId } from './rules';

/* ------------------------------ the boat ------------------------------ */

// The boat is drawn on a board of its own, this big, and scaled (`k`) to fit.
export const BOAT_W = 312;
/** From the top of a head on the roof to the bottom of the hull. */
export const BOAT_H = 122;
/** How much of it is out of the water. */
export const BOAT_DRY = 109;

/** Where one animal stands on the boat: the middle of it and how big it is, on the boat's own board. */
export type Spot = { x: number; y: number; s: number };
/**
 * Where a pair stands. `hole`: looking out of two round windows, each as wide as `s`. `deck`: behind the rail. `roof`:
 * up on the roof, which is where the last ones end up.
 */
export type Berth = { at: 'hole' | 'deck' | 'roof'; spots: readonly [Spot, Spot] };

const holes = (x: number, y: number, s: number, apart: number): Berth => ({ at: 'hole', spots: [{ x, y, s }, { x: x + apart, y, s }] });
/** `foot` is how far down they stand: the rail hides their feet. */
const deck = (x: number, s: number, apart: number, foot = 73): Berth => ({ at: 'deck', spots: [{ x, y: foot - s / 2, s }, { x: x + apart, y: foot - s / 2, s }] });
const roof = (x: number, s: number, apart: number): Berth => ({ at: 'roof', spots: [{ x, y: 19 - s / 2, s }, { x: x + apart, y: 19 - s / 2, s }] });

/** The places on the boat for each size, in the order they fill up. There is always a place for everybody. */
export const BERTHS: Record<SizeId, readonly Berth[]> = {
  few: [holes(140, 92, 30, 32), deck(34, 36, 29), deck(249, 36, 29), holes(60, 92, 30, 32), holes(220, 92, 30, 32), holes(141, 53, 23, 30)],
  boatload: [
    deck(63, 29, 20),
    holes(112.5, 92, 25, 27),
    deck(229, 29, 20),
    holes(172.5, 92, 25, 27),
    holes(116, 53, 21, 23.5),
    deck(23, 29, 20),
    holes(232.5, 92, 25, 27),
    deck(269, 29, 20),
    holes(52.5, 92, 25, 27),
    holes(172.5, 53, 21, 23.5),
  ],
  // the first of these is for the pair who got there early
  everybody: [
    holes(146.2, 53, 18.5, 19.8),
    deck(62, 26, 17),
    holes(144.7, 92, 21, 22.6),
    deck(233, 26, 17),
    holes(94.7, 92, 21, 22.6),
    holes(194.7, 92, 21, 22.6),
    holes(102.2, 53, 18.5, 19.8),
    deck(24, 26, 17),
    holes(190.2, 53, 18.5, 19.8),
    deck(271, 26, 17),
    holes(44.7, 92, 21, 22.6),
    holes(244.7, 92, 21, 22.6),
    deck(43, 25, 17, 57),
    deck(252, 25, 17, 57),
    roof(124, 24, 20),
    roof(168, 24, 20),
  ],
};

/** The berth of the n-th pair to be found. */
export const berthOf = (size: SizeId, n: number): Berth => BERTHS[size][size === 'everybody' ? n + 1 : n];

/* ------------------------------ the screen ------------------------------ */

export type Screen = {
  w: number;
  h: number;
  /** The space the phone keeps for itself at the top and at the foot. */
  top: number;
  bottom: number;
  /** How much bigger than usual the person likes their words (1 is usual). */
  type?: number;
};

/** Where the sun (or the moon), the clouds and the stars are. They keep clear of the words, the buttons and everybody aboard. */
export type Weather = {
  sun: { x: number; y: number; r: number };
  clouds: readonly { x: number; y: number; s: number }[];
  /** By night only. */
  stars: readonly { x: number; y: number; r: number }[];
};

/** More stars than a sky needs, across and down as shares of it, and how big: the ones in the way are left out. */
const STARS = [
  [0.05, 0.62, 1.3],
  [0.1, 0.36, 1],
  [0.14, 0.77, 1],
  [0.2, 0.56, 1.4],
  [0.25, 0.27, 1.1],
  [0.3, 0.69, 1],
  [0.34, 0.47, 1.2],
  [0.4, 0.24, 1],
  [0.44, 0.6, 1.1],
  [0.57, 0.3, 1.2],
  [0.61, 0.54, 1.3],
  [0.66, 0.67, 1],
  [0.7, 0.23, 1.1],
  [0.74, 0.5, 1],
  [0.8, 0.73, 1.2],
  [0.86, 0.59, 1],
  [0.9, 0.33, 1.2],
  [0.94, 0.69, 1.4],
  [0.97, 0.48, 1],
] as const;

type Box = { left: number; right: number; top: number; foot: number };
const around = ({ x, y, r }: Weather['sun']): Box => ({ left: x - r, right: x + r, top: y - r, foot: y + r });
const button = (left: number, top: number): Box => ({ left, right: left + HEAD, top, foot: top + HEAD });

/** The stars in a sky `w` wide that ends at `sea`. A star behind a word looks like a speck on it, so none are. */
function starsIn(w: number, sea: number, taken: readonly Box[]): Weather['stars'] {
  return STARS.map(([x, y, r]) => ({ x: x * w, y: y * sea, r })).filter(s =>
    taken.every(b => s.x < b.left - 5 || s.x > b.right + 5 || s.y < b.top - 5 || s.y > b.foot + 5),
  );
}

export type Plan = {
  /** How far down the row with the back button starts. */
  head: number;
  weather: Weather;
  boat: { x: number; y: number; k: number };
  /** How far down the sea begins, and where it ends. */
  sea: number;
  shore: number;
  /** From the left of the first card to the top of the top row. */
  board: { x: number; y: number; w: number; h: number };
  cols: number;
  rows: number;
  gap: number;
  card: { w: number; h: number };
  /** Noah's line, under the board. */
  line: { x: number; y: number; w: number; h: number };
};

/** The back button and its row. */
export const HEAD = 44;
/** The smallest a card may be, each way: the size of a thumb. */
export const THUMB = 44;
/** A card is a little taller than it is wide. */
const TALL = 1.16;

/** The margin at each side of the screen. */
export const marginOf = (w: number): number => (w < 360 ? 14 : 20);

export function plan(size: SizeId, { w, h, top, bottom, type = 1 }: Screen): Plan {
  const big = w >= 700; // a tablet
  const side = marginOf(w);
  const wide = Math.max(0, Math.min(w - side * 2, big ? 640 : 460));
  const words = Math.round(44 * Math.min(Math.max(type, 1), 1.25));
  const air = h < 600 ? 8 : 12;

  const head = top + 8;
  const boatTop = head + HEAD + 6;
  const foot = h - Math.max(bottom, 10) - words;
  const surf = h < 600 ? 10 : 16;
  const widest = Math.min((w - side * 2) / BOAT_W, big ? 1.9 : 1.3);
  const least = Math.min(widest, h < 600 ? 0.8 : 0.9);
  /** How far down the sea ends when the boat is this big. */
  const shoreAt = (k: number) => Math.round(boatTop + BOAT_H * k + surf);

  // the board gets what the smallest boat leaves, laid out so that the cards are as big as they can be
  const room = Math.max(0, foot - air * 2 - shoreAt(least));
  const n = sizeOf(size).pairs * 2;
  const most = big ? 132 : 98;
  let best = { cols: n, rows: 1, gap: 0, w: 0, h: 0, score: -1 };
  for (const cols of [3, 4, 5, 6]) {
    if (n % cols) continue;
    const rows = n / cols;
    const gap = wide < 320 ? (cols > 5 ? 5 : 7) : cols > 4 ? 8 : 10;
    const cw = Math.max(0, Math.min(most, (wide - gap * (cols - 1)) / cols));
    // (a screen too short for any board, half of a split one, still gets cards that are there)
    const ch = Math.max(20, Math.min(cw * TALL, (room - gap * (rows - 1)) / rows));
    // as big as can be, but card-shaped rather than square when there is little in it; never wider than tall
    const score = Math.min(cw, ch / 1.12);
    if (score > best.score) best = { cols, rows, gap, w: Math.floor(Math.min(cw, ch)), h: Math.floor(ch), score };
  }
  const boardW = best.cols * best.w + best.gap * (best.cols - 1);
  const boardH = best.rows * best.h + best.gap * (best.rows - 1);

  // what the cards do not need makes the boat bigger, and then lets the board breathe
  const spare = Math.max(0, room - boardH);
  const k = Math.max(0.1, Math.min(widest, least + spare / BOAT_H));
  const shore = shoreAt(k);
  const between = Math.max(0, foot - shore - boardH);

  const boat = { x: (w - BOAT_W * k) / 2, y: boatTop, k };
  const sea = boatTop + BOAT_DRY * k;
  // one cloud between the back button and the name, one under the other button, and the sun up beside the roof
  const gap = Math.max(20, w / 2 - 66 - side - HEAD);
  const s = Math.min(0.9, gap / 58);
  const sun = { x: boat.x + 254 * k, y: boat.y + 3 * k, r: Math.min(18, 14 * k) };

  return {
    head,
    weather: {
      sun,
      clouds: [
        { x: side + HEAD + gap * 0.52, y: boat.y + 17 * k - 13 * s, s },
        { x: w - side - 14 * s, y: boat.y + 15 * k, s: s * 0.94 },
      ],
      // (clear of the clock, the two buttons, and the name of the round and its turns between them)
      stars: starsIn(w, sea, [{ left: 0, right: w, top: 0, foot: top - 6 }, button(side, head), button(w - side - HEAD, head), { left: w / 2 - 90, right: w / 2 + 90, top: head, foot: head + HEAD }, around(sun)]),
    },
    boat,
    sea,
    shore,
    board: { x: Math.round((w - boardW) / 2), y: Math.round(shore + between * 0.5), w: boardW, h: boardH },
    cols: best.cols,
    rows: best.rows,
    gap: best.gap,
    card: { w: best.w, h: best.h },
    line: { x: (w - wide) / 2, y: foot, w: wide, h: words },
  };
}

/** How tall one size's row is on the first page, and from how tall a screen on Noah has something to say under them. */
export const rowOf = (h: number): number => (h < 620 ? 64 : 74);
export const NOAH_FROM = 700;

/** The painted harbour (src/games/scenes/PairsScene.tsx) is this much bigger than it was painted. */
export const zoomOf = (w: number): number => Math.max(1, w / 390);
/** Whether there is room for it: everybody queuing on its hill has to be seen over the boat, and never behind the words. */
export const harbourFits = (w: number, sea: number, words: number): boolean => sea - words >= 142 * zoomOf(w);

/**
 * The same scene at the top of the first page, with the title standing on its sky. `words` is how far down the title and
 * its line end; the boat lies under them. `shore` is how far down the page's own paper begins.
 */
export function harbour({ w, h, top, bottom }: Screen, words: number): Pick<Plan, 'boat' | 'sea' | 'shore' | 'weather'> {
  const k = Math.max(0.1, Math.min((w - marginOf(w) * 2) / BOAT_W, 1.5));
  // nobody stands on the roof here, so the boat can come up close under the words
  const close = words - 17 * k + 12;
  const surf = h < 600 ? 10 : 18;
  // what a tall phone has left under the sizes goes into the picture instead: more sky over the boat, more sea before it
  const under = 12 + rowOf(h) * 3 + (h < NOAH_FROM ? 0 : 68);
  const spare = Math.max(0, h - bottom - (close + BOAT_H * k + surf) - under - 60);
  const y = Math.round(close + Math.min(84, spare * 0.6));
  const sea = y + BOAT_DRY * k;
  const sun = { x: w * 0.82, y: top + 54, r: w < 360 ? 17 : 21 };
  return {
    boat: { x: (w - BOAT_W * k) / 2, y, k },
    sea,
    shore: Math.round(y + BOAT_H * k + surf + Math.min(44, spare * 0.3)),
    weather: {
      sun,
      clouds: [
        { x: w * 0.46, y: top + 32, s: w < 360 ? 0.8 : 1 },
        { x: sun.x + sun.r * 1.3, y: sun.y + sun.r * 0.95, s: w < 360 ? 0.75 : 0.95 },
      ],
      // (clear of the clock, the back button, and the title and its line)
      stars: starsIn(w, sea, [{ left: 0, right: w, top: 0, foot: top - 6 }, button(20, top + 8), { left: 0, right: Math.min(w, 360), top: top + 66, foot: words }, around(sun)]),
    },
  };
}

/** The top left corner of a card, on the screen. */
export const cardAt = (p: Plan, i: number): { x: number; y: number } => ({
  x: p.board.x + (i % p.cols) * (p.card.w + p.gap),
  y: p.board.y + Math.floor(i / p.cols) * (p.card.h + p.gap),
});

/** A place on the boat, on the screen. */
export const spotAt = (p: Pick<Plan, 'boat'>, spot: Spot): Spot => ({ x: p.boat.x + spot.x * p.boat.k, y: p.boat.y + spot.y * p.boat.k, s: spot.s * p.boat.k });
