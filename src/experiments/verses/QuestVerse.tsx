// The verse of the day on the Quests page: today's verse from "Hide it in your heart", how far you have got with
// it, and a button that opens the game on it. Drawn to sit with the quest cards above it.
// It reads what the game keeps on the phone each time the Quests page comes back into view, so a round just played
// shows at once. It gives no XP: quests are counted by the server, and this is kept on the phone only.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Pressable } from '@/components/saint/HapticPressable';
import { FONTS, useTheme } from '@/components/saint/theme';
import { parseSaved, savedCounts } from '@/experiments/saved';
import { readTurn, turnToday } from '@/experiments/verses/pick';
import { PROGRESS_KEY, readMark, STAGES, TODAY_KEY, TURN_KEY, verseOfDay, type Verse } from '@/experiments/verses/today';
import { router } from '@/lib/nav';
import { localDay } from '@/lib/quests';

type Shown = { verse: Verse; rounds: number; begun: boolean };

export function QuestVerse() {
  const { theme } = useTheme();
  const [shown, setShown] = useState<Shown | null>(null);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      const today = localDay();
      Promise.all([AsyncStorage.getItem(TURN_KEY), AsyncStorage.getItem(PROGRESS_KEY), AsyncStorage.getItem(TODAY_KEY)])
        .then(([turnRaw, progressRaw, markRaw]) => {
          if (!live) return;
          // The same step the game takes on opening today, and saved the same way. Without saving it, someone who
          // reads the verse here each day and never opens the game would be shown the second day's verse for ever.
          const saved = readTurn(parseSaved(turnRaw));
          const turn = turnToday(saved, today);
          if (turn !== saved) AsyncStorage.setItem(TURN_KEY, JSON.stringify(turn)).catch(() => {});
          setShown(verseOfDay(turn, savedCounts(parseSaved(progressRaw)), readMark(parseSaved(markRaw), today)));
        })
        .catch(() => {});
      return () => {
        live = false;
      };
    }, []),
  );

  if (!shown) return null;
  const { verse, rounds, begun } = shown;
  const kept = rounds >= STAGES;
  const label = kept ? 'Kept' : begun ? 'Keep going' : 'Learn it';

  return (
    <View style={{ marginTop: 28 }}>
      <Text style={[styles.section, { color: theme.ink }]}>TODAY&apos;S VERSE</Text>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: kept ? theme.line : theme.accent }]}>
        <View style={[styles.iconTile, { backgroundColor: theme.accent + '22' }]}>
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path d="M12 20.5 C6 15.6 3.5 12.6 3.5 9.4 A4.4 4.4 0 0 1 12 7.6 A4.4 4.4 0 0 1 20.5 9.4 C20.5 12.6 18 15.6 12 20.5 Z" fill="none" stroke={theme.accent} strokeWidth={1.8} strokeLinejoin="round" />
            <Path d="M9 10.5 H15 M9 13.2 H13.4" stroke={theme.accent} strokeWidth={1.6} strokeLinecap="round" />
          </Svg>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          <Text style={[styles.title, { color: theme.ink }]}>{verse.text}</Text>
          <Text style={[styles.ref, { color: theme.muted }]}>{verse.ref}</Text>
          <Text style={[styles.desc, { color: theme.inkSoft }]}>
            {kept ? 'Hidden in your heart. A new verse comes tomorrow.' : 'Hide it in your heart: learn it in three short rounds.'}
          </Text>
          <View style={styles.foot}>
            <View style={{ flexDirection: 'row', gap: 5 }} accessible accessibilityLabel={`${rounds} of ${STAGES} rounds done`}>
              {Array.from({ length: STAGES }, (_, k) => (
                <View key={k} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: k < rounds ? theme.accent : theme.line }} />
              ))}
            </View>
            <Pressable
              onPress={() => router.push({ pathname: '/labs/verses', params: { learn: verse.ref } })}
              accessibilityRole="button"
              accessibilityLabel={`${label}: ${verse.ref}`}
              style={({ pressed }) => [
                styles.btn,
                kept ? { backgroundColor: 'rgba(143,198,169,0.2)' } : { backgroundColor: theme.accent },
                pressed && { transform: [{ scale: 0.95 }] },
              ]}>
              <Text style={[styles.btnText, { color: kept ? '#4F9C7A' : theme.accentInk }]}>{label}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

// The same measures as the quest cards on the page (src/app/quests.tsx).
const styles = StyleSheet.create({
  section: { fontFamily: FONTS.bodySemi, fontSize: 12, letterSpacing: 2 },
  card: { marginTop: 14, flexDirection: 'row', gap: 14, padding: 16, borderRadius: 22, borderWidth: 1.5 },
  iconTile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: FONTS.display, fontSize: 17, lineHeight: 23 },
  ref: { fontFamily: FONTS.display, fontSize: 12 },
  desc: { fontFamily: FONTS.body, fontSize: 12.5, lineHeight: 18 },
  foot: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  btn: { minHeight: 44, minWidth: 96, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: FONTS.bodySemi, fontSize: 13 },
});
