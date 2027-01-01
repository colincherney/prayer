// Today's Manna on the Quests page: how far you have got with the day's five-letter word, and a button that opens the
// game on it. Once it is over, the verse the word came from. Drawn to sit with the quest cards above it.
// It reads what the game keeps on the phone each time the Quests page comes back into view, so a word just finished
// shows at once. It gives no XP: quests are counted by the server, and this is kept on the phone only.
// (The name is from before: this was the verse of the day from "Hide it in your heart", which now looks after its own
// turn. Showing it here as well would have given the day's word away.)

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { laidOver, readable } from '@/components/saint/contrast';
import { Pressable } from '@/components/saint/HapticPressable';
import { FONTS, useTheme } from '@/components/saint/theme';
import { parseSaved } from '@/experiments/saved';
import { cardWords, isOver, KEEP, readRound, type Round, TRIES } from '@/games/manna/rules';
import { router } from '@/lib/nav';
import { localDay } from '@/lib/quests';

/** The button once the word is over: the green of a finished quest, and that green as ink, deep enough to be read on it. */
const DONE = { wash: 'rgba(143,198,169,0.2)', ink: '#4F9C7A' } as const;

/** The verse with the day's word in bold. */
function Lit({ text, word, color }: { text: string; word: string; color: string }) {
  return text.split(/([A-Za-z]+(?:\u2019[a-z]+)?)/).map((part, i) =>
    part.toLowerCase() === word ? <Text key={i} style={{ fontFamily: FONTS.bodyBold, color }}>{part}</Text> : part,
  );
}

export function QuestVerse() {
  const { theme } = useTheme();
  // null: today's word has not been begun. undefined: not read yet.
  const [round, setRound] = useState<Round | null | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      let live = true;
      const today = localDay();
      AsyncStorage.getItem(KEEP.today)
        .then(raw => {
          if (!live) return;
          const kept = readRound(parseSaved(raw));
          setRound(kept?.day === today ? kept : null);
        })
        .catch(() => live && setRound(null));
      return () => {
        live = false;
      };
    }, []),
  );

  if (round === undefined) return null;
  const used = round?.rows.length ?? 0;
  const over = round ? isOver(round) : false;
  const { line, button, marks } = cardWords(round);

  return (
    <View style={{ marginTop: 28 }}>
      <Text accessibilityRole="header" style={[styles.section, { color: theme.ink }]}>TODAY&apos;S MANNA</Text>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: over ? theme.line : theme.accent }]}>
        <View style={[styles.iconTile, { backgroundColor: theme.accent + '22' }]}>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d="M3.5 11.5 H20.5 L18.9 18.6 A2 2 0 0 1 17 20 H7 A2 2 0 0 1 5.1 18.6 Z" fill="none" stroke={theme.accent} strokeWidth={1.8} strokeLinejoin="round" />
            <Path d="M9.4 14.4 V17.2 M14.6 14.4 V17.2" stroke={theme.accent} strokeWidth={1.6} strokeLinecap="round" />
            <Circle cx={8.2} cy={7.6} r={1.5} fill={theme.accent} />
            <Circle cx={12.4} cy={4.6} r={1.5} fill={theme.accent} />
            <Circle cx={15.8} cy={8} r={1.5} fill={theme.accent} />
          </Svg>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
          {over && round ? (
            <>
              <Text style={[styles.title, { color: theme.ink }]}>
                <Lit text={round.item.text} word={round.item.word} color={theme.accent} />
              </Text>
              <Text style={[styles.ref, { color: theme.muted }]}>{round.item.ref}</Text>
            </>
          ) : (
            <Text style={[styles.title, { color: theme.ink }]}>{line}</Text>
          )}
          <View style={styles.foot}>
            <View style={{ flexDirection: 'row', gap: 4 }} accessible accessibilityLabel={marks}>
              {Array.from({ length: TRIES }, (_, k) => (
                <View key={k} style={[styles.mark, { backgroundColor: k < used ? theme.accent : theme.line }]} />
              ))}
            </View>
            <Pressable
              onPress={() => router.push('/games/manna')}
              accessibilityRole="button"
              accessibilityLabel={`${button}: today’s Manna`}
              style={({ pressed }) => [
                styles.btn,
                { backgroundColor: over ? DONE.wash : theme.accent },
                pressed && { transform: [{ scale: 0.95 }] },
              ]}>
              <Text style={[styles.btnText, { color: over ? readable(DONE.ink, theme.ink, [laidOver(DONE.wash, theme.surface)]) : theme.accentInk }]}>{button}</Text>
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
  foot: { marginTop: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  mark: { width: 10, height: 10, borderRadius: 3 },
  btn: { minHeight: 44, minWidth: 96, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: FONTS.bodySemi, fontSize: 13 },
});
