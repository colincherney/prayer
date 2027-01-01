// The rules of a party room. One phone runs the room (the host's) and this is what it runs: `step` takes the room and
// something that somebody did, and gives back the room as it is after that. Anything that makes no sense (a tap for a
// round that is over, a vote for your own card, a guest pressing Start) gives back the very same room, untouched.
//
// What the host's phone holds (HostRoom) is more than the others may know: the questions still to come, the right
// answer, whose card is whose. Only `seen(room)` ever leaves the phone.
//
// Plain TypeScript with no React, no clock and no network, so that the tests can play whole games in a blink. Time is
// kept by table.ts, and the sending is done by live.ts.

import { mixed, stream } from '../day';
import { LEVELS, type Level } from '../level';
import { ROOM_MAX, TINTS, type Act, type Ask, type PartyGame, type Player, type Room, type Stage } from './types';

/** How many rounds a game has (fewer when there are not enough puzzles for that many). */
export const ROUNDS: Readonly<Record<PartyGame, number>> = { whoami: 5, happened: 8, emoji: 6, potluck: 5, crossroads: 3 };
/** How many cards a person holds in Potluck. */
export const HAND = 6;
/**
 * How long each thing lasts at most, in seconds: long enough for the slowest reader in the family, since the room goes
 * on by itself as soon as everyone here has answered. In Crossroads the first turn has the opening of the story to read
 * as well, and the others a paragraph of it. In Potluck there are six cards to try before you lay one, and a whole
 * table of them to read out before you vote.
 */
export const SECONDS = { whoami: 36, happened: 20, emoji: 25, opening: 60, crossroads: 45, lay: 60, vote: 45 } as const;
/** On Easy there is half as long again to think about everything that is asked. */
export const EASY_TIME = 1.5;
/** Who Am I?: how many clues are out from the start. */
const FIRST_CLUES: Readonly<Record<Level, number>> = { easy: 2, medium: 1, hard: 1 };
/** How hard the room is at the moment. */
export const levelOf = (room: Room): Level => room.level ?? 'medium';
/** Who Am I?: a new clue comes out every so many seconds (half as many again in a practice room). */
export const CLUE_EVERY = 6;
export const clueEvery = (h: HostRoom): number => (h.pace > 1 ? CLUE_EVERY * 1.5 : CLUE_EVERY);
/** Potluck is no game for two (each could only ever vote for the other), so a pal takes each empty chair up to this. */
export const POTLUCK_MIN = 3;

/** Everything one game needs, dealt before it starts (decks.ts). It stays on the host's phone. */
export type Deck = {
  game: PartyGame;
  /** One for each round. Crossroads: the three turns of the story, with `lines` left out. */
  asks: readonly Ask[];
  /** Potluck: a line for each round, and a pile of cards to draw from. */
  lines: readonly string[];
  cards: readonly string[];
  /** Crossroads: the name of the story, how it begins, and how it really went. */
  title?: string;
  start?: string;
  truth?: string;
  ref?: string;
  /** What was dealt, so that the next game in this room deals something else. */
  used: readonly string[];
};
export type Deal = (game: PartyGame, seed: number, avoid: readonly string[], level: Level) => Deck | null;

/** What somebody did, or what the clock and the connection did. The last ones never come from another phone. */
export type RoomAct =
  | Act
  /** Who Am I?: the next clue comes out. */
  | { do: 'clue' }
  /** On to the next page because the time is up, and not because the host wanted to. */
  | { do: 'next'; late: true }
  /** Somebody's phone has gone quiet, or is back. */
  | { do: 'here'; id: string; here: boolean }
  /** The host wants to stay on this page a while longer: it waits for their Next (table.ts). */
  | { do: 'hold' };

export type HostRoom = {
  /** The room with everything in it: the right answer, all five clues, whose card is whose. */
  room: Room;
  seed: number;
  /** 2 in a practice room, where the clock is twice as slow: nobody should be hurried when they play alone. */
  pace: number;
  /** How many games have been started in this room. */
  games: number;
  deck: Deck | null;
  used: readonly string[];
  /** Who is in this round. Somebody who comes in halfway plays from the next one. */
  playing: readonly string[];
  /** Who has gone since the round began. They stay on the page, marked as not here, until it is over. */
  left: readonly string[];
  /** Who has answered, in the order it arrived. */
  order: readonly string[];
  /** How many pages in a row somebody has let go by, though their phone was there: it lies on the sofa (table.ts). */
  missed: Readonly<Record<string, number>>;
  /** Who Am I?: how many clues are out, and how many were out when each person answered. */
  clues: number;
  cluesAt: Readonly<Record<string, number>>;
  /** Potluck: what has been laid, in the order it arrived, and the cards still to be dealt. */
  laid: readonly { card: string; by: string }[];
  pile: readonly string[];
  /** Counts the pals that have come to play along, so that each has an id of its own. */
  pals: number;
  /** The host has gone, and the room with them. */
  over: boolean;
};

/** A pal's hops are counted up to here, and then from 1 again. */
export const HOPS = 999;

/** The pals who can come and play along: the ones everybody has met. */
const PLAY_ALONG = ['lamb', 'dove', 'lion', 'ember', 'dragon'] as const;

const has = (o: object, key: string): boolean => Object.prototype.hasOwnProperty.call(o, key);

/** Whether the page that is up still waits for something from this person. */
export function wanted({ stage }: Room, id: string): boolean {
  if (stage.at === 'ask') return !has(stage.picks, id);
  if (stage.at === 'lay') return !stage.laid.includes(id);
  // (nobody votes for their own card, so with only that one on the table there is nothing to do)
  return stage.at === 'vote' && !has(stage.votes, id) && stage.table.some(t => t.by !== id);
}

/** A stream of numbers for one purpose in one round of one game, so nothing depends on what was asked for before. */
export function roll(h: HostRoom, purpose: number): () => number {
  return stream(Math.imul(h.seed | 0, 2654435761) + Math.imul(h.games, 7919) + Math.imul(h.room.round, 104729) + Math.imul(purpose, 1299709));
}

export function newRoom({ code, game, host, pal, seed, pace = 1 }: { code: string; game: PartyGame; host: string; pal: string; seed: number; pace?: number }): HostRoom {
  return {
    room: { v: 1, code, game, host, players: [{ id: host, pal, tint: 0, score: 0, here: true }], round: 1, rounds: ROUNDS[game], stage: { at: 'lobby' } },
    seed,
    pace,
    games: 0,
    deck: null,
    used: [],
    playing: [],
    left: [],
    order: [],
    missed: {},
    clues: 0,
    cluesAt: {},
    laid: [],
    pile: [],
    pals: 0,
    over: false,
  };
}

/** The room after a change. Every change makes `v` go up, which is how a phone tells new from old. */
const changed = (h: HostRoom, room: Partial<Room>, rest: Partial<HostRoom> = {}): HostRoom => ({ ...h, ...rest, room: { ...h.room, ...room, v: h.room.v + 1 } });

const inGame = (h: HostRoom): boolean => h.room.stage.at !== 'lobby' && h.room.stage.at !== 'end';

/* ------------------------------ who is in the room ------------------------------ */

function freeTint(players: readonly Player[]): number {
  for (let t = 0; t < TINTS.length; t++) if (!players.some(p => p.tint === t)) return t;
  return 0;
}

/**
 * Who makes room when every place is taken and a friend is at the door: somebody who has left the game, or else a pal
 * that is only filling a chair, or else somebody whose phone has gone (most often it is the same person, who has opened
 * the app again). Nobody who is there is ever put out.
 */
const makesRoom = (h: HostRoom): Player | undefined =>
  h.room.players.find(p => h.left.includes(p.id)) ?? h.room.players.find(p => p.bot) ?? h.room.players.find(p => !p.here);

function join(h: HostRoom, id: string, pal: string, bot = false): HostRoom {
  const { players } = h.room;
  const known = players.find(p => p.id === id);
  if (known) {
    // somebody who left and thought better of it; anybody else is here already
    if (!h.left.includes(id)) return here(h, id, true);
    return changed(h, { players: players.map(p => (p.id === id ? { ...p, here: true } : p)) }, { left: h.left.filter(x => x !== id) });
  }
  if (players.length >= ROOM_MAX) {
    const out = bot ? undefined : makesRoom(h);
    if (!out) return h;
    const without = (list: readonly string[]) => list.filter(x => x !== out.id);
    // (and nobody waits for what they would have tapped)
    return goOn(join({ ...h, room: { ...h.room, players: players.filter(p => p !== out) }, playing: without(h.playing), left: without(h.left) }, id, pal));
  }
  const player: Player = { id, pal, tint: freeTint(players), score: 0, here: true, ...(bot ? { bot: true as const } : null) };
  return changed(h, { players: [...players, player] });
}

function palJoins(h: HostRoom): HostRoom {
  if (h.room.players.length >= ROOM_MAX) return h;
  // a kind of pal that is not in the room yet, if there is one
  const order = mixed(PLAY_ALONG, stream(h.seed + 31));
  const taken = (pal: string) => h.room.players.filter(p => p.pal === pal).length;
  const pal = [...order].sort((a, b) => taken(a) - taken(b))[0];
  return join({ ...h, pals: h.pals + 1 }, `pal${h.pals + 1}`, pal, true);
}

function leave(h: HostRoom, id: string): HostRoom {
  if (id === h.room.host) return changed(h, {}, { over: true });
  const { players } = h.room;
  if (!players.some(p => p.id === id) || h.left.includes(id)) return h;
  if (!inGame(h)) return changed(h, { players: players.filter(p => p.id !== id) });
  return goOn(changed(h, { players: players.map(p => (p.id === id ? { ...p, here: false } : p)) }, { left: [...h.left, id] }));
}

function here(h: HostRoom, id: string, isHere: boolean): HostRoom {
  const p = h.room.players.find(x => x.id === id);
  // the host's phone is the one this runs on, and a pal never wanders off
  if (!p || p.here === isHere || p.bot || id === h.room.host || h.left.includes(id)) return h;
  return goOn(changed(h, { players: h.room.players.map(x => (x.id === id ? { ...x, here: isHere } : x)) }, { missed: { ...h.missed, [id]: 0 } }));
}

/** Somebody poked their pal. It hops on every phone, so that the others can see who is who. */
function hop(h: HostRoom, id: string): HostRoom {
  if (inGame(h) || !h.room.players.some(p => p.id === id)) return h;
  return changed(h, { players: h.room.players.map(p => (p.id === id ? { ...p, hops: ((p.hops ?? 0) % HOPS) + 1 } : p)) });
}
/** Nobody has poked anybody yet. */
const still = (players: readonly Player[]): Player[] => players.map(({ hops: _, ...p }) => p);

/* ------------------------------ a game ------------------------------ */

function startGame(h: HostRoom, deal: Deal | undefined): HostRoom {
  const games = h.games + 1;
  const deck = deal?.(h.room.game, Math.imul(h.seed | 0, 31) + games, h.used, levelOf(h.room)) ?? null;
  const rounds = deck ? Math.min(ROUNDS[deck.game], deck.game === 'potluck' ? deck.lines.length : deck.asks.length) : 0;
  if (!deck || !rounds) return h;
  // Somebody whose phone has gone is not dragged through a whole game. If it comes back, so do they (live.ts).
  const players = still(h.room.players.filter(p => p.here)).map(p => ({ ...p, score: 0 }));
  let g: HostRoom = { ...h, left: [], room: { ...h.room, players } };
  while (deck.game === 'potluck' && g.room.players.length < POTLUCK_MIN) g = palJoins(g);
  return begin({ ...g, games, deck, missed: {}, used: [...g.used, ...deck.used], pile: deck.cards, room: { ...g.room, rounds, title: deck.title, hands: undefined } }, 1, deck.start ? [deck.start] : []);
}

/** A new round. `story`: Crossroads' story so far. */
function begin(h: HostRoom, round: number, story: readonly string[]): HostRoom {
  const deck = h.deck!;
  const players = h.room.players.filter(p => !h.left.includes(p.id));
  const level = levelOf(h.room);
  const fresh: Partial<HostRoom> = { playing: players.map(p => p.id), left: [], order: [], clues: FIRST_CLUES[level], cluesAt: {}, laid: [] };
  if (deck.game === 'potluck') {
    const { hands, pile } = fillHands(h, players, round);
    return changed(h, { round, players, hands, stage: { at: 'lay', line: deck.lines[round - 1], laid: [], seconds: SECONDS.lay * h.pace } }, { ...fresh, pile });
  }
  const road = deck.game === 'crossroads';
  const ask = road ? { ...deck.asks[round - 1], lines: [...story] } : deck.asks[round - 1];
  const seconds = Math.round(SECONDS[road && round === 1 ? 'opening' : deck.game] * h.pace * (level === 'easy' ? EASY_TIME : 1));
  return changed(h, { round, players, stage: { at: 'ask', ask, picks: {}, seconds } }, fresh);
}

/** Everyone's hand is filled up. No card is in two hands until every card there is has been dealt out. */
function fillHands(h: HostRoom, players: readonly Player[], round: number): { hands: Record<string, string[]>; pile: string[] } {
  const every = h.deck!.cards;
  const hands: Record<string, string[]> = {};
  for (const p of players) hands[p.id] = [...(h.room.hands?.[p.id] ?? [])];
  let pile = [...h.pile];
  const next = stream(h.seed + h.games * 977 + round * 53);
  for (let n = 1; n <= HAND; n++) {
    for (const p of players) {
      const hand = hands[p.id];
      if (hand.length >= n) continue;
      if (!pile.length) {
        // the pile has run out: the cards that are in nobody's hand are shuffled and dealt again
        const held = new Set(Object.values(hands).flat());
        pile = mixed(every.filter(c => !held.has(c)), next);
      }
      // a small pile may hold only cards this person has already: then one that somebody else is holding, too
      const at = pile.findIndex(c => !hand.includes(c));
      if (at >= 0) hand.push(...pile.splice(at, 1));
      else {
        const spare = mixed(every.filter(c => !hand.includes(c)), next)[0];
        if (spare !== undefined) hand.push(spare);
      }
    }
  }
  return { hands, pile };
}

/** When everyone who is here has done what there is to do, there is nothing to wait for. */
function goOn(h: HostRoom): HostRoom {
  const { stage, players } = h.room;
  if (players.some(p => p.here && h.playing.includes(p.id) && wanted(h.room, p.id))) return h;
  return stage.at === 'ask' ? reveal(h) : stage.at === 'lay' ? turnOver(h) : stage.at === 'vote' ? count(h) : h;
}

/**
 * A page is over: who let it go by, and who did not. Nobody has let it go by when the host ended it (`late` is false): they
 * were still thinking, and get the whole time again on the next.
 */
function missed(h: HostRoom, late: boolean): HostRoom['missed'] {
  const out = { ...h.missed };
  for (const p of h.room.players) if (!p.bot && p.here && h.playing.includes(p.id)) out[p.id] = wanted(h.room, p.id) ? (out[p.id] ?? 0) + (late ? 1 : 0) : 0;
  return out;
}

const withScores = (players: readonly Player[], gained: Record<string, number>): Player[] => players.map(p => (gained[p.id] ? { ...p, score: p.score + gained[p.id] } : p));

/** How many times each of `n` things was chosen. */
function tally(n: number, choices: Record<string, number>): number[] {
  const out = Array.from({ length: n }, () => 0);
  for (const c of Object.values(choices)) out[c]++;
  return out;
}

/** The answer comes out. */
function reveal(h: HostRoom, late = false): HostRoom {
  const { stage, game, players } = h.room;
  if (stage.at !== 'ask') return h;
  const { ask, picks } = stage;
  if (game === 'crossroads') {
    // the way most people chose. A tie (or nobody choosing at all) is settled by a coin.
    const votes = tally(ask.options.length, picks);
    const most = Math.max(...votes);
    const level = votes.flatMap((n, i) => (n === most ? [i] : []));
    const chosen = level[Math.floor(roll(h, 1)() * level.length)];
    return changed(h, { stage: { at: 'shown', ask, picks, gained: {}, chosen } }, { missed: missed(h, late) });
  }
  const gained: Record<string, number> = {};
  for (const id of h.playing) gained[id] = 0;
  // Right is worth 100. Being early is worth up to 50 more: by your place among those who had it right, never by the
  // clock, so that a slow connection costs nothing. In Who Am I? it goes by how few clues you needed.
  const right = h.order.filter(id => picks[id] === ask.answer);
  right.forEach((id, place) => {
    const early = game === 'whoami' ? 10 * ((ask.lines?.length ?? 0) - (h.cluesAt[id] ?? 0) + 1) : 50 - 10 * place;
    gained[id] = 100 + Math.min(50, Math.max(0, early));
  });
  return changed(h, { players: withScores(players, gained), stage: { at: 'shown', ask, picks, gained } }, { missed: missed(h, late) });
}

/** Potluck: the cards are turned over, in an order that says nothing about who laid which. */
function turnOver(h: HostRoom, late = false): HostRoom {
  const { stage } = h.room;
  if (stage.at !== 'lay') return h;
  const table = mixed(h.laid, roll(h, 2));
  const next = changed(h, { stage: { at: 'vote', line: stage.line, table, votes: {}, seconds: SECONDS.vote * h.pace } }, { missed: missed(h, late) });
  // nobody laid anything, or there is nobody who could vote
  return goOn(next);
}

/** Potluck: the votes are counted. */
function count(h: HostRoom, late = false): HostRoom {
  const { stage, players } = h.room;
  if (stage.at !== 'vote') return h;
  const { line, table, votes } = stage;
  const got = tally(table.length, votes);
  const most = Math.max(0, ...got);
  const gained: Record<string, number> = {};
  for (const id of h.playing) gained[id] = 0;
  table.forEach((t, i) => (gained[t.by] = (gained[t.by] ?? 0) + 100 * got[i]));
  return changed(h, { players: withScores(players, gained), stage: { at: 'won', line, table, votes, winners: most ? got.flatMap((n, i) => (n === most ? [i] : [])) : [], gained } }, { missed: missed(h, late) });
}

/** On to the next round, or to the last page. */
function onward(h: HostRoom): HostRoom {
  const { stage, round, rounds } = h.room;
  if (round >= rounds) {
    const players = still(h.room.players.filter(p => !h.left.includes(p.id)));
    const end: Stage = h.deck?.game === 'crossroads' ? { at: 'end', truth: h.deck.truth, ref: h.deck.ref } : { at: 'end' };
    return changed(h, { players, hands: undefined, stage: end }, { left: [], playing: [], order: [] });
  }
  const story = stage.at === 'shown' && stage.chosen !== undefined ? [...(stage.ask.lines ?? []), stage.ask.then?.[stage.chosen] ?? ''].filter(Boolean) : [];
  return begin(h, round + 1, story);
}

/* ------------------------------ the one way in ------------------------------ */

/**
 * The room after `act`, which `from` did. Never changes `h` itself. Gives back `h` when the act makes no sense.
 * `deal` is asked for a deck when a game starts.
 */
export function step(h: HostRoom, act: RoomAct, from: string, deal?: Deal): HostRoom {
  if (h.over) return h;
  const isHost = from === h.room.host;
  const { stage, round } = h.room;
  const mine = 'id' in act && act.id === from && h.playing.includes(from) && !h.left.includes(from);
  switch (act.do) {
    case 'join':
      return act.id === from ? join(h, act.id, act.pal) : h;
    case 'leave':
      return act.id === from ? leave(h, act.id) : h;
    case 'here':
      return isHost ? here(h, act.id, act.here) : h;
    case 'hop':
      return act.id === from ? hop(h, act.id) : h;

    case 'pick': {
      if (!mine || stage.at !== 'ask' || act.round !== round || has(stage.picks, from)) return h;
      if (!Number.isInteger(act.option) || act.option < 0 || act.option >= stage.ask.options.length) return h;
      return goOn(changed(h, { stage: { ...stage, picks: { ...stage.picks, [from]: act.option } } }, { order: [...h.order, from], cluesAt: { ...h.cluesAt, [from]: h.clues } }));
    }
    case 'lay': {
      const hand = h.room.hands?.[from] ?? [];
      if (!mine || stage.at !== 'lay' || act.round !== round || stage.laid.includes(from) || !Number.isInteger(act.card) || hand[act.card] === undefined) return h;
      return goOn(
        changed(
          h,
          { hands: { ...h.room.hands, [from]: hand.filter((_, i) => i !== act.card) }, stage: { ...stage, laid: [...stage.laid, from] } },
          { order: [...h.order, from], laid: [...h.laid, { card: hand[act.card], by: from }] },
        ),
      );
    }
    case 'vote': {
      if (!mine || stage.at !== 'vote' || act.round !== round || has(stage.votes, from) || !Number.isInteger(act.table)) return h;
      const card = stage.table[act.table];
      if (!card || card.by === from) return h;
      return goOn(changed(h, { stage: { ...stage, votes: { ...stage.votes, [from]: act.table } } }));
    }

    // ---- the host alone ----
    case 'game':
      // at any time: in the middle of a game it takes everyone back to the lobby
      if (!isHost || !has(ROUNDS, act.game) || (stage.at === 'lobby' && h.room.game === act.game)) return h;
      return changed(
        h,
        { game: act.game, round: 1, rounds: ROUNDS[act.game], title: undefined, hands: undefined, stage: { at: 'lobby' }, players: still(h.room.players.filter(p => !h.left.includes(p.id))).map(p => ({ ...p, score: 0 })) },
        { deck: null, left: [], playing: [], order: [] },
      );
    case 'level':
      // before a game, or between two of them: never in the middle of one
      if (!isHost || inGame(h) || !LEVELS.includes(act.level) || act.level === levelOf(h.room)) return h;
      return changed(h, { level: act.level === 'medium' ? undefined : act.level });
    case 'pal+':
      return isHost ? palJoins(h) : h;
    case 'pal-':
      return isHost && h.room.players.some(p => p.id === act.id && p.bot) ? leave(h, act.id) : h;
    case 'start':
    case 'again':
      // Either one starts the game that is chosen: from the lobby, or straight from the last page with the same people.
      return isHost && !inGame(h) ? startGame(h, deal) : h;
    case 'clue':
      if (!isHost || stage.at !== 'ask' || stage.ask.show !== 'clues' || h.clues >= (stage.ask.lines?.length ?? 0)) return h;
      return changed(h, {}, { clues: h.clues + 1 });
    case 'next': {
      if (!isHost) return h;
      const late = 'late' in act;
      if (stage.at === 'ask') return reveal(h, late);
      if (stage.at === 'lay') return turnOver(h, late);
      if (stage.at === 'vote') return count(h, late);
      if (stage.at === 'shown' || stage.at === 'won') return onward(h);
      return h;
    }
    default:
      return h;
  }
}

/* ------------------------------ what the others may see ------------------------------ */

/**
 * The room as it is sent out, and as the host's own screen shows it. While people are still choosing it holds neither
 * the right answer nor anything that gives it away (the sentence, the verse, the clues still to come, what comes of
 * each way on), and while they vote it does not say whose card is whose.
 */
export function seen(h: HostRoom): Room {
  const { stage } = h.room;
  if (stage.at === 'ask') {
    const { show, text, lines, options } = stage.ask;
    const ask: Ask = { show, text, options };
    if (lines) ask.lines = show === 'clues' ? lines.slice(0, h.clues) : lines;
    return { ...h.room, stage: { ...stage, ask } };
  }
  if (stage.at === 'vote') return { ...h.room, stage: { ...stage, table: stage.table.map(t => ({ card: t.card, by: '' })) } };
  return h.room;
}
