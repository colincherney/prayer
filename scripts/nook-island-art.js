// Draws the Prayer Nook's decorations as still SVG pictures, so the story game's island can show the very same
// pieces (scripts/build-long-way-home.js puts them in the game page). Nothing is copied by hand: the nook's own
// drawing code (src/components/pets) is run here, with the phone's drawing and animation libraries swapped for
// stand-ins that write plain SVG. A piece that loops in the nook is drawn in its resting pose, the same pose the nook
// itself shows when motion is switched off.
//
//   const { nookPieces } = require('./nook-island-art');
//   nookPieces() -> [{ id, name, slot, locked, rug, box: { x, y, w, h }, all, solid, svg | file }]
//
// `svg` is the piece at its usual spot in the nook's own 342x440 space. `box` is the room it can be seen to take up
// there, `all` the same with the parts that are invisible until they move (measured the way a browser's getBBox
// does, so the two can be compared), and `solid` the thing itself without its glow or its shadow on the floor.
// A piece the nook shows as a picture has `file` (a PNG, and `thumb`, the same picture small) instead of `svg`.

/* global __dirname */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const SRC = path.join(root, 'src');
const PETS = path.join(SRC, 'components', 'pets');

// ---------------------------------------------------------------- SVG out of the drawing code
/**
 * Markup that is already SVG (anything else that turns up as a child is text), with the room it takes up:
 * `box` is everything it draws, `seen` leaves out what is invisible in the resting pose (a spark that hasn't risen
 * yet), and `solid` also leaves out what is only light or shade (a glow, a shadow on the floor), so it is the thing
 * itself. Each is [left, top, right, bottom], or null for nothing.
 */
class Markup {
  constructor(html, box, seen, solid) {
    this.html = html;
    this.box = box || null;
    this.seen = seen || null;
    this.solid = solid || null;
  }
}
const escText = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => escText(s).replace(/"/g, '&quot;');
const union = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);

/** Children as one piece of markup. */
function gather(children) {
  if (children === null || children === undefined || children === false || children === true) return new Markup('');
  if (children instanceof Markup) return children;
  if (Array.isArray(children)) {
    let html = '', box = null, seen = null, solid = null;
    for (const child of children) {
      const m = gather(child);
      html += m.html;
      box = union(box, m.box);
      seen = union(seen, m.seen);
      solid = union(solid, m.solid);
    }
    return new Markup(html, box, seen, solid);
  }
  return new Markup(escText(children));
}

const Fragment = Symbol('Fragment');
/** SVG attributes that react-native-svg spells in camelCase. */
const DASHED = {
  strokeWidth: 'stroke-width', strokeLinecap: 'stroke-linecap', strokeLinejoin: 'stroke-linejoin',
  strokeDasharray: 'stroke-dasharray', strokeDashoffset: 'stroke-dashoffset', strokeOpacity: 'stroke-opacity',
  strokeMiterlimit: 'stroke-miterlimit', fillOpacity: 'fill-opacity', fillRule: 'fill-rule', clipRule: 'clip-rule',
  clipPath: 'clip-path', stopColor: 'stop-color', stopOpacity: 'stop-opacity', textAnchor: 'text-anchor',
  fontSize: 'font-size', fontFamily: 'font-family', fontStyle: 'font-style', fontWeight: 'font-weight',
  letterSpacing: 'letter-spacing',
};
/** Props that are spent on the transform, or mean nothing in a still picture. */
const SPENT = new Set([
  'children', 'key', 'ref', 'animatedProps', 'pointerEvents', 'style', 'transform',
  'translateX', 'translateY', 'rotation', 'scale', 'scaleX', 'scaleY', 'originX', 'originY',
]);
const num = n => +(+n).toFixed(3);

/**
 * react-native-svg lets a shape be moved with loose props (the animations use them). In SVG they are one transform:
 * the piece's own transform first, then move, turn and scale about the pivot (originX, originY).
 */
function transformOf(p) {
  const parts = [];
  if (typeof p.transform === 'string' && p.transform.trim()) parts.push(p.transform.trim());
  else if (p.transform !== undefined && p.transform !== null) throw new Error('nook-island-art: a transform that is not a string');
  const ox = +p.originX || 0, oy = +p.originY || 0;
  const tx = +p.translateX || 0, ty = +p.translateY || 0;
  const rot = +p.rotation || 0;
  const sx = p.scaleX !== undefined ? +p.scaleX : p.scale !== undefined ? +p.scale : 1;
  const sy = p.scaleY !== undefined ? +p.scaleY : p.scale !== undefined ? +p.scale : 1;
  const turned = rot !== 0 || sx !== 1 || sy !== 1;
  if (tx + (turned ? ox : 0) !== 0 || ty + (turned ? oy : 0) !== 0) parts.push(`translate(${num(tx + (turned ? ox : 0))} ${num(ty + (turned ? oy : 0))})`);
  if (rot !== 0) parts.push(`rotate(${num(rot)})`);
  if (sx !== 1 || sy !== 1) parts.push(`scale(${num(sx)} ${num(sy)})`);
  if (turned && (ox !== 0 || oy !== 0)) parts.push(`translate(${num(-ox)} ${num(-oy)})`);
  return parts.join(' ');
}

// ---- how much room a shape takes (the same sums a browser does for getBBox, checked against one)
const IDENTITY = [1, 0, 0, 1, 0, 0];
/** a then b: the matrix that does b first, as in an SVG transform list read left to right. */
const times = (a, b) => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];
function matrixOf(transform) {
  let m = IDENTITY;
  const each = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  let found;
  while ((found = each.exec(transform))) {
    const v = found[2].trim().split(/[\s,]+/).map(Number);
    if (v.some(Number.isNaN)) throw new Error(`nook-island-art: can't read the transform "${transform}"`);
    let next;
    if (found[1] === 'translate') next = [1, 0, 0, 1, v[0], v[1] || 0];
    else if (found[1] === 'scale') next = [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0];
    else if (found[1] === 'rotate') {
      const r = (v[0] * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
      next = [c, sn, -sn, c, 0, 0];
      if (v.length > 2) next = times(times([1, 0, 0, 1, v[1], v[2]], next), [1, 0, 0, 1, -v[1], -v[2]]);
    } else if (found[1] === 'matrix') next = v;
    else throw new Error(`nook-island-art: a ${found[1]}() transform, which this script can't measure`);
    m = times(m, next);
  }
  return m;
}
function moved(box, m) {
  if (!box || m === IDENTITY) return box;
  const xs = [], ys = [];
  for (const [x, y] of [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]]) {
    xs.push(m[0] * x + m[2] * y + m[4]);
    ys.push(m[1] * x + m[3] * y + m[5]);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** The room a path takes: its curves are walked in small steps. */
function pathBox(d) {
  const tokens = String(d).match(/[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
  let i = 0, x = 0, y = 0, startX = 0, startY = 0, lastC = null, lastQ = null, cmd = '';
  let box = null;
  const see = (px, py) => {
    box = union(box, [px, py, px, py]);
  };
  const next = () => {
    if (i >= tokens.length || /[a-zA-Z]/.test(tokens[i])) throw new Error(`nook-island-art: can't read the path "${String(d).slice(0, 60)}"`);
    return +tokens[i++];
  };
  const STEPS = 48;
  const curve = (at) => {
    for (let k = 1; k <= STEPS; k++) {
      const [px, py] = at(k / STEPS);
      see(px, py);
    }
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    else if (cmd === 'M') cmd = 'L';
    else if (cmd === 'm') cmd = 'l';
    else if (!cmd || cmd === 'Z' || cmd === 'z') throw new Error(`nook-island-art: can't read the path "${String(d).slice(0, 60)}"`);
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const bx = rel ? x : 0, by = rel ? y : 0;
    let keepC = null, keepQ = null;
    if (C === 'Z') {
      x = startX;
      y = startY;
    } else if (C === 'M') {
      x = bx + next();
      y = by + next();
      startX = x;
      startY = y;
      see(x, y);
    } else if (C === 'L') {
      x = bx + next();
      y = by + next();
      see(x, y);
    } else if (C === 'H') {
      x = bx + next();
      see(x, y);
    } else if (C === 'V') {
      y = by + next();
      see(x, y);
    } else if (C === 'C' || C === 'S') {
      let x1, y1;
      if (C === 'C') {
        x1 = bx + next();
        y1 = by + next();
      } else {
        x1 = lastC ? 2 * x - lastC[0] : x;
        y1 = lastC ? 2 * y - lastC[1] : y;
      }
      const x2 = bx + next(), y2 = by + next(), x3 = bx + next(), y3 = by + next();
      const x0 = x, y0 = y;
      curve(t => {
        const u = 1 - t;
        return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3];
      });
      x = x3;
      y = y3;
      keepC = [x2, y2];
    } else if (C === 'Q' || C === 'T') {
      let x1, y1;
      if (C === 'Q') {
        x1 = bx + next();
        y1 = by + next();
      } else {
        x1 = lastQ ? 2 * x - lastQ[0] : x;
        y1 = lastQ ? 2 * y - lastQ[1] : y;
      }
      const x2 = bx + next(), y2 = by + next();
      const x0 = x, y0 = y;
      curve(t => {
        const u = 1 - t;
        return [u * u * x0 + 2 * u * t * x1 + t * t * x2, u * u * y0 + 2 * u * t * y1 + t * t * y2];
      });
      x = x2;
      y = y2;
      keepQ = [x1, y1];
    } else if (C === 'A') {
      let rx = Math.abs(next()), ry = Math.abs(next());
      const phi = (next() * Math.PI) / 180, large = next() !== 0, sweep = next() !== 0;
      const x2 = bx + next(), y2 = by + next();
      const x0 = x, y0 = y;
      if (rx === 0 || ry === 0 || (x0 === x2 && y0 === y2)) see(x2, y2);
      else {
        // from the two ends to the centre of the ellipse (SVG implementation notes, F.6.5)
        const cosP = Math.cos(phi), sinP = Math.sin(phi);
        const dx = (x0 - x2) / 2, dy = (y0 - y2) / 2;
        const xp = cosP * dx + sinP * dy, yp = -sinP * dx + cosP * dy;
        const grow = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
        if (grow > 1) {
          rx *= Math.sqrt(grow);
          ry *= Math.sqrt(grow);
        }
        const top = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
        const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, top) / (rx * rx * yp * yp + ry * ry * xp * xp));
        const cxp = (k * rx * yp) / ry, cyp = (-k * ry * xp) / rx;
        const cx = cosP * cxp - sinP * cyp + (x0 + x2) / 2, cy = sinP * cxp + cosP * cyp + (y0 + y2) / 2;
        const angle = (ux, uy, vx, vy) => {
          const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
          return a;
        };
        const a1 = angle(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
        let da = angle((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
        if (!sweep && da > 0) da -= 2 * Math.PI;
        else if (sweep && da < 0) da += 2 * Math.PI;
        curve(t => {
          const a = a1 + da * t;
          const ex = rx * Math.cos(a), ey = ry * Math.sin(a);
          return [cosP * ex - sinP * ey + cx, sinP * ex + cosP * ey + cy];
        });
      }
      x = x2;
      y = y2;
    } else throw new Error(`nook-island-art: a path command "${cmd}" this script can't measure`);
    lastC = keepC;
    lastQ = keepQ;
  }
  return box;
}

/** Tags that only describe something (a gradient, a clipping shape) and draw nothing where they stand. */
const UNDRAWN = new Set(['defs', 'clipPath', 'linearGradient', 'radialGradient', 'stop', 'mask', 'pattern', 'symbol']);

function shapeBox(tag, p) {
  const n = k => +p[k] || 0;
  if (tag === 'rect' || tag === 'image') return [n('x'), n('y'), n('x') + n('width'), n('y') + n('height')];
  if (tag === 'circle') return [n('cx') - n('r'), n('cy') - n('r'), n('cx') + n('r'), n('cy') + n('r')];
  if (tag === 'ellipse') return [n('cx') - n('rx'), n('cy') - n('ry'), n('cx') + n('rx'), n('cy') + n('ry')];
  if (tag === 'line') return [Math.min(n('x1'), n('x2')), Math.min(n('y1'), n('y2')), Math.max(n('x1'), n('x2')), Math.max(n('y1'), n('y2'))];
  if (tag === 'path') return pathBox(p.d);
  if (tag === 'polygon' || tag === 'polyline') {
    const v = String(Array.isArray(p.points) ? p.points.join(' ') : p.points).trim().split(/[\s,]+/).map(Number);
    let box = null;
    for (let k = 0; k + 1 < v.length; k += 2) box = union(box, [v[k], v[k + 1], v[k], v[k + 1]]);
    return box;
  }
  if (tag === 'text') {
    // A letter or two of lettering: near enough without the font's own measurements.
    const size = +p.fontSize || 16, wide = String(inner(p.children)).length * size * 0.62;
    const left = p.textAnchor === 'middle' ? n('x') - wide / 2 : p.textAnchor === 'end' ? n('x') - wide : n('x');
    return [left, n('y') - size * 0.8, left + wide, n('y') + size * 0.22];
  }
  if (tag === 'g' || tag === 'svg') return null;
  throw new Error(`nook-island-art: a <${tag}>, which this script can't measure`);
}

function element(tag, rawProps, children) {
  const p = { ...rawProps, ...(rawProps.animatedProps || {}) };
  let attrs = '';
  for (const [k, v] of Object.entries(p)) {
    if (SPENT.has(k) || v === undefined || v === null || v === false) continue;
    if (typeof v === 'function' || (typeof v === 'object' && !Array.isArray(v))) throw new Error(`nook-island-art: <${tag}> has a ${k} that can't be written as SVG`);
    const value = Array.isArray(v) ? v.join(' ') : typeof v === 'number' ? num(v) : v;
    attrs += ` ${DASHED[k] || k}="${escAttr(value)}"`;
  }
  const t = transformOf(p);
  if (t) attrs += ` transform="${escAttr(t)}"`;
  const kids = gather(children);
  const body = kids.html;
  // a group that neither moves nor fades is only a wrapper
  if (tag === 'g' && !attrs) return kids;
  const html = body ? `<${tag}${attrs}>${body}</${tag}>` : `<${tag}${attrs}/>`;
  if (UNDRAWN.has(tag)) return new Markup(html);
  const m = t ? matrixOf(t) : IDENTITY;
  const shape = shapeBox(tag, p);
  const opacity = p.opacity === undefined || p.opacity === null || p.opacity === '' ? 1 : +p.opacity;
  const painted = shape && !((p.fill === 'none' || +p.fillOpacity === 0) && !p.stroke);
  // light and shade: anything mostly see-through, or filled with a fading gradient
  const faint = opacity < 0.6 || /^url\(/.test(String(p.fill || ''));
  return new Markup(
    html,
    moved(union(shape, kids.box), m),
    opacity === 0 ? null : moved(union(painted ? shape : null, kids.seen), m),
    faint ? null : moved(union(painted ? shape : null, kids.solid), m),
  );
}

const inner = children => gather(children).html;

function createElement(type, props, ...kids) {
  const p = props || {};
  const children = kids.length ? kids : p.children;
  if (type === Fragment) return gather(children);
  if (typeof type === 'string') return element(type, p, children);
  if (type && type.isProvider) return gather(children);
  if (typeof type === 'function') return gather(type({ ...p, children: kids.length > 1 ? kids : kids.length === 1 ? kids[0] : p.children }));
  throw new Error('nook-island-art: the drawing code used something this script cannot draw');
}

// ---------------------------------------------------------------- stand-ins for the phone's libraries
const identity = v => v;
const still = v => ({ value: v, get: () => v, set() {} });
const react = {
  __esModule: true,
  createElement,
  Fragment,
  memo: identity,
  forwardRef: identity,
  createContext: value => ({ value, Provider: { isProvider: true } }),
  useContext: context => context.value,
  useEffect() {},
  useLayoutEffect() {},
  useMemo: make => make(),
  useCallback: identity,
  useRef: current => ({ current }),
  useState: first => [typeof first === 'function' ? first() : first, () => {}],
  useId: () => 'nk',
  useSyncExternalStore: (_subscribe, get) => get(),
};
react.default = react;

const svgTags = new Proxy({ __esModule: true, default: 'svg' }, {
  get: (known, name) => (name in known ? known[name] : typeof name === 'string' ? name[0].toLowerCase() + name.slice(1) : undefined),
});

/** Motion is off: every loop rests, exactly as the nook draws itself for someone who has turned motion off. */
const reanimated = new Proxy({
  __esModule: true,
  default: { createAnimatedComponent: identity, View: 'g' },
  useReducedMotion: () => true,
  useSharedValue: still,
  // the shared clock the loops read (src/components/pets/anim.ts): it never ticks here
  makeMutable: still,
  useFrameCallback: () => ({ setActive() {} }),
  useDerivedValue: make => still(make()),
  useAnimatedProps: make => make(),
  useAnimatedStyle: make => make(),
  cancelAnimation() {},
  withTiming: identity,
  withDelay: (_ms, v) => v,
  withRepeat: identity,
  withSequence: identity,
  Easing: new Proxy({}, { get: () => () => identity }),
}, {
  get: (known, name) => {
    if (name in known) return known[name];
    throw new Error(`nook-island-art: the drawing code now uses ${String(name)} from react-native-reanimated; add a stand-in for it`);
  },
});

const STAND_INS = {
  react,
  'react-native-svg': svgTags,
  'react-native-reanimated': reanimated,
  'react-native-worklets': { __esModule: true, scheduleOnUI() {} },
  'expo-router': { __esModule: true, useIsFocused: () => false },
};

// ---------------------------------------------------------------- running the app's own files
const loaded = new Map();
function resolve(from, request) {
  const base = request.startsWith('@/') ? path.join(SRC, request.slice(2)) : path.resolve(path.dirname(from), request);
  for (const ext of ['.ts', '.tsx', path.sep + 'index.ts', path.sep + 'index.tsx']) {
    if (fs.existsSync(base + ext)) return base + ext;
  }
  throw new Error(`nook-island-art: ${path.relative(root, from)} imports "${request}", which this script has no stand-in for`);
}
function load(file) {
  if (loaded.has(file)) return loaded.get(file).exports;
  const mod = { exports: {} };
  loaded.set(file, mod);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.React, esModuleInterop: true },
  }).outputText;
  const need = request => {
    if (STAND_INS[request]) return STAND_INS[request];
    if (request.startsWith('.') || request.startsWith('@/')) return load(resolve(file, request));
    throw new Error(`nook-island-art: ${path.relative(root, file)} imports "${request}", which this script has no stand-in for`);
  };
  new Function('require', 'module', 'exports', js)(need, mod, mod.exports);
  return mod.exports;
}

// ---------------------------------------------------------------- the pieces
/** The four pieces the nook shows as pictures rather than drawings (see NookImages.tsx), by their file. */
function pictureFiles() {
  const text = fs.readFileSync(path.join(PETS, 'NookImages.tsx'), 'utf8');
  const out = {};
  const each = /(\w+): \{\s*source: require\('@\/(assets\/[^']+)'\),\s*thumbnail: require\('@\/(assets\/[^']+)'\)/g;
  let m;
  while ((m = each.exec(text))) out[m[1]] = { file: path.join(root, m[2]), thumb: path.join(root, m[3]) };
  if (!Object.keys(out).length) throw new Error('nook-island-art: no picture pieces found in NookImages.tsx');
  return out;
}

/**
 * Every decoration the nook offers, in the nook's own order.
 * A picture piece has `file` (a PNG, and `thumb`, the same picture small) instead of `svg`.
 */
function nookPieces() {
  const data = load(path.join(PETS, 'nookData.ts'));
  const { ItemArt } = load(path.join(PETS, 'NookScene.tsx'));
  const pictures = pictureFiles();
  // The great web and the prayer lights aren't objects: they are drawn across the whole nook, around the companion.
  const wholeNook = new Set([data.GREAT_WEB, data.PRAYER_LIGHTS]);
  const pieces = [];
  for (const row of data.ROWS) {
    for (const item of row.items) {
      if (wholeNook.has(item.id)) continue;
      const meta = data.ITEM_META[item.id];
      if (!meta) throw new Error(`nook-island-art: ${item.id} has no place in ITEM_META`);
      const piece = { id: item.id, name: item.name, slot: row.slot, locked: !!item.locked, rug: data.isRug(item.id) };
      const asBox = b => ({ x: num(b[0]), y: num(b[1]), w: num(b[2] - b[0]), h: num(b[3] - b[1]) });
      if (pictures[item.id]) {
        // a picture fills the place the nook gives it
        piece.file = pictures[item.id].file;
        piece.thumb = pictures[item.id].thumb;
        piece.box = { x: meta.hit.x - meta.base.x, y: meta.hit.y - meta.base.y, w: meta.hit.w, h: meta.hit.h };
        piece.all = piece.box;
        piece.solid = piece.box;
      } else {
        const drawn = createElement(ItemArt, { id: item.id, lanternBright: false, leafOn: false, hangFast: false });
        if (!drawn.html || !drawn.seen) throw new Error(`nook-island-art: ${item.id} drew nothing`);
        piece.svg = drawn.html;
        piece.box = asBox(drawn.seen);
        piece.all = asBox(drawn.box);
        piece.solid = asBox(drawn.solid || drawn.seen);
      }
      pieces.push(piece);
    }
  }
  return pieces;
}

module.exports = { nookPieces };

if (require.main === module) {
  const pieces = nookPieces();
  for (const p of pieces) console.log(`${p.slot.padEnd(8)} ${p.id.padEnd(15)} ${p.locked ? 'locked' : 'free  '} ${p.file ? 'picture' : String(p.svg.length).padStart(6) + ' chars'}  ${p.name}`);
  console.log(`${pieces.length} pieces`);
}
