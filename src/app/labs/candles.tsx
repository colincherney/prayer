// Experiment: Candle wall (flag candleWall). A votive stand in a dark chapel. Light a candle for an intention; it
// burns down over a day beside everyone else's, and anyone can stop to pray at one. Anonymous: a candle shows only
// what it's for and how long ago it was lit.
//
// The candle of the day stands in the middle of the stand. Each day's looks like no other day's (src/experiments/candles/daily.ts);
// light it that day and it is yours to keep, and a few of the ones you have kept stand among the others. The candles
// take new places each time the wall is opened and when Shuffle is pressed, gliding to them once.
// Every flame and spark reads the app's one clock (src/components/pets/anim.ts), so nothing here keeps time of its own
// and nothing moves while the screen is out of sight.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { keyframe, useLoop, useMotionEnabled } from '@/components/pets/anim';
import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { ART_H, ART_W, DayCandleArt, WICK } from '@/experiments/candles/art';
import { addDay, dice, lookFor, pickOut, sameSeats, seatCandles, shuffleSeats, type DayLook, type Seats } from '@/experiments/candles/daily';
import {
  BURN_MS,
  Candle,
  dayCandles,
  hash01,
  Intention,
  INTENTIONS,
  localCandles,
  MAX_MINE,
  timeAgo,
  timeLeft,
} from '@/experiments/candles/service';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { localDay } from '@/lib/quests';

const NIGHT = '#17111F';
const NIGHT_LOW = '#2B1D1C';
const CREAM = '#F6EBD6';
const CREAM_SOFT = 'rgba(246,235,214,0.68)';
const FLAME = '#F4B860';
const IRON = '#3B2C2A';
const IRON_HI = '#5A443C';
const FRAME = '#120C16';
const TIERS = [6, 7, 8];
const SEATS = TIERS.reduce((a, b) => a + b, 0);
/** How many of the candles you have kept stand among the others at once. Shuffle brings out different ones. */
const KEPT_OUT = 6;
const PET = 64;
const EMBERS = 7;
/** A candle going to its new place: once, about four tenths of a second, easing in and out. */
const GLIDE = { duration: 420, easing: Easing.bezier(0.77, 0, 0.175, 1) };
/** A flame leans one way and back in one turn of its loop. */
const TURN = [0, 0.5, 1];
const SWAY = [0, 1, 0];
const STAR = 'M0 -5 L1.2 -1.2 L5 0 L1.2 1.2 L0 5 L-1.2 1.2 L-5 0 L-1.2 -1.2 Z';

/** What stands on a seat: a candle burning for an intention, or the candle of a day. */
type OnStand =
  | { kind: 'burn'; id: string; candle: Candle }
  | { kind: 'day'; id: string; day: string; look: DayLook; lit: boolean; today: boolean };

/** "19 December 2026", the way this phone writes dates. */
function longDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
}

/* ---------------------------------------------- one candle ---------------------------------------------- */

function CandleView({
  item,
  x,
  shelfY,
  w,
  maxH,
  now,
  selected,
  flare,
  fresh,
  delay,
  motion,
  onPress,
}: {
  item: OnStand;
  x: number;
  shelfY: number;
  w: number;
  maxH: number;
  now: number;
  selected: boolean;
  flare: number;
  fresh: boolean;
  /** How long this one waits before it sets off for a new seat, so they do not all leave at once. */
  delay: number;
  /** Whether anything may move: off with reduced motion, and while the screen is out of sight. */
  motion: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const day = item.kind === 'day' ? item : null;
  const candle = item.kind === 'burn' ? item.candle : null;
  const burning = day ? day.lit : true;
  // A day's candle is drawn so that the tallest of them is as tall as a new candle; it never burns down.
  const scale = maxH / (ART_H - WICK.taper);
  const left = candle ? Math.max(0, 1 - (now - candle.litAt) / BURN_MS) : 1;
  const bodyH = day ? (ART_H - WICK[day.look.shape.id]) * scale : maxH * (0.22 + 0.78 * left);
  const flameW = w * 0.62;
  const flameH = w * 1.15;
  const seed = hash01(day ? day.look.id + 0.37 : (candle?.litAt ?? 0) % 100000);

  // One turn of the app's clock sways the flame out and back. Standing still, it is where the sway starts, so it
  // never jumps when it sets off.
  const loop = useLoop(2 * (1300 + seed * 1100), seed * 900, motion && burning);
  const lit = useSharedValue(burning && !fresh ? 1 : 0);
  const boost = useSharedValue(0);
  // Where it stands. A new seat is glided to, once.
  const sx = useSharedValue(x);
  const sy = useSharedValue(shelfY);

  // The flame springs up once, when the candle is lit. One that was burning already is simply there.
  const alight = useRef(burning && !fresh);
  useEffect(() => {
    if (!burning || alight.current) return;
    alight.current = true;
    lit.set(reduced ? 1 : withSpring(1, { damping: 7, stiffness: 120, mass: 0.8 }));
  }, [burning, reduced, lit]);

  const at = useRef({ x, y: shelfY });
  useEffect(() => {
    // Only a new place sets it off. A change in how long it would wait does nothing by itself.
    if (at.current.x === x && at.current.y === shelfY) return;
    at.current = { x, y: shelfY };
    if (reduced) {
      sx.set(x);
      sy.set(shelfY);
      return;
    }
    sx.set(withDelay(delay, withTiming(x, GLIDE)));
    sy.set(withDelay(delay, withTiming(shelfY, GLIDE)));
  }, [x, shelfY, delay, reduced, sx, sy]);

  const firstFlare = useRef(flare);
  useEffect(() => {
    if (flare === firstFlare.current) return;
    boost.set(withSequence(withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 1400 })));
  }, [flare, boost]);

  const flameStyle = useAnimatedStyle(() => {
    const f = keyframe(loop.get(), TURN, SWAY);
    return {
      transform: [
        { translateY: flameH / 2 },
        { scaleY: lit.get() * (0.9 + f * 0.16 + boost.get() * 0.45) },
        { scaleX: lit.get() * (1.04 - f * 0.08 + boost.get() * 0.15) },
        { rotate: `${(f - 0.5) * (5 + seed * 4)}deg` },
        { translateY: -flameH / 2 },
      ],
    };
  });
  const glowStyle = useAnimatedStyle(() => {
    const f = keyframe(loop.get(), TURN, SWAY);
    return {
      opacity: lit.get() * (0.55 + f * 0.2 + boost.get() * 0.3),
      transform: [{ scale: 0.92 + f * 0.1 + boost.get() * 0.35 }],
    };
  });

  const glow = w * (selected ? 4.4 : 3.2);
  // From the shelf up to the flame's tip. Only the seat is glided to; the rest follows at once, as it always has.
  const up = bodyH + flameH;
  const lift = glow / 2 - flameH * 0.55;
  const boxStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: sx.get() - glow / 2 }, { translateY: sy.get() - up - lift }],
  }));
  const artW = ART_W * scale;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[{ position: 'absolute', left: 0, top: 0, width: glow, height: glow + bodyH + flameH * 0.4 }, boxStyle]}>
      {/* the halo: three flat discs of light, as round every flame in the newer art */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: glow, height: glow, alignItems: 'center', justifyContent: 'center' }, glowStyle]}>
        {[1, 0.64, 0.36].map((part, i) => (
          <View key={i} style={{ position: 'absolute', width: glow * part, height: glow * part, borderRadius: glow, backgroundColor: i === 0 ? '#E0763A' : FLAME, opacity: (selected ? [0.1, 0.16, 0.22] : [0.07, 0.11, 0.15])[i] }} />
        ))}
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: glow / 2 - w / 2, top: glow / 2 - flameH * 0.55, width: w }}>
        <Animated.View style={[{ width: flameW, height: flameH, alignSelf: 'center' }, flameStyle]}>
          <Svg width={flameW} height={flameH} viewBox="0 0 20 34">
            <Path d="M10 1 C14 9 18 14 18 22 C18 29 14.4 33 10 33 C5.6 33 2 29 2 22 C2 14 6 9 10 1 Z" fill={FLAME} />
            <Path d="M10 12 C12.4 17 14 19.5 14 24 C14 28 12.2 30.5 10 30.5 C7.8 30.5 6 28 6 24 C6 19.5 7.6 17 10 12 Z" fill="#FFF1C9" />
          </Svg>
        </Animated.View>
        {day ? (
          <>
            {/* the day's own candle, set so its wick is right under the flame; a votive's glass comes in front of it */}
            <View style={{ width: artW, height: ART_H * scale, marginLeft: (w - artW) / 2, marginTop: 2 - WICK[day.look.shape.id] * scale }}>
              <DayCandleArt look={day.look} width={artW} />
            </View>
            {/* today's, not lit yet: a star where the flame will be */}
            {day.today && !day.lit ? (
              <Svg width={16} height={16} viewBox="-6 -6 12 12" style={{ position: 'absolute', left: w / 2 - 8, top: flameH - 24 }}>
                <Path d={STAR} fill="#FFE9A8" />
              </Svg>
            ) : null}
          </>
        ) : (
          <>
            <View style={{ width: 1.6, height: 4, backgroundColor: '#2A1A14', alignSelf: 'center', marginTop: -2 }} />
            <Svg width={w} height={bodyH}>
              {/* wax in two flat tones: lit on the left, in shade on the right */}
              <Rect x={0} y={2} width={w} height={bodyH - 2} rx={w * 0.18} fill="#FBF2DF" />
              <Path
                d={`M${w * 0.6} 2 H${w - w * 0.18} Q${w} 2 ${w} ${2 + w * 0.18} V${bodyH - w * 0.18} Q${w} ${bodyH} ${w - w * 0.18} ${bodyH} H${w * 0.6} Z`}
                fill="#D8C59F"
              />
              {/* the melted pool on top, lit from the flame */}
              <Ellipse cx={w / 2} cy={4} rx={w / 2 - 0.5} ry={3.4} fill="#FFE7B5" />
              {/* a drip or two, placed by the candle's own seed */}
              <Path
                d={`M${w * (0.18 + seed * 0.3)} 4 q2 ${6 + seed * 10} 0 ${10 + seed * 12} q-2 -4 -2 -10 Z`}
                fill="#FBF2DF"
                opacity={0.9}
              />
              {candle?.mine ? (
                <Rect x={w * 0.2} y={bodyH - 7} width={w * 0.6} height={2} rx={1} fill="#C8643C" opacity={0.85} />
              ) : null}
            </Svg>
          </>
        )}
      </View>
      {/* Only the candle itself takes taps; the glows overlap their neighbours. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          day
            ? day.today
              ? `Today’s candle: ${day.look.name}. ${day.lit ? 'Lit' : 'Not lit yet'}`
              : `A candle of yours: ${day.look.name}`
            : `A candle lit ${candle?.intent}, ${timeAgo(now - (candle?.litAt ?? now))}${candle?.mine ? ', yours' : ''}`
        }
        onPress={onPress}
        style={{ position: 'absolute', left: glow / 2 - w * 0.72, top: glow / 2 - flameH * 0.55, width: w * 1.44, height: flameH + bodyH + 4 }}
      />
    </Animated.View>
  );
}

/* ---------------------------------------------- embers ---------------------------------------------- */

/** One spark lifting off the candles and fading as it climbs. */
function Ember({ i, w, top, bottom }: { i: number; w: number; top: number; bottom: number }) {
  const x0 = w * (0.2 + hash01(i * 5.3) * 0.6);
  const drift = (hash01(i * 9.1) - 0.5) * 50;
  // It waits its own while, then climbs, over and over, on the app's clock.
  const p = useLoop(5200 + hash01(i * 2.7) * 3800, hash01(i * 4.4) * 4000, true, 0);
  const style = useAnimatedStyle(() => {
    const u = p.get();
    // quick off the flame, slower as it rises
    const t = 1 - (1 - u) * (1 - u);
    return {
      opacity: t < 0.1 ? t * 8 : (1 - t) * 0.9,
      transform: [{ translateX: x0 + Math.sin(t * 6 + i) * 8 + drift * t }, { translateY: bottom - (bottom - top + 80) * t }],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.ember, style]} />;
}

/** The sparks are only there while things may move: not with reduced motion, and not while the screen is out of sight. */
function Embers({ w, top, bottom, motion }: { w: number; top: number; bottom: number; motion: boolean }) {
  if (!motion) return null;
  return (
    <>
      {Array.from({ length: EMBERS }, (_, i) => (
        <Ember key={i} i={i} w={w} top={top} bottom={bottom} />
      ))}
    </>
  );
}

function ShuffleIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16">
      <Path
        d="M1.5 4.5 H4.2 C6.6 4.5 7.6 11.5 10.4 11.5 H13.5 M11.6 9.4 L13.8 11.5 L11.6 13.6 M1.5 11.5 H4.2 C5 11.5 5.6 10.9 6.2 10 M9 5.6 C9.4 4.9 9.9 4.5 10.4 4.5 H13.5 M11.6 2.4 L13.8 4.5 L11.6 6.6"
        stroke={CREAM}
        strokeWidth={1.5}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/* ---------------------------------------------- the chapel ---------------------------------------------- */

function Chapel({ w, h }: { w: number; h: number }) {
  const winW = Math.min(150, w * 0.38);
  const winH = winW * 1.55;
  const wx = (w - winW) / 2;
  const wy = h * 0.09;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={NIGHT} />
          <Stop offset="0.65" stopColor="#22171F" />
          <Stop offset="1" stopColor={NIGHT_LOW} />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#sky)" />
      {/* stone courses, barely there */}
      {Array.from({ length: Math.ceil(h / 46) }, (_, i) => (
        <Rect key={i} x={0} y={i * 46} width={w} height={1} fill="#ffffff" opacity={0.025} />
      ))}
      {/* the tall window, moonlit: flat panes in a dark stone frame, two discs of moonlight round it */}
      <Circle cx={w / 2} cy={wy + winH * 0.35} r={winW * 1.1} fill="#9FB0D8" opacity={0.05} />
      <Circle cx={w / 2} cy={wy + winH * 0.35} r={winW * 0.78} fill="#9FB0D8" opacity={0.06} />
      <Path
        d={`M${wx - 3} ${wy + winH} V${wy + winW / 2} A${winW / 2 + 3} ${winW / 2 + 3} 0 0 1 ${wx + winW + 3} ${wy + winW / 2} V${wy + winH} Z`}
        fill={FRAME}
      />
      <Path d={`M${wx + 3} ${wy + winH} V${wy + winW / 2} A${winW / 2 - 3} ${winW / 2 - 3} 0 0 1 ${wx + winW - 3} ${wy + winW / 2} V${wy + winH} Z`} fill="#2E3A66" />
      <Rect x={wx + 3} y={wy + winH * 0.62} width={winW - 6} height={winH * 0.38} fill="#3B3760" />
      <Circle cx={w / 2} cy={wy + winW * 0.48} r={winW * 0.16 + 1.5} fill={FRAME} />
      <Circle cx={w / 2} cy={wy + winW * 0.48} r={winW * 0.16 - 1.5} fill="#4A5A8E" />
      <Rect x={w / 2 - 2} y={wy + winW * 0.64 + 1.5} width={4} height={winH - winW * 0.64 - 1.5} fill={FRAME} />
      <Rect x={w / 2 - 2} y={wy} width={4} height={winW * 0.32 - 1.5} fill={FRAME} />
      <Rect x={wx} y={wy + winH * 0.62 - 2} width={winW} height={4} fill={FRAME} />
      <Rect x={wx - 10} y={wy + winH} width={winW + 20} height={8} rx={2} fill="#2A1F26" />
    </Svg>
  );
}

function Stand({ w, shelves, cw }: { w: number; shelves: number[]; cw: number }) {
  const bottom = shelves[shelves.length - 1] + 40;
  return (
    <Svg width={w} height={bottom + 20} style={StyleSheet.absoluteFill} pointerEvents="none">
      {shelves.map((y, i) => {
        const n = TIERS[i];
        const span = n * cw * 1.55 + cw;
        const x0 = (w - span) / 2;
        return (
          <React.Fragment key={i}>
            {/* sand tray */}
            <Rect x={x0} y={y - 3} width={span} height={10} rx={3} fill={IRON} />
            <Rect x={x0} y={y - 3} width={span} height={5} rx={2.5} fill={IRON_HI} />
            <Rect x={x0 + 3} y={y - 4} width={span - 6} height={3} rx={1.5} fill="#8A6A4E" opacity={0.6} />
            <Rect x={x0 + 8} y={y + 7} width={4} height={(shelves[i + 1] ?? bottom) - y} fill={IRON} />
            <Rect x={x0 + span - 12} y={y + 7} width={4} height={(shelves[i + 1] ?? bottom) - y} fill={IRON} />
          </React.Fragment>
        );
      })}
      <Rect x={w * 0.1} y={bottom} width={w * 0.8} height={12} rx={4} fill={IRON} />
    </Svg>
  );
}

/* ---------------------------------------------- light-a-candle sheet ---------------------------------------------- */

function LightSheet({
  visible,
  onClose,
  onLight,
}: {
  visible: boolean;
  onClose: () => void;
  onLight: (intent: Intention, note: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [intent, setIntent] = useState<Intention | null>(null);
  const [note, setNote] = useState('');
  const hold = useSharedValue(0);

  const finish = useCallback(() => {
    if (!intent) return;
    authHaptic('success');
    onLight(intent, note);
  }, [intent, note, onLight]);

  const fill = useAnimatedStyle(() => ({ width: `${hold.get() * 100}%` }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetWrap} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle}>Light a candle</Text>
          <Text style={styles.sheetSub}>Who is it for? Only this shows on the wall.</Text>
          <View style={styles.intentGrid}>
            {INTENTIONS.map(i => {
              const on = intent === i;
              return (
                <PressScale
                  key={i}
                  haptic="select"
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setIntent(i)}
                  style={[styles.intent, on && styles.intentOn]}>
                  <Text style={[styles.intentText, on && { color: CREAM }]}>{i}</Text>
                </PressScale>
              );
            })}
          </View>
          <TextInput
            value={note}
            onChangeText={setNote}
            maxLength={80}
            accessibilityLabel="A few words, if you like"
                    placeholder="A few words, if you like"
            placeholderTextColor="rgba(246,235,214,0.38)"
            style={styles.note}
          />
          <Text style={styles.noteHint}>Your words stay on this phone. No one else ever sees them.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hold to light the candle"
            accessibilityState={{ disabled: !intent }}
            disabled={!intent}
            onPressIn={() => {
              authHaptic('press');
              hold.set(
                withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }, done => {
                  if (done) scheduleOnRN(finish);
                }),
              );
            }}
            onPressOut={() => {
              if (hold.get() < 1) hold.set(withTiming(0, { duration: 260 }));
            }}
            style={[styles.holdBtn, !intent && { opacity: 0.4 }]}>
            <Animated.View style={[styles.holdFill, fill]} />
            <Text style={styles.holdText}>{intent ? 'Hold to light' : 'Choose who it’s for'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------------------------------------------- screen ---------------------------------------------- */

export default function CandleWall() {
  const fonts = useLabFonts();
  useTheme();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const motion = useMotionEnabled(true);
  const [now, setNow] = useState(() => Date.now());
  const [candles, setCandles] = useState<Candle[]>([]);
  // The days whose candles you lit and kept.
  const [days, setDays] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  // A fresh sheet (no choice, no words) each time it opens.
  const [sheetKey, setSheetKey] = useState(0);
  const [fresh, setFresh] = useState<string | null>(null);
  const [flares, setFlares] = useState<Record<string, number>>({});
  const [petHop, setPetHop] = useState(0);
  // Changing places: how many times Shuffle was pressed, a number of its own for each time the wall is opened, and
  // the seat each candle has.
  const [shuffles, setShuffles] = useState(0);
  const [opened] = useState(() => Math.floor(Math.random() * 0x7fffffff));
  const [seatOf, setSeatOf] = useState<Seats>({});
  const seated = useRef<Seats>({});
  const dealt = useRef(0);

  const refresh = useCallback(async () => {
    const t = Date.now();
    const list = await localCandles.list(t);
    setNow(t);
    setCandles(list);
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  useEffect(() => {
    let live = true;
    dayCandles
      .list()
      .then(list => {
        if (live) setDays(list);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const standTop = Math.max(insets.top + 258, H * 0.36);
  // Fit the stand across the width and between the title and the button (with room for your companion below it).
  const roomBelow = H - insets.bottom - 16 - 56 - 70;
  const cw = Math.min(26, (W - 60) / (TIERS[2] * 1.55 + 1), (roomBelow - standTop - 40) / 12.2);
  const maxH = cw * 2.6;
  const gap = maxH + cw * 1.6;
  const shelves = useMemo(() => TIERS.map((_, i) => standTop + maxH + cw * 1.2 + i * gap), [standTop, maxH, cw, gap]);

  // The seats: the middle shelf first, and each shelf from its middle outwards, so seat 0 is the very middle of the
  // stand. That is today's seat, and the one place the card at the bottom of the screen never covers.
  const seats = useMemo(() => {
    const list: { x: number; y: number; tier: number }[] = [];
    [1, 2, 0].forEach(t => {
      const n = TIERS[t];
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2));
      order.forEach(i => list.push({ x: W / 2 + (i - (n - 1) / 2) * cw * 1.55, y: shelves[t], tier: t }));
    });
    return list;
  }, [W, cw, shelves]);

  const today = localDay(new Date(now));
  const todayId = `d${today}`;
  const litToday = days.includes(today);
  const kept = useMemo(() => days.filter(d => d !== today), [days, today]);
  // A handful of the candles you have kept are out at a time: other ones each time the wall is opened or shuffled.
  const out = useMemo(() => pickOut(kept, KEPT_OUT, dice(opened + shuffles * 7919)), [kept, opened, shuffles]);

  // Who is on the stand: today's candle, the kept ones that are out, then the candles burning tonight
  // (yours first, then everyone else's, newest first) for as many seats as are left.
  const stand = useMemo(() => {
    const own: OnStand[] = [today, ...out].map(d => ({ kind: 'day', id: `d${d}`, day: d, look: lookFor(d), lit: d !== today || litToday, today: d === today }));
    const sorted = [...candles].sort((a, b) => (a.mine === b.mine ? b.litAt - a.litAt : a.mine ? -1 : 1));
    const burning: OnStand[] = sorted.slice(0, Math.max(0, SEATS - own.length)).map(c => ({ kind: 'burn', id: c.id, candle: c }));
    return [...own, ...burning];
  }, [candles, out, today, litToday]);
  const standIds = stand.map(s => s.id).join('|');

  // Seats. Opening the wall seats everyone by chance, so it never looks the same twice. After that a candle keeps its
  // seat while it is there, a newcomer takes a free one, and Shuffle sends everyone but today's candle somewhere new.
  useEffect(() => {
    const ids = standIds ? standIds.split('|') : [];
    const reshuffle = dealt.current !== shuffles;
    dealt.current = shuffles;
    const next = reshuffle
      ? shuffleSeats(ids, SEATS, seated.current, Math.random, todayId)
      : seatCandles(ids, SEATS, seated.current, Math.random, todayId);
    if (sameSeats(seated.current, next)) return;
    seated.current = next;
    setSeatOf(next);
  }, [standIds, shuffles, todayId]);

  // Back shelf first, so the front candles are drawn over the ones behind.
  const placed = useMemo(
    () =>
      stand
        .flatMap(item => {
          const seat = seats[seatOf[item.id]];
          return seat ? [{ item, ...seat }] : [];
        })
        .sort((a, b) => a.tier - b.tier),
    [stand, seats, seatOf],
  );

  const mine = candles.filter(c => c.mine).length;
  const sel = candles.find(c => c.id === selected) ?? null;
  const selItem = sel ? null : stand.find(s => s.id === selected);
  const selDay = selItem && selItem.kind === 'day' ? selItem : null;

  const light = useCallback(async (intent: Intention, note: string) => {
    setSheet(false);
    const c = await localCandles.light(intent, note, Date.now());
    setFresh(c.id);
    setPetHop(h => h + 1);
    setSelected(c.id);
    await refresh();
  }, [refresh]);

  const prayAt = useCallback(async (c: Candle) => {
    if (c.prayedByMe) return;
    authHaptic('success');
    setFlares(f => ({ ...f, [c.id]: (f[c.id] ?? 0) + 1 }));
    setPetHop(h => h + 1);
    await localCandles.prayAt(c.id);
    await refresh();
  }, [refresh]);

  // Lighting today's candle: once a day, and it is yours from then on. It shows at once; the phone keeps it after.
  const lightToday = useCallback(() => {
    if (days.includes(today)) return;
    const id = `d${today}`;
    authHaptic('success');
    setFresh(id);
    setFlares(f => ({ ...f, [id]: (f[id] ?? 0) + 1 }));
    setPetHop(h => h + 1);
    setDays(was => addDay(was, today));
    dayCandles.light(today).then(setDays).catch(() => {});
  }, [days, today]);

  const shuffle = useCallback(() => {
    setSelected(null);
    setShuffles(n => n + 1);
  }, []);

  const onStand = (litToday ? 1 : 0) + out.length;
  const keptLine =
    days.length === 0
      ? 'It stands in the middle. Light it today and it is yours to keep.'
      : `${days.length} ${days.length === 1 ? 'day’s candle is' : 'days’ candles are'} yours to keep.${kept.length > out.length ? ` ${onStand} are out now. Shuffle brings out others.` : ''}`;

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <StatusBar barStyle="light-content" />
      <Chapel w={W} h={H} />
      <Stand w={W} shelves={shelves} cw={cw} />
      <Embers w={W} top={standTop} bottom={shelves[2]} motion={motion} />
      <Pressable accessibilityElementsHidden importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={() => setSelected(null)} />
      {placed.map((p, i) => (
        <CandleView
          key={p.item.id}
          item={p.item}
          x={p.x}
          shelfY={p.y}
          w={cw}
          maxH={maxH}
          now={now}
          selected={selected === p.item.id}
          flare={flares[p.item.id] ?? 0}
          fresh={fresh === p.item.id}
          delay={i * 14}
          motion={motion}
          onPress={() => {
            authHaptic('select');
            setSelected(s => (s === p.item.id ? null : p.item.id));
          }}
        />
      ))}
      {/* your companion keeps watch on the floor by the stand, warmed by the candles */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, top: shelves[2] + 52 - petFeetOffset(PET) }}>
        <ScreenPet size={PET} warm hop={petHop} interactive />
      </View>

      <View style={{ position: 'absolute', left: 22, right: 22, top: insets.top + 8 }} pointerEvents="box-none">
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <BackButton bg="rgba(246,235,214,0.1)" color={CREAM} />
          {fonts ? (
            <PressScale
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel="Shuffle the candles to new places"
              hitSlop={{ top: 2, bottom: 2 }}
              onPress={shuffle}
              style={styles.shuffle}>
              <ShuffleIcon />
              <Text style={styles.shuffleText}>Shuffle</Text>
            </PressScale>
          ) : null}
        </View>
        {fonts ? (
          <>
            <Text accessibilityRole="header" style={styles.title}>Candle wall</Text>
            <Text style={styles.sub}>
              {candles.length} {candles.length === 1 ? 'candle is' : 'candles are'} burning tonight. Tap one to see what it{'’'}s for.
            </Text>
            {litToday ? (
              <Text style={[styles.sub, { color: FLAME, marginTop: 8 }]}>Today{'’'}s candle is lit, in the middle of the stand.</Text>
            ) : (
              <PressScale
                haptic="select"
                accessibilityRole="button"
                accessibilityLabel="Today’s candle is waiting to be lit. Show it"
                hitSlop={{ top: 3, bottom: 3 }}
                onPress={() => setSelected(todayId)}
                style={styles.todayPill}>
                <Svg width={14} height={14} viewBox="-6 -6 12 12">
                  <Path d={STAR} fill={FLAME} />
                </Svg>
                <Text style={styles.todayText}>Today{'’'}s candle is waiting</Text>
              </PressScale>
            )}
            <Text style={[styles.sub, { fontSize: 13.5, lineHeight: 19 }]}>{keptLine}</Text>
          </>
        ) : null}
      </View>

      {fonts ? (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]} pointerEvents="box-none">
          {sel ? (
            <Animated.View key={sel.id} entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} style={styles.caption}>
              <Text style={styles.capTitle}>A candle {sel.intent}</Text>
              <Text style={styles.capMeta}>
                {sel.mine ? 'Yours. ' : ''}Lit {timeAgo(now - sel.litAt)}, {timeLeft(BURN_MS - (now - sel.litAt))}.
              </Text>
              {sel.mine && sel.note ? <Text style={styles.capNote}>{sel.note}</Text> : null}
              <Text style={styles.capMeta}>
                {sel.prayers === 0
                  ? 'No one has stopped here yet.'
                  : `${sel.prayers} ${sel.prayers === 1 ? 'person has' : 'people have'} stopped to pray here.`}
              </Text>
              {!sel.mine ? (
                <PressScale
                  haptic={null}
                  accessibilityRole="button"
                  onPress={() => prayAt(sel)}
                  style={[styles.prayBtn, sel.prayedByMe && styles.prayBtnDone]}>
                  <Text style={[styles.prayText, sel.prayedByMe && { color: FLAME }]}>
                    {sel.prayedByMe ? 'You prayed here' : 'Stop and pray'}
                  </Text>
                </PressScale>
              ) : null}
            </Animated.View>
          ) : selDay ? (
            <Animated.View key={selDay.id} entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} style={styles.caption}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <DayCandleArt look={selDay.look} width={64} card flame={selDay.lit} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={styles.capKicker}>{selDay.today ? 'Today’s candle' : 'A candle of yours'}</Text>
                  <Text style={[styles.capTitle, styles.dayTitle]}>{selDay.look.name}</Text>
                  <Text style={styles.capMeta}>
                    {selDay.today
                      ? selDay.lit
                        ? 'Lit today. It is yours to keep.'
                        : 'A new one every day, no two alike. Light it today and it is yours to keep.'
                      : `Lit on ${longDay(selDay.day)}. Yours to keep.`}
                  </Text>
                </View>
              </View>
              {selDay.today && !selDay.lit ? (
                <PressScale haptic={null} accessibilityRole="button" onPress={lightToday} style={[styles.prayBtn, { backgroundColor: '#C8643C' }]}>
                  <Text style={styles.prayText}>Light today{'’'}s candle</Text>
                </PressScale>
              ) : null}
            </Animated.View>
          ) : (
            <PressScale
              accessibilityRole="button"
              disabled={mine >= MAX_MINE}
              onPress={() => {
                setSheetKey(k => k + 1);
                setSheet(true);
              }}
              style={[styles.lightBtn, mine >= MAX_MINE && { opacity: 0.5 }]}>
              <Text style={styles.lightText}>
                {mine >= MAX_MINE ? 'Your three candles are still burning' : 'Light a candle'}
              </Text>
            </PressScale>
          )}
        </View>
      ) : null}

      <LightSheet key={sheetKey} visible={sheet} onClose={() => setSheet(false)} onLight={light} />
    </View>
  );
}

const styles = StyleSheet.create({
  ember: { position: 'absolute', left: 0, top: 0, width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#FFD9A0' },
  title: { fontFamily: LF.semi, fontSize: 34, color: CREAM, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 14.5, lineHeight: 21, color: CREAM_SOFT, marginTop: 4, maxWidth: 300 },
  // 44 tall with its slop
  shuffle: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 40, paddingHorizontal: 15, borderRadius: 999, backgroundColor: 'rgba(246,235,214,0.1)' },
  shuffleText: { fontFamily: LF.semi, fontSize: 14, color: CREAM },
  todayPill: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 7, minHeight: 38, marginTop: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(244,184,96,0.16)' },
  todayText: { fontFamily: LF.semi, fontSize: 14, color: FLAME, flexShrink: 1 },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 0 },
  lightBtn: {
    backgroundColor: '#C8643C',
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: 'center',
  },
  lightText: { fontFamily: LF.semi, fontSize: 16, color: CREAM },
  caption: {
    backgroundColor: 'rgba(23,17,31,0.92)',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(244,184,96,0.35)',
    padding: 20,
    gap: 6,
  },
  capKicker: { fontFamily: LF.semi, fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', color: FLAME },
  capTitle: { fontFamily: LF.semi, fontSize: 21, color: CREAM },
  // a day's candle has a longer name than "A candle for a friend"
  dayTitle: { fontSize: 18, lineHeight: 23 },
  capMeta: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, color: CREAM_SOFT },
  capNote: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM, marginVertical: 4 },
  prayBtn: {
    marginTop: 8,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: 'rgba(244,184,96,0.16)',
  },
  prayBtnDone: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(244,184,96,0.4)' },
  prayText: { fontFamily: LF.semi, fontSize: 15, color: CREAM },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#211827',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(246,235,214,0.25)', alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontFamily: LF.semi, fontSize: 26, color: CREAM },
  sheetSub: { fontFamily: LF.medium, fontSize: 14, color: CREAM_SOFT, marginTop: 4, marginBottom: 14 },
  intentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  intent: {
    width: '48.5%',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(246,235,214,0.14)',
  },
  intentOn: { borderColor: FLAME, backgroundColor: 'rgba(244,184,96,0.12)' },
  intentText: { fontFamily: LF.medium, fontSize: 14.5, color: CREAM_SOFT },
  note: {
    marginTop: 16,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: 'rgba(246,235,214,0.06)',
    color: CREAM,
    fontFamily: LF.medium,
    fontSize: 15,
  },
  noteHint: { fontFamily: LF.medium, fontSize: 12, color: 'rgba(246,235,214,0.45)', marginTop: 6 },
  holdBtn: {
    marginTop: 18,
    borderRadius: 999,
    height: 56,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(200,100,60,0.35)',
  },
  holdFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#C8643C' },
  holdText: { fontFamily: LF.semi, fontSize: 16, color: CREAM },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
