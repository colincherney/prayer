import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Circle, Defs, G, Image, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { LayeredSvg } from '@/components/pets/LayeredSvg';

import { DriftLayer, Flake, SnowFall, Star, Twinkles } from './SceneParticles';
import { driftReaches, SkyAndLand, starsReach } from './SkyAndLand';

// The Long Winter: an arctic night under the aurora, where the Frost Lord rises over the mountains. Built from the
// winter-lord design pack (navy #0B1230 to #2C4A7A, aurora teal #5FE3C0, gold #E9C46A). The player's own companion
// stands on the ice rock at the same spot as the other seasonal rooms (390x844 artboard, feet at 290, 318).
//
// Built for speed: the sky and the land are still SVGs that are drawn once, no bigger than they need to be (SkyAndLand).
// Everything that moves (the aurora drifting, the stars, the snow) is a plain view moved natively, so nothing ever makes
// the illustration redraw.

const FROST_LORD = require('../../../assets/images/winter-lord/frost-3-lord.png');

const W = 390;
const H = 844;
// (none where the words stand on Home)
const STARS: Star[] = [
  [24, 34, 1.3, 0], [296, 108, 1.1, 0.35], [150, 30, 1.4, 0.7], [350, 184, 1, 0.1], [262, 22, 1.2, 0.45],
  [330, 64, 1.4, 0.8], [372, 138, 1, 0.2], [18, 180, 1.1, 0.55], [120, 210, 1, 0.9], [352, 250, 1.2, 0.3],
  [60, 300, 1, 0.65], [236, 150, 1.1, 0.15],
].map(([x, y, r, phase]) => [x / W, y / H, r, phase] as Star);
const SNOW: Flake[] = [
  [16, 2.2, 0], [64, 1.8, 0.125], [116, 2.4, 0.25], [166, 1.8, 0.375], [214, 2.2, 0.5], [262, 1.8, 0.625],
  [314, 2.4, 0.75], [366, 2, 0.875], [40, 1.6, 0.25], [140, 1.6, 0.625], [240, 1.6, 0], [340, 1.6, 0.875],
].map(([x, r, phase]) => [x / W, r, phase] as Flake);

/** A six-armed snowflake centred on (x, y). */
function Flake6({ x, y, r, opacity }: { x: number; y: number; r: number; opacity: number }) {
  const arms = [0, 60, 120].map(a => {
    const rad = (a * Math.PI) / 180;
    const dx = Math.cos(rad) * r;
    const dy = Math.sin(rad) * r;
    return `M${x - dx} ${y - dy} L${x + dx} ${y + dy}`;
  });
  return <Path d={arms.join(' ')} stroke="#DCEBFA" strokeOpacity={opacity} strokeWidth={1.6} strokeLinecap="round" />;
}

function Sky() {
  return (
    <>
      <Defs>
        <LinearGradient id="wsky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0B1230" />
          <Stop offset="0.45" stopColor="#18285A" />
          <Stop offset="0.66" stopColor="#2C4A7A" />
          <Stop offset="1" stopColor="#3A5A88" />
        </LinearGradient>
        <RadialGradient id="wglow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#5FE3C0" stopOpacity={0.22} />
          <Stop offset="1" stopColor="#5FE3C0" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={W} height={H} fill="url(#wsky)" />
      <Circle cx={90} cy={170} r={130} fill="url(#wglow)" />
    </>
  );
}

/** One aurora ribbon as a picture of its own (no bigger than the ribbon), so the whole ribbon can drift as a view. */
const Ribbon = React.memo(function Ribbon({ d, color, id, peak }: { d: string; color: string; id: string; peak: number }) {
  return (
    <LayeredSvg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} slice>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity={0} />
          <Stop offset="0.5" stopColor={color} stopOpacity={peak} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={d} fill={`url(#${id})`} />
    </LayeredSvg>
  );
});

/** Where the picture of the land begins: nothing of it is higher (the first of it is a snowflake). */
const LAND_TOP = 172;
function Land() {
  return (
    <>
      <Defs>
        <LinearGradient id="wfade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#18285A" stopOpacity={0} />
          <Stop offset="1" stopColor="#2C4A7A" stopOpacity={1} />
        </LinearGradient>
        <LinearGradient id="wnear" x1="0.95" y1="0" x2="0.4" y2="0.45">
          <Stop offset="0" stopColor="#DCE7F5" />
          <Stop offset="1" stopColor="#86A2CC" />
        </LinearGradient>
      </Defs>
      <Flake6 x={344} y={186} r={9} opacity={0.55} />
      <Flake6 x={30} y={252} r={7} opacity={0.4} />

      {/* the Winter Lord rising over the mountains, faint as a figure in the storm */}
      {/* (the image is 940x1400 with the full hat. No larger than this: on Home the day's verse ends right over it) */}
      <Image href={FROST_LORD} x={8} y={202} width={175} height={260} opacity={0.38} preserveAspectRatio="xMidYMax meet" />

      {/* mountains with snowcaps */}
      <Polygon points="-30,500 70,350 170,500" fill="#24396A" />
      <Polygon points="70,350 52,377 63,372 70,382 78,372 88,377" fill="#C9D9F0" />
      <Polygon points="74,500 174,408 274,500" fill="#2E4880" />
      <Polygon points="174,408 160,422 170,420 174,428 179,420 188,422" fill="#C9D9F0" />
      <Rect y={440} width={W} height={70} fill="url(#wfade)" />

      {/* snow hills */}
      <Path d="M0 500 C90 470 180 490 260 474 C320 462 360 478 390 470 L390 844 L0 844 Z" fill="#7F9CC6" />

      {/* a bank of snow, which comes in from the right */}
      <Path d="M390 340 C364 336 334 345 288 350 C238 355 214 376 198 410 C180 448 148 486 98 508 C64 522 30 528 0 530 L0 844 L390 844 Z" fill="url(#wnear)" />
      <Path d="M0 690 C120 672 260 684 390 670 L390 844 L0 844 Z" fill="#DCE7F5" />
      <Path d="M0 740 C140 722 250 734 390 720 L390 844 L0 844 Z" fill="#EAF1FA" />

      {/* the ice rock the companion stands on, with a crystal beside it */}
      <Path d="M244 358 C262 349 330 347 364 354 C344 366 278 368 244 358 Z" fill="#5F7FB2" opacity={0.6} />
      <Path d="M248 354 L254 322 L274 312 L308 312 L326 322 L334 354 Q292 364 248 354 Z" fill="#5C86BC" />
      <Path d="M254 322 L276 330 L271 359 Q258 357 248 354 Z" fill="#8DB6E0" />
      <Path d="M326 322 L306 330 L311 359 Q324 357 334 354 Z" fill="#456CA3" />
      <Path d="M250 321 C250 307 270 304 290 304 C312 304 330 307 330 321 C330 328 322 328 316 325 C308 334 300 332 294 327 C286 334 276 332 270 326 C262 331 250 329 250 321 Z" fill="#F2F7FD" />
      <Path d="M250 321 C250 329 262 331 270 326 C276 332 286 334 294 327 C300 332 308 334 316 325 C322 328 330 328 330 321" stroke="#BCD2EC" strokeWidth={2} fill="none" strokeLinecap="round" />
      <G>
        <Polygon points="348,352 340,332 348,304 356,332" fill="#9FDDF8" />
        <Polygon points="348,352 348,304 356,332" fill="#D6F2FF" />
        <Polygon points="360,352 355,338 360,324 365,338" fill="#9FDDF8" opacity={0.8} />
        <Path d="M336 356 Q350 346 372 351 L372 357 L336 359 Z" fill="#E6EEF8" />
      </G>
    </>
  );
}

// The lowest point of each ribbon below, and the stars.
const BEHIND = [driftReaches(240, 26), driftReaches(300, 24), starsReach(STARS)];

export const WinterLordScene: React.FC = () => (
  <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
    <SkyAndLand sky={<Sky />} land={<Land />} top={LAND_TOP} behind={BEHIND}>
      <DriftLayer reach={26} duration={28000}>
        <Ribbon id="wauroraA" color="#5FE3C0" peak={0.5}
          d="M-40 150 C40 90 130 170 210 120 C290 70 350 130 430 90 L430 160 C350 200 290 140 210 190 C130 240 40 160 -40 220 Z" />
      </DriftLayer>
      <DriftLayer reach={-24} duration={36000} breathe={[0.6, 1]}>
        <Ribbon id="wauroraB" color="#6E8BFF" peak={0.35}
          d="M-40 230 C60 190 150 250 240 210 C320 175 370 220 430 200 L430 250 C370 270 320 225 240 260 C150 300 60 240 -40 280 Z" />
      </DriftLayer>
      <Twinkles stars={STARS} />
    </SkyAndLand>
    <SnowFall flakes={SNOW} duration={10000} />
  </View>
);
