// Experiment: Slow reading (flag slowReading). One short passage a day, read the old way (lectio divina), in four
// steps: read it twice, tap the line that stays with you, say something back to God about it, then rest a minute
// by the candle. The words you kept are saved on this phone and listed under today's passage.
// The passage is read from the app's own Bible, in the version chosen there. If it cannot be loaded you are asked to
// open your own Bible instead, and the four steps still work.
// It can also be opened with the verse of a game that was just finished ("Pray with this verse", src/games/After.tsx).
// That one is read in the words the game had, so nothing is loaded, and "Another passage" goes back to the day's own.
// Which passage, how verses become lines, and what is kept: src/experiments/reading/lectio.ts.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { ReadingDesk, RestCandle } from '@/experiments/reading/art';
import { dayLabel, keep, type Kept, KEPT_KEY, type Line, linesOf, passageAt, PASSAGES, readKeptWords, REST_SECONDS, SAID_MAX, STEPS, type Verse, wordsKept } from '@/experiments/reading/lectio';
import { readTurn, stepOn, turnIndex, turnToday, type Turn } from '@/experiments/verses/pick';
import { parseSaved } from '@/experiments/saved';
import { BackButton, LF, MusicButton, useLabFonts } from '@/experiments/ui';
import { markPrayed, verseFor } from '@/games/prayed';
import { fetchBiblePassages } from '@/lib/biblePassages';
import { parseBibleReference } from '@/lib/bibleReferences';
import { bibleVersionName, useBibleVersion } from '@/lib/bibleVersion';
import { router } from '@/lib/nav';
import { localDay } from '@/lib/quests';

const AWAKE = 'slow-reading';
/** How many lines can be kept from one reading. */
const MAX_LINES = 2;

/** The one thing to do next. */
function Primary({ label, onPress, off = false }: { label: string; onPress: () => void; off?: boolean }) {
  const { theme } = useTheme();
  return (
    <PressScale accessibilityRole="button" accessibilityState={{ disabled: off }} disabled={off} onPress={onPress} style={[styles.button, { backgroundColor: theme.accent, opacity: off ? 0.4 : 1 }]}>
      <Text style={[styles.buttonText, { color: theme.accentInk }]}>{label}</Text>
    </PressScale>
  );
}

/** Something else you could do instead, as plain underlined words. */
function Plain({ label, onPress }: { label: string; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={8} style={styles.plain}>
      <Text style={[styles.plainText, { color: theme.ink }]}>{label}</Text>
    </Pressable>
  );
}

/** Where this phone has got to in the passages (src/experiments/verses/pick.ts). */
const TURN_KEY = 'saint.labs.reading.turn';

export default function SlowReading() {
  const fonts = useLabFonts();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const [chosen] = useBibleVersion();
  const asked = useLocalSearchParams<{ verse?: string }>()?.verse;
  const [given] = useState(() => verseFor(asked));
  const [dayOwn, setDayOwn] = useState(false); // back on the page's own passages
  const onGiven = given && !dayOwn ? given : null;
  // a game's verse is in the King James words
  const version = onGiven ? 'KJV' : chosen;
  const [day] = useState(() => localDay(new Date()));
  const [kept, setKept] = useState<Kept[] | null>(null);
  const [skip, setSkip] = useState(0);
  // Where this phone is in the passages: an order of its own, one step a day, none twice until all have come.
  const [turn, setTurn] = useState<Turn | null>(null);
  // -1 is the page you arrive on; 0 to 3 are the four steps; 4 is the end.
  const [step, setStep] = useState(-1);
  // What came back for one request. Anything asked for since then counts as still loading.
  const [loaded, setLoaded] = useState<{ key: string; verses: Verse[] | null } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [own, setOwn] = useState('');
  const [said, setSaid] = useState('');
  const [left, setLeft] = useState(REST_SECONDS);
  const page = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const passage = onGiven ? { ref: onGiven.ref, about: 'The verse from your Manna.' } : turn ? PASSAGES[turnIndex(turn, PASSAGES.length)] : passageAt(day);
  const ready = !!turn && !onGiven;
  const request = `${passage.ref}|${version}|${attempt}`;
  const verses = onGiven ? [{ number: parseBibleReference(onGiven.ref)?.firstVerse ?? 1, text: onGiven.text }] : loaded && loaded.key === request ? loaded.verses : null;
  const failed = !!loaded && loaded.key === request && !loaded.verses;

  useEffect(() => {
    AsyncStorage.getItem(KEPT_KEY)
      .then(v => setKept(readKeptWords(parseSaved(v))))
      .catch(() => setKept([]));
  }, []);

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(TURN_KEY)
      .then(v => {
        if (!live) return;
        const now = turnToday(readTurn(parseSaved(v)), day);
        setTurn(now);
        AsyncStorage.setItem(TURN_KEY, JSON.stringify(now)).catch(() => {});
      })
      .catch(() => live && setTurn(turnToday(null, day)));
    return () => {
      live = false;
    };
  }, [day]);

  // The words of the passage, from the app's Bible.
  useEffect(() => {
    if (!ready) return;
    const stop = new AbortController();
    let live = true;
    fetchBiblePassages([passage.ref], stop.signal, { version })
      .then(chapters => {
        if (!live) return;
        const found = chapters.flatMap(c => c.data.filter(v => v.inReading).map(v => ({ number: v.number, text: v.text })));
        setLoaded({ key: request, verses: found.length ? found : null });
      })
      .catch(() => {
        if (live) setLoaded({ key: request, verses: null });
      });
    return () => {
      live = false;
      stop.abort();
    };
  }, [ready, passage.ref, version, request]);

  // The minute of rest: the screen stays on, and the ring closes a second at a time.
  useEffect(() => {
    if (step !== 3) return;
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    const timer = setInterval(() => setLeft(n => (n > 0 ? n - 1 : 0)), 1000);
    return () => {
      clearInterval(timer);
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, [step]);
  const rested = left === 0;
  useEffect(() => {
    if (rested) prayerHaptic();
  }, [rested]);

  if (!fonts || !turn) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;

  const lines: Line[] = verses ? linesOf(verses) : [];
  const words = verses ? wordsKept(lines, picked) : own.trim();
  const today = kept ? kept.find(k => k.day === day && k.ref === passage.ref) : undefined;
  const thisYear = Number(day.slice(0, 4));

  const top = () => page.current?.scrollTo({ y: 0, animated: false });
  const goTo = (next: number) => {
    Keyboard.dismiss();
    setStep(next);
    top();
  };
  const begin = () => {
    softHaptic();
    setPicked([]);
    setOwn('');
    setSaid('');
    setLeft(REST_SECONDS);
    goTo(0);
  };
  const another = () => {
    softHaptic();
    if (onGiven) return setDayOwn(true);
    setSkip(n => n + 1);
    // the next one in this phone's order, and it stays moved on: tomorrow brings the one after
    const next = stepOn(turn);
    setTurn(next);
    AsyncStorage.setItem(TURN_KEY, JSON.stringify(next)).catch(() => {});
  };
  const pick = (key: string) => {
    softHaptic();
    setPicked(now => (now.includes(key) ? now.filter(k => k !== key) : [...now, key].slice(-MAX_LINES)));
  };
  /** After the answer: keep the words now, so nothing is lost if the minute of rest is cut short. */
  const amen = () => {
    prayerHaptic();
    const next = keep(kept ?? [], { day, ref: passage.ref, words, said });
    setKept(next);
    AsyncStorage.setItem(KEPT_KEY, JSON.stringify(next)).catch(() => {});
    if (onGiven) markPrayed(onGiven.ref);
    setLeft(REST_SECONDS);
    goTo(3);
  };
  const back = () => {
    if (step <= -1 || step >= 4) router.back();
    else goTo(step - 1);
  };

  const soft = theme.inkSoft;
  /** The passage as it is printed: verse numbers small, the words large. Or what to do when it could not be loaded. */
  const text = failed ? (
    <View style={[styles.note, { borderColor: theme.line, backgroundColor: theme.surface }]}>
      <Text style={[styles.noteText, { color: theme.ink }]}>The passage could not be loaded just now. Open your own Bible to {passage.ref} and read it there. The steps here still work.</Text>
      <Plain label="Try again" onPress={() => setAttempt(n => n + 1)} />
    </View>
  ) : verses ? (
    <Text style={[styles.scripture, { color: theme.ink }]}>
      {verses.map(v => (
        <Text key={v.number}>
          <Text style={[styles.verseNo, { color: theme.muted }]}>{v.number} </Text>
          {v.text.trim()}{' '}
        </Text>
      ))}
    </Text>
  ) : (
    <View style={styles.loading}>
      <ActivityIndicator color={theme.muted} />
    </View>
  );

  let body: React.ReactNode;
  if (step === -1) {
    body = (
      <>
        <View style={{ alignItems: 'center', marginTop: 6 }}>
          <ReadingDesk width={Math.min(W - 80, 300)} gold={!!today} />
        </View>
        <Text style={[styles.small, { color: soft, marginTop: 18 }]}>{onGiven ? 'Your verse' : skip ? 'Another passage' : 'Today’s passage'}</Text>
        <Text accessibilityRole="header" style={[styles.ref, { color: theme.ink }]}>{passage.ref}</Text>
        <Text style={[styles.about, { color: soft }]}>{passage.about}</Text>
        {today ? (
          <View style={[styles.note, { borderColor: theme.line, backgroundColor: theme.surface, marginTop: 16 }]}>
            <Text style={[styles.small, { color: soft }]}>You read this today and kept</Text>
            <Text style={[styles.keptWords, { color: theme.ink, marginTop: 4 }]}>{today.words}</Text>
          </View>
        ) : null}
        <View style={{ marginTop: 22, gap: 6 }}>
          <Primary label={today ? 'Read it again' : 'Begin'} onPress={begin} />
          <Plain label="Another passage" onPress={another} />
        </View>
        <Text style={[styles.how, { color: soft }]}>Four steps, about five minutes: read it twice, tap the line that stays with you, say something back to God, then rest.</Text>
        {kept && kept.length ? (
          <View style={{ marginTop: 30 }}>
            <Text accessibilityRole="header" style={[styles.listTitle, { color: theme.ink }]}>Words you have kept</Text>
            {kept.slice(0, 30).map(k => (
              <View key={`${k.day}|${k.ref}`} style={[styles.keptRow, { borderColor: theme.line }]}>
                <Text style={[styles.keptWords, { color: theme.ink }]}>{k.words}</Text>
                <Text style={[styles.small, { color: soft, marginTop: 3 }]}>{k.ref}, {dayLabel(k.day, thisYear)}</Text>
                {k.said ? <Text style={[styles.keptSaid, { color: soft }]}>{k.said}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}
      </>
    );
  } else if (step >= 4) {
    body = (
      <Animated.View entering={FadeIn.duration(400)} style={{ alignItems: 'center', marginTop: 20 }}>
        <ReadingDesk width={Math.min(W - 100, 260)} gold />
        <Text accessibilityRole="header" style={[styles.ref, { color: theme.ink, marginTop: 22, textAlign: 'center' }]}>Carry it with you</Text>
        <Text style={[styles.keptWords, { color: theme.ink, textAlign: 'center', marginTop: 12, fontSize: 21, lineHeight: 30 }]}>{words}</Text>
        <Text style={[styles.small, { color: soft, marginTop: 8 }]}>{passage.ref}</Text>
        <View style={{ alignSelf: 'stretch', marginTop: 28, gap: 6 }}>
          <Primary label="Done" onPress={() => router.back()} />
          <Plain label="See the words you have kept" onPress={() => goTo(-1)} />
        </View>
      </Animated.View>
    );
  } else {
    const s = STEPS[step];
    body = (
      <>
        <View accessibilityRole="progressbar" accessibilityLabel={`Step ${step + 1} of 4: ${s.name}`} style={styles.steps}>
          {STEPS.map((x, i) => (
            <View key={x.id} style={{ flex: 1 }}>
              <View style={[styles.stepLine, { backgroundColor: i <= step ? theme.accent : theme.line }]} />
              <Text numberOfLines={1} style={[styles.stepName, { color: i === step ? theme.ink : theme.muted, fontFamily: i === step ? LF.bold : LF.medium }]}>{x.name}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.ask, { color: theme.ink }]}>{s.ask}</Text>
        <Text style={[styles.small, { color: soft, marginTop: 6 }]}>{passage.ref}{verses ? `, ${bibleVersionName(version)}` : ''}</Text>

        {s.id === 'read' ? (
          <>
            <View style={{ marginTop: 18 }}>{text}</View>
            <View style={{ marginTop: 26 }}><Primary label={s.next} off={!verses && !failed} onPress={() => { softHaptic(); goTo(1); }} /></View>
          </>
        ) : null}

        {s.id === 'notice' ? (
          <>
            {verses ? (
              <View style={{ marginTop: 16, gap: 8 }}>
                {lines.map(l => {
                  const on = picked.includes(l.key);
                  return (
                    <Pressable
                      key={l.key}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={l.text}
                      onPress={() => pick(l.key)}
                      style={[styles.line, { borderColor: on ? theme.accent : theme.line, backgroundColor: on ? theme.accentSoft : theme.surface }]}>
                      <Text style={[styles.lineText, { color: theme.ink, fontFamily: on ? LF.semi : LF.medium }]}>{l.text}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <View style={{ marginTop: 16 }}>
                <Text style={[styles.small, { color: soft, marginBottom: 8 }]}>Write the words that stayed with you.</Text>
                <TextInput
                  accessibilityLabel="The words that stayed with you"
                  value={own}
                  onChangeText={t => setOwn(t.slice(0, 200))}
                  placeholder="A line, or a few words"
                  placeholderTextColor={theme.muted}
                  multiline
                  style={[styles.input, { color: theme.ink, borderColor: theme.line, backgroundColor: theme.surface, minHeight: 84 }]}
                />
              </View>
            )}
            <View style={{ marginTop: 22 }}><Primary label={s.next} off={!words} onPress={() => { softHaptic(); goTo(2); }} /></View>
          </>
        ) : null}

        {s.id === 'answer' ? (
          <>
            <Text style={[styles.keptWords, { color: theme.ink, marginTop: 18, fontSize: 21, lineHeight: 30 }]}>{words}</Text>
            <TextInput
              accessibilityLabel="What you say back to God"
              value={said}
              onChangeText={t => setSaid(t.slice(0, SAID_MAX))}
              placeholder="Lord, …"
              placeholderTextColor={theme.muted}
              multiline
              style={[styles.input, { color: theme.ink, borderColor: theme.line, backgroundColor: theme.surface, minHeight: 120, marginTop: 18 }]}
            />
            <Text style={[styles.small, { color: soft, marginTop: 8 }]}>Stays on this phone. You can leave it empty and only say it.</Text>
            <View style={{ marginTop: 22 }}><Primary label={s.next} onPress={amen} /></View>
          </>
        ) : null}

        {s.id === 'rest' ? (
          <View style={{ alignItems: 'center', marginTop: 22 }}>
            <RestCandle size={Math.min(W - 120, 220)} pct={1 - left / REST_SECONDS} ring={theme.accent} track={theme.line} />
            <Text style={[styles.keptWords, { color: theme.ink, textAlign: 'center', marginTop: 18, fontSize: 20, lineHeight: 29 }]}>{words}</Text>
            {rested ? (
              <Text accessibilityLiveRegion="polite" style={[styles.small, { color: soft, marginTop: 10 }]}>The minute is up. Stay as long as you like.</Text>
            ) : (
              <Text style={[styles.small, { color: soft, marginTop: 10 }]}>{left} seconds</Text>
            )}
            <View style={{ alignSelf: 'stretch', marginTop: 24 }}><Primary label={s.next} onPress={() => { softHaptic(); goTo(4); }} /></View>
          </View>
        ) : null}
      </>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <ScrollView ref={page} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40 }}>
        <View style={styles.topRow}>
          <BackButton onPress={back} />
          <MusicButton screen="reading" />
        </View>
        {step === -1 ? (
          <>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>Slow reading</Text>
            <Text style={[styles.about, { color: soft }]}>One short passage, read the old way.</Text>
          </>
        ) : null}
        {body}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  topRow: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  title: { fontFamily: LF.semi, fontSize: 30, lineHeight: 38, letterSpacing: -0.4 },
  small: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19 },
  ref: { fontFamily: LF.semi, fontSize: 26, lineHeight: 33, letterSpacing: -0.3, marginTop: 2 },
  about: { fontFamily: LF.medium, fontSize: 15.5, lineHeight: 22, marginTop: 3 },
  how: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20, marginTop: 16 },
  button: { height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  buttonText: { fontFamily: LF.semi, fontSize: 16.5 },
  plain: { height: 46, alignItems: 'center', justifyContent: 'center' },
  plainText: { fontFamily: LF.semi, fontSize: 15, textDecorationLine: 'underline' },
  note: { borderWidth: 1, borderRadius: 16, padding: 14 },
  noteText: { fontFamily: LF.medium, fontSize: 15.5, lineHeight: 23 },
  loading: { height: 120, alignItems: 'center', justifyContent: 'center' },
  scripture: { fontFamily: LF.medium, fontSize: 20, lineHeight: 33 },
  verseNo: { fontFamily: LF.semi, fontSize: 12.5 },
  steps: { flexDirection: 'row', gap: 6, marginTop: 4 },
  stepLine: { height: 3, borderRadius: 2 },
  stepName: { fontSize: 13, lineHeight: 18, marginTop: 6 },
  ask: { fontFamily: LF.semi, fontSize: 20, lineHeight: 28, marginTop: 20 },
  line: { borderWidth: 1.5, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 },
  lineText: { fontSize: 18, lineHeight: 26 },
  input: { fontFamily: LF.medium, fontSize: 17, lineHeight: 25, borderWidth: 1, borderRadius: 14, padding: 14, textAlignVertical: 'top' },
  listTitle: { fontFamily: LF.semi, fontSize: 20, lineHeight: 27, marginBottom: 4 },
  keptRow: { borderTopWidth: 1, paddingVertical: 14 },
  keptWords: { fontFamily: LF.semi, fontSize: 17.5, lineHeight: 25 },
  keptSaid: { fontFamily: LF.medium, fontSize: 14.5, lineHeight: 21, marginTop: 6 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
