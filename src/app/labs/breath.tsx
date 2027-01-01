// Experiment: Meditation (flag breathPrayer; called Breath prayer until 19 Dec 2026, and the files still are). An old way of praying: one short line, half on the breath in and half
// on the breath out, repeated. A ring of candlelight swells and settles, your companion breathes with you, and a soft
// tap marks each turn so you can pray it with your eyes closed.
//
// The lines come from src/experiments/verses/breath.ts (about a hundred of them). Each day opens on a new one, and
// "Another line" goes on to the next: the whole list goes by before any line comes back.
// It can also be opened with the verse of a game that was just finished ("Pray with this verse", src/games/After.tsx).
// Then it starts on a line of that verse, and "Another line" goes back to the day's own.

import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { ScreenPet } from '@/components/pets/ScreenPet';
import { prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { mixColors, useTheme } from '@/components/saint/theme';
import { parseSaved } from '@/experiments/saved';
import { BackButton, LF, MusicButton, useLabFonts } from '@/experiments/ui';
import { BREATH_LINES } from '@/experiments/verses/breath';
import { readTurn, stepOn, turnIndex, turnToday, type Turn } from '@/experiments/verses/pick';
import { markPrayed, verseFor } from '@/games/prayed';
import { prayLine } from '@/games/prayLine';
import { router } from '@/lib/nav';
import { localDay } from '@/lib/quests';

import AsyncStorage from '@react-native-async-storage/async-storage';

const PACES = [
  { id: 'slow', label: 'Slow', inhale: 5000, hold: 1200, exhale: 6500 },
  { id: 'gentle', label: 'Gentle', inhale: 4000, hold: 800, exhale: 5000 },
  { id: 'quick', label: 'Short', inhale: 3200, hold: 400, exhale: 4000 },
] as const;
type PaceId = (typeof PACES)[number]['id'];

const ROUNDS = [5, 10, 20] as const;
/** At rest the ring is small, and this share of its height is empty above it and below it. */
const SLACK = 0.1;
const TOTAL_KEY = 'saint.labs.breath.total';
const TURN_KEY = 'saint.labs.breath.turn';

type Phase = 'ready' | 'in' | 'hold' | 'out' | 'done';

export default function BreathPrayer() {
  const fonts = useLabFonts();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();

  const asked = useLocalSearchParams<{ verse?: string }>()?.verse;
  const [given] = useState(() => {
    const verse = verseFor(asked);
    const halves = verse && prayLine(verse);
    return halves ? { id: 'given', ...halves, source: verse.ref } : null;
  });
  const [own, setOwn] = useState(false); // back on the page's own lines

  const [turn, setTurn] = useState<Turn | null>(null);
  const [pace, setPace] = useState<PaceId>('gentle');
  const [rounds, setRounds] = useState<number>(given ? 5 : 10); // five of them are about a minute
  const [phase, setPhase] = useState<Phase>('ready');
  const [round, setRound] = useState(0);
  const [lifetime, setLifetime] = useState<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const breath = useSharedValue(0); // 0 = empty, 1 = full

  const onGiven = !!given && !own;
  const line = onGiven ? given : BREATH_LINES[turn ? turnIndex(turn, BREATH_LINES.length) : 0];
  const p = PACES.find(x => x.id === pace)!;

  useEffect(() => {
    AsyncStorage.getItem(TOTAL_KEY).then(v => setLifetime(v ? Number(v) || 0 : 0)).catch(() => setLifetime(0));
    // where this phone has got to in the lines: a new day moves on by one
    const today = localDay();
    AsyncStorage.getItem(TURN_KEY)
      .then(v => {
        const now = turnToday(readTurn(parseSaved(v)), today);
        setTurn(now);
        AsyncStorage.setItem(TURN_KEY, JSON.stringify(now)).catch(() => {});
      })
      .catch(() => setTurn(turnToday(null, today)));
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);
  useEffect(() => clearTimers, [clearTimers]);

  const later = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const finish = useCallback((done: number) => {
    setPhase('done');
    setRound(done); // (one that was broken off is not counted)
    prayerHaptic();
    if (onGiven) markPrayed(given.source);
    breath.set(withTiming(0.35, { duration: 1600, easing: Easing.inOut(Easing.sin) }));
    setLifetime(prev => {
      const next = (prev ?? 0) + done;
      AsyncStorage.setItem(TOTAL_KEY, String(next)).catch(() => {});
      return next;
    });
  }, [breath, given, onGiven]);

  function runRound(n: number) {
    setRound(n);
    setPhase('in');
    softHaptic();
    breath.set(withTiming(1, { duration: reduced ? 0 : p.inhale, easing: Easing.inOut(Easing.sin) }));
    later(p.inhale, () => {
      setPhase('hold');
      later(p.hold, () => {
        setPhase('out');
        softHaptic();
        breath.set(withTiming(0, { duration: reduced ? 0 : p.exhale, easing: Easing.inOut(Easing.sin) }));
        later(p.exhale, () => {
          if (n >= rounds) finish(n);
          else runRound(n + 1);
        });
      });
    });
  }

  const start = () => {
    clearTimers();
    cancelAnimation(breath);
    breath.set(0);
    runRound(1);
  };

  const stop = () => {
    clearTimers();
    const done = phase === 'out' || phase === 'hold' ? round : round - 1;
    if (done > 0) finish(done);
    else {
      setPhase('ready');
      breath.set(withTiming(0, { duration: 600 }));
    }
  };

  // What the title and the choices leave over is shared between the ring and the words, so that a long line never runs
  // into the buttons. A short phone (an iPhone SE) has no room for the explanation, and sets the words smaller.
  const room = H - insets.top - insets.bottom;
  const short = room < 600;
  const words = short ? 125 : 149;
  const ring = Math.max(120, Math.min(W - 60, 320, (room - (short ? 297 : 345) - words) / (1 - 2 * SLACK)));
  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.55 + breath.get() * 0.45 }],
    opacity: 0.5 + breath.get() * 0.5,
  }));
  const innerStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.7 + breath.get() * 0.3 }] }));
  const petStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -breath.get() * 6 }, { scale: 1 + breath.get() * 0.045 }],
  }));

  const running = phase === 'in' || phase === 'hold' || phase === 'out';
  const prayed = onGiven && phase === 'done'; // with the verse of a game: then the way on is back to it
  const bg = theme.isDark ? theme.bg : mixColors(theme.bg, '#1F2A44', 0.04);
  const warm = theme.isDark ? '#F4B860' : theme.accent;

  const cue = phase === 'in' ? line.inhale : phase === 'out' ? line.exhale : phase === 'hold' ? line.inhale : null;
  const cueKind = phase === 'in' ? 'Breathe in' : phase === 'out' ? 'Breathe out' : phase === 'hold' ? 'Rest' : '';

  if (!fonts || !turn) return <View style={{ flex: 1, backgroundColor: bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View style={{ paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <BackButton onPress={running ? stop : undefined} />
        {running ? (
          <Text style={[styles.count, { color: theme.inkSoft }]}>
            {round} of {rounds}
          </Text>
        ) : null}
        <MusicButton screen="breath" />
      </View>

      {!running ? (
        <Animated.View entering={FadeIn.duration(240)} style={{ paddingHorizontal: 22 }}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>Meditation</Text>
          {short ? null : (
            <Text style={[styles.sub, { color: theme.inkSoft }]}>
              One line, prayed slowly on the breath. Half as you breathe in, half as you breathe out.
            </Text>
          )}
        </Animated.View>
      ) : null}

      {/* the ring, with your companion inside it */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: ring, height: ring, marginVertical: running ? 0 : -ring * SLACK, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[StyleSheet.absoluteFill, glowStyle]}>
            <Svg width={ring} height={ring}>
              <Defs>
                <RadialGradient id="breathGlow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor={warm} stopOpacity={0.32} />
                  <Stop offset="0.6" stopColor={warm} stopOpacity={0.12} />
                  <Stop offset="1" stopColor={warm} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx={ring / 2} cy={ring / 2} r={ring / 2} fill="url(#breathGlow)" />
            </Svg>
          </Animated.View>
          <Animated.View
            style={[
              { position: 'absolute', width: ring * 0.78, height: ring * 0.78, borderRadius: ring, borderWidth: 1.5, borderColor: warm, opacity: 0.45 },
              innerStyle,
            ]}
          />
          <Animated.View style={petStyle}>
            <ScreenPet size={Math.min(150, ring * 0.46)} warm={running} sleepy={phase === 'done'} interactive={!running} />
          </Animated.View>
        </View>

        <View style={[{ justifyContent: 'center', paddingHorizontal: 30, marginTop: 8 }, running ? { height: 120 } : { minHeight: 120 }]}>
          {running && cue ? (
            <Animated.View key={phase + round} entering={FadeIn.duration(500)} exiting={FadeOut.duration(300)} style={{ alignItems: 'center' }}>
              <Text style={[styles.cueKind, { color: warm }]}>{cueKind}</Text>
              <Text style={[styles.cue, { color: theme.ink }]}>{cue}</Text>
            </Animated.View>
          ) : phase === 'done' ? (
            <Animated.View entering={FadeIn.duration(600)} style={{ alignItems: 'center' }}>
              <Text style={[styles.cue, { color: theme.ink }]}>Amen.</Text>
              <Text style={[styles.doneMeta, { color: theme.inkSoft }]}>
                {round} {round === 1 ? 'breath' : 'breaths'} prayed
                {lifetime ? `. ${lifetime} in all, on this phone.` : '.'}
              </Text>
            </Animated.View>
          ) : (
            <Animated.View key={line.id} entering={FadeIn.duration(300)} style={{ alignItems: 'center' }}>
              <Text style={[styles.preview, short && styles.previewShort, { color: theme.ink }]}>{line.inhale}</Text>
              <Text style={[styles.preview, short && styles.previewShort, { color: theme.ink }]}>{line.exhale}</Text>
              <Text style={[styles.source, { color: theme.muted }]}>{line.source}</Text>
            </Animated.View>
          )}
        </View>
      </View>

      {!running ? (
        <View style={{ paddingHorizontal: 22, gap: 14 }}>
          <View style={styles.row}>
            <PressScale
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel={prayed ? 'Pray it again' : 'Another line'}
              onPress={() => {
                if (prayed) return start();
                setPhase('ready');
                if (onGiven) return setOwn(true);
                const next = stepOn(turn);
                setTurn(next);
                AsyncStorage.setItem(TURN_KEY, JSON.stringify(next)).catch(() => {});
              }}
              style={[styles.choice, { borderColor: theme.line, flex: 1 }]}>
              <Text style={[styles.choiceText, { color: theme.ink }]}>{prayed ? 'Pray it again' : 'Another line'}</Text>
            </PressScale>
          </View>
          <View style={styles.row}>
            {PACES.map(x => (
              <PressScale
                key={x.id}
                haptic="select"
                accessibilityRole="radio"
                accessibilityState={{ selected: pace === x.id }}
                onPress={() => setPace(x.id)}
                style={[styles.choice, { borderColor: pace === x.id ? warm : theme.line, flex: 1 }]}>
                <Text style={[styles.choiceText, { color: pace === x.id ? theme.ink : theme.inkSoft }]}>{x.label}</Text>
              </PressScale>
            ))}
            {ROUNDS.map(n => (
              <PressScale
                key={n}
                haptic="select"
                accessibilityRole="radio"
                accessibilityLabel={`${n} breaths`}
                accessibilityState={{ selected: rounds === n }}
                onPress={() => setRounds(n)}
                style={[styles.choice, { borderColor: rounds === n ? warm : theme.line, flex: 1 }]}>
                <Text style={[styles.choiceText, { color: rounds === n ? theme.ink : theme.inkSoft }]}>{n}</Text>
              </PressScale>
            ))}
          </View>
          <PressScale haptic={null} accessibilityRole="button" onPress={prayed ? () => router.back() : start} style={[styles.begin, { backgroundColor: theme.accent }]}>
            <Text style={[styles.beginText, { color: theme.accentInk }]}>{prayed ? 'Done' : phase === 'done' ? 'Pray it again' : 'Begin'}</Text>
          </PressScale>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 22 }}>
          <PressScale accessibilityRole="button" onPress={stop} style={[styles.choice, { borderColor: theme.line, alignSelf: 'center', paddingHorizontal: 28 }]}>
            <Text style={[styles.choiceText, { color: theme.inkSoft }]}>End here</Text>
          </PressScale>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 34, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, marginTop: 4 },
  count: { fontFamily: LF.semi, fontSize: 14 },
  cueKind: { fontFamily: LF.semi, fontSize: 13, letterSpacing: 1.2, marginBottom: 6 },
  cue: { fontFamily: LF.semi, fontSize: 26, lineHeight: 34, textAlign: 'center' },
  preview: { fontFamily: LF.medium, fontSize: 21, lineHeight: 29, textAlign: 'center' },
  previewShort: { fontSize: 17, lineHeight: 23 },
  source: { fontFamily: LF.medium, fontSize: 13, marginTop: 8 },
  doneMeta: { fontFamily: LF.medium, fontSize: 14, marginTop: 6, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 8 },
  choice: { borderWidth: 1, borderRadius: 14, paddingVertical: 11, alignItems: 'center' },
  choiceText: { fontFamily: LF.semi, fontSize: 14 },
  begin: { borderRadius: 999, paddingVertical: 17, alignItems: 'center' },
  beginText: { fontFamily: LF.semi, fontSize: 16 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
