// Easy, Medium and Hard as plain data, so that a game's rules (and the tests) can use them. The choice on the page is in
// levels.tsx.

export type Level = 'easy' | 'medium' | 'hard';
export const LEVELS: readonly Level[] = ['easy', 'medium', 'hard'];
export const LEVEL_NAMES: Readonly<Record<Level, string>> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

/** From what was saved, or sent by another phone. Anything that is not one of the three is Medium: the game as it was. */
export function readLevel(raw: unknown): Level {
  return LEVELS.find(l => l === raw) ?? 'medium';
}

/** For shared text and the end page: ", Hard". Medium is not worth a word. */
export function levelWord(level: Level): string {
  return level === 'medium' ? '' : `, ${LEVEL_NAMES[level]}`;
}

/** How well known something in a pack is: 1 nearly everybody knows it, 2 in between (also when it does not say), 3 for people who read the small print. */
export type Known = 1 | 2 | 3;
export const knownOf = (item: { level?: Known }): Known => item.level ?? 2;

/**
 * The items of a pack that suit a level: Easy takes the well known ones and the middle, Hard the middle and the rare ones,
 * Medium takes all. If that leaves fewer than `least`, all of them: a small pack must never run dry.
 */
export function forLevel<T extends { level?: Known }>(items: readonly T[], level: Level, least = 24): readonly T[] {
  if (level === 'medium') return items;
  const fit = items.filter(i => (level === 'easy' ? knownOf(i) <= 2 : knownOf(i) >= 2));
  return fit.length >= least ? fit : items;
}
