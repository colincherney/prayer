/* global __dirname */
// Faults found by reading the code before the 7.2.0 build (19 Dec 2026), each pinned here so it cannot come back
// unnoticed. They are checked in the source because the test screens cannot drag a strand of beads past its end or
// live through a midnight.
const test = require('node:test');
const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const read = rel => readFileSync(path.join(__dirname, '..', rel), 'utf8').split('\r\n').join('\n');

test('prayer sets: the bead you are on is never one before the first or after the last', () => {
  const screen = read('src/app/labs/beads.tsx');
  // Pulled down against the stop at the first bead, or with a spring running on a little before it settles, the
  // strand's position is past an end for a moment. Read unguarded, that asked the screen for a bead that isn't there
  // and the screen broke.
  assert.match(screen, /\(\) => Math\.min\(last, Math\.max\(0, Math\.round\(offset\.get\(\)\)\)\),/, 'the bead read off the moving strand is kept inside it');
  assert.match(screen, /const i = Math\.min\(beads\.length - 1, Math\.max\(0, n\)\);\s+setIndex\(i\);/, 'so is the bead the screen is told about');
  assert.match(screen, /const index = Math\.max\(0, Math\.min\(rawIndex, last\)\);/, 'and the bead it draws');
  // `last` has to exist before the worklet that closes over it is made.
  assert.ok(screen.indexOf('const last = beads.length - 1;') < screen.indexOf('useAnimatedReaction('), 'the last bead is known before it is used');
  assert.strictEqual(screen.split('const last = beads.length - 1;').length, 2, 'and is worked out once');
});

test('prayer sets: praying through midnight does not send you back to the first bead', () => {
  const screen = read('src/app/labs/beads.tsx');
  assert.doesNotMatch(screen, /saint\.labs\.beads\.\$\{strand\.id\}\.\$\{localDay\(\)\}/, 'the day in the saved place is not read again on every draw');
  assert.match(screen, /const \[openedOn\] = useState\(\(\) => localDay\(\)\);/);
  assert.match(screen, /const storeKey = `saint\.labs\.beads\.\$\{strand\.id\}\.\$\{openedOn\}`;/);
});

test('prayer sets: Listen waits for your place, and does not start over when only the next prayer changes', () => {
  const screen = read('src/app/labs/beads.tsx');
  assert.match(screen, /const reading = listening && !finished && placed;/, 'nothing is read aloud until the saved place is back');
  const speaks = /useEffect\(\(\) => \{\s+hush\(\);\s+if \(!reading\) return;\s+const soon = setTimeout\(\(\) => speak\(speaker, prayerHere, lang\), LISTEN_AFTER_MS\);\s+return \(\) => clearTimeout\(soon\);\s+\}, \[([^\]]+)\]\);/.exec(screen);
  assert.ok(speaks, 'the voice starts a moment after a bead arrives, and a bead that only passes by is never started');
  assert.ok(!speaks[1].includes('nextPrayer'), 'choosing a different line for the beads ahead does not restart the prayer being read');
});

test('"Hide it in your heart" moves on to a new verse each day by itself', () => {
  // The Quests page used to show this verse and move it on. It shows the day's Manna now (src/experiments/verses/
  // QuestVerse.tsx), so the game is the only thing that does, each time it is opened on a new day.
  const game = read('src/app/labs/verses.tsx');
  assert.match(game, /const now = turnToday\(readTurn\(parseSaved\(v\)\), today\);\s+setTurn\(now\);\s+AsyncStorage\.setItem\(TURN_KEY, JSON\.stringify\(now\)\)/, 'each new day\'s step is saved');
  assert.doesNotMatch(read('src/experiments/verses/QuestVerse.tsx'), /TURN_KEY|turnToday|setItem/, 'and the card does not touch it');
  // What that saving does, with the real rule: five days of opening the game.
  const js = ts.transpileModule(read('src/experiments/verses/pick.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const pick = {};
  new Function('exports', js)(pick);
  let saved = null;
  const steps = [];
  for (const day of ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24']) {
    const turn = pick.turnToday(saved, day, () => 0.5);
    if (turn !== saved) saved = turn;
    steps.push(turn.step);
  }
  assert.deepStrictEqual(steps, [0, 1, 2, 3, 4]);
  assert.strictEqual(pick.turnToday(saved, '2026-12-24'), saved, 'and a second look on the same day changes nothing');
});

test('a build without the review or sharing part is asked before either is loaded', () => {
  // Loading a package whose native half is missing is reported as a fatal error even from inside try/catch, so the
  // check has to come first.
  const review = read('src/lib/review.ts');
  assert.ok(review.indexOf("requireOptionalNativeModule('ExpoStoreReview')") > 0, 'the review box is checked for');
  assert.ok(review.indexOf("requireOptionalNativeModule('ExpoStoreReview')") < review.indexOf("await import('expo-store-review')"), 'before it is loaded');
  const share = read('src/experiments/postcards/share.ts');
  assert.match(share, /requireOptionalNativeModule\('ExpoSharing'\) \? await import\('expo-sharing'\) : null/);
});
