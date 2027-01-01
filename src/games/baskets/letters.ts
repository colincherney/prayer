// How wide words are, and how to set them in lines. It is worked out from the letters, before anything is drawn, so
// that in Four Baskets no word is ever cut off or broken in the middle, on any phone.
// No imports: the tests run this file as it is (tests/games-baskets.test.cjs).

/**
 * Playfair Display SemiBold, read from the font file: thousandths of the letter size. (Medium is no wider.) The numbers
 * are the tall ones (lining-nums), as wide as they are in Bold: they only stand in the names.
 */
const LETTER: Record<string, number> = {
  a: 511, b: 578, c: 493, d: 592, e: 505, f: 345, g: 545, h: 602, i: 308, j: 287, k: 574, l: 303, m: 899,
  n: 608, o: 559, p: 593, q: 578, r: 459, s: 457, t: 352, u: 597, v: 501, w: 781, x: 530, y: 514, z: 474,
  A: 655, B: 655, C: 700, D: 758, E: 625, F: 585, G: 724, H: 786, I: 364, J: 352, K: 695, L: 603, M: 909,
  N: 716, O: 775, P: 622, Q: 775, R: 677, S: 569, T: 652, U: 686, V: 655, W: 947, X: 672, Y: 612, Z: 599,
  0: 653, 1: 390, 2: 539, 3: 559, 4: 552, 5: 529, 6: 606, 7: 505, 8: 590, 9: 606,
  ' ': 244, '\u2019': 250, '\u2018': 255, '\u201c': 449, '\u201d': 444, '-': 487, _: 591, '.': 264, ',': 268, ':': 282, '!': 280, '?': 491, '&': 877,
  '(': 318, ')': 318, '\u2026': 830,
};
/** A letter that is not listed (one with an accent) is taken to be a wide one. */
const OTHER = 640;
/** A little more than the letters need: a phone may round each of them up. */
const SLACK = 1.04;

/** The space one line of words takes up, in letter sizes. */
export const LINE = 1.2;

/** How wide some words are, counted in letter sizes: 5 is five times as wide as the letters are big. */
export function wideOf(text: string): number {
  let sum = 0;
  for (const c of text) sum += LETTER[c] ?? OTHER;
  return (sum / 1000) * SLACK;
}
export const widest = (lines: readonly string[]): number => Math.max(...lines.map(wideOf));

function pour(pieces: readonly string[], room: number): string[] {
  const lines: string[] = [];
  for (const piece of pieces) {
    const last = lines.length - 1;
    if (last >= 0 && wideOf(`${lines[last]} ${piece}`) <= room) lines[last] += ` ${piece}`;
    else lines.push(piece);
  }
  return lines;
}

/**
 * Pieces set in lines no wider than `room` (in letter sizes). As few lines as it takes, and then as even as they can
 * be, so that no word is left by itself on the last one. A piece is never broken, even when it is too wide.
 */
export function inLines(pieces: readonly string[], room: number): string[] {
  let lines = pour(pieces, room);
  for (;;) {
    // a hair narrower than the widest line, so that something has to move down
    const next = pour(pieces, widest(lines) - 0.001);
    if (next.length > lines.length || widest(next) >= widest(lines)) return lines;
    lines = next;
  }
}

/** Something that is said, in even lines. Each sentence has lines of its own, unless that takes more of them. */
export function talk(text: string, room: number): string[] {
  const words = text.split(' ');
  const even = inLines(words, room);
  const apart: string[] = [];
  let from = 0;
  words.forEach((word, i) => {
    if (i < words.length - 1 && !/[.?!]$/.test(word)) return;
    apart.push(...inLines(words.slice(from, i + 1), room));
    from = i + 1;
  });
  return apart.length > even.length ? even : apart;
}

/** A word with a space in it can stand on two lines. Any other word stays whole. */
export function onTwo(word: string): string[] {
  const parts = word.split(' ');
  let best = [word];
  for (let i = 1; i < parts.length; i++) {
    const two = [parts.slice(0, i).join(' '), parts.slice(i).join(' ')];
    if (widest(two) < widest(best)) best = two;
  }
  return best;
}
