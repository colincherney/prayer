// The games' pictures (src/games/art.json). There is one for every game, and each is plain markup that SvgXml in the
// app and a browser on the island page draw alike: a handful of shapes, no ids, no styles, no words, no scripts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const { load, root } = require('./helpers/gamesLoad.cjs');

const { GAMES } = load('src/games/list.ts');
const { GROUND } = load('src/games/art.tsx');
const ART = JSON.parse(fs.readFileSync(path.join(root, 'src/games/art.json'), 'utf8'));
const pictures = Object.entries(ART);

const BOARD = 64;
const MOST = 2500; // bytes
/** What each shape may say about itself, besides its paint. */
const SHAPES = {
  path: ['d'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  rect: ['x', 'y', 'width', 'height', 'rx'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polygon: ['points'],
  g: [],
};
const PAINT = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'transform'];
/** How many numbers each drawing command takes. Only the ones that say where they go on the board itself. */
const TAKES = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };
const NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;

/**
 * Reads the markup as XML and gives back its elements, each with the groups it is in. Strict on purpose: it throws at
 * anything that is not a whole tag (a stray word, a comment, an unquoted or repeated attribute, a tag left open).
 */
function read(markup) {
  const found = [];
  const open = [];
  const tag = /<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z0-9:-]+="[^"<>&]*")*)\s*(\/?)>/y;
  while (tag.lastIndex < markup.length) {
    const at = tag.lastIndex;
    const m = tag.exec(markup);
    assert.ok(m, `not a tag: ${markup.slice(at, at + 60)}`);
    const [, closing, name, rest, selfClosing] = m;
    if (closing) {
      assert.equal(open.pop()?.name, name, `</${name}> closes something else`);
      continue;
    }
    const attrs = {};
    for (const [, key, value] of rest.matchAll(/([a-zA-Z0-9:-]+)="([^"]*)"/g)) {
      assert.ok(!(key in attrs), `<${name}> says ${key} twice`);
      attrs[key] = value;
    }
    const element = { name, attrs, groups: [...open] };
    found.push(element);
    if (!selfClosing) open.push(element);
  }
  assert.deepEqual(open.map(e => e.name), [], 'a tag is left open');
  return found;
}

/** A path's commands, each with its numbers. */
function commands(d) {
  return [...d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)].map(([, c, rest]) => ({ c, n: rest.trim() ? rest.trim().split(/[\s,]+/).map(Number) : [] }));
}

/** Points along the edge of a shape, close enough together to tell where it ends. */
function outline({ name, attrs }) {
  const a = k => Number(attrs[k] ?? 0);
  const round = (x, y, rx, ry) => Array.from({ length: 32 }, (_, i) => [x + rx * Math.cos((i * Math.PI) / 16), y + ry * Math.sin((i * Math.PI) / 16)]);
  if (name === 'circle') return round(a('cx'), a('cy'), a('r'), a('r'));
  if (name === 'ellipse') return round(a('cx'), a('cy'), a('rx'), a('ry'));
  if (name === 'rect') return [[a('x'), a('y')], [a('x') + a('width'), a('y')], [a('x'), a('y') + a('height')], [a('x') + a('width'), a('y') + a('height')]];
  if (name === 'line') return [[a('x1'), a('y1')], [a('x2'), a('y2')]];
  if (name === 'polygon') return attrs.points.trim().split(/\s+/).map(p => p.split(',').map(Number));
  const out = [];
  let [x, y] = [0, 0];
  for (const { c, n } of commands(attrs.d ?? '')) {
    for (let i = 0; i < n.length; i += TAKES[c]) {
      const p = [[x, y]];
      if (c === 'H') p.push([n[i], y]);
      else if (c === 'V') p.push([x, n[i]]);
      else for (let k = i; k < i + TAKES[c]; k += 2) p.push([n[k], n[k + 1]]);
      // de Casteljau's way along a line or a curve, whichever it is
      for (let s = c === 'M' ? 8 : 0; s <= 8; s++) {
        let q = p;
        while (q.length > 1) q = q.slice(1).map((b, k) => [q[k][0] + ((b[0] - q[k][0]) * s) / 8, q[k][1] + ((b[1] - q[k][1]) * s) / 8]);
        out.push(q[0]);
      }
      [x, y] = p[p.length - 1];
    }
  }
  return out;
}

/** Where a point lands after a transform. */
function moved([x, y], transform = '') {
  const steps = [...transform.matchAll(/([a-z]+)\(([^)]*)\)/g)].map(([, kind, v]) => ({ kind, v: v.trim().split(/[\s,]+/).map(Number) }));
  for (const { kind, v } of steps.reverse()) {
    if (kind === 'translate') [x, y] = [x + v[0], y + (v[1] ?? 0)];
    else if (kind === 'scale') [x, y] = [x * v[0], y * (v[1] ?? v[0])];
    else if (kind === 'rotate') {
      const [t, cx = 0, cy = 0] = [(v[0] * Math.PI) / 180, v[1], v[2]];
      [x, y] = [cx + (x - cx) * Math.cos(t) - (y - cy) * Math.sin(t), cy + (x - cx) * Math.sin(t) + (y - cy) * Math.cos(t)];
    } else assert.fail(`transform ${kind}`);
  }
  return [x, y];
}

/** The box a whole picture fills, its strokes included. */
function box(markup) {
  const all = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (const e of read(markup)) {
    if (e.name === 'g') continue;
    const own = k => e.attrs[k] ?? [...e.groups].reverse().find(g => g.attrs[k])?.attrs[k];
    const edge = own('stroke') && own('stroke') !== 'none' ? Number(own('stroke-width') ?? 1) / 2 : 0;
    for (const point of outline(e)) {
      const [x, y] = [e, ...[...e.groups].reverse()].reduce((p, el) => moved(p, el.attrs.transform), point);
      all.left = Math.min(all.left, x - edge);
      all.right = Math.max(all.right, x + edge);
      all.top = Math.min(all.top, y - edge);
      all.bottom = Math.max(all.bottom, y + edge);
    }
  }
  return all;
}

test('every game has a picture of its own, and there is none for a game that is not there', () => {
  assert.deepEqual(Object.keys(ART).sort(), GAMES.map(g => g.id).sort());
  assert.equal(new Set(Object.values(ART)).size, GAMES.length, 'two games have the same picture');
});

for (const [id, markup] of pictures) {
  test(`${id}: reads as XML, with only the shapes and the paint that are drawn alike everywhere`, () => {
    const shapes = read(markup);
    assert.ok(shapes.filter(s => s.name !== 'g').length >= 3, 'there is hardly anything in it');
    for (const { name, attrs } of shapes) {
      assert.ok(name in SHAPES, `<${name}> is not one of the shapes`);
      for (const [key, value] of Object.entries(attrs)) {
        assert.ok(SHAPES[name].includes(key) || PAINT.includes(key), `<${name}> may not have ${key}`);
        if (key === 'fill' || key === 'stroke') assert.match(value, /^(none|#[0-9A-F]{6})$/, `${key} is ${value}`);
        else if (key === 'stroke-linecap' || key === 'stroke-linejoin') assert.equal(value, 'round', `corners and ends are soft: ${key} is ${value}`);
        else if (key === 'transform') assert.match(value, /^((rotate|translate|scale)\(-?[\d.]+( -?[\d.]+){0,2}\) ?)+$/, `transform is ${value}`);
        else if (key === 'points') assert.match(value, /^-?[\d.]+,-?[\d.]+( -?[\d.]+,-?[\d.]+){2,}$/, `points are ${value}`);
        else if (key !== 'd') assert.match(value, NUMBER, `<${name}> ${key} is ${value}`);
        if (/^(r|rx|ry|width|height|stroke-width)$/.test(key)) assert.ok(Number(value) > 0, `<${name}> ${key} is ${value}`);
        if (key === 'opacity') assert.ok(Number(value) > 0 && Number(value) <= 1, `opacity is ${value}`);
      }
      // everything a shape needs is there (a corner, rx on a rect, is the one thing that can be left out)
      for (const key of SHAPES[name]) if (!(name === 'rect' && key === 'rx')) assert.ok(key in attrs, `<${name}> has no ${key}`);
      if (name === 'path') {
        const steps = commands(attrs.d);
        assert.equal(steps[0]?.c, 'M', `a path starts with ${steps[0]?.c}`);
        for (const { c, n } of steps) {
          assert.ok(c in TAKES, `path command ${c}`);
          assert.ok(n.every(Number.isFinite), `path ${c} has something that is not a number: ${attrs.d}`);
          assert.ok(TAKES[c] ? n.length > 0 && n.length % TAKES[c] === 0 : n.length === 0, `path ${c} has ${n.length} numbers`);
        }
      }
    }
  });

  test(`${id}: is small, and in plain letters on one line`, () => {
    assert.match(markup, /^[\x20-\x7e]+$/);
    assert.ok(markup.length <= MOST, `${markup.length} bytes, more than ${MOST}`);
  });

  test(`${id}: stays on its board, in the middle of it, and stands on the ground`, () => {
    const b = box(markup);
    assert.ok(b.left >= 0 && b.top >= 0 && b.right <= BOARD && b.bottom <= BOARD, `it runs off the board: ${JSON.stringify(b)}`);
    assert.ok(Math.abs((b.left + b.right) / 2 - BOARD / 2) <= 1, `its middle is at ${((b.left + b.right) / 2).toFixed(1)}`);
    // the Games page sets every picture down on a shelf by this line
    assert.ok(Math.abs(b.bottom - GROUND * BOARD) <= 1, `its feet are at ${b.bottom.toFixed(1)}, and the ground is at ${GROUND * BOARD}`);
    assert.ok(b.bottom - b.top >= BOARD * 0.8, `it is only ${(b.bottom - b.top).toFixed(1)} tall, so it would look small beside the others`);
  });
}
