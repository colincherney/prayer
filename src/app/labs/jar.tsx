// Experiment: Gratitude jar (flag gratitudeJar). Write down something you're thankful for and it's folded into a
// paper star that drops into a glass jar, landing on the ones before it. One jar a month. Tap the jar to give it a
// shake and a star tumbles out with something you were thankful for once. Kept only on this phone.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { useTheme } from '@/components/saint/theme';
import { hash01 } from '@/experiments/candles/service';
import { parseSaved, savedList } from '@/experiments/saved';
import { LabPage, LF } from '@/experiments/ui';

type Star = { id: string; text: string; at: number };
const KEY = 'saint.labs.jar';
const PER_DAY = 3;
const STAR_COLORS = ['#F2C46B', '#E9967A', '#B9D3A7', '#A9C4E6', '#E7B6C8', '#F5E3B3'];
const monthKey = (t: number) => {
  const d = new Date(t);
  return d.getFullYear() * 12 + d.getMonth();
};
const monthName = (k: number) =>
  new Date(Math.floor(k / 12), k % 12, 1).toLocaleDateString('en', { month: 'long', year: 'numeric' });
const dayOf = (t: number) => new Date(t).toDateString();

function PaperStar({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2.5 L14.6 8.6 L21.2 9.2 L16.2 13.6 L17.7 20.1 L12 16.7 L6.3 20.1 L7.8 13.6 L2.8 9.2 L9.4 8.6 Z"
        fill={color}
        stroke="#000"
        strokeOpacity={0.12}
        strokeLinejoin="round"
      />
      <Path d="M12 2.5 L12 16.7 M2.8 9.2 L16.2 13.6 M21.2 9.2 L7.8 13.6" stroke="#fff" strokeOpacity={0.35} strokeWidth={0.8} />
    </Svg>
  );
}

/** Where the k-th star rests in the jar: rows from the bottom, a little jumbled. */
function restingSpot(k: number, innerW: number, innerH: number, size: number) {
  const perRow = Math.max(3, Math.floor(innerW / (size * 0.78)));
  const row = Math.floor(k / perRow);
  const col = k % perRow;
  const offsetRow = row % 2 ? size * 0.38 : 0;
  const x = Math.min(innerW - size, col * (innerW - size) / (perRow - 1) * 0.94 + offsetRow * (col < perRow - 1 ? 1 : 0) + (hash01(k * 1.7) - 0.5) * 6);
  const y = innerH - size - row * size * 0.62 - hash01(k * 3.3) * 5;
  return { x: Math.max(0, x), y: Math.max(-size * 0.2, y), rot: (hash01(k * 7.1) - 0.5) * 80 };
}

function FallingStar({
  k, star, innerW, innerH, size, fresh,
}: { k: number; star: Star; innerW: number; innerH: number; size: number; fresh: boolean }) {
  const reduced = useReducedMotion();
  const spot = restingSpot(k, innerW, innerH, size);
  const y = useSharedValue(fresh && !reduced ? -innerH * 0.9 : spot.y);
  const r = useSharedValue(fresh && !reduced ? spot.rot + 220 : spot.rot);
  useEffect(() => {
    if (!fresh || reduced) return;
    y.set(withSpring(spot.y, { damping: 11, stiffness: 120, mass: 0.9 }));
    r.set(withTiming(spot.rot, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [fresh, reduced, spot.y, spot.rot, y, r]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }, { rotate: `${r.get()}deg` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: spot.x, top: 0 }, style]}>
      <PaperStar size={size} color={STAR_COLORS[Math.floor(hash01(star.at % 99991) * STAR_COLORS.length)]} />
    </Animated.View>
  );
}

function Jar({ w, stars, freshId, onShake, glass }: { w: number; stars: Star[]; freshId: string | null; onShake: () => void; glass: string }) {
  const h = w * 1.28;
  const wall = 10;
  const neck = h * 0.16;
  const innerW = w - wall * 2 - 8;
  const innerH = h - neck - wall * 1.6;
  const size = Math.max(18, Math.min(30, innerW / 7));
  const wobble = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wobble.get()}deg` }] }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={stars.length ? `A jar with ${stars.length} stars. Tap to shake one out.` : 'An empty jar'}
      onPress={() => {
        if (!stars.length) return;
        authHaptic('press');
        wobble.set(withSequence(
          withTiming(-6, { duration: 70 }), withTiming(6, { duration: 90 }), withTiming(-4, { duration: 90 }),
          withTiming(3, { duration: 90 }), withTiming(0, { duration: 120 }),
        ));
        setTimeout(onShake, 300);
      }}>
      <Animated.View style={[{ width: w, height: h }, shakeStyle]}>
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={glass} stopOpacity={0.32} />
              <Stop offset="0.25" stopColor="#ffffff" stopOpacity={0.22} />
              <Stop offset="0.6" stopColor={glass} stopOpacity={0.1} />
              <Stop offset="1" stopColor={glass} stopOpacity={0.3} />
            </LinearGradient>
          </Defs>
          {/* lid and twine */}
          <Rect x={w * 0.14} y={0} width={w * 0.72} height={neck * 0.55} rx={6} fill="#B98A5E" />
          <Rect x={w * 0.14} y={neck * 0.38} width={w * 0.72} height={4} fill="#8C6440" />
          <Path d={`M${w * 0.18} ${neck * 0.7} Q${w / 2} ${neck * 0.95} ${w * 0.82} ${neck * 0.7}`} stroke="#C9A77C" strokeWidth={2} fill="none" />
          {/* the glass */}
          <Path
            d={`M${w * 0.18} ${neck * 0.6} L${w * 0.18} ${neck} Q${4} ${neck + 8} ${4} ${neck + 40} L${4} ${h - 22} Q${4} ${h - 2} ${24} ${h - 2} L${w - 24} ${h - 2} Q${w - 4} ${h - 2} ${w - 4} ${h - 22} L${w - 4} ${neck + 40} Q${w - 4} ${neck + 8} ${w * 0.82} ${neck} L${w * 0.82} ${neck * 0.6} Z`}
            fill="url(#glass)"
            stroke={glass}
            strokeOpacity={0.5}
            strokeWidth={2}
          />
          <Ellipse cx={w * 0.24} cy={h * 0.45} rx={5} ry={h * 0.2} fill="#fff" opacity={0.18} />
        </Svg>
        <View style={{ position: 'absolute', left: wall + 4, top: neck + wall * 0.6, width: innerW, height: innerH, overflow: 'hidden' }}>
          {stars.map((s, k) => (
            <FallingStar key={s.id} k={k} star={s} innerW={innerW} innerH={innerH} size={size} fresh={s.id === freshId} />
          ))}
        </View>
      </Animated.View>
    </Pressable>
  );
}

export default function GratitudeJar() {
  const { theme } = useTheme();
  const { width: W } = useWindowDimensions();
  const [stars, setStars] = useState<Star[]>([]);
  const [text, setText] = useState('');
  const [month, setMonth] = useState(() => monthKey(Date.now()));
  const [freshId, setFreshId] = useState<string | null>(null);
  const [shaken, setShaken] = useState<Star | null>(null);
  // The day the page was opened; good enough for "today" while it's open.
  const [now] = useState(() => Date.now());

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(v => setStars(savedList<Star>(parseSaved(v), s => typeof s.id === 'string' && typeof s.text === 'string' && typeof s.at === 'number' && Number.isFinite(s.at))))
      .catch(() => {});
  }, []);

  const thisMonth = monthKey(now);
  const inJar = useMemo(() => stars.filter(s => monthKey(s.at) === month), [stars, month]);
  const today = stars.filter(s => dayOf(s.at) === dayOf(now)).length;
  const months = useMemo(() => Array.from(new Set([...stars.map(s => monthKey(s.at)), thisMonth])).sort((a, b) => a - b), [stars, thisMonth]);
  const mIx = months.indexOf(month);

  const add = useCallback(() => {
    const t = text.trim();
    if (!t || today >= PER_DAY) return;
    const star: Star = { id: `${Date.now()}`, text: t, at: Date.now() };
    const next = [...stars, star];
    setStars(next);
    setFreshId(star.id);
    setMonth(thisMonth);
    setText('');
    setShaken(null);
    prayerHaptic(false);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, [text, today, stars, thisMonth]);

  const shake = useCallback(() => {
    const pool = inJar.filter(s => s.id !== shaken?.id);
    const pick = (pool.length ? pool : inJar)[Math.floor(Math.random() * (pool.length || inJar.length))];
    if (pick) {
      authHaptic('select');
      setShaken(pick);
    }
  }, [inJar, shaken]);

  const jarW = Math.min(W * 0.62, 260);
  const isNow = month === thisMonth;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.bg }}>
      <LabPage title="Gratitude jar" subtitle="One small thing you're thankful for. Up to three a day.">
        <View style={{ alignItems: 'center', marginTop: 18 }}>
          <View style={styles.monthRow}>
            <PressScale haptic="select" accessibilityRole="button" accessibilityLabel="Previous month" disabled={mIx <= 0} onPress={() => { setMonth(months[mIx - 1]); setShaken(null); }} style={{ opacity: mIx <= 0 ? 0.25 : 1, padding: 8 }}>
              <Text style={[styles.arrow, { color: theme.ink }]}>{'‹'}</Text>
            </PressScale>
            <Text style={[styles.month, { color: theme.ink }]}>{monthName(month)}</Text>
            <PressScale haptic="select" accessibilityRole="button" accessibilityLabel="Next month" disabled={mIx >= months.length - 1} onPress={() => { setMonth(months[mIx + 1]); setShaken(null); }} style={{ opacity: mIx >= months.length - 1 ? 0.25 : 1, padding: 8 }}>
              <Text style={[styles.arrow, { color: theme.ink }]}>{'›'}</Text>
            </PressScale>
          </View>
          <Text style={[styles.count, { color: theme.muted }]}>
            {inJar.length === 0 ? (isNow ? 'Empty, for now.' : 'Nothing that month.') : `${inJar.length} ${inJar.length === 1 ? 'star' : 'stars'}${inJar.length ? '. Tap the jar to shake one out.' : ''}`}
          </Text>
          <View style={{ marginTop: 14 }}>
            <Jar key={month} w={jarW} stars={inJar} freshId={freshId} onShake={shake} glass={theme.isDark ? '#CFE3EA' : '#7E9AA6'} />
            {/* the shelf it stands on */}
            <View style={{ height: 10, width: jarW + 60, marginLeft: -30, borderRadius: 3, backgroundColor: '#9C7350', marginTop: -2 }} />
          </View>
        </View>

        <View style={{ paddingHorizontal: 22, marginTop: 18, minHeight: 92 }}>
          {shaken ? (
            <Animated.View key={shaken.id} entering={FadeInDown.springify().damping(14)} exiting={FadeOut.duration(150)}
              style={[styles.slip, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Text style={[styles.slipDate, { color: theme.muted }]}>
                {new Date(shaken.at).toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}
              </Text>
              <Text style={[styles.slipText, { color: theme.ink }]}>{shaken.text}</Text>
            </Animated.View>
          ) : null}
        </View>

        {isNow ? (
          <Animated.View entering={FadeIn} style={{ paddingHorizontal: 22, marginTop: 6, gap: 10 }}>
            {today >= PER_DAY ? (
              <Text style={[styles.done, { color: theme.inkSoft }]}>Three stars today. Come back tomorrow for more.</Text>
            ) : (
              <>
                <TextInput
                  value={text}
                  onChangeText={setText}
                  maxLength={90}
                  accessibilityLabel="Today I'm thankful for"
                    placeholder="Today I'm thankful for…"
                  placeholderTextColor={theme.muted}
                  returnKeyType="done"
                  onSubmitEditing={add}
                  style={[styles.input, { color: theme.ink, backgroundColor: theme.surface, borderColor: theme.line }]}
                />
                <PressScale haptic={null} accessibilityRole="button" disabled={!text.trim()} onPress={add}
                  style={[styles.add, { backgroundColor: theme.accent, opacity: text.trim() ? 1 : 0.45 }]}>
                  <Text style={[styles.addText, { color: theme.accentInk }]}>Fold it into a star</Text>
                </PressScale>
                <Text style={[styles.hint, { color: theme.muted }]}>
                  {PER_DAY - today} left today. Only kept on this phone.
                </Text>
              </>
            )}
          </Animated.View>
        ) : null}
      </LabPage>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  arrow: { fontFamily: LF.semi, fontSize: 28, lineHeight: 30 },
  month: { fontFamily: LF.semi, fontSize: 20, minWidth: 170, textAlign: 'center' },
  count: { fontFamily: LF.medium, fontSize: 13.5 },
  slip: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 4 },
  slipDate: { fontFamily: LF.semi, fontSize: 12.5 },
  slipText: { fontFamily: LF.medium, fontSize: 18, lineHeight: 25 },
  input: { borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontFamily: LF.medium, fontSize: 16 },
  add: { borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  addText: { fontFamily: LF.semi, fontSize: 16 },
  hint: { fontFamily: LF.medium, fontSize: 12.5, textAlign: 'center' },
  done: { fontFamily: LF.medium, fontSize: 15, textAlign: 'center' },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
