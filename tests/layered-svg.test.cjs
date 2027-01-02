// LayeredSvg (src/components/pets/svgSplit.ts) cuts an illustration into still pictures and moving ones, so a loop
// slides a finished picture instead of making the phone paint the whole drawing again. These check the cutting: that
// the maths matches what the SVG did, that every piece of art in the app can be cut, and that whatever can't be cut
// safely is left whole.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');

const SRC = path.join(__dirname, '..', 'src');
const SVG = ['Circle', 'ClipPath', 'Defs', 'Ellipse', 'G', 'Image', 'Line', 'LinearGradient', 'Mask', 'Path', 'Pattern', 'Polygon', 'Polyline', 'RadialGradient', 'Rect', 'Stop', 'Text', 'Use'];
const svg = Object.fromEntries(SVG.map(name => [name, Object.assign(() => null, { displayName: name })]));
svg.default = Object.assign(() => null, { displayName: 'Svg' });
svg.__esModule = true;

/** Something that accepts any use, for the parts of the app the art files import but these tests never run. */
const anything = () => new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === '__esModule' ? true : k === 'prototype' ? {} : anything()), apply: () => anything() });
const animated = new Proxy({ __esModule: true, default: { createAnimatedComponent: c => Object.assign(() => null, { of: c }) } }, { get: (t, k) => (k in t ? t[k] : anything()) });

const REAL = /^src\/components\/(pets\/(svgSplit|petMotion|Fx|LayeredSvg|PetFrame|PetExtras|PipLamb|Dove|Dragon|Ember|Lion|Pumpkin|HolidayPets|ZodiacPets|zodiacArt|tint|NookArt|NookScene|nookData|collection\w+|trinketArt|LyingPets|lying\w+|JournalArt|petLooks|\w+Keepsakes)|saint\/(monthlyScenes|HalloweenScene|ThanksgivingScene|ChristmasScene))\.tsx?$/;
let belovedForm = 'marble';
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText;
  new Function('require', 'module', 'exports', '__DEV__', js)(name => {
    if (name === 'react') return React;
    if (name === '@/lib/pet') return { ...anything(), usePetProgress: () => ({ petId: 'lamb', progress: { stage: 1 } }) };
    if (name === '@/lib/belovedForm') return { useBelovedForm: () => belovedForm };
    if (name === 'react-native-svg') return svg;
    if (name === 'react-native-reanimated') return animated;
    if (name === 'react-native') return { ...anything(), StyleSheet: { create: s => s, absoluteFill: {} }, Platform: { OS: 'ios' }, View: () => null, AppState: { currentState: 'active' } };
    if (!/^(\.|@\/)/.test(name)) return anything();
    const base = name.startsWith('@/') ? path.join(SRC, name.slice(2)) : path.join(path.dirname(file), name);
    const found = ['.tsx', '.ts'].map(ext => base + ext).find(f => fs.existsSync(f));
    return found && REAL.test(path.relative(path.join(SRC, '..'), found).split(path.sep).join('/')) ? load(found) : anything();
  }, mod, mod.exports, false);
  return mod.exports;
}
const pets = name => load(path.join(SRC, 'components', 'pets', name));
const S = pets('svgSplit.ts');
pets('LayeredSvg.tsx');
const { Fx } = pets('Fx.tsx');
const h = React.createElement;
const ONE = [1, 0, 0, 1, 0, 0];
const near = (a, b, why) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-6), `${why ?? ''} ${a} is not ${b}`);

test('a path is measured by its control points, however it is written', () => {
  near(S.pathEdges('M10 10 L20 5'), [10, 5, 20, 10]);
  near(S.pathEdges('M10 10 l10-5'), [10, 5, 20, 10]);
  near(S.pathEdges('M0 0 H30 V-4 h-5'), [0, -4, 30, 0]);
  near(S.pathEdges('M0 0 C10 20 30 40 50 0'), [0, 0, 50, 40]);
  near(S.pathEdges('M10 510 q10 -4 20 0 t20 0'), [10, 506, 50, 514], 'a smooth curve mirrors the last control point');
  const arc = (d, want) => S.pathEdges(d).forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 0.05, `${d}: ${S.pathEdges(d)}`));
  arc('M0 0 a5 5 0 1 0 10 0', [0, 0, 10, 5]);
  arc('M0 0 a5 5 0 1 1 10 0', [0, -5, 10, 0]);
  arc('M10 0 A10 10 0 0 1 0 10', [0, 0, 10, 10]);
  arc('M10 0 A10 10 0 1 0 0 10', [-10, -10, 10, 10]);
  arc('M0 0 a1 1 0 0 1 10 0', [0, -5, 10, 0]);
  assert.deepStrictEqual(S.pathEdges('M0 0a4.5 4.5 0 019-1').map(v => Number.isFinite(v)), [true, true, true, true], 'flags run together');
  assert.strictEqual(S.pathEdges('M0 0 X9'), null, 'unknown writing is not guessed at');
});

test('a group\'s transform is read as the SVG library reads it', () => {
  const at = (p, x, y) => S.point(S.matrixOf(p), x, y);
  near(at({ transform: 'translate(20 56) scale(2)' }, 3, 4), [26, 64]);
  near(at({ transform: 'rotate(90 10 10)' }, 20, 10), [10, 20]);
  near(at({ transform: 'translate(200 0) scale(-1 1)' }, 8, 5), [192, 5]);
  near(at({ transform: 'matrix(1 0 0 2 5 6)' }, 1, 1), [6, 8]);
  near(at({ translateX: 5, translateY: 6, rotation: 90, originX: 1, originY: 1 }, 2, 1), [6, 8]);
  assert.strictEqual(S.matrixOf({ transform: 'skewX(20)' }), null);
});

test('a viewBox lands in its frame fitted or covering, centred', () => {
  near(S.viewBoxMatrix('0 0 100 100', 200, 300, false), [2, 0, 0, 2, 0, 50]);
  near(S.viewBoxMatrix('0 0 100 100', 200, 300, true), [3, 0, 0, 3, -50, 0]);
  near(S.viewBoxMatrix('-8 -8 116 116', 116, 116, false), [1, 0, 0, 1, 8, 8]);
});

test('still parts, moving parts and still parts again come out in drawing order', () => {
  const cut = S.splitDrawing(
    [h(svg.Rect, { key: 1, x: 0, y: 0, width: 50, height: 50 }), h(svg.Circle, { key: 2, cx: 9, cy: 9, r: 3 }), h(Fx, { key: 3, kind: 'twinkle', ox: 20, oy: 20 }, h(svg.Circle, { cx: 20, cy: 20, r: 4 })), h(svg.Rect, { key: 4, x: 22, y: 22, width: 5, height: 5, fill: 'red' })],
    [2, 0, 0, 2, 0, 0], 100, 100,
  );
  assert.deepStrictEqual(cut.layers.map(l => l.kind), ['still', 'move', 'still']);
  assert.deepStrictEqual(cut.layers[0].box, { x: 0, y: 0, w: 100, h: 100 });
  assert.deepStrictEqual(cut.layers[1].origin, [40, 40], 'the pivot is in the frame\'s own units');
  assert.deepStrictEqual(cut.layers[1].layers[0].box, { x: 32, y: 32, w: 16, h: 16 });
  assert.deepStrictEqual(cut.layers[2].box, { x: 44, y: 44, w: 10, h: 10 });
});

/** Every picture in a list of layers, and how many views move them. */
const inside = l => [...(l.layers ?? []), ...(l.twins ?? []).flatMap(t => t.layers)];
const flat = list => list.flatMap(l => [l, ...flat(inside(l))]);
const at = (x, y, props) => h(svg.Circle, { key: `${x} ${y}`, cx: x, cy: y, r: 2, ...props });
const loop = (key, kind, props, ...kids) => h(Fx, { key, kind, ...props }, ...kids);

test('loops that run in step are one moving layer: fifty stars in three turns are three views', () => {
  const stars = Array.from({ length: 48 }, (_, i) => loop(i, 'artTwinkle', { delay: (i % 3) * 900 }, at(10 + (i % 8) * 40, 10 + Math.floor(i / 8) * 40, { fill: '#F2E9D8' })));
  const cut = S.splitDrawing([h(svg.Rect, { key: 'sky', width: 342, height: 440, fill: '#000' }), ...stars], ONE, 342, 440);
  assert.deepStrictEqual(cut.layers.map(l => l.kind), ['still', 'move', 'move', 'move']);
  assert.strictEqual(cut.layers.flatMap(l => l.twins ?? []).length, 0);
  const area = flat(cut.layers).filter(l => l.kind === 'still').reduce((n, l) => n + l.box.w * l.box.h, 0) / (342 * 440);
  assert.ok(area < 1.6, `and the gaps between the stars are not kept in memory (${area.toFixed(2)} skies)`);
});

test('loops in step that turn about points of their own share the sums and keep a view each', () => {
  const cut = S.splitDrawing([20, 60, 100].map(x => loop(x, 'sway', { ox: x, oy: 50 }, at(x, 40))), ONE, 200, 200);
  assert.strictEqual(cut.layers.length, 1);
  assert.deepStrictEqual([cut.layers[0], ...cut.layers[0].twins].map(l => l.origin), [[20, 50], [60, 50], [100, 50]]);
  const apart = S.splitDrawing([20, 60].map(x => loop(x, 'sway', { ox: x, oy: 50, delay: x }, at(x, 40))), ONE, 200, 200);
  assert.strictEqual(apart.layers.length, 2, 'out of step they stay apart');
});

test('nothing is moved past something it would cover, or be covered by', () => {
  const blink = (key, x, fill) => loop(key, 'artTwinkle', {}, at(x, 50, { fill }));
  const order = (...kids) => S.splitDrawing(kids, ONE, 200, 200).layers.map(l => l.kind);
  assert.deepStrictEqual(order(blink(1, 20, 'red'), h(svg.Rect, { key: 2, x: 55, y: 45, width: 10, height: 10, fill: 'blue' }), blink(3, 60, 'red')), ['move', 'still', 'move'], 'a blue box in between');
  assert.deepStrictEqual(order(blink(1, 20, 'red'), h(svg.Rect, { key: 2, x: 100, y: 45, width: 10, height: 10, fill: 'blue' }), blink(3, 60, 'red')), ['move', 'still'], 'out of the way');
  // one that only passes there during its loop: a bob of 6 down from above the box
  const passes = (...kids) => S.splitDrawing(kids, ONE, 200, 200).layers.length;
  const box = y => h(svg.Rect, { key: 'box', x: 50, y, width: 20, height: 4, fill: 'blue' });
  const bob = (key, x) => loop(key, 'bob6', {}, at(x, 50, { fill: 'red' }));
  assert.strictEqual(passes(bob(1, 20), box(41), bob(2, 60)), 3, 'the bob goes up as far as the box');
  assert.strictEqual(passes(bob(1, 20), box(30), bob(2, 60)), 2, 'and not that far');
  // white over white looks the same whichever is in front
  const flake = (key, x, delay, fill = '#fff') => loop(key, 'snowC', { delay }, at(x, 10, { fill }));
  assert.strictEqual(passes(flake(1, 20, 0), flake(2, 22, 500), flake(3, 24, 0)), 2);
  assert.strictEqual(passes(flake(1, 20, 0), flake(2, 22, 500, 'pink'), flake(3, 24, 0)), 3);
});

test('shapes that overlap are not faded as one: each would stop showing through the other', () => {
  const two = gap => S.splitDrawing([20, 20 + gap].map(x => loop(x, 'glow', {}, h(svg.Circle, { cx: x, cy: 50, r: 10, fill: 'gold' }))), ONE, 200, 200).layers;
  assert.deepStrictEqual([two(8).length, two(8)[0].twins?.length], [1, 1], 'a view each, in step');
  assert.deepStrictEqual([two(30).length, two(30)[0].twins], [1, undefined]);
});

test('a loop is moved only as often as its fastest spot needs', () => {
  const hz = (kind, r, props) => S.splitDrawing([loop(1, kind, { ox: 50, oy: 50, ...props }, h(svg.Circle, { cx: 50, cy: 50, r }))], ONE, 400, 400).layers[0].hz;
  assert.ok(hz('breathe', 40) < 15, 'a breath is slow');
  assert.ok(hz('artTwinkle', 2) < 15, 'so is a twinkle');
  assert.ok(hz('wingBeat', 20) > 30, 'a wing beat is not');
  assert.ok(hz('snowC', 2) > 30, 'nor is falling snow');
  assert.ok(hz('sway', 200) > hz('sway', 20), 'the far end of a long branch goes faster');
  assert.ok(Math.abs(hz('spin', 30, { dur: 12000 }) - 2 * hz('spin', 30)) < 1e-9, 'and a loop played twice as fast needs twice as much');
});

test('held still, a drawing is plain groups in their resting pose, with no loop left in it', () => {
  const still = S.parked([loop(1, 'sway', { ox: 5, oy: 9 }, at(5, 5)), loop(2, 'glow', {}, at(9, 9)), loop(3, 'yawn', {}, at(1, 1)), loop(4, 'zBabyHop', {}, at(2, 2))]);
  const groups = still.props.children;
  assert.deepStrictEqual(groups.map(g => g.type), [svg.G, svg.G, svg.G, svg.G]);
  const round = o => Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'children').map(([k, v]) => [k, Math.round(v * 1000) / 1000 + 0]));
  assert.deepStrictEqual(round(groups[0].props), { originX: 5, originY: 9, rotation: 0 }, 'sway rests at a quarter, upright');
  assert.deepStrictEqual(round(groups[1].props), { originX: 0, originY: 0, opacity: 0.19 }, 'halfway up its glow, eased');
  assert.deepStrictEqual(round(groups[2].props), { originX: 0, originY: 0, opacity: 0, scaleY: 0.05 });
  assert.deepStrictEqual(round(groups[3].props), {}, 'a loop that is switched off was never anywhere else');
  const names = new Set();
  const look = n => { if (Array.isArray(n)) n.forEach(look); else if (React.isValidElement(n)) { names.add(n.type); look(n.props.children); } };
  for (const art of everything()) look(S.parked(art.children));
  assert.ok(![...names].some(t => t === Fx || t === pets('Fx.tsx').FxLoop), 'not in any art in the app');
});

test('a drawing with nothing moving in it is left alone, unless it is small in its frame', () => {
  assert.strictEqual(S.splitDrawing(h(svg.Rect, { width: 100, height: 80 }), ONE, 100, 100), null);
  assert.strictEqual(S.splitDrawing(h(Fx, { kind: 'zBabyHop' }, h(svg.Rect, { width: 100, height: 80 })), ONE, 100, 100), null, 'a loop that is switched off counts as still');
  assert.strictEqual(S.splitDrawing(h(svg.Text, { x: 5, y: 5 }, 'hi'), ONE, 100, 100), null, 'words cannot be measured, so nothing is cut off');
  const small = S.splitDrawing(h(svg.Circle, { cx: 50, cy: 50, r: 10 }), ONE, 100, 100);
  assert.deepStrictEqual(small.layers.map(l => [l.kind, l.box]), [['still', { x: 40, y: 40, w: 20, h: 20 }]]);
  assert.deepStrictEqual(S.splitDrawing(null, ONE, 100, 100).layers, [], 'and an empty one takes no picture at all');
});

test('a view moved over the picture ends up where the SVG would have drawn it', () => {
  // What LayeredSvg's Moving view does to a point, against the loop's own matrix inside the group it sits in.
  const inside = (pose, ox, oy, [x, y]) => S.point(S.matrixOf({ translateX: pose.tx ?? 0, translateY: pose.ty ?? 0, rotation: pose.rot ?? 0, scaleX: pose.sx ?? pose.s ?? 1, scaleY: pose.sy ?? pose.s ?? 1, originX: ox, originY: oy }), x, y);
  const asView = (l, pose, [x, y]) => S.point(S.matrixOf({
    translateX: l.lin[0] * (pose.tx ?? 0) + l.lin[2] * (pose.ty ?? 0), translateY: l.lin[1] * (pose.tx ?? 0) + l.lin[3] * (pose.ty ?? 0),
    rotation: l.turn * (pose.rot ?? 0), scaleX: pose.sx ?? pose.s ?? 1, scaleY: pose.sy ?? pose.s ?? 1, originX: l.origin[0], originY: l.origin[1],
  }), x, y);
  const root = [1.25, 0, 0, 1.25, 3, 7];
  const groups = ['translate(20 56) scale(1.3)', 'translate(200 0) scale(-1 1)', 'rotate(30 10 10)', 'scale(1 -1)'];
  for (const [kind, poses] of Object.entries({ pipFlap: [{ rot: -16 }], featherLamb: [{ tx: -12, ty: 50, rot: 25 }], twinkle: [{ s: 0.7 }], hopLike: [{ sx: 0.9, sy: 1.1 }] })) {
    for (const transform of groups) {
      if (kind === 'hopLike' && transform.startsWith('rotate')) continue;
      const cut = S.splitDrawing(h(svg.G, { transform }, h(Fx, { kind: kind === 'hopLike' ? 'artFlicker' : kind, ox: 67, oy: 107 }, h(svg.Circle, { cx: 5, cy: 6, r: 1 }))), root, 300, 300);
      const all = S.multiply(root, S.matrixOf({ transform }));
      for (const pose of poses) for (const at of [[5, 6], [80, -20]]) {
        near(asView(cut.layers[0], pose, S.point(all, ...at)), S.point(all, ...inside(pose, 67, 107, at)), `${kind} in ${transform}:`);
      }
    }
  }
});

test('what a view cannot copy stays whole, in its own Svg', () => {
  const loop = kind => h(Fx, { kind }, h(svg.Circle, { r: 2 }));
  const defs = h(svg.Defs, { key: 'd' }, h(svg.ClipPath, { id: 'window' }, h(svg.Rect, { x: 10, y: 20, width: 30, height: 30 })));
  const beside = node => S.splitDrawing([defs, h(React.Fragment, { key: 'a' }, loop('twinkle')), h(React.Fragment, { key: 'b' }, node)], ONE, 100, 100);
  const kinds = node => beside(node)?.layers.map(l => l.kind) ?? 'whole';
  const seen = props => h(svg.G, { clipPath: 'url(#window)', ...props }, loop('bob6'));
  assert.deepStrictEqual(kinds(seen()), ['move', 'window'], 'a window over something moving is a view with an edge');
  assert.deepStrictEqual(beside(seen()).layers[1].box, { x: 10, y: 20, w: 30, h: 30 }, 'as big as the window');
  assert.deepStrictEqual(beside(h(svg.G, { transform: 'scale(1 0.5)' }, seen({}))).layers[1].box, { x: 10, y: 10, w: 30, h: 15 });
  assert.deepStrictEqual(kinds(h(svg.G, { transform: 'rotate(20)' }, seen({}))), ['move', 'live'], 'a view has no slanted edge');
  assert.strictEqual(kinds(h(svg.G, { mask: 'url(#m)' }, loop('bob6'))), 'whole', 'a mask over something moving: nothing saved, so nothing is cut');
  assert.strictEqual(kinds(h(svg.G, { transform: 'scale(1 0.4)' }, loop('sway'))), 'whole', 'turning inside a squashed group');
  assert.deepStrictEqual(kinds(h(svg.G, { transform: 'scale(1 0.4)' }, loop('bob6'))), ['move', 'move'], 'sliding inside one is fine');
  assert.strictEqual(kinds(h(svg.G, { transform: 'rotate(20)' }, loop('artFlicker'))), 'whole', 'squashing inside a turned group');
  assert.strictEqual(kinds(h(function Unknown() { return null; })), 'whole', 'a component nobody marked');
});

test('a faded group fades its layers together', () => {
  const cut = S.splitDrawing(h(svg.G, { opacity: 0.5, fill: '#fff' }, [h(svg.Circle, { key: 1, r: 9 }), h(Fx, { key: 2, kind: 'bob6' }, h(svg.Circle, { r: 2 }))]), ONE, 100, 100);
  assert.strictEqual(cut.layers[0].kind, 'fade');
  assert.strictEqual(cut.layers[0].opacity, 0.5);
  assert.deepStrictEqual(cut.layers[0].layers.map(l => l.kind), ['still', 'move']);
});

/** Renders one art container (they have no hooks) far enough to reach its LayeredSvg, and gives back its props. */
function artOf(element) {
  const { LayeredSvg } = pets('LayeredSvg.tsx');
  const { PetFrame } = pets('PetFrame.tsx');
  const find = node => {
    if (Array.isArray(node)) return node.map(find).find(Boolean);
    if (!React.isValidElement(node)) return null;
    if (node.type === LayeredSvg) return node.props;
    if (node.type === PetFrame) return find(PetFrame(node.props));
    return find(node.props.children);
  };
  return find(element);
}

const everything = () => {
  const list = [];
  const add = (name, viewBox, children, w, h2, slice) => list.push({ name, viewBox, children, w, h: h2, slice });
  for (const [file, name] of [['Lion.tsx', 'JudahLion'], ['Dove.tsx', 'OliveDove'], ['Ember.tsx', 'EmberFlame'], ['Pumpkin.tsx', 'GourdyPumpkin'], ['HolidayPets.tsx', 'GobblesTurkey'], ['HolidayPets.tsx', 'NoelDonkey']]) {
    for (const stage of [1, 2, 3]) {
      const p = artOf(pets(file)[name]({ stage, size: 300 }));
      add(`${name} ${stage}`, p.viewBox, p.children, 300, 325);
    }
  }
  for (const [k, Zodiac] of Object.entries(pets('ZodiacPets.tsx').ZODIAC_PETS)) {
    for (const stage of [1, 2, 3]) {
      const inner = Zodiac({ stage, size: 300 });
      const p = artOf(inner.type(inner.props));
      add(`${k} ${stage}`, p.viewBox, p.children, 300, 325);
    }
  }
  const { LYING_ART, LyingPet } = pets('LyingPets.tsx');
  for (const id of Object.keys(LYING_ART)) {
    for (const stage of [1, 2, 3]) {
      for (const eyes of ['open', 'up', 'sleep']) {
        for (const form of id === 'beloved' && stage === 3 ? ['marble', 'spirit'] : ['marble']) {
          belovedForm = form;
          const p = artOf(LyingPet.type({ id, stage, size: 136, eyes }));
          add(`${id} lying ${stage} ${eyes} ${form}`, p.viewBox, p.children, p.width, p.height);
        }
      }
    }
  }
  for (const [id, Art] of Object.entries(pets('trinketArt.tsx').TRINKET_ART)) add(`trinket ${id}`, '0 0 120 120', h(Art), 120, 120);
  const { SCENES, ITEM_META } = pets('nookData.ts');
  const { ArtScene } = pets('NookArt.tsx');
  const { hasArtScene } = pets('NookArt.tsx');
  for (const { id } of SCENES) if (hasArtScene(id)) add(`nook scene ${id}`, '0 0 342 440', h(ArtScene, { id }), 342, 440);
  const { ItemArt } = pets('NookScene.tsx');
  for (const id of Object.keys(ITEM_META)) add(`nook piece ${id}`, '-8 -8 358 456', h(ItemArt, { id, lanternBright: false, leafOn: false, hangFast: false }), 358, 456);
  const saint = name => load(path.join(SRC, 'components', 'saint', name));
  const homes = { ...saint('monthlyScenes.tsx').MONTHLY_SCENES, halloween: saint('HalloweenScene.tsx').HalloweenScene, thanksgiving: saint('ThanksgivingScene.tsx').ThanksgivingScene, christmas: saint('ChristmasScene.tsx').ChristmasScene };
  for (const [id, Scene] of Object.entries(homes)) {
    const p = artOf(Scene({}));
    add(`home ${id}`, p.viewBox, p.children, 390, 844, p.slice);
  }
  return list;
};

test('every drawing with loops in it is cut, except the ones under a mask', () => {
  const loops = node => Array.isArray(node) ? node.some(loops) : React.isValidElement(node) && (node.type === Fx || node.type === pets('Fx.tsx').FxLoop || loops(node.props.children) || (typeof node.type === 'function' && !SVG.includes(node.type.displayName) && !/^(Fx|FxLoop|DashFlow|DashLoop)$/.test(node.type.name) && loops(node.type(node.props))));
  const whole = [];
  const rows = [];
  for (const art of everything()) {
    const cut = S.splitDrawing(art.children, S.viewBoxMatrix(art.viewBox, art.w, art.h, !!art.slice), art.w, art.h);
    if (!cut) {
      if (loops(art.children)) whole.push(art.name);
      continue;
    }
    const layers = flat(cut.layers);
    const pictures = layers.filter(l => l.kind === 'still' || l.kind === 'live');
    const siblings = list => {
      const keys = list.map(l => l.key);
      assert.deepStrictEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], `${art.name}: two layers share a key, so React would drop one`);
      list.forEach(l => {
        const views = [l, ...(l.twins ?? [])].map(v => v.key);
        assert.strictEqual(new Set(views).size, views.length, `${art.name}: two views of one loop share a key`);
        siblings(l.layers ?? []);
        (l.twins ?? []).forEach(t => siblings(t.layers));
      });
    };
    siblings(cut.layers);
    for (const l of layers) if (l.box) assert.ok([l.box.x, l.box.y, l.box.w, l.box.h].every(Number.isFinite), `${art.name}: a layer has no size`);
    const area = l => (l.box ? Math.max(0, Math.min(l.box.w, art.w)) * Math.max(0, Math.min(l.box.h, art.h)) : art.w * art.h) / (art.w * art.h);
    const moves = layers.filter(l => l.kind === 'move');
    rows.push({ name: art.name, loops: moves.length, moving: moves.reduce((n, l) => n + 1 + (l.twins?.length ?? 0), 0), pictures: pictures.length, unmeasured: pictures.filter(l => !l.box).length, area: pictures.reduce((n, l) => n + area(l), 0), repaint: S.repainted(cut.layers, art.w, art.h) });
  }
  // (LAYERS=1 node --test tests/layered-svg.test.cjs prints what each drawing comes to)
  if (process.env.LAYERS) console.table(rows.map(r => ({ ...r, area: r.area.toFixed(2), repaint: r.repaint.toFixed(2) })));
  assert.ok(rows.length > 100, `only ${rows.length} drawings were found to have loops`);
  // The monthly companions' last stage: its backdrop fades out under a mask, over things that move.
  assert.deepStrictEqual(whole.filter(name => !/^(rat|ox|tiger|rabbit|dragon|snake|horse|goat|monkey|rooster|dog|pig) 3$/.test(name)), []);
  // The pictures take memory. Drawn whole, a drawing is 1; none may need more than three times that.
  assert.deepStrictEqual(rows.filter(r => r.area > 3).map(r => r.name), []);
  // What an idle screen costs: the sums of each loop, and each view handed to the phone. No nook scene or piece may
  // bring more than this, however many stars it has. (It was 43 and 42 before loops in step were put together.)
  const nook = rows.filter(r => /^nook /.test(r.name));
  assert.deepStrictEqual(nook.filter(r => r.loops > 9 || r.moving > 16).map(r => `${r.name}: ${r.loops} loops, ${r.moving} views`), []);
});

test('every collection piece is drawn in the box it is grabbed by', () => {
  // (until 1 January 2027 all of them were drawn at half size, up and to the left of it)
  const { SHOWN_COLLECTION_DECOR } = pets('nookData.ts');
  const { ItemArt } = pets('NookScene.tsx');
  const out = [];
  for (const { id, hit } of SHOWN_COLLECTION_DECOR) {
    const cut = S.splitDrawing(S.parked(h(ItemArt, { id })), [1, 0, 0, 1, 500, 500], 1600, 1600);
    const boxes = (cut?.layers ?? []).map(l => l.box);
    if (!boxes.length || boxes.some(b => !b)) continue; // one piece has words on it, which can't be measured
    const [x0, y0] = [Math.min(...boxes.map(b => b.x)) - 500, Math.min(...boxes.map(b => b.y)) - 500];
    const [x1, y1] = [Math.max(...boxes.map(b => b.x + b.w)) - 500, Math.max(...boxes.map(b => b.y + b.h)) - 500];
    const shared = Math.max(0, Math.min(x1, hit.x + hit.w) - Math.max(x0, hit.x)) * Math.max(0, Math.min(y1, hit.y + hit.h) - Math.max(y0, hit.y));
    const fit = shared / ((x1 - x0) * (y1 - y0) + hit.w * hit.h - shared);
    if (fit < 0.6) out.push(`${id}: ${fit.toFixed(2)}`);
  }
  assert.deepStrictEqual(out, []);
});

test('no art component the splitter calls has a hook in it, hidden or not', () => {
  const walk = dir => fs.readdirSync(dir).flatMap(n => { const f = path.join(dir, n); return fs.statSync(f).isDirectory() ? walk(f) : [f]; });
  const wrong = [];
  for (const file of walk(path.join(SRC, 'components'))) {
    const code = fs.readFileSync(file, 'utf8');
    const marked = [...code.matchAll(/^markArt\(([^)]*)\);/gm)].flatMap(m => m[1].split(/,\s*/));
    if (!marked.length) continue;
    const wholeFile = code.startsWith("'use no memo'");
    const sf = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const bodies = new Map(sf.statements.filter(s => ts.isFunctionDeclaration(s) && s.name).map(s => [s.name.text, s.body.getText()]));
    for (const s of sf.statements.filter(ts.isVariableStatement)) {
      for (const d of s.declarationList.declarations) if (d.initializer && ts.isArrowFunction(d.initializer)) bodies.set(d.name.getText(), d.initializer.body.getText());
    }
    for (const name of marked) {
      const body = bodies.get(name);
      if (!body) wrong.push(`${path.basename(file)}: ${name} is not a plain function here`);
      else if (/\buse[A-Z]\w*\(/.test(body)) wrong.push(`${path.basename(file)}: ${name} uses a hook`);
      else if (!wholeFile && !/^\{\s*'use no memo';/.test(body)) wrong.push(`${path.basename(file)}: ${name} needs 'use no memo'`);
    }
  }
  assert.deepStrictEqual(wrong, []);
});

test('a pivot goes to React Native as numbers: written as text, a rounding leftover like 1.4e-14 crashes the app', () => {
  // The pets' own frame, at every width a phone might give it: some pivots that should be 0 come out as dust.
  const dusty = [];
  for (let w = 100; w <= 400; w += 0.25) {
    const [x, y] = S.point(S.viewBoxMatrix('0 0 240 260', w, (w * 260) / 240, false), 0, 0);
    if (/e-/.test(`${x} ${y}`)) dusty.push(w);
  }
  assert.ok(dusty.length > 0, 'the leftovers this guards against do happen');
  const code = fs.readFileSync(path.join(SRC, 'components', 'pets', 'LayeredSvg.tsx'), 'utf8');
  assert.deepStrictEqual([...code.matchAll(/transformOrigin: (.+?) \}/g)].map(m => m[1]), ['[0, 0, 0]', '[origin[0], origin[1], 0]']);
});

test('the desk in the journal stands still around what moves on it', () => {
  const Journal = pets('JournalArt.tsx');
  const { LayeredSvg } = pets('LayeredSvg.tsx');
  const drawings = (n, out = []) => {
    if (Array.isArray(n)) n.forEach(c => drawings(c, out));
    else if (n?.props) { if (n.type === LayeredSvg) out.push(n.props); drawings(n.props.children, out); }
    return out;
  };
  const [desk] = drawings(Journal.JournalDesk({ width: 361, accent: '#6A4C93', entryCount: 12 }));
  const cut = S.splitDrawing(desk.children, S.viewBoxMatrix(desk.viewBox, desk.width, desk.height, false), desk.width, desk.height);
  assert.ok(cut, 'not cut: the whole desk is painted again 30 times a second');
  const again = S.repainted(cut.layers, desk.width, desk.height);
  assert.ok(again < 0.03, `${Math.round(again * 100)}% of the desk is painted again on every step`);
});
