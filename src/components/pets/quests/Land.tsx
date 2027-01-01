// The Quests page: the ground under each place, and the piece of road that runs over it. Every place has a field of its
// own; its upper edge rolls over the foot of the one before, and has a lip that catches the light.
// Flat fields are plain views and only what has a shape is drawn, in two small pictures a place: the crossing, and the
// strip beside the board. (A phone keeps every drawing as a bitmap. One as large as the page would be tens of megabytes,
// and so are five small ones on top of each other: that is why everything that stands still is drawn in one.)

import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { stream } from '@/games/day';

import { Dressing } from './Dressing';
import { mix, type Light } from './light';
import type { StopId } from './parts';
import { spot } from './brush';
import { across, shapeOf, stitches, widen, type Frame, type Path as Path_, type Side } from './road';

/** How far a field's edge rolls over the one before it. */
export const ROLL = 16;
/** The picture of a place begins this much above it. */
const SPARE = ROLL;
/** And so much of the road, over the field's edge: just enough to meet the road of the place before. */
const MEETS = 7;

const n1 = (v: number) => Math.round(v * 10) / 10;

/** The upper edge of a field `w` wide. `seed` makes each of them another one. */
export function rolling(w: number, seed: number): string {
  const next = stream(seed * 7 + 3);
  const at = (t: number) => Math.round(w * t);
  const y = (base: number) => n1(base + (next() - 0.5) * 7);
  const [a, b, c, d] = [y(13), y(8), y(14), y(9)];
  return `M0 ${a}C${at(0.12)} ${n1(a - 6)} ${at(0.24)} ${n1(b - 2)} ${at(0.36)} ${b}C${at(0.5)} ${n1(b + 3)} ${at(0.56)} ${n1(c + 4)} ${at(0.7)} ${c}C${at(0.84)} ${n1(c - 4)} ${at(0.92)} ${n1(d - 1)} ${w} ${d}`;
}

/** Grass, in little groups. One path for all of it. */
export function tufts(at: readonly (readonly [number, number, number?])[]): string {
  return at
    .map(([x, y, s = 1]) => {
      const r = (n: number) => n1(n * s);
      return `M${n1(x - 4.2 * s)} ${y}l${r(-1.8)} ${r(-6)}M${n1(x)} ${y}l${r(0.5)} ${r(-8.6)}M${n1(x + 4 * s)} ${y}l${r(2.2)} ${r(-5.4)}`;
    })
    .join('');
}

/** A handful of places for grass, off the road. */
function meadow(w: number, h: number, mid: readonly number[], half: number, seed: number, many: number): [number, number, number][] {
  const next = stream(seed);
  const out: [number, number, number][] = [];
  for (let tries = 0; tries < many * 9 && out.length < many; tries++) {
    const [x, y, s] = [10 + next() * (w - 20), 26 + next() * (h - 34), 0.8 + next() * 0.45];
    let free = out.every(([a, b]) => Math.hypot(a - x, (b - y) * 1.4) > 22);
    for (let i = 0; free && i < mid.length; i += 6) if (Math.hypot(mid[i] - x, (mid[i + 1] - y + 4) * 1.15) < half + 12) free = false;
    if (free) out.push([Math.round(x), Math.round(y), n1(s)]);
  }
  return out;
}

/** Small stones that have been kicked to the side, and the grass that leans in over the edge. */
function trodden(mid: readonly number[], half: number, seed: number): { stones: string; grass: string } {
  const next = stream(seed + 41);
  const [stones, grass]: string[] = ['', ''];
  const out = { stones, grass };
  const n = mid.length / 2;
  for (let i = 6; i < n - 6; i += 5 + Math.floor(next() * 7)) {
    const dx = mid[i * 2 + 2] - mid[i * 2 - 2];
    const dy = mid[i * 2 + 3] - mid[i * 2 - 1];
    const long = Math.hypot(dx, dy) || 1;
    const turn = next() < 0.5 ? -1 : 1;
    const [x, y] = [mid[i * 2], mid[i * 2 + 1]];
    if (next() < 0.5) {
      const off = half * (0.5 + next() * 0.34) * turn;
      out.stones += spot(x + (dy / long) * off, y - (dx / long) * off * 0.82, 1.3 + next() * 1.2, 1 + next() * 0.6);
    } else {
      const off = (half + 1) * turn;
      out.grass += tufts([[n1(x + (dy / long) * off), n1(y - (dx / long) * off * 0.82 + 2), n1(0.62 + next() * 0.3)]]);
    }
  }
  return out;
}

type Shapes = { road: string; worn: string; trail: string };
/** A road as it is drawn, or one stretch of it, from one of its points to another: the edges are the same ones either way. */
function shapesOf({ mid, left, right, worn }: Path_, from = 0, to = mid.length): Shapes {
  const cut = (list: readonly number[]) => list.slice(from, to);
  return { road: shapeOf(cut(left), cut(right)), worn: shapeOf(cut(worn.left), cut(worn.right)), trail: stitches(mid).split('M').slice(1).filter((_, i) => i * 8 + 2 >= from && i * 8 + 2 < to).map(line => `M${line}`).join('') };
}

/** Where the lamplight on a stretch of road comes up, or dies away: from nothing at `from` to all of it at `to`, down the page. */
type Fade = { id: string; from: number; to: number };

export function RoadArt({ s, light, lit, fade }: { s: Shapes; light: Light; lit?: boolean; fade?: Fade }) {
  const [edge, road, worn] = lit ? [light.litEdge, light.litRoad, light.litLight] : [light.roadEdge, light.road, light.roadLight];
  const own = { edge, road, worn: mix(road, worn, 0.8), trail: light.trail };
  const ink = (name: keyof typeof own) => (fade ? `url(#${fade.id}${name})` : own[name]);
  return (
    <G>
      {fade ? (
        <Defs>
          {(['edge', 'road', 'worn', 'trail'] as const).map(name => (
            <LinearGradient key={name} id={`${fade.id}${name}`} x1={0} y1={fade.from} x2={0} y2={fade.to} gradientUnits="userSpaceOnUse">
              <Stop offset={0} stopColor={own[name]} stopOpacity={0} />
              <Stop offset={1} stopColor={own[name]} stopOpacity={1} />
            </LinearGradient>
          ))}
        </Defs>
      ) : null}
      <Path d={s.road} fill={ink('edge')} stroke={ink('edge')} strokeWidth={1.6} strokeLinejoin="round" transform="translate(1.4 3)" />
      <Path d={s.road} fill={ink('road')} />
      <Path d={s.worn} fill={ink('worn')} />
      {lit ? <Path d={s.trail} stroke={ink('trail')} strokeWidth={2.4} strokeLinecap="round" fill="none" /> : null}
    </G>
  );
}

/** A window onto one part of a drawing that is as wide as the page. */
function Pane({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: React.ReactNode }) {
  return (
    <Svg pointerEvents="none" width={w} height={h} viewBox={`${x} ${y} ${w} ${h}`} style={{ position: 'absolute', left: x, top: y }}>
      {children}
    </Svg>
  );
}

/** How long a stretch of the road takes to light up. */
const LIGHTS_MS = 700;

/** Comes up when its stretch of the road has been walked. */
export function Glow({ on, still, wait = 0, children }: { on: boolean; still: boolean; wait?: number; children: React.ReactNode }) {
  const seen = useSharedValue(on ? 1 : 0);
  const was = useRef(on ? 1 : 0);
  useEffect(() => {
    const to = on ? 1 : 0;
    // (when only `still` changes there is nothing to do: it is there already)
    if (was.current === to) return;
    was.current = to;
    seen.set(still ? to : withDelay(on ? wait : 0, withTiming(to, { duration: LIGHTS_MS })));
  }, [on, still, wait, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.get() }));
  // (nothing is drawn for a light that has not been on yet)
  const [drawn, setDrawn] = useState(on);
  if (on && !drawn) setDrawn(true);
  if (!drawn) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

/** A lit stretch goes on a little way past where the pal stands, and dies away there. */
const DIES = 40;

/** The index of the point of the road that is so far down. */
const indexAt = (mid: readonly number[], y: number): number => {
  for (let i = 0; i < mid.length; i += 2) if (mid[i + 1] >= y) return i;
  return mid.length - 2;
};

/**
 * The ground of one place, `h` tall. The road through it is in two halves, above and below where the pal stands
 * (`feet`), because each belongs to another stretch: `lit` says which of them have been walked.
 */
export const Ground = memo(function Ground({ id, frame, light, h, mid, feet, side, field, lit, still, fresh, grass = 12 }: { id: StopId; frame: Frame; light: Light; h: number; mid: number[]; feet: number; side: Side; field: number; lit: readonly [boolean, boolean]; still: boolean; fresh: boolean; grass?: number }) {
  const { w, band, half, rail } = frame;
  const color = light.fields[field % light.fields.length];
  const before = light.fields[(field + light.fields.length - 1) % light.fields.length];
  const edge = useMemo(() => rolling(w, field), [w, field]);
  // (drawn a little past both ends, so that no seam shows where two places meet)
  const long = useMemo(() => [mid[0], -MEETS, ...mid, mid[mid.length - 2], h + 2], [mid, h]);
  const [above, below] = [indexAt(long, feet - DIES), indexAt(long, feet + DIES)];
  const seed = field * 13 + 5;
  const path = useMemo(() => widen(long, half, seed), [long, half, seed]);
  const all = useMemo(() => shapesOf(path), [path]);
  const blades = useMemo(() => tufts(meadow(w, band + 8, long, half, seed + 2, grass)), [w, band, long, half, seed, grass]);
  const edges = useMemo(() => trodden(long, half, seed), [long, half, seed]);
  // Lit from both sides it is all one light, with no end in the middle. Once that has come up (and most days it is so
  // from the start) the road is simply a bright one.
  const whole = lit[0] && lit[1];
  const [bright, setBright] = useState(whole);
  if (fresh ? bright !== whole : bright && !whole) setBright(whole);
  useEffect(() => {
    if (!whole || bright) return;
    const t = setTimeout(() => setBright(true), LIGHTS_MS + 150);
    return () => clearTimeout(t);
  }, [whole, bright]);
  // Where a light comes up or dies away, it lies between two pictures: over the road, and under what stands beside it.
  const parted = !bright && (lit[0] || lit[1]);
  const upper = useMemo(() => (parted ? shapesOf(path, 0, below + 2) : all), [parted, path, below, all]);
  const lower = useMemo(() => (parted ? shapesOf(path, above) : all), [parted, path, above, all]);
  // the two pictures: the crossing, as wide as the page, and the strip beside the board
  const cut = Math.min(h, band + 6);
  const out = across(side);
  const sx = Math.round(out === 'left' ? 0 : rail.right - half - 22);
  const sw = Math.round(out === 'left' ? rail.left + half + 22 : w - sx);
  const both = (crossing: React.ReactNode, strip: React.ReactNode = crossing) => (
    <>
      <Pane x={0} y={-SPARE} w={w} h={cut + SPARE}>{crossing}</Pane>
      {/* (they lie over each other by one point, so that no line shows between them) */}
      {h > cut ? <Pane x={sx} y={cut - 1} w={sw} h={h - cut + 2}>{strip}</Pane> : null}
    </>
  );
  const ground = (
    <>
      <G transform={`translate(0 ${-SPARE + 4})`}>
        <Path d={`${edge}V60H0Z`} fill={color} />
        <Path d={edge} stroke={mix(before, '#FFFFFF', light.lip)} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.75} />
      </G>
      <Path d={blades} stroke={light.tuft} strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </>
  );
  const way = <RoadArt s={all} light={light} lit={bright} />;
  const beside = (part: 'high' | 'low') => (
    <>
      <Path d={edges.stones} fill={light.roadEdge} />
      <Path d={edges.grass} stroke={light.tuft} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      <Dressing id={id} part={part} out={out} frame={frame} light={light} />
    </>
  );
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* (the field before this one goes on a little way, under the edge of this one) */}
      <View style={[styles.before, { backgroundColor: before }]} />
      <View style={[StyleSheet.absoluteFill, { top: 14, backgroundColor: color }]} />
      {both(<>{ground}{way}{parted ? null : beside('high')}</>, <>{way}{parted ? null : beside('low')}</>)}
      {bright ? null : (
        <>
          <Glow on={lit[0]} still={still} wait={500}>{both(<RoadArt s={upper} light={light} lit fade={{ id: `${id}U`, from: feet + DIES, to: feet - 4 }} />)}</Glow>
          <Glow on={lit[1]} still={still}>{both(<RoadArt s={lower} light={light} lit fade={{ id: `${id}L`, from: feet - DIES, to: feet + 4 }} />)}</Glow>
          <Glow on={whole} still={still}>{both(<RoadArt s={all} light={light} lit />)}</Glow>
        </>
      )}
      {parted ? both(beside('high'), beside('low')) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  before: { position: 'absolute', left: 0, right: 0, top: 0, height: 16 },
});
