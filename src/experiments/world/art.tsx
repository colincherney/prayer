// Island tab (flag islandTab): what is drawn that the island home does not already have. The land (any shape, not
// only a square), the jetty, the sea's small waves, and a building for each feature that had none: the chapel
// window, the verse slate, the keepsake cabinet, the postcard stand, the jar, the pond, the hourglass, the beads,
// the Advent tree, the islet, and the ship that takes you to the story.
// Same manner as the island home (src/experiments/home/art.tsx): flat shapes, a lighter left face and a darker
// right one, a soft shadow under each thing, a warm glow round every light. Drawn around (0, 0), the middle of the
// tile a thing stands on.

import React, { memo } from 'react';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { ART, Box, Halo, HOME, onLeft, onRight, Roof, Sh } from '@/experiments/home/art';

import { DEPTH, isLand, LAND, LAST_ROW, PATH, PLACE, rowOf, rowY, TILE_H, TILE_W, tileXY, VIEW_W } from './map';

const { GLOW, CREAM, STONE_L, STONE_R, STONE_T, WALL_L, WALL_R, ROOF_L, ROOF_R, WOOD_L, WOOD_R, TRUNK, DARK, GRASS } = ART;
const SAND = { a: '#d3b47c', b: '#caa970', line: '#b99a63' };
/** Buildings are drawn this much larger than their numbers, as on the island home. */
const SCALE = 1.25;

const LANDMARKS: Record<string, () => React.ReactNode> = {
  // Chapel window: a stone arch with colored glass in it.
  window: () => (
    <>
      <Halo y={-28} r={24} />
      <Sh y={2} rx={16} />
      <Box a={13} b={6.5} h={5} l={STONE_L} r={STONE_R} top={STONE_T} />
      <Path d="M-12 -5 V-34 A12 14 0 0 1 12 -34 V-5 Z" fill={STONE_L} />
      <Path d="M0 -48 A12 14 0 0 1 12 -34 V-5 H0 Z" fill={STONE_R} />
      <Path d="M-8.6 -7 V-34 A8.6 10.4 0 0 1 8.6 -34 V-7 Z" fill="#232b4a" />
      <Path d="M-8.6 -7 V-19.4 H-0.7 V-7 Z" fill="#c8503f" />
      <Path d="M0.7 -7 V-19.4 H8.6 V-7 Z" fill="#3f7fb0" />
      <Path d="M-8.6 -20.8 V-32.6 H-0.7 V-20.8 Z" fill="#e3c26a" />
      <Path d="M0.7 -20.8 V-32.6 H8.6 V-20.8 Z" fill="#5f9c6b" />
      <Path d="M-8.6 -34 A8.6 10.4 0 0 1 -0.7 -44.3 V-34 Z" fill="#b08fd0" />
      <Path d="M0.7 -44.3 A8.6 10.4 0 0 1 8.6 -34 H0.7 Z" fill="#e08a6a" />
      <Circle cx={0} cy={-34} r={2.6} fill={GLOW} />
    </>
  ),
  // Hide it in your heart: a slate on an easel with a verse chalked on it.
  verses: () => (
    <>
      <Sh y={2} rx={13} />
      <Path d="M-8 3 L-4 -34 M8 3 L4 -34 M0 -3 L0 -34" stroke={DARK} strokeWidth={2} strokeLinecap="round" fill="none" />
      <Rect x={-12} y={-37} width={24} height={25} rx={1.6} fill={WOOD_L} />
      <Rect x={-10} y={-35} width={20} height={21} rx={1} fill="#2c3a35" />
      <Path d="M-7 -30.4 H5 M-7 -26 H7 M-7 -21.6 H1" stroke={CREAM} strokeWidth={1.5} strokeLinecap="round" opacity={0.9} fill="none" />
      <Path d="M5.6 -18.6 C4 -21 1.6 -19.6 2.6 -17.8 C3.2 -16.8 4.6 -16 5.6 -15.2 C6.6 -16 8 -16.8 8.6 -17.8 C9.6 -19.6 7.2 -21 5.6 -18.6 Z" fill="#d9615a" />
      <Rect x={-12} y={-12.6} width={24} height={2.4} rx={1} fill={WOOD_R} />
    </>
  ),
  // Keepsakes: a wooden cabinet with glass doors, lit from inside.
  keepsakes: () => (
    <>
      <Halo y={-18} r={22} />
      <Sh y={2} rx={16} />
      <Box a={13} b={6.5} h={28} l={WOOD_L} r={WOOD_R} />
      <Polygon points={onLeft(13, 6.5, 0.14, 0.86, 4, 24)} fill="#1d2742" />
      <Polygon points={onRight(13, 6.5, 0.14, 0.86, 4, 24)} fill="#182039" />
      <Polygon points={onLeft(13, 6.5, 0.14, 0.86, 13.4, 14.6)} fill={WOOD_R} />
      <Polygon points={onRight(13, 6.5, 0.14, 0.86, 13.4, 14.6)} fill="#6b4630" />
      <Circle cx={-8.4} cy={-6.4} r={2} fill={GLOW} />
      <Circle cx={-4} cy={-4} r={1.7} fill="#9cc3e6" />
      <Circle cx={-7.4} cy={-17} r={1.8} fill="#e08a6a" />
      <Circle cx={-3.4} cy={-14.4} r={2} fill={GLOW} />
      <Circle cx={4} cy={-4.2} r={1.8} fill="#b08fd0" />
      <Circle cx={8.6} cy={-6.6} r={1.6} fill={GLOW} />
      <Circle cx={5} cy={-14.8} r={1.9} fill={GLOW} />
      <Roof a={13} b={6.5} h={28} rise={7} l={ROOF_L} r={ROOF_R} />
    </>
  ),
  // Postcards: a small stand under a striped awning, with cards set out along the front.
  postcards: () => (
    <>
      <Sh y={2} rx={15} />
      <Box a={11} b={5.5} h={13} l={WALL_L} r={WALL_R} top="#e6dcc6" />
      <Polygon points={onLeft(11, 5.5, 0.12, 0.38, 3.4, 10)} fill={CREAM} />
      <Polygon points={onLeft(11, 5.5, 0.46, 0.72, 3.4, 10)} fill="#9cc3e6" />
      <Polygon points={onRight(11, 5.5, 0.2, 0.46, 3.4, 10)} fill="#f2b8a0" />
      <Polygon points={onRight(11, 5.5, 0.56, 0.82, 3.4, 10)} fill="#cfe0b8" />
      <Rect x={-11.4} y={-27} width={1.8} height={15} fill={DARK} />
      <Rect x={9.6} y={-27} width={1.8} height={15} fill={DARK} />
      <Rect x={-0.9} y={-22} width={1.8} height={15} fill={DARK} />
      <Roof a={11} b={5.5} h={25} rise={8} o={3} l="#cf5a4d" r="#b9473c" />
      <Polygon points="-9.4,-27.6 -4.8,-26 -4.8,-31.6" fill={CREAM} />
      <Polygon points="4.8,-26 9.4,-27.6 4.8,-31.6" fill="#e6dcc6" />
      {/* a card standing up on the counter, stamp and all */}
      <Polygon points="-4,-14.4 4,-11.6 4,-17.6 -4,-20.4" fill={CREAM} />
      <Polygon points="1.2,-14.6 3,-14 3,-16.2 1.2,-16.8" fill="#c8503f" />
    </>
  ),
  // Gratitude jar: a glass jar of paper stars on a tree stump.
  jar: () => (
    <>
      <Halo y={-22} r={20} />
      <Sh y={2} rx={13} />
      <Box a={10} b={5} h={8} l={WOOD_L} r={WOOD_R} top="#c49a6c" />
      <Ellipse cx={0} cy={-8} rx={5} ry={2.5} fill="none" stroke={WOOD_R} strokeWidth={0.8} />
      <Path d="M-8 -10 Q-9.8 -21 -8 -29.6 Q-8 -32.6 -5 -32.6 H5 Q8 -32.6 8 -29.6 Q9.8 -21 8 -10 Q0 -6.4 -8 -10 Z" fill="#bcd3dc" opacity={0.34} />
      {[
        [-4.4, -12.6, '#ffe08a'],
        [0.4, -11.4, '#ffd27a'],
        [4.6, -13, '#ffe08a'],
        [-2.4, -16.6, '#ffd27a'],
        [2.6, -17, '#fff1c9'],
        [-5, -20, '#ffe08a'],
        [0.2, -21.4, '#ffd27a'],
        [4.8, -21, '#ffe08a'],
        [-2, -25.4, '#fff1c9'],
      ].map(([x, y, c]) => (
        <Path key={`${x},${y}`} d={`M${x} ${Number(y) - 2.2} L${Number(x) + 0.7} ${Number(y) - 0.7} L${Number(x) + 2.2} ${y} L${Number(x) + 0.7} ${Number(y) + 0.7} L${x} ${Number(y) + 2.2} L${Number(x) - 0.7} ${Number(y) + 0.7} L${Number(x) - 2.2} ${y} L${Number(x) - 0.7} ${Number(y) - 0.7} Z`} fill={String(c)} />
      ))}
      <Path d="M-5.8 -27.6 Q-7 -20 -5.8 -13" stroke="#ffffff" strokeWidth={1} strokeLinecap="round" fill="none" opacity={0.55} />
      <Rect x={-5.8} y={-36} width={11.6} height={3.6} rx={1.2} fill={WOOD_L} />
      <Rect x={0} y={-36} width={5.8} height={3.6} rx={1.2} fill={WOOD_R} />
    </>
  ),
  // Breath prayer: a still pond, with rings going out from the middle like a breath.
  pond: () => (
    <>
      <Ellipse cx={0} cy={0.6} rx={22.6} ry={11.3} fill={STONE_R} />
      <Ellipse cx={0} cy={0} rx={21} ry={10.5} fill="#2c5878" />
      <Ellipse cx={0} cy={0} rx={15} ry={7.5} fill="none" stroke="#9fc7de" strokeWidth={0.8} opacity={0.45} />
      <Ellipse cx={0} cy={0} rx={9} ry={4.5} fill="none" stroke="#9fc7de" strokeWidth={0.8} opacity={0.65} />
      <Ellipse cx={0} cy={0} rx={3.4} ry={1.7} fill="#cfe6f2" opacity={0.8} />
      <Ellipse cx={-11} cy={3} rx={4.2} ry={2.1} fill="#4f8a5a" />
      <Circle cx={-11} cy={1.8} r={1.7} fill="#f6efe0" />
      <Ellipse cx={8} cy={-5} rx={3} ry={1.5} fill="#4f8a5a" />
      <Path d="M17 -3 L16 -15 M19.6 -1.6 L21 -12 M14.6 -4.4 L13 -11" stroke="#5d7d46" strokeWidth={1.3} strokeLinecap="round" fill="none" />
      <Ellipse cx={16} cy={-16.4} rx={1.3} ry={2.6} fill={TRUNK} />
      <Ellipse cx={21.2} cy={-13.2} rx={1.2} ry={2.4} fill={TRUNK} />
      <Ellipse cx={-17} cy={9.6} rx={5.4} ry={2.7} fill={STONE_T} />
      <Ellipse cx={-17} cy={10.4} rx={5.4} ry={2.3} fill={STONE_L} opacity={0.5} />
    </>
  ),
  // Sit with God: an hourglass in a wooden frame, on a stone.
  hourglass: () => (
    <>
      <Halo y={-24} r={20} />
      <Sh y={2} rx={12} />
      <Box a={9} b={4.5} h={7} l={STONE_L} r={STONE_R} top={STONE_T} />
      <Rect x={-8.4} y={-41} width={1.8} height={32} fill={WOOD_R} />
      <Rect x={6.6} y={-41} width={1.8} height={32} fill={WOOD_R} />
      <Path d="M-5.6 -39.6 H5.6 Q5.6 -30.6 0.9 -25 Q5.6 -19.4 5.6 -10.4 H-5.6 Q-5.6 -19.4 -0.9 -25 Q-5.6 -30.6 -5.6 -39.6 Z" fill="#cfe3ea" opacity={0.36} />
      <Path d="M-4.2 -33.4 H4.2 Q3.6 -29.2 0.7 -25.8 H-0.7 Q-3.6 -29.2 -4.2 -33.4 Z" fill="#e8c36a" />
      <Rect x={-0.4} y={-25.6} width={0.8} height={8.4} fill="#e8c36a" />
      <Path d="M-5 -10.6 H5 Q4.2 -15.4 0 -18.4 Q-4.2 -15.4 -5 -10.6 Z" fill="#e8c36a" />
      <Ellipse cx={0} cy={-9.4} rx={9} ry={3.2} fill={WOOD_L} />
      <Ellipse cx={0} cy={-41} rx={9} ry={3.2} fill={WOOD_L} />
      <Ellipse cx={0} cy={-42} rx={9} ry={3.2} fill="#b98659" />
    </>
  ),
  // Slow reading: a bench under a leafy arch with a lamp hung in it, and a book left open on the seat.
  reading: () => (
    <>
      <Halo y={-32} r={20} />
      <Sh y={2} rx={16} />
      <Rect x={-15.4} y={-37} width={2.4} height={39} fill={WOOD_R} />
      <Rect x={13} y={-37} width={2.4} height={39} fill={WOOD_R} />
      <Path d="M-14.2 -36 Q0 -53 14.2 -36" stroke={WOOD_L} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      {[
        [-13.4, -39.4, '#4f8a4c'],
        [-9.4, -43.6, '#63a05c'],
        [-4.6, -46.4, '#4f8a4c'],
        [0.4, -47.4, '#63a05c'],
        [5.2, -46.2, '#4f8a4c'],
        [9.8, -43.2, '#63a05c'],
        [13.6, -39, '#4f8a4c'],
        [-14.6, -33, '#63a05c'],
        [14.6, -32.4, '#63a05c'],
      ].map(([x, y, c]) => (
        <Ellipse key={`${x},${y}`} cx={Number(x)} cy={Number(y)} rx={3.4} ry={2.6} fill={String(c)} />
      ))}
      <Circle cx={-7} cy={-45.6} r={1.5} fill="#e9a0a0" />
      <Circle cx={7.6} cy={-45.2} r={1.5} fill="#f3d27a" />
      <Circle cx={-14.4} cy={-36} r={1.3} fill="#f3d27a" />
      <Rect x={-0.3} y={-44.4} width={0.6} height={6.4} fill={DARK} />
      <Rect x={-2.4} y={-38.4} width={4.8} height={6.4} rx={1} fill={GLOW} />
      <Rect x={-3} y={-39.4} width={6} height={1.4} rx={0.6} fill={DARK} />
      <Rect x={-3} y={-32.4} width={6} height={1.2} rx={0.6} fill={DARK} />
      <Rect x={-10.6} y={-22.6} width={21.2} height={4.4} rx={1.2} fill={WOOD_L} />
      <Rect x={-10.6} y={-16.6} width={21.2} height={3} rx={1} fill="#c49a6c" />
      <Rect x={-9.6} y={-22.6} width={1.8} height={14} fill={WOOD_R} />
      <Rect x={7.8} y={-22.6} width={1.8} height={14} fill={WOOD_R} />
      <Polygon points="-12.6,-9.6 12.6,-9.6 11,-5.4 -11,-5.4" fill="#c49a6c" />
      <Rect x={-11} y={-5.4} width={22} height={1.8} fill={WOOD_R} />
      <Rect x={-10.4} y={-3.6} width={2.2} height={5.2} fill={DARK} />
      <Rect x={8.2} y={-3.6} width={2.2} height={5.2} fill={DARK} />
      <Polygon points="-6.4,-7.4 0,-6.6 0,-11.4 -6.4,-12.2" fill="#f4ecd8" />
      <Polygon points="0,-6.6 6.4,-7.4 6.4,-12.2 0,-11.4" fill="#e4d9c0" />
      <Rect x={-0.4} y={-11.4} width={0.8} height={5.6} fill="#c8643c" />
    </>
  ),
  // Prayer beads: a strand hung over a wooden rail, with its cross at the bottom.
  beads: () => (
    <>
      <Sh y={2} rx={12} />
      <Rect x={-10.6} y={-38} width={2.4} height={40} fill={DARK} />
      <Rect x={8.2} y={-38} width={2.4} height={40} fill={DARK} />
      <Rect x={-13} y={-39.6} width={26} height={3} rx={1.2} fill={WOOD_L} />
      {Array.from({ length: 15 }, (_, i) => {
        const t = i / 14;
        const x = -8 + 16 * t;
        const y = -35 + 19 * Math.sin(Math.PI * t);
        return <Circle key={i} cx={x} cy={y} r={i % 7 === 0 ? 2 : 1.7} fill={i % 7 === 0 ? '#e3c26a' : i % 2 ? '#a8744a' : '#8a5a36'} />;
      })}
      <Rect x={-0.8} y={-14.4} width={1.6} height={8.6} fill={CREAM} />
      <Rect x={-3} y={-12.2} width={6} height={1.6} fill={CREAM} />
    </>
  ),
  // Advent calendar: a fir tree with lights, a star, and a parcel at its foot.
  advent: () => (
    <>
      <Halo y={-49} r={13} />
      <Sh y={2} rx={17} />
      <Rect x={-2} y={-6} width={4} height={8} fill={TRUNK} />
      <Polygon points="-16,-5 16,-5 0,-25" fill="#35603f" />
      <Polygon points="0,-5 16,-5 0,-25" fill="#2d5237" />
      <Polygon points="-12.6,-17 12.6,-17 0,-36" fill="#3f6f49" />
      <Polygon points="0,-17 12.6,-17 0,-36" fill="#35603f" />
      <Polygon points="-9,-28.6 9,-28.6 0,-45.6" fill="#4a7d52" />
      <Polygon points="0,-28.6 9,-28.6 0,-45.6" fill="#3f6f49" />
      {[
        [-8, -9, GLOW],
        [4, -11.4, GLOW],
        [10, -8, '#d9615a'],
        [-4, -21, '#d9615a'],
        [6, -22.4, GLOW],
        [-6.4, -19.6, GLOW],
        [-2.4, -32.6, GLOW],
        [3.4, -34, '#d9615a'],
        [0, -39.6, GLOW],
      ].map(([x, y, c]) => (
        <Circle key={`${x},${y}`} cx={Number(x)} cy={Number(y)} r={1.5} fill={String(c)} />
      ))}
      <Path d="M0 -55 L1.7 -50.7 L6 -49 L1.7 -47.3 L0 -43 L-1.7 -47.3 L-6 -49 L-1.7 -50.7 Z" fill="#ffe08a" />
      <Box x={13} y={3} a={5} b={2.5} h={6} l="#c8503f" r="#a23f33" top="#d9615a" />
      <Polygon points="12.2,5.1 13.8,5.9 13.8,-0.1 12.2,-0.9" fill="#e3c26a" />
    </>
  ),
  // Prayer island: a little island of your own just off the coast, with a plank across to it.
  islet: () => (
    <>
      <Ellipse cx={0} cy={9} rx={34} ry={15} fill="none" stroke={HOME.seaLine} strokeWidth={0.8} opacity={0.5} />
      <Polygon points="-26,0 0,13 0,25 -26,12" fill="#6b4a34" />
      <Polygon points="-26,7 0,20 0,25 -26,12" fill="#57606b" />
      <Polygon points="0,13 26,0 26,12 0,25" fill="#573a28" />
      <Polygon points="0,20 26,7 26,12 0,25" fill="#474f59" />
      <Polygon points="0,-13 26,0 0,13 -26,0" fill={GRASS.a} stroke={GRASS.line} strokeWidth={0.5} />
      {/* the plank back to the shore */}
      <Polygon points="-65,-2.6 -23,-2.6 -21,2 -63,2" fill={WOOD_L} />
      <Polygon points="-63,2 -21,2 -21,3.6 -63,3.6" fill={WOOD_R} />
      <Path d="M-58 -2.6 L-56 2 M-51 -2.6 L-49 2 M-44 -2.6 L-42 2 M-37 -2.6 L-35 2 M-30 -2.6 L-28 2" stroke={WOOD_R} strokeWidth={0.8} fill="none" />
      <Sh x={-9} y={0} rx={8} />
      <Rect x={-10.2} y={-10} width={2.4} height={10} fill={TRUNK} />
      <Circle cx={-9} cy={-15} r={7.4} fill="#3f6a48" />
      <Circle cx={-11.6} cy={-18} r={5} fill="#4a7a52" />
      <Box x={6} y={2} a={7} b={3.5} h={8} l={WALL_L} r={WALL_R} />
      <Polygon points={onRight(7, 3.5, 0.3, 0.7, 2, 6, 6, 2)} fill={GLOW} />
      <Roof x={6} y={2} a={7} b={3.5} h={8} rise={7} l={ROOF_L} r={ROOF_R} />
      <Rect x={15.4} y={-27} width={1.5} height={25} fill={DARK} />
      <Polygon points="16.9,-27 26,-23.8 16.9,-20.6" fill="#e3c26a" />
    </>
  ),
  // The Long Way Home: a small ship moored at the end of the jetty, a lamp lit at her stern.
  ship: () => (
    <>
      <Ellipse cx={1} cy={6} rx={42} ry={11} fill="none" stroke={HOME.seaLine} strokeWidth={0.9} opacity={0.5} />
      <Ellipse cx={1} cy={6} rx={50} ry={14} fill="none" stroke={HOME.seaLine} strokeWidth={0.8} opacity={0.28} />
      <Halo x={-27} y={-18} r={18} />
      {/* hull */}
      <Path d="M-33 -9 Q-30 5 -18 8 H16 Q29 5 36 -11 L27 -7 H-27 Z" fill={WOOD_R} />
      <Path d="M-31.4 -4.4 Q-28 3.4 -18 4.6 H16 Q26 3 32 -5.6" stroke="#e3c26a" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <Path d="M-33 -9 L-27 -7 H27 L36 -11 L35 -13.4 L27 -10 H-27 L-32.4 -11.8 Z" fill={WOOD_L} />
      {/* the cabin, with a lit window */}
      <Rect x={-21} y={-19.4} width={13} height={10} rx={1.4} fill={WALL_L} />
      <Rect x={-14.5} y={-19.4} width={6.5} height={10} rx={1.4} fill={WALL_R} />
      <Rect x={-18.6} y={-16.6} width={3.6} height={3.8} rx={0.6} fill={GLOW} />
      <Rect x={-22.4} y={-21.8} width={15.8} height={3} rx={1} fill={ROOF_L} />
      {/* mast and sails */}
      <Rect x={1} y={-64} width={2.2} height={55} fill={DARK} />
      <Path d="M5.4 -59 Q26 -42 27 -14 H5.4 Z" fill={CREAM} />
      <Path d="M5.4 -34 Q18 -28 27 -14 H5.4 Z" fill="#ddd2b8" />
      <Path d="M-0.6 -56 L-19 -15 H-0.6 Z" fill="#e9dfc6" />
      <Polygon points="3.2,-64 13.4,-60.8 3.2,-57.6" fill="#c8503f" />
      {/* the stern lamp */}
      <Rect x={-28} y={-22} width={1.2} height={12} fill={DARK} />
      <Rect x={-30.4} y={-25.6} width={6} height={7} rx={2} fill="#ffd27a" />
      <Rect x={-29.4} y={-27} width={4} height={1.6} fill={DARK} />
    </>
  ),
};

/** The box an ordinary landmark is drawn in, around the middle of its tile (the island home's, so they line up). */
export const SPRITE = { left: 40, top: 84, w: 80, h: 104 };
/** The ship and the islet are wider than a tile and need a larger one. */
export const BIG = { left: 72, top: 96, w: 144, h: 132 };
const WIDE = new Set(['ship', 'islet']);
export const boxOf = (id: string) => (WIDE.has(id) ? BIG : SPRITE);

/** One of this island's own landmarks as a small picture of its own. */
export function LandmarkSprite({ id, k }: { id: string; k: number }) {
  const box = boxOf(id);
  const draw = LANDMARKS[id];
  return (
    <Svg width={box.w * k} height={box.h * k} viewBox={`${-box.left} ${-box.top} ${box.w} ${box.h}`}>
      <G transform={`scale(${SCALE})`}>{draw ? draw() : null}</G>
    </Svg>
  );
}

/** A landmark by itself for the card under the island: cropped close, on no background. */
export function LandmarkPicture({ id, size }: { id: string; size: number }) {
  const tall = (PLACE[id]?.tall ?? 50) / SCALE;
  const box = Math.max(tall + 20, 62);
  const draw = LANDMARKS[id];
  return (
    <Svg width={size} height={size} viewBox={`${-box / 2} ${-(tall + box) / 2 - 1} ${box} ${box}`}>
      {draw ? draw() : null}
    </Svg>
  );
}

export const hasLandmark = (id: string) => id in LANDMARKS;

const hash = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

/** How far a row of tiles reaches to each side, for the waves along the coast. */
const COAST = new Map<number, { lo: number; hi: number }>();
for (const t of LAND) {
  const s = rowOf(t);
  const { x } = tileXY(t.r, t.c);
  const row = COAST.get(s);
  if (!row) COAST.set(s, { lo: x, hi: x });
  else {
    row.lo = Math.min(row.lo, x);
    row.hi = Math.max(row.hi, x);
  }
}
const TILES = [...LAND].sort((a, b) => rowOf(a) - rowOf(b));
/** A stepping stone is four flat pebbles, this far from the middle of its tile. */
const STONES = [
  [-8, -2],
  [5, -3],
  [-1, 4],
  [9, 3],
];
/** A number as it is written in a path: two decimals at most. */
const num = (n: number) => String(Math.round(n * 100) / 100);
/** An oval as a piece of a path. */
const oval = (cx: number, cy: number, rx: number, ry: number) => `M${num(cx - rx)} ${num(cy)}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
/** The first row of the shore that is sand. */
const SAND_FROM = 76;

type Shapes = { waves: string[]; side: { earthL: string; stoneL: string; earthR: string; stoneR: string }; top: { grassA: string; grassB: string; sandA: string; sandB: string }; stones: { grass: string; sand: string } };
const SHAPES = new Map<string, Shapes>();
/** The shapes of one piece of ground. They do not depend on the screen, so each piece is worked out once. */
function shapesFor(y0: number, y1: number): Shapes {
  const key = `${y0},${y1}`;
  const had = SHAPES.get(key);
  if (had) return had;
  const W = TILE_W;
  const H = TILE_H;
  const D = DEPTH;
  const inPiece = (y: number, above: number, below: number) => y + below >= y0 && y - above <= y1;
  const mid = tileXY(0, 0).x;

  // Everything of one color in this piece is one shape, so the phone draws a few dozen shapes and not a thousand.
  // Waves come in three strengths. The order is the order they were drawn in tile by tile: earth, then the band of
  // stone at its foot, then the tops (a tile's side is only drawn where nothing stands in front of it, so no top
  // is ever under a side).
  const waves = ['', '', ''];
  const wave = (x: number, y: number, n: number) => {
    waves[Math.min(2, Math.floor(n * 3))] += `M${num(x)} ${num(y)}q4 -3 8 0q4 3 8 0`;
  };
  for (let s = -4; s <= LAST_ROW + 18; s += 2) {
    const y = rowY(s) + 10 + hash(s * 3.3) * 8;
    if (!inPiece(y, 6, 12)) continue;
    const row = COAST.get(s);
    const left = (row ? row.lo : mid) - W / 2 - 24 - hash(s * 1.7) * 40;
    const right = (row ? row.hi : mid) + W / 2 + 10 + hash(s * 2.9) * 40;
    wave(left, y, hash(s));
    wave(right, y + 6, hash(s + 9));
  }

  const quad = (pts: number[]) => `M${num(pts[0])} ${num(pts[1])}L${num(pts[2])} ${num(pts[3])}L${num(pts[4])} ${num(pts[5])}L${num(pts[6])} ${num(pts[7])}Z`;
  const side = { earthL: '', stoneL: '', earthR: '', stoneR: '' };
  const top = { grassA: '', grassB: '', sandA: '', sandB: '' };
  for (const { r, c } of TILES) {
    const { x, y } = tileXY(r, c);
    if (!inPiece(y, H / 2, H / 2 + D)) continue;
    if (!isLand(r + 1, c)) {
      side.earthL += quad([x - W / 2, y, x, y + H / 2, x, y + H / 2 + D, x - W / 2, y + D]);
      side.stoneL += quad([x - W / 2, y + D * 0.55, x, y + H / 2 + D * 0.55, x, y + H / 2 + D, x - W / 2, y + D]);
    }
    if (!isLand(r, c + 1)) {
      side.earthR += quad([x, y + H / 2, x + W / 2, y, x + W / 2, y + D, x, y + H / 2 + D]);
      side.stoneR += quad([x, y + H / 2 + D * 0.55, x + W / 2, y + D * 0.55, x + W / 2, y + D, x, y + H / 2 + D]);
    }
    const face = quad([x, y - H / 2, x + W / 2, y, x, y + H / 2, x - W / 2, y]);
    const light = (r + c) % 4 < 2;
    if (r + c >= SAND_FROM) top[light ? 'sandA' : 'sandB'] += face;
    else top[light ? 'grassA' : 'grassB'] += face;
  }

  const stones = { grass: '', sand: '' };
  for (const t of PATH) {
    const { x, y } = tileXY(t.r, t.c);
    if (!inPiece(y, 8, 8)) continue;
    for (const [a, b] of STONES) stones[t.r + t.c >= SAND_FROM ? 'sand' : 'grass'] += oval(x + a, y + b, 5.4, 2.7);
  }

  const made = { waves, side, top, stones };
  SHAPES.set(key, made);
  return made;
}

/**
 * One piece of the island's ground, from `y0` to `y1` down the drawing box: small waves on the sea, the lanterns
 * set afloat by the lantern line, the checkered land with earth and stone where a tile has nothing in front of it,
 * the stepping stones, and the jetty out to the ship. The ground is drawn in pieces so no picture is very tall.
 */
export function WorldGround({ k, y0, y1 }: { k: number; y0: number; y1: number }) {
  const inPiece = (y: number, above: number, below: number) => y + below >= y0 && y - above <= y1;
  const mid = tileXY(0, 0).x;
  const tip = tileXY(LAST_ROW / 2, LAST_ROW / 2);
  const ship = PLACE.ship ? tileXY(PLACE.ship.r, PLACE.ship.c) : tip;
  const pierTop = tip.y + 6;
  const pierEnd = ship.y + 4;
  const lamp = PLACE.others ? tileXY(PLACE.others.r, PLACE.others.c) : { x: mid, y: 0 };

  const { waves, side, top, stones } = shapesFor(y0, y1);

  return (
    <Svg width={VIEW_W * k} height={(y1 - y0) * k} viewBox={`0 ${y0} ${VIEW_W} ${y1 - y0}`}>
      {waves.map((d, i) => (d ? <Path key={i} d={d} stroke={HOME.seaLine} strokeWidth={1} fill="none" strokeLinecap="round" opacity={0.24 + i * 0.085} /> : null))}
      {/* lanterns on the water, up the coast from the lantern line */}
      {[
        [lamp.x + 34, lamp.y - 62, 1],
        [lamp.x + 12, lamp.y - 88, 0.8],
        [lamp.x + 50, lamp.y - 96, 0.7],
      ].map(([x, y, s], i) =>
        inPiece(y, 18, 8) ? (
          <G key={i} transform={`translate(${x} ${y}) scale(${s})`}>
            <Circle cx={0} cy={-3} r={12} fill={GLOW} opacity={0.1} />
            <Circle cx={0} cy={-3} r={6.5} fill={GLOW} opacity={0.16} />
            <Ellipse cx={0} cy={2.6} rx={6} ry={1.6} fill="#0d1830" opacity={0.5} />
            <Rect x={-3.4} y={-7} width={6.8} height={9} rx={2.2} fill="#ffd27a" />
          </G>
        ) : null,
      )}
      {side.earthL ? <Path d={side.earthL} fill="#6b4a34" /> : null}
      {side.earthR ? <Path d={side.earthR} fill="#573a28" /> : null}
      {side.stoneL ? <Path d={side.stoneL} fill="#57606b" /> : null}
      {side.stoneR ? <Path d={side.stoneR} fill="#474f59" /> : null}
      {top.grassA ? <Path d={top.grassA} fill={GRASS.a} stroke={GRASS.line} strokeWidth={0.5} /> : null}
      {top.grassB ? <Path d={top.grassB} fill={GRASS.b} stroke={GRASS.line} strokeWidth={0.5} /> : null}
      {top.sandA ? <Path d={top.sandA} fill={SAND.a} stroke={SAND.line} strokeWidth={0.5} /> : null}
      {top.sandB ? <Path d={top.sandB} fill={SAND.b} stroke={SAND.line} strokeWidth={0.5} /> : null}
      {stones.grass ? <Path d={stones.grass} fill={GRASS.path} opacity={0.85} /> : null}
      {stones.sand ? <Path d={stones.sand} fill="#a89878" opacity={0.85} /> : null}
      {/* the jetty, out from the island's tip to the ship */}
      {inPiece(pierTop, 0, pierEnd - pierTop + 16) ? (
        <>
          {Array.from({ length: Math.floor((pierEnd - pierTop) / 24) + 1 }, (_, i) => (
            <G key={i}>
              <Rect x={tip.x - 10.4} y={pierTop + 8 + i * 24} width={2.8} height={12} fill={DARK} />
              <Rect x={tip.x + 7.6} y={pierTop + 8 + i * 24} width={2.8} height={12} fill={DARK} />
            </G>
          ))}
          <Rect x={tip.x - 9} y={pierTop + 3} width={18} height={pierEnd - pierTop} fill={WOOD_R} />
          <Rect x={tip.x - 9} y={pierTop} width={18} height={pierEnd - pierTop} fill={WOOD_L} />
          {Array.from({ length: Math.floor((pierEnd - pierTop) / 6) }, (_, i) => (
            <Rect key={i} x={tip.x - 9} y={pierTop + 5 + i * 6} width={18} height={0.8} fill={WOOD_R} />
          ))}
          {/* a lamp at the end of it */}
          <Circle cx={tip.x - 9} cy={pierEnd - 22} r={11} fill={GLOW} opacity={0.14} />
          <Rect x={tip.x - 10} y={pierEnd - 18} width={2} height={18} fill={DARK} />
          <Rect x={tip.x - 12.4} y={pierEnd - 27} width={6.8} height={9} rx={2} fill="#ffd27a" stroke={DARK} strokeWidth={1} />
        </>
      ) : null}
    </Svg>
  );
}

/** The ground as the page uses it: drawn again only when the screen's size changes, not each time you tap a place. */
export const Ground = memo(WorldGround);
