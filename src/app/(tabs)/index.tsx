import React from 'react';
import { StyleSheet, View } from 'react-native';

import { HomePage } from '@/components/home/HomePage';
import { lookOfRoom, lookOfTheme } from '@/components/home/look';
import { type Hanging, hangingOf, OWN_WEATHER, SCENES } from '@/components/home/rooms';
import { ThemeScene } from '@/components/home/ThemeScene';
import { wordsOfRoom } from '@/components/home/words';
import { useAppearanceMode } from '@/components/saint/appearanceMode';
import { useAppDisplay } from '@/components/saint/appDisplay';
import { DustMotes } from '@/components/saint/DustMotes';
import { usePrayerRoom } from '@/components/saint/prayerRoom';
import { SimpleHome } from '@/components/saint/SimpleHome';
import { useTheme } from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import { useFlag } from '@/experiments/flags';
import { ExperimentBoundary } from '@/experiments/safety';

/* eslint-disable @typescript-eslint/no-require-imports */
// The two Labs pages that can stand in for this one. They are only read when their switch is on: everything this file
// brings with it is read before the app's first picture, and those two bring twenty files nobody else needs.
const hoursPage = () => require('@/experiments/home/HoursHome') as typeof import('@/experiments/home/HoursHome');
const islandPage = () => require('@/experiments/home/IslandHome') as typeof import('@/experiments/home/IslandHome');
/* eslint-enable @typescript-eslint/no-require-imports */
const HoursHome = () => React.createElement(hoursPage().HoursHome);
const IslandHome = () => React.createElement(islandPage().IslandHome);

export default function HomeScreen() {
  const { simple } = useAppDisplay();
  const { mode } = useAppearanceMode();
  // Labs: another layout of this page, when its flag is on (src/experiments/flags.ts; only one can be on).
  // Simple display keeps its own page.
  const islandHome = useFlag('islandHome');
  const hoursHome = useFlag('hoursHome');
  if (simple) return <SimpleHome />;
  const own = mode === 'theme' ? <ThemeHomeScreen /> : <RoomHomeScreen />;
  // If a Labs page fails, this tab shows its own page again and the switch goes off.
  if (hoursHome) return <ExperimentBoundary key="hoursHome" flag="hoursHome" fallback={own}><HoursHome /></ExperimentBoundary>;
  if (islandHome) return <ExperimentBoundary key="islandHome" flag="islandHome" fallback={own}><IslandHome /></ExperimentBoundary>;
  return own;
}

/** (its picture was made for this page) */
const AS_PAINTED: Hanging = { low: 0, zoom: 1 };

/** Theme mode: the cross on its hill, painted in the theme's own colors. */
function ThemeHomeScreen() {
  const fontsLoaded = useSaintFonts();
  const { theme } = useTheme();
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return <HomePage variant="theme" look={lookOfTheme(theme)} words={wordsOfRoom(null)} hanging={AS_PAINTED} scene={<ThemeScene theme={theme} />} />;
}

/** Room mode: the illustrated room that is being worn. */
function RoomHomeScreen() {
  const fontsLoaded = useSaintFonts();
  const { name, palette } = usePrayerRoom();
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: palette.bg }} />;
  const Scene = SCENES[name];
  return (
    <HomePage
      key={name}
      variant={name}
      look={lookOfRoom(palette)}
      words={wordsOfRoom(name)}
      hanging={hangingOf(name)}
      scene={<><Scene />{OWN_WEATHER.has(name) ? null : <View pointerEvents="none" style={styles.air}><DustMotes count={18} /></View>}</>}
    />
  );
}

const styles = StyleSheet.create({
  // (the dust is in the room, and not behind the ledge, where nobody would see it)
  air: { position: 'absolute', left: 0, right: 0, top: 0, height: '64%' },
});
