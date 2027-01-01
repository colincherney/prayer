// The picture across the top of a game's page: where the game happens. A tent camp at first light for Manna, a desk by
// a window for Crosswords, a village square for Emoji Stories. Each one is a file beside this one.
//
// A scene is drawn on a board 390 wide and `height` tall, fills the width of any phone (the sides are cropped, never the
// foot), and melts into the page at its foot, so that the game below sits on plain paper where words are easy to read.
// It wears the theme: morning on a light page, evening on a dark one. So the page's own ink is always readable on it.

import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { mixColors, useTheme } from '@/components/saint/theme';

export type SceneProps = {
  /** How tall the picture is, in dp. Each scene looks right from 220 to 380. */
  height?: number;
  /** won: the same place, a moment later: the sun is up, everyone has come out to look. */
  mood?: 'play' | 'won';
};

/**
 * Sky, picture, and the fade into the page. `day` and `night` are the sky's colours from top to foot.
 * Ids inside a scene must start with the scene's own name: two scenes can be on screen at once.
 */
export function SceneFrame({
  name,
  height = 300,
  day,
  night,
  fade = 0.34,
  children,
}: {
  name: string;
  height?: number;
  day: [string, string];
  night: [string, string];
  /** How much of the height, from the foot, melts into the page. */
  fade?: number;
  children: (look: { dark: boolean; tone: (day: string, night: string) => string; bg: string }) => React.ReactNode;
}) {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const dark = theme.isDark;
  // (a room's page colour may be written as rgba: the sky still has to end on something a gradient can take)
  const bg = /^#[0-9a-f]{6}$/i.test(theme.bg) ? theme.bg : dark ? '#171233' : '#F5EFE6';
  // The sky leans a little toward the page it sits on, so a scene belongs to whatever wallpaper the app is wearing.
  const sky = (dark ? night : day).map(c => mixColors(c, bg, 0.22));
  const scale = Math.max(1, width / 390);
  return (
    <>
      {/* more of the same sky, for when the page is pulled down */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: -700, height: 700, backgroundColor: sky[0] }} />
      <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[StyleSheet.absoluteFill, { bottom: undefined, height: height * scale, overflow: 'hidden' }]}>
        <Svg width={width} height={height * scale} viewBox={`0 0 390 ${height}`} preserveAspectRatio="xMidYMax slice">
          <Defs>
            <LinearGradient id={`${name}-sky`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={sky[0]} />
              <Stop offset="1" stopColor={sky[1]} />
            </LinearGradient>
            <LinearGradient id={`${name}-fade`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={bg} stopOpacity={0} />
              <Stop offset="0.8" stopColor={bg} stopOpacity={0.92} />
              <Stop offset="1" stopColor={bg} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={390} height={height} fill={`url(#${name}-sky)`} />
          {children({ dark, tone: (d, n) => (dark ? n : d), bg })}
          <Rect x={0} y={height * (1 - fade)} width={390} height={height * fade + 1} fill={`url(#${name}-fade)`} />
        </Svg>
      </View>
    </>
  );
}
