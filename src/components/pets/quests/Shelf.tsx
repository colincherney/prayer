// The Quests page, below the road: a wooden shelf with the keepsakes that are nearest to being earned. They stand on it
// as they will stand in the nook, and under each of them it says how far along it is.

import React, { memo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { TrinketArt } from '@/components/pets/Trinket';
import type { TrinketId } from '@/components/pets/trinketArt';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { paintFor } from '@/games/paint';
import { GF } from '@/games/ui';

import { mix } from './light';

export type Keepsake = {
  id: TrinketId;
  name: string;
  /** What it is earned by, in a few words. */
  goal: string;
  /** How far along, and how far it is. */
  progress?: readonly [number, number];
};

/** How much of the niche there is above the tallest of them. */
const ABOVE = 14;

/** The board everything stands on, and its two brackets. */
const Board = memo(function Board({ width: w, dark }: { width: number; dark: boolean }) {
  const p = paintFor(dark);
  return (
    <Svg pointerEvents="none" width={w} height={26} viewBox={`0 0 ${w} 26`}>
      <Path d={`M${w * 0.14} 9H${w * 0.14 + 13}V16C${w * 0.14 + 13} 21 ${w * 0.14 + 9} 25 ${w * 0.14} 25ZM${w * 0.86} 9H${w * 0.86 - 13}V16C${w * 0.86 - 13} 21 ${w * 0.86 - 9} 25 ${w * 0.86} 25Z`} fill={p.woodShade} />
      <Rect x={0} y={0} width={w} height={6} rx={3} fill={p.woodLight} />
      <Path d={`M0 3.500H${w}V9.500Q${w} 12.500 ${w - 3} 12.500H3Q0 12.500 0 9.500Z`} fill={p.wood} />
      <Path d={`M${w * 0.06} 8Q${w * 0.2} 6.800 ${w * 0.34} 8.200M${w * 0.58} 8.400Q${w * 0.72} 7 ${w * 0.9} 8`} stroke={p.woodShade} strokeWidth={1.400} strokeLinecap="round" fill="none" />
    </Svg>
  );
});

export function Shelf({ keepsakes, onOpen }: { keepsakes: readonly Keepsake[]; onOpen: (id: TrinketId) => void }) {
  const { theme } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  // (three of them side by side need room for their names)
  const list = width < 360 || fontScale > 1.3;
  const size = list ? 58 : 76;
  const each = keepsakes.map(({ id, name, goal, progress }) => {
    const so = progress ? `${progress[0]} of ${progress[1]}` : null;
    return { id, name, goal, so, part: progress && progress[1] > 0 ? Math.min(1, progress[0] / progress[1]) : 0, said: `${name}. ${goal}.${so ? ` ${so}.` : ''}` };
  });
  const words = ({ name, goal, so }: (typeof each)[number], align: 'left' | 'center') => (
    <>
      <Text maxFontSizeMultiplier={1.5} style={[styles.name, { color: theme.ink, textAlign: align }]}>{name}</Text>
      <Text maxFontSizeMultiplier={1.5} style={[styles.goal, { color: theme.inkSoft, textAlign: align }]}>{goal}</Text>
      {so ? <Text maxFontSizeMultiplier={1.5} style={[styles.so, { color: theme.ink, textAlign: align }]}>{so}</Text> : null}
    </>
  );
  const long = Math.min(width - 40, 520);
  // (a niche in the wall behind them: some of them are white, and so are some pages)
  const niche = /^#[0-9a-f]{6}$/i.test(theme.bg) ? mix(theme.bg, theme.isDark ? '#FFFFFF' : '#A8743A', theme.isDark ? 0.07 : 0.15) : theme.surface;
  if (list) {
    return (
      <View style={{ gap: 14 }}>
        {each.map(k => (
          <PressScale key={k.id} haptic="select" accessibilityRole="link" accessibilityLabel={k.said} onPress={() => onOpen(k.id)} style={styles.row}>
            <View style={[styles.alcove, { backgroundColor: niche }]}>
              <TrinketArt id={k.id} size={size} animated={false} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>{words(k, 'left')}</View>
          </PressScale>
        ))}
      </View>
    );
  }
  return (
    <View style={{ paddingTop: ABOVE }}>
      <View pointerEvents="none" style={[styles.niche, { width: long - 16, height: size + ABOVE + 4, backgroundColor: niche }]} />
      <View style={styles.things}>
        {each.map(k => (
          <PressScale key={k.id} haptic="select" accessibilityRole="link" accessibilityLabel={k.said} onPress={() => onOpen(k.id)} style={styles.thing}>
            <View style={{ alignItems: 'center', height: size + 4, justifyContent: 'flex-end' }}>
              <TrinketArt id={k.id} size={size} animated={false} />
            </View>
            <View style={{ height: 32 }} />
            {words(k, 'center')}
          </PressScale>
        ))}
      </View>
      <View pointerEvents="none" style={[styles.under, { top: size + ABOVE }]}>
        <Board width={long} dark={theme.isDark} />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  things: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start', gap: 8 },
  thing: { flex: 1, maxWidth: 168, alignItems: 'center', paddingBottom: 4 },
  alcove: { width: 68, height: 70, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 3, borderTopLeftRadius: 34, borderTopRightRadius: 34, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  niche: { position: 'absolute', top: 0, alignSelf: 'center', borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  under: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64 },
  name: { fontFamily: GF.semi, fontSize: 15, lineHeight: 20 },
  goal: { fontFamily: GF.medium, fontSize: 13, lineHeight: 18, marginTop: 2 },
  so: { fontFamily: GF.semi, fontSize: 13, lineHeight: 18, marginTop: 2 },
});
