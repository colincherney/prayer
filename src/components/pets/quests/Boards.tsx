// The Quests page: everything made of boards. The big one with the words of a quest on it, the painted one that is the
// thing to do, and the plain one beside it. After the signs in Crossroads (src/games/crossroads/Signs.tsx): no two sides
// are quite straight, and each has a lower edge of its own that it sinks onto when it is pressed.

import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { GF } from '@/games/ui';

import type { Light } from './light';

/** What a board looks like: cut straight, or with a point that shows the way. */
export type Cut = 'plain' | 'left' | 'right';
/** The pointed end of a small board. */
const TIP = 15;

/** The outline of a board `w` by `h`. */
export function outline(w: number, h: number, cut: Cut): string {
  const b = h - 2;
  if (cut === 'left') return `M2.5 ${h * 0.5}L${TIP} 2.5Q${w * 0.5} 1 ${w - 3} 3L${w - 2.5} ${b - 1}Q${w * 0.55} ${b + 1} ${TIP + 1} ${b - 0.5}Z`;
  if (cut === 'right') return `M${w - 2.5} ${h * 0.48}L${w - TIP} 2.5Q${w * 0.48} 4 3 2.5L2.5 ${b}Q${w * 0.45} ${b - 1.5} ${w - TIP - 1} ${b}Z`;
  return `M3 3.5Q${w * 0.42} 1.2 ${w - 3.5} 3L${w - 2.5} ${b - 0.5}Q${w * 0.6} ${b + 1.2} 2.5 ${b - 1}Z`;
}

export const grain = (w: number, h: number): string =>
  `M14 ${h * 0.2}Q${w * 0.4} ${h * 0.14} ${w - 20} ${h * 0.21}M10 ${h * 0.55}q${w * 0.04} 2 ${w * 0.08} 0.5M${w - 12 - w * 0.08} ${h * 0.46}q${w * 0.04} -2 ${w * 0.08} 0.5M18 ${h * 0.86}Q${w * 0.6} ${h * 0.8} ${w - 26} ${h * 0.87}`;

/** A board drawn behind what lies on it, as large as that turns out to be. */
export function Wooden({ light, cut = 'plain', painted, nails, guess, style, children }: { light: Light; cut?: Cut; painted?: boolean; nails?: readonly number[]; guess: { w: number; h: number }; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const [size, setSize] = useState(guess);
  const { w, h } = size;
  const d = outline(w, h, cut);
  const face = painted ? light.painted : light.wood;
  const edge = painted ? light.paintedEdge : light.woodEdge;
  return (
    <View
      style={style}
      onLayout={(e: LayoutChangeEvent) => {
        const [wide, tall] = [Math.round(e.nativeEvent.layout.width), Math.round(e.nativeEvent.layout.height)];
        if (wide > 0 && tall > 0 && (wide !== w || tall !== h)) setSize({ w: wide, h: tall });
      }}>
      <Svg pointerEvents="none" width={w} height={h + 5} viewBox={`0 0 ${w} ${h + 5}`} style={styles.back}>
        <Path d={d} fill={edge} stroke={edge} strokeWidth={4.5} strokeLinejoin="round" transform="translate(0 3)" />
        <Path d={d} fill={face} stroke={face} strokeWidth={4.5} strokeLinejoin="round" />
        {painted ? null : <Path d={grain(w, h)} stroke={light.woodGrain} strokeWidth={1.3} strokeLinecap="round" fill="none" opacity={0.75} />}
        {nails?.map(x => <Circle key={x} cx={x < 0 ? w + x : x} cy={7} r={1.9} fill={painted ? light.paintedEdge : light.nail} />)}
      </Svg>
      {children}
    </View>
  );
}

export type Act = {
  label: string;
  onPress: () => void;
  /** It is being saved: a small wheel takes the place of the words. */
  busy?: boolean;
  disabled?: boolean;
  /** What a screen reader says instead of the label. */
  said?: string;
  /** A quieter word after the label ("2 left"). */
  note?: string;
};

/**
 * A board to tap. `painted` is the thing to do; there is one of them in sight. One that cannot be tapped (any more) is
 * plain wood, and as bright as any other: it has not become less true. While it is being saved it stays as it was.
 */
export function TapBoard({ light, act, cut = 'plain', painted, small, nails, style }: { light: Light; act: Act; cut?: Cut; painted?: boolean; small?: boolean; nails?: readonly number[]; style?: StyleProp<ViewStyle> }) {
  const over = !!act.disabled && !act.busy;
  const red = !!painted && !over;
  const color = red ? light.paintedWords : light.words;
  const idle = over || !!act.busy;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={act.said ?? (act.note ? `${act.label}, ${act.note}` : act.label)}
      accessibilityState={{ disabled: idle, busy: !!act.busy }}
      haptic={idle ? null : painted ? 'press' : 'select'}
      scaleTo={idle ? 1 : 0.97}
      onPress={idle ? undefined : act.onPress}
      style={style}>
      <Wooden light={light} cut={cut} painted={red} nails={nails} guess={{ w: small ? 118 : 150, h: 46 }} style={[styles.tap, act.note ? styles.two : null, cut === 'left' && { paddingLeft: TIP + 8 }, cut === 'right' && { paddingRight: TIP + 8 }]}>
        {act.busy ? (
          <ActivityIndicator size="small" color={color} />
        ) : (
          <>
            <Text maxFontSizeMultiplier={1.4} style={[small ? styles.quiet : styles.label, act.note ? styles.tight : null, { color }]}>{act.label}</Text>
            {act.note ? <Text maxFontSizeMultiplier={1.4} style={[styles.note, { color }]}>{act.note}</Text> : null}
          </>
        )}
      </Wooden>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  back: { position: 'absolute', left: 0, top: 0 },
  tap: { minHeight: 46, paddingHorizontal: 13, paddingTop: 10, paddingBottom: 12, alignItems: 'center', justifyContent: 'center' },
  two: { paddingTop: 5, paddingBottom: 7 },
  tight: { lineHeight: 18 },
  label: { fontFamily: GF.bold, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  quiet: { fontFamily: GF.semi, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  note: { fontFamily: GF.medium, fontSize: 13, lineHeight: 16, textAlign: 'center' },
});
