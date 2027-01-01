// The one line about the games on the Home tab (drawn by TodayLine.tsx): what it says, how its six crumbs lie, and where a
// tap goes. First today's Manna, then whichever of today's others is still to play, then nothing more until tomorrow.
// It never says the word, or whether it was found: only how far along you are.
// Plain TypeScript with no React, so that the tests can run it as it is (tests/games-home.test.cjs).

import { contrast, readable } from '@/components/saint/contrast';

import type { Game } from './list';
import { isOver, type Round, TRIES } from './manna/rules';
import { leftToday, MORE_SOON, THREE_DONE } from './today';

export type HomeLine = {
  words: string;
  /** The same in fewer words, for a narrow phone. */
  few: string;
  /** For a screen reader, which cannot see the crumbs. */
  say: string;
  route: Game['route'] | '/games';
  /** How many of the six have been used. Once Manna is over they are gathered up in a little heap. */
  crumbs: number | 'heap';
};

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const tries = (n: number) => `${COUNT[n]} ${n === 1 ? 'try' : 'tries'}`;

/** What the other daily ones are called when one of them is offered. */
const OFFER: Partial<Record<Game['id'], { ask: string; say: string }>> = {
  crossword: { ask: 'Crossword?', say: 'Play today\u2019s crossword.' },
  whoami: { ask: 'Who Am I?', say: 'Play today\u2019s Who Am I?' },
};

/** `played` is what usePlayed() gives, and `kept` the round Manna has on the phone, which may be an older day's. */
export function homeLine(played: Readonly<Record<string, string>>, kept: Round | null, day: string): HomeLine {
  const round = kept?.day === day ? kept : null;
  if (played.manna !== day && !(round && isOver(round))) {
    const used = round?.rows.length ?? 0;
    const words = used ? `${tries(TRIES - used)} left` : 'Today\u2019s Manna';
    const say = used ? `${tries(used)} in, ${COUNT[TRIES - used].toLowerCase()} to go.` : 'A new five-letter word from the Bible.';
    return { words, few: words, say: `Today\u2019s Manna. ${say}`, route: '/games/manna', crumbs: used };
  }
  const next = leftToday(played, day).find(g => g.id !== 'manna');
  if (!next) return { words: THREE_DONE, few: THREE_DONE, say: `${THREE_DONE} ${MORE_SOON} See all the games.`, route: '/games', crumbs: 'heap' };
  const { ask, say } = OFFER[next.id] ?? { ask: `${next.name}?`, say: `Play ${next.name}.` };
  return { words: `Gathered. ${ask}`, few: ask, say: `Today\u2019s Manna is gathered. ${say}`, route: next.route, crumbs: 'heap' };
}

const GOLDEN = '#EBBC6A';
const BAKED = '#C98A45';
const BURNT = '#5A2E12';
/**
 * The crumbs' colours on a page whose own colour is `ground`: golden on a dark one, and on a light one baked as dark as
 * it has to be to be seen. `hollow` is the inside of one that is not used yet.
 */
export function crumbColors(ground: string): { crust: string; hollow: string } {
  return contrast(GOLDEN, ground) >= 4.5 ? { crust: GOLDEN, hollow: ground } : { crust: readable(BAKED, BURNT, [ground], 3), hollow: 'rgba(255,253,247,0.7)' };
}
