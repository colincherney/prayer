// Mustard Seed: the two moments that stop the game. The garden is full, and, once in a player's life, the birds come.
// Both come up over the garden as a sheet, with the garden still in sight behind it where there is room.

import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideInDown, SlideOutDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DURATION, EASE_DRAWER } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { downloadUrl } from '@/lib/appLinks';

import type { Level } from '../level';
import { Button, GF, Pal, shareWords, useGameColors, Verse } from '../ui';
import { BIRD, BirdPart, BIRDS, PlantTile } from './plants';
import { STAGES, TOP, TREE } from './rules';
import { EASE, shareText, SHORT_VERSE, VERSE } from './words';

/** How much room there is for a sheet. On the smallest phones everything in it is a little smaller, and it still fits. */
function useFit() {
  const { height } = useWindowDimensions();
  return { tall: height >= 700, tiny: height < 600 };
}

/** A sheet over the whole page. What it says scrolls if it has to; its buttons are always in reach. */
function Sheet({ open, onEscape, children, buttons }: { open: boolean; /** The screen reader's own way out of a sheet. */ onEscape?: () => void; children: React.ReactNode; buttons: React.ReactNode }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { tiny } = useFit();
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {open ? (
        <Animated.View
          key="dim"
          entering={FadeIn.duration(DURATION.sheet)}
          exiting={FadeOut.duration(DURATION.quick)}
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.isDark ? 'rgba(4,8,18,0.55)' : 'rgba(74,52,32,0.26)' }]}
        />
      ) : null}
      {open ? (
        <Animated.View
          key="sheet"
          accessibilityViewIsModal
          onAccessibilityEscape={onEscape}
          entering={SlideInDown.duration(DURATION.sheet).easing(EASE_DRAWER)}
          exiting={SlideOutDown.duration(DURATION.enter).easing(EASE_DRAWER)}
          style={[styles.sheet, { maxHeight: height - insets.top - 12, backgroundColor: theme.bg, borderColor: theme.line, paddingBottom: insets.bottom + 10 }]}>
          <ScrollView bounces={false} style={{ flexGrow: 0 }} contentContainerStyle={[styles.words, tiny && styles.tinyWords]}>
            {children}
          </ScrollView>
          <View style={styles.buttons}>{buttons}</View>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Your pal beside what you grew. It hops at each time in `at` (milliseconds from now), with hearts at the last one. */
function Watcher({ size, at, hearts }: { size: number; at: readonly number[]; hearts: boolean }) {
  const [hops, setHops] = useState(0);
  useEffect(() => {
    const timers = at.map(ms => setTimeout(() => setHops(n => n + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [at]);
  return <Pal size={size} hop={hops} cheer={hearts && hops === at.length ? 1 : 0} />;
}
/** Once the sheet has come to rest. */
const SETTLED = [DURATION.sheet + 120];

const Share = ({ stage, level }: { stage: number; level: Level }) => <Button label="Share" kind="quiet" onPress={() => shareWords(shareText(stage, downloadUrl(), level))} style={styles.side} />;

/** The heading of a sheet, and a softer line under it. A screen reader goes to it as soon as the sheet is there. */
function Heading({ title, line }: { title: string; line: string }) {
  const { theme } = useTheme();
  const { tiny } = useFit();
  const heading = useRef<React.ComponentRef<typeof Text>>(null);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const timer = setTimeout(() => {
      if (heading.current) AccessibilityInfo.sendAccessibilityEvent(heading.current, 'focus');
    }, SETTLED[0]);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <Text ref={heading} accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, tiny && styles.tinyTitle, { color: theme.ink }]}>{title}</Text>
      <Text maxFontSizeMultiplier={1.4} style={[styles.soft, { color: theme.inkSoft }]}>{line}</Text>
    </>
  );
}

/** When nothing can move any more: what you grew, and the ways on from here. */
export function GardenFull({ open, level, stage, record, onAgain, onBack, onEase }: { open: boolean; level: Level; stage: number; record: boolean; onAgain: () => void; /** Left out when there is no move to take back. */ onBack?: () => void; /** The same plants in an easier bed. */ onEase: () => void }) {
  const { theme } = useTheme();
  const c = useGameColors('mustard');
  const { tall, tiny } = useFit();
  const tree = stage >= TREE;
  const ease = EASE[level];
  return (
    <Sheet
      open={open}
      buttons={
        <>
          <View style={styles.row}>
            <Share stage={stage} level={level} />
            <Button label="Plant again" game="mustard" onPress={onAgain} style={styles.main} />
          </View>
          {onBack || ease ? (
            <View style={styles.row}>
              {onBack ? <Button label="Take it back" kind="plain" onPress={onBack} style={styles.plain} /> : null}
              {ease ? <Button label={ease.label} kind="plain" onPress={onEase} style={styles.plain} /> : null}
            </View>
          ) : null}
        </>
      }>
      <View style={styles.art}>
        <PlantTile stage={stage} size={tall ? 112 : tiny ? 66 : 84} />
        <View style={styles.pal}>
          <Watcher size={tall ? 78 : tiny ? 50 : 60} at={SETTLED} hearts={record} />
        </View>
      </View>
      <Heading title="The garden is full." line="That is not a bad problem." />
      <Text maxFontSizeMultiplier={1.4} style={[styles.grew, { color: theme.ink }]}>
        {`You grew ${STAGES[stage].a}${record ? ', your biggest yet' : ''}.${tiny && tree ? '' : ` ${STAGES[stage].line}`}`}
      </Text>
      {tree ? (
        <View style={styles.verse}>
          <Verse text={SHORT_VERSE.text} place={SHORT_VERSE.place} lit="tree" color={c.ink} />
        </View>
      ) : null}
    </Sheet>
  );
}

// where each bird comes from, in points, and when it sets off. The last one is home, and all is still, by 2.3 seconds.
const FROM = [
  { x: -150, y: -46, after: 200 },
  { x: 150, y: -70, after: 600 },
  { x: -70, y: -130, after: 1000 },
];
const FLIGHT = 900;
const LANDED = FROM.map(f => f.after + FLIGHT - 150);

/** One bird flying home to its place in the tree, where it folds its wings. `k`: points to a unit of the drawing. */
function Flier({ i, k }: { i: number; k: number }) {
  const bird = BIRDS[i];
  const from = FROM[i];
  const s = Math.abs(bird.s) * k;
  const w = BIRD.w * s;
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withDelay(from.after, withTiming(1, { duration: FLIGHT, easing: Easing.out(Easing.quad) })));
  }, [p, from.after]);
  const fly = useAnimatedStyle(() => {
    const left = 1 - p.get();
    return {
      opacity: Math.min(1, p.get() * 8),
      transform: [{ translateX: from.x * left }, { translateY: from.y * left + Math.sin(p.get() * 18) * 7 * left }, { scaleX: bird.s < 0 ? -1 : 1 }],
    };
  });
  // the wing turns about the line where it is joined on: up, down, and at rest along the bird's side
  const beat = useAnimatedStyle(() => ({ transform: [{ scaleY: p.get() >= 1 ? 1 : 1 - (1 - Math.cos(p.get() * Math.PI * 14)) * 1.4 }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: bird.s < 0 ? bird.x * k - w : bird.x * k, top: bird.y * k, width: w, height: BIRD.h * s }, fly]}>
      <BirdPart bird={bird} part="body" k={s} />
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: `50% ${(BIRD.shoulder / BIRD.h) * 100}%` }, beat]}>
        <BirdPart bird={bird} part="wing" k={s} />
      </Animated.View>
    </Animated.View>
  );
}

/** The very first time a great tree fills with birds. The garden is still there to play on in. */
export function BirdsCome({ open, level, onClose }: { open: boolean; level: Level; onClose: () => void }) {
  const c = useGameColors('mustard');
  const { tall, tiny } = useFit();
  const size = tall ? 184 : 120;
  const verse = tiny ? SHORT_VERSE : VERSE;
  return (
    <Sheet
      open={open}
      onEscape={onClose}
      buttons={
        <View style={styles.row}>
          <Share stage={TOP} level={level} />
          <Button label="Keep growing" game="mustard" onPress={onClose} style={styles.main} />
        </View>
      }>
      <View style={styles.art}>
        <View accessible accessibilityRole="image" accessibilityLabel="A great tree. Three birds fly in and settle in its branches." style={{ width: size, height: size }}>
          <PlantTile stage={TOP} size={size} birds={false} />
          {BIRDS.map((b, i) => (
            <Flier key={b.coat} i={i} k={size / 64} />
          ))}
        </View>
        <View style={styles.pal}>
          <Watcher size={tall ? 96 : 66} at={LANDED} hearts />
        </View>
      </View>
      <Heading title="The birds have moved in." line="All this, from one tiny seed." />
      <View style={styles.verse}>
        <Verse text={verse.text} place={verse.place} lit="birds" color={c.ink} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  // a hair wider than the screen, so that its edge only shows along the top
  sheet: { position: 'absolute', left: -1, right: -1, bottom: 0, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0 },
  words: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 24, paddingTop: 24, paddingBottom: 6 },
  tinyWords: { paddingHorizontal: 20, paddingTop: 18 },
  art: { flexDirection: 'row', alignItems: 'flex-end' },
  pal: { marginLeft: 10, marginBottom: -2 },
  title: { fontFamily: GF.semi, fontSize: 27, lineHeight: 35, marginTop: 16 },
  tinyTitle: { fontSize: 23, lineHeight: 30, marginTop: 10 },
  soft: { fontFamily: GF.medium, fontSize: 17, lineHeight: 25, marginTop: 2 },
  grew: { fontFamily: GF.medium, fontSize: 17, lineHeight: 25, marginTop: 12 },
  verse: { marginTop: 16 },
  buttons: { width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, gap: 2 },
  row: { flexDirection: 'row', gap: 12 },
  side: { flex: 1, paddingHorizontal: 4 },
  main: { flex: 1.3, paddingHorizontal: 4 },
  plain: { flex: 1, minHeight: 44, paddingHorizontal: 4 },
});
