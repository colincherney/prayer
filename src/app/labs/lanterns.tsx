// Experiment: Lantern lake (flag lanternLake). A redesign of "Pray for others". Unlit paper lanterns bob on a dark lake,
// each holding someone's request. Tap one to bring it close and read it. "I prayed" lights it, and it rises slowly
// into the sky, where every lantern you've lit tonight keeps glowing among the stars.
// Same feed (fetchPrayerFeedPage), the same 'prayed' interaction insert, and the same report sheet as explore.tsx.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ReportSheet } from '@/components/saint/ReportSheet';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { hash01 } from '@/experiments/candles/service';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { useAuth } from '@/lib/auth';
import { fetchPrayerFeedPage, PrayerRequest, startPrayerFeed } from '@/lib/prayerFeed';
import { refreshPrayerStreakActivity } from '@/lib/prayerStreakActivity';
import { refreshPrayerStreakWidget } from '@/lib/prayerStreakWidget';
import { isReportedContentHidden, type ReportTarget } from '@/lib/safety';
import { supabase } from '@/lib/supabase';
import { refreshAllEvents } from '@/lib/winterEvent';

const NIGHT = '#0F1226';
const CREAM = '#F4E9D4';
const CREAM_SOFT = 'rgba(244,233,212,0.66)';
const PAPER = '#E9D9BB';
const LIT = '#F7B955';

function LanternArt({ size, lit, seed }: { size: number; lit: boolean; seed: number }) {
  const id = `l${Math.round(seed * 1e6)}${lit ? 'on' : ''}`;
  return (
    <Svg width={size} height={size * 1.3} viewBox="0 0 40 52">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={lit ? '#E48A3C' : '#8E8070'} />
          <Stop offset="0.5" stopColor={lit ? '#FFD88A' : PAPER} />
          <Stop offset="1" stopColor={lit ? '#E48A3C' : '#8E8070'} />
        </LinearGradient>
      </Defs>
      {lit ? <Circle cx={20} cy={24} r={24} fill={LIT} opacity={0.22} /> : null}
      <Rect x={13} y={2} width={14} height={4} rx={1.5} fill="#5A3F2C" />
      <Path d="M10 8 Q4 26 12 44 H28 Q36 26 30 8 Z" fill={`url(#${id})`} />
      <Path d="M20 8 V44 M14 8 Q11 26 15 44 M26 8 Q29 26 25 44" stroke="#000" strokeOpacity={0.1} strokeWidth={0.8} fill="none" />
      <Rect x={13} y={44} width={14} height={4} rx={1.5} fill="#5A3F2C" />
    </Svg>
  );
}

/** A lantern bobbing on the water. */
function Floating({ x, y, size, seed, onPress, label }: { x: number; y: number; size: number; seed: number; onPress: () => void; label: string }) {
  const reduced = useReducedMotion();
  const bob = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    bob.set(withRepeat(withTiming(1, { duration: 2400 + seed * 1600, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(bob);
  }, [reduced, seed, bob]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (bob.get() - 0.5) * 6 }, { rotate: `${(bob.get() - 0.5) * 6}deg` }],
  }));
  return (
    <PressScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ position: 'absolute', left: x - size / 2, top: y - size * 1.3 }}>
      <Animated.View style={style}>
        <LanternArt size={size} lit={false} seed={seed} />
        {/* its reflection */}
        <View style={{ position: 'absolute', top: size * 1.32, left: size * 0.2, width: size * 0.6, height: 4, borderRadius: 2, backgroundColor: PAPER, opacity: 0.12 }} />
      </Animated.View>
    </PressScale>
  );
}

/** A lit lantern climbing to its place in the sky. */
function Rising({ fromX, fromY, toX, toY, seed }: { fromX: number; fromY: number; toX: number; toY: number; seed: number }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(reduced ? 1 : 0);
  const sway = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    p.set(withTiming(1, { duration: 5200, easing: Easing.out(Easing.cubic) }));
    sway.set(withRepeat(withSequence(withTiming(1, { duration: 1800 }), withTiming(-1, { duration: 1800 })), -1, true));
    return () => cancelAnimation(sway);
  }, [reduced, p, sway]);
  const style = useAnimatedStyle(() => {
    const t = p.get();
    return {
      transform: [
        { translateX: fromX + (toX - fromX) * t + sway.get() * 6 * (1 - t * 0.6) },
        { translateY: fromY + (toY - fromY) * t },
        { scale: 1 - t * 0.62 },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -20, top: -26 }, style]}>
      <LanternArt size={40} lit seed={seed} />
    </Animated.View>
  );
}

export default function LanternLake() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<PrayerRequest | null>(null);
  const [risen, setRisen] = useState<{ id: string; fromX: number; fromY: number; seed: number }[]>([]);
  const [reporting, setReporting] = useState<ReportTarget | null>(null);
  // An encouragement note tied to the lantern before it goes up (same moderated function as the vigil's notes).
  const [note, setNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [notes, setNotes] = useState(0);
  const cursor = useRef(startPrayerFeed());

  const load = useCallback(() => {
    const controller = new AbortController();
    fetchPrayerFeedPage(cursor.current, userId, controller.signal)
      .then(({ requests: r, next }) => {
        if (next) cursor.current = next;
        else cursor.current = startPrayerFeed();
        setRequests(r.filter(q => !isReportedContentHidden('prayer', q.id)));
        setError(null);
      })
      .catch(e => setError(e instanceof Error ? e.message : 'Please try again.'))
      .finally(() => setLoading(false));
    return controller;
  }, [userId]);

  useEffect(() => {
    const c = load();
    return () => c.abort();
  }, [load]);

  const waterTop = H * 0.56;
  // Seats on the water: three loose rows, further rows smaller.
  const seats = useMemo(() => {
    const rows = [
      { y: waterTop + 70, n: 3, size: 34 },
      { y: waterTop + 150, n: 3, size: 42 },
      { y: waterTop + 245, n: 4, size: 50 },
    ];
    const out: { x: number; y: number; size: number }[] = [];
    rows.forEach((r, ri) => {
      for (let i = 0; i < r.n; i++) {
        const jitter = (hash01(ri * 10 + i) - 0.5) * 24;
        out.push({ x: ((i + 0.5) / r.n) * W + jitter, y: r.y + (hash01(ri * 7 + i) - 0.5) * 16, size: r.size });
      }
    });
    return out;
  }, [W, waterTop]);

  // Each request keeps its own seat, so the others don't shuffle when one rises.
  const floating = requests.slice(0, seats.length).map((r, i) => ({ r, seat: seats[i], i })).filter(f => !risen.some(x => x.id === f.r.id));
  const seatOf = (id: string) => seats[Math.max(0, requests.findIndex(r => r.id === id))] ?? seats[0];

  const closeCard = () => {
    setOpen(null);
    setNote('');
    setNoteOpen(false);
    setCardError(null);
  };

  const pray = async (req: PrayerRequest) => {
    if (!session || sending) return;
    const content = note.trim();
    if (content) {
      setSending(true);
      setCardError(null);
      const { data, error: e } = await supabase.functions.invoke('submit-reflection', { body: { prayer_id: req.id, content } });
      setSending(false);
      if (e || data?.ok === false) {
        authHaptic('error');
        setCardError(data?.reason === 'moderation_blocked' ? 'That note couldn\u2019t be tied on. Try rewording it.' : 'The note didn\u2019t send. Try again, or light it without one.');
        return;
      }
      setNotes(n => n + 1);
    }
    prayerHaptic();
    const seat = seatOf(req.id);
    setRisen(prev => [...prev, { id: req.id, fromX: seat.x, fromY: seat.y - seat.size * 0.65, seed: hash01(prev.length * 3.7 + 1) }]);
    closeCard();
    const { error: e } = await supabase.from('prayer_interactions').insert({ prayer_id: req.id, user_id: session.user.id, action: 'prayed' });
    if (e) {
      authHaptic('error');
      setRisen(prev => prev.filter(x => x.id !== req.id));
      setError('That one didn’t go up. Check your connection and try again.');
      return;
    }
    refreshPrayerStreakActivity(session.user.id);
    refreshPrayerStreakWidget(session.user.id);
    refreshAllEvents(true).catch(() => {});
  };

  const skyTarget = (i: number) => ({
    x: W * (0.1 + hash01(i * 4.1) * 0.8),
    y: insets.top + 130 + hash01(i * 6.3) * (waterTop - insets.top - 220),
  });

  if (!fonts) return <View style={{ flex: 1, backgroundColor: NIGHT }} />;

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <StatusBar barStyle="light-content" />
      <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0A0C1C" />
            <Stop offset="1" stopColor="#24254A" />
          </LinearGradient>
          <LinearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1B2244" />
            <Stop offset="1" stopColor="#0B0E1E" />
          </LinearGradient>
          <RadialGradient id="moon" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#DCE4F7" stopOpacity={0.4} />
            <Stop offset="1" stopColor="#DCE4F7" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={W} height={waterTop} fill="url(#sky)" />
        {Array.from({ length: 50 }, (_, i) => (
          <Circle key={i} cx={hash01(i * 2.1) * W} cy={hash01(i * 3.7) * waterTop * 0.95} r={hash01(i * 5.3) + 0.3} fill="#fff" opacity={0.2 + hash01(i * 9.9) * 0.5} />
        ))}
        <Circle cx={W * 0.8} cy={insets.top + 90} r={70} fill="url(#moon)" />
        <Circle cx={W * 0.8} cy={insets.top + 90} r={18} fill="#EEF2FB" />
        {/* far hills */}
        <Path d={`M0 ${waterTop} Q${W * 0.2} ${waterTop - 50} ${W * 0.42} ${waterTop - 18} T${W} ${waterTop - 30} V${waterTop} Z`} fill="#151833" />
        <Rect y={waterTop} width={W} height={H - waterTop} fill="url(#lake)" />
        {/* the moon's path on the water */}
        {Array.from({ length: 9 }, (_, i) => (
          <Ellipse key={i} cx={W * 0.8 + (hash01(i) - 0.5) * 20} cy={waterTop + 14 + i * 26} rx={30 - i * 2} ry={1.6} fill="#DCE4F7" opacity={0.18 - i * 0.015} />
        ))}
      </Svg>

      {risen.map((r, i) => {
        const t = skyTarget(i);
        return <Rising key={r.id} fromX={r.fromX} fromY={r.fromY} toX={t.x} toY={t.y} seed={r.seed} />;
      })}

      {floating.map(({ r, seat, i }) => (
        <Floating
          key={r.id}
          x={seat.x}
          y={seat.y}
          size={seat.size}
          seed={hash01(i * 1.9 + 0.3)}
          label={`A lantern: ${r.category}. Tap to read.`}
          onPress={() => {
            authHaptic('select');
            setOpen(r);
          }}
        />
      ))}

      <View style={{ position: 'absolute', top: insets.top + 8, left: 22, right: 22 }} pointerEvents="box-none">
        <BackButton bg="rgba(244,233,212,0.08)" color={CREAM} />
        <Text accessibilityRole="header" style={styles.title}>Lantern lake</Text>
        <Text style={styles.sub}>
          {risen.length
            ? `${risen.length} ${risen.length === 1 ? 'lantern' : 'lanterns'} lit tonight${notes ? `, ${notes} with a note` : ''}.`
            : 'Each lantern holds someone’s prayer. Tap one to read it.'}
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>

      {loading ? <ActivityIndicator color={CREAM} style={{ position: 'absolute', top: waterTop + 120, alignSelf: 'center' }} /> : null}
      {!loading && floating.length === 0 && !open ? (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 18 }]}>
          <PressScale accessibilityRole="button" onPress={() => { setLoading(true); load(); }} style={styles.more}>
            <Text style={styles.moreText}>{requests.length ? 'Set out more lanterns' : 'Look again'}</Text>
          </PressScale>
        </View>
      ) : null}

      {open ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[StyleSheet.absoluteFill, styles.scrim]}>
          <PressScale accessibilityLabel="Put it back on the water" haptic={null} onPress={closeCard} style={StyleSheet.absoluteFill}>
            <View />
          </PressScale>
          <View style={[styles.card, { marginBottom: insets.bottom + 16 }]}>
            <View style={{ alignItems: 'center', marginTop: -50 }}>
              <LanternArt size={50} lit={false} seed={0.5} />
            </View>
            <Text style={styles.cat}>{open.category}</Text>
            <ScrollView style={{ maxHeight: H * 0.34 }}>
              <Text style={styles.text}>{open.text}</Text>
            </ScrollView>
            <Text style={styles.count}>
              {open.prayedCount === 0 ? 'No one has prayed for this yet.' : `${open.prayedCount} ${open.prayedCount === 1 ? 'person has' : 'people have'} prayed for this.`}
            </Text>
            {noteOpen ? (
              <View>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  maxLength={140}
                  multiline
                  autoFocus
                  keyboardAppearance="dark"
                  placeholder="A few kind words. No names."
                  placeholderTextColor="rgba(244,233,212,0.35)"
                  style={styles.note}
                />
                <Text style={styles.noteCount}>{note.length}/140</Text>
              </View>
            ) : null}
            {cardError ? <Text style={[styles.error, { marginTop: 8 }]}>{cardError}</Text> : null}
            <PressScale haptic={null} accessibilityRole="button" disabled={sending} onPress={() => pray(open)} style={[styles.pray, sending && { opacity: 0.6 }]}>
              {sending ? <ActivityIndicator color={NIGHT} /> : <Text style={styles.prayText}>{note.trim() ? 'I prayed. Tie on the note and light it.' : 'I prayed. Light it.'}</Text>}
            </PressScale>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <PressScale accessibilityRole="button" onPress={closeCard} style={{ padding: 8 }}>
                <Text style={styles.link}>Put it back</Text>
              </PressScale>
              {!noteOpen ? (
                <PressScale accessibilityRole="button" onPress={() => setNoteOpen(true)} style={{ padding: 8 }}>
                  <Text style={[styles.link, { color: LIT }]}>Tie on a note</Text>
                </PressScale>
              ) : null}
              <PressScale accessibilityRole="button" onPress={() => setReporting({ type: 'prayer', id: open.id })} style={{ padding: 8 }}>
                <Text style={styles.link}>Report</Text>
              </PressScale>
            </View>
          </View>
          </KeyboardAvoidingView>
        </Animated.View>
      ) : null}

      <ReportSheet
        target={reporting}
        onClose={() => setReporting(null)}
        onDone={() => {
          const gone = reporting?.id;
          closeCard();
          if (gone) setRequests(prev => prev.filter(r => r.id !== gone));
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 34, color: CREAM, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4, maxWidth: 260 },
  error: { fontFamily: LF.medium, fontSize: 13.5, color: '#F2A58E', marginTop: 8 },
  bottom: { position: 'absolute', left: 22, right: 22, bottom: 0 },
  more: { borderRadius: 999, paddingVertical: 16, alignItems: 'center', backgroundColor: 'rgba(247,185,85,0.9)' },
  moreText: { fontFamily: LF.semi, fontSize: 16, color: NIGHT },
  scrim: { backgroundColor: 'rgba(5,6,14,0.55)', justifyContent: 'flex-end', paddingHorizontal: 16 },
  card: { backgroundColor: '#1A1D36', borderRadius: 26, padding: 20, paddingTop: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(247,185,85,0.3)' },
  cat: { fontFamily: LF.semi, fontSize: 14, color: LIT, textAlign: 'center', marginTop: 6, marginBottom: 10 },
  text: { fontFamily: LF.medium, fontSize: 18, lineHeight: 27, color: CREAM },
  count: { fontFamily: LF.medium, fontSize: 13, color: CREAM_SOFT, marginTop: 12 },
  pray: { marginTop: 14, borderRadius: 999, paddingVertical: 16, alignItems: 'center', backgroundColor: LIT },
  prayText: { fontFamily: LF.semi, fontSize: 16, color: NIGHT },
  link: { fontFamily: LF.semi, fontSize: 14, color: CREAM_SOFT },
  note: { marginTop: 12, minHeight: 64, borderRadius: 14, padding: 12, backgroundColor: 'rgba(244,233,212,0.06)', color: CREAM, fontFamily: LF.medium, fontSize: 15, lineHeight: 21, textAlignVertical: 'top' },
  noteCount: { fontFamily: LF.medium, fontSize: 11.5, color: CREAM_SOFT, textAlign: 'right', marginTop: 4 },
});
