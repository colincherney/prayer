// A piece of the tablecloth, for cards to lie on.

import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/components/saint/theme';

import { linen } from './Table';

/** Spread over most of the page, a white cloth would be too bright at night: this is the same one with the lamp turned down. */
const DIM = { cloth: '#4B2F4C', check: '#C2607E' };
/** How wide a stripe is, and how many there are each way: enough for the longest page there can be. */
const BAND = 14;
const DOWN = Array.from({ length: 20 }, (_, i) => i);
const ACROSS = Array.from({ length: 44 }, (_, i) => i);

export function Checked({ style, children }: { style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const { theme } = useTheme();
  const c = theme.isDark ? DIM : linen(false);
  const stripe = { backgroundColor: c.check, opacity: theme.isDark ? 0.3 : 0.34 };
  return (
    <View style={[styles.cloth, { backgroundColor: c.cloth }, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
        {DOWN.map(i => (
          <View key={i} style={[stripe, { width: BAND, marginRight: BAND }]} />
        ))}
      </View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {ACROSS.map(i => (
          <View key={i} style={[stripe, { height: BAND, marginBottom: BAND }]} />
        ))}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cloth: { overflow: 'hidden', borderRadius: 20 },
});
