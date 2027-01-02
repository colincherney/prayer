import React from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const BOOK_SPINES: Array<[string, number]> = [
  ['#a83a26', 60],
  ['#c69a59', 54],
  ['#3a4f6a', 62],
  ['#7a4530', 50],
  ['#d4b87a', 58],
  ['#1f2a3a', 56],
  ['#c25a36', 60],
];

export const LamplitScene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <Svg
      width="100%"
      height="100%"
      viewBox="0 0 402 874"
      preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="wall-l" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1f2a3a" />
          <Stop offset="0.6" stopColor="#27384e" />
          <Stop offset="1" stopColor="#1a2433" />
        </LinearGradient>
        <RadialGradient id="lamp-l" cx="0.5" cy="0.42" rx="0.55" ry="0.55" fx="0.5" fy="0.42">
          <Stop offset="0" stopColor="#fff0c8" stopOpacity={0.65} />
          <Stop offset="0.25" stopColor="#f3c97a" stopOpacity={0.38} />
          <Stop offset="0.6" stopColor="#c08148" stopOpacity={0.12} />
          <Stop offset="1" stopColor="#c08148" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient
          id="window-l"
          cx="0.18"
          cy="0.35"
          rx="0.22"
          ry="0.22"
          fx="0.18"
          fy="0.35">
          <Stop offset="0" stopColor="#f5cba2" stopOpacity={0.95} />
          <Stop offset="0.6" stopColor="#d99566" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#d99566" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient
          id="floor-pool"
          cx="0.5"
          cy="0.5"
          rx="0.5"
          ry="0.5"
          fx="0.5"
          fy="0.5">
          <Stop offset="0" stopColor="#f5cba2" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#f5cba2" stopOpacity={0} />
        </RadialGradient>
        {/* the chair's velvet, lit by the lamp on its right */}
        <LinearGradient id="velvet-l" x1="0" y1="0.2" x2="1" y2="0">
          <Stop offset="0" stopColor="#6a2b24" />
          <Stop offset="1" stopColor="#a4513a" />
        </LinearGradient>
        <LinearGradient id="wing-l" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#4a1c1a" />
          <Stop offset="1" stopColor="#7d3629" />
        </LinearGradient>
        <LinearGradient id="wool-l" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8ba4bd" />
          <Stop offset="0.36" stopColor="#6c87a5" />
          <Stop offset="0.5" stopColor="#4f6884" />
          <Stop offset="1" stopColor="#465c77" />
        </LinearGradient>
        <RadialGradient id="shade-l" cx="0.5" cy="0.5" rx="0.5" ry="0.5" fx="0.5" fy="0.5">
          <Stop offset="0" stopColor="#ffe9b4" stopOpacity={0.6} />
          <Stop offset="0.4" stopColor="#f3c97a" stopOpacity={0.24} />
          <Stop offset="1" stopColor="#f3c97a" stopOpacity={0} />
        </RadialGradient>
      </Defs>

      {/* base wall */}
      <Rect width="402" height="874" fill="url(#wall-l)" />

      {/* distant small window with dawn light */}
      <Rect x="40" y="276" width="64" height="98" rx="4" fill="#f3b88a" opacity={0.92} />
      <Line x1="72" y1="276" x2="72" y2="374" stroke="#1f2a3a" strokeWidth={2} />
      <Line x1="40" y1="325" x2="104" y2="325" stroke="#1f2a3a" strokeWidth={2} />
      <Rect
        x="36"
        y="272"
        width="72"
        height="106"
        fill="none"
        stroke="#0e1421"
        strokeWidth={4}
      />

      {/* dawn light wash spilling from the window */}
      <Rect width="402" height="874" fill="url(#window-l)" />

      {/* bookcase behind the chair, with a cupboard under its shelves */}
      <G translateX={280} translateY={210}>
        <Rect x="0" y="0" width="122" height="490" fill="#0e1421" />
        <Path d="M 8 334 H 56 V 480 H 8 Z M 64 334 H 112 V 480 H 64 Z" fill="#182031" />
        {[0, 1, 2, 3].map(i => (
          <G key={i} translateX={0} translateY={i * 80}>
            <Rect x="6" y="14" width="108" height="60" fill="#1a2433" />
            {BOOK_SPINES.map((_, j) => {
              // (no two shelves alike)
              const [color, h] = BOOK_SPINES[(j + i * 3) % BOOK_SPINES.length];
              return <Rect key={j} x={8 + j * 14.6} y={14 + (60 - h)} width="13" height={h} fill={color} />;
            })}
            <Rect x="6" y="74" width="108" height="6" fill="#3a2a18" />
          </G>
        ))}
      </G>

      {/* warm lamp halo over the upper-center, painted on top of the room */}
      <Rect width="402" height="874" fill="url(#lamp-l)" />

      {/* floor */}
      <Rect x="0" y="700" width="402" height="174" fill="#2a1f15" />
      <Ellipse cx="201" cy="720" rx="240" ry="48" fill="url(#floor-pool)" />

      {/* the reading lamp on its little table */}
      <G translateX={342} translateY={548}>
        <Rect x="-30" y="72" width="60" height="80" fill="#3a2a18" />
        <Rect x="-36" y="66" width="72" height="9" rx="2" fill="#6b4a28" />
        <Path d="M -3 20 H 3 L 4 48 Q 14 54 13 66 H -13 Q -14 54 -4 48 Z" fill="#9a6a34" />
        <Circle cx="0" cy="8" r={74} fill="url(#shade-l)" />
        <Path d="M -31 20 L -17 -24 H 17 L 31 20 Q 0 27 -31 20 Z" fill="#f0cf86" />
        <Path d="M -31 20 Q 0 27 31 20 Q 0 14 -31 20 Z" fill="#fff6dc" />
        <Path d="M -12 -24 L -21 20 M 0 -24 V 22 M 12 -24 L 21 20" stroke="#c9a25a" strokeWidth={1} opacity={0.5} />
      </G>

      {/* the armchair, seen from the front: your pal stands on its back, at (0, 0) */}
      <G translateX={210} translateY={492}>
        <Path d="M -88 210 V 74 C -96 34 -92 2 -60 -8 C -38 -13 38 -13 60 -8 C 92 2 96 34 88 74 V 210 Z" fill="url(#wing-l)" />
        <Path d="M -64 130 V 42 C -66 20 -54 10 -36 8 C -14 5 14 5 36 8 C 54 10 66 20 64 42 V 130 Z" fill="url(#velvet-l)" />
        {/* its folds and buttons */}
        <Path d="M -56 24 L -30 50 L 0 76 L 30 50 L 56 24 M -60 78 L -30 50 L 0 24 L 30 50 L 60 78 M -60 78 L -30 104 L 0 76 L 30 104 L 60 78" stroke="#4a1c1a" strokeWidth={1.4} fill="none" opacity={0.42} />
        {[[-30, 50], [30, 50], [0, 76], [-30, 104], [30, 104]].map(([x, y]) => (
          <Circle key={`${x} ${y}`} cx={x} cy={y} r={2.6} fill="#4a1c1a" />
        ))}
        {/* the cushion, the front, and the two arms */}
        <Rect x="-90" y="128" width="180" height="82" fill="#57221d" />
        <Rect x="-82" y="106" width="164" height="34" rx="13" fill="url(#velvet-l)" />
        <Path d="M -74 113 Q 0 104 74 113" stroke="#d08a63" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.7} />
        {[-106, 106].map(x => (
          <G key={x} translateX={x}>
            <Path d="M -22 210 V 84 C -22 54 22 54 22 84 V 210 Z" fill={x < 0 ? '#6d2e25' : '#8f4432'} />
            <Path d="M -16 210 V 86 C -16 62 16 62 16 86 V 210" stroke={x < 0 ? '#a05440' : '#d08a63'} strokeWidth={1.6} fill="none" opacity={0.75} />
          </G>
        ))}
        {/* a blanket over its back */}
        <Path d="M -46 -9 Q 0 -18 46 -9 C 51 4 49 20 52 35 Q 38 40 26 36 Q 13 33 0 37 Q -13 41 -26 37 Q -38 34 -52 37 C -49 20 -51 4 -46 -9 Z" fill="url(#wool-l)" />
        <Path d="M -49 23 Q -37 20 -26 23 Q -13 27 0 23 Q 13 19 26 22 Q 38 26 50 21" stroke="#e9d9b4" strokeWidth={2} fill="none" opacity={0.7} />
        <Path d="M -26 8 Q -28 24 -26 36 M 26 8 Q 28 22 26 35 M 0 10 V 36" stroke="#33465e" strokeWidth={1.6} strokeLinecap="round" fill="none" opacity={0.45} />
        <Path d="M -47 38 V 43 M -37 36.5 V 42 M -26 38 V 43 M -13 40 V 45 M 0 38 V 43 M 13 35.5 V 41 M 26 37 V 42 M 37 39 V 44 M 47 37.5 V 43" stroke="#6c87a5" strokeWidth={2} strokeLinecap="round" />
        {/* the Bible, on the arm */}
        <G translateX={-106} translateY={62}>
          <Rect x="-25" y="-9" width="50" height="9" rx="1.5" fill="#f3e6cc" />
          <Path d="M -27 -11 H 25 Q 27 -11 27 -9.5 H -23 V -1 H 27 Q 27 1 25 1 H -27 Z" fill="#1f2f45" />
          <Path d="M 14 0 V 16 L 17 13 L 20 16 V 0 Z" fill="#c69a59" />
        </G>
      </G>
    </Svg>
  </View>
);
