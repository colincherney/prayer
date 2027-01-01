// The "More" menu on the Pray tab: a pill in the corner, under Quests. It drops down a list of the few extra features kept there
// (what is on it, and in what order: ./wheel.ts), starting right under its heading, and you tap a row to open that feature.
// The ones you have opened are ticked. On a short screen the list scrolls, and opens again where you left it.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, type LayoutChangeEvent, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Extrapolation,
  FadeInUp,
  FadeOutUp,
  interpolate,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { authHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { EASE_OUT } from '@/components/saint/motion';
import { FONTS, useTheme } from '@/components/saint/theme';
import { NOOK } from '@/experiments/art';
import { EXPERIMENTS } from '@/experiments/flags';
import { LabPicture } from '@/experiments/labPictures';
import { parseSaved, savedStrings } from '@/experiments/saved';
import { GameArt } from '@/games/art';
import { router } from '@/lib/nav';
import { MENU_ROLE } from '@/lib/roles';

import { GAME_ROWS, ROW, startRow, type WheelItem, wheelItems, wheelLayout } from './wheel';

const OPENED_KEY = 'saint.labs.wheel.opened';
/** The pill is as tall as the Quests badge above it. */
const PILL_H = 32;
const HEAD_H = 38;
const SIDE = 16;

/** The row the list was scrolled to, kept while the app is open. */
let leftAt: number | null = null;

/** Another row has reached the top: remember it, and tick like a picker does. No sound: a scroll passes many rows. */
function step(row: number) {
  leftAt = row;
  authHaptic('select', false);
}

export function FeatureWheel({ top, bottomSpace }: { top: number; bottomSpace: number }) {
  const { theme } = useTheme();
  const { width: W } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const [areaH, setAreaH] = useState(0);
  const [opened, setOpened] = useState<string[]>([]);
  const items = useMemo(() => wheelItems([...EXPERIMENTS, ...GAME_ROWS], new Date().getMonth()), []);

  useEffect(() => {
    AsyncStorage.getItem(OPENED_KEY)
      .then(v => {
        const saved = savedStrings(parseSaved(v));
        if (saved.length) setOpened(saved);
      })
      .catch(() => {});
  }, []);

  // Leaving the tab shuts the menu.
  useFocusEffect(useCallback(() => () => setOpen(false), []));

  // On Android, Back shuts the menu before it does anything else.
  useEffect(() => {
    if (!open || Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [open]);

  const onArea = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 0 && h !== areaH) setAreaH(h);
  };

  const pick = (item: WheelItem) => {
    if (!opened.includes(item.id)) {
      const next = [...opened, item.id];
      setOpened(next);
      AsyncStorage.setItem(OPENED_KEY, JSON.stringify(next)).catch(() => {});
    }
    setOpen(false);
    router.push(item.route as never);
  };

  const panelTop = top + PILL_H + 8;
  // The list stops short of the floating tab bar.
  const { rows, scrolls } = wheelLayout(areaH - bottomSpace - panelTop - HEAD_H - 12, items.length);
  const panelW = Math.max(200, Math.min(W - SIDE * 2, 272));
  const openedCount = items.filter(i => opened.includes(i.id)).length;

  return (
    // while it is open a screen reader stays in it, and two fingers drawn in a Z shut it
    <View
      accessibilityViewIsModal={open}
      onAccessibilityEscape={open ? () => setOpen(false) : undefined}
      style={StyleSheet.absoluteFill}
      pointerEvents="box-none"
      onLayout={onArea}>
      {open ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Close the menu" style={styles.away} onPress={() => setOpen(false)} />
      ) : null}

      <PressScale
        accessibilityRole="button"
        accessibilityLabel={`More to try, ${items.length} extra features`}
        accessibilityState={{ expanded: open }}
        hitSlop={8}
        haptic="select"
        onPress={() => setOpen(v => !v)}
        style={[styles.pill, { top, backgroundColor: theme.surface, borderColor: open ? theme.accent : theme.line }]}>
        <Svg width={18} height={18} viewBox="0 0 24 24">
          <Path d="M8 6h8 M4.5 12h15 M8 18h8" stroke={theme.accent} strokeWidth={1.9} fill="none" strokeLinecap="round" />
        </Svg>
        <Text maxFontSizeMultiplier={1.3} style={[styles.pillText, { color: theme.ink }]}>More</Text>
        <Svg width={12} height={12} viewBox="0 0 24 24">
          <Path d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} stroke={theme.inkSoft} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </PressScale>

      {open ? (
        <Animated.View
          entering={FadeInUp.duration(200).easing(EASE_OUT)}
          exiting={FadeOutUp.duration(140).easing(EASE_OUT)}
          style={[styles.panel, { top: panelTop, width: panelW, backgroundColor: theme.surface, borderColor: theme.line }]}>
          <View style={styles.clip}>
            <View style={[styles.head, { borderBottomColor: theme.line }]}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.headTitle, { color: theme.ink }]}>
                More to try
              </Text>
              <Text maxFontSizeMultiplier={1.3} style={[styles.headCount, { color: theme.muted }]}>
                {openedCount} of {items.length} opened
              </Text>
            </View>
            <Wheel items={items} rows={rows} scrolls={scrolls} start={startRow(leftAt, rows, items.length)} opened={opened} onPick={pick} />
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

function Wheel({ items, rows, scrolls, start, opened, onPick }: {
  items: WheelItem[];
  /** How many rows show at once. */
  rows: number;
  /** Whether there are more rows than show at once. */
  scrolls: boolean;
  /** The row at the top when it opens. */
  start: number;
  opened: string[];
  onPick: (item: WheelItem) => void;
}) {
  const reduce = useReducedMotion();
  const list = useAnimatedRef<Animated.ScrollView>();
  const count = items.length;
  // Only where it starts: the list is not moved again if this is worked out afresh while it is open.
  const [startY] = useState(start * ROW);
  const y = useSharedValue(startY);

  const onScroll = useAnimatedScrollHandler(e => {
    y.set(e.contentOffset.y);
  });
  // A tick each time another row reaches the top, as a picker gives. Never while it is only being drawn.
  useAnimatedReaction(
    () => Math.min(count - 1, Math.max(0, Math.round(y.get() / ROW))),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(step, now);
    },
  );

  // The web has no "start scrolled to here", so it is moved there once it is on the page.
  useEffect(() => {
    if (Platform.OS === 'web') list.current?.scrollTo({ y: startY, animated: false });
  }, [list, startY]);

  return (
    <View style={{ height: rows * ROW }}>
      <Animated.ScrollView
        ref={list}
        accessibilityRole="menu"
        onScroll={onScroll}
        scrollEventThrottle={16}
        scrollEnabled={scrolls}
        alwaysBounceVertical={false}
        contentOffset={{ x: 0, y: startY }}
        snapToInterval={ROW}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}>
        {items.map((item, index) => (
          <Row key={item.id} item={item} index={index} y={y} rows={rows} hidden={count - rows} flat={reduce} seen={opened.includes(item.id)} onPick={onPick} />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function Row({ item, index, y, rows, hidden, flat, seen, onPick }: {
  item: WheelItem;
  index: number;
  y: SharedValue<number>;
  rows: number;
  /** How many rows do not fit: none when the whole list shows, and then nothing here moves. */
  hidden: number;
  /** Reduce Motion: rows only fade at the edges, without tilting or shrinking. */
  flat: boolean;
  seen: boolean;
  onPick: (item: WheelItem) => void;
}) {
  const { theme } = useTheme();
  // Only the row at an edge that has more rows beyond it fades, shrinks and tips away, to show that the list goes
  // on there. Every other row, and every row when the whole list fits, is drawn plainly.
  const style = useAnimatedStyle(() => {
    if (hidden <= 0) return { opacity: 1 };
    const at = y.get() / ROW;
    // how far this row is from the top row and from the bottom row, in rows
    const fromTop = index - at;
    const fromBottom = rows - 1 - fromTop;
    // how much of the list is out of sight above and below, up to one row's worth
    const above = interpolate(at, [0, 1], [0, 1], Extrapolation.CLAMP);
    const below = interpolate(hidden - at, [0, 1], [0, 1], Extrapolation.CLAMP);
    const top = interpolate(fromTop, [0, 1], [1, 0], Extrapolation.CLAMP) * above;
    const bottom = interpolate(fromBottom, [0, 1], [1, 0], Extrapolation.CLAMP) * below;
    const edge = Math.min(1, top + bottom);
    const opacity = 1 - 0.5 * edge;
    if (flat) return { opacity };
    return {
      opacity,
      transform: [{ perspective: 520 }, { rotateX: `${(top - bottom) * 34}deg` }, { scale: 1 - 0.08 * edge }],
    };
  });
  return (
    <Animated.View style={[styles.rowBox, style]}>
      <PressScale
        accessibilityRole={MENU_ROLE}
        accessibilityLabel={`${item.name}. ${item.line}${seen ? '. Opened before' : ''}`}
        haptic="select"
        onPress={() => onPick(item)}
        style={styles.row}>
        <Picture id={item.id} />
        <View style={styles.words}>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.name, { color: theme.ink }]}>
            {item.name}
          </Text>
          {item.line ? (
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.line, { color: theme.inkSoft }]}>
              {item.line}
            </Text>
          ) : null}
        </View>
        {seen ? (
          <Svg width={14} height={14} viewBox="0 0 24 24">
            <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={theme.accent} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        ) : null}
      </PressScale>
    </Animated.View>
  );
}

/** A game's own picture, on the same night tile as the others. All the games together are shown by the crossword. */
function Picture({ id }: { id: string }) {
  if (!GAME_ROWS.some(g => g.id === id)) return <LabPicture id={id} size={34} />;
  return (
    <View style={styles.gameTile}>
      <GameArt id={id === 'manna' ? 'manna' : 'crossword'} size={27} />
    </View>
  );
}

const styles = StyleSheet.create({
  // A tap anywhere else shuts the menu; it reaches up over the page title too.
  away: { position: 'absolute', left: 0, right: 0, bottom: 0, top: -200 },
  pill: {
    position: 'absolute',
    right: SIDE,
    height: PILL_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pillText: { fontFamily: FONTS.bodySemi, fontSize: 12.5 },
  panel: {
    position: 'absolute',
    right: SIDE,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  clip: { borderRadius: 22, overflow: 'hidden' },
  head: {
    height: HEAD_H,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headTitle: { fontFamily: FONTS.bodySemi, fontSize: 13 },
  headCount: { fontFamily: FONTS.bodyMed, fontSize: 11.5 },
  rowBox: { height: ROW },
  row: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14 },
  gameTile: { width: 34, height: 34, borderRadius: 34 * 0.26, backgroundColor: NOOK.sky, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1 },
  name: { fontFamily: FONTS.bodySemi, fontSize: 14.5 },
  line: { fontFamily: FONTS.bodyMed, fontSize: 11.5, marginTop: 1 },
});
