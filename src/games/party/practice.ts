// A room on this phone alone, with pals playing along. No connection, no code, and nobody to keep waiting: its clock
// is twice as slow as in a live room, and stops while the app is put away.
// Plain TypeScript: the tests run it with a clock of their own.

import { CLOCK, type Clock } from './clock';
import { newRoom, step, type Deal } from './engine';
import type { Live, Tell } from './live';
import { forScreen } from './messages';
import { makeSealer } from './seal';
import { openTable } from './table';
import { ROOM_MAX, type PartyGame } from './types';

const SLOWER = 2;

export function practiceLive({
  game,
  pals,
  pal,
  seed,
  deal,
  clock = CLOCK,
  onRoom,
  onStatus,
}: Tell & {
  game: PartyGame;
  /** How many pals play along. */
  pals: number;
  pal: string;
  seed: number;
  deal: Deal;
  clock?: Clock;
}): Live {
  // (an id like anybody else's)
  const me = makeSealer(1).id;
  let room = newRoom({ code: '', game, host: me, pal, seed, pace: SLOWER });
  const company = Math.min(ROOM_MAX - 1, Math.max(0, Math.floor(pals) || 0));
  for (let i = 0; i < company; i++) room = step(room, { do: 'pal+' }, me);
  const table = openTable({ room, deal, clock, onChange: r => onRoom(forScreen(r, me), me, table.up()), onIdle: () => (table.close(), onStatus('out')) });
  const show = () => onRoom(forScreen(table.room(), me), me, table.up());
  show();
  table.act({ do: 'start' }, me);
  return {
    act: act => table.act('id' in act && act.do !== 'pal-' ? { ...act, id: me } : act, me),
    sleep: table.pause,
    wake: () => {
      table.resume();
      // (the line that shows the time went on without the clock)
      show();
    },
    close: table.close,
  };
}
