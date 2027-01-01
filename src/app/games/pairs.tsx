// Two by Two: a memory game. Turn over two cards at a time, find the pairs, and watch them hop onto the ark. Easy, Medium
// and Hard are how many of them come. New animals every time, and turns are counted rather than time: Noah is in no
// hurry. The rules, the drawings and the round itself are in src/games/pairs.

import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { laidOver, readable } from '@/components/saint/contrast';
import { PressScale } from '@/components/saint/GroupKit';
import { ArrowIcon } from '@/components/saint/Icons';
import { enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { LEVEL_NAMES } from '@/games/level';
import { gameOf } from '@/games/list';
import { Animal } from '@/games/pairs/animals';
import { Ark } from '@/games/pairs/Ark';
import { skyOf } from '@/games/pairs/arkArt';
import { harbour, harbourFits, NOAH_FROM, rowOf, zoomOf } from '@/games/pairs/layout';
import { NoahSays, Play, turnsIn } from '@/games/pairs/Play';
import { deal, isDone, keep, readSaved, settle, SIZES, type AnimalId, type Round, type Saved, type Size, type SizeId } from '@/games/pairs/rules';
import { keyOf, markPlayed, useSaved } from '@/games/saved';
import { PairsScene } from '@/games/scenes/PairsScene';
import { GamePage, GF, useGameColors } from '@/games/ui';

const GAME = gameOf('pairs')!;

/** Who looks out of the ark in the picture on the first page, and who stands on each level's row. */
const SHOWN: readonly AnimalId[] = ['fox', 'elephant', 'flamingo'];
const ON_ROW: Record<SizeId, readonly AnimalId[]> = { few: ['snail'], boatload: ['penguin', 'bear'], everybody: ['hippo', 'owl', 'frog'] };

export default function PairsGame() {
  const { value, ready, save } = useSaved<Saved>(keyOf('pairs'), readSaved);
  const [playing, setPlaying] = useState<{ key: number; round: Round; fresh: boolean; before: number | null } | null>(null);

  const open = (size: SizeId, again = false) => {
    const kept = again ? null : value.rounds[size];
    setPlaying(now => ({ key: (now?.key ?? 0) + 1, round: kept ?? deal(size, Math.random), fresh: !kept, before: value.best[size] }));
  };

  if (!playing) return <Sizes saved={ready ? value : null} onPick={open} />;
  return (
    <Play
      key={playing.key}
      start={playing.round}
      fresh={playing.fresh}
      before={playing.before}
      onKeep={round => {
        const next = keep(value, round);
        if (next !== value) save(next);
        // (the last pair counts as soon as it is turned over, even for somebody who leaves before it lands)
        if (isDone(settle(round))) markPlayed('pairs');
      }}
      onBack={() => setPlaying(null)}
      onAgain={() => open(playing.round.size, true)}
    />
  );
}

/* ------------------------------ the first page ------------------------------ */

function Sizes({ saved, onPick }: { saved: Saved | null; onPick: (size: SizeId) => void }) {
  const { theme } = useTheme();
  const { width: w, height: h, fontScale } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  // Where the title and its line end, which is where the boat can begin. Worked out first, so that nothing jumps, and
  // then put right by the page itself (the line may take two rows, and letters come in all sizes).
  const big = Math.min(fontScale, 1.3);
  const [words, setWords] = useState(() => Math.round(top + 62 + 40 * big + 2 + 22 * big * (w - 40 < 304 * big ? 2 : 1)));
  const at = useMemo(() => harbour({ w, h, top, bottom }, words), [w, h, top, bottom, words]);
  // the harbour behind the boat, with everybody else still queuing on the hill; on a small phone, a plain sky
  const fits = harbourFits(w, at.sea, words);
  return (
    <GamePage
      title={GAME.name}
      subtitle={GAME.line}
      scene={
        <View style={styles.scene}>
          {fits ? (
            <PairsScene height={at.shore / zoomOf(w)} sea={at.sea / zoomOf(w)} fade={0.02} bow={false} />
          ) : (
            // (more of the same sky, for when the page is pulled down; the painted harbour brings its own)
            <View style={[styles.above, { backgroundColor: skyOf(theme.isDark).sky }]} />
          )}
          <Ark size="few" w={w} at={at} aboard={SHOWN} dark={theme.isDark} sand={theme.bg} sky={!fits} />
        </View>
      }>
      <View
        onLayout={e => {
          const { y } = e.nativeEvent.layout;
          if (y > top && Math.abs(y - words) > 1) setWords(y);
        }}
        style={{ paddingHorizontal: 20, paddingTop: Math.max(0, at.shore - words) + (h < 620 ? 6 : 12) }}>
        {saved ? (
          <>
            <Animated.View entering={enterUp()} style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              {SIZES.map((size, i) => (
                <View key={size.id} style={i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line } : null}>
                  <Row size={size} round={saved.rounds[size.id]} best={saved.best[size.id]} tall={rowOf(h)} narrow={w < 360} onPress={() => onPick(size.id)} />
                </View>
              ))}
            </Animated.View>
            {h < NOAH_FROM ? null : (
              <Animated.View entering={enterUp(2)} style={{ marginTop: 22 }}>
                <NoahSays text="Two by two, please. There is room for everybody." />
              </Animated.View>
            )}
          </>
        ) : null}
      </View>
    </GamePage>
  );
}

function Row({ size, round, best, tall, narrow, onPress }: { size: Size; round: Round | null; best: number | null; tall: number; narrow: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  const c = useGameColors('pairs');
  // one thing at a time: where you are, or your best, or how many there are
  const aboard = !round ? '' : round.aboard.length ? `${round.aboard.length} of ${size.pairs} aboard` : 'Nobody aboard yet';
  const level = LEVEL_NAMES[size.level];
  const note = aboard || (best ? `Best: ${turnsIn(best)}` : `${size.name}, ${size.pairs} pairs`);
  const said = `${level}. ${size.name}, ${size.pairs} pairs.${aboard ? ` Carry on: ${aboard}.` : ''}${best ? ` Your best is ${turnsIn(best)}.` : ''}`;
  // (the game's own colour is fitted to the page; this sheet is a shade lighter than that on the dark looks)
  const lit = readable(c.ink, theme.ink, [laidOver(theme.surface, theme.bg)]);
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={said}
      onPress={onPress}
      style={[styles.row, narrow && styles.narrow, { minHeight: tall }]}>
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.name, { color: theme.ink }]}>{level}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.note, aboard ? { fontFamily: GF.semi, color: lit } : { color: theme.inkSoft }]}>{note}</Text>
      </View>
      <View style={styles.faces}>
        {ON_ROW[size.id].map(id => (
          <Animal key={id} id={id} size={narrow ? 26 : 38} />
        ))}
      </View>
      <ArrowIcon size={18} color={theme.inkSoft} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  scene: { position: 'absolute', left: 0, right: 0, top: 0 },
  above: { position: 'absolute', left: 0, right: 0, top: -600, height: 600 },
  sheet: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  // (on the narrowest phones "Everybody, 15 pairs" still has to stay on one line beside three animals)
  narrow: { gap: 10, paddingHorizontal: 14 },
  name: { fontFamily: GF.semi, fontSize: 18.5, lineHeight: 25 },
  note: { fontFamily: GF.medium, fontSize: 14.5, lineHeight: 20, marginTop: 1, fontVariant: ['lining-nums'] },
  faces: { flexDirection: 'row', alignItems: 'center', gap: 1 },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
