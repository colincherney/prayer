// The six rows of letters. Once a word has been sent its tiles turn over one after another; a row shakes when what is
// typed can't be sent; and the winning row does a little wave. Each row is drawn again only when something in it changes.

import React, { memo, useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { SPRING_LAND } from '@/components/saint/motion';

import { EACH, FLIP, shakeHead, swell } from '../motion';
import { GF } from '../ui';
import { type Look } from './look';
import { LETTERS, type Mark, sayRow, score, TRIES } from './rules';

/** How long a whole row takes to turn over. */
export const ROW_TURNS = EACH * (LETTERS - 1) + FLIP.duration;
/** How long after the first letter of the winning row each of the others jumps, and when the last one does. */
const JUMP = 80;
export const LAST_JUMP = JUMP * (LETTERS - 1);

/**
 * One tile lying still: an empty place, a letter not sent yet, or a marked one. A letter in its place has a rim round it
 * like a wafer's, and one that belongs somewhere else has a dot under it, so they can be told apart without the colours.
 */
export function Face({ letter, mark, size, look }: { letter: string; mark?: Mark; size: number; look: Look }) {
  const paint = mark ? look.tile[mark] : null;
  const font = size * 0.53;
  const inset = Math.max(2, Math.round(size * 0.06));
  const dot = Math.max(3, Math.round(size * 0.1));
  const radius = size * 0.25;
  return (
    <View
      style={[
        styles.face,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: paint?.bg ?? look.blank,
          borderColor: paint ? (paint.edge ?? paint.bg) : letter ? look.typed : look.edge,
          borderWidth: paint ? 1 : 1.5,
        },
      ]}>
      {mark === 'right' ? <View style={[styles.rim, { borderWidth: size < 30 ? 1 : 1.5, top: inset, bottom: inset, left: inset, right: inset, borderRadius: Math.max(1, radius - inset) }]} /> : null}
      {/* Playfair's capitals sit a little low in their line, and a dot needs room under them. */}
      <Text allowFontScaling={false} style={[styles.letter, { fontSize: font, marginBottom: font * (mark === 'near' ? 0.3 : 0.12), color: paint?.ink ?? look.ink }]}>
        {letter.toUpperCase()}
      </Text>
      {mark === 'near' ? <View style={{ position: 'absolute', bottom: size * 0.1, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: paint?.ink }} /> : null}
    </View>
  );
}

const Tile = memo(function Tile({
  letter,
  mark,
  at,
  size,
  look,
  turning,
  wave,
  isGiven,
  nod,
}: {
  letter: string;
  mark?: Mark;
  at: number;
  size: number;
  look: Look;
  turning: boolean;
  wave: boolean;
  /** Put there by Easy: in gold before the word is sent. */
  isGiven: boolean;
  /** It nods each time this goes up: its letter was typed although it is there already. */
  nod: number;
}) {
  const reduce = useReducedMotion();
  const turn = useSharedValue(0); // 0: as it was typed. 1: turned over.
  const bump = useSharedValue(1);
  const lift = useSharedValue(0);
  const before = useRef(letter);

  // a letter lands with a small bump
  useEffect(() => {
    if (letter && letter !== before.current && !mark && !reduce) bump.set(withSequence(withTiming(1.1, { duration: 50 }), withTiming(1, { duration: 120 })));
    before.current = letter;
  }, [letter, mark, reduce, bump]);
  useEffect(() => {
    if (nod && !reduce) bump.set(swell());
  }, [nod, reduce, bump]);
  useEffect(() => {
    if (turning) turn.set(withDelay(at * EACH, withTiming(1, FLIP)));
  }, [turning, at, turn]);
  useEffect(() => {
    if (wave && !reduce) lift.set(withDelay(at * JUMP, withSequence(withTiming(-size * 0.2, { duration: 150, easing: Easing.out(Easing.quad) }), withSpring(0, SPRING_LAND))));
  }, [wave, reduce, at, size, lift]);

  const body = useAnimatedStyle(() => {
    const t = turning ? turn.get() : 0;
    return { transform: [{ perspective: 500 }, { translateY: lift.get() }, { rotateX: `${t < 0.5 ? t * 180 : (1 - t) * 180}deg` }, { scale: bump.get() }] };
  });
  const front = useAnimatedStyle(() => ({ opacity: turn.get() < 0.5 ? 1 : 0 }));
  const back = useAnimatedStyle(() => ({ opacity: turn.get() < 0.5 ? 0 : 1 }));

  return (
    <Animated.View style={[{ width: size, height: size }, body]}>
      {turning ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, front]}>
            <Face letter={letter} mark={isGiven ? 'right' : undefined} size={size} look={look} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, back]}>
            <Face letter={letter} mark={mark} size={size} look={look} />
          </Animated.View>
        </>
      ) : (
        <Face letter={letter} mark={mark ?? (isGiven ? 'right' : undefined)} size={size} look={look} />
      )}
    </Animated.View>
  );
});

/** One row of five. */
export const Row = memo(function Row({
  at,
  letters,
  answer,
  turning,
  wave = false,
  shake = 0,
  isGiven = false,
  nod = 0,
  quiet = false,
  size,
  gap,
  look,
}: {
  at: number;
  letters: string;
  /** The day's word once this row has been sent, or '' before. */
  answer: string;
  turning: boolean;
  wave?: boolean;
  /** Shakes each time this goes up. */
  shake?: number;
  /** Its first letter was given (Easy), and nods each time `nod` goes up. */
  isGiven?: boolean;
  nod?: number;
  /** A row that has not been reached: nothing to read out. */
  quiet?: boolean;
  size: number;
  gap: number;
  look: Look;
}) {
  const reduce = useReducedMotion();
  const x = useSharedValue(0);
  const shaken = useRef(shake);
  useEffect(() => {
    if (shake === shaken.current) return;
    shaken.current = shake;
    if (!shake || reduce) return;
    x.set(shakeHead());
  }, [shake, reduce, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const marks = answer ? score(letters, answer) : null;
  const own = isGiven ? letters.slice(1) : letters;
  const there = isGiven && letters ? `${letters[0].toUpperCase()} is the first letter. ` : '';
  const said = marks ? sayRow(letters, answer) : `${there}${own ? `${[...own.toUpperCase()].join(' ')}.` : 'Nothing typed yet.'}`;
  return (
    <Animated.View
      accessible={!quiet}
      accessibilityElementsHidden={quiet}
      importantForAccessibility={quiet ? 'no-hide-descendants' : 'yes'}
      accessibilityRole="text"
      accessibilityLabel={`Try ${at + 1} of ${TRIES}. ${said}`}
      style={[{ flexDirection: 'row', gap }, style]}>
      {Array.from({ length: LETTERS }, (_, i) => (
        <Tile key={i} at={i} letter={letters[i] ?? ''} mark={marks?.[i]} size={size} look={look} turning={turning} wave={wave} isGiven={isGiven && i === 0 && !!letters} nod={i === 0 ? nod : 0} />
      ))}
    </Animated.View>
  );
});

export function Board({
  rows,
  now,
  isGiven,
  nod,
  answer,
  turning,
  wave,
  shake,
  size,
  gap,
  look,
}: {
  rows: readonly string[];
  /** The row being typed. */
  now: string;
  /** Whether each row begins with a letter that was given. */
  isGiven: boolean;
  /** Goes up when that letter is typed although it is there. */
  nod: number;
  answer: string;
  /** The row that is turning over just now. */
  turning: number | null;
  /** The row that is right, once it has turned. */
  wave: number | null;
  shake: { row: number; times: number };
  size: number;
  gap: number;
  look: Look;
}) {
  return (
    <View style={{ gap, alignItems: 'center' }}>
      {Array.from({ length: TRIES }, (_, i) => (
        <Row
          key={i}
          at={i}
          letters={rows[i] ?? (i === rows.length ? now : '')}
          isGiven={isGiven}
          nod={i === rows.length ? nod : 0}
          answer={i < rows.length ? answer : ''}
          turning={turning === i}
          wave={wave === i}
          shake={shake.row === i ? shake.times : 0}
          quiet={i > rows.length}
          size={size}
          gap={gap}
          look={look}
        />
      ))}
    </View>
  );
}

/** The guesses again, small, on the page that shows the verse. */
export function SmallBoard({ rows, answer, size, gap = 4, look }: { rows: readonly string[]; answer: string; size: number; gap?: number; look: Look }) {
  return (
    <View style={{ gap }}>
      {rows.map((row, i) => (
        <View key={i} accessible accessibilityRole="text" accessibilityLabel={`Try ${i + 1}. ${sayRow(row, answer)}`} style={{ flexDirection: 'row', gap }}>
          {score(row, answer).map((mark, k) => (
            <Face key={k} letter={row[k]} mark={mark} size={size} look={look} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center' },
  rim: { position: 'absolute', borderColor: 'rgba(255,248,226,0.62)' },
  letter: { fontFamily: GF.bold, includeFontPadding: false, textAlign: 'center' },
});
