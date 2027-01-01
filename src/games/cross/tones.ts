// The crossword's colours: ink on little tiles of paper, and the game's green for the word being written. Worked out from
// whatever theme or wallpaper the app is in, so that every letter can be read on every kind of tile (4.5 to 1; the tests
// go through all of them).

import { readable } from '@/components/saint/contrast';
import { mixColors, type Theme } from '@/components/saint/theme';

import { gameOf } from '../list';

export type Tones = {
  /** A tile, and the thickness of it that shows underneath. */
  paper: string;
  edge: string;
  /** In the word being written; and the square being written in. */
  wash: string;
  here: string;
  /** The line round the square being written in. */
  ring: string;
  /** A tile that has settled into the page. */
  settled: string;
  letter: string;
  settledLetter: string;
  number: string;
  /** The mark through a letter that is not right. */
  wrong: string;
  /** The game's green, for words on the page. */
  ink: string;
};

export function tonesOf(theme: Theme): Tones {
  const green = gameOf('crossword')?.color ?? theme.accent;
  const far = theme.isDark ? '#ffffff' : '#000000'; // green that is too faint to read goes this way, and stays green
  const paper = mixColors(theme.surface, '#ffffff', theme.isDark ? 0.04 : 0.6);
  const wash = mixColors(paper, green, theme.isDark ? 0.36 : 0.3);
  const here = mixColors(paper, green, theme.isDark ? 0.6 : 0.58);
  const settled = mixColors(theme.bg, green, theme.isDark ? 0.18 : 0.14);
  return {
    paper,
    edge: theme.isDark ? mixColors(theme.bg, '#000000', 0.42) : mixColors(mixColors(theme.bg, '#7A5C34', 0.28), theme.ink, 0.06),
    wash,
    here,
    ring: readable(green, far, [theme.bg, wash], 4),
    settled,
    letter: theme.ink,
    settledLetter: readable(green, far, [settled, wash, theme.bg]),
    number: readable(theme.inkSoft, theme.ink, [paper, wash, here, settled]),
    wrong: readable(theme.isDark ? '#F2A093' : '#B23B30', far, [paper, wash], 3),
    ink: readable(green, far, [theme.bg, theme.surface, wash]),
  };
}
