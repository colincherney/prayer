// Everything Four Baskets says: after a pick, at the end, and to the friend you share it with.
// No React here: the tests run this file as it is (tests/games-baskets.test.cjs).
//
// What stands under the title is short, two lines at most, because a boat lies on the shore beside it (BasketsScene).

import { type Level, levelWord } from '../level';
import { type Game, isWon, namedIn, SPILLS, unfilled, type Verdict } from './rules';

/* ------------------------------ easy, medium, hard ------------------------------ */

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const capital = (word: string): string => word[0].toUpperCase() + word.slice(1);

/** What each level means, in one line under the choice, short enough for a small phone. */
export const LEVEL_SAYS: Readonly<Record<Level, string>> = {
  easy: 'Eight spills, and a name to look for.',
  medium: 'Five spills, and we say \u201cso close\u201d.',
  hard: 'Three spills, and no \u201cso close\u201d.',
};

/** Said when a game that has begun is made easier. */
const EASIER: Readonly<Record<Level, string>> = { easy: 'Easy it is.', medium: 'Medium now. We say when you are close.', hard: '' };
export const sayEasier = (game: Game): string => EASIER[game.level];

/* ------------------------------ under the title ------------------------------ */

/** Read out when a new cloth is laid. */
export const START = 'Sixteen words, four baskets. Tap four that go together.';
export const TAP_FOUR = 'Tap four that go together.';
export const FOUR_PICKED = 'Happy with those four?';
export const TOO_MANY = 'Four at a time. Put one back first.';

const FILLED = ['That is a basket. Three to go.', 'Two full, two to go.', 'Only four left. You know what to do.', 'And that is all of them.'];
const AGAIN = 'You tried those already. This one is free.';
/** One after another, as the spills come. The last but one says how near the end is. */
const NOT_THOSE = ['Not those four. Back on the cloth they go.', 'Good thinking, but no. Try another four.', 'Those four have only just met.'];
const ONE_MORE = 'One more spill, and the rest sort themselves.';
/** The same, when three of the four belong together. (On Hard nobody says so.) */
const ONE_OFF = ['So close. One of those is only visiting.', 'Nearly. Three are family, and one is a guest.', 'Three out of four. One is a lost sheep.'];
const ONE_OFF_ONE_MORE = 'So close. One more, and the rest sort themselves.';
const lastSpill = (level: Level): string => `That is ${COUNT[SPILLS[level]]}. Watch the rest sort themselves.`;
const ALL_IN = 'All four, and home in time for supper.';
const ALL_IN_ANYWAY = 'All four are full, one way or another.';

/** On Easy, what is said after a pick is short: the name to look for comes after it. */
const ON_EASY = { close: 'So close.', no: 'Not those.', again: 'You tried those.' };

/** Every line that can stand under the title by itself, so that room can be kept for the longest of them (fit.ts). */
export const EVERY_LINE: readonly string[] = [
  TAP_FOUR, FOUR_PICKED, TOO_MANY, ...FILLED, AGAIN, ...NOT_THOSE, ONE_MORE, ...ONE_OFF, ONE_OFF_ONE_MORE, EASIER.medium,
  ...(Object.keys(SPILLS) as Level[]).map(lastSpill), ALL_IN, ALL_IN_ANYWAY,
];

/** What is said after a pick. `game` is the game once the pick has been made. */
export function sayAfter(verdict: Exclude<Verdict, { is: 'nothing' }>, game: Game): string {
  const n = game.spilled.length;
  const most = SPILLS[game.level];
  if (verdict.is === 'basket') return FILLED[game.filled.length - 1];
  const easy = namedIn(game) !== null && n < most - 1;
  if (verdict.is === 'again') return easy ? ON_EASY.again : AGAIN;
  if (n >= most) return lastSpill(game.level);
  const close = verdict.is === 'close' && game.level !== 'hard';
  if (easy) return close ? ON_EASY.close : ON_EASY.no;
  if (n === most - 1) return close ? ONE_OFF_ONE_MORE : ONE_MORE;
  return close ? ONE_OFF[(n - 1) % ONE_OFF.length] : NOT_THOSE[(n - 1) % NOT_THOSE.length];
}

/** On Easy, the name to look for after what was said last. The short way of putting it is for when the long one does not fit. */
export const lookFor = (name: string, said: string | null): string[] => [...(said ? [`${said} Look for: ${name}`] : []), `Look for: ${name}`];

/* ------------------------------ the end ------------------------------ */

const spills = (n: number): string => `${COUNT[n]} ${n === 1 ? 'spill' : 'spills'}`;

/** The count at the top of the page. */
export const spillCount = (game: Game): string => `${game.spilled.length ? `${game.spilled.length} of ${SPILLS[game.level]} spills` : 'No spills'}${levelWord(game.level)}`;

/** One for each number of spills. */
const WON = [
  'Not a crumb on the floor.',
  'One little spill. The sparrows say thank you.',
  'Two spills. Nobody saw but the sheep.',
  'Three spills. The ants are having a feast.',
  'Four spills, and every basket is full anyway.',
  'Five spills. The birds have never eaten so well.',
  'Six spills, and every crumb picked up again.',
  'Seven spills, and you never gave up.',
];

/** The words at the end. A game that sorted itself gets the verse that Four Baskets comes from. */
export function endWords(game: Game): { line: string; title: string; verse?: { text: string; place: string } } {
  if (isWon(game)) return { line: ALL_IN, title: WON[game.spilled.length] };
  return {
    line: ALL_IN_ANYWAY,
    title: 'The rest sorted themselves. Nothing was wasted.',
    verse: { text: 'Gather up the fragments that remain, that nothing be lost.', place: 'John 6:12' },
  };
}

/** A basket's name the way it is read out: a gap in it ("Hot ____") is said as a word. */
export const spoken = (name: string): string => name.replace(/_+/g, 'blank');

/* ------------------------------ sharing ------------------------------ */

/** What is in each basket, for the picture that is shared: bread, fish, grapes, honey. The drawings show the same. */
const FOOD = ['\u{1F35E}', '\u{1F41F}', '\u{1F347}', '\u{1F36F}'];
/** A basket that filled itself. */
const ITSELF = '\u{1F9FA}';

/**
 * The little picture that is shared: one row for each basket, in the order they were filled. It is made without the
 * puzzle in hand, so no word of it can slip in.
 */
export function shareText(game: Game, url: string): string {
  const name = `Four Baskets${levelWord(game.level)}`;
  const head = isWon(game) ? `${name}, ${spills(game.spilled.length)}` : `${name}. ${capital(spills(SPILLS[game.level]))}, and the rest sorted themselves.`;
  return [head, ...game.filled.map(b => FOOD[b].repeat(4)), ...unfilled(game).map(() => ITSELF.repeat(4)), url].join('\n');
}
