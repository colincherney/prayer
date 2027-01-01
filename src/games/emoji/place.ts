// Where the pictures stand on the stage, and how big they are: as big as will fit, in one row, or in two when that makes
// them a good deal bigger (five or six pictures on a narrow phone). They are read like words: along the top, then
// along the bottom.
// Plain numbers only: the tests load this file on its own.

/** A picture takes more room than its font size. This much of it, each way, holds it on an iPhone and on an Android. */
export const ROOM = 1.3;
/** The biggest font size worth having. */
const MOST = 84;
/** Two rows have to be this much bigger than one to be worth it: one row is easier to read. */
const WORTH_IT = 1.15;

/** The middle of a picture. `back`: it stands in the row behind. */
export type Spot = { x: number; y: number; back: boolean };

/** `n` pictures in a space `w` wide and `h` tall. `size` is the font size. */
export function places(n: number, w: number, h: number): { size: number; spots: Spot[] } {
  if (n < 1) return { size: 0, spots: [] };
  const first = Math.ceil(n / 2);
  const most = MOST * ROOM;
  const alone = Math.min(w / n, h, most);
  const halved = Math.min(w / first, h / 2, most);
  const two = n > 2 && halved > alone * WORTH_IT;
  const cell = two ? halved : alone;
  const rows = two ? [first, n - first] : [n];
  // what is left over goes between them, but never so much that they drift apart
  const gapY = two ? Math.min(h - cell * 2, cell * 0.12) : 0;
  // one row is set a little up and down, as if each puppet had its own hand under it
  const sway = two ? 0 : Math.min((h - cell) / 2, cell * 0.06);
  const spots = rows.flatMap((count, row) => {
    const gapX = Math.min((w - cell * count) / (count + 1), cell * 0.25);
    const left = (w - cell * count - gapX * (count - 1)) / 2;
    return Array.from({ length: count }, (_, i) => ({
      x: left + cell / 2 + i * (cell + gapX),
      y: two ? h / 2 + (row ? 1 : -1) * (cell + gapY) * 0.5 : h / 2 + (i % 2 ? -sway : sway),
      back: two && row === 0,
    }));
  });
  return { size: Math.floor(cell / ROOM), spots };
}

export type Frame = {
  /** The board across the top, where the lamps are. */
  board: number;
  /** The posts at each side. */
  post: number;
  /** The front edge that the puppets come up from behind. */
  lip: number;
  /** How far the frill hangs down below the board. */
  frill: number;
  /** How wide each half of the curtain is when it is drawn back. */
  drawn: number;
  /** The space for the pictures, clear of all of that. */
  room: { x: number; y: number; w: number; h: number };
};

/** The sizes of the parts of a theatre `w` wide and `h` tall. */
export function frameOf(w: number, h: number): Frame {
  // everything is a share of the width, so that it looks the same on a small phone; a low stage has a thinner frame too
  const k = Math.min(1.2, w / 350, h / 230);
  const board = Math.round(32 * k);
  const post = Math.round(13 * k);
  const lip = Math.round(26 * k);
  const frill = Math.round(22 * k);
  const drawn = Math.round(26 * k);
  const x = post + drawn + 2;
  const y = board + frill;
  return { board, post, lip, frill, drawn, room: { x, y, w: Math.max(1, w - x * 2), h: Math.max(1, h - y - lip - Math.round(8 * k)) } };
}

export type Page = {
  /** A tiny phone, where everything sits a little closer together. */
  tight: boolean;
  /** Between two titles, and from the theatre down to the first of them. */
  gap: number;
  under: number;
  /** The theatre. */
  w: number;
  h: number;
  /** From the title down to the theatre's roof. */
  roof: number;
  /** How big your pal is, and its seat on the roof: how far that is from the right-hand end. */
  pal: number;
  seat: { w: number; h: number; right: number };
  /** How tall the picture behind it all is. */
  square: number;
};

/** One title to tap (Choice in ../ui.tsx), and what it grows by when it takes two lines. */
const TITLE_H = 54;
const SECOND_LINE = 16;
/** The button at the foot of the screen, with the room around it. */
const FOOT = 72;
/** A theatre is never taller than this share of its width. */
const TALL = 0.94;
/**
 * How tall the village square behind it is (../scenes/EmojiScene.tsx). A taller one slides down by half of what it gains,
 * and on a phone wider than 390 it is drawn bigger. Its roofs end at 119 when it is 300 tall, and they have to end above
 * the letters of the game's name, which then stands on plain walls, where it is easy to read.
 */
const squareFor = (width: number, top: number): number => {
  const most = 300 + 2 * ((top + 71) / Math.max(1, width / 390) - 119);
  return Math.floor(Math.max(220, Math.min(224 + top, most)));
};

/**
 * How everything is fitted onto one screen. The theatre gets the height that is left. Above it is the top of the page
 * (GamePage in ../ui.tsx: the back button, and then the game's name). Below it there are either the four titles (on a
 * tiny phone one of them often needs a second line, and now and then two do), or the story with the button at the foot
 * of the screen: room for four lines of it, and three on a tiny phone.
 */
export function pageFor({ width, height, top, bottom, fontScale }: { width: number; height: number; top: number; bottom: number; fontScale: number }): Page {
  const big = Math.min(Math.max(fontScale, 1), 1.3);
  const tight = width < 360;
  const gap = tight ? 5 : 10;
  const under = tight ? 8 : 14;
  const pal = tight ? 80 : 104;
  const seat = { w: Math.round(pal * 0.84), h: Math.round(pal * 0.58), right: tight ? 4 : 14 };
  // the pal's seat stands beside the game's name, or under it when the name is too long for that
  const roof = 20 + 192 * big + 10 <= width - 20 - seat.right - seat.w ? (tight ? 8 : 10) : seat.h + 6;
  const above = top + 62 + 40 * big + roof + under;
  const titles = TITLE_H * 4 + gap * 3 + (tight ? SECOND_LINE * 2 : 0) + Math.max(4, bottom);
  const story = (tight ? 168 : 227) * big + FOOT + bottom;
  const w = Math.min(width - 40, 460);
  return { tight, gap, under, w, h: Math.round(Math.max(150, Math.min(w * TALL, height - above - Math.max(titles, story)))), roof, pal, seat, square: squareFor(width, top) };
}

/**
 * The letter size, between `least` and `most`, at which `words` fit on one line `width` wide. (A letter of our font is
 * about half as wide as it is tall.) At `least` they may take a second line: nothing is ever cut off.
 */
export const fitted = (words: string, width: number, least: number, most: number): number => Math.max(least, Math.min(most, Math.floor((width / (words.length * 0.5)) * 2) / 2));
