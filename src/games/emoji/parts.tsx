// What stands under the theatre: the story once it has been named, and the last page of a round.

import React, { memo, useRef } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { DURATION, EASE_IN_OUT, EASE_OUT, enterFade, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { LEVEL_NAMES, Levels, type Level } from '../levels';
import { canOpen, PlaceWords, ReadAt } from '../ReadAt';
import type { EmojiItem } from '../types';
import { Button, Choice, GF, Panel, RIGHT, useGameColors } from '../ui';
import { fitted } from './place';
import { markOf, marks, pictures, score, titlesOf, verdict, wordsFor, type Answer, type Round } from './rules';

/** Where each of the four titles stood: how far down, and how tall. Written as they are laid out, read when one of them goes up. */
export type Stood = { readonly current: Record<string, { y: number; h: number }> };

/** The titles to choose from. They are drawn again when one is picked, and not for each picture that comes out. */
export const Titles = memo(function Titles({ item, seed, at, level, pick, gap, stood, onPick }: { item: EmojiItem; seed: number; at: number; level: Level; pick?: string; gap: number; stood: Stood; onPick: (title: string) => void }) {
  return (
    <View style={{ gap }}>
      {titlesOf(item, seed, at, level).map((t, i) => (
        <Animated.View key={t} entering={enterUp(i)} onLayout={e => void (stood.current[t] = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height })}>
          <Choice label={t} onPress={() => onPick(t)} state={!pick ? 'open' : t === item.title ? 'right' : t === pick ? 'wrong' : 'dim'} />
        </Animated.View>
      ))}
    </View>
  );
});

/** The name goes up to its place, and a little after it set off the words come, one after the other. */
const GLIDE = { duration: 460, easing: EASE_IN_OUT } as const;
const WORDS_AFTER = 260;
const words = (i: number) => FadeInDown.duration(DURATION.enter).easing(EASE_OUT).delay(WORDS_AFTER + i * 40);
/** A title to tap, as Choice in ../ui.tsx draws it: the size of its letters, its lines, what is around them, and how far in they begin. */
const TITLE = { size: 16.5, line: 22, around: 26, left: 18 } as const;

/**
 * The story, with a word about how you did. It is told just the same whether you named it or not.
 * Its name is the very title that stood among the four: it goes up from there, and the card comes up behind it.
 */
export function Told({ item, answer, turn, first, tight, w, stood, onRead }: { item: EmojiItem; answer: Answer; turn: number; first: boolean; tight: boolean; w: number; stood: Stood; onRead: (ref: string) => void }) {
  const { theme } = useTheme();
  const { fontScale } = useWindowDimensions();
  const reduce = useReducedMotion();
  const c = useGameColors('emoji');
  const mark = markOf(item, answer);

  const big = Math.min(Math.max(fontScale, 1), 1.3);
  const pad = tight ? styles.cardTight : styles.card;
  const size = fitted(item.title, (w - pad.paddingHorizontal * 2) / big, tight ? 16 : 17, tight ? 18 : 20);
  const line = Math.round(size * 1.35);
  const dx = TITLE.left - pad.paddingHorizontal;
  const less = 1 - TITLE.size / size;

  // 0 where it stood, 1 in its place. It is not seen before both are known, which is a frame: until then it still
  // stands there among the four, on their way out.
  const up = useSharedValue(1);
  const dy = useSharedValue(0);
  const seen = useSharedValue(0);
  const card = useRef<number | null>(null);
  const name = useRef<{ y: number; h: number } | null>(null);
  const going = useRef(false);
  const go = () => {
    if (going.current || card.current === null || !name.current) return;
    going.current = true;
    const from = stood.current[item.title];
    // (on a tiny phone it may take two lines in one place and one in the other: then it only fades)
    if (reduce || !from || Math.round((from.h - TITLE.around) / (TITLE.line * big)) !== Math.round(name.current.h / (line * big))) {
      seen.set(withTiming(1, { duration: DURATION.quick, easing: EASE_OUT }));
      return;
    }
    dy.set(from.y + from.h / 2 - (card.current + name.current.y + name.current.h / 2));
    up.set(0);
    seen.set(1);
    up.set(withDelay(40, withTiming(1, GLIDE)));
  };
  const nameStyle = useAnimatedStyle(() => {
    const back = 1 - up.get();
    return { opacity: seen.get(), transform: [{ translateX: back * dx }, { translateY: back * dy.get() }, { scale: 1 - back * less }] };
  });

  return (
    <View style={{ gap: tight ? 6 : 10 }}>
      <Animated.View entering={words(0)} style={styles.words}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.wordsText, { color: theme.ink }]}>{wordsFor(item, answer, turn)}</Text>
        {mark === 'early' ? <Text maxFontSizeMultiplier={1.3} accessibilityLabel="One extra" style={[styles.extra, { color: c.ink }]}>{first ? 'One extra' : '+1'}</Text> : null}
      </Animated.View>
      <View
        onLayout={e => {
          card.current = e.nativeEvent.layout.y;
          go();
        }}
        style={pad}>
        <Animated.View entering={FadeIn.delay(120).duration(DURATION.enter).easing(EASE_OUT)} style={StyleSheet.absoluteFill}>
          <Panel style={[styles.sheet, mark !== 'wrong' && { borderWidth: 2, borderColor: RIGHT }]}>{null}</Panel>
        </Animated.View>
        <Animated.View
          onLayout={e => {
            name.current = { y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height };
            go();
          }}
          style={[styles.name, nameStyle]}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.nameText, { fontSize: size, lineHeight: line, color: theme.ink }]}>{item.title}</Text>
        </Animated.View>
        <Animated.View entering={words(1)}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.line, tight && styles.lineTight, { color: theme.ink }]}>{item.line}</Text>
        </Animated.View>
        <Animated.View entering={words(2)}>
          <ReadAt place={item.ref} color={theme.inkSoft} onOpen={() => onRead(item.ref)} />
        </Animated.View>
      </View>
    </View>
  );
}

/**
 * What is at the foot of the page once a story has been told: on to the next one. When two in a row got away there is a
 * quiet way to make the rest of the round easier beside it, and once that has been taken, a word that it is so.
 */
export function Onward({ label, onPress, onEase, eased }: { label: string; onPress: () => void; onEase?: () => void; eased?: Level }) {
  const { theme } = useTheme();
  const on = <Button game="emoji" label={label} onPress={onPress} style={{ flexGrow: 1 }} />;
  if (!onEase && !eased) return on;
  return (
    <View style={styles.foot}>
      <View style={styles.ease}>
        {eased ? (
          <Animated.View entering={enterFade()}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.eased, { color: theme.inkSoft }]}>{LEVEL_NAMES[eased]} now</Text>
          </Animated.View>
        ) : (
          <Button kind="plain" label="Make it easier" onPress={onEase!} style={styles.easeButton} />
        )}
      </View>
      {on}
    </View>
  );
}

/** How the round went, something to do next, every story that was in it, and how hard the next one will be. */
export function LastPage({ round, tight, level, says, onLevel, onShare, onFriends, onRead }: { round: Round; tight: boolean; level: Level; says: Readonly<Record<Level, string>>; onLevel: (next: Level) => void; onShare: () => void; onFriends: () => void; onRead: (ref: string) => void }) {
  const { theme } = useTheme();
  const how = marks(round);
  return (
    <View>
      <Animated.View entering={enterUp(0)}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.verdict, { color: theme.ink }]}>{verdict(score(round))}</Text>
      </Animated.View>
      <Animated.View entering={enterUp(1)} style={styles.pair}>
        <Button kind="quiet" label="Share" onPress={onShare} style={{ flex: 1 }} />
        <Button kind="plain" label="Play with friends" onPress={onFriends} style={{ paddingHorizontal: 14 }} />
      </Animated.View>
      <Animated.View entering={enterUp(2)}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.heading, { color: theme.ink }]}>The stories you saw</Text>
        <Panel style={[styles.list, tight && styles.listTight]}>
          {round.items.map((item, i) => {
            const got = how[i] !== 'wrong';
            const row = pictures(item);
            const opens = canOpen(item.ref);
            return (
              <PressScale
                key={item.title}
                haptic={opens ? 'select' : null}
                scaleTo={opens ? 0.985 : 1}
                accessibilityRole={opens ? 'button' : 'text'}
                accessibilityLabel={`${item.title}, ${item.ref}. ${got ? 'You named it.' : 'This one got away.'}`}
                accessibilityHint={opens ? 'Opens the story in the Bible' : undefined}
                onPress={opens ? () => onRead(item.ref) : undefined}
                style={[styles.row, tight && styles.rowTight, { borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderTopColor: theme.line }]}>
                <View style={[styles.pics, tight && styles.picsTight, row.length === 4 && (tight ? styles.fourPicsTight : styles.fourPics)]}>
                  {row.map((p, k) => <Text key={k} allowFontScaling={false} style={[styles.pic, tight && styles.picTight]}>{p}</Text>)}
                </View>
                <View style={{ flex: 1 }}>
                  <Text maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>{item.title}</Text>
                  <PlaceWords place={item.ref} color={theme.inkSoft} />
                </View>
                <View style={styles.tick}>{got ? <Tick /> : null}</View>
              </PressScale>
            );
          })}
        </Panel>
        <Levels game="emoji" level={level} onPick={onLevel} says={says} style={{ marginTop: 24 }} />
      </Animated.View>
    </View>
  );
}

function Tick() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Path d="M3.5 9.5 L7.5 13.5 L14.5 5" stroke={RIGHT} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  words: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  wordsText: { flex: 1, fontFamily: GF.semi, fontSize: 18, lineHeight: 25 },
  extra: { fontFamily: GF.bold, fontVariant: ['lining-nums'], fontSize: 18, lineHeight: 25 },
  // (the heights in place.ts are made from these)
  card: { paddingVertical: 19, paddingHorizontal: 20 },
  cardTight: { paddingVertical: 13, paddingHorizontal: 16 },
  sheet: { flex: 1, padding: 0 },
  name: { transformOrigin: '0% 50%' },
  nameText: { fontFamily: GF.semi, fontVariant: ['lining-nums'] },
  line: { fontFamily: GF.medium, fontVariant: ['lining-nums'], fontSize: 17, lineHeight: 25, marginTop: 4, marginBottom: 5 },
  lineTight: { fontSize: 16, lineHeight: 22, marginTop: 2, marginBottom: 3 },
  // (with big letters on a tiny phone the two do not fit beside each other)
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  ease: { minWidth: 133, minHeight: 50, justifyContent: 'center' },
  easeButton: { paddingHorizontal: 14 },
  eased: { fontFamily: GF.semi, fontSize: 16.5, textAlign: 'center' },
  verdict: { fontFamily: GF.semi, fontSize: 20, lineHeight: 28 },
  pair: { flexDirection: 'row', gap: 8, marginTop: 16 },
  heading: { fontFamily: GF.semi, fontSize: 19, lineHeight: 26, marginTop: 24, marginBottom: 10 },
  list: { paddingVertical: 4 },
  listTight: { paddingHorizontal: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  rowTight: { gap: 10 },
  // three to a line, and four as two and two
  pics: { width: 93, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  fourPics: { paddingHorizontal: 15 },
  picsTight: { width: 78 },
  fourPicsTight: { paddingHorizontal: 12 },
  // the phone's own pictures, not our font, on a line tall enough to hold them
  pic: { width: 31, fontSize: 23, lineHeight: 32, textAlign: 'center' },
  picTight: { width: 26, fontSize: 19, lineHeight: 27 },
  title: { fontFamily: GF.semi, fontSize: 16, lineHeight: 21 },
  tick: { width: 18, height: 18 },
});
