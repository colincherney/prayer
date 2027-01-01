// What is around the board: the bar with the clue being answered, the help that takes the keyboard's place for a moment,
// and all the clues in a list.

import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { CheckIcon, CloseIcon } from '@/components/saint/Icons';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { type Level, LEVEL_NAMES, LEVELS, Levels } from '../levels';
import { Button, GF } from '../ui';
import { type Clue, cluesOf, currentClue, finishedClues, isBegun, isDone, levelsFor, type Play, soFar } from './play';
import type { Tones } from './tones';

const WAY = { across: 'across', down: 'down' } as const;
/** "3 across". */
export const nameOf = (c: Clue): string => `${c.n} ${WAY[c.way]}`;
/** How a clue is read out: a blank in it is said as "blank", and then which of its letters are there already (soFar). */
export function spoken(c: Clue, there = ''): string {
  const clue = c.clue.replace(/_+/g, 'blank');
  return `${nameOf(c)}, ${c.answer.length} letters. ${clue}${there ? `${/[.?!]$/.test(clue) ? '' : '.'} So far: ${there}.` : ''}`;
}

function Chevron({ color, back }: { color: string; back?: boolean }) {
  return (
    <Svg width={11} height={18} viewBox="0 0 11 18">
      <Path d={back ? 'M9 2 L2.5 9 L9 16' : 'M2 2 L8.5 9 L2 16'} stroke={color} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/* ------------------------------ the clue ------------------------------ */

const LINES = 3;
/** The bar is as high as its longest clue needs, so that nothing moves from one clue to the next. */
export const barHeight = (small: boolean, fontScale: number): number => Math.round((small ? 17.5 : 21) * LINES * Math.min(fontScale, 1.2)) + 8;

/** The clue for the word that is washed on the board, in the same wash, and the ones before and after it. */
export function ClueBar({ play, clue, note, small, tones, onStep, onList }: { play: Play; clue: Clue; note: string | null; small: boolean; tones: Tones; onStep: (by: 1 | -1) => void; onList: () => void }) {
  const { fontScale } = useWindowDimensions();
  const arrow = (by: 1 | -1) => (
    <PressScale
      haptic="select"
      scaleTo={0.9}
      accessibilityRole="button"
      accessibilityLabel={by === 1 ? 'Next clue' : 'Clue before'}
      onPress={() => onStep(by)}
      style={[styles.arrow, { width: small ? 40 : 46 }]}>
      <Chevron color={tones.letter} back={by === -1} />
    </PressScale>
  );
  return (
    <View style={[styles.bar, { height: barHeight(small, fontScale), backgroundColor: tones.wash }]}>
      {arrow(-1)}
      <Pressable accessibilityRole="button" accessibilityLabel={note ?? spoken(clue, soFar(play, clue))} accessibilityHint="Shows all the clues" onPress={onList} style={styles.clue}>
        <Animated.View key={note ?? clue.i} entering={enterFade(160)} accessibilityLiveRegion="polite">
          <Text maxFontSizeMultiplier={1.2} numberOfLines={LINES} style={[styles.clueText, small && styles.clueSmall, { color: tones.letter }]}>
            {note ?? (
              <>
                <Text style={{ fontFamily: GF.bold }}>{nameOf(clue)}</Text>
                {`  ${clue.clue}`}
              </>
            )}
          </Text>
        </Animated.View>
      </Pressable>
      {arrow(1)}
    </View>
  );
}

/* ------------------------------ help ------------------------------ */

/** Three kinds of help, where the keyboard was, so that the board stays in sight while you choose. */
export function HelpPanel({ height, small, onCheck, onLetter, onWord, onClose }: { height: number; small: boolean; onCheck: () => void; onLetter: () => void; onWord: () => void; onClose: () => void }) {
  const { theme } = useTheme();
  const choice = (label: string, about: string, onPress: () => void) => (
    <PressScale
      haptic="select"
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={about}
      onPress={onPress}
      style={[styles.help, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={[styles.helpLabel, small && { fontSize: 15 }, { color: theme.ink }]}>{label}</Text>
      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.helpAbout, small && { fontSize: 11.5 }, { color: theme.inkSoft }]}>{about}</Text>
    </PressScale>
  );
  return (
    <Animated.View entering={enterFade(180)} style={[styles.helps, { height }]}>
      <View style={styles.helpRow}>
        {choice('Show this letter', 'Just the one', onLetter)}
        {choice('Show this word', 'The whole of it', onWord)}
      </View>
      <View style={styles.helpRow}>
        {choice('Check', 'Marks what isn\u2019t right', onCheck)}
        {choice('Never mind', 'Back to the keyboard', onClose)}
      </View>
    </Animated.View>
  );
}

/* ------------------------------ how hard ------------------------------ */

// (all three about as long, so that the page does not move from one to the next)
const SAYS: Readonly<Record<Level, string>> = {
  easy: 'The first letters are in. Wrong ones are marked.',
  medium: 'Right words settle into place, and there is help.',
  hard: 'No help, and not a word until it is full.',
};

/**
 * The line under the title: which one this is, and how hard. Tapping it opens the choice. (The number is here and not in
 * the title, which has the desk beside it: "Crossword 365" would lie across the inkpot.)
 * `still`: the puzzle is done, and there is nothing left to choose.
 */
export function LevelWord({ number, level, open, still, small, onPress }: { number: number | null; level: Level; open: boolean; still: boolean; small: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  const words = [number === null ? '' : `Number ${number}`, still && level === 'medium' ? '' : LEVEL_NAMES[level]].filter(Boolean).join(', ');
  // (the line keeps its place even when it has nothing to say, or the board would jump)
  const line = <Text maxFontSizeMultiplier={small ? 1 : 1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.level, small && styles.levelSmall, { color: theme.inkSoft }]}>{words || ' '}</Text>;
  if (still) return <View style={styles.levelRow}>{line}</View>;
  return (
    <PressScale
      haptic="select"
      hitSlop={small ? { top: 26, bottom: 4, right: 12 } : { top: 12, bottom: 10, left: 12, right: 24 }}
      accessibilityRole="button"
      accessibilityLabel={`${words}. Change how hard it is`}
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      style={styles.levelRow}>
      {line}
      <Svg width={10} height={7} viewBox="0 0 10 7">
        <Path d={open ? 'M1.2 5.5 L5 1.5 L8.800 5.5' : 'M1.2 1.5 L5 5.5 L8.800 1.5'} stroke={theme.inkSoft} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </PressScale>
  );
}

/** Easy, Medium and Hard, where the clue and the keyboard were. The board stays in sight, so what each one does to it can be seen. */
export function LevelPanel({ play, height, onPick, onClose }: { play: Play; height: number; onPick: (next: Level) => void; onClose: () => void }) {
  const can = levelsFor(play);
  return (
    <Animated.View entering={enterFade(180)} style={[styles.levels, { height }]}>
      <Levels game="crossword" level={play.level} onPick={onPick} says={SAYS} off={LEVELS.filter(l => !can.includes(l))} />
      <Button label={isBegun(play) ? 'Carry on' : 'Play'} game="crossword" onPress={onClose} />
    </Animated.View>
  );
}

/* ------------------------------ all the clues ------------------------------ */

export function ListIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      <Path d="M7.5 4.5 H17 M7.5 10 H17 M7.5 15.5 H17 M3 4.5 H3.2 M3 10 H3.2 M3 15.5 H3.2" stroke={color} strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

/** Every clue, with what is written for it so far. Tapping one goes to it. */
export function ClueList({
  play,
  tones,
  onPick,
  onClose,
  onSwap,
}: {
  play: Play;
  tones: Tones;
  onPick: (clue: Clue) => void;
  onClose: () => void;
  /** Only for an extra puzzle: another one instead of it. */
  onSwap?: () => void;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const finished = finishedClues(play);
  const current = isDone(play) ? -1 : currentClue(play).i;
  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.scrim}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close the clues" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: theme.bg }]}>
          <View style={styles.sheetHead}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.sheetTitle, { color: theme.ink }]}>All the clues</Text>
            <PressScale accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[styles.close, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <CloseIcon size={15} color={theme.ink} />
            </PressScale>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: insets.bottom + 20 }}>
            {(['across', 'down'] as const).map(way => (
              <View key={way} style={{ marginBottom: 14 }}>
                <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.way, { color: tones.ink }]}>{way === 'across' ? 'Across' : 'Down'}</Text>
                {cluesOf(play.cross)
                  .filter(c => c.way === way)
                  .map(c => {
                    const done = finished.has(c.i);
                    const so = c.squares.map(at => play.letters[at]).join('');
                    return (
                      <PressScale
                        key={c.i}
                        haptic="select"
                        scaleTo={0.985}
                        accessibilityRole="button"
                        accessibilityLabel={done ? `${spoken(c)}. Done: ${c.answer.toLowerCase()}` : spoken(c, soFar(play, c))}
                        accessibilityState={{ selected: c.i === current }}
                        onPress={() => onPick(c)}
                        style={[styles.row, c.i === current && { backgroundColor: tones.wash }]}>
                        <Text maxFontSizeMultiplier={1.3} style={[styles.rowNumber, { color: theme.ink }]}>{c.n}</Text>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text maxFontSizeMultiplier={1.3} style={[styles.rowClue, { color: done ? theme.inkSoft : theme.ink }]}>{c.clue}</Text>
                          <Text maxFontSizeMultiplier={1.2} style={[styles.soFar, { color: done ? tones.settledLetter : theme.inkSoft }]}>{so.replace(/ /g, '\u00B7')}</Text>
                        </View>
                        {done ? <CheckIcon size={16} color={tones.ink} /> : null}
                      </PressScale>
                    );
                  })}
              </View>
            ))}
            {onSwap ? <Button kind="quiet" label="A different puzzle" onPress={onSwap} style={{ marginHorizontal: 8, marginTop: 2 }} /> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bar: { marginHorizontal: 8, borderRadius: 16, flexDirection: 'row', alignItems: 'stretch' },
  arrow: { alignItems: 'center', justifyContent: 'center' },
  clue: { flex: 1, justifyContent: 'center' },
  clueText: { fontFamily: GF.medium, fontSize: 16.5, lineHeight: 21 },
  clueSmall: { fontSize: 14, lineHeight: 17.5 },
  helps: { gap: 8, paddingHorizontal: 8 },
  helpRow: { flex: 1, flexDirection: 'row', gap: 8 },
  help: { flex: 1, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  helpLabel: { fontFamily: GF.semi, fontSize: 16.5 },
  helpAbout: { fontFamily: GF.medium, fontSize: 13, marginTop: 1 },
  levelRow: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  level: { flexShrink: 1, fontFamily: GF.semi, fontSize: 15, lineHeight: 21 },
  levelSmall: { fontSize: 13, lineHeight: 17 },
  levels: { justifyContent: 'center', gap: 14, paddingHorizontal: 16 },
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '86%', borderTopLeftRadius: 26, borderTopRightRadius: 26, width: '100%', maxWidth: 560, alignSelf: 'center' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 14, paddingTop: 14, paddingBottom: 6 },
  sheetTitle: { fontFamily: GF.semi, fontSize: 24, lineHeight: 32 },
  close: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  way: { fontFamily: GF.semi, fontSize: 18, lineHeight: 26, marginHorizontal: 8, marginBottom: 2 },
  row: { minHeight: 48, borderRadius: 14, paddingHorizontal: 8, paddingVertical: 7, flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowNumber: { fontFamily: GF.bold, fontSize: 16, lineHeight: 22, width: 22, textAlign: 'right', alignSelf: 'flex-start' },
  rowClue: { fontFamily: GF.medium, fontSize: 16, lineHeight: 22 },
  soFar: { fontFamily: GF.semi, fontSize: 13.5, lineHeight: 18, letterSpacing: 2 },
});
