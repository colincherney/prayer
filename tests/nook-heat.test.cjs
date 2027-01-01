// What an untouched Prayer Nook may cost (1 January 2027, the heat and battery round). How each drawing is cut, and how
// many loops and views it comes to, is in layered-svg.test.cjs; the clock and the gate are in motion-*.test.cjs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const PETS = path.join(__dirname, '..', 'src', 'components', 'pets');
const read = name => fs.readFileSync(path.join(PETS, name), 'utf8');
/** One function of a file, from its name to the brace that closes it. */
const fn = (code, name) => {
  const from = code.search(new RegExp(`^(export )?(default )?function ${name}\\b`, 'm'));
  assert.ok(from >= 0, `${name} is gone`);
  return code.slice(from, code.indexOf('\n}', from) + 2);
};

test('the nook on the page rests behind the decorator and behind the full-screen nook', () => {
  // Both are Modals, and a Modal doesn't take the focus from its screen: without this the whole nook went on behind them.
  for (const [file, name] of [['Nook.tsx', 'FullscreenNook'], ['NookDecorator.tsx', 'NookDecorator']]) {
    const body = fn(read(file), name);
    assert.match(body, /\{[^}]*\bopen\b[^}]*\} = useNookTransition\(/, `${name} asks whether it is open`);
    assert.match(body, /<InFront on=\{open\}>\s*<Modal/, `${name} says that it is in front`);
  }
});

test('it starts again as the closing fade begins, while it is still hidden', () => {
  const dismiss = read('useNookTransition.ts');
  const shut = dismiss.indexOf('setOpen(false)');
  assert.ok(shut > 0 && shut < dismiss.indexOf('progress.set(withTiming(0'), 'open turns false before the fade');
});

test('while decorating, everything but the travelling prayer lights holds still', () => {
  assert.match(fn(read('NookDecorator.tsx'), 'NookDecorator'), /<PetMotion\.Provider value=\{false\}>\s*<GestureHandlerRootView/);
  const scene = read('NookScene.tsx');
  assert.strictEqual([...scene.matchAll(/<PetMotion\.Provider value>/g)].length, 1);
  assert.match(fn(scene, 'PrayerLights'), /<PetMotion\.Provider value>/);
});

test('nothing in the nook makes the phone paint a drawing again on every tick', () => {
  // These move by changing a shape inside an Svg, which repaints all of it. The prayer lights did that with a drawing
  // the size of the nook, 60 times a second.
  for (const file of ['NookScene.tsx', 'Nook.tsx', 'NookArt.tsx', 'NookItem.tsx', 'NookAlcove.tsx', 'NookPal.tsx', 'Hearth.tsx']) {
    const code = read(file);
    assert.doesNotMatch(code, /<(FlowPath|TravelDot|FadeInG)\b/, `${file} uses a loop that repaints`);
    const own = [...code.matchAll(/useAnimatedProps\(/g)].length;
    // the one leaf that falls when you tap the fig plant, once
    assert.ok(own <= (file === 'NookScene.tsx' ? 1 : 0), `${file} moves a shape inside a drawing`);
  }
});

test('the hearth brings no loops along: it holds still, and its drawings are looked into', () => {
  const code = read('Hearth.tsx');
  assert.match(code, /<PetMotion\.Provider value=\{false\}>\{body\}<\/PetMotion\.Provider>/);
  assert.doesNotMatch(fn(code, 'Hearth'), /<Svg\b/, 'a plain Svg sets up every loop inside it, moving or not');
  assert.match(code, /^markArt\(Room, Fire, Floor, Decor\);/m);
});

test('the nook on the Me tab rests behind the settings sheet', () => {
  // The sheet is a see-through Modal over the Me tab, and a Modal doesn't take the focus from its screen.
  const me = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', '(tabs)', 'me.tsx'), 'utf8');
  assert.match(me, /<InFront on=\{settingsOpen\}>\s*<Modal visible=\{settingsOpen\}/);
});

test('a collection piece is drawn inside the box it is grabbed by', () => {
  // The drawings are on a tile of 120 and `s` is for a tile of 240: at `s` alone all 44 were half size, outside their box.
  const ts = require('typescript');
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', ts.transpileModule(read('collectionData.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(() => ({}), mod, mod.exports);
  const pieces = mod.exports.COLLECTION_DECOR.filter(d => d.slot !== 'ambience');
  assert.ok(pieces.length >= 44);
  for (const d of pieces) {
    const tile = 120 * d.s * 2;
    const inside = d.hit.x >= d.x - 1 && d.hit.y >= d.y - 1 && d.hit.x + d.hit.w <= d.x + tile + 1 && d.hit.y + d.hit.h <= d.y + tile + 1;
    assert.ok(inside, `${d.id}: its box is on its tile`);
  }
  assert.match(fn(read('collectionDecor.tsx'), 'CollectionDecorPiece'), /scale\(\$\{d\.s \* 2\}\)/);
  assert.match(read('room/Piece.tsx'), /own\.hit\.w \/ \(own\.s \* 2\)/, 'the room measures the tile the same way');
});
