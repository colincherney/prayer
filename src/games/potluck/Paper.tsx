// The cards are recipe cards: a sheet of stiff paper with one ruled line across the top. On the big one, which has the
// line on it, the rule is also the time left. It draws in from the right, quietly: nobody is hurried by it.

import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useOnShow } from '@/components/pets/anim';
import { useTheme } from '@/components/saint/theme';

import { useRoomSize } from '../party/ui/RoomFrame';
import { useRose } from './colors';

export function Paper({
  big,
  seconds,
  waits,
  style,
  children,
}: {
  big?: boolean;
  /** How long there is, from the moment the card is first drawn. */
  seconds?: number;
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
    <View style={[styles.paper, big ? styles.big : styles.small, tight && (big ? styles.bigTight : styles.smallTight), { backgroundColor: theme.surface, borderColor: theme.line, shadowOpacity: theme.isDark ? 0.4 : 0.13 }, style]}>
      {seconds ? (
        <TimeLeft seconds={seconds} waits={waits} color={ink} track={theme.line} top={tight ? 14 : 19} />
      ) : (
        <View style={[styles.rule, { top: big ? (tight ? 15 : 20) : tight ? 9 : 11, backgroundColor: main, opacity: 0.55 }]} />
      )}
      {children}
    </View>
  );
}

/**
 * It says something, so it also moves with reduced motion on. It takes a small step a few times a second instead of
 * gliding: each is about a point wide, so nobody can see the difference, and the phone is not kept drawing for a whole
 * minute by one thin line. Nothing ticks while nobody is looking.
 */
const STEPS = 350;
const SHORTEST = 120;

function TimeLeft({ seconds, waits, color, track, top }: { seconds: number; waits?: boolean; color: string; track: string; top: number }) {
  const left = useSharedValue(1);
  const showing = useOnShow();
  const began = useRef(0);
  const hid = useRef(0);
  useEffect(() => {
    if (!showing) return;
    if (!began.current) began.current = Date.now();
    else if (waits) began.current += Date.now() - hid.current;
    const all = seconds * 1000;
    const step = () => {
      const spent = (Date.now() - began.current) / all;
      left.set(Math.max(0, 1 - spent));
      if (spent >= 1) clearInterval(clock);
    };
    const clock = setInterval(step, Math.max(SHORTEST, all / STEPS));
    return () => {
      clearInterval(clock);
      hid.current = Date.now();
    };
  }, [showing, seconds, waits, left]);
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
  rule: { position: 'absolute', left: 0, right: 0, height: 1.5 },
  time: { position: 'absolute', left: 0, right: 0, height: 3 },
  left: { height: 3, transformOrigin: '0% 50%' },
});
