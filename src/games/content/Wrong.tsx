// "Something wrong?": a quiet line under a puzzle, for somebody who sees a mistake in it. One tap, no form, and nobody can
// see who it was. The puzzle is gone from this phone from the next round on, and for everybody when three people say the
// same (see public.report_puzzle() in the migration). Show it only where canSayWrong() says so: the puzzles that come with
// the app are put right with the app.

import { useState } from 'react';
import { type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native';

import { PressScale } from '@/components/saint/GroupKit';

import type { Items, Kind } from '../types';
import { GF } from '../ui';
import { sayWrong } from './store';

const THANKS = 'Thank you. We’ll look at it.';

export function Wrong<K extends Kind>({ kind, item, color, style }: { kind: K; item: Items[K]; color: string; style?: StyleProp<ViewStyle> }) {
  const [said, setSaid] = useState(false);
  return (
    <PressScale
      haptic="select"
      disabled={said}
      accessibilityRole="button"
      accessibilityLabel={said ? THANKS : 'Something wrong? Tell us with one tap.'}
      onPress={() => {
        setSaid(true);
        void sayWrong(kind, item);
      }}
      style={[styles.line, style]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.words, { color, textDecorationLine: said ? 'none' : 'underline' }]}>{said ? THANKS : 'Something wrong?'}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  line: { minHeight: 44, minWidth: 44, paddingHorizontal: 14, justifyContent: 'center' },
  words: { fontFamily: GF.medium, fontSize: 13.5, lineHeight: 19, textAlign: 'center' },
});
