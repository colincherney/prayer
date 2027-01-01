// Mustard Seed: how hard it is to be. A quiet word at the top of the page, and the choice under the bed, where the bed
// shows at once what each one means: it grows, or there is a stone in it. Nobody is asked before they play.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PressScale } from '@/components/saint/GroupKit';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { type Level, LEVEL_NAMES } from '../level';
import { Levels } from '../levels';
import { GF } from '../ui';
import { LEVEL_SAYS } from './words';

/** The level in one word, as tall and as plain as the back button across from it. */
export function LevelButton({ level, open, disabled, onPress }: { level: Level; open: boolean; disabled?: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <PressScale
      haptic="select"
      accessibilityRole="button"
      accessibilityLabel={`How hard: ${LEVEL_NAMES[level]}`}
      accessibilityHint="Opens the choice of Easy, Medium and Hard under the garden"
      accessibilityState={{ expanded: open, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.name, { color: theme.ink }]}>{LEVEL_NAMES[level]}</Text>
    </PressScale>
  );
}

/** The choice, in the place of the row and the words under the bed: `height` is theirs, so that nothing moves. */
export function Choose({ level, small, width, height, onPick }: { level: Level; small: boolean; width: number; height: number; onPick: (next: Level) => void }) {
  return (
    // (on a small phone it is as tall as all the room there is: a little lower, it does not touch the bed)
    <Animated.View entering={enterFade()} style={{ width, height, top: small ? 4 : 0, justifyContent: 'center' }}>
      <View style={{ width: '100%', maxWidth: 400, alignSelf: 'center' }}>
        <Levels game="mustard" level={level} onPick={onPick} says={LEVEL_SAYS} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: { height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 17, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: GF.semi, fontSize: 15.5 },
});
