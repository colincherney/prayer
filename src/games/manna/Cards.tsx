// What can lie over the board: how to play (shown once ever, and again from the "?" at the top, where a word that turns
// out too hard can be made easier), the offer of a new day's word when midnight passes in the middle of one, and, until
// the first letter is typed, the choice of level over the last empty rows.
// The board stays where it is under a card, but faint.

import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/components/saint/theme';

import { Levels, type Level } from '../levels';
import { Button, GF, Panel } from '../ui';
import { Row, ROW_TURNS } from './Board';
import { type Look } from './look';
import { LEVEL_SAYS } from './rules';

/** How much of the board is seen under a card. */
const FAINT = 0.2;
/** What a card lies over. While there is one it is faint, and a screen reader passes it by. */
export function Beneath({ covered, children }: { covered: boolean; children: React.ReactNode }) {
  const seen = useSharedValue(covered ? FAINT : 1);
  useEffect(() => {
    seen.set(withTiming(covered ? FAINT : 1, { duration: 220 }));
  }, [covered, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get() }));
  return (
    <Animated.View accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} style={[styles.beneath, style]}>
      {children}
    </Animated.View>
  );
}

/**
 * A card in the middle of the board's own room, which is `room` tall and begins `top` below the page's head. One that is
 * taller than that (a small phone, large words) grows down over the keys, never up over the title.
 * `onAway`: a tap beside the card puts it away too.
 */
function Over({ top, room, small, onAway, children }: { top: number; room: number; small: boolean; onAway?: () => void; children: React.ReactNode }) {
  return (
    <Animated.View accessibilityViewIsModal pointerEvents="box-none" entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} style={[styles.over, { top, minHeight: room }]}>
      {onAway ? <Pressable accessible={false} onPress={onAway} style={[styles.away, { height: room }]} /> : null}
      <Panel style={[styles.card, small && styles.cardSmall]}>{children}</Panel>
    </Animated.View>
  );
}

// An example that turns over as the real rows do. Neither word is in the King James Bible, so it can never give a day's
// word away.
const GUESS = 'crumb';
const ANSWER = 'comet';

export type Place = { top: number; room: number; small: boolean };

export function HowTo({
  look,
  onClose,
  levels,
  ...place
}: Place & {
  look: Look;
  onClose: () => void;
  /** Asked for from the "?": how hard it is can be changed here too, though a word that has begun can only get easier. */
  levels?: { level: Level; off: readonly Level[]; onPick: (next: Level) => void };
}) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const { small } = place;
  const [step, setStep] = useState<'typed' | 'turning' | 'turned'>('typed');
  useEffect(() => {
    if (step === 'turned') return;
    const t = setTimeout(() => setStep(step === 'typed' && !reduce ? 'turning' : 'turned'), step === 'typed' ? 700 : ROW_TURNS + 60);
    return () => clearTimeout(t);
  }, [step, reduce]);
  const words = [styles.words, small && styles.wordsSmall, { color: theme.ink }];
  return (
    <Over {...place} onAway={onClose}>
      <Text maxFontSizeMultiplier={1.3} style={words}>A new Bible word falls every morning, like manna. Find it in six{'\u00a0'}tries.</Text>
      <View accessible accessibilityRole="image" accessibilityLabel="An example. C, right place. M, somewhere else in the word.">
        <Row quiet at={0} letters={GUESS} answer={step === 'typed' ? '' : ANSWER} turning={step === 'turning'} size={small ? 34 : 42} gap={5} look={look} />
      </View>
      <Text maxFontSizeMultiplier={1.3} style={words}>
        <Text style={styles.strong}>C</Text> is in the right place. <Text style={styles.strong}>M</Text> is in the word, but somewhere else.
      </Text>
      {levels ? <Levels game="manna" level={levels.level} off={levels.off} onPick={levels.onPick} says={LEVEL_SAYS} style={styles.levels} /> : null}
      <Button label="Got it" game="manna" onPress={onClose} style={styles.button} />
    </Over>
  );
}

export function NewDay({ onGo, onStay, ...place }: Place & { onGo: () => void; onStay: () => void }) {
  const { theme } = useTheme();
  return (
    <Over {...place}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.words, { color: theme.ink }]}>It is a new day, and there is fresh manna on the ground.</Text>
      <View style={{ alignSelf: 'stretch', gap: 4 }}>
        <Button label="Today’s word" game="manna" onPress={onGo} style={styles.button} />
        <Button label="Finish this one first" kind="plain" onPress={onStay} style={styles.button} />
      </View>
    </Over>
  );
}

/** How tall the choice of level is, in a page this wide with words set this much larger. */
export const choiceNeeds = (width: number, grown: number): number => 66 + 21 * grown * (width - 40 < 256 * grown ? 2 : 1);

/** Easy, Medium and Hard, on the page itself, over rows of the board that are still empty. Gone with the first letter. */
export function Choice({ at, level, onPick }: { at: { top: number; height: number }; level: Level; onPick: (next: Level) => void }) {
  const { theme } = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} style={[styles.choice, at, { backgroundColor: theme.bg }]}>
      <Levels game="manna" level={level} onPick={onPick} says={LEVEL_SAYS} style={styles.choiceWide} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  beneath: { flex: 1 },
  over: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  away: { position: 'absolute', left: 0, right: 0, top: 0 },
  card: { width: '100%', maxWidth: 380, alignItems: 'center', gap: 14 },
  cardSmall: { padding: 14, gap: 10 },
  words: { fontFamily: GF.medium, fontSize: 16.5, lineHeight: 23, textAlign: 'center' },
  wordsSmall: { fontSize: 15, lineHeight: 21 },
  strong: { fontFamily: GF.bold },
  levels: { alignSelf: 'stretch' },
  button: { alignSelf: 'stretch' },
  choice: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  choiceWide: { width: '100%', maxWidth: 340 },
});
