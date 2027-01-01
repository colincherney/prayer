// Where everything in Four Baskets lies, and how big its words are, worked out before anything is drawn: so every word
// fits its loaf on any phone, and the whole puzzle can be seen at once.
// No React here: the tests run this file as it is (tests/games-baskets.test.cjs).

import type { Basket, BasketsItem } from '../types';
import { inLines, LINE, onTwo, talk, wideOf, widest } from './letters';
import { wordAt } from './rules';
import { EVERY_LINE, LEVEL_SAYS } from './words';

/* ------------------------------ the loaves on the cloth ------------------------------ */

/** Where one word lies, and how it is written. */
export type Seat = { x: number; y: number; w: number; size: number; lines: string[] };

/** Room kept clear at each end of a loaf. */
const EDGE = 5;
/** No loaf is narrower than this, so that a thumb can find it. */
const NARROW = 46;
/** Shares `room` out evenly, except that nobody gets less than they need. */
function share(needs: readonly number[], room: number): number[] {
  const out = [...needs];
  let open = needs.map((_, i) => i);
  let left = room;
  while (open.length) {
    const even = left / open.length;
    const big = open.filter(i => needs[i] > even);
    if (!big.length) {
      for (const i of open) out[i] = even;
      break;
    }
    for (const i of big) left -= needs[i];
    open = open.filter(i => needs[i] <= even);
  }
  return out;
}

/**
 * One row of loaves. They are all as wide as each other while every word can be written in letters of at least `easy`.
 * When a word is too long for that, its loaf is longer, and its neighbours make room.
 */
export function seatRow(words: readonly string[], room: { width: number; gap: number; height: number; size: number; easy: number }): Omit<Seat, 'y'>[] {
  const all = room.width - room.gap * (words.length - 1);
  const even = all / words.length;
  const set = words.map(word => {
    const lines = wideOf(word) * room.size + 2 * EDGE > even ? onTwo(word) : [word];
    return { lines, em: widest(lines) };
  });
  const needs = (size: number) => set.map(s => Math.max(NARROW, s.em * size + 2 * EDGE));
  let widths = words.map(() => even);
  if (needs(room.easy).some(w => w > even)) {
    let size = room.easy;
    while (size > 6 && needs(size).reduce((a, b) => a + b, 0) > all) size -= 0.1;
    widths = share(needs(size), all);
  }
  let x = 0;
  return set.map(({ lines, em }, i) => {
    const w = widths[i];
    const seat = { x, w, lines, size: Math.min(room.size, (w - 2 * EDGE) / em, (room.height - 12) / (lines.length * LINE)) };
    x += w + room.gap;
    return seat;
  });
}

/* ------------------------------ the label on a basket ------------------------------ */

export type Label = { name: string[]; nameSize: number; words: string[]; wordSize: number; height: number };

/** How big the name and the words are when there is plenty of room, and the smallest they ever get. */
const NAME = [14.5, 11];
const WORDS = [12.5, 10.5];

/** Pieces in lines, in letters a little smaller than `size` if that saves a line. */
function neat(pieces: readonly string[], width: number, size: number, least: number): { lines: string[]; size: number } {
  let best = { lines: inLines(pieces, width / size), size };
  for (const k of [0.97, 0.94, 0.91, 0.88]) {
    if (size * k < least) break;
    const lines = inLines(pieces, width / (size * k));
    if (lines.length < best.lines.length) best = { lines, size: size * k };
  }
  return best;
}

/**
 * A basket's name and its four words, as big as they can be in the space there is. They never get too small to read:
 * if it comes to that, the label is taller than `height` instead.
 */
export function labelFor(basket: Basket, width: number, height: number, letters = 1): Label {
  const pieces = basket.words.map((word, i) => (i < 3 ? `${word},` : word));
  for (let k = letters; ; k -= 0.03) {
    const name = neat(basket.name.split(' '), width, Math.max(NAME[1], NAME[0] * k), NAME[1]);
    const words = neat(pieces, width, Math.max(WORDS[1], WORDS[0] * k), WORDS[1]);
    const tall = name.lines.length * name.size * LINE + 2 + words.lines.length * words.size * LINE;
    const fits = tall <= height && widest(name.lines) * name.size <= width && widest(words.lines) * words.size <= width;
    if (fits || (NAME[0] * k <= NAME[1] && WORDS[0] * k <= WORDS[1])) return { name: name.lines, nameSize: name.size, words: words.lines, wordSize: words.size, height: tall };
  }
}

/* ------------------------------ the whole page ------------------------------ */

/** The phone: its size, what the notch and the home bar take, and how big its owner likes letters. */
export type Phone = { width: number; height: number; top: number; bottom: number; letters: number };

/** The title, the words under it, and your pal standing at the right of them, all in the picture (BasketsScene.tsx). */
export type Head = {
  /** How big the pal is. 0 when very big letters leave it no room beside the title. */
  pal: number;
  /** How big the letters of the words are, how wide their lines can be before they reach the boat, and how many there can be. */
  size: number;
  wide: number;
  rows: number;
  /** Room for the longest thing that is ever said, so that the cloth never moves because of what is said. */
  tall: number;
  /** How tall the picture is, so that your pal stands on its shore. */
  picture: number;
};

/** How wide the page's title is ("Four Baskets", at its usual size), and a little more. */
const TITLE = 196;
/** How much one line of the words under it takes up, in letter sizes. */
export const SAID = 1.36;
/** In the picture, 390 wide and 300 tall: how far the words can go before they reach the boat, and how low the shore is. */
const BOAT = 192;
const SHORE = 166;
/** What the page has above the words: the clock, the back button and the title. */
const headOf = (phone: Phone, letters: number): number => phone.top + 8 + 44 + 10 + 40 * letters;

function headFor(phone: Phone, letters: number): Head {
  const { width } = phone;
  // the picture is as wide as the page, and taller or shorter pictures have everything lower or higher by half of that
  const k = Math.max(1, width / 390);
  const beside = Math.min(76, width - 20 - TITLE * letters - 6);
  const pal = beside < 56 ? 0 : beside;
  const size = (width < 360 ? 14 : 15.5) * letters;
  const wide = BOAT * k;
  const rows = Math.max(...EVERY_LINE.map(line => inLines(line.split(' '), wide / size).length));
  const words = Math.ceil(rows * size * SAID) + 2;
  // (on a tablet the picture is so big that the table has to begin lower down)
  const tall = Math.max(words, k > 1.3 ? (SHORE - 40) * k - headOf(phone, letters) - 2 : 0);
  const feet = headOf(phone, letters) + 2 + tall;
  // (a whole number of points on the page, so that its foot does not end halfway through one)
  const picture = Math.round(Math.min(430, Math.max(220, 300 + 2 * (feet / k - SHORE))) * k) / k;
  return { pal, size, wide, rows, tall, picture };
}

/** What is said, set in lines: the first way of putting it that fits, or else the last one in smaller letters. */
export function saidIn(head: Head, ways: readonly string[]): { lines: string[]; size: number } {
  let size = head.size;
  for (const way of ways) {
    const lines = talk(way, head.wide / size);
    if (lines.length <= head.rows) return { lines, size };
  }
  const last = ways[ways.length - 1];
  let lines = talk(last, head.wide / size);
  while (lines.length > head.rows && size > head.size * 0.78) {
    size -= 0.25;
    lines = talk(last, head.wide / size);
  }
  return { lines, size };
}

export type Plan = {
  head: Head;
  /** The width everything is laid out in, and how far in from the edge of the screen that begins. */
  wide: number;
  left: number;
  /** The height there is for it, between the words at the top and the button at the foot. */
  free: number;
  /** A little air above it, when there is height to spare. */
  air: number;
  cloth: { x: number; w: number; pad: number };
  loaf: { h: number; gap: number; size: number; easy: number };
  basket: {
    w: number;
    h: number;
    /** From the top of the handle down to the rim. */
    rim: number;
    /** How thick the rim is. */
    band: number;
    /** How tall an empty basket is, without its handle. */
    low: number;
    /** How much of the basket shows round its label: at the sides, under the rim, and at the foot. Then the space inside it. */
    label: { side: number; above: number; below: number; padX: number; padY: number };
    /** Where the two columns begin. */
    x: [number, number];
    gap: number;
  };
  /** Whether the baskets still to fill are shown from the start. A short phone has no room for them. */
  waiting: boolean;
  /** How tall the choice of Easy, Medium and Hard is. It stands under the cloth until the first loaf is picked. */
  choice: number;
  labels: Label[];
};

/** "Shuffle" and "Put them back", under the cloth. They go when four are left: there is nothing to shuffle then. */
export const TOOLS = 46;

/** The three small buttons there can be in that row ("Make it easier" comes after a spill), and how far apart they are. */
export function toolsFor(wide: number, letters: number, three: boolean): { easier: string; pad: number; gap: number } {
  if (!three) return { easier: '', pad: 16, gap: 20 };
  // what the words leave is shared out: two parts for each button, and one between each two
  const part = (label: string) => (wide - 8 - ['Shuffle', 'Put them back', label].reduce((sum, w) => sum + wideOf(w), 0) * 16.5 * letters) / 8;
  const easier = part('Make it easier') >= 7 ? 'Make it easier' : 'Easier';
  const room = Math.max(2, part(easier));
  return { easier, pad: Math.min(16, room), gap: Math.min(20, room) };
}

/** How tall the choice of Easy, Medium and Hard is (levels.tsx), with a little room above it. */
function choiceFor(phone: Phone): number {
  const letters = Math.min(1.4, Math.max(1, phone.letters));
  const rows = Math.max(...Object.values(LEVEL_SAYS).map(line => inLines(line.split(' '), (Math.min(phone.width, 480) - 40) / (15 * letters)).length));
  return 10 + 52 + 8 + Math.ceil(rows * 21 * letters);
}

/** What the page itself takes: the back button and the title at the top, the button at the foot (GamePage in ui.tsx). */
const around = (phone: Phone, letters: number): number => headOf(phone, letters) + (10 + 50 + 12 + phone.bottom);

/**
 * The roomiest way to lay the puzzle out that can be seen all at once at every stage of the game: first with the empty
 * baskets waiting, then without them, and with loaves as tall as there is room for.
 */
export function planFor(phone: Phone, item: BasketsItem): Plan {
  const letters = Math.min(1.3, Math.max(1, phone.letters));
  const head = headFor(phone, letters);
  const choice = choiceFor(phone);
  const free = phone.height - around(phone, letters) - head.tall - 4;

  // where there is room to spare everything is bigger: a little on a big phone, and a good deal on a tablet
  const scale = letters > 1 ? 1 : phone.width >= 700 && free >= 760 ? 1.4 : phone.width >= 410 && free >= 580 ? 1.1 : 1;
  const wide = Math.min(phone.width, scale > 1.1 ? 620 : 480);
  const slim = wide < 360;
  const size = letters * scale;

  const margin = slim ? 8 : 12;
  const pad = slim ? 7 : 12 * scale;
  const gap = slim ? 5 : 8 * scale;
  const edge = slim ? 9 : 20;
  const across = slim ? 6 : 12 * scale;
  const w = (wide - 2 * edge - across) / 2;
  const label = slim ? { side: 7, above: 3, below: 5, padX: 5, padY: 3 } : { side: 11, above: 4, below: 7, padX: 5, padY: scale > 1 ? 7 : 5 };

  const make = (rim: number, band: number, most: number, low: number, waiting: boolean): Plan => {
    const above = rim + band + label.above + label.padY;
    const under = label.padY + label.below;
    const labels = item.baskets.map(b => labelFor(b, w - 2 * (label.side + label.padX), most - above - under, Math.min(letters, 1.15) * scale));
    return {
      head,
      wide,
      left: (phone.width - wide) / 2,
      free,
      air: 0,
      cloth: { x: margin, w: wide - 2 * margin, pad },
      loaf: { h: 46, gap, size: (slim ? 15 : 16) * size, easy: (slim ? 12.5 : 13.5) * size },
      basket: { w, h: Math.ceil(above + Math.max(...labels.map(l => l.height)) + under), rim, band, low, label, x: [edge, edge + w + across], gap: slim ? 8 : 10 * scale },
      waiting,
      choice,
      labels,
    };
  };
  const tallest = (plan: Plan) => Math.max(...[0, 1, 2, 3].map(n => spotsFor(plan, n).height));

  // the basket, how tall it is while it is empty, whether the empty ones are shown, and the loaves from tall to low
  const ways: [rim: number, band: number, most: number, low: number, waiting: boolean, tall: number, least: number][] = [
    [30, 11, 150, 44, true, 70, 58],
    [24, 10, 128, 38, true, 62, 52],
    [24, 10, 128, 38, false, 62, 52],
    [18, 8, 106, 38, false, 54, 46],
  ];
  if (scale > 1) ways.unshift([Math.round(30 * scale), Math.round(11 * scale), 155 * scale, 50 * scale, true, 72 * scale, 58 * scale]);
  const short = free < 460;
  for (const [rim, band, most, low, waiting, tall, least] of ways) {
    if (waiting && short) continue; // the same for every puzzle on one phone, even if one or two of them would fit
    const plan = make(rim, band, most, low, waiting);
    // rather a little air between the boat and the baskets than loaves as tall as can be
    for (const enough of [24, 0]) {
      for (let h = tall; h >= least; h -= 2) {
        const next = { ...plan, loaf: { ...plan.loaf, h } };
        const spare = free - tallest(next);
        if (spare >= enough) return { ...next, air: Math.min(scale > 1.1 ? 60 : scale > 1 ? 24 : 14, spare / 3) };
      }
    }
  }
  // a very small phone, or very big letters: the page scrolls a little
  return make(18, 8, 120, 38, false);
}

/** Where the baskets, the cloth and the two small buttons under it are once `n` baskets have been filled. */
export type Spots = { baskets: { x: number; y: number; shown: boolean }[]; cloth: { y: number; h: number }; tools: number; height: number };

export function spotsFor(plan: Plan, n: number): Spots {
  const { basket, loaf, cloth } = plan;
  const baskets: Spots['baskets'] = [];
  let y = 0;
  for (let row = 0; row < 2; row++) {
    const full = n > row * 2;
    const tall = full ? basket.h : plan.waiting ? basket.low : 0;
    for (let col = 0; col < 2; col++) {
      const filled = n > row * 2 + col;
      // an empty basket stands on the same table as the full one next to it
      baskets.push({ x: basket.x[col], y: y + (filled ? 0 : Math.max(0, tall - basket.low)), shown: filled || tall > 0 });
    }
    if (tall) y += tall + basket.gap;
  }
  const rows = 4 - n;
  const top = y + (y ? 2 : 0);
  const h = rows ? 2 * cloth.pad + rows * loaf.h + (rows - 1) * loaf.gap : 0;
  const tools = top + h + 2;
  return { baskets, cloth: { y: top, h }, tools, height: !rows ? y : rows === 1 ? top + h : tools + (n ? TOOLS - 2 : Math.max(TOOLS - 2, plan.choice)) };
}

/* ------------------------------ the end ------------------------------ */

/** The page's own space at its foot (GamePage in ui.tsx). */
const UNDER = 20;
/** How much one line of the words at the end takes up, in letter sizes: the big ones, and the verse. */
export const TOLD = 1.32;
export const READ = 1.45;
/** Between the words and the verse, or your pal and the words. */
export const APART = 8;

/** What stands under the four full baskets once it is over. */
export type End = {
  /** The height there is for it. */
  space: number;
  title: string[];
  titleSize: number;
  verse: string[];
  verseSize: number;
  /** How big your pal can be when it comes down to stand there. 0 when there is no room for it. */
  pal: number;
};

export function endFor(plan: Plan, phone: Phone, words: { title: string; verse?: { text: string; place: string } }): End {
  const letters = Math.min(1.3, Math.max(1, phone.letters));
  const space = plan.free - plan.air - spotsFor(plan, 4).height - UNDER;
  const [titleSize, verseSize] = phone.width < 360 ? [18, 14] : [22, 15];
  const title = talk(words.title, (phone.width - 40) / (titleSize * letters));
  const room = (phone.width - 40) / (verseSize * letters);
  const tall = (verse: readonly string[]) => (title.length * titleSize * TOLD + verse.length * verseSize * READ) * letters + (verse.length ? APART : 0);
  let verse: string[] = [];
  if (words.verse) {
    const { text, place } = words.verse;
    verse = [...inLines(text.split(' '), room), place];
    // where it stands has a line of its own, unless there is no room for one more line
    if (tall(verse) > space) verse = inLines([...text.split(' '), place], room);
  }
  const pal = Math.min(132, (space - 24 - tall(verse)) * (240 / 260));
  return { space, title, titleSize, verse, verseSize, pal: pal >= 100 ? pal : 0 };
}

/* ------------------------------ where the loaves lie ------------------------------ */

/** Where each word on the cloth lies, for the words in the order they lie in. */
export function seatsFor(plan: Plan, item: BasketsItem, cloth: readonly number[]): Map<number, Seat> {
  const seats = new Map<number, Seat>();
  const top = spotsFor(plan, 4 - cloth.length / 4).cloth.y + plan.cloth.pad;
  for (let r = 0; r * 4 < cloth.length; r++) {
    const row = cloth.slice(r * 4, r * 4 + 4);
    const room = { width: plan.cloth.w - 2 * plan.cloth.pad, gap: plan.loaf.gap, height: plan.loaf.h, size: plan.loaf.size, easy: plan.loaf.easy };
    seatRow(row.map(at => wordAt(item, at)), room).forEach((seat, i) => {
      seats.set(row[i], { ...seat, x: plan.cloth.x + plan.cloth.pad + seat.x, y: top + r * (plan.loaf.h + plan.loaf.gap) });
    });
  }
  return seats;
}
