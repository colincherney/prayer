// The Labs bell (scripts/make-labs-bell.js writes assets/sounds/labs-bell.wav): the file in the app is the one the
// script makes, and it is a clean, short, mono sound that starts without a click and ends in silence.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { bell, wav, RATE, SECONDS, NOTE, PARTIALS } = require('../scripts/make-labs-bell.js');
const file = readFileSync(path.join(__dirname, '../assets/sounds/labs-bell.wav'));

test('labs bell: the file in the app is what the script makes', () => {
  assert.ok(file.equals(wav(bell())), 'run: node scripts/make-labs-bell.js');
});

test('labs bell: a small mono 16-bit file', () => {
  assert.equal(file.toString('ascii', 0, 4), 'RIFF');
  assert.equal(file.toString('ascii', 8, 12), 'WAVE');
  assert.equal(file.readUInt16LE(20), 1, 'plain PCM');
  assert.equal(file.readUInt16LE(22), 1, 'one channel');
  assert.equal(file.readUInt32LE(24), RATE);
  assert.equal(file.readUInt16LE(34), 16);
  assert.equal(file.readUInt32LE(40), file.length - 44);
  assert.ok(file.length < 200 * 1024, 'stays small');
});

test('labs bell: starts at once without a click, never clips, and fades to silence', () => {
  const s = bell();
  assert.equal(s.length, Math.round(RATE * SECONDS));
  assert.ok(Math.abs(s[0]) < 1e-9, 'the first sample is silence');
  let peak = 0;
  for (const v of s) peak = Math.max(peak, Math.abs(v));
  assert.ok(peak > 0.8 && peak <= 0.9, `peak ${peak}`);
  const loud = (from, to) => Math.sqrt(s.slice(Math.round(from * RATE), Math.round(to * RATE)).reduce((a, v) => a + v * v, 0) / ((to - from) * RATE));
  assert.ok(loud(0, 0.05) > 0.2, 'it speaks in the first twentieth of a second');
  assert.ok(loud(0, 0.5) > loud(0.5, 1) && loud(0.5, 1) > loud(1.5, 2) && loud(1.5, 2) > loud(2.5, 3), 'it dies away');
  assert.ok(Math.abs(s[s.length - 1]) < 1e-6);
});

test('labs bell: it is tuned like a bell, with the hum an octave under the strike note and a minor third above it', () => {
  const ratios = PARTIALS.map(p => p[0]);
  assert.ok(ratios.includes(0.5) && ratios.includes(1) && ratios.includes(2));
  assert.ok(ratios.some(r => r > 1.17 && r < 1.21), 'the minor third');
  assert.ok(NOTE > 400 && NOTE < 900, 'a small bell, not a gong or a tinkle');
  // every overtone is below half the sample rate, so none of them fold back as a false note
  for (const r of ratios) assert.ok(NOTE * r < RATE / 2);
});
