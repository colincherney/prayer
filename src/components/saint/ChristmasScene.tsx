'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { View } from 'react-native';
import { Circle, Defs, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { LayeredSvg } from '@/components/pets/LayeredSvg';
import { Fx } from '@/components/pets/Fx';
import { markArt } from '@/components/pets/svgSplit';

// God With Us — a snowy Christmas night: the star over a little chapel, its beam falling on the hill, snow-dusted
// pines and snow falling. Ported from the "Home · Christmas" design (390x844 artboard), without its mascot: the
// player's own companion sits on the snowy stump instead.

const STARS: [number, number, number, number][] = [
  [30, 40, 1.3, 0],
  [96, 118, 1.1, 900],
  [170, 50, 1.4, 1800],
  [214, 104, 1, 0],
  [360, 260, 1.3, 900],
  [20, 260, 1.1, 1800],
  [250, 300, 1.2, 0],
  [130, 350, 1, 1800],
  [236, 36, 1, 900],
  [64, 200, 1.1, 0],
];

// x, radius, delay (ms): two rows of flakes, a new one every 1.25 s
const SNOW: [number, number, number][] = [
  [20, 2.2, 0],
  [70, 1.8, 1250],
  [120, 2.4, 2500],
  [170, 1.8, 3750],
  [220, 2.2, 5000],
  [270, 1.8, 6250],
  [320, 2.4, 7500],
  [370, 2, 8750],
  [46, 1.6, 2500],
  [146, 1.6, 6250],
  [246, 1.6, 0],
  [346, 1.6, 8750],
];

function Pine({ x, top, color, big }: { x: number; top: number; color: string; big?: boolean }) {
  const w = big ? 28 : 20;
  const lower = big ? 34 : 24;
  return (
    <>
      <Polygon points={`${x},${top} ${x - w},${top + (big ? 52 : 38)} ${x + w},${top + (big ? 52 : 38)}`} fill={color} />
      <Polygon points={`${x},${top + (big ? 20 : 16)} ${x - lower},${top + (big ? 84 : 62)} ${x + lower},${top + (big ? 84 : 62)}`} fill={color} />
      <Rect x={x - 4} y={top + (big ? 84 : 62)} width={8} height={big ? 14 : 10} fill="#4A3426" />
      <Polygon points={`${x},${top} ${x - (big ? 8 : 6)},${top + (big ? 16 : 12)} ${x + (big ? 8 : 6)},${top + (big ? 16 : 12)}`} fill="#F2F5FA" />
      {big ? <Path d={`M${x - 24} ${top + 50} Q${x - 12} ${top + 44} ${x} ${top + 50} Q${x + 12} ${top + 44} ${x + 26} ${top + 50}`} stroke="#F2F5FA" strokeWidth={3} fill="none" strokeLinecap="round" /> : null}
    </>
  );
}

export const ChristmasScene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0B1530" />
          <Stop offset="0.48" stopColor="#18284A" />
          <Stop offset="0.68" stopColor="#2B3F68" />
          <Stop offset="1" stopColor="#33486F" />
        </LinearGradient>
        <RadialGradient id="cstar" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#F7DFA0" stopOpacity={0.6} />
          <Stop offset="1" stopColor="#F7DFA0" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="cnear" x1="0.9" y1="0" x2="0.45" y2="0.5">
          <Stop offset="0" stopColor="#F2F5FA" />
          <Stop offset="1" stopColor="#B4C6DF" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#csky)" />
      <G fill="#F2E9D8">
        {STARS.map(([x, y, r, d]) => (
          <Fx key={`${x}-${y}`} kind="twinkleSoft" delay={d}>
            <Circle cx={x} cy={y} r={r} />
          </Fx>
        ))}
      </G>

      {/* the star of Bethlehem and its beam */}
      <Fx kind="beam">
        <Polygon points="302,150 318,150 346,470 276,470" fill="#F2C462" />
      </Fx>
      <Fx kind="glowC">
        <Circle cx={310} cy={130} r={110} fill="url(#cstar)" />
      </Fx>
      <Fx kind="spin" ox={310} oy={130}>
        <Path
          d="M336 130 L362 130 M328.4 148.4 L346.8 166.8 M310 156 L310 182 M291.6 148.4 L273.2 166.8 M284 130 L258 130 M291.6 111.6 L273.2 93.2 M310 104 L310 78 M328.4 111.6 L346.8 93.2"
          stroke="#F7DFA0"
          strokeOpacity={0.4}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </Fx>
      <Fx kind="starPulse" ox={310} oy={130}>
        <Path d="M310 104 L316 124 L336 130 L316 136 L310 156 L304 136 L284 130 L304 124 Z" fill="#FFF0C2" />
      </Fx>

      {/* far hill and the chapel with its wreath */}
      <Path d="M0 480 C80 450 170 466 240 456 C310 446 350 462 390 452 L390 844 L0 844 Z" fill="#8EA6C8" />
      <G transform="translate(-142 8)">
        <Rect x={292} y={430} width={36} height={28} fill="#5A6A8A" />
        <Polygon points="288,432 310,412 332,432" fill="#F2F5FA" />
        <Rect x={305} y={396} width={10} height={20} fill="#5A6A8A" />
        <Polygon points="303,398 310,380 317,398" fill="#F2F5FA" />
        <Path d="M310 364 L310 380 M305 369 L315 369" stroke="#F2C462" strokeWidth={2.4} strokeLinecap="round" />
        <Fx kind="candle">
          <Rect x={297} y={438} width={6} height={10} rx={3} fill="#F2C462" />
        </Fx>
        <Fx kind="candle" delay={500}>
          <Rect x={317} y={438} width={6} height={10} rx={3} fill="#F2C462" />
        </Fx>
        <Circle cx={310} cy={452} r={4} fill="none" stroke="#2F6B4A" strokeWidth={2} />
        <Circle cx={310} cy={456} r={1.4} fill="#C9433A" />
      </G>

      {/* snowy hills and pines */}
      <Path d="M0 560 C100 524 190 548 270 530 C330 516 365 528 390 522 L390 844 L0 844 Z" fill="#C9D7EA" />
      <Pine x={34} top={446} color="#1E3A3A" big />
      <Pine x={78} top={484} color="#244242" />

      {/* a bank of snow, which comes in from the right, and a pine on it */}
      <Pine x={378} top={262} color="#1E3A3A" big />
      <Path d="M390 346 C362 340 330 345 288 350 C240 355 218 380 200 426 C182 470 148 518 92 544 C60 558 28 566 0 570 L0 844 L390 844 Z" fill="url(#cnear)" />
      <Path d="M0 690 C120 672 260 684 390 670 L390 844 L0 844 Z" fill="#E8EEF7" />
      <Path d="M0 740 C140 722 250 734 390 720 L390 844 L0 844 Z" fill="#DCE5F1" />

      {/* the snowy stump the companion sits on, and a gift */}
      <Path d="M246 358 C262 349 322 348 352 354 C334 364 276 368 246 358 Z" fill="#7F99C2" opacity={0.55} />
      <Path d="M253 318 L249 353 Q290 364 331 353 L327 318 Z" fill="#6B4A2A" />
      <Path d="M264 328 L262 355 M281 330 L280 358 M301 330 L302 358 M317 328 L319 355" stroke="#4A3426" strokeWidth={2} strokeLinecap="round" />
      <Path d="M250 320 C250 306 268 303 290 303 C312 303 330 306 330 320 C330 328 322 328 318 325 C312 335 303 334 298 328 C290 334 281 333 276 327 C270 334 262 333 260 326 C254 329 250 326 250 320 Z" fill="#F2F5FA" />
      <Path d="M250 320 C252 326 255 328 260 326 C262 333 270 334 276 327 C281 333 290 334 298 328 C303 334 312 335 318 325 C322 328 330 328 330 320" stroke="#C3D2E6" strokeWidth={2} fill="none" strokeLinecap="round" />
      <Rect x={338} y={338} width={22} height={18} rx={2} fill="#C9433A" />
      <Path d="M349 338 L349 356 M338 347 L360 347" stroke="#F2C462" strokeWidth={3} />
      <Path d="M349 338 Q342 330 345 336 M349 338 Q356 330 353 336" stroke="#F2C462" strokeWidth={2} fill="none" />
      <Path d="M334 357 Q349 351 366 355 L366 360 L334 361 Z" fill="#EAF0F8" />

      {/* falling snow */}
      <G fill="#FFFFFF">
        {SNOW.map(([x, r, d]) => (
          <Fx key={`${x}-${d}`} kind="snowC" delay={d}>
            <Circle cx={x} cy={-10} r={r} />
          </Fx>
        ))}
      </G>
    </LayeredSvg>
  </View>
);

markArt(Pine);
