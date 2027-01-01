// Potluck's own page: what the game is, with the table set out on the lawn by the church, and one line filled in to show
// how it goes. The game itself is played in a room (src/app/games/party.tsx), with friends or with the pals.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/components/saint/theme';
import { gameOf } from '@/games/list';
import { layTable } from '@/games/potluck/cloth';
import { Figs, Fish, Grapes, Honey, Loaves, Pot } from '@/games/potluck/Dishes';
import { EXAMPLES } from '@/games/potluck/examples';
import { fill } from '@/games/potluck/fill';
import { useGrown } from '@/games/potluck/letters';
import { Paper } from '@/games/potluck/Paper';
import { Sentence } from '@/games/potluck/Sentence';
import { Steam, Table, type Guest } from '@/games/potluck/Table';
import { PotluckScene } from '@/games/scenes/PotluckScene';
import { Button, GamePage, GF } from '@/games/ui';
import { router } from '@/lib/nav';
import { usePetProgress } from '@/lib/pet';

const GAME = gameOf('potluck')!;
/** How long the gap stays open before the card drops in: long enough to read the line. */
const READ_MS = 1700;

/** From under the phone's clock to the foot of the page's title and its line, which take two rows. */
const HEAD = 148;
/** How many letters fit in three rows on the smallest phones. */
const SHORT = 70;

/** Which example comes next. It starts anywhere, and goes on by one each time the page is opened. */
let visit = Math.floor(Math.random() * EXAMPLES.length);

/** `tiny`: on the smallest phones there is only room for a short one. */
function Example({ tiny }: { tiny: boolean }) {
  const [{ line, card }] = useState(() => {
    const fit = tiny ? EXAMPLES.filter(e => fill(e.line, e.card).length <= SHORT) : EXAMPLES;
    return fit[visit % fit.length];
  });
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    visit += 1;
    const t = setTimeout(() => setFilled(true), READ_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <Paper big>
      <Sentence line={line} card={filled ? card : null} size={tiny ? 18 : 21} roomFor={[card]} />
    </Paper>
  );
}

export default function PotluckGame() {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const grown = useGrown();
  const { petId } = usePetProgress();
  const w = Math.min(width - 32, 420);
  const s = w / 358;
  // the two buttons stand side by side where there is room for both, which leaves more of the page to see
  const room = width / grown;
  const beside = room >= 310;
  const short = beside && room < 370;
  // on the smallest phones the example comes first: it shows how the game goes without a word
  const tiny = height < 640;
  // and on the tallest everything gets a little more air
  const air = height >= 800 ? 1 : 0;
  // your own pal is at the heart of the table, between two that are not it
  const [left, right] = (['dove', 'lion', 'lamb'] as const).filter(p => p !== petId);
  const guests: Guest[] = [
    { id: 'left', pal: left, tint: 0 },
    { id: 'you', pal: petId, tint: 1 },
    { id: 'right', pal: right, tint: 2 },
  ];
  // The supper behind it: the far table stands over the line under the title, and the lawn runs down to the feet of ours.
  // (It is painted on a board 390 wide, which is stretched over a wider phone.) Its feet are far enough up that the shade
  // under it does not lie behind the words, and the church still keeps its cross.
  const feet = top + (top > 40 ? 101 : 105);
  const gap = tiny ? 2 : 10 + air * 14;
  const tall = layTable(w, guests.map(g => g.pal)).height;
  const board = Math.max(1, width / 390);
  const how = (
    <Text maxFontSizeMultiplier={1.4} style={[styles.how, { color: theme.inkSoft }]}>
      A line comes round with a hole in it. Fill it with one of your cards, then vote for the funniest.
    </Text>
  );
  return (
    <GamePage
      title={GAME.name}
      subtitle={GAME.line}
      scene={<PotluckScene height={(top + HEAD + gap + tall) / board} ground={feet / board} />}
      footer={
        <View style={[styles.buttons, beside && { flexDirection: 'row' }]}>
          <Button label={short ? 'With friends' : 'Play with friends'} game="potluck" style={[styles.button, beside && { flex: 1 }]} onPress={() => router.push({ pathname: '/games/party', params: { game: 'potluck' } })} />
          <Button label={short ? 'With the pals' : 'Play with the pals'} kind="quiet" style={[styles.button, beside && { flex: 1 }]} onPress={() => router.push({ pathname: '/games/party', params: { game: 'potluck', practice: '1' } })} />
        </View>
      }>
      <View style={{ alignItems: 'center', marginTop: gap }}>
        <Table
          width={w}
          guests={guests}
          me="you"
          food={({ cx, cy, rx, ry }) => (
            <>
              <Loaves x={cx - rx * 0.6} y={cy + ry * 0.1} s={s} />
              <Grapes x={cx + rx * 0.6} y={cy + ry * 0.1} s={s} />
              <Pot x={cx} y={cy + ry * 0.58} s={s} />
              <Fish x={cx - rx * 0.4} y={cy + ry * 0.68} s={s} />
              <Honey x={cx + rx * 0.34} y={cy + ry * 0.7} s={s} />
              <Figs x={cx + rx * 0.6} y={cy + ry * 0.56} s={s} />
            </>
          )}
          over={({ cx, cy, ry }) => <Steam x={cx} y={cy + ry * 0.58 - 62 * s} s={s} />}
        />
      </View>
      <View style={[styles.words, { marginTop: tiny ? 6 : 14 + air * 10, gap: 16 + air * 4 }]}>
        {tiny ? null : how}
        <Example tiny={tiny} />
        {tiny ? how : null}
      </View>
    </GamePage>
  );
}

const styles = StyleSheet.create({
  words: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 20 },
  how: { fontFamily: GF.medium, fontSize: 16, lineHeight: 24 },
  buttons: { width: '100%', maxWidth: 520, alignSelf: 'center', gap: 10 },
  button: { paddingHorizontal: 10 },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
