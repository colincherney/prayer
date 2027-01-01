// The painted stage of the nook's room (src/components/pets/room): all 24 places, inside and outside, at every hour and
// on small and large phones. They are really drawn here, without a phone: that nothing breaks, that what can be seen is
// covered, that the pictures stay small enough for an old phone, and that nothing moves but rain and snow.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

const project = path.dirname(require.resolve('../package.json'));
const h = React.createElement;

/* ---- stand-ins for the phone: every view and every picture is written down as it is drawn ---- */
let views = 0;
let pictures = [];
let loops = 0;
const flat = s => (Array.isArray(s) ? Object.assign({}, ...s.map(flat)) : s || {});
const finite = (o, where) => {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'number') assert.ok(Number.isFinite(v), `${where}: ${k} is ${v}`);
    if (k === 'transform') for (const t of v) finite(t, where);
  }
};
const View = ({ style, children }) => {
  views++;
  finite(flat(style), 'a view');
  return h('div', null, children);
};
const Svg = ({ width, height, viewBox, children }) => {
  assert.ok(width > 0 && height > 0, `a picture is ${width} by ${height}`);
  assert.ok(!/NaN|Infinity/.test(viewBox), `a picture looks at ${viewBox}`);
  pictures.push({ w: width, h: height });
  return h('svg', null, children);
};
const Shape = tag => ({ children, ...props }) => {
  for (const [k, v] of Object.entries(props)) if (typeof v === 'string') assert.ok(!/NaN|undefined|Infinity/.test(v), `${tag} ${k}: ${v.slice(0, 80)}`);
  return h(tag, { fill: props.fill, stroke: props.stroke }, children);
};
const held = v => ({ get: () => v, set() {} });
const stubs = {
  react: React,
  'react-native': { View, StyleSheet: { create: s => s, absoluteFill: { position: 'absolute' } } },
  'react-native-reanimated': { __esModule: true, default: { View }, useAnimatedStyle: f => f(), useDerivedValue: f => held(f()), useSharedValue: held },
  'react-native-svg': { __esModule: true, default: Svg, ...Object.fromEntries(['Circle', 'ClipPath', 'Defs', 'Ellipse', 'G', 'LinearGradient', 'Path', 'RadialGradient', 'Rect', 'Stop'].map(t => [t, Shape(t[0].toLowerCase() + t.slice(1))])) },
  'expo-linear-gradient': { LinearGradient: View },
  '../anim': { useMotionEnabled: on => on, useLoop: () => (loops++, held(0)) },
  '../petMotion': { PetMotion: React.createContext(true) },
};
/** Anything from a library or from the app's own lib that the painting does not really use. */
const nothing = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : k === '__esModule' ? true : nothing), apply: () => nothing, construct: () => nothing });
const modules = new Map();
function load(file) {
  const full = path.resolve(project, file);
  if (modules.has(full)) return modules.get(full).exports;
  const mod = { exports: {} };
  modules.set(full, mod);
  const code = ts.transpileModule(fs.readFileSync(full, 'utf8'), { fileName: full, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React } }).outputText;
  const need = name => {
    if (stubs[name]) return stubs[name];
    if (name.startsWith('@/lib/') || !/^(@\/|\.)/.test(name)) return nothing;
    const base = name.startsWith('@/') ? path.join(project, 'src', name.slice(2)) : path.resolve(path.dirname(full), name);
    const hit = ['.ts', '.tsx'].map(e => base + e).find(f => fs.existsSync(f));
    assert.ok(hit, `${file} wants ${name}`);
    return load(path.relative(project, hit));
  };
  new Function('module', 'exports', 'require', 'React', code)(mod, mod.exports, need, React);
  return mod.exports;
}
const room = f => load(`src/components/pets/room/${f}`);
const { SCENES } = load('src/components/pets/nookData.ts');
const space = room('space.ts');
const shells = room('shells.ts');
const tone = room('tone.ts');
const stage = room('stage.tsx');
const outside = room('outside.tsx');
const light = room('light.tsx');
const { SIZES } = room('sizes.ts');

const HOURS = ['morning', 'afternoon', 'sunset', 'night'];
const WINDOW = { x: 126, y: 350 };
const LIGHTS = [
  { key: 'window', ...WINDOW, z: 0, r: 0, tone: 'window' },
  { key: 'candle', x: -150, y: 128, z: 120, r: 190, tone: 'flame' },
  { key: 'fire', x: 210, y: 46, z: 250, r: 330, tone: 'fire' },
];
function draw(scene, walls, lighting, { size = [390, 844], cam = 0 } = {}) {
  views = 0;
  loops = 0;
  pictures = [];
  const view = space.fullView(...size);
  const at = { scene, walls, lighting, cam: held(cam), view };
  const html = renderToStaticMarkup(h('div', null,
    h(stage.StageBack, at),
    shells.wallsUp(scene, walls) ? h(outside.WindowPiece, { scene, lighting, ...WINDOW, cam: at.cam, view }) : null,
    h(stage.StageFloor, at), h(light.RoomPools, { ...at, lights: LIGHTS }), h(stage.StageBeam, at), h(light.RoomLight, { ...at, lights: LIGHTS }), h(stage.StageFront, at)));
  return { html, views, pictures, loops, memory: pictures.reduce((sum, p) => sum + p.w * p.h * 9 * 4, 0) / 1e6 };
}

test('every place people own is a room, and every one but the five buildings can be had without its walls', () => {
  const buildings = [];
  for (const { id } of SCENES) {
    assert.ok(shells.PLACES[id], `${id} has a room`);
    if (!shells.canOpen(id)) buildings.push(id);
  }
  assert.deepEqual(buildings.sort(), ['advent', 'cabin', 'cathedral', 'chapel', 'rainy']);
  for (const id of buildings) assert.equal(shells.wallsUp(id, false), true, `${id} keeps its walls`);
});

test('all of them can be drawn: inside, outside, at every hour, on every phone, at both ends of the room', () => {
  for (const { id } of SCENES) for (const walls of [true, false]) for (const hour of HOURS) assert.ok(draw(id, walls, hour).pictures.length > 5, `${id} ${hour}`);
  for (const size of [[320, 568], [375, 667], [430, 932], [768, 1024]]) {
    for (const walls of [true, false]) {
      const far = space.camMax(space.fullView(...size));
      for (const cam of [-far, far]) draw('grove', walls, 'night', { size, cam });
    }
  }
});

test('the pictures of a place stay under 18 MB on a phone with three dots to a point', () => {
  // A full-screen picture alone is 12 MB there. What goes right across is painted smaller and shown larger (camera.tsx).
  for (const { id } of SCENES) {
    for (const walls of [true, false]) {
      const { memory, pictures: all } = draw(id, walls, 'afternoon');
      assert.ok(memory < 18, `${id} ${walls ? 'inside' : 'outside'} takes ${memory.toFixed(1)} MB`);
      assert.ok(all.length < 130, `${id} is ${all.length} pictures`);
    }
  }
});

test('nothing in the stage moves by itself, but rain and snow in the window', () => {
  for (const { id } of SCENES) {
    const inside = draw(id, true, 'night').loops;
    assert.equal(inside, ['rainy', 'advent', 'cabin'].includes(id) ? 1 : 0, `${id} inside`);
    if (shells.canOpen(id)) assert.equal(draw(id, false, 'night').loops, 0, `${id} outside`);
  }
});

test('the hour changes the colours of the room, and a place with an hour of its own keeps it', () => {
  assert.notEqual(draw('grove', true, 'afternoon').html, draw('grove', true, 'night').html);
  for (const { id } of SCENES) {
    const own = shells.PLACES[id].hour;
    if (own) assert.equal(draw(id, true, 'morning').html, draw(id, true, 'night').html, `${id} is always ${own}`);
  }
  assert.equal(tone.inRoom('#F3E4CB', 'afternoon'), '#F3E4CB');
  assert.match(tone.inRoom('#F3E4CB', 'night', 'wall'), /^#[0-9a-f]{6}$/);
  assert.deepEqual(tone.inAir({ a: '#FFFFFF', b: ['#000000'], kind: 'sand' }, 'afternoon'), { a: '#FFFFFF', b: ['#000000'], kind: 'sand' });
  assert.equal(tone.inAir({ kind: 'sand' }, 'night').kind, 'sand');
});

test('every place is also a little window to choose it by, in one picture', () => {
  for (const { id } of SCENES) {
    pictures = [];
    renderToStaticMarkup(h(outside.PlaceThumb, { scene: id, lighting: 'afternoon', width: 56 }));
    assert.equal(pictures.length, 1, id);
  }
});

test('the big window is whole on the screen when you look straight ahead, and stands clear of the floor and the beam', () => {
  const { w, h: high } = SIZES.window;
  const view = space.fullView(390, 844);
  assert.ok(space.screenX(WINDOW.x + w / 2, 0, 0, view) <= 390 && space.screenX(WINDOW.x - w / 2, 0, 0, view) >= 0);
  assert.ok(WINDOW.y + high / 2 < space.STAGE.wallH && WINDOW.y - high / 2 > 130);
});

test('a light reaches as far as it says, six are as bright as it gets, and coloured glass is no lamp', () => {
  const glow = list => renderToStaticMarkup(h(light.RoomLight, { scene: 'grove', walls: true, lighting: 'night', lights: list, cam: held(0), view: space.fullView(390, 844) }));
  const many = n => Array.from({ length: n }, (_, i) => ({ ...LIGHTS[1], key: String(i) }));
  pictures = [];
  glow(many(3));
  assert.equal(pictures.length, 3);
  pictures = [];
  glow([LIGHTS[0], { ...LIGHTS[0], key: 'rose', tone: 'glass' }]);
  assert.equal(pictures.length, 0);
  assert.equal(renderToStaticMarkup(h(light.Halo, { tone: 'window', r: 100, scene: 'grove', lighting: 'night' })), '');
});
