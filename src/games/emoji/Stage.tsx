// The little puppet theatre that the stories are told in. The curtain opens, and the pictures come up from behind the
// front edge one after another, each on its own stick. When somebody names the story the lights go up and the puppets
// take a hop. Along the top there is a lamp for each story of the round, and it stays lit for each one you get.
//
// Drawn the way the app's pets and keepsakes are: flat colours, a darker side and a small shine, no outlines. The wall
// at the back is pale in the dark theme too, because pictures (a white dove, a black raven) are made to be seen on
// something light.

import React, { memo, useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeOutUp, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { EASE_IN_OUT, EASE_OUT, SPRING_LAND } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { paintFor } from '../paint';
import { GF } from '../ui';
import { fitted, frameOf, places, ROOM, type Frame } from './place';
import type { Mark } from './rules';

/** How long the curtain takes to shut, and to open. */
export const SHUT_MS = 300;
const OPEN_MS = 560;
/** A card going down, before the picture that was hiding comes up in its place. */
const SINK_MS = 160;
/** A puppet coming up: quick, with one small bounce. It has a long way to come, so a looser spring would throw it into the frill. */
const RISE = { damping: 15, stiffness: 170, mass: 0.8 } as const;

/** The wood that everything in the games is built of (../paint.ts), and the theatre's own cloth and painted wall. */
const wood = (dark: boolean) => {
  const p = paintFor(dark);
  return { wood: p.wood, woodDark: p.woodShade, woodLight: p.woodLight, socket: p.hole };
};
const LIGHT = {
  ...wood(false),
  cloth: '#4B9BC4', clothDark: '#3D86AC', clothLight: '#6AB1D4', trim: '#EBC873',
  wall: '#EFE1C2', far: '#E5D4AD', near: '#DBC698', cloud: '#F7EDD8',
};
const DARK: typeof LIGHT = {
  ...wood(true),
  cloth: '#3E87AE', clothDark: '#316F92', clothLight: '#589FC3', trim: '#D9B45E',
  wall: '#E3D2AC', far: '#D6C296', near: '#C9B282', cloud: '#EFE2C4',
};
type Paint = typeof LIGHT;

/* ------------------------------ what stands still ------------------------------ */

/** The painted wall at the back: hills, a low sun and two clouds, faint enough to leave the pictures alone. */
const Wall = memo(function Wall({ w, h, paint }: { w: number; h: number; paint: Paint }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Rect width={w} height={h} fill={paint.wall} />
      <Circle cx={w * 0.7} cy={h * 0.5} r={h * 0.15} fill={paint.cloud} />
      <Path d={`M0 ${h * 0.66} C${w * 0.16} ${h * 0.5} ${w * 0.32} ${h * 0.52} ${w * 0.5} ${h * 0.64} C${w * 0.68} ${h * 0.54} ${w * 0.86} ${h * 0.52} ${w} ${h * 0.62} V${h} H0 Z`} fill={paint.far} />
      <Path d={`M0 ${h * 0.84} C${w * 0.22} ${h * 0.72} ${w * 0.44} ${h * 0.74} ${w * 0.6} ${h * 0.82} C${w * 0.76} ${h * 0.74} ${w * 0.9} ${h * 0.74} ${w} ${h * 0.78} V${h} H0 Z`} fill={paint.near} />
      <Path d={cloud(w * 0.2, h * 0.34, h * 0.07)} fill={paint.cloud} />
      <Path d={cloud(w * 0.52, h * 0.27, h * 0.05)} fill={paint.cloud} />
    </Svg>
  );
});
const cloud = (x: number, y: number, r: number) => `M${x} ${y} q${r * 0.2} ${-r * 1.5} ${r * 1.7} ${-r * 0.9} q${r * 1.1} ${-r * 1.3} ${r * 2.1} ${r * 0.1} q${r * 1.2} ${-r * 0.2} ${r * 1.1} ${r * 0.8} z`;

/** The lights: two beams from above that meet on the puppets, and the glow they make. */
const Beams = memo(function Beams({ w, h }: { w: number; h: number }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Rect width={w} height={h} fill="#FFF3CE" opacity={0.62} />
      <Path d={`M${w * 0.14} 0 H${w * 0.24} L${w * 0.86} ${h} H${w * 0.3} Z`} fill="#FFFFFF" opacity={0.42} />
      <Path d={`M${w * 0.86} 0 H${w * 0.76} L${w * 0.14} ${h} H${w * 0.7} Z`} fill="#FFFFFF" opacity={0.42} />
      <Ellipse cx={w / 2} cy={h} rx={w * 0.44} ry={h * 0.13} fill="#FFFFFF" opacity={0.5} />
    </Svg>
  );
});

/** One half of the curtain: six folds and a gold hem. It is squeezed sideways to draw it back. */
const Cloth = memo(function Cloth({ w, h, paint }: { w: number; h: number; paint: Paint }) {
  const fold = w / 6;
  return (
    <Svg width={w} height={h}>
      <Rect width={w} height={h} fill={paint.cloth} />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <React.Fragment key={i}>
          <Path d={`M${(i + 0.58) * fold} 0 H${(i + 1) * fold} V${h} H${(i + 0.5) * fold} Z`} fill={paint.clothDark} />
          <Path d={`M${(i + 0.16) * fold} 0 H${(i + 0.28) * fold} L${(i + 0.26) * fold} ${h} H${(i + 0.1) * fold} Z`} fill={paint.clothLight} />
        </React.Fragment>
      ))}
      <Rect y={h - 9} width={w} height={4} fill={paint.trim} />
    </Svg>
  );
});

/** The frill across the top, in front of the curtain. */
const Frill = memo(function Frill({ w, h, paint }: { w: number; h: number; paint: Paint }) {
  const n = Math.max(5, Math.round(w / 54));
  const s = w / n;
  const edge = `M0 ${h * 0.5}${` q${s / 2} ${h * 0.84} ${s} 0`.repeat(n)}`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Path d={`M0 0 V${h * 0.5}${` q${s / 2} ${h * 0.84} ${s} 0`.repeat(n)} V0 Z`} fill={paint.cloth} />
      {Array.from({ length: n }, (_, i) => (
        <Path key={i} d={`M${(i + 0.66) * s} 0 H${(i + 1) * s} V${h * 0.5} Q${(i + 0.86) * s} ${h * 0.72} ${(i + 0.66) * s} ${h * 0.86} Z`} fill={paint.clothDark} />
      ))}
      <Path d={edge} stroke={paint.trim} strokeWidth={Math.max(2, h * 0.11)} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
});

/** The wooden front: two posts, the board across the top, and the edge that the puppets come up from behind. */
const Wood = memo(function Wood({ w, h, f, paint }: { w: number; h: number; f: Frame; paint: Paint }) {
  const r = f.board * 0.44;
  const top = h - f.lip;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      {[0, w - f.post].map(x => (
        <React.Fragment key={x}>
          <Rect x={x} y={f.board - 4} width={f.post} height={top - f.board + 8} fill={paint.wood} />
          <Rect x={x + f.post * 0.66} y={f.board - 4} width={f.post * 0.34} height={top - f.board + 8} fill={paint.woodDark} />
        </React.Fragment>
      ))}
      <Path d={`M0 ${f.board} V${r} Q0 0 ${r} 0 H${w - r} Q${w} 0 ${w} ${r} V${f.board} Z`} fill={paint.wood} />
      <Path d={`M0 ${f.board * 0.84} H${w} V${f.board} H0 Z`} fill={paint.woodDark} />
      <Path d={`M${r} 0 H${w - r} Q${w - r * 0.4} 0 ${w - r * 0.3} ${f.board * 0.12} H${r * 0.3} Q${r * 0.4} 0 ${r} 0 Z`} fill={paint.woodLight} />
      {[{ low: h, fill: paint.woodDark }, { low: h - f.lip * 0.22, fill: paint.wood }].map(e => (
        <Path key={e.fill} d={`M0 ${top} H${w} V${e.low - r} Q${w} ${e.low} ${w - r} ${e.low} H${r} Q0 ${e.low} 0 ${e.low - r} Z`} fill={e.fill} />
      ))}
      <Rect x={0} y={top} width={w} height={f.lip * 0.18} fill={paint.woodLight} />
    </Svg>
  );
});

/** The best seat in the house: a little arch on the roof, which your pal sits in to watch. */
export const Seat = memo(function Seat({ w, h }: { w: number; h: number }) {
  const { theme } = useTheme();
  const paint = theme.isDark ? DARK : LIGHT;
  const arch = (inset: number) => `M${inset} ${h} V${w / 2} A${w / 2 - inset} ${w / 2 - inset} 0 0 1 ${w - inset} ${w / 2} V${h} Z`;
  return (
    <Svg width={w} height={h}>
      <Path d={arch(0)} fill={paint.wood} />
      <Path d={arch(5)} fill={paint.clothDark} />
      <Path d={arch(w * 0.2)} fill={paint.cloth} />
    </Svg>
  );
});

/* ------------------------------ what moves ------------------------------ */

/** One half of the curtain, which shuts and opens. */
const Half = memo(function Half({ side, shut, w, h, drawn, paint }: { side: 'left' | 'right'; shut: boolean; w: number; h: number; drawn: number; paint: Paint }) {
  const reduce = useReducedMotion();
  // (a new theatre always begins with its curtain shut, and then opens it)
  const open = useSharedValue(0);
  useEffect(() => {
    const to = shut ? 0 : 1;
    open.set(reduce ? to : withTiming(to, { duration: shut ? SHUT_MS - 20 : OPEN_MS, easing: shut ? EASE_OUT : EASE_IN_OUT }));
  }, [shut, reduce, open]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: 1 + (drawn / w - 1) * open.get() }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, width: w, height: h, transformOrigin: side === 'left' ? '0% 50%' : '100% 50%' }, side === 'left' ? { left: 0 } : { right: 0 }, style]}>
      <Cloth w={w} h={h} paint={paint} />
    </Animated.View>
  );
});

/**
 * One picture on its stick. It waits out of sight below the front edge, and comes up with a bounce when it is `out`.
 * Without a picture it is a card with a question mark, which keeps the place of one that is hiding, and goes down again.
 */
const Puppet = memo(function Puppet({ picture, size, x, y, floor, lean, out, wait, bow }: { picture?: string; size: number; x: number; y: number; floor: number; lean: 1 | -1; out: boolean; wait: number; bow: number }) {
  const reduce = useReducedMotion();
  const cell = size * ROOM;
  const top = y - cell / 2;
  const down = floor - top + 8;
  const up = useSharedValue(out ? 1 : 0);
  const hop = useSharedValue(0);
  useEffect(() => {
    if (reduce) up.set(out ? 1 : 0);
    else if (out) up.set(withDelay(wait, withSpring(1, RISE)));
    else up.set(withTiming(0, { duration: SINK_MS, easing: Easing.in(Easing.quad) }));
  }, [out, wait, reduce, up]);
  useEffect(() => {
    if (bow && !reduce) hop.set(withDelay(bow, withSequence(withTiming(1, { duration: 170, easing: EASE_OUT }), withSpring(0, SPRING_LAND))));
  }, [bow, reduce, hop]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - up.get()) * down - hop.get() * cell * 0.16 }, { rotate: `${((up.get() - 1) * 14 + hop.get() * 3) * lean}deg` }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - cell / 2, top, width: cell, height: down + cell, transformOrigin: '50% 100%' }, style]}>
      <View style={[styles.stick, { left: cell / 2 - 2, top: cell * 0.8 }]} />
      {/* no font of ours: these are the phone's own pictures. The line is tall enough to hold them, and the height is
          left open, or an Android cuts off their feet. */}
      {picture ? (
        <Text allowFontScaling={false} style={{ width: cell, fontSize: size, lineHeight: cell, textAlign: 'center' }}>{picture}</Text>
      ) : (
        <View style={[styles.card, { width: cell * 0.68, height: cell * 0.8, marginTop: cell * 0.1, borderRadius: cell * 0.13 }]}>
          <Text allowFontScaling={false} style={[styles.big, { fontSize: cell * 0.5, lineHeight: cell * 0.66 }]}>?</Text>
        </View>
      )}
    </Animated.View>
  );
});

/** The lamp for one story: an empty socket until you get there, lit if you named it, and brighter with a ring round it if you were early. */
const Lamp = memo(function Lamp({ mark, size, paint }: { mark: Mark | null; size: number; paint: Paint }) {
  const reduce = useReducedMotion();
  const lit = mark === 'right' || mark === 'early';
  const on = useSharedValue(lit ? 1 : 0);
  useEffect(() => {
    on.set(reduce || !lit ? (lit ? 1 : 0) : withSpring(1, SPRING_LAND));
  }, [lit, reduce, on]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, on.get()), transform: [{ scale: 0.4 + 0.6 * on.get() }] }));
  const box = size * 2.4;
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: mark ? '#E9D8B8' : paint.socket }} />
      <Animated.View style={[{ position: 'absolute', left: (size - box) / 2, top: (size - box) / 2 }, style]}>
        <Svg width={box} height={box} viewBox="-12 -12 24 24">
          <Circle r={8.5} fill="#FFE08A" opacity={mark === 'early' ? 0.7 : 0.42} />
          {mark === 'early' ? <Circle r={10.6} stroke="#FFEDBE" strokeWidth={1.5} fill="none" /> : null}
          <Circle r={5} fill={mark === 'early' ? '#FFE07A' : '#FFD766'} />
          <Circle cx={-1.5} cy={-1.6} r={1.6} fill="#FFF9E6" />
        </Svg>
      </Animated.View>
    </View>
  );
});

/** A card let down on two strings in front of the shut curtain. */
function Sign({ big, small, x, w, h, drop }: { big: string; small?: string; x: number; w: number; h: number; drop: number }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (!reduce) y.set(withDelay(160, withSpring(1, { damping: 13, stiffness: 130, mass: 0.9 })));
  }, [reduce, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (y.get() - 1) * (h + drop) }] }));
  const card = h - drop;
  const line = (words: string, most: number) => {
    const size = fitted(words, w - 28, 12, most);
    return { fontSize: size, lineHeight: size * 1.35 };
  };
  return (
    <Animated.View exiting={FadeOutUp.duration(200)} style={{ position: 'absolute', left: x, top: 0, width: w, height: h }}>
      <Animated.View style={[{ flex: 1 }, style]}>
        <View style={[styles.string, { left: w * 0.18, height: drop + 6 }]} />
        <View style={[styles.string, { right: w * 0.18, height: drop + 6 }]} />
        <View style={[styles.sign, { top: drop, height: card, borderRadius: card * 0.16 }]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.big, line(big, card * 0.38)]}>{big}</Text>
          {small ? <Text allowFontScaling={false} numberOfLines={1} style={[styles.small, line(small, Math.max(14, card * 0.14))]}>{small}</Text> : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

/* ------------------------------ the whole of it ------------------------------ */

export function Stage({
  w,
  h,
  story,
  pictures,
  out,
  early,
  hiding = 0,
  lit,
  shut,
  lamps,
  sign,
  label,
  onNext,
}: {
  w: number;
  h: number;
  /** Changes with each story, so that its puppets start from below. */
  story: string;
  pictures: readonly string[];
  /** How many of them are out. */
  out: number;
  /** How many were out when the story was named. The rest then hurry up after one another. */
  early?: number;
  /** So many of the last ones do not come out before the story is named. A card with a question mark stands in the place of each. */
  hiding?: number;
  /** The story was named: the lights go up. */
  lit: boolean;
  shut: boolean;
  lamps: readonly (Mark | null)[];
  /** What the card in front of the shut curtain says. */
  sign?: { big: string; small?: string } | null;
  /** What is on the stage, in words. */
  label: string;
  /** While there are more pictures to come: a tap on the stage brings out the next one, for anybody who would rather not wait. */
  onNext?: () => void;
}) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const paint = theme.isDark ? DARK : LIGHT;
  const f = useMemo(() => frameOf(w, h), [w, h]);
  // everything between the posts, from behind the board down to the front edge
  const inW = w - f.post * 2;
  const inH = h - f.lip - f.board + 6;
  const spots = places(pictures.length, f.room.w, f.room.h);
  const offX = f.room.x - f.post;
  const offY = f.room.y - f.board + 6;

  const glow = useSharedValue(lit ? 1 : 0);
  useEffect(() => {
    glow.set(withTiming(lit ? 1 : 0, { duration: reduce ? 0 : lit ? 260 : 180, easing: EASE_OUT }));
  }, [lit, reduce, glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.get() }));

  const half = inW / 2 + 1;
  const inside = { position: 'absolute', left: f.post, top: f.board - 6, width: inW, height: inH } as const;
  const bulb = Math.max(8, Math.round(f.board * 0.34));
  return (
    <View style={{ width: w, height: h }}>
      <View accessible accessibilityRole="image" accessibilityLabel={label} style={[inside, { overflow: 'hidden' }]}>
        <Wall w={inW} h={inH} paint={paint} />
        <Animated.View style={[StyleSheet.absoluteFill, glowStyle]}>
          <Beams w={inW} h={inH} />
        </Animated.View>
        {/* the row behind first, so that the front row stands before its sticks */}
        {pictures.map((p, i) => {
          const hides = i >= pictures.length - hiding;
          const at = { size: spots.size, x: offX + spots.spots[i].x, y: offY + spots.spots[i].y, floor: inH, lean: i % 2 ? -1 : 1 } as const;
          return (
            <React.Fragment key={`${story}:${i}`}>
              {hides ? <Puppet {...at} out={i >= out} wait={0} bow={0} /> : null}
              <Puppet {...at} picture={p} out={i < out} wait={(early === undefined ? 0 : Math.max(0, i - early) * 90) + (hides ? SINK_MS : 0)} bow={lit ? 260 + i * 70 + (hides ? SINK_MS : 0) : 0} />
            </React.Fragment>
          );
        })}
        <Half side="left" shut={shut} w={half} h={inH} drawn={f.drawn} paint={paint} />
        <Half side="right" shut={shut} w={half} h={inH} drawn={f.drawn} paint={paint} />
        {shut && sign ? <Sign key={sign.big} big={sign.big} small={sign.small} x={inW * 0.12} w={inW * 0.76} h={f.frill + inH * 0.6} drop={f.frill + inH * 0.05} /> : null}
        <Frill w={inW} h={f.frill + 6} paint={paint} />
      </View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Wood w={w} h={h} f={f} paint={paint} />
      </View>
      <View accessible accessibilityLabel={lampWords(lamps)} style={{ position: 'absolute', left: 0, right: 0, top: f.board * 0.12, height: f.board * 0.72, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: Math.min(24, (w - f.board * 2 - bulb * lamps.length) / Math.max(1, lamps.length)) }}>
        {lamps.map((m, i) => (
          <Lamp key={i} mark={m} size={bulb} paint={paint} />
        ))}
      </View>
      {onNext ? <Pressable accessibilityRole="button" accessibilityLabel="Next picture" onPress={onNext} style={inside} /> : null}
    </View>
  );
}

function lampWords(lamps: readonly (Mark | null)[]): string {
  const done = lamps.filter(Boolean).length;
  const lit = lamps.filter(m => m === 'right' || m === 'early').length;
  return `${done} of ${lamps.length} stories done.${done ? ` You named ${lit === done && done > 1 ? 'every one' : lit}.` : ''}`;
}

const styles = StyleSheet.create({
  stick: { position: 'absolute', bottom: 0, width: 4, borderRadius: 2, backgroundColor: '#A9784A' },
  string: { position: 'absolute', top: -2, width: 2, backgroundColor: '#EBC873' },
  card: { alignSelf: 'center', backgroundColor: '#FBF3E0', borderWidth: 2, borderColor: '#DCC79C', alignItems: 'center', justifyContent: 'center' },
  sign: { position: 'absolute', left: 0, right: 0, backgroundColor: '#FBF3E0', borderWidth: 2, borderColor: '#DCC79C', alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: GF.bold, fontVariant: ['lining-nums'], color: '#3A2A1C', textAlign: 'center' },
  small: { fontFamily: GF.semi, fontVariant: ['lining-nums'], color: '#6A4E33', textAlign: 'center' },
});
