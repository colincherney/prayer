// Experiment: Prayer garden (flag prayerGarden). A redesign of My Prayers. Every prayer you've shared is a plant in
// your garden. It grows as people pray for it (a seed, a sprout, leaves, a bud), blooms when you mark it answered, and
// a firefly hovers over it for each note of encouragement it received. Tap a plant to read it and its notes.
// Reads the same data as myPrayers.tsx (fetchPrayerHistory, fetchPrayerStats); marking answered still happens there.

import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useMotionEnabled } from '@/components/pets/anim';
import { ScreenPet } from '@/components/pets/ScreenPet';
import { PressScale } from '@/components/saint/GroupKit';
import { ReportSheet } from '@/components/saint/ReportSheet';
import { isReportedContentHidden, type ReportTarget } from '@/lib/safety';
import { hash01 } from '@/experiments/candles/service';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { useAuth } from '@/lib/auth';
import { router } from '@/lib/nav';
import { fetchPrayerHistory, fetchPrayerStats, MyPrayer, PrayerStats } from '@/lib/prayerHistory';

const SKY_TOP = '#F6D9A8';
const SKY_LOW = '#F3E9D2';
const SOIL = '#7A5236';
const INK = '#2E2A22';
const INK_SOFT = 'rgba(46,42,34,0.68)';
const BLOOMS = ['#E46F6F', '#F2B84B', '#C98BD9', '#F59BB8', '#7FB6E8'];

type Growth = 0 | 1 | 2 | 3 | 4; // seed, sprout, leaves, bud, bloom

function growthOf(p: MyPrayer): Growth {
  if (p.status === 'answered') return 4;
  if (p.prayedCount >= 10 || p.status === 'progress') return 3;
  if (p.prayedCount >= 3) return 2;
  if (p.prayedCount >= 1) return 1;
  return 0;
}

const GROWTH_WORDS = ['A seed, just planted', 'A sprout', 'Growing', 'In bud', 'In bloom: answered'];

function Plant({ size, growth, seed, droop }: { size: number; growth: Growth; seed: number; droop: boolean }) {
  const lean = (seed - 0.5) * 10 + (droop ? 14 : 0);
  const bloom = BLOOMS[Math.floor(seed * BLOOMS.length)];
  const stemH = [0, 18, 34, 46, 50][growth];
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      {/* the mound of earth */}
      <Ellipse cx={30} cy={54} rx={20} ry={5} fill={SOIL} />
      <Ellipse cx={30} cy={52.5} rx={16} ry={3} fill="#8E6444" />
      {growth === 0 ? <Ellipse cx={30} cy={51} rx={3} ry={2} fill="#C9A26B" /> : null}
      {growth > 0 ? (
        <G rotation={lean} origin="30, 52">
          <Path d={`M30 52 Q${30 + (seed - 0.5) * 6} ${52 - stemH / 2} 30 ${52 - stemH}`} stroke="#5E8C4A" strokeWidth={2.4} fill="none" strokeLinecap="round" />
          {/* leaves: two for a sprout, more as it grows */}
          {Array.from({ length: growth === 1 ? 1 : growth + 1 }, (_, i) => {
            const y = 50 - (i + 1) * (stemH / (growth + 2));
            const side = i % 2 ? -1 : 1;
            const len = 8 + growth * 1.5;
            return (
              <Path
                key={i}
                d={`M30 ${y} q${side * len * 0.5} ${-len * 0.6} ${side * len} ${-len * 0.2} q${-side * len * 0.4} ${len * 0.5} ${-side * len} ${len * 0.2} Z`}
                fill={i % 2 ? '#7FAF5F' : '#6C9E50'}
              />
            );
          })}
          {growth === 3 ? <Ellipse cx={30} cy={52 - stemH - 3} rx={3.4} ry={5} fill="#8FBF6A" /> : null}
          {growth === 4 ? (
            <G>
              {Array.from({ length: 6 }, (_, i) => {
                const a = (i / 6) * Math.PI * 2;
                return <Ellipse key={i} cx={30 + Math.cos(a) * 5} cy={52 - stemH + Math.sin(a) * 5} rx={4.4} ry={4.4} fill={bloom} />;
              })}
              <Circle cx={30} cy={52 - stemH} r={3.6} fill="#F7D774" />
            </G>
          ) : null}
        </G>
      ) : null}
    </Svg>
  );
}

function Firefly({ x, y, i }: { x: number; y: number; i: number }) {
  const moving = useMotionEnabled(true);
  const p = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    p.set(0);
    p.set(withDelay(i * 400, withRepeat(withTiming(1, { duration: 2600 + i * 500, easing: Easing.inOut(Easing.sin) }), -1, true)));
    return () => cancelAnimation(p);
  }, [moving, i, p]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.45 + p.get() * 0.55,
    transform: [{ translateX: x + Math.sin(p.get() * 6.28 + i) * 9 }, { translateY: y - p.get() * 10 }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.firefly, style]} />;
}

export default function PrayerGarden() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [prayers, setPrayers] = useState<MyPrayer[] | null>(null);
  const [stats, setStats] = useState<PrayerStats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<MyPrayer | null>(null);
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
  const [, setHiddenTick] = useState(0);
  const notesOf = (p: MyPrayer) => p.reflections.filter(r => !isReportedContentHidden('note', r.id));

  useEffect(() => {
    if (!userId) return;
    let live = true;
    Promise.all([fetchPrayerHistory({ userId }), fetchPrayerStats(userId)])
      .then(([h, s]) => {
        if (!live) return;
        setPrayers(h.prayers);
        setStats(s);
      })
      .catch(() => live && setError('Couldn’t reach your garden. Check your connection and try again.'));
    return () => {
      live = false;
    };
  }, [userId]);

  const cols = 3;
  const cell = (W - 40) / cols;
  const plantSize = Math.min(110, cell * 0.95);
  const rows = useMemo(() => {
    const list = prayers ?? [];
    const out: MyPrayer[][] = [];
    for (let i = 0; i < list.length; i += cols) out.push(list.slice(i, i + cols));
    return out;
  }, [prayers]);

  if (!fonts) return <View style={{ flex: 1, backgroundColor: SKY_LOW }} />;

  return (
    <View style={{ flex: 1, backgroundColor: SKY_LOW }}>
      <StatusBar barStyle="dark-content" />
      <Svg width={W} height={340} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={SKY_TOP} />
            <Stop offset="1" stopColor={SKY_LOW} />
          </LinearGradient>
        </Defs>
        <Rect width={W} height={340} fill="url(#sky)" />
        <Circle cx={W * 0.82} cy={120} r={38} fill="#FBE7B8" opacity={0.9} />
      </Svg>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40 }}>
        <View style={{ paddingHorizontal: 22 }}>
          <BackButton bg="rgba(255,255,255,0.5)" color={INK} />
          <Text accessibilityRole="header" style={styles.title}>Your prayer garden</Text>
          <Text style={styles.sub}>
            {stats
              ? `${stats.shared} planted, ${stats.answered} in bloom. ${stats.prayersReceived} prayers have watered them.`
              : 'Every prayer you’ve shared, growing as people pray for it.'}
          </Text>
        </View>

        {/* the garden gate, with your companion */}
        <View style={styles.gateRow}>
          <ScreenPet size={74} interactive />
          <Svg width={W - 140} height={46} viewBox="0 0 200 46" preserveAspectRatio="none">
            {Array.from({ length: 10 }, (_, i) => (
              <Path key={i} d={`M${i * 20 + 6} 46 V10 l4 -6 l4 6 V46 Z`} fill="#E9DCC0" stroke="#B9A57E" strokeWidth={1} />
            ))}
            <Rect x={0} y={18} width={200} height={5} fill="#D9C8A4" />
            <Rect x={0} y={34} width={200} height={5} fill="#D9C8A4" />
          </Svg>
        </View>

        {error ? <Text style={[styles.sub, { paddingHorizontal: 22, color: '#A2452E' }]}>{error}</Text> : null}
        {!prayers && !error ? <ActivityIndicator color={INK} style={{ marginTop: 40 }} /> : null}
        {prayers && prayers.length === 0 ? (
          <View style={{ paddingHorizontal: 22, marginTop: 30, gap: 14 }}>
            <Text style={styles.sub}>Nothing planted yet. Share a prayer and it will take root here.</Text>
            <PressScale accessibilityRole="button" onPress={() => router.push('/prayerRequest')} style={styles.primary}>
              <Text style={styles.primaryText}>Plant a prayer</Text>
            </PressScale>
          </View>
        ) : null}

        <View style={[styles.bed, { marginHorizontal: 12 }]}>
          {rows.map((row, ri) => (
            <View key={ri} style={{ flexDirection: 'row', paddingHorizontal: 8 }}>
              {row.map((p, ci) => {
                const seed = hash01(p.id.charCodeAt(0) * 3 + p.id.charCodeAt(1) * 7 + ri * 11 + ci);
                const g = growthOf(p);
                return (
                  <Animated.View key={p.id} entering={FadeIn.delay((ri * cols + ci) * 40)} style={{ width: cell, alignItems: 'center', paddingVertical: 8 }}>
                    <PressScale
                      accessibilityRole="button"
                      accessibilityLabel={`${GROWTH_WORDS[g]}. ${p.prayedCount} prayed. ${notesOf(p).length} notes.`}
                      onPress={() => setOpen(p)}>
                      <View>
                        <Plant size={plantSize} growth={g} seed={seed} droop={p.status === 'setback'} />
                        {notesOf(p).slice(0, 4).map((_, k) => (
                          <Firefly key={k} i={k} x={plantSize * (0.25 + 0.17 * k)} y={plantSize * 0.25} />
                        ))}
                      </View>
                    </PressScale>
                    <Text numberOfLines={2} style={styles.plantText}>{p.text}</Text>
                  </Animated.View>
                );
              })}
            </View>
          ))}
        </View>
        {prayers && prayers.length >= 20 ? (
          <PressScale accessibilityRole="button" onPress={() => router.push('/myPrayers')} style={[styles.primary, { marginHorizontal: 22, marginTop: 18, backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(46,42,34,0.2)' }]}>
            <Text style={[styles.primaryText, { color: INK }]}>See all your prayers</Text>
          </PressScale>
        ) : null}
      </ScrollView>

      <Modal visible={!!open} transparent animationType="slide" onRequestClose={() => setOpen(null)}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" style={styles.backdrop} onPress={() => setOpen(null)} />
        {open ? (
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
            <View style={styles.grabber} />
            <Text style={styles.sheetKicker}>{GROWTH_WORDS[growthOf(open)]}{open.groupName ? `, in ${open.groupName}` : ''}</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              <Text style={styles.sheetText}>{open.text}</Text>
              <Text style={styles.sheetMeta}>
                {open.prayedCount === 0 ? 'No one has prayed for it yet.' : `${open.prayedCount} ${open.prayedCount === 1 ? 'person has' : 'people have'} prayed for it.`}{' '}
                Planted {new Date(open.createdAt).toLocaleDateString('en', { month: 'long', day: 'numeric' })}.
              </Text>
              {notesOf(open).length ? (
                <View style={{ marginTop: 14, gap: 8 }}>
                  <Text style={styles.notesHead}>Notes left for you</Text>
                  {notesOf(open).map(r => (
                    <View key={r.id} style={styles.noteRow}>
                      <View style={styles.noteDot} />
                      <Text style={styles.noteText}>{r.content}</Text>
                      <PressScale accessibilityRole="button" accessibilityLabel="Report this note" onPress={() => setReporting({ type: 'note', id: r.id })} hitSlop={8}>
                        <Text style={styles.report}>Report</Text>
                      </PressScale>
                    </View>
                  ))}
                </View>
              ) : null}
            </ScrollView>
            <PressScale accessibilityRole="button" onPress={() => { setOpen(null); router.push('/myPrayers'); }} style={[styles.primary, { marginTop: 16 }]}>
              <Text style={styles.primaryText}>{open.status === 'answered' ? 'Open in My Prayers' : 'Mark progress in My Prayers'}</Text>
            </PressScale>
          </View>
        ) : null}
        <ReportSheet target={reporting} onClose={() => setReporting(null)} onDone={() => setHiddenTick(t => t + 1)} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: INK, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: INK_SOFT, marginTop: 4 },
  gateRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 22, marginTop: 14 },
  bed: { backgroundColor: '#E7D6B4', borderRadius: 20, paddingVertical: 10, marginTop: -4, borderWidth: 3, borderColor: '#B48D5E' },
  plantText: { fontFamily: LF.medium, fontSize: 12, lineHeight: 16, color: INK_SOFT, textAlign: 'center', marginTop: 2, paddingHorizontal: 4 },
  firefly: { position: 'absolute', left: 0, top: 0, width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#FFE38A', shadowColor: '#FFD34D', shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  primary: { backgroundColor: '#5E8C4A', borderRadius: 999, paddingVertical: 15, alignItems: 'center' },
  primaryText: { fontFamily: LF.semi, fontSize: 15.5, color: '#FBF6EA' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#FBF6EA', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 10 },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(46,42,34,0.2)', alignSelf: 'center', marginBottom: 14 },
  sheetKicker: { fontFamily: LF.semi, fontSize: 14, color: '#5E8C4A', marginBottom: 8 },
  sheetText: { fontFamily: LF.medium, fontSize: 18, lineHeight: 27, color: INK },
  sheetMeta: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, color: INK_SOFT, marginTop: 10 },
  notesHead: { fontFamily: LF.semi, fontSize: 15, color: INK },
  noteRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  noteDot: { width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#F2C94C', marginTop: 7 },
  report: { fontFamily: LF.semi, fontSize: 12, color: INK_SOFT, marginTop: 3 },
  noteText: { flex: 1, fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: INK },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
