// Experiment: Streak fire (flag streakFire). A redesign of the prayer streak as a fireplace. The fire is built from your
// streak: one log for each day, up to seven, and the flames grow taller with it. Under it, twelve weeks of embers,
// one for every day you prayed for someone. It tells you plainly how long tonight's fire will last.
// Reads the same history the streak widget does (fetchOfferedPrayerHistory + getPrayerStreak).

import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useMotionEnabled } from '@/components/pets/anim';
import { ScreenPet, petFeetOffset } from '@/components/pets/ScreenPet';
import { PressScale } from '@/components/saint/GroupKit';
import { hash01 } from '@/experiments/candles/service';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { useAuth } from '@/lib/auth';
import { showPrayerStreakActivityControls } from '@/lib/prayerStreakActivity';
import { router } from '@/lib/nav';
import { fetchOfferedPrayerHistory } from '@/lib/prayerHistory';
import { getPrayerStreak, prayerDay } from '@/lib/prayerStreak';

const ROOM = '#1D1513';
const STONE = '#3B302C';
const CREAM = '#F4E7D2';
const CREAM_SOFT = 'rgba(244,231,210,0.66)';
const WEEKS = 12;

function longest(days: Set<number>) {
  let best = 0;
  for (const d of days) {
    if (days.has(d - 1)) continue;
    let n = d + 1;
    while (days.has(n)) n++;
    best = Math.max(best, n - d);
  }
  return best;
}

function Flame({ x, h, w, i, color, core }: { x: number; h: number; w: number; i: number; color: string; core: string }) {
  const moving = useMotionEnabled(true);
  const p = useSharedValue(0.5);
  useEffect(() => {
    if (!moving) return;
    p.set(0.5);
    p.set(withRepeat(withTiming(1, { duration: 700 + hash01(i * 3.1) * 600, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(p);
  }, [moving, i, p]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: h / 2 },
      { scaleY: 0.85 + p.get() * 0.25 },
      { scaleX: 1.05 - p.get() * 0.1 },
      { translateY: -h / 2 },
      { rotate: `${(p.get() - 0.5) * 8}deg` },
    ],
  }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - w / 2, bottom: 0, width: w, height: h }, style]}>
      <Svg width={w} height={h} viewBox="0 0 20 40">
        <Path d="M10 1 C15 12 19 18 19 27 C19 35 15 39 10 39 C5 39 1 35 1 27 C1 18 5 12 10 1Z" fill={color} />
        <Path d="M10 16 C12.5 21 14 24 14 29 C14 33 12 36 10 36 C8 36 6 33 6 29 C6 24 7.5 21 10 16Z" fill={core} />
      </Svg>
    </Animated.View>
  );
}

function Fireplace({ w, streak }: { w: number; streak: number }) {
  const h = w * 0.82;
  const openW = w * 0.7;
  const openH = h * 0.62;
  const logs = Math.min(7, streak);
  const flameH = streak === 0 ? 0 : 30 + Math.min(7, streak) * 11;
  const flames = streak === 0 ? 0 : Math.min(5, 2 + Math.floor(streak / 2));
  return (
    <View style={{ width: w, height: h }}>
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="hearthGlow" cx="50%" cy="85%" r="60%">
            <Stop offset="0" stopColor="#F59B42" stopOpacity={streak ? 0.45 : 0} />
            <Stop offset="1" stopColor="#F59B42" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {/* stones */}
        <Rect x={0} y={h * 0.12} width={w} height={h * 0.88} rx={10} fill={STONE} />
        {Array.from({ length: 18 }, (_, i) => (
          <Rect key={i} x={(i % 6) * (w / 6) + (Math.floor(i / 6) % 2 ? w / 12 : 0) - 4} y={h * 0.14 + Math.floor(i / 6) * (h * 0.11)} width={w / 6 - 6} height={h * 0.09} rx={4} fill="#4A3D38" />
        ))}
        {/* mantel */}
        <Rect x={-8} y={h * 0.06} width={w + 16} height={h * 0.09} rx={4} fill="#6B4A33" />
        {/* the opening */}
        <Path d={`M${(w - openW) / 2} ${h} V${h - openH + openW / 2.4} A${openW / 2} ${openW / 2.4} 0 0 1 ${(w + openW) / 2} ${h - openH + openW / 2.4} V${h} Z`} fill="#120C0A" />
        <Rect x={(w - openW) / 2} y={h - openH} width={openW} height={openH} fill="url(#hearthGlow)" />
        {/* logs, one for each day of the streak, up to seven */}
        {Array.from({ length: logs }, (_, i) => {
          const row = i < 4 ? 0 : 1;
          const col = row === 0 ? i : i - 4;
          const n = row === 0 ? Math.min(4, logs) : logs - 4;
          const lw = openW * 0.22;
          const lx = w / 2 + (col - (n - 1) / 2) * lw * 0.95;
          const ly = h - 14 - row * 12;
          return (
            <React.Fragment key={i}>
              <Rect x={lx - lw / 2} y={ly - 6} width={lw} height={12} rx={6} fill={i % 2 ? '#6E4A2E' : '#5C3D25'} />
              <Circle cx={lx + lw / 2 - 5} cy={ly} r={4} fill="#A87A52" />
            </React.Fragment>
          );
        })}
        {streak === 0 ? <Path d={`M${w / 2 - 20} ${h - 6} q20 -10 40 0`} stroke="#5A4A44" strokeWidth={3} fill="none" /> : null}
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', left: (w - openW) / 2, width: openW, bottom: 22, height: flameH }}>
        {Array.from({ length: flames }, (_, i) => {
          const spread = openW * 0.5;
          const fx = openW / 2 + (flames === 1 ? 0 : (i / (flames - 1) - 0.5) * spread);
          const mid = 1 - Math.abs(i / Math.max(1, flames - 1) - 0.5) * 1.2;
          return <Flame key={i} i={i} x={fx} h={flameH * (0.6 + mid * 0.4)} w={flameH * 0.42} color={i % 2 ? '#F28A3A' : '#F6B14A'} core="#FFE7A8" />;
        })}
      </View>
    </View>
  );
}

export default function StreakFire() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [days, setDays] = useState<Set<number> | null>(null);
  const [now] = useState(() => new Date());

  useEffect(() => {
    if (!userId) return;
    let live = true;
    fetchOfferedPrayerHistory(userId).then(({ data }) => {
      if (live) setDays(new Set((data ?? []).map(r => prayerDay(new Date(r.created_at as string)))));
    });
    return () => {
      live = false;
    };
  }, [userId]);

  const streak = days ? getPrayerStreak(days, now) : null;
  const count = streak?.count ?? 0;
  const today = prayerDay(now);
  const prayedToday = days?.has(today) ?? false;
  const best = useMemo(() => (days ? longest(days) : 0), [days]);

  const cell = Math.min(20, (W - 44 - (WEEKS - 1) * 4) / WEEKS);
  // Columns are weeks (oldest on the left), rows are weekdays.
  // The last column is this week, Sunday to Saturday.
  const startDay = today + (6 - now.getDay()) - WEEKS * 7 + 1;

  if (!fonts) return <View style={{ flex: 1, backgroundColor: ROOM }} />;

  const fireW = Math.min(W - 60, 320);

  return (
    <View style={{ flex: 1, backgroundColor: ROOM, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <StatusBar barStyle="light-content" />
      <View style={{ paddingHorizontal: 22 }}>
        <BackButton bg="rgba(244,231,210,0.08)" color={CREAM} />
        <Text accessibilityRole="header" style={styles.title}>
          {count ? `${count}-day fire` : 'The hearth is cold'}
        </Text>
        <Text style={styles.sub}>
          {!days
            ? ' '
            : count === 0
              ? 'Pray for someone today and a fire catches.'
              : prayedToday
                ? `Lit today. It will keep burning through tomorrow night.`
                : 'Still warm from yesterday. Pray for someone today to add a log before midnight.'}
        </Text>
      </View>

      <View style={{ alignItems: 'center', marginTop: 20 }}>
        {days ? <Fireplace w={fireW} streak={count} /> : <ActivityIndicator color={CREAM} style={{ height: fireW * 0.82 }} />}
        <View pointerEvents="box-none" style={{ position: 'absolute', right: (W - fireW) / 2 - 22, top: fireW * 0.82 - petFeetOffset(64) + 8 }}>
          <ScreenPet size={64} warm={count > 0} sleepy={count > 2} interactive />
        </View>
      </View>

      <View style={styles.stats}>
        <View style={styles.stat}><Text style={styles.statNum}>{count}</Text><Text style={styles.statLabel}>now</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{best}</Text><Text style={styles.statLabel}>longest</Text></View>
        <View style={styles.stat}><Text style={styles.statNum}>{days?.size ?? 0}</Text><Text style={styles.statLabel}>days prayed</Text></View>
      </View>

      <View style={{ paddingHorizontal: 22, marginTop: 18 }}>
        <Text style={styles.section}>The last twelve weeks</Text>
        <View style={{ flexDirection: 'row', gap: 4, marginTop: 10 }}>
          {Array.from({ length: WEEKS }, (_, wk) => (
            <View key={wk} style={{ gap: 4 }}>
              {Array.from({ length: 7 }, (_, d) => {
                const day = startDay + wk * 7 + d;
                const lit = days?.has(day);
                const future = day > today;
                return (
                  <View
                    key={d}
                    style={{
                      width: cell,
                      height: cell,
                      borderRadius: cell / 2,
                      backgroundColor: future ? 'transparent' : lit ? '#F28A3A' : 'rgba(244,231,210,0.07)',
                      borderWidth: day === today ? 1.5 : 0,
                      borderColor: CREAM,
                      opacity: lit ? 0.55 + hash01(day) * 0.45 : 1,
                    }}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View style={{ flex: 1 }} />
      {Platform.OS === 'ios' && userId ? (
        <PressScale accessibilityRole="button" onPress={() => showPrayerStreakActivityControls(userId)} style={{ alignSelf: 'center', padding: 12, marginBottom: 4 }}>
          <Text style={[styles.statLabel, { fontSize: 14.5 }]}>Keep the fire on your lock screen</Text>
        </PressScale>
      ) : null}
      {!prayedToday ? (
        <PressScale accessibilityRole="button" onPress={() => router.push('/explore')} style={styles.btn}>
          <Text style={styles.btnText}>Pray for someone</Text>
        </PressScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: CREAM, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4 },
  stats: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 22, paddingHorizontal: 22 },
  stat: { alignItems: 'center' },
  statNum: { fontFamily: LF.bold, fontSize: 28, color: CREAM },
  statLabel: { fontFamily: LF.medium, fontSize: 13, color: CREAM_SOFT },
  section: { fontFamily: LF.semi, fontSize: 15, color: CREAM },
  btn: { marginHorizontal: 22, borderRadius: 999, paddingVertical: 16, alignItems: 'center', backgroundColor: '#F2A24A' },
  btnText: { fontFamily: LF.semi, fontSize: 16, color: ROOM },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
