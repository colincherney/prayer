// The Pray tab's dock of switched-on experiments, under the Quests badge. Shows nothing until an experiment's flag
// is turned on in Labs. Up to three sit there as small buttons. With more switched on, the dock keeps the two you
// opened most recently (always in the same order, so they don't jump around) and a "More" button that opens a sheet
// with all of them.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { router } from '@/lib/nav';

import { useFlags } from './flags';
import { parseSaved, savedStrings } from './saved';
import { LF, useLabFonts } from './ui';

type DockItem = { flag: string; route: string; label: string; icon: (color: string, size?: number) => React.ReactNode };

const ITEMS: DockItem[] = [
  {
    flag: 'morningOffering',
    route: '/labs/morning',
    label: 'Morning',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M3 18 H21 M6.5 18 A5.5 5.5 0 0 1 17.5 18 M12 6 V8.4 M4.8 10.2 L6.5 11.9 M19.2 10.2 L17.5 11.9" stroke={c} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'theWell',
    route: '/labs/well',
    label: 'Well',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M3.5 9.5 L12 3.5 L20.5 9.5 M7 9.5 V14 M17 9.5 V14 M5 14.5 H19 V20 H5 Z M12 9.5 V12" stroke={c} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'nightSky',
    route: '/labs/sky',
    label: 'Stars',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M5 17l5-9 5 5 4-8" stroke={c} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={5} cy={17} r={2} fill={c} />
        <Circle cx={10} cy={8} r={2} fill={c} />
        <Circle cx={15} cy={13} r={2} fill={c} />
        <Circle cx={19} cy={5} r={2} fill={c} />
      </Svg>
    ),
  },
  {
    flag: 'prayerIsland',
    route: '/labs/island',
    label: 'Island',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 9l8 4-8 4-8-4z M4 13v3l8 4 8-4v-3 M12 9V4 M12 4l3.4 1.6L12 7.2" stroke={c} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'hillBell',
    route: '/labs/bells',
    label: 'Bell',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 4c-3.6 0-5 3-5.4 7.2C6.3 14.6 5.4 16 4 17h16c-1.4-1-2.3-2.4-2.6-5.8C17 7 15.6 4 12 4z M12 2v2 M10.5 20a1.6 1.6 0 0 0 3 0" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'stainedGlass',
    route: '/labs/glass',
    label: 'Window',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M5 21V11a7 7 0 0 1 14 0v10z M12 4v17 M5 13h14" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'streakFire',
    route: '/labs/fire',
    label: 'Fire',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 0-5 1-8.5z M5 21h14" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'hourglass',
    route: '/labs/hourglass',
    label: 'Sit',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M6 3h12 M6 21h12 M7 3c0 5 10 5 10 9s-10 4-10 9 M17 3c0 5-10 5-10 9s10 4 10 9" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    ),
  },
  {
    flag: 'postcards',
    route: '/labs/postcards',
    label: 'Mail',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M3 6h18v12H3z M3 6l9 7 9-7" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'adventCalendar',
    route: '/labs/advent',
    label: 'Advent',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M4 4h16v16H4z M4 12h16 M12 4v16" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'prayerGarden',
    route: '/labs/garden',
    label: 'Garden',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 21v-9 M12 12c0-4 3-6 7-6 0 4-3 6-7 6z M12 14c0-3-2-5-6-5 0 3 2 5 6 5z M5 21h14" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'verseMemory',
    route: '/labs/verses',
    label: 'Verses',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z M9 11h6 M9 14h4" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'nightPrayer',
    route: '/labs/night',
    label: 'Night',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill={c} />
      </Svg>
    ),
  },
  {
    flag: 'gratitudeJar',
    route: '/labs/jar',
    label: 'Thanks',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M8 3h8 M9 3v3c-3 1-4 3-4 6v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7c0-3-1-5-4-6V3" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" transform="translate(-2 0)" />
        <Path d="M12 11l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 13.3l2-.3z" fill={c} transform="translate(-2 0)" />
      </Svg>
    ),
  },
  {
    flag: 'prayerBeads',
    route: '/labs/beads',
    label: 'Beads',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 3a3 3 0 1 1 0 .01 M7 9a2 2 0 1 1 0 .01 M17 9a2 2 0 1 1 0 .01 M6 15a2 2 0 1 1 0 .01 M18 15a2 2 0 1 1 0 .01 M12 18v4 M10 20h4" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    ),
  },
  {
    flag: 'slowReading',
    route: '/labs/reading',
    label: 'Read',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 7.2 C9.4 5.2 6 5 3 5.8 V18.6 C6 17.8 9.4 18 12 20 C14.6 18 18 17.8 21 18.6 V5.8 C18 5 14.6 5.2 12 7.2 Z M12 7.2 V20" stroke={c} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'breathPrayer',
    route: '/labs/breath',
    label: 'Breathe',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M3 9c3 0 4-3 7-3s3 3 1 3 M3 14h13c3 0 4 2 3 4s-4 1-4-1 M3 19h6" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    ),
  },
  {
    flag: 'candleWall',
    route: '/labs/candles',
    label: 'Candles',
    icon: (c, s = 16) => (
      <Svg width={s} height={s} viewBox="0 0 24 24">
        <Path d="M12 2c2 3 3 4.5 3 6.5a3 3 0 0 1-6 0C9 6.5 10 5 12 2z" fill={c} />
        <Path d="M9 13h6v9H9z" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      </Svg>
    ),
  },
];

/** How many buttons the dock shows before it folds the rest into the sheet. */
const MAX = 3;
const RECENT_KEY = 'saint.labs.dock.recent';

export function PrayDock({ top }: { top: number }) {
  const flags = useFlags();
  const { theme } = useTheme();
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const [recent, setRecent] = useState<string[]>([]);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(RECENT_KEY)
      .then(v => {
        if (v) setRecent(savedStrings(parseSaved(v)));
      })
      .catch(() => {});
  }, []);

  const on = ITEMS.filter(i => flags[i.flag]);
  if (!on.length || !fonts) return null;

  const open = (i: DockItem) => {
    const next = [i.flag, ...recent.filter(f => f !== i.flag)].slice(0, 8);
    setRecent(next);
    AsyncStorage.setItem(RECENT_KEY, JSON.stringify(next)).catch(() => {});
    setSheet(false);
    router.push(i.route as never);
  };

  const folded = on.length > MAX;
  let shown = on;
  if (folded) {
    // The two opened most recently; anything never opened ranks by its place in the list.
    const rank = (i: DockItem) => {
      const at = recent.indexOf(i.flag);
      return at < 0 ? 100 + on.indexOf(i) : at;
    };
    const keep = new Set([...on].sort((a, b) => rank(a) - rank(b)).slice(0, MAX - 1).map(i => i.flag));
    shown = on.filter(i => keep.has(i.flag));
  }

  const tile = (W - 44 - 24) / 3;

  return (
    <View style={[styles.dock, { top }]} pointerEvents="box-none">
      {shown.map(i => (
        <PressScale
          key={i.flag}
          accessibilityRole="link"
          accessibilityLabel={i.label}
          onPress={() => open(i)}
          style={[styles.item, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {i.icon(theme.accent)}
          <Text style={[styles.label, { color: theme.ink }]}>{i.label}</Text>
        </PressScale>
      ))}
      {folded ? (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={`More from Labs, ${on.length} switched on`}
          onPress={() => setSheet(true)}
          style={[styles.item, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Svg width={16} height={16} viewBox="0 0 24 24">
            <Path d="M5 7h14 M5 12h14 M5 17h14" stroke={theme.accent} strokeWidth={1.9} strokeLinecap="round" />
          </Svg>
          <Text style={[styles.label, { color: theme.ink }]}>More</Text>
        </PressScale>
      ) : null}

      <Modal visible={sheet} transparent animationType="none" onRequestClose={() => setSheet(false)}>
        <Animated.View entering={FadeIn.duration(180)} style={StyleSheet.absoluteFill}>
          <Pressable accessibilityLabel="Close" style={styles.scrim} onPress={() => setSheet(false)} />
        </Animated.View>
        <View style={styles.sheetWrap} pointerEvents="box-none">
          <Animated.View
            entering={SlideInDown.duration(280)}
            style={[styles.sheet, { backgroundColor: theme.bg, borderColor: theme.line, paddingBottom: insets.bottom + 18 }]}>
            <View style={[styles.grabber, { backgroundColor: theme.line }]} />
            <Text accessibilityRole="header" style={[styles.sheetTitle, { color: theme.ink }]}>From Labs</Text>
            <Text style={[styles.sheetSub, { color: theme.inkSoft }]}>Everything you have switched on.</Text>
            <View style={styles.grid}>
              {on.map(i => (
                <PressScale
                  key={i.flag}
                  haptic="select"
                  accessibilityRole="link"
                  accessibilityLabel={i.label}
                  onPress={() => open(i)}
                  style={[styles.tile, { width: tile }]}>
                  <View style={[styles.tileIcon, { backgroundColor: theme.surface, borderColor: theme.line }]}>{i.icon(theme.accent, 24)}</View>
                  <Text numberOfLines={1} style={[styles.tileLabel, { color: theme.ink }]}>{i.label}</Text>
                </PressScale>
              ))}
            </View>
            <PressScale
              accessibilityRole="link"
              onPress={() => {
                setSheet(false);
                router.push('/labs' as never);
              }}
              style={styles.manage}>
              <Text style={[styles.manageText, { color: theme.inkSoft }]}>Switch things on and off in Labs</Text>
            </PressScale>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { position: 'absolute', right: 16, gap: 8, alignItems: 'flex-end' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  label: { fontFamily: LF.semi, fontSize: 12.5 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,8,6,0.5)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 22, paddingTop: 10 },
  grabber: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, marginBottom: 14 },
  sheetTitle: { fontFamily: LF.semi, fontSize: 24, letterSpacing: -0.2 },
  sheetSub: { fontFamily: LF.medium, fontSize: 14.5, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 18 },
  tile: { alignItems: 'center', paddingVertical: 6, gap: 8 },
  tileIcon: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth },
  tileLabel: { fontFamily: LF.semi, fontSize: 13.5 },
  manage: { alignSelf: 'center', paddingVertical: 12, marginTop: 10 },
  manageText: { fontFamily: LF.medium, fontSize: 14 },
});
