// The first page: start a room, or go into a friend's. And for when nobody is around, the pals.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GameArt } from '../../art';
import { gameOf } from '../../list';
import { paintFor } from '../../paint';
import { Button, GF } from '../../ui';
import type { PartyGame } from '../types';
import { Board, Clearing, WIDE } from './Clearing';
import { Gathering } from './Gathering';
import { belowStart, pickFor } from './place';
import { ScenePage, useRoomSize } from './RoomFrame';
import { Seat, seatAt } from './Seat';
import { nameThen, PARTY_GAMES } from './words';

export function StartPage({ game, onOpen, onJoin, onPals, onBack }: { game?: PartyGame; onOpen: () => void; onJoin: () => void; onPals: () => void; onBack: () => void }) {
  const { theme } = useTheme();
  const { big } = useRoomSize();
  // (its words stay together when the line has to break)
  const picked = game ? gameOf(game)!.name.replace(/ /g, '\u00A0') : null;
  return (
    <ScenePage onBack={onBack} scene={size => <Gathering {...size} below={belowStart(big, !!picked)} words="Party mode" />}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.lead, { color: theme.ink }]}>No names here. You are your pal.</Text>
      <View style={{ gap: 12, marginTop: 16 }}>
        <Way i={0} title="Start a room" line={picked ? `Send the code, then play ${picked}${picked.endsWith('?') ? '' : '.'}` : 'Send the code to friends.'} icon={<FlameIcon />} onPress={onOpen} />
        <Way i={1} title="Join with a code" line="Four letters from a friend." icon={<LettersIcon />} onPress={onJoin} />
      </View>
      <View style={{ flexGrow: 1, minHeight: 8 }} />
      <Button label="Play with the pals" kind="plain" onPress={onPals} />
    </ScenePage>
  );
}

/** One of the two ways in. */
function Way({ i, title, line, icon, onPress }: { i: number; title: string; line: string; icon: React.ReactNode; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <Animated.View entering={enterUp(i + 1)}>
      <PressScale accessibilityRole="button" accessibilityLabel={`${title}. ${line}`} onPress={onPress} style={[styles.way, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        {icon}
        <View style={{ flex: 1 }}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>{title}</Text>
          <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: theme.inkSoft }]}>{line}</Text>
        </View>
        <Svg width={9} height={16} viewBox="0 0 9 16">
          <Path d="M1.5 1.5 L7.5 8 L1.5 14.5" stroke={theme.inkSoft} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </PressScale>
    </Animated.View>
  );
}

function FlameIcon() {
  return (
    <Svg width={46} height={46} viewBox="0 0 46 46">
      <Path d="M8 38 L36 31 M38 38 L10 31" stroke="#7A5230" strokeWidth={5.5} strokeLinecap="round" />
      <Path d="M23 35 C11 32 12 22 18 16 C18 21 21 22 22 19 C24 14 21 10 24 4 C29 11 35 17 33 26 C32 32 28 35 23 35 Z" fill="#E8873A" />
      <Path d="M23 35 C16 32 17 25 21 21 C21.5 25 25 25 25 22 C29 26 31 30 29 33 C27.5 35 25.5 35 23 35 Z" fill="#F2C462" />
    </Svg>
  );
}

function LettersIcon() {
  const { theme } = useTheme();
  const p = paintFor(theme.isDark);
  return (
    <Svg width={46} height={46} viewBox="0 0 46 46">
      <Path d="M14 3 V14 M32 3 V14" stroke={p.boardShade} strokeWidth={2} />
      <Rect x={2} y={13} width={42} height={24} rx={6} fill={p.boardShade} />
      <Rect x={2} y={12} width={42} height={22} rx={6} fill={p.board} />
      {[10, 18.7, 27.3, 36].map(x => (
        <Circle key={x} cx={x} cy={23} r={2.9} fill={p.boardInk} />
      ))}
    </Svg>
  );
}

/** For playing with the pals, when no game has been picked yet: tap one and it starts. */
export function PickPage({ onPick, onBack }: { onPick: (game: PartyGame) => void; onBack: () => void }) {
  const { theme } = useTheme();
  const { clear, big } = useRoomSize();
  const { picture, gap, row, lines } = pickFor({ clear, big });
  return (
    <ScenePage onBack={onBack} scene={size => <PalsWaiting {...size} tall={picture} />}>
      <View style={{ gap, marginTop: 16 }}>
        {PARTY_GAMES.map((id, i) => {
          const game = gameOf(id)!;
          return (
            <Animated.View key={id} entering={enterUp(i)}>
              <PressScale accessibilityRole="button" accessibilityLabel={nameThen(game.name, game.line)} onPress={() => onPick(id)} style={[styles.way, { minHeight: row, paddingVertical: 8 }, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                <GameArt id={id} size={48} />
                <View style={{ flex: 1 }}>
                  <Text maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>{game.name}</Text>
                  {lines ? <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: theme.inkSoft }]}>{game.line}</Text> : null}
                </View>
              </PressScale>
            </Animated.View>
          );
        })}
      </View>
    </ScenePage>
  );
}

function PalsWaiting({ width, sky, tall }: { width: number; sky: number; tall: number }) {
  const k = width / WIDE;
  const up = 196 - tall;
  return (
    <Clearing width={width} sky={sky} tall={tall} horizon={112 - up}>
      <Board width={width} sky={sky} words="Pick a game" />
      {(['dove', 'lion', 'ember', 'lamb'] as const).map((pal, i) => (
        <View key={pal} style={{ position: 'absolute', left: (62 + i * 75) * k - 39 * k, top: ((i % 3 ? 174 : 164) - up) * k - seatAt(78 * k) }}>
          <Seat pal={pal} tint={i + 1} size={78 * k} arrive={120 + i * 110} />
        </View>
      ))}
    </Clearing>
  );
}

const styles = StyleSheet.create({
  lead: { fontFamily: GF.semi, fontSize: 19, lineHeight: 26, textAlign: 'center', marginTop: 18 },
  way: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, paddingVertical: 15, paddingLeft: 15, paddingRight: 18, minHeight: 78 },
  title: { fontFamily: GF.semi, fontSize: 18.5, lineHeight: 25 },
  line: { fontFamily: GF.medium, fontSize: 14.5, lineHeight: 20, marginTop: 1 },
});
