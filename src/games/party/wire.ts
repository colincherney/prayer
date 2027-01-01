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
//   - a connection that died while the phone was asleep is found out by asking for a heartbeat twice: when the first
//     has had no answer by the second, it hangs up and connects again;
//   - when the last channel is removed the connection closes by itself, a little later.

import { supabase } from '@/lib/supabase';

import type { OpenWire } from './live';

const REOPEN_MS = 2000;
const PULSE_MS = 2500;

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
          // (who is asking has to be known before the channel is joined, as it is not open to everybody)
          await supabase.realtime.setAuth();
          if (closed) return;
        }
        const mine = supabase.channel(name, { config: { private: true, broadcast: { self: false, ack: false } } });
        channel = mine;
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
            if (`${status}` === 'SUBSCRIBED') return on.up();
            on.down();
            if (`${status}` === 'CLOSED') reopen();
          });
      } catch {
        if (closed) return;
        // no connection to be had at all on this phone just now
        on.down();
        reopen();
      }
    };
    const reopen = () => {
      drop();
      clearTimeout(later);
      later = setTimeout(open, REOPEN_MS);
    };
    // (a moment later, so that nothing is heard before whoever asked for the channel has hold of it)
    later = setTimeout(open, 0);

    return {
      send: (event, payload) => {
        if (closed || channel?.state !== 'joined' || !supabase.realtime.isConnected()) return;
        channel.send({ type: 'broadcast', event, payload }).catch(() => {});
      },
      wake: () => {
        if (closed || !channel) return;
        const beat = () => void supabase.realtime.sendHeartbeat().catch(() => {});
        beat();
        clearTimeout(pulse);
        pulse = setTimeout(beat, PULSE_MS);
      },
      close: () => {
        closed = true;
        clearTimeout(later);
        clearTimeout(pulse);
        drop();
      },
    };
  };

/** For whoever opens a room: the code is theirs from now on, unless another room has it. */
export const hostWire = through(code => supabase.rpc('open_party', { p_code: code }));
/** For whoever comes: into the room with that code, if there is one. */
export const guestWire = through(code => supabase.rpc('find_party', { p_code: code }));
