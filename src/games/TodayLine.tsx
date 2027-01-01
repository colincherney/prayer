// Today's Manna on the Home tab: six crumbs of bread and a few words, in the place of the little squiggle that used to
// stand under the tagline. It takes up exactly as much of the page as the squiggle did, so the two prayer cards stay
// where they are. One tap and you are playing. (What it says: homeLine.ts.)
//
// It looks at the phone's own notes when Home comes into view, and when the app is opened again with Home in front.
// Nothing here ticks, and nothing moves but once: the crumbs gather into a heap when Manna has just been finished.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect, useIsFocused } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { FONTS } from '@/components/saint/theme';
import { parseSaved } from '@/experiments/saved';
import { router } from '@/lib/nav';

import { localDay } from './day';
import { crumbColors, homeLine, type HomeLine } from './homeLine';
import { KEEP, readRound, type Round } from './manna/rules';
import { usePlayed } from './saved';

/** What the squiggle took up: 8 of space above it, and itself. */
const SPACE = 8;
const SQUIGGLE = 10;
const THUMB = 44;
/** Text bigger than this and the page scrolls (see FitPage on Home), so the line can have all the room it needs. */
const BIG_TEXT = 1.15;

/** Where each crumb lies: in a row, a little up and a little down as the squiggle went, and then in a heap. */
const CRUMBS = [
  { w: 7, h: 6.4, turn: -14, row: [0, 5.2], heap: [0, 10.4], round: [3.4, 2.4, 3.2, 2.8] },
  { w: 6.2, h: 6, turn: 18, row: [9.4, 7.6], heap: [7.2, 10.8], round: [2.6, 3.2, 2.2, 3] },
  { w: 7.2, h: 6.2, turn: 6, row: [18.4, 5], heap: [14, 10.4], round: [3.2, 3, 3.6, 2.2] },
  { w: 6.4, h: 6.2, turn: -24, row: [28, 7.8], heap: [3.6, 5], round: [2.4, 3.4, 2.8, 3.2] },
  { w: 7, h: 6, turn: 12, row: [37, 5.4], heap: [10.6, 4.8], round: [3.4, 2.6, 3, 3.4] },
  { w: 6.4, h: 5.8, turn: -8, row: [46.4, 7], heap: [7, -0.6], round: [2.8, 3.2, 2.4, 3] },
] as const;
const ROW_W = 53;
const HEAP_W = 22;
const TALL = 18;

type Look = {
  /** The page's own: its words, and what is behind them. */
  ink: string;
  ground: string;
  /** On a phone narrower than this the picture beside the line comes close, and the words are fewer. */
  narrow: number;
};

export function TodayLine(look: Look) {
  const played = usePlayed();
  const [known, setKnown] = useState<{ day: string; kept: Round | null } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const read = () => {
        AsyncStorage.getItem(KEEP.today)
          .catch(() => null)
          .then(raw => live && setKnown({ day: localDay(), kept: readRound(parseSaved(raw)) }));
      };
      read();
      // it may be another day by the time the app is opened again
      const back = AppState.addEventListener('change', state => {
        if (state === 'active') read();
      });
      return () => {
        live = false;
        back.remove();
      };
    }, []),
  );
  return known ? <Line line={homeLine(played, known.kept, known.day)} {...look} /> : <View style={{ height: SPACE + SQUIGGLE }} />;
}

function Line({ line, ink, ground, narrow }: Look & { line: HomeLine }) {
  const { fontScale, width } = useWindowDimensions();
  const focused = useIsFocused();
  const reduce = useReducedMotion();
  const gathered = line.crumbs === 'heap';
  // 0: in a row. 1: in a heap. When that changes, it waits until Home is back in view to be seen.
  const heap = useSharedValue(gathered ? 1 : 0);
  useEffect(() => {
    const to = gathered ? 1 : 0;
    if (!focused || heap.get() === to) return;
    heap.set(reduce ? to : withDelay(380, withTiming(to, { duration: 620, easing: Easing.inOut(Easing.quad) })));
  }, [gathered, focused, reduce, heap]);
  const roomy = fontScale > BIG_TEXT;
  // the crumbs grow with the words, up to a point
  const k = roomy ? Math.min(fontScale, 1.7) : 1;
  // The words are laid out beside the crumbs as they are now, and until those have moved they stay where they were.
  const shift = gathered ? (ROW_W - HEAP_W) * k : 0;
  const follow = useAnimatedStyle(() => ({ transform: [{ translateX: shift - (ROW_W - HEAP_W) * k * heap.get() }] }));

  const { crust, hollow } = crumbColors(ground);
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={line.say}
      onPress={() => router.push(line.route as '/games')}
      style={[styles.line, roomy ? styles.roomy : styles.inPlace]}>
      <View style={[styles.crumbs, { width: (gathered ? HEAP_W : ROW_W) * k }, roomy && { transform: [{ scale: k }] }]}>
        {CRUMBS.map((_, i) => (
          <Crumb key={i} i={i} heap={heap} crust={crust} inside={line.crumbs === 'heap' || i < line.crumbs ? crust : hollow} />
        ))}
      </View>
      <Animated.View style={[styles.words, roomy && { flexShrink: 1 }, follow]}>
        {/* when there is no more to do today, it is said as quietly as the tagline */}
        <Text
          numberOfLines={roomy ? undefined : 1}
          style={[styles.text, { color: ink, textShadowColor: ground }, line.route === '/games' && { fontFamily: FONTS.body }, roomy && { flexShrink: 1 }]}>
          {width < narrow && !roomy ? line.few : line.words}
        </Text>
        <Svg width={6} height={10} viewBox="0 0 6 10">
          <Path d="M1 1 L5 5 L1 9" stroke={crust} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </PressScale>
  );
}

function Crumb({ i, heap, crust, inside }: { i: number; heap: SharedValue<number>; crust: string; inside: string }) {
  const { w, h, turn, row, heap: pile, round } = CRUMBS[i];
  const style = useAnimatedStyle(() => {
    // one after another, and each in a little arc
    const t = Math.min(1, Math.max(0, heap.get() * 1.6 - i * 0.12));
    return {
      transform: [
        { translateX: row[0] + (pile[0] - row[0]) * t },
        { translateY: row[1] + (pile[1] - row[1]) * t - 20 * t * (1 - t) },
        { rotate: `${turn * (1 + 2 * t * (1 - t))}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.crumb,
        { width: w, height: h, borderTopLeftRadius: round[0], borderTopRightRadius: round[1], borderBottomRightRadius: round[2], borderBottomLeftRadius: round[3], borderColor: crust, backgroundColor: inside },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: { minHeight: THUMB, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start' },
  // As tall as a thumb, and yet the page is given back all but what the squiggle had.
  inPlace: { height: THUMB, marginTop: SPACE + SQUIGGLE / 2 - THUMB / 2, marginBottom: SQUIGGLE / 2 - THUMB / 2 },
  roomy: { paddingTop: 4, maxWidth: '100%' },
  crumbs: { height: TALL, transformOrigin: 'left' },
  crumb: { position: 'absolute', left: 0, top: 0, borderWidth: 1.2 },
  words: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 9 },
  // (a soft edge in the colour of the page, for where the painted scene behind it is busy)
  text: { fontFamily: FONTS.bodySemi, fontSize: 14, lineHeight: 20, textShadowRadius: 6, textShadowOffset: { width: 0, height: 0 } },
});
