// Potluck, voting: the cards on the table are turned over one by one, and each is read into the line as it turns. Then
// you tap the one you like best, see it in the line, and give it your vote. Your own is marked, and shakes its head when
// you try. The cards lie in the order the room gives them, which says nothing about who laid which.

import React, { memo, useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import { shakeHead, TURN } from '../motion';
import type { Party, Room, Stage } from '../party/types';
import { useRoomSize } from '../party/ui/RoomFrame';
import { playerName } from '../party/ui/Seat';
import { Button, GF } from '../ui';
import { Checked } from './Checked';
import { useRose } from './colors';
import { fill, tidyCard } from './fill';
import { useGrown } from './letters';
import { Paper } from './Paper';
import { FootNote, Reader, Round, skipper } from './Reader';
import { CardBack } from './Table';
import { letterSize, readingTime, TILT, waitingFor } from './words';

/** Before the first card is turned. */
const PAUSE = 650;
const NOT_YOURS = 'That one is yours. Pick somebody else\u2019s.';

export function Vote({
  party,
  room,
  stage,
  playing,
  mine,
}: {
  party: Party;
  room: Room;
  stage: Extract<Stage, { at: 'vote' }>;
  /** Who is in this round. */
  playing: readonly string[];
  /** The card this phone laid. */
  mine: string | null;
}) {
  const { me, act } = party;
  const { width, small } = useRoomSize();
  const grown = useGrown();
  const reduce = useReducedMotion();
  const cards = stage.table.map(t => t.card);
  // the room does not say whose card is whose while people vote, so this phone remembers which one it laid
  const own = mine === null ? -1 : cards.indexOf(mine);
  const voted = stage.votes[me];
  const inRound = (room.hands?.[me]?.length ?? 0) > 0;
  const canVote = voted === undefined && inRound && cards.length > (own >= 0 ? 1 : 0);

  const [times] = useState(() => readingTime(cards, stage.seconds));
  const [turned, setTurned] = useState(reduce ? cards.length : 0);
  const [read, setRead] = useState(reduce);
  const [picked, setPicked] = useState<number | null>(null);
  /** The last thing they tapped was their own card. */
  const [nope, setNope] = useState(false);
  const pick = useCallback(
    (i: number) => {
      setNope(i === own);
      if (i !== own) setPicked(i);
    },
    [own],
  );
  useEffect(() => {
    if (read) return;
    const all = turned >= times.length;
    const t = setTimeout(
      () => {
        if (all) return setRead(true);
        softHaptic();
        setTurned(turned + 1);
      },
      turned === 0 ? PAUSE : times[turned - 1],
    );
    return () => clearTimeout(t);
  }, [turned, read, times]);

  const shown = voted ?? picked ?? (read || turned === 0 ? null : turned - 1);
  const card = shown === null ? null : (cards[shown] ?? null);
  const choosing = canVote && turned >= cards.length;
  const said = voted !== undefined ? 'Your vote is in.' : nope ? NOT_YOURS : picked !== null && card !== null ? fill(stage.line, card) : choosing ? 'The cards are turned over. Tap the one you like best.' : null;
  useSay(said);
  const toCome = room.players.filter(p => p.id !== me && p.here && playing.includes(p.id) && stage.votes[p.id] === undefined);
  const skip = toCome.length ? skipper(party) : undefined;

  const columns = width > 460 ? 3 : 2;
  const close = cards.length > columns * 3;
  const [pad, gap] = small || close ? [8, 7] : [12, 10];
  const wide = (width - pad * 2 - gap * (columns - 1)) / columns;
  const rows = Array.from({ length: Math.ceil(cards.length / columns) }, (_, r) => cards.slice(r * columns, r * columns + columns));
  // with four cards or fewer there is room on the cloth for larger ones, and a full table has to be in sight all at once
  const large = rows.length < 3 && !small;
  // where each row ends, so that on a small phone the page follows the cards as they are turned
  const [ends, setEnds] = useState<readonly number[]>([]);
  const end = (r: number, e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    setEnds(was => Object.assign([...was], { [r]: Math.round(y + height + pad * 2 + 8) }));
  };
  const reading = !read && picked === null && turned > 0 ? ends[Math.floor((turned - 1) / columns)] : undefined;
  return (
    <Round
      showing={reading}
      top={<Reader line={stage.line} card={card} roomFor={cards} width={width} seconds={stage.seconds} up={party.up} waits={party.isHost} live={read} close={close} />}
      foot={
        voted !== undefined ? (
          <FootNote onSkip={skip}>{toCome.length ? `Your vote is in. ${waitingFor(toCome.map(playerName))}` : 'All the votes are in.'}</FootNote>
        ) : !canVote ? (
          <FootNote onSkip={skip}>{inRound ? 'Yours is the only dish here, so there is nobody else to vote for.' : 'You came in halfway through this one. Your vote counts from the next dish.'}</FootNote>
        ) : picked === null ? (
          <FootNote>{nope ? NOT_YOURS : turned < cards.length ? 'Let\u2019s see what everybody brought.' : 'Tap the one you like best.'}</FootNote>
        ) : (
          <Button label="Vote for this one" game="potluck" onPress={() => act({ do: 'vote', id: me, round: room.round, table: picked })} />
        )
      }>
      <Animated.View entering={enterFade(260)} style={styles.all}>
        <Checked style={[styles.cloth, { padding: pad, gap }]}>
          {rows.map((row, r) => (
            <View key={r} style={[styles.row, { gap, maxHeight: (large ? 148 : 132) * grown }, small && { minHeight: 62 }]} onLayout={e => end(r, e)}>
              {row.map((text, k) => {
                const i = r * columns + k;
                return (
                  <TableCard
                    key={i}
                    i={i}
                    card={text}
                    width={wide}
                    large={large}
                    close={close}
                    up={i < turned}
                    mine={i === own}
                    state={voted === i ? 'voted' : voted === undefined && picked === i ? 'picked' : 'open'}
                    onPick={canVote ? pick : undefined}
                  />
                );
              })}
            </View>
          ))}
        </Checked>
      </Animated.View>
    </Round>
  );
}

const HEART = 'M12 21 C5 15 2 11.5 2 8.5 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.5 C22 11.5 19 15 12 21 Z';

/** How far a card comes up off the table while it turns over. */
const LIFT = 10;

/** A card on the table, face down until it is its turn. (Remembered, so that a tap draws only the cards it changes.) */
const TableCard = memo(function TableCard({
  i,
  card,
  width,
  large,
  close,
  up,
  mine,
  state,
  onPick,
}: {
  i: number;
  card: string;
  width: number;
  large: boolean;
  close: boolean;
  up: boolean;
  mine: boolean;
  state: 'open' | 'picked' | 'voted';
  /** Left out once there is nothing to choose any more. */
  onPick?: (i: number) => void;
}) {
  const { theme } = useTheme();
  const c = useRose();
  const grown = useGrown();
  const reduce = useReducedMotion();
  const turn = useSharedValue(up ? 1 : 0);
  const no = useSharedValue(0);
  useEffect(() => {
    turn.set(reduce ? (up ? 1 : 0) : withTiming(up ? 1 : 0, TURN));
  }, [up, reduce, turn]);
  const front = useAnimatedStyle(() => {
    const t = turn.get();
    return { opacity: t > 0.5 ? 1 : 0, transform: [{ translateX: no.get() }, { translateY: -LIFT * Math.sin(t * Math.PI) }, { perspective: 900 }, { rotateY: `${(t - 1) * 180}deg` }] };
  });
  const back = useAnimatedStyle(() => {
    const t = turn.get();
    return { opacity: t > 0.5 ? 0 : 1, transform: [{ translateY: -LIFT * Math.sin(t * Math.PI) }, { perspective: 900 }, { rotateY: `${t * 180}deg` }] };
  });
  const press = () => {
    if (mine) {
      softHaptic();
      if (!reduce) no.set(shakeHead(4));
    }
    onPick?.(i);
  };
  const words = tidyCard(card);
  const { small } = useRoomSize();
  const size = Math.min(letterSize(words, width - 26, grown, large), close && small ? 15 : 99);
  const note = mine ? 'yours' : state === 'voted' ? 'your vote' : null;
  const on = state !== 'open';
  const label = note ? `${words}, ${note}` : words;
  const face = (
    <Paper
      close={close}
      style={[
        styles.sheet,
        { borderColor: on ? c.main : theme.line, borderWidth: on ? 2 : StyleSheet.hairlineWidth, margin: on ? 0 : 2 - StyleSheet.hairlineWidth },
        // your own lies a little in the shade
        mine && { backgroundColor: theme.bgSoft },
      ]}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.card, { fontSize: size, lineHeight: size * (close ? 1.22 : 1.3), color: mine ? theme.inkSoft : theme.ink }]}>{words}</Text>
      {note ? (
        <View style={[styles.noteRow, close && { marginTop: 1 }]}>
          {mine ? null : (
            <Svg width={12} height={12} viewBox="0 0 24 24">
              <Path d={HEART} fill={c.main} />
            </Svg>
          )}
          <Text maxFontSizeMultiplier={1.2} style={[styles.note, { color: mine ? theme.inkSoft : c.ink }]}>{note}</Text>
        </View>
      ) : null}
    </Paper>
  );
  return (
    <View style={{ width, transform: [{ rotate: `${TILT[i % TILT.length]}deg` }] }}>
      <Animated.View style={[styles.grows, front]} accessibilityElementsHidden={!up} importantForAccessibility={up ? 'auto' : 'no-hide-descendants'} aria-hidden={!up}>
        {onPick ? (
          <PressScale
            haptic={mine ? null : 'select'}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={mine ? 'You cannot vote for your own' : undefined}
            accessibilityState={{ selected: on }}
            disabled={!up}
            onPress={press}
            style={styles.grows}>
            {face}
          </PressScale>
        ) : (
          <View accessible accessibilityLabel={label} style={styles.grows}>{face}</View>
        )}
      </Animated.View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { padding: 2 }, back]}>
        <CardBack heart={24} edge={4} radius={12} />
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  // the cloth reaches down to the foot of the page, and the cards share it out
  all: { flexGrow: 1 },
  cloth: { flexGrow: 1, justifyContent: 'center' },
  row: { flexDirection: 'row', justifyContent: 'center', flexGrow: 1, flexShrink: 0, minHeight: 74 },
  // (never `flex: 1`: on a phone that begins at no height, and a long card would not make its row any higher)
  grows: { flexGrow: 1 },
  sheet: { flexGrow: 1, justifyContent: 'center' },
  card: { fontFamily: GF.semi },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  note: { fontFamily: GF.medium, fontSize: 13, lineHeight: 17 },
});
