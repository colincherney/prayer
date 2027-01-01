// Crossroads in a room: everybody reads the same story and votes at each crossroads, and all the pals walk the way that
// most of them chose. Shown by the party page for ask, shown and end when the game is crossroads. The picture, the
// signs and the story page are the same ones as when you play alone (src/games/crossroads).
//
// Nobody sees a vote before the vote is over. Then it goes one thing at a time: who stands on which sign, the coin if
// one is needed, the sign that swings, everybody setting off, and what came of it.

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeOut, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import type { PetId } from '@/components/pets/registry';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import { Coin, TOSS } from '../../crossroads/Coin';
import { AT_BOOK, FORKS, turnsFor, type Turn } from '../../crossroads/road';
import { RoadPicture, wholeHeight, type Walker } from '../../crossroads/Picture';
import { inWords, remember, roomStory, settledBy, type Seen } from '../../crossroads/rules';
import { Signs } from '../../crossroads/Signs';
import { Edge, Paragraph, Question, StoryPage, Truth, Turns } from '../../crossroads/Story';
import { Button, GF, useGameColors } from '../../ui';
import { TINTS, type Party, type Player, type Room } from '../types';
import { roadLow } from './place';
import { useRoomSize } from './RoomFrame';
import { callOut, playerName, Seat } from './Seat';
import { TimeLine } from './TimeLine';
import { capital, HOST_GONE, meFirst, together, voteTooLate } from './words';

/** How long everybody looks at the votes before anything else happens, in milliseconds. */
const LOOKS = 950;
/** From the sign that swings to what came of it. */
const SWINGS = 640;
/** A pal on a sign is this wide, when there is room. */
const VOTER = 42;
/** And this far from the next one: most of them leave some air around themselves. */
const ELBOWS = 36;

export function RoadStage({ party }: { party: Party }) {
  return party.room ? <RoadRoom party={party} room={party.room} /> : null;
}

function RoadRoom({ party, room }: { party: Party; room: Room }) {
  const reduce = useReducedMotion();
  const { theme } = useTheme();
  const c = useGameColors('crossroads');
  const { width, small } = useRoomSize();
  const { width: across, height } = useWindowDimensions();
  const { me, isHost, act, up } = party;
  const { stage, round, players } = room;

  // the turns of the road that this phone has been there for
  const [kept, setKept] = useState<Seen>(() => remember(null, room));
  const seen = remember(kept, room);
  if (seen !== kept) setKept(seen);
  // every new page has a number of its own
  const [page, setPage] = useState({ at: stage.at, round, n: 0 });
  if (page.at !== stage.at || page.round !== round) setPage({ at: stage.at, round, n: page.n + 1 });

  const ask = stage.at === 'ask' || stage.at === 'shown' ? stage.ask : null;
  const out = stage.at === 'shown';
  const end = stage.at === 'end';
  const chosen = stage.at === 'shown' ? (stage.chosen ?? 0) : null;
  const picks = stage.at === 'ask' || stage.at === 'shown' ? stage.picks : null;
  const settled = out && picks && ask ? settledBy(picks, ask.options.length) : 'votes';
  const coin = out && settled !== 'votes';

  // what I tapped shows at once, before the host's phone has heard of it
  const [tapped, setTapped] = useState<{ n: number; option: number } | null>(null);
  const mine = picks?.[me] ?? (stage.at === 'ask' && tapped?.n === page.n ? tapped.option : undefined);
  // somebody who came in halfway, or whose vote was still on its way
  const uncounted = out && tapped?.n === page.n - 1 && picks?.[me] === undefined;

  // the votes, then the sign that swings (1), then what came of it (2)
  const [told, setTold] = useState({ n: -1, step: 0 });
  const step = out && told.n === page.n ? told.step : 0;
  useEffect(() => {
    if (!out) return;
    const look = LOOKS + (coin && !reduce ? TOSS + 350 : coin ? 600 : 0);
    const n = page.n;
    const swing = setTimeout(() => {
      setTold({ n, step: 1 });
      authHaptic('select');
    }, look);
    const tell = setTimeout(() => setTold({ n, step: 2 }), look + (reduce ? 60 : SWINGS));
    return () => {
      clearTimeout(swing);
      clearTimeout(tell);
    };
  }, [out, coin, page.n, reduce]);
  useEffect(() => {
    if (end) prayerHaptic();
    else softHaptic();
  }, [end, page.n]);

  const ways = Array.from({ length: FORKS }, (_, i) => seen.turns[i]?.ways ?? 0);
  // (the way that was just chosen is not walked before its sign has swung)
  const taken = Array.from({ length: FORKS }, (_, i) => (i === round - 1 && out && step < 1 ? null : (seen.turns[i]?.taken ?? null)));
  const at = end ? AT_BOOK : out && step >= 1 ? round + 1 : round;
  const [from] = useState(stage.at === 'ask' && round === 1 ? 0 : at);

  const host = players.find(p => p.id === room.host);
  const walkers = useMemo(() => {
    // whoever leads walks in front, and you are never hidden behind anybody
    const first = players.filter(p => p.id === room.host);
    const rest = players.filter(p => p.id !== room.host && p.id !== me);
    const self = players.filter(p => p.id === me && p.id !== room.host);
    return [...first, ...rest, ...self].map(
      (p): Walker => ({ key: p.id, pal: p.pal as PetId, stage: 1, tint: TINTS[p.tint]?.color, name: p.id === me ? 'you' : undefined, faint: !p.here && p.id !== me, hop: picks && !out && (p.id in picks || (p.id === me && mine !== undefined)) ? 1 : 0 }),
    );
  }, [players, room.host, me, picks, out, mine]);

  const tie = settled === 'nobody' ? 'Nobody chose, so a coin decides.' : 'It is a tie, so a coin decides.';
  const came = ask && chosen !== null ? (ask.then?.[chosen] ?? '') : '';
  useSay(stage.at === 'end' ? `How it really went. ${stage.truth ?? ''}` : !ask ? null : !out ? ask.text : step === 2 ? `${coin ? `${tie} ` : ''}This way: ${ask.options[chosen ?? 0]}. ${came}` : null);

  // at the end the picture is part of the page, and moves with it
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    scrolled.set(e.contentOffset.y);
  });
  const moves = useAnimatedStyle(() => ({ transform: [{ translateY: -scrolled.get() }] }));
  useEffect(() => {
    if (!end) scrolled.set(0);
  }, [end, scrolled]);
  // (from one edge of the screen to the other, and at the end with a little less sky, so that the truth comes sooner)
  const aside = (across - width) / 2;
  const low = roadLow(height, across);
  const tall = end ? Math.round(wholeHeight(across) * (small ? 0.84 : 0.9)) : low;

  const stretches = useMemo(() => roomStory(room, seen), [room, seen]);
  // where a long story has pushed the signs off the page, the foot has a button that brings them into view
  const [under, setUnder] = useState(false);
  const [brought, setBrought] = useState(-1);
  return (
    <View style={[styles.page, { marginHorizontal: -aside, paddingHorizontal: aside }]}>
      {ask && stage.at !== 'end' ? (
        <View key="walk" style={{ flex: 1, paddingTop: low - 2 }}>
          <TimeLine key={page.round} seconds={stage.at === 'ask' ? stage.seconds : 1} up={up} waits={isHost} running={!out} color={c.main} />
          <View style={{ flex: 1, marginTop: 4 }}>
            <StoryPage key={seen.game} small stretches={stretches} column={width} reach={out ? 'end' : round > 1 || brought === round ? 'ask' : 'words'} onUnder={setUnder}>
              <Question key={`ask${round}`} small>{ask.text}</Question>
              <Votes key={`signs${round}`} ask={ask} width={width} players={players} me={me} mine={mine} picks={out ? picks : null} taken={step >= 1 ? chosen : null} out={out} onChoose={option => {
                setTapped({ n: page.n, option });
                act({ do: 'pick', id: me, round, option });
              }} />
              {step === 2 && coin ? <Text maxFontSizeMultiplier={1.4} style={[styles.tossed, { color: theme.inkSoft }]}>{tie.replace('It is', 'It was').replace('a coin decides', 'we tossed a coin')}</Text> : null}
              {step === 2 ? <Paragraph key={`came${round}`} fresh small style={{ marginTop: 4, marginBottom: 8 }}>{came}</Paragraph> : null}
            </StoryPage>
          </View>
        </View>
      ) : stage.at === 'end' ? (
        <View key="end" style={{ flex: 1 }}>
          <Animated.ScrollView entering={enterFade(500)} bounces={false} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: tall - 6, paddingBottom: 14 }}>
            {stage.truth ? <Truth truth={stage.truth} place={stage.ref ?? ''} /> : null}
            <Turns heading="The way we went" says={Array.from({ length: FORKS }, (_, i) => seen.turns[i]?.say ?? null)} />
          </Animated.ScrollView>
          <Edge bottom />
        </View>
      ) : null}
      <Animated.View pointerEvents="none" style={[styles.picture, moves]}>
        <RoadPicture
          low
          width={across}
          height={tall}
          ways={ways}
          taken={taken}
          at={at}
          from={from}
          whole={end}
          wait={out ? 260 : 0}
          walkers={walkers}
          label={`${inWords(players.length > 1 ? 'Everybody' : 'Your pal', at, ways, taken, end)}${coin ? ` ${tie}` : ''}`}>
          {coin && ask && chosen !== null && step < 2 ? <Toss key={page.n} words={tie} turn={turnsFor(ask.options.length)[chosen] ?? 'on'} gone={step >= 1} tall={low} /> : null}
        </RoadPicture>
      </Animated.View>
      <Foot>
        {stage.at === 'end' ? (
          isHost ? (
            <>
              <Button label="Another story" game="crossroads" onPress={() => act({ do: 'again' })} />
              <Button label="Pick another game" kind="quiet" onPress={() => act({ do: 'game', game: room.game })} style={{ marginTop: 8 }} />
            </>
          ) : (
            <Note>{room.gone ? HOST_GONE[room.gone] : 'Stay a while. The host can start another.'}</Note>
          )
        ) : out ? (
          step < 2 ? (
            <Note>{uncounted ? voteTooLate(round >= room.rounds) : coin ? tie : 'The votes are in.'}</Note>
          ) : isHost ? (
            <Button label={round >= room.rounds ? 'How did it really go?' : 'Walk on'} game="crossroads" onPress={() => act({ do: 'next' })} />
          ) : (
            <Note>{`${host ? capital(playerName(host)) : 'The host'} is leading the way.`}</Note>
          )
        ) : (
          <Waiting party={party} room={room} mine={mine} ways={ask?.options.length ?? 0} onSigns={under && brought !== round ? () => setBrought(round) : undefined} />
        )}
      </Foot>
    </View>
  );
}

/* ------------------------------ the votes ------------------------------ */

/** The signs, and once the vote is over, everybody on the sign they voted for. Before that only you, on yours. */
function Votes({
  ask,
  width,
  players,
  me,
  mine,
  picks,
  taken,
  out,
  onChoose,
}: {
  ask: { options: string[] };
  width: number;
  players: readonly Player[];
  me: string;
  mine: number | undefined;
  /** Null while people are still choosing. */
  picks: Readonly<Record<string, number>> | null;
  taken: number | null;
  out: boolean;
  onChoose: (option: number) => void;
}) {
  const on = ask.options.map((_, i) => meFirst(players, me).filter(p => (picks ? picks[p.id] === i : p.id === me && mine === i)));
  return (
    <Signs
      room
      options={ask.options}
      width={width}
      taken={taken}
      // once it is over nothing can be tapped, and nothing is lit but the way that is taken
      mine={out ? (mine ?? -1) : (mine ?? null)}
      lit={!out}
      above={on.map((who, i) => (who.length ? <Voters key={i} who={who} me={me} width={width - 100} /> : null))}
      said={on.map(who => (!out ? (who.length ? 'your vote' : '') : who.length ? `${who.length === 1 ? '1 vote' : `${who.length} votes`}: ${together(who.map(p => callOut(p, me)))}` : 'no votes'))}
      onChoose={onChoose}
    />
  );
}

function Voters({ who, me, width }: { who: readonly Player[]; me: string; width: number }) {
  const cell = Math.min(ELBOWS, width / who.length);
  return (
    <View style={{ flexDirection: 'row' }}>
      {who.map((p, i) => (
        <View key={p.id} style={{ width: cell, alignItems: 'center' }}>
          <Seat pal={p.pal} tint={p.tint} size={VOTER} arrive={p.id === me ? 0 : 120 + i * 90} />
        </View>
      ))}
    </View>
  );
}

/** The coin, in the air over everybody's heads, and why it is there. Once it has pointed the way it is put away. */
function Toss({ words, turn, gone, tall }: { words: string; turn: Turn; gone: boolean; tall: number }) {
  const { theme } = useTheme();
  const size = Math.min(46, Math.round(tall * 0.34));
  return (
    <View pointerEvents="none" style={styles.toss}>
      <Animated.View entering={enterFade(200)} exiting={FadeOut.duration(260)} style={[styles.why, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} adjustsFontSizeToFit style={[styles.whyText, { color: theme.ink }]}>{words}</Text>
      </Animated.View>
      {gone ? null : (
        <Animated.View exiting={FadeOut.duration(260)} style={{ position: 'absolute', top: Math.round(tall * 0.52 - size / 2) + 6 }}>
          <Coin turn={turn} size={size} high={tall * 0.44} wait={260} />
        </Animated.View>
      )}
    </View>
  );
}

/* ------------------------------ the foot of the page ------------------------------ */

/** Always the same height while the story is told, so that nothing above it moves. */
function Foot({ children }: { children: React.ReactNode }) {
  return <View style={styles.foot}>{children}</View>;
}

function Note({ children }: { children: string }) {
  const { theme } = useTheme();
  return <Text maxFontSizeMultiplier={1.3} accessibilityLiveRegion="polite" style={[styles.note, { color: theme.inkSoft }]}>{children}</Text>;
}

/** Who we are waiting for, as a number. In a room with friends the host need not wait for the last few. */
function Waiting({ party, room, mine, ways, onSigns }: { party: Party; room: Room; mine: number | undefined; ways: number; /** Brings the signs into view, where some are still under the edge of the page. */ onSigns?: () => void }) {
  const { stage, players } = room;
  // (somebody who comes in halfway is not waited for: they were not here when the question came up)
  const [asked, setAsked] = useState(() => ({ round: room.round, ids: players.map(p => p.id) }));
  if (asked.round !== room.round) setAsked({ round: room.round, ids: players.map(p => p.id) });
  const picks = stage.at === 'ask' ? stage.picks : {};
  const has = (p: Player) => p.id in picks || (p.id === party.me && mine !== undefined);
  const counted = players.filter(p => asked.ids.includes(p.id) && (p.here || has(p)));
  const done = counted.filter(has).length;
  if (mine === undefined && onSigns) return <Button label={ways === 2 ? 'See both ways' : `See all ${ways === 3 ? 'three' : ways === 4 ? 'four' : ways} ways`} kind="quiet" onPress={onSigns} />;
  const words = mine === undefined ? 'Tap the way you would go.' : done < counted.length ? `${done} of ${counted.length} have chosen.` : 'Everyone has chosen.';
  if (!party.isHost || !room.code || mine === undefined || done === counted.length) return <Note>{words}</Note>;
  return (
    <View style={styles.both}>
      <View style={{ flex: 1 }}><Note>{words}</Note></View>
      <Button label="Count the votes" kind="quiet" onPress={() => party.act({ do: 'next' })} style={{ paddingHorizontal: 18 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  // (cut off at the top, where the picture goes up under the name of the story at the end)
  page: { flex: 1, paddingTop: 4, overflow: 'hidden' },
  picture: { position: 'absolute', left: 0, top: 4 },
  toss: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  why: { marginTop: 8, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 4, maxWidth: '94%' },
  whyText: { fontFamily: GF.semi, fontSize: 14.5, lineHeight: 20 },
  tossed: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21 },
  foot: { minHeight: 50, marginTop: 8, justifyContent: 'center' },
  note: { fontFamily: GF.medium, fontSize: 16, lineHeight: 22, textAlign: 'center' },
  both: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
