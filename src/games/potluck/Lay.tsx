// Potluck, choosing: the line with its gap, and the six cards in your hand. Tapping one drops it into the gap, so that
// you hear the whole sentence in your head before you put it on the table. After that you sit and watch the others'
// cards arrive.

import React, { memo, useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { PressScale } from '@/components/saint/GroupKit';
import { enterFade, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import type { Party, Room, Stage } from '../party/types';
import { useRoomSize } from '../party/ui/RoomFrame';
import { playerName } from '../party/ui/Seat';
import { Button, GF } from '../ui';
import { aroundMe } from './cloth';
import { useRose } from './colors';
import { Fish, Loaves, Pot } from './Dishes';
import { fill, tidyCard } from './fill';
import { useGrown } from './letters';
import { Paper } from './Paper';
import { FootNote, Reader, Round, skipper } from './Reader';
import { Table } from './Table';
import { letterSize, TILT, waitingFor } from './words';

const NONE: string[] = [];
/** The cards fill the page down to the foot, but never so far that they stop looking like cards. */
const TALLEST = 148;

export function Lay({
  party,
  room,
  stage,
  playing,
  mine,
  onLay,
}: {
  party: Party;
  room: Room;
  stage: Extract<Stage, { at: 'lay' }>;
  /** Who is in this round. */
  playing: readonly string[];
  /** The card this phone laid, once it has. */
  mine: string | null;
  onLay: (card: string) => void;
}) {
  const { me, act } = party;
  const { width } = useRoomSize();
  const hand = room.hands?.[me] ?? NONE;
  const done = stage.laid.includes(me);
  const choosing = !done && hand.length > 0;
  const [picked, setPicked] = useState<number | null>(null);
  const pick = useCallback((i: number) => setPicked(was => (was === i ? null : i)), []);
  // the hand as it was dealt, so that the line keeps its place when a card has left it
  const [dealt] = useState(hand);
  const card = done ? mine : picked === null ? null : (hand[picked] ?? null);
  const toCome = room.players.filter(p => p.id !== me && p.here && playing.includes(p.id) && !stage.laid.includes(p.id));
  useSay(done ? 'Your card is on the table.' : card !== null ? fill(stage.line, card) : null);

  const lay = () => {
    if (picked === null || card === null) return;
    onLay(card);
    act({ do: 'lay', id: me, round: room.round, card: picked });
  };

  return (
    <Round
      top={<Reader line={stage.line} card={card} roomFor={dealt} width={width} seconds={stage.seconds} up={party.up} waits={party.isHost} live />}
      foot={
        choosing ? (
          card === null ? (
            <FootNote>Tap a card to try it in the gap.</FootNote>
          ) : (
            <Button label="Put it on the table" game="potluck" onPress={lay} />
          )
        ) : done ? (
          <FootNote onSkip={toCome.length ? skipper(party) : undefined}>{toCome.length ? waitingFor(toCome.map(playerName)) : 'That is everyone. Let\u2019s turn them over.'}</FootNote>
        ) : (
          <FootNote>You came in halfway through this one. There are cards for you with the next dish.</FootNote>
        )
      }>
      {choosing ? <Hand cards={hand} picked={picked} onPick={pick} width={width} /> : <AtTable room={room} laid={stage.laid} me={me} width={width} />}
    </Round>
  );
}

/* ------------------------------ your hand ------------------------------ */

function Hand({ cards, picked, onPick, width }: { cards: readonly string[]; picked: number | null; onPick: (i: number) => void; width: number }) {
  const { small } = useRoomSize();
  const grown = useGrown();
  const gap = small ? 6 : 10;
  const columns = width > 460 ? 3 : 2;
  const wide = (width - gap * (columns - 1)) / columns;
  const rows = Array.from({ length: Math.ceil(cards.length / columns) }, (_, r) => cards.slice(r * columns, r * columns + columns));
  return (
    <View style={{ flexGrow: 1, gap }}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, { gap, maxHeight: TALLEST * grown }, small && { minHeight: 56 }]}>
          {row.map((card, k) => {
            const i = r * columns + k;
            return (
              <Animated.View key={`${i}.${card}`} entering={enterUp(i)} style={{ width: wide }}>
                <View style={{ flexGrow: 1, transform: [{ rotate: `${TILT[i % TILT.length]}deg` }] }}>
                  <HandCard card={card} width={wide} picked={picked === i} i={i} onPick={onPick} />
                </View>
              </Animated.View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** (Remembered, so that a tap draws the two cards it changes and not all six.) */
const HandCard = memo(function HandCard({ card, width, picked, i, onPick }: { card: string; width: number; picked: boolean; i: number; onPick: (i: number) => void }) {
  const { theme } = useTheme();
  const c = useRose();
  const { small } = useRoomSize();
  const grown = useGrown();
  const words = tidyCard(card);
  const size = letterSize(words, width - 24, grown);
  return (
    <PressScale
      haptic="select"
      accessibilityRole="button"
      accessibilityLabel={picked ? `${words}, in the gap` : words}
      accessibilityHint={picked ? 'Takes it out again' : 'Tries it in the gap'}
      accessibilityState={{ selected: picked }}
      onPress={() => onPick(i)}
      style={{ flexGrow: 1 }}>
      {picked ? (
        // it has gone up into the line; its place is kept for it
        <View style={[styles.place, small && styles.placeTight, { borderColor: c.ink, backgroundColor: c.wash }]}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.card, { fontSize: size, lineHeight: size * 1.3, color: c.ink }]}>{words}</Text>
        </View>
      ) : (
        <Paper style={styles.sheet}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.card, { fontSize: size, lineHeight: size * 1.3, color: theme.ink }]}>{words}</Text>
        </Paper>
      )}
    </PressScale>
  );
});

/* ------------------------------ at the table ------------------------------ */

function AtTable({ room, laid, me, width }: { room: Room; laid: readonly string[]; me: string; width: number }) {
  const guests = aroundMe(room.players, me).map(p => ({ id: p.id, pal: p.pal, tint: p.tint, gone: !p.here && !laid.includes(p.id) }));
  const s = width / 380;
  return (
    <Animated.View entering={enterFade(260)} style={styles.scene}>
      <Table
        width={width}
        guests={guests}
        laid={laid}
        me={me}
        food={({ cx, cy, rx, ry }) => (
          <>
            <Loaves x={cx - rx * 0.44} y={cy + ry * 0.64} s={s * 0.86} />
            <Fish x={cx + rx * 0.44} y={cy + ry * 0.66} s={s * 0.86} />
            <Pot x={cx} y={cy + ry * 0.84} s={s * 0.8} />
          </>
        )}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: { flexGrow: 1, justifyContent: 'center' },
  row: { flexDirection: 'row', flexGrow: 1, flexShrink: 0, minHeight: 66 },
  sheet: { flexGrow: 1, justifyContent: 'center' },
  place: { flexGrow: 1, justifyContent: 'center', borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', paddingHorizontal: 10, paddingTop: 19, paddingBottom: 10 },
  placeTight: { paddingTop: 15, paddingBottom: 7 },
  card: { fontFamily: GF.semi },
});
