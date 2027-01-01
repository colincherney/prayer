// What a finished word opens: the word itself in gold, a warm line, the whole verse with the word lit up, what to do with
// it next (../After.tsx), and the guesses in small. The same page whether it was found or not.

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { EASE_IN_OUT, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { MEMORY_BANK } from '@/experiments/verses/bank';
import { router } from '@/lib/nav';

import { After } from '../After';
import { GF, Panel, Verse } from '../ui';
import { Face, SmallBoard } from './Board';
import { type Look } from './look';
import { countLine, isWon, LETTERS, type Round, verdict } from './rules';

/** Where the winning row was on the board: the height of its middle, and how wide it is. */
export type From = { y: number; wide: number };
/** The space between the letters of the word at the top. */
const GAP = 5;

/** The word in gold. With `from`, it is the winning row itself, coming up from its place on the board. */
function Word({ word, size, look, from, top }: { word: string; size: number; look: Look; from: From | null; /** How far down the page it is, once that is known. */ top: number | null }) {
  const t = useSharedValue(from ? 0 : 1);
  useEffect(() => {
    if (from && top !== null) t.set(withTiming(1, { duration: 460, easing: EASE_IN_OUT }));
  }, [from, top, t]);
  const down = from && top !== null ? from.y - (top + size / 2) : 0;
  const wider = from ? from.wide / (LETTERS * size + (LETTERS - 1) * GAP) - 1 : 0;
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: down * (1 - t.get()) }, { scale: 1 + wider * (1 - t.get()) }] }));
  return (
    <Animated.View accessible accessibilityRole="header" accessibilityLabel={`The word was ${word}.`} style={[{ flexDirection: 'row', gap: GAP, opacity: from && top === null ? 0 : 1 }, style]}>
      {[...word].map((letter, i) => (
        <Animated.View key={i} entering={from ? undefined : ZoomIn.delay(i * 60).duration(220)}>
          <Face letter={letter} mark="right" size={size} look={look} />
        </Animated.View>
      ))}
    </Animated.View>
  );
}

export function Finished({
  round,
  extra,
  gathered,
  foot,
  from: given,
  ground,
  scrolled,
  look,
}: {
  round: Round;
  /** One more after today's, or the word of a day gone by. */
  extra: boolean;
  gathered: number;
  /** When the next one comes. */
  foot: string;
  /** Given when the word has only just been found: then the page grows out of the board. */
  from: From | null;
  /** How far down the picture's ground is: the word stands under it. */
  ground: number;
  /** How far the page has been scrolled: the picture goes along. */
  scrolled: SharedValue<number>;
  look: Look;
}) {
  const [from] = useState(given); // where it began, whatever is drawn again meanwhile
  const { theme } = useTheme();
  const { height } = useWindowDimensions();
  const small = height < 620;
  const { word, ref, text } = round.item;
  const won = isWon(round);
  const byHeart = useMemo(() => MEMORY_BANK.some(v => v.ref === ref), [ref]);
  const count = countLine(gathered, won);
  const { head, line } = verdict(round);
  const [top, setTop] = useState<number | null>(null);
  const going = !from || top !== null; // the words wait for the letters to set out, however long the page takes to be laid out
  // first the word arrives, and then it is explained
  const after = (i: number) => (from ? enterUp().delay(260 + i * 70) : enterUp(i + 1));
  const onScroll = useAnimatedScrollHandler(e => {
    scrolled.set(e.contentOffset.y);
  });
  return (
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.page, { paddingTop: ground + (small ? 10 : 16), gap: small ? 14 : 18 }]}>
      <View onLayout={e => setTop(e.nativeEvent.layout.y)} style={{ alignItems: 'center', gap: 10, zIndex: 1 }}>
        <Word word={word} size={small ? 38 : 46} look={look} from={from} top={top} />
        {going ? (
          <Animated.View entering={after(0)} style={{ alignItems: 'center', gap: 2 }}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.head, small && styles.headSmall, { color: theme.ink }]}>{head}</Text>
            <Text maxFontSizeMultiplier={1.3} style={[styles.line, small && styles.lineSmall, { color: theme.inkSoft }]}>{line}</Text>
          </Animated.View>
        ) : null}
      </View>
      {going ? (
        <>
          <Animated.View entering={after(1)}>
            <Panel style={{ paddingBottom: byHeart ? 0 : 18 }}>
              <Verse text={text} place={ref} lit={word} color={look.lit} />
              {byHeart ? (
                <PressScale
                  haptic="select"
                  accessibilityRole="button"
                  accessibilityLabel="Learn this verse by heart"
                  onPress={() => router.push({ pathname: '/labs/verses', params: { learn: ref } })}
                  style={[styles.learn, { borderTopColor: theme.line }]}>
                  <Text maxFontSizeMultiplier={1.3} style={[styles.learnText, { color: theme.inkSoft }]}>Learn this verse by heart</Text>
                  <Svg width={9} height={14} viewBox="0 0 9 14">
                    <Path d="M1.5 1.5 L7 7 L1.5 12.5" stroke={theme.inkSoft} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </Svg>
                </PressScale>
              ) : null}
            </Panel>
          </Animated.View>
          <Animated.View entering={after(2)}>
            <After game="manna" day={round.day} verse={round.item} extra={extra} />
          </Animated.View>
          <Animated.View entering={after(3)} style={styles.sum}>
            <SmallBoard rows={round.rows} answer={word} size={small ? 20 : 24} gap={3} look={look} />
            <View style={{ flex: 1, gap: 4 }}>
              {won ? null : <Text maxFontSizeMultiplier={1.3} style={[styles.note, { color: theme.ink }]}>All six tries, and every one a good guess.</Text>}
              {count ? <Text maxFontSizeMultiplier={1.3} style={[styles.note, { color: theme.ink }]}>{count}</Text> : null}
              {foot ? <Text maxFontSizeMultiplier={1.3} style={[styles.foot, { color: theme.inkSoft }]}>{foot}</Text> : null}
            </View>
          </Animated.View>
        </>
      ) : null}
    </Animated.ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 20 },
  head: { fontFamily: GF.semi, fontSize: 23, lineHeight: 31, textAlign: 'center' },
  headSmall: { fontSize: 20, lineHeight: 27 },
  line: { fontFamily: GF.medium, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  lineSmall: { fontSize: 15, lineHeight: 21 },
  learn: { minHeight: 52, marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth },
  learnText: { fontFamily: GF.semi, fontSize: 15 },
  sum: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 4 },
  note: { fontFamily: GF.semi, fontSize: 15, lineHeight: 21 },
  foot: { fontFamily: GF.medium, fontSize: 14.5, lineHeight: 21 },
});
