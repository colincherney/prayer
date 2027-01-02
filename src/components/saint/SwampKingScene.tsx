import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Circle, Defs, Ellipse, G, Image, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { LayeredSvg } from '@/components/pets/LayeredSvg';

import { DriftLayer, Star, Twinkles } from './SceneParticles';
import { driftReaches, SkyAndLand, starsReach } from './SkyAndLand';

// The Swamp King: a fen at dusk, where the Old King rises faintly out of the mire behind the hills. From the
// swamp-king design pack (dusk violet sky, gold #C9A35A, wisp blue #6FC3FF). The player's own companion stands on the
// mossy stump at the same spot as the other seasonal rooms (390x844 artboard, feet at 290, 318).
//
// Built like the winter scene: the sky and the land are still SVGs drawn once, no bigger than they need to be (SkyAndLand),
// and everything that moves (the mist, the stars, the wisps over the water, the fireflies) is a plain view moved
// natively, so nothing ever redraws them.

const OLD_KING = require('../../../assets/images/swamp-king/vesper-3-old-king.png');

const W = 390;
const H = 844;
const STARS: Star[] = [
  [30, 40, 1.2, 0], [96, 90, 1, 0.35], [160, 28, 1.3, 0.7], [214, 76, 1, 0.1], [268, 30, 1.2, 0.45],
  [336, 60, 1.3, 0.8], [372, 140, 1, 0.2], [20, 170, 1.1, 0.55], [130, 190, 1, 0.9], [350, 230, 1.1, 0.3],
].map(([x, y, r, phase]) => [x / W, y / H, r, phase] as Star);
// will-o'-the-wisps drifting over the water
const WISPS: Star[] = [
  [60, 520, 2.6, 0], [150, 545, 2.2, 0.4], [230, 515, 2.8, 0.75], [330, 560, 2.2, 0.2], [100, 600, 2, 0.6],
].map(([x, y, r, phase]) => [x / W, y / H, r, phase] as Star);
// fireflies in the reeds
const FIREFLIES: Star[] = [
  [40, 640, 1.8, 0.1], [120, 680, 1.6, 0.5], [210, 650, 1.8, 0.85], [300, 700, 1.6, 0.3], [360, 660, 1.8, 0.65],
].map(([x, y, r, phase]) => [x / W, y / H, r, phase] as Star);

/** A bare, crooked swamp tree. */
function DeadTree({ x, base, h, flip = 1 }: { x: number; base: number; h: number; flip?: number }) {
  const top = base - h;
  return (
    <Path
      d={`M${x} ${base} L${x} ${top} M${x} ${base - h * 0.55} L${x - 22 * flip} ${base - h * 0.85} M${x} ${base - h * 0.7} L${x + 18 * flip} ${base - h * 0.95}`}
      stroke="#141820"
      strokeWidth={5}
      strokeLinecap="round"
      fill="none"
    />
  );
}

/** A clump of reeds. */
function Reeds({ x, base }: { x: number; base: number }) {
  return (
    <Path
      d={`M${x} ${base} q-2 -22 -6 -34 M${x + 5} ${base} q1 -28 4 -40 M${x + 10} ${base} q3 -18 9 -28`}
      stroke="#2E3A2C"
      strokeWidth={2.5}
      strokeLinecap="round"
      fill="none"
    />
  );
}

function Sky() {
  return (
    <>
      <Defs>
        <LinearGradient id="skSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1E2033" />
          <Stop offset="0.38" stopColor="#3A3350" />
          <Stop offset="0.58" stopColor="#6A5260" />
          <Stop offset="0.7" stopColor="#8A6A5E" />
          <Stop offset="1" stopColor="#2A3040" />
        </LinearGradient>
        <RadialGradient id="skSun" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#E8B97A" stopOpacity={0.45} />
          <Stop offset="1" stopColor="#E8B97A" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={W} height={H} fill="url(#skSky)" />
      <Circle cx={200} cy={440} r={150} fill="url(#skSun)" />
    </>
  );
}

/** A band of mist whose lowest point is 60 below `y`. */
const Mist = React.memo(function Mist({ y, opacity }: { y: number; opacity: number }) {
  return (
    <LayeredSvg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} slice>
      <Path d={`M-40 ${y} C60 ${y - 26} 160 ${y + 16} 250 ${y - 10} C320 ${y - 30} 370 ${y} 430 ${y - 16} L430 ${y + 34} C350 ${y + 50} 260 ${y + 24} 170 ${y + 44} C90 ${y + 60} 20 ${y + 30} -40 ${y + 48} Z`} fill="#C9B8D8" opacity={opacity} />
    </LayeredSvg>
  );
});

/** Where the Old King's crown begins: nothing of the land is higher. */
const LAND_TOP = 236;
function Land() {
  return (
    <>
      <Defs>
        <LinearGradient id="skNear" x1="0.9" y1="0" x2="0.4" y2="0.5">
          <Stop offset="0" stopColor="#4C5C40" />
          <Stop offset="1" stopColor="#232E26" />
        </LinearGradient>
      </Defs>
      {/* the Old King rising out of the mire, faint, behind the hills */}
      <Image href={OLD_KING} x={-14} y={LAND_TOP} width={200} height={254} opacity={0.32} preserveAspectRatio="xMidYMax meet" />

      {/* hills */}
      <Polygon points="-30,500 80,380 200,500" fill="#3B3348" />
      <Polygon points="50,500 168,428 290,500" fill="#2E2A3C" />
      <DeadTree x={92} base={470} h={120} />

      {/* a bank of moss, which comes in from the right and rises out of the mire */}
      <DeadTree x={362} base={352} h={104} flip={-1} />
      <Path d="M390 348 C364 342 334 346 288 351 C238 356 214 378 198 418 C182 458 152 494 102 512 C66 524 30 528 0 530 L0 844 L390 844 Z" fill="url(#skNear)" />
      <Path d="M390 348 C364 342 334 346 288 351 C238 356 214 378 198 418 C188 442 174 464 154 482" stroke="#8FA878" strokeOpacity={0.4} strokeWidth={1.8} fill="none" />
      <Path d="M234 388q-1 -6 -6 -9M235 388q-1 -7 -3 -11M236 388q0 -8 1 -13M237 388q1 -7 4 -10M238 388q2 -5 7 -8 M350 380q-1 -6 -6 -9M351 380q-1 -7 -3 -11M352 380q0 -8 1 -13M353 380q1 -7 4 -10M354 380q2 -5 7 -8 M194 462q-1 -6 -6 -9M195 462q-1 -7 -3 -11M196 462q0 -8 1 -13M197 462q1 -7 4 -10M198 462q2 -5 7 -8" stroke="#6E8B5A" strokeWidth={1.1} strokeLinecap="round" fill="none" />

      {/* the mire: still water with lily pads */}
      <Rect y={492} width={W} height={90} fill="#2A3644" />
      <Rect y={492} width={W} height={4} fill="#8A7A7E" opacity={0.45} />
      <Ellipse cx={70} cy={540} rx={18} ry={5} fill="#3E6B4A" />
      <Ellipse cx={210} cy={560} rx={14} ry={4} fill="#3E6B4A" />
      <Circle cx={214} cy={557} r={3} fill="#F2B6C6" />
      <Ellipse cx={320} cy={530} rx={16} ry={4.5} fill="#3E6B4A" />

      {/* banks and reeds */}
      <Path d="M0 580 C100 560 190 586 270 568 C330 556 365 566 390 560 L390 844 L0 844 Z" fill="#2E3A2C" />
      <Path d="M0 690 C120 672 260 684 390 670 L390 844 L0 844 Z" fill="#253024" />
      <Path d="M0 760 C140 742 250 754 390 740 L390 844 L0 844 Z" fill="#1C251C" />
      <Reeds x={18} base={584} />
      <Reeds x={150} base={578} />
      <Reeds x={360} base={566} />

      {/* the mossy stump the companion stands on, with a little lantern */}
      <Path d="M244 359 C262 350 330 348 360 354 C340 367 278 369 244 359 Z" fill="#10160F" opacity={0.45} />
      <Path d="M253 318 L248 354 Q290 366 332 354 L327 318 Z" fill="#4A3A2C" />
      <Path d="M264 328 L262 356 M281 330 L280 359 M301 330 L302 359 M317 328 L319 356" stroke="#33271D" strokeWidth={2} strokeLinecap="round" />
      <Path d="M250 320 C250 306 268 304 290 304 C312 304 330 306 330 320 C330 328 322 328 318 325 C312 335 303 334 298 328 C290 334 281 333 276 327 C270 334 262 333 260 326 C254 329 250 326 250 320 Z" fill="#5E8A4E" />
      <Path d="M262 309 C274 306 306 306 318 309" stroke="#86AE6C" strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.7} />
      <G>
        <Rect x={340} y={332} width={14} height={22} rx={3} fill="#2A2A32" />
        <Circle cx={347} cy={343} r={5} fill="#6FC3FF" opacity={0.85} />
      </G>
    </>
  );
}

const BEHIND = [starsReach(STARS), driftReaches(300 + 60, 22)];

export const SwampKingScene: React.FC = () => (
  <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
    <SkyAndLand sky={<Sky />} land={<Land />} top={LAND_TOP} behind={BEHIND}>
      <Twinkles stars={STARS} />
      <DriftLayer reach={22} duration={30000} breathe={[0.5, 1]}>
        <Mist y={300} opacity={0.18} />
      </DriftLayer>
    </SkyAndLand>
    <View style={StyleSheet.absoluteFill}>
      <DriftLayer reach={-18} duration={24000} breathe={[0.4, 0.9]}>
        <Mist y={500} opacity={0.2} />
      </DriftLayer>
    </View>
    <Twinkles stars={WISPS} duration={3400} color="#6FC3FF" />
    <Twinkles stars={FIREFLIES} duration={2200} color="#F2D27A" />
  </View>
);
