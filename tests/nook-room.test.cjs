// The Prayer Nook as a room (src/components/pets/room): what can stand where, what makes room for what, putting things
// on things, undo, the basket, tidying up, and above all that nobody loses anything: every old nook there is turns into
// a room with every piece of it inside, and a room that has been saved comes back as it was.
const assert = require('node:assert/strict');
const { Buffer } = require('node:buffer');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const project = path.dirname(require.resolve('../package.json'));
const modules = new Map();
/** Loads the plain files of the room as they are. */
function load(file) {
  const full = path.resolve(project, file);
  if (modules.has(full)) return modules.get(full).exports;
  const module = { exports: {} };
  modules.set(full, module);
  const code = ts.transpileModule(fs.readFileSync(full, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const need = name => load(name.startsWith('@/') ? `src/${name.slice(2)}.ts` : path.relative(project, path.resolve(path.dirname(full), `${name}.ts`)));
  new Function('require', 'module', 'exports', code)(need, module, module.exports);
  return module.exports;
}
const room = f => load(`src/components/pets/room/${f}.ts`);
const M = room('model');
const S = room('setup');
const { SIZES, sizeOf } = room('sizes');
const { fullView, windowView, screenX, screenY, floorAt, wallAt, beamAt, camMax, scaleAt, STAGE } = room('space');
const { shellOf } = room('shells');
const nook = load('src/components/pets/nookData.ts');

const shell = shellOf('grove', true);
const view = fullView(390, 844);
const IDS = nook.ROWS.flatMap(row => row.items.map(i => i.id));
const oldNook = (items, more) => nook.migrateNook({ v: 3, scene: 'grove', items, ...more });
const everything = () => oldNook(IDS, { placementMode: 'free' });
const make = things => ({ v: 1, walls: true, took: [], things: { pal: { x: 0, z: 212 }, ...things } });
const handAt = (r, key) => [M.handOf(r, key), M.fieldFor(r, key, shell)];
const clone = x => JSON.parse(JSON.stringify(x));
/** A seeded random number, so that a failure can be looked at again. */
const dice = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/** Everything in it is inside the room, and what stands on something is really on it. */
function assertSound(r, why) {
  const placed = M.layOut(r);
  assert.equal(placed.length, Object.keys(r.things).length, `${why}: everything is drawn`);
  for (const p of placed) {
    const t = r.things[p.key];
    for (const n of [p.X, p.Y, p.s, p.dx, p.dy]) assert.ok(Number.isFinite(n), `${why}: ${p.key} has a place`);
    if (p.root !== p.key) {
      const owner = placed.find(q => q.key === t.on);
      const top = owner.shape.tops[t.top ?? 0];
      assert.ok(Math.abs(t.x) <= Math.max(0, (top.w - p.shape.foot) / 2) + 1, `${why}: ${p.key} stands on the ${t.on}, not beside it`);
      assert.ok((t.z ?? 0) <= 0.5 && (t.z ?? 0) >= -top.d - 0.5, `${why}: ${p.key} is on the top of the ${t.on}`);
      continue;
    }
    if (p.shape.place === 'wall') {
      const a = shell.walls[0];
      assert.ok(t.x - p.shape.w / 2 >= a.x0 - 1 && t.x + p.shape.w / 2 <= a.x1 + 1, `${why}: ${p.key} hangs on the wall`);
      assert.ok(t.y - p.shape.h / 2 >= a.y0 - 1 && t.y + p.shape.h / 2 <= a.y1 + 1, `${why}: ${p.key} is not in the floor or the beam`);
    } else if (p.shape.place === 'beam') {
      assert.ok(t.y >= 0 && t.x - p.shape.w / 2 >= shell.beam.x0 - 1 && t.x + p.shape.w / 2 <= shell.beam.x1 + 1, `${why}: ${p.key} hangs from the beam`);
    } else {
      assert.ok(t.z >= 0 && t.z <= STAGE.depth, `${why}: ${p.key} stands on the floor`);
      assert.ok(Math.abs(t.x) + p.shape.foot * 0.42 <= STAGE.w / 2 + 1, `${why}: ${p.key} is inside the room`);
    }
  }
}

test('the camera: where a thing is drawn and what a finger points at are the same place', () => {
  for (const v of [view, fullView(320, 568), fullView(430, 932), windowView(298, 384)]) {
    for (const cam of [-camMax(v), 0, 77]) {
      for (const [x, z] of [[-200, 0], [10, 150], [333, STAGE.depth]]) {
        const at = floorAt(screenX(x, z, cam, v), screenY(0, z, v), cam, v);
        assert.ok(Math.abs(at.x - x) < 1e-6 && Math.abs(at.z - z) < 1e-6);
      }
      const w = wallAt(screenX(-120, 0, cam, v), screenY(300, 0, v), cam, v);
      assert.ok(Math.abs(w.x + 120) < 1e-6 && Math.abs(w.y - 300) < 1e-6);
      const b = beamAt(screenX(50, STAGE.beamZ, cam, v), v.top + STAGE.beamY * v.px, cam, v);
      assert.ok(Math.abs(b.x - 50) < 1e-6 && Math.abs(b.drop) < 1e-6);
    }
  }
  assert.equal(scaleAt(0), STAGE.far);
  assert.ok(Math.abs(scaleAt(STAGE.depth) - 1) < 1e-9);
});

test('every piece people own, and every new one, has a size and a place to be', () => {
  for (const id of [...IDS, ...S.FREE_PIECES, S.WINDOW]) assert.ok(SIZES[id], `${id} has no row in sizes.ts`);
  for (const id of Object.keys(SIZES)) {
    for (let turn = 0; turn < M.waysOf(id); turn++) {
      const s = M.shapeOf(id, turn);
      assert.ok(s.w > 0 && s.h > 0 && s.foot > 0 && s.foot <= s.w, `${id} turned ${turn}`);
      for (const top of s.tops) assert.ok(top.w > 0 && top.d > 0, `${id}: its top`);
    }
    assert.equal(M.shapeOf(id, M.waysOf(id)), M.shapeOf(id, 0), `${id}: a full turn is no turn`);
  }
  // a keepsake, and a piece from a version that is newer than this one
  assert.ok(sizeOf('k:bell').small && sizeOf('somethingNew').small);
});

test('the first room is my nook: the same pieces round the pal, none on top of another, and a window', () => {
  const r = S.roomFromNook(nook.DEFAULT_NOOK, shell);
  assert.deepEqual(new Set(Object.keys(r.things)), new Set([...nook.DEFAULT_NOOK.items, 'pal', 'window']));
  assertSound(r, 'default nook');
  assert.equal(S.heaps(r, shell), 0);
  assert.ok(r.things.treeL.x < -100 && r.things.candles.x < 0 && r.things.lily.x > 0, 'left is left and right is right');
  assert.ok(Math.abs(r.things.pal.x - r.things.bluerug.x) < 5 && r.things.pal.z > r.things.bluerug.z, 'the pal sits on its rug');
  // nothing on the wall covers anything else on it
  const wall = M.layOut(r).filter(p => p.layer === 'wall');
  for (const a of wall) for (const b of wall) if (a !== b) assert.ok(Math.abs(a.X - b.X) >= (a.shape.w + b.shape.w) / 2 - 1, `${a.key} and ${b.key}`);
});

test('no old nook loses a piece: one thing in each spot, every scene, and everything at once', () => {
  const roll = dice(7);
  const nooks = [everything(), oldNook([]), oldNook(['cushion', 'lamp', 'rose', 'lantern', 'bench']), ...nook.SCENES.map(s => oldNook(IDS.filter(() => roll() < 0.15), { scene: s.id }))];
  for (let i = 0; i < 60; i++) {
    const items = IDS.filter(() => roll() < 0.3);
    let n = oldNook(items, { placementMode: 'free' });
    for (const id of items) n = nook.moveItemFreely(n, id, { x: roll() * 420 - 40, y: roll() * 520 - 40 });
    nooks.push(n);
  }
  for (const n of nooks) {
    const r = S.roomIn(n, M.readRoom, () => shell);
    for (const id of n.items) assert.ok(r.things[id], `${id} came along`);
    assert.ok(r.things.pal && r.things.window);
    assertSound(r, n.items.join(' '));
  }
});

test('the old nook stays exactly as it is beside the room, and keeps the room it does not understand', () => {
  const before = oldNook(['bluerug', 'cross', 'treeL'], { placementMode: 'free', layout: 'cozy', offsets: { cross: { x: 12, y: 30 } } });
  const r = S.roomFromNook(before, shell);
  const saved = clone({ ...before, room: r });
  const again = nook.migrateNook(saved);
  const { room: kept, ...old } = again;
  assert.deepEqual(old, before);
  assert.deepEqual(kept, r);
  assert.deepEqual(S.roomIn(again, M.readRoom, () => shell), r);
  assert.equal('room' in nook.migrateNook(before), false, 'a nook without a room stays without one');
  assert.equal(nook.toggleItem(again, 'lily').room, kept, 'the old decorator carries it along');
});

test('a piece added to the old nook later finds its way in, and one taken out there stays in the room', () => {
  const first = oldNook(['bluerug', 'cross']);
  let r = S.roomFromNook(first, shell);
  r = M.put(r, 'cross', { ...M.wallSpot(...handAt(r, 'cross'), 300, 200) });
  const later = { ...oldNook(['bluerug', 'lantern']), room: r };
  const caught = S.roomIn(later, M.readRoom, () => shell);
  assert.ok(caught.things.lantern, 'the lantern came');
  assert.deepEqual(caught.things.cross, r.things.cross, 'the cross hangs where it was');
  // put away in the room, it does not come back by itself
  const without = M.putAway(caught, 'lantern', shell);
  assert.equal(S.roomIn({ ...later, room: without }, M.readRoom, () => shell).things.lantern, undefined);
});

test('a piece that is not mine any more stays in the saved room, unseen, and is back in its place when it is mine again', () => {
  const r = make({ table: { x: -150, z: 120 }, candles: { x: 20, z: -8, on: 'table' }, bench: { x: 200, z: 140 } });
  const has = key => key !== 'table';
  const seen = M.layOut(r, has);
  assert.deepEqual(seen.map(p => p.key).sort(), ['bench', 'candles', 'pal']);
  const candle = seen.find(p => p.key === 'candles');
  assert.ok(candle.layer === 'stand' && candle.dy === 0 && Math.abs(candle.X + 130) < 1 && candle.depth === 120, 'what stood on it stands on the floor there');
  // other things are carried about and the room is tidied meanwhile: the table knows nothing of it
  let moved = M.put(r, 'bench', M.floorSpot(M.handOf(r, 'bench'), M.fieldFor(r, 'bench', shell, has), 60, 90));
  assert.deepEqual(moved.things.table, r.things.table);
  const back = M.layOut(M.readRoom(clone(moved)));
  assert.ok(back.find(p => p.key === 'table') && back.find(p => p.key === 'candles').root === 'table', 'the candle is on its table again');
  moved = S.tidy(moved, shell, has);
  assert.ok(moved.things.table && moved.things.candles, 'tidying up does not lose what it cannot see');
  assertSound(moved, 'tidied with a table nobody sees');
});

test('reading: broken, foreign and newer rooms', () => {
  for (const bad of [null, undefined, 7, 'x', [], {}, { things: null }, { things: [] }]) assert.equal(M.readRoom(bad), null);
  const r = M.readRoom({ v: 2, things: { table: { x: 0, z: 100 }, bad: { x: NaN }, worse: null, new1: { x: 5, z: 60 }, candles: { x: 4, z: -5, on: 'table', top: 0, turn: 1, lit: false, more: 'x' }, me: { x: 1, z: 1, on: 'me' } } });
  assert.deepEqual(Object.keys(r.things).sort(), ['candles', 'me', 'new1', 'pal', 'table']);
  assert.equal(r.things.me.on, undefined);
  assertSound(S.roomIn({ ...oldNook([]), room: r }, M.readRoom, () => shell), 'a newer room');
  // the first look round happens once, whatever is done with the room afterwards
  const seen = M.readRoom({ ...make({ table: { x: 60, z: 120 }, candles: { x: 0, z: -5, on: 'table' } }), toured: true });
  const later = [
    M.put(seen, 'table', M.floorSpot(...handAt(seen, 'table'), -200, 90)), M.putAway(seen, 'table', shell), M.turnIt(seen, 'candles', shell), M.setLit(seen, 'candles', false),
    M.takeOut(seen, 'bench', 0, shell, () => true), M.nudge(seen, 'table', 'left', shell, () => true), S.tidy(seen, shell, () => true), M.settle(seen, shell),
    S.roomIn({ ...oldNook(['lily']), room: seen }, M.readRoom, () => shell),
  ];
  for (const [i, next] of later.entries()) assert.equal(M.readRoom(clone(next)).toured, true, `after step ${i}`);
  assert.equal('toured' in M.readRoom(make({})), false);
  // two things that stand on each other, and one on a table that is gone
  const knot = M.settle(make({ bookpile: { x: 0, z: -5, on: 'candles' }, candles: { x: 0, z: -5, on: 'bookpile' }, lily: { x: 10, z: -4, on: 'gone' } }), shell);
  assertSound(knot, 'a knot');
});

test('carrying: from any place to any point of the screen, everything ends up somewhere sensible', () => {
  const roll = dice(11);
  const start = S.roomFromNook(everything(), shell);
  const withTops = ['table', 'shelf', 'palbed'].reduce((r, id) => M.takeOut(r, id, 0, shell), start);
  for (const v of [view, fullView(320, 568)]) {
    for (const key of Object.keys(withTops.things)) {
      const [hand, field] = handAt(withTops, key);
      for (let i = 0; i < 25; i++) {
        const cam = (roll() * 2 - 1) * camMax(v);
        const spot = M.spotFor(hand, field, roll() * v.w * 1.4 - v.w * 0.2, roll() * v.h * 1.2 - v.h * 0.1, cam, v);
        const next = M.put(withTops, key, spot);
        assert.equal(Object.keys(next.things).length, Object.keys(withTops.things).length);
        assertSound(next, `${key} carried`);
        // what is drawn in the hand is what stands there afterwards
        const p = M.layOut(next).find(q => q.key === key);
        for (const n of ['X', 'Y', 's', 'dx', 'dy']) assert.ok(Math.abs(p[n] - spot[n]) < 0.2, `${key}: ${n} ${p[n]} and ${spot[n]}`);
      }
    }
  }
});

test('picked up and put back in the same place, nothing has changed', () => {
  const r = make({ table: { x: -150, z: 120 }, candles: { x: -30, z: -12, on: 'table' }, cross: { x: -112, y: 270 }, lamp: { x: -96, y: 60 }, bluerug: { x: 0, z: 198 }, treeL: { x: 190, z: 80 } });
  for (const p of M.layOut(r)) {
    const [hand, field] = handAt(r, p.key);
    const k = p.s * view.px;
    const spot = M.spotFor(hand, field, view.w / 2 + (p.X + p.dx) * k, view.top + p.Y * view.px - p.dy * k, 0, view);
    const next = M.put(r, p.key, spot);
    for (const n of ['x', 'z', 'y', 'on']) {
      const [a, b] = [r.things[p.key][n], next.things[p.key][n]];
      if (typeof a === 'number') assert.ok(Math.abs(a - b) < 0.2, `${p.key} ${n}`);
      else assert.equal(a, b);
    }
  }
});

test('small things stand on big ones, big ones do not, and the bed is for the pal', () => {
  const r = make({ table: { x: 100, z: 200 }, palbed: { x: -200, z: 200 }, candles: { x: 300, z: 250 }, bench: { x: 350, z: 90 } });
  const over = (key, owner) => {
    const [hand, field] = handAt(r, key);
    const l = field.ledges.find(q => q.key === owner);
    const k = l.s * view.px;
    return M.spotFor(hand, field, view.w / 2 + (l.X + l.dx) * k, view.top + l.Y * view.px - (l.dy + l.d / 2) * k, 0, view);
  };
  assert.equal(over('candles', 'table').on, 'table');
  assert.equal(over('bench', 'table').on, '');
  assert.equal(over('candles', 'palbed').on, '');
  assert.equal(over('pal', 'palbed').on, 'palbed');
  assert.equal(over('pal', 'table').on, 'table');
});

test('what stands on a table comes along, turns with it, and comes down when it is put away', () => {
  let r = make({ table: { x: 0, z: 150 }, candles: { x: -40, z: -10, on: 'table' }, bookpile: { x: 40, z: -10, on: 'table' }, lily: { x: 0, z: -5, on: 'bookpile' } });
  r = M.settle(r, shell);
  assert.deepEqual(M.withRiders(r, 'table').sort(), ['bookpile', 'candles', 'lily', 'table']);
  const moved = M.put(r, 'table', M.floorSpot(...handAt(r, 'table'), 300, 90));
  const [a, b] = [M.layOut(r), M.layOut(moved)].map(l => Object.fromEntries(l.map(p => [p.key, p])));
  for (const key of ['candles', 'bookpile', 'lily']) {
    assert.equal(b[key].X, b.table.X);
    assert.equal(a[key].dx, b[key].dx);
    assert.equal(b[key].root, 'table');
  }
  let t = r;
  for (let i = 0; i < 4; i++) {
    t = M.turnIt(t, 'table', shell);
    assertSound(t, `turned ${i + 1}`);
    assert.equal(t.things.candles.on, 'table');
  }
  assert.equal(t.things.table.turn, undefined, 'four turns and it stands as it stood');
  const without = M.putAway(r, 'table', shell);
  assert.equal(without.things.table, undefined);
  assert.equal(Object.keys(without.things).length, Object.keys(r.things).length - 1);
  assert.equal(without.things.candles.on, undefined);
  assert.equal(without.things.lily.on, 'bookpile', 'what stood on the books still does');
  assertSound(without, 'without the table');
});

test('big things make room for each other, the shortest way, and never refuse', () => {
  const r = make({ bench: { x: 0, z: 150 }, chair: { x: 300, z: 150 } });
  const [hand, field] = handAt(r, 'chair');
  for (const [x, z] of [[10, 150], [-30, 145], [60, 160], [0, 120]]) {
    const spot = M.floorSpot(hand, field, x, z);
    assert.ok(!M.crowded(hand, field, spot), `beside the bench from ${x}, ${z}`);
    assert.ok(Math.hypot(spot.x - x, spot.z - z) < 150, 'and not at the other end of the room');
  }
  // a floor full of pillars: it stands where you want it all the same
  const full = make(Object.fromEntries(['pillar', 'clock', 'bookcase', 'treeL', 'treeR', 'palm', 'easel', 'ladder', 'birdcage'].map((id, i) => [id, { x: (i % 3) * 60 - 60, z: 100 + Math.floor(i / 3) * 30 }])));
  const spot = M.floorSpot(...[M.handOf({ things: { chair: { x: 0 } } }, 'chair'), M.fieldFor(full, 'chair', shell)], 0, 130);
  assert.ok(Number.isFinite(spot.x) && Number.isFinite(spot.z));
});

test('under a finger: the nearest thing first, tap again for the next, and then an empty hand', () => {
  const r = make({ bluerug: { x: 0, z: 198 }, table: { x: 0, z: 150 }, candles: { x: 0, z: -12, on: 'table' }, cross: { x: 0, y: 372 } });
  const placed = M.layOut(r);
  const at = key => {
    const b = M.boxOf(placed.find(p => p.key === key), 0, view);
    return [b.x + b.w / 2, b.y + b.h / 2];
  };
  const under = M.thingsAt(placed, ...at('candles'), 0, view);
  assert.equal(under[0], 'candles');
  assert.ok(under.includes('table'));
  let held = null;
  const seen = [];
  for (let i = 0; i <= under.length; i++) seen.push((held = M.nextAt(under, held)));
  assert.deepEqual(seen, [...under, null]);
  assert.deepEqual(M.thingsAt(placed, 5, 300, 0, view), []);
  // everything in the fullest room can be found somewhere by a finger
  const full = S.roomFromNook(everything(), shell);
  const all = M.layOut(full);
  for (const p of all) {
    const b = M.boxOf(p, p.X, view);
    assert.ok(M.thingsAt(all, b.x + b.w / 2, b.y + b.h * 0.45, p.X, view).includes(p.key), `${p.key} can be found`);
  }
});

test('out of the basket: where you are looking, not inside something and not in front of the pal', () => {
  let r = S.roomFromNook(nook.DEFAULT_NOOK, shell);
  for (const id of ['table', 'bench', 'plant', 'chair', 'lantern', 'jackolantern', 'k:bell', 'shelf', 'lamp', 'rug']) {
    r = M.takeOut(r, id, 0, shell);
    assert.ok(r.things[id]);
    const p = M.layOut(r).find(q => q.key === id);
    const [b, pal] = [p, M.layOut(r).find(q => q.key === 'pal')].map(q => M.boxOf(q, 0, view));
    assert.ok(b.x + b.w / 2 > 0 && b.x + b.w / 2 < view.w, `${id} is in view`);
    const wide = Math.max(0, Math.min(b.x + b.w, pal.x + pal.w) - Math.max(b.x, pal.x));
    const high = Math.max(0, Math.min(b.y + b.h, pal.y + pal.h) - Math.max(b.y, pal.y));
    if (p.shape.place === 'ground' && p.depth > r.things.pal.z) assert.ok((wide * high) / (pal.w * pal.h) < 0.12, `${id} does not stand in front of the pal`);
  }
  assertSound(r, 'after unpacking');
  assert.equal(S.heaps(r, shell), 0);
  assert.equal(M.takeOut(r, 'table', 0, shell), r, 'there is only one of each');
  assert.equal(M.putAway(r, 'pal', shell), r, 'the pal does not go into a basket');
});

test('one step at a time: every step that says it moved has moved that way', () => {
  const r = S.roomFromNook(everything(), shell);
  for (const key of Object.keys(r.things)) {
    for (const [step, sign, side] of [['left', -1, true], ['right', 1, true], ['nearer', 1, false], ['further', -1, false]]) {
      let now = r;
      for (let i = 0; i < 4; i++) {
        const next = M.nudge(now, key, step, shell);
        if (next === now) break;
        const [a, b] = [now, next].map(x => M.layOut(x).find(p => p.key === key));
        const across = b.X + b.dx - a.X - a.dx;
        if (side) assert.ok(across * sign > 0, `${key} ${step}`);
        else if (b.shape.place !== 'wall' && b.shape.place !== 'beam' && !now.things[key].on) assert.ok((b.depth - a.depth) * sign > 0, `${key} ${step}`);
        assertSound(next, `${key} ${step}`);
        now = next;
      }
    }
  }
  const t = make({ table: { x: 0, z: 150 }, candles: { x: 200, z: 250 } });
  assert.deepEqual(M.couldStandOn(t, 'candles', shell), [{ key: 'table', top: 0 }]);
  const on = M.putOn(t, 'candles', 'table', 0, shell);
  assert.equal(on.things.candles.on, 'table');
  assert.equal(M.whereIs(on, 'candles', () => 'Table'), 'on the table, in the middle');
  const down = M.putDown(on, 'candles', shell);
  assert.equal(down.things.candles.on, undefined);
  assertSound(down, 'put down');
});

test('undo and redo', () => {
  let h = M.begin(1);
  h = M.change(h, 2);
  h = M.change(h, 3);
  assert.equal(M.change(h, 3), h);
  h = M.undo(M.undo(M.undo(h)));
  assert.equal(h.now, 1);
  h = M.redo(h);
  assert.equal(h.now, 2);
  h = M.change(h, 9);
  assert.equal(M.redo(h), h);
  for (let i = 0; i < 200; i++) h = M.change(h, 100 + i);
  assert.ok(h.past.length <= 60);
});

test('tidy up for me: nothing is lost, nothing stands in a heap, and a tidy room stays as it is', () => {
  const roll = dice(5);
  for (let i = 0; i < 40; i++) {
    const items = IDS.filter(() => roll() < 0.34).slice(0, 30);
    let r = S.roomFromNook(oldNook(items, { placementMode: 'free' }), shell);
    for (const key of Object.keys(r.things)) if (roll() < 0.6) r = { ...r, things: { ...r.things, [key]: { ...r.things[key], x: (roll() - 0.5) * 300 } } };
    r = M.settle(r, shell);
    const once = S.tidy(r, shell);
    assertSound(once, `tidy ${i}`);
    assert.deepEqual(Object.keys(once.things).sort(), Object.keys(r.things).sort());
    assert.equal(S.heaps(once, shell), 0, `tidy ${i}: ${items.join(' ')}`);
    const twice = S.tidy(once, shell);
    for (const key of Object.keys(once.things)) {
      for (const n of ['x', 'y', 'z']) if (once.things[key][n] !== undefined) assert.ok(Math.abs(once.things[key][n] - twice.things[key][n]) <= 2, `tidy ${i}: ${key} stays (${n} ${once.things[key][n]} ${twice.things[key][n]})`);
    }
  }
  assertSound(S.tidy(S.roomFromNook(everything(), shell), shell), 'everything there is, tidied');
});

test('a full room fits into the field it is saved in', () => {
  const r = S.roomFromNook(everything(), shell);
  for (let i = 0; i < 84; i++) r.things[`k:keepsake${i}`] = { x: -123.4, z: -12.3, on: 'table', top: 1, turn: 1, lit: false };
  assert.ok(Buffer.byteLength(JSON.stringify({ ...everything(), room: r })) < 40000, 'far below the 64 KB the server allows');
});
