// What Potluck says while it is played, and how big it says it: everything that can be worked out without drawing.
// Plain TypeScript with no React, so that the tests can run it.

import { evenWidth, linesAt } from '../happened/words';
import { capital, together } from '../party/ui/words';

/** Whose card won. `names` are "the blue lamb", or "you". */
export function whoBrought(names: readonly string[]): string {
  if (!names.length) return 'Too good to choose';
  if (names.length === 1) return names[0] === 'you' ? 'You brought it. Take a bow.' : `${capital(names[0])} brought it`;
  if (names.length < 4) return `${capital(together(names))} share it`;
  return `${['A four', 'A five', 'A six', 'A seven', 'An eight'][names.length - 4] ?? 'A big'}-way tie`;
}

/** Who everybody is waiting for. */
export function waitingFor(names: readonly string[]): string {
  if (!names.length) return 'That is everyone.';
  return names.length < 3 ? `Waiting for ${together(names)}.` : `Waiting for ${names.length} more.`;
}

/** A dish that nobody voted for is not a failure: there is always somebody who takes it home. */
export const votesFor = (n: number): string => (n ? `${n} ${n === 1 ? 'vote' : 'votes'}` : 'leftovers');

const pick = (lines: readonly string[], round: number): string => lines[(Math.max(1, round) - 1) % lines.length];

/** Nobody laid a card. */
export const emptyTable = (round: number): string =>
  pick(
    [
      'Everyone thought somebody else was bringing it. Classic potluck.',
      'Not one dish. The sheep say the tablecloth is delicious, so there is that.',
      'Nothing on the table but elbows. There is always the next one.',
    ],
    round,
  );

/** There were cards, and nobody voted. */
export const nobodyChose = (round: number): string =>
  pick(['Nobody could pick just one, so everybody gets seconds.', 'No votes at all. We will call it a feast and say no more.', 'The judges were busy eating. Everyone goes home full.'], round);

/**
 * How big to write something of so many letters, in points, so that it stays within `rows` rows of this width. It
 * never gets smaller than `least`: then it takes another row.
 */
export function sizeFor(letters: number, width: number, { rows = 4, most = 23, least = 17 } = {}): number {
  for (let size = most; size > least; size--) if (Math.ceil((letters * size * 0.54) / width) <= rows) return size;
  return least;
}

/**
 * How big to write a small card that has `width` for its words: smaller only when one of its words would not fit.
 * `grown` is how much bigger the phone will draw it than it is told to (letters.ts); `large` is for a card with a lot of
 * room on it.
 */
export function letterSize(card: string, width: number, grown = 1, large = false): number {
  const word = Math.max(1, ...card.split(' ').map(w => w.length));
  const most = (width > 140 ? 17 : width > 125 ? 16 : 14.5) + (large ? 2.5 : 0);
  // (never smaller than 12 as it is seen: that is for Mahershalalhashbaz)
  return Math.max(12 / grown, Math.min(most, Math.floor((width / grown / (word * 0.55)) * 2) / 2));
}

/** How crooked each card lies, in degrees: put down by hand, but tidily. */
export const TILT = [-0.7, 0.5, 0.6, -0.8, -0.4, 0.7, 0.3, -0.6] as const;

/**
 * How big to write who won, and how wide a box to set it in: on one row if it can be, and otherwise on two of about the
 * same length, so that no small word is left on a row by itself.
 */
export function titleFit(title: string, width: number): { size: number; box?: number } {
  // (bold letters are a little wider than the ones that were measured)
  const bold = 1.03;
  for (let size = 25; size >= 20; size--) if (linesAt(title, size * bold, width) === 1) return { size };
  return { size: 23, box: evenWidth(title, 23 * bold, width) };
}

/** How long a card is read out for as it is turned over, in milliseconds: longer for a longer one, and never so long that reading takes up the time to vote. */
export function readingTime(cards: readonly string[], seconds: number): number[] {
  const wanted = cards.map(c => Math.min(2400, 850 + c.length * 27));
  const all = wanted.reduce((a, b) => a + b, 0);
  const most = seconds > 0 ? seconds * 1000 * 0.42 : Infinity;
  return wanted.map(ms => Math.round(all > most ? (ms * most) / all : ms));
}
