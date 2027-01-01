// The storyteller's corner behind the cards (the painting is src/games/scenes/HappenedScene.tsx), and your pal in front
// of it, looking over the top card. Both pages of the game have them in the same place.

import React, { memo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mixColors, useTheme } from '@/components/saint/theme';

import { HappenedScene } from '../scenes/HappenedScene';
import { Pal } from '../ui';
import { hang, type Phone, type Place } from './place';

/** This phone, for the sums in place.ts. `H` is the page's own height, once it is known. */
export function usePhone(H?: number): Phone {
  const { width, height, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  return { W: width, H: H || height, top, bottom, big: fontScale };
}

/** Painted once: nothing that happens to the cards draws it again. `edge` is where the top card begins. */
export const Street = memo(function Street({ edge, won }: { edge: number; won?: boolean }) {
  const { theme } = useTheme();
  const { y, height, rope } = hang(usePhone(), edge);
  // (the top of the sky as SceneFrame mixes it: a room's page colour may be written as rgba, which cannot be mixed)
  const page = /^#[0-9a-f]{6}$/i.test(theme.bg) ? theme.bg : theme.isDark ? '#171233' : '#F5EFE6';
  return (
    <View pointerEvents="none" style={[styles.street, { top: y }]}>
      {/* more of the same sky, for when the page is pulled down */}
      <View style={[styles.above, { backgroundColor: mixColors(theme.isDark ? '#141F3D' : '#F6E3C0', page, 0.22) }]} />
      <HappenedScene height={height} rope={rope} mood={won ? 'won' : 'play'} />
    </View>
  );
});

/**
 * The pal behind the cards. `puzzled` (0 to 1): it ducks a little and puts its head on one side. What it stands on goes
 * down with it, or the ground would be seen to tip.
 */
export function Onlooker({ place, top, hop, cheer, puzzled }: { place: Place; top: number; hop: number; cheer: number; puzzled?: SharedValue<number> }) {
  const { pal, left, w } = place;
  const tilt = useAnimatedStyle(() => {
    const p = puzzled ? puzzled.get() : 0;
    return { transform: [{ translateY: p * pal * 0.1 }, { rotate: `${p * 12}deg` }], transformOrigin: '50% 86%' };
  });
  if (!pal) return null;
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', top, right: left + w * 0.19 }, tilt]}>
      <Pal bare size={pal} hop={hop} cheer={cheer} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  street: { position: 'absolute', left: 0, right: 0 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 601 },
});
