// How every page of a round is laid out: the big card with tonight's line on it at the top, what is on the table (or in
// your hand) under it, and one thing to do at the foot, where your thumb is. The sentence is always in the same place,
// and so is the button.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useTheme } from '@/components/saint/theme';

import type { Party } from '../party/types';
import { useRoomSize } from '../party/ui/RoomFrame';
import { Button, GF } from '../ui';
import { fill, longest } from './fill';
import { useGrown } from './letters';
import { Paper } from './Paper';
import { Sentence } from './Sentence';
import { sizeFor } from './words';

/** The party's page leaves this much at each side. The scrolling part runs over it, so that no shadow is cut off. */
const SIDE = 16;
/** What scrolls melts into the page over this much at its foot, instead of being cut off in the middle of a word. */
const MELT = 18;
const MELT_TIGHT = 10;

export function Round({
  top,
  foot,
  showing,
  children,
}: {
  top?: React.ReactNode;
  foot: React.ReactNode;
  /** How far down the page something is that should be in view now. The page is scrolled to it if it has to be. */
  showing?: number;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const { small } = useRoomSize();
  const reduce = useReducedMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [tall, setTall] = useState(0);
  const y = showing === undefined || !tall ? 0 : Math.max(0, showing - tall);
  useEffect(() => {
    if (y > 0) scroll.current?.scrollTo({ y, animated: !reduce });
  }, [y, reduce]);
  return (
    <View style={styles.page}>
      {top ? <View style={[styles.top, small && { paddingTop: 5 }]}>{top}</View> : null}
      <View style={styles.middle}>
        <ScrollView
          ref={scroll}
          onLayout={e => setTall(e.nativeEvent.layout.height)}
          style={styles.scroll}
          contentContainerStyle={[styles.inside, small && styles.insideTight]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
        <LinearGradient pointerEvents="none" colors={[`${theme.bg}00`, theme.bg]} style={[styles.melt, small && { height: MELT_TIGHT }]} />
      </View>
      <View style={styles.foot}>{foot}</View>
    </View>
  );
}

/** The line, with the card that is being tried, read out or voted for. */
export function Reader({
  line,
  card,
  roomFor,
  width,
  seconds,
  up,
  waits,
  live,
}: {
  line: string;
  card: string | null;
  /** Every card that may be read here, so that the big card keeps its height and its letters keep their size. */
  roomFor: readonly string[];
  width: number;
  seconds?: number;
  up?: number;
  waits?: boolean;
  /** The card in it is the one that was tapped, and not one that is being read out to everybody. */
  live?: boolean;
}) {
  const { small } = useRoomSize();
  // (somebody who has set bigger letters gets them, but a long line gives a little back, or there is no room for the cards)
  const grown = useGrown();
  const most = longest(line, roomFor);
  const size = sizeFor(most === null ? line.length : fill(line, most).length, (width - 40) / grown, small ? { most: 19, least: 16 / Math.sqrt(grown) } : undefined);
  return (
    <Paper big seconds={seconds} up={up} waits={waits}>
      <Sentence line={line} card={card} size={size} roomFor={roomFor} live={live} />
    </Paper>
  );
}

/**
 * How the host goes on without waiting for the last few. Only in a room with friends: the pals are never slow once you
 * are done.
 */
export const skipper = ({ isHost, room, act }: Party): (() => void) | undefined => (isHost && room?.code ? () => act({ do: 'next' }) : undefined);

/** A few words at the foot of the page, where the button is when there is one. */
export function FootNote({ onSkip, children }: { onSkip?: () => void; children: string }) {
  const { theme } = useTheme();
  const words = (
    <Text maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite" style={[styles.note, { color: theme.inkSoft, textAlign: onSkip ? 'left' : 'center', flexShrink: 1 }]}>{children}</Text>
  );
  if (!onSkip) return words;
  return (
    <View style={styles.both}>
      <View style={{ flex: 1 }}>{words}</View>
      <Button label="Go on" kind="quiet" onPress={onSkip} style={{ paddingHorizontal: 20 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, flexShrink: 1 },
  // (drawn over what scrolls, for its shadow)
  top: { paddingTop: 10, zIndex: 1 },
  middle: { flexGrow: 1, flexShrink: 1, flexBasis: 0, marginHorizontal: -SIDE },
  scroll: { flex: 1 },
  // (the padding at the foot is where it melts: what fits on the page is not touched by it)
  inside: { flexGrow: 1, paddingHorizontal: SIDE, paddingTop: 14, paddingBottom: MELT, gap: 16 },
  insideTight: { paddingTop: 8, paddingBottom: MELT_TIGHT - 2, gap: 12 },
  melt: { position: 'absolute', left: 0, right: 0, bottom: 0, height: MELT },
  foot: { minHeight: 50, justifyContent: 'center' },
  note: { fontFamily: GF.medium, fontSize: 16, lineHeight: 22 },
  both: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
