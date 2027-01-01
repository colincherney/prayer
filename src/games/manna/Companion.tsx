// Your pal, watching the board from the edge of the camp. It leans in when a whole word is waiting, hops with hearts when
// the word is found, and says the small things itself, in a bubble beside its head ("Not a word I know").

import React, { memo, useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { petFeetOffset, petHeight } from '@/components/pets/ScreenPet';
import { SPRING_LAND, SPRING_SNAP } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GF, Pal } from '../ui';
import { useWithPage } from './Camp';

const SIZE = 84;

// Its drawing is a big one: a letter typed, a lean or a word said never draws it again.
const Friend = memo(Pal);

/** What it says, coming out of its mouth. `above`: the bubble hangs in the sky over it instead of beside its head. */
function Bubble({ text, above }: { text: string; above: boolean }) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const size = useSharedValue(reduce ? 1 : 0.6);
  const seen = useSharedValue(0);
  useEffect(() => {
    seen.set(withTiming(1, { duration: 90 }));
    if (!reduce) size.set(withSpring(1, SPRING_LAND));
  }, [reduce, seen, size]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ scale: size.get() }], transformOrigin: above ? '95% 100%' : '100% 75%' }));
  return (
    <Animated.View exiting={FadeOut.duration(150)}>
      <Animated.View style={[styles.bubble, { backgroundColor: theme.surface, borderColor: theme.line }, style]}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.words, { color: theme.ink }]}>{text}</Text>
        <View style={[styles.tail, above ? styles.tailDown : styles.tailRight, { backgroundColor: theme.surface, borderColor: theme.line }]} />
      </Animated.View>
    </Animated.View>
  );
}

/**
 * `ground` is how far below the page's own head its feet are. With none there is no picture (a very small phone): it
 * stands on the line where the head ends, on its patch of green, and takes no room from the board.
 */
export const Companion = memo(function Companion({
  says,
  lean,
  watching,
  joy,
  ground,
  grown,
  scrolled,
}: {
  says: { text: string; id: number } | null;
  /** Leans in over the board. */
  lean: boolean;
  watching: boolean;
  /** Hops, with hearts, each time this goes up. */
  joy: number;
  ground: number;
  /** How much larger somebody has set their words: the title under the bubble is taller then. */
  grown: number;
  scrolled: SharedValue<number>;
}) {
  const { width } = useWindowDimensions();
  const reduce = useReducedMotion();
  const camp = ground > 0;
  const edge = camp ? 10 : 16;
  const top = ground - petFeetOffset(SIZE);
  const tip = useSharedValue(0);
  useEffect(() => {
    tip.set(reduce ? withTiming(0, { duration: 0 }) : withSpring(lean ? 1 : 0, SPRING_SNAP));
  }, [lean, reduce, tip]);
  const style = useAnimatedStyle(() => ({
    // closer, more than tilted: the patch of grass it stands on comes along
    transform: [{ translateX: -5 * tip.get() }, { rotate: `${-4 * tip.get()}deg` }, { scale: 1 + 0.1 * tip.get() }],
    transformOrigin: '60% 92%',
  }));
  const withPage = useWithPage(scrolled);
  return (
    <Animated.View pointerEvents="box-none" style={[styles.line, withPage]}>
      <View pointerEvents="box-none" style={{ position: 'absolute', right: edge, top, width: SIZE, height: petHeight(SIZE) }}>
        <Animated.View style={style}>
          <Friend size={SIZE} hop={joy} cheer={joy} watching={watching} bare={camp} />
        </Animated.View>
      </View>
      {says ? (
        // in the sky above it, between the two round buttons, or on a very small phone beside its head: clear of the title
        // either way
        <View pointerEvents="none" style={[styles.says, camp ? { right: 70, bottom: -top - 6, width: width - 140 } : { right: edge + SIZE + 4, bottom: Math.round(40 * grown) - 5, width: width - edge - SIZE - 76 }]}>
          <Bubble key={says.id} text={says.text} above={camp} />
        </View>
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  line: { position: 'absolute', left: 0, right: 0, top: 0, height: 0 },
  says: { position: 'absolute', alignItems: 'flex-end' },
  bubble: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 7 },
  words: { fontFamily: GF.semi, fontSize: 14, lineHeight: 18, textAlign: 'center' },
  tail: { position: 'absolute', width: 9, height: 9, borderTopWidth: 1, borderRightWidth: 1, borderTopRightRadius: 2 },
  tailRight: { right: -5, bottom: 10, transform: [{ rotate: '45deg' }] },
  tailDown: { right: 12, bottom: -5, transform: [{ rotate: '135deg' }] },
});
