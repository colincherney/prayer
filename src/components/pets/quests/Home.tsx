// The Quests page: where the day begins. The sky with the hour in it, the hills, the pal's home, and the road from its
// door. The title stands in the sky.

import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { GF } from '@/games/ui';

import { spot } from './brush';
import { Glow, RoadArt, tufts } from './Land';
import { mix, SKY_MIDDLE, type Light } from './light';
import { Bush, Cypress, Halo, Olive, Shade, Sheep } from './Nature';
import { Near, useRoad, type Spot } from './parts';
import { shapeOf, smooth, stitches, widen, type Frame } from './road';
import { usePlace } from './usePlace';

/** How tall the opening picture is, where its ground begins, and where the pal's feet are. Everything stands closer together on a small phone, so that the first thing to do is still in sight. */
export function homeSize(top: number, w: number) {
  const small = w < 350;
  const ground = top + (small ? 146 : 178);
  const tall = ground + (small ? 126 : 144);
  return { small, ground, tall, feet: tall - 18 };
}
/** Where the title, the line under it and the level stand. */
export const wordsAt = (top: number, w: number) => (w < 350 ? { title: { left: 14, top: top + 53 }, line: { left: 14, top: top + 87 }, level: { right: 14, top: top + 8 } } : { title: { left: 20, top: top + 62 }, line: { left: 20, top: top + 103 }, level: { right: 20, top: top + 13 } });

/** The road from the door of the house down to where the pal stands, and on. */
export function fromDoor(f: Frame, h: number): number[] {
  const [door, x] = [doorAt(f.w), f.rail.left];
  const up = h - (f.w < 350 ? 126 : 144);
  return smooth([
    { x: door, y: up + 10 },
    { x: door, y: up + 48 },
    { x: door - (door - x) * 0.18, y: up + 68 },
    { x: x + (door - x) * 0.4, y: up + 78 },
    { x: x + 10, y: up + 98 },
    { x, y: h - 16 },
    { x, y: h },
    { x, y: h + 30 },
  ]);
}
const houseAt = (w: number): number => Math.round(w * (w < 350 ? 0.74 : 0.7));
const doorAt = (w: number): number => houseAt(w) - 21;

const STARS = [[0.06, 0.1, 1.2], [0.17, 0.3, 1], [0.3, 0.12, 1.4], [0.41, 0.34, 1], [0.5, 0.08, 1.2], [0.62, 0.3, 1], [0.94, 0.52, 1.3], [0.7, 0.06, 1], [0.66, 0.56, 1.1], [0.05, 0.56, 1], [0.44, 0.6, 1], [0.9, 0.66, 1]] as const;

/** A little flat-roofed house with steps up to the roof, and a room on top of it. The middle of its front is on (0, 0). */
function House({ c }: { c: Light }) {
  const awake = c.part === 'night' || c.part === 'evening' || c.dark;
  return (
    <G>
      <Shade c={c} x={12} rx={70} ry={9} />
      {awake ? <Halo c={c} x={-21} y={6} rx={36} ry={12} by={0.6} /> : null}
      <Path d="M-6 -84H32V-54H-6Z" fill={c.wall} />
      <Path d="M20 -84H32V-54H20Z" fill={c.wallDark} />
      <Path d="M-9 -88H35V-82H-9Z" fill={c.stoneLight} />
      <Path d="M2 -60V-70C2 -75.500 11 -75.500 11 -70V-60Z" fill={awake ? c.window : c.hole} />
      <Path d="M30 0V-52H42V-43H50V-34H58V-25H66V-16H74V-8H82V0Z" fill={c.wallDark} />
      <Path d="M30 -52H42V-48.500H30ZM42 -43H50V-39.500H42ZM50 -34H58V-30.500H50ZM58 -25H66V-21.500H58ZM66 -16H74V-12.500H66ZM74 -8H82V-4.500H74Z" fill={c.wall} />
      <Path d="M-46 0V-54H30V0Z" fill={c.wall} />
      <Path d="M12 -54H30V0H12Z" fill={c.wallDark} />
      <Path d="M-50 -60H34V-52H-50Z" fill={c.stoneLight} />
      <Path d="M12 -60H34V-52H12Z" fill={c.stoneDark} opacity={0.55} />
      <Path d="M-32 0V-24C-32 -36 -10 -36 -10 -24V0Z" fill={c.woodDarker} />
      <Path d="M-29 0V-23.500C-29 -32.500 -13 -32.500 -13 -23.500V0Z" fill={awake ? c.window : c.woodDark} />
      {awake ? null : <Path d="M-21 -30V0" stroke={c.woodDarker} strokeWidth={1.600} />}
      <Path d="M-40 -42H0L5 -33H-45Z" fill={c.cloth} />
      <Path d="M-32 -42H-24L-25 -33H-35ZM-16 -42H-8L-5 -33H-15Z" fill={c.paper} />
      <Path d="M-45 -33H5V-31H-45Z" fill={c.clothDark} opacity={0.8} />
      <Path d="M15 -20V-31C15 -37 25 -37 25 -31V-20Z" fill={awake ? c.window : c.hole} />
      <Path d="M13 -19H27" stroke={c.stoneLight} strokeWidth={3} strokeLinecap="round" />
      {/* what stands by the door */}
      <Path d="M-46 2C-51 -4 -50 -12 -45 -15V-19H-36V-15C-31 -12 -30 -4 -35 2Z" fill={c.clay} />
      <Path d="M-39.500 -19H-36V-15C-31 -12 -30 -4 -35 2H-41C-36.500 -4 -36.500 -12 -40 -15Z" fill={c.clayDark} />
      <Path d="M2 1L0.500 -9H12.500L11 1Z" fill={c.clay} />
      <Path d="M8 -9H12.500L11 1H7Z" fill={c.clayDark} />
      <Path d={spot(3, -12, 4) + spot(9, -13, 4.5) + spot(6, -17, 4)} fill={c.leaf} />
      <Path d={spot(3, -14, 1.7) + spot(9.500, -16, 1.7) + spot(6, -19.500, 1.7)} fill={c.cloth} />
    </G>
  );
}

/** All of the picture. */
export const HomeArt = memo(function HomeArt({ frame, top, light: c, lit, still = true }: { frame: Frame; top: number; light: Light; lit: boolean; still?: boolean }) {
  const { w, half } = frame;
  const { ground: g, tall: h, small } = homeSize(top, w);
  const at = (t: number) => Math.round(w * t);
  const sun = { x: at(c.at[0]), y: Math.max(top + 88, top + 62 + (g - top - 62) * c.at[1]) };
  const way = useMemo(() => {
    const mid = fromDoor(frame, h);
    const n = mid.length / 2;
    // (narrow at the door, which is farther off)
    const path = widen([...mid, mid[mid.length - 2], h + 20], half, 3, i => 0.5 + 0.5 * Math.min(1, i / (n * 0.62)));
    return { road: shapeOf(path.left, path.right), worn: shapeOf(path.worn.left, path.worn.right), trail: stitches(mid.slice(Math.floor(n * 0.16) * 2)) };
  }, [frame, h, half]);
  const edge = `M0 ${g + 20}C${at(0.18)} ${g + 2} ${at(0.42)} ${g + 16} ${at(0.6)} ${g + 10}C${at(0.78)} ${g + 4} ${at(0.92)} ${g + 10} ${w} ${g + 4}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Defs>
          <LinearGradient id="questSky" x1={0} y1={0} x2={0} y2={g} gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={c.sky[0]} />
            <Stop offset={SKY_MIDDLE} stopColor={c.sky[1]} />
            <Stop offset={1} stopColor={c.sky[2]} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={w} height={g + 24} fill="url(#questSky)" />
        {c.stars ? <G fill="#F2E9D8" opacity={c.stars}>{STARS.map(([x, y, r]) => <Circle key={x} cx={at(x)} cy={y * g} r={r} />)}</G> : null}
        {c.moon ? (
          <Path d={`M${sun.x + 4} ${sun.y - 20}A21 21 0 1 0 ${sun.x + 20} ${sun.y + 9}A17.5 17.5 0 0 1 ${sun.x + 4} ${sun.y - 20}Z`} fill={c.sun} />
        ) : (
          <>
            <Circle cx={sun.x} cy={sun.y} r={36} fill={c.sun} opacity={c.dark ? 0.16 : 0.3} />
            <Circle cx={sun.x} cy={sun.y} r={23} fill={c.sun} />
          </>
        )}
        {small ? null : <Path d={`M${at(0.5)} ${g - 42}c-7 0 -8 -8 -1 -8c1 -8 13 -9 16 -3c5 -5 15 -3 15 3c8 -1 9 8 2 8z`} fill={c.cloud} opacity={c.moon ? 0.5 : 0.9} />}
        <Path d={`M0 ${g - 18}C${at(0.1)} ${g - 42} ${at(0.22)} ${g - 42} ${at(0.34)} ${g - 22}C${at(0.46)} ${g - 6} ${at(0.56)} ${g - 16} ${at(0.68)} ${g - 32}C${at(0.8)} ${g - 46} ${at(0.92)} ${g - 36} ${w} ${g - 20}V${h}H0Z`} fill={c.hillFar} />
        <Path d={`M0 ${g - 2}C${at(0.14)} ${g - 20} ${at(0.3)} ${g - 12} ${at(0.46)} ${g - 4}C${at(0.62)} ${g + 4} ${at(0.8)} ${g - 16} ${w} ${g - 8}V${h}H0Z`} fill={c.hill} />
        <Cypress c={c} x={at(0.1)} y={g + 9} s={0.36} />
        <Cypress c={c} x={at(0.135)} y={g + 11} s={0.44} />
        <Path d={`${edge}V${h}H0Z`} fill={c.fields[0]} />
        <Path d={edge} stroke={mix(c.hill, '#FFFFFF', c.lip)} strokeWidth={2.4} fill="none" opacity={0.7} />
        <Olive c={c} x={houseAt(w) + (small ? 62 : 74)} y={g + 28} s={0.86} />
        <Bush c={c} x={houseAt(w) - 66} y={g + 36} s={0.72} />
        <G transform={`translate(${houseAt(w)} ${g + 46})`}>
          <House c={c} />
        </G>
        <RoadArt s={way} light={c} />
        <Path d={tufts([[at(0.42), g + 42], [at(0.3), g + 54, 1.1], [at(0.93), g + 74, 1.1], [at(0.6), g + 108, 1.2], [at(0.8), g + 124, 1.2], [at(0.38), g + 118, 1.2], [at(0.05), g + 50], [at(0.5), g + 92, 1.1]])} stroke={c.tuft} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        <Sheep c={c} x={at(0.86)} y={g + 104} s={0.9} flip asleep={c.part === 'night'} />
      </Svg>
      <Glow on={lit} still={still} wait={500}>
        <Svg width={w} height={h - g - 44} viewBox={`0 ${g + 44} ${w} ${h - g - 44}`} style={{ position: 'absolute', left: 0, top: g + 44 }}>
          <RoadArt s={way} light={c} lit />
        </Svg>
      </Glow>
    </View>
  );
});

export function Home({
  title,
  line,
  top,
  levelWords,
  xp,
  of,
  xpWords,
}: {
  title: string;
  line: string;
  /** What is hidden under the phone's own bar. */
  top: number;
  level?: number;
  /** Who it is, and how far it has come: in the sky, across from the back button. */
  levelWords: string;
  xp: number;
  of: number;
  xpWords: string;
}) {
  const { frame, light, walked, still } = useRoad();
  const { w, pal } = frame;
  const { tall, feet } = homeSize(top, w);
  const at = wordsAt(top, w);
  // here the slip of paper lies beside the pal and not above it: that is where the sky is
  const slip = useMemo<Spot['slip']>(() => {
    const x = frame.rail.left + pal * 0.37 + 11;
    return { x, y: feet - pal * 0.66, w: Math.min(290, w - 12 - x), to: 'left', end: 'left', tail: 0 };
  }, [frame, pal, feet, w]);
  const { onLayout } = usePlace('home', { side: 'right', guess: tall, through: fromDoor, feet, slip });
  const part = Math.round(Math.max(0, Math.min(1, xp / Math.max(1, of))) * 100);
  return (
    <View style={{ width: w, height: tall }} onLayout={onLayout}>
      <Near id="home">
        <HomeArt frame={frame} top={top} light={light} lit={walked('prayer')} still={still} />
      </Near>
      {/* (the line follows the title, so that large letters push it down and do not run into it) */}
      <View style={[styles.head, at.title, { right: at.line.left }]}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, w < 350 ? styles.titleSmall : null, { color: light.ink }]}>{title}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: light.ink, marginTop: at.line.top - at.title.top - (w < 350 ? styles.titleSmall : styles.title).lineHeight }]}>{line}</Text>
      </View>
      <View accessible accessibilityRole="text" accessibilityLabel={`${levelWords}. ${xpWords}`} style={[styles.level, at.level]}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.levelWords, { color: light.ink }]}>{levelWords}</Text>
        <View style={[styles.track, { backgroundColor: light.dark ? 'rgba(255,246,224,0.24)' : 'rgba(60,40,20,0.16)' }]}>
          <View style={[styles.fill, { width: `${part}%`, backgroundColor: light.dark ? light.warm : light.painted }]} />
        </View>
        <Text maxFontSizeMultiplier={1.3} style={[styles.xpWords, { color: light.ink }]}>{xpWords}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { position: 'absolute' },
  title: { fontFamily: GF.semi, fontSize: 32, lineHeight: 40, letterSpacing: -0.3 },
  titleSmall: { fontSize: 27, lineHeight: 35 },
  line: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21 },
  level: { position: 'absolute', alignItems: 'flex-end' },
  levelWords: { fontFamily: GF.semi, fontSize: 15, lineHeight: 20 },
  xpWords: { fontFamily: GF.medium, fontSize: 13, lineHeight: 18 },
  track: { width: 92, height: 5, borderRadius: 2.5, marginTop: 4, marginBottom: 3, overflow: 'hidden' },
  fill: { height: 5, borderRadius: 2.5 },
});
