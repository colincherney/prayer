import React, { useMemo } from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { clearOfWords, WarmGlow } from './SceneParticles';

// Seeded RNG so star + grass placement is stable across renders.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

type Star = { cx: number; cy: number; r: number; o: number };

function buildStars(): Star[] {
  const rand = seeded(24601);
  return Array.from({ length: 140 }, () => {
    const big = rand() >= 0.85;
    return {
      cx: rand() * 402,
      cy: rand() * 540,
      r: big ? 1 + rand() * 1.3 : 0.5 + rand() * 0.8,
      o: 0.35 + rand() * 0.6,
    };
  }).filter(s => clearOfWords(s) && Math.hypot(s.cx - 318, s.cy - 120) > 36); // (nor behind the soft rim of the moon)
}

// (none of them where the words stand on Home, as below)
const FEATURE_STARS: Array<{ cx: number; cy: number; r: number }> = [
  { cx: 150, cy: 300, r: 2.2 },
  { cx: 60, cy: 262, r: 2.4 },
  { cx: 350, cy: 320, r: 1.9 },
  { cx: 60, cy: 380, r: 1.8 },
  { cx: 362, cy: 48, r: 2.1 },
];

/** On the near hill: a few blades in each tuft, and flowers that are open at night. */
const NIGHT_GRASS = ([[242, 352], [226, 404], [356, 340], [378, 392], [300, 420], [190, 470]] as const)
  .map(([x, y]) => `M${x - 2} ${y} q-1 -6 -6 -9 M${x - 1} ${y} q-1 -7 -3 -11 M${x} ${y} q0 -8 1 -13 M${x + 1} ${y} q1 -7 4 -10 M${x + 2} ${y} q2 -5 7 -8`).join(' ');
const NIGHT_FLOWERS = [[252, 366], [262, 360], [340, 362], [366, 370], [214, 436], [318, 452]] as const;

/** How far up the land is moved. */
const LIFT = 92;
/** Where the chapel stands, out of the way of the near hill. */
const CHAPEL = 50;

export const StarlitGardenScene: React.FC = () => {
  const stars = useMemo(() => buildStars(), []);

  return (
    <View
      style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}
      pointerEvents="none">
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 402 874"
        preserveAspectRatio="xMidYMid slice">
        <Defs>
          {/* Night sky — deep indigo top fading to dawn-rose at the horizon */}
          <LinearGradient id="sky-st" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0a0e22" />
            <Stop offset="0.3" stopColor="#13183a" />
            <Stop offset="0.6" stopColor="#26284f" />
            <Stop offset="0.78" stopColor="#5a4068" />
            <Stop offset="0.9" stopColor="#a06458" />
            <Stop offset="1" stopColor="#d99477" />
          </LinearGradient>
          <LinearGradient id="near-st" x1="0.9" y1="0" x2="0.4" y2="0.5">
            <Stop offset="0" stopColor="#3a4576" />
            <Stop offset="1" stopColor="#141c36" />
          </LinearGradient>
          <RadialGradient
            id="moon-st"
            cx="0.5"
            cy="0.5"
            rx="0.5"
            ry="0.5"
            fx="0.5"
            fy="0.5">
            <Stop offset="0" stopColor="#fff7e0" stopOpacity={1} />
            <Stop offset="0.6" stopColor="#fde6b8" stopOpacity={0.9} />
            <Stop offset="1" stopColor="#fde6b8" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient
            id="moon-halo-st"
            cx="0.5"
            cy="0.5"
            rx="0.5"
            ry="0.5"
            fx="0.5"
            fy="0.5">
            <Stop offset="0" stopColor="#fff5d6" stopOpacity={0.45} />
            <Stop offset="0.6" stopColor="#fff5d6" stopOpacity={0.08} />
            <Stop offset="1" stopColor="#fff5d6" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient
            id="lantern-glow-st"
            cx="0.5"
            cy="0.5"
            rx="0.5"
            ry="0.5"
            fx="0.5"
            fy="0.5">
            <Stop offset="0" stopColor="#fff1c0" stopOpacity={0.85} />
            <Stop offset="0.4" stopColor="#f5b96a" stopOpacity={0.35} />
            <Stop offset="1" stopColor="#f5b96a" stopOpacity={0} />
          </RadialGradient>
        </Defs>

        {/* Sky */}
        <Rect width="402" height="874" fill="url(#sky-st)" />

        {/* Milky-way smear */}
        <G opacity={0.35}>
          <Ellipse
            cx="240"
            cy="240"
            rx="320"
            ry="36"
            fill="#a8b8e8"
            opacity={0.18}
            transform="rotate(-22 240 240)"
          />
          <Ellipse
            cx="240"
            cy="240"
            rx="280"
            ry="22"
            fill="#cbd6ff"
            opacity={0.22}
            transform="rotate(-22 240 240)"
          />
        </G>

        {/* Star field — static, twinkle isn't supported by SMIL on RN-SVG native */}
        {stars.map((st, i) => (
          <Circle
            key={i}
            cx={st.cx}
            cy={st.cy}
            r={st.r}
            fill="#fff"
            opacity={st.o}
          />
        ))}
        {/* Feature stars with cross flares */}
        {FEATURE_STARS.map((b, i) => (
          <G key={'b' + i}>
            <Circle cx={b.cx} cy={b.cy} r={b.r} fill="#fff" />
            <Line
              x1={b.cx - 8}
              y1={b.cy}
              x2={b.cx + 8}
              y2={b.cy}
              stroke="#fff"
              strokeWidth={0.5}
              opacity={0.6}
            />
            <Line
              x1={b.cx}
              y1={b.cy - 8}
              x2={b.cx}
              y2={b.cy + 8}
              stroke="#fff"
              strokeWidth={0.5}
              opacity={0.6}
            />
          </G>
        ))}

        {/* Moon halo + moon, in front of the stars */}
        <G translateX={226} translateY={-50}>
          <Circle cx="92" cy="170" r={84} fill="url(#moon-halo-st)" />
          <Circle cx="92" cy="170" r={34} fill="url(#moon-st)" />
          <G opacity={0.18}>
            <Circle cx="86" cy="166" r={4} fill="#c9a884" />
            <Circle cx="100" cy="174" r={3} fill="#c9a884" />
            <Circle cx="92" cy="182" r={2} fill="#c9a884" />
          </G>
        </G>

        {/* The land, higher than the page has it: Home has a ledge at its foot, and the chapel is seen over that. */}
        <G translateY={-LIFT}>
          {/* Distant tree line silhouette */}
          <G fill="#0c1224" opacity={0.85}>
            <Path
              d="M 0 540 L 22 530 L 38 540 L 56 524 L 78 540 L 98 520 L 118 540 L 138 528 L 160 540 L 184 522 L 202 540 L 224 526 L 248 540 L 270 530 L 296 540 L 322 522 L 350 540 L 376 530 L 402 540 L 402 600 L 0 600 Z"
            />
          </G>

          {/* A hill */}
          <Path
            d="M 0 610 Q 80 580 160 600 Q 240 620 320 590 Q 380 568 402 596 L 402 740 L 0 740 Z"
            fill="#16203a"
          />

          {/* Distant chapel on the hill — body, roof, steeple, cross.
              Lit window is drawn separately as an overlay (WarmGlow). */}
          <G translateX={CHAPEL} translateY={586}>
            <Circle cx="0" cy="12" r={34} fill="url(#lantern-glow-st)" opacity={0.6} />
            <Rect x="-12" y="0" width="24" height="26" fill="#0a0e22" />
            <Polygon points="-14,0 14,0 0,-18" fill="#0a0e22" />
            <Rect x="-1.5" y="-32" width="3" height="14" fill="#0a0e22" />
            <Line
              x1="-3"
              y1="-28"
              x2="3"
              y2="-28"
              stroke="#1a2440"
              strokeWidth={1.4}
            />
          </G>
        </G>

        {/* The near hill, which comes in from the right, in the light of the moon: the companion stands on it */}
        <Path d="M402 296 C374 302 340 308 300 312 C254 317 232 346 214 392 C194 444 156 500 96 532 C60 550 28 558 0 562 L0 874 L402 874 Z" fill="url(#near-st)" />
        <Path d="M402 296 C374 302 340 308 300 312 C254 317 232 346 214 392 C194 444 156 500 96 532" stroke="#a9b6e6" strokeOpacity={0.45} strokeWidth={1.6} fill="none" />
        <Path d={NIGHT_GRASS} stroke="#6f7fb4" strokeWidth={1} strokeLinecap="round" fill="none" opacity={0.8} />
        {NIGHT_FLOWERS.map(([x, y]) => (
          <Circle key={x} cx={x} cy={y} r={2} fill="#e9e4ff" opacity={0.85} />
        ))}
      </Svg>

      {/* The warm focal points breathe, as views of their own over the SVG (animating every star would redraw it).
          Positioned in % so they ride the same 402×874 aspect as the SVG. */}
      <View style={{ position: 'absolute', inset: 0 }}>
        {/* Chapel window glow, in 402×874 space */}
        <View
          style={{
            position: 'absolute',
            left: `${((CHAPEL - 3) / 402) * 100}%`,
            top: `${((594 - LIFT) / 874) * 100}%`,
          }}>
          <WarmGlow width={6} height={10} seconds={3} />
        </View>
      </View>
    </View>
  );
};
