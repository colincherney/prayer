// Your own pal at the fire, before there is a room: with places for friends around it, or with all of them taken.

import React from 'react';
import { View } from 'react-native';

import { usePetProgress } from '@/lib/pet';

import { Board, Clearing, WIDE } from './Clearing';
import { useRoomSize } from './RoomFrame';
import { Seat, seatAt } from './Seat';

/** Round the fire, clockwise from the front. The first is yours. Where the clearing is low there are fewer. */
const ANGLES = [128, 180, 232, 308, 0, 52] as const;
const FEWER = [150, 238, 304, 0, 50] as const;
const HORIZON = 118;
/** Who is there already, when there is no place left. */
const CROWD = ['ember', 'lion', 'dove', 'rabbit', 'dog', 'goat'] as const;

export function Gathering({
  width,
  sky,
  below,
  words,
  out,
  full,
}: {
  width: number;
  sky: number;
  /** How much of the page is needed for what comes under it, in dp. The clearing takes the rest, within reason. */
  below: number;
  /** What the board says. */
  words: string;
  /** The fire has gone out. */
  out?: boolean;
  /** Somebody sits in every place. Your pal looks on from in front. */
  full?: boolean;
}) {
  const { petId } = usePetProgress();
  const { clear } = useRoomSize();
  const k = width / WIDE;
  const tall = Math.min(420, Math.max(full ? 286 : 252, (clear - below) / k));
  // the ring, a little above the middle when somebody has to fit in front of it
  const floor = tall - HORIZON;
  const middle = HORIZON + floor * (full ? 0.48 : 0.56);
  const deep = floor * (full ? 0.3 : 0.33);
  const seats = (full || tall > 300 ? ANGLES : FEWER).map((a, i) => ({ i, x: WIDE / 2 + 112 * Math.cos((a * Math.PI) / 180), y: middle + deep * Math.sin((a * Math.PI) / 180) }));
  const mine = full ? { x: WIDE / 2, y: tall - 26 } : seats[0];
  const at = (x: number, y: number, size: number) => ({ position: 'absolute' as const, left: x * k - size / 2, top: y * k - seatAt(size) });
  return (
    <Clearing width={width} sky={sky} tall={tall} horizon={HORIZON} fire={{ x: WIDE / 2, y: middle + 10, s: 0.78, out }}>
      <Board width={width} sky={sky} words={words} />
      {[...seats]
        .sort((a, b) => a.y - b.y)
        .map(s =>
          s.i || full ? (
            <View key={s.i} style={at(s.x, s.y, 76 * k)}>
              <Seat pal={full ? CROWD[s.i] : undefined} tint={s.i === 0 ? 6 : s.i} size={76 * k} />
            </View>
          ) : null,
        )}
      <View style={at(mine.x, mine.y, 92 * k)}>
        <Seat pal={petId} tint={0} size={92 * k} arrive={200} animated />
      </View>
    </Clearing>
  );
}
