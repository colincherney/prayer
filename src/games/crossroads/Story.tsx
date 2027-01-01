// Crossroads: the story, as a page that grows. Each stretch of it begins with the sign that was followed, tells what
// came of it, and ends at the next crossroads. The page turns to the newest stretch by itself, and the ones before it
// stay above, to be read again. Used when you play alone and in a room.

import React, { memo, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { laidOver, readable } from '@/components/saint/contrast';
import { enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GF, Panel, useGameColors } from '../ui';
import { POST_TOP, turnsFor } from './road';
import { pageTo, type Reach, type Stretch } from './rules';
import { Board, NumberPlate } from './Signs';

/** How deep the edge of the page is. */
const EDGE = 14;
/** No wider than this, on a tablet: lines of words longer than that are tiring. */
export const COLUMN = 480;
/** What is left of the screen on either side. */
export const MARGIN = 20;
export const columnFor = (width: number): number => Math.min(COLUMN, width - MARGIN * 2);

/** On the narrowest phones the words are a touch smaller, so that there are enough of them to a line. */
const useNarrow = (): boolean => useWindowDimensions().width < 350;

export function StoryTitle({ children }: { children: string }) {
  const { theme } = useTheme();
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>{children}</Text>;
}

/** A paragraph to read. With `begins` its first letter is a large one, as in an old book. */
export function Paragraph({ children, begins, fresh, small, style }: { children: string; begins?: boolean; fresh?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const { theme } = useTheme();
  const c = useGameColors('crossroads');
  const reduce = useReducedMotion();
  const narrow = useNarrow();
  const large = begins && /^[A-Za-z]/.test(children);
  return (
    <Animated.View entering={fresh && !reduce ? enterUp(1) : undefined} style={style}>
      <Text accessibilityLiveRegion={fresh ? 'polite' : 'none'} maxFontSizeMultiplier={1.6} style={[styles.paragraph, narrow && styles.paragraphNarrow, small && styles.paragraphSmall, { color: theme.ink }]}>
        {large ? <Text style={[styles.initial, narrow && styles.initialNarrow, small && styles.initialSmall, { color: c.ink }]}>{children[0]}</Text> : null}
        {large ? children.slice(1) : children}
      </Text>
    </Animated.View>
  );
}

/** On Hard, after a sign that led back: so that nobody wonders why the same question comes again. */
function LedBack({ children, fresh }: { children: string; fresh?: boolean }) {
  const c = useGameColors('crossroads');
  const reduce = useReducedMotion();
  return (
    <Animated.Text entering={fresh && !reduce ? enterUp(3) : undefined} accessibilityLiveRegion={fresh ? 'polite' : 'none'} maxFontSizeMultiplier={1.5} style={[styles.back, { color: c.ink }]}>
      {children}
    </Animated.Text>
  );
}

/** What is asked at a crossroads. One that is behind you is quieter. */
export function Question({ children, past, small }: { children: string; past?: boolean; small?: boolean }) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const narrow = useNarrow();
  return (
    <Animated.Text
      entering={past || reduce ? undefined : enterUp(0)}
      accessibilityRole={past ? undefined : 'header'}
      accessibilityLiveRegion={past ? 'none' : 'polite'}
      maxFontSizeMultiplier={1.5}
      style={[styles.question, narrow && styles.questionNarrow, small && styles.questionSmall, { color: past ? theme.inkSoft : theme.ink }]}>
      {children}
    </Animated.Text>
  );
}

/** The sign that was followed, in the story so far. */
function Followed({ stretch: s, column, glide }: { stretch: Stretch; column: number; glide?: number }) {
  return (
    <View style={{ paddingTop: POST_TOP }}>
      <Board label={s.sign ?? ''} turn={turnsFor(s.ways ?? 1)[s.taken ?? 0] ?? 'on'} width={column} state="taken" said="the way that was taken" glide={glide} />
    </View>
  );
}

/** The three turns that were taken, numbered as they are in the picture of the whole road. */
export function Turns({ heading, says }: { heading: string; says: readonly (string | null)[] }) {
  const { theme } = useTheme();
  if (!says.some(s => s !== null)) return null;
  return (
    <View style={{ marginTop: 20 }}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[styles.small, { color: theme.inkSoft }]}>{heading}</Text>
      {says.map((say, i) =>
        say === null ? null : (
          <View key={i} accessible accessibilityLabel={`${i + 1}. ${say}`} style={styles.turn}>
            <NumberPlate n={i + 1} />
            <Text maxFontSizeMultiplier={1.5} style={[styles.say, { color: theme.ink }]}>{say}</Text>
          </View>
        ),
      )}
    </View>
  );
}

/** What the Bible says happened, and where to read it. */
export function Truth({ truth, place }: { truth: string; place: string }) {
  const { theme } = useTheme();
  const c = useGameColors('crossroads');
  const narrow = useNarrow();
  // (the soft ink, a shade firmer where the wash behind it would make it hard to read)
  const quiet = readable(theme.inkSoft, theme.ink, [laidOver(c.wash, theme.bg)]);
  return (
    <Panel tint={c.wash} style={{ marginTop: 14 }}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[styles.really, { color: theme.ink }]}>How it really went</Text>
      <Text maxFontSizeMultiplier={1.6} style={[styles.paragraph, narrow && styles.paragraphNarrow, { color: theme.ink, marginTop: 8 }]}>{truth}</Text>
      <Text maxFontSizeMultiplier={1.5} style={[styles.place, { color: quiet }]}>{place}</Text>
    </Panel>
  );
}

export function StoryPage({
  title,
  stretches,
  column,
  asked = true,
  glide = 0,
  foot = 0,
  reach = 'words',
  small,
  onUnder,
  children,
}: {
  /** Left out where it stands over the page already. */
  title?: string;
  stretches: readonly Stretch[];
  /** How wide the words are. */
  column: number;
  /** What comes at the end of the newest stretch (`children`) is there. When it comes, the page makes room for it. */
  asked?: boolean;
  /** How far below its new place the sign that was just tapped is. */
  glide?: number;
  /** What is hidden at the foot of the screen. */
  foot?: number;
  /**
   * How far the page may go to show what has come at the end. 'words': on a small phone the sign that was followed may
   * give way, but never the words that are being read. 'ask': the words have been read already, and only the question
   * has to stay. 'end': the end is what there is to read now.
   */
  reach?: Reach;
  /** A little smaller, as in a room, where everybody should see all the signs at once. */
  small?: boolean;
  /** Whether some of the end of the newest stretch is still under the edge of the page. Told each time that changes. */
  onUnder?: (under: boolean) => void;
  /** The end of the newest stretch: the question and its signs, or the way out. */
  children?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);
  /** How much of the page can be seen at once. */
  const [view, setView] = useState(0);
  const count = stretches.length;
  /** How many stretches there were when the page was opened: those are not new. */
  const [opened] = useState(count);
  const fresh = count > opened;

  // The newest stretch, as the phone has measured it: where it begins on the page and how much of the page it takes up,
  // where its words begin, and where its end is. Each comes with the stretch it was measured for (`of`), because they
  // arrive one by one, in an order of their own.
  const spot = useRef({ of: 0, y: 0, tall: 0 });
  const wordsAt = useRef({ of: 0, y: 0, tall: 0 });
  const endAt = useRef({ of: 0, y: 0 });
  /** How far the page has been scrolled, and what was last said about its end. */
  const scrolled = useRef({ y: 0, under: false });
  const look = () => {
    const [s, e] = [spot.current, endAt.current];
    if (!onUnder || !view || s.of !== count || e.of !== count) return;
    const under = asked && s.y + e.y - foot - 10 - scrolled.current.y - view > 4;
    if (under === scrolled.current.under) return;
    scrolled.current.under = under;
    onUnder(under);
  };
  /** What the page has turned to already. */
  const turned = useRef({ to: 0, end: 0, reach });
  // There is always enough page below the newest stretch for it to come all the way up, and for its first lines to go
  // out of sight.
  const least = view > 0 ? view + (small ? 260 : 100) : 0;
  const follow = () => {
    look();
    const s = spot.current;
    if (!view || s.of !== count || s.tall < least - 1) return;
    const { y: words, tall: wordy } = wordsAt.current.of === count ? wordsAt.current : { y: 0, tall: 0 };
    const end = endAt.current.of === count ? endAt.current.y : 0;
    const animated = !reduce && (fresh || turned.current.to > 0);
    let to: number | null = null;
    if (turned.current.to !== count) {
      turned.current = { to: count, end: 0, reach };
      if (count > 1) to = s.y + 3;
    }
    if (asked && end > 0 && (end > turned.current.end + 4 || reach !== turned.current.reach)) {
      turned.current = { to: count, end, reach };
      if (end > view) to = s.y + pageTo(end - view, words, wordy, count === 1, reach);
    }
    if (to !== null) page.current?.scrollTo({ y: to, animated });
  };
  const latest = useRef(follow);
  useEffect(() => {
    latest.current = follow;
  });
  useEffect(() => {
    // (a moment later, when what has just come in has been measured)
    const t = setTimeout(() => latest.current(), 50);
    return () => clearTimeout(t);
  }, [count, asked, reach, view]);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={page}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        onLayout={e => setView(Math.round(e.nativeEvent.layout.height))}
        scrollEventThrottle={100}
        onScroll={e => {
          scrolled.current.y = e.nativeEvent.contentOffset.y;
          look();
        }}
        contentContainerStyle={{ width: column, alignSelf: 'center' }}>
        {stretches.map((s, i) => {
          const newest = i === count - 1;
          if (!newest) return <Behind key={i} stretch={s} first={i === 0} title={title} column={column} small={small} />;
          return (
            <View
              key={i}
              onLayout={e => {
                const { y, height } = e.nativeEvent.layout;
                spot.current = { of: count, y, tall: height };
                latest.current();
              }}
              style={{ minHeight: least }}>
              <View
                onLayout={e => {
                  endAt.current = { of: count, y: e.nativeEvent.layout.height };
                  latest.current();
                }}
                style={{ paddingBottom: foot + 10 }}>
                {i === 0 && title ? <StoryTitle>{title}</StoryTitle> : null}
                {s.sign !== undefined ? <Followed stretch={s} column={column} glide={fresh ? glide : 0} /> : null}
                <View
                  onLayout={e => {
                    wordsAt.current = { of: count, y: e.nativeEvent.layout.y, tall: e.nativeEvent.layout.height };
                  }}>
                  <Paragraph begins={i === 0} fresh={fresh} small={small} style={{ marginTop: i > 0 ? 18 : title ? 10 : 4 }}>{s.text}</Paragraph>
                  {s.back ? <LedBack fresh={fresh}>{s.back}</LedBack> : null}
                </View>
                {children}
              </View>
            </View>
          );
        })}
      </ScrollView>
      <Edge />
      {foot === 0 ? <Edge bottom /> : null}
    </View>
  );
}

/**
 * The last stop. The picture has opened up as far as the sign that was followed, and under that there is only what came
 * of it, and at the foot of the page the way out (`children`).
 */
export function LastStop({ stretch: s, column, glide, fresh, foot, children }: { stretch: Stretch; column: number; glide: number; fresh: boolean; foot: number; children: React.ReactNode }) {
  return (
    <ScrollView bounces={false} showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ width: column, alignSelf: 'center', flexGrow: 1, paddingBottom: foot }}>
      <Followed stretch={s} column={column} glide={glide} />
      <Paragraph fresh={fresh} style={{ marginTop: 18 }}>{s.text}</Paragraph>
      <View style={{ flexGrow: 1, minHeight: 24 }} />
      {children}
    </ScrollView>
  );
}

/** The words fade out at the edge of the page, so that no line is ever cut through the middle. */
export function Edge({ bottom }: { bottom?: boolean }) {
  const { theme } = useTheme();
  const id = bottom ? 'roadPageFoot' : 'roadPageHead';
  return (
    <Svg pointerEvents="none" width="100%" height={EDGE} style={[styles.edge, bottom ? { bottom: 0 } : { top: 0 }]}>
      <Defs>
        <LinearGradient id={id} x1={0} y1={bottom ? 1 : 0} x2={0} y2={bottom ? 0 : 1}>
          <Stop offset={0} stopColor={theme.bg} stopOpacity={1} />
          <Stop offset={1} stopColor={theme.bg} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height={EDGE} fill={`url(#${id})`} />
    </Svg>
  );
}

/** A stretch that has been read. It stays as it was, and is not drawn again while the story goes on. */
const Behind = memo(function Behind({ stretch: s, first, title, column, small }: { stretch: Stretch; first: boolean; title?: string; column: number; small?: boolean }) {
  return (
    <View>
      {first && title ? <StoryTitle>{title}</StoryTitle> : null}
      {s.sign !== undefined ? <Followed stretch={s} column={column} /> : null}
      <Paragraph begins={first} small={small} style={{ marginTop: first ? (title ? 10 : 4) : 18 }}>{s.text}</Paragraph>
      {s.back ? <LedBack>{s.back}</LedBack> : null}
      {s.ask && !s.back ? <Question past small={small}>{s.ask}</Question> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  title: { fontFamily: GF.bold, fontSize: 26, lineHeight: 33, letterSpacing: -0.2, marginTop: 8 },
  paragraph: { fontFamily: GF.medium, fontSize: 18.5, lineHeight: 29 },
  paragraphNarrow: { fontSize: 17.5, lineHeight: 26.5 },
  // (in a room, where everybody reads against the clock and wants to see the signs)
  paragraphSmall: { fontSize: 16.5, lineHeight: 24.5 },
  initial: { fontFamily: GF.bold, fontSize: 30, lineHeight: 29 },
  initialNarrow: { fontSize: 28, lineHeight: 26.5 },
  initialSmall: { fontSize: 26, lineHeight: 24.5 },
  question: { fontFamily: GF.semi, fontSize: 20, lineHeight: 28, marginTop: 18 },
  questionNarrow: { fontSize: 18.5, lineHeight: 25, marginTop: 15 },
  questionSmall: { fontSize: 17.5, lineHeight: 23, marginTop: 12 },
  back: { fontFamily: GF.semi, fontSize: 17, lineHeight: 24, marginTop: 8 },
  edge: { position: 'absolute', left: 0, right: 0 },
  small: { fontFamily: GF.semi, fontSize: 16, lineHeight: 22 },
  turn: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, marginTop: 9 },
  say: { flex: 1, fontFamily: GF.medium, fontSize: 17, lineHeight: 25 },
  really: { fontFamily: GF.semi, fontSize: 21, lineHeight: 28 },
  place: { fontFamily: GF.semi, fontSize: 15, lineHeight: 21, marginTop: 12 },
});
