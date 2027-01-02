// The ledge at the foot of the Home page: the nearest thing to you in the room, with everything you can do on it.
// On the board stand a box of letters (pray for others) and two candles (pray with somebody), each over its name plate.
// Under the board four small things lead to the rest of the day. It is one piece of furniture and not a row of cards: one
// light falls on it, from the candle, and everything on it throws its shadow away from there.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';

import { Pressable } from '@/components/saint/HapticPressable';
import { DURATION, EASE_OUT, SPRING_LAND, SPRING_RELEASE } from '@/components/saint/motion';
import { FONTS, mixColors } from '@/components/saint/theme';
import { router } from '@/lib/nav';

import { type EventOnHome, EventRibbon, RIBBON } from './EventRibbon';
import { Bowl, CANDLES, Candles, Flame, FLAME, Glow, Letter, LETTERS, LettersBehind, LettersFront, Lights, Notebook, Scripture, WICKS } from './ledgeArt';
import type { HomeLook } from './look';
import { useGlide } from './motion';

/** Text bigger than this (the phone's text-size setting) needs more room than one screen has: the page scrolls. */
export const BIG_TEXT = 1.15;
/** Bigger still, and two plates side by side cannot hold a word like "anonymously". */
const HUGE_TEXT = 1.6;

const SMALL_THING = 40;

/** How big the ledge is on this screen, so that the page knows how much of the room is left above it. */
export function ledgeSizes(width: number, height: number, fontScale: number) {
  const k = Math.max(0.84, Math.min(1.12, width / 393, height / 800));
  const thing = Math.round(112 * k);
  const top = Math.round(16 * k);
  return {
    k,
    /** The things on the board: how wide each is drawn, and how high the tallest stands over the board. */
    thing,
    above: Math.round((thing * CANDLES.h) / CANDLES.w - top * 0.5),
    /** The board from above. */
    top,
    /** The name plates, and the wood round them. (On the narrowest phones their names are a little smaller.) */
    title: width < 350 ? 17.5 : 19.5,
    plate: Math.round(18 + 42 * Math.min(fontScale, BIG_TEXT)),
    beam: Math.round(18 + 18 + 42 * Math.min(fontScale, BIG_TEXT)),
    /** The hollow under the board, and the lip in front of it with the names. */
    hollow: Math.round(46 * Math.max(0.86, k)),
    lip: Math.round(6 + 33 * Math.min(fontScale, BIG_TEXT)),
  };
}
type Sizes = ReturnType<typeof ledgeSizes>;
/** From the back of the board to the foot of the hollow. */
export const ledgeHeight = (s: Sizes, ribbon: boolean) => s.top + s.beam + s.hollow + s.lip + (ribbon ? RIBBON : 0);

export type Door = { name: string; line: string; said: string; route: '/games/manna' | '/quests' | '/bible' | '/biography'; art: 'manna' | 'quests' | 'bible' | 'journal' };

export function Ledge({ look, sizes: s, fontScale, word, doors, event, tied, crumbs, lit, foot }: {
  look: HomeLook;
  sizes: Sizes;
  fontScale: number;
  /** The last word of "Lift others. Find ___." */
  word: string;
  doors: readonly Door[];
  event: EventOnHome | null;
  /** Whether there is a place for its ribbon. */
  tied: boolean;
  crumbs: number | 'heap';
  lit: number;
  /** Kept free at the foot, for the tab bar. */
  foot: number;
}) {
  const roomy = fontScale > BIG_TEXT;
  const stacked = fontScale > HUGE_TEXT;
  // How far you have reached for each of the two: 0 not at all, 1 your finger is on it.
  const letters = useSharedValue(0);
  const candle = useSharedValue(0);
  const others = { onPress: () => router.push('/explore'), ...useReach(letters) };
  // When the ribbon is put away the board comes down onto what is under it, and when one is tied on it goes up.
  const settling = useGlide(tied ? -RIBBON : 0);
  const paired = { onPress: () => router.push('/pair'), ...useReach(candle, 700) };

  return (
    <View style={{ paddingBottom: foot, flexGrow: 1 }} pointerEvents="box-none">
      <View pointerEvents="none" style={[styles.body, { top: s.above, backgroundColor: mixColors(look.wood, look.woodDeep, 0.45) }]} />
      {/* (the things on the board stand over its edge: the room they take is a part of it, or Android would not feel a tap on them) */}
      <Animated.View style={[{ zIndex: 1, paddingTop: s.above }, settling]} pointerEvents="box-none">
        {/* the room gets a little darker right behind the board */}
        <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.2)']} style={[styles.behind, { top: s.above - 18 }]} />

        {/* the board, from above */}
        <LinearGradient colors={[mixColors(look.woodTop, look.wood, 0.35), look.woodTop]} style={{ height: s.top }}>
          <Svg width="100%" height={s.top} viewBox="0 0 393 16" preserveAspectRatio="none">
            <Path d="M0 4.6 C90 3.4 190 6 393 4 M0 9.6 C130 11 240 8.4 393 10.4" stroke={look.wood} strokeWidth={0.8} opacity={0.4} fill="none" />
            <Ellipse cx={295} cy={8} rx={110} ry={9} fill="#FFD98C" opacity={0.2} />
            <Ellipse cx={92} cy={9.4} rx={60} ry={5} fill="#000000" opacity={0.34} />
            <Ellipse cx={300} cy={10} rx={48} ry={4.6} fill="#000000" opacity={0.3} />
          </Svg>
        </LinearGradient>

        <View style={[styles.things, { height: s.above + Math.round(s.top * 0.56) }]} pointerEvents="box-none">
          <View style={styles.half} pointerEvents="box-none"><LetterBox look={look} size={s.thing} reach={letters} {...others} /></View>
          <View style={styles.half} pointerEvents="box-none"><CandlePair look={look} size={s.thing} reach={candle} {...paired} /></View>
        </View>

        {/* the front of the board, with the two names on it */}
        <LinearGradient colors={[mixColors(look.wood, look.woodTop, 0.5), look.wood, mixColors(look.wood, look.woodDeep, 0.3)]} locations={[0, 0.4, 1]} style={[styles.beam, { minHeight: s.beam }, stacked && { flexDirection: 'column' }]}>
          <Grain look={look} />
          <View pointerEvents="none" style={[styles.edge, { backgroundColor: look.woodEdge }]} />
          <Plate look={look} roomy={roomy} height={s.plate} size={s.title} reach={letters} title="Pray for others" line={`Lift others. Find ${word}.`}
            said={`Pray for others. Read what people have asked for, and pray for them. Lift others. Find ${word}.`} {...others} />
          <Plate look={look} roomy={roomy} height={s.plate} size={s.title} reach={candle} title="Pray right now" line="Paired anonymously."
            said="Pray right now. You are paired anonymously with somebody who wants to pray too." {...paired} />
        </LinearGradient>
      </Animated.View>

      {event ? <EventRibbon event={event} roomy={roomy} /> : null}

      {/* Under the board: a hollow in the wood with a small thing for each of the four, and its name on the lip in front. */}
      <View style={[{ backgroundColor: look.woodDeep }, roomy ? styles.hollowRoomy : styles.hollow]}>
        {roomy ? null : (
          <>
            <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0.05)']} style={[styles.shade, { height: s.hollow }]} />
            <LinearGradient pointerEvents="none" colors={[mixColors(look.wood, look.woodTop, 0.55), look.wood]} style={[styles.lip, { top: s.hollow }]}>
              <View style={[styles.edge, { backgroundColor: look.woodEdge, opacity: 0.7 }]} />
            </LinearGradient>
          </>
        )}
        {doors.map((door, i) => (
          <Pressable
            key={door.art}
            accessibilityRole="button"
            accessibilityLabel={door.said}
            onPress={() => router.push(door.route)}
            style={({ pressed }) => [roomy ? styles.doorRoomy : styles.door, pressed && { opacity: 0.7 }]}>
            {i && !roomy ? <View pointerEvents="none" style={[styles.upright, { height: s.hollow, backgroundColor: look.wood, borderRightColor: look.woodTop }]} /> : null}
            <View style={roomy ? undefined : { height: s.hollow + 3, justifyContent: 'flex-end' }}>
              <Thing art={door.art} look={look} crumbs={crumbs} lit={lit} size={Math.round(SMALL_THING * (roomy ? 1 : Math.min(1.05, s.k + 0.04)))} />
            </View>
            <View style={roomy ? styles.wordsRoomy : [styles.words, { height: s.lip }]}>
              <Text numberOfLines={roomy ? undefined : 1} style={[styles.name, { color: look.woodInk }]}>{door.name}</Text>
              <Text numberOfLines={roomy ? undefined : 1} style={[styles.state, { color: look.woodSoft }]}>{door.line}</Text>
            </View>
          </Pressable>
        ))}
      </View>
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
        <Animated.View pointerEvents="none" style={[halo(0), light]}><Glow size={glow} strength={look.statusBar === 'light-content' ? 0.6 : 0.8} /></Animated.View>
        <Animated.View pointerEvents="none" style={[halo(1), more]}><Glow size={glow} strength={0.5} /></Animated.View>
        <Candles look={look} size={size} />
        <Animated.View style={[flame(0, 0.96), first]}><Flame k={0.96 * k} /></Animated.View>
        <Animated.View style={[flame(1, 0.86), second]}><Flame k={0.86 * k} /></Animated.View>
      </View>
    </Pressable>
  );
}

/** A name plate set into the wood: it has a thickness, and goes in when it is pressed. */
function Plate({ look, roomy, height, size, title, line, said, reach, ...press }: { look: HomeLook; roomy: boolean; height: number; size: number; title: string; line: string; said: string } & Reaching) {
  const inwards = useAnimatedStyle(() => ({ transform: [{ translateY: 2.5 * reach.get() }] }));
  return (
    <Pressable {...press} haptic="press" accessibilityRole="button" accessibilityLabel={said} style={[styles.seat, { backgroundColor: look.plateShade }, !roomy && { height }]}>
      <Animated.View style={[styles.plate, { backgroundColor: look.plate }, inwards]}>
        <View pointerEvents="none" style={styles.shine} />
        {roomy ? null : <><View pointerEvents="none" style={[styles.pin, { left: 6 }]} /><View pointerEvents="none" style={[styles.pin, { right: 6 }]} /></>}
        <Text numberOfLines={roomy ? undefined : 1} adjustsFontSizeToFit={!roomy} minimumFontScale={0.85} style={[styles.title, { color: look.plateInk, fontSize: size }]}>{title}</Text>
        <Text numberOfLines={roomy ? undefined : 1} adjustsFontSizeToFit={!roomy} minimumFontScale={0.85} style={[styles.line, { color: look.plateSoft }]}>{line}</Text>
      </Animated.View>
    </Pressable>
  );
}

/* ------------------------------ the wood ------------------------------ */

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
  body: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  behind: { position: 'absolute', left: 0, right: 0, height: 18 },
  things: { position: 'absolute', left: 12, right: 12, top: 0, flexDirection: 'row', alignItems: 'flex-end', zIndex: 2 },
  half: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  beam: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 },
  edge: { position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, opacity: 0.9 },
  seat: {
    flex: 1, borderRadius: 9, paddingBottom: 3.5,
    shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 4,
  },
  plate: { flexGrow: 1, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 7, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  // (the two brass pins it is held by)
  pin: { position: 'absolute', top: '50%', marginTop: -2.5, width: 5, height: 5, borderRadius: 2.5, borderWidth: 0.5, borderColor: '#7E5524', backgroundColor: '#C9954A' },
  shine: { position: 'absolute', left: 1, right: 1, top: 0, height: 1, backgroundColor: '#FFFFFF', opacity: 0.75 },
  title: { fontFamily: FONTS.displaySemi, lineHeight: 25, letterSpacing: -0.3, textAlign: 'center' },
  line: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  hollow: { flexDirection: 'row' },
  hollowRoomy: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingVertical: 10 },
  shade: { position: 'absolute', left: 0, right: 0, top: 0 },
  lip: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  upright: { position: 'absolute', left: -2, top: 0, width: 4, borderRightWidth: 1 },
  door: { flex: 1, alignItems: 'center' },
  doorRoomy: { flexBasis: '50%', flexGrow: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 9 },
  words: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2, paddingBottom: 1 },
  wordsRoomy: { flex: 1 },
  name: { fontFamily: FONTS.bodySemi, fontSize: 13.5, lineHeight: 17 },
  state: { fontFamily: FONTS.body, fontSize: 11.5, lineHeight: 15 },
});
