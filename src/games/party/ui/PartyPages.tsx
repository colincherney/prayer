// Everything people see when they play together, in order: the first page, the way in, the room round the fire, the game,
// and the scores. What goes on in a room is worked out behind useParty(); this only shows it.

import { Stack, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, View } from 'react-native';

import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import { gameOf } from '../../list';
import { markPlayed } from '../../saved';
import type { Party, PartyGame, Room } from '../types';
import { JoinPage } from './JoinPage';
import { LeaveSheet } from './LeaveSheet';
import { PotluckStage } from './PotluckStage';
import { QuestionStage } from './QuestionStage';
import { RoadStage } from './RoadStage';
import { RoomPage } from './RoomFrame';
import { ScoresPage } from './ScoresPage';
import { PickPage, StartPage } from './StartPage';
import { StatusPage } from './StatusPage';
import { WaitingRoom } from './WaitingRoom';
import { leaving, PARTY_GAMES, WAITS_FOR_HOST } from './words';

/** What the page was opened with. */
export type Asked = {
  /** The game that was picked already. */
  game?: PartyGame;
  /** Came by an invitation: straight into that room. */
  code?: string;
  /** A new one for each tap on a link, so that the same invitation works a second time. */
  tap?: string;
  /** Straight to where a code is typed. */
  join?: boolean;
  /** Straight into a game with the pals. */
  practice?: boolean;
};

/**
 * The letters of an invitation are right. If nobody answers to them it is most often the host's phone that is asleep: so it
 * is asked this many times more, before anybody reads "nobody". Letters that were typed may be wrong, and the server counts
 * those that no room has: they are looked for once.
 */
const ASK_AGAIN = 1;
const ASK_AGAIN_MS = 500;

export function PartyPages({ party, asked, onExit }: { party: Party; asked: Asked; onExit: () => void }) {
  const { theme } = useTheme();
  const { status, room, me, isHost, open, join, practice, leave } = party;
  const [page, setPage] = useState<'start' | 'join' | 'pals'>(asked.join ? 'join' : 'start');
  const [code, setCode] = useState<string | null>(asked.code ?? null);
  /** Its letters were typed on the join page, so they may be wrong, and that page says how it went. */
  const [byHand, setByHand] = useState(false);
  /** How often nobody has answered to it so far. */
  const [misses, setMisses] = useState(0);
  /** We have been in the room that is being talked about, so the connection was there and the code is right. */
  const [met, setMet] = useState(false);
  // Opened straight into a room, there is no first page to go back to.
  const [straight, setStraight] = useState(!!asked.code || !!asked.practice);
  const [begun, setBegun] = useState(false);
  if (!begun && status !== 'out') setBegun(true);
  const [asking, setAsking] = useState(false);
  // what a new room opens with: the game that was played last, or the one that was picked before coming here
  const [game, setGame] = useState<PartyGame>(asked.game ?? PARTY_GAMES[0]);
  if (room && room.game !== game) setGame(room.game);
  /** Another room from here on: `next` is its code, or null for one of my own. */
  const about = (next: string | null, typed = false) => {
    setCode(next);
    setByHand(typed);
    setMisses(0);
    setMet(false);
  };
  /** Friends have come to my room. It would close for all of them if I went. */
  const guests = isHost && !!room?.players.some(p => !p.bot && p.id !== me);

  // The invitation that is being followed. Another can be tapped while this page is open: one to the room you are in
  // changes nothing (the host's own, in the chat it was sent to), and a host with friends here is asked first.
  const { code: link, tap, practice: pals, game: picked } = asked;
  const [call, setCall] = useState(() => (link ? { code: link } : null));
  const [waiting, setWaiting] = useState<string | null>(null);
  const tapped = `${link ?? ''}.${tap ?? ''}`;
  const [seen, setSeen] = useState(tapped);
  if (seen !== tapped) {
    setSeen(tapped);
    // (on a last page that the host has left, their invitation looks for them again)
    if (link && (link !== room?.code || room?.gone)) {
      if (guests) setWaiting(link);
      else {
        about(link);
        setCall({ code: link });
      }
      setAsking(guests);
    }
  }
  useEffect(() => {
    if (call) join(call.code);
    else if (pals) practice(picked ?? PARTY_GAMES[0]);
  }, [call, pals, picked, join, practice]);

  const inRoom = status === 'in' && !!room;
  if (inRoom && (!met || byHand)) {
    setMet(true);
    setByHand(false);
  }

  const askAgain = status === 'nobody' && !!code && !byHand && misses < ASK_AGAIN;
  useEffect(() => {
    if (!askAgain) return;
    const t = setTimeout(() => {
      setMisses(n => n + 1);
      join(code!);
    }, ASK_AGAIN_MS);
    return () => clearTimeout(t);
  }, [askAgain, misses, code, join]);

  // The tick on a game's portal. (Who Am I? gets its tick for the day's own puzzle, not for a game in a room.)
  const over = inRoom && room.stage.at === 'end' ? room.game : null;
  useEffect(() => {
    if (over && !gameOf(over)?.daily) markPlayed(over);
  }, [over]);

  // It asks before somebody walks out on a game, and before the host shuts a room that friends have come to.
  const at = room?.stage.at;
  const going = inRoom && at !== 'end' && (at !== 'lobby' || guests);
  const stay = () => {
    setAsking(false);
    setWaiting(null);
  };

  /** Out of the room, or away from looking for one. To the other room, when it was an invitation that asked. */
  const out = () => {
    stay();
    if (waiting) {
      about(waiting);
      setCall({ code: waiting });
      return;
    }
    leave();
    if (straight) onExit();
    else setPage('start');
  };
  const back = () => {
    if (asking) stay();
    else if (going) setAsking(true);
    else if (status !== 'out') out();
    else if (page !== 'start') setPage('start');
    else onExit();
  };
  const toJoin = () => {
    setStraight(false);
    leave();
    setPage('join');
  };
  const toOpen = () => {
    about(null);
    open(game);
  };
  const toCode = (next: string, typed = false) => {
    about(next, typed);
    join(next);
  };
  /** Once more and no oftener: the server counts the letters that nobody answers to, and after a while it stops looking. */
  const once = (next: string) => {
    toCode(next);
    setMisses(ASK_AGAIN);
  };
  /** For this there has to be no connection at all. */
  const toPals = () => {
    if (picked) return practice(picked);
    setStraight(false);
    leave();
    setPage('pals');
  };

  // Android's own back button does what the one on the page does.
  const goBack = useRef(back);
  useEffect(() => {
    goBack.current = back;
  });
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack.current();
        return true;
      });
      return () => sub.remove();
    }, []),
  );

  const shown = () => {
    if (inRoom) return <InRoom party={party} room={room} onLeave={back} />;
    if (page === 'join' && (status === 'out' || (byHand && (status === 'finding' || status === 'nobody')))) {
      return <JoinPage looking={status === 'finding'} nobody={status === 'nobody' ? code : null} onCode={next => toCode(next, true)} onStop={leave} onBack={back} />;
    }
    if (status === 'finding' || askAgain || (call && !begun)) return <StatusPage what={misses || askAgain ? 'asking' : 'finding'} code={isHost ? null : code} onOther={{ label: 'Never mind', press: out }} onBack={out} />;
    if (status === 'nobody' && code) return <StatusPage what="nobody" code={code} onMain={{ label: 'Try again', press: () => once(code) }} onOther={{ label: 'Start a room instead', press: toOpen }} onBack={out} />;
    if (status === 'full') return <StatusPage what="full" code={code} onMain={{ label: 'Start another room', press: toOpen }} onOther={{ label: 'Try a different code', press: toJoin }} onBack={out} />;
    if (status === 'closed') return <StatusPage what="closed" code={code} onMain={{ label: 'Start a new room', press: toOpen }} onOther={{ label: 'Play with the pals', press: toPals }} onBack={out} />;
    const again = () => (isHost || !code ? toOpen() : toCode(code));
    if (status === 'shut') return <StatusPage what="shut" code={code} onMain={{ label: 'Play with the pals', press: toPals }} onOther={{ label: 'Try again', press: again }} onBack={out} />;
    if (status === 'lost' || status === 'nobody') {
      if (!met) return <StatusPage what="offline" code={code} onMain={{ label: 'Try again', press: again }} onOther={{ label: 'Play with the pals', press: toPals }} onBack={out} />;
      return isHost || !code ? (
        // (there is nothing to press that helps: it comes back by itself, or it does not)
        <StatusPage what="lost" code={null} onOther={{ label: 'Start a new room', press: toOpen }} onBack={out} />
      ) : (
        <StatusPage what="lost" code={code} onMain={{ label: 'Look for it again', press: again }} onOther={{ label: 'Start a new room', press: toOpen }} onBack={out} />
      );
    }
    // (the moment before a practice game is on the table)
    if (pals && !begun) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
    if (page === 'pals') return <PickPage onPick={practice} onBack={back} />;
    return <StartPage game={picked} onOpen={toOpen} onJoin={() => setPage('join')} onPals={toPals} onBack={back} />;
  };
  return (
    <>
      {/* a swipe from the edge must not walk somebody out of a room by accident */}
      <Stack.Screen options={{ gestureEnabled: status === 'out' && page === 'start' }} />
      {shown()}
      <LeaveSheet open={asking && inRoom} {...leaving(isHost, !!room?.code)} onStay={stay} onLeave={out} />
    </>
  );
}

function InRoom({ party, room, onLeave }: { party: Party; room: Room; onLeave: () => void }) {
  const { stage, game } = room;
  useSay(room.gone && stage.at !== 'lobby' && stage.at !== 'end' && WAITS_FOR_HOST);
  if (stage.at === 'lobby') return <WaitingRoom party={party} room={room} onLeave={onLeave} />;
  if (stage.at === 'newer') return <StatusPage what="newer" code={null} onOther={{ label: 'Leave', press: onLeave }} onBack={onLeave} />;
  const potluck = stage.at === 'lay' || stage.at === 'vote' || stage.at === 'won';
  if (potluck || game === 'crossroads') {
    return (
      <RoomPage title={room.gone && stage.at !== 'end' ? WAITS_FOR_HOST : (room.title ?? gameOf(game)!.name)} right={stage.at === 'end' ? '' : `${room.round} of ${room.rounds}`} onBack={onLeave}>
        {potluck ? <PotluckStage party={party} /> : <RoadStage party={party} />}
      </RoomPage>
    );
  }
  return stage.at === 'end' ? <ScoresPage party={party} room={room} onLeave={onLeave} /> : <QuestionStage party={party} room={room} stage={stage} onLeave={onLeave} />;
}
