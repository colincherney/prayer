// The little keyboard under the word games. The phone's own is never used: it would cover half the puzzle, suggest the
// answer, and look different on every phone.

import React, { useEffect, useRef } from 'react';
import { type GestureResponderEvent, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';

import { GF } from './ui';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/** How long after a finger has left a key its `onPress` can still come. (A browser sends its click a moment later.) */
const PRESS_FOLLOWS_MS = 400;

/** Where the finger is. (A browser says it of each finger, and not of the touch itself.) */
function where({ nativeEvent: n }: GestureResponderEvent): { x: number; y: number } {
  const { pageX: x, pageY: y } = n.changedTouches?.[0] ?? n;
  return { x, y };
}

/** How a key is painted once something is known about its letter. `say` is read out after the letter. */
export type KeyMark = { bg: string; ink: string; say: string };

export function Keys({
  onLetter,
  onDelete,
  onEnter,
  enterLabel = 'Enter',
  enterReady,
  marks,
  disabled,
}: {
  /** A lower-case letter. */
  onLetter: (letter: string) => void;
  onDelete: () => void;
  /** Left out: there is no enter key (a crossword has nothing to send). */
  onEnter?: () => void;
  enterLabel?: string;
  /** Lights the enter key up once there is something to send: a child who has typed five letters can't know what comes next. */
  enterReady?: { bg: string; ink: string };
  marks?: Record<string, KeyMark | undefined>;
  disabled?: boolean;
}) {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const gap = width < 360 ? 4 : 5;
  const key = Math.min(40, (Math.min(width, 480) - 16 - gap * 9) / 10);
  const tall = height < 620 ? 42 : 50;

  // On the web, a real keyboard works too.
  useEffect(() => {
    if (Platform.OS !== 'web' || disabled) return;
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) onLetter(e.key.toLowerCase());
      else if (e.key === 'Backspace') onDelete();
      else if (e.key === 'Enter' && onEnter) {
        e.preventDefault();
        onEnter();
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [onLetter, onDelete, onEnter, disabled]);

  // A letter comes as soon as a finger lands on its key, not when it leaves: who types with two thumbs puts the second one down
  // before the first is up, and React Native gives `onPress` to one finger at a time, so that letter would be lost. The
  // `onPress` is there for VoiceOver and for a mouse, which do not touch. One that comes after a touch is that same tap.
  // `lifted`: this key waits until the finger leaves it, and a finger that slid away or swiped the page back does nothing.
  // Android has only `onPress`: there a second finger's touch is told to the key under the first, which would write it twice.
  const touched = useRef(new Map<string, ReturnType<typeof setTimeout> | null>());
  const landed = useRef({ x: 0, y: 0 });
  const tap = (name: string, f: () => void, lifted = false) => {
    const go = () => {
      softHaptic();
      f();
    };
    if (Platform.OS === 'android') return { onPress: go };
    const gone = () => {
      const was = touched.current.get(name);
      if (was) clearTimeout(was);
      touched.current.set(name, setTimeout(() => touched.current.delete(name), PRESS_FOLLOWS_MS));
    };
    return {
      onTouchStart: (e: GestureResponderEvent) => {
        if (disabled) return;
        const was = touched.current.get(name);
        if (was) clearTimeout(was);
        touched.current.set(name, null);
        if (lifted) landed.current = where(e);
        else go();
      },
      onTouchEnd: (e: GestureResponderEvent) => {
        const on = touched.current.get(name) === null;
        gone();
        if (!lifted || !on || disabled) return;
        const { x, y } = where(e);
        if (Math.hypot(x - landed.current.x, y - landed.current.y) < tall) go();
      },
      onTouchCancel: gone,
      onPress: () => {
        if (!touched.current.has(name)) go();
      },
    };
  };
  return (
    <View style={{ gap: gap + 3, alignItems: 'center' }} accessibilityLabel="Keyboard">
      {ROWS.map((row, i) => (
        <View key={row} style={{ flexDirection: 'row', gap }}>
          {i === 2 && onEnter ? (
            <PressScale
              haptic={null}
              scaleTo={0.94}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={enterLabel}
              {...tap('enter', onEnter, true)}
              style={[styles.key, { width: key * 1.5 + gap / 2, height: tall, backgroundColor: enterReady?.bg ?? theme.ink }]}>
              <Text allowFontScaling={false} style={[styles.word, { color: enterReady?.ink ?? theme.bg }]}>{enterLabel}</Text>
            </PressScale>
          ) : null}
          {[...row].map(letter => {
            const mark = marks?.[letter];
            return (
              <PressScale
                key={letter}
                haptic={null}
                scaleTo={0.9}
                disabled={disabled}
                accessibilityRole="button"
                accessibilityLabel={mark ? `${letter}, ${mark.say}` : letter}
                {...tap(letter, () => onLetter(letter))}
                style={[styles.key, { width: key, height: tall, backgroundColor: mark?.bg ?? theme.surface, borderColor: mark ? 'transparent' : theme.line, borderWidth: StyleSheet.hairlineWidth }]}>
                <Text allowFontScaling={false} style={[styles.letter, { color: mark?.ink ?? theme.ink }]}>{letter.toUpperCase()}</Text>
              </PressScale>
            );
          })}
          {i === 2 ? (
            <PressScale
              haptic={null}
              scaleTo={0.9}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel="Delete"
              {...tap('delete', onDelete)}
              style={[styles.key, { width: onEnter ? key * 1.5 + gap / 2 : key * 1.5, height: tall, backgroundColor: theme.surface, borderColor: theme.line, borderWidth: StyleSheet.hairlineWidth }]}>
              <Svg width={22} height={22} viewBox="0 0 24 24">
                <Path d="M8.5 5.5 H20 V18.5 H8.5 L3 12 Z M11 9 L17 15 M17 9 L11 15" fill="none" stroke={theme.ink} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
              </Svg>
            </PressScale>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  key: { borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: GF.semi, fontSize: 18 },
  word: { fontFamily: GF.semi, fontSize: 13.5 },
});
