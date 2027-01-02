// What the Home tab says of today's Manna: a few words on its door (src/components/home), how its six crumbs lie, and where
// a tap goes. The door is always called Manna. Once that is gathered it leads to all the games, where what is still new
// today stands first.
// It never says the word, or whether it was found: only how far along you are.
// Plain TypeScript with no React, so that the tests can run it as it is (tests/games-home.test.cjs).

import { isOver, type Round, TRIES } from './manna/rules';

export type HomeLine = {
  line: string;
  /** For a screen reader, which cannot see the crumbs. */
  say: string;
  route: '/games/manna' | '/games';
  /** How many of the six have been used. Once Manna is over they are gathered up in a little heap. */
  crumbs: number | 'heap';
};

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const tries = (n: number) => (n === 1 ? 'try' : 'tries');

/** `played` is what usePlayed() gives, and `kept` the round Manna has on the phone, which may be an older day's. */
export function homeLine(played: Readonly<Record<string, string>>, kept: Round | null, day: string): HomeLine {
  const round = kept?.day === day ? kept : null;
  if (played.manna === day || (round && isOver(round))) {
    return { line: 'Gathered', say: 'Today\u2019s Manna is gathered. See all the games.', route: '/games', crumbs: 'heap' };
  }
  const used = round?.rows.length ?? 0;
  const left = TRIES - used;
  const say = used ? `${COUNT[used]} ${tries(used)} in, ${COUNT[left].toLowerCase()} to go.` : 'A new five-letter word from the Bible.';
  return { line: used ? `${left} ${tries(left)} left` : 'New today', say: `Today\u2019s Manna. ${say}`, route: '/games/manna', crumbs: used };
}
