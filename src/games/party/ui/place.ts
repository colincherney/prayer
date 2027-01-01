// How a question's page is shared out on any phone, so that everything it is about is in sight at once: the clues, every
// answer, and who has answered. Plain sums, like the other games' place.ts, so that the tests can try every phone
// (tests/games-party-fit.test.cjs).

import { linesAt } from '../../happened/words';

/** The bar at the top with its back button, the line that shows the time, and the button at the foot with its edges. */
const BAR = 50;
const TIME = 17;
const FOOT = 70;
/** The same where every point counts: a lower button, and less air round it. */
const LOW = 60;
/** "3 of 5 have answered." with the air over it. */
const NEWS = 30;
/** What a pal of this size takes on the bench, with its log and its score (Seat.tsx and Bench.tsx). */
const bench = (pal: number): number => Math.ceil(pal * 1.133) + 34;
/** The air at the two ends of the middle. */
export const AIR = 7;

export type Page = {
  /** An answer is at least this high, with this much between two of them. */
  option: number;
  gap: number;
  /** How big the pals on the bench are. */
  pal: number;
  /** The button at the foot is the lower one. */
  low: boolean;
  /** There is a line for who has answered. Where there is not, the words at the foot tell it. */
  news: boolean;
  /** How much is left for what is asked, and how much all the rest takes. */
  middle: number;
  rest: number;
};

const ROOMY = { option: 60, gap: 10, pal: 56, news: true, low: false };
/** What gives way first when the clues need the room, and what after that. */
const TIGHTER = [
  { ...ROOMY, option: 54, gap: 8 },
  { ...ROOMY, option: 48, gap: 7 },
  { ...ROOMY, option: 48, gap: 7, news: false },
  { ...ROOMY, option: 48, gap: 7, news: false, pal: 44 },
  { ...ROOMY, option: 46, gap: 6, news: false, pal: 36, low: true },
];
const SMALL = { option: 48, gap: 7, pal: 46, news: true, low: false };

/** `clear` is what the clock and the home bar leave of the page. `big` is how large the phone's own letters are set. */
export function pageFor({ clear, answers, clues, width = 343, big = 1 }: { clear: number; answers: number; clues: boolean; width?: number; big?: number }): Page {
  const rows = Math.ceil(answers / 2);
  const share = (p: Omit<Page, 'middle' | 'rest'>): Page => {
    const rest = BAR + TIME + rows * p.option + (rows - 1) * p.gap + (p.news ? NEWS : 0) + bench(p.pal) + (p.low ? LOW : FOOT);
    return { ...p, rest, middle: clear - rest };
  };
  if (!clues) return share(clear < 620 ? SMALL : ROOMY);
  const ways = [ROOMY, ...TIGHTER].map(share);
  return ways.find(p => cluesFor({ h: p.middle, width, big }).fits) ?? ways[ways.length - 1];
}

/* ------------------------------ the clues ------------------------------ */

/**
 * The newest clue is said by whoever is under the cloth: they stand on the left, and it is in a bubble beside them. The
 * ones before it are under the two of them, on one sheet.
 */
export type Clues = {
  /** How tall the person is, and how wide the words beside them can be. */
  person: number;
  bubble: number;
  newest: Letters;
  older: Letters;
  /** How high the clues that are out now are, all together. */
  tall: number;
  /** Five clues fit, as long as they ever are. */
  fits: boolean;
};
type Letters = { size: number; lead: number };

/**
 * As long as a clue gets, and one of the ordinary length. The page is measured for a long one in the bubble and two long
 * and two ordinary ones on the sheet, whatever the clues are, so that nothing moves or changes size as they come in. (Of
 * all that were ever written, the longest five together are not as long as that.)
 */
const LONGEST = 'My husband\u2019s family had come from Bethlehem, because there was no bread there at all.';
const USUAL = 'I grew up in Moab, and so did my sister-in-law, a good while ago.';
/** ... and as if it were set a little larger. */
const SPARE = 1.03;
const LETTERS: readonly (readonly [Letters, Letters])[] = [
  [{ size: 17.5, lead: 24 }, { size: 16, lead: 22 }],
  [{ size: 17, lead: 23 }, { size: 15.5, lead: 21 }],
  [{ size: 16.5, lead: 22 }, { size: 15, lead: 20 }],
  [{ size: 16, lead: 21 }, { size: 14.5, lead: 19 }],
  [{ size: 15.5, lead: 20 }, { size: 14, lead: 18 }],
  [{ size: 15, lead: 19.5 }, { size: 13.5, lead: 17.5 }],
];
/** The person is as tall as the room allows, and never so small that nobody can see who it is when the cloth comes off. */
const TALLEST = 168;
const SHORTEST = 72;
/** Somebody is this wide for their height (BOARD in whoami/drawing.ts). */
const SLIM = 120 / 158;

/** Between the person and the bubble, and between the bubble and the sheet. */
export const BESIDE = 10;
export const BETWEEN = 8;
/** The edges inside the bubble, and "Clue 3 of 5" over its words. */
export const BUBBLE = { x: 13, y: 9, head: 18 } as const;
/** The edges inside the sheet, the number before each clue, and the air between two of them. */
export const SHEET = { x: 13, y: 9, n: 18, between: 4 } as const;
/** The letters of a clue grow with the phone's own, up to this much. */
export const GROWS = 1.3;

/** How wide the words on the sheet can be. */
export const underWide = (width: number, big: number): number => width - 2 * SHEET.x - SHEET.n * Math.min(big, GROWS) - 3;

/** How high one clue is in the bubble beside somebody `person` high, and how high one is on the sheet. */
const bubbleWide = (width: number, person: number): number => width - Math.ceil(person * SLIM) - BESIDE - 2 * BUBBLE.x - 3;
const inBubble = (clue: string, { size, lead }: Letters, wide: number, grown: number): number => linesAt(clue, size * grown, wide) * lead * grown + BUBBLE.head * grown + 2 * BUBBLE.y + 3;
const onSheet = (clue: string, { size, lead }: Letters, wide: number, grown: number): number => linesAt(clue, size * grown, wide) * lead * grown;
/** The sheet with everything on it, and the air over it. */
const sheetOf = (clues: readonly number[]): number => (clues.length ? BETWEEN + 2 * SHEET.y + 3 + (clues.length - 1) * SHEET.between + clues.reduce((sum, high) => sum + high, 0) : 0);

type Sizes = Omit<Clues, 'tall'>;
/** What was worked out for a place of some size. The page asks again and again, and there are only a few answers. */
const known = new Map<string, Sizes>();

/** The largest letters that five long clues fit with, and then the tallest person that leaves room for them. */
function sizesFor(room: number, width: number, grown: number): Sizes {
  const key = `${room} ${width} ${grown}`;
  const before = known.get(key);
  if (before) return before;
  const wide = underWide(width, grown);
  let found: Sizes | undefined;
  for (const [, older] of LETTERS) {
    const sheet = sheetOf([LONGEST, LONGEST, USUAL, USUAL].map(clue => onSheet(clue, older, wide / SPARE, grown)));
    for (let person = TALLEST; person >= SHORTEST && !found; person -= 8) {
      if (person + sheet > room) continue;
      const bubble = bubbleWide(width, person);
      // (beside somebody tall there is often room for larger letters in the bubble than on the sheet)
      const newest = LETTERS.map(l => l[0]).find(l => l.size >= older.size && inBubble(LONGEST, l, bubble / SPARE, grown) + sheet <= room);
      if (newest) found = { person, bubble, newest, older, fits: true };
    }
    if (found) break;
  }
  const [newest, older] = LETTERS[LETTERS.length - 1];
  const sizes = found ?? { person: SHORTEST, bubble: bubbleWide(width, SHORTEST), newest, older, fits: false };
  if (known.size > 40) known.clear();
  known.set(key, sizes);
  return sizes;
}

export function cluesFor({ h, width, big = 1, lines = [] }: { h: number; width: number; big?: number; lines?: readonly string[] }): Clues {
  const grown = Math.min(big, GROWS);
  const sizes = sizesFor(h - 2 * AIR, width, grown);
  const last = lines[lines.length - 1];
  const said = last ? inBubble(last, sizes.newest, sizes.bubble, grown) : 0;
  const sheet = sheetOf(lines.slice(0, -1).map(clue => onSheet(clue, sizes.older, underWide(width, big), grown)));
  return { ...sizes, tall: Math.ceil(Math.max(sizes.person, said) + sheet) + 2 * AIR };
}

/** The answer is in the bubble, and why under it. The clues stay on their sheet for as long as they have room there too. */
export const ANSWER = { name: { size: 23, lead: 29 }, why: { size: 15, lead: 21 }, ref: 20 } as const;
export function answerFor({ h, width, big = 1, lines, name, why, clues }: { h: number; width: number; big?: number; lines: readonly string[]; name: string; why: string; clues: Clues }): { sheet: boolean } {
  const grown = Math.min(big, GROWS);
  const said = (linesAt(name, ANSWER.name.size * grown, clues.bubble) * ANSWER.name.lead + linesAt(why, ANSWER.why.size * grown, clues.bubble) * ANSWER.why.lead + ANSWER.ref + BUBBLE.head) * grown + 2 * BUBBLE.y + 7;
  const sheet = sheetOf(lines.map(clue => onSheet(clue, clues.older, underWide(width, big), grown)));
  return { sheet: Math.max(clues.person, said) + sheet + 2 * AIR <= h };
}
