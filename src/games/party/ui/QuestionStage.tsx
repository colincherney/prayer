// A question that everyone answers at once: Who Am I?, Did That Happen? and Emoji Stories. The same page stays up while
// people choose and when the answer comes out. Only the middle changes, so nothing jumps: the question at the top, the
// answers to tap under it, everyone along the foot, and one line (or the host's button) at the very bottom.

import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import type { Mark } from '../../emoji/rules';
import { gameOf } from '../../list';
import { Button, GF, RIGHT, useGameColors, WRONG } from '../../ui';
import type { Ask, Party, Room, Stage } from '../types';
import { Bench } from './Bench';
import { ANSWER_GROWS, answerText, ASIDE, type Page, pageFor } from './place';
import { Question } from './Question';
import { RoomPage, useRoomSize } from './RoomFrame';
import { callOut } from './Seat';
import { TimeLine } from './TimeLine';
import { answerWidth, forFun, gotIt, meFirst, TOO_LATE, WAITS_FOR_HOST } from './words';

type Asked = Extract<Stage, { at: 'ask' | 'shown' }>;

/** Felt once for each page, whatever else changes on it. */
function useTurnOfPage(out: boolean, round: number, right: boolean) {
  useEffect(() => {
    if (!out) softHaptic();
    else if (right) authHaptic('success');
    else softHaptic();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [out, round]);
}

export function QuestionStage({ party, room, stage, onLeave }: { party: Party; room: Room; stage: Asked; onLeave: () => void }) {
  const { theme } = useTheme();
  const c = useGameColors(room.game);
  const { me, isHost, act, up } = party;
  const { ask, picks } = stage;
  const { round } = room;
  const out = stage.at === 'shown';
  const last = round >= room.rounds;
  const { clear, width, big } = useRoomSize();
  // who gets how much of the page: the clues of Who Am I? need the most, and there the rest makes room for them
  const page = pageFor({ clear, width, big, answers: ask.options.length, labels: ask.options, clues: ask.show === 'clues' });

  // What I tapped shows at once, before the host's phone has heard of it. Somebody who came in halfway through is not
  // in this round, and can still play along on their own screen.
  const [tapped, setTapped] = useState<{ round: number; option: number } | null>(null);
  const mine = picks[me] ?? (tapped?.round === round ? tapped.option : undefined);
  // Who was here when the question came up. Anybody who comes in later is never shown as the one we are waiting for.
  const [asked, setAsked] = useState(() => ({ round, ids: room.players.map(p => p.id) }));
  if (asked.round !== round) setAsked({ round, ids: room.players.map(p => p.id) });

  // how I did each time, for the lamps along the top of the puppet theatre
  const [marks, setMarks] = useState<readonly (Mark | null)[]>([]);
  if (out && mine !== undefined && ask.answer !== undefined && !marks[round - 1]) setMarks(Array.from({ length: room.rounds }, (_, i) => (i === round - 1 ? (mine === ask.answer ? 'right' : 'wrong') : (marks[i] ?? null))));

  const answered = (id: string) => id in picks || (id === me && mine !== undefined);
  const waiting = room.players.filter(p => p.here && asked.ids.includes(p.id) && !answered(p.id)).length;
  const count = room.players.filter(p => asked.ids.includes(p.id) && (p.here || answered(p.id))).length;

  // The host need not wait for the last few. (The pals are never slow once you have answered.)
  const canSkip = isHost && !out && room.code !== '' && mine !== undefined && waiting > 0;

  const right = out && ask.answer !== undefined && mine === ask.answer;
  // In this round are the ones who were here when it began, and an answer is in once the host has it.
  const late = stage.at === 'shown' && !(me in stage.gained);
  const uncounted = out && mine !== undefined && !(me in picks);
  const winners = stage.at === 'shown' ? meFirst(room.players, me).filter(p => stage.gained[p.id] > 0) : [];
  const playing = stage.at === 'shown' ? Object.keys(stage.gained).length : 0;
  const news = out ? gotIt(winners.map(p => callOut(p, me)), playing) : waiting ? `${count - waiting} of ${count} have answered.` : 'Everyone is in.';
  useSay(out ? `${ask.answer === undefined ? '' : `The answer: ${ask.options[ask.answer]}. `}${ask.why ?? ''} ${news}` : ask.show === 'clues' ? ask.lines?.[ask.lines.length - 1] : ask.show === 'words' ? ask.text : 'Which story is this?');
  useTurnOfPage(out, round, right);

  const choose = (option: number) => {
    if (out || mine !== undefined) return;
    setTapped({ round, option });
    act({ do: 'pick', id: me, round, option });
  };

  const told = late ? forFun(last) : uncounted ? TOO_LATE : out ? (last ? 'The scores are on their way.' : 'The next one is on its way.') : mine === undefined ? (ask.show === 'clues' ? 'Fewer clues, more points.' : 'Tap what you think.') : !waiting ? 'Let\u2019s see.' : page.news ? 'Now we wait for the others.' : news;
  return (
    <RoomPage
      low={page.low}
      title={room.gone ? WAITS_FOR_HOST : gameOf(room.game)!.name}
      right={`${round} of ${room.rounds}`}
      onBack={onLeave}
      footer={
        <View style={[styles.foot, page.low && { minHeight: 44 }]}>
          {out && isHost ? (
            <Button label={last ? 'See the scores' : 'Next'} game={room.game} onPress={() => act({ do: 'next' })} />
          ) : (
            <View style={styles.both}>
              <Text maxFontSizeMultiplier={1.3} style={[styles.footText, { color: theme.inkSoft, flex: 1, textAlign: canSkip ? 'left' : 'center' }]}>
                {told}
              </Text>
              {canSkip ? <Button label="Show it" kind="quiet" onPress={() => act({ do: 'next' })} style={{ paddingHorizontal: 20 }} /> : null}
            </View>
          )}
        </View>
      }>
      <TimeLine key={round} seconds={stage.at === 'ask' ? stage.seconds : 1} up={up} waits={isHost} running={!out} color={c.main} />
      <Question ask={ask} round={round} rounds={room.rounds} out={out} mine={mine} marks={Array.from({ length: room.rounds }, (_, i) => marks[i] ?? null)} color={c} middle={page.middle} news={page.news ? undefined : news} />
      <Options ask={ask} out={out} mine={mine} page={page} onPick={choose} />
      {page.news ? <Text maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit accessibilityLiveRegion="polite" style={[styles.news, { color: out ? theme.ink : theme.inkSoft }]}>{news}</Text> : null}
      <Bench players={room.players} me={me} answered={out ? null : new Set(room.players.map(p => p.id).filter(answered))} gained={stage.at === 'shown' ? stage.gained : undefined} pal={page.pal} />
    </RoomPage>
  );
}

/* ------------------------------ the answers ------------------------------ */

/**
 * Two by two, so that the longest stories fit on the smallest phone and there is room for the question over them. There
 * are four of them, or as few as two and as many as six, by how hard the room has it. An odd one out stands in the middle.
 */
function Options({ ask, out, mine, page, onPick }: { ask: Ask; out: boolean; mine: number | undefined; page: Page; onPick: (i: number) => void }) {
  const { width } = useRoomSize();
  const { gap } = page;
  const half = (width - gap) / 2;
  const rows = Array.from({ length: Math.ceil(ask.options.length / 2) }, (_, r) => ask.options.slice(r * 2, r * 2 + 2));
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
          {row.map((label, k) => {
            const i = r * 2 + k;
            const state = out ? (i === ask.answer ? 'right' : i === mine ? 'wrong' : 'dim') : mine === undefined ? 'open' : i === mine ? 'picked' : 'dim';
            return <Option key={i} label={label} state={state} wide={half} high={page.option} onPress={() => onPick(i)} />;
          })}
        </View>
      ))}
    </View>
  );
}

/**
 * The games' answer button (`Choice` in src/games/ui.tsx), in the party's sizes. Here the right answer and your own
 * stay as bright as they were when they can no longer be tapped, for a whole room is reading them.
 */
function Option({ label, state, wide, high, onPress }: { label: string; state: 'open' | 'picked' | 'right' | 'wrong' | 'dim'; wide: number; high: number; onPress: () => void }) {
  const { theme } = useTheme();
  const { big } = useRoomSize();
  const reduce = useReducedMotion();
  const x = useSharedValue(0);
  useEffect(() => {
    if (state === 'wrong' && !reduce) x.set(withSequence(withTiming(-6, { duration: 50 }), withTiming(6, { duration: 60 }), withTiming(-3, { duration: 60 }), withTiming(0, { duration: 60 })));
  }, [state, reduce, x]);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const edge = state === 'right' ? RIGHT : state === 'wrong' ? WRONG : state === 'picked' ? theme.accent : theme.line;
  const fill = state === 'right' ? `${RIGHT}30` : state === 'wrong' ? `${WRONG}24` : state === 'picked' ? `${theme.accent}1F` : theme.surface;
  const { size, lead, pad } = answerText(label, high);
  // (`flexGrow` and never `flex: 1`, here and on the two around it: on a phone that begins at no height at all, and a row
  // that is as high as what is in it would have none. All the answers would lie on top of each other.)
  const open = state === 'open';
  // It is the same button all along, and only stops being one: another in its place, in the middle of the tap, would cut
  // its spring short. And the face keeps its words inside (`collapsable={false}`), which an iPhone otherwise moves in and
  // out of it each time it dims.
  return (
    <Animated.View style={[{ width: wide }, shake]}>
      <PressScale
        haptic={open ? 'select' : null}
        scaleTo={open ? 0.97 : 1}
        accessibilityRole={open ? 'button' : 'text'}
        accessibilityLabel={`${label}${state === 'right' ? ', right' : state === 'wrong' ? ', not this one' : state === 'picked' ? ', your answer' : ''}`}
        onPress={open ? onPress : undefined}
        style={styles.grows}>
        <View collapsable={false} style={[styles.option, { minHeight: high, paddingVertical: pad, borderColor: edge, backgroundColor: fill, opacity: state === 'dim' ? 0.55 : 1 }]}>
          <Text maxFontSizeMultiplier={ANSWER_GROWS} adjustsFontSizeToFit numberOfLines={3} style={[styles.optionText, { fontSize: size, lineHeight: lead, color: theme.ink, maxWidth: answerWidth(label, size * Math.min(big, ANSWER_GROWS), wide - ASIDE) }]}>{label}</Text>
        </View>
      </PressScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  grows: { flexGrow: 1 },
  option: { flexGrow: 1, borderRadius: 18, borderWidth: 2, paddingHorizontal: 9, alignItems: 'center', justifyContent: 'center' },
  optionText: { fontFamily: GF.semi, textAlign: 'center' },
  news: { fontFamily: GF.semi, fontSize: 15, lineHeight: 20, textAlign: 'center', marginTop: 10, minHeight: 20 },
  foot: { minHeight: 50, justifyContent: 'center' },
  both: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  footText: { fontFamily: GF.medium, fontSize: 16, lineHeight: 22 },
});
