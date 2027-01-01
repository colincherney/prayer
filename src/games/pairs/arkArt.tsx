// The pictures the ark's scene is made of: the sky, the sea, the boat in two halves (so that animals can stand between
// them), the rainbow's colours, and Noah. Pictures only; Ark.tsx puts them together and moves them.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { paintFor } from '../paint';
import { BERTHS, BOAT_H, BOAT_W, type Weather } from './layout';
import type { SizeId } from './rules';

/** The sky over the ark, a mild day or a clear night whatever the app is wearing, and words that can be read on it. */
const DAY = { sky: '#D8EAEE', ink: '#1F2A44', soft: '#33425F' };
const NIGHT = { sky: '#1B2B4D', ink: '#F1F4FB', soft: '#CDD8EC' };
export const skyOf = (dark: boolean): typeof DAY => (dark ? NIGHT : DAY);

/** A line of gentle waves from one side to the other, `len` long and `up` high. */
function waves(w: number, y: number, len: number, up: number, from = 0): string {
  let d = `M${-from} ${y}`;
  for (let x = -from; x < w; x += len) d += ` q${len / 4} ${-up} ${len / 2} 0 t${len / 2} 0`;
  return d;
}

function Cloud({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      <Circle cx={-15} cy={2} r={9} />
      <Circle cx={-3} cy={-5} r={12} />
      <Circle cx={12} cy={0} r={10} />
      <Rect x={-24} y={1} width={46} height={10} rx={5} />
    </G>
  );
}

/** What is behind the boat: the sky, and the far side of the sea. `sea` is how far down the water begins. */
export const Sky = React.memo(function Sky({ w, h, sea, weather, dark }: { w: number; h: number; sea: number; weather: Weather; dark: boolean }) {
  const c = paintFor(dark);
  const sky = skyOf(dark).sky;
  const { sun, clouds, stars } = weather;
  return (
    <Svg width={w} height={h}>
      <Rect width={w} height={h} fill={sky} />
      {dark ? (
        <>
          {stars.map(({ x, y, r }) => (
            <Circle key={x} cx={x} cy={y} r={r} fill={c.star} opacity={0.75} />
          ))}
          <Circle cx={sun.x} cy={sun.y} r={sun.r * 0.85} fill={c.light} />
          <Circle cx={sun.x - sun.r * 0.4} cy={sun.y - sun.r * 0.22} r={sun.r * 0.72} fill={sky} />
        </>
      ) : (
        <>
          <Circle cx={sun.x} cy={sun.y} r={sun.r * 1.5} fill={c.light} opacity={0.3} />
          <Circle cx={sun.x} cy={sun.y} r={sun.r} fill={c.light} />
        </>
      )}
      {clouds.map(at => (
        <Cloud key={at.x} {...at} color={c.cloud} />
      ))}
      <Path d={`${waves(w, sea - 4, 46, 5, 12)} V${h} H0 Z`} fill={c.waterFar} />
    </Svg>
  );
});

/**
 * What is in front of it: the near side of the sea, down to where it runs out on the sand. It is a strip no taller than
 * the water, because a picture is kept in memory as big as it is on the screen.
 */
export const Sea = React.memo(function Sea({ w, h, sea, dark, sand }: { w: number; h: number; sea: number; dark: boolean; sand: string }) {
  const c = paintFor(dark);
  const from = Math.floor(sea) - 4;
  const tall = Math.max(1, h - from);
  const edge = waves(w, h - 5, 64, 6, 20);
  // one line of foam on a narrow sea, two on a wide one
  const lines = h - sea > 46 ? [0.36, 0.66] : [0.55];
  return (
    <Svg width={w} height={tall} viewBox={`0 ${from} ${w} ${tall}`} style={{ marginTop: from }}>
      <Path d={`${waves(w, sea + 3, 58, 6)} V${h} H0 Z`} fill={c.water} />
      <Path d={lines.map((at, n) => waves(w, sea + (h - sea) * at, 74, 4, 30 + n * 37)).join(' ')} stroke={c.foam} strokeWidth={1.6} strokeLinecap="round" opacity={0.3} fill="none" />
      <Path d={`${edge} V${h + 2} H0 Z`} fill={sand} />
      <Path d={edge} stroke={c.foam} strokeWidth={3} opacity={dark ? 0.35 : 0.9} fill="none" />
    </Svg>
  );
});

/** The boat is the same by day and by night: there is a lamp on it somewhere. The light comes from the upper left. */
const WOOD = { hull: '#B87F49', shade: '#A8743A', plank: '#9D6938', rim: '#DDB072', wall: '#F0D5A4', board: '#DEBE88', roof: '#C96B4B', ridge: '#DD8A6C', tile: '#B25A3D', dark: '#5B4130' };

/** The half of the boat that stands behind the animals: the rail, the cabin and its roof. */
export const BoatBack = React.memo(function BoatBack({ k }: { k: number }) {
  return (
    <Svg width={BOAT_W * k} height={BOAT_H * k} viewBox={`0 0 ${BOAT_W} ${BOAT_H}`}>
      <Path d="M14 46 V66 M34 50 V70 M54 52.6 V72 M74 54 V72 M238 54 V72 M258 52.6 V72 M278 50 V70 M298 46 V66" stroke={WOOD.plank} strokeWidth={3} strokeLinecap="round" />
      <Path d="M12 45.6 Q48 54 90 54.4 M222 54.4 Q264 54 300 45.6" stroke={WOOD.rim} strokeWidth={3.6} strokeLinecap="round" fill="none" />
      <Rect x={88} y={36} width={136} height={38} fill={WOOD.wall} />
      <Path d="M186 36 H224 V74 H186 Z" fill={WOOD.board} opacity={0.5} />
      <Path d="M100 40 V72 M124 40 V72 M156 40 V72 M188 40 V72 M212 40 V72" stroke={WOOD.board} strokeWidth={1.6} />
      <Path d="M77 37 L101 19.4 Q104 17 108 17 H204 Q208 17 211 19.4 L235 37 Q238 41.4 233 41.4 H79 Q74 41.4 77 37 Z" fill={WOOD.roof} />
      <Path d="M108 18.7 H204" stroke={WOOD.ridge} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M96 29.4 q4.6 4 9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0 t9.2 0" stroke={WOOD.tile} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </Svg>
  );
});

/** The half in front of them: the hull, and every round window on the boat, dark until somebody looks out of it. */
export const BoatFront = React.memo(function BoatFront({ k, size }: { k: number; size: SizeId }) {
  return (
    <Svg width={BOAT_W * k} height={BOAT_H * k} viewBox={`0 0 ${BOAT_W} ${BOAT_H}`}>
      <Path d="M7 56 C12 64 24 68 42 69.4 C90 73 222 73 270 69.4 C288 68 300 64 305 56 C305 90 286 122 248 122 H64 C26 122 7 90 7 56 Z" fill={WOOD.hull} />
      <Path d="M303.6 68 C299 96 279 113 244 113 H66 C50 113 36 108 25.6 99 C34 113.6 47.6 122 64 122 H248 C280 122 300 99 303.6 68 Z" fill={WOOD.shade} />
      <Path d="M11 79 Q156 92 301 79 M22 98 Q156 110 290 98 M36 111 Q156 120 276 111" stroke={WOOD.plank} strokeWidth={1.6} opacity={0.6} fill="none" />
      <Path d="M6 55 C11 63.6 24 67.4 42 69 C90 72.6 222 72.6 270 69 C288 67.4 301 63.6 306 55" stroke={WOOD.rim} strokeWidth={7} strokeLinecap="round" fill="none" />
      {BERTHS[size].flatMap(b =>
        b.at === 'hole' ? b.spots.map(s => <Circle key={`${s.x} ${s.y}`} cx={s.x} cy={s.y} r={s.s / 2 - 0.4} fill={WOOD.dark} stroke={WOOD.rim} strokeWidth={2.4} />) : [],
      )}
    </Svg>
  );
});

/** Lamplight in a window somebody is looking out of, and the ring round it. */
export const LAMP = '#FFE8B4';
export const RING = WOOD.rim;

/** The rainbow, from the warm side to the cool side, the outermost first. */
export const BOW = ['#E58C7C', '#F2C462', '#8FC6A9', '#86B7DD', '#B49BD3'] as const;

/** The curls of his beard: across, down and how big. */
const CURLS = [
  [17, 35, 5.6],
  [47, 35, 5.6],
  [16.6, 43.6, 6.6],
  [47.4, 43.6, 6.6],
  [22, 51.6, 7],
  [42, 51.6, 7],
  [32, 54.4, 7.2],
] as const;

export const Noah = React.memo(function Noah({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Path d="M32 3.5 C47 3.5 55 13 55 27 C55 37 56.6 44 59 51 C54 54 48 53 45 48 H19 C16 53 10 54 5 51 C7.4 44 9 37 9 27 C9 13 17 3.5 32 3.5 Z" fill="#B9744E" />
      <Path d="M32 11 C43.6 11 48.6 19 48.6 28 C48.6 38 42 44 32 44 C22 44 15.4 38 15.4 28 C15.4 19 20.4 11 32 11 Z" fill="#DDAE84" />
      <Path d="M9.4 20.4 C17 10.4 47 10.4 54.6 20.4 L55 25.6 C45.6 16.6 18.4 16.6 9 25.6 Z" fill="#EFDDB4" />
      {/* the same curls twice, the first time a little bigger: a soft edge, so that a white beard shows on a pale page */}
      <G fill="#E2D8C7">
        {CURLS.map(([x, y, r]) => (
          <Circle key={`${x} ${y}`} cx={x} cy={y} r={r + 1.1} />
        ))}
      </G>
      <G fill="#FFFDF7">
        {CURLS.map(([x, y, r]) => (
          <Circle key={`${x} ${y}`} cx={x} cy={y} r={r} />
        ))}
        <Path d="M17 36 C22 40 42 40 47 36 L48 50 H16 Z" />
      </G>
      <Path d="M32 38.4 C28.6 34.6 22 35.4 20.4 40.6 C24.6 43.4 29.6 43 32 40.6 C34.4 43 39.4 43.4 43.6 40.6 C42 35.4 35.4 34.6 32 38.4 Z" fill="#FFFDF7" stroke="#E2D8C7" strokeWidth={1.3} strokeLinejoin="round" />
      <Path d="M28.6 45 Q32 48.2 35.4 45" stroke="#B9744E" strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Path d="M20.6 24.8 Q24 21.6 27.6 24.2 M36.4 24.2 Q40 21.6 43.4 24.8" stroke="#FFFDF7" strokeWidth={2.8} strokeLinecap="round" fill="none" />
      <Circle cx={24.4} cy={29.2} r={2.7} fill="#2B2420" />
      <Circle cx={39.6} cy={29.2} r={2.7} fill="#2B2420" />
      <Circle cx={25.3} cy={28.2} r={0.9} fill="#FFFFFF" />
      <Circle cx={40.5} cy={28.2} r={0.9} fill="#FFFFFF" />
      <Ellipse cx={32} cy={33.4} rx={3.5} ry={2.9} fill="#C98F66" />
      <Circle cx={19.6} cy={33} r={3} fill="#E8998A" opacity={0.7} />
      <Circle cx={44.4} cy={33} r={3} fill="#E8998A" opacity={0.7} />
    </Svg>
  );
});
