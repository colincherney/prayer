// The seasonal event that is running, as a button in the event's own colours (the same mark the Pray tab shows).
// Draws nothing when no event is live. The new home and Pray layouts use it so the event stays one tap away.

import React from 'react';
import { type StyleProp, StyleSheet, Text, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { SKINS } from '@/components/winter/winterUi';
import { LF } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { useEvents } from '@/lib/winterEvent';

export function EventChip({ style, lines = 1 }: { style?: StyleProp<ViewStyle>; lines?: 1 | 2 }) {
  const { states, liveId } = useEvents();
  if (!liveId) return null;
  const skin = SKINS[liveId];
  const title = states[liveId]?.event.title ?? '';
  if (!title) return null;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${title} event`}
      onPress={() => router.push(skin.route)}
      style={[styles.chip, { backgroundColor: skin.palette.navy }, style]}>
      <Svg width={18} height={18} viewBox="0 0 24 24">
        {skin.palLine === 'frostLord' ? (
          <Path d="M12 2v20 M3.3 7l17.4 10 M20.7 7L3.3 17 M12 2l-2.5 2.5 M12 2l2.5 2.5 M12 22l-2.5-2.5 M12 22l2.5-2.5" stroke={skin.palette.ice} strokeWidth={1.8} fill="none" strokeLinecap="round" />
        ) : skin.palLine === 'beloved' ? (
          <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={skin.palette.gold} />
        ) : skin.palLine === 'gladi' ? (
          <Path d="M12 2v14 M7 15h10 M12 15v6 M10 21h4" stroke={skin.palette.gold} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <Path d="M4 18h16 M4 18L3 7l5 4 4-6 4 6 5-4-1 11" stroke={skin.palette.gold} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </Svg>
      <Text numberOfLines={lines} style={[styles.text, { color: skin.palette.cream }]}>{title}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 38, paddingHorizontal: 13, borderRadius: 19 },
  text: { fontFamily: LF.semi, fontSize: 14, lineHeight: 18, flexShrink: 1 },
});
