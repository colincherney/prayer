// Shared pieces for the overnight-loop experiments. Experiments use Playfair Display only (Medium, SemiBold, Bold;
// never italic), loaded here whatever font the rest of the app is in this season.

import { PlayfairDisplay_500Medium } from '@expo-google-fonts/playfair-display/500Medium';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { useFonts } from 'expo-font';
import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { Theme, useTheme } from '@/components/saint/theme';
import { router } from '@/lib/nav';
import { useScreenMusic } from '@/lib/sounds';

export const LF = {
  medium: 'PlayfairDisplay_500Medium',
  semi: 'PlayfairDisplay_600SemiBold',
  bold: 'PlayfairDisplay_700Bold',
} as const;

export function useLabFonts(): boolean {
  const [loaded, error] = useFonts({ PlayfairDisplay_500Medium, PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold });
  return loaded || error != null;
}

/** Candlelight colors that sit on any of the app's themes. */
export function warmth(theme: Theme) {
  return {
    flame: '#F4B860',
    flameCore: '#FFF1C9',
    glow: theme.isDark ? 'rgba(244,184,96,0.22)' : 'rgba(200,100,60,0.14)',
    wax: theme.isDark ? '#EFE3CC' : '#FBF4E6',
    waxShade: theme.isDark ? '#CDBE9F' : '#E8D9BC',
    night: '#1A1424',
    nightSoft: '#2A2033',
  };
}

export function BackButton({ onPress, color, bg }: { onPress?: () => void; color?: string; bg?: string }) {
  const { theme } = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel="Back"
      onPress={onPress ?? (() => router.back())}
      style={[styles.back, { backgroundColor: bg ?? theme.surface, borderColor: theme.line }]}>
      <BackIcon size={16} color={color ?? theme.ink} />
    </PressScale>
  );
}

/** A pair of notes, struck through when the music is off. */
export function MusicNote({ color, on, size = 18 }: { color: string; on: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9.5 17.5 V6 L19 4 V15.5" stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={7} cy={17.5} r={2.6} fill={color} />
      <Circle cx={16.5} cy={15.5} r={2.6} fill={color} />
      {on ? null : <Path d="M4 3.5 L20.5 20.5" stroke={color} strokeWidth={2.2} strokeLinecap="round" />}
    </Svg>
  );
}

/**
 * A screen's own music switch, the size and shape of the back button: it turns the quiet background music off on
 * this screen only, or back on (src/lib/sounds.ts, useScreenMusic). The choice is remembered for that screen.
 */
export function MusicButton({ screen, color, bg }: { screen: string; color?: string; bg?: string }) {
  const { theme } = useTheme();
  const music = useScreenMusic(screen);
  return (
    <PressScale
      haptic="select"
      accessibilityRole="switch"
      accessibilityState={{ checked: music.playing }}
      accessibilityLabel="Background music on this screen"
      onPress={music.toggle}
      style={[styles.back, { backgroundColor: bg ?? theme.surface, borderColor: theme.line }]}>
      <MusicNote color={music.playing ? (color ?? theme.ink) : theme.muted} on={music.playing} />
    </PressScale>
  );
}

/** A plain scrolling page with a back button and a title, for experiments that don't draw their own world. */
export function LabPage({
  title,
  subtitle,
  children,
  right,
  scroll = true,
  bg,
  ink,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  right?: React.ReactNode;
  scroll?: boolean;
  bg?: string;
  ink?: string;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const fonts = useLabFonts();
  const head = (
    <View style={{ paddingHorizontal: 22, paddingTop: insets.top + 8 }}>
      <View style={styles.topRow}>
        <BackButton />
        {right ?? <View />}
      </View>
      {fonts ? (
        <>
          <Text accessibilityRole="header" style={[styles.title, { color: ink ?? theme.ink }]}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: ink ?? theme.inkSoft }]}>{subtitle}</Text> : null}
        </>
      ) : null}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: bg ?? theme.bg }}>
      <StatusBar barStyle={theme.isDark || bg ? 'light-content' : 'dark-content'} />
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
          {head}
          {fonts ? children : null}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingBottom: insets.bottom }}>
          {head}
          {fonts ? children : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontFamily: LF.semi, fontSize: 34, lineHeight: 42, marginTop: 14, letterSpacing: -0.3 },
  subtitle: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, marginTop: 4, opacity: 0.85 },
});
