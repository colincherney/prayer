// A little picture for each game. The drawings are in art.json as plain SVG, drawn on a 64 by 64 board, so that the
// app and the island page (scripts/build-long-way-home.js) show the very same ones. They are one set: every picture is
// in the middle of its board and stands on the same line near the foot of it (GROUND), so a row of them can be put on
// a shelf. tests/games-art.test.cjs keeps them to shapes that both SvgXml and a browser draw alike.

import React, { memo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import ART from './art.json';
import { gameOf, type GameId } from './list';

/** How far down a picture its feet are, as a share of its height. */
export const GROUND = 62 / 64;

/** A game's picture. VoiceOver passes over it: the game's name is always beside it. */
export const GameArt = memo(function GameArt({ id, size = 64 }: { id: GameId; size?: number }) {
  const art = (ART as Record<string, string>)[id];
  if (!art) return <View style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: gameOf(id)?.color }} />;
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none" style={{ width: size, height: size }}>
      <SvgXml xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${art}</svg>`} width={size} height={size} />
    </View>
  );
});
