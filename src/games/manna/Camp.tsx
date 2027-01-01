// The camp behind the top of the page (src/games/scenes/MannaScene.tsx). Everybody in it is asleep while the word is
// looked for. When it is found the sun comes up over them, in the same second in which the letters jump.
// It is drawn once and never again for a letter typed. When the last page is scrolled, it goes up along with it.

import React, { memo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { MannaScene } from '../scenes/MannaScene';

/** How long the sun takes to come up. */
const SUNRISE = 900;

/** Moves something up with the page under it. (Pulling the page down does not open a gap above it.) */
export const useWithPage = (scrolled: SharedValue<number>) => useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, scrolled.get()) }] }));

export const Camp = memo(function Camp({
  height,
  up,
  fresh,
  scrolled,
}: {
  height: number;
  /** The word has been found, and the sun is up. */
  up: boolean;
  /** It has been found just now, so the sun is seen coming up. */
  fresh: boolean;
  scrolled: SharedValue<number>;
}) {
  const { width } = useWindowDimensions();
  const style = useWithPage(scrolled);
  return (
    <Animated.View pointerEvents="none" entering={FadeIn.duration(220)} style={[styles.camp, { height: height * Math.max(1, width / 390) }, style]}>
      {/* (written before the night it covers: in a browser two drawings share their colours, and the first one's count) */}
      {up ? (
        <Animated.View entering={fresh ? FadeIn.duration(SUNRISE) : undefined} exiting={FadeOut.duration(300)} style={[StyleSheet.absoluteFill, { zIndex: 1 }]}>
          <MannaScene height={height} mood="won" />
        </Animated.View>
      ) : null}
      {!up || fresh ? <MannaScene height={height} /> : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  camp: { position: 'absolute', left: 0, right: 0, top: 0 },
});
