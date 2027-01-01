// Everyone who is playing, in a row along the foot of a question. They sit on bare logs while they think, and a pal gets
// its coloured cushion when its person has answered (never what they answered). When the answer is out all of them have
// one, the points land on those who won some, and everybody's score is under them. Nobody is ever pointed at for being late or for getting it wrong.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { SPRING_LAND } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { GF } from '../../ui';
import type { Player } from '../types';
import { useClearing } from './Clearing';
import { useRoomSize } from './RoomFrame';
import { callOut, Seat, seatHeight } from './Seat';
import { capital, meFirst } from './words';

/** First the answer itself. Then the points come up over a pal, stay there for a moment, and drop into the score. */
const FIRST_MS = 480;
const UP_MS = 260;
const STAY_MS = 900;
const DROP_MS = 260;

export function Bench({
  players,
  me,
  answered,
  gained,
  pal,
}: {
  players: readonly Player[];
  me: string;
  /** Who has answered. (Somebody whose phone is away is not waited for, and has not answered either.) Null once the answer is out. */
  answered: ReadonlySet<string> | null;
  /** What each person won by this answer, once it is out. */
  gained?: Record<string, number>;
  /** How big everyone is, where the page has reckoned that out (place.ts). */
  pal?: number;
}) {
  const { width, small } = useRoomSize();
  const most = pal ?? (small ? 46 : 56);
  const c = useClearing();
  const cell = Math.min(most < 50 ? 52 : 64, (width - 8) / players.length);
  return (
    <View style={[styles.row, { backgroundColor: c.ground }]}>
      {meFirst(players, me).map(p => (
        <Place key={p.id} player={p} me={me} cell={cell} most={most} waiting={!!answered && !answered.has(p.id)} out={!answered} won={gained?.[p.id] ?? 0} />
      ))}
    </View>
  );
}

/** What a screen reader says of a seat. Somebody who is away has not answered, and on your own phone you are never away. */
export function seatWords(p: Player, me: string, { waiting, out, won }: { waiting: boolean; out: boolean; won: number }): string {
  const now = out ? `, ${p.score} points${won ? `, ${won} of them just now` : ''}` : waiting ? '' : ', has answered';
  return `${capital(callOut(p, me))}${p.here || p.id === me ? '' : ', away'}${now}`;
}

function Place({ player: p, me, cell, most, waiting, out, won }: { player: Player; me: string; cell: number; most: number; waiting: boolean; out: boolean; won: number }) {
  const c = useClearing();
  const reduce = useReducedMotion();
  const size = Math.min(most, cell * 1.3);
  const mine = p.id === me;
  // It hops when its person answers, and again when it has won something. The points are in the score from the moment
  // they drop into it.
  const [now, setNow] = useState({ waiting, out, hop: 0, landed: out });
  if (now.waiting !== waiting || now.out !== out) setNow({ waiting, out, hop: now.hop + (now.waiting && !waiting && !out ? 1 : 0), landed: false });
  useEffect(() => {
    if (!out) return;
    const t = setTimeout(() => setNow(n => ({ ...n, landed: true, hop: n.hop + (won > 0 ? 1 : 0) })), won > 0 && !reduce ? FIRST_MS + UP_MS + STAY_MS + DROP_MS : 0);
    return () => clearTimeout(t);
  }, [out, won, reduce]);
  const score = now.landed ? p.score : p.score - won;

  const said = seatWords(p, me, { waiting, out, won });
  return (
    <View accessible accessibilityLabel={said} style={{ width: cell, alignItems: 'center' }}>
      <View style={{ width: size, height: seatHeight(size) }}>
        <Seat pal={p.pal} tint={p.tint} size={size} bare={waiting} faint={!p.here && !mine} hop={now.hop} />
        {out && won > 0 ? <Points n={won} reduce={reduce} /> : null}
      </View>
      <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.under, { color: c.ink, fontFamily: mine ? GF.bold : GF.medium }]}>{out ? score : mine ? 'you' : '\u00A0'}</Text>
    </View>
  );
}

/** "+150", up over the pal, and then down into its score. */
function Points({ n, reduce }: { n: number; reduce: boolean }) {
  const { theme } = useTheme();
  const up = useSharedValue(0);
  const down = useSharedValue(0);
  useEffect(() => {
    if (reduce) {
      up.set(withSequence(withTiming(1, { duration: 200 }), withDelay(2400, withTiming(0, { duration: 300 }))));
      return;
    }
    up.set(withDelay(FIRST_MS, withSpring(1, SPRING_LAND)));
    down.set(withDelay(FIRST_MS + UP_MS + STAY_MS, withTiming(1, { duration: DROP_MS, easing: Easing.in(Easing.quad) })));
  }, [reduce, up, down]);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, up.get() * 2) * (1 - down.get() * down.get()),
    transform: [{ translateY: (1 - up.get()) * 12 + down.get() * 44 }, { scale: 0.6 + 0.4 * up.get() - 0.35 * down.get() }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.points, style]}>
      <Text allowFontScaling={false} style={[styles.pointsText, { color: theme.ink, backgroundColor: theme.surface, borderColor: theme.line }]}>{`+${n}`}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', borderRadius: 20, paddingTop: 5, paddingBottom: 4, marginTop: 8 },
  under: { fontSize: 13, lineHeight: 17, textAlign: 'center' },
  points: { position: 'absolute', left: -20, right: -20, top: -3, alignItems: 'center' },
  pointsText: { fontFamily: GF.bold, fontSize: 13.5, lineHeight: 18, paddingHorizontal: 7, paddingVertical: 1, borderRadius: 11, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
});
