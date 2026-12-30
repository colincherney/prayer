'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, G, Path } from 'react-native-svg';

import type { BelovedForm } from '@/lib/belovedForm';

import { Fx } from './Fx';
import { getLook } from './petLooks';
import type { PipStage } from './PipLamb';
import type { PetId } from './registry';
import { markArt } from './svgSplit';

// Pieces shared by every lying-down pose (LyingPets.tsx, lyingMonthly.tsx, lyingSeasonal.tsx, lyingEvent.tsx).
// Everything is on the 170x100 lying artboard: head on the left, tail on the right, resting on y=96.

export type LieEyes = 'sleep' | 'open' | 'up';
/** `form` is the look picked for The Beloved's last stage; the others ignore it. */
export type LieProps = { stage: PipStage; eyes: LieEyes; form?: BelovedForm };

export const INK = '#2B2420';
export const CHEEK = '#E8998A';

/** A pair of eyes: closed and smiling while asleep, blinking while awake, glancing up while waiting. */
export function Eyes({ l, r, y, mode, rad = 3.6, iris, pupil = INK, k = 1 }: {
  l: number;
  r: number;
  y: number;
  mode: LieEyes;
  rad?: number;
  iris?: string;
  pupil?: string;
  /** Makes the lids and highlights bigger, for a face drawn inside a scaled-down group. */
  k?: number;
}) {
  if (mode === 'sleep') {
    return (
      <Path
        d={`M${l - 4 * k} ${y} Q${l} ${y + 3.4 * k} ${l + 4 * k} ${y} M${r - 4 * k} ${y} Q${r} ${y + 3.4 * k} ${r + 4 * k} ${y}`}
        stroke={pupil}
        strokeWidth={2 * k}
        fill="none"
        strokeLinecap="round"
      />
    );
  }
  const dy = mode === 'up' ? -2.6 * k : 0;
  return (
    <Fx kind="blink" ox={(l + r) / 2} oy={y}>
      {iris ? <Path d={dots([l, y, rad + 1.6], [r, y, rad + 1.6])} fill={iris} /> : null}
      <Path d={dots([l, y + dy, iris ? rad * 0.62 : rad], [r, y + dy, iris ? rad * 0.62 : rad])} fill={pupil} />
      <Path d={dots([l + 1.2 * k, y + dy - 1.3 * k, 1.2 * k], [r + 1.2 * k, y + dy - 1.3 * k, 1.2 * k])} fill="#FFFFFF" />
    </Fx>
  );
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
export function Breath({ eyes, children, ox = 104 }: { eyes: LieEyes; children: React.ReactNode; ox?: number }) {
  return (
    <Fx kind={eyes === 'sleep' ? 'breatheSlow' : 'breatheLie'} ox={ox} oy={96}>
      {children}
    </Fx>
  );
}

/**
 * The head, nodding now and then. The monthly companions' faces are written in the numbers of their standing art
 * (zodiacArt.tsx, face centered near 100, 92) so the lying face is the same face; `at` and `s` place it here.
 */
export function Head({ at = [50, 60], s = 0.72, from = [100, 92], children }: { at?: [number, number]; s?: number; from?: [number, number]; children: React.ReactNode }) {
  return (
    <Fx kind="headNod" ox={at[0]} oy={at[1] + 26}>
      <G transform={`translate(${n(at[0] - from[0] * s)} ${n(at[1] - from[1] * s)}) scale(${s})`}>{children}</G>
    </Fx>
  );
}

markArt(Eyes, Pillow, Bloom, Breath, Head);
