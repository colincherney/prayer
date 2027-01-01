// How a phone knows that a message comes from who it says it comes from.
//
// A room's channel is open: anyone who has its code hears everything that is said on it, and can say anything. So each
// message carries a key that only its sender could know. The sender makes a chain of keys beforehand, each one the
// fingerprint (SHA-256) of the one after it, and uses them up from the front. Going back along the chain is easy for
// everyone: take the fingerprint of the key that just came, and you must get the key that came before it. Going forward
// is not: nobody can work out the next key from the ones that have been seen. So once a phone has heard one message
// from the host, nobody else can speak as the host to it.
//
// Plain TypeScript, no imports: the tests check it against Node's own SHA-256.

/** The n-th key of somebody's chain. */
export type Seal = { n: number; key: string };
export type Sealer = {
  /** The start of the chain. Everybody may know it. */
  id: string;
  /** The key for the next message, or null when the chain has been used up. */
  next: () => Seal | null;
  /** How many there are still to come. */
  left: () => number;
};

// prettier-ignore
const K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const W = new Int32Array(64);

/** The fingerprint of a key: SHA-256 of its 16 bytes (four whole numbers), of which the first 16 bytes are kept. */
function fingerprint(x: Int32Array): void {
  W[0] = x[0];
  W[1] = x[1];
  W[2] = x[2];
  W[3] = x[3];
  W[4] = 0x80000000 | 0;
  for (let i = 5; i < 15; i++) W[i] = 0;
  W[15] = 128;
  for (let i = 16; i < 64; i++) {
    const p = W[i - 15];
    const q = W[i - 2];
    W[i] = (W[i - 16] + W[i - 7] + (((p >>> 7) | (p << 25)) ^ ((p >>> 18) | (p << 14)) ^ (p >>> 3)) + (((q >>> 17) | (q << 15)) ^ ((q >>> 19) | (q << 13)) ^ (q >>> 10))) | 0;
  }
  let a = 0x6a09e667;
  let b = 0xbb67ae85 | 0;
  let c = 0x3c6ef372;
  let d = 0xa54ff53a | 0;
  let e = 0x510e527f;
  let f = 0x9b05688c | 0;
  let g = 0x1f83d9ab;
  let h = 0x5be0cd19;
  for (let i = 0; i < 64; i++) {
    const t = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const u = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g;
    g = f;
    f = e;
    e = (d + t) | 0;
    d = c;
    c = b;
    b = a;
    a = (t + u) | 0;
  }
  x[0] = (a + 0x6a09e667) | 0;
  x[1] = (b + 0xbb67ae85) | 0;
  x[2] = (c + 0x3c6ef372) | 0;
  x[3] = (d + 0xa54ff53a) | 0;
}

const toHex = (x: Int32Array, at = 0): string => Array.from(x.subarray(at, at + 4), n => (n >>> 0).toString(16).padStart(8, '0')).join('');
const fromHex = (key: string): Int32Array => Int32Array.from([0, 8, 16, 24], i => parseInt(key.slice(i, i + 8), 16) | 0);

/**
 * Four whole numbers nobody can guess. React Native has no `crypto`, and Math.random() is no good for a secret: whoever has
 * seen a few of its numbers can work out the others, and with them every key of the chain. So on a phone they come from the
 * phone's own source, by way of Expo: an id of 32 figures, all but six bits of it by chance.
 */
export function randomWords(): Int32Array {
  const on = globalThis as { crypto?: { getRandomValues?: (x: Int32Array) => unknown }; expo?: { uuidv4?: () => string } };
  const out = new Int32Array(4);
  if (typeof on.crypto?.getRandomValues === 'function') {
    on.crypto.getRandomValues(out);
    return out;
  }
  const id = String(on.expo?.uuidv4?.() ?? '').replace(/-/g, '').toLowerCase();
  if (isKey(id)) return fromHex(id);
  // (there is no such phone: every build of the app has Expo in it)
  for (let i = 0; i < 4; i++) out[i] = Math.floor(Math.random() * 2 ** 32) | 0;
  return out;
}
/** A number from 0 up to 1 that nobody can guess. */
export const randomNumber = (): number => (randomWords()[0] >>> 0) / 2 ** 32;

/**
 * A chain of `length` keys, made a part at a time: each call makes `some` more of them, and the one that finishes it gives
 * the chain back. A host's six thousand take a phone long enough to be felt, if nothing else can happen in between.
 */
export function startSealer(length: number, secret: Int32Array = randomWords()): (some: number) => Sealer | null {
  const chain = new Int32Array((length + 1) * 4);
  const x = Int32Array.from(secret);
  let i = length;
  return some => {
    for (const stop = Math.max(0, i - some); i > stop; i--) {
      chain.set(x, i * 4);
      fingerprint(x);
    }
    if (i > 0) return null;
    chain.set(x, 0);
    let n = 0;
    return { id: toHex(chain), next: () => (n >= length ? null : { n: ++n, key: toHex(chain, n * 4) }), left: () => length - n };
  };
}
/** All of it at once. */
export const makeSealer = (length: number, secret?: Int32Array): Sealer => startSealer(length, secret)(length)!;

export const isKey = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{32}$/.test(x);

/** Whether `later` is a key from further along the same chain as `earlier`, no more than `most` keys further. */
export function follows(later: Seal, earlier: Seal, most: number): boolean {
  const steps = later.n - earlier.n;
  if (!Number.isInteger(steps) || steps <= 0 || steps > most || !isKey(later.key)) return false;
  const x = fromHex(later.key);
  for (let i = 0; i < steps; i++) fingerprint(x);
  return toHex(x) === earlier.key;
}
