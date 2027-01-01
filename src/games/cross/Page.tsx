// The page round the crossword. On a tall phone it is the games' own page (GamePage). A short one (an iPhone SE) has no
// room to spare for a big title, so there the title stands beside the back button, and the board gets the rest.

import React from 'react';
import { StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { useTheme } from '@/components/saint/theme';
import { router } from '@/lib/nav';

import { GamePage, GF, useGameFonts } from '../ui';

/** Whether this is a short phone. */
export function useSmall(): boolean {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return height - insets.top - insets.bottom < 720;
}

export function Page({
  small,
  title,
  under,
  right,
  footer,
  scene,
  children,
}: {
  small: boolean;
  title: string;
  /** One small line under the title. */
  under?: React.ReactNode;
  right?: React.ReactNode;
  footer?: React.ReactNode;
  /** The picture across the top. A short phone has no room for it. */
  scene?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fonts = useGameFonts();
  if (!small) {
    return (
      <GamePage title={title} right={right} footer={footer} scene={scene} scroll={false}>
        {under ? <View style={styles.under}>{under}</View> : null}
        {children}
      </GamePage>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.head, { paddingTop: insets.top + 4 }]}>
        <PressScale accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={[styles.back, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <BackIcon size={16} color={theme.ink} />
        </PressScale>
        <View style={{ flex: 1 }}>
          {fonts ? (
            <>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.title, width < 350 && { fontSize: 18 }, { color: theme.ink }]}>{title}</Text>
              {under}
            </>
          ) : null}
        </View>
        {right}
      </View>
      <View style={{ flex: 1, paddingBottom: footer ? 0 : insets.bottom }}>{fonts ? children : null}</View>
      {footer && fonts ? <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 10 }}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingBottom: 4 },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: GF.semi, fontSize: 20, lineHeight: 25 },
  under: { paddingHorizontal: 20, marginTop: -2, zIndex: 1 },
});
