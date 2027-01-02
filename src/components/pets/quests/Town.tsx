// The Quests page: the far end of the road. A town on its hill, and five broad steps up to its gate, one for each
// evening of this week's journey. An evening that has been walked has its lantern lit, and when the day's road is behind
// it the pal stands that far up. After the fifth the gate is open, and somebody has lit all the lamps.

import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import { useTheme } from '@/components/saint/theme';

import { spot } from './brush';
import { ROLL, rolling, tufts } from './Land';
import { Lantern } from './Lantern';
import { mix, type Light } from './light';
import { Bush, Cypress, Halo, Olive, Palm, Sheep } from './Nature';
import { Near, useRoad, type Spot } from './parts';
import { shapeOf, smooth, stitches, STEP, widen, type Frame, type Side } from './road';
import { usePlace } from './usePlace';

export const EVENINGS = 5;
/** How tall the picture is, where the lowest step begins, how high each of them is, and how much of that is its top. */
export const TALL = 424;
const BASE = 352;
const RISE = 39;
const TREAD = 12;
/** Where the gate stands. */
const GATE = BASE - EVENINGS * RISE;
/** The pal stands so far down when it has come to the foot of the steps. */
const WAITS = BASE + 20;

const ASIDE = 42;

/** How wide a step is, counted from the lowest. */
const wide = (f: Frame, i: number): number => Math.min(f.w, 480) * (0.55 - i * 0.045);
/** Where the pal stands: in front of the steps, or on the one it has come to. */
export const level = (steps: number): number => (steps <= 0 ? WAITS : BASE - Math.min(EVENINGS, steps) * RISE + TREAD - 3);

/** The road goes round the foot of the hill, as far as the steps. */
export function toSteps(f: Frame, side: Side): number[] {
  const from = f.rail[side];
  const m = f.w / 2;
  const at = (t: number) => from + (m - from) * t;
  return smooth([
    { x: at(-0.04), y: -60 },
    { x: from, y: 0 },
    { x: at(-0.04), y: 150 },
    { x: at(-0.03), y: 272 },
    { x: at(0.26), y: 354 },
    { x: at(0.68), y: WAITS + 4 },
    { x: m, y: WAITS },
    { x: m + 40, y: WAITS - 4 },
  ]);
}
/** And then up them. At the top it steps aside: the gate is open, and that is worth seeing. */
export function toGate(f: Frame, _h: number, side: Side): number[] {
  const out = toSteps(f, side);
  const m = f.w / 2;
  for (let y = WAITS - STEP; y > GATE + RISE; y -= STEP) out.push(m, y);
  const [y0, y1] = [out[out.length - 1], GATE + TREAD - 3];
  const n = Math.round(Math.hypot(ASIDE, y0 - y1) / STEP);
  for (let i = 1; i <= n; i++) out.push(m + (ASIDE * i) / n, y0 + ((y1 - y0) * i) / n);
  return out;
}

/* ------------------------------ the town ------------------------------ */

/** A window with a round top, its foot on (x, y). */
const pane = (x: number, y: number, w = 7, h = 12): string => `M${x - w / 2} ${y}V${y - h + w / 2}C${x - w / 2} ${y - h - 1} ${x + w / 2} ${y - h - 1} ${x + w / 2} ${y - h + w / 2}V${y}Z`;

/** A house: its left edge, its foot, how wide and how tall. Flat-roofed, with a rim. */
function Box({ c, x, y, w, h, far }: { c: Light; x: number; y: number; w: number; h: number; far?: boolean }) {
  const [face, side] = far ? [mix(c.wall, c.hill, 0.3), mix(c.wallDark, c.hill, 0.3)] : [c.wall, c.wallDark];
  return (
    <G>
      <Rect x={x} y={y - h} width={w} height={h} fill={face} />
      <Rect x={x + w * 0.68} y={y - h} width={w * 0.32} height={h} fill={side} />
      <Path d={`M${x - 2} ${y - h}H${x + w + 2}V${y - h - 4.5}H${x - 2}Z`} fill={far ? face : c.stoneLight} />
      <Path d={`M${x + w * 0.68} ${y - h}H${x + w + 2}V${y - h - 4.5}H${x + w * 0.68}Z`} fill={side} />
    </G>
  );
}

/** A round roof, its foot on y. */
const Dome = ({ c, x, y, r }: { c: Light; x: number; y: number; r: number }) => (
  <G>
    <Path d={`M${x - r} ${y}C${x - r} ${y - r * 1.25} ${x + r} ${y - r * 1.25} ${x + r} ${y}Z`} fill={c.clay} />
    <Path d={`M${x + r * 0.1} ${y - r * 0.93}C${x + r * 0.66} ${y - r * 0.9} ${x + r} ${y - r * 0.55} ${x + r} ${y}H${x + r * 0.34}C${x + r * 0.5} ${y - r * 0.4} ${x + r * 0.4} ${y - r * 0.75} ${x + r * 0.1} ${y - r * 0.93}Z`} fill={c.clayDark} />
    <Path d={`M${x} ${y - r * 0.9}V${y - r * 1.3}`} stroke={c.clayDark} strokeWidth={2.2} strokeLinecap="round" />
  </G>
);

/** The houses behind the wall and the gate in it, seen from the steps. The middle of the gate's sill is on (0, 0). `lamps`: how many of its windows have somebody in (0 to 1). */
function Houses({ c, lamps, open }: { c: Light; lamps: number; open: boolean }) {
  const all: readonly (readonly [number, number, number?, number?])[] = [[-112, -6], [-97, -8], [-72, -44], [-60, -44], [0, -98, 9, 15], [66, -34], [80, -34], [114, 0], [-72, -22], [66, -14], [101, -2], [0, -76, 7, 10]];
  const many = Math.round(all.length * lamps);
  const awake = all.slice(0, many);
  const asleep = all.slice(many);
  return (
    <G>
      <Cypress c={c} x={-124} y={2} s={0.72} />
      <Cypress c={c} x={42} y={-44} s={0.7} />
      <Palm c={c} x={-36} y={-46} s={0.62} flip />
      <Box c={c} x={-18} y={-50} w={36} h={66} far />
      <Dome c={c} x={0} y={-120} r={16} />
      <Box c={c} x={-88} y={0} w={44} h={62} far />
      <Dome c={c} x={-66} y={-66} r={19} />
      <Box c={c} x={50} y={0} w={46} h={54} far />
      <Box c={c} x={-128} y={14} w={46} h={36} />
      <Box c={c} x={88} y={14} w={42} h={32} />
      <Cypress c={c} x={136} y={16} s={0.66} />
      <Path d={asleep.map(([x, y, w, h]) => pane(x, y, w, h)).join('')} fill={c.hole} opacity={0.8} />
      <Path d={awake.map(([x, y, w, h]) => pane(x, y, w, h)).join('')} fill="#FFCF6E" />
      {/* the wall, its two towers, and the gate */}
      <Path d="M-104 20V-12H-96V-17H-86V-12H-76V-17H-66V-12H-56V-17H-48V20Z" fill={c.stone} />
      <Path d="M104 20V-10H96V-15H86V-10H76V-15H66V-10H56V-15H48V20Z" fill={c.stoneDark} />
      <Path d="M-96 2H-84M-76 9H-62M-70 -3H-58M62 3H76M82 -3H94M84 10H98" stroke={c.stoneDark} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M62 3H76M82 -3H94M84 10H98" stroke={c.stone} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M-34 0V-62H34V0Z" fill={c.wall} />
      <Path d="M-54 0V-74H-30V0ZM30 0V-74H54V0Z" fill={c.wall} />
      <Path d="M-37 0V-74H-30V0ZM44 0V-74H54V0Z" fill={c.wallDark} />
      <Path d="M-57 -74V-82H-51V-78H-45V-82H-39V-78H-33V-82H-27V-74ZM27 -74V-82H33V-78H39V-82H45V-78H51V-82H57V-74Z" fill={c.stoneLight} />
      <Path d="M-31 -62V-67H31V-62Z" fill={c.stoneLight} />
      <Path d={pane(-43.500, -50, 7, 12) + pane(40, -50, 7, 12)} fill={lamps > 0 ? '#FFCF6E' : c.hole} />
      {open ? <Halo c={c} x={0} y={-14} rx={62} ry={50} /> : null}
      <Path d="M-24 0V-30C-24 -56 24 -56 24 -30V0Z" fill={c.stoneDark} />
      <Path d="M-19.500 0V-29C-19.500 -49.500 19.500 -49.500 19.500 -29V0Z" fill={open ? '#FFE3A0' : c.woodDarker} />
      {open ? (
        <>
          <Path d="M-19.500 0V-29C-19.500 -34 -17 -38 -13.500 -40.500V-3ZM19.500 0V-29C19.500 -34 17 -38 13.500 -40.500V-3Z" fill={c.woodDark} />
          <Path d="M-7 0C-5 -14 5 -14 7 0Z" fill={c.warm} opacity={0.7} />
        </>
      ) : (
        <>
          <Path d="M-17 0V-29C-17 -46.500 -1 -46.500 -1 -44V0ZM17 0V-29C17 -46.500 1 -46.500 1 -44V0Z" fill={c.woodDark} />
          <Path d="M-15 -12H-3M-15 -27H-3M3 -12H15M3 -27H15" stroke={c.iron} strokeWidth={2} strokeLinecap="round" />
          <Path d={spot(-4, -19, 1.7) + spot(4, -19, 1.7)} fill={c.iron} />
        </>
      )}
    </G>
  );
}

/** The five steps, the lowest first. They catch the light on top. */
function Steps({ c, f, done }: { c: Light; f: Frame; done: number }) {
  const m = f.w / 2;
  return (
    <G>
      {Array.from({ length: EVENINGS }, (_, i) => EVENINGS - 1 - i).map(i => {
        const [w, y] = [wide(f, i), BASE - i * RISE];
        const top = y - RISE;
        const lit = i < done;
        // (the lamps on both sides of it shine on its front as well)
        const warmed = (stone: string) => (i < done ? mix(stone, c.warm, c.dark ? 0.2 : 0.1) : stone);
        return (
          <G key={i}>
            <Path d={`M${m - w / 2} ${y + 2}V${top + TREAD}H${m + w / 2}V${y + 2}Z`} fill={warmed(i % 2 ? c.stone : mix(c.stone, c.stoneDark, 0.24))} />
            <Path d={`M${m + w * 0.26} ${y + 2}V${top + TREAD}H${m + w / 2}V${y + 2}Z`} fill={warmed(c.stoneDark)} opacity={0.75} />
            <Path d={`M${m - w * 0.3} ${top + 21}H${m - w * 0.12}M${m + w * 0.02} ${top + 30}H${m + w * 0.17}M${m - w * 0.44} ${top + 31}H${m - w * 0.34}`} stroke={c.stoneDark} strokeWidth={1.8} strokeLinecap="round" />
            <Path d={`M${m - w / 2 + 7} ${top}H${m + w / 2 - 7}L${m + w / 2 + 2} ${top + TREAD}V${top + TREAD + 3}H${m - w / 2 - 2}V${top + TREAD}Z`} fill={lit ? mix(c.stoneLight, c.warm, 0.34) : c.stoneLight} />
          </G>
        );
      })}
      <Path d={tufts([[m - wide(f, 0) / 2 - 2, BASE + 4, 1.1], [m + wide(f, 0) / 2 + 3, BASE + 3, 1.2], [m + wide(f, 1) / 2 + 9, BASE - RISE + 3, 1], [m - wide(f, 2) / 2 - 8, BASE - RISE * 2 + 3, 1], [m + wide(f, 3) / 2 + 9, BASE - RISE * 3 + 4, 0.9]])} stroke={c.tuft} strokeWidth={1.9} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** Where the picture ends and the page goes on: long grass, and then the page's own colour. */
function Edge({ w, c, page }: { w: number; c: Light; page: string }) {
  const y = TALL - 20;
  const at = (t: number) => Math.round(w * t);
  const line = (v: number) => `M0 ${v}C${at(0.14)} ${v - 7} ${at(0.26)} ${v + 5} ${at(0.42)} ${v}C${at(0.58)} ${v - 5} ${at(0.7)} ${v + 7} ${at(0.84)} ${v}C${at(0.92)} ${v - 4} ${at(0.96)} ${v - 2} ${w} ${v + 1}`;
  const blades = Array.from({ length: Math.round(w / 13) }, (_, i) => {
    const x = Math.round(5 + i * 13 + ((i * 7) % 5));
    const v = y + Math.round(3 * Math.sin(i * 0.9));
    const h = 8 + ((i * 5) % 7);
    return `M${x} ${v + 3}l${i % 2 ? -2 : 2} ${-h}M${x + 5} ${v + 3}l${i % 3 ? 2.5 : 0} ${Math.round(-h * 0.7)}`;
  }).join('');
  const dark = mix(c.fields[7], c.leafDark, 0.55);
  return (
    <G>
      <Path d={blades} stroke={dark} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d={`${line(y)}V${TALL + 2}H0Z`} fill={dark} />
      <Path d={`${line(y + 6)}V${TALL + 2}H0Z`} fill={page} />
    </G>
  );
}

/** All of the picture. */
export const TownArt = memo(function TownArt({ frame: f, light: c, steps, page, from, lit, still = true }: { frame: Frame; light: Light; steps: number; page: string; from: Side; lit: boolean; still?: boolean }) {
  const { w } = f;
  const m = w / 2;
  const k = Math.min(1.25, Math.max(0.84, w / 390));
  const at = (t: number) => Math.round(w * t);
  const road = useMemo(() => {
    const mid = toSteps(f, from);
    const own = [mid[0], -7, ...mid];
    const path = widen(own, f.half, 77);
    return { d: shapeOf(path.left, path.right), worn: shapeOf(path.worn.left, path.worn.right), trail: stitches(own) };
  }, [f, from]);
  const [edge, face, worn] = lit ? [c.litEdge, c.litRoad, c.litLight] : [c.roadEdge, c.road, c.roadLight];
  const hill = `M0 ${GATE + 88}C${at(0.07)} ${GATE + 40} ${at(0.2)} ${GATE - 2} ${at(0.36)} ${GATE + 1}H${at(0.64)}C${at(0.8)} ${GATE - 2} ${at(0.93)} ${GATE + 36} ${w} ${GATE + 78}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: 'absolute', left: 0, top: 0, width: w, height: 20, backgroundColor: c.fields[6] }} />
      <Svg width={w} height={TALL + ROLL} viewBox={`0 ${-ROLL} ${w} ${TALL + ROLL}`} style={{ position: 'absolute', left: 0, top: -ROLL }}>
        <G transform={`translate(0 ${-ROLL + 4})`}>
          <Path d={`${rolling(w, 8)}V${TALL}H0Z`} fill={c.fields[5]} />
          <Path d={rolling(w, 8)} stroke={mix(c.fields[6], '#FFFFFF', c.lip)} strokeWidth={2.6} fill="none" opacity={0.75} />
        </G>
        <Path d={tufts([[at(0.3), 34], [at(0.62), 24], [at(0.8), 50], [at(0.93), 92], [at(0.44), 20]])} stroke={c.tuft} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        <G transform={`translate(${m} ${GATE}) scale(${k})`}>
          <Houses c={c} lamps={steps >= EVENINGS ? 1 : c.dark || c.part === 'evening' ? 0.3 + steps * 0.12 : steps * 0.16} open={steps >= EVENINGS} />
        </G>
        <Path d={`${hill}V${TALL}H0Z`} fill={c.fields[7]} />
        <Path d={hill} stroke={mix(c.fields[5], '#FFFFFF', c.lip)} strokeWidth={2.6} fill="none" opacity={0.7} />
        <Olive c={c} x={at(0.92)} y={GATE + 92} s={0.84} />
        <Olive c={c} x={at(0.985)} y={GATE + 128} s={0.72} />
        <Bush c={c} x={at(0.83)} y={GATE + 150} s={0.8} />
        <Path d={`M${at(0.79)} ${GATE + 66}C${at(0.86)} ${GATE + 58} ${at(0.94)} ${GATE + 66} ${w} ${GATE + 82}M${at(0.84)} ${GATE + 112}C${at(0.9)} ${GATE + 106} ${at(0.96)} ${GATE + 112} ${w} ${GATE + 122}`} stroke={c.stoneDark} strokeWidth={4} strokeLinecap="round" strokeDasharray="7 3" fill="none" opacity={0.7} />
        <Sheep c={c} x={at(0.9)} y={BASE + 4} s={0.96} asleep={c.part === 'night'} />
        <Path d={tufts([[at(0.05), GATE + 130], [at(0.3), BASE + 44, 1.1], [at(0.75), BASE + 30, 1.2], [at(0.2), GATE + 110], [at(0.95), BASE + 36, 1.2], [at(0.06), BASE + 30, 1.2]])} stroke={c.tuft} strokeWidth={1.9} strokeLinecap="round" fill="none" />
        <Path d={road.d} fill={edge} stroke={edge} strokeWidth={1.6} strokeLinejoin="round" transform="translate(1.4 3)" />
        <Ellipse cx={m} cy={WAITS - 3} rx={54} ry={16} fill={edge} transform="translate(1.4 3)" />
        <Path d={road.d} fill={face} />
        <Ellipse cx={m} cy={WAITS - 3} rx={54} ry={16} fill={face} />
        <Path d={road.worn} fill={worn} opacity={0.8} />
        <Ellipse cx={m} cy={WAITS - 2} rx={38} ry={9} fill={worn} opacity={0.8} />
        {lit ? <Path d={road.trail} stroke={c.trail} strokeWidth={2.4} strokeLinecap="round" fill="none" /> : null}
        <Steps c={c} f={f} done={steps} />
        <Edge w={w} c={c} page={page} />
      </Svg>
      {Array.from({ length: EVENINGS }, (_, i) => (
        <Lantern key={i} x={m + (i % 2 ? 1 : -1) * (wide(f, i) / 2 - 17)} y={BASE - (i + 1) * RISE + TREAD - 2 - 42 * 0.78} lit={steps > i} light={c} still={still} scale={0.78} />
      ))}
    </View>
  );
});

export function Town({ id = 'town', from, steps, label }: { id?: 'town'; /** The side the road comes down on. */ from: Side; /** Evenings walked, 0 to 5. */ steps: number; /** The picture in words. */ label: string }) {
  const { frame, light, walked, still } = useRoad();
  const { theme } = useTheme();
  const { w, pal } = frame;
  const far = useMemo(() => {
    if (steps >= EVENINGS) return (toGate(frame, TALL, from).length / 2 - 1) * STEP;
    return (toSteps(frame, from).length / 2 - 1) * STEP + WAITS - level(steps);
  }, [frame, from, steps]);
  const slip = useMemo<Spot['slip']>(() => {
    const long = Math.min(270, w * 0.72);
    return { x: w / 2 - long / 2, y: level(steps) - pal * 0.82, w: long, to: 'below', end: 'middle', tail: w / 2 + (steps >= EVENINGS ? ASIDE : 0), brief: true };
  }, [w, pal, steps]);
  const { onLayout } = usePlace(id, { side: from, guess: TALL, through: toGate, feet: WAITS, far, slip });
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: w, height: TALL, backgroundColor: theme.bg }} onLayout={onLayout}>
      <Near id="town">
        <TownArt frame={frame} light={light} steps={steps} page={theme.bg} from={from} lit={walked('town')} still={still} />
      </Near>
    </View>
  );
}
