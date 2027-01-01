// Going into a friend's room: four letters. They can be typed, in capitals or not, or the whole invitation can be pasted
// in and the code is found in it. With the fourth letter you are on your way, without pressing anything. Nobody is sent
// to another page while the room is looked for, or when there is none with that code: the letters stay where they are,
// each with the word it was read out with, so that the two of you can see which one is wrong.
//
// This is the one place in the party with a text field, and all it ever holds is a code.

import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, ZoomIn } from 'react-native-reanimated';

import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { mixColors, useTheme } from '@/components/saint/theme';
import { usePetProgress } from '@/lib/pet';
import { useSay } from '@/lib/say';

import { evenWidth } from '../../happened/words';
import { shakeHead } from '../../motion';
import { paintFor } from '../../paint';
import { Button, GF } from '../../ui';
import { SPOKEN } from '../letters';
import { Board, Clearing, WIDE } from './Clearing';
import { ScenePage, useRoomSize } from './RoomFrame';
import { Seat, seatAt } from './Seat';
import { CODE_LENGTH, noAnswer, noRoom, typing } from './words';

/** Long enough to see the last letter land. */
const LAND_MS = 320;
/** After this long the page says what may be the matter, and goes on looking. */
const SLOW_MS = 6000;
const GAP = 12;

export function JoinPage({
  looking,
  nobody,
  onCode,
  onStop,
  onBack,
}: {
  /** The room is being looked for. */
  looking: boolean;
  /** Nobody answers to this code. */
  nobody: string | null;
  onCode: (code: string) => void;
  /** They have thought better of the letters that are being looked for. */
  onStop: () => void;
  onBack: () => void;
}) {
  const { theme } = useTheme();
  const { width } = useRoomSize();
  const reduce = useReducedMotion();
  const [code, setCode] = useState('');
  const [stray, setStray] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const going = useRef<ReturnType<typeof setTimeout> | null>(null);
  const missed = nobody !== null && nobody === code;
  /** The letters that have been looked for that long. */
  const [slow, setSlow] = useState<string | null>(null);
  useEffect(() => {
    if (!looking) return;
    const t = setTimeout(() => setSlow(code), SLOW_MS);
    return () => clearTimeout(t);
  }, [looking, code]);
  const hint = looking ? (code && slow === code ? noAnswer(code) : 'Looking for your friend\u2019s room.') : stray ? `There is never ${'AEIO'.includes(stray) ? 'an' : 'a'} ${stray} in a code.` : missed ? noRoom(code) : null;
  useSay(hint);

  useEffect(
    () => () => {
      if (going.current) clearTimeout(going.current);
      // (an Android keyboard can outlive its page)
      Keyboard.dismiss();
    },
    [],
  );

  // "Not this one": the letters shake their heads, once for each time they were tried.
  const x = useSharedValue(0);
  useEffect(() => {
    if (!missed) return;
    authHaptic('error', false);
    if (!reduce) x.set(shakeHead());
  }, [missed, reduce, x]);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  const go = (whole: string) => {
    if (going.current) clearTimeout(going.current);
    onCode(whole);
  };
  const typed = (text: string) => {
    const next = typing(code, text, missed);
    setStray(next.stray);
    if (next.stray) authHaptic('error', false);
    if (next.code === code) return;
    if (looking) onStop();
    if (next.code.length > code.length) softHaptic();
    setCode(next.code);
    if (going.current) clearTimeout(going.current);
    if (next.code.length === CODE_LENGTH) going.current = setTimeout(() => go(next.code), LAND_MS);
  };

  const box = Math.min(76, (width - 8 - GAP * (CODE_LENGTH - 1)) / CODE_LENGTH);
  const size = { width: box, height: box * 1.16 };
  const said = hint ?? 'Type the four letters, or paste the whole message.';
  return (
    <ScenePage onBack={onBack} scene={at => <OnTheWay {...at} looking={looking} />}>
      <View style={styles.page}>
        <Animated.View style={[{ width: box * CODE_LENGTH + GAP * (CODE_LENGTH - 1), height: size.height }, shake]}>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ flexDirection: 'row', gap: GAP }}>
            {Array.from({ length: CODE_LENGTH }, (_, i) => {
              const next = focused && i === code.length;
              return (
                <View key={i} style={[styles.box, size, { backgroundColor: theme.surface, borderColor: next ? theme.accent : theme.line, borderWidth: next ? 2 : 1.5 }]}>
                  {code[i] ? <Letter key={code[i]} letter={code[i]} box={box} /> : null}
                </View>
              );
            })}
          </View>
          {/* The field itself lies over the boxes, with nothing to see in it: it takes the taps, and a long press to paste. */}
          <TextInput
            value={code}
            onChangeText={typed}
            onSubmitEditing={() => code.length === CODE_LENGTH && !looking && go(code)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoFocus
            submitBehavior="submit"
            autoCapitalize="characters"
            autoCorrect={false}
            spellCheck={false}
            autoComplete="off"
            importantForAutofill="no"
            keyboardType={Platform.OS === 'ios' ? 'ascii-capable' : 'default'}
            keyboardAppearance={theme.isDark ? 'dark' : 'light'}
            returnKeyType="go"
            caretHidden
            selectionColor="transparent"
            accessibilityLabel="Room code, four letters"
            accessibilityHint="You can paste the whole message"
            style={styles.field}
          />
        </Animated.View>
        <Text maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite" style={[styles.hint, { color: hint ? theme.ink : theme.inkSoft, maxWidth: evenWidth(said, 15.5, width - 8) }]}>{said}</Text>
        <Button label={looking ? 'One moment' : missed ? 'Try again' : 'Join'} disabled={looking || code.length < CODE_LENGTH} onPress={() => go(code)} style={styles.join} />
      </View>
    </ScenePage>
  );
}

/** A little piece of the same wood as the board it is read from, with its lower edge, and the word for the letter. */
function Letter({ letter, box }: { letter: string; box: number }) {
  const { theme } = useTheme();
  const p = paintFor(theme.isDark);
  const small = Math.max(12, box * 0.185);
  return (
    <Animated.View entering={ZoomIn.duration(160)} style={[styles.tile, { backgroundColor: p.boardShade }]}>
      <View style={[styles.face, { backgroundColor: p.board }]}>
        <Text allowFontScaling={false} style={[styles.letter, { color: p.boardInk, fontSize: box * 0.5, lineHeight: box * 0.58 }]}>{letter}</Text>
        <Text allowFontScaling={false} numberOfLines={1} style={[styles.spoken, { color: mixColors(p.boardInk, p.board, 0.18), fontSize: small, lineHeight: small * 1.25 }]}>{SPOKEN[letter] ?? ''}</Text>
      </View>
    </Animated.View>
  );
}

/** Your pal by the lake, looking for its friends. It hops when it has somewhere to go. */
function OnTheWay({ width, sky, looking }: { width: number; sky: number; looking: boolean }) {
  const { petId } = usePetProgress();
  const { clear } = useRoomSize();
  const k = width / WIDE;
  // the letters and the line under them have to stay above the keyboard, which takes about half of the phone
  const tall = Math.min(206, Math.max(160, (clear - 532) / k));
  const size = Math.min(90, tall - 92) * k;
  return (
    <Clearing width={width} sky={sky} tall={tall} horizon={Math.min(118, tall - 62)}>
      <Board width={width} sky={sky} words="Join a room" />
      <View style={{ position: 'absolute', left: width / 2 - size / 2, top: (tall - 24) * k - seatAt(size) }}>
        <Seat pal={petId} tint={0} size={size} arrive={160} cheer={looking ? 0 : undefined} animated />
      </View>
    </Clearing>
  );
}

const styles = StyleSheet.create({
  page: { alignItems: 'center', marginTop: 16 },
  box: { borderRadius: 18, overflow: 'hidden' },
  tile: { flex: 1, margin: -2, paddingBottom: 5 },
  face: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: GF.bold, textAlign: 'center' },
  spoken: { fontFamily: GF.semi, textAlign: 'center' },
  // (a solid outline of no width is none at all. Left to itself a browser draws its own round the field.)
  field: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, padding: 0, fontSize: 24, color: 'transparent', backgroundColor: 'transparent', textAlign: 'center', outlineStyle: 'solid', outlineWidth: 0 },
  hint: { fontFamily: GF.medium, fontSize: 15.5, lineHeight: 22, textAlign: 'center', marginTop: 14, minHeight: 44 },
  join: { alignSelf: 'stretch', marginTop: 10 },
});
