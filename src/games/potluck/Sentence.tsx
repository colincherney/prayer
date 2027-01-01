// The line, written out with its gap, and the words of a card dropping into it. Each word is drawn by itself, so that
// the gap can be a real hole in the sentence and the sentence still breaks over the rows where it should.

import React, { useEffect } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { SPRING_LAND } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GF } from '../ui';
import { useRose } from './colors';
import { aloud, fill, longest, wordsOf, type Word } from './fill';
import { useGrown } from './letters';

/** How thick the line under a card's words is. */
const LINE = 2;

type Props = {
  line: string;
  /** Null leaves the gap open. */
  card: string | null;
  size?: number;
  center?: boolean;
  /** Cards that may come here: room is kept for the longest, so that nothing below moves when one is tried. */
  roomFor?: readonly string[];
  /** Read out again when it changes, for somebody who listens to an Android phone. (On an iPhone the page says it.) */
  live?: boolean;
};

export function Sentence({ line, card, size = 22, center, roomFor, live }: Props) {
  const spare = roomFor?.length ? longest(line, roomFor) : null;
  const words = <Words line={line} card={card} size={size} center={center} />;
  return (
    <View accessible accessibilityRole="text" accessibilityLiveRegion={live ? 'polite' : 'none'} accessibilityLabel={card === null ? aloud(line) : fill(line, card)}>
      {spare === null ? (
        words
      ) : (
        // the unseen twin keeps the room; both lie in one row, so that the taller of the two sets the height
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ width: '100%', opacity: 0 }} pointerEvents="none" aria-hidden>
            <Words line={line} card={spare} size={size} center={center} still />
          </View>
          <View style={{ width: '100%', marginLeft: '-100%' }}>{words}</View>
        </View>
      )}
    </View>
  );
}

function Words({ line, card, size, center, still }: { line: string; card: string | null; size: number; center?: boolean; still?: boolean }) {
  const words = wordsOf(line, card);
  // The words of the line stay as they are when another card is tried: only the card's own are new, and drop in.
  const gap = words.findIndex(w => w.some(b => b.from !== 'line'));
  const key = (i: number) => (words[i].some(b => b.from !== 'line') ? `${i}.${card ?? ''}` : i < gap ? i : `end${words.length - i}`);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: center ? 'center' : 'flex-start', rowGap: 3 }}>
      {words.map((word, i) => (
        // the line under the card's words runs on from one to the next
        <OneWord key={key(i)} word={word} size={size} runsOn={word[word.length - 1].from === 'card' && words[i + 1]?.[0].from === 'card'} last={i === words.length - 1} still={still} />
      ))}
    </View>
  );
}

function OneWord({ word, size, runsOn, last, still }: { word: Word; size: number; runsOn: boolean; last: boolean; still?: boolean }) {
  const { theme } = useTheme();
  const c = useRose();
  const grown = useGrown();
  const space = size * 0.27 * grown;
  const text = { fontSize: size, lineHeight: Math.round(size * 1.36) };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginRight: last || runsOn ? 0 : space }}>
      {word.map((b, i) =>
        b.from === 'gap' ? (
          <View key={i} style={[styles.gap, { width: size * 5.2 * grown, height: size * 1.22 * grown, marginBottom: size * 0.1, borderColor: c.ink, backgroundColor: c.wash }]} />
        ) : b.from === 'line' ? (
          // (as far from the foot of its row as the card's words are, which stand on a line)
          <Text key={i} maxFontSizeMultiplier={1.3} style={[text, { fontFamily: GF.semi, color: theme.ink, marginBottom: LINE }]}>{b.text}</Text>
        ) : (
          <Drop key={i} still={still} style={{ borderBottomWidth: LINE, borderBottomColor: c.main, paddingRight: runsOn && i === word.length - 1 ? space : 0 }}>
            <Text maxFontSizeMultiplier={1.3} style={[text, { fontFamily: GF.bold, color: c.ink }]}>{b.text}</Text>
          </Drop>
        ),
      )}
    </View>
  );
}

/** A word of the card, landing in the gap. */
function Drop({ still, style, children }: { still?: boolean; style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const quiet = still || reduce;
  const p = useSharedValue(quiet ? 1 : 0);
  useEffect(() => {
    p.set(quiet ? 1 : withSpring(1, SPRING_LAND));
  }, [quiet, p]);
  const moving = useAnimatedStyle(() => ({ opacity: Math.min(1, p.get() * 1.6), transform: [{ translateY: (1 - p.get()) * 16 }] }));
  return <Animated.View style={[style, moving]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  gap: { borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed' },
});
