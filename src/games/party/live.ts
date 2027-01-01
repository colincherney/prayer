// A room with other phones in it: what the host's phone and a guest's phone each do, over a channel that anyone who has
// come in by the code can listen and speak on (wire.ts). Messages can be lost, doubled, late, or made up, and phones get
// locked and put in pockets. So nothing here depends on any one message arriving:
//   - the host sends the whole room each time it changes, and every three seconds anyway;
//   - a guest sends what they tapped until the room shows that it got there;
//   - whoever has been away catches up from the next room that comes.
//
// Who may speak as whom. Every message that does something carries a key from its sender's chain (seal.ts), and both
// the host's id and a guest's id are the start of their own chain.
// What that does:
//   - Once a phone has heard from the host, nobody else can send it a room or close it, and nobody can tap, vote or
//     leave for another person.
//   - If two phones both say they are the host just after somebody comes in, or so many that they cannot all be looked at,
//     that person is taken out again, since there is no telling which one is real.
//   - Whoever it comes from, no line is shown that is not in this phone's own puzzles (messages.ts), and guests have no
//     way to send words at all.
//   - Trying out codes does not get anybody far: the server counts the wrong ones (wire.ts).
// What it does not do:
//   - It does not keep somebody who was given the code, or is very lucky, from coming in as one more lamb, from listening
//     (there is nothing to hear but pals, answers and votes), or from making so much noise that the game gives up.
//   - A key is good for one message, but it does not say what is in it. A phone that missed a message (it was asleep,
//     say) could be fooled for a moment by a copy with something else in it. The host's next message, three seconds
//     later at most, puts that right.
//
// Plain TypeScript with the clock and the channel handed in, so the tests can run a whole room without a network.

import { ASLEEP_MS, CLOCK, timers, type Clock } from './clock';
import { newRoom, wanted, type Deal } from './engine';
import { forScreen, newCode, readAct, readRoom, readSeal } from './messages';
import { follows, isKey, makeSealer, randomNumber, type Seal, type Sealer } from './seal';
import { IDLE_MINUTES, openTable, type Table } from './table';
import { ROOM_MAX, type Act, type PartyGame, type PartyStatus, type Room } from './types';

/** A room's channel. */
export type Wire = {
  /** Says something to everyone else on it. Lost without a word when the connection is down. */
  send: (event: string, payload: Record<string, unknown>) => void;
  /** The phone has been asleep: see whether the connection is still there, and mend it if not. */
  wake: () => void;
  close: () => void;
};
/** Opens one. It calls nobody back before it has been handed over, or after it has been closed. */
export type OpenWire = (
  code: string,
  on: {
    /** It is open, or open again. */
    up: () => void;
    /** It is down for now. It comes back by itself when it can. */
    down: () => void;
    /** There is no way in: no room has that code (for a guest), or another room has it (for a host). That is the end of it. */
    none: () => void;
    /** The server will not open a door to anybody just now. That is the end of it too. */
    shut: () => void;
    heard: (event: string, payload: unknown) => void;
  },
) => Wire;

/** Something running behind a screen: a practice room, a room this phone hosts, or one it is a guest in. */
export type Live = {
  act: (act: Act) => void;
  /** The app has been put away, and is back. */
  sleep: () => void;
  wake: () => void;
  /** Leaves (a guest), or closes the room for everyone (the host). `back`: a guest who is coming straight back in. */
  close: (back?: boolean) => void;
};
/** How it tells the screen. */
export type Tell = {
  onRoom: (room: Room, me: string) => void;
  /**
   * 'in' (again), 'nobody', 'full', 'shut', 'closed', or 'lost', which may turn into 'in' again when the connection or the
   * host comes back. A room that nobody has touched for half an hour is closed: 'out' for its host.
   */
  onStatus: (status: PartyStatus) => void;
};

/** The host sends the room at least this often. */
export const BEAT_MS = 3000;
/** Changes that come quicker than this go out together. */
const GATHER_MS = 110;
/**
 * A guest says "still here" this often when there is nothing else to say: often while the others are waiting for them,
 * and seldom the rest of the time (each word said on the channel goes to everybody, and is counted).
 */
const HERE_MS = { wanted: 4500, idle: 12_000 };
/** After this much silence from a guest the others no longer wait for them. */
const AWAY_MS = { wanted: 11_000, idle: 28_000 };
/** After this much silence from the host the room is lost. */
export const LOST_MS = 12_000;
/** A lost room is still listened for, for this long. The host may only have answered the door. */
const HOPE_MS = 180_000;
/** And for this long after somebody has said that it is closed, in case it was not the host who said so. */
const CLOSED_MS = 8000;
/** A guest sends the same thing again after this long, this many times. */
const AGAIN_MS = 1200;
const TRIES = 7;
/** How long it may take to get onto the channel, and then to hear from the host. */
const CONNECT_MS = 9000;
export const FIND_MS = 6000;
/** Before opening a code: how long to listen for somebody who is using it already. */
const LISTEN_MS = 1000;
const CODES_TO_TRY = 6;
/** Somebody else who claims to be the host within this long of a guest coming in means neither can be trusted. */
const DOUBT_MS = 4500;
/** How often a guest's phone sees to things, and how often the host's looks who is still there. */
const TICK_MS = 500;
const LOOK_MS = 2000;
/** How many messages a chain is good for: a long evening of rooms from a host, and of taps from a guest. */
const HOST_KEYS = 6000;
export const GUEST_KEYS = 800;
/**
 * A pal that is poked hops at once on its own phone, as often as anybody likes. The others are told of so many at once
 * and then of so many a second, and of none when there are only so many keys left: those are for playing.
 */
const HOPS_AT_ONCE = 4;
const HOPS_A_SECOND = 0.7;
const KEYS_TO_PLAY = 300;
/** So many messages from a guest may have got lost (or found the room full) before one that gets through. */
const UNHEARD = 150;

/** Lets through `burst` at once and `each` a second after that. */
function gate(clock: Clock, burst: number, each: number): () => boolean {
  let left = burst;
  let at = clock.now();
  return () => {
    const now = clock.now();
    left = Math.min(burst, left + ((now - at) / 1000) * each);
    at = now;
    if (left < 1) return false;
    left -= 1;
    return true;
  };
}
const isIn = (room: Room, id: string): boolean => room.players.some(p => p.id === id);
/** Part of a message, whatever it turns out to be. */
const part = (payload: unknown, name: string): unknown => (payload && typeof payload === 'object' ? (payload as Record<string, unknown>)[name] : undefined);

/* ------------------------------ the host ------------------------------ */

export function hostLive({
  game,
  pal,
  seed,
  deal,
  openWire,
  clock = CLOCK,
  random = randomNumber,
  onRoom,
  onStatus,
}: Tell & { game: PartyGame; pal: string; seed: number; deal: Deal; openWire: OpenWire; clock?: Clock; random?: () => number }): Live {
  const timer = timers(clock);
  /** Checking a key is work, and nobody may make this phone do a lot of it. */
  const work = gate(clock, 100, 50);
  const hops = gate(clock, HOPS_AT_ONCE, HOPS_A_SECOND);
  const answers = gate(clock, 4, 2);
  const newcomers = gate(clock, 12, 2);
  /** For each guest: the last key they used, when they were last heard, and how much they may still do. */
  const guests = new Map<string, { last: Seal; heard: number; may: () => boolean }>();
  let sealer: Sealer;
  let me = '';
  let wire: Wire | null = null;
  let table: Table | null = null;
  let up = false;
  let sentAt = 0;
  let lookAt = 0;
  let codes = 0;
  let ended = false;

  function end(status: PartyStatus | null) {
    if (ended) return;
    ended = true;
    timer.end();
    const seal = table ? sealer.next() : null;
    table?.close();
    if (seal) wire?.send('bye', { ...seal });
    wire?.close();
    if (status) onStatus(status);
  }

  /** Tries a code. Nobody may be using it already. */
  function tryCode() {
    wire?.close();
    wire = null;
    up = false;
    if (++codes > CODES_TO_TRY) return end('shut');
    const code = newCode(random);
    let taken = false;
    timer.wait('connect', CONNECT_MS, () => end('lost'));
    wire = openWire(code, {
      up: () => {
        up = true;
        if (table) return backUp();
        timer.stop('connect');
        wire?.send('who', {});
        timer.set('listen', LISTEN_MS, () => (taken ? tryCode() : begin(code)));
      },
      down: () => {
        up = false;
        if (table && !timer.has('down') && !timer.has('hope')) timer.set('down', LOST_MS, goneDown);
      },
      none: tryCode,
      shut: () => end('shut'),
      heard: (event, payload) => {
        if (table) hear(event, payload);
        else if (event === 'room') taken = true;
      },
    });
  }

  function begin(code: string) {
    table = openTable({ room: newRoom({ code, game, host: me, pal, seed }), deal, clock, onChange: changed, onIdle: () => end('out') });
    onRoom(forScreen(table.room(), me), me);
    onStatus('in');
    send();
    lookAt = clock.now();
    timer.set('look', LOOK_MS, look);
  }

  function send() {
    const seal = sealer.next();
    // (after a few hours the keys run out, and it is bedtime)
    if (!seal || !table) return end('out');
    sentAt = clock.now();
    timer.stop('gather');
    wire?.send('room', { ...seal, room: table.room() });
    timer.set('beat', BEAT_MS, send);
  }
  /** Sends the room very soon, together with whatever else is about to happen to it. */
  function soon() {
    if (timer.has('gather')) return;
    const wait = sentAt + GATHER_MS - clock.now();
    if (wait <= 0) send();
    else timer.set('gather', wait, send);
  }
  function changed(room: Room) {
    onRoom(forScreen(room, me), me);
    soon();
  }

  /** Every so often: who has gone quiet? */
  function look() {
    const now = clock.now();
    // If this phone was asleep or offline, it is not the others who have been quiet.
    if (!up || now - lookAt > LOOK_MS + ASLEEP_MS) everyoneHeard();
    lookAt = now;
    for (const { id, here } of table!.room().players) {
      const g = guests.get(id);
      if (g && here && now - g.heard > AWAY_MS[wanted(table!.room(), id) ? 'wanted' : 'idle']) table!.act({ do: 'here', id, here: false }, me);
    }
    timer.set('look', LOOK_MS, look);
  }
  const everyoneHeard = () => guests.forEach(g => (g.heard = clock.now()));

  function goneDown() {
    table?.pause();
    onStatus('lost');
    timer.set('hope', HOPE_MS, () => end(null));
  }
  function backUp() {
    timer.stop('down');
    everyoneHeard();
    if (timer.has('hope')) {
      timer.stop('hope');
      table?.resume();
      onRoom(forScreen(table!.room(), me), me);
      onStatus('in');
    }
    send();
  }

  function hear(event: string, payload: unknown) {
    if (event === 'who') {
      if (answers()) soon();
      return;
    }
    if (event === 'here') {
      const id = part(payload, 'id');
      if (isKey(id) && guests.has(id)) heardFrom(id);
      return;
    }
    const act = event === 'act' ? readAct(part(payload, 'act')) : null;
    const seal = act && readSeal(payload);
    // (the keys this phone has used are known to everyone, so nobody may use them to speak as the host here either)
    if (!act || !seal || act.id === me) return;
    const known = guests.get(act.id);
    if (!known && act.do !== 'join') return;
    if (known && seal.n === known.last.n && seal.key === known.last.key) {
      // The same message again: the room has not got to them yet. A key counts once, so nothing is done twice.
      heardFrom(act.id);
      if (answers()) soon();
      return;
    }
    if (!work() || !follows(seal, known?.last ?? { n: 0, key: act.id }, UNHEARD)) return;
    const before = table!.room();
    if (known) {
      known.last = seal;
      heardFrom(act.id);
      if (!known.may()) return;
    } else if (!newcomers()) return;
    table!.act(act, act.id);
    if (!known && isIn(table!.room(), act.id)) remember(act.id, seal);
    // Nothing came of it (a tap that was too late, a full room): they need to see how things are.
    if (table!.room().v === before.v && answers()) soon();
  }
  function remember(id: string, last: Seal) {
    // people who have left are forgotten once there have been very many of them
    if (guests.size > 60) for (const old of [...guests.keys()]) if (!isIn(table!.room(), old)) guests.delete(old);
    guests.set(id, { last, heard: clock.now(), may: gate(clock, 10, 4) });
  }
  function heardFrom(id: string) {
    const g = guests.get(id);
    if (g) g.heard = clock.now();
    table?.act({ do: 'here', id, here: true }, me);
  }

  // (a moment later, so that the page can say that it is looking first: making the keys takes a blink)
  timer.set('keys', 30, () => {
    sealer = makeSealer(HOST_KEYS);
    me = sealer.id;
    tryCode();
  });

  return {
    act: act => {
      if (act.do === 'hop' && !hops()) return;
      table?.act('id' in act && act.do !== 'pal-' ? { ...act, id: me } : act, me);
    },
    // The others are in the middle of a game, so it goes on for as long as this phone lets it.
    sleep: () => {},
    wake: () => {
      wire?.wake();
      if (!table) return;
      everyoneHeard();
      lookAt = clock.now();
      if (!timer.has('hope')) send();
    },
    close: () => end(null),
  };
}

/* ------------------------------ a guest ------------------------------ */

/** The room with something this person has just done already in it, so that a tap shows at once. */
export function withMine(room: Room, act: Act | null, me: string): Room {
  const { stage } = room;
  if (!act || !('round' in act) || act.round !== room.round || !wanted(room, me)) return room;
  if (act.do === 'pick' && stage.at === 'ask') return { ...room, stage: { ...stage, picks: { ...stage.picks, [me]: act.option } } };
  if (act.do === 'vote' && stage.at === 'vote') return { ...room, stage: { ...stage, votes: { ...stage.votes, [me]: act.table } } };
  if (act.do === 'lay' && stage.at === 'lay') {
    return { ...room, hands: { ...room.hands, [me]: (room.hands?.[me] ?? []).filter((_, i) => i !== act.card) }, stage: { ...stage, laid: [...stage.laid, me] } };
  }
  return room;
}

export function guestLive({
  code,
  pal,
  sealer,
  openWire,
  ours,
  clock = CLOCK,
  onRoom,
  onStatus,
}: Tell & {
  code: string;
  pal: string;
  /** This person's own chain of keys. The same one again brings them back to their place and their score. */
  sealer: Sealer;
  openWire: OpenWire;
  /** Whether a line is in the puzzles on this phone. */
  ours: (line: string) => boolean;
  clock?: Clock;
}): Live {
  const timer = timers(clock);
  /** Checking a key is work, and nobody may make this phone do a lot of it. The first one from a host is the most. */
  const work = gate(clock, 60, 30);
  const hops = gate(clock, HOPS_AT_ONCE, HOPS_A_SECOND);
  const meet = gate(clock, 5, 1);
  const me = sealer.id;
  let host: { id: string; last: Seal; since: number; at: number } | null = null;
  /** The newest room there has been, without anything of mine that it does not know of yet, and the message it was in. */
  let room: Room | null = null;
  let roomText = '';
  let status: PartyStatus = 'finding';
  /** What this person did last, until the room shows it (or it no longer matters). */
  let pending: { act: Act; seal: Seal; tries: number } | null = null;
  let heardAt = clock.now();
  let saidAt = 0;
  let tickAt = clock.now();
  let ended = false;

  function end(last: PartyStatus | null) {
    if (ended) return;
    ended = true;
    timer.end();
    wire.close();
    if (last) onStatus(last);
  }
  function become(next: PartyStatus) {
    if (status === next) return;
    status = next;
    onStatus(next);
  }
  function lose(hope: number, as: 'lost' | 'closed' = 'lost') {
    become(as);
    timer.set('hope', hope, () => end(null));
  }
  /**
   * The same on the last page. Everything that is on it is here already, so it stays up. A host who has only gone quiet is listened
   * for as long as their room can live without them: between two games people put their phones down for a while.
   */
  let quiet = false;
  function stay(gone: 'home' | 'quiet') {
    quiet = true;
    onRoom({ ...room!, gone }, me);
    if (gone === 'home') timer.set('hope', CLOSED_MS, () => end(null));
    else timer.set('hope', IDLE_MINUTES * 60_000, () => end('lost'));
  }
  const atTheEnd = () => status === 'in' && room?.stage.at === 'end';

  function say(act: Act) {
    const seal = sealer.next();
    if (!seal) return end('lost');
    pending = { act, seal, tries: 0 };
    again();
  }
  function again() {
    if (!pending) return;
    if (pending.tries >= TRIES) {
      // It never got there. It is taken back, so that they can try again if there is still time.
      pending = null;
      if (room && status === 'in') onRoom(room, me);
      return;
    }
    pending.tries++;
    saidAt = clock.now();
    wire.send('act', { ...pending.seal, act: pending.act });
    timer.set('again', AGAIN_MS, again);
  }
  /** A hop is said once and then forgotten. If nobody heard it, it was only a hop. */
  function hop() {
    const at = room?.stage.at;
    if (status !== 'in' || quiet || (at !== 'lobby' && at !== 'end') || pending || sealer.left() < KEYS_TO_PLAY || !hops()) return;
    saidAt = clock.now();
    wire.send('act', { ...sealer.next()!, act: { do: 'hop', id: me } });
  }
  /** Lets the host know that this phone is here, and asks for the room as it is now. */
  function hello() {
    saidAt = clock.now();
    wire.send('here', { id: me });
    wire.send('who', {});
  }

  function hear(event: string, payload: unknown) {
    if (event !== 'room' && event !== 'bye') return;
    const seal = readSeal(payload);
    if (!seal) return;
    const now = clock.now();
    if (event === 'bye') {
      if (!host || status === 'lost' || status === 'closed' || !work() || !follows(seal, host.last, reach(now))) return;
      host = { ...host, last: seal, at: now };
      if (atTheEnd()) stay('home');
      else lose(CLOSED_MS, 'closed');
      return;
    }
    const sent = part(payload, 'room');
    const from = part(sent, 'host');
    if (!isKey(from) || part(sent, 'code') !== code) return;
    const start = { n: 0, key: from };
    if (host && from !== host.id) {
      // (when there are too many to look at each, somebody is trying to keep the real one from being heard)
      if (now - host.since < DOUBT_MS && (!meet() || follows(seal, start, HOST_KEYS))) end('lost');
      return;
    }
    if (host ? !work() || !follows(seal, host.last, reach(now)) : !meet() || !follows(seal, start, HOST_KEYS)) return;
    host = { id: from, last: seal, since: host?.since ?? now, at: now };
    heardAt = now;
    timer.stop('find');
    // There is a host: it should not take long to be let in. When it does, their phone has been put down since (they are in
    // the chat, sending the invitation to somebody else), and it is worth asking again.
    if (status === 'finding' && !timer.has('enter')) timer.wait('enter', CONNECT_MS, () => end('nobody'));
    // Most of them only say that nothing has changed. One that makes no sense to this phone is passed over: what is up
    // stays up until the next.
    const text = JSON.stringify(sent);
    const next = text === roomText ? room : readRoom(sent, code, me, ours);
    if (next) take(next, text);
  }
  /** The most keys that the host can have used since the last one that was heard. */
  const reach = (now: number): number => Math.min(HOST_KEYS, 60 + Math.ceil((now - (host?.at ?? now)) / 1000) * 10);

  /** A room from the host, newer than any before it. */
  function take(next: Room, text: string) {
    // (the host was thought to be gone, and is not)
    const news = text !== roomText || quiet;
    quiet = false;
    room = next;
    roomText = text;
    timer.stop('hope');
    const inIt = isIn(next, me);
    if (pending && (pending.act.do === 'join' ? inIt : withMine(next, pending.act, me) === next)) {
      pending = null;
      timer.stop('again');
    }
    if (!inIt) {
      if (next.players.length >= ROOM_MAX && next.players.every(p => p.here && !p.bot)) return end('full');
      // not in yet, or taken out while this phone was away
      if (pending?.act.do !== 'join') say({ do: 'join', id: me, pal });
      return become('finding');
    }
    timer.stop('enter');
    if (news || status !== 'in') onRoom(withMine(next, pending?.act ?? null, me), me);
    become('in');
  }

  /** Every so often: is everybody still there? */
  function tick() {
    const now = clock.now();
    if (now - tickAt > TICK_MS + ASLEEP_MS) {
      // this phone was asleep, so the quiet was its own
      heardAt = now;
      wire.wake();
      hello();
    }
    tickAt = now;
    if (host && now - saidAt > HERE_MS[room && wanted(room, me) ? 'wanted' : 'idle']) {
      saidAt = now;
      wire.send('here', { id: me });
    }
    if (status === 'in' && !quiet && now - heardAt > LOST_MS) {
      if (atTheEnd()) stay('quiet');
      else lose(HOPE_MS);
    }
    timer.set('tick', TICK_MS, tick);
  }

  timer.wait('find', CONNECT_MS, () => end('lost'));
  timer.set('tick', TICK_MS, tick);
  const wire = openWire(code, {
    up: () => {
      // on the channel: now it is for the host to answer
      if (!host) timer.wait('find', FIND_MS, () => end('nobody'));
      if (pending) again();
      else if (host) hello();
      else say({ do: 'join', id: me, pal });
    },
    down: () => {},
    none: () => end('nobody'),
    shut: () => end('shut'),
    heard: hear,
  });

  return {
    act: act => {
      if (act.do === 'hop') return hop();
      if (!('round' in act) || !room || status !== 'in') return;
      const mine = { ...act, id: me };
      // the first tap counts, and one that can do nothing is not worth sending
      if (pending || withMine(room, mine, me) === room) return;
      say(mine);
      if (pending) onRoom(withMine(room, mine, me), me);
    },
    sleep: () => {},
    wake: () => {
      heardAt = tickAt = clock.now();
      wire.wake();
      hello();
    },
    close: back => {
      const seal = ended || back ? null : sealer.next();
      if (seal) wire.send('act', { ...seal, act: { do: 'leave', id: me } });
      end(null);
    },
  };
}
