// The pals who play along when there are not enough friends around. They think for a little while, they are right about
// six times in ten, and they never have to put the phone down.
// What a pal will do is settled by the room's seed, so that it does not depend on when it is asked.
// Plain TypeScript, no React: the tests run it as it is.

import { stream } from '../day';
import { clueEvery, type HostRoom } from './engine';
import type { Act } from './types';

/** What a pal is going to do, and how many milliseconds after the page came up. */
export type Turn = { id: string; at: number; act: Act };

/** A wrong one of `n`, any of them as likely as the next. */
const other = (n: number, not: number, next: () => number): number => {
  if (n < 2) return 0;
  const k = Math.floor(next() * (n - 1));
  return k >= not ? k + 1 : k;
};

/** What the pals who have not done it yet will do on the page that is up now, soonest first. */
export function turns(h: HostRoom): Turn[] {
  const { stage, round, players } = h.room;
  const out: Turn[] = [];
  for (const [seat, p] of players.entries()) {
    if (!p.bot || !h.playing.includes(p.id) || h.left.includes(p.id)) continue;
    const { id } = p;
    // a stream of its own for each pal, page and round
    const next = stream(Math.imul(h.seed | 0, 69069) + h.games * 6007 + round * 503 + seat * 97 + stage.at.length * 11);
    next();
    const between = (from: number, to: number) => Math.round((from + next() * (to - from)) * 1000);
    if (stage.at === 'ask') {
      if (id in stage.picks) continue;
      const { options, answer, show } = stage.ask;
      // Who Am I?: it waits for a clue or two (or four), and is surer of itself the more of them it has heard
      const clues = show === 'clues' ? 1 + Math.floor(next() * 4.4) : 0;
      let at = show === 'words' ? between(2.5, 8.5) : between(3, 11);
      if (show === 'clues') at = clues * clueEvery(h) * 1000 - between(0.5, 3.5);
      // (there is a story to read first, and the most of it at the start)
      if (show === 'story') at = round === 1 ? between(9, 24) : between(6, 16);
      const sure = show === 'clues' ? [0, 0.4, 0.55, 0.65, 0.75, 0.85][clues] : 0.6;
      const right = next() < sure;
      const option = answer === undefined ? Math.floor(next() * options.length) : right ? answer : other(options.length, answer, next);
      out.push({ id, at, act: { do: 'pick', id, round, option } });
    } else if (stage.at === 'lay') {
      const hand = h.room.hands?.[id]?.length ?? 0;
      if (stage.laid.includes(id) || !hand) continue;
      out.push({ id, at: between(4, 15), act: { do: 'lay', id, round, card: Math.floor(next() * hand) } });
    } else if (stage.at === 'vote') {
      const open = stage.table.flatMap((t, i) => (t.by === id ? [] : [i]));
      if (id in stage.votes || !open.length) continue;
      // the cards are turned over and read out one by one first (src/games/potluck/Vote.tsx)
      const reading = Math.min(stage.table.length * 1.9, stage.seconds * 0.45);
      out.push({ id, at: between(reading + 1.5, reading + 8), act: { do: 'vote', id, round, table: open[Math.floor(next() * open.length)] } });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
