// Easy, Medium and Hard, the same three in every game. Medium is the game as it always was. What the other two change is
// up to each game, and it says so in one line under the choice ("Eight tries, and the first letter is given.").
// It is remembered for each game on the phone. Nothing is earned by playing Hard, and nothing is lost by playing Easy:
// your pal gets the same either way.

import React, { useCallback } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';

import type { GameId } from './list';
import { LEVELS, LEVEL_NAMES, readLevel, type Level } from './level';
import { keyOf, useSaved } from './saved';
import { GF, useGameColors } from './ui';

export { LEVELS, LEVEL_NAMES, levelWord, readLevel, type Level } from './level';

/** The level this game is played at on this phone. A puzzle that has begun keeps the level it began with: save that with it. */
export function useLevel(game: GameId): { level: Level; ready: boolean; setLevel: (next: Level) => void } {
  const { value, ready, save } = useSaved(keyOf(game, 'level'), readLevel);
  const setLevel = useCallback((next: Level) => save(next), [save]);
  return { level: value, ready, setLevel };
}

/** The choice itself, and the line that says what it means. */
export function Levels({
  game,
  level,
  onPick,
  says,
  brief,
  off,
  style,
}: {
  game: GameId;
  level: Level;
  onPick: (next: Level) => void;
  /** What each one means in this game: one short line, up to about 70 letters. */
  says: Readonly<Record<Level, string>>;
  /** Without that line, where there is no room for it. A screen reader says it all the same. */
  brief?: boolean;
  /** Levels that can't be picked now (a puzzle that has begun can only get easier, say). */
  off?: readonly Level[];
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useTheme();
  const c = useGameColors(game);
  return (
    <View style={[styles.all, style]}>
      <View accessibilityRole="radiogroup" accessibilityLabel="How hard" style={[styles.row, { borderColor: theme.line, backgroundColor: theme.surface }]}>
        {LEVELS.map(l => {
          const on = l === level;
          const shut = !on && !!off?.includes(l);
          return (
            <PressScale
              key={l}
              haptic="select"
              accessibilityRole="radio"
              accessibilityLabel={`${LEVEL_NAMES[l]}. ${says[l]}`}
              accessibilityState={{ checked: on, disabled: shut }}
              disabled={shut}
              onPress={() => {
                if (!on) onPick(l);
              }}
              style={[styles.one, on ? { backgroundColor: c.main } : null]}>
              <Text maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.name, { color: on ? c.on : theme.ink }]}>
                {LEVEL_NAMES[l]}
              </Text>
            </PressScale>
          );
        })}
      </View>
      {brief ? null : <Text maxFontSizeMultiplier={1.4} accessibilityLiveRegion="polite" style={[styles.says, { color: theme.inkSoft }]}>{says[level]}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 8 },
  row: { flexDirection: 'row', borderWidth: 1, borderRadius: 16, padding: 3 },
  one: { flex: 1, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  name: { fontFamily: GF.semi, fontSize: 16 },
  says: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
