// The ledge at the foot of the Home page: the nearest thing to you in the room, with everything you can do on it.
// On the board stand a box of letters (pray for others) and two candles (pray with somebody), each over its name plate.
// Under the board four small things lead to the rest of the day. It is one piece of furniture and not a row of cards: one
// light falls on it, from the candle, and everything on it throws its shadow away from there.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Pressable } from '@/components/saint/HapticPressable';
import { DURATION, EASE_OUT, SPRING_LAND, SPRING_RELEASE } from '@/components/saint/motion';
import { FONTS, mixColors } from '@/components/saint/theme';
import { router } from '@/lib/nav';

import { type EventOnHome, EventRibbon, RIBBON } from './EventRibbon';
import { Bowl, CANDLES, Candles, Flame, FLAME, Glow, Letter, LETTERS, LettersBehind, LettersFront, LIGHT, Lights, Notebook, Scripture, WICKS } from './ledgeArt';
import type { HomeLook } from './look';
import { useGlide } from './motion';
import { evenLines, type Face, fitted } from './sky';
import { plateLines } from './words';

/** Text bigger than this (the phone's text-size setting) needs more room than one screen has: the page scrolls. */
const BIG_TEXT = 1.15;
/** Bigger still, and two plates side by side cannot hold a word like "stranger", nor two doors "3 of 4 done". */
const HUGE_TEXT = 1.6;
const VAST_TEXT = 2.1;

/** The air round the words on a plate, and between the plates. */
const PAD = { x: 7, y: 7 };
const GAP = 9;
/** How much of what there is for both the first plate has. It is the one to begin with. */
const FIRST = 0.54;
const TITLES = ['Pray for others', 'Pray right now'] as const;

/**
 * How big the ledge is on this screen, so that the page knows how much of the room is left above it. `lines` are what is
 * said on the two plates; all sizes of words are as they end up on the screen, bigger text and all.
 */
export function ledgeSizes(width: number, height: number, fontScale: number, lines: readonly string[], face: Face) {
  const tablet = Math.min(width, height) >= 700;
  const k = tablet ? Math.max(1.2, Math.min(1.65, height / 800)) : Math.max(0.8, Math.min(1.12, width / 393, height / 800));
  // (on a tablet everything is larger, words too, though less so as they are made larger anyway; and it stands together in the
  // middle of the board, where there is more room for them)
  const t = tablet ? Math.max(1, k / Math.max(1, fontScale) ** 0.5) : 1;
  const wide = Math.min(width, 430 * Math.max(1, k));
  const large = tablet ? (fontScale * t * 400) / wide : fontScale;
  const side = Math.round(12 * t);
  const stacked = large > HUGE_TEXT;
  const plates = wide - side * 2 - (stacked ? 0 : GAP);
  const room = (stacked ? [plates, plates] : [plates * FIRST, plates * (1 - FIRST)]).map(w => (w - PAD.x * 2 * t) * 0.985);
  // (a title is large as it is: with bigger text it grows half as fast as the words under it)
  const title = Math.min(...TITLES.map((text, i) => fitted(text, 20 * t * (1 + Math.max(-0.2, fontScale - 1) / 2), room[i], face, 0.65)));
  const small = 12 * t * fontScale;
  // (words a little too long for their line are set a little smaller, and longer ones go onto two)
  const sizeOf = (text: string, i: number) => {
    const shrunk = fitted(text, small, room[i], face, 0);
    return shrunk >= small * 0.875 ? shrunk : small;
  };
  const line = Math.min(...lines.map(sizeOf));
  const said = lines.map((text, i) => evenLines(text, room[i] + 0.5, line, face));
  // (the first plate has room for the longest that is ever said on it: what it says can change while your finger is on its way)
  const most = plateLines(12, width < 350).others;
  const longest = evenLines(most, room[0] + 0.5, sizeOf(most, 0), face);
  const plate = [Math.max(said[0].length, longest.length), said[1].length].map(rows => Math.round((PAD.y * 2 + 4) * t + title * 1.25 + rows * line * 1.35));
  const beam = Math.round(19 * t) + (stacked ? plate[0] + plate[1] + GAP : Math.max(...plate));
  const roomy = fontScale > BIG_TEXT;
  // (and the things on the board make room for the words)
  const thing = Math.round((112 * k) / Math.max(1, fontScale) ** 0.6);
  const top = Math.round(15 * k);
  const door = { name: 12.5 * t, state: 11 * t, thing: Math.round(36 * (tablet ? k : Math.max(0.9, k))) };
  const columns = large > VAST_TEXT ? 1 : roomy ? 2 : 4;
  return {
    k, t, tablet, wide, side, stacked, roomy, face, title, line, said, plate, beam, door, columns,
    /** The things on the board: how wide each is drawn, and how high the tallest stands over the board. */
    thing,
    above: Math.round((thing * CANDLES.h) / CANDLES.w - top * 0.5),
    /** The board from above. */
    top,
    /** The shelf under the board with the four doors, and the wood under it. */
    shelf: roomy
      ? Math.ceil(4 / columns) * Math.round(Math.max(44, (16 + 14.5) * fontScale + 14)) + 20
      : Math.round(door.thing + 8 * t + (16 + 14.5) * t * fontScale + 12 * t),
  };
}
export type Sizes = ReturnType<typeof ledgeSizes>;
/** From the back of the board to the foot of the wood. */
export const ledgeHeight = (s: Sizes, ribbon: boolean) => s.top + s.beam + s.shelf + (ribbon ? RIBBON * s.t : 0);
/**
 * Where on the page the candles stand, from side to side (`flame`: over their dish), and the letters: how far they come to the
 * right, and up over the board. (Without them the name of your pal has nothing to keep clear of.)
 */
export function candlesOn(s: Sizes, width: number) {
  if (!s.thing) return { left: Infinity, right: Infinity, flame: Infinity, letters: { right: -Infinity, above: 0 } };
  const plates = s.wide - s.side * 2 - GAP;
  const middle = (width + s.wide) / 2 - s.side - (plates * (1 - FIRST)) / 2;
  const letters = (width - s.wide) / 2 + s.side + (plates * FIRST) / 2;
  return {
    left: middle - s.thing * 0.3, right: middle + s.thing * 0.3, flame: middle - s.thing * 0.2,
    letters: { right: letters + s.thing * 0.38, above: s.thing * 0.61 - s.top * 0.56 },
  };
}

export type Door = { name: string; line: string; said: string; route: '/games/manna' | '/quests' | '/bible' | '/biography'; art: 'manna' | 'quests' | 'bible' | 'journal' };

export function Ledge({ look, sizes: s, lines, doors, event, crumbs, lit, board, foot }: {
  look: HomeLook;
  sizes: Sizes;
  /** What is said under the two names, and of each to a screen reader (words.ts). */
  lines: { others: string; paired: string; saidOthers: string; saidPaired: string };
  doors: readonly Door[];
  event: EventOnHome | null;
  crumbs: number | 'heap';
  lit: number;
  /** How far down the page the board begins. */
  board: number;
  /** What is under the wood, as far as the foot of the page: the tab bar lies over it. */
  foot: number;
}) {
  // How far you have reached for each of the two: 0 not at all, 1 your finger is on it.
  const letters = useSharedValue(0);
  const candle = useSharedValue(0);
  const others = { onPress: () => router.push('/explore'), ...useReach(letters) };
  // When the ribbon is put away the board comes down onto what is under it.
  const settling = useGlide(board);
  const paired = { onPress: () => router.push('/pair'), ...useReach(candle, 700) };
  const { fontScale } = useWindowDimensions();
  // (on the narrowest phones "Deuteronomy 9" is a little wider than its door)
  const ofDoor = (line: string) => (s.roomy ? s.door.state : fitted(line, s.door.state, ((s.wide - s.side * 2) / 4 - 4) / fontScale, s.face, 0.78));
  const inMiddle = { width: s.wide, alignSelf: 'center' as const, paddingHorizontal: s.side };

  return (
    <View style={{ flexGrow: 1 }} pointerEvents="box-none">
      <View pointerEvents="none" style={[styles.body, { top: s.above, bottom: foot, backgroundColor: look.wood }]} />
      {/* (the things on the board stand over its edge: the room they take is a part of it, or Android would not feel a tap on them) */}
      <Animated.View style={[{ zIndex: 1, paddingTop: s.above }, settling]} pointerEvents="box-none">
        {/* the room gets a little darker right behind the board */}
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.18)']} style={[styles.behind, { top: s.above - 18 }]} />

        {/* the board, from above */}
        <LinearGradient colors={[mixColors(look.woodTop, look.wood, 0.35), look.woodTop]} style={{ height: s.top }}>
          <Svg width="100%" height={s.top} viewBox="0 0 393 16" preserveAspectRatio="none">
            <Path d="M0 4.6 C90 3.4 190 6 393 4 M0 9.6 C130 11 240 8.4 393 10.4" stroke={look.wood} strokeWidth={0.8} opacity={0.4} fill="none" />
          </Svg>
        </LinearGradient>

        {s.thing ? <OnBoard look={look} sizes={s} /> : null}
        {s.thing ? (
          <View style={[styles.things, inMiddle, { height: s.above + Math.round(s.top * 0.56) }]} pointerEvents="box-none">
            <View style={[styles.half, { flexGrow: FIRST }]} pointerEvents="box-none"><LetterBox look={look} size={s.thing} reach={letters} {...others} /></View>
            <View style={[styles.half, { flexGrow: 1 - FIRST }]} pointerEvents="box-none"><CandlePair look={look} size={s.thing} reach={candle} {...paired} /></View>
          </View>
        ) : null}

        {/* the front of the board, with the two names on it */}
        <LinearGradient colors={[mixColors(look.wood, look.woodTop, 0.5), look.wood]} locations={[0, 0.5]} style={{ minHeight: s.beam }}>
          <Grain look={look} />
          <View pointerEvents="none" style={[styles.edge, { backgroundColor: look.woodEdge }]} />
          <View style={[styles.beam, inMiddle, { paddingTop: 8 * s.t, paddingBottom: 11 * s.t }, s.stacked && { flexDirection: 'column' }]}>
            <Plate look={look} sizes={s} first reach={letters} title={TITLES[0]} line={s.said[0].join('\n')}
              said={lines.saidOthers} {...others} />
            <Plate look={look} sizes={s} reach={candle} title={TITLES[1]} line={s.said[1].join('\n')}
              said={lines.saidPaired} {...paired} />
          </View>
        </LinearGradient>
      </Animated.View>

      {event ? <EventRibbon event={event} sizes={s} /> : null}

      {/* Under the board: a shelf with a small thing for each of the four, and its name under it. */}
      <View style={{ backgroundColor: look.wood }}>
        {s.roomy ? null : (
          <View pointerEvents="none" style={[styles.hollow, { height: s.door.thing + 6 * s.t, backgroundColor: look.woodBack }]}>
            <LinearGradient colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0)']} style={{ height: 14 * s.t }} />
            <View style={[styles.lip, { backgroundColor: look.woodEdge, opacity: 0.5 }]} />
          </View>
        )}
        <View style={[styles.doors, inMiddle, s.roomy ? { paddingVertical: 10, flexWrap: 'wrap' } : { paddingTop: 6 * s.t, paddingBottom: 12 * s.t }]}>
          {doors.map(door => (
            <Pressable
              key={door.art}
              accessibilityRole="button"
              accessibilityLabel={door.said}
              onPress={() => router.push(door.route)}
              style={({ pressed }) => [s.roomy ? [styles.doorRoomy, { flexBasis: `${100 / s.columns}%` }] : styles.door, pressed && { opacity: 0.7 }]}>
              <Thing art={door.art} look={look} crumbs={crumbs} lit={lit} size={s.door.thing} />
              <View style={s.roomy ? styles.wordsRoomy : styles.words}>
                <Text numberOfLines={s.roomy ? undefined : 1} style={[styles.name, { color: look.woodName, fontSize: s.door.name, lineHeight: 16 * s.t }]}>{door.name}</Text>
                <Text numberOfLines={s.roomy ? undefined : 1} style={[styles.state, { color: look.woodSoft, fontSize: ofDoor(door.line), lineHeight: 14.5 * s.t }]}>{door.line}</Text>
              </View>
            </Pressable>
          ))}
        </View>
        <View pointerEvents="none" style={[styles.lip, { backgroundColor: look.woodEdge, opacity: 0.35 }]} />
      </View>

      {/* the wood goes on down to the foot of the page: the phone's tab bar is glass, and this is what is seen through it */}
      <LinearGradient pointerEvents="none" colors={[mixColors(look.wood, look.woodDeep, 0.25), mixColors(look.wood, look.woodDeep, 0.8)]} style={{ height: foot, overflow: 'hidden' }}>
        <Grain look={look} />
      </LinearGradient>
    </View>
  );
}

/* ------------------------------ answers to touch ------------------------------ */

/** The name plate goes in, and the thing over it stirs. `stays`: how long it takes to settle again once you let go. */
function useReach(reach: SharedValue<number>, stays = 120) {
  const reduce = useReducedMotion();
  return {
    onPressIn: () => reach.set(reduce ? 1 : withTiming(1, { duration: DURATION.quick, easing: EASE_OUT })),
    onPressOut: () => reach.set(withDelay(stays, reduce ? withTiming(0, { duration: 1 }) : withSpring(0, SPRING_RELEASE))),
  };
}
type Reaching = { reach: SharedValue<number>; onPress: () => void; onPressIn: () => void; onPressOut: () => void };

function LetterBox({ look, size, reach, ...press }: { look: HomeLook; size: number } & Reaching) {
  const h = (size * LETTERS.h) / LETTERS.w;
  const up = useAnimatedStyle(() => ({ transform: [{ translateY: -0.1 * size * reach.get() }, { rotate: `${-3 * reach.get()}deg` }] }));
  return (
    // (the plate under it says the same, so a screen reader is only given that)
    <Pressable {...press} haptic="press" accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={{ width: size, height: h }}>
        <LettersBehind look={look} size={size} />
        <Animated.View style={[StyleSheet.absoluteFill, up]}><Letter look={look} size={size} /></Animated.View>
        <View style={StyleSheet.absoluteFill}><LettersFront look={look} size={size} /></View>
      </View>
    </Pressable>
  );
}

function CandlePair({ look, size, reach, ...press }: { look: HomeLook; size: number } & Reaching) {
  const k = size / CANDLES.w;
  const reduce = useReducedMotion();
  // The one good moment as you come in: the candle is lit. Its flame leans a little, rights itself, and stands still.
  const burning = useSharedValue(reduce ? 1 : 0);
  const lean = useSharedValue(0);
  useEffect(() => {
    if (reduce || burning.get() === 1) return;
    burning.set(withDelay(520, withSpring(1, SPRING_LAND)));
    lean.set(withDelay(560, withSequence(
      withTiming(7, { duration: 260, easing: Easing.out(Easing.quad) }),
      withTiming(-4, { duration: 420, easing: Easing.inOut(Easing.quad) }),
      withTiming(2, { duration: 420, easing: Easing.inOut(Easing.quad) }),
      withTiming(0, { duration: 380, easing: Easing.inOut(Easing.quad) }),
    )));
  }, [reduce, burning, lean]);
  const first = useAnimatedStyle(() => ({ opacity: Math.min(1, burning.get() * 2), transform: [{ rotate: `${lean.get()}deg` }, { scale: Math.max(0.01, burning.get()) }] }));
  const light = useAnimatedStyle(() => ({ opacity: Math.min(1, burning.get()) }));
  // and while your finger is on it, the other one takes light from the first
  const second = useAnimatedStyle(() => ({ opacity: Math.min(1, reach.get() * 2), transform: [{ scale: Math.max(0.01, reach.get()) }] }));
  const more = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, reach.get())) }));

  const glow = Math.round(size * 1.5);
  const at = (i: 0 | 1) => ({ left: WICKS[i].x * k, top: WICKS[i].y * k });
  const flame = (i: 0 | 1, grow: number) => ({
    position: 'absolute' as const,
    left: at(i).left - (FLAME.w * grow * k) / 2,
    top: at(i).top - FLAME.h * grow * k + 3 * k,
    transformOrigin: '50% 92%',
  });
  const halo = (i: 0 | 1) => ({ position: 'absolute' as const, left: at(i).left - glow / 2, top: at(i).top - 12 * k - glow / 2 });
  return (
    <Pressable {...press} haptic="press" accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={{ width: size, height: size * (CANDLES.h / CANDLES.w) }}>
        <Animated.View pointerEvents="none" style={[halo(0), light]}><Glow look={look} size={glow} strength={0.7} /></Animated.View>
        <Animated.View pointerEvents="none" style={[halo(1), more]}><Glow look={look} size={glow} strength={0.6} /></Animated.View>
        <Candles look={look} size={size} />
        <Animated.View style={[flame(0, 0.96), first]}><Flame k={0.96 * k} /></Animated.View>
        <Animated.View style={[flame(1, 0.86), second]}><Flame k={0.86 * k} /></Animated.View>
      </View>
    </Pressable>
  );
}

/**
 * A name plate set into the wood: it has a thickness, and goes in when it is pressed. The `first` is the lighter and the
 * larger of the two; the other is of older paper, and has the light of the candle that stands over it.
 */
function Plate({ look, sizes: s, first, title, line, said, reach: reached, ...press }: { look: HomeLook; sizes: Sizes; first?: true; title: string; line: string; said: string } & Reaching) {
  const inwards = useAnimatedStyle(() => ({ transform: [{ translateY: 2.5 * reached.get() }] }));
  const { fontScale } = useWindowDimensions();
  const paper = first ? look.plate : look.plateTwo;
  return (
    <Pressable {...press} haptic="press" accessibilityRole="button" accessibilityLabel={said}
      style={[styles.seat, { backgroundColor: look.plateShade, minHeight: s.plate[first ? 0 : 1] }, !s.stacked && { flexGrow: first ? FIRST : 1 - FIRST, flexBasis: 0 }]}>
      <Animated.View style={[styles.plate, { backgroundColor: paper, paddingHorizontal: PAD.x * s.t - 2 }, inwards]}>
        {first || !s.thing ? null : <PlateLight look={look} />}
        <View pointerEvents="none" style={styles.shine} />
        <Text style={[styles.title, { fontFamily: first ? FONTS.bodyBold : FONTS.displaySemi, color: look.plateInk, fontSize: s.title / fontScale, lineHeight: (s.title * 1.25) / fontScale }]}>{title}</Text>
        <Text style={[styles.line, { color: first ? look.plateSoft : look.plateTwoSoft, fontSize: s.line / fontScale, lineHeight: (s.line * 1.35) / fontScale }]}>{line}</Text>
      </Animated.View>
    </Pressable>
  );
}

/* ------------------------------ the wood ------------------------------ */

/** What lies on the board from above: the shadows of the things on it, and the light of the candle. */
const OnBoard = React.memo(function OnBoard({ look, sizes: s }: { look: HomeLook; sizes: Sizes }) {
  const [w, h, r] = [s.wide, s.top, s.thing];
  // (each of the two stands in the middle over its plate)
  const plates = w - s.side * 2 - GAP;
  // (on a tablet the light reaches further than the things stand)
  const out = Math.ceil(r * 1.25);
  const [box, candles] = [out + s.side + (plates * FIRST) / 2, out + w - s.side - (plates * (1 - FIRST)) / 2];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: s.above, width: w + out * 2, height: h, alignSelf: 'center' }}>
      <Svg width={w + out * 2} height={h}>
        <Defs>
          <RadialGradient id="onBoard" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={LIGHT} stopOpacity={0.6 * look.glow} />
            <Stop offset="1" stopColor={LIGHT} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={candles - r * 0.12} cy={h * 0.5} rx={r * 1.25} ry={h * 1.2} fill="url(#onBoard)" />
        <Ellipse cx={box - r * 0.06} cy={h * 0.6} rx={r * 0.53} ry={h * 0.32} fill="#000000" opacity={0.3} />
        <Ellipse cx={candles + r * 0.05} cy={h * 0.64} rx={r * 0.44} ry={h * 0.28} fill="#000000" opacity={0.3} />
      </Svg>
    </View>
  );
});

/** The same light on the plate under the candle: most of it on the upper edge, right under the flame. */
const PlateLight = React.memo(function PlateLight({ look }: { look: HomeLook }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 40" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="onPlate" cx="44%" cy="-8%" r="70%">
            <Stop offset="0" stopColor={LIGHT} stopOpacity={0.55 * look.glow} />
            <Stop offset="1" stopColor={LIGHT} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={100} height={40} fill="url(#onPlate)" />
      </Svg>
    </View>
  );
});

const Grain = React.memo(function Grain({ look }: { look: HomeLook }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 393 80" preserveAspectRatio="none">
        <Path
          d="M0 14 C60 11 120 17 200 13 C280 9 330 16 393 12 M0 34 C80 38 130 30 196 34 C260 38 320 31 393 36 M0 52 C50 50 110 57 190 53 C270 49 330 56 393 52 M0 71 C90 68 150 74 230 70 C300 67 350 72 393 69"
          stroke={look.woodDeep} strokeWidth={1} opacity={0.5} fill="none" />
      </Svg>
    </View>
  );
});

function Thing({ art, look, size, crumbs, lit }: { art: Door['art']; look: HomeLook; size: number; crumbs: number | 'heap'; lit: number }) {
  if (art === 'manna') return <Bowl look={look} size={size} crumbs={crumbs} />;
  if (art === 'quests') return <Lights look={look} size={size} lit={lit} />;
  if (art === 'bible') return <Scripture look={look} size={size} />;
  return <Notebook look={look} size={size} />;
}

const styles = StyleSheet.create({
  body: { position: 'absolute', left: 0, right: 0 },
  behind: { position: 'absolute', left: 0, right: 0, height: 18 },
  things: { position: 'absolute', top: 0, flexDirection: 'row', gap: GAP, alignItems: 'flex-end', zIndex: 2 },
  half: { flexBasis: 0, alignItems: 'center', justifyContent: 'flex-end' },
  beam: { flexDirection: 'row', gap: GAP },
  edge: { position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, opacity: 0.9 },
  lip: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1 },
  seat: {
    borderRadius: 9, paddingBottom: 3.5,
    shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  plate: { flexGrow: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  shine: { position: 'absolute', left: 1, right: 1, top: 0, height: 1, backgroundColor: '#FFFFFF', opacity: 0.75 },
  title: { letterSpacing: -0.3, textAlign: 'center' },
  line: { fontFamily: FONTS.body, textAlign: 'center' },
  hollow: { position: 'absolute', left: 0, right: 0, top: 0 },
  doors: { flexDirection: 'row' },
  door: { flex: 1, minHeight: 44, alignItems: 'center' },
  doorRoomy: { flexGrow: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6, paddingVertical: 7 },
  words: { alignItems: 'center', paddingTop: 2 },
  wordsRoomy: { flex: 1 },
  name: { fontFamily: FONTS.bodyMed },
  state: { fontFamily: FONTS.body },
});
