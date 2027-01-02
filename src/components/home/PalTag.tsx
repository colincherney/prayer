import React from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { Pressable } from '@/components/saint/HapticPressable';
import { DURATION, EASE_OUT } from '@/components/saint/motion';
import { FONTS } from '@/components/saint/theme';
import { usePetProgress } from '@/lib/pet';
import { router } from '@/lib/nav';

import type { HomeLook } from './look';

const WIDE = 190;

/** Your pal's name on a small wooden tag, hung on its perch once you have said hello. It leads to your pal's own page. */
export function PalTag({ look, x, y, width }: { look: HomeLook; x: number; y: number; width: number }) {
  const { petId, name, progress } = usePetProgress();
  const reduce = useReducedMotion();
  return (
    <Animated.View
      entering={reduce ? undefined : FadeInDown.duration(DURATION.enter).easing(EASE_OUT)}
      pointerEvents="box-none"
      style={[styles.at, { top: y + 12, left: Math.min(x - WIDE / 2, width - WIDE - 8) }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${name}, level ${progress.level}. Opens its page.`} onPress={() => router.push(`/companion/${petId}`)} style={styles.reach}>
        {({ pressed }) => (
          <Animated.View style={[styles.tag, { backgroundColor: look.wood, borderTopColor: look.woodEdge }, pressed && { opacity: 0.85 }]}>
            <Text numberOfLines={1} style={[styles.name, { color: look.woodInk }]}>{name}<Text style={{ color: look.woodSoft, fontFamily: FONTS.body }}>{`  level ${progress.level}`}</Text></Text>
            <Svg width={6} height={10} viewBox="0 0 6 10">
              <Path d="M1 1 L5 5 L1 9" stroke={look.woodSoft} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute', width: WIDE, alignItems: 'center' },
  reach: { minHeight: 44, justifyContent: 'center' },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 8, borderTopWidth: 1, paddingHorizontal: 12, paddingVertical: 6,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  name: { flexShrink: 1, fontFamily: FONTS.bodySemi, fontSize: 13.5, lineHeight: 18 },
});
