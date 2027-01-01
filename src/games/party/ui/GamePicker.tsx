// Which game the room will play. The host picks; everyone else sees the one that is picked.

import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PressScale } from '@/components/saint/GroupKit';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GameArt } from '../../art';
import { LEVEL_NAMES, type Level } from '../../level';
import { gameOf } from '../../list';
import { gameColors, GF } from '../../ui';
import type { PartyGame } from '../types';
import { useRoomSize } from './RoomFrame';
import { nameThen, PARTY_GAMES, ROOM_LEVELS } from './words';

const GAP = 7;
/** Narrower than this and the longest name would not fit. */
const NARROWEST = 66;
/** ... which is this wide at the size that is asked for: larger letters grow no further than it can. */
const LONGEST = 66;

export function GamePicker({ value, onPick }: { value: PartyGame; onPick: (game: PartyGame) => void }) {
  const { theme } = useTheme();
  const { width, small } = useRoomSize();
  const tile = Math.min(92, Math.max(NARROWEST, (width - GAP * (PARTY_GAMES.length - 1)) / PARTY_GAMES.length));
  // on a narrow phone they do not all fit, and the one that is picked has to be in view
  const strip = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const middle = PARTY_GAMES.indexOf(value) * (tile + GAP) - (width - tile) / 2;
  useEffect(() => {
    strip.current?.scrollTo({ x: Math.max(0, middle), animated: true });
  }, [middle]);
  return (
    <ScrollView ref={strip} horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel="What shall we play?" style={styles.strip} contentContainerStyle={styles.tiles}>
      {PARTY_GAMES.map(id => {
        const game = gameOf(id)!;
        const c = gameColors(id, theme);
        const on = id === value;
        return (
          <PressScale
            key={id}
            haptic="select"
            accessibilityRole="radio"
            accessibilityLabel={nameThen(game.name, game.line)}
            accessibilityState={{ checked: on }}
            onPress={() => onPick(id)}
            style={{ width: tile, alignItems: 'center' }}>
            <View style={[styles.art, small && { height: 46, borderRadius: 15 }, { width: tile, borderColor: on ? c.main : theme.line, borderWidth: on ? 2 : 1, backgroundColor: on ? c.wash : theme.surface }]}>
              <GameArt id={id} size={small ? 36 : 44} />
            </View>
            <Text maxFontSizeMultiplier={Math.max(1, Math.min(1.1, tile / LONGEST))} numberOfLines={2} style={[styles.name, { color: on ? theme.ink : theme.inkSoft, fontFamily: on ? GF.bold : GF.semi }]}>{game.name}</Text>
          </PressScale>
        );
      })}
    </ScrollView>
  );
}

/**
 * One game, with its picture and what you do in it. It fades over when the host picks another, or another level: that is
 * named when it is not Medium, with what it means.
 */
export function GameCard({ game: id, level }: { game: PartyGame; level: Level }) {
  const { theme } = useTheme();
  const { small } = useRoomSize();
  const game = gameOf(id)!;
  const line = level === 'medium' || id === 'potluck' ? game.line : `${LEVEL_NAMES[level]}. ${ROOM_LEVELS[id][level]}`;
  return (
    <Animated.View key={`${id}.${line}`} entering={enterFade(260)} accessible accessibilityLabel={`We will play ${nameThen(game.name, line)}`} style={[styles.card, small && styles.cardSmall, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <GameArt id={id} size={small ? 48 : 56} />
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.cardName, small && styles.cardNameSmall, { color: theme.ink }]}>{game.name}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.cardLine, small && styles.cardLineSmall, { color: theme.inkSoft }]}>{line}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: { marginHorizontal: -16, flexGrow: 0 },
  tiles: { paddingHorizontal: 16, gap: GAP },
  art: { height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 5, fontSize: 12.5, lineHeight: 16, textAlign: 'center', minHeight: 32 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 14 },
  cardSmall: { gap: 11, paddingVertical: 8, paddingHorizontal: 11, borderRadius: 18 },
  cardName: { fontFamily: GF.semi, fontSize: 18, lineHeight: 24 },
  cardNameSmall: { fontSize: 16, lineHeight: 21 },
  cardLine: { fontFamily: GF.medium, fontSize: 14.5, lineHeight: 20, marginTop: 1 },
  cardLineSmall: { fontSize: 13, lineHeight: 17, marginTop: 0 },
});
