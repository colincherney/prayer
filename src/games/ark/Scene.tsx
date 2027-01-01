// What you see of Ark Stack: the sky, the sea, the boat, the pile, and the dove with the next one on a string.
// Nothing in here decides anything. world.ts works out where everything is, once a frame on the UI thread, and each
// piece below reads its own place from it; React only draws again when somebody new comes along.
//
// Every drawing is still, and moved about whole. What only goes up and down with the camera (the sky, the sun, the
// clouds) is left alone while the camera rests, and whatever cannot be seen hands back the same GONE every time, which
// costs nothing: a frame moves the dove, the pile and the water, and that is all.

import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, type SharedValue, useAnimatedStyle, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { Pet, type PetId } from '@/components/pets/registry';

import { BRIGHT, type Paint } from '../paint';
import { GF } from '../ui';
import { Boat, BOAT, Cloud, Cord, CORD, DoveBody, DOVE, GUST, Gust, HEART, Hills, Light, PASSING, Ring, RING, RING_COLORS, type Scenery, type Sky, SkyLight, Splash, SPLASH, Stars, Waves, Wing, WING } from './art';
import type { Crew, Look, Passenger } from './bodies';
import { GUSTING, ROOF, SLOTS, SPLASHES, SPOTS, WATER, type World } from './world';

type Frame = {
  world: SharedValue<World>;
  /** The screen in dp, and how many dp one of the game's units is. */
  width: number;
  height: number;
  k: number;
};

/** What cannot be seen: always this same one, so that nothing is sent to the screen for it. */
const GONE = { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }] };
const STILL = { transform: [{ translateX: 0 }, { translateY: 0 }] };
const AFLOAT = { transform: [{ translateY: 0 }, { rotate: '0deg' }] };
/** The camera this far up, and the boat and the water are below the foot of the screen. */
const AT_SEA = 260;

/** One sky gives way to the next every so many pals, and the last to the first. */
const SKY = 13;

/** Which sky it is, from how high the camera has climbed. */
function skyAt(climb: number): number {
  'worklet';
  return (Math.max(0, climb) / 48 / SKY) % 4;
}
/** To the nearest quarter: nobody sees the difference, and it stops changing once the camera has all but stopped. */
function near4(v: number): number {
  'worklet';
  return Math.round(v * 4) / 4;
}
function between(v: number, from: number, to: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (v - from) / (to - from)));
}

/* ------------------------------ the sky ------------------------------ */

type Climb = { climb: SharedValue<number> };

const SkyLayer = memo(function SkyLayer({ climb, colors, at }: Climb & { colors: Sky; at: number }) {
  const style = useAnimatedStyle(() => {
    const a = skyAt(climb.get());
    // each fades in over the one before, and is dropped once the next has covered it
    const over = at === 0 ? 1 : a >= at + 1 ? 0 : between(a, at - 0.7, at) * (at === 3 ? 1 - between(a, 3.3, 4) : 1);
    return { opacity: over };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient colors={colors} locations={[0, 0.42, 0.86]} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
});

const NightSky = memo(function NightSky({ climb, width, height, color, always }: Climb & { width: number; height: number; color: string; always: boolean }) {
  const style = useAnimatedStyle(() => {
    const a = skyAt(climb.get());
    return { opacity: always ? 0.9 : between(a, 2.5, 3.1) * (1 - between(a, 3.3, 3.9)) };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Stars width={width} height={height * 0.72} color={color} />
    </Animated.View>
  );
});

/** How far across the screen the sun (or the moon) stands. */
const SUN_X = 0.8;

const Sun = memo(function Sun({ climb, width, k, color, night }: Climb & { width: number; k: number; color: string; night: boolean }) {
  const style = useAnimatedStyle(() => {
    const a = skyAt(climb.get());
    const low = a > 3 ? a - 4 : a;
    return { opacity: a > 3 ? between(a, 3.4, 4) : 1 - between(a, 1.1, 1.9), transform: [{ translateX: width * SUN_X }, { translateY: (232 + low * 190) * k }] };
  });
  return (
    <Animated.View style={[styles.at, style]}>
      <SkyLight width={88 * k} color={color} night={night} />
    </Animated.View>
  );
});

/** Where each cloud is (its left end, across the screen, and how far down), its width, and how solid it is. The far ones go by more slowly. */
const CLOUDS = [
  { x: -0.1, y: 0.42, w: 112, o: 0.9, far: 0.5 },
  { x: 0.67, y: 0.56, w: 132, o: 1, far: 0.62 },
  { x: 0.3, y: 0.02, w: 76, o: 0.7, far: 0.36 },
  { x: 0.74, y: 0.9, w: 92, o: 0.7, far: 0.42 },
  { x: 0.08, y: 0.78, w: 138, o: 1, far: 0.66 },
] as const;

const PassingCloud = memo(function PassingCloud({ climb, width, height, k, scenery, cloud }: Climb & Omit<Frame, 'world'> & { scenery: Scenery; cloud: (typeof CLOUDS)[number] }) {
  const loop = height / k + 120;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: cloud.x * width }, { translateY: (((cloud.y * loop + climb.get() * cloud.far) % loop + loop) % loop - 60) * k }] }));
  return (
    <Animated.View style={[styles.at, { opacity: cloud.o }, style]}>
      <Cloud width={cloud.w * k} color={scenery.paint.cloud} shade={scenery.cloudShade} />
    </Animated.View>
  );
});

/* ------------------------------ the sea and the boat ------------------------------ */

/** One stretch of water, lapping `far` to each side and `up` and down, this `fast`. */
function lap(w: World, far: number, up: number, fast: number, from: number) {
  'worklet';
  if (w.calm || w.cam > AT_SEA) return STILL;
  return { transform: [{ translateX: Math.sin(w.t * fast + from) * far }, { translateY: Math.sin(w.t * 1.35) * -up }] };
}

const Sea = memo(function Sea({ world, width, height, k, scenery, night }: Frame & { scenery: Scenery; night: boolean }) {
  const top = (up: number) => height - (WATER + up) * k;
  const wide = width + 120 * k;
  const across = wide / k;
  const x = useDerivedValue(() => near4(-world.get().side * k));
  const y = useDerivedValue(() => near4(world.get().cam * k));
  const place = useAnimatedStyle(() => ({ opacity: y.get() > AT_SEA * k ? 0 : 1, transform: [{ translateX: x.get() }, { translateY: y.get() }] }));
  const far = useAnimatedStyle(() => lap(world.get(), 14 * k, 0, 0.5, 0));
  const near = useAnimatedStyle(() => lap(world.get(), 20 * k, 1.2 * k, 0.62, 2));
  const close = useAnimatedStyle(() => lap(world.get(), 26 * k, 0, 0.45, 4));
  const boat = useAnimatedStyle(() => {
    const w = world.get();
    if (w.cam > AT_SEA) return AFLOAT;
    return { transform: [{ translateY: -w.ride * k }, { rotate: `${w.tilt}deg` }] };
  });
  const { paint } = scenery;
  const boatW = BOAT.w * k;
  const sheet = { position: 'absolute', left: -60 * k, width: wide } as const;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, place]}>
      <View style={{ position: 'absolute', left: -30 * k, top: top(8) - ((width + 60 * k) * 74) / 360 }}>
        <Hills width={width + 60 * k} scenery={scenery} />
      </View>
      {/* three seas, one behind the other, and the nearer the bigger the waves */}
      <Animated.View style={[sheet, { top: top(24) }, far]}>
        <Waves width={wide} height={20 * k} across={across} long={44} up={5} color={paint.waterFar} foam={paint.foam} />
        <View style={{ height: 40 * k, marginTop: -2, backgroundColor: paint.waterFar }} />
      </Animated.View>
      {/* the shade of the boat on the water */}
      <Svg width={boatW * 1.1} height={22 * k} viewBox="0 0 220 22" preserveAspectRatio="none" style={{ position: 'absolute', left: width / 2 - boatW * 0.55, top: top(8) }}>
        <Ellipse cx={110} cy={11} rx={110} ry={11} fill={paint.waterDeep} opacity={0.4} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: width / 2 - boatW / 2, top: top(ROOF + BOAT.roof), transformOrigin: [boatW / 2, BOAT.roof * k, 0] }, boat]}>
        <Boat width={boatW} night={night} />
      </Animated.View>
      <Animated.View style={[sheet, { top: top(5) }, near]}>
        <Waves width={wide} height={20 * k} across={across} long={60} up={8.5} color={paint.water} foam={paint.foam} />
        <View style={{ height: 130 * k, marginTop: -2, backgroundColor: paint.water }} />
      </Animated.View>
      <Animated.View style={[sheet, { top: top(-98) }, close]}>
        <Waves width={wide} height={20 * k} across={across} long={96} up={12} color={paint.waterDeep} foam={paint.foam} />
        <View style={{ height: 320 * k, marginTop: -2, backgroundColor: paint.waterDeep }} />
      </Animated.View>
      <View style={{ position: 'absolute', left: 0, top: top(0) }}>
        <Light width={width} across={width / k} under={(width * SUN_X) / k} paint={paint} />
      </View>
    </Animated.View>
  );
});

/* ------------------------------ the pals ------------------------------ */

/** Happily shut: painted over the open eyes for a moment when it lands, and for as long as it floats. */
const Glad = memo(function Glad({ look, size }: { look: Look; size: number }) {
  return (
    <Svg width={size} height={(size * 260) / 240} viewBox="0 0 240 260">
      {(look.eyes ?? []).map(e => (
        <G key={e.x}>
          <Circle cx={e.x} cy={e.y} r={e.r * 1.35} fill={e.skin} />
          <Path d={`M${e.x - e.r * 1.35} ${e.y + e.r * 0.5} Q${e.x} ${e.y - e.r * 1.5} ${e.x + e.r * 1.35} ${e.y + e.r * 0.5}`} stroke={e.ink ?? '#2B2420'} strokeWidth={Math.max(2.4, e.r * 0.62)} strokeLinecap="round" fill="none" />
        </G>
      ))}
    </Svg>
  );
});

type PalProps = Omit<Frame, 'height'> & { slot: number; who: Passenger; serial: number; spot: number | undefined };

const Pal = memo(function Pal({ world, slot, who, serial, spot, width, k }: PalProps) {
  const { look } = who;
  const size = look.size * k;
  const unit = size / 240;
  const mid = (look.mid ?? 120) * unit;
  const afloat = spot !== undefined;
  // In the water only the top two thirds of it show, above the ring.
  const cut = (afloat ? look.head + (look.foot - look.head) * 0.68 : look.foot) * unit;
  const ring = Math.min(74, Math.max(46, who.half * 2 + 20)) * k;
  const color = RING_COLORS[((serial % RING_COLORS.length) + RING_COLORS.length) % RING_COLORS.length];
  const ringAt = { position: 'absolute', left: mid - ring / 2, width: ring } as const;
  const style = useAnimatedStyle(() => {
    const w = world.get();
    const m = w.mates[slot];
    if (m.o === 0) return GONE;
    return {
      opacity: m.o,
      transform: [
        { translateX: width / 2 + (m.x - w.side) * k },
        { translateY: (w.tall - WATER - m.y + w.cam) * k },
        { rotate: `${m.r}deg` },
        { scaleX: m.sx },
        { scaleY: m.sy },
      ],
    };
  });
  const shut = useAnimatedStyle(() => ({ opacity: world.get().mates[slot].glad > 0 ? 1 : 0 }));
  const ringH = (ring * RING.h) / RING.w;
  return (
    <Animated.View style={[styles.at, { left: -mid, top: -cut, width: size, height: cut, zIndex: afloat ? 1000 + SPOTS[spot][1] : serial + 1, transformOrigin: [mid, cut, 0] }, style]}>
      {afloat ? <View style={[ringAt, { top: cut - ringH }]}><Ring width={ring} color={color} /></View> : null}
      {/* cut off at the feet (the drawing has a shadow on the ground under them), or at the waterline */}
      <View style={{ width: size, height: cut, overflow: 'hidden' }}>
        <View style={[styles.at, { width: size, height: (size * 260) / 240 }]}>
          <Pet id={who.pet as PetId} stage={who.stage} size={size} animated={false} />
        </View>
        {look.eyes ? (
          <Animated.View style={[styles.at, shut]}>
            <Glad look={look} size={size} />
          </Animated.View>
        ) : null}
      </View>
      {afloat ? <View style={[ringAt, { top: cut - 0.5 }]}><Ring width={ring} color={color} near /></View> : null}
    </Animated.View>
  );
});

/** Which drop each place belongs to once `turn` is on the string: the next one is already there, out of sight. */
const serialOf = (slot: number, turn: number) => turn + 1 - ((((turn + 1 - slot) % SLOTS) + SLOTS) % SLOTS);

/* ------------------------------ the dove ------------------------------ */

function DoveWing({ world, k, far }: { world: SharedValue<World>; k: number; far?: boolean }) {
  const style = useAnimatedStyle(() => {
    const w = world.get();
    const beat = w.calm ? 0.2 : Math.sin(w.t * 11 - (far ? 0.5 : 0));
    const open = far ? 16 + beat * 24 : beat * 28;
    // at the end it folds them along its back
    return { transform: [{ rotate: `${open * (1 - w.home) - 52 * w.home}deg` }] };
  });
  return (
    <Animated.View style={[styles.at, { left: (DOVE.wingX - WING.joinX) * k, top: (DOVE.wingY - WING.joinY) * k, transformOrigin: [WING.joinX * k, WING.joinY * k, 0] }, style]}>
      <Wing width={WING.w * k} far={far} />
    </Animated.View>
  );
}

function Dove({ world, width, k, cap, paint }: Omit<Frame, 'height'> & { cap: string; paint: Paint }) {
  const at = useAnimatedStyle(() => {
    const w = world.get();
    const side = Math.abs(w.facing) < 0.12 ? 0.12 : w.facing;
    return { transform: [{ translateX: width / 2 + (w.birdX - w.side) * k }, { translateY: (w.tall - WATER - w.birdY + w.cam) * k }, { rotate: `${w.birdR}deg` }, { scaleX: w.home > 0.5 ? 1 : side }] };
  });
  const cord = useAnimatedStyle(() => {
    const w = world.get();
    return { opacity: 1 - Math.min(1, w.home * 4), transform: [{ translateX: width / 2 + (w.birdX - w.side) * k }, { translateY: (w.tall - WATER - w.birdY + w.cam) * k }, { rotate: `${w.birdR * 2}deg` }] };
  });
  return (
    <>
      <Animated.View style={[styles.at, { left: -DOVE.footX * k, top: -DOVE.footY * k, zIndex: 2002, transformOrigin: [DOVE.footX * k, DOVE.footY * k, 0] }, at]}>
        <DoveWing world={world} k={k} far />
        <DoveBody width={DOVE.w * k} cap={cap} />
        <DoveWing world={world} k={k} />
      </Animated.View>
      <Animated.View style={[styles.at, { left: (-CORD.w / 2) * k, top: -k, zIndex: 2001, transformOrigin: [(CORD.w / 2) * k, k, 0] }, cord]}>
        <Cord width={CORD.w * k} paint={paint} />
      </Animated.View>
    </>
  );
}

/* ------------------------------ small joys ------------------------------ */

const HEARTS = [{ x: -19, late: 0.1, s: 15, c: BRIGHT.red }, { x: 2, late: 0, s: 21, c: BRIGHT.coral }, { x: 21, late: 0.18, s: 13, c: BRIGHT.red }] as const;

function PoppingHeart({ world, width, k, heart }: Omit<Frame, 'height'> & { heart: (typeof HEARTS)[number] }) {
  const s = heart.s * k;
  const style = useAnimatedStyle(() => {
    const w = world.get();
    const p = (w.heartT - heart.late) / 1.05;
    if (p <= 0 || p >= 1) return GONE;
    const up = w.calm ? 14 : 8 + 52 * (1 - (1 - p) * (1 - p));
    const big = w.calm ? 1 : Math.min(1, p * 7) * (1 + 0.25 * Math.max(0, 1 - p * 5));
    return {
      opacity: p < 0.7 ? 1 : (1 - p) / 0.3,
      transform: [
        { translateX: width / 2 + (w.heartX + heart.x - w.side) * k - s / 2 },
        { translateY: (w.tall - WATER - w.heartY - up + w.cam) * k - s },
        { scale: big },
      ],
    };
  });
  return (
    <Animated.View style={[styles.at, { zIndex: 2003 }, style]}>
      <Svg width={s} height={s} viewBox="0 0 24 24"><Path d={HEART} fill={heart.c} /></Svg>
    </Animated.View>
  );
}

const SNUG = ['Snug', 'Snug again', 'So snug', 'Extra snug', 'Snug, snug'];
/** How far from the middle of a pal its word begins: clear of the widest of them. */
const BESIDE = 41;

/** Said beside the one that just landed dead centre, on whichever side has more room. */
function SnugWord({ world, width, k, run, ink }: Omit<Frame, 'height'> & { run: number; ink: string }) {
  const room = Math.min(150, width / 2 - BESIDE * k - 6);
  const style = useAnimatedStyle(() => {
    const w = world.get();
    const p = w.heartT / 1.15;
    if (p >= 1) return GONE;
    const left = w.heartX - w.side > 4;
    return {
      opacity: p < 0.1 ? p * 10 : p > 0.75 ? (1 - p) * 4 : 1,
      transform: [
        { translateX: width / 2 + (w.heartX - w.side) * k + (left ? -(BESIDE * k + room) : BESIDE * k) },
        { translateY: (w.tall - WATER - w.heartY + 30 + w.cam) * k },
      ],
    };
  });
  const side = useAnimatedStyle(() => ({ textAlign: world.get().heartX - world.get().side > 4 ? 'right' : 'left' }));
  return (
    <Animated.View style={[styles.at, { zIndex: 2003, width: room }, style]}>
      <Animated.Text maxFontSizeMultiplier={1.15} style={[{ fontFamily: GF.bold, fontSize: 19, lineHeight: 26, color: ink }, side]}>{SNUG[Math.min(SNUG.length, Math.max(1, run)) - 1]}</Animated.Text>
    </Animated.View>
  );
}

function Plop({ world, width, k, n, paint }: Omit<Frame, 'height'> & { n: number; paint: Paint }) {
  const w0 = SPLASH.w * k;
  const h0 = SPLASH.h * k;
  const jump = useAnimatedStyle(() => {
    const w = world.get();
    const s = w.splashes[n];
    const p = s.t / 0.75;
    if (p >= 1) return GONE;
    return {
      opacity: p < 0.55 ? 1 : (1 - p) / 0.45,
      transform: [
        { translateX: width / 2 + (s.x - w.side) * k - w0 / 2 },
        { translateY: (w.tall - WATER - s.y + 8 + w.cam) * k - h0 },
        { scaleX: w.calm ? 0.8 : 0.55 + 0.6 * Math.sqrt(p) },
        { scaleY: w.calm ? 0.6 : 1.25 * Math.sin(Math.PI * Math.min(1, 0.12 + p * 0.95)) },
      ],
    };
  });
  const ripple = useAnimatedStyle(() => {
    const w = world.get();
    const s = w.splashes[n];
    const p = s.t / 1.3;
    // (one ring on the water for one that slid off; when they all go in together the rings would be a chain)
    if (p >= 1 || w.stage === 'swim' || w.stage === 'done') return GONE;
    const big = w.calm ? 1 : 0.35 + 0.9 * p;
    return {
      opacity: 0.6 * (1 - p),
      transform: [
        { translateX: width / 2 + (s.x - w.side) * k - 50 * k },
        { translateY: (w.tall - WATER - s.y + 4 + w.cam) * k - 50 * k },
        { scaleX: big },
        { scaleY: big * 0.24 },
      ],
    };
  });
  return (
    <>
      {/* a round ring, seen from the side */}
      <Animated.View style={[styles.at, { zIndex: 1990, width: 100 * k, height: 100 * k, borderRadius: 50 * k, borderWidth: 4 * k, borderColor: paint.foam }, ripple]} />
      <Animated.View style={[styles.at, { zIndex: 1999, transformOrigin: [w0 / 2, h0, 0] }, jump]}>
        <Splash width={w0} paint={paint} />
      </Animated.View>
    </>
  );
}

/** The wind, where it gets hold of the pile. You see it come before the pile feels it. */
function Blowing({ world, width, k, color }: Omit<Frame, 'height'> & { color: string }) {
  const w0 = GUST.w * k;
  const style = useAnimatedStyle(() => {
    const w = world.get();
    const p = w.gustT / GUSTING;
    if (p >= 1) return GONE;
    const gone = w.gustWay > 0 ? p : 1 - p;
    return {
      opacity: Math.min(1, p * 5, (1 - p) * 5),
      transform: [{ translateX: -w0 + (width + w0) * gone }, { translateY: (w.tall - WATER - w.gustY + w.cam - 8) * k }, { scaleX: w.gustWay }],
    };
  });
  return (
    <Animated.View style={[styles.at, { zIndex: 1995 }, style]}>
      <Gust width={w0} color={color} />
    </Animated.View>
  );
}

/** The lovely thing for every ten: it goes by once, behind the pile, and is gone. */
function GoesBy({ tens, width, height, k, paint, onGone }: Omit<Frame, 'world'> & { tens: number; paint: Paint; onGone: () => void }) {
  const reduce = useReducedMotion();
  const thing = PASSING[(tens - 1) % PASSING.length];
  const w = Math.min(thing.w * k, width * 0.92);
  const h = (w * thing.h) / thing.w;
  const p = useSharedValue(0);
  useEffect(() => {
    const ms = { rise: 6500, cross: 5600, leap: 3600, sink: 8500 }[thing.way];
    p.set(withTiming(1, { duration: ms, easing: Easing.linear }, done => {
      if (done) scheduleOnRN(onGone);
    }));
  }, [p, thing.way, onGone]);
  const { way } = thing;
  const style = useAnimatedStyle(() => {
    const t = p.get();
    const fade = Math.min(1, t * 6, (1 - t) * 6);
    if (reduce || way === 'rise') return { opacity: fade, transform: [{ translateX: (width - w) / 2 }, { translateY: height * (reduce ? 0.3 : 0.4 - 0.12 * t) }, { rotate: '0deg' }] };
    if (way === 'cross') return { opacity: 1, transform: [{ translateX: -w + (width + w * 2) * t }, { translateY: height * (0.34 - 0.06 * t) + Math.sin(t * 14) * 7 }, { rotate: '0deg' }] };
    if (way === 'leap') {
      const up = Math.sin(Math.PI * t);
      return { opacity: 1, transform: [{ translateX: width * (0.5 - 0.44 * (1 - t * 0.5)) }, { translateY: height + 20 - (height * 0.62 + 20) * up }, { rotate: `${14 - 30 * t}deg` }] };
    }
    return { opacity: fade, transform: [{ translateX: width * 0.6 - w * 0.2 * t }, { translateY: height * (0.17 + 0.3 * t) }, { rotate: '0deg' }] };
  });
  const { Art } = thing;
  return (
    <Animated.View style={[styles.at, style]}>
      <Svg width={w} height={h} viewBox={`0 0 ${thing.w} ${thing.h}`}><Art paint={paint} /></Svg>
    </Animated.View>
  );
}

function Veil({ world, color }: { world: SharedValue<World>; color: string }) {
  const style = useAnimatedStyle(() => ({ opacity: world.get().veil }));
  return <Animated.View style={[StyleSheet.absoluteFill, { zIndex: 2500, backgroundColor: color }, style]} />;
}

/* ------------------------------ all of it ------------------------------ */

type SceneProps = Frame & {
  crew: Crew;
  scenery: Scenery;
  night: boolean;
  /** Which drop is on the string, and who is in the water: drop -> place. */
  turn: number;
  afloat: Readonly<Record<number, number>>;
  run: number;
  /** How many tens have just been reached: 0 for none, or once it has gone by. */
  tens: number;
  onGone: () => void;
  /** The colour of the dove's cap. */
  cap: string;
  ink: string;
};

export function Scene({ world, width, height, k, crew, scenery, night, turn, afloat, run, tens, onGone, cap, ink }: SceneProps) {
  const slots = useMemo(() => Array.from({ length: SLOTS }, (_, i) => i), []);
  const reduce = useReducedMotion();
  const climb = useDerivedValue(() => near4(world.get().cam + world.get().skipped));
  const { paint } = scenery;
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {scenery.skies.map((colors, i) => <SkyLayer key={i} climb={climb} colors={colors} at={i} />)}
      <NightSky climb={climb} width={width} height={height} color={paint.star} always={night} />
      <Sun climb={climb} width={width} k={k} color={paint.light} night={night} />
      {CLOUDS.map(c => <PassingCloud key={c.x} climb={climb} width={width} height={height} k={k} scenery={scenery} cloud={c} />)}
      {tens ? <GoesBy key={tens} tens={tens} width={width} height={height} k={k} paint={paint} onGone={onGone} /> : null}
      <Sea world={world} width={width} height={height} k={k} scenery={scenery} night={night} />
      {slots.map(slot => {
        const serial = serialOf(slot, turn);
        if (serial < 0) return null;
        return <Pal key={slot} world={world} slot={slot} serial={serial} who={crew.all[crew.order[serial % crew.order.length]]} spot={afloat[serial]} width={width} k={k} />;
      })}
      {Array.from({ length: SPLASHES }, (_, n) => <Plop key={n} world={world} width={width} k={k} n={n} paint={paint} />)}
      <Blowing world={world} width={width} k={k} color={scenery.wind} />
      <Dove world={world} width={width} k={k} cap={cap} paint={paint} />
      {HEARTS.map(h => <PoppingHeart key={h.x} world={world} width={width} k={k} heart={h} />)}
      <SnugWord world={world} width={width} k={k} run={run} ink={ink} />
      {reduce ? <Veil world={world} color={scenery.skies[0][0]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ at: { position: 'absolute', left: 0, top: 0 } });
