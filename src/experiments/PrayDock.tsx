// The Pray tab's dock of switched-on experiments: a small column of round buttons under the Quests badge.
// Shows nothing until an experiment's flag is turned on in Labs.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { router } from '@/lib/nav';

import { useFlags } from './flags';
import { LF, useLabFonts } from './ui';

type DockItem = { flag: string; route: string; label: string; icon: (color: string) => React.ReactNode };

const ITEMS: DockItem[] = [
  {
    flag: 'stainedGlass',
    route: '/labs/glass',
    label: 'Window',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M5 21V11a7 7 0 0 1 14 0v10z M12 4v17 M5 13h14" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'streakFire',
    route: '/labs/fire',
    label: 'Fire',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3 0-5 1-8.5z M5 21h14" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'hourglass',
    route: '/labs/hourglass',
    label: 'Sit',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M6 3h12 M6 21h12 M7 3c0 5 10 5 10 9s-10 4-10 9 M17 3c0 5-10 5-10 9s10 4 10 9" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    ),
  },
  {
    flag: 'postcards',
    route: '/labs/postcards',
    label: 'Mail',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M3 6h18v12H3z M3 6l9 7 9-7" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'adventCalendar',
    route: '/labs/advent',
    label: 'Advent',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M4 4h16v16H4z M4 12h16 M12 4v16" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'prayerGarden',
    route: '/labs/garden',
    label: 'Garden',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M12 21v-9 M12 12c0-4 3-6 7-6 0 4-3 6-7 6z M12 14c0-3-2-5-6-5 0 3 2 5 6 5z M5 21h14" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'verseMemory',
    route: '/labs/verses',
    label: 'Verses',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z M9 11h6 M9 14h4" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    ),
  },
  {
    flag: 'nightPrayer',
    route: '/labs/night',
    label: 'Night',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill={c} />
      </Svg>
    ),
  },
  {
    flag: 'gratitudeJar',
    route: '/labs/jar',
    label: 'Thanks',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M8 3h8 M9 3v3c-3 1-4 3-4 6v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7c0-3-1-5-4-6V3" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" transform="translate(-2 0)" />
        <Path d="M12 11l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 13.3l2-.3z" fill={c} transform="translate(-2 0)" />
      </Svg>
    ),
  },
  {
    flag: 'prayerBeads',
    route: '/labs/beads',
    label: 'Beads',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M12 3a3 3 0 1 1 0 .01 M7 9a2 2 0 1 1 0 .01 M17 9a2 2 0 1 1 0 .01 M6 15a2 2 0 1 1 0 .01 M18 15a2 2 0 1 1 0 .01 M12 18v4 M10 20h4" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    ),
  },
  {
    flag: 'breathPrayer',
    route: '/labs/breath',
    label: 'Breathe',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M3 9c3 0 4-3 7-3s3 3 1 3 M3 14h13c3 0 4 2 3 4s-4 1-4-1 M3 19h6" stroke={c} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </Svg>
    ),
  },
  {
    flag: 'candleWall',
    route: '/labs/candles',
    label: 'Candles',
    icon: c => (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d="M12 2c2 3 3 4.5 3 6.5a3 3 0 0 1-6 0C9 6.5 10 5 12 2z" fill={c} />
        <Path d="M9 13h6v9H9z" stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
      </Svg>
    ),
  },
];

export function PrayDock({ top }: { top: number }) {
  const flags = useFlags();
  const { theme } = useTheme();
  const fonts = useLabFonts();
  const on = ITEMS.filter(i => flags[i.flag]);
  if (!on.length || !fonts) return null;
  return (
    <View style={[styles.dock, { top }]} pointerEvents="box-none">
      {on.map(i => (
        <PressScale
          key={i.flag}
          accessibilityRole="link"
          accessibilityLabel={i.label}
          onPress={() => router.push(i.route as never)}
          style={[styles.item, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {i.icon(theme.accent)}
          <Text style={[styles.label, { color: theme.ink }]}>{i.label}</Text>
        </PressScale>
      ))}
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
});
