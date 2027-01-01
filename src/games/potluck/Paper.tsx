// The cards are recipe cards: a sheet of stiff paper with one ruled line across the top. On the big one, which has the
// line on it, the rule is also the time left. It draws in from the right, quietly: nobody is hurried by it.

import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useTheme } from '@/components/saint/theme';

import { useRoomSize } from '../party/ui/RoomFrame';
import { useTimeLeft } from '../party/ui/useTimeLeft';
import { useRose } from './colors';

export function Paper({
  big,
  close,
  seconds,
  up = 0,
  waits,
  style,
  children,
}: {
  big?: boolean;
  /** A small one of many: no more margin than the ruled line needs. */
  close?: boolean;
  /** How long there is, and how much of it was over when the room last came (useTimeLeft.ts). */
  seconds?: number;
  up?: number;
  /** The room waits while this phone is put away, because this is the phone that runs it. */
  waits?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const { main, ink } = useRose();
  // (the margins are the first thing to go on the smallest phones, so that a whole hand fits under the line)
  const { small: tight } = useRoomSize();
  return (
    <View style={[styles.paper, big ? styles.big : styles.small, tight && (big ? styles.bigTight : styles.smallTight), close && styles.close, { backgroundColor: theme.surface, borderColor: theme.line, shadowOpacity: theme.isDark ? 0.4 : 0.13 }, style]}>
      {seconds ? (
        <TimeLeft seconds={seconds} up={up} waits={waits} color={ink} track={theme.line} top={tight ? 14 : 19} />
      ) : (
        <View style={[styles.rule, { top: big ? (tight ? 15 : 20) : tight || close ? 8 : 11, backgroundColor: main, opacity: 0.55 }]} />
      )}
      {children}
    </View>
  );
}

function TimeLeft({ seconds, up, waits, color, track, top }: { seconds: number; up: number; waits?: boolean; color: string; track: string; top: number }) {
  const left = useTimeLeft({ seconds, up, waits });
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: left.get() }] }));
  return (
    <View accessible accessibilityLabel={`There are ${seconds} seconds for this`} style={[styles.time, { top, backgroundColor: track }]}>
      <Animated.View style={[styles.left, { backgroundColor: color }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { borderWidth: StyleSheet.hairlineWidth, shadowColor: '#2A1420', shadowOffset: { width: 0, height: 3 }, shadowRadius: 8, elevation: 2 },
  big: { borderRadius: 18, paddingHorizontal: 20, paddingTop: 34, paddingBottom: 18 },
  bigTight: { paddingTop: 25, paddingBottom: 12 },
  small: { borderRadius: 12, paddingHorizontal: 11, paddingTop: 20, paddingBottom: 11 },
  smallTight: { paddingTop: 16, paddingBottom: 8 },
  close: { paddingTop: 13, paddingBottom: 6 },
  rule: { position: 'absolute', left: 0, right: 0, height: 1.5 },
  time: { position: 'absolute', left: 0, right: 0, height: 3 },
  left: { height: 3, transformOrigin: '0% 50%' },
});
