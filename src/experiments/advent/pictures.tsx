// The 25 little pictures behind the Advent calendar's doors (src/app/labs/advent.tsx), one for each day's verse.
// Drawn the way the app's own art is drawn (see src/experiments/art.tsx): flat fills, no outlines, round shapes,
// cream and gold on a night sky, small faces with dot eyes and blush. Each picture is a 48 x 48 box.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';

import { GroundShadow, NOOK, Sparkle } from '@/experiments/art';

/** The night behind every door. The pictures are drawn to sit on this color. */
export const ADVENT_NIGHT = NOOK.sky;

const FACE = '#F1E2CC';
const HAY = '#E3C26A';
const WALL = '#D6CAB3';
const WALL_SHADE = '#B3A690';
const DARK = '#3B2F2A';
const eye = { fill: NOOK.ink };
const line = { stroke: NOOK.ink, strokeWidth: 0.9, fill: 'none', strokeLinecap: 'round' as const };
const blush = { fill: NOOK.blush, opacity: 0.6 };

const Hills = ({ y = 38 }: { y?: number }) => (
  <>
    <Path d={`M0 ${y} C10 ${y - 7} 20 ${y - 2} 28 ${y - 4} C36 ${y - 6} 42 ${y - 1} 48 ${y - 3} V48 H0 Z`} fill={NOOK.hillFar} />
    <Path d={`M0 ${y + 5} C12 ${y + 1} 30 ${y + 4} 48 ${y + 1} V48 H0 Z`} fill={NOOK.hillNear} />
  </>
);

const Glow = ({ cx, cy, r, o = 0.16 }: { cx: number; cy: number; r: number; o?: number }) => <Circle cx={cx} cy={cy} r={r} fill={NOOK.glow} opacity={o} />;

/** A sleeping baby's face in a cream hood, centered on (cx, cy). */
const BabyFace = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <>
    <Circle cx={cx} cy={cy - r * 0.12} r={r * 1.24} fill={NOOK.wool} />
    <Circle cx={cx} cy={cy} r={r} fill={FACE} />
    <Path d={`M${cx - r * 0.55} ${cy} q${r * 0.2} ${r * 0.22} ${r * 0.4} 0 M${cx + r * 0.15} ${cy} q${r * 0.2} ${r * 0.22} ${r * 0.4} 0`} {...line} />
    <Circle cx={cx - r * 0.62} cy={cy + r * 0.38} r={r * 0.2} {...blush} />
    <Circle cx={cx + r * 0.62} cy={cy + r * 0.38} r={r * 0.2} {...blush} />
  </>
);

const PICTURES: (() => React.ReactNode)[] = [
  // 1. The people that walked in darkness have seen a great light.
  () => (
    <>
      <Hills />
      <Glow cx={24} cy={17} r={14} />
      <Sparkle x={24} y={17} size={24} />
      <Sparkle x={9} y={11} size={6} color={NOOK.goldSoft} />
      <Sparkle x={40} y={27} size={5} color={NOOK.goldSoft} />
    </>
  ),
  // 2. For unto us a child is born.
  () => (
    <>
      <Ellipse cx={24} cy={7} rx={7} ry={2} stroke={NOOK.gold} strokeWidth={1.6} fill="none" />
      <Ellipse cx={24} cy={33} rx={13} ry={10} fill={NOOK.wool} />
      <Path d="M12.5 30 Q24 39 35.5 30" stroke={NOOK.plaster} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <Path d="M14 35.5 Q24 43 34 35.5" stroke={NOOK.plaster} strokeWidth={2.4} fill="none" strokeLinecap="round" />
      <BabyFace cx={24} cy={19} r={8} />
    </>
  ),
  // 3. Immanuel, God with us: a candle in the window.
  () => (
    <>
      <Path d="M9 43 V20 A15 15 0 0 1 39 20 V43 Z" fill={NOOK.woodLight} />
      <Path d="M12.5 43 V20 A11.5 11.5 0 0 1 35.5 20 V43 Z" fill={NOOK.skyMid} />
      <Glow cx={24} cy={26} r={10} o={0.24} />
      <Rect x={21.5} y={29} width={5} height={13} rx={1.2} fill={NOOK.cream} />
      <Ellipse cx={24} cy={25} rx={2.4} ry={4} fill={NOOK.flame} />
      <Ellipse cx={24} cy={26} rx={1.1} ry={2} fill={NOOK.goldSoft} />
      <Rect x={6.5} y={41.5} width={35} height={4} rx={2} fill={NOOK.wood} />
    </>
  ),
  // 4. But thou, Bethlehem, though thou be little.
  () => (
    <>
      <Sparkle x={37} y={9} size={10} />
      <Circle cx={10} cy={8} r={0.9} fill={NOOK.cream} />
      <Circle cx={22} cy={13} r={0.7} fill={NOOK.cream} />
      <Rect x={5} y={29} width={12} height={12} fill={WALL} />
      <Polygon points="4,29 11,21.5 18,29" fill={NOOK.roof} />
      <Rect x={9.5} y={33} width={3} height={4.5} rx={1} fill={NOOK.glow} />
      <Rect x={18} y={25} width={13} height={16} fill={WALL_SHADE} />
      <Path d="M18 25 A6.5 6.5 0 0 1 31 25 Z" fill={NOOK.roofShade} />
      <Rect x={23} y={30} width={3} height={5.5} rx={1.5} fill={NOOK.glow} />
      <Rect x={32} y={31} width={11} height={10} fill={WALL} />
      <Rect x={31} y={29} width={13} height={2.6} rx={1} fill={NOOK.roof} />
      <Rect x={36} y={34} width={3} height={4} rx={1} fill={NOOK.glow} />
      <Rect x={0} y={41} width={48} height={7} fill={NOOK.hillNear} />
    </>
  ),
  // 5. Prepare ye the way of the LORD.
  () => (
    <>
      <Hills y={30} />
      <Path d="M18 48 C26 43 36 43 31 36 C27 31 19 32 26 25" stroke="#3A3866" strokeWidth={6} fill="none" strokeLinecap="round" />
      <Path d="M18 48 C26 43 36 43 31 36 C27 31 19 32 26 25" stroke={NOOK.goldSoft} strokeOpacity={0.6} strokeWidth={1} strokeDasharray="2 3" fill="none" strokeLinecap="round" />
      <Glow cx={27} cy={13} r={8} />
      <Sparkle x={27} y={13} size={12} />
    </>
  ),
  // 6. A Branch shall grow out of his roots.
  () => (
    <>
      <GroundShadow cx={24} cy={42} rx={15} />
      <Rect x={15} y={31} width={18} height={11} rx={2} fill={NOOK.wood} />
      <Ellipse cx={24} cy={31} rx={9} ry={3} fill={NOOK.woodLight} />
      <Ellipse cx={24} cy={31} rx={4.6} ry={1.5} fill={NOOK.wood} opacity={0.5} />
      <Path d="M24 31 C24 25 25 20 24 14" stroke={NOOK.leaf} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Ellipse cx={20} cy={21} rx={4.4} ry={2.1} fill={NOOK.leaf} transform="rotate(-30 20 21)" />
      <Ellipse cx={28.5} cy={17.5} rx={4.4} ry={2.1} fill="#8FB37A" transform="rotate(30 28.5 17.5)" />
      <Ellipse cx={24} cy={11.5} rx={2.3} ry={3.8} fill="#8FB37A" />
      <Sparkle x={36} y={10} size={7} color={NOOK.goldSoft} />
    </>
  ),
  // 7. Fear not, Mary: an angel.
  () => (
    <>
      <Ellipse cx={24} cy={5.5} rx={6} ry={1.8} stroke={NOOK.gold} strokeWidth={1.6} fill="none" />
      <Ellipse cx={12.5} cy={25} rx={9} ry={5} fill={NOOK.goldSoft} transform="rotate(-28 12.5 25)" />
      <Ellipse cx={35.5} cy={25} rx={9} ry={5} fill={NOOK.goldSoft} transform="rotate(28 35.5 25)" />
      <Path d="M24 17 C29 17 31 22 33 30 L36 42 H12 L15 30 C17 22 19 17 24 17 Z" fill={NOOK.wool} />
      <Circle cx={24} cy={13} r={7.2} fill={NOOK.woodLight} />
      <Circle cx={24} cy={15} r={5.8} fill={FACE} />
      <Circle cx={21.8} cy={15} r={0.95} {...eye} />
      <Circle cx={26.2} cy={15} r={0.95} {...eye} />
      <Circle cx={20} cy={17.2} r={1.3} {...blush} />
      <Circle cx={28} cy={17.2} r={1.3} {...blush} />
      <Path d="M23 17.6 q1 0.9 2 0" {...line} />
      <Sparkle x={40} y={10} size={6} />
    </>
  ),
  // 8. Behold the handmaid of the Lord: a lily.
  () => (
    <>
      <Path d="M24 45 C24 37 23 31 24 24" stroke={NOOK.leaf} strokeWidth={2.2} fill="none" strokeLinecap="round" />
      <Ellipse cx={18.5} cy={37} rx={5} ry={2.1} fill={NOOK.leaf} transform="rotate(35 18.5 37)" />
      <Ellipse cx={29.5} cy={33.5} rx={5} ry={2.1} fill="#8FB37A" transform="rotate(-35 29.5 33.5)" />
      <Ellipse cx={16.5} cy={18} rx={4.2} ry={9} fill={NOOK.plaster} transform="rotate(-38 16.5 18)" />
      <Ellipse cx={31.5} cy={18} rx={4.2} ry={9} fill={NOOK.plaster} transform="rotate(38 31.5 18)" />
      <Ellipse cx={24} cy={15} rx={4.6} ry={10} fill={NOOK.wool} />
      <Circle cx={24} cy={21.5} r={2.3} fill={NOOK.gold} />
    </>
  ),
  // 9. My soul doth magnify the Lord: a song.
  () => (
    <>
      <Path d="M15 34 V17 L28 14 V31" stroke={NOOK.sage} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M15 21 L28 18" stroke={NOOK.sage} strokeWidth={2.2} strokeLinecap="round" />
      <Ellipse cx={11.8} cy={34.4} rx={3.8} ry={2.8} fill={NOOK.sage} transform="rotate(-18 11.8 34.4)" />
      <Ellipse cx={24.8} cy={31.4} rx={3.8} ry={2.8} fill={NOOK.sage} transform="rotate(-18 24.8 31.4)" />
      <Path d="M37 31 V18 q5 1.5 4 7" stroke={NOOK.goldSoft} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Ellipse cx={34.6} cy={31.3} rx={3} ry={2.2} fill={NOOK.goldSoft} transform="rotate(-18 34.6 31.3)" />
      <Path d="M12 21 C5 15 2 11.5 2 8.5 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.5 C22 11.5 19 15 12 21 Z" fill={NOOK.blush} transform="translate(31 3) scale(0.4)" />
      <Sparkle x={9} y={13} size={6} />
    </>
  ),
  // 10. Joseph, fear not: a dream in the night.
  () => (
    <>
      <Circle cx={21} cy={25} r={13.5} fill={NOOK.moon} />
      <Circle cx={27} cy={21} r={12.4} fill={ADVENT_NIGHT} />
      <Sparkle x={34} y={16} size={10} />
      <Sparkle x={38} y={34} size={5} color={NOOK.goldSoft} />
      <Circle cx={12} cy={8} r={0.9} fill={NOOK.cream} />
      <Circle cx={30} cy={40} r={0.8} fill={NOOK.cream} />
    </>
  ),
  // 11. He shall save his people: a heart.
  () => (
    <>
      <Glow cx={24} cy={24} r={18} o={0.12} />
      <Path d="M12 21 C5 15 2 11.5 2 8.5 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.5 C22 11.5 19 15 12 21 Z" fill={NOOK.blush} transform="translate(6.6 6.8) scale(1.45)" />
      <Ellipse cx={17} cy={17.5} rx={2.2} ry={3.4} fill="#F6C3B8" transform="rotate(-30 17 17.5)" />
      <Sparkle x={38} y={11} size={7} />
    </>
  ),
  // 12. The dayspring from on high hath visited us.
  () => (
    <>
      <Glow cx={24} cy={33} r={19} o={0.13} />
      <Path d="M24 14 V10 M12.7 18.7 L9.9 15.9 M35.3 18.7 L38.1 15.9 M8 30 H4 M40 30 H44" stroke={NOOK.goldSoft} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={24} cy={33} r={11.5} fill={NOOK.gold} />
      <Path d="M0 36 C12 31 30 34 48 30 V48 H0 Z" fill={NOOK.hillFar} />
      <Path d="M0 41 C14 37 32 41 48 38 V48 H0 Z" fill={NOOK.hillNear} />
    </>
  ),
  // 13. There went out a decree: a scroll.
  () => (
    <>
      <Rect x={12} y={12} width={24} height={26} fill={NOOK.plaster} />
      <Rect x={9} y={9} width={30} height={6} rx={3} fill={NOOK.wool} />
      <Rect x={9} y={35} width={30} height={6} rx={3} fill={NOOK.wool} />
      <Circle cx={9.5} cy={12} r={2.2} fill={NOOK.woodLight} />
      <Circle cx={38.5} cy={12} r={2.2} fill={NOOK.woodLight} />
      <Circle cx={9.5} cy={38} r={2.2} fill={NOOK.woodLight} />
      <Circle cx={38.5} cy={38} r={2.2} fill={NOOK.woodLight} />
      <Rect x={16} y={19} width={16} height={1.6} rx={0.8} fill={WALL_SHADE} />
      <Rect x={16} y={23} width={12} height={1.6} rx={0.8} fill={WALL_SHADE} />
      <Rect x={16} y={27} width={9} height={1.6} rx={0.8} fill={WALL_SHADE} />
      <Circle cx={30.5} cy={29.5} r={3.4} fill={NOOK.roof} />
    </>
  ),
  // 14. Joseph also went up to Bethlehem: the donkey.
  () => (
    <>
      <Ellipse cx={15} cy={13} rx={4.2} ry={10.5} fill="#A39D94" transform="rotate(-14 15 13)" />
      <Ellipse cx={15} cy={13.5} rx={1.9} ry={7} fill="#D9CFC4" transform="rotate(-14 15 13.5)" />
      <Ellipse cx={33} cy={13} rx={4.2} ry={10.5} fill="#A39D94" transform="rotate(14 33 13)" />
      <Ellipse cx={33} cy={13.5} rx={1.9} ry={7} fill="#D9CFC4" transform="rotate(14 33 13.5)" />
      <Ellipse cx={24} cy={26} rx={12.5} ry={11.5} fill="#A39D94" />
      <Ellipse cx={24} cy={34} rx={9.5} ry={7} fill="#E6E1D6" />
      <Circle cx={21} cy={34.5} r={1.1} fill={NOOK.stoneShade} />
      <Circle cx={27} cy={34.5} r={1.1} fill={NOOK.stoneShade} />
      <Circle cx={19.2} cy={24.5} r={1.7} {...eye} />
      <Circle cx={28.8} cy={24.5} r={1.7} {...eye} />
      <Circle cx={19.7} cy={24} r={0.55} fill="#FFFFFF" />
      <Circle cx={29.3} cy={24} r={0.55} fill="#FFFFFF" />
      <Circle cx={14.8} cy={28.5} r={2.1} {...blush} />
      <Circle cx={33.2} cy={28.5} r={2.1} {...blush} />
      <Circle cx={21.5} cy={15.5} r={3} fill="#6F6A62" />
      <Circle cx={26.5} cy={15.5} r={3} fill="#6F6A62" />
      <Circle cx={24} cy={13.8} r={3.2} fill="#6F6A62" />
    </>
  ),
  // 15. Arise, shine; for thy light is come: a lantern.
  () => (
    <>
      <Glow cx={24} cy={26} r={17} o={0.2} />
      <Path d="M20 11 A4 4 0 0 1 28 11" stroke={DARK} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Polygon points="14.5,17 33.5,17 24,10" fill={DARK} />
      <Rect x={16} y={17} width={16} height={20} rx={2} fill={NOOK.bulb} />
      <Rect x={23.2} y={17} width={1.6} height={20} fill={DARK} />
      <Ellipse cx={24} cy={28.5} rx={2.6} ry={4} fill="#FFF1C9" />
      <Rect x={14} y={36.5} width={20} height={4} rx={1.5} fill={DARK} />
    </>
  ),
  // 16. He will joy over thee with singing: a bell.
  () => (
    <>
      <Rect x={21.5} y={5} width={5} height={5.5} rx={1.5} fill={NOOK.woodDark} />
      <Circle cx={24} cy={42.3} r={2.7} fill={NOOK.woodDark} />
      <Path d="M24 9 C17 9 14 16 13.5 25 C13 31 11 35 8 38 H40 C37 35 35 31 34.5 25 C34 16 31 9 24 9 Z" fill={NOOK.gold} />
      <Path d="M24 9 C31 9 34 16 34.5 25 C35 31 37 35 40 38 H28 C30 30 30 17 24 9 Z" fill={NOOK.goldDeep} />
      <Rect x={6} y={36.5} width={36} height={4} rx={2} fill={NOOK.goldDeep} />
      <Rect x={6} y={36.5} width={19} height={4} rx={2} fill={NOOK.gold} />
      <Ellipse cx={18.5} cy={22} rx={1.8} ry={6} fill={NOOK.goldSoft} opacity={0.85} transform="rotate(12 18.5 22)" />
      <Path d="M7 19 L3.5 17 M7.5 25.5 L3.5 26.5 M41 19 L44.5 17 M40.5 25.5 L44.5 26.5" stroke={NOOK.gold} strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),
  // 17. The light shineth in darkness: a small brave flame.
  () => (
    <>
      <Glow cx={24} cy={24} r={20} o={0.09} />
      <Glow cx={24} cy={25} r={13} o={0.16} />
      <Rect x={20.5} y={36} width={7} height={8} rx={1.6} fill={NOOK.wool} />
      <Path d="M24 9 C29.5 16.5 32.5 21 32.5 27 A8.5 8.5 0 0 1 15.5 27 C15.5 21 18.5 16.5 24 9 Z" fill={NOOK.flame} />
      <Path d="M24 18 C26.8 22 28.5 24.5 28.5 28.5 A4.5 4.5 0 0 1 19.5 28.5 C19.5 24.5 21.2 22 24 18 Z" fill={NOOK.goldSoft} />
      <Circle cx={22.4} cy={27.6} r={0.85} {...eye} />
      <Circle cx={25.6} cy={27.6} r={0.85} {...eye} />
      <Path d="M23 29.7 q1 0.9 2 0" {...line} />
    </>
  ),
  // 18. And the Word was made flesh: an open book.
  () => (
    <>
      <Glow cx={24} cy={9} r={8} />
      <Sparkle x={24} y={9} size={11} />
      <Rect x={5.5} y={19} width={37} height={23} rx={2} fill={NOOK.roof} />
      <Path d="M8 18 C13 15 19 15 24 18 V40 C19 37 13 37 8 40 Z" fill={NOOK.wool} />
      <Path d="M40 18 C35 15 29 15 24 18 V40 C29 37 35 37 40 40 Z" fill={NOOK.plaster} />
      <Rect x={11} y={22.5} width={9.5} height={1.4} rx={0.7} fill={NOOK.creamSoft} />
      <Rect x={11} y={26.5} width={9.5} height={1.4} rx={0.7} fill={NOOK.creamSoft} />
      <Rect x={11} y={30.5} width={7} height={1.4} rx={0.7} fill={NOOK.creamSoft} />
      <Rect x={27.5} y={22.5} width={9.5} height={1.4} rx={0.7} fill={WALL_SHADE} />
      <Rect x={27.5} y={26.5} width={9.5} height={1.4} rx={0.7} fill={WALL_SHADE} />
      <Rect x={27.5} y={30.5} width={6} height={1.4} rx={0.7} fill={WALL_SHADE} />
    </>
  ),
  // 19. We have seen his star in the east: a crown brought from afar.
  () => (
    <>
      <Ellipse cx={24} cy={40} rx={16} ry={3.6} fill={NOOK.roof} />
      <Path d="M10 35 V17 L17 24 L24 13 L31 24 L38 17 V35 Z" fill={NOOK.gold} />
      <Path d="M24 13 L31 24 L38 17 V35 H24 Z" fill={NOOK.goldDeep} />
      <Rect x={10} y={31} width={28} height={5} rx={1.5} fill={NOOK.goldDeep} />
      <Circle cx={10} cy={16.5} r={2.1} fill={NOOK.goldSoft} />
      <Circle cx={24} cy={12.5} r={2.3} fill={NOOK.goldSoft} />
      <Circle cx={38} cy={16.5} r={2.1} fill={NOOK.goldSoft} />
      <Circle cx={16.5} cy={33.5} r={1.5} fill={NOOK.roof} />
      <Circle cx={24} cy={33.5} r={1.5} fill={NOOK.sage} />
      <Circle cx={31.5} cy={33.5} r={1.5} fill="#7FB6FF" />
      <Sparkle x={39} y={7} size={7} />
    </>
  ),
  // 20. Lift up your heads, O ye gates.
  () => (
    <>
      <Rect x={6} y={10} width={6} height={7} fill={NOOK.stone} />
      <Rect x={16} y={10} width={6} height={7} fill={NOOK.stone} />
      <Rect x={26} y={10} width={6} height={7} fill={NOOK.stoneShade} />
      <Rect x={36} y={10} width={6} height={7} fill={NOOK.stoneShade} />
      <Rect x={6} y={15} width={18} height={28} fill={NOOK.stone} />
      <Rect x={24} y={15} width={18} height={28} fill={NOOK.stoneShade} />
      <Path d="M15.5 43 V29 A8.5 8.5 0 0 1 32.5 29 V43 Z" fill={NOOK.glow} />
      <Path d="M19 43 V30 A5 5 0 0 1 29 30 V43 Z" fill="#FFF1C9" />
      <Polygon points="15.5,43 15.5,27.5 10.5,31 10.5,45" fill={NOOK.woodLight} />
      <Polygon points="32.5,43 32.5,27.5 37.5,31 37.5,45" fill={NOOK.wood} />
    </>
  ),
  // 21. And laid him in a manger; because there was no room for them in the inn.
  () => (
    <>
      <Sparkle x={38} y={7} size={8} />
      <Rect x={11} y={22} width={26} height={19} fill="#33261D" />
      <Rect x={8.5} y={22} width={3.2} height={19} fill={NOOK.woodLight} />
      <Rect x={36.3} y={22} width={3.2} height={19} fill={NOOK.wood} />
      <Polygon points="5,23 24,8 24,23" fill={NOOK.woodLight} />
      <Polygon points="24,8 43,23 24,23" fill={NOOK.wood} />
      <Glow cx={24} cy={33} r={9} o={0.22} />
      <Path d="M19.5 37 L17.5 41 M28.5 37 L30.5 41" stroke={NOOK.woodLight} strokeWidth={1.8} strokeLinecap="round" />
      <Polygon points="16.5,31 31.5,31 29.5,37.5 18.5,37.5" fill={NOOK.woodLight} />
      <Ellipse cx={24} cy={31} rx={8} ry={2.5} fill={HAY} />
      <Rect x={3} y={40.5} width={42} height={3.2} rx={1.6} fill={NOOK.hillFar} />
    </>
  ),
  // 22. Shepherds abiding in the field, keeping watch over their flock by night.
  () => (
    <>
      <GroundShadow cx={24} cy={44.5} rx={13} />
      <Rect x={18.2} y={36} width={3} height={8} rx={1.5} fill="#4A3F3A" />
      <Rect x={26.8} y={36} width={3} height={8} rx={1.5} fill="#4A3F3A" />
      <G fill={NOOK.wool}>
        <Circle cx={15.5} cy={30} r={7} />
        <Circle cx={24} cy={28} r={9} />
        <Circle cx={32.5} cy={30} r={7} />
        <Circle cx={19.5} cy={35} r={6.4} />
        <Circle cx={28.5} cy={35} r={6.4} />
      </G>
      <Ellipse cx={16.5} cy={17.5} rx={4} ry={2} fill="#E9D3BA" transform="rotate(-22 16.5 17.5)" />
      <Ellipse cx={31.5} cy={17.5} rx={4} ry={2} fill="#E9D3BA" transform="rotate(22 31.5 17.5)" />
      <Ellipse cx={24} cy={20} rx={7} ry={6.5} fill={FACE} />
      <G fill={NOOK.wool}>
        <Circle cx={21.4} cy={13.8} r={2.6} />
        <Circle cx={24} cy={12.7} r={2.9} />
        <Circle cx={26.6} cy={13.8} r={2.6} />
      </G>
      <Circle cx={21.5} cy={20} r={1.25} {...eye} />
      <Circle cx={26.5} cy={20} r={1.25} {...eye} />
      <Circle cx={19.8} cy={22.7} r={1.3} {...blush} />
      <Circle cx={28.2} cy={22.7} r={1.3} {...blush} />
      <Path d="M22.9 23 Q24 24.2 25.1 23" {...line} />
      <Sparkle x={40} y={9} size={6} color={NOOK.goldSoft} />
    </>
  ),
  // 23. I bring you good tidings of great joy: a trumpet.
  () => (
    <>
      <G transform="rotate(-16 24 24)">
        <Rect x={4} y={22} width={6} height={4} rx={2} fill={NOOK.goldDeep} />
        <Path d="M9 22 L28 20 C33 19 37 15 39 11 V37 C37 33 33 29 28 28 L9 26 Z" fill={NOOK.gold} />
        <Path d="M9 24 H28 C33 24 37 24 39 24 V37 C37 33 33 29 28 28 L9 26 Z" fill={NOOK.goldDeep} />
        <Ellipse cx={39.5} cy={24} rx={2.6} ry={13.5} fill={NOOK.goldSoft} />
      </G>
      <Sparkle x={41} y={6} size={8} />
      <Sparkle x={10} y={11} size={6} color={NOOK.goldSoft} />
      <Sparkle x={33} y={42} size={5} color={NOOK.goldSoft} />
    </>
  ),
  // 24. Glory to God in the highest, and on earth peace: a dove.
  () => (
    <>
      <GroundShadow cx={22} cy={43} rx={12} />
      <Path d="M20 33 V40 M25 33 V40" stroke="#E8A23A" strokeWidth={1.5} strokeLinecap="round" />
      <Polygon points="11,23 2.5,18 5,26.5 2.5,33 12,29.5" fill="#E0DDD3" />
      <Ellipse cx={22} cy={26.5} rx={12.5} ry={8.5} fill="#F4F1EA" />
      <Circle cx={33.5} cy={18.5} r={5.8} fill="#F4F1EA" />
      <Path d="M13 24 C17 21 25 21 29 25 C25 31 17 31 13 24 Z" fill="#E0DDD3" />
      <Polygon points="38.5,17.5 43,19.3 38.5,21" fill="#E8A23A" />
      <Circle cx={35} cy={17.5} r={1.05} {...eye} />
      <Circle cx={32.6} cy={20.8} r={1.4} {...blush} />
      <Path d="M42 20 q3.5 4 2 10" stroke={NOOK.leaf} strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <Ellipse cx={45} cy={23.5} rx={2.6} ry={1.3} fill={NOOK.leaf} transform="rotate(-30 45 23.5)" />
      <Ellipse cx={42} cy={26.5} rx={2.6} ry={1.3} fill={NOOK.leaf} transform="rotate(25 42 26.5)" />
      <Ellipse cx={45.3} cy={29.5} rx={2.6} ry={1.3} fill={NOOK.leaf} transform="rotate(-20 45.3 29.5)" />
    </>
  ),
  // 25. For unto you is born this day a Saviour.
  () => (
    <>
      <Glow cx={24} cy={9} r={10} />
      <Sparkle x={24} y={9} size={15} />
      <Sparkle x={8} y={15} size={5} color={NOOK.goldSoft} />
      <Sparkle x={40} y={17} size={6} color={NOOK.goldSoft} />
      <Path d="M15 40 L12 45 M33 40 L36 45" stroke={NOOK.woodLight} strokeWidth={2} strokeLinecap="round" />
      <Polygon points="9,32 39,32 35,41 13,41" fill={NOOK.woodLight} />
      <Polygon points="24,32 39,32 35,41 24,41" fill={NOOK.wood} />
      <Ellipse cx={24} cy={32} rx={15.5} ry={3.6} fill={HAY} />
      <Ellipse cx={27} cy={28} rx={10} ry={5} fill={NOOK.wool} />
      <Path d="M19.5 29.5 Q27 34 34.5 28.5" stroke={NOOK.plaster} strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <Ellipse cx={16} cy={19} rx={5} ry={1.5} stroke={NOOK.gold} strokeWidth={1.3} fill="none" />
      <BabyFace cx={16} cy={26} r={4.6} />
    </>
  ),
];

/** The picture for a day of Advent (1 to 25). */
export function AdventPicture({ day, size }: { day: number; size: number }) {
  const draw = PICTURES[Math.max(1, Math.min(25, day)) - 1];
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      {draw()}
    </Svg>
  );
}
