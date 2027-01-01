// Potluck's rose, for words that stand on a card. The shared ink (useGameColors) is fitted to the page, and at night a
// card is lighter than the page, so there it has to go a little further to be read.

import { readable } from '@/components/saint/contrast';
import { useTheme } from '@/components/saint/theme';

import { gameColors, type GameColors } from '../ui';

export function useRose(): GameColors {
  const { theme } = useTheme();
  const c = gameColors('potluck', theme);
  return { ...c, ink: readable(c.ink, theme.isDark ? '#ffffff' : '#000000', [theme.surface, theme.bg]) };
}
