// Experiment: The hill bell (flag hillBell). A small bell under a wooden roof on a hilltop, for praying three times a
// day: morning, midday and evening. Pull the rope (or tap the bell) and it swings and tolls (a real bell sound, see
// src/experiments/bells/sound.ts, with a heavy tap in the hand); three tolls, then the
// hour's verse and a short prayer. The sky changes with the hour. Hours you keep are marked for today and the week.
// Kept on this phone only (AsyncStorage). The art follows the app's references (see src/experiments/art.tsx).

import AsyncStorage from '@react-native-async-storage/async-storage';
import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { ScreenPet, petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { GrassTuft, GroundShadow, Moon, NOOK, Stars, Twinkle } from '@/experiments/art';
import { countKept, dayKey, Hour, hourAt, HOUR_INFO, HOURS, keep, Kept, lastWeek, readKept, verseFor } from '@/experiments/bells/hours';
import { parseSaved } from '@/experiments/saved';
import { readyBell, releaseBell, ringBell } from '@/experiments/bells/sound';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { hapticsAllowed, useSoundSettings } from '@/lib/sounds';

const KEY = 'saint.labs.bells.kept';
const MAX_PULL = 70;

type Look = { sky: [string, string, string]; far: string; near: string; stars: number; light: 'sun' | 'moon'; lightAt: [number, number] };
// Every sky stays in the references' night family, so cream text and warm lights always sit well on it.
const LOOKS: Record<Hour | 'night', Look> = {
  morning: { sky: ['#232848', '#4A3F6B', '#9A6A72'], far: '#3A4660', near: '#3F6245', stars: 6, light: 'sun', lightAt: [0.12, 0.93] },
  midday: { sky: ['#3B3A5C', '#44507C', '#4A5A86'], far: '#48607A', near: '#44693F', stars: 0, light: 'sun', lightAt: [0.76, 0.2] },
  evening: { sky: [NOOK.skyTop, NOOK.skyMid, NOOK.skyLow], far: NOOK.hillFar, near: NOOK.hillNear, stars: 26, light: 'moon', lightAt: [0.82, 0.18] },
  night: { sky: [NOOK.night, '#10172A', NOOK.sky], far: '#1A1F38', near: '#151A30', stars: 40, light: 'moon', lightAt: [0.8, 0.16] },
};

/** Sky, far hills and the hill the bell stands on. `groundY` is where the top of the hill sits on the screen. */
function HillScene({ w, h, groundY, look }: { w: number; h: number; groundY: number; look: Look }) {
  const [lx, ly] = [look.lightAt[0] * w, look.lightAt[1] * groundY];
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="bellSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={look.sky[0]} />
          <Stop offset="0.6" stopColor={look.sky[1]} />
          <Stop offset="1" stopColor={look.sky[2]} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={groundY + 30} fill="url(#bellSky)" />
      {look.stars ? <Stars w={w} h={groundY * 0.7} count={look.stars} seed={3} /> : null}
      {look.light === 'moon' ? (
        <Moon cx={lx} cy={ly} r={13} sky={look.sky[0]} />
      ) : (
        <>
          <Circle cx={lx} cy={ly} r={34} fill={NOOK.gold} opacity={0.14} />
          <Circle cx={lx} cy={ly} r={17} fill={NOOK.moon} />
        </>
      )}
      <Path
        d={`M0 ${groundY - 20} C${w * 0.2} ${groundY - 50} ${w * 0.36} ${groundY - 58} ${w * 0.52} ${groundY - 40} C${w * 0.7} ${groundY - 22} ${w * 0.86} ${groundY - 52} ${w} ${groundY - 44} L${w} ${h} L0 ${h} Z`}
        fill={look.far}
      />
      <Path
        d={`M0 ${groundY + 20} C${w * 0.22} ${groundY + 2} ${w * 0.38} ${groundY - 4} ${w * 0.5} ${groundY - 4} C${w * 0.64} ${groundY - 4} ${w * 0.82} ${groundY + 6} ${w} ${groundY + 24} L${w} ${h} L0 ${h} Z`}
        fill={look.near}
      />
    </Svg>
  );
}

/** The wooden frame and its little roof, in a 300 x 300 box. The hilltop is at y = 250. */
function Frame({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 300 300" style={StyleSheet.absoluteFill} pointerEvents="none">
      <GroundShadow cx={150} cy={254} rx={112} />
      {/* posts: lighter face to the left, darker to the right, like the island's boxes */}
      <Rect x={62} y={74} width={8} height={180} fill={NOOK.woodLight} />
      <Rect x={70} y={74} width={6} height={180} fill={NOOK.wood} />
      <Rect x={224} y={74} width={8} height={180} fill={NOOK.woodLight} />
      <Rect x={232} y={74} width={6} height={180} fill={NOOK.wood} />
      <Path d="M76 116 L104 84 M224 116 L196 84" stroke={NOOK.wood} strokeWidth={7} strokeLinecap="round" />
      <Rect x={52} y={70} width={196} height={14} rx={3} fill={NOOK.woodLight} />
      <Rect x={52} y={79} width={196} height={5} rx={2.5} fill={NOOK.wood} />
      {/* roof */}
      <Polygon points="34,74 150,22 150,74" fill={NOOK.roof} />
      <Polygon points="150,22 266,74 150,74" fill={NOOK.roofShade} />
      <Rect x={148.4} y={2} width={3.2} height={22} fill={NOOK.plaster} />
      <Rect x={142} y={8} width={16} height={3.2} fill={NOOK.plaster} />
      {/* a string of lights under the eaves */}
      <Path d="M40 78 Q95 100 150 80 Q205 100 260 78" stroke={NOOK.woodDark} strokeWidth={1} fill="none" />
      {[52, 74, 97, 122, 150, 178, 203, 226, 248].map((x, i) => {
        const y = [82, 88, 91, 88, 81, 88, 91, 88, 82][i];
        return (
          <React.Fragment key={x}>
            <Circle cx={x} cy={y + 2} r={6} fill={NOOK.glow} opacity={0.18} />
            <Circle cx={x} cy={y + 2} r={2.4} fill={NOOK.bulb} />
          </React.Fragment>
        );
      })}
      <GrassTuft x={44} y={258} />
      <GrassTuft x={252} y={260} flower />
      <GrassTuft x={196} y={262} />
    </Svg>
  );
}

/** The bell, in a 110 x 124 box, hanging from the middle of its top edge. */
function BellArt({ w }: { w: number }) {
  return (
    <Svg width={w} height={(w * 124) / 110} viewBox="0 0 110 124">
      <Rect x={41} y={0} width={28} height={11} rx={3} fill={NOOK.woodDark} />
      <Path d="M55 9 C38 9 30 25 28 49 C26 69 20 81 10 91 H100 C90 81 84 69 82 49 C80 25 72 9 55 9 Z" fill={NOOK.gold} />
      {/* the shaded side */}
      <Path d="M55 9 C72 9 80 25 82 49 C84 69 90 81 100 91 H66 C70 70 70 34 55 9 Z" fill={NOOK.goldDeep} />
      <Rect x={5} y={88} width={100} height={10} rx={5} fill={NOOK.goldDeep} />
      <Rect x={5} y={88} width={52} height={10} rx={5} fill={NOOK.gold} />
      <Ellipse cx={40} cy={46} rx={5} ry={17} fill={NOOK.goldSoft} opacity={0.85} transform="rotate(12 40 46)" />
    </Svg>
  );
}

function ClapperArt({ w }: { w: number }) {
  return (
    <Svg width={w} height={(w * 34) / 20} viewBox="0 0 20 34">
      <Rect x={8.5} y={0} width={3} height={22} fill={NOOK.woodDark} />
      <Circle cx={10} cy={25} r={7.5} fill={NOOK.woodDark} />
    </Svg>
  );
}

function strike() {
  if (!hapticsAllowed()) return;
  impactAsync(ImpactFeedbackStyle.Heavy).catch(() => {});
  setTimeout(() => impactAsync(ImpactFeedbackStyle.Medium).catch(() => {}), 680);
  setTimeout(() => impactAsync(ImpactFeedbackStyle.Light).catch(() => {}), 1100);
}

export default function HillBell() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { effects: sound } = useSoundSettings();

  const [now, setNow] = useState(() => new Date());
  const [kept, setKept] = useState<Kept>({});
  // Tolls rung this visit, and the hour they were rung for (they start over when the hour changes).
  const [rung, setRung] = useState<{ hour: Hour | null; n: number }>({ hour: null, n: 0 });
  const [bursts, setBursts] = useState(0);
  const [sceneY, setSceneY] = useState<number | null>(null);

  const pull = useSharedValue(0);
  const swing = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(v => {
        if (v) setKept(readKept(parseSaved(v)));
      })
      .catch(() => {});
    const tick = setInterval(() => setNow(new Date()), 30000);
    readyBell();
    return () => {
      clearInterval(tick);
      releaseBell();
    };
  }, []);

  const hour = hourAt(now);
  const look = LOOKS[hour ?? 'night'];
  const today = dayKey(now);
  const tolls = rung.hour === hour ? rung.n : 0;
  const keptNow = hour != null && kept[today]?.[hour] != null;
  const done = keptNow || tolls >= 3;

  const toll = () => {
    if (!hour) {
      softHaptic();
      swing.set(withSequence(withTiming(-4, { duration: 200 }), withTiming(0, { duration: 300 })));
      return;
    }
    strike();
    if (sound) ringBell(0.75);
    setBursts(b => b + 1);
    if (!reduced) {
      const ease = Easing.inOut(Easing.sin);
      swing.set(
        withSequence(
          withTiming(-20, { duration: 240, easing: Easing.out(Easing.quad) }),
          withTiming(15, { duration: 420, easing: ease }),
          withTiming(-10, { duration: 400, easing: ease }),
          withTiming(6, { duration: 360, easing: ease }),
          withTiming(-3, { duration: 320, easing: ease }),
          withTiming(0, { duration: 300, easing: ease }),
        ),
      );
    }
    glow.set(withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 1500 })));
    const n = Math.min(3, tolls + 1);
    setRung({ hour, n });
    if (n === 3 && !keptNow) {
      // Saved at once, so the hour is kept even if the screen is left while the bell is still swinging.
      const next = keep(kept, hour, new Date());
      setKept(next);
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      setTimeout(() => authHaptic('success'), 1300);
    }
  };

  const pan = Gesture.Pan()
    .onUpdate(e => {
      // The rope gives, then resists.
      const y = Math.max(0, e.translationY);
      pull.set(MAX_PULL * (1 - Math.exp(-y / 60)));
    })
    .onEnd(() => {
      if (pull.get() > MAX_PULL * 0.42) scheduleOnRN(toll);
      pull.set(withSpring(0, { damping: 9, stiffness: 170 }));
    });

  const bellStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.get() + (pull.get() / MAX_PULL) * 14}deg` }] }));
  // The clapper hangs back as the bell swings, so it meets the rim.
  const clapperStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-(swing.get() + (pull.get() / MAX_PULL) * 14) * 0.7}deg` }] }));
  const ropeStyle = useAnimatedStyle(() => ({ height: 100 + pull.get() }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.1 + glow.get() * 0.3, transform: [{ scale: 0.9 + glow.get() * 0.2 }] }));

  if (!fonts) return <View style={{ flex: 1, backgroundColor: NOOK.night }} />;

  const size = Math.min(W, 430, H * 0.42);
  const k = size / 300;
  const info = hour ? HOUR_INFO[hour] : null;
  const verse = hour ? verseFor(hour, now) : null;
  const pet = Math.min(70, 76 * k);
  const groundY = (sceneY ?? insets.top + 136) + 250 * k;
  const week = lastWeek(now);
  const total = countKept(kept);

  return (
    <View style={{ flex: 1, backgroundColor: look.near }}>
      <StatusBar barStyle="light-content" />
      <HillScene w={W} h={H} groundY={groundY} look={look} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 22 }}>
          <BackButton bg="rgba(242,233,216,0.1)" color={NOOK.cream} />
          <Text accessibilityRole="header" style={styles.title}>The hill bell</Text>
          <Text style={styles.sub}>Morning, midday and evening. Ring it, then pray.</Text>
        </View>

        <View
          onLayout={e => setSceneY(e.nativeEvent.layout.y)}
          style={{ width: size, height: size, alignSelf: 'center', marginTop: 6 }}>
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', left: 55 * k, top: 46 * k, width: 190 * k, height: 190 * k, borderRadius: 95 * k, backgroundColor: NOOK.gold }, glowStyle]}
          />
          <Frame size={size} />

          {/* the rope: drag it down to ring */}
          <View style={{ position: 'absolute', left: 213 * k - 22, top: 84 * k, width: 44, alignItems: 'center' }}>
            <Animated.View style={[{ width: 3, backgroundColor: NOOK.plaster, borderRadius: 1.5 }, ropeStyle]} />
            <GestureDetector gesture={pan}>
              <View
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel="Bell rope"
                accessibilityHint="Pull down to ring the bell"
                accessibilityActions={[{ name: 'activate' }, { name: 'increment' }]}
                onAccessibilityAction={toll}
                style={styles.handleHit}>
                <View style={styles.handle} />
              </View>
            </GestureDetector>
          </View>

          <Animated.View style={[{ position: 'absolute', left: 95 * k, top: 84 * k, width: 110 * k, height: 124 * k, transformOrigin: 'top' }, bellStyle]}>
            <Animated.View style={[{ position: 'absolute', left: 45 * k, top: 80 * k, transformOrigin: 'top' }, clapperStyle]}>
              <ClapperArt w={20 * k} />
            </Animated.View>
            <BellArt w={110 * k} />
          </Animated.View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hour ? `Ring the bell for the ${info?.name.toLowerCase()} hour` : 'The bell is quiet until morning'}
            onPress={toll}
            style={{ position: 'absolute', left: 95 * k, top: 90 * k, width: 110 * k, height: 108 * k }}
          />

          {/* sparkles leap off the bell at each toll */}
          {bursts > 0 && hour
            ? [
                [96, 96, 16, 0],
                [208, 110, 13, 90],
                [150, 62, 12, 160],
                [112, 170, 11, 220],
                [196, 176, 14, 60],
              ].map(([x, y, s, d], i) => (
                <Twinkle
                  key={`${bursts}-${i}`}
                  once
                  size={s * k}
                  delay={d}
                  color={i % 2 ? NOOK.goldSoft : NOOK.gold}
                  style={{ position: 'absolute', left: x * k - (s * k) / 2, top: y * k - (s * k) / 2 }}
                />
              ))
            : null}

          <View pointerEvents="box-none" style={{ position: 'absolute', left: 4 * k, top: 262 * k - petFeetOffset(pet) }}>
            <ScreenPet size={pet} hop={bursts} sleepy={!hour} watching={!!hour && !done} interactive />
          </View>
        </View>

        <View style={{ paddingHorizontal: 26, marginTop: 14, alignItems: 'center' }}>
          {!hour ? (
            <>
              <Text style={styles.hour}>The bell is quiet until morning</Text>
              <Text style={styles.verse}>He that keepeth thee will not slumber.</Text>
              <Text style={styles.ref}>Psalm 121:3</Text>
            </>
          ) : done && info && verse ? (
            <Animated.View key={hour} entering={FadeIn.delay(tolls >= 3 ? 900 : 0).duration(700)} style={{ alignItems: 'center' }}>
              <Text style={styles.hour}>{info.name} prayer</Text>
              <Text style={styles.verse}>{verse.text}</Text>
              <Text style={styles.ref}>{verse.ref}</Text>
              <Text style={styles.prayer}>{info.prayer}</Text>
            </Animated.View>
          ) : (
            <>
              <Text style={styles.hour}>{info?.name} hour</Text>
              <Text style={styles.verse}>Ring the bell three times. Pull the rope, or tap the bell.</Text>
              <View accessible accessibilityLabel={`${tolls} of 3 tolls`} style={styles.pips}>
                {[0, 1, 2].map(i => (
                  <View key={i} style={[styles.pip, i < tolls && { backgroundColor: NOOK.gold, borderColor: NOOK.gold }]} />
                ))}
              </View>
            </>
          )}
        </View>

        {/* today, and the last seven days */}
        <View style={styles.today}>
          {HOURS.map(h => {
            const isKept = kept[today]?.[h] != null;
            return (
              <View
                key={h}
                accessible
                accessibilityLabel={`${HOUR_INFO[h].name}: ${isKept ? 'kept today' : 'not kept yet'}`}
                style={{ alignItems: 'center', flex: 1, opacity: h === hour || isKept ? 1 : 0.6 }}>
                <View style={[styles.mark, isKept && { backgroundColor: NOOK.gold, borderColor: NOOK.gold }]} />
                <Text style={[styles.markLabel, h === hour && { fontFamily: LF.bold }]}>{HOUR_INFO[h].name}</Text>
              </View>
            );
          })}
        </View>
        <View style={styles.week}>
          {week.map((d, i) => {
            const day = kept[dayKey(d)] ?? {};
            return (
              <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                {HOURS.map(h => (
                  <View key={h} style={[styles.dot, day[h] != null && { backgroundColor: NOOK.gold }]} />
                ))}
                <Text style={[styles.weekLabel, i === 6 && { color: NOOK.cream }]}>{d.toLocaleDateString(undefined, { weekday: 'narrow' })}</Text>
              </View>
            );
          })}
        </View>
        <Text style={styles.total}>
          {total === 0 ? 'Each hour you keep is marked here.' : total === 1 ? 'One hour kept in the last five weeks.' : `${total} hours kept in the last five weeks.`}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: NOOK.cream, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: 'rgba(242,233,216,0.72)', marginTop: 4 },
  handleHit: { width: 64, height: 56, alignItems: 'center', paddingTop: 0 },
  handle: { width: 26, height: 12, borderRadius: 6, backgroundColor: NOOK.woodLight, borderBottomWidth: 3, borderBottomColor: NOOK.wood },
  hour: { fontFamily: LF.semi, fontSize: 22, color: NOOK.cream, textAlign: 'center' },
  verse: { fontFamily: LF.medium, fontSize: 16.5, lineHeight: 25, color: NOOK.cream, textAlign: 'center', marginTop: 8 },
  ref: { fontFamily: LF.semi, fontSize: 13.5, color: 'rgba(242,233,216,0.72)', textAlign: 'center', marginTop: 6 },
  prayer: { fontFamily: LF.medium, fontSize: 15.5, lineHeight: 24, color: 'rgba(242,233,216,0.86)', textAlign: 'center', marginTop: 14 },
  pips: { flexDirection: 'row', gap: 12, marginTop: 14 },
  pip: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: 'rgba(242,233,216,0.5)' },
  today: { flexDirection: 'row', marginTop: 26, paddingHorizontal: 26 },
  mark: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: 'rgba(242,233,216,0.55)' },
  markLabel: { fontFamily: LF.medium, fontSize: 13.5, color: NOOK.cream, marginTop: 6 },
  week: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20, paddingHorizontal: 44 },
  dot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: 'rgba(242,233,216,0.18)' },
  weekLabel: { fontFamily: LF.medium, fontSize: 12.5, color: 'rgba(242,233,216,0.6)', marginTop: 2 },
  total: { fontFamily: LF.medium, fontSize: 13.5, color: 'rgba(242,233,216,0.66)', textAlign: 'center', marginTop: 14 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
