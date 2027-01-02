// While a seasonal event is on, a narrow ribbon is tied round the ledge: in the event's own colors, with its name, its dates
// and how far along you are. Each challenge is a stitch along the lower edge, and the ones you have done are in gold.
// A tap opens the event; the cross puts the ribbon away until tomorrow.

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Pressable } from '@/components/saint/HapticPressable';
import { laidOver, readable } from '@/components/saint/contrast';
import { FONTS, mixColors } from '@/components/saint/theme';
import { SkinContext, StageImage, type useEventOnHome } from '@/components/winter/winterUi';
import { router } from '@/lib/nav';
import { realStart, shortDate } from '@/lib/winterEvent';

import type { Sizes } from './Ledge';

export type EventOnHome = NonNullable<ReturnType<typeof useEventOnHome>>;

/** How much of the ledge it takes, with ordinary text: the cloth, and a little wood over and under it, which answers to a tap as well. */
export const RIBBON = 44;
const WOOD = 5;

export function EventRibbon({ event: { skin, state, putAway }, sizes: { t, side, wide, roomy } }: { event: EventOnHome; sizes: Sizes }) {
  const P = skin.palette;
  const { title, ends_on, config } = state.event;
  const all = config.challenges.length;
  const done = Math.min(all, state.progress?.challenges_completed.length ?? 0);
  const stage = state.progress?.stage_unlocked ?? 0;
  const dates = `${shortDate(realStart(state.event))} to ${shortDate(ends_on)}`;
  // (the event's second color lies over the cloth; the words have to read on the lightest part of it)
  const lit = mixColors(P.navy, P.teal, P.light ? 0.28 : 0.2);
  const soft = readable(laidOver(P.muted, P.navy), P.cream, [P.navy, lit]);
  return (
    <SkinContext.Provider value={skin}>
      <View style={{ minHeight: RIBBON * t }}>
        <View pointerEvents="none" style={[styles.cloth, { backgroundColor: P.navy }]}>
          <LinearGradient colors={[lit, P.navy, P.navy]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.4 }} style={StyleSheet.absoluteFill} />
          {/* the light along its upper fold */}
          <View style={[styles.fold, { backgroundColor: mixColors(P.navy, P.light ? '#FFFFFF' : P.ice, P.light ? 0.7 : 0.3) }]} />
          <View style={[styles.stitches, { width: wide - side * 2 }]}>
            {config.challenges.map((c, i) => (
              <View key={c.key} style={[styles.stitch, { backgroundColor: i < done ? P.gold : P.cream, opacity: i < done ? 1 : 0.22 }]} />
            ))}
          </View>
        </View>
        <View style={[styles.row, { width: wide, paddingLeft: side, minHeight: RIBBON * t }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${skin.season} event, ${dates}. ${done} of ${all} challenges done. Opens the event.`}
            onPress={() => router.push(skin.route)}
            style={({ pressed }) => [styles.open, { minHeight: RIBBON * t }, pressed && { opacity: 0.75 }]}>
            <StageImage stage={Math.max(1, stage)} height={26 * t} dim={stage < 1} />
            <View style={roomy ? { flex: 1, paddingVertical: 8 } : styles.words}>
              <Text numberOfLines={roomy ? undefined : 1} adjustsFontSizeToFit={!roomy} minimumFontScale={0.85} style={[styles.title, { color: P.cream, fontSize: 14.5 * t, lineHeight: 19 * t }]}>{title}</Text>
              <Text numberOfLines={roomy ? undefined : 1} style={[styles.dates, { color: soft, fontSize: 11.5 * t, lineHeight: 15 * t }]}>{dates}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Hide the event for today" onPress={putAway} style={({ pressed }) => [styles.away, { minHeight: RIBBON * t }, pressed && { opacity: 0.6 }]}>
            <Svg width={11} height={11} viewBox="0 0 12 12">
              <Path d="M2 2 L10 10 M10 2 L2 10" stroke={soft} strokeWidth={1.7} strokeLinecap="round" />
            </Svg>
          </Pressable>
        </View>
      </View>
    </SkinContext.Provider>
  );
}

const styles = StyleSheet.create({
  cloth: { position: 'absolute', left: 0, right: 0, top: WOOD, bottom: WOOD, overflow: 'hidden' },
  fold: { position: 'absolute', left: 0, right: 0, top: 0, height: 1 },
  // (the words stand a little higher than the middle, over the stitches)
  row: { paddingBottom: 2, flexDirection: 'row', alignItems: 'center', alignSelf: 'center' },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  words: { flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  title: { flexShrink: 1, fontFamily: FONTS.bodyBold },
  dates: { flexShrink: 0, fontFamily: FONTS.bodyMed },
  away: { width: 44, alignItems: 'center', justifyContent: 'center' },
  stitches: { position: 'absolute', alignSelf: 'center', bottom: 3, flexDirection: 'row', gap: 5 },
  stitch: { flex: 1, height: 1.5, borderRadius: 1 },
});
