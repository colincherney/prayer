// Carrying a thing in the Prayer Nook's room (src/components/pets/room/hand.ts), with values that travel as they do on a
// phone: what the page sets is only there once the drawing thread has run it, and until then the page reads the old value
// back. In a browser both are one thread, and none of this shows.
/* global __dirname */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const ts = require('typescript');

const PETS = path.join(__dirname, '..', 'src', 'components', 'pets');
const js = code => ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;

/** The page and the drawing thread, each with its own list of what it still has to do. */
function phone() {
  let drawing = false;
  const toDraw = [];
  const toPage = [];
  const reactions = [];
  const value = start => {
    const v = { there: start, here: start, changed: false };
    const put = next => {
      const end = next && next.to !== undefined ? next.to : next;
      v.there = end;
      v.changed = true;
      next?.then?.(true);
    };
    return {
      get() {
        if (drawing) return v.there;
        if (v.changed) [v.here, v.changed] = [v.there, false];
        return v.here;
      },
      set: next => void (drawing ? put(next) : toDraw.push(() => put(next))),
    };
  };
  const draw = () => {
    drawing = true;
    while (toDraw.length) toDraw.shift()();
    for (const r of reactions) {
      const now = r.look();
      r.act(now, r.before);
      r.before = now;
    }
    drawing = false;
    while (toPage.length) toPage.shift()();
  };
  const mocks = {
    react: { useMemo: make => make(), useRef: current => ({ current }) },
    'react-native-reanimated': {
      useSharedValue: value,
      useAnimatedReaction: (look, act) => reactions.push({ look, act, before: null }),
      withTiming: (to, _how, then) => ({ to, then }),
      cancelAnimation() {},
      Easing: { out: f => f, in: f => f, quad: 0, cubic: 0, linear: 0 },
    },
    'react-native-worklets': { scheduleOnRN: (f, ...given) => void toPage.push(() => f(...given)) },
  };
  const kept = new Map();
  const load = file => {
    if (!kept.has(file)) {
      const module = { exports: {} };
      kept.set(file, module);
      new Function('require', 'module', 'exports', js(fs.readFileSync(file, 'utf8')))(name => mocks[name] ?? load(`${name.startsWith('@/') ? path.join(PETS, '..', '..', name.slice(2)) : path.join(path.dirname(file), name)}.ts`), module, module.exports);
    }
    return kept.get(file).exports;
  };
  return { load, value, draw };
}

function room() {
  const p = phone();
  const H = p.load(path.join(PETS, 'room', 'hand.ts'));
  const view = p.load(path.join(PETS, 'room', 'space.ts')).fullView(393, 852);
  const cam = p.value(0);
  const zoom = p.value(1);
  const carrier = H.useCarrier;
  const c = carrier({ view, cam, zoom, screen: 393, tall: 852, bar: 90, reduce: true, onBasket() {}, onSurface() {} });
  const M = p.load(path.join(PETS, 'room', 'model.ts'));
  const things = { pal: { x: 0, z: 212 }, table: { x: -150, z: 150 }, candles: { x: 120, z: 150 } };
  const shell = p.load(path.join(PETS, 'room', 'shells.ts')).shellOf('grove', true);
  /** Takes up the thing that stands there, with the finger on its foot. */
  const take = key => {
    const r = { things };
    const hand = M.handOf(r, key);
    const at = { ...M.floorSpot(hand, M.fieldFor(r, key, shell), things[key].x, things[key].z) };
    const foot = H.pointOf(at, 0, view);
    c.take(H.gripFor(hand, M.fieldFor(r, key, shell), at, foot.x, foot.y, foot, 0, view), at, foot.x, foot.y);
    return { at, foot };
  };
  /** Lets go as the room does: where is it, and has it moved? */
  const letGo = () => {
    const out = { spot: c.where() };
    c.settle(moved => { out.moved = moved; }, out.spot);
    return out;
  };
  return { ...p, c, take, letGo, H, view };
}

test('a thing that is carried away stands where it was put', () => {
  const r = room();
  const { foot } = r.take('table');
  r.draw();
  r.c.fx.set(foot.x + 120);
  r.draw();
  const put = r.letGo();
  r.draw();
  assert.equal(put.moved, true);
  assert.ok(put.spot.X > -150 + 40, `it went to the right: ${put.spot.X}`);
  assert.ok(Math.abs(r.c.x.get() - r.H.pointOf(put.spot, 0, r.view).x) < 0.01, 'and is drawn there');
});

test('the next thing, held for a moment and let go before the drawing thread has heard of it, stays where it is', () => {
  const r = room();
  const first = r.take('table');
  r.draw();
  r.c.fx.set(first.foot.x + 120);
  r.draw();
  const table = r.letGo();
  r.draw();
  r.c.let();
  r.draw();
  const { foot } = r.take('candles');
  const put = r.letGo();
  r.draw();
  assert.notDeepEqual(put.spot, table.spot, 'not at the place of the one before');
  assert.equal(put.spot, null);
  assert.equal(put.moved, false);
  assert.ok(Math.abs(r.c.x.get() - foot.x) < 0.01, 'drawn where it stood');
});

test('taking up the next thing at once does not let it fall out of the hand', () => {
  // (the hand is emptied two frames after something was put down, so that it does not jump: unless it is full again)
  const source = fs.readFileSync(path.join(PETS, 'room', 'Room.tsx'), 'utf8');
  assert.match(source, /if \(!busy\.current && !inHand\.current\) carrier\.let\(\);/);
});
