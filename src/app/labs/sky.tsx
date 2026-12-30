// Experiment: The night sky (flag nightSky). Each night there is a shape hidden in the stars. Join its stars with your
// finger, one to the next (or tap them in turn; the next one glows), and when the last is joined the shape has a name
// and a verse. Your companion sits on the hill and watches with you. Shapes you find are kept in an album; sixteen in
// all, a new one each night. Kept on this phone (AsyncStorage). The rules are in src/experiments/sky/stars.ts.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { useMotionEnabled } from '@/components/pets/anim';
import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { Moon, NOOK, Sparkle, Stars, Twinkle } from '@/experiments/art';
import {
  addToAlbum,
  type Album,
  type Constellation,
  CONSTELLATIONS,
  isFound,
  linesAfter,
  litAfter,
  nightOf,
  readAlbum,
  shapeFor,
  stepsOf,
  touch,
} from '@/experiments/sky/stars';
import { parseSaved } from '@/experiments/saved';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';

const KEY = 'saint.labs.sky.album';
const ALine = Animated.createAnimatedComponent(Line);
const CREAM_SOFT = 'rgba(242,233,216,0.72)';
// The shape's 100 x 100 box sits inside a wider one, so stars on its edge have room to glow.
const PAD = 12;
const BOX = 100 + PAD * 2;

/** The sky, the moon and the hill your companion sits on. */
function Backdrop({ w, h, groundY }: { w: number; h: number; groundY: number }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={NOOK.skyTop} />
          <Stop offset="0.6" stopColor={NOOK.skyMid} />
          <Stop offset="1" stopColor={NOOK.skyLow} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={groundY + 20} fill="url(#nightSky)" />
      <Stars w={w} h={groundY - 30} count={46} seed={11} />
      <Moon cx={w - 46} cy={groundY * 0.13 + 30} r={12} sky={NOOK.skyTop} />
      <Path
        d={`M0 ${groundY - 12} C${w * 0.18} ${groundY - 34} ${w * 0.34} ${groundY - 30} ${w * 0.5} ${groundY - 16} C${w * 0.68} ${groundY - 2} ${w * 0.84} ${groundY - 30} ${w} ${groundY - 22} L${w} ${h} L0 ${h} Z`}
        fill={NOOK.hillFar}
      />
      <Path d={`M0 ${groundY + 8} C${w * 0.2} ${groundY - 8} ${w * 0.42} ${groundY - 6} ${w * 0.6} ${groundY + 4} C${w * 0.78} ${groundY + 14} ${w * 0.9} ${groundY + 8} ${w} ${groundY + 12} L${w} ${h} L0 ${h} Z`} fill={NOOK.hillNear} />
      {/* a lantern set down in the grass */}
      <Circle cx={w * 0.5 + 62} cy={groundY - 8} r={22} fill={NOOK.glow} opacity={0.1} />
      <Circle cx={w * 0.5 + 62} cy={groundY - 8} r={12} fill={NOOK.glow} opacity={0.16} />
      <Path d={`M${w * 0.5 + 57} ${groundY - 17} a5 5 0 0 1 10 0`} stroke="#3B2F2A" strokeWidth={1.6} fill="none" />
      <Rect x={w * 0.5 + 55} y={groundY - 17} width={14} height={18} rx={2.5} fill={NOOK.bulb} />
      <Rect x={w * 0.5 + 61.2} y={groundY - 17} width={1.6} height={18} fill="#3B2F2A" />
      <Rect x={w * 0.5 + 53} y={groundY - 19} width={18} height={3.4} rx={1.5} fill="#3B2F2A" />
      <Rect x={w * 0.5 + 53} y={groundY} width={18} height={3.4} rx={1.5} fill="#3B2F2A" />
    </Svg>
  );
}

/** The shape as far as it has been drawn: its lines, and its stars, lit or waiting. */
function ShapeArt({ c, done, size }: { c: Constellation; done: number; size: number }) {
  const found = isFound(c, done);
  const lit = litAfter(c, done);
  const lines = [...linesAfter(c, done), ...(found ? (c.extra ?? []) : [])];
  return (
    <Svg width={size} height={size} viewBox={`${-PAD} ${-PAD} ${BOX} ${BOX}`}>
      {lines.map(([a, b], i) => (
        <React.Fragment key={i}>
          <Line x1={c.stars[a][0]} y1={c.stars[a][1]} x2={c.stars[b][0]} y2={c.stars[b][1]} stroke={NOOK.gold} strokeWidth={3.2} strokeLinecap="round" opacity={0.16} />
          <Line x1={c.stars[a][0]} y1={c.stars[a][1]} x2={c.stars[b][0]} y2={c.stars[b][1]} stroke={NOOK.goldSoft} strokeWidth={0.9} strokeLinecap="round" />
        </React.Fragment>
      ))}
      {c.stars.map(([x, y], i) =>
        lit.has(i) ? (
          <React.Fragment key={i}>
            <Circle cx={x} cy={y} r={5.4} fill={NOOK.gold} opacity={0.16} />
            <Sparkle x={x} y={y} size={9.5} />
          </React.Fragment>
        ) : (
          <React.Fragment key={i}>
            <Circle cx={x} cy={y} r={3.6} fill={NOOK.cream} opacity={0.1} />
            <Sparkle x={x} y={y} size={6.5} color={NOOK.cream} opacity={0.85} />
          </React.Fragment>
        ),
      )}
    </Svg>
  );
}

/** A shape in the album: its lines when found, only faint stars when not. */
function MiniShape({ c, found, size }: { c: Constellation; found: boolean; size: number }) {
  return (
    <Svg width={size} height={size} viewBox={`${-PAD} ${-PAD} ${BOX} ${BOX}`}>
      {found
        ? [...linesAfter(c, 99), ...(c.extra ?? [])].map(([a, b], i) => (
            <Line key={i} x1={c.stars[a][0]} y1={c.stars[a][1]} x2={c.stars[b][0]} y2={c.stars[b][1]} stroke={NOOK.goldSoft} strokeWidth={3} strokeLinecap="round" />
          ))
        : null}
      {c.stars.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={found ? 5 : 4} fill={found ? NOOK.gold : NOOK.cream} opacity={found ? 1 : 0.3} />
      ))}
    </Svg>
  );
}

/** The ring that breathes round the star to touch next. */
function Pulse({ x, y, still }: { x: number; y: number; still: boolean }) {
  const p = useSharedValue(0);
  const moving = useMotionEnabled(!still);
  useEffect(() => {
    if (!moving) return;
    p.set(0);
    p.set(withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1, false));
    return () => cancelAnimation(p);
  }, [moving, p]);
  const style = useAnimatedStyle(() => ({ opacity: still ? 0.6 : 0.75 * (1 - p.get()), transform: [{ scale: still ? 1 : 0.55 + 0.9 * p.get() }] }));
  return <Animated.View pointerEvents="none" style={[styles.pulse, { left: x - 22, top: y - 22 }, style]} />;
}

/** One shooting star, when a shape is found. */
function Shooting({ w, run }: { w: number; run: number }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (!run) return;
    p.set(0);
    p.set(withDelay(500, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) })));
  }, [run, p]);
  const style = useAnimatedStyle(() => {
    const v = p.get();
    return { opacity: v <= 0 || v >= 1 ? 0 : Math.min(1, v * 5, (1 - v) * 3), transform: [{ translateX: w * 0.12 + v * w * 0.5 }, { translateY: 70 + v * 90 }, { rotate: '24deg' }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, style]}>
      <Svg width={64} height={6} viewBox="0 0 64 6">
        <Path d="M0 3 L60 1.6 L64 3 L60 4.4 Z" fill={NOOK.cream} opacity={0.85} />
        <Circle cx={61} cy={3} r={2.6} fill="#FFFFFF" />
      </Svg>
    </Animated.View>
  );
}

export default function NightSky() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();

  const [album, setAlbum] = useState<Album | null>(null);
  // Labs only: look ahead to other nights.
  const [ahead, setAhead] = useState(0);
  const [tonight] = useState(() => nightOf(new Date()));
  const night = tonight + ahead;
  // A shape from the album, looked at again.
  const [looking, setLooking] = useState<string | null>(null);
  const [done, setDone] = useState(0);
  const [mid, setMid] = useState<{ y: number; h: number } | null>(null);
  const [reader, setReader] = useState(false);
  const [hop, setHop] = useState(0);
  const [shoot, setShoot] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  // The shape found just now, so its stars can sparkle one after another.
  const [fresh, setFresh] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(KEY)
      .then(v => live && setAlbum(readAlbum(parseSaved(v))))
      .catch(() => live && setAlbum({}));
    AccessibilityInfo.isScreenReaderEnabled()
      .then(v => live && setReader(v))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const shape = useMemo(() => (looking ? (CONSTELLATIONS.find(c => c.id === looking) ?? shapeFor(night)) : shapeFor(night)), [looking, night]);
  const steps = useMemo(() => stepsOf(shape), [shape]);
  const already = !!album && album[shape.id] !== undefined;
  // A shape found before is shown whole. Tonight's, not yet found, is drawn as far as you have got.
  const shown = already || looking ? steps.length : done;
  const found = shown >= steps.length;

  // Room for the sky: the space between the title and the words, with the hill at its foot.
  const midH = mid?.h ?? H * 0.5;
  const size = Math.max(180, Math.min(W - 36, 400, midH - 100));
  const boxLeft = (W - size) / 2;
  const boxTop = Math.max(0, (midH - 100 - size) / 2);
  const groundY = (mid?.y ?? insets.top + 120) + midH - 30;
  const unit = size / BOX;
  const at = (i: number) => ({ x: (shape.stars[i][0] + PAD) * unit, y: (shape.stars[i][1] + PAD) * unit });

  // What the finger needs to know, kept where the gesture can read it without waiting for React.
  const nx = useSharedValue(0);
  const ny = useSharedValue(0);
  const lx = useSharedValue(0);
  const ly = useSharedValue(0);
  const pen = useSharedValue(0);
  const armed = useSharedValue(0);
  const fx = useSharedValue(0);
  const fy = useSharedValue(0);
  const touching = useSharedValue(0);
  const next = found ? null : steps[shown];
  const nextAt = next ? at(next.star) : null;
  const lastAt = shown > 0 && !found ? at(steps[shown - 1].star) : null;
  const toX = nextAt ? nextAt.x : -1;
  const toY = nextAt ? nextAt.y : -1;
  const fromX = lastAt ? lastAt.x : toX;
  const fromY = lastAt ? lastAt.y : toY;
  const draws = !!next?.draw && !!lastAt;
  useEffect(() => {
    if (toX < 0) {
      armed.set(0);
      return;
    }
    nx.set(toX);
    ny.set(toY);
    lx.set(fromX);
    ly.set(fromY);
    pen.set(draws ? 1 : 0);
    armed.set(1);
  }, [toX, toY, fromX, fromY, draws, shown, nx, ny, lx, ly, pen, armed]);

  const join = (star: number) => {
    if (found || looking) return;
    const after = touch(shape, done, star);
    if (after === done) return;
    setDone(after);
    if (isFound(shape, after)) {
      authHaptic('success');
      setHop(h => h + 1);
      setShoot(s => s + 1);
      setFresh(shape.id);
      const nextAlbum = addToAlbum(album ?? {}, shape.id, night);
      setAlbum(nextAlbum);
      AsyncStorage.setItem(KEY, JSON.stringify(nextAlbum)).catch(() => {});
    } else {
      softHaptic();
    }
  };
  const joinNext = () => {
    if (next) join(next.star);
  };

  const reach = Math.max(22, size * 0.075);
  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin(e => {
      fx.set(e.x);
      fy.set(e.y);
      touching.set(1);
      if (armed.get() === 1 && Math.hypot(e.x - nx.get(), e.y - ny.get()) < reach) {
        armed.set(0);
        scheduleOnRN(joinNext);
      }
    })
    .onUpdate(e => {
      fx.set(e.x);
      fy.set(e.y);
      if (armed.get() === 1 && Math.hypot(e.x - nx.get(), e.y - ny.get()) < reach) {
        armed.set(0);
        scheduleOnRN(joinNext);
      }
    })
    .onFinalize(() => {
      touching.set(0);
    });
  const band = useAnimatedProps(() => ({ x1: lx.get(), y1: ly.get(), x2: fx.get(), y2: fy.get(), opacity: touching.get() * pen.get() * 0.75 }));

  if (!fonts || !album) return <View style={{ flex: 1, backgroundColor: NOOK.skyTop }} />;

  const foundCount = Object.keys(album).length;
  const pet = Math.min(84, Math.max(60, midH * 0.2));
  const open = (id: string | null) => {
    setLooking(id);
    setNote(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: NOOK.hillNear }}>
      <StatusBar barStyle="light-content" />
      <Backdrop w={W} h={H} groundY={groundY} />
      {shoot > 0 && !reduced ? <Shooting w={W} run={shoot} /> : null}

      <View style={{ paddingHorizontal: 22, paddingTop: insets.top + 8 }}>
        <BackButton bg="rgba(242,233,216,0.1)" color={NOOK.cream} />
        <Text accessibilityRole="header" style={styles.title}>
          The night sky
        </Text>
        <Text style={styles.sub}>A shape is hidden in the stars each night.</Text>
      </View>

      <View style={{ flex: 1 }} onLayout={e => setMid({ y: e.nativeEvent.layout.y, h: e.nativeEvent.layout.height })}>
        <GestureDetector gesture={pan}>
          <View
            accessible={!reader}
            accessibilityRole="image"
            accessibilityLabel={found ? `${shape.name}, found` : `Tonight's stars. ${shown} of ${steps.length} joined.`}
            style={{ position: 'absolute', left: boxLeft, top: boxTop, width: size, height: size }}>
            <ShapeArt c={shape} done={shown} size={size} />
            <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
              <ALine animatedProps={band} stroke={NOOK.goldSoft} strokeWidth={1.6} strokeLinecap="round" strokeDasharray="2 6" />
            </Svg>
            {nextAt ? <Pulse key={`${shape.id}:${shown}`} x={nextAt.x} y={nextAt.y} still={!!reduced} /> : null}
            {shown > 0 && !found
              ? (() => {
                  const p = at(steps[shown - 1].star);
                  return <Twinkle key={`j${shown}`} once size={22} color={NOOK.goldSoft} style={{ position: 'absolute', left: p.x - 11, top: p.y - 11 }} />;
                })()
              : null}
            {fresh === shape.id && !looking
              ? shape.stars.map((_, i) => {
                  const p = at(i);
                  return <Twinkle key={`f${i}`} once size={24} delay={i * 110} color={i % 2 ? NOOK.goldSoft : NOOK.gold} style={{ position: 'absolute', left: p.x - 12, top: p.y - 12 }} />;
                })
              : null}
            {reader && next
              ? shape.stars.map((_, i) => {
                  const p = at(i);
                  return (
                    <Pressable
                      key={i}
                      accessibilityRole="button"
                      accessibilityLabel={i === next.star ? 'The next star' : `Star ${i + 1}`}
                      onPress={() => join(i)}
                      style={{ position: 'absolute', left: p.x - 22, top: p.y - 22, width: 44, height: 44 }}
                    />
                  );
                })
              : null}
          </View>
        </GestureDetector>
        <View pointerEvents="box-none" style={{ position: 'absolute', left: W * 0.5 - pet - 6, top: midH - 30 - petFeetOffset(pet) + 4 }}>
          <ScreenPet size={pet} hop={hop} watching={!found} interactive />
        </View>
      </View>

      <View style={{ paddingBottom: insets.bottom + 14 }}>
        <View style={styles.words}>
          {found ? (
            <Animated.View key={shape.id} entering={FadeIn.delay(fresh === shape.id && !looking ? 500 : 0).duration(700)} style={{ alignItems: 'center' }}>
              <Text style={styles.name}>{shape.name}</Text>
              <Text style={styles.verse}>{shape.verse}</Text>
              <Text style={styles.ref}>{shape.ref}</Text>
            </Animated.View>
          ) : (
            <>
              <Text style={styles.name}>{shown === 0 ? 'Start at the glowing star' : `${litAfter(shape, shown).size} of ${shape.stars.length} stars`}</Text>
              <Text style={styles.verse}>
                {shown === 0 ? 'Then draw your finger to the next one that glows, or tap it.' : next && !next.draw ? 'Lift your finger. The shape goes on from the glowing star.' : 'On to the next one that glows.'}
              </Text>
            </>
          )}
        </View>

        <View style={styles.albumHead}>
          <Text style={styles.albumTitle}>
            {foundCount === 0 ? 'Your album is empty' : `${foundCount} of ${CONSTELLATIONS.length} found`}
          </Text>
          {looking ? (
            <PressScale haptic="select" accessibilityRole="button" onPress={() => open(null)} hitSlop={10} style={styles.linkHit}>
              <Text style={styles.link}>Back to tonight</Text>
            </PressScale>
          ) : found ? (
            <Text style={styles.albumNote}>A new one tomorrow night</Text>
          ) : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.album}>
          {CONSTELLATIONS.map(c => {
            const have = album[c.id] !== undefined;
            const current = c.id === shape.id;
            return (
              <PressScale
                key={c.id}
                haptic={null}
                accessibilityRole="button"
                accessibilityState={{ selected: current }}
                accessibilityLabel={have ? c.name : 'A shape not found yet'}
                onPress={() => {
                  if (!have) {
                    softHaptic();
                    setNote('That one comes on its own night.');
                    return;
                  }
                  authHaptic('select');
                  open(c.id === shapeFor(night).id ? null : c.id);
                }}
                style={styles.card}>
                <View style={[styles.cardSky, current && { borderColor: NOOK.cream }]}>
                  <MiniShape c={c} found={have} size={52} />
                </View>
                <Text numberOfLines={1} style={[styles.cardName, !have && { opacity: 0.5 }]}>
                  {have ? c.name.replace(/^The /, '') : 'Not yet'}
                </Text>
              </PressScale>
            );
          })}
        </ScrollView>
        <View style={styles.foot}>
          <Text accessibilityLiveRegion="polite" style={styles.note}>
            {note ?? ''}
          </Text>
          <PressScale
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel="See the next night. For Labs only."
            onPress={() => {
              setAhead(a => a + 1);
              setLooking(null);
              setDone(0);
              setNote(null);
            }}
            hitSlop={10}
            style={styles.linkHit}>
            <Text style={styles.labs}>Labs only: skip to the next night</Text>
          </PressScale>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: NOOK.cream, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4 },
  pulse: { position: 'absolute', width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: NOOK.gold },
  words: { paddingHorizontal: 26, minHeight: 112, alignItems: 'center', justifyContent: 'center', paddingTop: 8 },
  name: { fontFamily: LF.semi, fontSize: 22, color: NOOK.cream, textAlign: 'center' },
  verse: { fontFamily: LF.medium, fontSize: 15.5, lineHeight: 23, color: NOOK.cream, textAlign: 'center', marginTop: 6 },
  ref: { fontFamily: LF.semi, fontSize: 13.5, color: CREAM_SOFT, textAlign: 'center', marginTop: 5 },
  albumHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, marginTop: 10, minHeight: 32 },
  albumTitle: { fontFamily: LF.semi, fontSize: 15, color: NOOK.cream },
  albumNote: { fontFamily: LF.medium, fontSize: 13.5, color: CREAM_SOFT },
  linkHit: { minHeight: 32, justifyContent: 'center' },
  link: { fontFamily: LF.semi, fontSize: 14, color: NOOK.gold },
  album: { paddingHorizontal: 18, gap: 8, paddingTop: 6 },
  card: { width: 66, alignItems: 'center' },
  cardSky: { width: 62, height: 62, borderRadius: 16, backgroundColor: NOOK.skyTop, borderWidth: 1.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  cardName: { fontFamily: LF.medium, fontSize: 12.5, color: NOOK.cream, marginTop: 4 },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, marginTop: 8, minHeight: 32, gap: 12 },
  note: { flex: 1, fontFamily: LF.medium, fontSize: 13.5, color: CREAM_SOFT },
  labs: { fontFamily: LF.medium, fontSize: 13, color: CREAM_SOFT, textDecorationLine: 'underline' },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
