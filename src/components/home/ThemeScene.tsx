import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mixColors, type Theme } from '@/components/saint/theme';

// The picture behind Home for the plain themes (Cream, Navy, Forest, Pink): the cross on its hill with the sun behind it,
// the little church, and a near hill for the companion to stand on. It is painted out of the theme's own colors, on the
// same artboard as the seasonal rooms, and it does not move: drawn once and left alone.

const W = 390;
const H = 844;
// (none where the words stand)
const STARS = [[302, 100, 1.2], [376, 62, 1], [168, 40, 1.4], [318, 160, 1], [300, 52, 1.3], [356, 120, 1.1], [66, 214, 1], [330, 210, 1.2], [200, 190, 0.9], [262, 160, 1], [372, 268, 1], [22, 300, 1.1]] as const;
/** Flat stones from the foot of the near hill up to the cross. */
const STONES = [[150, 560, 21, 6.4], [176, 532, 17, 5.2], [172, 508, 14, 4.2], [150, 488, 11, 3.4], [134, 472, 9, 2.8]] as const;
const TUFTS = [[238, 428], [352, 392], [214, 462], [376, 440], [186, 560]] as const;

export const ThemeScene = React.memo(function ThemeScene({ theme: T }: { theme: Theme }) {
  const sky = mixColors(T.bg, T.bgSoft, 0.5);
  const low = T.isDark ? mixColors(T.bgSoft, T.accentSoft, 0.24) : mixColors(mixColors(T.bgSoft, T.accentSoft, 0.8), T.accent, 0.1);
  const land = (deep: number, warm: number) => mixColors(mixColors(T.bgSoft, T.accentSoft, warm), T.ink, T.isDark ? deep * 0.2 : deep);
  const near = T.isDark ? mixColors(T.surface, T.bg, 0.15) : land(0.2, 0.52);
  const nearLit = T.isDark ? mixColors(T.surface, T.accentSoft, 0.2) : land(0.08, 0.46);
  const timber = mixColors(T.accent, T.isDark ? T.bg : T.ink, T.isDark ? 0.1 : 0.52);
  const sun = T.isDark ? mixColors(T.accent, T.ink, 0.72) : mixColors(T.surface, '#FFFFFF', 0.5);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="thSky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={T.bg} />
            <Stop offset="0.22" stopColor={sky} />
            <Stop offset="0.5" stopColor={low} />
          </LinearGradient>
          <RadialGradient id="thSun" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={sun} stopOpacity={T.isDark ? 0.5 : 0.95} />
            <Stop offset="0.45" stopColor={sun} stopOpacity={T.isDark ? 0.16 : 0.5} />
            <Stop offset="1" stopColor={sun} stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="thNear" x1="1" y1="0" x2="0.25" y2="0.5">
            <Stop offset="0" stopColor={nearLit} />
            <Stop offset="1" stopColor={near} />
          </LinearGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#thSky)" />
        {T.isDark ? STARS.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill={T.ink} opacity={0.75} />) : null}

        <Circle cx={118} cy={378} r={176} fill="url(#thSun)" />
        <Circle cx={118} cy={378} r={54} fill={sun} opacity={T.isDark ? 0.92 : 0.9} />

        {/* far away */}
        <Path d="M0 470 C60 440 120 462 190 444 C250 430 320 452 390 428 L390 620 L0 620 Z" fill={land(0.06, 0.34)} />
        <Path d="M0 506 C34 496 70 488 92 474 C108 462 130 460 146 472 C176 494 236 486 300 500 L390 506 L390 660 L0 660 Z" fill={land(0.12, 0.42)} />

        {/* the church, with somebody in */}
        <G>
          <Path d="M36 490 V470 L49 459 L62 470 V488 Z" fill={land(T.isDark ? 1.6 : 0.34, 0.4)} />
          <Path d="M32.5 471 L49 456 L65.5 471 Z" fill={timber} />
          <Path d="M49 457 V446 M45.4 450 H52.6" stroke={timber} strokeWidth={2} strokeLinecap="round" />
          <Path d="M46 488 V479.5 A3 3 0 0 1 52 479.5 V487.6 Z" fill={T.isDark ? T.accent : mixColors(T.surface, T.accentSoft, 0.3)} />
        </G>

        {/* the cross, against the sun */}
        <Ellipse cx={118} cy={467} rx={17} ry={3.4} fill={timber} opacity={0.28} />
        <Path d="M114.6 340 H121.4 V467 H114.6 Z M92 364 H144 V370.8 H92 Z" fill={timber} />
        <Path d="M121.4 340 V364 M121.4 370.8 V467 M92 364 H114.6 M121.4 364 H144" stroke={mixColors(timber, sun, 0.4)} strokeWidth={1.1} />

        {/* the near hill, which comes in from the right */}
        <Path d="M390 404 C352 388 316 384 282 389 C236 396 214 430 178 474 C138 522 70 546 0 556 L0 844 L390 844 Z" fill="url(#thNear)" />
        <Path d="M390 404 C352 388 316 384 282 389 C236 396 214 430 178 474 C138 522 70 546 0 556" stroke={mixColors(nearLit, sun, T.isDark ? 0.22 : 0.6)} strokeWidth={2} fill="none" />
        {STONES.map(([x, y, rx, ry]) => (
          <G key={y}>
            <Ellipse cx={x} cy={y + 1.6} rx={rx} ry={ry} fill={T.isDark ? T.cardDark : T.ink} opacity={0.2} />
            <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={mixColors(nearLit, T.isDark ? T.ink : T.surface, T.isDark ? 0.18 : 0.5)} />
          </G>
        ))}
        {TUFTS.map(([x, y]) => (
          <Path key={x} d={`M${x - 2} ${y} q-1 -6 -6 -9 M${x - 1} ${y} q-1 -7 -3 -11 M${x} ${y} q0 -8 1 -13 M${x + 1} ${y} q1 -7 4 -10 M${x + 2} ${y} q2 -5 7 -8`} stroke={mixColors(near, T.ink, T.isDark ? 0.25 : 0.3)} strokeWidth={1.1} strokeLinecap="round" fill="none" />
        ))}
      </Svg>
    </View>
  );
});
