// Did That Happen?: a card says something. Is it in the Bible, or is it a tall tale?
// Ten cards to a round, then the score and another ten. At Easy each card says where to look, and at Hard it goes on
// until three have fooled you. The rules are in src/games/happened/rules.ts, the cards themselves in
// src/games/packs/fact.ts.

import { Stack } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { useTheme } from '@/components/saint/theme';
import { usePool } from '@/games/content/store';
import { stream } from '@/games/day';
import { End } from '@/games/happened/End';
import { answer, changeLevel, isOver, type Kept, readKept, startRound, topUp } from '@/games/happened/rules';
import { Table } from '@/games/happened/Table';
import { type Level, useLevel } from '@/games/levels';
import { gameOf } from '@/games/list';
import { keyOf, markPlayed, useSaved } from '@/games/saved';
import { GamePage, GF, Pal } from '@/games/ui';

const GAME = gameOf('happened')!;
const KEY = keyOf('happened');

export default function HappenedGame() {
  const { theme } = useTheme();
  const pool = usePool('fact');
  const { value: kept, ready: read, save } = useSaved(KEY, readKept);
  const { level, ready: known, setLevel } = useLevel('happened');
  const ready = read && known;
  // The round just played stays on the table until the last card has been read.
  const [ended, setEnded] = useState(false);

  // Lay out fresh cards when there is no round to go on with.
  useEffect(() => {
    if (ready && pool.ready && !kept.round && pool.items.length) save(shuffled(kept, pool.items, level));
  }, [ready, pool, kept, level, save]);

  const say = (yes: boolean) => {
    const next = topUp(answer(kept, yes), pool.items, dice(kept));
    save(next);
    if (next.round && isOver(next.round)) markPlayed('happened');
  };
  const again = () => {
    save(shuffled(kept, pool.items, level));
    setEnded(false);
  };
  // Picked in the middle of a round it changes that one too, if that makes it easier. Otherwise, and once a run at Hard
  // has gone past ten, it is for the next.
  const pick = (to: Level) => {
    setLevel(to);
    save(changeLevel(kept, to, pool.items, dice(kept)));
  };

  return (
    <>
      {/* On newer iPhones a swipe anywhere on a page can go back, and it would take the card out of your hand. Here
          only the edge of the screen does. */}
      <Stack.Screen options={{ fullScreenGestureEnabled: false }} />
      {ready && kept.round ? (
        ended ? (
          <End round={kept.round} level={level} onLevel={pick} onAgain={again} />
        ) : (
          <Table round={kept.round} level={level} first={kept.rounds === 0} onSay={say} onLevel={pick} onDone={() => setEnded(true)} />
        )
      ) : (
        <GamePage title={GAME.name} subtitle={GAME.line}>
          {ready && pool.ready && !pool.items.length ? (
            <View style={{ alignItems: 'center', paddingHorizontal: 32, marginTop: 40, gap: 14 }}>
              <Pal size={110} sleepy />
              <Text style={{ fontFamily: GF.medium, fontSize: 17, lineHeight: 25, textAlign: 'center', color: theme.inkSoft }}>There are no cards on the table right now.</Text>
            </View>
          ) : null}
        </GamePage>
      )}
    </>
  );
}

const dice = (kept: Kept) => stream(Date.now() + kept.rounds);
const shuffled = (kept: Kept, items: Parameters<typeof startRound>[1], level: Level): Kept => startRound(kept, items, dice(kept), level);

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
