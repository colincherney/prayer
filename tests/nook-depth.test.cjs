// The Prayer Nook is drawn as a little box you look into: a floor, walls, one light, and a shadow under everything
// (src/components/pets/nookDepth.ts works it out, NookBox.tsx paints it). These check that every scene has ground where
// things stand, that every piece throws the right kind of shadow wherever it is put, and that none of it costs anything
// once it is painted.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const PETS = path.join(path.dirname(require.resolve('../package.json')), 'src', 'components', 'pets');
const read = file => fs.readFileSync(path.join(PETS, file), 'utf8');
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const js = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'module', 'exports', js)(name => (name.startsWith('./') ? load(`${name.slice(2)}.ts`) : {}), mod, mod.exports);
  return mod.exports;
}
const D = load('nookDepth.ts');
const N = load('nookData.ts');

const PLACED = N.ROWS.flatMap(row => row.items.map(i => i.id)).filter(id => id !== N.GREAT_WEB && id !== N.PRAYER_LIGHTS);
const room = (scene, items, more) => N.arrangeNook({ ...N.DEFAULT_NOOK, scene, items, ...more });
const slotOf = id => N.ITEM_META[id].slot;
const SIDE = PLACED.filter(id => ['left', 'right'].includes(slotOf(id)));
const FLOOR = PLACED.filter(id => slotOf(id) === 'floor');
const grove = D.floorOf('grove');
const chapel = D.floorOf('chapel');
const HUNG = PLACED.filter(id => slotOf(id) === 'wall');

test('every scene has a floor, and side pieces stand on it', () => {
  for (const { id } of N.SCENES) {
    const floor = D.floorOf(id);
    assert.ok(id === 'grove' || floor !== grove, `${id} has no floor of its own`);
    assert.ok(floor.back >= 270 && floor.back <= 330, `${id}: the floor begins at ${floor.back}, and side pieces stand at 350`);
    assert.match(floor.ground, /^#[0-9A-F]{6}$/i);
    assert.ok(floor.dark > 0.2 && floor.dark <= 0.5, `${id}: shadows that are seen, and are not holes`);
    const far = D.farOf(floor);
    assert.ok(Math.abs(far.x + D.EYE.x * far.scale - D.EYE.x) < 0.02, `${id}: its middle stays in the middle`);
    // what the smaller scene leaves open at the sides is behind the walls
    const margin = 171 * (1 - far.scale) - (far.scale < 0.9 ? 17.5 * far.scale : 0);
    assert.ok(margin <= D.DEEP + 1, `${id}: a gap of ${margin.toFixed(1)} beside the scene, and the walls are ${D.DEEP} wide`);
  }
});

test('rows of the floor get closer together the further off they are', () => {
  const rows = [0, 0.2, 0.4, 0.6].map(a => D.rowAt(a));
  assert.strictEqual(rows[0], 440);
  const steps = rows.slice(1).map((y, i) => rows[i] - y);
  assert.ok(steps[0] > steps[1] && steps[1] > steps[2] && steps[2] > 0, String(steps));
});

test('every piece that stands throws its shadow on the floor, from its own foot and away from the light', () => {
  for (const id of [...SIDE, ...FLOOR.filter(f => !N.isRug(f) && f !== 'cushion' && f !== 'wreath')]) {
    const n = room('grove', [id]);
    for (const spot of N.spotsForItem(id)) {
      const at = N.placementForItem(n, id, spot);
      const soft = D.castOf(id, at, grove).filter(c => c.kind === 'soft');
      assert.strictEqual(soft.length, 2, `${id} in ${spot}: a long shadow and a dark one right under it`);
      const [long, under] = soft;
      const { hit } = N.ITEM_META[id];
      const bottom = at.y + hit.h * at.scale;
      assert.ok(under.y > bottom - hit.h * at.scale * 0.17 && under.y <= bottom + 1, `${id} in ${spot}: it touches the floor at its foot`);
      assert.ok(under.x > at.x && under.x < at.x + hit.w * at.scale, `${id} in ${spot}: under it`);
      assert.ok(long.y > under.y, `${id} in ${spot}: towards you, the light is behind`);
      assert.ok((long.x - under.x) * (under.x - D.LIGHT.x) >= -0.1, `${id} in ${spot}: away from the light`);
    }
  }
});

test('a tall thing throws a longer shadow than a low one', () => {
  const length = tall => D.standing(40, 60, 350, tall)[0].rx;
  assert.ok(length(40) < length(90) && length(90) < length(190));
  assert.ok(length(190) < 80, 'but never right across the room');
});

test('what hangs has its shadow on the wall behind it', () => {
  for (const id of HUNG) {
    const at = N.placementForItem(room('chapel', [id]), id);
    const { hit } = N.ITEM_META[id];
    for (const c of D.castOf(id, at, chapel)) {
      assert.ok(c.y < chapel.back - 60, `${id}: on the wall, not on the floor`);
      assert.ok(c.y > at.y + (hit.h * at.scale) / 2, `${id}: a little lower than the piece`);
    }
  }
  assert.ok(D.castOf('cross', { spot: 'wall', x: 130, y: 60, scale: 1 }, chapel).some(c => c.kind === 'cross'), 'in its own shape');
  assert.strictEqual(D.castOf('dove', { spot: 'overhead', x: 140, y: 0, scale: 1 }, chapel).length, 1);
});

test('in the open air nothing throws a shadow on the sky', () => {
  // (a cross over the sea of Galilee had a hard one on the sunset behind it)
  const walls = N.SCENES.map(s => s.id).filter(id => D.floorOf(id).wall);
  assert.deepStrictEqual(walls.sort(), ['advent', 'cabin', 'cathedral', 'chapel', 'rainy']);
  for (const { id: scene } of N.SCENES) {
    const floor = D.floorOf(scene);
    if (floor.wall) continue;
    for (const id of PLACED) {
      const up = { spot: 'wall', x: 100, y: 20, scale: Math.min(1, 150 / N.ITEM_META[id].hit.h) };
      // (but the pool of light on the floor under a lamp)
      assert.deepStrictEqual(D.castOf(id, up, floor).filter(c => c.kind !== 'warm'), [], `${id} in ${scene}`);
    }
  }
});

test('a rug has only a thin edge, and a soft line round it', () => {
  for (const id of PLACED.filter(N.isRug)) {
    const at = N.placementForItem(room('grove', [id]), id);
    const bounds = D.castBounds(D.castOf(id, at, grove));
    const { hit } = N.ITEM_META[id];
    assert.ok(bounds.w < hit.w * at.scale * 1.3 && bounds.h < hit.h * at.scale * 1.75, `${id} lies flat: ${JSON.stringify(bounds)}`);
  }
});

test('put up on the wall, as free placing allows, a floor piece throws nothing on the floor', () => {
  for (const id of ['plant', 'chair', 'candles']) {
    const casts = D.castOf(id, { spot: 'left', x: 60, y: 60, scale: 1 }, chapel).filter(c => c.kind !== 'warm');
    assert.strictEqual(casts.length, 1, id);
    assert.strictEqual(casts[0].kind, 'soft');
    assert.ok(casts[0].y < 200, id);
  }
});

test('the little church of the Alpine scene stands on its hill', () => {
  // it is drawn before the hill, so its foot is just behind the edge of it
  const art = read('collectionSceneArt.tsx');
  const alpine = art.slice(art.indexOf('function SceneAlpine('), art.indexOf('function', art.indexOf('function SceneAlpine(') + 20));
  const church = alpine.match(/translate\((\d+) (\d+)\)">\s*<Rect x=\{(-?\d+)\} y=\{(-?\d+)\} width=\{(\d+)\} height=\{(\d+)\} fill="#F3EBDD"/).slice(1).map(Number);
  const hill = alpine.match(/M(-?\d+) (\d+) Q(-?\d+) (\d+) (\d+) \d+ V844 H-20 Z" fill="#E6EEF8"/).slice(1).map(Number);
  const [x, y, left, top, w, h] = church;
  const [x0, y0, , mid, x1] = hill;
  const hillAt = at => { const t = (at - x0) / (x1 - x0); return y0 * (1 - t) ** 2 + 2 * mid * t * (1 - t) + y0 * t ** 2; };
  const foot = y + top + h;
  for (const corner of [x + left, x + left + w]) {
    const over = foot - hillAt(corner);
    assert.ok(over >= 0 && over < 6, `its foot is at ${foot}, and the hill at ${hillAt(corner).toFixed(1)}`);
  }
  assert.ok(alpine.indexOf('#F3EBDD') < alpine.indexOf('#E6EEF8'));
});

test('whatever is in the nook, its shadows are finite, and small pictures', () => {
  for (const { id: scene } of N.SCENES) {
    const floor = D.floorOf(scene);
    const n = room(scene, PLACED, { placementMode: 'free' });
    let area = 0;
    for (const id of PLACED) {
      const casts = D.castOf(id, N.placementForItem(n, id), floor);
      assert.ok(casts.length <= 4, `${id}: ${casts.length} shapes`);
      if (!casts.length) continue;
      const b = D.castBounds(casts);
      assert.ok([b.x, b.y, b.w, b.h].every(Number.isFinite) && b.w > 0 && b.h > 0, `${id}: ${JSON.stringify(b)}`);
      // painted at half size: a quarter of the dots
      area += (b.w * b.h) / 4;
    }
    assert.ok(area / (342 * 440) < 2.4, `all ${PLACED.length} pieces at once take ${(area / (342 * 440)).toFixed(2)} pictures of the nook`);
    assert.ok(D.palCast(174, floor).every(c => c.kind === 'soft'));
  }
});

test('a nook that is only looked at has its shadows in the picture of the box, and one more on the rug', () => {
  const pal = D.palCast(174, grove).length;
  const shadows = (items, more, apart = false) => {
    const n = room('grove', items, more);
    return D.shadowsOf(n, n.items, grove, 174, apart);
  };
  const bare = shadows(['treeL', 'cross']);
  assert.strictEqual(bare.onRug.length, 0, 'without a rug there is no second picture at all');
  assert.strictEqual(bare.lastRug, undefined);
  assert.ok(bare.under.length > pal);
  const typical = shadows(['cross', 'treeL', 'bluerug', 'candles', 'lily']);
  assert.strictEqual(typical.lastRug, 'bluerug');
  assert.strictEqual(typical.onRug.length, pal, 'only the pal lies on it');
  // put on the rug by hand, a plant has its shadow there too
  const n = { placementMode: 'free', offsets: { plant: { x: -70, y: 0 } } };
  assert.ok(shadows(['bluerug', 'plant'], n).onRug.length > pal);
  // and where it can be picked up, it takes its shadow along
  const moving = shadows(['bluerug', 'plant'], n, true);
  assert.deepStrictEqual([moving.under.length, moving.onRug.length], [0, pal]);
});

test('the lists name real pieces', () => {
  const source = read('nookDepth.ts');
  for (const list of ['FEET', 'FLAT_ON', 'IN_THE_AIR', 'BURNS']) {
    const body = source.slice(source.indexOf(`const ${list}:`)).split('\n};')[0];
    const ids = [...body.slice(body.indexOf('= {')).matchAll(/(?:^|[{,\s])(\w+): (?:\[|'|\{)/g)].map(m => m[1]).filter(k => k !== 'at' && k !== 'shape' && k !== 'fills');
    assert.ok(ids.length > 5, list);
    for (const id of ids) assert.ok(N.ITEM_META[id], `${list}: there is no ${id}`);
  }
  assert.deepStrictEqual(SIDE.filter(id => !new RegExp(`\\b${id}: \\[`).test(source)), [], 'every side piece has feet');
});

test('the picture of the box reaches the frame on a phone, where a drawing has whole points only', () => {
  // (react-native-svg cuts a width of 150.5 down to 150, which left a line of the scene along the right wall)
  const openings = [D.WHOLE, { x: 20, y: 8, w: 301, h: 387.64, round: 150 }, { x: -12.5, y: 0, w: 367.3, h: 795.8, round: 0 }];
  for (const o of openings) for (const px of [0.62, 0.88, 1, 1.149, 1.3]) {
    const { width, height, viewBox } = D.halfSize(o, px);
    const [x, y, w, h] = viewBox.split(' ').map(Number);
    for (const [size, seen] of [[width, o.w], [height, o.h]]) {
      assert.strictEqual(parseInt(size, 10), size, 'nothing is cut off');
      assert.ok(size * 2 >= seen * px - 0.05 && size * 2 < seen * px + 2, `${size * 2} for ${seen * px}`);
    }
    // it is not moved and not stretched against the things that stand in it
    assert.deepStrictEqual([x, y], [o.x, o.y]);
    for (const scale of [width / w, height / h]) assert.ok(Math.abs(scale - px / 2) < 1e-9);
  }
  assert.doesNotMatch(read('NookAlcove.tsx'), /<(Svg|Rect) width=\{width \/ 2\}/, 'and so does the shade over it');
});

test('the leaf of the fig plant falls on a phone too, which only knows a matrix', () => {
  const source = read('NookScene.tsx').match(/function fallen\([\s\S]*?\n\}/);
  assert.ok(source, 'fallen() works it out');
  const fallen = new Function(`${ts.transpileModule(source[0], { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText}; return fallen;`)();
  for (const k of [0, 0.3, 0.7, 1]) {
    const at = fallen(k);
    const [a, b, c, d, e, f] = at.matrix;
    const put = (x, y) => [a * x + c * y + e, b * x + d * y + f];
    const near = (p, q) => p.forEach((v, i) => assert.ok(Math.abs(v - q[i]) < 1e-9, `${p} is not ${q}`));
    // what the browser does with the three names: round the leaf's own middle, and then down
    const turn = (at.rotation * Math.PI) / 180;
    near(put(296, 286), [296 + at.translateX, 286 + at.translateY]);
    near(put(297, 286), [296 + at.translateX + Math.cos(turn), 286 + at.translateY + Math.sin(turn)]);
    near(put(296, 287), [296 + at.translateX - Math.sin(turn), 286 + at.translateY + Math.cos(turn)]);
  }
  assert.deepStrictEqual([fallen(0).opacity, fallen(1).opacity], [1, 0]);
  assert.ok(fallen(1).translateY > 40);
});

test('the box and the shadows hold still: painted once, at half size', () => {
  const box = read('NookBox.tsx');
  assert.doesNotMatch(box, /reanimated|Fx|useLoop|setInterval|requestAnimationFrame|filter=/i, 'nothing in them moves or is blurred');
  assert.strictEqual((box.match(/<Svg /g) ?? []).length, 2);
  assert.match(box, /\{\.\.\.halfSize\(o, px\)\}/, 'the box at half size');
  assert.strictEqual((box.match(/\* px\) \/ 2/g) ?? []).length, 2, 'the shadows at half size');
  assert.match(box, /export const NookBox = memo/);
  assert.match(box, /export const NookShade = memo/);
});
