// Mustard Seed: what is under the bed: the row of stages, and two lines of words. All of it waits until what it tells of
// has happened in the garden. First the two trees meet, and only then does it say what they became.

import React, { memo, useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { type Level, LEVEL_NAMES } from '../level';
import { GF } from '../ui';
import { MEET } from './Bed';
import { Row, rowHeight } from './Row';
import { STAGES } from './rules';

/** By then what grew has been seen to grow. */
const AFTER = MEET + 140;

/** One line of words. When it changes, the new one fades in. Letters that are too big for the page shrink to fit. */
const Line = memo(function Line({ soft, strong, small }: { soft: string; strong?: string; small: boolean }) {
  const { theme } = useTheme();
  return (
    <Animated.Text
      key={`${soft}${strong ?? ''}`}
      entering={enterFade()}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.7}
      maxFontSizeMultiplier={1.3}
      style={[styles.line, small ? styles.small : styles.large, { color: theme.inkSoft }]}>
      {soft}
      {strong ? <Text style={[styles.strong, { color: theme.ink }]}>{strong}</Text> : null}
    </Animated.Text>
  );
});

/** How tall the two lines are. `scale`: how much bigger the person wants their letters. */
const wordsHeight = (small: boolean, scale: number) => Math.ceil((small ? styles.small : styles.large).lineHeight * 2 * scale);
/** How tall all of it is, without the gaps, for a row of stages this big. */
export const underHeight = (chip: number, small: boolean, scale: number) => rowHeight(chip) + wordsHeight(small, scale);

/** Two short lines. */
export type Said = readonly [string, string];

/** This garden so far, and the best there ever was at this level. Or what to do, the first time. */
export const Under = memo(function Under({
  level,
  now,
  best,
  fresh,
  small,
  scale,
  chip,
  width,
  wide,
  above,
  between,
}: {
  level: Level;
  now: number;
  best: number;
  /** What to say first about a garden that has just taken the place of another. */
  fresh: Said | null;
  small: boolean;
  scale: number;
  /** How big each stage of the row is, and how wide the row. */
  chip: number;
  width: number;
  /** How wide the words may be. */
  wide: number;
  /** The gaps over the row and under it. */
  above: number;
  between: number;
}) {
  const [said, setSaid] = useState({ now, best, fresh });
  useEffect(() => {
    const timer = setTimeout(() => setSaid(s => (s.now === now && s.best === best && s.fresh === fresh ? s : { now, best, fresh })), AFTER);
    return () => clearTimeout(timer);
  }, [now, best, fresh]);
  const grown = !said.fresh && said.best > 0;
  const [one, two] = said.fresh
    ? said.fresh
    : grown
      ? ['So far: ', level === 'medium' ? 'Best ever: ' : `Best on ${LEVEL_NAMES[level]}: `]
      : [Platform.OS === 'web' ? 'Swipe, or use the arrow keys.' : 'Swipe any way you like.', 'Two of a kind join and grow.'];
  const [a, b] = grown ? [STAGES[said.now].a, STAGES[said.best].a] : [];
  return (
    <View style={{ width: wide, alignItems: 'center', paddingTop: above }}>
      <Row size={chip} width={width} best={said.best} now={said.now} />
      <View accessible accessibilityRole="text" accessibilityLabel={grown ? `${one}${a}. ${two}${b}.` : `${one} ${two}`} style={{ width: '100%', height: wordsHeight(small, scale), marginTop: between }}>
        <Line soft={one} strong={a} small={small} />
        <Line soft={two} strong={b} small={small} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  line: { fontFamily: GF.medium, textAlign: 'center' },
  large: { fontSize: 17, lineHeight: 25 },
  small: { fontSize: 15, lineHeight: 20 },
  strong: { fontFamily: GF.semi },
});
