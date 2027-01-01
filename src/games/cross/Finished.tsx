// What there is to read once a crossword is finished: a warm line, and two or three of the verses its words came from.

import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { PressScale } from '@/components/saint/GroupKit';
import { enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { parseBibleReference } from '@/lib/bibleReferences';

import { After } from '../After';
import { GF, Panel } from '../ui';
import { onPeeks, type Play, praise, versesOf } from './play';

/** From when the board sets off for its place to the first words. */
export const WORDS_MS = 260;

export function Finished({
  play,
  small,
  cheer,
  today,
  next,
}: {
  play: Play;
  small: boolean;
  /** It was finished just now: the words wait until the board has nearly drawn back. */
  cheer: boolean;
  /** The day, when this is the day's own puzzle: then what comes after it stands at the end (After). */
  today: string | null;
  /** Otherwise a line at the end, if there is something to say. */
  next: string | null;
}) {
  const { theme } = useTheme();
  const enter = (i: number) => enterUp(0).delay((cheer ? WORDS_MS : 0) + i * 40);
  const [reading, setReading] = useState<readonly string[] | null>(null);
  // (two are enough where there is more to come after them)
  const verses = versesOf(play.cross, today ? 2 : 3);
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: small ? 4 : 12, gap: small ? 12 : 18 }}>
      <Animated.View entering={enter(0)}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.line, small && styles.lineSmall, { color: theme.ink }]}>{praise(play.cross)}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.soft, { color: theme.inkSoft }]}>{onPeeks(play.peeks, play.level)}</Text>
      </Animated.View>
      {verses.length ? (
        <Animated.View entering={enter(1)}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.from, { color: theme.ink }]}>Where some of the words come from</Text>
          <Panel style={{ padding: 0, overflow: 'hidden' }}>
            {verses.map(({ ref, answer }, i) => {
              const name = answer[0] + answer.slice(1).toLowerCase();
              const words = (
                <>
                  <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.answer, { color: theme.ink }]}>{name}</Text>
                  <Text maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.ref, { color: theme.inkSoft }]}>{ref}</Text>
                </>
              );
              const row = [styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }];
              return parseBibleReference(ref) ? (
                <PressScale
                  key={ref}
                  haptic="select"
                  scaleTo={0.985}
                  accessibilityRole="button"
                  accessibilityLabel={`${name}, ${ref}`}
                  accessibilityHint="Opens the verse"
                  onPress={() => setReading([ref])}
                  style={row}>
                  {words}
                  <Svg width={9} height={14} viewBox="0 0 9 14">
                    <Path d="M1.5 1.5 L7 7 L1.5 12.5" stroke={theme.inkSoft} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </PressScale>
              ) : (
                <View key={ref} style={row}>{words}</View>
              );
            })}
          </Panel>
        </Animated.View>
      ) : null}
      {today ? (
        <Animated.View entering={enter(2)}>
          <After game="crossword" day={today} />
        </Animated.View>
      ) : next ? (
        <Animated.Text entering={enter(2)} maxFontSizeMultiplier={1.3} style={[styles.soft, { color: theme.inkSoft }]}>{next}</Animated.Text>
      ) : null}
      {reading ? <BiblePassageReader references={reading} onClose={() => setReading(null)} backLabel="Back to the crossword" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { fontFamily: GF.semi, fontSize: 23, lineHeight: 31, textAlign: 'center' },
  lineSmall: { fontSize: 20, lineHeight: 27 },
  soft: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 2 },
  from: { fontFamily: GF.semi, fontSize: 15.5, lineHeight: 22, marginBottom: 8, marginHorizontal: 4 },
  row: { minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  answer: { flex: 1, fontFamily: GF.semi, fontSize: 16.5 },
  ref: { fontFamily: GF.medium, fontSize: 15 },
});
