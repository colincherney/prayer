// When you are not in a room, or not yet: still looking, nobody is in it, no place left, or the room has gone.
// A word on the board, one plain sentence, and the button that helps.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import { evenWidth, linesAt } from '../../happened/words';
import { Button, GF } from '../../ui';
import { Gathering } from './Gathering';
import { belowStatus } from './place';
import { ScenePage, useRoomSize } from './RoomFrame';
import { BOARD, troubleWords, type Trouble } from './words';

/** When there is no fire to be seen. */
const OUT: readonly Trouble[] = ['lost', 'closed', 'offline', 'shut'];
/** Most rooms are open within a second. */
const SLOW_MS = 4000;

export function StatusPage({
  what,
  code,
  onMain,
  onOther,
  onBack,
}: {
  what: Trouble;
  /** The code that was looked for. Null for somebody who was opening a room of their own. */
  code: string | null;
  /** The big button: look again, or start a room. Left out while still looking. */
  onMain?: { label: string; press: () => void };
  onOther: { label: string; press: () => void };
  onBack: () => void;
}) {
  const { theme } = useTheme();
  const { width, big } = useRoomSize();
  // what has been up for so long that it needs another word
  const [slow, setSlow] = useState<Trouble | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setSlow(what), SLOW_MS);
    return () => clearTimeout(t);
  }, [what]);
  const say = troubleWords(what, code, slow === what);
  useSay(say);
  const letters = 21 * Math.min(big, 1.4);
  return (
    <ScenePage
      onBack={onBack}
      scene={size => <Gathering {...size} below={belowStatus(big, linesAt(say, letters, width - 20))} words={BOARD[what]} out={OUT.includes(what)} full={what === 'full'} />}
      footer={
        <View style={{ gap: 6 }}>
          {onMain ? <Button label={onMain.label} onPress={onMain.press} /> : null}
          <Button label={onOther.label} kind={onMain ? 'plain' : 'quiet'} onPress={onOther.press} />
        </View>
      }>
      <Animated.View key={what} entering={enterFade(260)} style={styles.middle}>
        <Text maxFontSizeMultiplier={1.4} accessibilityLiveRegion="polite" style={[styles.say, { color: theme.ink, maxWidth: evenWidth(say, letters, width - 20) }]}>{say}</Text>
      </Animated.View>
    </ScenePage>
  );
}

const styles = StyleSheet.create({
  middle: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 20, paddingHorizontal: 10 },
  say: { fontFamily: GF.semi, fontSize: 21, lineHeight: 30, textAlign: 'center' },
});
