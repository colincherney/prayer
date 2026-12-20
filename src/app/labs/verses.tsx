// Experiment: Hide it in your heart (flag verseMemory). A small game for memorizing verses. Words go missing from a
// verse; tap them back in, in order, from the tiles below. Each time you finish a verse, more words go missing next
// time, until you can write the whole thing from nothing. Your companion hops when you get one right. KJV, kept on
// this phone.
//
// The verses are the short ones in the verse bank (src/experiments/verses/bank.ts, over four hundred). You are offered
// one new verse at a time: a different one each day, and "A different verse" goes on to the next. The whole bank
// goes by before a verse is offered twice, and a verse you have started or kept is never offered as new.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';

import { ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { hash01 } from '@/experiments/candles/service';
import { parseSaved, savedCounts } from '@/experiments/saved';
import { LabPage, LF } from '@/experiments/ui';
import { readTurn, stepOn, turnToday, type Turn } from '@/experiments/verses/pick';
// Which verse is offered, and the keys it is kept under, are shared with the Quests page (verses/today.ts).
import { offered, PROGRESS_KEY as KEY, STAGES, TODAY_KEY, TURN_KEY, VERSES, type Verse } from '@/experiments/verses/today';
import { router } from '@/lib/nav';
import { localDay } from '@/lib/quests';
import { happyMoment } from '@/lib/review';

const AT = new Map(VERSES.map((v, i) => [v.ref, i]));

const words = (t: string) => t.split(' ');
const bare = (w: string) => w.replace(/[^A-Za-z']/g, '').toLowerCase();

/** Which word positions are blank at this stage: a third, two thirds, then all of them. */
function blanksFor(v: Verse, stage: number, round: number): number[] {
  const ws = words(v.text);
  const share = [0.34, 0.67, 1][Math.min(stage, 2)];
  const order = ws.map((_, i) => i).sort((a, b) => hash01(a * 7.3 + round * 1.1) - hash01(b * 7.3 + round * 1.1));
  return order.slice(0, Math.max(1, Math.round(ws.length * share))).sort((a, b) => a - b);
}

function Tile({ word, onPress, used }: { word: string; onPress: () => boolean; used: boolean }) {
  const { theme } = useTheme();
  const shake = useSharedValue(0);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: shake.get() }] }));
  if (used) return <View style={[styles.tile, { borderColor: 'transparent', opacity: 0 }]}><Text style={styles.tileText}>{word}</Text></View>;
  return (
    <Animated.View style={style}>
      <PressScale
        haptic={null}
        accessibilityRole="button"
        accessibilityLabel={word}
        onPress={() => {
          if (!onPress()) {
            authHaptic('error');
            shake.set(withSequence(withTiming(-7, { duration: 50 }), withTiming(7, { duration: 60 }), withTiming(-4, { duration: 60 }), withTiming(0, { duration: 60 })));
          }
        }}
        style={[styles.tile, { borderColor: theme.line, backgroundColor: theme.surface }]}>
        <Text style={[styles.tileText, { color: theme.ink }]}>{word}</Text>
      </PressScale>
    </Animated.View>
  );
}

function Game({ verse, stage, round, onDone }: { verse: Verse; stage: number; round: number; onDone: (clean: boolean) => void }) {
  const { theme } = useTheme();
  const ws = words(verse.text);
  const blanks = useMemo(() => blanksFor(verse, stage, round), [verse, stage, round]);
  const [filled, setFilled] = useState(0);
  const [misses, setMisses] = useState(0);
  const [hop, setHop] = useState(0);

  // The missing words plus two decoys from other verses, shuffled.
  const tiles = useMemo(() => {
    const needed = blanks.map(i => ({ word: bare(ws[i]), key: `n${i}` }));
    const at = AT.get(verse.ref) ?? 0;
    const near = [1, 2, 3, 4, 5, 6].map(k => VERSES[(at + k * 37) % VERSES.length]).filter(v => v.ref !== verse.ref);
    const others = near.flatMap(v => words(v.text).map(bare)).filter(w => w.length > 3 && !needed.some(n => n.word === w));
    const decoys = (others.length ? [0, 1] : []).map(k => ({ word: others[Math.floor(hash01(round * 3 + k * 11 + stage) * others.length)], key: `d${k}` }));
    return [...needed, ...decoys].sort((a, b) => hash01(a.key.length * 13 + a.word.length * 3.1 + round) - hash01(b.key.length * 13 + b.word.length * 3.1 + round));
  }, [blanks, ws, verse, round, stage]);
  const [used, setUsed] = useState<Set<string>>(new Set());

  const done = filled >= blanks.length;

  const tryTile = (key: string, word: string): boolean => {
    if (done) return true;
    const want = bare(ws[blanks[filled]]);
    if (word !== want) {
      setMisses(m => m + 1);
      return false;
    }
    softHaptic();
    setUsed(u => new Set(u).add(key));
    setHop(h => h + 1);
    const n = filled + 1;
    setFilled(n);
    if (n >= blanks.length) {
      prayerHaptic(false);
      setTimeout(() => onDone(misses === 0), 1100);
    }
    return true;
  };

  return (
    <View style={{ paddingHorizontal: 22 }}>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <ScreenPet size={86} hop={hop} watching={!done} interactive />
      </View>
      <View style={[styles.verseCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={styles.verse}>
          {ws.map((w, i) => {
            const bi = blanks.indexOf(i);
            if (bi === -1) return <Text key={i} style={[styles.word, { color: theme.ink }]}>{w}</Text>;
            if (bi < filled) {
              return (
                <Animated.Text key={i} entering={ZoomIn.springify().damping(12)} style={[styles.word, { color: theme.accent }]}>
                  {w}
                </Animated.Text>
              );
            }
            const current = bi === filled;
            return (
              <View key={i} style={[styles.blank, { borderBottomColor: current ? theme.accent : theme.line, width: Math.max(28, bare(w).length * 10) }]} />
            );
          })}
        </View>
        <Text style={[styles.ref, { color: theme.muted }]}>{verse.ref}</Text>
      </View>
      {done ? (
        <Animated.Text entering={FadeIn.duration(300)} style={[styles.cheer, { color: theme.ink }]}>
          {misses === 0 ? 'Every word.' : 'There it is.'}
        </Animated.Text>
      ) : (
        <View style={styles.tiles}>
          {tiles.map(t => (
            <Tile key={t.key} word={t.word} used={used.has(t.key)} onPress={() => tryTile(t.key, t.word)} />
          ))}
        </View>
      )}
    </View>
  );
}

export default function VerseMemory() {
  const { theme } = useTheme();
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [playing, setPlaying] = useState<Verse | null>(null);
  const [round, setRound] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  // Coming from the Quests page's verse of the day, the game opens straight on that verse, once how far you had
  // got with it has been read.
  const learn = useLocalSearchParams<{ learn?: string }>()?.learn;
  useEffect(() => {
    const asked = learn ? VERSES.find(v => v.ref === learn) : undefined;
    if (!asked) return;
    let live = true;
    AsyncStorage.getItem(KEY)
      .then(v => {
        if (!live) return;
        setProgress(savedCounts(parseSaved(v)));
        setPlaying(asked);
      })
      .catch(() => live && setPlaying(asked));
    return () => {
      live = false;
    };
  }, [learn]);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => setProgress(savedCounts(parseSaved(v)))).catch(() => {});
    // where this phone has got to in the bank: a new day moves on by one
    const today = localDay();
    AsyncStorage.getItem(TURN_KEY)
      .then(v => {
        const now = turnToday(readTurn(parseSaved(v)), today);
        setTurn(now);
        AsyncStorage.setItem(TURN_KEY, JSON.stringify(now)).catch(() => {});
      })
      .catch(() => setTurn(turnToday(null, today)));
  }, []);

  const save = (p: Record<string, number>) => {
    setProgress(p);
    AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {});
  };

  const started = VERSES.filter(v => (progress[v.ref] ?? 0) > 0);
  const learning = started.filter(v => progress[v.ref] < STAGES);
  const keptList = started.filter(v => progress[v.ref] >= STAGES);
  const kept = keptList.length;
  const fresh = turn ? offered(turn, progress) : null;

  if (playing) {
    const stage = progress[playing.ref] ?? 0;
    return (
      <LabPage title={playing.ref} subtitle={stage >= STAGES ? 'Kept. Say it from memory once more.' : `Round ${Math.min(stage, STAGES - 1) + 1} of ${STAGES}. Tap the missing words in order.`}>
        <Game
          key={`${playing.ref}${round}`}
          verse={playing}
          stage={stage}
          round={round}
          onDone={clean => {
            // A clean round moves the verse on; any round with a slip stays at the same stage.
            const next = clean ? Math.min(STAGES, stage + 1) : stage;
            save({ ...progress, [playing.ref]: next });
            // for the Quests page: which verse was worked on today, and how far it got
            AsyncStorage.setItem(TODAY_KEY, JSON.stringify({ day: localDay(), ref: playing.ref, rounds: next })).catch(() => {});
            setRound(r => r + 1);
            if (next >= STAGES && stage < STAGES) {
              setPlaying(null);
              // a verse learned is a good moment: the App Store review box may be asked for (src/lib/review.ts)
              happyMoment();
            }
          }}
        />
        <View style={{ paddingHorizontal: 22, marginTop: 26 }}>
          <PressScale accessibilityRole="button" onPress={() => setPlaying(null)} style={[styles.secondary, { borderColor: theme.line }]}>
            <Text style={[styles.secondaryText, { color: theme.inkSoft }]}>All verses</Text>
          </PressScale>
        </View>
      </LabPage>
    );
  }

  return (
    <LabPage title="Hide it in your heart" subtitle={`Learn a verse in three rounds, a few more words missing each time. ${kept} kept so far, out of ${VERSES.length}.`}>
      <ScrollView scrollEnabled={false} contentContainerStyle={{ paddingHorizontal: 22, marginTop: 18, gap: 10 }}>
        {fresh ? (
          <Animated.View key={fresh.ref} entering={FadeIn.duration(240)} style={[styles.fresh, { backgroundColor: theme.surface, borderColor: theme.accent }]}>
            <Text style={[styles.label, { color: theme.accent }]}>A NEW VERSE</Text>
            <Text style={[styles.freshText, { color: theme.ink }]}>{fresh.text}</Text>
            <Text style={[styles.ref, { color: theme.muted, marginTop: 10 }]}>{fresh.ref}</Text>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <PressScale
                accessibilityRole="button"
                accessibilityLabel={`Learn ${fresh.ref}`}
                onPress={() => setPlaying(fresh)}
                style={[styles.primary, { backgroundColor: theme.accent }]}>
                <Text style={[styles.primaryText, { color: theme.bg }]}>Learn it</Text>
              </PressScale>
              <PressScale
                haptic="select"
                accessibilityRole="button"
                accessibilityLabel="A different verse"
                onPress={() => {
                  if (!turn) return;
                  const next = stepOn(turn);
                  setTurn(next);
                  AsyncStorage.setItem(TURN_KEY, JSON.stringify(next)).catch(() => {});
                }}
                style={[styles.secondary, { borderColor: theme.line, flex: 1 }]}>
                <Text style={[styles.secondaryText, { color: theme.inkSoft }]}>A different verse</Text>
              </PressScale>
            </View>
          </Animated.View>
        ) : null}
        {[
          { title: 'Still learning', list: learning },
          { title: 'Kept', list: keptList },
        ].map(group =>
          group.list.length ? (
            <View key={group.title} style={{ gap: 10, marginTop: 12 }}>
              <Text style={[styles.label, { color: theme.muted }]}>{group.title.toUpperCase()}</Text>
              {group.list.map((v, i) => {
                const s = progress[v.ref] ?? 0;
                return (
                  <Animated.View key={v.ref} entering={FadeInDown.delay(Math.min(i, 8) * 30).duration(240)}>
                    <PressScale
                      accessibilityRole="button"
                      accessibilityLabel={`${v.ref}, ${s >= STAGES ? 'kept' : `${s} of ${STAGES} rounds`}`}
                      onPress={() => setPlaying(v)}
                      style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.rowRef, { color: theme.ink }]}>{v.ref}</Text>
                        <Text numberOfLines={1} style={[styles.rowText, { color: theme.inkSoft }]}>
                          {s >= STAGES ? v.text : `${words(v.text).slice(0, 3).join(' ')} …`}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 4 }}>
                        {Array.from({ length: STAGES }, (_, k) => (
                          <View key={k} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: k < s ? theme.accent : theme.line }} />
                        ))}
                      </View>
                    </PressScale>
                  </Animated.View>
                );
              })}
            </View>
          ) : null,
        )}
        <PressScale
          haptic="select"
          accessibilityRole="link"
          accessibilityLabel="Today’s quests"
          onPress={() => router.push('/quests')}
          style={[styles.row, { backgroundColor: 'transparent', borderColor: theme.line, marginTop: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowRef, { color: theme.ink }]}>Today’s quests</Text>
            <Text style={[styles.rowText, { color: theme.inkSoft }]}>Your verse of the day waits there too.</Text>
          </View>
        </PressScale>
      </ScrollView>
    </LabPage>
  );
}

const styles = StyleSheet.create({
  verseCard: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 20, marginTop: 8 },
  verse: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 7, rowGap: 10, alignItems: 'flex-end' },
  word: { fontFamily: LF.medium, fontSize: 20, lineHeight: 28 },
  blank: { height: 26, borderBottomWidth: 2 },
  ref: { fontFamily: LF.semi, fontSize: 13, marginTop: 14 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 20, justifyContent: 'center' },
  tile: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  tileText: { fontFamily: LF.semi, fontSize: 16 },
  cheer: { fontFamily: LF.semi, fontSize: 22, textAlign: 'center', marginTop: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16 },
  rowRef: { fontFamily: LF.semi, fontSize: 16 },
  rowText: { fontFamily: LF.medium, fontSize: 13.5, marginTop: 3 },
  secondary: { borderWidth: 1, borderRadius: 999, paddingVertical: 13, alignItems: 'center' },
  primary: { borderRadius: 999, paddingVertical: 13, paddingHorizontal: 22, alignItems: 'center' },
  primaryText: { fontFamily: LF.semi, fontSize: 15 },
  fresh: { borderRadius: 22, borderWidth: 1.5, padding: 20 },
  freshText: { fontFamily: LF.medium, fontSize: 18, lineHeight: 26, marginTop: 8 },
  label: { fontFamily: LF.semi, fontSize: 11.5, letterSpacing: 1.2 },
  secondaryText: { fontFamily: LF.semi, fontSize: 15 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
