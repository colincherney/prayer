import React from 'react';
import { View } from 'react-native';
import { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { LayeredSvg } from '@/components/pets/LayeredSvg';
import { Fx, FxLoop, type Preset } from '@/components/pets/Fx';
import { markArt } from '@/components/pets/svgSplit';

// The 2027 monthly home scenes, converted from design/saint-central-home-2027 (Home2027Jan…Dec.dc.html, 390x844).
// Each design shows that month's companion on its perch at the upper right; the companion is left out here and the
// player's own sits on the perch instead (HomePet's spot for these rooms: its feet are at y 325, its shadow reaches from
// x 265 to 337 and y 324 to 336, so that much of a perch is flat). The land comes up to the perch from the right, and is
// drawn to be seen down to y 545, where Home has its ledge (y 475 on a small phone). The announcement of a new room
// shows all of it.

type Spot = [x: number, y: number];
/**
 * Dashes that slide along a straight line and are only seen while they are on it. They look like a path with marching
 * dashes, but those are painted again for every step, and this is painted once and then only moved behind a window.
 * `dashes` are from and to, counted along the line from its start; `way` is how far along they are at each of `stops`.
 */
function Sliding({ id, from, to, dashes, width, stroke, strokeOpacity, dur, stops, way, seen }: {
  id: string; from: Spot; to: Spot; dashes: [from: number, to: number][]; width: number; stroke: string; strokeOpacity?: number;
  dur: number; stops: number[]; way: number[]; seen?: number[];
}) {
  'use no memo'; // so LayeredSvg can look inside (see svgSplit.ts)
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const at = (s: number) => `${from[0] + ux * s} ${from[1] + uy * s}`;
  const preset: Preset = { dur, stops, poses: way.map((s, i) => ({ tx: ux * s, ty: uy * s, ...(seen && { o: seen[i] }) })), rest: 0, linear: true };
  // (half a width more all round, for the round ends)
  const [x, y, r] = [Math.min(from[0], to[0]), Math.min(from[1], to[1]), width / 2];
  return (
    <>
      <Defs>
        <ClipPath id={id}>
          <Rect x={x - r} y={y - r} width={Math.abs(to[0] - from[0]) + width} height={Math.abs(to[1] - from[1]) + width} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${id})`}>
        <FxLoop preset={preset}>
          <Path d={dashes.map(([a, b]) => `M${at(a)} L${at(b)}`).join(' ')} stroke={stroke} strokeOpacity={strokeOpacity} strokeWidth={width} strokeLinecap="round" />
        </FxLoop>
      </G>
    </>
  );
}
markArt(Sliding);

/** A gust: a dash of 20 every 80 along the line, blowing past at 40 a second. */
function Gust(line: { id: string; from: Spot; to: Spot }) {
  'use no memo';
  return <Sliding {...line} dashes={[[0, 20], [-80, -60]]} width={1.6} stroke="#FFFFFF" strokeOpacity={0.7} dur={2000} stops={[0, 1]} way={[0, 80]} />;
}
markArt(Gust);

/** A pine with snow on it, drawn round its middle. */
function Pine({ at }: { at: string }) {
  'use no memo';
  return (
    <G transform={at}>
      <Path d="M0 -30 L-11 -8 H11 Z M0 -18 L-15 12 H15 Z M0 -2 L-19 34 H19 Z" fill="#2E5A4A" />
      <Path d="M0 -30 L-6.5 -17 Q-3 -20 0 -16 Q3 -20 6.5 -17 Z M-11 2 Q-6 -2 -2 3 Q4 -2 11 2 L6 -7 H-6 Z M-13 22 Q-7 18 -2 23 Q5 18 13 22 L7.5 12 H-7.5 Z" fill="#E6EEF9" />
    </G>
  );
}

/** Five round petals and a heart. */
function Flower({ x, y, r, petal, heart }: { x: number; y: number; r: number; petal: string; heart: string }) {
  'use no memo';
  const petals = [0, 1, 2, 3, 4].map(i => {
    const turn = (i * 2 * Math.PI) / 5;
    return `M${(x + 1.18 * r * Math.sin(turn) - r).toFixed(1)} ${(y - 1.18 * r * Math.cos(turn)).toFixed(1)} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0`;
  });
  return (
    <>
      <Path d={petals.join(' ')} fill={petal} />
      <Circle cx={x} cy={y} r={r * 0.7} fill={heart} />
    </>
  );
}

/** A lily, `tall` from the foot of its flower down. */
function Lily({ x, y, s, tall }: { x: number; y: number; s: number; tall: number }) {
  'use no memo';
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d={`M0 0 Q3 ${tall / 2} 0 ${tall}`} stroke="#4F7D38" strokeWidth={3} fill="none" />
      <Path d={`M1 ${tall * 0.7} Q18 ${tall * 0.5} 20 24 Q5 38 1 ${tall * 0.7} Z M1 ${tall * 0.9} Q-16 ${tall * 0.6} -17 44 Q-3 54 1 ${tall * 0.9} Z`} fill="#5E8F42" />
      <Path d="M0 3 C-6 -4 -14 -7 -17 -18 C-10 -18 -6 -14 -4 -10 C-5 -16 -3 -22 0 -26 C3 -22 5 -16 4 -10 C6 -14 10 -18 17 -18 C14 -7 6 -4 0 3 Z" fill="#FFFFFF" />
      <Path d="M0 2 C-4 -5 -4 -12 0 -18 C4 -12 4 -5 0 2 Z" fill="#F3E4CC" />
      <Path d="M0 -6 L-3.4 -15 M0 -6 L3.4 -15 M0 -6 V-17" stroke="#E8A24B" strokeWidth={1.6} strokeLinecap="round" />
    </G>
  );
}

/** A sheep with its head down in the grass, standing on the spot it is moved to. */
function Sheep({ at }: { at: string }) {
  'use no memo';
  return (
    <G transform={at}>
      <Ellipse cx={1} cy={0} rx={15} ry={2.6} fill="#2F3F2A" opacity={0.35} />
      <Path d="M-7 -8 V0 M-3 -8 V0 M5 -8 V0 M9 -8 V0" stroke="#4A3A3E" strokeWidth={2.2} strokeLinecap="round" />
      <Path d="M-12 -12 a6 6 0 0 1 4 -9 a7 7 0 0 1 11 -2 a6.4 6.4 0 0 1 9 4 a6 6 0 0 1 0 11 a6 6 0 0 1 -8 3 a7 7 0 0 1 -10 0 a6 6 0 0 1 -6 -7 Z" fill="#F7EFE4" />
      <Ellipse cx={15} cy={-7} rx={3.8} ry={5.6} fill="#4A3A3E" transform="rotate(-24 15 -7)" />
    </G>
  );
}
markArt(Pine, Flower, Lily, Sheep);

/** January 2027: NEW YEAR · NEW MERCIES */
export const Jan2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs1" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0B1630" />
          <Stop offset="0.6" stopColor="#1F3360" />
          <Stop offset="1" stopColor="#3E5A8A" />
        </LinearGradient>
        <LinearGradient id="hb1" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F4F8FF" />
          <Stop offset="0.35" stopColor="#BFD0EA" />
          <Stop offset="1" stopColor="#DCE6F4" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs1)" />
      <G transform="scale(1.625)">
        <Fx kind="twinkleSoft">
          <Circle cx={90} cy={46} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={174} cy={20} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={218} cy={145} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={101} cy={157} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={137} cy={62} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={30} cy={119} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={25} cy={69} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={149} cy={116} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={219} cy={152} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={65} cy={169} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={155} cy={157} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={20} cy={64} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={150} cy={42} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={115} cy={44} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={154} cy={86} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={34} cy={156} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={103} cy={32} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={152} cy={23} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={135} cy={182} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={206} cy={88} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={157} cy={124} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={84} cy={71} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={186} cy={70} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={155} cy={84} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={232} cy={95} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={81} cy={163} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={38} cy={139} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={50} cy={95} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={133} cy={115} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={179} cy={27} r={1.2} fill="#F2E9D8" />
        </Fx>
      </G>
      {/* the far hills, then the bank of snow that comes up under the log, with somebody's footprints in it */}
      <Path d="M0 466 Q64 424 150 448 Q232 420 390 440 V844 H0 Z" fill="#A9BCDC" />
      <Pine at="translate(40 402) scale(1.45)" />
      <Pine at="translate(174 376) scale(1.25)" />
      <Path d="M0 512 C84 492 136 454 182 400 Q212 360 262 354 Q330 346 390 336 V844 H0 Z" fill="url(#hb1)" />
      <Path d="M48 660 C60 560 196 520 236 396" stroke="#9DB3D8" strokeWidth={4.5} strokeLinecap="round" strokeDasharray="0.1 13" fill="none" />
      <Path d="M62 664 C74 568 208 526 247 402" stroke="#9DB3D8" strokeWidth={4.5} strokeLinecap="round" strokeDasharray="0.1 13" strokeDashoffset={6.5} fill="none" />
      <Path d="M0 668 Q150 622 390 676 V844 H0 Z" fill="#F7FAFF" />
      <Ellipse cx={302} cy={361} rx={66} ry={7.5} fill="#5F7AAE" opacity={0.5} />
      <Rect x={246} y={328} width={108} height={31} rx={15} fill="#6B4A2A" />
      <Path d="M258 350 H330 M276 343 H336" stroke="#54381F" strokeWidth={1.8} strokeLinecap="round" />
      <Ellipse cx={350} cy={344} rx={10} ry={15} fill="#A8784E" />
      <Ellipse cx={350} cy={344} rx={5.5} ry={9} fill="none" stroke="#6B4A2A" strokeWidth={1.4} />
      <Path d="M242 334 Q250 319 300 318 Q350 319 358 333 Q350 341 338 336 Q325 344 311 337 Q297 344 284 337 Q270 344 257 338 Q247 342 242 334 Z" fill="#F7FAFF" />
      <Path d="M236 366 Q246 351 262 357 Q276 350 290 366 Z M322 367 Q334 353 346 358 Q360 351 370 365 Z" fill="#F7FAFF" />
      <G transform="scale(1.625)">
        <G transform="translate(93 59)">
          <Fx kind="hSnow">
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(158 97)">
          <Fx kind="hSnow" delay={7000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(154 86)">
          <Fx kind="hSnow" delay={6000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(23 -7)">
          <Fx kind="hSnow" delay={5000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(75 91)">
          <Fx kind="hSnow" delay={4000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(184 -14)">
          <Fx kind="hSnow" delay={3000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(21 49)">
          <Fx kind="hSnow" delay={2000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(171 117)">
          <Fx kind="hSnow" delay={1000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(180 84)">
          <Fx kind="hSnow">
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(78 68)">
          <Fx kind="hSnow" delay={7000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(233 58)">
          <Fx kind="hSnow" delay={6000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(11 88)">
          <Fx kind="hSnow" delay={5000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(96 13)">
          <Fx kind="hSnow" delay={4000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(162 -1)">
          <Fx kind="hSnow" delay={3000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(132 -15)">
          <Fx kind="hSnow" delay={2000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(61 43)">
          <Fx kind="hSnow" delay={1000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(39 33)">
          <Fx kind="hSnow">
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(107 70)">
          <Fx kind="hSnow" delay={7000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(229 97)">
          <Fx kind="hSnow" delay={6000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(26 12)">
          <Fx kind="hSnow" delay={5000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(120 72)">
          <Fx kind="hSnow" delay={4000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(146 41)">
          <Fx kind="hSnow" delay={3000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(232 5)">
          <Fx kind="hSnow" delay={2000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(215 80)">
          <Fx kind="hSnow" delay={1000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(227 110)">
          <Fx kind="hSnow">
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(77 76)">
          <Fx kind="hSnow" delay={7000}>
            <G>
              <Circle r={1.8} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

/** February 2027: LOVE IS PATIENT */
export const Feb2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs2" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2A1A3A" />
          <Stop offset="0.55" stopColor="#6A3A5A" />
          <Stop offset="1" stopColor="#E8A0A0" />
        </LinearGradient>
        <LinearGradient id="hb2" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FBF1F5" />
          <Stop offset="0.4" stopColor="#DDB7C8" />
          <Stop offset="1" stopColor="#F3E0E8" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs2)" />
      <G transform="scale(1.625)">
        <Fx kind="twinkleSoft">
          <Circle cx={99} cy={95} r={1.6} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={67} cy={27} r={0.8} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={53} cy={27} r={1} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={176} cy={37} r={0.8} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={132} cy={114} r={1} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={75} cy={44} r={0.8} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={45} cy={61} r={1.2} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={164} cy={80} r={1.2} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={40} cy={96} r={0.8} fill="#F7D6E0" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={124} cy={119} r={1.6} fill="#F7D6E0" />
        </Fx>
      </G>
      {/* a hill with a fence over it, then the rise the bench stands on, under a lamp */}
      <Path d="M0 452 Q110 404 300 440 V844 H0 Z" fill="#C793AC" />
      <Path d="M24 484 V446 M62 454 V416 M100 428 V390 M138 407 V369 M175 389 V351" stroke="#8A5A4C" strokeWidth={5} strokeLinecap="round" />
      <Path d="M-4 479 Q107 379 210 346 M-4 493 Q107 393 210 360" stroke="#8A5A4C" strokeWidth={3.4} fill="none" />
      <Path d="M0 500 Q120 392 236 364 Q312 346 390 354 V844 H0 Z" fill="url(#hb2)" />
      <Path d="M0 676 Q150 628 390 690 V844 H0 Z" fill="#FBF1F5" />
      <Circle cx={213} cy={256} r={40} fill="#FFD9A0" opacity={0.14} />
      <Circle cx={213} cy={256} r={24} fill="#FFD9A0" opacity={0.2} />
      <Path d="M213 384 V268" stroke="#4A2C40" strokeWidth={4.5} strokeLinecap="round" />
      <Path d="M204 268 L206 246 H220 L222 268 Z" fill="#FFE9C0" />
      <Path d="M201 247 H225 L213 235 Z M202 267 H224 V271 H202 Z" fill="#4A2C40" />
      <Ellipse cx={301} cy={378} rx={68} ry={8} fill="#7A4560" opacity={0.35} />
      <Path d="M260 346 V370 M342 346 V370" stroke="#54362A" strokeWidth={5} strokeLinecap="round" />
      <Path d="M251 348 L249 380 M351 348 L353 380" stroke="#6B4636" strokeWidth={6} strokeLinecap="round" />
      <Path d="M256 325 H346 L358 346 H244 Z" fill="#A56E4C" />
      <Path d="M252 332 H350 M248 339 H354" stroke="#8A5A3C" strokeWidth={1.6} />
      <Rect x={244} y={346} width={114} height={6} rx={2} fill="#7C4F38" />
      <G transform="scale(1.625)">
        <G transform="translate(107 72)">
          <Fx kind="hRise">
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(106 -4)">
          <Fx kind="hRise" delay={6000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(129 72)">
          <Fx kind="hRise" delay={5000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(21 18)">
          <Fx kind="hRise" delay={4000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(23 23)">
          <Fx kind="hRise" delay={3000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(118 11)">
          <Fx kind="hRise" delay={2000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(34 57)">
          <Fx kind="hRise" delay={1000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(159 -17)">
          <Fx kind="hRise">
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(32 -30)">
          <Fx kind="hRise">
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#F7A7BC" opacity={0.8} />
            </G>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

/** March 2027: BE STRONG & COURAGEOUS */
export const Mar2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs3" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#5AA8D6" />
          <Stop offset="0.6" stopColor="#9CD3EA" />
          <Stop offset="1" stopColor="#DDF0E4" />
        </LinearGradient>
        <LinearGradient id="hb3" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#93D07A" />
          <Stop offset="0.4" stopColor="#5FA454" />
          <Stop offset="1" stopColor="#5FA454" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs3)" />
      <G transform="scale(1.625)">
        <Fx kind="hDrift">
          <G>
            <Ellipse cx={50} cy={164} rx={34} ry={11} fill="#FFFFFF" opacity={0.85} />
            <Ellipse cx={62} cy={156} rx={18} ry={10} fill="#FFFFFF" opacity={0.85} />
            <Ellipse cx={130} cy={152} rx={29} ry={9} fill="#FFFFFF" opacity={0.8} />
          </G>
        </Fx>
        <Fx kind="hKite" ox={191.0} oy={58.0}>
          <G>
            <Path d="M190 58 L204 74 L190 96 L176 74 Z" fill="#F2934A" />
            <Path d="M190 58 L190 96 M176 74 L204 74" stroke="#FFF1C4" strokeWidth={1} />
            <Path d="M190 96 Q180 114 194 130 Q206 148 186 166" stroke="#FFF1C4" strokeWidth={1} fill="none" />
          </G>
        </Fx>
      </G>
      {/* the mountains, then a green hill that comes up to the rock */}
      <Path d="M0 440 L46 372 L80 416 L150 300 L214 398 L252 366 L300 430 V560 H0 Z" fill="#6E8FB0" />
      <Path d="M150 300 L214 398 L252 366 L300 430 V480 H196 L166 400 Z M46 372 L80 416 L72 470 L54 420 Z" fill="#5E7FA2" />
      <Path d="M150 300 L128 337 L143 330 L152 342 L162 330 L172 334 Z M46 372 L32 393 L42 389 L50 397 L62 392 Z" fill="#FFFFFF" />
      <Path d="M0 462 Q110 430 260 468 V844 H0 Z" fill="#8CCB76" />
      <Path d="M0 520 Q80 512 118 474 Q138 450 174 448 Q202 444 210 400 Q220 360 268 354 Q336 348 390 352 V844 H0 Z" fill="url(#hb3)" />
      <Path d="M0 676 Q140 640 390 690 V844 H0 Z" fill="#4E9447" />
      <Path d="M160 462 L168 442 L188 434 L206 448 L210 464 Q186 472 160 462 Z" fill="#7C766F" />
      <Path d="M168 442 L188 434 L206 448 L186 450 Z" fill="#9A948B" />
      <Ellipse cx={302} cy={376} rx={76} ry={9} fill="#2F6B3A" opacity={0.4} />
      <Path d="M236 372 L246 336 H354 L368 374 Q300 388 236 372 Z" fill="#7C766F" />
      <Path d="M322 340 L354 334 L368 374 Q348 380 332 380 Z" fill="#69635E" />
      <Path d="M262 344 L256 366 M288 346 L294 362 L288 376" stroke="#5E5853" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Path d="M242 337 Q246 322 282 320 Q322 316 348 322 Q362 328 358 338 Q344 346 322 341 Q300 348 280 342 Q258 347 242 337 Z" fill="#9DBB6C" />
      <Path d="M230 382 L234 370 L239 382 M356 382 L362 370 L367 382 M212 484 L216 472 L222 484 M340 440 L344 428 L350 440 M70 604 L77 584 L87 604 M268 590 L275 570 L285 590 M130 756 L138 732 L150 756 M316 776 L324 752 L336 776" stroke="#3F8240" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <G transform="scale(1.625)">
        <Gust id="hg1" from={[10, 200]} to={[70, 194]} />
        <Gust id="hg2" from={[92, 172]} to={[148, 166]} />
        <Gust id="hg3" from={[30, 250]} to={[80, 246]} />
      </G>
    </LayeredSvg>
  </View>
);

/** April 2027: HE IS RISEN · EASTERTIDE */
export const Apr2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs4" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3A3A66" />
          <Stop offset="0.6" stopColor="#8A86C0" />
          <Stop offset="1" stopColor="#D8D2F0" />
        </LinearGradient>
        <LinearGradient id="hb4" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#A6DBAE" />
          <Stop offset="0.35" stopColor="#6FAE82" />
          <Stop offset="1" stopColor="#8FC69A" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs4)" />
      <G transform="scale(1.625)">
        <G fill="#F2F5FA" opacity={0.5}>
          <Ellipse cx={212} cy={58} rx={40} ry={14} />
          <Ellipse cx={190} cy={40} rx={56} ry={18} />
        </G>
      </G>
      {/* the garden: a green bank with the open tomb in it, and a tree in blossom at the top */}
      <Path d="M0 470 Q90 436 220 452 V844 H0 Z" fill="#7DB58C" />
      <Path d="M398 384 Q374 300 384 222 Q390 184 374 150 M383 228 Q352 190 304 190 M382 250 Q390 236 396 232" stroke="#5A3A3C" strokeWidth={7} strokeLinecap="round" fill="none" />
      <Path d="M0 500 C60 478 92 452 120 424 C150 392 180 366 222 356 C270 345 330 346 390 348 V844 H0 Z" fill="url(#hb4)" />
      <Path d="M152 482 Q148 430 172 408 Q202 386 236 404 Q262 420 262 482 Z" fill="#A79FBC" />
      <Path d="M172 408 Q202 386 236 404 Q252 412 258 434 Q236 414 206 412 Q182 412 161 432 Q163 418 172 408 Z" fill="#C6BFD6" />
      <Path d="M182 482 V448 A22 22 0 0 1 226 448 V482 Z" fill="#4A4168" />
      <Path d="M188 482 V450 A16 16 0 0 1 220 450 V482 Z" fill="#FFF1C4" />
      <Circle cx={247} cy={463} r={21} fill="#8E86A6" />
      <Circle cx={244} cy={461} r={18} fill="#B8B0CA" />
      <Path d="M0 512 Q100 480 204 481 Q300 480 390 512 V844 H0 Z" fill="#8FC69A" />
      <Path d="M187 481 Q200 590 104 844 H316 Q214 590 221 481 Z" fill="#FFF1C4" opacity={0.28} />
      <Flower x={304} y={190} r={7} petal="#F7C6D6" heart="#F2A7C0" />
      <Flower x={330} y={196} r={6} petal="#F7C6D6" heart="#F2A7C0" />
      <Flower x={354} y={206} r={7} petal="#FBDCE6" heart="#F2A7C0" />
      <Flower x={374} y={150} r={8} petal="#F7C6D6" heart="#F2A7C0" />
      <Flower x={386} y={184} r={7} petal="#FBDCE6" heart="#F2A7C0" />
      <Flower x={385} y={232} r={7} petal="#F7C6D6" heart="#F2A7C0" />
      <Flower x={26} y={494} r={5.5} petal="#F2B6B8" heart="#E8913A" />
      <Flower x={136} y={432} r={5.5} petal="#FFFFFF" heart="#E8913A" />
      <Flower x={166} y={398} r={4.6} petal="#F2C462" heart="#E8913A" />
      <Flower x={214} y={380} r={4.6} petal="#FFFFFF" heart="#F2C462" />
      <Flower x={368} y={414} r={5.5} petal="#F2B6B8" heart="#E8913A" />
      <Flower x={320} y={442} r={5.5} petal="#FFFFFF" heart="#E8913A" />
      <Flower x={56} y={600} r={6.5} petal="#F2B6B8" heart="#E8913A" />
      <Flower x={110} y={706} r={6.5} petal="#FFFFFF" heart="#E8913A" />
      <Flower x={320} y={612} r={6.5} petal="#F2C462" heart="#E8913A" />
      <Flower x={346} y={726} r={6.5} petal="#F2B6B8" heart="#E8913A" />
      <Ellipse cx={301} cy={370} rx={64} ry={8} fill="#2F5A4A" opacity={0.35} />
      <Path d="M258 372 Q262 350 250 332 H352 Q340 350 344 372 Q300 382 258 372 Z" fill="#8A5A3C" />
      <Path d="M276 346 L278 372 M302 347 V376 M326 346 L324 372" stroke="#6E4630" strokeWidth={2} strokeLinecap="round" />
      <Ellipse cx={301} cy={331} rx={52} ry={12} fill="#D2A064" />
      <Ellipse cx={301} cy={331} rx={38} ry={8} fill="none" stroke="#B07F4C" strokeWidth={1.4} />
      <Ellipse cx={301} cy={331} rx={22} ry={4.4} fill="none" stroke="#B07F4C" strokeWidth={1.4} />
      <Flower x={250} y={370} r={5} petal="#F7C6D6" heart="#F2C462" />
      <Flower x={352} y={368} r={5} petal="#FFFFFF" heart="#F2C462" />
      <Flower x={340} y={378} r={4} petal="#F2C462" heart="#E8913A" />
      <G transform="scale(1.625)">
        <G transform="translate(151 8)">
          <Fx kind="hRain">
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(143 -5)">
          <Fx kind="hRain" delay={400}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(99 -24)">
          <Fx kind="hRain" delay={800}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(24 23)">
          <Fx kind="hRain" delay={1200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(163 66)">
          <Fx kind="hRain" delay={200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(44 34)">
          <Fx kind="hRain" delay={600}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(94 63)">
          <Fx kind="hRain" delay={1000}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(127 1)">
          <Fx kind="hRain">
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(35 94)">
          <Fx kind="hRain">
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(125 92)">
          <Fx kind="hRain" delay={400}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(129 49)">
          <Fx kind="hRain" delay={800}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(27 6)">
          <Fx kind="hRain" delay={1200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(32 57)">
          <Fx kind="hRain" delay={200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(195 37)">
          <Fx kind="hRain" delay={600}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(128 11)">
          <Fx kind="hRain" delay={1000}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(138 -25)">
          <Fx kind="hRain">
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(58 105)">
          <Fx kind="hRain">
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(98 7)">
          <Fx kind="hRain" delay={400}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(182 109)">
          <Fx kind="hRain" delay={800}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(12 105)">
          <Fx kind="hRain" delay={1200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(82 -7)">
          <Fx kind="hRain" delay={200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(184 36)">
          <Fx kind="hRain" delay={600}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(138 63)">
          <Fx kind="hRain" delay={1000}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(48 61)">
          <Fx kind="hRain">
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(203 27)">
          <Fx kind="hRain">
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(142 108)">
          <Fx kind="hRain" delay={400}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(205 98)">
          <Fx kind="hRain" delay={800}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(90 27)">
          <Fx kind="hRain" delay={1200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(162 19)">
          <Fx kind="hRain" delay={200}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
        <G transform="translate(212 31)">
          <Fx kind="hRain" delay={600}>
            <G>
              <Path d="M0 0 L-2 9" stroke="#E6EEF8" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
            </G>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

/** May 2027: CONSIDER THE LILIES */
export const May2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs5" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F2B66A" />
          <Stop offset="0.5" stopColor="#F7D69A" />
          <Stop offset="1" stopColor="#E8F0C0" />
        </LinearGradient>
        <LinearGradient id="hb5" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#AFD478" />
          <Stop offset="0.4" stopColor="#7FB054" />
          <Stop offset="1" stopColor="#7FB054" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs5)" />
      <G transform="scale(1.625)">
        <Fx kind="hDrift">
          <G fill="#FFFFFF" opacity={0.7}>
            <Ellipse cx={60} cy={176} rx={36} ry={10} />
            <Ellipse cx={190} cy={120} rx={34} ry={10} />
          </G>
        </Fx>
      </G>
      {/* the lilies of the field, and a cloud that has come down low over them: its shadow lies on the grass */}
      <Path d="M0 468 Q110 424 260 446 V844 H0 Z" fill="#B3D47E" />
      <Path d="M0 540 C60 530 104 504 134 474 C166 440 196 408 240 396 C290 383 340 380 390 382 V844 H0 Z" fill="url(#hb5)" />
      <Ellipse cx={301} cy={412} rx={62} ry={9} fill="#3F6B34" opacity={0.3} />
      <Path d="M0 664 Q150 620 390 676 V844 H0 Z" fill="#6FA049" />
      <Lily x={30} y={440} s={0.9} tall={110} />
      <Lily x={184} y={420} s={1} tall={110} />
      <Lily x={214} y={446} s={0.8} tall={90} />
      <Lily x={154} y={458} s={0.72} tall={90} />
      <Lily x={372} y={424} s={0.95} tall={110} />
      <Lily x={344} y={452} s={0.72} tall={90} />
      <Lily x={56} y={628} s={1.5} tall={160} />
      <Lily x={150} y={668} s={1.3} tall={160} />
      <Lily x={258} y={640} s={1.5} tall={160} />
      <Lily x={342} y={690} s={1.3} tall={160} />
      <G fill="#FFFFFF">
        <Circle cx={258} cy={344} r={17} />
        <Circle cx={284} cy={337} r={21} />
        <Circle cx={301} cy={338} r={19} />
        <Circle cx={318} cy={337} r={21} />
        <Circle cx={344} cy={345} r={17} />
        <Rect x={238} y={342} width={126} height={24} rx={12} />
      </G>
      <Path d="M242 358 Q262 352 276 359 Q300 350 322 359 Q342 352 360 358 Q356 366 346 366 H256 Q246 366 242 358 Z" fill="#F6E0C0" />
      <G transform="scale(1.625)">
        <G transform="translate(40 250)">
          <Fx kind="hWander" delay={1000}>
            <Fx kind="hFlap" delay={200} ox={0.0} oy={2.0}>
              <G>
                <Path d="M0 0 C-8 -8 -12 2 -2 3 C-10 8 -4 12 0 3 C4 12 10 8 2 3 C12 2 8 -8 0 0 Z" fill="#E8735F" />
              </G>
            </Fx>
          </Fx>
        </G>
        <G transform="translate(200 210)">
          <Fx kind="hWander" delay={1000}>
            <Fx kind="hFlap" delay={200} ox={0.0} oy={2.0}>
              <G>
                <Path d="M0 0 C-8 -8 -12 2 -2 3 C-10 8 -4 12 0 3 C4 12 10 8 2 3 C12 2 8 -8 0 0 Z" fill="#B9A6F0" />
              </G>
            </Fx>
          </Fx>
        </G>
        <G transform="translate(180 380)">
          <Fx kind="hWander" delay={2000}>
            <Fx kind="hFlap" delay={100} ox={0.0} oy={2.0}>
              <G>
                <Path d="M0 0 C-8 -8 -12 2 -2 3 C-10 8 -4 12 0 3 C4 12 10 8 2 3 C12 2 8 -8 0 0 Z" fill="#F2A7C0" />
              </G>
            </Fx>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

/** June 2027: BE STILL */
export const Jun2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs6" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0E2A30" />
          <Stop offset="0.55" stopColor="#1E5A54" />
          <Stop offset="1" stopColor="#3E8A72" />
        </LinearGradient>
        <LinearGradient id="hb6" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2F7A76" />
          <Stop offset="0.25" stopColor="#1D5A5E" />
          <Stop offset="1" stopColor="#0F3A42" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs6)" />
      <G transform="scale(1.625)">
        <Fx kind="twinkleSoft">
          <Circle cx={217} cy={110} r={1} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={59} cy={140} r={1.6} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={99} cy={15} r={0.8} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={210} cy={79} r={1.6} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={74} cy={57} r={1.2} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={122} cy={97} r={1.2} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={28} cy={64} r={0.8} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={66} cy={128} r={1} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={94} cy={60} r={1.6} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={167} cy={8} r={1.6} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={175} cy={96} r={0.8} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={221} cy={38} r={1.6} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={208} cy={59} r={1.6} fill="#B5F0D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={53} cy={119} r={1.2} fill="#B5F0D8" />
        </Fx>
      </G>
      {/* the far bank, and still water from there to the foot of the picture */}
      <Path d="M0 300 V262 Q40 240 84 262 Q120 244 168 268 Q230 250 290 272 Q340 256 390 266 V300 Z" fill="#123C3E" />
      <Rect y={298} width={390} height={546} fill="url(#hb6)" />
      <Path d="M24 312 H150 M196 308 H268 M90 330 H188 M10 366 H76 M132 362 H226 M60 412 H140 M232 404 H300 M330 384 H382 M180 452 H260 M20 480 H96 M300 470 H372" stroke="#7FC4B4" strokeOpacity={0.22} strokeWidth={1.8} strokeLinecap="round" />
      <G fill="#2F6B4A">
        <Path d="M196 402 L222 408 A36 9 0 1 1 231 403 Z" />
        <Path d="M104 372 L122 376 A24 5.6 0 1 1 127 372 Z" />
        <Path d="M330 446 L364 456 A46 12 0 1 1 375 449 Z" />
        <Path d="M96 560 L132 572 A52 15 0 1 1 146 564 Z" />
        <Path d="M262 640 L304 656 A60 18 0 1 1 320 646 Z" />
        <Path d="M74 742 L120 760 A66 20 0 1 1 138 748 Z" />
      </G>
      <G transform="translate(190 396) scale(1.3)">
        <Ellipse cx={-7} cy={-3} rx={4} ry={8} fill="#E08FAE" transform="rotate(-52 -7 -3)" />
        <Ellipse cx={7} cy={-3} rx={4} ry={8} fill="#E08FAE" transform="rotate(52 7 -3)" />
        <Ellipse cx={-4} cy={-6} rx={4} ry={8} fill="#F2A7C0" transform="rotate(-24 -4 -6)" />
        <Ellipse cx={4} cy={-6} rx={4} ry={8} fill="#F2A7C0" transform="rotate(24 4 -6)" />
        <Ellipse cx={0} cy={-6} rx={3.8} ry={8} fill="#F8D3DE" />
      </G>
      <Path d="M8 844 Q10 560 16 372 M30 844 Q28 600 34 410 M-2 844 Q0 600 2 420 M368 844 Q382 660 378 520" stroke="#2F6B4A" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M16 372 V342 M34 410 V384 M378 520 V494" stroke="#7A5233" strokeWidth={8} strokeLinecap="round" />
      <Path d="M14 560 Q28 470 54 430 Q40 500 20 600 Z M4 560 Q-2 470 -14 430" fill="#3A7D55" />
      <Ellipse cx={301} cy={348} rx={88} ry={20} fill="none" stroke="#7FC4B4" strokeOpacity={0.26} strokeWidth={1.8} />
      <Ellipse cx={303} cy={347} rx={70} ry={15} fill="#0B2C33" opacity={0.6} />
      <Path d="M301 343 L346 355 A68 15 0 1 1 365 348 Z" fill="#24573E" />
      <Path d="M301 340 L346 352 A68 15 0 1 1 365 345 Z" fill="#418A5E" />
      <Path d="M301 340 L244 334 M301 340 L254 348 M301 340 L292 354 M301 340 L330 327 M301 340 L278 327" stroke="#2F6B4A" strokeWidth={1.6} strokeLinecap="round" />
      <G transform="scale(1.625)">
        <Fx kind="firefly">
          <Circle cx={42} cy={405} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={1300}>
          <Circle cx={204} cy={301} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={2600}>
          <Circle cx={138} cy={302} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly">
          <Circle cx={210} cy={221} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={1300}>
          <Circle cx={205} cy={240} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={2600}>
          <Circle cx={63} cy={232} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly">
          <Circle cx={27} cy={238} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={1300}>
          <Circle cx={171} cy={319} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={2600}>
          <Circle cx={187} cy={237} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly">
          <Circle cx={176} cy={411} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={1300}>
          <Circle cx={172} cy={321} r={2} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={2600}>
          <Circle cx={188} cy={289} r={2} fill="#F7F2A0" />
        </Fx>
      </G>
    </LayeredSvg>
  </View>
);

/** July 2027: WINGS LIKE EAGLES */
export const Jul2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs7" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#070D24" />
          <Stop offset="0.6" stopColor="#15214A" />
          <Stop offset="1" stopColor="#2E3A6A" />
        </LinearGradient>
        <LinearGradient id="hb7" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#33456F" />
          <Stop offset="0.5" stopColor="#1E2C50" />
          <Stop offset="1" stopColor="#141E38" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs7)" />
      <G transform="scale(1.625)">
        <Fx kind="twinkleSoft">
          <Circle cx={47} cy={288} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={13} cy={15} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={142} cy={79} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={231} cy={107} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={15} cy={136} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={82} cy={264} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={203} cy={308} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={74} cy={286} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={221} cy={75} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={197} cy={189} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={177} cy={306} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={219} cy={264} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={144} cy={85} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={231} cy={233} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={163} cy={10} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={52} cy={80} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={166} cy={69} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={91} cy={273} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={208} cy={62} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={71} cy={105} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={18} cy={58} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={151} cy={22} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={121} cy={174} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={185} cy={149} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={138} cy={281} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={137} cy={134} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={151} cy={111} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={43} cy={221} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={108} cy={234} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={26} cy={131} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={26} cy={116} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={208} cy={70} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={191} cy={337} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={44} cy={137} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={127} cy={120} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={109} cy={257} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={178} cy={122} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={188} cy={228} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={94} cy={223} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={99} cy={171} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={192} cy={195} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={94} cy={291} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={120} cy={17} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={92} cy={272} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={139} cy={40} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={209} cy={125} r={0.8} fill="#F2E9D8" />
        </Fx>
        {/* a shooting star: it flies along and is gone within a second, every four seconds */}
        <Sliding id="hshoot" from={[200, 40]} to={[150, 70]} dashes={[[-60, 0]]} width={2} stroke="#FFF1C4" dur={4000} stops={[0, 0.05, 0.25, 1]} way={[0, 24, 120, 120]} seen={[0, 1, 0, 0]} />
      </G>
      {/* far ridges, and the eagle's crag, which goes down out of sight */}
      <Path d="M0 448 L42 410 L76 434 L118 388 L164 436 L204 412 L260 452 V844 H0 Z" fill="#1B2950" />
      <Path d="M0 508 L54 462 L98 492 L150 452 L220 506 V844 H0 Z" fill="#16223F" />
      <G transform="translate(104 326) rotate(-9)">
        <Path d="M0 -9 Q4 -9 5 -4 Q20 -18 36 -17 Q52 -16 66 -6 L54 -8 L60 1 L47 -3 L51 6 L39 1 Q22 2 8 9 L7 19 L0 16 L-7 19 L-8 9 Q-22 2 -39 1 L-51 6 L-47 -3 L-60 1 L-54 -8 L-66 -6 Q-52 -16 -36 -17 Q-20 -18 -5 -4 Q-4 -9 0 -9 Z" fill="#6F83B6" />
        <Path d="M-3.6 -5 Q-4 -12 0 -12 Q4 -12 3.6 -5 L0 -1 Z M-7 19 L-6 12 H6 L7 19 L0 16 Z" fill="#DDE4F6" />
      </G>
      <Path d="M230 332 L242 356 L228 384 L204 398 L212 428 L192 466 L200 516 L168 586 L176 676 L144 756 L140 844 H390 V324 Z" fill="url(#hb7)" />
      <Path d="M230 332 L242 356 L228 384 L204 398 L244 392 L262 366 L264 342 Z M212 428 L192 466 L200 516 L232 488 L238 440 Z M168 586 L176 676 L216 640 L214 596 Z M144 756 L140 844 H184 L196 770 Z" fill="#4C6092" />
      <Path d="M264 342 L262 366 L244 392 L238 440 L232 488 L262 556 L292 470 L284 400 L302 346 Z" fill="#3A4D7C" />
      <Path d="M344 344 L328 410 L348 470 L330 560 L390 610 V340 Z" fill="#111A33" opacity={0.45} />
      <Path d="M236 342 Q262 352 290 350 Q320 356 350 348 L390 346 V362 Q340 370 300 364 Q262 366 240 354 Z" fill="#0B1228" opacity={0.45} />
      <Path d="M228 332 Q240 319 284 317 L390 311 V340 Q350 350 318 344 Q292 352 268 345 Q244 348 228 332 Z" fill="#3E6A5E" />
      <Path d="M198 397 Q216 388 238 400 Q218 408 198 397 Z" fill="#3E6A5E" />
      <Path d="M366 336 L370 320 L375 336 M380 334 L384 318 L388 333 M206 396 L208 384 M214 396 L218 386" stroke="#5A8A76" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <G transform="scale(1.625)">
        <Fx kind="firefly">
          <Circle cx={41} cy={413} r={1.6} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={1300}>
          <Circle cx={89} cy={385} r={1.6} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={2600}>
          <Circle cx={219} cy={403} r={1.6} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly">
          <Circle cx={89} cy={396} r={1.6} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={1300}>
          <Circle cx={128} cy={466} r={1.6} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly" delay={2600}>
          <Circle cx={86} cy={431} r={1.6} fill="#F7F2A0" />
        </Fx>
        <Fx kind="firefly">
          <Circle cx={58} cy={448} r={1.6} fill="#F7F2A0" />
        </Fx>
      </G>
    </LayeredSvg>
  </View>
);

/** August 2027: THE LORD IS MY SHEPHERD */
export const Aug2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs8" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3A2A5A" />
          <Stop offset="0.45" stopColor="#C9605A" />
          <Stop offset="0.8" stopColor="#F2A65A" />
          <Stop offset="1" stopColor="#F7D27A" />
        </LinearGradient>
        <LinearGradient id="hb8" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#A3AE5E" />
          <Stop offset="0.35" stopColor="#6E8B4E" />
          <Stop offset="1" stopColor="#5A7A3E" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs8)" />
      <G transform="scale(1.625)">
        <Fx kind="hDrift">
          <G fill="#F7C6A0" opacity={0.6}>
            <Ellipse cx={60} cy={152} rx={44} ry={8} />
            <Ellipse cx={190} cy={100} rx={40} ry={7} />
            <Ellipse cx={160} cy={200} rx={50} ry={8} />
          </G>
        </Fx>
      </G>
      {/* green pastures up to the shepherd's rock, with his staff beside it */}
      <Path d="M0 438 Q84 372 176 408 Q250 372 390 392 V844 H0 Z" fill="#5A4A6A" />
      <Path d="M0 470 Q86 432 240 462 V844 H0 Z" fill="#7C8F52" />
      <Path d="M0 490 C96 476 150 420 192 388 C226 362 262 352 300 350 Q350 348 390 352 V844 H0 Z" fill="url(#hb8)" />
      <Path d="M0 680 Q150 636 390 694 V844 H0 Z" fill="#4E6B38" />
      <Sheep at="translate(30 468) scale(-0.9 0.9)" />
      <Sheep at="translate(176 418) scale(1.15)" />
      <Sheep at="translate(352 462) scale(-1.3 1.3)" />
      <Sheep at="translate(110 612) scale(1.8)" />
      <Path d="M236 404 L246 284 Q248 266 234 266 Q222 267 224 280" stroke="#5A3A2A" strokeWidth={4.5} strokeLinecap="round" fill="none" />
      <Ellipse cx={302} cy={372} rx={74} ry={9} fill="#2F3F2A" opacity={0.42} />
      <Path d="M238 370 Q236 342 252 332 H350 Q366 342 368 372 Q300 384 238 370 Z" fill="#6A5A6E" />
      <Path d="M330 340 L356 334 Q368 346 368 372 Q350 377 334 378 Z" fill="#584A5E" />
      <Path d="M246 336 Q250 321 290 319 Q340 316 356 332 Q350 344 320 342 Q286 348 262 343 Q248 343 246 336 Z" fill="#9A8798" />
      <Path d="M229 409 L233 396 L239 409 M358 382 L364 368 L369 381 M214 462 L218 450 L224 462 M290 452 L294 440 L300 452" stroke="#55733A" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <G transform="scale(1.625)">
        <Fx kind="hBirds">
          <G>
            <Path d="M0 0 Q5 -5 10 0 Q15 -5 20 0" stroke="#3A2A3A" strokeWidth={1.5} fill="none" transform="translate(30 168)" />
            <Path d="M0 0 Q4 -4 8 0 Q12 -4 16 0" stroke="#3A2A3A" strokeWidth={1.4} fill="none" transform="translate(56 184)" />
          </G>
        </Fx>
      </G>
    </LayeredSvg>
  </View>
);

/** September 2027: TASTE AND SEE */
export const Sep2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs9" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6AA8B8" />
          <Stop offset="0.6" stopColor="#C9DDB0" />
          <Stop offset="1" stopColor="#F2E2B0" />
        </LinearGradient>
        <LinearGradient id="hb9" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#E2CB80" />
          <Stop offset="0.4" stopColor="#BFA258" />
          <Stop offset="1" stopColor="#C9B06A" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs9)" />
      {/* the orchard: one tree on the far side, and one on the terrace, over the crate */}
      <Path d="M49 520 V390" stroke="#6B4A2A" strokeWidth={13} />
      <Circle cx={49} cy={378} r={66} fill="#5E8B3E" />
      <Circle cx={12} cy={406} r={46} fill="#6E9B4E" />
      <Path d="M372 400 Q380 320 366 232" stroke="#6B4A2A" strokeWidth={14} fill="none" />
      <Circle cx={364} cy={196} r={62} fill="#5E8B3E" />
      <Circle cx={398} cy={240} r={42} fill="#6E9B4E" />
      <Circle cx={326} cy={222} r={36} fill="#6E9B4E" />
      <G fill="#F7A68A">
        <Circle cx={28} cy={360} r={9} />
        <Circle cx={74} cy={396} r={9} />
        <Circle cx={40} cy={420} r={8} />
        <Circle cx={340} cy={172} r={9} />
        <Circle cx={376} cy={214} r={9} />
        <Circle cx={320} cy={230} r={8} />
      </G>
      <Path d="M0 478 Q110 444 260 470 V844 H0 Z" fill="#DCC77E" />
      <Path d="M206 400 Q206 358 240 354 Q320 349 390 351 V396 L206 410 Z" fill="#E6D08A" />
      <Path d="M206 400 Q296 384 390 392 V432 L196 438 Z" fill="#A58B58" />
      <Path d="M96 478 Q120 438 196 434 Q290 420 390 430 V480 H96 Z" fill="#D6BD6E" />
      <Path d="M96 478 Q240 458 390 472 V520 L84 522 Z" fill="#96804F" />
      <Path d="M203 410 Q296 396 390 404 M200 422 Q290 408 390 417 M93 490 Q240 470 390 484 M89 502 Q240 482 390 497 M222 397 V408 M258 393 V404 M300 391 V402 M344 391 V402 M240 406 V417 M280 403 V413 M322 402 V412 M366 404 V415 M214 419 V431 M262 413 V424 M342 413 V424 M130 474 V486 M176 469 V481 M330 467 V479 M152 482 V495 M206 477 V489 M358 481 V493" stroke="#7C6840" strokeWidth={1.6} strokeOpacity={0.7} fill="none" />
      <Path d="M0 548 Q40 518 84 516 Q240 494 390 510 V844 H0 Z" fill="url(#hb9)" />
      <Path d="M0 690 Q150 646 390 700 V844 H0 Z" fill="#B0964E" />
      <G transform="translate(162 441) scale(1.2)">
        <Ellipse cx={16} cy={22} rx={20} ry={3.4} fill="#6E5A26" opacity={0.4} />
        <G fill="#F7A68A">
          <Circle cx={8} cy={-1} r={5.6} />
          <Circle cx={24} cy={-1} r={5.6} />
          <Circle cx={16} cy={-3} r={6} fill="#F9BFA6" />
        </G>
        <Path d="M0 0 H32 L28 22 H4 Z" fill="#8A5A3C" />
        <Path d="M1 7 H31 M2.4 14 H29.6" stroke="#6E4630" strokeWidth={1.4} />
      </G>
      <Ellipse cx={301} cy={372} rx={70} ry={8} fill="#5E4A1E" opacity={0.4} />
      <Path d="M258 320 H344 L356 339 H246 Z" fill="#D0A064" />
      <Path d="M254 326.5 H348 M250 333 H352" stroke="#A8763F" strokeWidth={1.6} />
      <Path d="M246 339 H356 V374 H246 Z" fill="#A8763F" />
      <Path d="M246 339 H356 V349 H246 Z M246 352 H356 V362 H246 Z M246 365 H356 V374 H246 Z" fill="#BF8C50" />
      <Path d="M252 339 V374 M350 339 V374" stroke="#8A5A3C" strokeWidth={6} />
      <G fill="#F7A68A">
        <Circle cx={372} cy={374} r={7.5} />
        <Circle cx={230} cy={378} r={7} />
      </G>
      <Path d="M372 367 Q375 358 386 360 Q382 369 372 367 Z M230 371 Q233 363 243 365 Q239 373 230 371 Z" fill="#5E8B3E" />
      <G transform="scale(1.625)">
        <G transform="translate(137 116)">
          <Fx kind="hLeaf" ox={0.0} oy={0.0}>
            <G>
              <Ellipse rx={3} ry={2} fill="#E8C462" />
            </G>
          </Fx>
        </G>
        <G transform="translate(132 53)">
          <Fx kind="hLeaf" delay={8000} ox={0.0} oy={0.0}>
            <G>
              <Ellipse rx={3} ry={2} fill="#E8C462" />
            </G>
          </Fx>
        </G>
        <G transform="translate(28 41)">
          <Fx kind="hLeaf" delay={7000} ox={0.0} oy={0.0}>
            <G>
              <Ellipse rx={3} ry={2} fill="#E8C462" />
            </G>
          </Fx>
        </G>
        <G transform="translate(20 16)">
          <Fx kind="hLeaf" delay={6000} ox={0.0} oy={0.0}>
            <G>
              <Ellipse rx={3} ry={2} fill="#E8C462" />
            </G>
          </Fx>
        </G>
        <G transform="translate(114 -12)">
          <Fx kind="hLeaf" delay={5000} ox={0.0} oy={0.0}>
            <G>
              <Ellipse rx={3} ry={2} fill="#E8C462" />
            </G>
          </Fx>
        </G>
        <G transform="translate(74 -26)">
          <Fx kind="hLeaf" delay={4000} ox={0.0} oy={0.0}>
            <G>
              <Ellipse rx={3} ry={2} fill="#E8C462" />
            </G>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

/** October 2027: NEW EVERY MORNING */
export const Oct2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs10" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2A2050" />
          <Stop offset="0.45" stopColor="#A04A50" />
          <Stop offset="0.8" stopColor="#F2934A" />
          <Stop offset="1" stopColor="#F7C86A" />
        </LinearGradient>
        <LinearGradient id="hb10" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#A65A30" />
          <Stop offset="0.4" stopColor="#7A3E22" />
          <Stop offset="1" stopColor="#7A3E22" />
        </LinearGradient>
        <RadialGradient id="hr10" gradientUnits="userSpaceOnUse" cx={90} cy={245} r={150}>
          <Stop offset="0.2" stopColor="#FFE2A0" stopOpacity={0.55} />
          <Stop offset="1" stopColor="#FFE2A0" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs10)" />
      <G transform="scale(1.625)">
        <Fx kind="hRays">
          <Path d="M90 245 L-16 184 L-4 164 Z M90 245 L28 116 L50 106 Z M90 245 L94 92 L116 94 Z M90 245 L162 120 L180 134 Z M90 245 L204 196 L210 214 Z" fill="url(#hr10)" />
        </Fx>
      </G>
      {/* the sun coming up over the far side, and a mown field that climbs to the bale */}
      <Circle cx={146} cy={398} r={44} fill="#FFD98A" />
      <Path d="M0 444 Q120 418 390 446 V844 H0 Z" fill="#6A3424" />
      <G transform="translate(38 470) scale(1.625)">
        <Path d="M0 0 L0 -70" stroke="#3A2214" strokeWidth={5} />
        <Circle cx={0} cy={-80} r={24} fill="#C9502E" />
        <Circle cx={-14} cy={-66} r={16} fill="#E8733A" />
      </G>
      <G transform="translate(206 376) scale(0.95)">
        <Path d="M0 0 L0 -60" stroke="#3A2214" strokeWidth={5} />
        <Circle cx={0} cy={-70} r={22} fill="#E8913A" />
        <Circle cx={12} cy={-58} r={14} fill="#C9502E" />
      </G>
      <Path d="M0 520 Q130 384 236 360 Q316 346 390 354 V844 H0 Z" fill="url(#hb10)" />
      <Path d="M250 370 Q112 440 0 590 M290 370 Q170 480 96 844 M318 372 Q254 500 226 844 M346 374 Q332 540 346 844 M372 374 Q392 460 440 600" stroke="#5A2E1E" strokeOpacity={0.55} strokeWidth={3.4} fill="none" />
      <Ellipse cx={301} cy={374} rx={74} ry={9} fill="#2A120C" opacity={0.45} />
      <Path d="M258 320 H344 L358 339 H244 Z" fill="#EBCB78" />
      <Rect x={244} y={338} width={114} height={37} rx={4} fill="#D2A64E" />
      <Path d="M252 348 H282 M292 352 H330 M262 358 H316 M324 362 H350 M250 367 H290 M300 369 H340" stroke="#B8893A" strokeWidth={2} strokeLinecap="round" />
      <Path d="M272 320 L266 339 V375 M330 320 L336 339 V375" stroke="#8E5A2A" strokeWidth={2.6} fill="none" />
      <Path d="M258 320 L253 313 M344 321 L349 314 M244 372 L236 378 M358 370 L367 376 M246 360 L238 363" stroke="#EBCB78" strokeWidth={2.2} strokeLinecap="round" />
      <G fill="#E8913A">
        <Path d="M372 384 L380 374 L388 384 L382 392 Z" fill="#C9502E" />
        <Path d="M192 436 L200 426 L208 436 L202 444 Z" />
        <Path d="M172 486 L179 477 L186 486 L181 493 Z" fill="#E8C462" />
        <Ellipse cx={100} cy={640} rx={9} ry={5} />
        <Ellipse cx={276} cy={660} rx={9} ry={5} fill="#C9502E" />
        <Ellipse cx={196} cy={720} rx={9} ry={5} />
      </G>
      <G transform="scale(1.625)">
        <G transform="translate(168 -8)">
          <Fx kind="hLeaf" ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(211 36)">
          <Fx kind="hLeaf" delay={8000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(27 26)">
          <Fx kind="hLeaf" delay={7000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(23 37)">
          <Fx kind="hLeaf" delay={6000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(226 1)">
          <Fx kind="hLeaf" delay={5000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(122 -28)">
          <Fx kind="hLeaf" delay={4000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(92 111)">
          <Fx kind="hLeaf" delay={3000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(112 38)">
          <Fx kind="hLeaf" delay={2000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(165 3)">
          <Fx kind="hLeaf" ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
        <G transform="translate(17 104)">
          <Fx kind="hLeaf" delay={8000} ox={0.0} oy={0.0}>
            <G>
              <Path d="M0 -4 Q4 0 0 4 Q-4 0 0 -4 Z" fill="#E8733A" />
            </G>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

/** November 2027: GIVE THANKS */
export const Nov2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs11" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1A1A30" />
          <Stop offset="0.55" stopColor="#3A2E48" />
          <Stop offset="1" stopColor="#6A4A44" />
        </LinearGradient>
        <LinearGradient id="hb11" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#855A38" />
          <Stop offset="0.4" stopColor="#5E3E28" />
          <Stop offset="1" stopColor="#6E4A2E" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs11)" />
      <G transform="scale(1.625)">
        <Fx kind="twinkleSoft">
          <Circle cx={189} cy={69} r={0.8} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={49} cy={75} r={0.8} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={54} cy={59} r={1.2} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={168} cy={86} r={1} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={82} cy={122} r={1} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={77} cy={96} r={0.8} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={72} cy={17} r={0.8} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={12} cy={195} r={1} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={139} cy={129} r={1} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={122} cy={35} r={1.6} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={176} cy={134} r={1.6} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={137} cy={86} r={1} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={66} cy={95} r={1} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={221} cy={188} r={1} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={111} cy={96} r={0.8} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={222} cy={41} r={0.8} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={26} cy={168} r={1.2} fill="#F7E3B5" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={118} cy={49} r={0.8} fill="#F7E3B5" />
        </Fx>
      </G>
      {/* the lit cabin across the valley, then the bank of fallen leaves under the crate */}
      <Path d="M0 458 Q110 426 250 444 L390 430 V844 H0 Z" fill="#3E2A26" />
      <G transform="translate(128 352) scale(1.1)">
        <Path d="M40 -10 V-32 H49 V-4 Z" fill="#2E1B12" />
        <Rect x={0} y={0} width={56} height={92} fill="#4A3020" />
        <Path d="M-8 2 L28 -26 L64 2 Z" fill="#2E1B12" />
        <Fx kind="hGlow">
          <Rect x={12} y={20} width={32} height={28} rx={2} fill="#F2C462" />
        </Fx>
        <Path d="M28 20 V48 M12 34 H44" stroke="#4A3020" strokeWidth={2.5} />
      </G>
      <Path d="M0 540 Q84 526 140 478 Q184 432 204 386 Q220 354 270 350 Q340 346 390 372 V844 H0 Z" fill="url(#hb11)" />
      <Path d="M0 690 Q150 648 390 702 V844 H0 Z" fill="#4E3220" />
      <G fill="#C9702E">
        <Ellipse cx={180} cy={470} rx={8} ry={3.6} />
        <Ellipse cx={226} cy={432} rx={7} ry={3.2} fill="#E8A24B" />
        <Ellipse cx={256} cy={470} rx={8} ry={3.6} fill="#A04A2A" />
        <Ellipse cx={340} cy={420} rx={8} ry={3.6} fill="#E8A24B" />
        <Ellipse cx={374} cy={446} rx={8} ry={3.6} />
        <Ellipse cx={120} cy={520} rx={8} ry={3.6} fill="#A04A2A" />
        <Ellipse cx={90} cy={620} rx={10} ry={5} fill="#E8A24B" />
        <Ellipse cx={250} cy={600} rx={10} ry={5} />
        <Ellipse cx={170} cy={730} rx={10} ry={5} />
        <Ellipse cx={320} cy={760} rx={10} ry={5} fill="#A04A2A" />
      </G>
      <Ellipse cx={301} cy={374} rx={74} ry={9} fill="#140B08" opacity={0.45} />
      <Rect x={250} y={336} width={102} height={39} rx={3} fill="#6B4A2A" />
      <Path d="M250 356 H352 M250 366 H352" stroke="#4A3020" strokeWidth={2} />
      <Path d="M258 320 H344 L358 339 V352 Q346 357 334 352 Q318 358 301 352 Q284 358 268 352 Q256 357 244 352 V339 Z" fill="#C9433A" />
      <Path d="M244 339 H358 V352 Q346 357 334 352 Q318 358 301 352 Q284 358 268 352 Q256 357 244 352 Z" fill="#A9352E" />
      <Path d="M274 320 L266 339 V353 M301 320 V353 M328 320 L336 339 V353 M251 329 H351 M244 346 H358" stroke="#F2C462" strokeWidth={1.5} opacity={0.6} fill="none" />
      <G transform="translate(226 386)">
        <Ellipse cx={0} cy={9} rx={18} ry={4} fill="#140B08" opacity={0.4} />
        <Ellipse cx={-7} cy={0} rx={8} ry={9} fill="#C9702E" />
        <Ellipse cx={7} cy={0} rx={8} ry={9} fill="#C9702E" />
        <Ellipse cx={0} cy={0} rx={7.5} ry={9.6} fill="#E8913A" />
        <Path d="M0 -9 Q0 -14 4 -15" stroke="#5E6B3A" strokeWidth={3} strokeLinecap="round" fill="none" />
      </G>
      <G transform="translate(370 384)">
        <Ellipse cx={2} cy={2} rx={13} ry={3} fill="#140B08" opacity={0.4} />
        <Rect x={-7} y={-12} width={14} height={14} rx={2} fill="#F3EBDD" />
        <Path d="M7 -9 Q12 -8 12 -4 Q12 0 7 -1" stroke="#F3EBDD" strokeWidth={2} fill="none" />
        <Fx kind="hSteam">
          <Path d="M-2 -16 Q-5 -20 -2 -24 M3 -16 Q0 -20 3 -24" stroke="#F3EBDD" strokeWidth={1.4} fill="none" opacity={0.6} />
        </Fx>
      </G>
      <G transform="scale(1.625)">
        <G transform="translate(27 67)">
          <Fx kind="hRise">
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#8FB4F2" opacity={0.7} />
            </G>
          </Fx>
        </G>
        <G transform="translate(228 99)">
          <Fx kind="hRise" delay={6000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#8FB4F2" opacity={0.7} />
            </G>
          </Fx>
        </G>
        <G transform="translate(177 42)">
          <Fx kind="hRise" delay={5000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#8FB4F2" opacity={0.7} />
            </G>
          </Fx>
        </G>
        <G transform="translate(159 32)">
          <Fx kind="hRise" delay={4000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#8FB4F2" opacity={0.7} />
            </G>
          </Fx>
        </G>
        <G transform="translate(183 45)">
          <Fx kind="hRise" delay={3000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#8FB4F2" opacity={0.7} />
            </G>
          </Fx>
        </G>
        <G transform="translate(17 87)">
          <Fx kind="hRise" delay={2000}>
            <G>
              <Path d="M0 4 C-5 0 -6 -3 -6 -4.5 A3 3 0 0 1 0 -5 A3 3 0 0 1 6 -4.5 C6 -3 5 0 0 4 Z" fill="#8FB4F2" opacity={0.7} />
            </G>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

/** December 2027: ADVENT · COME, EMMANUEL */
export const Dec2027Scene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="hs12" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#070B1E" />
          <Stop offset="0.6" stopColor="#14203E" />
          <Stop offset="1" stopColor="#26385A" />
        </LinearGradient>
        <LinearGradient id="hb12" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFDF4" />
          <Stop offset="0.35" stopColor="#C3D1E8" />
          <Stop offset="1" stopColor="#E6EEF8" />
        </LinearGradient>
        <RadialGradient id="hr12">
          <Stop offset="0.3" stopColor="#FFE9A8" stopOpacity={0.9} />
          <Stop offset="1" stopColor="#FFF1C4" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#hs12)" />
      <G transform="scale(1.625)">
        <Fx kind="twinkleSoft">
          <Circle cx={55} cy={88} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={122} cy={9} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={101} cy={176} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={70} cy={25} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={63} cy={190} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={8} cy={179} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={29} cy={251} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={136} cy={110} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={137} cy={10} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={75} cy={53} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={110} cy={29} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={13} cy={161} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={169} cy={127} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={157} cy={278} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={176} cy={207} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={192} cy={261} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={80} cy={82} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={219} cy={270} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={195} cy={266} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={142} cy={266} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={219} cy={125} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={15} cy={29} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={171} cy={192} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={104} cy={239} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={168} cy={17} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={133} cy={143} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={124} cy={43} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={176} cy={277} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={198} cy={250} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={215} cy={46} r={1.2} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={68} cy={113} r={1} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={197} cy={243} r={1.6} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={224} cy={203} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft">
          <Circle cx={130} cy={155} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={900}>
          <Circle cx={165} cy={109} r={0.8} fill="#F2E9D8" />
        </Fx>
        <Fx kind="twinkleSoft" delay={1800}>
          <Circle cx={161} cy={83} r={1.2} fill="#F2E9D8" />
        </Fx>
        <G transform="translate(200 84)">
          <Fx kind="hStarPulse" ox={0.0} oy={3.0}>
            <Path d="M0 -14 L2.6 -2.6 L14 0 L2.6 2.6 L0 20 L-2.6 2.6 L-14 0 L-2.6 -2.6 Z" fill="#FFF1C4" />
          </Fx>
        </G>
        <Fx kind="hBeam">
          <Path d="M200 98 L176 222 L224 222 Z" fill="#FFF1C4" />
        </Fx>
      </G>
      {/* the little town across the snow, and the hill the star stands over */}
      <Path d="M0 450 Q110 410 260 430 L390 430 V844 H0 Z" fill="#8FA3C8" />
      <G transform="translate(-30 -16)">
        <Path d="M132 444 V420 H150 V408 H166 V424 H176 V400 A10 10 0 0 1 196 400 V418 H208 V406 H226 V448 Z" fill="#1E2C50" />
        <Path d="M138 428 h5 v6 h-5 Z M156 415 h5 v6 h-5 Z M184 408 h4.4 v8 h-4.4 Z M180 428 h5 v6 h-5 Z M213 414 h5 v6 h-5 Z" fill="#F7D27A" />
      </G>
      <G transform="translate(36 458) scale(1.625)">
        <Ellipse cx={0} cy={6} rx={25} ry={3.4} fill="#4A5F90" opacity={0.5} />
        <Path d="M0 -56 L-12 -30 H12 Z M0 -42 L-17 -12 H17 Z M0 -26 L-21 6 H21 Z" fill="#2E5A4A" />
        <Path d="M0 -56 L-6 -43 Q-2 -46 0 -42 Q3 -46 6 -43 Z M-12 -30 Q-8 -33 -5 -29 Q0 -33 5 -29 Q9 -33 12 -30 L9 -36 H-9 Z" fill="#E6EEF8" />
        <Circle cx={-6} cy={-18} r={2} fill="#E8735F" />
        <Circle cx={8} cy={-12} r={2} fill="#F2C462" />
        <Circle cx={-9} cy={-1} r={2} fill="#F2C462" />
        <Circle cx={6} cy={0} r={2} fill="#E8735F" />
        <Circle cx={0} cy={-58} r={3} fill="#F2C462" />
      </G>
      <Path d="M0 530 Q76 508 128 470 Q176 426 200 384 Q220 352 280 349 Q350 348 390 358 V844 H0 Z" fill="url(#hb12)" />
      <Path d="M0 680 Q150 634 390 690 V844 H0 Z" fill="#F7FAFF" />
      <Ellipse cx={306} cy={380} rx={100} ry={24} fill="url(#hr12)" />
      <Ellipse cx={301} cy={376} rx={66} ry={8} fill="#4A5F90" opacity={0.5} />
      <Path d="M258 320 H344 L356 339 H246 Z" fill="#DB5A4E" />
      <Path d="M246 339 H356 V377 H246 Z" fill="#B93A33" />
      <Path d="M294 320 H308 L310 339 V377 H292 V339 Z" fill="#F2C462" />
      <Path d="M252 329.5 H350" stroke="#F2C462" strokeWidth={5} />
      <Rect x={338} y={360} width={38} height={26} rx={1.5} fill="#2E5A4A" />
      <Path d="M335 354 H379 V363 H335 Z" fill="#3F7560" />
      <Path d="M357 354 V386 M357 354 Q346 342 346 350 Q347 354 357 354 Q368 342 368 350 Q367 354 357 354" stroke="#F2F5FA" strokeWidth={3} fill="none" />
      <G transform="scale(1.625)">
        <G transform="translate(71 47)">
          <Fx kind="hSnow">
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(165 115)">
          <Fx kind="hSnow" delay={7000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(40 -27)">
          <Fx kind="hSnow" delay={6000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(129 -15)">
          <Fx kind="hSnow" delay={5000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(130 38)">
          <Fx kind="hSnow" delay={4000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(178 -5)">
          <Fx kind="hSnow" delay={3000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(183 25)">
          <Fx kind="hSnow" delay={2000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(178 95)">
          <Fx kind="hSnow" delay={1000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(80 102)">
          <Fx kind="hSnow">
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(79 88)">
          <Fx kind="hSnow" delay={7000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(125 89)">
          <Fx kind="hSnow" delay={6000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(202 0)">
          <Fx kind="hSnow" delay={5000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(234 110)">
          <Fx kind="hSnow" delay={4000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(57 49)">
          <Fx kind="hSnow" delay={3000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(27 91)">
          <Fx kind="hSnow" delay={2000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(10 44)">
          <Fx kind="hSnow" delay={1000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(123 -11)">
          <Fx kind="hSnow">
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(215 99)">
          <Fx kind="hSnow" delay={7000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(121 38)">
          <Fx kind="hSnow" delay={6000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(105 23)">
          <Fx kind="hSnow" delay={5000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(59 -11)">
          <Fx kind="hSnow" delay={4000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
        <G transform="translate(154 -7)">
          <Fx kind="hSnow" delay={3000}>
            <G>
              <Circle r={1.6} fill="#FFFFFF" />
            </G>
          </Fx>
        </G>
      </G>
    </LayeredSvg>
  </View>
);

export const MONTHLY_SCENES = {
  m2027jan: Jan2027Scene,
  m2027feb: Feb2027Scene,
  m2027mar: Mar2027Scene,
  m2027apr: Apr2027Scene,
  m2027may: May2027Scene,
  m2027jun: Jun2027Scene,
  m2027jul: Jul2027Scene,
  m2027aug: Aug2027Scene,
  m2027sep: Sep2027Scene,
  m2027oct: Oct2027Scene,
  m2027nov: Nov2027Scene,
  m2027dec: Dec2027Scene,
} as const;
