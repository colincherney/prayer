// The last page of a game: the first three up on the hay, everyone else cheering beside them, and a kind word for each
// person, the last one too. Then again, or something else. Who won is told when the winner lands, and not before.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { enterFade, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import { Portrait } from '../../potluck/Table';
import { Button, GF } from '../../ui';
import { TINTS, type Party, type Room } from '../types';
import { Board, Clearing, WIDE } from './Clearing';
import { ScenePage } from './RoomFrame';
import { callOut, playerName, Seat, seatAt } from './Seat';
import { capital, headline, HOST_GONE, kindLines, oneMore, placed, podium, seedOf, type Placed } from './words';

/** The third comes up on the hay first, then the second, and then the best. Each has this long, and falls for FALLS. */
const FIRST_MS = 250;
const EACH_MS = 260;
const FALLS_MS = 300;
const LANDED_MS = FIRST_MS + 2 * EACH_MS + FALLS_MS;
/** With more people than this the list is set closer, so that more of it is on the page. */
const ROOMY = 4;

export function ScoresPage({ party, room, onLeave }: { party: Party; room: Room; onLeave: () => void }) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const { me, isHost, act } = party;
  const all = placed(room.players);
  const title = headline(all, me, playerName);
  const lines = kindLines(all, seedOf(`${room.code}.${room.game}.${all.map(p => p.player.score).join('.')}`));
  const won = all.some(p => p.place === 1 && p.player.id === me);

  // What lands and what the hand feels are one moment. (Nothing falls with reduced motion, so there is nothing to wait for.)
  const [told, setTold] = useState(reduce);
  useEffect(() => {
    const t = setTimeout(() => {
      setTold(true);
      if (won) prayerHaptic();
      else authHaptic('success');
    }, reduce ? 0 : LANDED_MS);
    return () => clearTimeout(t);
    // (once, when the page comes up)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useSay(told && title);

  // Everybody else can ask for one more by poking their pal: it hops on every phone, and the host reads whose it was.
  const [hops, setHops] = useState(0);
  const more = () => {
    softHaptic();
    setHops(n => n + 1);
    act({ do: 'hop', id: me });
  };
  const others = room.players.filter(p => p.id !== me && !p.bot);
  const asked = isHost ? oneMore(others.filter(p => p.hops).map(playerName), others.length) : null;
  useSay(asked);
  useSay(room.gone && HOST_GONE[room.gone]);
  useEffect(() => {
    if (asked) softHaptic();
  }, [asked]);

  const close = all.length > ROOMY;
  return (
    <ScenePage
      scene={size => <Hay {...size} room={room} me={me} hops={hops} title={told ? title : 'Who won?'} told={told} />}
      footer={
        isHost ? (
          <View style={{ gap: 8 }}>
            {asked ? <Animated.Text key={asked} entering={enterFade()} maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite" style={[styles.wait, { color: theme.ink }]}>{asked}</Animated.Text> : null}
            <Button label="Play again" game={room.game} onPress={() => act({ do: 'again' })} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Pick another game" kind="quiet" onPress={() => act({ do: 'game', game: room.game })} style={{ flex: 1.9, paddingHorizontal: 8 }} />
              <Button label="Leave" kind="quiet" onPress={onLeave} style={{ flex: 1, paddingHorizontal: 8 }} />
            </View>
          </View>
        ) : room.gone ? (
          <View style={{ gap: 8 }}>
            <Text maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite" style={[styles.wait, { color: theme.inkSoft }]}>{HOST_GONE[room.gone]}</Text>
            <Button label="Leave" game={room.game} onPress={onLeave} />
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <Text maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite" style={[styles.wait, { color: theme.inkSoft }]}>{hops ? 'The host can see you hopping.' : 'Stay a while. The host can start another.'}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="One more" game={room.game} onPress={more} style={{ flex: 1.9, paddingHorizontal: 8 }} />
              <Button label="Leave" kind="quiet" onPress={onLeave} style={{ flex: 1, paddingHorizontal: 8 }} />
            </View>
          </View>
        )
      }>
      <View style={{ marginTop: close ? 6 : 10 }}>
        {told ? all.map(({ player: p, place }, i) => {
          const mine = p.id === me;
          const name = capital(callOut(p, me));
          return (
            <Animated.View
              key={p.id}
              entering={enterUp(i)}
              accessible
              accessibilityLabel={`${name}, number ${place}, ${p.score} points. ${lines[p.id]}`}
              style={[styles.row, close && styles.rowClose, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }]}>
              <Text maxFontSizeMultiplier={1.2} style={[styles.place, { color: theme.inkSoft }]}>{place}</Text>
              <Portrait pal={p.pal} tint={p.tint} size={close ? 40 : 46} />
              <View style={{ flex: 1 }}>
                <Text maxFontSizeMultiplier={1.3} style={[styles.name, { color: theme.ink, fontFamily: mine ? GF.bold : GF.semi }]}>{name}</Text>
                <Text maxFontSizeMultiplier={1.3} style={[styles.kind, { color: theme.inkSoft }]}>{lines[p.id]}</Text>
              </View>
              <Text maxFontSizeMultiplier={1.2} style={[styles.score, { color: theme.ink }]}>{p.score}</Text>
            </Animated.View>
          );
        }) : null}
      </View>
    </ScenePage>
  );
}

/* ------------------------------ the hay ------------------------------ */

/** One bale, and how many of them first, second and third place stand on. */
const BALE = 27;
const BALES = [3, 2, 1] as const;

function Hay({ width, sky, room, me, hops, title, told }: { width: number; sky: number; room: Room; me: string; /** How often I have poked my own pal. */ hops: number; title: string; /** The winner is up there. */ told: boolean }) {
  const k = width / WIDE;
  const { hay, beside } = podium(room.players);
  const foot = 236;
  const tall = foot + (beside.length ? 76 : 30);
  const column = Math.min(94, 326 / hay.length);
  const left = (WIDE - column * hay.length) / 2;
  const size = Math.min(88, column * 1.18);
  const top = (p: Placed) => foot - BALE * BALES[p.place - 1];
  const hop = ({ player }: Placed) => (player.id === me ? hops : (player.hops ?? 0));
  return (
    <Clearing width={width} sky={sky} tall={tall} horizon={134} won>
      <Svg width={width} height={tall * k} viewBox={`0 0 ${WIDE} ${tall}`} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
        {hay.map((p, i) => Array.from({ length: BALES[p.place - 1] }, (_, b) => <Bale key={`${i}.${b}`} x={left + i * column + 1} y={foot - BALE * (b + 1)} w={column - 2} />))}
      </Svg>
      {told ? <Confetti width={width} tall={tall * k} /> : null}
      {hay.map((p, i) => (
        <View key={p.player.id} style={{ position: 'absolute', left: (left + (i + 0.5) * column) * k - (size * k) / 2, top: top(p) * k - seatAt(size * k) + 2 * k }}>
          <Seat pal={p.player.pal} tint={p.player.tint} size={size * k} arrive={FIRST_MS + (3 - p.place) * EACH_MS} kept={false} hop={hop(p)} animated={p.place === 1 && hay.length < 4} />
        </View>
      ))}
      {beside.map((p, i) => {
        const s = Math.min(70, 330 / beside.length) * k;
        const x = (WIDE / 2 + (i - (beside.length - 1) / 2) * Math.min(68, 330 / beside.length)) * k;
        return (
          <View key={p.player.id} style={{ position: 'absolute', left: x - s / 2, top: (foot + 50) * k - seatAt(s) }}>
            <Seat pal={p.player.pal} tint={p.player.tint} size={s} cheer={LANDED_MS + 60 + i * 120} hop={hop(p)} />
          </View>
        );
      })}
      <Board width={width} sky={sky} words={title} />
    </Clearing>
  );
}

/** A bale of hay with its two strings. */
function Bale({ x, y, w }: { x: number; y: number; w: number }) {
  const straws = Array.from({ length: Math.max(2, Math.floor(w / 9)) }, (_, i) => {
    const sx = x + 5 + (i * (w - 12)) / Math.max(1, Math.floor(w / 9) - 1);
    const sy = y + 5 + ((i * 7) % 15);
    return `M${sx.toFixed(1)} ${sy} l${i % 2 ? 7 : 5} ${i % 3 ? -1.6 : 1.8}`;
  }).join(' ');
  return (
    <>
      <Rect x={x} y={y} width={w} height={BALE - 1} rx={5} fill="#E2B85B" />
      <Rect x={x} y={y + BALE - 7} width={w} height={6} rx={3} fill="#C99B41" />
      <Path d={straws} stroke="#F5DC98" strokeWidth={1.5} strokeLinecap="round" />
      <Rect x={x + w * 0.2} y={y} width={2.6} height={BALE - 1} fill="#A4703A" />
      <Rect x={x + w * 0.8 - 2.6} y={y} width={2.6} height={BALE - 1} fill="#A4703A" />
    </>
  );
}

/* ------------------------------ confetti ------------------------------ */

const PIECES = 18;
const FALL_MS = 2400;
/** A number from 0 up to 1 that is the same each time for the same piece. */
const odd = (i: number, salt: number): number => ((Math.imul(i + 1, 7919) ^ Math.imul(salt + 1, 104729)) >>> 0) % 1000 / 1000;

/** A handful of coloured bits comes down once. There is none with reduced motion. */
function Confetti({ width, tall }: { width: number; tall: number }) {
  const reduce = useReducedMotion();
  const fall = useSharedValue(0);
  useEffect(() => {
    if (!reduce) fall.set(withTiming(1, { duration: FALL_MS, easing: Easing.linear }));
  }, [reduce, fall]);
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: PIECES }, (_, i) => (
        <Bit key={i} i={i} fall={fall} width={width} tall={tall} />
      ))}
    </View>
  );
}

function Bit({ i, fall, width, tall }: { i: number; fall: SharedValue<number>; width: number; tall: number }) {
  const x = ((i + 0.2 + 0.6 * odd(i, 1)) / PIECES) * width;
  const wait = odd(i, 2) * 0.35;
  const drift = (odd(i, 3) - 0.5) * 50;
  const turns = 2 + 3 * odd(i, 4);
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (fall.get() - wait) / (1 - 0.35)));
    return {
      opacity: t <= 0 || t >= 1 ? 0 : t > 0.8 ? (1 - t) * 5 : 1,
      transform: [{ translateX: drift * t + 8 * Math.sin(t * 9 + i) }, { translateY: -20 + t * (tall + 10) }, { rotate: `${turns * 360 * t}deg` }, { scaleY: Math.cos(t * 14 + i) }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: x, top: 0, width: 7, height: 11, borderRadius: 2, backgroundColor: TINTS[i % TINTS.length].color }, style]} />;
}

const styles = StyleSheet.create({
  wait: { fontFamily: GF.medium, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 9 },
  rowClose: { paddingVertical: 5 },
  place: { width: 14, textAlign: 'center', fontFamily: GF.semi, fontSize: 16, lineHeight: 22 },
  name: { fontSize: 16.5, lineHeight: 22 },
  kind: { fontFamily: GF.medium, fontSize: 14.5, lineHeight: 20 },
  score: { fontFamily: GF.bold, fontSize: 18, lineHeight: 24, minWidth: 30, textAlign: 'right' },
});
