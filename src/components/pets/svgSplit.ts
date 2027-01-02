import React from 'react';

// Cuts one illustration into a few still drawings and the pieces that move, for LayeredSvg.
//
// Why: a phone draws an <Svg> as one picture. If anything inside it moves, the whole picture is drawn again, by the
// processor, on every tick: a wallpaper with one falling leaf repaints 30 times a second. Cut up, each still part is
// painted once and each moving part is painted once too, and from then on the graphics chip only slides, turns and
// fades finished pictures.
//
// This file is only the cutting: plain functions, no drawing and no hooks. It never guesses. Anything it can't be sure
// looks the same when cut (a mask over moving parts, a component it doesn't know) is left whole and animates inside
// its own Svg, exactly as before.

/** Column-major 2D matrix: x' = a*x + c*y + e, y' = b*x + d*y + f. */
export type Matrix = [a: number, b: number, c: number, d: number, e: number, f: number];
export type Box = { x: number; y: number; w: number; h: number };

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

export function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}
export const point = (m: Matrix, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/* ------------------------------ which components are what ------------------------------ */

type Props = Record<string, any>;
type AnyComponent = React.ComponentType<any>;

const drawn = new WeakSet<object>();
/**
 * Marks components that only return drawing (no hooks at all), so the splitter can look inside them by calling them.
 * Their file, or each of them, must say 'use no memo': the React Compiler adds a hook to every component otherwise.
 */
export function markArt(...components: unknown[]) {
  for (const c of components) if (typeof c === 'function') drawn.add(c);
}

type LiveBounds = (props: Props) => React.ReactNode;
const live = new WeakMap<object, LiveBounds>();
/** A component that moves in a way a view can't (marching dashes). `like` returns still shapes covering all it draws. */
export function markLive(component: unknown, like: LiveBounds) {
  live.set(component as object, like);
}

export type Mover = { preset: { dur: number; stops: number[]; poses: Record<string, number | undefined>[]; rest: number; linear?: boolean }; delay: number; dur?: number; ox: number; oy: number };
const movers = new WeakMap<object, (props: Props) => Mover | 'still'>();
/** A looping group (Fx): what it plays, or 'still' if that loop is switched off. */
export function markMover(component: unknown, read: (props: Props) => Mover | 'still') {
  movers.set(component as object, read);
}

const shapes = new Map<unknown, string>();
export function markShapes(record: Record<string, unknown>) {
  for (const [name, c] of Object.entries(record)) shapes.set(c, name);
}

/* ------------------------------ how much room a drawing takes ------------------------------ */

const num = (v: unknown, fallback = 0) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
};

const NUMBERS = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;
type Edges = [x0: number, y0: number, x1: number, y1: number];
const grow = (e: Edges, x: number, y: number) => {
  if (x < e[0]) e[0] = x;
  if (y < e[1]) e[1] = y;
  if (x > e[2]) e[2] = x;
  if (y > e[3]) e[3] = y;
};
const nothing = (): Edges => [Infinity, Infinity, -Infinity, -Infinity];

/** An arc, followed along in small steps (the SVG specification's own way of finding its centre). */
function arcEdges(out: Edges, x1: number, y1: number, rx: number, ry: number, turn: number, large: boolean, sweep: boolean, x2: number, y2: number) {
  rx = Math.abs(rx);
  ry = Math.abs(ry);
  if (!rx || !ry || (x1 === x2 && y1 === y2)) return;
  const phi = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const px = (cos * (x1 - x2) + sin * (y1 - y2)) / 2;
  const py = (-sin * (x1 - x2) + cos * (y1 - y2)) / 2;
  const tooSmall = Math.sqrt((px * px) / (rx * rx) + (py * py) / (ry * ry));
  if (tooSmall > 1) {
    rx *= tooSmall;
    ry *= tooSmall;
  }
  const over = rx * rx * py * py + ry * ry * px * px;
  const f = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - over) / over));
  const qx = (f * rx * py) / ry;
  const qy = (-f * ry * px) / rx;
  const from = Math.atan2((py - qy) / ry, (px - qx) / rx);
  let along = Math.atan2((-py - qy) / ry, (-px - qx) / rx) - from;
  if (sweep && along < 0) along += 2 * Math.PI;
  if (!sweep && along > 0) along -= 2 * Math.PI;
  const steps = 24;
  // what a step can cut off the curve
  const pad = Math.max(rx, ry) * (1 - Math.cos(along / steps / 2));
  for (let i = 0; i <= steps; i++) {
    const t = from + (along * i) / steps;
    const ax = rx * Math.cos(t) + qx;
    const ay = ry * Math.sin(t) + qy;
    const cx = cos * ax - sin * ay + (x1 + x2) / 2;
    const cy = sin * ax + cos * ay + (y1 + y2) / 2;
    grow(out, cx - pad, cy - pad);
    grow(out, cx + pad, cy + pad);
  }
}

/** A box the path is certain to fit in: curves stay inside their control points. Null if it can't be read. */
export function pathEdges(d: string): Edges | null {
  const out = nothing();
  let x = 0, y = 0, startX = 0, startY = 0;
  /** The last control point, for the smooth curves that mirror it. */
  let cx = 0, cy = 0, last = '';
  const commands = d.match(/[a-z][^a-z]*/gi);
  if (!commands) return null;
  // (numbers like 1e5 don't occur in this art; a letter e would be read as an unknown command and give null)
  for (const command of commands) {
    const letter = command[0];
    const upper = letter.toUpperCase();
    const rel = letter !== upper;
    let v: number[];
    if (upper === 'A') {
      // flags may be written without spaces: "a4 4 0 0110 0"
      v = [];
      const body = command.slice(1);
      const arc = /\s*,?\s*([-+]?[\d.]+)[\s,]*([-+]?[\d.]+)[\s,]*([-+]?[\d.]+)[\s,]*([01])[\s,]*([01])[\s,]*([-+]?(?:\d+\.?\d*|\.\d+))[\s,]*([-+]?(?:\d+\.?\d*|\.\d+))/y;
      let m: RegExpExecArray | null;
      while ((m = arc.exec(body))) for (let i = 1; i <= 7; i++) v.push(Number(m[i]));
      if (!v.length) return null;
    } else v = (command.slice(1).match(NUMBERS) ?? []).map(Number);
    const size = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }[upper];
    if (size === undefined || (size > 0 && (v.length === 0 || v.length % size))) return null;
    if (upper === 'Z') {
      x = startX;
      y = startY;
      last = 'Z';
      continue;
    }
    for (let i = 0; i < v.length; i += size) {
      const bx = rel ? x : 0;
      const by = rel ? y : 0;
      if (upper === 'H') x = bx + v[i];
      else if (upper === 'V') y = by + v[i];
      else if (upper === 'A') {
        const nx = bx + v[i + 5];
        const ny = by + v[i + 6];
        arcEdges(out, x, y, v[i], v[i + 1], v[i + 2], v[i + 3] === 1, v[i + 4] === 1, nx, ny);
        x = nx;
        y = ny;
      } else {
        if (upper === 'S' || upper === 'T') {
          const smooth = upper === 'S' ? last === 'C' || last === 'S' : last === 'Q' || last === 'T';
          cx = smooth ? 2 * x - cx : x;
          cy = smooth ? 2 * y - cy : y;
          grow(out, cx, cy);
        }
        for (let j = 0; j < size - 2; j += 2) {
          cx = bx + v[i + j];
          cy = by + v[i + j + 1];
          grow(out, cx, cy);
        }
        x = bx + v[i + size - 2];
        y = by + v[i + size - 1];
        if (upper === 'M' && i === 0) {
          startX = x;
          startY = y;
        }
      }
      grow(out, x, y);
      last = upper;
    }
  }
  return out;
}

type Paint = { stroked: boolean; width: number };

function shapeEdges(name: string, p: Props): Edges | null {
  switch (name) {
    case 'Circle':
      return [num(p.cx) - num(p.r), num(p.cy) - num(p.r), num(p.cx) + num(p.r), num(p.cy) + num(p.r)];
    case 'Ellipse':
      return [num(p.cx) - num(p.rx), num(p.cy) - num(p.ry), num(p.cx) + num(p.rx), num(p.cy) + num(p.ry)];
    case 'Rect':
    case 'Image':
      if ([p.x, p.y, p.width, p.height].some(v => typeof v === 'string' && v.includes('%'))) return null;
      return [num(p.x), num(p.y), num(p.x) + num(p.width), num(p.y) + num(p.height)];
    case 'Line': {
      const e = nothing();
      grow(e, num(p.x1), num(p.y1));
      grow(e, num(p.x2), num(p.y2));
      return e;
    }
    case 'Path':
      return typeof p.d === 'string' ? pathEdges(p.d) : null;
    case 'Polygon':
    case 'Polyline': {
      const v = (String(p.points).match(NUMBERS) ?? []).map(Number);
      if (v.length < 2 || v.length % 2) return null;
      const e = nothing();
      for (let i = 0; i < v.length; i += 2) grow(e, v[i], v[i + 1]);
      return e;
    }
    default:
      return null;
  }
}

function paintOf(p: Props, around: Paint): Paint {
  return {
    stroked: p.stroke === undefined ? around.stroked : p.stroke !== 'none' && p.stroke !== 'transparent',
    width: p.strokeWidth === undefined ? around.width : num(p.strokeWidth, 1),
  };
}

/** Adds everything `node` draws to `out`, in the root's units. False if some of it can't be measured. */
function measure(node: React.ReactNode, m: Matrix, paint: Paint, out: Edges): boolean {
  if (Array.isArray(node)) return node.every(n => measure(n, m, paint, out));
  if (!React.isValidElement<Props>(node)) return node == null || typeof node === 'boolean';
  const p = node.props;
  if (node.type === React.Fragment) return measure(p.children, m, paint, out);
  const name = shapes.get(node.type);
  if (!name || name === 'Defs') return name === 'Defs';
  const at = multiply(m, matrixOf(p) ?? IDENTITY);
  const mine = paintOf(p, paint);
  if (name === 'G') return !!matrixOf(p) && measure(p.children, at, mine, out);
  const e = shapeEdges(name, p);
  if (!e || !matrixOf(p)) return false;
  // a mitred corner sticks out up to four half-widths
  const pad = mine.stroked ? mine.width * (name === 'Path' || name === 'Polygon' || name === 'Polyline' ? 2 : 0.75) : 0;
  for (const x of [e[0] - pad, e[2] + pad]) for (const y of [e[1] - pad, e[3] + pad]) grow(out, ...point(at, x, y));
  return true;
}

/* ------------------------------ transforms written on a group ------------------------------ */

/** The matrix a shape's own transform props come to, or null if they're written in a way this doesn't read. */
export function matrixOf(p: Props): Matrix | null {
  let m: Matrix = IDENTITY;
  if (p.origin !== undefined || p.translate !== undefined || p.skew !== undefined || p.skewX !== undefined || p.skewY !== undefined) return null;
  if (['translateX', 'translateY', 'rotation', 'scale', 'scaleX', 'scaleY', 'originX', 'originY'].some(k => p[k] !== undefined)) {
    if (p.scale !== undefined && typeof p.scale !== 'number') return null;
    const s = num(p.scale, 1);
    m = placed(num(p.translateX), num(p.translateY), num(p.rotation), num(p.scaleX, s), num(p.scaleY, s), num(p.originX), num(p.originY));
  }
  if (p.transform === undefined) return m;
  if (typeof p.transform !== 'string') return null;
  const rest = p.transform.replace(/([a-z]+)\s*\(([^)]*)\)/gi, (_all: string, fn: string, args: string) => {
    const v = (args.match(NUMBERS) ?? []).map(Number);
    if (fn === 'translate') m = multiply(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    else if (fn === 'scale') m = multiply(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else if (fn === 'rotate') m = multiply(m, placed(0, 0, v[0], 1, 1, v[1] ?? 0, v[2] ?? 0));
    else if (fn === 'matrix' && v.length === 6) m = multiply(m, v as Matrix);
    else return fn;
    return '';
  });
  return rest.trim() === '' || /^[\s,]*$/.test(rest) ? m : null;
}

function placed(tx: number, ty: number, deg: number, sx: number, sy: number, ox: number, oy: number): Matrix {
  const r = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(r), Math.sin(r)];
  return multiply([cos * sx, sin * sx, -sin * sy, cos * sy, tx + ox, ty + oy], [1, 0, 0, 1, -ox, -oy]);
}

/* ------------------------------ the cutting ------------------------------ */

export type Layer =
  /** Drawing that never changes. `box` is where it sits; null means anywhere in the frame. */
  | { kind: 'still'; key: string; nodes: React.ReactNode; box: Box | null; free: boolean }
  /** Drawing that has to animate inside its own Svg. */
  | { kind: 'live'; key: string; nodes: React.ReactNode; box: Box | null; free: boolean }
  /**
   * A looping group, moved as a view. `lin` turns its own units into the root's. `twins` are other groups that play the
   * same loop in step with it but turn about a point of their own: more views, but the sums are only done once. `hz` is
   * how many times a second it has to be moved for nobody to see it step (see pace).
   */
  | { kind: 'move'; key: string; mover: Mover; origin: [number, number]; lin: [number, number, number, number]; turn: 1 | -1; layers: Layer[]; twins?: Twin[]; hz?: number }
  /** Layers seen through a rectangular or round opening. */
  | { kind: 'window'; key: string; box: Box; radius: number; layers: Layer[] }
  /** Several layers faded together. */
  | { kind: 'fade'; key: string; opacity: number; layers: Layer[] };
export type Twin = { key: string; origin: [number, number]; layers: Layer[] };
type Move = Extract<Layer, { kind: 'move' }>;
type Still = Extract<Layer, { kind: 'still' }>;

type Around = {
  m: Matrix;
  paint: Paint;
  /** The groups around this drawing that set colours and widths, outermost first. */
  wraps: Props[];
  /** Inside something that moves, so it may start outside the frame and still come into view. */
  free: boolean;
  /** What the drawing's <Defs> hold, by id. */
  defs: Map<string, React.ReactElement<Props>>;
};

const TRANSFORM_PROPS = ['transform', 'translateX', 'translateY', 'rotation', 'scale', 'scaleX', 'scaleY', 'originX', 'originY', 'opacity', 'children'];

/** Whether anything in here moves (or might: an unknown component counts). */
function moves(node: React.ReactNode): boolean {
  if (Array.isArray(node)) return node.some(moves);
  if (!React.isValidElement<Props>(node)) return false;
  if (node.type === React.Fragment) return moves(node.props.children);
  const name = shapes.get(node.type);
  if (!name) return true;
  return name === 'G' ? moves(node.props.children) : false;
}

/** Children written one after another are handed over the same way, so React doesn't ask each of them for a key. */
const each = (kids: React.ReactNode): React.ReactNode[] => (Array.isArray(kids) ? kids : [kids]);

/**
 * Puts the art components' own drawing in their place, all the way down. `grounded`: for a page that paints the ground itself,
 * without the shadow under a pal's feet (the black oval: nothing else in a pal is plain black) and the bit of land it
 * brings along (`key="land"`: a field, a pond, a basket set down beside it, a shadow that is tinted).
 */
export function open(node: React.ReactNode, grounded = false): React.ReactNode {
  const go = (n: React.ReactNode) => open(n, grounded);
  if (Array.isArray(node)) return node.map(go);
  if (!React.isValidElement<Props>(node)) return node;
  const type = node.type as unknown;
  if (typeof type === 'function' && drawn.has(type)) {
    const inside = go((type as (p: Props) => React.ReactNode)(node.props));
    return React.createElement(React.Fragment, node.key == null ? null : { key: node.key }, ...each(inside));
  }
  if (grounded && (node.key === 'land' || (shapes.get(type) === 'Ellipse' && node.props.fill === '#000'))) return null;
  if (type === React.Fragment || shapes.get(type) === 'G' || movers.has(type as object)) {
    return React.cloneElement(node, undefined, ...each(go(node.props.children)));
  }
  return node;
}

function collectDefs(node: React.ReactNode, out: React.ReactElement[]): void {
  if (Array.isArray(node)) node.forEach(n => collectDefs(n, out));
  else if (React.isValidElement<Props>(node)) {
    if (shapes.get(node.type) === 'Defs') out.push(node);
    else if (node.type === React.Fragment || shapes.get(node.type) === 'G' || movers.has(node.type as object)) collectDefs(node.props.children, out);
  }
}

/** Whether a drawing uses something from <Defs>. */
export function usesDefs(node: React.ReactNode): boolean {
  if (Array.isArray(node)) return node.some(usesDefs);
  if (!React.isValidElement<Props>(node)) return false;
  return Object.entries(node.props).some(([k, v]) => (k === 'children' ? usesDefs(v) : typeof v === 'string' && v.includes('url(')));
}

/** Can a view do to its picture what this loop does inside the drawing, given how the drawing is turned and stretched? */
function viewCan(mover: Mover, [a, b, c, d]: Matrix): boolean {
  const square = Math.abs(a * c + b * d) < 1e-6 && Math.abs(Math.hypot(a, b) - Math.hypot(c, d)) < 1e-6;
  const upright = Math.abs(b) < 1e-6 && Math.abs(c) < 1e-6;
  if (does(mover, 'sx', 'sy') && !upright) return false;
  if (does(mover, 'rot') && !square) return false;
  return !(does(mover, 's') && !square && !upright);
}

/** Whether a loop uses any of these. */
const does = (mover: Mover, ...tracks: string[]) => mover.preset.poses.some(pose => tracks.some(k => pose[k] !== undefined));

function wrap(node: React.ReactNode, wraps: Props[], m: Matrix): React.ReactNode {
  const G = gType();
  let out = node;
  for (let i = wraps.length - 1; i >= 0; i--) out = React.createElement(G, wraps[i], out);
  return React.createElement(G, { transform: `matrix(${m.join(' ')})` }, out);
}
let gComponent: AnyComponent | null = null;
function gType(): AnyComponent {
  if (!gComponent) for (const [c, name] of shapes) if (name === 'G') gComponent = c as AnyComponent;
  return gComponent!;
}

const toBox = (e: Edges): Box => ({ x: e[0], y: e[1], w: e[2] - e[0], h: e[3] - e[1] });

function cut(node: React.ReactNode, around: Around, key: string, out: Layer[]) {
  type Run = { nodes: React.ReactElement[]; edges: Edges | null; each: Edges[]; first: string };
  let run = null as Run | null;
  const still = (nodes: React.ReactNode, edges: Edges | null, k: string): Still => ({ kind: 'still', key: `s${k}`, nodes: wrap(nodes, around.wraps, around.m), box: edges && toBox(edges), free: around.free });
  const flush = () => {
    if (run?.nodes.length && !(run.edges && run.edges[0] === Infinity)) {
      const whole = still(run.nodes, run.edges, run.first);
      const { nodes, each: boxes } = run;
      // Stars all over a sky: the gaps between them would take as much memory as paint does. (Not worth looking into if
      // one thing in it already takes most of the room.)
      const most = cost([whole]);
      const sparse = nodes.length > 1 && whole.box && most > 4 * SPARE && !boxes.some(e => e[0] !== Infinity && (e[2] - e[0]) * (e[3] - e[1]) > 0.7 * most);
      const apart = sparse ? nodes.flatMap((n, i) => (boxes[i][0] === Infinity ? [] : [still(n, boxes[i], String(n.key))])).reduce(put, [] as Layer[]) as Still[] : [];
      out.push(...(apart.length > 1 && cost(apart) < 0.75 * most ? apart : [whole]));
    }
    run = null;
  };
  const whole = (el: React.ReactElement<Props>, k: string) => {
    flush();
    // A drawing seen through a window is no bigger than the window.
    const clip = /^url\(#(.+)\)$/.exec(String(el.props.clipPath ?? ''))?.[1];
    const seen = shapes.get(el.type) === 'G' && clip ? around.defs.get(clip)?.props.children : live.get(el.type as object)?.(el.props);
    const e = nothing();
    const known = !!seen && !!matrixOf(el.props) && measure(seen, clip ? multiply(around.m, matrixOf(el.props)!) : around.m, around.paint, e);
    out.push({ kind: 'live', key: `l${k}`, nodes: wrap(el, around.wraps, around.m), box: known ? toBox(e) : null, free: around.free });
  };
  const visit = (n: React.ReactNode, k: string) => {
    if (Array.isArray(n)) {
      // by its own key if it has one, else by its place (marked apart, so key "1" and place 1 can't meet)
      n.forEach((c, i) => visit(c, React.isValidElement(c) && c.key != null ? `${k}.k${c.key}` : `${k}.${i}`));
      return;
    }
    if (!React.isValidElement<Props>(n)) return;
    const p = n.props;
    if (n.type === React.Fragment) {
      visit(p.children, k);
      return;
    }
    const name = shapes.get(n.type);
    if (name === 'Defs') return;
    if (name && !moves(n)) {
      run ??= { nodes: [], edges: nothing(), each: [], first: k };
      const mine = nothing();
      if (!measure(n, around.m, around.paint, mine)) run.edges = null;
      if (run.edges && mine[0] !== Infinity) {
        grow(run.edges, mine[0], mine[1]);
        grow(run.edges, mine[2], mine[3]);
      }
      run.nodes.push(React.cloneElement(n, { key: k }));
      run.each.push(mine);
      return;
    }
    if (name === 'G') {
      const m = matrixOf(p);
      const opening = m && opens(p, multiply(around.m, m), around.defs);
      if (!m || ['mask', opening ? '' : 'clipPath', 'filter', 'id', 'onPress', 'style'].some(prop => p[prop] !== undefined)) {
        whole(n, k);
        return;
      }
      flush();
      if (opening) {
        const layers: Layer[] = [];
        cut(React.cloneElement(n, { clipPath: undefined }), { ...around, free: true }, k, layers);
        out.push({ kind: 'window', key: `w${k}`, ...opening, layers });
        return;
      }
      const paint = Object.fromEntries(Object.entries(p).filter(([prop]) => !TRANSFORM_PROPS.includes(prop)));
      const inside: Around = {
        m: multiply(around.m, m),
        paint: paintOf(p, around.paint),
        wraps: Object.keys(paint).length ? [...around.wraps, paint] : around.wraps,
        free: around.free,
        defs: around.defs,
      };
      if (p.opacity === undefined || num(p.opacity, 1) === 1) cut(p.children, inside, k, out);
      else {
        const layers: Layer[] = [];
        cut(p.children, inside, k, layers);
        out.push({ kind: 'fade', key: `f${k}`, opacity: num(p.opacity, 1), layers });
      }
      return;
    }
    const mover = movers.get(n.type as object)?.(p);
    if (mover === 'still') {
      visit(p.children, k);
      return;
    }
    if (!mover || !viewCan(mover, around.m)) {
      whole(n, k);
      return;
    }
    flush();
    const layers: Layer[] = [];
    cut(p.children, { ...around, free: true }, k, layers);
    const [a, b, c, d] = around.m;
    out.push({ kind: 'move', key: `m${k}`, mover, origin: point(around.m, mover.ox, mover.oy), lin: [a, b, c, d], turn: a * d - b * c < 0 ? -1 : 1, layers });
  };
  visit(node, key);
  flush();
}

/** The opening a clipped group is seen through, if a view can have that shape: an upright rectangle or a circle. */
function opens(p: Props, m: Matrix, defs: Around['defs']): { box: Box; radius: number } | null {
  const id = /^url\(#(.+)\)$/.exec(String(p.clipPath ?? ''))?.[1];
  const shape = id ? (defs.get(id)?.props.children as React.ReactNode) : null;
  const [a, b, c, d] = m;
  if (!React.isValidElement<Props>(shape) || Math.abs(b) > 1e-6 || Math.abs(c) > 1e-6 || a <= 0 || d <= 0) return null;
  const name = shapes.get(shape.type);
  const s = shape.props;
  const own = ['transform', 'rotation', 'scale', 'translateX', 'translateY', 'rx', 'ry'].some(k => s[k] !== undefined);
  if (own || (name !== 'Rect' && (name !== 'Circle' || Math.abs(a - d) > 1e-6))) return null;
  const e = shapeEdges(name, s);
  if (!e) return null;
  const [x, y] = point(m, e[0], e[1]);
  const box = { x, y, w: (e[2] - e[0]) * a, h: (e[3] - e[1]) * d };
  return { box, radius: name === 'Circle' ? box.w / 2 : 0 };
}

/* ------------------------------ fewer, fuller layers ------------------------------ */

// A sky of fifty stars that twinkle in three turns used to be fifty views, each worked out and handed to the phone
// again on every tick. Here every star of a turn goes into one layer, and small still pictures close to each other are
// painted as one. A layer is only ever moved past others it never touches, so nothing looks different.
//
// All of this is done while a screen opens, so it has to be quick: what is known about a layer is kept, and what is
// known about two that are joined is put together from that, not worked out again.

const loopOf = new WeakMap<object, string>();
function sameLoop(a: Mover, b: Mover): boolean {
  if (a.delay !== b.delay || (a.dur ?? a.preset.dur) !== (b.dur ?? b.preset.dur)) return false;
  if (a.preset === b.preset) return true;
  const written = (preset: Mover['preset']) => {
    if (!loopOf.has(preset)) loopOf.set(preset, JSON.stringify([preset.stops, preset.poses, preset.linear ?? false, preset.rest]));
    return loopOf.get(preset);
  };
  return written(a.preset) === written(b.preset);
}
const near = (a: readonly number[], b: readonly number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);

/** What one moment of a loop (`t` of the way from one pose to the next) does to a point of its picture, in the frame's units. */
function posed(l: Move, origin: [number, number], i: number, t = 0): Matrix {
  const { poses } = l.mover.preset;
  const [from, to] = [poses[i], poses[Math.min(i + 1, poses.length - 1)]];
  const at = (k: string, rest: number) => (from[k] ?? rest) + ((to[k] ?? rest) - (from[k] ?? rest)) * t;
  const [x, y, s] = [at('tx', 0), at('ty', 0), at('s', 1)];
  return placed(l.lin[0] * x + l.lin[2] * y, l.lin[1] * x + l.lin[3] * y, l.turn * at('rot', 0), at('sx', s), at('sy', s), origin[0], origin[1]);
}

/** Everywhere a loop takes a box. */
function travels(l: Move, origin: [number, number]): (box: Edges) => Edges {
  const { poses } = l.mover.preset;
  const turns = does(l.mover, 'rot');
  if (!turns && !does(l.mover, 's', 'sx', 'sy')) {
    if (!does(l.mover, 'tx', 'ty')) return box => box;
    const way = nothing();
    for (const { tx = 0, ty = 0 } of poses) grow(way, l.lin[0] * tx + l.lin[2] * ty, l.lin[1] * tx + l.lin[3] * ty);
    return box => [box[0] + way[0], box[1] + way[1], box[2] + way[2], box[3] + way[3]];
  }
  // Turning, a corner follows a curve between two poses: looked at every 15 degrees, with room for what that misses.
  const steps: Matrix[] = [];
  let most = 1;
  poses.forEach((pose, i) => {
    const turn = Math.abs((poses[i + 1]?.rot ?? pose.rot ?? 0) - (pose.rot ?? 0));
    const n = Math.min(Math.max(1, Math.ceil(turn / 15)), 24);
    for (let j = 0; j < n; j++) steps.push(posed(l, origin, i, j / n));
    most = Math.max(most, Math.abs(pose.s ?? 1), Math.abs(pose.sx ?? 1), Math.abs(pose.sy ?? 1));
  });
  return box => {
    const out = nothing();
    for (const x of [box[0], box[2]]) for (const y of [box[1], box[3]]) for (const m of steps) grow(out, m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]);
    const room = turns ? 0.009 * most * Math.hypot(Math.max(box[2] - origin[0], origin[0] - box[0]), Math.max(box[3] - origin[1], origin[1] - box[1])) : 0;
    return [out[0] - room, out[1] - room, out[2] + room, out[3] + room];
  };
}

/** A path that is one straight line: it has no inside to fill. */
const STROKE = /^\s*M[^a-z]*L\s*[-+\d.]+[\s,]*[-+\d.]+\s*$/i;
/** The one colour a picture is painted in, '' if nothing is, or null if it has more than one (or a gradient, or a mask). */
function inkOf(node: React.ReactNode, fill: string, stroke: string, so: string | null): string | null {
  if (so === null) return null;
  if (Array.isArray(node)) {
    for (const n of node) so = inkOf(n, fill, stroke, so);
    return so;
  }
  if (!React.isValidElement<Props>(node)) return so;
  const p = node.props;
  if (p.mask || p.filter) return null;
  if (p.fill !== undefined) fill = String(p.fill);
  if (p.stroke !== undefined) stroke = String(p.stroke);
  const name = shapes.get(node.type);
  if (node.type === React.Fragment || name === 'G') return inkOf(p.children, fill, stroke, so);
  if (!name) return null;
  for (const c of [name === 'Path' && fill !== 'none' && STROKE.test(String(p.d)) ? 'none' : fill, stroke]) {
    if (c === 'none' || c === 'transparent') continue;
    if (c.startsWith('url(') || (so && so !== c)) return null;
    so = c;
  }
  return so;
}

/** Somewhere a picture gets to over the whole of its loops, in the frame's units (null: no telling), and its colour. */
type Spot = { edges: Edges | null; ink: string | null };
/** All of a layer's spots, and what can be said of them together. */
type Known = { spots: Spot[]; all: Edges | null; ink: string | null };
const known = new WeakMap<Layer, Known>();
function together(spots: Spot[]): Known {
  const all = nothing();
  let whole = true;
  let ink: string | null = spots.length ? spots[0].ink : '';
  for (const { edges, ink: mine } of spots) {
    if (mine !== ink) ink = null;
    if (!edges) whole = false;
    else {
      grow(all, edges[0], edges[1]);
      grow(all, edges[2], edges[3]);
    }
  }
  return { spots, all: whole ? all : null, ink };
}
/** What is known of two layers, and so of the one they are joined into. */
function both(a: Known, b: Known): Known {
  const all: Edges | null = a.all && b.all && [Math.min(a.all[0], b.all[0]), Math.min(a.all[1], b.all[1]), Math.max(a.all[2], b.all[2]), Math.max(a.all[3], b.all[3])];
  return { spots: [...a.spots, ...b.spots], all, ink: a.ink === b.ink ? a.ink : null };
}
function about(l: Layer): Known {
  const before = known.get(l);
  if (before) return before;
  const box = (b: Box | null): Edges | null => b && [b.x, b.y, b.x + b.w, b.y + b.h];
  let now: Known;
  if (l.kind === 'still') now = together([{ edges: box(l.box), ink: inkOf(l.nodes, 'black', 'none', '') }]);
  else if (l.kind === 'live' || l.kind === 'window') now = together([{ edges: box(l.box), ink: null }]);
  else if (l.kind === 'fade') now = together(l.layers.flatMap(o => about(o).spots));
  else now = together([l, ...(l.twins ?? [])].flatMap(part => {
    const taken = travels(l, part.origin);
    return part.layers.flatMap(o => about(o).spots).map(({ edges, ink }) => ({ edges: edges && taken(edges), ink }));
  }));
  known.set(l, now);
  return now;
}
/** Everywhere a list of layers gets to. */
function span(list: Layer[]): Edges | null {
  const out = nothing();
  for (const l of list) {
    const { all } = about(l);
    if (!all) return null;
    grow(out, all[0], all[1]);
    grow(out, all[2], all[3]);
  }
  return out;
}
/** Whether two boxes meet, give or take `room`. Unknown counts as yes. */
const meet = (a: Edges | null, b: Edges | null, room: number) => !a || !b || (a[0] < b[2] + room && b[0] < a[2] + room && a[1] < b[3] + room && b[1] < a[3] + room);
/**
 * Whether it could ever matter which of these is on top: they cross somewhere, and in different colours. (One white
 * snowflake over another looks the same whichever is in front. A point of room is for soft edges.)
 */
function ordered(a: Known, b: Known): boolean {
  if ((a.ink && a.ink === b.ink) || !meet(a.all, b.all, 1)) return false;
  for (const x of a.spots) for (const y of b.spots) if (!(x.ink && x.ink === y.ink) && meet(x.edges, y.edges, 1)) return true;
  return false;
}
/** Whether any of the one is over any of the other, where they lie. */
function overlap(a: Layer[], b: Layer[]): boolean {
  for (const l of a) {
    for (const o of b) {
      const [x, y] = [about(l), about(o)];
      if (meet(x.all, y.all, 0) && x.spots.some(p => y.spots.some(q => meet(p.edges, q.edges, 0)))) return true;
    }
  }
  return false;
}

/** A picture of its own costs a view and some memory: about what this many square dp of picture cost. */
const SPARE = 1600;
/** What these pictures take, in square dp. */
const cost = (list: { box: Box | null }[]) => list.reduce((sum, { box }) => sum + (box ? box.w * box.h : Infinity) + SPARE, 0);

function oneStill(a: Still, b: Still): Still | null {
  if (!a.box || !b.box || a.free !== b.free) return null;
  const [x0, y0] = [Math.min(a.box.x, b.box.x), Math.min(a.box.y, b.box.y)];
  const [x1, y1] = [Math.max(a.box.x + a.box.w, b.box.x + b.box.w), Math.max(a.box.y + a.box.h, b.box.y + b.box.h)];
  if ((x1 - x0) * (y1 - y0) > a.box.w * a.box.h + b.box.w * b.box.h + SPARE) return null;
  const keyed = ({ nodes, key }: Still) => (Array.isArray(nodes) ? nodes : [React.cloneElement(nodes as React.ReactElement, { key })]);
  return { ...a, nodes: [...keyed(a), ...keyed(b)], box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

function oneMove(a: Move, b: Move): Move | null {
  if (!sameLoop(a.mover, b.mover) || (does(a.mover, 'tx', 'ty') && !near(a.lin, b.lin)) || (does(a.mover, 'rot') && a.turn !== b.turn)) return null;
  const pivots = !near(a.origin, b.origin) && does(a.mover, 'rot', 's', 'sx', 'sy');
  // Faded together, a shape hides what is under it in the same layer. Faded apart, it would show through.
  const blends = () => does(a.mover, 'o') && overlap(a.layers, b.layers);
  const under = () => a.twins?.some(t => ordered(about({ ...a, ...t, twins: undefined }), about(b)));
  if (pivots || b.twins || under() || blends()) {
    return { ...a, twins: [...(a.twins ?? []), { key: b.key, origin: b.origin, layers: b.layers }, ...(b.twins ?? [])] };
  }
  return { ...a, layers: b.layers.reduce(put, [...a.layers]) };
}

/** Adds a layer to a list: joined with one that is there, if nothing in between minds, or else on top. */
function put(list: Layer[], l: Layer): Layer[] {
  for (let i = list.length - 1; i >= 0; i--) {
    const o = list[i];
    const joined = l.kind === 'move' && o.kind === 'move' ? oneMove(o, l) : l.kind === 'still' && o.kind === 'still' ? oneStill(o, l) : null;
    if (joined) {
      // it is still known piece by piece, so that something else can pass between them
      known.set(joined, both(about(o), about(l)));
      list[i] = joined;
      return list;
    }
    if (ordered(about(o), about(l))) break;
  }
  list.push(l);
  return list;
}
const gather = (list: Layer[]): Layer[] => list.map(l => (l.kind === 'still' || l.kind === 'live' ? l : { ...l, layers: gather(l.layers) })).reduce(put, [] as Layer[]);

/** The furthest a picture may jump between two frames, in points: the finest an eye makes out on a phone held at 30 cm. */
const STEP = 0.55;
/** The most a fade may change between two frames. */
const FADE = 0.08;
/** How many times a second a loop has to be moved for nobody to see it step: what its fastest spot needs. */
export function pace(l: Move): number {
  const { preset } = l.mover;
  const moves = does(l.mover, 'tx', 'ty', 'rot', 's', 'sx', 'sy');
  let hz = 0;
  for (const part of [l, ...(l.twins ?? [])]) {
    const at = moves ? span(part.layers) : null;
    const stages = moves ? preset.poses.map((_, i) => posed(l, part.origin, i)) : [];
    for (let i = 0; i < preset.poses.length - 1; i++) {
      const [from, to] = [preset.poses[i], preset.poses[i + 1]];
      const seconds = ((preset.stops[i + 1] - preset.stops[i]) * (l.mover.dur ?? preset.dur)) / 1000;
      if (seconds <= 0) continue;
      const peak = (preset.linear ? 1 : Math.PI / 2) / seconds;
      hz = Math.max(hz, (Math.abs((to.o ?? 1) - (from.o ?? 1)) * peak) / FADE);
      if (!moves || (from.o === 0 && to.o === 0)) continue;
      if (!at) return Infinity;
      const turn = (Math.abs((to.rot ?? 0) - (from.rot ?? 0)) * Math.PI) / 180;
      for (const x of [at[0], at[2]]) {
        for (const y of [at[1], at[3]]) {
          const [a, b] = [point(stages[i], x, y), point(stages[i + 1], x, y)];
          const way = Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), turn * Math.hypot(x - part.origin[0], y - part.origin[1]));
          hz = Math.max(hz, (way * peak) / STEP);
        }
      }
    }
  }
  return hz;
}
/** Every moving layer in a list, inside other layers too. */
export const moving = (list: Layer[]): Move[] => list.flatMap(l => (
  l.kind === 'still' || l.kind === 'live' ? [] : [...(l.kind === 'move' ? [l, ...(l.twins ?? []).flatMap(t => moving(t.layers))] : []), ...moving(l.layers)]
));

const AT_REST: [track: string, prop: string, usual: number][] = [
  ['o', 'opacity', 1], ['tx', 'translateX', 0], ['ty', 'translateY', 0], ['rot', 'rotation', 0], ['s', 'scale', 1], ['sx', 'scaleX', 1], ['sy', 'scaleY', 1],
];
/** The plain group a switched-off loop comes to: its resting pose (the same sums as keyframe in anim.ts). */
function resting({ preset: { stops, poses, rest, linear }, ...mover }: Mover): Props {
  const i = Math.min(Math.max(stops.findIndex(stop => rest <= stop), 1), stops.length - 1) - 1;
  const t = stops[i + 1] > stops[i] ? Math.min(Math.max((rest - stops[i]) / (stops[i + 1] - stops[i]), 0), 1) : 1;
  const e = linear ? t : (1 - Math.cos(Math.PI * t)) / 2;
  const out: Props = { originX: mover.ox, originY: mover.oy };
  for (const [track, prop, usual] of AT_REST) {
    if (!poses.some(pose => pose[track] !== undefined)) continue;
    const from = poses[i][track] ?? usual;
    out[prop] = from + ((poses[i + 1][track] ?? usual) - from) * e;
  }
  return out;
}

/**
 * The same drawing holding still: every loop a plain group in its resting pose. A thumbnail has no use for the clock,
 * the watchers and the animated parts that each loop brings along, and a list of thumbnails has hundreds of them.
 */
export function parked(drawing: React.ReactNode): React.ReactElement {
  return React.createElement(React.Fragment, null, ...each(park(drawing)));
}
function park(node: React.ReactNode): React.ReactNode {
  if (Array.isArray(node)) return node.map(park);
  if (!React.isValidElement<Props>(node)) return node;
  const type = node.type as unknown;
  const key = node.key == null ? null : { key: node.key };
  if (typeof type === 'function' && drawn.has(type)) return React.createElement(React.Fragment, key, ...each(park((type as (p: Props) => React.ReactNode)(node.props))));
  const mover = movers.get(type as object)?.(node.props);
  if (mover) return React.createElement(gType(), { ...(mover === 'still' ? null : resting(mover)), ...key }, ...each(park(node.props.children)));
  if (type === React.Fragment || shapes.get(type) === 'G') return React.cloneElement(node, undefined, ...each(park(node.props.children)));
  return node;
}

/**
 * Cuts a drawing up. `m` turns the drawing's units into dp in its frame of w x h. Returns null when nothing in it
 * moves and it fills its frame, or when cutting wouldn't save any painting, so the caller draws it whole.
 */
export function splitDrawing(children: React.ReactNode, m: Matrix, w: number, h: number): { layers: Layer[]; defs: React.ReactElement[] } | null {
  const opened = open(children);
  const defs: React.ReactElement[] = [];
  collectDefs(opened, defs);
  const byId = new Map<string, React.ReactElement<Props>>();
  React.Children.forEach(defs.map(d => (d.props as Props).children), function add(c: React.ReactNode) {
    if (!React.isValidElement<Props>(c)) return;
    if (typeof c.props.id === 'string') byId.set(c.props.id, c);
    else if (c.type === React.Fragment) React.Children.forEach(c.props.children, add);
  });
  const layers: Layer[] = [];
  cut(opened, { m, paint: { stroked: false, width: 1 }, wraps: [], free: false, defs: byId }, '0', layers);
  if (layers.some(l => l.kind !== 'still')) {
    if (repainted(layers, w, h) >= 1) return null;
    const list = gather(layers);
    for (const l of moving(list)) l.hz = pace(l);
    return { layers: list, defs };
  }
  // Nothing moves. A picture takes memory for its whole frame, drawn on or not, and a piece of decor is drawn on a
  // frame the size of the nook: worth cutting down to the piece itself.
  const covers = layers.reduce((sum, l) => sum + (l.kind === 'still' && l.box ? (l.box.w * l.box.h) / (w * h) : 1), 0);
  return covers < 0.7 ? { layers, defs } : null;
}

/**
 * How much of the frame still has to be painted again on every tick, because it is in a layer that animates inside its
 * own Svg: 1 is as much as drawing it whole. (Two masked layers would come to 2, so cutting would make it worse.)
 */
export function repainted(layers: Layer[], w: number, h: number): number {
  return layers.reduce((sum, l) => {
    if (l.kind === 'still') return sum;
    if (l.kind !== 'live') return sum + [l, ...(l.kind === 'move' ? l.twins ?? [] : [])].reduce((n, part) => n + repainted(part.layers, w, h), 0);
    return sum + (l.box ? (Math.min(l.box.w, w) * Math.min(l.box.h, h)) / (w * h) : 1);
  }, 0);
}

/** How a viewBox lands in a frame of w x h dp: centred, fitting inside it, or ("slice") covering it. */
export function viewBoxMatrix(viewBox: string, w: number, h: number, slice: boolean): Matrix {
  const [x, y, vw, vh] = viewBox.trim().split(/[\s,]+/).map(Number);
  const k = slice ? Math.max(w / vw, h / vh) : Math.min(w / vw, h / vh);
  return [k, 0, 0, k, (w - vw * k) / 2 - x * k, (h - vh * k) / 2 - y * k];
}
