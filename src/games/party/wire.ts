// The channel a live room is played over: Supabase Realtime Broadcast, a place where everyone who is listening hears
// what anyone says. Nothing said there is kept anywhere. What is said, and who is to be believed, is live.ts and
// messages.ts; this file only finds the channel, opens it, keeps it open, and closes it.
//
// The four letters are not the channel's name. There are so few of them that a program could try them all in minutes, and
// walk into every room there is. So they only open a door on the server (20270103_party_rooms.sql): whoever opens a room
// is given a channel with a long name made by chance, whoever comes with the right letters is told the name, and wrong
// letters are counted. Only somebody who is signed in gets onto such a channel, and there is none without a door.
//
// How @supabase/realtime-js (2.105) behaves, since this is the only place in the app that uses it:
//   - a channel joins again by itself after the connection has dropped, and says SUBSCRIBED each time it is back;
//   - a channel that the server closes (CLOSED) is gone for good, so a new one is opened here;
//   - `send` on a channel that is not joined goes out as a web request instead, with a warning: so it is not called;
//   - a channel that is refused is tried again after one second, then two, five and ten. The first room after a quiet hour
//     is always refused once or twice, as the server has gone to sleep and is only waking up: so that is done here, sooner;
//   - a connection that died without a word is found out by a heartbeat that has no answer by the time of the next one. It
//     then hangs up at once and connects again. So two that are sent close together hang up a line that is fine;
//   - when the last channel is removed the connection closes by itself, a little later. One that was never used does not.

import { LINE } from '@/lib/line';
import { supabase } from '@/lib/supabase';

import type { OpenWire } from './live';

const REOPEN_MS = 2000;
/** The same after the server has said no although the line is fine. */
const ASK_AGAIN_MS = [250, 500, 1000];
/** A line that was heard from this lately needs no looking after: it is a little longer than from one heartbeat to the next. */
const FRESH_MS = LINE.heartbeatIntervalMs + 1000;
/** After a sleep, this is how long a heartbeat may take. */
const PULSE_MS = 2500;
/** A connection that no room came of is closed again after this. */
const UNUSED_MS = 3000;

let heartAt = 0;
/** How many rooms (or tries for one) are open: one, and for a moment two. */
let wires = 0;

/** Asks the server for the channel behind a code. An answer with no name in it: there is no way in with this one. */
type Door = (code: string) => PromiseLike<{ data: unknown; error: unknown; status?: number }>;
/**
 * Whether the server answered, and said no. Then asking again helps nobody, and it is not the connection. (With no answer
 * at all the status is 0. A login that is just being renewed, a slow answer and a crowd pass by themselves.)
 */
const refused = (status = 0): boolean => status >= 400 && status < 500 && ![401, 408, 429].includes(status);

const through =
  (door: Door): OpenWire =>
  (code, on) => {
    type Channel = ReturnType<typeof supabase.channel>;
    /** What the server said. It is asked only once: after a lost connection it is the same channel again. */
    let name: string | null = null;
    let channel: Channel | null = null;
    let closed = false;
    let later: ReturnType<typeof setTimeout> | undefined;
    let pulse: ReturnType<typeof setTimeout> | undefined;
    let refusals = 0;
    /** There was a channel on the line. Then the library closes it by itself, once nobody has needed it for a while. */
    let used = false;

    const drop = () => {
      const old = channel;
      channel = null;
      if (old) Promise.resolve(supabase.removeChannel(old)).catch(() => {});
    };
    const open = async () => {
      if (closed) return;
      try {
        if (!name) {
          const { data, error, status } = await door(code);
          if (closed) return;
          if (error && refused(status)) return on.shut();
          if (error) throw error;
          if (typeof data !== 'string' || !data) return on.none();
          name = data;
          on.found();
          // (who is asking has to be known before the channel is joined, as it is not open to everybody)
          await supabase.realtime.setAuth();
          if (closed) return;
        }
        const mine = supabase.channel(name, { config: { private: true, broadcast: { self: false, ack: false } } });
        channel = mine;
        used = true;
        mine
          .on('broadcast', { event: '*' }, message => {
            if (channel !== mine) return;
            try {
              on.heard(message.event, message.payload);
            } catch {
              // Anyone in the room can send anything here, and nothing they send may bring the app down.
            }
          })
          .subscribe(status => {
            if (channel !== mine) return;
            if (`${status}` === 'SUBSCRIBED') {
              refusals = 0;
              heartAt = Date.now();
              return on.up();
            }
            on.down();
            if (`${status}` === 'CLOSED') reopen();
            else if (supabase.realtime.isConnected()) reopen(ASK_AGAIN_MS[refusals++]);
          });
      } catch {
        if (closed) return;
        // no connection to be had at all on this phone just now
        on.down();
        reopen();
      }
    };
    const reopen = (ms = REOPEN_MS) => {
      drop();
      clearTimeout(later);
      later = setTimeout(open, ms);
    };
    // (a moment later, so that nothing is heard before whoever asked for the channel has hold of it)
    later = setTimeout(open, 0);
    // The line is opened while the server is looking up the letters, and not after.
    wires++;
    supabase.realtime.onHeartbeat(status => {
      if (status === 'ok') heartAt = Date.now();
    });
    supabase.realtime.connect();

    return {
      send: (event, payload) => {
        if (closed || channel?.state !== 'joined' || !supabase.realtime.isConnected()) return;
        channel.send({ type: 'broadcast', event, payload }).catch(() => {});
      },
      wake: () => {
        // (most of the time the app was only put aside for a moment, and the line is as it was)
        if (closed || !channel || Date.now() - heartAt < FRESH_MS) return;
        const { realtime } = supabase;
        const ask = () => void realtime.sendHeartbeat().catch(() => {});
        clearTimeout(pulse);
        // The library's own heartbeat is overdue after a sleep and goes out about now. Only if it does not is one sent here.
        // And if that one is still without an answer after a while, asking again is what makes the library hang up.
        pulse = setTimeout(() => {
          if (!realtime.pendingHeartbeatRef) ask();
          const asked = realtime.pendingHeartbeatRef;
          pulse = setTimeout(() => asked && realtime.pendingHeartbeatRef === asked && ask(), PULSE_MS);
        }, 60);
      },
      close: () => {
        if (closed) return;
        closed = true;
        wires--;
        clearTimeout(later);
        clearTimeout(pulse);
        drop();
        if (used) return;
        setTimeout(() => {
          if (wires === 0 && !supabase.getChannels().length) void supabase.realtime.disconnect();
        }, UNUSED_MS);
      },
    };
  };

/** For whoever opens a room: the code is theirs from now on, unless another room has it. */
export const hostWire = through(code => supabase.rpc('open_party', { p_code: code }));
/** For whoever comes: into the room with that code, if there is one. */
export const guestWire = through(code => supabase.rpc('find_party', { p_code: code }));
