// Crossroads: the picture at the top of the story. A window onto the land (Land.tsx), with the road that grows as it is
// chosen, a signpost at each crossroads, and the pals who walk it. Used when you play alone and in a room.
//
// Everything that moves is worked out from one number, `p`: where the pals are (road.ts). So a walk is one animation,
// and a story that is opened halfway is drawn as it was left. Nothing here moves while nobody is walking, except the
// pal itself, which breathes.

import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedProps, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path as SvgPath, Stop } from 'react-native-svg';

import { Pet, type PetId } from '@/components/pets/registry';
import { EASE_IN_OUT, SPRING_LAND } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GF } from '../ui';
import { paintFor, signPaintFor, type Paint, type SignPaint } from './colors';
import { Book, LandPicture, Signpost } from './Land';
import { NumberPlate, PLATE } from './Signs';
import {
  AT_BOOK,
  atHome,
  BACK_AT_BOOK,
  boxOf,
  crowd,
  farAt,
  FIRST_ROAD,
  fitOf,
  FORKS,
  HALF,
  LAG,
  LAND_H,
  LAND_W,
  LEVEL,
  LEVEL_LOW,
  lookAt,
  near,
  ownPace,
  PLACES,
  pointAt,
  ramp,
  ROADS_ON,
  shapeOf,
  STEP,
  STITCH,
  stitches,
  turnsFor,
  walkFor,
  type Box,
  type Path,
  type Turn,
  type Walk,
} from './road';

const AnimatedPath = Animated.createAnimatedComponent(SvgPath);

/** The pieces are drawn this much larger than they are shown at the front, as the picture comes closer farther on. */
const FINE = 1.3;

/**
 * How long one pal takes from one crossroads to the next, in milliseconds, whichever way it goes: so what comes next on
 * the page can come just as it gets there.
 */
export const WALK_MS = 1500;
/** A wrong turn takes just as long: this much of the way there, a look around, and back. */
const ASTRAY = 0.36;
const THERE = 640;
const LOOKS_AROUND = 220;

export type Walker = {
  key: string;
  pal: PetId;
  stage: 1 | 2 | 3;
  /** In a room: the colour that says who it is, a word at its feet ("you"), and whether their phone has gone quiet. */
  tint?: string;
  name?: string;
  faint?: boolean;
  /** It hops on the spot each time this goes up. */
  hop?: number;
};

/** One drawing in the land, no larger than it has to be. */
function Piece({ box, children }: { box: Box; children: React.ReactNode }) {
  return (
    <Svg
      pointerEvents="none"
      width={box.w * FINE}
      height={box.h * FINE}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      style={{ position: 'absolute', left: box.x * FINE, top: box.y * FINE }}>
      {children}
    </Svg>
  );
}

/* ------------------------------ the road ------------------------------ */

type Surface = { edge: string; road: string; worn: string };
const surface = (p: Paint): Surface => ({ edge: p.roadEdge, road: p.road, worn: p.roadLight });
/** The light comes from the upper left, so the road has its shade on the other side: the same shape, a little lower. */
const SHADE = { strokeWidth: 1.4, strokeLinejoin: 'round', transform: 'translate(1.2 2.6)' } as const;

/** From the house to the first crossroads. It is there from the start. */
const FirstRoad = memo(function FirstRoad({ paint }: { paint: Paint }) {
  const s = surface(paint);
  const d = shapeOf(FIRST_ROAD.left, FIRST_ROAD.right, 1);
  return (
    <Piece box={boxOf(FIRST_ROAD.left, FIRST_ROAD.right)}>
      <SvgPath d={d} fill={s.edge} stroke={s.edge} {...SHADE} />
      <SvgPath d={d} fill={s.road} />
      <SvgPath d={shapeOf(FIRST_ROAD.worn.left, FIRST_ROAD.worn.right, 1)} fill={s.worn} opacity={0.8} />
    </Piece>
  );
});

/** How much of a way can be seen before it is taken. It fades into the grass. */
const PEEK = 80;

/** The beginning of a way. Once another one has been taken, hardly more than a memory of it is left. */
const Beginning = memo(function Beginning({ fork, turn, taken, shut, p, paint }: { fork: number; turn: Turn; taken: boolean | null; shut: boolean; p: SharedValue<number>; paint: Paint }) {
  const way = ROADS_ON[fork][turn];
  const from = PLACES[fork + 1];
  const k = near(from.y);
  const last = Math.min(way.mid.length / 2 - 1, Math.round((PEEK * k) / STEP));
  const part = last / (way.mid.length / 2 - 1);
  const end = { x: way.mid[last * 2], y: way.mid[last * 2 + 1] };
  const s = surface(paint);
  const d = shapeOf(way.left, way.right, part);
  const fades = (['edge', 'road', 'worn'] as const).map(name => ({ name, id: `way-${fork}-${turn}-${name}`, color: s[name] }));
  const r = (n: number) => Math.round(n * k * 10) / 10;
  const tufts = [-9, -2, 6].map((n, i) => {
    const [x, y] = [way.mid[(last - 1 - i) * 2], way.mid[(last - 1 - i) * 2 + 1]];
    return `M${Math.round(x + n * k)} ${Math.round(y + (i % 2 ? -5 : 6) * k)}l${r(-1.6)} ${r(-5)}m${r(4.6)} ${r(5)}l${r(0.4)} ${r(-7)}m${r(2.6)} ${r(7)}l${r(1.8)} ${r(-4.6)}`;
  });
  const style = useAnimatedStyle(() => ({ opacity: shut && !taken ? 0.32 : taken === false ? 1 - 0.68 * ramp(p.get(), fork + 1, fork + 1.4) : 1 }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Piece box={boxOf(way.left.slice(0, last * 2 + 2), way.right.slice(0, last * 2 + 2), [end.x - 14, end.y - 16, end.x + 20, end.y + 12])}>
        <Defs>
          {fades.map(f => (
            <LinearGradient key={f.id} id={f.id} x1={from.x} y1={from.y} x2={end.x} y2={end.y} gradientUnits="userSpaceOnUse">
              <Stop offset={0.4} stopColor={f.color} stopOpacity={1} />
              <Stop offset={1} stopColor={f.color} stopOpacity={0} />
            </LinearGradient>
          ))}
        </Defs>
        <SvgPath d={d} fill={`url(#${fades[0].id})`} stroke={`url(#${fades[0].id})`} {...SHADE} />
        <SvgPath d={d} fill={`url(#${fades[1].id})`} />
        <SvgPath d={shapeOf(way.worn.left, way.worn.right, part)} fill={`url(#${fades[2].id})`} opacity={0.8} />
        <SvgPath d={tufts.join('')} stroke={paint.tuft} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      </Piece>
    </Animated.View>
  );
});

/** The way that was taken. It grows ahead of the pals, all the way to the next crossroads. */
const Taken = memo(function Taken({ fork, turn, p, paint }: { fork: number; turn: Turn; p: SharedValue<number>; paint: Paint }) {
  const way: Path = ROADS_ON[fork][turn];
  const s = surface(paint);
  const whole = useMemo(() => shapeOf(way.left, way.right, 1), [way]);
  const wholeWorn = useMemo(() => shapeOf(way.worn.left, way.worn.right, 1), [way]);
  const { left, right, worn } = way;
  const road = useDerivedValue(() => {
    const part = ramp(p.get(), fork + 1, fork + 1.62);
    return part === 1 ? whole : shapeOf(left, right, part);
  });
  const middle = useDerivedValue(() => {
    const part = ramp(p.get(), fork + 1, fork + 1.62);
    return part === 1 ? wholeWorn : shapeOf(worn.left, worn.right, part);
  });
  const shape = useAnimatedProps(() => ({ d: road.get() }));
  const strip = useAnimatedProps(() => ({ d: middle.get() }));
  return (
    <Piece box={boxOf(way.left, way.right)}>
      <AnimatedPath animatedProps={shape} fill={s.edge} stroke={s.edge} {...SHADE} />
      <AnimatedPath animatedProps={shape} fill={s.road} />
      <AnimatedPath animatedProps={strip} fill={s.worn} opacity={0.8} />
    </Piece>
  );
});

/** A trail of stitches behind the first pal, along one stretch of the road. */
const Trail = memo(function Trail({ mid, from, stops, p, of, paint }: { mid: readonly number[]; from: number; stops: readonly number[]; p: SharedValue<number>; of: number; paint: Paint }) {
  const each = useMemo(() => stitches(mid), [mid]);
  const all = each.length;
  // (only the stretch that is being walked is ever drawn again)
  const count = useDerivedValue(() => Math.max(0, Math.min(all, Math.floor((farAt(stops, ownPace(p.get(), 0, of)) - from - 10) / (STITCH * STEP)))));
  const line = useAnimatedProps(() => ({ d: count.get() > 0 ? each.slice(0, count.get()).join('') : 'M0 0' }));
  return (
    <Piece box={boxOf(mid)}>
      <AnimatedPath animatedProps={line} stroke={paint.trail} strokeWidth={2.5} strokeLinecap="round" fill="none" />
    </Piece>
  );
});

/** Where the ways meet: a patch of trodden sand that covers the joins. */
function Patch({ fork, paint }: { fork: number; paint: Paint }) {
  const at = PLACES[fork + 1];
  const r = near(at.y) * HALF;
  return (
    <Piece box={{ x: at.x - 24, y: at.y - 20, w: 48, h: 40 }}>
      <Ellipse cx={at.x} cy={at.y} rx={r * 1.34} ry={r * 1.06} fill={paint.road} />
      <Ellipse cx={at.x} cy={at.y} rx={r * 0.92} ry={r * 0.66} fill={paint.roadLight} opacity={0.8} />
    </Piece>
  );
}

/** The patch alone, as the road reaches it. */
const Clearing = memo(function Clearing({ fork, p, paint }: { fork: number; p: SharedValue<number>; paint: Paint }) {
  const sight = useAnimatedStyle(() => ({ opacity: fork === 0 ? 1 : ramp(p.get(), fork + 0.5, fork + 0.62) }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sight]}>
      <Patch fork={fork} paint={paint} />
    </Animated.View>
  );
});

/**
 * A crossroads: the ways on, and the signpost. It comes into sight as the road gets there. `shut` has the numbers of the
 * ways that led back here ("0.2": a list would be a new one each time, and everything would be drawn again).
 */
const Crossroads = memo(function Crossroads({ fork, ways, taken, shut, p, paint, small }: { fork: number; ways: number; taken: number | null; shut: string; p: SharedValue<number>; paint: Paint; small: boolean }) {
  const turns = turnsFor(ways);
  const led = shut ? shut.split('.').map(Number) : [];
  const at = PLACES[fork + 1];
  const k = near(at.y);
  const post = { x: at.x + (ways > 2 ? 27 * k : 0), y: at.y - 15 * k };
  const sight = useAnimatedStyle(() => ({ opacity: fork === 0 ? 1 : ramp(p.get(), fork + 0.5, fork + 0.7) }));
  const up = useAnimatedStyle(() => {
    const t = fork === 0 ? 1 : ramp(p.get(), fork + 0.6, fork + 0.9);
    // it springs up out of the grass, a little too far, and settles (in a low picture there is less sky for it)
    return { opacity: t > 0 ? 1 : 0, transform: [{ scale: small ? 0.66 : 1 }, { scaleY: t === 1 ? 1 : 1 - (1 - t) ** 3 + 0.22 * Math.sin(Math.PI * t) }] };
  });
  const signBox = { x: post.x - 20, y: post.y - 48, w: 40, h: 54 };
  return (
    <>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sight]}>
        {turns.map((turn, i) => (
          <Beginning key={turn} fork={fork} turn={turn} taken={taken === null ? null : taken === i} shut={led.includes(i)} p={p} paint={paint} />
        ))}
      </Animated.View>
      {taken !== null ? <Taken key={`${fork}${turns[taken]}`} fork={fork} turn={turns[taken]} p={p} paint={paint} /> : null}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, sight]}>
        <Patch fork={fork} paint={paint} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: [post.x * FINE, post.y * FINE, 0] }, up]}>
        <Piece box={signBox}>
          <Signpost x={post.x} y={post.y} p={paint} turns={turns} taken={taken ?? undefined} shut={led} />
        </Piece>
      </Animated.View>
    </>
  );
});

/* ------------------------------ the pals ------------------------------ */

const FEET = 0.92;
/** About how far a pal gets in one hop, and the most hops it makes on one walk: on a long way they are longer. */
const HOP = 42;
const MOST_HOPS = 7;

/** Up, and down again on a soft landing. */
const hops = () => {
  'worklet';
  return withSequence(withTiming(1, { duration: 170, easing: Easing.out(Easing.quad) }), withSpring(0, SPRING_LAND));
};

const Pal = memo(function Pal({ walker, place, of, walk, p, whole, size, far, end, sign }: { walker: Walker; place: number; of: number; walk: Walk; p: SharedValue<number>; whole: SharedValue<number>; size: number; far: number; end: number; sign: SignPaint }) {
  const { mid, stops } = walk;
  const stand = crowd(of)[place];
  const wide = size * FINE;
  const tall = (wide * 260) / 240;
  const feet = tall * FEET;
  const where = useAnimatedStyle(() => {
    const own = ownPace(p.get(), place, of);
    const [x, y] = pointAt(mid, farAt(stops, own));
    // in a line while they walk, and side by side when they have stopped
    const f = own - Math.floor(own);
    const apart = 1 - ramp(f, 0, 0.16) + ramp(f, 0.8, 1);
    // (it is not any smaller when the eye steps back to see more of the land)
    const k = near(y) * (1 + 0.55 * whole.get()) * (1 + (far - 1) * (1 - ramp(own, 0, 1))) * (1 + (1 / end - 1) * ramp(own, AT_BOOK - 1, AT_BOOK) * (1 - whole.get()));
    return { transform: [{ translateX: (x + stand.x * k * apart) * FINE - wide / 2 }, { translateY: (y + stand.y * k * apart) * FINE - feet }, { scale: k }] };
  });
  const reduce = useReducedMotion();
  const { hop = 0 } = walker;
  const glad = useSharedValue(0);
  useEffect(() => {
    if (hop && !reduce) glad.set(hops());
  }, [hop, reduce, glad]);
  // there at last: each of them is glad of it the moment it gets there
  useAnimatedReaction(
    () => ownPace(p.get(), place, of) >= AT_BOOK,
    (there, was) => {
      if (there && was === false && !reduce) glad.set(hops());
    },
  );
  const body = useAnimatedStyle(() => {
    const own = ownPace(p.get(), place, of);
    const k = Math.floor(own);
    const f = own - k;
    if (f === 0 || k >= stops.length - 1) return { transform: [{ translateY: -glad.get() * wide * 0.22 }, { scaleX: 1 }, { scaleY: 1 }] };
    const many = Math.min(MOST_HOPS, Math.max(2, Math.round((stops[k + 1] - stops[k]) / HOP)));
    const up = Math.abs(Math.sin(Math.PI * many * f));
    const land = (1 - up) ** 6;
    return { transform: [{ translateY: -up * wide * 0.15 }, { scaleX: 1 + 0.07 * land }, { scaleY: 1 - 0.09 * land }] };
  });
  // the word is for when they stand still
  const word = useAnimatedStyle(() => {
    const own = ownPace(p.get(), place, of);
    const f = own - Math.floor(own);
    return { opacity: (1 - ramp(f, 0, 0.1) + ramp(f, 0.9, 1)) * (1 - whole.get()) };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.pal, { width: wide, height: tall, opacity: walker.faint ? 0.45 : 1, transformOrigin: [wide / 2, feet, 0] }, where]}>
      {walker.tint ? (
        <Svg width={wide} height={wide * 0.3} style={{ position: 'absolute', left: 0, top: feet - wide * 0.15 }}>
          <Ellipse cx={wide / 2} cy={wide * 0.165} rx={wide * 0.34} ry={wide * 0.108} fill="#1A1208" opacity={0.28} />
          <Ellipse cx={wide / 2} cy={wide * 0.145} rx={wide * 0.34} ry={wide * 0.108} fill={walker.tint} />
        </Svg>
      ) : null}
      <Animated.View style={[{ transformOrigin: [wide / 2, feet, 0] }, body]}>
        <Pet id={walker.pal} stage={walker.stage} size={wide} animated={of === 1} />
      </Animated.View>
      {walker.name ? (
        // (on a little board of its own: the road is pale and the grass is dark, and it may stand on either)
        <Animated.View style={[styles.name, { top: feet + wide * 0.03 }, word]}>
          <Text allowFontScaling={false} numberOfLines={1} style={[styles.nameWords, { color: sign.words, backgroundColor: sign.wood, borderColor: sign.edge }]}>{walker.name}</Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
});

/* ------------------------------ the window ------------------------------ */

/** The foot of the picture: long grass, and then the page. In a low one it is short grass, so that it hides nobody. */
const Foot = memo(function Foot({ width, paint, page, low }: { width: number; paint: Paint; page: string; low: boolean }) {
  const w = width;
  const line = (y: number) => `C${w * 0.14} ${y - 7} ${w * 0.26} ${y + 5} ${w * 0.42} ${y} C${w * 0.58} ${y - 5} ${w * 0.7} ${y + 7} ${w * 0.84} ${y} C${w * 0.92} ${y - 4} ${w * 0.96} ${y - 2} ${w} ${y + 1}`;
  const blades = Array.from({ length: Math.round(w / 15) }, (_, i) => {
    const x = Math.round(6 + i * 15 + ((i * 7) % 5));
    const y = 17 + Math.round(3 * Math.sin(i * 0.9));
    const h = (7 + ((i * 5) % 6)) * (low ? 0.55 : 1);
    return `M${x} ${y}l${i % 2 ? -2 : 2} ${-h}M${x + 4} ${y}l${i % 3 ? 2 : 0} ${Math.round(-h * 0.7)}`;
  }).join('');
  return (
    <Svg pointerEvents="none" width={w} height={30} style={styles.foot}>
      <SvgPath d={blades} stroke={paint.seam} strokeWidth={2} strokeLinecap="round" fill="none" />
      <SvgPath d={`M0 15 ${line(15)} V30 H0 Z`} fill={paint.seam} />
      <SvgPath d={`M0 20 ${line(20)} V30 H0 Z`} fill={page} />
    </Svg>
  );
});

/** The top of a low picture, which has the page above it as well: torn by hand, like the foot. */
const Brow = memo(function Brow({ width: w, page }: { width: number; page: string }) {
  const at = (x: number) => Math.round(w * x);
  return (
    <Svg pointerEvents="none" width={w} height={10} style={styles.brow}>
      <SvgPath d={`M0 0 H${w} V5 C${at(0.9)} 9 ${at(0.79)} 2.500 ${at(0.66)} 4.500 C${at(0.52)} 7 ${at(0.43)} 8.500 ${at(0.3)} 4.500 C${at(0.19)} 1.500 ${at(0.09)} 7.500 0 5.500 Z`} fill={page} />
    </Svg>
  );
});

/** When the whole road is seen, each crossroads has the number that it has in the list of turns. */
function Numbers({ width, height, ways }: { width: number; height: number; ways: readonly number[] }) {
  const reduce = useReducedMotion();
  const z = width / LAND_W;
  // (a picture that is not quite as tall as the land leaves out some of the sky)
  const out = height - LAND_H * z;
  return ways.map((n, fork) => {
    const at = PLACES[fork + 1];
    if (!at || n < 2) return null;
    // beside the crossroads, on the side where the signpost is not
    const x = at.x - 34 * near(at.y);
    const y = at.y - 30 * near(at.y);
    return (
      <Animated.View key={fork} entering={FadeIn.duration(260).delay(reduce ? 0 : 950 + fork * 130)} style={{ position: 'absolute', left: x * z - PLATE / 2, top: out + y * z - PLATE / 2 }}>
        <NumberPlate n={fork + 1} />
      </Animated.View>
    );
  });
}

/** How tall the picture is when the whole road is seen in it. */
export const wholeHeight = (width: number): number => Math.round((width / LAND_W) * LAND_H);

export function RoadPicture({
  width,
  height,
  top = 0,
  ways,
  taken,
  at,
  from = at,
  whole = false,
  walkers,
  strays = 0,
  shut,
  wait = 0,
  low = false,
  label,
  children,
}: {
  width: number;
  height: number;
  /** What is hidden under the phone's own bar. */
  top?: number;
  /** How many ways there are at each crossroads. 0 where nobody knows: then the road just goes on. */
  ways: readonly number[];
  /** Which way was taken at each crossroads so far. */
  taken: readonly (number | null)[];
  /** Where the pals are: 0 at the house, 1 to 3 at a crossroads, 4 at the book. They walk there when it changes. */
  at: number;
  /** Where they come from when the picture is first shown. */
  from?: number;
  /** The whole road is seen. */
  whole?: boolean;
  walkers: readonly Walker[];
  /**
   * How many wrong turns there have been. Each time it goes up, they have a look down the way that is `taken` from where
   * they are, and come back. After that it should not be `taken` any more.
   */
  strays?: number;
  /** For each crossroads, the ways that led back to it. */
  shut?: readonly (readonly number[])[];
  /** How long they wait before they set off, in milliseconds. */
  wait?: number;
  /** A low strip across the page of a room, with the page above it as well, and not the top of the page. */
  low?: boolean;
  /** The picture in words. */
  label: string;
  /** Lies over it. */
  children?: React.ReactNode;
}) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const paint = paintFor(theme.isDark);
  const p = useSharedValue(reduce ? at : from);
  const all = useSharedValue(whole ? 1 : 0);
  const tall = useSharedValue(height);
  // (a low one has more of them in it, and everything a little smaller: room for their feet, and for the word under yours)
  const fit = fitOf(width, low);
  const level = low ? LEVEL_LOW : LEVEL;
  const end = low ? BACK_AT_BOOK : 1;
  const of = walkers.length;
  const pal = of === 1 ? 64 : of > 5 ? 46 : 52;

  const key = ways.map((n, i) => `${n}${taken[i] ?? '-'}`).join('.');
  const walk = useMemo(
    () => walkFor(ways.map((n, i) => turnsFor(n)[taken[i] ?? -1] ?? null)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  const was = useRef(from);
  useEffect(() => {
    const before = was.current;
    was.current = at;
    if (reduce) {
      p.set(at);
      return;
    }
    // another story, or the same one again: everybody is back at the house
    if (at < before) p.set(0);
    const start = at < before ? 0 : before;
    if (at === start) return;
    p.set(withDelay(wait, withTiming(at, { duration: WALK_MS * (1 + LAG * (of - 1)), easing: Easing.inOut(Easing.sin) })));
    // (they set off when `at` changes, and only then)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, reduce]);
  const strayed = useRef(strays);
  useEffect(() => {
    const more = strays > strayed.current;
    strayed.current = strays;
    if (!more || reduce) return;
    p.set(
      withDelay(
        wait,
        withSequence(
          withTiming(at + ASTRAY, { duration: THERE, easing: Easing.out(Easing.quad) }),
          withDelay(LOOKS_AROUND, withTiming(at, { duration: WALK_MS - THERE - LOOKS_AROUND, easing: Easing.inOut(Easing.sin) })),
        ),
      ),
    );
    // (once for each wrong turn)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strays, reduce]);
  useEffect(() => {
    all.set(reduce ? (whole ? 1 : 0) : withTiming(whole ? 1 : 0, { duration: 1100, easing: EASE_IN_OUT }));
  }, [whole, reduce, all]);
  useEffect(() => {
    tall.set(reduce ? height : withTiming(height, { duration: 700, easing: EASE_IN_OUT }));
  }, [height, reduce, tall]);

  // how large everything is at the house: settled while they stand there, and not changed by the picture getting lower
  // as they set off
  const close = atHome(width, height, top);
  const [home, setHome] = useState(close);
  if (at === 0 && home !== close) setHome(close);

  const { mid, stops } = walk;
  const camera = useAnimatedStyle(() => {
    const [palX, palY] = pointAt(mid, farAt(stops, ownPace(p.get(), 0, of)));
    const [x, y, z] = lookAt(p.get(), all.get(), width, tall.get(), top, level, fit, palX, palY, home, end);
    return { transform: [{ translateX: x }, { translateY: y }, { scale: z / FINE }] };
  });
  const frame = useAnimatedStyle(() => ({ height: tall.get() }));

  return (
    <Animated.View accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.frame, { width, backgroundColor: paint.fields[3] }, frame]}>
      <Animated.View pointerEvents="none" style={[styles.land, camera]}>
        <LandPicture p={paint} night={theme.isDark} scale={FINE} />
        <FirstRoad paint={paint} />
        {Array.from({ length: FORKS }, (_, fork) => {
          const n = ways[fork] ?? 0;
          // a crossroads nobody knows of is only a bend in the road
          return n > 1 ? (
            // (in a room it is only known what stands here once everybody has arrived)
            <Animated.View key={fork} pointerEvents="none" entering={FadeIn.duration(260)} style={StyleSheet.absoluteFill}>
              <Crossroads fork={fork} ways={n} taken={taken[fork] ?? null} shut={shut?.[fork]?.join('.') ?? ''} p={p} paint={paint} small={low} />
            </Animated.View>
          ) : at > fork ? (
            // where nobody knows yet what comes next, the road ends in a round clearing
            <React.Fragment key={fork}>
              {at > fork + 1 ? <Taken fork={fork} turn="on" p={p} paint={paint} /> : null}
              <Clearing fork={fork} p={p} paint={paint} />
            </React.Fragment>
          ) : null;
        })}
        {walk.legs.map((leg, i) => (
          <Trail key={i} mid={leg.mid} from={leg.from} stops={stops} p={p} of={of} paint={paint} />
        ))}
        <Piece box={{ x: PLACES[AT_BOOK].x - 36, y: PLACES[AT_BOOK].y - 40, w: 72, h: 52 }}>
          <G>
            <Book x={PLACES[AT_BOOK].x} y={PLACES[AT_BOOK].y + 2} p={paint} />
          </G>
        </Piece>
        {walkers.map((w, i) => (
          <Pal key={w.key} walker={w} place={i} of={of} walk={walk} p={p} whole={all} size={pal} far={atHome(width, 0, 0) / home} end={end} sign={signPaintFor(theme.isDark)} />
        ))}
      </Animated.View>
      <Foot width={width} paint={paint} page={theme.bg} low={low} />
      {low ? <Brow width={width} page={theme.bg} /> : null}
      {whole ? <Numbers width={width} height={height} ways={ways} /> : null}
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: 'hidden' },
  land: { position: 'absolute', left: 0, top: 0, width: LAND_W * FINE, height: LAND_H * FINE, transformOrigin: [0, 0, 0] },
  pal: { position: 'absolute', left: 0, top: 0 },
  name: { position: 'absolute', left: -20, right: -20, alignItems: 'center' },
  nameWords: { fontFamily: GF.bold, fontSize: 11.5 * FINE, lineHeight: 14 * FINE, paddingHorizontal: 6 * FINE, borderRadius: 4 * FINE, borderBottomWidth: 2 * FINE, overflow: 'hidden' },
  foot: { position: 'absolute', left: 0, bottom: -1 },
  brow: { position: 'absolute', left: 0, top: -1 },
});
