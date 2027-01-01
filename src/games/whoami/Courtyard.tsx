// The picture behind it all: a courtyard with an arch, and a curtain in it. When somebody is named, the curtain opens just
// as the cloth comes off them, the lanterns are lit, and the cat on the wall wakes up to see who it is.

import React, { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { EASE_OUT } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';

import { WhoAmIScene } from '../scenes/WhoAmIScene';
import { FACE_MS } from './Stage';

/** `settled`: the last page is there, and only the newer of the two pictures is still needed. */
export const Courtyard = memo(function Courtyard({ top, height, won, settled }: { top: number; height: number; won: boolean; settled: boolean }) {
  const { theme } = useTheme();
  // (a page opened on somebody already named has the curtain open from the start)
  const [opened] = useState(won);
  // the top of its sky, as SceneFrame (src/games/scenes/Scene.tsx) mixes it
  const sky = /^#/.test(theme.bg) ? mixColors(theme.isDark ? '#1E2750' : '#F3DFBD', theme.bg, 0.22) : undefined;
  return (
    <View pointerEvents="none" style={[styles.yard, { top }]}>
      {/* more of the same sky, for when the page is pulled down */}
      <View style={[styles.above, { backgroundColor: sky }]} />
      {won && (opened || settled) ? null : <WhoAmIScene height={height} />}
      {won ? (
        <Animated.View entering={opened ? undefined : FadeIn.duration(320).delay(FACE_MS - 160).easing(EASE_OUT)} style={styles.yard}>
          <WhoAmIScene height={height} mood="won" />
        </Animated.View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  yard: { position: 'absolute', left: 0, right: 0, top: 0 },
  above: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 600 },
});
