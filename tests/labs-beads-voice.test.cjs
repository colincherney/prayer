// The voices the prayer beads are read in (src/experiments/beads/voices.ts) and the Listen control on the screen.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

function load(file) {
  const source = readFileSync(path.join(__dirname, '../src/experiments/beads', file), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, () => ({}));
  return mod.exports;
}
const V = load('voices.ts');
const { PRAYERS } = load('prayers.ts');

test('beads voices: two women and two men, each named once', () => {
  assert.deepEqual(V.VOICES.map(v => v.id), ['danielle', 'beth', 'bjorn', 'rowan']);
  assert.deepEqual(V.VOICES.map(v => v.name), ['Danielle', 'Beth', 'Bjorn', 'Rowan']);
  assert.equal(V.VOICES.filter(v => /woman/i.test(v.about)).length, 2);
  assert.equal(V.VOICES.filter(v => /\bman/i.test(v.about) && !/woman/i.test(v.about)).length, 2);
  assert.ok(V.VOICES.some(v => v.id === V.DEFAULT_VOICE));
});

test('beads voices: whatever was saved, a real voice comes back', () => {
  for (const v of V.VOICES) {
    assert.equal(V.isVoice(v.id), true);
    assert.equal(V.voiceOf(v.id), v);
  }
  for (const junk of [null, undefined, '', 'Chulu', 'nobody', 3, {}, []]) {
    assert.equal(V.isVoice(junk), false, JSON.stringify(junk));
    assert.equal(V.voiceOf(junk), V.VOICES[0], JSON.stringify(junk));
  }
});

test('beads voices: a phone that chose a voice since taken away keeps a voice of its kind', () => {
  assert.equal(V.voiceOf('chulu').id, 'danielle');
  assert.equal(V.voiceOf('amir').id, 'bjorn');
  assert.equal(V.isVoice('chulu'), false);
  assert.equal(V.isVoice('amir'), false);
  // (names that only look like one of them are not)
  for (const junk of ['Chulu', 'AMIR', 'constructor', 'toString', '__proto__']) assert.equal(V.voiceOf(junk), V.VOICES[0], junk);
});

test('beads voices: every prayer has one small file per voice, in its own folder of the bucket', () => {
  const files = new Set();
  for (const v of V.VOICES) {
    for (const key of Object.keys(PRAYERS)) {
      const file = V.voiceFile(v.id, key);
      assert.match(file, /^beads\/[a-z]+\/[A-Za-z0-9]+\.m4a$/, file);
      assert.ok(file.startsWith(`beads/${v.id}/`));
      files.add(file);
    }
  }
  assert.equal(files.size, V.VOICES.length * Object.keys(PRAYERS).length);
  // and one more for each voice that reads Spanish, in a folder of its own beside the English one
  for (const v of V.voicesFor('es')) {
    for (const key of Object.keys(PRAYERS)) {
      const file = V.voiceFile(v.id, key, 'es');
      assert.match(file, /^beads\/[a-z]+-es\/[A-Za-z0-9]+\.m4a$/, file);
      assert.equal(file, `beads/${V.voiceFolder(v.id, 'es')}/${key}.m4a`);
      assert.ok(!files.has(file));
      files.add(file);
    }
  }
  assert.equal(files.size, (V.VOICES.length + V.voicesFor('es').length) * Object.keys(PRAYERS).length);
});

test('beads voices: the screen never speaks unasked, and hands the sound back when it goes', () => {
  const screen = readFileSync(path.join(__dirname, '../src/app/labs/beads.tsx'), 'utf8');
  assert.match(screen, /const \[listening, setListen\] = useState\(false\);/, 'Listen must start off');
  assert.match(screen, /setListening\(true\);\s+return \(\) => setListening\(false\);/, 'leaving the screen must stop the voice');
  assert.match(screen, /const reading = listening && !finished && placed;/, 'nothing is read with Listen off, the strand finished, or the place not yet known');
  assert.match(screen, /hush\(\);\s+if \(!reading\) return;/, 'and the voice stops then');
  const speak = readFileSync(path.join(__dirname, '../src/experiments/beads/speak.ts'), 'utf8');
  assert.match(speak, /old\.remove\(\)/, 'a finished player is let go');
  assert.match(speak, /if \(mine !== turn\) return;/, 'a recording that arrives late is not played');
  assert.match(speak, /setMusicBlocked\('beads-voice', on\)/, "the app's music steps back while the voice has the floor");
  // Spanish is read from the Spanish recordings, and kept apart from the English ones on the phone
  assert.match(speak, /voiceFile\(voice, prayer, lang\)/);
  assert.match(speak, /voiceFolder\(voice, lang\)/);
  assert.match(screen, /speak\(speaker, prayerHere, lang\)/, 'the screen reads in the language it shows');
  assert.match(screen, /warm\(speaker, nextPrayer, lang\)/);
});
