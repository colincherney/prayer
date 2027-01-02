// What the cards are made of: cream paper with a little grain in it and a printed frame, and the rubber stamp that says
// whether a thing happened. The paper is cream on the dark theme too, as a card would be on a table at night.

import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import type { Theme } from '@/components/saint/theme';

import { stream } from '../day';
import { GF } from '../ui';
import { NO, YES } from './words';

export type Ink = {
  paper: string;
  grain: string;
  edge: string;
  /** What is printed on every card: the frame and the two question marks. */
  print: string;
  words: string;
  soft: string;
  /** The stamp pads: blue for "It happened", brown for "Tall tale". Neither is a right or a wrong color. */
  yes: string;
  no: string;
  right: string;
  wrong: string;
};
const LIGHT: Ink = { paper: '#FFFCF5', grain: '#D8C7A8', edge: 'rgba(92,70,42,0.20)', print: '#C4604D', words: '#2B2420', soft: '#6A5A4B', yes: '#2F6690', no: '#8F5310', right: '#2F7355', wrong: '#A8473C' };
const DARK: Ink = { ...LIGHT, paper: '#F2E7D2', grain: '#C2AC86', edge: 'rgba(0,0,0,0.28)', soft: '#625243', right: '#2B6B4F', wrong: '#A04238' };
export const inkFor = (theme: Theme): Ink => (theme.isDark ? DARK : LIGHT);
/** The two stamp colors as they look on the page itself, off the paper. */
export const padColor = (yes: boolean, theme: Theme): string => (theme.isDark ? (yes ? '#8FC1E3' : '#E8B45C') : yes ? LIGHT.yes : LIGHT.no);

/** The fine grain of handmade paper, on a board 100 by 120. Two sheets, so that neighbors differ. */
const GRAIN = [11, 47].map(seed => {
  const next = stream(seed);
  const n = (range: number, from = 0) => (from + next() * range).toFixed(2);
  return Array.from({ length: 120 }, () => `M${n(100)} ${n(120)}l${n(1.1, -0.55)} ${n(0.5, -0.25)}`).join('');
});
/** Where a stamp did not quite take, on a board 100 by 40. */
const WORN = (() => {
  const next = stream(23);
  return Array.from({ length: 26 }, () => `M${(next() * 100).toFixed(1)} ${(next() * 40).toFixed(1)}h${(next() * 1.6).toFixed(1)}`).join('');
})();

/** Drawn once for each sheet, however often the words on it change. */
const Grain = memo(function Grain({ of, color }: { of: number; color: string }) {
  return (
    <Svg pointerEvents="none" style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 100 120" preserveAspectRatio="xMidYMid slice">
      <Path d={GRAIN[of]} fill="none" stroke={color} strokeOpacity={0.3} strokeWidth={0.3} strokeLinecap="round" />
    </Svg>
  );
});

/** One side of a card. `plain` leaves out the question marks (the back, and the cards underneath). `bare` leaves out the grain. */
export function Paper({ ink, i, plain, small, bare, children }: { ink: Ink; i: number; plain?: boolean; small?: boolean; bare?: boolean; children?: React.ReactNode }) {
  const size = small ? 18 : 22;
  const mark = { color: ink.print, fontSize: size, lineHeight: size * 1.36 };
  const [aside, down] = small ? [18, 12] : [22, 15];
  return (
    <View style={[StyleSheet.absoluteFill, styles.paper, { backgroundColor: ink.paper, borderColor: ink.edge }]}>
      {bare ? null : <Grain of={i % 2} color={ink.grain} />}
      <View pointerEvents="none" style={[styles.frame, { borderColor: ink.print }]} />
      {plain ? null : (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Text allowFontScaling={false} style={[styles.mark, mark, { left: aside, top: down }]}>?</Text>
          <Text allowFontScaling={false} style={[styles.mark, mark, { right: aside, bottom: down, transform: [{ rotate: '180deg' }] }]}>?</Text>
        </View>
      )}
      {children}
    </View>
  );
}

export function Stamp({ yes, size, ink }: { yes: boolean; size: number; ink: Ink }) {
  const color = yes ? ink.yes : ink.no;
  return (
    <View style={{ borderWidth: 2.5, borderColor: color, borderRadius: 9, padding: 2.5 }}>
      <View style={{ borderWidth: 1, borderColor: color, borderRadius: 5, paddingHorizontal: size * 0.5, paddingVertical: size * 0.1 }}>
        <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: GF.bold, fontSize: size, lineHeight: size * 1.36, color }}>{yes ? YES : NO}</Text>
      </View>
      <Svg pointerEvents="none" style={styles.worn} width="100%" height="100%" viewBox="0 0 100 40" preserveAspectRatio="none">
        <Path d={WORN} fill="none" stroke={ink.paper} strokeWidth={1.1} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  frame: { position: 'absolute', left: 10, right: 10, top: 10, bottom: 10, borderRadius: 12, borderWidth: 1, opacity: 0.34 },
  mark: { position: 'absolute', fontFamily: GF.bold, opacity: 0.75 },
  worn: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
});
