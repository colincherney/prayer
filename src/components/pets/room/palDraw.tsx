'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { BelovedForm } from '@/lib/belovedForm';

import { Fx, FxLoop, SoftGlow } from '../Fx';
import { Breath, Eyes, Head, Looks, Part, Pillow, type LieEyes, type LieProps } from '../lyingParts';
import { LYING_ART } from '../LyingPets';
import { Bit } from '../moments/kit';
import type { Act, Scene, Track } from '../moments/types';
import type { PipStage } from '../PipLamb';
import type { PetId } from '../registry';
import { matrixOf, multiply, parked, pathEdges, point, type Matrix } from '../svgSplit';
import { tint } from '../tint';
import { HIP, WAVE, waveAt, type Legs } from './gaits';
import { blend } from './tone';

// The pal in its room, drawn: the same lying-down drawing that plays its moments in the nook (moments/draw.tsx), only
// that here it can get up. What lies folded on the floor when it lies down, its paws and its hooves, is a part of its own
// ("fold"), and so is what it does not take along on a walk (the hay of the calf). Both fade when the body rises, and
// the legs below come out from under it.

/** The frame: the lying-down drawing (170x100) with room round it for a smoke ring or a passing butterfly. */
export const BOX = { x: -14, y: -54, w: 200, h: 164 } as const;
/** Where the pal touches the ground, and the middle of it, in the same units. */
export const FEET = 97;
export const MIDDLE = 86;

type Edges = [x0: number, y0: number, x1: number, y1: number];
type Any = { children?: React.ReactNode } & Record<string, unknown>;
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v) || 0);

const seen = new Map<string, Edges | null>();
/** The box a few shapes take, as they are drawn. Only good enough to tell a paw on the floor from a collar. */
function boxOf(node: React.ReactNode, m: Matrix, out: Edges = [Infinity, Infinity, -Infinity, -Infinity]): Edges {
  if (Array.isArray(node)) {
    for (const n of node) boxOf(n, m, out);
    return out;
  }
  if (!React.isValidElement<Any>(node)) return out;
  const { type, props: p } = node as React.ReactElement<Any> & { type: unknown };
  if (type !== React.Fragment && type !== G && type !== Fx && type !== FxLoop && type !== Part && typeof type === 'function' && !p.d && p.cx === undefined && p.width === undefined) {
    return boxOf((type as (props: Any) => React.ReactNode)(p), m, out);
  }
  const at = multiply(m, matrixOf(p) ?? [1, 0, 0, 1, 0, 0]);
  let e: Edges | null = null;
  if (typeof p.d === 'string') {
    if (!seen.has(p.d)) seen.set(p.d, pathEdges(p.d) as Edges | null);
    e = seen.get(p.d) ?? null;
  } else if (p.cx !== undefined) {
    const [rx, ry] = [num(p.rx ?? p.r), num(p.ry ?? p.r)];
    e = [num(p.cx) - rx, num(p.cy) - ry, num(p.cx) + rx, num(p.cy) + ry];
  } else if (p.width !== undefined) e = [num(p.x), num(p.y), num(p.x) + num(p.width), num(p.y) + num(p.height)];
  if (!e) return boxOf(p.children, at, out);
  for (const x of [e[0], e[2]]) {
    for (const y of [e[1], e[3]]) {
      const [X, Y] = point(at, x, y);
      out[0] = Math.min(out[0], X);
      out[1] = Math.min(out[1], Y);
      out[2] = Math.max(out[2], X);
      out[3] = Math.max(out[3], Y);
    }
  }
  return out;
}

/** What is left lying when it gets up, beside its paws: where in the drawing that is (and at which age). */
const LEFT: Partial<Record<PetId, (b: Edges, stage: PipStage) => boolean>> = {
  // the haystack
  ox: (b, stage) => (stage === 1 && b[3] > 94 && b[2] - b[0] > 90) || (stage === 3 && b[0] > 143),
  // the pebble, the cloud
  goat: (b, stage) => (stage === 1 && b[0] > 20 && b[1] > 70 && b[3] > 83 && b[2] > 118) || (stage === 3 && b[1] > 70 && b[3] > 96 && b[2] > 150),
  rat: (b, stage) => stage === 1 && b[0] > 148 && b[1] > 76,
  tiger: (b, stage) => stage === 1 && b[0] > 54 && b[2] < 100 && b[1] > 70,
  horse: (b, stage) => stage === 1 && b[0] > 150 && b[1] > 70,
  monkey: (b, stage) => (stage === 3 && b[3] < 24) || (stage > 1 && b[1] > 66 && b[2] < 100 && b[3] > 92),
  pig: (b, stage) => stage === 3 && b[0] > 74 && b[1] > 55 && b[2] < 118,
  // her leaf, her lily pad and its flower
  snake: () => true,
  ember: (b, stage) => stage === 3 && b[1] > 88 && b[2] - b[0] > 100,
  rooster: (b, stage) => stage === 3 && b[1] < 0 && b[0] < 20,
  vesper: (b, stage) => stage < 3 && b[0] > 128 && b[1] > 74 && b[2] > 160 && b[1] < 86,
};
/** What reaches down to the floor and still belongs to the body: the bear's fur collar and his beads. */
const WORN: Partial<Record<PetId, (b: Edges) => boolean>> = { frostLord: b => b[2] - b[0] > 36 && b[1] > 78 && b[2] < 84 };
/** Parts that are its paws, whatever they look like. */
const PAWS = /^(paw|hoof|foot|feet|hind|leg|toes)/i;
/** Parts that are things of the place and not of the pal. */
const THINGS = /^(nest|hay|pebble|rock|grass|basket|yarn|plate|wheat|lotus|rays|branch)/i;

/** And parts that are the pal, wherever they are in the drawing. */
const STAYS = /^(body|head|neck|tail|wing|fan|mane|halo|face|flame|star|scarf|staff|arm|bone|beads|sword|dove|pearl|post|lantern|cup|shell|bell|lyre|heart|blade|moon)/i;

/** Wraps what lies folded on the floor in a part called "fold", all through the drawing. */
function withFold(node: React.ReactNode, id: PetId, stage: PipStage, act: Act, m: Matrix = [1, 0, 0, 1, 0, 0]): React.ReactNode {
  if (Array.isArray(node)) return node.map(n => withFold(n, id, stage, act, m));
  if (!React.isValidElement<Any>(node)) return node;
  const { type, props: p, key } = node as React.ReactElement<Any> & { type: unknown };
  if (type === React.Fragment) return React.cloneElement(node, undefined, ...each(withFold(p.children, id, stage, act, m)));
  if (type === Breath || type === Head) return node;
  const name = type === Part ? String(p.name) : '';
  const folded = (kids: React.ReactNode, as: string) => <Part key={key ?? undefined} act={act} name={as}>{kids}</Part>;
  if (name) return PAWS.test(name) || THINGS.test(name) || (!STAYS.test(name) && LEFT[id]?.(boxOf(p.children, m), stage)) ? folded(node, 'fold') : node;
  if (type === Pillow) return folded(node, 'pillow');
  if (type === G && p.opacity === undefined && p.clipPath === undefined) {
    const own = matrixOf(p);
    if (own) return React.cloneElement(node, undefined, ...each(withFold(p.children, id, stage, act, multiply(m, own))));
  }
  if (type === SoftGlow) return node;
  const b = boxOf(node, m);
  const onFloor = b[1] >= 81 && b[3] >= 94.5 && !WORN[id]?.(b);
  return onFloor || LEFT[id]?.(b, stage) ? folded(node, 'fold') : node;
}

const RIG: ReadonlySet<unknown> = new Set([Part, Looks, Eyes, Breath, Head, Bit]);
const each = (kids: React.ReactNode): React.ReactNode[] => (Array.isArray(kids) ? kids : [kids]);

/**
 * Only the parts a moment (or the breathing, or the walk) asks for may move. Every other loop in the drawing, a twinkle,
 * a glow, a swaying bell, becomes a plain group in its resting pose (as in moments/draw.tsx).
 */
function quiet(node: React.ReactNode, own = false): React.ReactNode {
  if (Array.isArray(node)) return node.map(n => quiet(n));
  if (!React.isValidElement<Any>(node)) return node;
  const type = node.type as unknown;
  if (RIG.has(type) || (typeof type === 'function' && 'act' in node.props)) {
    const inside = quiet((type as (p: object) => React.ReactNode)(node.props), true);
    return node.key == null ? inside : <React.Fragment key={node.key}>{inside}</React.Fragment>;
  }
  if (type === React.Fragment || type === G || type === FxLoop || (own && type === Fx)) {
    return React.cloneElement(node, undefined, ...each(quiet(node.props.children)));
  }
  return React.cloneElement(parked(node), node.key == null ? undefined : { key: node.key });
}

type Drawing = { id: PetId; stage: PipStage; eyes: LieEyes; act: Act; scene?: Scene | null; form?: BelovedForm };

/** The pal itself, without what it throws on the floor. */
export function drawPalAtHome({ id, stage, eyes, act, scene, form }: Drawing): React.ReactElement {
  const Own = LYING_ART[id] as (p: LieProps) => React.ReactNode;
  // (a drawing that only passes its work on to another one is opened first)
  let tree = Own({ stage, eyes, form, act });
  while (React.isValidElement<Any>(tree) && typeof tree.type === 'function' && 'act' in tree.props && !RIG.has(tree.type)) tree = (tree.type as (p: Any) => React.ReactNode)(tree.props);
  return (
    <>
      {quiet(
        <>
          {scene?.behind}
          <Part act={act} name="all" ox={MIDDLE} oy={FEET}>{withFold(tree, id, stage, act)}</Part>
          {scene?.front}
        </>,
      )}
    </>
  );
}

/* ------------------------------ the snake, stretched out ------------------------------ */

/**
 * Her body while she slides (WAVE, in gaits.ts): one long picture of the wave, drawn through a window as long as she is.
 * It runs back along her exactly as fast as she gets on, so that it lies still on the floor, and the end of her tail
 * rides on it. `at`: the times of every eighth of a stride. `long`: how far a stride goes, which is one wave.
 */
export function slither(stage: PipStage, long: number, at: readonly number[], rise: number, sit: number): React.ReactElement {
  const t = (c: string) => (stage === 3 ? tint('jade', c) : c);
  const { from, to, y } = WAVE;
  const pts: string[] = [];
  for (let x = from - long - 12; x <= to + 12; x += 4) pts.push(`${pts.length ? 'L' : 'M'}${x} ${(y + waveAt(x, long)).toFixed(2)}`);
  const d = pts.join('');
  const gap = long / 4;
  const spots = Array.from({ length: Math.floor((to - from + long) / gap) }, (_, i) => from - long + gap * (i + 0.5))
    .map(x => `M${(x - 2.6).toFixed(1)} ${(y - 2 + waveAt(x, long)).toFixed(1)}a2.6 2.2 0 1 0 5.2 0a2.6 2.2 0 1 0 -5.2 0Z`).join('');
  // round it goes, and every time it has gone one wave it starts again where it was
  const mAt = [0];
  const mX = [0];
  const eAt = [0];
  const eY = [waveAt(to, long)];
  const eR = [0];
  at.forEach((when, i) => {
    const gone = (i % 8) / 8;
    if (i && i % 8 === 0) {
      mAt.push(when - 1);
      mX.push(long);
    }
    mAt.push(when);
    mX.push(gone * long);
    eAt.push(when);
    eY.push(waveAt(to, long, gone));
    eR.push((Math.atan(((waveAt(to + 1, long, gone) - waveAt(to - 1, long, gone))) / 2) * 180) / Math.PI * 0.8);
  });
  const shown: Track = { at: [0, rise * 0.25, rise * 0.8, sit, sit + 200], o: [0, 0, 1, 1, 0], ease: 'line' };
  return (
    <Bit t={shown}>
      <Defs><ClipPath id="ribbon-long"><Rect x={from} y={60} width={to - from} height={50} /></ClipPath></Defs>
      <G clipPath="url(#ribbon-long)">
        <Bit t={{ at: mAt, tx: mX, ease: 'line' }}>
          <Path d={d} stroke={t('#5E9E6C')} strokeWidth={19} fill="none" strokeLinejoin="round" />
          <Path d={d} stroke={t('#6BAF7A')} strokeWidth={13} fill="none" strokeLinejoin="round" transform="translate(0 -3)" />
          <Path d={spots} fill={t('#4E8E5C')} />
        </Bit>
      </G>
      <Bit ox={to} oy={y} t={{ at: eAt, ty: eY, rot: eR, ease: 'line' }}>
        <Path d={`M${to} ${y - 9.5}C${to + 12} ${y - 9} ${to + 16} ${y - 1.6} ${to + 27} ${y - 1.4}C${to + 29} ${y + 1.4} ${to + 18} ${y + 9.5} ${to} ${y + 9.5}A9.5 9.5 0 0 1 ${to} ${y - 9.5}Z`} fill={t('#5E9E6C')} />
        <Path d={`M${to} ${y - 9.5}C${to + 12} ${y - 9} ${to + 16} ${y - 1.6} ${to + 27} ${y - 1.4}C${to + 18} ${y + 0.6} ${to + 12} ${y + 3.5} ${to} ${y + 3.5}A6.5 6.5 0 0 1 ${to} ${y - 9.5}Z`} fill={t('#6BAF7A')} />
      </Bit>
    </Bit>
  );
}

/* ------------------------------ legs ------------------------------ */

/** How far a leg goes on up behind the body, so that it can swing without coming away from it. */
const HIDDEN = -3;

/**
 * One leg. It turns about (0, 0), which is behind the body, and its foot is as far below that as it is long. Forward is to the left.
 * The far ones stand in the shade of the body.
 */
export function Leg({ legs, long: visible, far }: { legs: Legs; long: number; far?: boolean }) {
  const long = visible + HIP;
  const dim = (c: string) => (far ? blend(c, '#3A2A22', 0.17) : c);
  const { kind, w } = legs;
  const fur = dim(legs.fur);
  const end = dim(legs.end);
  switch (kind) {
    case 'hoof':
      return (
        <>
          <Path d={`M${-w / 2} ${HIDDEN}H${w / 2}V${long - 4}H${-w / 2}Z`} fill={fur} />
          <Path d={`M${-w / 2 - 0.5} ${long - 4.6}H${w / 2 + 0.3}L${w / 2 + 0.9} ${long - 1.6}Q${w / 2 + 0.9} ${long} ${w / 2 - 0.8} ${long}H${-w / 2 - 0.6}Q${-w / 2 - 2.2} ${long} ${-w / 2 - 1.8} ${long - 1.8}Z`} fill={end} />
        </>
      );
    case 'paw':
      return (
        <>
          <Path d={`M${-w / 2} ${HIDDEN}H${w / 2}V${long - 3}H${-w / 2}Z`} fill={fur} />
          <Ellipse cx={-w * 0.16} cy={long - w * 0.3} rx={w * 0.74} ry={w * 0.34} fill={end} />
        </>
      );
    case 'toes':
      return <Path d={`M0 ${HIDDEN}V${long - 1.4}M${-w * 2.3} ${long - 0.6}L0 ${long - 1.6}L${w * 1.1} ${long - 0.4}M${-w * 1.5} ${long - 2.9}L0 ${long - 1.6}`} stroke={fur} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
    default:
      return (
        <>
          <Rect x={-w * 0.32} y={HIDDEN} width={w * 0.64} height={long - HIDDEN - 2} fill={fur} />
          <Ellipse cx={-w * 0.06} cy={long - w * 0.26} rx={w * 0.58} ry={w * 0.28} fill={end} />
        </>
      );
  }
}
