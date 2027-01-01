'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

import React from 'react';
import { Circle, Ellipse, Path } from 'react-native-svg';

import { FxLoop } from '../Fx';
import { heart } from '../lyingParts';
import { markArt } from '../svgSplit';
import { bake, type Track } from './types';

// The things that come and go in more than one pal's moments: letters of sleep, hearts, notes, a puff of breath.
// Only Bit is a component. The rest are plain functions, called where they are wanted: {zzz(70, 30, 900)}.

/** Something drawn for a moment that moves by itself. `ox`, `oy` is the point it turns and grows about. */
export function Bit({ t, ox, oy, children }: { t: Track; ox?: number; oy?: number; children: React.ReactNode }) {
  return <FxLoop preset={bake(t)} ox={t.from?.[0] ?? ox} oy={t.from?.[1] ?? oy}>{children}</FxLoop>;
}

/**
 * To and fro, `n` times from `from` on, `each` ms a swing: a shake, a flap, a wag. `a` and `b` are the two ends, and it
 * comes back to `rest`. With `fade` the swings get smaller. Gives the two lists of a track: { at, rot: v } and so on.
 */
export function swings(from: number, each: number, n: number, a: number, b = -a, rest = 0, fade = false) {
  const at = [0, from];
  const v = [rest, rest];
  for (let i = 0; i < n; i++) {
    const k = fade ? 1 - i / n : 1;
    at.push(from + each * (i + 1));
    v.push(rest + ((i % 2 ? b : a) - rest) * k);
  }
  at.push(from + each * (n + 1));
  v.push(rest);
  return { at, v };
}

/**
 * A part led from place to place. It lies at `lies`; it sets off at `off`, each stop says when it is where ([ms, x, y]),
 * and it is back where it lay at `home`. Gives a track's { at, tx, ty }.
 */
export function led(lies: readonly [number, number], off: number, stops: readonly (readonly [ms: number, x: number, y: number])[], home: number) {
  return {
    at: [0, off, ...stops.map(s => s[0]), home],
    tx: [0, 0, ...stops.map(s => s[1] - lies[0]), 0],
    ty: [0, 0, ...stops.map(s => s[2] - lies[1]), 0],
  };
}

/** Several parts that move as one, on one clock. */
export const together = (names: readonly string[], t: Track): Record<string, Track> => Object.fromEntries(names.map(name => [name, t]));

/** Letters of sleep, rising one after another from (x, y), the first at `at`. The last one is gone by `until`. */
export function zzz(x: number, y: number, at: number, until: number, { ink = '#B5DCC6', many = 3, side = 1 }: { ink?: string; many?: number; side?: 1 | -1 } = {}) {
  const gap = Math.min(340, (until - at) / (many + 2));
  const life = until - at - gap * (many - 1);
  return Array.from({ length: many }, (_, i) => {
    const s = 5 + i * 1.3;
    const from = at + i * gap;
    const way = (k: number) => [side * 15 * k, -36 * k] as const;
    return (
      <Bit key={`z${x}-${at}-${i}`} ox={x} oy={y}
        t={{ at: [0, from, from + life * 0.25, from + life * 0.7, from + life], o: [0, 0, 1, 1, 0], tx: [0, 0, way(0.25)[0], way(0.7)[0], way(1)[0]], ty: [0, 0, way(0.25)[1], way(0.7)[1], way(1)[1]], s: [0.5, 0.5, 0.9, 1.1, 1.2], ease: 'line' }}>
        <Path d={`M${x - s / 2} ${y - s / 2}h${s}l${-s} ${s}h${s}`} stroke={ink} strokeWidth={1.7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Bit>
    );
  });
}

/** A heart that pops out at (x, y) and drifts up. */
export function love(x: number, y: number, at: number, size = 1, fill = '#F2A9A0', away = 6) {
  return (
    <Bit key={`h${x}-${y}-${at}`} ox={x} oy={y}
      t={{ at: [0, at, at + 220, at + 800, at + 1150], o: [0, 0, 1, 1, 0], s: [0.2, 0.2, 1, 1, 0.9], tx: [0, 0, away * 0.3, away, away * 1.3], ty: [0, 0, -5, -19, -26], ease: ['hold', 'back', 'line', 'line'] }}>
      <Path d={heart(x, y, size)} fill={fill} />
    </Bit>
  );
}

/** A note of music that swings its way up from (x, y). */
export function note(x: number, y: number, at: number, fill = '#B5DCC6', away = 7, s = 1) {
  return (
    <Bit key={`n${x}-${y}-${at}`} ox={x} oy={y}
      t={{ at: [0, at, at + 180, at + 480, at + 780, at + 1100], o: [0, 0, 1, 1, 1, 0], tx: [0, 0, away * 0.5, away * 0.2, away, away * 0.8], ty: [0, 0, -5, -12, -20, -28], rot: [0, 0, -10, 10, -8, 6], ease: 'line' }}>
      <Path d={`M${x} ${y}v${-11 * s}l${7 * s} ${-2.2 * s}v${11 * s}`} stroke={fill} strokeWidth={1.8 * s} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Ellipse cx={x - 1.8 * s} cy={y} rx={2.4 * s} ry={1.9 * s} fill={fill} />
      <Ellipse cx={x + 5.2 * s} cy={y - 2.2 * s} rx={2.4 * s} ry={1.9 * s} fill={fill} />
    </Bit>
  );
}

/** A breath blown out at (x, y) towards (tx, ty): three little clouds that grow and go. */
export function puff(x: number, y: number, at: number, tx: number, ty: number, fill = '#F4F7FA', size = 1) {
  return (
    <Bit key={`p${x}-${y}-${at}`} ox={x} oy={y}
      t={{ at: [0, at, at + 120, at + 620], o: [0, 0, 0.9, 0], s: [0.3, 0.3, 0.7, 1.3], tx: [0, 0, tx * 0.35, tx], ty: [0, 0, ty * 0.35, ty], ease: ['hold', 'out', 'out'] }}>
      <Circle cx={x} cy={y} r={3.6 * size} fill={fill} />
      <Circle cx={x + 4.4 * size} cy={y - 1.6 * size} r={2.6 * size} fill={fill} />
      <Circle cx={x - 3.8 * size} cy={y + 1.2 * size} r={2.2 * size} fill={fill} />
    </Bit>
  );
}

markArt(Bit);
