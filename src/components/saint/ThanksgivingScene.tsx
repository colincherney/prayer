'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { View } from 'react-native';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from 'react-native-svg';

import { LayeredSvg } from '@/components/pets/LayeredSvg';
import { Fx } from '@/components/pets/Fx';
import { markArt } from '@/components/pets/svgSplit';

// Give Thanks — a golden harvest evening: a low sun over rolling fields and a distant chapel, wheat swaying, birds
// heading south and leaves drifting down. Ported from the "Home · Thanksgiving" design (390x844 artboard), without
// its mascot: the player's own companion sits on the hay bale instead.

function Wheat({ stalks, heads, delay }: { stalks: string; heads: [number, number][]; delay: number }) {
  // each bunch sways about the bottom of its stalks
  const xs = heads.map(h => h[0]);
  const ox = (Math.min(...xs) + Math.max(...xs)) / 2;
  return (
    <Fx kind="sheaf" delay={delay} ox={ox} oy={790}>
      <Path d={stalks} stroke="#C9A24B" strokeWidth={2.4} strokeLinecap="round" />
      <G fill="#E8C462">
        {heads.map(([x, y]) => (
          <Ellipse key={`${x}-${y}`} cx={x} cy={y} rx={3.5} ry={8} />
        ))}
      </G>
    </Fx>
  );
}

export const ThanksgivingScene: React.FC = () => (
  <View style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none">
    <LayeredSvg width="100%" height="100%" viewBox="0 0 390 844" slice>
      <Defs>
        <LinearGradient id="tsky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#F3DDB2" />
          <Stop offset="0.42" stopColor="#EEC08E" />
          <Stop offset="0.6" stopColor="#E39A66" />
          <Stop offset="1" stopColor="#7A4428" />
        </LinearGradient>
        <RadialGradient id="tsun" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#FBE3A6" stopOpacity={0.85} />
          <Stop offset="1" stopColor="#FBE3A6" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="tnear" x1="0.9" y1="0" x2="0.4" y2="0.5">
          <Stop offset="0" stopColor="#D99A55" />
          <Stop offset="1" stopColor="#A4592F" />
        </LinearGradient>
      </Defs>
      <Rect width={390} height={844} fill="url(#tsky)" />
      <Fx kind="glowMoon">
        <Circle cx={200} cy={470} r={180} fill="url(#tsun)" />
      </Fx>
      <Circle cx={200} cy={470} r={60} fill="#FBE3A6" />

      {/* a skein of birds flying south */}
      <G transform="translate(0 196)">
        <Fx kind="birdsT">
          <G stroke="#6E4630" strokeWidth={2} fill="none" strokeLinecap="round">
            <Path d="M0 0 Q5 -6 10 0 Q15 -6 20 0" />
            <Path d="M18 -12 Q23 -18 28 -12 Q33 -18 38 -12" />
            <Path d="M18 12 Q23 6 28 12 Q33 6 38 12" />
            <Path d="M36 -24 Q41 -30 46 -24 Q51 -30 56 -24" />
            <Path d="M36 24 Q41 18 46 24 Q51 18 56 24" />
          </G>
        </Fx>
      </G>

      {/* far hill and the chapel */}
      <Path d="M0 480 C80 446 160 466 240 452 C310 440 350 458 390 450 L390 844 L0 844 Z" fill="#C9784A" />
      <G transform="translate(-168 10)">
        <G fill="#A85A3A">
          <Rect x={306} y={428} width={34} height={26} />
          <Polygon points="303,429 323,412 343,429" />
          <Rect x={318} y={394} width={10} height={22} />
          <Polygon points="317,395 323,378 329,395" />
        </G>
        <Path d="M323 364 L323 378 M318 369 L328 369" stroke="#A85A3A" strokeWidth={2.4} strokeLinecap="round" />
        <Fx kind="candle">
          <Rect x={320} y={435} width={6} height={10} rx={3} fill="#FBE3A6" />
        </Fx>
      </G>

      {/* fields */}
      <Path d="M0 560 C100 520 190 548 270 528 C330 514 365 528 390 522 L390 844 L0 844 Z" fill="#A85F38" />
      {/* the near field, which comes in from the right, mown in rows */}
      <Path d="M390 350 C366 344 334 346 286 351 C236 356 212 380 194 426 C176 470 140 516 86 542 C58 554 28 562 0 566 L0 844 L390 844 Z" fill="url(#tnear)" />
      <Path d="M390 388 C330 378 272 402 242 448 C216 490 176 538 96 574 M390 430 C338 424 296 446 270 486 C244 528 204 574 140 606 M390 474 C350 470 322 490 300 524 C278 560 246 600 196 634" stroke="#8A4A28" strokeOpacity={0.45} strokeWidth={2.4} strokeDasharray="9 7" strokeLinecap="round" fill="none" />
      <Path d="M0 700 C120 684 260 694 390 682 L390 844 L0 844 Z" fill="#6E3E24" />
      <Wheat stalks="M14 780 L18 712 M24 780 L26 708 M34 780 L32 714" heads={[[18, 706], [26, 702], [32, 708]]} delay={0} />
      <Wheat stalks="M48 790 L50 726 M58 790 L62 722" heads={[[50, 720], [62, 716]]} delay={1100} />
      <Wheat stalks="M352 790 L350 720 M362 790 L364 716 M372 790 L376 722" heads={[[350, 714], [364, 710], [376, 716]]} delay={2200} />

      {/* the hay bale the companion sits on, a pumpkin and a cornucopia */}
      <Path d="M232 358 C256 349 346 347 384 354 C356 367 258 369 232 358 Z" fill="#6E3A1E" opacity={0.4} />
      <Path d="M236 322 L250 308 H330 L344 322 V352 Q344 357 339 357 H241 Q236 357 236 352 Z" fill="#D9B25A" />
      <Path d="M236 323 L250 308 H330 L344 323 Z" fill="#EBCB7C" />
      <Path d="M240 332 H340 M240 346 H340" stroke="#C39A42" strokeWidth={1.6} strokeDasharray="14 5 8 4" />
      <Path d="M270 308 L262 322 V357 M310 308 L318 322 V357" stroke="#9A7430" strokeWidth={2.4} fill="none" />
      <Path d="M246 312 L238 308 M254 309 L250 302 M334 312 L342 307 M326 309 L331 302 M236 336 L230 333 M344 338 L350 334" stroke="#EBCB7C" strokeWidth={1.8} strokeLinecap="round" />
      <G transform="translate(356 346)">
        <Ellipse cx={-8} cy={0} rx={10} ry={12} fill="#C9672A" />
        <Ellipse cx={8} cy={0} rx={10} ry={12} fill="#C9672A" />
        <Ellipse cx={0} cy={0} rx={11} ry={13} fill="#E07E34" />
        <Rect x={-2} y={-17} width={4} height={6} fill="#4A2E1A" />
      </G>
      <G transform="translate(248 359)">
        <Path d="M-14 6 C-12 -10 6 -14 16 -4 C8 -8 -2 -6 -4 8 Z" fill="#C9A06A" stroke="#8A6A45" strokeWidth={1} />
        <Circle cx={-12} cy={4} r={4} fill="#C9433A" />
        <Circle cx={-18} cy={6} r={2.6} fill="#7A4E8A" />
        <Circle cx={-16} cy={2} r={2.6} fill="#7A4E8A" />
      </G>

      {/* a butterfly */}
      <G transform="translate(236 252)">
        <Fx kind="flutterH">
          <Fx kind="wingBeat" ox={6} oy={0}>
            <Ellipse cx={0} cy={0} rx={4.5} ry={6} fill="#8FC6A9" />
            <Ellipse cx={9} cy={0} rx={4.5} ry={6} fill="#9C84E8" />
          </Fx>
          <Path d="M4.5 -5 L4.5 6" stroke="#3A2A4A" strokeWidth={1.6} strokeLinecap="round" />
        </Fx>
      </G>

      {/* leaves drifting down */}
      <G>
        <Fx kind="leafFallH" ox={50} oy={-10}>
          <Ellipse cx={50} cy={-10} rx={6} ry={3.5} fill="#C9433A" />
        </Fx>
        <Fx kind="leafFallH" delay={2200} ox={170} oy={-10}>
          <Ellipse cx={170} cy={-10} rx={6} ry={3.5} fill="#E8913A" />
        </Fx>
        <Fx kind="leafFallH" delay={4400} ox={290} oy={-10}>
          <Ellipse cx={290} cy={-10} rx={6} ry={3.5} fill="#B8864A" />
        </Fx>
        <Fx kind="leafFallH" delay={6600} ox={370} oy={-10}>
          <Ellipse cx={370} cy={-10} rx={5} ry={3} fill="#C9433A" />
        </Fx>
      </G>
    </LayeredSvg>
  </View>
);

markArt(Wheat);
