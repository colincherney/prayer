// What Ark Stack says: how a game ended, what is shared, and what a screen reader hears.
// The jokes are on us and the animals, never on God or on anybody's faith, and nobody is told they did badly.

import { LEVEL_NAMES, type Level, levelWord } from '../level';

/** What each level means, for the line under the choice. Nothing sways under reduced motion, so there the wind has to stay away. */
export function levelSays(calm: boolean, steady: boolean): Readonly<Record<Level, string>> {
  if (steady) return { easy: 'More room to land, and pals who hold on tight.', medium: 'Not too easy, and not too hard.', hard: 'Less room, and the dove can only move over three times.' };
  return { easy: 'A slow dove. Pals hold on tight.', medium: 'Not too slow, not too fast.', hard: calm ? 'A quick dove. Less room to land.' : 'A quick dove, and gusts of wind.' };
}
/** " on Hard", after "your best". Medium is not worth a word. */
export const onLevel = (level: Level): string => (level === 'medium' ? '' : ` on ${LEVEL_NAMES[level]}`);

/** How many got aboard, from so many up, and what there is to say about it. The same score may end differently next time. */
const ENDINGS: readonly { from: number; lines: readonly string[] }[] = [
  { from: 0, lines: ['Nobody came aboard. It is a very tidy boat, though.', 'The whole crew chose the pool.'] },
  { from: 1, lines: ['One passenger. Plenty of legroom.', 'One pal aboard, and they got to steer.'] },
  { from: 2, lines: ['Two by two, just like the story. Then one big splash.'] },
  { from: 3, lines: ['A small crew with very big hopes.', 'They asked for a sea view. They got all of it.'] },
  { from: 5, lines: ['Everybody says the water is lovely.', 'Nobody fell. We all jumped. That\u2019s our story.', 'Noah had three floors for this. Good to know.'] },
  { from: 8, lines: ['So close to ten that the lamb had started counting.', 'Somebody sneezed. Nobody will say who.'] },
  { from: 10, lines: ['That is a tall one. The giraffes asked how you did it.', 'They held on for dear life, and then for the fun of it.'] },
  { from: 13, lines: ['A fine tall tower, and everybody still speaks the same language.', 'The one at the bottom would like a turn at the top.'] },
  { from: 16, lines: ['Noah measured in cubits. You measure in lambs.', 'They wobbled, they giggled, they swam.'] },
  { from: 20, lines: ['From the top you could see who was late for church.', 'The dove would like to talk about overtime.'] },
  { from: 25, lines: ['The dove has asked for a longer string.', 'The one on top says there is snow up there.'] },
  { from: 30, lines: ['The whale stood up to get a better look.', 'Birds had to go round.'] },
  { from: 40, lines: ['They waved at the moon. The moon waved back.'] },
  { from: 50, lines: ['So many pals. The stars asked you to keep it down.', 'It rained for an hour before anyone at the bottom got wet.'] },
  { from: 75, lines: ['At this height the manna is still warm.'] },
  { from: 100, lines: ['All these pals on one small boat. Noah wants to know your secret.'] },
];
export const LINES: readonly string[] = ENDINGS.flatMap(e => e.lines);

/** The line for this score. `turn` is any number: it chooses among the ones that fit. */
export function endingLine(score: number, turn: number): string {
  const fits = ENDINGS.filter(e => score >= e.from).pop() ?? ENDINGS[0];
  return fits.lines[Math.abs(Math.floor(turn)) % fits.lines.length];
}

export const aboardWords = (n: number): string => (n === 0 ? 'Nobody aboard' : n === 1 ? '1 pal aboard' : `${n} pals aboard`);

/** What goes out when a game is shared, before the link. */
export function shareLine(score: number, level: Level = 'medium'): string {
  const where = level === 'medium' ? '' : `Ark Stack${levelWord(level)}: `;
  if (score === 0) return `${where}I got nobody onto the ark. We all went swimming instead`;
  return `${where}I got ${score} ${score === 1 ? 'pal' : 'pals'} onto the ark before we all went swimming`;
}

/** Said when somebody goes in, so that the rule is learned by playing. */
export const SWIM_WORDS: Readonly<Record<number, string>> = {
  1: 'One in the water. At three, we all swim.',
  2: 'Two in the water. One more and we all go.',
};
/** Said at the first gust. */
export const GUST_WORDS = 'Here comes the wind. Let it blow over.';
export const leanWords = (lean: number): string => (lean < 0 ? 'It\u2019s leaning left. Aim a little to the right.' : 'It\u2019s leaning right. Aim a little to the left.');

/** For a screen reader: how the last one came down. */
export const LANDED_WORDS = { snug: 'Snug.', held: 'A bit off, but it held.', slid: 'That one went for a swim.' } as const;

/** For a screen reader: where the one on the string is. `off` is 1 at the furthest that still holds. `stuck`: the dove can't move over any more. */
export function hangingWords(kind: string, off: number, snug: boolean, stuck = false): string {
  const who = `The ${kind.toLowerCase()}`;
  const side = off < 0 ? 'left' : 'right';
  const end = stuck ? ' The dove can\u2019t move over again.' : '';
  if (snug) return `${who} is right over the middle.${end}`;
  if (Math.abs(off) <= 0.7) return `${who} is a little to the ${side}. It would hold, but the pile would lean.${end}`;
  if (Math.abs(off) <= 1) return `${who} is well to the ${side}. It would only just hold.${end}`;
  return `${who} is too far to the ${side}. It would get wet.${end}`;
}
