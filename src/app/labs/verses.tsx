// Experiment: Hide it in your heart (flag verseMemory). A small game for memorizing verses. Words go missing from a
// verse; tap them back in, in order, from the tiles below. Each time you finish a verse, more words go missing next
// time, until you can write the whole thing from nothing. Your companion hops when you get one right. KJV, kept on
// this phone.

import AsyncStorage from '@react-native-async-storage/async-storage';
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

type Verse = { ref: string; text: string };
const VERSES: Verse[] = [
  { ref: 'Psalm 23:1', text: 'The LORD is my shepherd; I shall not want.' },
  { ref: 'Psalm 46:10', text: 'Be still, and know that I am God.' },
  { ref: '1 John 4:19', text: 'We love him, because he first loved us.' },
  { ref: 'Psalm 119:105', text: 'Thy word is a lamp unto my feet, and a light unto my path.' },
  { ref: 'Psalm 118:24', text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.' },
  { ref: 'Philippians 4:13', text: 'I can do all things through Christ which strengtheneth me.' },
  { ref: 'John 14:27', text: 'Peace I leave with you, my peace I give unto you.' },
  { ref: 'Proverbs 3:5', text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },
  { ref: 'Matthew 11:28', text: 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
  { ref: 'John 3:16', text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
];
const STAGES = 3; // after three clean rounds a verse is kept
const KEY = 'saint.labs.verses';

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
    const others = VERSES.filter(v => v !== verse).flatMap(v => words(v.text).map(bare)).filter(w => w.length > 3 && !needed.some(n => n.word === w));
    const decoys = [0, 1].map(k => ({ word: others[Math.floor(hash01(round * 3 + k * 11 + stage) * others.length)], key: `d${k}` }));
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

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => setProgress(savedCounts(parseSaved(v)))).catch(() => {});
  }, []);

  const save = (p: Record<string, number>) => {
    setProgress(p);
    AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => {});
  };

  const kept = VERSES.filter(v => (progress[v.ref] ?? 0) >= STAGES).length;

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
            setRound(r => r + 1);
            if (next >= STAGES && stage < STAGES) setPlaying(null);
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
    <LabPage title="Hide it in your heart" subtitle={`Learn a verse in three rounds, a few more words missing each time. ${kept} of ${VERSES.length} kept.`}>
      <ScrollView scrollEnabled={false} contentContainerStyle={{ paddingHorizontal: 22, marginTop: 18, gap: 10 }}>
        {VERSES.map((v, i) => {
          const s = progress[v.ref] ?? 0;
          return (
            <Animated.View key={v.ref} entering={FadeInDown.delay(i * 30).duration(240)}>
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
  secondaryText: { fontFamily: LF.semi, fontSize: 15 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
