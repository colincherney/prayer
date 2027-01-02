// While a seasonal event is on, its ribbon is tied round the ledge: in the event's own colors, with its name, its dates
// and how far along you are. Each challenge is a stitch along the lower edge, and the ones you have done are in gold.
// A tap opens the event; the cross puts the ribbon away until tomorrow.

import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Pressable } from '@/components/saint/HapticPressable';
import { laidOver, readable } from '@/components/saint/contrast';
import { mixColors } from '@/components/saint/theme';
import { SkinContext, StageImage, useWinterFonts, WF, type useEventOnHome } from '@/components/winter/winterUi';
import { router } from '@/lib/nav';
import { realStart, shortDate } from '@/lib/winterEvent';

export type EventOnHome = NonNullable<ReturnType<typeof useEventOnHome>>;

/** How tall it is with ordinary text. */
export const RIBBON = 50;

export function EventRibbon({ event: { skin, state, putAway }, roomy }: { event: EventOnHome; roomy: boolean }) {
  useWinterFonts();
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
      <View style={[styles.cloth, { backgroundColor: P.navy, minHeight: RIBBON }]}>
        <LinearGradient colors={[lit, P.navy, P.navy]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0.4 }} style={StyleSheet.absoluteFill} />
        {/* the light along its upper fold, and the shade along its lower one */}
        <View style={[styles.fold, { top: 0, backgroundColor: mixColors(P.navy, P.light ? '#FFFFFF' : P.ice, P.light ? 0.7 : 0.3) }]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}, ${skin.season} event, ${dates}. ${done} of ${all} challenges done. Opens the event.`}
          onPress={() => router.push(skin.route)}
          style={({ pressed }) => [styles.open, pressed && { opacity: 0.75 }]}>
          <View style={styles.pal} pointerEvents="none">
            <StageImage stage={Math.max(1, stage)} height={38} dim={stage < 1} />
          </View>
          <View style={styles.words}>
            <Text numberOfLines={roomy ? undefined : 1} style={[styles.title, { color: P.cream }]}>{title}</Text>
            <Text numberOfLines={roomy ? undefined : 1} style={[styles.dates, { color: soft }]}>{`${dates}  \u00B7  ${done} of ${all} done`}</Text>
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Hide the event for today" onPress={putAway} style={({ pressed }) => [styles.away, pressed && { opacity: 0.6 }]}>
          <Svg width={12} height={12} viewBox="0 0 12 12">
            <Path d="M2 2 L10 10 M10 2 L2 10" stroke={soft} strokeWidth={1.7} strokeLinecap="round" />
          </Svg>
        </Pressable>
        <View style={styles.stitches} pointerEvents="none">
          {config.challenges.map((c, i) => (
            <View key={c.key} style={[styles.stitch, { backgroundColor: i < done ? P.gold : P.cream, opacity: i < done ? 1 : 0.24 }]} />
          ))}
        </View>
      </View>
    </SkinContext.Provider>
  );
}

const styles = StyleSheet.create({
  cloth: { flexDirection: 'row', alignItems: 'center', paddingBottom: 5, overflow: 'hidden' },
  fold: { position: 'absolute', left: 0, right: 0, height: 1 },
  open: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, gap: 10 },
  pal: { width: 40, height: 40, alignItems: 'center', justifyContent: 'flex-end' },
  words: { flex: 1 },
  title: { fontFamily: WF.bold, fontSize: 16.5, lineHeight: 21 },
  dates: { fontFamily: WF.medium, fontSize: 12, lineHeight: 16 },
  away: { width: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  stitches: { position: 'absolute', left: 16, right: 16, bottom: 4, flexDirection: 'row', gap: 5 },
  stitch: { flex: 1, height: 2, borderRadius: 1 },
});
