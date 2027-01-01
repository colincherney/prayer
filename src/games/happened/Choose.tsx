// How hard it is to be: a quiet word at the top of the page, and a card that comes to the top of the stack when somebody
// asks for it. Nobody is asked before they play.

import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeOut, useReducedMotion } from 'react-native-reanimated';

import { PressScale } from '@/components/saint/GroupKit';
import { enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { type Level, LEVEL_NAMES, LEVELS } from '../level';
import { Levels } from '../levels';
import { LEAVE } from '../motion';
import { GF } from '../ui';
import { SHADOW } from './Card';
import { canBecome, type Round } from './rules';
import { SAYS } from './words';

/** The level in one word. It is as tall and as plain as the back button across from it. */
export function LevelButton({ level, open, onPress }: { level: Level; open?: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <PressScale
      haptic="select"
      accessibilityRole="button"
      accessibilityLabel={`How hard: ${LEVEL_NAMES[level]}`}
      accessibilityHint="Opens the choice of Easy, Medium and Hard"
      accessibilityState={{ expanded: !!open }}
      onPress={onPress}
      style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.name, { color: theme.ink }]}>{LEVEL_NAMES[level]}</Text>
    </PressScale>
  );
}

/**
 * The choice, on a card of its own over the others. It is a piece of the page and not of their paper, so that it looks as
 * it does in every other game. Without a `round` it is for the next one, and all three can be had.
 */
export function Choose({ level, round, onPick }: { level: Level; round?: Round; onPick: (next: Level) => void }) {
  const { theme } = useTheme();
  const reduced = useReducedMotion();
  const off = round ? LEVELS.filter(l => l !== level && !canBecome(round, l)) : [];
  const page = /^#[0-9a-f]{6}$/i.test(theme.bg) ? theme.bg : theme.isDark ? '#171233' : '#F5EFE6';
  return (
    <Animated.View
      accessibilityViewIsModal
      // (a tap beside the three words stays here: outside the card it goes back to the others)
      onStartShouldSetResponder={() => true}
      entering={reduced ? undefined : enterUp()}
      exiting={reduced ? undefined : FadeOut.duration(LEAVE.duration)}
      style={[StyleSheet.absoluteFill, styles.card, { backgroundColor: page, borderColor: theme.line, boxShadow: SHADOW }]}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>How hard?</Text>
      <Levels game="happened" level={level} onPick={onPick} says={SAYS} off={off} />
      {off.length || !round ? (
        <Text maxFontSizeMultiplier={1.3} style={[styles.note, { color: theme.inkSoft }]}>{round ? 'A round can only get easier once it has begun.' : 'For your next round.'}</Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: { height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 17, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: GF.semi, fontSize: 15.5 },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, justifyContent: 'center', gap: 14, paddingHorizontal: 20 },
  title: { fontFamily: GF.semi, fontSize: 26, lineHeight: 34, textAlign: 'center' },
  note: { fontFamily: GF.medium, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
