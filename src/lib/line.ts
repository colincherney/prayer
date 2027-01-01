// How the live line to Supabase is kept (the realtime part of supabase.ts). Only a party room ever uses it, and it is
// hung up again a while after the last room is left.
//
// The library's own settings are for a page that sits on a desk: it asks once in 25 seconds whether the line is still
// there, and waits for up to 10 before it tries a lost one again. In a room the others are waiting. A host who has been
// quiet for twelve seconds is given up by everybody (LOST_MS in games/party/live.ts), so a dead line has to be found, and
// a cut one mended, well before that.

export const LINE = {
  /** A line with no answer to this by the time of the next one is dead: it is found within twice as long. */
  heartbeatIntervalMs: 4000,
  /** When to try again after the line was lost: the first time at once, as nearly always it works. */
  reconnectAfterMs: (tries: number): number => [200, 500, 1000, 2000][tries - 1] ?? 3000,
  /** Somebody who has left a room often opens the next one. */
  disconnectOnEmptyChannelsAfterMs: 60_000,
};

type Hear = ((event: unknown) => void) | null;
/**
 * A socket on which nothing that is heard can bring the app down. Anybody in a room can send a message that the library
 * cannot read, and it trips over it before the room ever sees it (wire.ts). Such a message is passed over like any other.
 */
export function calm<S extends object>(open: (url: string, protocols?: string | string[]) => S) {
  return function CalmSocket(url: string, protocols?: string | string[]): S {
    const socket = open(url, protocols);
    let hear: Hear = null;
    const safely = (event: unknown) => {
      try {
        hear?.(event);
      } catch {
        // (one that cannot be read says nothing)
      }
    };
    Object.defineProperty(socket, 'onmessage', { configurable: true, get: () => safely, set: (next: Hear) => void (hear = next) });
    (socket as { addEventListener?: (what: string, run: (event: unknown) => void) => void }).addEventListener?.('message', safely);
    return socket;
  };
}
