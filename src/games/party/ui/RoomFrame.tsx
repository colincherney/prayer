// The two kinds of page there are in a room. ScenePage has the clearing across its top: starting, waiting, and the end.
// RoomPage is for a game that is going on: what is being played and how far along it is, and the same height at the
// top and the foot on every page, so that nothing moves when one turns into the next.

import React from 'react';
import { StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { useTheme } from '@/components/saint/theme';

import { GF, useGameFonts } from '../../ui';
import { More } from './More';

/** Nothing gets wider than this on a tablet. */
const WIDEST = 520;
/**
 * How wide the page is, and the things on it can be; how much of its height is clear of the clock and the home bar; whether
 * this is one of the small phones (an iPhone SE is); and how large its owner has set the letters.
 */
export function useRoomSize(): { page: number; width: number; clear: number; small: boolean; big: number } {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const page = Math.min(width, WIDEST);
  return { page, width: page - 32, clear: height - insets.top - insets.bottom, small: height < 700, big: fontScale || 1 };
}

function Back({ label, onPress }: { label: string; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={[styles.back, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <BackIcon size={16} color={theme.ink} />
    </PressScale>
  );
}

export function ScenePage({
  scene,
  onBack,
  backLabel = 'Back',
  footer,
  children,
}: {
  /** Fills the top of the page, from edge to edge. `sky` is how much of it is behind the phone's clock. */
  scene: (size: { width: number; sky: number }) => React.ReactNode;
  /** Left out where there is another way to leave. */
  onBack?: () => void;
  backLabel?: string;
  /** Stays at the foot of the screen. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { page } = useRoomSize();
  const fonts = useGameFonts();
  if (!fonts) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <More bounces={false} air={footer ? undefined : 24} foot={footer ? 0 : insets.bottom} inside={{ flexGrow: 1, paddingBottom: footer ? 12 : insets.bottom + 24 }}>
        <View style={{ alignItems: 'center' }}>{scene({ width: page, sky: insets.top })}</View>
        <View style={[styles.column, { flexGrow: 1 }]}>{children}</View>
      </More>
      {onBack ? (
        <View style={[styles.corner, { top: insets.top + 6 }]}>
          <Back label={backLabel} onPress={onBack} />
        </View>
      ) : null}
      {footer ? <View style={[styles.column, { paddingTop: 8, paddingBottom: insets.bottom + 12 }]}>{footer}</View> : null}
    </View>
  );
}

export function RoomPage({
  title,
  right,
  onBack,
  footer,
  low,
  children,
}: {
  title: string;
  /** A few words at the right-hand end ("3 of 8"). */
  right: string;
  onBack: () => void;
  footer?: React.ReactNode;
  /** Less air round the foot, where every point counts. */
  low?: boolean;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const { width } = useRoomSize();
  const insets = useSafeAreaInsets();
  const fonts = useGameFonts();
  if (!fonts) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  // the name of a story can be longer than the room between the two sides: it is set smaller, and on two lines at 320 wide
  const long = title.length * 8.5 > width - 2 * SIDE;
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View style={[styles.column, styles.top, { paddingTop: insets.top + 6 }]}>
        <View style={styles.side}>
          <Back label="Leave" onPress={onBack} />
        </View>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={2} style={[styles.title, long && styles.long, { color: theme.ink }]}>{title}</Text>
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.side, styles.right, { color: theme.inkSoft }]}>{right}</Text>
      </View>
      <View style={[styles.column, { flex: 1, paddingBottom: footer ? 0 : insets.bottom + 12 }]}>{children}</View>
      {footer ? <View style={[styles.column, { paddingTop: low ? 6 : 8, paddingBottom: insets.bottom + (low ? 10 : 12) }]}>{footer}</View> : null}
    </View>
  );
}

/** How wide the two ends of the bar at the top are. */
const SIDE = 62;

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: WIDEST, alignSelf: 'center', paddingHorizontal: 16 },
  top: { flexDirection: 'row', alignItems: 'center' },
  corner: { position: 'absolute', left: 16 },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  side: { width: SIDE },
  title: { flex: 1, textAlign: 'center', fontFamily: GF.semi, fontSize: 18, lineHeight: 24 },
  long: { fontSize: 15, lineHeight: 19 },
  right: { textAlign: 'right', fontFamily: GF.medium, fontSize: 15, lineHeight: 20 },
});
