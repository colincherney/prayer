// Who Am I? in a room. Somebody stands under a cloth and says the newest clue: it is in the bubble beside them. The ones
// before it are on the sheet under the two of them, in the order they came, so that nothing that somebody is reading ever
// moves. With the answer the cloth flies off, and the bubble says who it was. How big everything is comes from place.ts,
// which makes room for five long clues on every phone.

import React, { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';

import { DURATION, EASE_OUT } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';

import { GF, type GameColors } from '../../ui';
import { widthOf } from '../../whoami/Drawing';
import { Guest } from '../../whoami/Stage';
import type { Ask } from '../types';
import { More } from './More';
import { AIR, ANSWER, answerFor, BESIDE, BETWEEN, BUBBLE, cluesFor, GROWS, SHEET } from './place';
import { useRoomSize } from './RoomFrame';

/** How many clues there are in all. */
const FIVE = 5;
/** The name waits until the cloth is well on its way. */
const NAME_LATE = 620;

export function UnderTheCloth({ ask, round, out, color, middle, news }: { ask: Ask; round: number; out: boolean; color: GameColors; /** How high the place for it should be. */ middle: number; /** Who had it right, where the page has no line for that. */ news?: string }) {
  const { theme } = useTheme();
  const { width } = useRoomSize();
  const { fontScale: big } = useWindowDimensions();
  // (a name on two lines makes an answer higher than it was reckoned with, so the page is asked what it really left)
  const [h, setH] = useState(middle);
  const lines = ask.lines ?? [];
  const name = out && ask.answer !== undefined ? ask.options[ask.answer] : '';
  const clues = cluesFor({ h, width, big, lines });
  const { person, newest, older } = clues;
  const sheet = out ? (answerFor({ h, width, big, lines, name, why: ask.why ?? '', clues }).sheet ? lines : []) : lines.slice(0, -1);
  const head = { color: color.ink, height: BUBBLE.head * Math.min(big, GROWS) };
  return (
    <More onRoom={high => setH(was => (Math.abs(was - high) < 3 ? was : high))} inside={styles.middle}>
      <View style={styles.both}>
        <View accessible accessibilityRole="image" accessibilityLabel={out ? name : 'Somebody under a cloth'} style={{ width: widthOf(person), height: person }}>
          {/* a niche behind them: a cream robe can hardly be seen on cream paper */}
          <View style={[styles.niche, { height: person * 0.92, borderTopLeftRadius: person / 2, borderTopRightRadius: person / 2, backgroundColor: mixColors(theme.bg, '#7C86D6', theme.isDark ? 0.16 : 0.24) }]} />
          <Guest key={round} name={name} height={person} lifted={out} misses={0} out={lines.length} />
        </View>
        <View style={[styles.bubble, { minHeight: person, backgroundColor: theme.surface, borderColor: color.main }]}>
          <View style={[styles.tail, { backgroundColor: theme.surface, borderColor: color.main }]} />
          {out ? (
            <>
              <Text maxFontSizeMultiplier={GROWS} style={[styles.head, head]}>I am</Text>
              <Animated.View entering={FadeInDown.duration(DURATION.enter).delay(NAME_LATE).easing(EASE_OUT)}>
                <Text accessibilityRole="header" maxFontSizeMultiplier={GROWS} style={[styles.name, { color: theme.ink }]}>{name}</Text>
                {ask.why ? <Text maxFontSizeMultiplier={GROWS} style={[styles.why, { color: theme.ink }]}>{ask.why}</Text> : null}
                {ask.ref ? <Text maxFontSizeMultiplier={GROWS} style={[styles.ref, { color: theme.inkSoft }]}>{ask.ref}</Text> : null}
              </Animated.View>
            </>
          ) : (
            <View accessible accessibilityLabel={`Clue ${lines.length} of ${FIVE}. ${lines[lines.length - 1] ?? ''}`}>
              <Text maxFontSizeMultiplier={GROWS} style={[styles.head, head]}>{`Clue ${lines.length} of ${FIVE}`}</Text>
              <Animated.Text key={lines.length} entering={FadeIn.duration(DURATION.enter)} maxFontSizeMultiplier={GROWS} style={[styles.newest, { fontSize: newest.size, lineHeight: newest.lead, color: theme.ink }]}>{lines[lines.length - 1]}</Animated.Text>
            </View>
          )}
        </View>
      </View>
      {out && news ? <Text maxFontSizeMultiplier={GROWS} style={[styles.news, { color: theme.ink }]}>{news}</Text> : null}
      {sheet.length ? (
        <View style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {sheet.map((text, i) => (
            <Animated.View key={i} entering={FadeInUp.duration(DURATION.enter).easing(EASE_OUT)} accessible accessibilityLabel={`Clue ${i + 1}. ${text}`} style={styles.line}>
              <Text maxFontSizeMultiplier={GROWS} style={[styles.n, { width: SHEET.n * Math.min(big, GROWS), fontSize: older.size, lineHeight: older.lead, color: color.ink }]}>{i + 1}</Text>
              <Text maxFontSizeMultiplier={GROWS} style={[styles.older, { fontSize: older.size, lineHeight: older.lead, color: theme.ink }]}>{text}</Text>
            </Animated.View>
          ))}
        </View>
      ) : null}
    </More>
  );
}

const styles = StyleSheet.create({
  middle: { flexGrow: 1, paddingVertical: AIR },
  both: { flexDirection: 'row', alignItems: 'flex-start', gap: BESIDE },
  niche: { position: 'absolute', left: 0, right: 0, bottom: 0, borderBottomLeftRadius: 14, borderBottomRightRadius: 14 },
  bubble: { flex: 1, borderRadius: 18, borderWidth: 1.5, paddingHorizontal: BUBBLE.x, paddingVertical: BUBBLE.y, justifyContent: 'center' },
  tail: { position: 'absolute', left: -7.5, top: 26, width: 13, height: 13, borderLeftWidth: 1.5, borderBottomWidth: 1.5, borderBottomLeftRadius: 3, transform: [{ rotate: '45deg' }] },
  head: { fontFamily: GF.bold, fontSize: 13, lineHeight: 17 },
  newest: { fontFamily: GF.semi },
  name: { fontFamily: GF.bold, fontSize: ANSWER.name.size, lineHeight: ANSWER.name.lead },
  why: { fontFamily: GF.medium, fontSize: ANSWER.why.size, lineHeight: ANSWER.why.lead },
  ref: { fontFamily: GF.semi, fontSize: 13.5, lineHeight: ANSWER.ref - 2, marginTop: 2 },
  news: { fontFamily: GF.semi, fontSize: 15, lineHeight: 20, textAlign: 'center', marginTop: BETWEEN },
  sheet: { borderRadius: 16, borderWidth: 1.5, paddingHorizontal: SHEET.x, paddingVertical: SHEET.y, gap: SHEET.between, marginTop: BETWEEN },
  line: { flexDirection: 'row' },
  n: { fontFamily: GF.bold },
  older: { flex: 1, fontFamily: GF.medium },
});
