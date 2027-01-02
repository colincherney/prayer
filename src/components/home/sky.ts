// How words are fitted into the sky over the room and onto the ledge. It is worked out from the widths of the letters, before
// anything is drawn: nothing on the page has to be drawn once to be measured and then drawn again somewhere else.
// Plain TypeScript with no React, so that it can be tested as it is.

/**
 * How wide each letter of the app's two faces is, as a share of its size: the letters in the first string 0.24, in the next
 * 0.28, and so on by 0.04. They are the widths of the semibold, which the lighter ones are a little narrower than.
 */
const WIDTHS = {
  serif: [' \u00A0\u2019\u2018', 'j.,;:!\u00B7', 'il()', 'IJft1', '', 'rs57\u201C\u201D', 'cz3?-', 'aevxy249', 'Sbgkoq68', 'FLYZdhnpu', 'ABEPTV0', 'KRUX', 'CGN', 'DOQ', 'Hw', '', 'm\u2014&', 'M', 'W'],
  default: [' \u00A0', 'Iijl\u2019\u2018', '.,;:!\u00B7', 't()', 'fr', '1', '-', '\u201C\u201D', 'JLaksxz7?', 'EFcehnouvy5', 'BPRSZbdgpq023689', 'T4&', 'ACDKUVXY', 'GHNOQ', '', 'w', '', 'Mm', '', '\u2014', 'W'],
};
export type Face = keyof typeof WIDTHS;
const tables = new Map(Object.entries(WIDTHS).map(([face, rows]) => [face, new Map(rows.flatMap((row, i) => [...row].map(c => [c, 0.24 + i * 0.04] as const)))]));

/** How far a line of text reaches. `tight` is what is taken off after every letter. */
export function reach(text: string, size: number, face: Face, tight = 0): number {
  const table = tables.get(face)!;
  let sum = 0;
  for (const c of text) sum += (table.get(c) ?? 0.6) * size - tight;
  return sum;
}

/** As large as a line of text can be to fit: `size`, or down to the share `least` of it. */
export const fitted = (text: string, size: number, width: number, face: Face, least: number) => Math.max(least, Math.min(1, width / reach(text, size, face))) * size;

/** The lines a text falls into in a column this wide, as the phone would break them. */
export function linesIn(text: string, width: number, size: number, face: Face, tight = 0): string[] {
  const lines: string[] = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(' ')) {
      const more = line ? `${line} ${word}` : word;
      if (line && reach(more, size, face, tight) > width) {
        lines.push(line);
        line = word;
      } else line = more;
    }
    lines.push(line);
  }
  return lines;
}

/** The same number of lines, each about as long as the others: so that no one word is left over on the last of them. */
export function evenLines(text: string, width: number, size: number, face: Face, tight = 0): string[] {
  const count = linesIn(text, width, size, face, tight).length;
  for (let w = width * 0.4; w < width; w += 3) {
    const lines = linesIn(text, w, size, face, tight);
    if (lines.length === count && lines.every(l => reach(l, size, face, tight) <= width)) return lines;
  }
  return linesIn(text, width, size, face, tight);
}

const TIGHT = 0.5;
/** The reference under the verse is set in this size, with this much air over it. */
export const REF = { size: 13, line: 18, air: 6 };
/** What is tried for the verse, best first: how large, and on how many lines at most. */
const TRIED = [[28, 1], [25, 1], [28, 2], [25, 2], [23, 2], [26, 3], [23, 3], [23, 1], [20, 1], [20, 2], [20, 3], [23, 4], [20, 4], [18, 5], [16.5, 6]] as const;

type Room = { top: number; head: number; floor: number; width: number; beside: number; face: Face; k: number; small: number; must: boolean };
type InTheSky = { size: number; line: number; lines: string[]; foot: number };
/**
 * How the day's verse is set in the sky, as large as it goes. `top` is where it begins. Above `head`, which is the top of your
 * pal's, it may go right across (`width`); further down it has to keep to the column beside your pal (`beside`). `floor` is
 * where the sky ends. Where it cannot end above that it is null, or, if it `must` be up here, as far up as it can be.
 * `k` is how much larger than usual the verse is set, and `small` the same for its reference.
 */
function fit(quote: string, ref: string, { top, head, floor, width, beside, face, k, small, must }: Room): InTheSky | null {
  let highest: InTheSky | null = null;
  for (const [base, most] of TRIED) {
    const size = base * k;
    const line = Math.round(size * 1.22);
    const under = (REF.air + REF.line) * small;
    const across = Math.min(width, top + most * line + under <= head ? width : beside);
    const lines = evenLines(quote, across, size, face, TIGHT);
    const foot = top + lines.length * line + under;
    const reaches = lines.map(l => reach(l, size, face, TIGHT));
    const longest = Math.max(...reaches);
    // (and a short word left over all the same, or one that is too long by itself: another size)
    if (across < reach(ref, REF.size * small, face) || lines.length > most || longest > across || reaches[lines.length - 1] < longest * 0.42) continue;
    if (foot <= floor) return { size, line, lines, foot };
    if (must && !(highest && highest.foot <= foot)) highest = { size, line, lines, foot };
  }
  return highest;
}

let last: { key: string; set: InTheSky | null } | null = null;
/** The same, and what it came to is kept: the page is drawn a few times as it opens, each time with the same verse in the same place. */
export function inTheSky(quote: string, ref: string, room: Room): InTheSky | null {
  const key = JSON.stringify([quote, ref, room]);
  if (last?.key !== key) last = { key, set: fit(quote, ref, room) };
  return last.set;
}
