// Today's three: the games with a new puzzle every morning, which of them are still to play, and what is said when they
// are all done. It is said in more than one place (after the last puzzle, and on the Games page), so the words are kept
// here, and are the same in both.
// Plain TypeScript with no React, so that the tests can run it as it is.

import { GAMES, type Game } from './list';

/** The ones with a new puzzle every day, in the order they stand on their shelves. */
export const TODAYS: readonly Game[] = GAMES.filter(g => g.daily);

/** The ones not finished yet, in order. None at all when the day is done. `played` is what usePlayed() gives. */
export const leftToday = (played: Readonly<Record<string, string>>, day: string): Game[] => TODAYS.filter(g => played[g.id] !== day);

/** When all of them are done. The second one is the softer line under it. */
export const THREE_DONE = 'That\u2019s today\u2019s three.';
export const MORE_SOON = 'More in the morning.';
