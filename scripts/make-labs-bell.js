// Makes assets/sounds/labs-bell.wav, the bell the Labs experiments ring (the hill bell, the end of Sit with God).
// It is worked out here from a bell's own overtones, so it needs no recording and no outside service:
//
//   node scripts/make-labs-bell.js
//
// A struck bell is a handful of pure tones that don't sit on a neat ladder (the hum an octave below, the minor third
// that gives a bell its sad sweetness, the fifth, the octave above...). The low ones ring on and the high ones die
// quickly, and each is really two tones a hair apart, which is the slow shimmer you hear as it fades. Each overtone
// shimmers at its own pace, or the whole bell would throb.

/* global __dirname, Buffer */
const fs = require('node:fs');
const path = require('node:path');

const RATE = 22050;
const SECONDS = 3.4;
const NOTE = 587.33; // the strike note: D above middle C, a small bell

// [times the strike note, loudness, seconds to fade to about a third, how far apart its two tones are in Hz]
const PARTIALS = [
  [0.5, 0.3, 1.9, 0.4],
  [1.0, 0.62, 1.25, 0.9],
  [1.19, 0.4, 0.95, 1.6],
  [1.5, 0.16, 0.7, 1.1],
  [2.0, 0.42, 0.62, 2.3],
  [2.51, 0.14, 0.42, 1.9],
  [3.01, 0.12, 0.32, 2.9],
  [4.1, 0.07, 0.22, 3.4],
  [5.43, 0.04, 0.15, 4.1],
];

function bell() {
  const n = Math.round(RATE * SECONDS);
  const out = new Float64Array(n);
  let seed = 7;
  const noise = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 1073741823.5 - 1;
  };
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    let v = 0;
    for (const [ratio, amp, fade, apart] of PARTIALS) {
      const f = NOTE * ratio;
      const env = Math.exp(-t / fade);
      // two tones a little apart: the shimmer
      v += amp * env * (0.8 * Math.sin(2 * Math.PI * f * t) + 0.2 * Math.sin(2 * Math.PI * (f + apart) * t + 0.4));
    }
    // the clapper: a few thousandths of a second of soft noise
    v += 0.22 * noise() * Math.exp(-t / 0.004);
    // no click at the very start, and silence by the end
    const attack = Math.min(1, t / 0.002);
    const tail = Math.min(1, (SECONDS - t) / 0.25);
    out[i] = v * attack * tail;
  }
  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < n; i++) out[i] = (out[i] / peak) * 0.86;
  return out;
}

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20); // PCM
  head.writeUInt16LE(1, 22); // one channel
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

if (require.main === module) {
  const file = path.join(__dirname, '..', 'assets', 'sounds', 'labs-bell.wav');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, wav(bell()));
  console.log(`wrote ${path.relative(process.cwd(), file)} (${Math.round(fs.statSync(file).size / 1024)} KB)`);
}

module.exports = { bell, wav, RATE, SECONDS, NOTE, PARTIALS };
