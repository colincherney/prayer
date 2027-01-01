// Mustard Seed: what is said about a garden: the verse, the words that are shared, and what a screen reader says of it
// and after each move. Plain data and small functions: the tests run this file as it is.

import { LEVEL_NAMES, type Level } from '../level';
import { type Dir, type Garden, isFull, labelOf, nameOf, roomIn, sideOf, STAGES, type Step } from './rules';

/** The King James text, word for word (checked with a script): Matthew 13, the second half of 31, and 32. */
export const VERSE = {
  text: 'The kingdom of heaven is like to a grain of mustard seed, which a man took, and sowed in his field: Which indeed is the least of all seeds: but when it is grown, it is the greatest among herbs, and becometh a tree, so that the birds of the air come and lodge in the branches thereof.',
  place: 'Matthew 13:31\u201332',
};
/** The end of it by itself, for a garden that got as far as a tree. */
export const SHORT_VERSE = { text: `\u2026 ${VERSE.text.slice(VERSE.text.indexOf('the least of all seeds'))}`, place: 'Matthew 13:32' };

/** What each level means here, in one line under the choice. */
export const LEVEL_SAYS: Readonly<Record<Level, string>> = {
  easy: 'A bigger bed: more room.',
  medium: 'Sixteen plots, good soil.',
  hard: 'One plot has a stone in it.',
};
/** When a garden is full: the way to go on with the same plants in an easier one, and what has happened then. */
export const EASE: Partial<Record<Level, { label: string; done: string }>> = {
  medium: { label: 'A bigger bed', done: 'The same plants, in a bigger bed.' },
  hard: { label: 'Lift the stone', done: 'The stone is out. There is one free plot.' },
};

/** (Medium is not worth a word, as in the other games.) */
export const shareText = (stage: number, link: string, level: Level = 'medium'): string =>
  `I grew a mustard seed into ${STAGES[stage].a}${level === 'medium' ? '' : `, on ${LEVEL_NAMES[level]}`}.\n${link}`;

/** "a sprout", "a sprout and a seedling", "a sprout, a seedling and a sapling". */
export const listed = (things: readonly string[]): string => (things.length < 2 ? things.join('') : `${things.slice(0, -1).join(', ')} and ${things[things.length - 1]}`);

/** The whole garden, row by row, for somebody who cannot see it. */
export function gardenSaid(garden: Garden): string {
  const side = sideOf(garden);
  const plot = (at: number) => {
    const t = garden.tiles.find(o => o.at === at);
    return t ? nameOf(t.stage).toLowerCase() : at === garden.stone ? 'the stone' : 'empty';
  };
  const rows = Array.from({ length: side }, (_, r) => {
    const row = Array.from({ length: side }, (_, c) => plot(r * side + c));
    return `Row ${r + 1}: ${row.every(w => w === 'empty') ? 'all empty' : row.join(', ')}.`;
  });
  return `Your garden. ${garden.tiles.length} of ${roomIn(garden)} plots are taken. ${rows.join(' ')}`;
}

/** What happened in a move, for somebody who cannot see it: what grew, where the new seed is, and whether it is over. */
export function told(step: Step, dir: Dir): string {
  const grew = [...new Set(step.made)].sort((a, b) => a - b).map(s => STAGES[s].a);
  const seed = step.show.find(t => t.how === 'seed');
  return [
    grew.length ? `You grew ${listed(grew)}.` : `Everything slid ${dir}.`,
    seed ? `New: ${labelOf(seed, sideOf(step.play.now)).replace(/^./, c => c.toLowerCase())}.` : '',
    isFull(step.play.now) ? 'The garden is full.' : '',
  ].filter(Boolean).join(' ');
}

/** A line of words broken in two at the space nearest its middle, so that the pal has room beside it. */
export function inTwo(line: string): string {
  const spaces = [...line.matchAll(/ /g)].map(m => m.index);
  if (!spaces.length) return line;
  const at = spaces.reduce((best, i) => (Math.abs(i - line.length / 2) < Math.abs(best - line.length / 2) ? i : best));
  return `${line.slice(0, at)}\n${line.slice(at + 1)}`;
}
