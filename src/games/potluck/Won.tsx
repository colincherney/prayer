// Potluck, after the votes are counted: the card that won, large, in its sentence, and the pal who brought it taking a
// bow. Only now does anybody find out who laid what. Then the other dishes, and on to the next one.

import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import { Pet, type PetId } from '@/components/pets/registry';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { enterFade, enterUp, SPRING_LAND } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import { NEXT } from '../motion';
import type { Party, Player, Room, Stage } from '../party/types';
import { useRoomSize } from '../party/ui/RoomFrame';
import { callOut, playerName } from '../party/ui/Seat';
import { capital } from '../party/ui/words';
import { Button, GF } from '../ui';
import { aroundMe } from './cloth';
import { fill, tidyCard } from './fill';
import { useGrown } from './letters';
import { Paper } from './Paper';
import { FootNote, Round } from './Reader';
import { Sentence } from './Sentence';
import { Portrait, Table, tintOf } from './Table';
import { emptyTable, nobodyChose, sizeFor, titleFit, votesFor, whoBrought } from './words';

const NOBODY: string[] = [];
/** More winners than this are not each given a sentence: the page would have no end. */
const SENTENCES = 2;

type Dish = { card: string; who: Player | undefined; votes: number; won: boolean; gained: number };

export function Won({ party, room, stage }: { party: Party; room: Room; stage: Extract<Stage, { at: 'won' }> }) {
  const { theme } = useTheme();
  const { me, isHost, act } = party;
  const { width, small } = useRoomSize();
  const grown = useGrown();
  const last = room.round >= room.rounds;
  const dishes = stage.table.map((t, i): Dish => ({
    card: t.card,
    who: room.players.find(p => p.id === t.by),
    votes: Object.values(stage.votes).filter(v => v === i).length,
    won: stage.winners.includes(i),
    gained: stage.gained[t.by] ?? 0,
  }));
  const best = dishes.filter(d => d.won);
  const rest = dishes.filter(d => !d.won).sort((a, b) => b.votes - a.votes);
  const mine = best.some(d => d.who?.id === me);

  const title = !dishes.length ? 'An empty table' : whoBrought(best.map(d => (d.who ? callOut(d.who, me) : 'somebody who had to go')));
  const kind = !dishes.length ? emptyTable(room.round) : !best.length ? nobodyChose(room.round) : null;
  useSay(best.length ? `${title}. ${best.map(d => fill(stage.line, d.card)).join(' ')}` : `${title}. ${kind}`);

  useEffect(() => {
    if (!best.length) return;
    if (mine) prayerHaptic();
    else authHaptic('success');
    // (once, as the page comes up)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const host = room.players.find(p => p.id === room.host);
  const guests = room.players.filter(p => p.here);
  const pal = best.length === 1 ? (small ? 104 : 128) : best.length === 2 ? (small ? 88 : 108) : Math.min(84, (width / Math.max(1, best.length)) * 1.15);
  const wide = best.length === 1 && !small ? 23 : 20;
  const head = titleFit(title, width / grown);
  return (
    <Round
      foot={
        isHost ? (
          <Button label={last ? 'See the scores' : 'Next dish'} game="potluck" onPress={() => act({ do: 'next' })} />
        ) : (
          <FootNote>{last ? 'That was the last dish. The scores are on their way.' : host ? `${capital(playerName(host))} is fetching the next dish.` : 'The next dish is on its way.'}</FootNote>
        )
      }>
      <View style={{ alignItems: 'center' }}>
        {best.length ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: -pal * 0.2 }}>
            {best.map((d, i) => (d.who ? <Bow key={i} who={d.who} size={pal} turn={i} crowd={best.length} /> : null))}
          </View>
        ) : null}
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { fontSize: head.size, lineHeight: head.size * 1.28, maxWidth: head.box && head.box * grown, color: theme.ink }]}>{title}</Text>
        {kind ? <Text maxFontSizeMultiplier={1.3} style={[styles.kind, { color: theme.inkSoft }]}>{kind}</Text> : null}
      </View>

      {best.length > SENTENCES || !best.length ? (
        <Animated.View entering={enterFade(300)}>
          <Paper big>
            <Sentence line={stage.line} card={null} size={sizeFor(stage.line.length, (width - 40) / grown, { most: 21 })} />
          </Paper>
        </Animated.View>
      ) : (
        best.map((d, i) => (
          <Animated.View key={i} entering={enterFade(300)}>
            <Paper big>
              <Sentence line={stage.line} card={d.card} size={sizeFor(fill(stage.line, d.card).length, (width - 40) / grown, { most: wide })} />
              <Text maxFontSizeMultiplier={1.3} style={[styles.votes, { color: theme.inkSoft }]}>{`${votesFor(d.votes)}, ${d.gained} points`}</Text>
            </Paper>
          </Animated.View>
        ))
      )}

      {/* everybody is at the table, and every plate is empty */}
      {!dishes.length && guests.length ? (
        <Animated.View entering={enterFade(300)} style={styles.bare}>
          <Table width={width} guests={aroundMe(guests, me)} laid={NOBODY} me={me} />
        </Animated.View>
      ) : null}

      {(best.length > SENTENCES ? [...best, ...rest] : rest).map((d, i) => (
        <Animated.View key={i} entering={enterUp(i + 2)}>
          <Row dish={d} me={me} counted={best.length > 0} />
        </Animated.View>
      ))}
    </Round>
  );
}

/** One of the other dishes, and who brought it. */
function Row({ dish, me, counted }: { dish: Dish; me: string; counted: boolean }) {
  const { theme } = useTheme();
  const { who, card, votes, gained } = dish;
  const name = who ? callOut(who, me) : 'somebody who had to go';
  const words = tidyCard(card);
  return (
    <View accessible accessibilityLabel={`${words}, from ${name}. ${votes ? votesFor(votes) : 'No votes'}${gained ? `, ${gained} points` : ''}.`} style={[styles.row, { borderTopColor: theme.line }]}>
      {who ? <Portrait pal={who.pal} tint={who.tint} size={50} /> : <View style={{ width: 50 }} />}
      <View style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.card, { color: theme.ink }]}>{words}</Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.from, { color: theme.inkSoft }]}>{name}</Text>
      </View>
      {counted ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.count, { color: votes ? theme.ink : theme.inkSoft }]}>{votesFor(votes)}</Text>
          {gained ? <Text maxFontSizeMultiplier={1.3} style={[styles.from, { color: theme.inkSoft }]}>{`+${gained}`}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------ the bow ------------------------------ */

const FEET = 0.925;
/** The card drops into the line first. Then the pal is glad about it, and in a tie each a little after the one before. */
const GLAD_AT = 300;

/** The pal who brought it, up in front of its chair: two hops (or one, in a crowd), a bow, and hearts. */
function Bow({ who, size, turn, crowd }: { who: Player; size: number; turn: number; crowd: number }) {
  const reduce = useReducedMotion();
  const color = tintOf(who.tint);
  const y = useSharedValue(0);
  const bow = useSharedValue(0);
  const wait = GLAD_AT + turn * NEXT;
  const many = crowd > 2;
  useEffect(() => {
    if (reduce) return;
    const up = (by: number) => withTiming(-size * by, { duration: 190, easing: Easing.out(Easing.quad) });
    const down = () => withTiming(0, { duration: 170, easing: Easing.in(Easing.quad) });
    y.set(withDelay(wait, many ? withSequence(up(0.24), down()) : withSequence(up(0.24), down(), up(0.17), down())));
    bow.set(withDelay(wait + (many ? 400 : 760), withSequence(withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }), withTiming(1, { duration: 340 }), withSpring(0, SPRING_LAND))));
  }, [reduce, size, wait, many, y, bow]);
  // seen from the front, a bow is a pal growing shorter from the top
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }, { scaleY: 1 - 0.2 * bow.get() }, { scaleX: 1 + 0.06 * bow.get() }] }));
  const tall = (size * 260) / 240;
  const feet = tall * FEET;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${capital(playerName(who))} takes a bow`} style={{ width: size, height: feet + size * 0.14, marginHorizontal: crowd > 2 ? -size * 0.08 : 4 }}>
      {/* the back of its own chair, as at the table: a white lamb would be lost on a pale page */}
      <Svg width={size} height={feet + size * 0.14} style={StyleSheet.absoluteFill}>
        <Rect x={size * 0.09} y={tall * 0.2} width={size * 0.82} height={feet - tall * 0.2} rx={size * 0.26} fill={mixColors(color, '#000000', 0.2)} />
        <Rect x={size * 0.09 + 4} y={tall * 0.2 + 4} width={size * 0.82 - 8} height={feet - tall * 0.2 - 4} rx={size * 0.23} fill={color} />
        <Ellipse cx={size / 2} cy={feet + size * 0.02} rx={size * 0.45} ry={size * 0.115} fill={mixColors(color, '#1A1208', 0.42)} />
        <Ellipse cx={size / 2} cy={feet - size * 0.008} rx={size * 0.45} ry={size * 0.115} fill={mixColors(color, '#FFFFFF', 0.28)} />
      </Svg>
      <Animated.View style={[{ transformOrigin: '50% 92%' }, style]}>
        {/* (one winner blinks and breathes; when there are more of them they stand still once they have bowed) */}
        <Pet id={who.pal as PetId} stage={1} size={size} animated={crowd === 1} />
      </Animated.View>
      {HEARTS.slice(0, many ? 2 : HEARTS.length).map(([x, delay, s, heart], i) => (
        <Heart key={i} left={size * x} top={tall * 0.42} size={size * s} rise={size * 0.35} delay={wait + delay} color={heart} />
      ))}
    </View>
  );
}

/** Where each heart rises (as a part of the pal's width), when, how big it is and its color. */
const HEARTS = [
  [0.06, 0, 0.17, '#E8998A'],
  [0.8, 110, 0.14, '#F2C462'],
  [0.2, 300, 0.12, '#C2607E'],
  [0.72, 420, 0.17, '#E8998A'],
  [0.02, 620, 0.12, '#F2C462'],
  [0.86, 740, 0.13, '#C2607E'],
] as const;

function Heart({ left, top, size, rise, delay, color }: { left: number; top: number; size: number; rise: number; delay: number; color: string }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (!reduce) p.set(withDelay(delay, withTiming(1, { duration: 1200, easing: Easing.out(Easing.quad) })));
  }, [reduce, delay, p]);
  const style = useAnimatedStyle(() => {
    const k = p.get();
    // with reduced motion on, they are simply there
    return { opacity: reduce ? 1 : k === 0 ? 0 : Math.min(1, k * 6) * Math.min(1, (1 - k) * 2.6), transform: [{ translateY: reduce ? 0 : -rise * k }, { scale: reduce ? 1 : 0.7 + 0.4 * k }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left, top }, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d="M12 21 C5 15 2 11.5 2 8.5 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.5 C22 11.5 19 15 12 21 Z" fill={color} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: GF.bold, textAlign: 'center', marginTop: 8 },
  kind: { fontFamily: GF.medium, fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 4, maxWidth: 310 },
  bare: { flexGrow: 1, justifyContent: 'center' },
  votes: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  card: { fontFamily: GF.semi, fontSize: 16, lineHeight: 21 },
  from: { fontFamily: GF.medium, fontSize: 13.5, lineHeight: 18, marginTop: 1 },
  count: { fontFamily: GF.semi, fontSize: 15, lineHeight: 20 },
});
