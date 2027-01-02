import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Pressable } from '@/components/saint/HapticPressable';
import { FONTS } from '@/components/saint/theme';
import { router } from '@/lib/nav';

import type { HomeLook } from './look';

/** How much room it has to reach. */
const REACH = 44;

/**
 * Your pal's name on a small wooden tag at its perch. It leads to your pal's own page. `x`, `y`: the middle of it, or the
 * middle of its right side where it hangs beside the perch. `zoom`: bigger where the room is (an iPad).
 */
export function PalTag({ look, id, name, level, x, y, beside, zoom }: { look: HomeLook; id: string; name: string; level: number; x: number; y: number; beside: boolean; zoom: number }) {
  const { fontScale } = useWindowDimensions();
  // How wide a long name may make it. Beside the perch there is a picture to leave alone: the cross, the bear.
  const wide = beside && fontScale <= 1 ? 104 : 148;
  return (
    <View pointerEvents="box-none" style={[styles.at, { top: y - REACH / 2, width: wide, left: beside ? x - wide : x - wide / 2, alignItems: beside ? 'flex-end' : 'center', transform: [{ scale: zoom }], transformOrigin: beside ? 'right' : 'center' }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${name}, your companion, level ${level}. Opens its page.`} onPress={() => router.push(`/companion/${id}`)} style={styles.reach}>
        {({ pressed }) => (
          <View style={[styles.tag, { backgroundColor: look.wood, borderColor: look.woodTop }, pressed && { opacity: 0.8 }]}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} maxFontSizeMultiplier={1.5} style={[styles.name, { color: look.woodInk }]}>{name}</Text>
            <Svg width={5} height={9} viewBox="0 0 5 9">
              <Path d="M0.8 1 L4.2 4.5 L0.8 8" stroke={look.woodSoft} strokeWidth={1.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  reach: { minHeight: REACH, minWidth: REACH, maxWidth: '100%', justifyContent: 'center' },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 6, borderWidth: 1, paddingLeft: 9, paddingRight: 8, paddingVertical: 2,
    shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 3, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  name: { flexShrink: 1, fontFamily: FONTS.bodySemi, fontSize: 13, lineHeight: 18 },
});
