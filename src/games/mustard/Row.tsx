// Mustard Seed: the row of the eleven stages. The ones you have ever grown are there in full; the others are soft shapes
// to wonder about. A small mark stands under the biggest thing in this garden.

import React, { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { EASE_OUT, SPRING_SNAP } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';

import { swell } from '../motion';
import { useGameColors } from '../ui';
import { PlantShape, PlantTile } from './plants';
import { STAGES } from './rules';

const Stage = memo(function Stage({ stage, size, grown, face, color }: { stage: number; size: number; grown: boolean; face: string; color: string }) {
  // what was still a soft shape when the page opened: its picture comes up over that, the moment it has been grown
  const [shape] = useState(!grown);
  const pop = useSharedValue(1);
  const seen = useSharedValue(grown ? 1 : 0);
  const was = useRef(grown);
  useEffect(() => {
    if (grown && !was.current) {
      seen.set(withTiming(1, { duration: 90, easing: EASE_OUT }));
      pop.set(swell(1.25));
    }
    was.current = grown;
  }, [grown, pop, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get(), transform: [{ scale: pop.get() }] }));
  return (
    <View style={{ width: size, height: size }}>
      {shape ? <PlantShape stage={stage} size={size} face={face} color={color} /> : null}
      {grown ? (
        <Animated.View style={[StyleSheet.absoluteFill, style]}>
          <PlantTile stage={stage} size={size} />
        </Animated.View>
      ) : null}
    </View>
  );
});

const MARK = 5;
/** How high the row is for stages this big, with the mark under them. */
export const rowHeight = (size: number) => size + MARK * 2;

export const Row = memo(function Row({ size, width, best, now }: { size: number; width: number; best: number; now: number }) {
  const { theme } = useTheme();
  const c = useGameColors('mustard');
  // the room's own line colour is see-through, so the soft shapes are mixed from the page and its ink
  const face = mixColors(theme.bg, theme.ink, theme.isDark ? 0.07 : 0.05);
  const color = mixColors(theme.bg, theme.ink, theme.isDark ? 0.2 : 0.15);
  const under = (now * (width - size)) / (STAGES.length - 1) + (size - MARK) / 2;
  const x = useSharedValue(under);
  useEffect(() => {
    x.set(withSpring(under, SPRING_SNAP));
  }, [under, x]);
  const mark = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${best + 1} of ${STAGES.length} grown so far. The biggest ever is ${STAGES[best].a}.`}
      style={{ width, height: rowHeight(size), flexDirection: 'row', justifyContent: 'space-between' }}>
      {STAGES.map((_, stage) => (
        <View key={stage} style={{ width: size, height: size, zIndex: stage === best ? 1 : 0 }}>
          <Stage stage={stage} size={size} grown={stage <= best} face={face} color={color} />
        </View>
      ))}
      <Animated.View style={[{ position: 'absolute', left: 0, top: size + MARK, width: MARK, height: MARK, borderRadius: MARK / 2, backgroundColor: c.ink }, mark]} />
    </View>
  );
});
