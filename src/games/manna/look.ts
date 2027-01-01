// Manna's colours, on whatever theme or wallpaper the app is in. Gold for a letter in its place, periwinkle for one that
// is somewhere else in the word, and a quiet tile for one that is not in it. Each mark also has a shape of its own
// (Board.tsx), so nothing is told by colour alone.

import { contrast, laidOver, readable } from '@/components/saint/contrast';
import { mixColors, type Theme } from '@/components/saint/theme';

import type { Mark } from './rules';

export const GOLD = '#D9A441';
const ON_GOLD = '#2A2118';
/** The app's periwinkle, a shade deeper than elsewhere so that light letters on it can be read (4.5 to 1). */
const PERIWINKLE = '#606ACB';
const ON_PERIWINKLE = '#FFFDF7';

/** `edge` is the line round it: gold is close to some of the wallpapers. */
export type Paint = { bg: string; ink: string; edge?: string };
export type Look = {
  tile: Record<Mark, Paint>;
  key: Record<Mark, Paint>;
  /** An empty place, the line round it, and the line once there is a letter in it. */
  blank: string;
  edge: string;
  typed: string;
  ink: string;
  /** Gold as a word on a card: the day's word, lit up in its verse. */
  lit: string;
};

/** Gold as a word on a card, where it also stands on a wash of its own colour (Verse in ../ui.tsx). */
function litOn(card: string, toward: string): string {
  let gold = readable(GOLD, toward, [card]);
  const washed = () => laidOver(`rgba(${[1, 3, 5].map(i => parseInt(gold.slice(i, i + 2), 16)).join(',')},0.134)`, card);
  for (let i = 0; i < 12 && contrast(gold, washed()) < 4.5; i++) gold = mixColors(gold, toward, 0.1);
  return gold;
}

export function lookOf(theme: Theme): Look {
  const right = { bg: GOLD, ink: ON_GOLD, edge: '#BD8930' };
  const near = { bg: PERIWINKLE, ink: ON_PERIWINKLE };
  // A warm grey-brown on a light page, like a crust, and a lighter shade of the page on a dark one. A few wallpapers are
  // mid-toned, and leave less room between the page and its ink.
  const roomy = contrast(theme.ink, theme.bg) > 8;
  const quiet = theme.isDark ? mixColors(theme.bg, theme.ink, 0.16) : mixColors(theme.bg, '#6E5F4B', roomy ? 0.25 : 0.1);
  const no = { bg: quiet, ink: readable(theme.inkSoft, theme.ink, [quiet]), edge: mixColors(quiet, theme.ink, 0.04) };
  // On a dark page a letter that is out sinks: below the page where the keys are lighter than it, level with it where
  // they are not. Its letter dims as far as it can and still be read.
  const keysAreLighter = contrast(theme.surface, '#000000') > contrast(theme.bg, '#000000') + 0.05;
  const sunk = keysAreLighter ? mixColors(theme.bg, '#000000', 0.38) : theme.bg;
  const dim = readable(mixColors(sunk, theme.ink, 0.4), theme.ink, [sunk]);
  return {
    tile: { right, near, no },
    key: { right, near, no: theme.isDark ? { bg: sunk, ink: dim } : no },
    blank: theme.surface,
    edge: mixColors(theme.bg, theme.ink, 0.15),
    typed: mixColors(theme.bg, theme.ink, 0.5),
    ink: theme.ink,
    lit: litOn(theme.surface, theme.isDark ? '#FFF3D6' : '#4A2F00'),
  };
}
