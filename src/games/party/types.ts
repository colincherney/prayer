// A party room, as every phone in it sees it. One phone (the host's) runs the room: the others send it what they
// tapped (an Act), it works out what that does (engine.ts), and it tells everyone what the room looks like now (a Room).
//
// Nobody has a name here, and nobody can type anything: a person is a pal and a colour, and everything you can say is
// a card, an answer or a vote. So nothing unkind can be said and nobody can give away who they are.
// Nothing about a room is kept anywhere once it closes.
// Types only.

import type { Level } from '../level';

export type PartyGame = 'potluck' | 'crossroads' | 'whoami' | 'happened' | 'emoji';

/** The most people in one room. */
export const ROOM_MAX = 8;
/** The colours that tell two lambs apart, and what each is called ("the blue lamb"). */
export const TINTS: readonly { name: string; color: string }[] = [
  { name: 'gold', color: '#D9A441' },
  { name: 'blue', color: '#4B9BC4' },
  { name: 'green', color: '#4F9C7A' },
  { name: 'coral', color: '#D9735F' },
  { name: 'violet', color: '#8A6BB0' },
  { name: 'rose', color: '#C2607E' },
  { name: 'teal', color: '#3F8C8C' },
  { name: 'olive', color: '#7FA03C' },
];

export type Player = {
  /** Made up for this room only. Never the account's. */
  id: string;
  /** Which pal stands for them (a PetId). */
  pal: string;
  /** Their place in TINTS. No two people in a room share one. */
  tint: number;
  score: number;
  /** False once nothing has been heard from their phone for a while. */
  here: boolean;
  /** One of the pals playing along by itself. */
  bot?: true;
  /**
   * How often its person has poked it on this page: it hops on every phone each time. Only round the fire, to say hello,
   * and on the last page, where it means "one more".
   */
  hops?: number;
};

/** A question everyone answers at the same time (Who Am I?, Did That Happen?, Emoji Stories), or a turn in the road. */
export type Ask = {
  show: 'words' | 'emoji' | 'clues' | 'story';
  /** The line, the pictures, "Who am I?", or "What does Peter do?". */
  text: string;
  /** The clues, which come out one at a time, or the story so far. */
  lines?: string[];
  options: string[];
  /** Which option is right. Crossroads has no right one. */
  answer?: number;
  /** Crossroads: what comes of each option. */
  then?: string[];
  /** The sentence shown once the answer is out. */
  why?: string;
  ref?: string;
};

export type Stage =
  | { at: 'lobby' }
  /** Everyone is choosing. `picks` holds the option each person has tapped. */
  | { at: 'ask'; ask: Ask; picks: Record<string, number>; seconds: number }
  /** The answer is out. `gained` is what each person won by it. Crossroads: `chosen` is the way the room went. */
  | { at: 'shown'; ask: Ask; picks: Record<string, number>; gained: Record<string, number>; chosen?: number }
  /** Potluck: everyone lays a card from their hand on the table. `laid` is who has. */
  | { at: 'lay'; line: string; laid: string[]; seconds: number }
  /** Potluck: the cards are turned over, and everyone votes for one that is not their own. `by` is not shown yet. */
  | { at: 'vote'; line: string; table: { card: string; by: string }[]; votes: Record<string, number>; seconds: number }
  /** Potluck: whose card won. */
  | { at: 'won'; line: string; table: { card: string; by: string }[]; votes: Record<string, number>; winners: number[]; gained: Record<string, number> }
  /** The last page: the scores, or how the story really went. */
  | { at: 'end'; truth?: string; ref?: string }
  /**
   * Only ever on a guest's phone: there is a line on this page that is not in its own puzzles, so none of it is shown. The
   * host's app is newer, or it is somebody who would like to say something of their own.
   */
  | { at: 'newer' };

export type Room = {
  /** Goes up with every change, so an old message that arrives late is ignored. */
  v: number;
  code: string;
  game: PartyGame;
  /** The player whose phone runs the room. */
  host: string;
  players: Player[];
  /** From 1. */
  round: number;
  rounds: number;
  stage: Stage;
  /**
   * How hard it is. The host picks it, for everybody. Left out it is Medium, and so it is for a phone that has not heard
   * of it. (In Potluck there is nothing to be good at.)
   */
  level?: Level;
  /** Crossroads: the name of tonight's story. */
  title?: string;
  /** Potluck: each person's cards. (A phone shows only its own.) */
  hands?: Record<string, string[]>;
  /** Only ever on a guest's own phone: the host has gone quiet and may be back, or (on the last page) went home. */
  gone?: 'home' | 'quiet';
};

/** What somebody does. `round` is the round they saw when they did it: a tap that arrives late is dropped. */
export type Act =
  | { do: 'join'; id: string; pal: string }
  | { do: 'leave'; id: string }
  | { do: 'pick'; id: string; round: number; option: number }
  | { do: 'lay'; id: string; round: number; card: number }
  | { do: 'vote'; id: string; round: number; table: number }
  /** Pokes your own pal, so that it hops on every phone: in the lobby and on the last page. */
  | { do: 'hop'; id: string }
  /** The rest are the host's alone. */
  | { do: 'game'; game: PartyGame }
  | { do: 'level'; level: Level }
  | { do: 'pal+' }
  | { do: 'pal-'; id: string }
  | { do: 'start' }
  /** On to the next thing: time is up, everyone has answered, or the host tapped Next. */
  | { do: 'next' }
  /** Stay on this page until the host taps Next: nothing moves on by itself. */
  | { do: 'hold' }
  | { do: 'again' };

export type PartyStatus =
  /** Not in a room. */
  | 'out'
  /** Opening one, or looking for one. */
  | 'finding'
  | 'in'
  /** No room has that code. */
  | 'nobody'
  /** The room is full. */
  | 'full'
  /** The host's phone has gone, or the connection has. */
  | 'lost'
  /** The host has closed it. */
  | 'closed'
  /** The server was there, and would not open a door. */
  | 'shut';

/** What useParty() gives a screen. */
export type Party = {
  status: PartyStatus;
  room: Room | null;
  /** My own id in this room. */
  me: string;
  isHost: boolean;
  /** How long the page that is up had been so when the room last came, in milliseconds. */
  up: number;
  /** Opens a new room for friends, with a code. */
  open: (game: PartyGame) => void;
  /** Goes into a friend's room. */
  join: (code: string) => void;
  /** A room on this phone alone, with pals playing along. No connection needed. */
  practice: (game: PartyGame, pals?: number) => void;
  act: (act: Act) => void;
  leave: () => void;
};
