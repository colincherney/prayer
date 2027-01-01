// The drawings of Ark Stack: the boat, the dove that carries everybody, clouds, swim rings, a splash, and the lovely
// things that go by every ten pals. Flat shapes in two or three tones with no outlines, in the colours every game is
// painted in (src/games/paint.ts). Nothing here moves: Scene.tsx moves whole drawings about, which costs next to nothing.

import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { mixColors, type Theme } from '@/components/saint/theme';

import { stream } from '../day';
import { BRIGHT, type Paint, paintFor } from '../paint';

export const HEART = 'M12 21 C5 15 2 11.5 2 8.5 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.5 C22 11.5 19 15 12 21 Z';
const BLUE = '#86B7DD';
const LILAC = '#B49BD3';
export const RING_COLORS = [BRIGHT.red, BRIGHT.gold, BRIGHT.mint, BLUE, LILAC] as const;

/** From the top of the screen, through the middle, to the foot of it. */
export type Sky = readonly [string, string, string];
export type Scenery = {
  paint: Paint;
  /** The sky at four heights: as the pile climbs, each gives way to the next, and the last to the first. */
  skies: readonly Sky[];
  hillFar: string;
  hillNear: string;
  snow: string;
  cloudShade: string;
  wind: string;
};

const DAY_SKIES: readonly Sky[] = [
  ['#B8DAE8', '#D8EAEE', '#F8EFDC'],
  ['#F6DDAA', '#FBE7C4', '#F8CFAE'],
  ['#DCC3DE', '#F0CFD6', '#F9D9C0'],
  ['#B4BCE0', '#CDC6E4', '#EBD3E4'],
];
const NIGHT_SKIES: readonly Sky[] = [
  ['#141F3D', '#1B2B4D', '#22305A'],
  ['#1A183F', '#272557', '#383470'],
  ['#25183F', '#3A2652', '#553A64'],
  ['#10263A', '#17384A', '#22505C'],
];

/** The colours of the sky and the hills in the theme the app is in: a day on the light ones, a night on the dark. */
export function sceneryFor(theme: Theme): Scenery {
  // (a room's page colour need not be six plain digits)
  const page = /^#[0-9a-f]{6}$/i.test(theme.bg) ? theme.bg : theme.isDark ? '#171233' : '#F5EFE6';
  // everything far off leans a little toward the page, so that the sky belongs to the look the app has on
  const lean = (color: string) => mixColors(color, page, 0.16);
  const paint = paintFor(theme.isDark);
  return {
    paint,
    skies: (theme.isDark ? NIGHT_SKIES : DAY_SKIES).map(([a, b, c]) => [lean(a), lean(b), lean(c)] as const),
    hillFar: lean(theme.isDark ? '#33497A' : '#C6DADB'),
    hillNear: lean(theme.isDark ? paint.grassFar : '#C3D2B8'),
    snow: lean(theme.isDark ? '#5D74A3' : '#E3EDED'),
    cloudShade: lean(theme.isDark ? '#213056' : '#D9E8EB'),
    wind: lean(theme.isDark ? '#A9CBD3' : '#7BA6BA'),
  };
}

/** By lamplight or by day the boat is the same: there is a lamp on it somewhere. */
const SHIP = paintFor(false);

/**
 * The boat, 200 wide: the little cousin of the ark in Two by Two. Its roof, where the pals stand, is 6 down from the top,
 * and the water meets it 68 down. `night`: lamplight in the windows.
 */
export const BOAT = { w: 200, h: 104, roof: 6 };
export const Boat = memo(function Boat({ width, night }: { width: number; night: boolean }) {
  return (
    <Svg width={width} height={(width * BOAT.h) / BOAT.w} viewBox={`0 0 ${BOAT.w} ${BOAT.h}`}>
      {/* the flag at the back: it shows how far she leans */}
      <Path d="M16 42 V7.5" stroke={SHIP.trunk} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M17 7.5 C24 5.5 28 10.5 36 9.5 C33 12.5 33 14.5 35 18 C28 18.5 24 14.5 17 17.5 Z" fill={BRIGHT.red} />
      {/* the rail, behind the house */}
      <Path d="M31 34.6 V47 M45 37.6 V50 M155 37.6 V50 M169 34.6 V47 M183 29 V41" stroke={SHIP.woodShade} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M14.6 27.6 C28 35 42 38 60 38 M140 38 C158 38 172 35 185.4 27.6" stroke={SHIP.woodLight} strokeWidth={3.2} strokeLinecap="round" fill="none" />
      {/* the little house */}
      <Rect x={58} y={20} width={84} height={34} fill={SHIP.wall} />
      <Path d="M118 20 H142 V54 H118 Z" fill={SHIP.wallShade} opacity={0.5} />
      <Path d="M68 22 V54 M84 22 V54 M116 22 V54 M132 22 V54" stroke={SHIP.wallShade} strokeWidth={1.5} />
      <Path d="M91 54 V38.4 Q91 29.6 100 29.6 Q109 29.6 109 38.4 V54 Z" fill={SHIP.trunk} />
      <G transform="translate(95.3 34.4) scale(0.39)"><Path d={HEART} fill={BRIGHT.gold} /></G>
      {[76, 124].map(x => <Circle key={x} cx={x} cy={35.4} r={6.9} fill={night ? '#FFD98A' : SHIP.hole} stroke={SHIP.woodLight} strokeWidth={2.4} />)}
      {/* the roof: a flat ridge, made for standing on */}
      <Path d="M44.4 20 L53 8.2 Q54.6 6 57.4 6 H142.6 Q145.4 6 147 8.2 L155.6 20 Q158 24.4 153 24.4 H47 Q42 24.4 44.4 20 Z" fill={SHIP.roof} />
      <Path d="M57 7.7 H143" stroke={SHIP.roofLight} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M55 17 q4.5 3.4 9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0 t9 0" stroke={SHIP.roofShade} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      {/* the hull */}
      <Path d="M5 32 C16 44 30 49 48 49 H152 C170 49 184 44 195 32 C196 68 172 100 140 100 H60 C28 100 4 68 5 32 Z" fill={SHIP.wood} />
      <Path d="M193.6 44 C190 74 168 92 134 92 H62 C46 92 32 87 21.4 78.6 C31 92 45 100 60 100 H140 C170 100 192.6 71.8 193.6 44 Z" fill={SHIP.woodShade} />
      <Path d="M9 52 Q40 62 100 62 Q160 62 191 52 M14 65.5 Q46 73.5 100 73.5 Q154 73.5 186 65.5" stroke={SHIP.woodLine} strokeWidth={1.6} strokeLinecap="round" opacity={0.5} fill="none" />
      <Path d="M5 32 C16 44 30 49 48 49 H152 C170 49 184 44 195 32" stroke={SHIP.woodLight} strokeWidth={6.5} fill="none" strokeLinecap="round" />
    </Svg>
  );
});

const DOWN = '#FFFFFF';
const DOWN_SHADE = '#DED7CA';

/** The dove, 72 wide, facing right, without its wings. Its feet are at (34, 42). */
export const DOVE = { w: 72, h: 46, footX: 34, footY: 42, wingX: 34, wingY: 24 };
export const DoveBody = memo(function DoveBody({ width, cap }: { width: number; cap: string }) {
  return (
    <Svg width={width} height={(width * DOVE.h) / DOVE.w} viewBox={`0 0 ${DOVE.w} ${DOVE.h}`}>
      <Path d="M20 27 L4 19 L8.4 27.4 L3.4 35 L20 32 Z" fill={DOWN_SHADE} stroke={DOWN_SHADE} strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M31 36 V41.5 M38 36 V41.5" stroke={BRIGHT.beak} strokeWidth={2.2} strokeLinecap="round" />
      <Ellipse cx={34} cy={28} rx={19} ry={11.5} fill={DOWN} />
      <Path d="M52 32.4 C47 38 40 39.8 32 39.4 C24 39 18 36 15.8 31.5 C24 36.4 40 37 52 32.4 Z" fill={DOWN_SHADE} />
      <Circle cx={52} cy={19} r={9.5} fill={DOWN} />
      <Path d="M60.4 17.8 L67.5 20.6 L60.4 23.4 Z" fill={BRIGHT.beak} />
      <Circle cx={55} cy={17.6} r={1.9} fill={BRIGHT.ink} />
      <Circle cx={51.5} cy={22.8} r={2.4} fill={BRIGHT.coral} opacity={0.6} />
      {/* the captain's cap */}
      <Path d="M43.6 12.4 C42.6 5.5 47.5 2.8 53 3.4 C58 4 60.8 7 60.2 11.4 Z" fill={BRIGHT.cream} />
      <Path d="M43.6 11.6 C49 9.4 55 9.2 60.2 11 L62.6 12.4 Q63.4 13.8 61.8 13.8 C56 12.8 50 13.2 45 15 Q43 15.4 43.6 11.6 Z" fill={cap} />
      <Circle cx={54.4} cy={7.4} r={1.5} fill={BRIGHT.gold} />
    </Svg>
  );
});

/** One wing, up and back from where it joins. The far one is in the shade. */
export const WING = { w: 40, h: 44, joinX: 29, joinY: 39 };
export const Wing = memo(function Wing({ width, far }: { width: number; far?: boolean }) {
  return (
    <Svg width={width} height={(width * WING.h) / WING.w} viewBox={`0 0 ${WING.w} ${WING.h}`}>
      <Path d="M36 40 C38 22 27 8 6 2 Q3.6 2 4.6 4.4 Q7.6 9 7 13.4 Q9.6 15 10.8 20.4 Q13.6 22.4 14.6 27.8 C17 30.6 19.6 36 23 42 C28 45 34 44 36 40 Z" fill={far ? DOWN_SHADE : DOWN} />
      <Path d="M13 15 C20 19 26 25 30 35 M17 23 C21.5 26.5 25 31 27 37" stroke={far ? '#CCC3B3' : DOWN_SHADE} strokeWidth={1.5} strokeLinecap="round" fill="none" />
    </Svg>
  );
});

/** The string and the bow everybody is carried by: 24 wide, tied at the top, with the bow at the foot. */
export const CORD = { w: 24, h: 26 };
export const Cord = memo(function Cord({ width, paint }: { width: number; paint: Paint }) {
  return (
    <Svg width={width} height={(width * CORD.h) / CORD.w} viewBox={`0 0 ${CORD.w} ${CORD.h}`}>
      <Path d="M12 0 V18" stroke={paint.woodShade} strokeWidth={1.7} strokeLinecap="round" />
      <Path d="M12 19 C7 12.5 1.5 12.5 2 18 C2.5 23.5 8 22.5 12 19 Z M12 19 C17 12.5 22.5 12.5 22 18 C21.5 23.5 16 22.5 12 19 Z" fill={BRIGHT.red} />
      <Circle cx={12} cy={18.8} r={2.7} fill={BRIGHT.coral} />
    </Svg>
  );
});

/** A cloud, 120 wide, in the shade along its foot. */
export const Cloud = memo(function Cloud({ width, color, shade }: { width: number; color: string; shade: string }) {
  return (
    <Svg width={width} height={(width * 52) / 120} viewBox="0 0 120 52">
      <Path d="M18 48 C4 48 2 32 16 30 C16 16 34 12 42 21 C48 4 74 4 80 20 C92 12 106 20 104 32 C118 34 116 48 102 48 Z" fill={color} />
      <Path d="M18 48 C8 48 5 41 8 36 C18 42 30 36 44 39 C60 43 74 36 88 39 C97 41 106 38 112.5 37 C114 43 110 48 102 48 Z" fill={shade} />
    </Svg>
  );
});

/** A night's worth of stars on a piece one wide and one high, worked out once: the faint ones, and the few bright ones. */
const SPECKS = (() => {
  const next = stream(12);
  return Array.from({ length: 46 }, (_, i) => ({ x: next(), y: next(), bright: i % 4 === 0 }));
})();
/** They are two paths, not one drawing each: dots on a round-ended line that goes nowhere. */
export const Stars = memo(function Stars({ width, height, color }: { width: number; height: number; color: string }) {
  const dots = (bright: boolean) => SPECKS.filter(s => s.bright === bright).map(s => `M${(s.x * width).toFixed(1)} ${(s.y * height).toFixed(1)}h0.01`).join('');
  return (
    <Svg width={width} height={height}>
      <Path d={dots(false)} stroke={color} strokeOpacity={0.5} strokeWidth={1.9} strokeLinecap="round" />
      <Path d={dots(true)} stroke={color} strokeOpacity={0.9} strokeWidth={2.8} strokeLinecap="round" />
    </Svg>
  );
});

/** A gust of wind, 190 wide, blowing to the right. */
export const GUST = { w: 190, h: 76 };
export const Gust = memo(function Gust({ width, color }: { width: number; color: string }) {
  return (
    <Svg width={width} height={(width * GUST.h) / GUST.w} viewBox={`0 0 ${GUST.w} ${GUST.h}`}>
      <Path d="M44 29 C74 25 106 31 138 28 C156 26 160 9 147 6.5 C137 5 134 16 142 18.5 M6 42 C52 47 112 38 168 42 C187 44 191 60 177 62.5 C168 64 165 54 172 51 M62 57 C80 54 98 58 116 56 C131 56 134 70 123 71.5 C116 72 114 65 119 63" stroke={color} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
});

/** What gives the light: the sun by day and a crescent moon by night, 88 wide, with its middle in the middle. */
export const SkyLight = memo(function SkyLight({ width, color, night }: { width: number; color: string; night: boolean }) {
  return (
    <Svg width={width} height={width} viewBox="0 0 88 88" style={{ position: 'absolute', left: -width / 2, top: -width / 2 }}>
      {night ? (
        <>
          <Path d="M50 18 C34 18 22 30 22 45 C22 60 34 71 49 71 C58 71 65 67 69.4 61 Q70.6 58.6 68 58.8 C54 59.6 44.4 51 44.4 39 C44.4 31 48 25 53.4 21 Q55 18.4 50 18 Z" fill={color} />
          <Path d="M49 71 C58 71 65 67 69.4 61 Q70.6 58.6 68 58.8 C54 59.6 44.4 51 44.4 39 C44.4 31 48 25 53.4 21 Q54.6 19 52.4 18.4 C43 22 37.4 30 37.4 40 C37.4 53 47 63.6 60.6 66.4 C57.4 69.4 53.4 71 49 71 Z" fill="#E6CD92" />
        </>
      ) : (
        <>
          <Circle cx={44} cy={44} r={43} fill={color} opacity={0.3} />
          <Circle cx={44} cy={44} r={27} fill={color} />
        </>
      )}
    </Svg>
  );
});

/** Hills a long way off, and one that could be Ararat. 360 wide, standing on its lower edge. */
export const Hills = memo(function Hills({ width, scenery }: { width: number; scenery: Scenery }) {
  return (
    <Svg width={width} height={(width * 74) / 360} viewBox="0 0 360 74" preserveAspectRatio="none">
      <Path d="M210 74 L266 16 Q276 7 286 16 L350 74 Z" fill={scenery.hillFar} />
      <Path d="M254 28.6 L266 16 Q276 7 286 16 L299.6 28.3 Q296 33.4 290.5 29.5 Q284 37 277 29.5 Q269 37 263 30 Q257.5 34 254 28.6 Z" fill={scenery.snow} />
      <Path d="M0 74 V50 Q34 30 78 46 Q118 60 150 74 Z" fill={scenery.hillFar} />
      <Path d="M0 74 V62 Q46 46 100 62 Q126 69 150 74 Z M262 74 Q312 50 360 58 V74 Z" fill={scenery.hillNear} />
      {/* air, because they are so far off */}
      <Path d="M0 74 V58 Q90 50 180 57 T360 56 V74 Z" fill={scenery.skies[0][2]} opacity={0.45} />
    </Svg>
  );
});

/**
 * The top edge of a stretch of sea, 20 high and `across` wide. One wave is `long`, and `up` from its foot to its crest.
 * Now and then there is light on a crest.
 */
export const Waves = memo(function Waves({ width, height, across, long, up, color, foam }: { width: number; height: number; across: number; long: number; up: number; color: string; foam: string }) {
  let edge = 'M0 9';
  let light = '';
  const low = 11.4 - 0.27 * up;
  for (let x = 0, i = 0; x < across; x += long, i++) {
    edge += ` q${long / 4} ${-up} ${long / 2} 0 t${long / 2} 0`;
    if (i % 2 === 0) light += `M${x + long * 0.08} ${low} q${long * 0.17} ${-0.46 * up} ${long * 0.34} 0 `;
  }
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${across} 20`} preserveAspectRatio="none">
      <Path d={`${edge} V20 H0 Z`} fill={color} />
      <Path d={light} stroke={foam} strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
});

/** Strokes of light on the water: from the middle of the boat, how far to the side, how far down, and how long. */
const GLINTS = [[-132, 32, 24], [-120, 66, 20], [62, 46, 18], [-62, 150, 26], [-20, 92, 22], [-122, 196, 26], [30, 210, 28], [134, 226, 22]] as const;
/** And broken up under the sun or the moon: nearer, and so longer. */
const PATH = [[2, 18, 7], [-7, 24, 12], [8, 30, 9], [-1, 38, 22], [-16, 47, 9], [12, 50, 16], [-4, 62, 30], [21, 69, 11]] as const;
const strokes = (list: readonly (readonly [number, number, number])[], x: number) => list.map(([dx, y, w]) => `M${x + dx - w / 2} ${y} h${w}`).join(' ');
/** All of them, on a piece `across` wide and 240 high. `under` is where the light stands, from the left. */
export const Light = memo(function Light({ width, across, under, paint }: { width: number; across: number; under: number; paint: Paint }) {
  return (
    <Svg width={width} height={(width * 240) / across} viewBox={`0 0 ${across} 240`}>
      <Path d={strokes(GLINTS, across / 2)} stroke={paint.foam} strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />
      <Path d={strokes(PATH, under)} stroke={paint.light} strokeOpacity={0.5} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
});

/** Half of a swim ring, 76 wide: the far half goes behind whoever is in it, the near half in front. */
export const RING = { w: 76, h: 17 };
export const Ring = memo(function Ring({ width, color, near }: { width: number; color: string; near?: boolean }) {
  return (
    <Svg width={width} height={(width * RING.h) / RING.w} viewBox={near ? `0 ${RING.h} ${RING.w} ${RING.h}` : `0 0 ${RING.w} ${RING.h}`}>
      <Ellipse cx={38} cy={RING.h} rx={31} ry={10} fill="none" stroke={near ? color : mixColors(color, '#3A2616', 0.16)} strokeWidth={12} />
      <Ellipse cx={38} cy={RING.h} rx={31} ry={10} fill="none" stroke={near ? BRIGHT.cream : BRIGHT.creamShade} strokeWidth={12} strokeDasharray="17 21.2" strokeDashoffset={8} />
    </Svg>
  );
});

/** Water jumping up, 96 wide, standing on its lower edge: every drop is round. */
export const SPLASH = { w: 96, h: 64 };
export const Splash = memo(function Splash({ width, paint }: { width: number; paint: Paint }) {
  return (
    <Svg width={width} height={(width * SPLASH.h) / SPLASH.w} viewBox={`0 0 ${SPLASH.w} ${SPLASH.h}`}>
      <Path d="M20 64 C18 54 14 48 9 44 Q4 38.5 11 38 C22 38.5 30 45 34 54 C34 42 37 30 42 21 Q46 14 50 21 C55 30 59 42 60 54 C65 45 74 38.5 85 38 Q92 38.5 87 44 C82 48 78 54 76 64 Z" fill={paint.foam} />
      <Path d="M31 64 C30 57 28 53.5 25 51 Q23 47.5 27 48 C34 49 38.5 53 40.5 58 C41.5 49 43 42.5 45 38.5 Q47 35 49 38.5 C52 44 54.5 51 56 58 C59 52.5 64 49 70 48.2 Q74 48 71.5 51.3 C68.5 54 66.5 57.5 66 64 Z" fill={paint.water} />
      <Circle cx={15} cy={24} r={4.2} fill={paint.foam} />
      <Circle cx={29} cy={12} r={3.2} fill={paint.foam} />
      <Circle cx={66} cy={9} r={4.2} fill={paint.foam} />
      <Circle cx={82} cy={24} r={3.2} fill={paint.foam} />
    </Svg>
  );
});

/* ------------------------------ what goes by, every ten pals ------------------------------ */

type Goes = { paint: Paint };

const BOWS = ['#E58C7C', BRIGHT.gold, BRIGHT.mint, BLUE, LILAC];

/** 320 x 176. */
function Rainbow({ paint }: Goes) {
  return (
    <>
      {BOWS.map((c, i) => (
        <Path key={c} d={`M${26 + i * 12} 168 A${134 - i * 12} ${134 - i * 12} 0 0 1 ${294 - i * 12} 168`} stroke={c} strokeWidth={12.5} fill="none" />
      ))}
      <G fill={paint.cloud}>
        <Circle cx={30} cy={156} r={16} />
        <Circle cx={54} cy={148} r={20} />
        <Circle cx={78} cy={158} r={15} />
        <Rect x={16} y={156} width={76} height={18} rx={9} />
        <Circle cx={244} cy={158} r={14} />
        <Circle cx={268} cy={148} r={19} />
        <Circle cx={292} cy={157} r={15} />
        <Rect x={231} y={157} width={74} height={17} rx={8.5} />
      </G>
    </>
  );
}

function FarDove({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M9 23 L1.6 17.6 L3 23 L1.6 28 L10 26 Z" fill={DOWN_SHADE} stroke={DOWN_SHADE} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M21 23 C21 13 15 5.5 8 3 Q5.4 2.8 7 5 C11 11 11 17 12.5 24 Z" fill={DOWN_SHADE} />
      <Ellipse cx={20} cy={24} rx={12} ry={6.6} fill={DOWN} />
      <Circle cx={31} cy={19} r={5.6} fill={DOWN} />
      <Path d="M36 18 L41 19.8 L36 21.4 Z" fill={BRIGHT.beak} />
      <Circle cx={32.4} cy={18} r={1.2} fill={BRIGHT.ink} />
      <Path d="M25 25 C28.5 13 25 4 18.5 -1 Q16 -2 16.8 1 C18.6 8 15.5 16 14.5 25.5 Z" fill={DOWN} stroke={DOWN_SHADE} strokeWidth={0.8} />
    </G>
  );
}

/** 250 x 130: five of them, in step. */
function Flock() {
  return (
    <>
      <FarDove x={204} y={50} />
      <FarDove x={152} y={22} s={0.9} />
      <FarDove x={146} y={84} s={0.92} />
      <FarDove x={96} y={6} s={0.8} />
      <FarDove x={86} y={102} s={0.82} />
      {/* and one who was told the wrong day */}
      <FarDove x={6} y={58} s={0.72} />
    </>
  );
}

/** 190 x 200: a whale who came up to see. */
function Whale({ paint }: Goes) {
  return (
    <>
      <Path d="M62 104 C60 80 48 66 33 63 Q29 59 35 57.5 C48 56 60 61 68 71 C70 58 82 48 97 50 Q102 52.5 97 55.5 C86 62 78 76 78 104 Z" fill={paint.foam} />
      <Circle cx={23} cy={76} r={5} fill={paint.foam} />
      <Circle cx={50} cy={42} r={5.5} fill={paint.foam} />
      <Circle cx={82} cy={33} r={4.5} fill={paint.foam} />
      <Circle cx={109} cy={66} r={5} fill={paint.foam} />
      <Path d="M8 150 C8 116 40 100 76 102 C112 104 134 122 144 140 C146 128 141 120 136 114 Q134 110 140 110 C152 111 160 117 164 125 C168 116 176 111 186 111 Q191 112 188 117 C184 128 177 135 170 138 C166 168 128 192 78 192 C34 192 8 178 8 150 Z" fill="#66B4DC" />
      <Path d="M170 138 C166 168 128 192 78 192 C60 192 44 188 31 181.5 C80 186 134 176 150 138 Q160 140.5 170 138 Z" fill="#3F8CB5" />
      <Path d="M10 158 C30 166 64 168 94 160 C112 155 124 160 128 174 C114 186 98 192 78 192 C38 192 13 180 10 158 Z" fill="#E4F1F6" />
      <Path d="M38 171 Q46 182 57 187 M60 171 Q68 181 79 186 M82 168 Q90 178 101 183" stroke="#B9D6E2" strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Circle cx={42} cy={142} r={4.6} fill={BRIGHT.ink} />
      <Circle cx={43.6} cy={140.4} r={1.5} fill={BRIGHT.cream} />
      <Circle cx={55} cy={152} r={5.4} fill={BRIGHT.coral} opacity={0.6} />
      <Path d="M19 153 Q29 162 40 156.5" stroke={BRIGHT.ink} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Path d="M82 166 C88 179 102 185 113 180.5 Q117 178 114 174 C108 166 96 161 82 166 Z" fill="#3F8CB5" />
    </>
  );
}

/** 150 x 170: the moon, half asleep. */
function Moon() {
  return (
    <>
      <Path d="M98 8 C44 8 10 42 10 87 C10 130 44 162 90 162 C112 162 128 156 140 145 Q145 139 137 139 C100 138 76 116 76 84 C76 52 90 30 110 19 Q116 9 98 8 Z" fill="#F4E3B5" />
      <Path d="M137 139 C100 138 76 116 76 84 C76 52 90 30 110 19 Q114 13 108 10 C82 20 62 48 62 86 C62 122 88 150 126 153.5 Q134 150.5 140 145 Q145 139 137 139 Z" fill="#E6CD92" />
      <Circle cx={38} cy={124} r={6.5} fill="#E6CD92" />
      <Circle cx={60} cy={34} r={5} fill="#E6CD92" />
      <Path d="M32 82 Q40 90 48 82" stroke={BRIGHT.ink} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      <Path d="M54 104 Q60 110 66 104.5" stroke={BRIGHT.ink} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Circle cx={37} cy={98} r={6.5} fill={BRIGHT.coral} opacity={0.6} />
    </>
  );
}

/** 190 x 150: a letter with wings, in a hurry to get somewhere. */
function Scroll() {
  return (
    <>
      <Path d="M68 66 C60 38 40 22 15 19 Q9 19 13 23.5 C19 29 20 33 19 38 C27 40 32 46 34 53 C44 55 54 63 64 80 Z" fill={DOWN} />
      <Path d="M122 66 C130 38 150 22 175 19 Q181 19 177 23.5 C171 29 170 33 171 38 C163 40 158 46 156 53 C146 55 136 63 126 80 Z" fill={DOWN_SHADE} />
      <Rect x={62} y={44} width={66} height={80} fill={BRIGHT.cream} />
      <Rect x={114} y={44} width={14} height={80} fill={BRIGHT.creamShade} />
      <Path d="M73 64 H104 M73 76 H100 M73 88 H104 M73 100 H90" stroke="#CDB27C" strokeWidth={3} strokeLinecap="round" />
      <Rect x={53} y={34} width={84} height={15} rx={7.5} fill="#DDB27A" />
      <Path d="M62 38.5 H104" stroke="#F0D5A4" strokeWidth={2.4} strokeLinecap="round" />
      <Rect x={53} y={118} width={84} height={15} rx={7.5} fill="#BF8A50" />
      <Circle cx={108} cy={107} r={7.5} fill={BRIGHT.red} />
    </>
  );
}

/** 260 x 150: three stars with somewhere to be. */
function Shooting() {
  const star = (x: number, y: number, s: number) => (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-8 -3 L-88 -32" stroke="#F4E3B5" strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" />
      <Path d="M-12 7 L-58 -9" stroke="#F4E3B5" strokeOpacity={0.55} strokeWidth={3.5} strokeLinecap="round" />
      <Path d="M0 -13 L3.6 -4.2 L13 -3.8 L5.6 2.2 L8.2 11.6 L0 6.2 L-8.2 11.6 L-5.6 2.2 L-13 -3.8 L-3.6 -4.2 Z" fill={BRIGHT.gold} stroke={BRIGHT.gold} strokeWidth={4} strokeLinejoin="round" />
    </G>
  );
  return (
    <>
      {star(232, 74, 1.15)}
      {star(150, 110, 0.85)}
      {star(128, 42, 0.7)}
    </>
  );
}

/** rise: comes up and fades. cross: flies over. leap: jumps up from below and dives again. sink: comes down the sky. All of them stay clear of the score. */
export type Passing = { w: number; h: number; Art: (props: Goes) => React.ReactNode; way: 'rise' | 'cross' | 'leap' | 'sink' };
/** What goes by at ten, at twenty, and so on; after the last, the first comes round again. */
export const PASSING: readonly Passing[] = [
  { w: 320, h: 176, Art: Rainbow, way: 'rise' },
  { w: 250, h: 130, Art: Flock, way: 'cross' },
  { w: 190, h: 200, Art: Whale, way: 'leap' },
  { w: 150, h: 170, Art: Moon, way: 'sink' },
  { w: 190, h: 150, Art: Scroll, way: 'cross' },
  { w: 260, h: 150, Art: Shooting, way: 'cross' },
];
