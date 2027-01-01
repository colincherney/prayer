// Before a game: everyone who is here sits round the fire, and the room's code hangs over them for anybody to read out.
// The host sends the invitation, picks the game and starts it. Everyone else waits, warmly, and can poke their own pal:
// it hops on every phone in the room, so that people find out who is who.

import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { downloadUrl } from '@/lib/appLinks';
import { inviteText } from '@/lib/roomInvite';
import { useSay } from '@/lib/say';

import { evenWidth } from '../../happened/words';
import { Levels } from '../../levels';
import { gameOf } from '../../list';
import { Button, GF, shareWords } from '../../ui';
import { ChoicesButton, WhoComes } from '../../whoami/WhoComes';
import { levelOf } from '../engine';
import { ROOM_MAX, type Party, type Player, type Room } from '../types';
import { Board, Clearing, useClearing, WIDE } from './Clearing';
import { GameCard, GamePicker } from './GamePicker';
import { RING, ringFor, ringHigh } from './place';
import { ScenePage, useRoomSize } from './RoomFrame';
import { playerName, Seat, seatAt } from './Seat';
import { capital, fireLine, HOST_QUIET, newsOf, ROOM_LEVELS } from './words';

/**
 * A place by the fire for each colour (TINTS), so that somebody keeps the same one while others come and go, and has it
 * on every phone. In the order the colours are given out, so that a half-empty ring looks even. `y` is how far below
 * the back row the cushion is; the ones at the back are a little smaller.
 */
const PLACES = [
  { x: 175, y: 188, s: 1.08 },
  { x: 175, y: -6, s: 0.9 },
  { x: 62, y: 90, s: 1 },
  { x: 288, y: 90, s: 1 },
  { x: 66, y: 0, s: 0.9 },
  { x: 284, y: 180, s: 1.04 },
  { x: 284, y: 0, s: 0.9 },
  { x: 66, y: 180, s: 1.04 },
] as const;
const PAL = 80;
/** Where the back row sits, and where the grass begins behind it. */
const BACK = RING.back;
const HORIZON = 127;

export function WaitingRoom({ party, room, onLeave }: { party: Party; room: Room; onLeave: () => void }) {
  const { theme } = useTheme();
  const { width, page, clear, big, small } = useRoomSize();
  const { isHost, me, act } = party;
  const people = room.players.length;
  const friends = room.code !== '';
  const full = people >= ROOM_MAX;
  // (a pal gives up its place to a friend who comes, so with a pal among them there is always room for one more)
  const crowd = full && (!friends || room.players.every(p => !p.bot));
  const { news, tell } = useNews(room.players, me);
  const mine = room.players.find(p => p.id === me);
  const line = room.gone ? HOST_QUIET : fireLine(people, crowd ? people : ROOM_MAX + 1, mine ? playerName(mine) : 'here', isHost, friends);
  useSay(line);
  useSay(news);

  /** My own pal hops at once, and on the other phones a moment later. */
  const [hops, setHops] = useState(0);
  const hello = () => {
    setHops(n => n + 1);
    act({ do: 'hop', id: me });
    if (people > 1) tell('Everybody saw that.');
    else softHaptic();
  };

  const game = gameOf(room.game)!;
  const { near, says, folds } = ringFor({ clear, page, big, host: isHost, small });
  // Where there is no room for the two rows of choices that Who Am I? has, they are one button, and that opens over
  // everything else on the page.
  const [choosing, setChoosing] = useState(false);
  const folded = folds && room.game === 'whoami';
  const open = folded && choosing;
  const brief = !says && !open;
  const about = room.game === 'potluck' && people === 2 ? 'It takes three to lay a table, so a pal will sit in.' : game.line;
  const invite = (kind: 'main' | 'quiet', style?: StyleProp<ViewStyle>) => (
    <Button label="Send the invite" kind={kind} disabled={crowd} onPress={() => shareWords(inviteText(room.code, downloadUrl()))} style={style} />
  );
  return (
    <ScenePage
      onBack={onLeave}
      backLabel="Leave the room"
      scene={size => <Ring {...size} near={near} room={room} me={me} hops={hops} onHello={hello} onSendHome={isHost ? id => act({ do: 'pal-', id }) : undefined} />}
      footer={
        isHost ? (
          <Button label={`Start ${game.name}`} game={room.game} disabled={people < 2} onPress={() => act({ do: 'start' })} />
        ) : (
          <View style={styles.wait}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.waitText, { color: theme.ink }]}>Waiting for the host to start</Text>
          </View>
        )
      }>
      {/* (a screen reader says the news, and not each time that it is over) */}
      <Text maxFontSizeMultiplier={small ? 1.1 : 1.3} accessibilityLiveRegion={news ? 'polite' : 'none'} {...(small && !news && !room.gone ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.85 } : null)} style={[styles.count, small && styles.countSmall, { color: news ? theme.ink : theme.inkSoft, maxWidth: evenWidth(news ?? line, small ? 14 * Math.min(big, 1.1) : 15 * Math.min(big, 1.3), width) }]}>{news ?? line}</Text>
      {isHost ? (
        <>
          {open ? null : <View style={styles.buttons}>
            {friends ? invite(people < 2 ? 'main' : 'quiet', { flex: 1.5, paddingHorizontal: 10 }) : null}
            <Button label="Add a pal" kind="quiet" disabled={full} onPress={() => act({ do: 'pal+' })} style={{ flex: 1, paddingHorizontal: 10 }} />
          </View>}
          <View style={{ marginTop: small ? 8 : 12 }}>
            {open ? null : <GamePicker value={room.game} onPick={g => act({ do: 'game', game: g })} />}
            {room.game === 'potluck' ? (
              <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: theme.inkSoft, maxWidth: evenWidth(about, 14.5 * Math.min(big, 1.3), width - 12) }]}>{about}</Text>
            ) : folded && !open ? null : (
              // for the whole room, whatever it plays next
              <Levels game={room.game} level={levelOf(room)} onPick={level => {
                act({ do: 'level', level });
                // (where there is no line for it, what it means is told over the buttons for a moment)
                if (brief && room.game !== 'potluck') tell(ROOM_LEVELS[room.game][level]);
              }} says={ROOM_LEVELS[room.game]} brief={brief} style={{ marginTop: 8 }} />
            )}
            {/* (under the level, so that nothing moves when this game is picked. It is in sight on every phone: some people would not play without it) */}
            {room.game === 'whoami' && (!folded || open) ? <WhoComes style={{ marginTop: 8 }} /> : null}
            {folded ? <ChoicesButton level={levelOf(room)} open={open} onPress={() => setChoosing(!open)} style={styles.choices} /> : null}
          </View>
        </>
      ) : (
        // first what we are going to play: on a small phone there is no room for more
        <View style={{ gap: 12, marginTop: small ? 8 : 12 }}>
          <GameCard game={room.game} level={levelOf(room)} />
          {friends ? invite('quiet') : null}
        </View>
      )}
    </ScenePage>
  );
}

/**
 * "The blue lamb is here." for a moment after something has happened (newsOf in words.ts), and null the rest of the
 * time. `tell` puts something of our own there.
 */
function useNews(players: readonly Player[], me: string): { news: string | null; tell: (news: string) => void } {
  const [known, setKnown] = useState<{ players: readonly Player[]; news: string | null; n: number }>({ players, news: null, n: 0 });
  if (known.players !== players) {
    const news = newsOf(known.players, players, me, playerName);
    setKnown({ players, news: news ?? known.news, n: known.n + (news ? 1 : 0) });
  }
  const { news, n } = known;
  useEffect(() => {
    if (!news) return;
    softHaptic();
    const t = setTimeout(() => setKnown(k => ({ ...k, news: null })), 2600);
    return () => clearTimeout(t);
  }, [news, n]);
  return { news, tell: said => setKnown(k => ({ ...k, news: said, n: k.n + 1 })) };
}

/** The code on its board, the fire, and a cushion for everyone who could come. */
function Ring({
  width,
  sky,
  near,
  room,
  me,
  hops,
  onHello,
  onSendHome,
}: {
  width: number;
  sky: number;
  /** How close together they sit, so that there is room for what stands under them (place.ts). */
  near: number;
  room: Room;
  me: string;
  /** How often I have poked my own pal. */
  hops: number;
  onHello: () => void;
  onSendHome?: (id: string) => void;
}) {
  const c = useClearing();
  const k = width / WIDE;
  const words = room.code ? undefined : 'You and the pals';
  // who was here when this page opened comes in one after another; anybody later comes straight in
  const [early] = useState(() => room.players.map(p => p.id));
  // where the rows are close, a name has one line: a second one would lie over whoever sits in front
  const tight = near < 0.85;
  const cell = (tight ? 122 : 113) * k;
  const seats = PLACES.map((place, tint) => ({ x: place.x, y: place.y * near, tint, size: PAL * place.s * near * k, p: room.players.find(x => x.tint === tint) }));
  return (
    <Clearing width={width} sky={sky} tall={ringHigh(near)} horizon={HORIZON} fire={{ x: WIDE / 2, y: BACK + 100 * near, s: 0.74 * near }}>
      <Board width={width} sky={sky} code={room.code || undefined} words={words} />
      {seats.map(({ x, y, size, tint, p }) => {
        const order = p ? early.indexOf(p.id) : -1;
        return (
          <View key={tint} pointerEvents="none" style={{ position: 'absolute', left: x * k - size / 2, top: (BACK + y) * k - seatAt(size) }}>
            <Seat
              key={p?.id ?? 'empty'}
              pal={p?.pal}
              tint={tint}
              size={size}
              faint={p ? !p.here : undefined}
              arrive={order < 0 ? 60 : 160 + order * 120}
              hop={p?.id === me ? hops : (p?.hops ?? 0)}
              animated={p?.id === me}
            />
          </View>
        );
      })}
      {/* the names are on top of everything, so that nobody stands in front of one */}
      {seats.map(({ x, y, size, tint, p }) => {
        if (!p) return null;
        const mine = p.id === me;
        const name = mine ? 'you' : playerName(p);
        const at = { left: x * k - cell / 2, top: (BACK + y) * k + size * 0.14, width: cell };
        const text = (
          <Animated.Text
            entering={enterFade(300)}
            maxFontSizeMultiplier={1.1}
            numberOfLines={tight ? 1 : 2}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.name, { color: c.ink, fontFamily: mine ? GF.bold : GF.semi }, (tight || k < 1) && { fontSize: 12, lineHeight: 15 }]}>
            {p.here ? name : `${name}, away`}
            {p.bot && onSendHome ? <Text style={{ color: c.soft, fontFamily: GF.bold, fontSize: 15 }}>{'\u00A0\u00D7'}</Text> : null}
          </Animated.Text>
        );
        if (mine) {
          // the whole of my pal, from its ears to its name, is there to be poked
          const up = seatAt(size) * 0.9;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`You, ${playerName(p)}. Say hello`}
              onPress={onHello}
              style={[styles.nameRow, { left: at.left, width: cell, top: at.top - up, paddingTop: up, paddingBottom: 6 }]}>
              {text}
            </Pressable>
          );
        }
        return p.bot && onSendHome ? (
          <PressScale
            key={p.id}
            accessibilityRole="button"
            accessibilityLabel={`${capital(name)}. Send it home`}
            hitSlop={{ top: 18, bottom: 12 }}
            onPress={() => onSendHome(p.id)}
            style={[styles.nameRow, at]}>
            {text}
          </PressScale>
        ) : (
          <View key={p.id} style={[styles.nameRow, at]}>{text}</View>
        );
      })}
    </Clearing>
  );
}

const styles = StyleSheet.create({
  wait: { minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  waitText: { fontFamily: GF.semi, fontSize: 17, lineHeight: 23, textAlign: 'center' },
  count: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21, textAlign: 'center', alignSelf: 'center', marginTop: 6, minHeight: 21 },
  countSmall: { fontSize: 14, lineHeight: 20, marginTop: 5, minHeight: 20 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 8 },
  line: { fontFamily: GF.medium, fontSize: 14.5, lineHeight: 20, textAlign: 'center', alignSelf: 'center', marginTop: 8, minHeight: 40 },
  choices: { marginLeft: 0, marginTop: 8, justifyContent: 'center', minHeight: 52 },
  nameRow: { position: 'absolute', alignItems: 'center' },
  name: { fontSize: 13, lineHeight: 16.5, textAlign: 'center', flexShrink: 1 },
});
