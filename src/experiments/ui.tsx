// Shared pieces for the overnight-loop experiments. Experiments use Playfair Display only (Medium, SemiBold, Bold;
// never italic), loaded here whatever font the rest of the app is in this season.

import { PlayfairDisplay_500Medium } from '@expo-google-fonts/playfair-display/500Medium';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { useFonts } from 'expo-font';
import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { Theme, useTheme } from '@/components/saint/theme';
import { router } from '@/lib/nav';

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
