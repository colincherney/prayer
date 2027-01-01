// A party room, for a screen:
//
//   const party = useParty();
//   party.practice('potluck')   a room on this phone alone, with pals playing along. It starts at once.
//   party.open('potluck')       a new room for friends, waiting in the lobby. Its code is party.room.code.
//   party.join('ktrw')          into a friend's room.
//
// There is a room (`party.room`) whenever the status is 'in', with you in it, and never otherwise.
// A practice room has no code. It looks and behaves just like a live one, except that its clock is twice as slow.
//
// What the host can do: 'pal+' and 'pal-' at any time (somebody who comes in the middle of a game plays from the next
// round); 'game' picks another game, and takes everyone back to the lobby; 'level' how hard it is, in the lobby and on
// the last page, for the whole room and whatever it plays next; 'start' in the lobby; 'next' goes on at once
// (an answer that is out goes away by itself after a while too); 'again' on the last page plays the same game once
// more with the same people.
//
// What everybody can do in the lobby and on the last page: 'hop' pokes your own pal, and `hops` in its player goes up on
// every phone. Let your own pal hop at once, by yourself: a hop may get lost, and only the first few in a row are sent.
//
// Who Am I? sends only the clues that are out, so `ask.lines` grows by itself. `stage.seconds` is how long the page
// lasts from when it came up; it does not count down.
//
// Live rooms are dealt from the puzzles that are built into the app, and only from those: then a guest's phone can tell every
// line that it shows by its own copy (messages.ts). Practice has the ones that are added every night as well.
//
// When nothing has been heard from the host for a while the room stays up with `gone: 'quiet'` in it, and only then it is
// 'lost'. That can turn into 'in' again by itself: the host's phone may only have been put down for a minute.
// Whatever is going on ends when the screen goes away. Nothing about a room is kept.

import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { usePetProgress } from '@/lib/pet';

import { BUILT_IN, usePool } from '../content/store';
import { useOnlyBible } from '../whoami/only';
import { whoMayCome } from '../whoami/rules';
import { CLOCK } from './clock';
import { dealer, linesOf, type Pools } from './decks';
import { guestLive, GUEST_KEYS, hostLive, type Live, type Tell } from './live';
import { cleanCode } from './messages';
import { practiceLive } from './practice';
import { makeSealer, type Sealer } from './seal';
import type { Act, Party, PartyGame, PartyStatus, Room } from './types';
import { guestWire, hostWire } from './wire';

type View = { status: PartyStatus; room: Room | null; me: string; isHost: boolean; up: number };
const OUT: View = { status: 'out', room: null, me: '', isHost: false, up: 0 };
const AWAKE = 'party-room';
/** The app was only behind something for this long: nothing has been missed. */
const GLANCE_MS = 3000;

const anySeed = (): number => Math.floor(Math.random() * 2 ** 31);

let known: ReadonlySet<string> | null = null;
/** Whether a line is in the puzzles that are built into this app. */
const isOurs = (line: string): boolean => (known ??= linesOf(BUILT_IN)).has(line);

export function useParty(): Party {
  const { petId } = usePetProgress();
  const everybody = usePool('who').items;
  // (whoever opens the room has chosen on their own phone whether the saints may come, or only the people of the Bible)
  const { only } = useOnlyBible();
  const who = useMemo(() => whoMayCome(everybody, only), [everybody, only]);
  const fact = usePool('fact').items;
  const emoji = usePool('emoji').items;
  const potline = usePool('potline').items;
  const potcard = usePool('potcard').items;
  const road = usePool('road').items;

  const [view, setView] = useState<View>(OUT);
  const live = useRef<Live | null>(null);
  /** Who you were in the room you were in last, so that you get your place and your score back if you return to it. */
  const was = useRef<{ code: string; sealer: Sealer } | null>(null);
  // what is needed when a room is opened or a game is dealt, as it is at that moment
  const now = useRef<{ pal: string; only: boolean; pools: Pools }>({ pal: petId, only, pools: { who, fact, emoji, potline, potcard, road } });
  useEffect(() => {
    now.current = { pal: petId, only, pools: { who, fact, emoji, potline, potcard, road } };
  }, [petId, only, who, fact, emoji, potline, potcard, road]);

  /** Ends what is going on, if anything is, and puts something else in its place. `back`: it is the same room again. */
  const swap = useCallback((next: View, start?: (tell: Tell) => Live, back = false) => {
    live.current?.close(back);
    live.current = null;
    setView(next);
    if (!start) return;
    // What an ended room still has to say is not listened to.
    let mine: Live | null = null;
    const current = () => mine === null || live.current === mine;
    mine = start({
      onRoom: (room, me, up) => current() && setView(v => ({ ...v, status: 'in', room, me, up })),
      // (the room itself has just come, when the status is 'in')
      onStatus: status => current() && status !== 'in' && setView(v => (status === 'out' ? OUT : { ...v, status, room: null })),
    });
    live.current = mine;
  }, []);

  useEffect(
    () => () => {
      live.current?.close();
      live.current = null;
      // A screen can also be put away without being thrown away. If it comes back, it starts afresh.
      setView(OUT);
    },
    [],
  );
  useEffect(() => {
    // (a look at the time or at a message that comes down from the top is no absence: the app went on all the while)
    let left: number | null = null;
    let away = false;
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        left ??= CLOCK.now();
        if (state !== 'background') return;
        away = true;
        live.current?.sleep();
        return;
      }
      if (away || (left !== null && CLOCK.now() - left > GLANCE_MS)) live.current?.wake();
      left = null;
      away = false;
    });
    return () => sub.remove();
  }, []);

  // A phone that goes dark in the middle of a round drops out of it, and takes the whole room with it if it is the
  // host's. So the screen stays on while there are friends in the room. (Not on a last page that the host has left.)
  const withFriends = view.status === 'in' && !!view.room?.code && !(view.room.gone && view.room.stage.at === 'end');
  useEffect(() => {
    if (!withFriends) return;
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    return () => {
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, [withFriends]);

  const open = useCallback(
    (game: PartyGame) => {
      const { fact, emoji, potline, potcard, road } = BUILT_IN;
      const pools = () => ({ who: whoMayCome(BUILT_IN.who, now.current.only), fact, emoji, potline, potcard, road });
      swap({ ...OUT, status: 'finding', isHost: true }, tell => hostLive({ game, pal: now.current.pal, seed: anySeed(), deal: dealer(pools), openWire: hostWire, ...tell }));
    },
    [swap],
  );
  const join = useCallback(
    (typed: string) => {
      const code = cleanCode(typed);
      // (no room ever has a code like that)
      if (!code) return swap({ ...OUT, status: 'nobody' });
      const back = was.current?.code === code && was.current.sealer.left() > 50;
      if (!back) was.current = { code, sealer: makeSealer(GUEST_KEYS) };
      const { sealer } = was.current!;
      swap({ ...OUT, status: 'finding', me: sealer.id }, tell => guestLive({ code, pal: now.current.pal, sealer, openWire: guestWire, ours: isOurs, ...tell }), back);
    },
    [swap],
  );
  const practice = useCallback(
    (game: PartyGame, pals = 3) =>
      swap({ ...OUT, isHost: true }, tell => practiceLive({ game, pals, pal: now.current.pal, seed: anySeed(), deal: dealer(() => now.current.pools), ...tell })),
    [swap],
  );
  const leave = useCallback(() => swap(OUT), [swap]);
  const act = useCallback((a: Act) => (a.do === 'leave' ? leave() : live.current?.act(a)), [leave]);

  return useMemo(() => ({ ...view, open, join, practice, act, leave }), [view, open, join, practice, act, leave]);
}
