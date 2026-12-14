// Island home (flag islandHome): everything that is drawn. The same manner as the prayer island (flat shapes, a
// lighter left face and a darker right one, a soft shadow under each thing, a warm glow round every flame), with a
// building for each part of the app. Buildings are drawn around (0, 0), the middle of the tile they stand on.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { Sparkle } from '@/experiments/art';
import { PieceArt } from '@/experiments/island/art';

import { BUILD_SCALE, DEPTH, N, PLACE, type PlaceId, TILE_H, TILE_W, tileXY, VIEW_H, VIEW_W, WALK } from './places';

const GLOW = '#ffcf6e';
const CREAM = '#f4ecd8';
const STONE_L = '#9a948a';
const STONE_R = '#7f7a72';
const STONE_T = '#b4aea4';
const WALL_L = '#d6cab3';
const WALL_R = '#b3a690';
const ROOF_L = '#7a3b33';
const ROOF_R = '#632e28';
const WOOD_L = '#9a6844';
const WOOD_R = '#7d5436';
const TRUNK = '#6b4a34';
const DARK = '#3b2f2a';

export const HOME = { sky: '#141b2e', sea: '#1b2a4a', seaLine: '#5b7ea6' };

const Sh = ({ x = 0, y = 0, rx = 10 }: { x?: number; y?: number; rx?: number }) => <Ellipse cx={x} cy={y} rx={rx} ry={rx / 2.2} fill="#000000" opacity={0.28} />;

const Halo = ({ x = 0, y, r }: { x?: number; y: number; r: number }) => (
  <>
    <Circle cx={x} cy={y} r={r} fill={GLOW} opacity={0.09} />
    <Circle cx={x} cy={y} r={r * 0.64} fill={GLOW} opacity={0.13} />
    <Circle cx={x} cy={y} r={r * 0.34} fill={GLOW} opacity={0.2} />
  </>
);

type BoxProps = { x?: number; y?: number; a: number; b: number; h: number; l: string; r: string; top?: string };
/** A box seen from its corner: its left and right walls, and its top when a color is given. */
const Box = ({ x = 0, y = 0, a, b, h, l, r, top }: BoxProps) => (
  <>
    <Polygon points={`${x - a},${y} ${x},${y + b} ${x},${y + b - h} ${x - a},${y - h}`} fill={l} />
    <Polygon points={`${x},${y + b} ${x + a},${y} ${x + a},${y - h} ${x},${y + b - h}`} fill={r} />
    {top ? <Polygon points={`${x - a},${y - h} ${x},${y + b - h} ${x + a},${y - h} ${x},${y - b - h}`} fill={top} /> : null}
  </>
);

/** A pointed roof over a box of the same size, overhanging it by o. */
const Roof = ({ x = 0, y = 0, a, b, h, rise, o = 2, l, r }: { x?: number; y?: number; a: number; b: number; h: number; rise: number; o?: number; l: string; r: string }) => (
  <>
    <Polygon points={`${x - a - o},${y - h} ${x},${y + b + o / 2 - h} ${x},${y - h - rise}`} fill={l} />
    <Polygon points={`${x},${y + b + o / 2 - h} ${x + a + o},${y - h} ${x},${y - h - rise}`} fill={r} />
  </>
);

/** A patch of a box's left wall: from s0 to s1 along it (0 at the far left, 1 at the front corner), v0 to v1 up it. */
const onLeft = (a: number, b: number, s0: number, s1: number, v0: number, v1: number, x = 0, y = 0) =>
  `${x - a + a * s0},${y + b * s0 - v0} ${x - a + a * s1},${y + b * s1 - v0} ${x - a + a * s1},${y + b * s1 - v1} ${x - a + a * s0},${y + b * s0 - v1}`;
/** The same on the right wall: 0 at the front corner, 1 at the far right. */
const onRight = (a: number, b: number, s0: number, s1: number, v0: number, v1: number, x = 0, y = 0) =>
  `${x + a * s0},${y + b - b * s0 - v0} ${x + a * s1},${y + b - b * s1 - v0} ${x + a * s1},${y + b - b * s1 - v1} ${x + a * s0},${y + b - b * s0 - v1}`;

const Candle = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <>
    <Rect x={x - 2.2} y={y - h} width={4.4} height={h} rx={1} fill={CREAM} />
    <Rect x={x} y={y - h} width={2.2} height={h} fill="#d8cdb4" />
    <Ellipse cx={x} cy={y - h - 3.6} rx={1.9} ry={3.4} fill="#ffb547" />
  </>
);

const BUILDINGS: Record<PlaceId, () => React.ReactNode> = {
  // Pray right now: the chapel, the tallest thing in the middle of the island.
  chapel: () => (
    <>
      <Halo y={-18} r={32} />
      <Sh y={3} rx={25} />
      <Box a={20} b={10} h={24} l={WALL_L} r={WALL_R} />
      <Polygon points={onLeft(20, 10, 0.36, 0.64, 0, 14)} fill="#4a2f22" />
      <Polygon points={onRight(20, 10, 0.3, 0.52, 7, 18)} fill={GLOW} />
      <Polygon points={onRight(20, 10, 0.62, 0.84, 7, 18)} fill={GLOW} />
      <Roof a={20} b={10} h={24} rise={17} l={ROOF_L} r={ROOF_R} />
      <Box y={-33} a={5} b={2.5} h={12} l={WALL_L} r={WALL_R} />
      <Polygon points={onLeft(5, 2.5, 0.3, 0.7, 4, 9, 0, -33)} fill={GLOW} />
      <Roof y={-33} a={5} b={2.5} h={12} rise={9} o={1.5} l={ROOF_L} r={ROOF_R} />
      <Rect x={-1} y={-66} width={2} height={12} fill="#e4dccb" />
      <Rect x={-4} y={-63} width={8} height={2} fill="#e4dccb" />
    </>
  ),
  // Pray for others: paper lanterns on a line, as on the lantern lake.
  others: () => (
    <>
      <Halo y={-24} r={24} />
      <Sh rx={15} />
      <Rect x={-15.2} y={-30} width={2.4} height={32} fill={DARK} />
      <Rect x={12.8} y={-36} width={2.4} height={32} fill={DARK} />
      <Path d="M-14 -29 Q0 -22 14 -35" stroke="#8a7a66" strokeWidth={1} fill="none" />
      {[
        [-7, -26.8, '#ffd27a'],
        [0, -27, '#ffb86b'],
        [7, -29.8, '#ffe2a0'],
      ].map(([x, y, c]) => (
        <G key={String(x)}>
          <Rect x={Number(x) - 2} y={Number(y) - 0.6} width={4} height={1.6} fill={DARK} />
          <Rect x={Number(x) - 3} y={Number(y) + 1} width={6} height={8} rx={2} fill={String(c)} />
        </G>
      ))}
      <Rect x={-1} y={-2} width={7} height={8} rx={2} fill="#ffd27a" />
      <Rect x={0} y={-3.4} width={5} height={1.6} fill={DARK} />
    </>
  ),
  // Share a request: a post box with a letter in it.
  share: () => (
    <>
      <Sh rx={9} />
      <Rect x={-1.5} y={-16} width={3} height={18} fill={DARK} />
      <Polygon points="-4,-25 3,-27.5 3,-36 -4,-33.5" fill={CREAM} />
      <Circle cx={-0.5} cy={-31} r={1.3} fill="#b9473c" />
      <Box y={-14} a={8} b={4} h={11} l="#b9473c" r="#96362d" top="#cf5a4d" />
      <Polygon points={onLeft(8, 4, 0.2, 0.8, 7, 8.8, 0, -14)} fill="#3b1f1b" />
      <Rect x={8} y={-27} width={1.4} height={9} fill="#e3c26a" />
      <Polygon points="9.4,-27 14.4,-25.2 9.4,-23.4" fill="#e3c26a" />
    </>
  ),
  // Bible: an open book on a stone lectern.
  bible: () => (
    <>
      <Halo y={-20} r={16} />
      <Sh rx={12} />
      <Box a={7} b={3.5} h={15} l={STONE_L} r={STONE_R} />
      <Polygon points="-11,-15.6 0,-11.6 11,-15.6 11,-17.2 0,-13.2 -11,-17.2" fill="#6b4a34" />
      <Polygon points="-10,-17 0,-13.4 0,-21 -10,-24.6" fill={CREAM} />
      <Polygon points="0,-13.4 10,-17 10,-24.6 0,-21" fill="#ddd2b8" />
      <Rect x={-0.8} y={-21} width={1.6} height={9.4} fill="#b9473c" />
      <Candle x={13} y={5} h={9} />
    </>
  ),
  // Groups: two cottages with a lit window each.
  groups: () => (
    <>
      <Halo x={-3} y={-9} r={15} />
      <Sh x={-9} y={0} rx={13} />
      <Sh x={11} y={7} rx={10} />
      <Box x={-9} y={-3} a={10} b={5} h={11} l={WALL_L} r={WALL_R} />
      <Polygon points={onLeft(10, 5, 0.36, 0.64, 0, 7, -9, -3)} fill="#4a2f22" />
      <Polygon points={onRight(10, 5, 0.36, 0.72, 4, 9, -9, -3)} fill={GLOW} />
      <Roof x={-9} y={-3} a={10} b={5} h={11} rise={10} l={ROOF_L} r={ROOF_R} />
      <Box x={11} y={5} a={8} b={4} h={9} l="#cfc4ae" r="#ab9f8a" />
      <Polygon points={onLeft(8, 4, 0.3, 0.68, 3, 7.6, 11, 5)} fill={GLOW} />
      <Roof x={11} y={5} a={8} b={4} h={9} rise={8} l="#4f6386" r="#3f5070" />
    </>
  ),
  // Quests: a signpost at the front of the island, where the road starts.
  quests: () => (
    <>
      <Sh rx={8} />
      <Rect x={-1.6} y={-34} width={3.2} height={35} fill={TRUNK} />
      <Polygon points="-9,-31 8,-31 12,-27.5 8,-24 -9,-24" fill="#b98a4a" />
      <Rect x={-6} y={-28.2} width={10} height={1.4} fill={CREAM} opacity={0.6} />
      <Polygon points="9,-21 -8,-21 -12,-17.5 -8,-14 9,-14" fill={WOOD_L} />
      <Rect x={-5} y={-18.2} width={10} height={1.4} fill={CREAM} opacity={0.6} />
      <Sparkle x={0} y={-39} size={9} color="#f2c462" />
    </>
  ),
  // Journal: a writing desk with a page, a quill and a candle.
  journal: () => (
    <>
      <Halo x={-8} y={-22} r={12} />
      <Sh rx={15} />
      <Rect x={-12} y={-9} width={2} height={9} fill="#5a3a26" />
      <Rect x={10} y={-9} width={2} height={9} fill="#5a3a26" />
      <Rect x={-1} y={-3} width={2} height={9} fill="#5a3a26" />
      <Box y={-9} a={13} b={6.5} h={3} l={WOOD_L} r={WOOD_R} top="#b98a4a" />
      <Polygon points="-5,-12.4 1,-9.8 7,-12.4 1,-15" fill={CREAM} />
      <Path d="M3 -12.4 L9 -24" stroke={CREAM} strokeWidth={1.1} strokeLinecap="round" />
      <Ellipse cx={8.2} cy={-21.6} rx={1.9} ry={4.6} fill="#e6ddc8" transform="rotate(27 8.2 -21.6)" />
      <Candle x={-8} y={-12.6} h={7} />
    </>
  ),
  // Prayer pals: a small house with a round door and a bowl outside.
  pals: () => (
    <>
      <Sh rx={16} />
      <Box a={12} b={6} h={11} l={WOOD_L} r={WOOD_R} />
      <Ellipse cx={-6} cy={-2} rx={3.4} ry={5.2} fill={DARK} />
      <Path d="M6 -3.2 C4 -5.2 3.2 -6.8 4.6 -7.6 C5.4 -8 6 -7.4 6 -6.8 C6 -7.4 6.6 -8 7.4 -7.6 C8.8 -6.8 8 -5.2 6 -3.2 Z" fill="#e88aa0" />
      <Roof a={12} b={6} h={11} rise={10} l="#6f9160" r="#557548" />
      <Ellipse cx={14} cy={8} rx={4.6} ry={2.3} fill="#c9c1b2" />
      <Ellipse cx={14} cy={7.2} rx={3.2} ry={1.4} fill="#8a5a3a" />
    </>
  ),
  // Prayer Nook: your companion's hut, smoke from the chimney, the window lit.
  nook: () => (
    <>
      <Halo x={7} y={-8} r={17} />
      <Sh y={2} rx={20} />
      <Box a={15} b={7.5} h={14} l="#e4dccb" r="#c4bba8" />
      <Polygon points={onLeft(15, 7.5, 0.38, 0.64, 0, 9.5)} fill={TRUNK} />
      <Polygon points={onRight(15, 7.5, 0.3, 0.7, 4, 10)} fill={GLOW} />
      <Box x={8} y={-25} a={2.6} b={1.3} h={9} l={STONE_L} r={STONE_R} top={STONE_T} />
      <Roof a={15} b={7.5} h={14} rise={15} o={3} l="#b98a4a" r="#99703a" />
      <Circle cx={8.5} cy={-38} r={2.6} fill={CREAM} opacity={0.3} />
      <Circle cx={11} cy={-43} r={3.4} fill={CREAM} opacity={0.2} />
      <Circle cx={9.5} cy={-49} r={4.2} fill={CREAM} opacity={0.12} />
    </>
  ),
  // Hill bell: a bell under a small roof, at the back of the island.
  bell: () => (
    <>
      <Halo y={-30} r={15} />
      <Sh rx={14} />
      <Box a={10} b={5} h={5} l={STONE_L} r={STONE_R} top={STONE_T} />
      <Rect x={-8} y={-44} width={2.6} height={40} fill={TRUNK} />
      <Rect x={5.4} y={-44} width={2.6} height={40} fill="#5a3a26" />
      <Rect x={-9} y={-44} width={18} height={3} fill="#8a5a3a" />
      <Polygon points="-13,-44 0,-44 0,-56" fill={ROOF_L} />
      <Polygon points="0,-44 13,-44 0,-56" fill={ROOF_R} />
      <Rect x={-0.8} y={-41} width={1.6} height={2.6} fill={DARK} />
      <Path d="M-5 -27 C-5 -35 -3 -39 0 -39 C3 -39 5 -35 5 -27 L6.4 -25 H-6.4 Z" fill="#e3c26a" />
      <Path d="M0 -39 C3 -39 5 -35 5 -27 L6.4 -25 H0 Z" fill="#c9a253" />
      <Circle cx={0} cy={-23.6} r={1.8} fill="#8a6a2e" />
    </>
  ),
  // The well.
  well: () => (
    <>
      <Sh y={2} rx={16} />
      <Ellipse cx={0} cy={0} rx={12} ry={6} fill={STONE_R} />
      <Rect x={-12} y={-9} width={12} height={9} fill={STONE_L} />
      <Rect x={0} y={-9} width={12} height={9} fill={STONE_R} />
      <Ellipse cx={0} cy={-9} rx={12} ry={6} fill={STONE_T} />
      <Ellipse cx={0} cy={-9} rx={8.5} ry={4} fill="#0f1626" />
      <Rect x={-11.6} y={-32} width={2.4} height={24} fill={TRUNK} />
      <Rect x={9.2} y={-32} width={2.4} height={24} fill="#5a3a26" />
      <Rect x={-11} y={-27} width={22} height={1.8} fill={WOOD_L} />
      <Rect x={-0.5} y={-25.4} width={1} height={7} fill="#c9b48e" />
      <Polygon points="-3,-18.6 3,-18.6 2.3,-13.6 -2.3,-13.6" fill={WOOD_L} />
      <Polygon points="-15,-31 0,-31 0,-42" fill={ROOF_L} />
      <Polygon points="0,-31 15,-31 0,-42" fill={ROOF_R} />
    </>
  ),
  // Streak fire.
  fire: () => (
    <>
      <G transform="scale(1.45)">
        <PieceArt id="firepit" />
      </G>
      <Circle cx={5} cy={-24} r={1} fill={GLOW} opacity={0.85} />
      <Circle cx={-4} cy={-29} r={0.8} fill={GLOW} opacity={0.7} />
    </>
  ),
  // Prayer garden: a raised bed.
  garden: () => (
    <>
      <Sh y={1} rx={17} />
      <Box a={15} b={7.5} h={5} l="#8a5a3a" r="#6e4630" top="#4a3426" />
      {[
        [-8, -5],
        [-2, -2.6],
        [4, -5],
        [9, -6.6],
        [-3, -7.6],
        [2, -8.8],
      ].map(([x, y], i) => (
        <G key={i}>
          <Rect x={x - 0.5} y={y - 5} width={1} height={5} fill="#5f8152" />
          <Ellipse cx={x - 2} cy={y - 4.6} rx={2} ry={1.1} fill="#7a9c69" />
          <Ellipse cx={x + 2} cy={y - 5.4} rx={2} ry={1.1} fill="#6f9160" />
        </G>
      ))}
      <Circle cx={4} cy={-11.6} r={2.3} fill="#e88aa0" />
      <Circle cx={-8} cy={-11.2} r={2.1} fill="#f3c13a" />
      <Circle cx={9} cy={-13} r={2} fill="#ffffff" />
    </>
  ),
  // Night sky: a telescope.
  stars: () => (
    <>
      <Sh rx={10} />
      <Path d="M0 -16 L-8 2 M0 -16 L8 0 M0 -16 L1 5" stroke={DARK} strokeWidth={1.8} strokeLinecap="round" />
      <G transform="rotate(-38 0 -17)">
        <Rect x={-11} y={-19} width={3} height={4} fill="#8a6a2e" />
        <Rect x={-9} y={-20} width={20} height={6} rx={2} fill="#c9a253" />
        <Rect x={9} y={-21} width={5} height={8} rx={1.5} fill="#e3c26a" />
      </G>
      <Sparkle x={17} y={-37} size={9} color="#f7e3b5" />
      <Circle cx={22} cy={-27} r={1} fill={CREAM} />
      <Circle cx={8} cy={-41} r={0.8} fill={CREAM} />
    </>
  ),
  // Morning offering and night prayer: a tent with a lantern outside.
  camp: () => (
    <>
      <Halo x={13.5} y={0} r={11} />
      <Sh y={2} rx={18} />
      <Polygon points="-15,0 0,7.5 0,-20" fill="#e4dccb" />
      <Polygon points="0,7.5 15,0 0,-20" fill="#c4bba8" />
      <Polygon points="-8.5,2.2 -3.5,4.7 -5,-9" fill="#2b2420" />
      <Rect x={-0.7} y={-25} width={1.4} height={6} fill={TRUNK} />
      <Polygon points="0.7,-25 6.4,-23.2 0.7,-21.4" fill="#b9473c" />
      <Rect x={11.5} y={-4.4} width={4} height={1.6} fill={DARK} />
      <Rect x={11} y={-3} width={5} height={7} rx={1.5} fill="#ffd27a" />
    </>
  ),
  // Candle wall: candles on a stone.
  candles: () => (
    <>
      <Halo y={-17} r={18} />
      <Sh rx={13} />
      <Box a={11} b={5.5} h={5} l={STONE_L} r={STONE_R} top={STONE_T} />
      <Candle x={-1} y={-8} h={12} />
      <Candle x={-6.5} y={-5.5} h={9} />
      <Candle x={6} y={-6} h={8} />
      <Candle x={0.5} y={-3.4} h={15} />
    </>
  ),
};

/** The box every building and piece of scenery is drawn in, around the middle of its tile. */
export const SPRITE = { left: 40, top: 84, w: 80, h: 104 };

/** A place's building as its own small picture, so your companion can pass in front of it and behind it. */
export function PlaceSprite({ id, k }: { id: PlaceId; k: number }) {
  return (
    <Svg width={SPRITE.w * k} height={SPRITE.h * k} viewBox={`${-SPRITE.left} ${-SPRITE.top} ${SPRITE.w} ${SPRITE.h}`}>
      <G transform={`scale(${BUILD_SCALE})`}>{BUILDINGS[id]()}</G>
    </Svg>
  );
}

/** Something from the prayer island (a tree, flowers, a lamp), a little larger than it is there. */
export function ScenerySprite({ piece, k }: { piece: string; k: number }) {
  return (
    <Svg width={SPRITE.w * k} height={SPRITE.h * k} viewBox={`${-SPRITE.left} ${-SPRITE.top} ${SPRITE.w} ${SPRITE.h}`}>
      <G transform="scale(1.2)">
        <PieceArt id={piece} />
      </G>
    </Svg>
  );
}

/** A building by itself for a card: cropped closer than the sprite, on no background. */
export function PlacePicture({ id, size, fit = false }: { id: PlaceId; size: number; fit?: boolean }) {
  // With `fit` the box closes in on the building, so a signpost fills its picture as well as the chapel does.
  const tall = PLACE[id].tall / BUILD_SCALE;
  const box = Math.max(tall + 20, 62);
  return (
    <Svg width={size} height={size} viewBox={fit ? `${-box / 2} ${-(tall + box) / 2 - 1} ${box} ${box}` : '-39 -70 78 84'}>
      {BUILDINGS[id]()}
    </Svg>
  );
}

/** The sea is drawn this much wider than the island's box on each side, so it runs off the screen with no edge. */
export const SEA_PAD = 70;

/** The sea round the island, its ripples, and three lanterns set floating from the lantern line. Place it SEA_PAD to the left. */
export function Sea({ k }: { k: number }) {
  const mid = tileXY((N - 1) / 2, (N - 1) / 2);
  const cy = mid.y + DEPTH + 8;
  const rx = (N * TILE_W) / 2;
  const ry = (N * TILE_H) / 2;
  return (
    <Svg width={(VIEW_W + 2 * SEA_PAD) * k} height={VIEW_H * k} viewBox={`${-SEA_PAD} 0 ${VIEW_W + 2 * SEA_PAD} ${VIEW_H}`}>
      <Ellipse cx={mid.x} cy={cy} rx={rx + 60} ry={ry + 27} fill={HOME.sea} />
      {[0, 1, 2].map(i => (
        <Ellipse key={i} cx={mid.x} cy={cy} rx={rx + 16 + i * 13} ry={ry + 9 + i * 7} fill="none" stroke={HOME.seaLine} strokeWidth={0.8} opacity={0.6 - i * 0.17} />
      ))}
      {[
        [334, 266, 1],
        [360, 244, 0.8],
        [302, 290, 0.7],
      ].map(([x, y, s], i) => (
        <G key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <Circle cx={0} cy={-3} r={12} fill={GLOW} opacity={0.1} />
          <Circle cx={0} cy={-3} r={6.5} fill={GLOW} opacity={0.16} />
          <Ellipse cx={0} cy={2.6} rx={6} ry={1.6} fill="#0d1830" opacity={0.5} />
          <Rect x={-3.4} y={-7} width={6.8} height={9} rx={2.2} fill="#ffd27a" />
        </G>
      ))}
    </Svg>
  );
}

const GRASS = { a: '#56824f', b: '#4f7a4a', line: '#466d41', path: '#a59c88' };

/** The island itself: its checkered top, its earth and stone sides, and the stepping stones your companion walks on. */
export function Land({ k }: { k: number }) {
  const tiles: React.ReactNode[] = [];
  const W = TILE_W;
  const H = TILE_H;
  const D = DEPTH;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const { x, y } = tileXY(r, c);
      if (r === N - 1) {
        tiles.push(
          <Polygon key={`l${c}`} points={`${x - W / 2},${y} ${x},${y + H / 2} ${x},${y + H / 2 + D} ${x - W / 2},${y + D}`} fill="#6b4a34" />,
          <Polygon key={`ls${c}`} points={`${x - W / 2},${y + D * 0.55} ${x},${y + H / 2 + D * 0.55} ${x},${y + H / 2 + D} ${x - W / 2},${y + D}`} fill="#57606b" />,
        );
      }
      if (c === N - 1) {
        tiles.push(
          <Polygon key={`r${r}`} points={`${x},${y + H / 2} ${x + W / 2},${y} ${x + W / 2},${y + D} ${x},${y + H / 2 + D}`} fill="#573a28" />,
          <Polygon key={`rs${r}`} points={`${x},${y + H / 2 + D * 0.55} ${x + W / 2},${y + D * 0.55} ${x + W / 2},${y + D} ${x},${y + H / 2 + D}`} fill="#474f59" />,
        );
      }
      tiles.push(
        <Polygon key={`t${r},${c}`} points={`${x},${y - H / 2} ${x + W / 2},${y} ${x},${y + H / 2} ${x - W / 2},${y}`} fill={(r + c) % 2 ? GRASS.b : GRASS.a} stroke={GRASS.line} strokeWidth={0.5} />,
      );
    }
  }
  return (
    <Svg width={VIEW_W * k} height={VIEW_H * k} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      {tiles}
      {WALK.map(w => {
        const { x, y } = tileXY(w.r, w.c);
        return (
          <G key={`${w.r},${w.c}`}>
            {[
              [-8, -2],
              [5, -3],
              [-1, 4],
              [9, 3],
            ].map(([a, b], i) => (
              <Ellipse key={i} cx={x + a} cy={y + b} rx={5.4} ry={2.7} fill={GRASS.path} opacity={0.85} />
            ))}
          </G>
        );
      })}
    </Svg>
  );
}

/** The same colors and helpers, for the island tab's own buildings (src/experiments/world/art.tsx). */
export const ART = { GLOW, CREAM, STONE_L, STONE_R, STONE_T, WALL_L, WALL_R, ROOF_L, ROOF_R, WOOD_L, WOOD_R, TRUNK, DARK, GRASS };
export { Box, Candle, Halo, onLeft, onRight, Roof, Sh };
