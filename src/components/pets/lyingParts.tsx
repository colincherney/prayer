'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, G, Path } from 'react-native-svg';

import type { BelovedForm } from '@/lib/belovedForm';

import { Fx, FxLoop, type FxKind } from './Fx';
import { bake, holdStill, type Act, type Look } from './moments/types';
import { getLook } from './petLooks';
import type { PipStage } from './PipLamb';
import type { PetId } from './registry';
import { markArt } from './svgSplit';

// Pieces shared by every lying-down pose (LyingPets.tsx, lyingMonthly.tsx, lyingSeasonal.tsx, lyingEvent.tsx).
// Everything is on the 170x100 lying artboard: head on the left, tail on the right, resting on y=96.

export type LieEyes = 'sleep' | 'open' | 'up';
/**
 * `form` is the look picked for The Beloved's last stage; the others ignore it. `act` is what the pal is doing in the
 * Prayer Nook (moments/); everywhere else there is none, and its parts keep their usual loops.
 */
export type LieProps = { stage: PipStage; eyes: LieEyes; form?: BelovedForm; act?: Act };

export const INK = '#2B2420';
export const CHEEK = '#E8998A';

type PartProps = {
  act?: Act;
  /** What a moment calls it: "head", "tail", "earL", "mouth"... */
  name: string;
  /** The loop it has when nobody tells it what to do. Without one it is still. */
  kind?: FxKind;
  ox?: number;
  oy?: number;
  /** For what may not lie still even in the nook, like a flame: how long one round of its loop takes there, in ms. */
  lives?: number;
  children: React.ReactNode;
};
/** A piece of a pal that can be moved by itself: its usual loop, or what a moment in the nook asks of it. */
export function Part({ act, name, kind, ox, oy, lives, children }: PartProps) {
  const moves = act ? act.part(name) ?? (lives ? 'own' : null) : 'own';
  if (moves === 'own') return kind ? <Fx kind={kind} delay={act?.since} dur={act && lives} ox={ox} oy={oy}>{children}</Fx> : <>{children}</>;
  if (!moves) return <FxLoop preset={holdStill(name)} ox={ox} oy={oy}>{children}</FxLoop>;
  return <FxLoop preset={bake(moves)} delay={act?.since} ox={moves.from?.[0] ?? ox} oy={moves.from?.[1] ?? oy}>{children}</FxLoop>;
}

/** The looks a pair of eyes goes through in a moment, one drawing each, shown in turn. `draw` makes each of them. */
export function Looks({ act, mode, draw }: { act: Act; mode: LieEyes; draw: (look: Exclude<Look, 'rest'>) => React.ReactNode }) {
  const rest = mode === 'sleep' ? 'shut' : mode;
  const script = (act.looks ?? []).map(([at, look]) => [at, look === 'rest' ? rest : look] as const);
  return [...new Set(script.map(([, look]) => look))].map(look => {
    const at: number[] = [];
    const o: number[] = [];
    for (const [when, which] of script) {
      const on = which === look ? 1 : 0;
      if (o[o.length - 1] === on) continue;
      at.push(when);
      o.push(on);
    }
    return <FxLoop key={`${look}${act.since}`} preset={bake({ at, o, ease: 'hold' })}>{draw(look)}</FxLoop>;
  });
}

/** A pair of eyes: closed and smiling while asleep, blinking while awake, glancing up while waiting. */
export function Eyes({ l, r, y, mode, rad = 3.6, iris, pupil = INK, k = 1, act }: {
  l: number;
  r: number;
  y: number;
  mode: LieEyes;
  rad?: number;
  iris?: string;
  pupil?: string;
  /** Makes the lids and highlights bigger, for a face drawn inside a scaled-down group. */
  k?: number;
  act?: Act;
}) {
  const line = (d: string) => <Path d={d} stroke={pupil} strokeWidth={2 * k} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  const arch = (x: number) => `M${n(x - 4 * k)} ${n(y + 1.4 * k)} Q${x} ${n(y - 4.4 * k)} ${n(x + 4 * k)} ${n(y + 1.4 * k)}`;
  /** Round eyes looking somewhere: how far off the middle, and how big. */
  const round = (lx = 0, ly = 0, big = 1, rx = lx) => {
    const size = rad * big;
    return (
      <>
        {iris ? <Path d={dots([l, y, size + 1.6], [r, y, size + 1.6])} fill={iris} /> : null}
        <Path d={dots([l + lx, y + ly, iris ? size * 0.62 : size], [r + rx, y + ly, iris ? size * 0.62 : size])} fill={pupil} />
        <Path d={dots([l + lx + 1.2 * k, y + ly - 1.3 * k, 1.2 * k * big], [r + rx + 1.2 * k, y + ly - 1.3 * k, 1.2 * k * big])} fill="#FFFFFF" />
      </>
    );
  };
  /** An eye with a heavy lid, hanging a little lower on the outside (the other way round it looks cross). */
  const heavy = (x: number, size: number, out: 1 | -1) => {
    const [x0, y0, x1, y1] = [x - size, y + (out < 0 ? 0.9 : -0.5) * k, x + size, y + (out < 0 ? -0.5 : 0.9) * k];
    return { eye: `M${n(x0)} ${n(y0)}A${n(size)} ${n(size)} 0 0 0 ${n(x1)} ${n(y1)}Z`, lid: `M${n(x0 - 0.7 * k)} ${n(y0 + 0.2 * k)}Q${x} ${n(y - 1.3 * k)} ${n(x1 + 0.7 * k)} ${n(y1 + 0.2 * k)}` };
  };
  const shut = () => line(`M${l - 4 * k} ${y} Q${l} ${y + 3.4 * k} ${l + 4 * k} ${y} M${r - 4 * k} ${y} Q${r} ${y + 3.4 * k} ${r + 4 * k} ${y}`);
  const draw = (look: Exclude<Look, 'rest'>) => {
    switch (look) {
      case 'shut': return shut();
      case 'glad': return line(`${arch(l)} ${arch(r)}`);
      case 'tight': return line(`M${n(l - 3.4 * k)} ${n(y - 3 * k)} L${n(l + 2.6 * k)} ${y} L${n(l - 3.4 * k)} ${n(y + 3 * k)} M${n(r + 3.4 * k)} ${n(y - 3 * k)} L${n(r - 2.6 * k)} ${y} L${n(r + 3.4 * k)} ${n(y + 3 * k)}`);
      case 'wink': return <>{line(arch(l))}<Circle cx={r} cy={y} r={iris ? rad + 1.6 : rad} fill={iris ?? pupil} />{iris ? <Circle cx={r} cy={y} r={rad * 0.62} fill={pupil} /> : null}<Circle cx={r + 1.2 * k} cy={y - 1.3 * k} r={1.2 * k} fill="#FFFFFF" /></>;
      case 'half': {
        const size = iris ? rad + 1.6 : rad * 1.04;
        const [a, b] = [heavy(l, size, -1), heavy(r, size, 1)];
        const [c, d] = [heavy(l, rad * 0.66, -1), heavy(r, rad * 0.66, 1)];
        return <><Path d={a.eye + b.eye} fill={iris ?? pupil} />{iris ? <Path d={c.eye + d.eye} fill={pupil} /> : null}<Path d={`${a.lid} ${b.lid}`} stroke={pupil} strokeWidth={1.5 * k} fill="none" strokeLinecap="round" /></>;
      }
      case 'wide': return round(0, -0.5 * k, 1.28);
      case 'up': return round(0, -2.6 * k);
      case 'down': return round(0, 2.4 * k);
      case 'left': return round(-2.6 * k);
      case 'right': return round(2.6 * k);
      case 'nose': return round(2.4 * k, 1.6 * k, 1, -2.4 * k);
      default: return round();
    }
  };
  if (act?.looks) return <Looks act={act} mode={mode} draw={draw} />;
  if (mode === 'sleep') return shut();
  return <Part act={act} name="eyes" kind="blink" ox={(l + r) / 2} oy={y}>{mode === 'up' ? draw('up') : round()}</Part>;
}

const PILLOW: Partial<Record<PetId, [string, string]>> = {
  lamb: ['#7FA4D8', '#B5CDEE'],
  dove: ['#F2D98B', '#FBEFC4'],
  lion: ['#B8433A', '#E08A7E'],
  ember: ['#8A93A6', '#C3CAD8'],
  dragon: ['#2F8F93', '#8FD3D3'],
  pumpkin: ['#7A55A8', '#B79BD8'],
  // these three wear the colors of their usual bedding, so the pillow takes another one
  donkey: ['#3E6FC8', '#F2E9D8'],
  frostLord: ['#8E7CC3', '#D8CEF2'],
  vesper: ['#7A5232', '#D9C08A'],
};

/** A little pillow under the head while it sleeps. */
export function Pillow({ id, x = 46 }: { id: PetId; x?: number }) {
  const [a, b] = PILLOW[id] ?? getLook(id)?.bed ?? ['#7FA4D8', '#B5CDEE'];
  return (
    <>
      <Path d={`M${x - 30} 90 Q${x - 32} 80 ${x - 22} 80 L${x + 22} 80 Q${x + 32} 80 ${x + 30} 90 Q${x + 32} 98 ${x + 22} 98 L${x - 22} 98 Q${x - 32} 98 ${x - 30} 90 Z`} fill={a} />
      <Path d={`M${x - 22} 84 L${x + 22} 84`} stroke={b} strokeWidth={2} strokeDasharray="3 4" strokeLinecap="round" />
      <Path d={dots([x - 28, 89, 2], [x + 28, 89, 2])} fill={b} />
    </>
  );
}

/* ---- Shapes written as one path, so a cluster of curls, spots or petals costs one drawing instead of many. ---- */

const n = (v: number) => Math.round(v * 100) / 100;

/** Several circles, each [x, y, radius], as one path. */
export function dots(...list: [number, number, number][]): string {
  return list.map(([x, y, r]) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`).join('');
}

/** A heart about 12 wide at scale 1, centered on (x, y). */
export function heart(x: number, y: number, s = 1): string {
  const p = (dx: number, dy: number) => `${n(x + dx * s)} ${n(y + dy * s)}`;
  return `M${p(0, 5)}C${p(-6, 0.5)} ${p(-6.4, -2.4)} ${p(-6, -4)}C${p(-5, -7)} ${p(-1, -6.6)} ${p(0, -3.6)}C${p(1, -6.6)} ${p(5, -7)} ${p(6, -4)}C${p(6.4, -2.4)} ${p(6, 0.5)} ${p(0, 5)}Z`;
}

/** A four-point sparkle of radius `s` at (x, y). */
export function sparkle(x: number, y: number, s: number): string {
  const q = s * 0.24;
  return `M${n(x)} ${n(y - s)}L${n(x + q)} ${n(y - q)}L${n(x + s)} ${n(y)}L${n(x + q)} ${n(y + q)}L${n(x)} ${n(y + s)}L${n(x - q)} ${n(y + q)}L${n(x - s)} ${n(y)}L${n(x - q)} ${n(y - q)}Z`;
}

/** A pointed leaf or feather from (x, y): `len` long, `w` wide, pointing at `deg` (0 is right, 90 is up). */
export function leaf(x: number, y: number, len: number, w: number, deg: number): string {
  const a = (-deg * Math.PI) / 180;
  const p = (along: number, across: number) => `${n(x + along * Math.cos(a) - across * Math.sin(a))} ${n(y + along * Math.sin(a) + across * Math.cos(a))}`;
  return `M${p(0, 0)}Q${p(len * 0.5, w)} ${p(len, 0)}Q${p(len * 0.5, -w)} ${p(0, 0)}Z`;
}

/** Five round petals and a middle. */
export function Bloom({ x, y, r, fill, mid = '#F2C462' }: { x: number; y: number; r: number; fill: string; mid?: string }) {
  const petals = [0, 1, 2, 3, 4].map(i => {
    const a = ((i * 72 - 90) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.86] as [number, number, number];
  });
  return (
    <>
      <Path d={dots(...petals)} fill={fill} />
      <Circle cx={x} cy={y} r={r * 0.62} fill={mid} />
    </>
  );
}

/** The body, breathing slowly while asleep. */
export function Breath({ eyes, children, ox = 104, act }: { eyes: LieEyes; children: React.ReactNode; ox?: number; act?: Act }) {
  return (
    <Part act={act} name="body" kind={eyes === 'sleep' ? 'breatheSlow' : 'breatheLie'} ox={ox} oy={96}>
      {children}
    </Part>
  );
}

/**
 * The head, nodding now and then. The monthly companions' faces are written in the numbers of their standing art
 * (zodiacArt.tsx, face centered near 100, 92) so the lying face is the same face; `at` and `s` place it here.
 */
export function Head({ at = [50, 60], s = 0.72, from = [100, 92], act, children }: { at?: [number, number]; s?: number; from?: [number, number]; act?: Act; children: React.ReactNode }) {
  return (
    <Part act={act} name="head" kind="headNod" ox={at[0]} oy={at[1] + 26}>
      <G transform={`translate(${n(at[0] - from[0] * s)} ${n(at[1] - from[1] * s)}) scale(${s})`}>{children}</G>
      {act?.onHead}
    </Part>
  );
}

markArt(Part, Looks, Eyes, Pillow, Bloom, Breath, Head);
