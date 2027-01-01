// How a question's page is shared out on any phone, so that everything it is about is in sight at once: the clues, every
// answer, and who has answered. Plain sums, like the other games' place.ts, so that the tests can try every phone
// (tests/games-party-fit.test.cjs).

import { linesAt } from '../../happened/words';
import { answerWidth } from './words';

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
  /** How high all the answers are together. */
  options: number;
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
  { ...ROOMY, option: 46, gap: 5, news: false, pal: 36, low: true },
];
const SMALL = { option: 48, gap: 7, pal: 46, news: true, low: false };

/** The letters of an answer, and the air over and under them. (A story's whole title has to fit in half the width.) */
export function answerText(label: string, high: number): { size: number; lead: number; pad: number } {
  const least = high < 48;
  const size = Math.max(13.5, (least ? 14.5 : high < 54 ? 15.5 : 17) - (label.length > 26 ? 2 : label.length > 19 ? 1 : 0));
  return { size, lead: size * 1.3, pad: least ? 4 : high < 54 ? 5 : 8 };
}
/** What is at the two sides of an answer's words, with its edge. And how large they get. */
export const ASIDE = 22;
export const ANSWER_GROWS = 1.2;
/** How high an answer is when it has to be at least `high`. */
export function answerHigh(label: string, high: number, wide: number, big: number): number {
  const { size, lead, pad } = answerText(label, high);
  const grown = Math.min(big, ANSWER_GROWS);
  const lines = Math.min(3, linesAt(label, size * grown, answerWidth(label, size * grown, wide - ASIDE)));
  return Math.max(high, Math.ceil(lines * lead * grown) + 2 * pad + 4);
}

/**
 * `clear` is what the clock and the home bar leave of the page. `big` is how large the phone's own letters are set. With the
 * answers themselves (`labels`) a row is as high as its longest name makes it.
 */
export function pageFor({ clear, answers, labels = [], clues, width = 343, big = 1 }: { clear: number; answers: number; labels?: readonly string[]; clues: boolean; width?: number; big?: number }): Page {
  const rows = Math.ceil(answers / 2);
  const share = (p: Omit<Page, 'middle' | 'rest' | 'options'>): Page => {
    let options = (rows - 1) * p.gap;
    for (let r = 0; r < rows; r++) options += Math.max(p.option, ...labels.slice(r * 2, r * 2 + 2).map(l => answerHigh(l, p.option, (width - p.gap) / 2, big)));
    const rest = BAR + TIME + options + (p.news ? NEWS : 0) + bench(p.pal) + (p.low ? LOW : FOOT);
    return { ...p, options, rest, middle: clear - rest };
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

/* ------------------------------ the pages round the games ------------------------------ */

/** What the pages' own letters grow to: they stop there, whatever the phone is set to. */
const grownTo = (big: number, most: number): number => Math.min(most, Math.max(1, big || 1));

/** The ring round the fire, in the clearing's own units (350 to a page): what is over its back row, and how deep it is. */
export const RING = { back: 156, deep: 242 } as const;
export const ringHigh = (near: number): number => RING.back + RING.deep * near;
/** Any closer and a name would stand on somebody. A host's ring is never at its widest: it was made for a few more choices. */
const CLOSEST = 0.62;
const HOSTS = 0.88;
/** ... and they sit at least this far apart before a line is given room that not everybody needs. */
const EASY = 0.75;
/** The button at the foot of the waiting room, or the line that is there for a friend. */
const START = 70;
/** A row of choices (levels.tsx), and the line that says what a level means. */
const CHOICE = 60;
const SAYS = 29;

type Lobby = { clear: number; /** How wide the whole page is. */ page: number; big: number; host: boolean; small: boolean; /** The two rows of choices are one button. */ folds?: boolean };

/**
 * How high everything is that stands under the ring in the waiting room. For a host it is always reckoned with the most
 * there can be (Who Am I? has two rows of choices; on a small phone they are one): so nobody at the fire has to move when
 * another game is picked.
 */
export function underRing({ big, host, small, says, folds = small }: Omit<Lobby, 'clear' | 'page'> & { says?: boolean }): number {
  const f = grownTo(big, 1.3);
  // (what is said over the buttons takes a second line in larger letters; on a small phone it stays on one, and grows less)
  const line = small ? 5 + 20 * Math.min(f, 1.1) : 6 + 21 * f * (f > 1.1 ? 2 : 1);
  if (host) return line + 58 + (small ? 8 + 46 : 12 + 58) + 5 + 32 * Math.min(f, 1.1) + CHOICE * (folds ? 1 : 2) + (says ? SAYS * f : 0) + 12;
  // (the card of the game, with the three lines that the longest level needs, and the invitation)
  const card = small ? 16 + 72 * f : 28 + 84 * f;
  return line + (small ? 8 : 12) + card + 12 + 50 + 12;
}

/**
 * How close together they sit (1 is as wide as the ring gets), whether there is room to say what a level means, and
 * whether the two rows of choices fold into one button: on a small phone, and where larger letters leave no room for both.
 */
export function ringFor(lobby: Lobby): { near: number; says: boolean; folds: boolean } {
  const { clear, page, host, small } = lobby;
  const fits = (says: boolean, folds: boolean): number => ((clear - START - underRing({ ...lobby, says, folds })) / (page / 350) - RING.back) / RING.deep;
  const most = host ? HOSTS : 1;
  const folds = host && (small || fits(false, false) < CLOSEST);
  const says = host && !folds && fits(true, false) >= EASY;
  return { near: Math.max(CLOSEST, Math.min(most, Math.floor(fits(says, folds) * 100) / 100)), says, folds };
}

/** What the first page needs under its picture, and a page that says how things stand. */
export const belowStart = (big: number, /** A game is named, which can take a second line. */ named = false): number => Math.round(312 + 330 * (grownTo(big, 1.3) - 1)) + (named ? 20 : 0);
/** `lines`: how many the sentence has. */
export const belowStatus = (big: number, lines: number): number => Math.round(188 + 30 * Math.max(3, lines) * grownTo(big, 1.4));

/** The page where a game is picked to play with the pals: how high its picture is, and a game's row, and if it has its line. */
export function pickFor({ clear, big }: { clear: number; big: number }): { picture: number; gap: number; row: number; lines: boolean } {
  const f = grownTo(big, 1.3);
  const lines = f < 1.15;
  const low = clear < 760;
  const row = Math.max(low ? 64 : 78, Math.ceil((lines ? 46 : 25) * f + (low ? 18 : 30)));
  return { picture: clear < 700 ? 150 : 196, gap: low ? 8 : 10, row, lines };
}

/** How high the road is over a story in a room: no more than the walkers need, except where there is plenty. */
export const roadLow = (height: number, across: number): number => (height < 900 ? 112 : Math.round(Math.min(190, height * 0.165) * Math.max(1, across / 440)));
