// Potluck's three stages: laying a card, voting, and whose card won. The party page shows this while the room is in one
// of them. How each one looks is in src/games/potluck.

import React, { useCallback, useEffect, useState } from 'react';

import { GLAD_MS } from '../../motion';
import { Lay } from '../../potluck/Lay';
import { Vote } from '../../potluck/Vote';
import { Won } from '../../potluck/Won';
import type { Party, Room } from '../types';

type Mine = { at: string; card: string };
/** The card this phone laid last, and where. It is kept out here because the page may be put away and drawn again between laying and voting. */
let last: Mine | null = null;

/**
 * Which card is mine. While people vote, the room does not say whose card is whose, not even to the one who laid it, so
 * the phone has to remember. The line is part of where: round 1 comes again when the same room plays another game.
 */
function useMyCard(room: Room | null, me: string): { mine: string | null; remember: (card: string) => void } {
  const at = room && 'line' in room.stage ? [room.code, me, room.round, room.stage.line].join(' ') : '';
  const [laid, setLaid] = useState<Mine | null>(() => last);
  const remember = useCallback(
    (card: string) => {
      last = { at, card };
      setLaid(last);
    },
    [at],
  );
  return { mine: laid?.at === at ? laid.card : null, remember };
}

/** How long everybody looks at the full table before the cards are turned over: the last ones have to land on it first. */
const LANDED = GLAD_MS;

/**
 * The last card still has to land when the room is already on to the next thing, so the table stays up for a moment
 * longer: the room as it was, with every card on it. Null the rest of the time.
 */
function useFullTable(room: Room | null, me: string): Room | null {
  const [before, setBefore] = useState<Room | null>(null);
  const [turned, setTurned] = useState(0);
  const at = room?.stage.at;
  if (at === 'lay' && before !== room) setBefore(room);
  const was = before?.stage;
  const wait = at === 'vote' && was?.at === 'lay' && before?.round === room?.round && turned !== room?.round && was.laid.includes(me);
  useEffect(() => {
    if (!wait || !room) return;
    const t = setTimeout(() => setTurned(room.round), LANDED);
    return () => clearTimeout(t);
    // (the clock is not wound again when somebody votes early)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wait, room?.round]);
  if (!wait || room?.stage.at !== 'vote' || was?.at !== 'lay') return null;
  // the room does not say who the last ones were; when as many cards are down as there were people, it was all of them
  const late = before!.players.filter(p => !was.laid.includes(p.id)).map(p => p.id);
  const all = was.laid.length + late.length === room.stage.table.length;
  return { ...before!, stage: { ...was, laid: all ? [...was.laid, ...late] : was.laid } };
}

export function PotluckStage({ party }: { party: Party }) {
  const { room: now, me } = party;
  const { mine, remember } = useMyCard(now, me);
  const room = useFullTable(now, me) ?? now;
  // Who was here when the round began. Somebody who comes in later plays from the next one, so nobody waits for them.
  const [began, setBegan] = useState(() => ({ round: now?.round, ids: now?.players.map(p => p.id) ?? [] }));
  if (now && began.round !== now.round) setBegan({ round: now.round, ids: now.players.map(p => p.id) });
  if (!room) return null;
  const { stage, round } = room;
  if (stage.at === 'lay') return <Lay key={`lay${round}`} party={party} room={room} stage={stage} playing={began.ids} mine={mine} onLay={remember} />;
  if (stage.at === 'vote') return <Vote key={`vote${round}`} party={party} room={room} stage={stage} playing={began.ids} mine={mine} />;
  if (stage.at === 'won') return <Won key={`won${round}`} party={party} room={room} stage={stage} />;
  return null;
}
