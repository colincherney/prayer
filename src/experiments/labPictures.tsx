// A small picture for each experiment, shown in the Labs list. Drawn like the Advent pictures and the app's own art
// (see src/experiments/art.tsx): flat shapes on a night tile. Ten of them are Advent pictures that already fit.

import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Polygon, Rect } from 'react-native-svg';

import { ADVENT_NIGHT, AdventPicture } from '@/experiments/advent/pictures';
import { Moon, NOOK, Sparkle } from '@/experiments/art';

/** Experiments whose picture is one of the Advent calendar's, by day. */
const FROM_ADVENT: Record<string, number> = {
  hillBell: 16,
  streakFire: 17,
  pilgrimMap: 5,
  adventCalendar: 25,
  prayerGarden: 6,
  verseMemory: 18,
  lanternLake: 15,
  nightPrayer: 10,
  groupVillage: 4,
  candleWall: 3,
};

const GLASS = '#BCD3DC';
const eye = { stroke: NOOK.ink, strokeWidth: 0.9, fill: 'none', strokeLinecap: 'round' as const };

const OWN: Record<string, () => React.ReactNode> = {
  prayerIsland: () => (
    <>
      <Moon cx={39} cy={9} r={4} sky={ADVENT_NIGHT} />
      <Ellipse cx={24} cy={34} rx={22} ry={9.5} fill="#1b2c45" />
      <Ellipse cx={24} cy={34} rx={19} ry={7.6} fill="none" stroke="#5b7ea6" strokeWidth={0.6} opacity={0.6} />
      <Polygon points="6,27 24,36 24,41 6,32" fill="#6b4a34" />
      <Polygon points="24,36 42,27 42,32 24,41" fill="#573a28" />
      <Polygon points="24,18 42,27 24,36 6,27" fill="#56824f" />
      <Polygon points="24,18 33,22.5 24,27 15,22.5" fill="#4f7a4a" />
      <Polygon points="24,27 33,31.5 24,36 15,31.5" fill="#4f7a4a" />
      {/* a tree, a chapel and a candle */}
      <Rect x={13} y={22} width={2} height={4} fill="#6b4a34" />
      <Polygon points="9,22.5 19,22.5 14,13.5" fill="#3f6a48" />
      <Polygon points="10.5,17.5 17.5,17.5 14,9.5" fill="#4a7a52" />
      <Polygon points="26,27 32,30 32,22 26,19" fill="#d6cab3" />
      <Polygon points="32,30 38,27 38,19 32,22" fill="#b3a690" />
      <Polygon points="25,19 32,22.5 32,13" fill="#7a3b33" />
      <Polygon points="32,22.5 39,19 32,13" fill="#632e28" />
      <Rect x={31.5} y={7} width={1} height={6} fill="#e4dccb" />
      <Rect x={30} y={8.6} width={4} height={1} fill="#e4dccb" />
      <Polygon points="34,25 36,24 36,21.5 34,22.5" fill={NOOK.glow} />
      <Circle cx={21} cy={28.5} r={5} fill={NOOK.glow} opacity={0.16} />
      <Rect x={20} y={28} width={2} height={4.5} rx={0.6} fill="#efe6d2" />
      <Ellipse cx={21} cy={26.6} rx={1} ry={1.7} fill={NOOK.flame} />
    </>
  ),
  stainedGlass: () => (
    <>
      <Path d="M11 44 V20 A13 13 0 0 1 37 20 V44 Z" fill="#3B2F2A" />
      <Path d="M14 42 V20 A10 10 0 0 1 34 20 V42 Z" fill="#2F4E7A" />
      <Path d="M14 20 A10 10 0 0 1 24 10 V20 Z" fill="#3F6B57" />
      <Rect x={14} y={27} width={20} height={5} fill="#7A4A6B" />
      <Rect x={14} y={32} width={10} height={10} fill="#B5483A" />
      <Rect x={24} y={32} width={10} height={10} fill="#C08A3E" />
      <Path d="M24 10 V42 M14 27 H34 M14 32 H34 M14 20 H34" stroke="#3B2F2A" strokeWidth={1.3} />
      <Circle cx={24} cy={21} r={5.6} fill="#3B2F2A" />
      <Circle cx={24} cy={21} r={4.2} fill={NOOK.gold} />
      <Sparkle x={24} y={21} size={6} color={NOOK.goldSoft} />
      <Sparkle x={41} y={9} size={6} />
    </>
  ),
  hourglass: () => (
    <>
      <Rect x={14.5} y={10} width={1.8} height={28} fill={NOOK.wood} />
      <Rect x={31.7} y={10} width={1.8} height={28} fill={NOOK.wood} />
      <Path d="M17 10 H31 C31 18 26 21 26 24 C26 27 31 30 31 38 H17 C17 30 22 27 22 24 C22 21 17 18 17 10 Z" fill={GLASS} opacity={0.36} />
      <Path d="M19 15.5 H29 C28.3 19 25.5 21 24 22.8 C22.5 21 19.7 19 19 15.5 Z" fill={NOOK.gold} />
      <Rect x={23.6} y={22.5} width={0.8} height={10} fill={NOOK.gold} />
      <Path d="M18 38 C18.5 34 21 31.5 24 31.5 C27 31.5 29.5 34 30 38 Z" fill={NOOK.gold} />
      <Rect x={12.5} y={6.5} width={23} height={4.2} rx={2} fill={NOOK.woodLight} />
      <Rect x={12.5} y={37.3} width={23} height={4.2} rx={2} fill={NOOK.woodLight} />
    </>
  ),
  curioCabinet: () => (
    <>
      <Rect x={7} y={7} width={34} height={36} rx={3.5} fill={NOOK.woodLight} />
      <Rect x={24} y={7} width={17} height={36} rx={3.5} fill={NOOK.wood} />
      <Rect x={10} y={10.5} width={28} height={13.5} rx={1.5} fill="#33261D" />
      <Rect x={10} y={27} width={28} height={13} rx={1.5} fill="#33261D" />
      {/* top shelf: a candle, a bell, a jar */}
      <Circle cx={15.5} cy={15} r={3.6} fill={NOOK.glow} opacity={0.2} />
      <Rect x={14.3} y={17} width={2.4} height={7} rx={0.6} fill={NOOK.wool} />
      <Ellipse cx={15.5} cy={15.2} rx={1.1} ry={1.9} fill={NOOK.flame} />
      <Path d="M24 14.5 C21.8 14.5 21 17 20.8 20 C20.7 21.5 20.2 22.3 19.5 23 H28.5 C27.8 22.3 27.3 21.5 27.2 20 C27 17 26.2 14.5 24 14.5 Z" fill={NOOK.gold} />
      <Rect x={30.5} y={16} width={5.4} height={8} rx={1.6} fill={GLASS} opacity={0.85} />
      <Rect x={30.2} y={14.6} width={6} height={2} rx={0.8} fill={NOOK.woodLight} />
      <Circle cx={33.2} cy={21} r={1.1} fill={NOOK.gold} />
      {/* bottom shelf: a lamb, a heart, a star */}
      <Circle cx={15} cy={36} r={3.4} fill={NOOK.wool} />
      <Circle cx={17.8} cy={35.2} r={3} fill={NOOK.wool} />
      <Ellipse cx={20.4} cy={34} rx={1.9} ry={1.6} fill="#3a3030" />
      <Path d="M12 21 C5 15 2 11.5 2 8.5 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.5 C22 11.5 19 15 12 21 Z" fill={NOOK.blush} transform="translate(22.5 32) scale(0.34)" />
      <Sparkle x={33.5} y={35} size={7} />
    </>
  ),
  postcards: () => (
    <>
      <Rect x={5} y={12} width={38} height={25} rx={2.6} fill={NOOK.wool} transform="rotate(-6 24 24)" />
      <Path d="M8 15 H22 V34 H8 Z" fill={NOOK.skyMid} transform="rotate(-6 24 24)" />
      <Circle cx={17} cy={21} r={2.8} fill={NOOK.moon} transform="rotate(-6 24 24)" />
      <Path d="M8 34 V28 C11 25.5 14 27.5 16.5 26 C19 24.5 20.5 26 22 25 V34 Z" fill="#3F6245" transform="rotate(-6 24 24)" />
      <Rect x={25.5} y={24} width={13} height={1.5} rx={0.7} fill={NOOK.creamSoft} transform="rotate(-6 24 24)" />
      <Rect x={25.5} y={27.8} width={13} height={1.5} rx={0.7} fill={NOOK.creamSoft} transform="rotate(-6 24 24)" />
      <Rect x={25.5} y={31.6} width={8} height={1.5} rx={0.7} fill={NOOK.creamSoft} transform="rotate(-6 24 24)" />
      <Rect x={33} y={15} width={6.4} height={7} rx={1} fill={NOOK.roof} transform="rotate(-6 24 24)" />
      <Sparkle x={40} y={8} size={7} />
    </>
  ),
  gratitudeJar: () => (
    <>
      <Circle cx={24} cy={30} r={17} fill={NOOK.glow} opacity={0.1} />
      <Path d="M15 14 H33 C35.5 16 37 19 37 23 V37.5 C37 40.5 35 42.5 32 42.5 H16 C13 42.5 11 40.5 11 37.5 V23 C11 19 12.5 16 15 14 Z" fill={GLASS} opacity={0.28} />
      <Sparkle x={18} y={36} size={8} />
      <Sparkle x={27} y={37} size={9} color={NOOK.goldSoft} />
      <Sparkle x={31.5} y={30} size={7} />
      <Sparkle x={22} y={29} size={8} color={NOOK.goldSoft} />
      <Sparkle x={17} y={24} size={6} />
      <Sparkle x={27.5} y={22.5} size={6} />
      <Rect x={14} y={8} width={20} height={6} rx={2.4} fill={NOOK.woodLight} />
      <Rect x={24} y={8} width={10} height={6} rx={2.4} fill={NOOK.wood} />
      <Ellipse cx={14.6} cy={27} rx={0.8} ry={5} fill="#FFFFFF" opacity={0.22} />
    </>
  ),
  prayerBeads: () => (
    <>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + Math.PI / 2;
        return <Circle key={i} cx={24 + Math.cos(a) * 12.5} cy={18.5 + Math.sin(a) * 11} r={2.3} fill={i % 2 ? NOOK.woodLight : NOOK.wood} />;
      })}
      <Circle cx={24} cy={29.5} r={2.6} fill={NOOK.gold} />
      <Circle cx={24} cy={34.2} r={2} fill={NOOK.woodLight} />
      <Rect x={23} y={37} width={2} height={8.5} rx={0.6} fill={NOOK.gold} />
      <Rect x={20.6} y={39.2} width={6.8} height={2} rx={0.6} fill={NOOK.gold} />
    </>
  ),
  letterShare: () => (
    <>
      <Rect x={6} y={13} width={36} height={25} rx={3} fill={NOOK.wool} />
      <Path d="M6 16 C6 14.3 7.3 13 9 13 H39 C40.7 13 42 14.3 42 16 L24 29.5 Z" fill={NOOK.plaster} />
      <Circle cx={24} cy={28.5} r={4.6} fill={NOOK.roof} />
      <Rect x={23.4} y={25.6} width={1.2} height={5.8} rx={0.4} fill={NOOK.goldSoft} />
      <Rect x={21.8} y={27} width={4.4} height={1.2} rx={0.4} fill={NOOK.goldSoft} />
      <Sparkle x={38} y={8} size={7} />
      <Sparkle x={9} y={42} size={5} color={NOOK.goldSoft} />
    </>
  ),
  prayDrawer: () => (
    <>
      <Circle cx={24} cy={15} r={9.5} fill="#F7F2E8" />
      <Circle cx={20.6} cy={14} r={1.3} fill="#2B2420" />
      <Circle cx={27.4} cy={14} r={1.3} fill="#2B2420" />
      <Path d="M21.6 18 Q24 20 26.4 18" stroke="#2B2420" strokeWidth={1.1} fill="none" strokeLinecap="round" />
      <Circle cx={18.4} cy={17.2} r={1.5} fill="#F2B8A0" opacity={0.8} />
      <Circle cx={29.6} cy={17.2} r={1.5} fill="#F2B8A0" opacity={0.8} />
      <Ellipse cx={24} cy={26.4} rx={7} ry={1.6} fill="#000000" opacity={0.28} />
      <Path d="M2 48 V34 Q2 29 7 29 H41 Q46 29 46 34 V48 Z" fill="#FBF7EF" />
      <Rect x={20} y={31} width={8} height={1.6} rx={0.8} fill="#8A8470" opacity={0.6} />
      <Rect x={5.5} y={35.5} width={8} height={8} rx={2.4} fill="#22304f" />
      <Rect x={15.5} y={35.5} width={8} height={8} rx={2.4} fill="#22304f" />
      <Rect x={25.5} y={35.5} width={8} height={8} rx={2.4} fill="#22304f" />
      <Rect x={35.5} y={35.5} width={8} height={8} rx={2.4} fill="#22304f" />
      <Polygon points="7.6,41.6 9.5,42.6 9.5,39 7.6,38" fill="#d6cab3" />
      <Polygon points="9.5,42.6 11.4,41.6 11.4,38 9.5,39" fill="#b3a690" />
      <Polygon points="7.2,38.1 9.5,39.3 9.5,36.4" fill="#7a3b33" />
      <Polygon points="9.5,39.3 11.8,38.1 9.5,36.4" fill="#632e28" />
      <Rect x={18.5} y={37.6} width={2} height={3.6} rx={0.7} fill="#ffd27a" />
      <Rect x={28.4} y={38} width={2.4} height={3} fill="#c0463c" />
      <Rect x={29.2} y={41} width={0.8} height={1.8} fill="#3b2f2a" />
      <Polygon points="37.6,42.4 37.6,39.4 39.5,38.4 41.4,39.4 41.4,42.4" fill="#b98a4a" />
      <Path d="M21 6.4 l3 -3 l3 3" stroke={NOOK.gold} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  prayShelves: () => (
    <>
      <Rect x={5} y={6} width={11} height={11} rx={3} fill="#22304f" />
      <Rect x={18.5} y={6} width={11} height={11} rx={3} fill="#22304f" />
      <Rect x={32} y={6} width={11} height={11} rx={3} fill="#22304f" />
      <Polygon points="8,14.5 10.5,15.8 10.5,11 8,9.7" fill="#d6cab3" />
      <Polygon points="10.5,15.8 13,14.5 13,9.7 10.5,11" fill="#b3a690" />
      <Polygon points="7.4,9.8 10.5,11.4 10.5,7.4" fill="#7a3b33" />
      <Polygon points="10.5,11.4 13.6,9.8 10.5,7.4" fill="#632e28" />
      <Circle cx={24} cy={11.5} r={3.6} fill={NOOK.glow} opacity={0.2} />
      <Rect x={22.7} y={9} width={2.6} height={5.4} rx={0.9} fill="#ffd27a" />
      <Circle cx={37.5} cy={11.5} r={3.2} fill="#F4B860" />
      <Circle cx={37.5} cy={12.4} r={1.7} fill="#FFE7A8" />
      <Rect x={3} y={19} width={42} height={2.4} rx={1.2} fill="#9a6844" />
      <Rect x={5} y={25} width={11} height={11} rx={3} fill="#22304f" />
      <Rect x={18.5} y={25} width={11} height={11} rx={3} fill="#22304f" />
      <Rect x={32} y={25} width={11} height={11} rx={3} fill="#22304f" />
      <Circle cx={10.5} cy={30.5} r={2.6} fill="#8fb0d8" />
      <Circle cx={10.5} cy={30.5} r={1.2} fill="#22304f" />
      <Polygon points="20.6,33.6 24,27 27.4,33.6" fill="#6f9160" />
      <Rect x={23.5} y={33} width={1} height={2} fill="#6b4a34" />
      <Polygon points="35,33.6 35,28.4 37.5,27.2 40,28.4 40,33.6" fill="#b98a4a" />
      <Rect x={36.6} y={30.4} width={1.8} height={3.2} fill="#3b2f2a" />
      <Rect x={3} y={38} width={42} height={2.4} rx={1.2} fill="#9a6844" />
      <Rect x={6} y={40.4} width={1.6} height={4} fill="#7d5436" />
      <Rect x={40.4} y={40.4} width={1.6} height={4} fill="#7d5436" />
    </>
  ),
  // the island tab: a long island down the picture, the chapel at its head and the story's ship at its foot
  islandTab: () => (
    <>
      <Polygon points="24,3 38,10 24,17 10,10" fill="#56824f" />
      <Polygon points="10,10 24,17 24,20 10,13" fill="#6b4a34" />
      <Polygon points="24,17 38,10 38,13 24,20" fill="#573a28" />
      <Polygon points="24,16 36,22 24,28 12,22" fill="#4f7a4a" />
      <Polygon points="12,22 24,28 24,31 12,25" fill="#6b4a34" />
      <Polygon points="24,28 36,22 36,25 24,31" fill="#573a28" />
      <Polygon points="24,27 33,31.5 24,36 15,31.5" fill="#d3b47c" />
      <Polygon points="15,31.5 24,36 24,38.6 15,34.1" fill="#6b4a34" />
      <Polygon points="24,36 33,31.5 33,34.1 24,38.6" fill="#573a28" />
      <Circle cx={24} cy={6.4} r={6} fill={NOOK.glow} opacity={0.16} />
      <Rect x={21.6} y={5.4} width={4.8} height={5} fill="#d6cab3" />
      <Polygon points="20.8,5.8 24,2.2 27.2,5.8" fill="#7a3b33" />
      <Circle cx={18} cy={21.4} r={1.3} fill="#ffcf6e" />
      <Circle cx={30} cy={23} r={1.3} fill="#ffcf6e" />
      <Circle cx={24} cy={31} r={1.2} fill="#ffcf6e" />
      <Rect x={23.2} y={36} width={1.6} height={6.4} fill="#9a6844" />
      <Path d="M26 43 H37 L35.2 45.8 H27.8 Z" fill="#7d5436" />
      <Polygon points="31.4,34.6 31.4,42.2 37,42.2" fill="#f4ecd8" />
      <Polygon points="30.4,36.4 30.4,42.2 26.8,42.2" fill="#e0d5ba" />
    </>
  ),
  // the day home: the sun coming up over the hills, and the four parts of the day as dots under them
  hoursHome: () => (
    <>
      <Rect x={0} y={0} width={48} height={30} fill="#4B4A8F" />
      <Rect x={0} y={14} width={48} height={5} fill="#8C6BA8" />
      <Rect x={0} y={19} width={48} height={5} fill="#E48C9A" />
      <Rect x={0} y={24} width={48} height={6} fill="#F6B47B" />
      <Circle cx={16} cy={28} r={11} fill={NOOK.glow} opacity={0.3} />
      <Circle cx={16} cy={28} r={6.4} fill="#FFE9A8" />
      <Path d="M0 28 C10 23 20 24 30 27.4 C38 30 44 28.6 48 26.4 V48 H0 Z" fill="#6B5E9C" />
      <Path d="M0 34 C12 28.6 24 31.4 34 33.6 C41 35 45 33.4 48 32 V48 H0 Z" fill="#3F4A78" />
      <Circle cx={39} cy={30} r={3.4} fill="#2F3960" />
      <Rect x={38.5} y={31} width={1} height={3.6} fill="#2F3960" />
      <Circle cx={12} cy={41.4} r={2.2} fill="#FFE9A8" />
      <Circle cx={20} cy={41.4} r={1.6} fill={NOOK.cream} opacity={0.5} />
      <Circle cx={28} cy={41.4} r={1.6} fill={NOOK.cream} opacity={0.5} />
      <Circle cx={36} cy={41.4} r={1.6} fill={NOOK.cream} opacity={0.5} />
    </>
  ),
  islandHome: () => (
    <>
      <Ellipse cx={24} cy={30} rx={24} ry={12} fill="#1b2a4a" />
      <Polygon points="24,17 44,27 24,37 4,27" fill="#56824f" />
      <Polygon points="4,27 24,37 24,42 4,32" fill="#6b4a34" />
      <Polygon points="24,37 44,27 44,32 24,42" fill="#573a28" />
      <Circle cx={24} cy={15} r={8} fill={NOOK.glow} opacity={0.14} />
      <Polygon points="18,21 24,24 24,15 18,12" fill="#d6cab3" />
      <Polygon points="24,24 30,21 30,12 24,15" fill="#b3a690" />
      <Polygon points="17,12 24,15.6 24,7" fill="#7a3b33" />
      <Polygon points="24,15.6 31,12 24,7" fill="#632e28" />
      <Rect x={23.5} y={2.6} width={1} height={5} fill="#e4dccb" />
      <Rect x={22.2} y={3.8} width={3.6} height={1} fill="#e4dccb" />
      <Polygon points="25.6,21.6 28.4,20.2 28.4,16 25.6,17.4" fill={NOOK.glow} />
      <Polygon points="7,27 11,29 11,25 7,23" fill="#9a6844" />
      <Polygon points="11,29 15,27 15,23 11,25" fill="#7d5436" />
      <Polygon points="6.4,23 11,25.4 11,20.6" fill="#6f9160" />
      <Polygon points="11,25.4 15.6,23 11,20.6" fill="#557548" />
      <Rect x={36.4} y={19} width={1.2} height={8} fill="#3b2f2a" />
      <Rect x={34.6} y={19.4} width={4.8} height={5} rx={1.4} fill="#ffd27a" />
      <Rect x={23.4} y={27} width={1.2} height={7} fill="#6b4a34" />
      <Polygon points="20,27.6 27,27.6 28.6,29.2 27,30.8 20,30.8" fill="#b98a4a" />
      <Circle cx={41} cy={40} r={3.4} fill={NOOK.glow} opacity={0.18} />
      <Rect x={39.8} y={38} width={2.4} height={3.4} rx={0.8} fill="#ffd27a" />
    </>
  ),
  morningOffering: () => (
    <>
      <Rect x={0} y={0} width={48} height={36} fill="#2B2A50" />
      <Rect x={0} y={36} width={48} height={12} fill="#4A3340" />
      <Rect x={0} y={34} width={48} height={2} fill="#1F1E42" />
      <Rect x={15} y={8} width={18} height={22} fill="#4B4A8F" />
      <Rect x={15} y={15} width={18} height={15} fill="#E48C9A" />
      <Rect x={15} y={20} width={18} height={10} fill="#F6B47B" />
      <Circle cx={25} cy={22} r={6.4} fill={NOOK.glow} opacity={0.35} />
      <Circle cx={25} cy={22} r={3.6} fill="#FFE9A8" />
      <Path d="M15 25 C20 22 27 23 33 25.4 V30 H15 Z" fill="#6B5E9C" />
      <Path d="M15 28 C21 26 28 27.4 33 27 V30 H15 Z" fill="#3F4A78" />
      <Rect x={14} y={7} width={20} height={1.6} fill={NOOK.woodLight} />
      <Rect x={14} y={7} width={1.6} height={24} fill={NOOK.woodLight} />
      <Rect x={32.4} y={7} width={1.6} height={24} fill={NOOK.wood} />
      <Rect x={23.5} y={8} width={1} height={22} fill={NOOK.woodLight} />
      <Rect x={15} y={17.6} width={18} height={1} fill={NOOK.woodLight} />
      <Rect x={12} y={30} width={24} height={2.2} rx={1} fill={NOOK.woodLight} />
      <Rect x={5} y={7.4} width={8.6} height={23} rx={1} fill="#4F7A6A" />
      <Rect x={34.4} y={7.4} width={8.6} height={23} rx={1} fill="#4F7A6A" />
      {[10, 13.4, 16.8, 20.2, 23.6, 27].map(y => (
        <React.Fragment key={y}>
          <Rect x={6.2} y={y} width={6.2} height={2} rx={0.6} fill="#63907E" />
          <Rect x={35.6} y={y} width={6.2} height={2} rx={0.6} fill="#63907E" />
        </React.Fragment>
      ))}
      <Path d="M17 36.5 L31 36.5 L35 46 L13 46 Z" fill="#FFD27A" opacity={0.22} />
    </>
  ),
  theWell: () => (
    <>
      <Moon cx={40} cy={8} r={3.6} sky={ADVENT_NIGHT} />
      <Path d="M0 39 C12 35 30 38 48 36 V48 H0 Z" fill={NOOK.hillFar} />
      <Ellipse cx={24} cy={42.5} rx={16} ry={2.6} fill="#000000" opacity={0.28} />
      <Rect x={13.4} y={15} width={2.6} height={16} fill={NOOK.wood} />
      <Rect x={32} y={15} width={2.6} height={16} fill={NOOK.woodDark} />
      <Rect x={14} y={17.6} width={20} height={2.2} rx={1.1} fill={NOOK.woodLight} />
      <Path d="M8 16 L24 6 L40 16 Z" fill={NOOK.roof} stroke={NOOK.roof} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d="M24 6 L40 16 H24 Z" fill={NOOK.roofShade} stroke={NOOK.roofShade} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d="M10 30 V38.5 A14 3.8 0 0 0 38 38.5 V30 Z" fill="#6D6860" />
      <Rect x={11.5} y={34.6} width={6} height={3} rx={1.2} fill={NOOK.stone} />
      <Rect x={18.6} y={35.8} width={7} height={3} rx={1.2} fill="#B3ADA2" />
      <Rect x={26.8} y={35.4} width={6.4} height={3} rx={1.2} fill={NOOK.stone} />
      <Rect x={14.6} y={39.2} width={7} height={2.6} rx={1.2} fill="#A39D92" />
      <Rect x={23} y={39.6} width={7.4} height={2.6} rx={1.2} fill={NOOK.stone} />
      <Ellipse cx={24} cy={30} rx={14} ry={3.8} fill="#B3ADA2" />
      <Ellipse cx={24} cy={30} rx={10.8} ry={2.5} fill="#0A0F1E" />
      <Rect x={23.6} y={19.6} width={0.8} height={4.6} fill="#C9B48E" />
      <Circle cx={24} cy={23} r={4.2} fill={NOOK.glow} opacity={0.2} />
      <Path d="M21 24.4 H27 L26.2 29.4 H21.8 Z" fill={NOOK.woodLight} />
      <Sparkle x={24} y={22.6} size={5.4} color={NOOK.goldSoft} />
    </>
  ),
  nightSky: () => (
    <>
      <Path d="M8 34 L18 18 L28 27 L38 10" stroke={NOOK.gold} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.18} />
      <Path d="M8 34 L18 18 L28 27 L38 10" stroke={NOOK.goldSoft} strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Sparkle x={8} y={34} size={9} />
      <Sparkle x={18} y={18} size={11} />
      <Sparkle x={28} y={27} size={9} />
      <Sparkle x={38} y={10} size={12} />
      <Circle cx={40} cy={30} r={0.9} fill={NOOK.cream} />
      <Circle cx={10} cy={10} r={0.8} fill={NOOK.cream} />
      <Circle cx={30} cy={42} r={0.8} fill={NOOK.cream} />
      <Path d="M0 44 C12 39 30 43 48 40 V48 H0 Z" fill={NOOK.hillFar} />
    </>
  ),
  // Slow reading: an open book with one line lit, and a candle beside it.
  slowReading: () => (
    <>
      <Circle cx={37} cy={17} r={11} fill="#ffcf6e" opacity={0.14} />
      <Circle cx={37} cy={17} r={6} fill="#ffcf6e" opacity={0.2} />
      <Polygon points="4,38 21,41.4 38,38 38,36 21,39.4 4,36" fill="#7a3b33" />
      <Polygon points="5,36.4 21,39.4 21,19.4 5,16.4" fill="#f4ecd8" />
      <Polygon points="21,39.4 33,37.2 33,17.2 21,19.4" fill="#e4d9c0" />
      <Path d="M8 21.6 L18.4 23.6 M8 25.8 L18.4 27.8 M8 34.2 L15 35.5" stroke="#b3a688" strokeWidth={1.3} strokeLinecap="round" fill="none" />
      <Path d="M8 30 L18.4 32" stroke="#c8862e" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M23.6 23.4 L30.6 22.1 M23.6 27.6 L30.6 26.3 M23.6 31.8 L30.6 30.5" stroke="#b3a688" strokeWidth={1.3} strokeLinecap="round" fill="none" />
      <Rect x={35} y={26} width={5} height={13} rx={1} fill="#efe3cc" />
      <Rect x={37.5} y={26} width={2.5} height={13} fill="#cdbe9f" />
      <Ellipse cx={37.5} cy={20.6} rx={2.3} ry={4.4} fill="#ffb547" />
      <Ellipse cx={37.5} cy={21.8} rx={1.1} ry={2.4} fill="#ffe2a0" />
    </>
  ),
  breathPrayer: () => (
    <>
      <Circle cx={24} cy={24} r={20} fill={NOOK.sage} opacity={0.12} />
      <Circle cx={24} cy={24} r={14.5} fill={NOOK.sage} opacity={0.2} />
      <Circle cx={24} cy={24} r={9.5} fill={NOOK.sage} />
      <Path d="M19.8 23.5 q1.4 1.3 2.8 0 M25.4 23.5 q1.4 1.3 2.8 0" {...eye} />
      <Circle cx={19.2} cy={26.4} r={1.4} fill={NOOK.blush} opacity={0.7} />
      <Circle cx={28.8} cy={26.4} r={1.4} fill={NOOK.blush} opacity={0.7} />
      <Path d="M22.9 27.2 q1.1 1 2.2 0" {...eye} />
    </>
  ),
};

/** The experiment's picture on a rounded night tile. */
export function LabPicture({ id, size }: { id: string; size: number }) {
  const day = FROM_ADVENT[id];
  const draw = OWN[id];
  const art = size * 0.84;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.26, backgroundColor: ADVENT_NIGHT, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {day ? (
        <AdventPicture day={day} size={art} />
      ) : draw ? (
        <Svg width={art} height={art} viewBox="0 0 48 48">
          {draw()}
        </Svg>
      ) : (
        <Svg width={art} height={art} viewBox="0 0 48 48">
          <Sparkle x={24} y={24} size={22} />
        </Svg>
      )}
    </View>
  );
}
