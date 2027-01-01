// Prayer Island from the water, as the light goes: the story's tall stone arches along the back of it on the left, the
// gate with its quiet light in the middle, and the games' little fair on the right. A lamb is rowing over.
//
// Nothing in it moves, on purpose: it is one drawing of some two hundred shapes, and a flame that flickered would have
// the phone paint all of them again thirty times a second.

import React, { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mixColors } from '@/components/saint/theme';

import { BRIGHT, paintFor, type Paint } from '../paint';
import { SceneFrame, type SceneProps } from './Scene';

/** What only this place needs, beside the one box of paint. */
const DAY = {
  ridge: '#A3C0B4',
  ridgeNear: '#86AA9A',
  ridgeFar: '#BDD4D6',
  cypress: '#55806A',
  mist: '#FBFCF7',
  rock: '#8E8790',
  rockLight: '#A9A2A8',
  lawnCool: '#A9C19E',
  lawnWarm: '#D6D89C',
  tuft: '#8CA364',
  // the gate, which is older than the rest: plum stone, and doors of dark wood
  gate: '#8A81A3',
  gateShade: '#6F6789',
  gateLight: '#A79FBD',
  door: '#5E4A5C',
  doorShade: '#4A394A',
  quiet: '#FFFDF2',
  deep: '#46587A',
  wool: '#FFFBF2',
  low: '#FFDDA8',
  lowFar: '#FCE9CC',
  cloudShade: '#DDEAEC',
};
const NIGHT: typeof DAY = {
  ridge: '#1F3252',
  ridgeNear: '#182843',
  ridgeFar: '#2C4069',
  cypress: '#122238',
  mist: '#9DB2DA',
  rock: '#19233E',
  rockLight: '#2A3658',
  lawnCool: '#22405A',
  lawnWarm: '#40604F',
  tuft: '#3D6670',
  gate: '#554C78',
  gateShade: '#3A335A',
  gateLight: '#7A70A2',
  door: '#3E2C3A',
  doorShade: '#2C1F2B',
  quiet: '#FBF3DC',
  deep: '#111A33',
  wool: '#EFE8DA',
  low: '#B56C74',
  lowFar: '#5D4880',
  cloudShade: '#22325A',
};
type Own = typeof DAY;
/** `id`: what the colours of this drawing are called, since two of them can be on screen at once. */
type Look = { id: string; p: Paint; o: Own; dark: boolean; won: boolean };
const look = (id: string, dark: boolean, won = false): Look => ({ id, p: paintFor(dark), o: dark ? NIGHT : DAY, dark, won });

const r1 = (n: number) => Math.round(n * 10) / 10;
const dot = (x: number, y: number, r: number, ry = r) => `M${r1(x - r)} ${r1(y)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0`;
/** Short strokes of light on the water: [x, y, how long]. */
const strokes = (list: readonly (readonly [number, number, number])[]) => list.map(([x, y, w]) => `M${x - w / 2} ${y}h${w}`).join('');
/** A line of gentle waves from one side to the other, `len` long and `up` high. */
function waves(y: number, len: number, up: number, from: number): string {
  let d = `M${-from} ${y}`;
  for (let x = -from; x < 400; x += len) d += `q${len / 4} ${-up} ${len / 2} 0t${len / 2} 0`;
  return d;
}

/** The front edge of the lawn: half an ellipse, from one end of the island to the other. */
const LEFT = 10;
const RIGHT = 392;
const edge = (x: number) => -22 + 27 * Math.sqrt(Math.max(0, 1 - ((x - (LEFT + RIGHT) / 2) / ((RIGHT - LEFT) / 2)) ** 2));

/** The grass that hangs over the edge, in little scallops, as it does on the real one. */
const FRINGE = (() => {
  let d = '';
  let x = LEFT + 3;
  for (let i = 0; x < RIGHT - 8; i++) {
    const w = [9, 7, 10, 8, 6.500][i % 5];
    const to = Math.min(x + w, RIGHT - 3);
    const down = [5, 3.600, 4.600, 5.600, 3.400][(i * 3) % 5];
    d += `M${r1(x - 0.800)} ${r1(edge(x) - 2)}V${r1(edge(x) + 0.500)}Q${r1((x + to) / 2)} ${r1(edge((x + to) / 2) + down * 1.900)} ${r1(to + 0.800)} ${r1(edge(to) + 0.500)}V${r1(edge(to) - 2)}Z`;
    x = to;
  }
  return d;
})();

/** Where two poles hold a string, and how far it hangs down: the line, and a point a share of the way along it. */
type Hung = { x0: number; y0: number; x1: number; y1: number; sag: number };
const hang = ({ x0, y0, x1, y1, sag }: Hung) => `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`;
const along = ({ x0, y0, x1, y1, sag }: Hung, t: number): [number, number] => {
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2 + sag * 2];
  return [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];
};
const bulbs = (h: Hung, n: number, r: number) => Array.from({ length: n }, (_, i) => along(h, (i + 1) / (n + 1))).map(([x, y]) => dot(x, y + r, r)).join('');
/** One of the story's arches, standing on (x, y). `s` 1 is 62 tall. The smaller it is, the farther off in the haze. */
function StoneArch({ x, y, s, color, k }: { x: number; y: number; s: number; color: string; k: Look }) {
  const { p, o, dark } = k;
  const haze = (c: string) => mixColors(c, o.ridge, Math.max(0, (1 - s) * (dark ? 0.9 : 0.7)));
  const stone = haze(p.stone);
  const shade = haze(p.stoneShade);
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Ellipse cx={2} cy={4} rx={28} ry={6} fill={color} opacity={dark ? 0.42 : 0.34} />
      <Path d="M-9.500 0V-43A9.500 9.500 0 0 1 9.500 -43V0Z" fill={mixColors(color, o.deep, dark ? 0.55 : 0.36)} />
      <Ellipse cx={0} cy={-25} rx={7.400} ry={21} fill={dark ? color : mixColors(color, '#FFF6E0', 0.2)} />
      <Ellipse cx={0} cy={-25} rx={4} ry={15} fill={mixColors(color, '#FFF6E0', dark ? 0.62 : 0.76)} />
      <Path d="M-15 0V-44A15 15 0 0 1 15 -44V0H9V-43A9 9 0 0 0 -9 -43V0Z" fill={stone} />
      <Path d="M15 0V-44A15 15 0 0 0 4.600 -58.200L2.800 -51.500A9 9 0 0 1 9 -43V0Z" fill={shade} />
      <Path d="M-16.500 -46H-8.500V-43.500H-16.500ZM-17 -3.500H-8V0H-17ZM-2.700 -60.500H2.700L1.900 -51.500H-1.900Z" fill={stone} stroke={stone} strokeWidth={1.200} strokeLinejoin="round" />
      <Path d="M8.500 -46H16.500V-43.500H8.500ZM8 -3.500H17V0H8Z" fill={shade} stroke={shade} strokeWidth={1.200} strokeLinejoin="round" />
    </G>
  );
}

/** A game's arch at the fair, standing on (x, y): warm wood with the light on inside, and a board at its foot. */
function WoodArch({ x, y, s = 1, color, k }: { x: number; y: number; s?: number; color: string; k: Look }) {
  const { p } = k;
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-10 0V-19A10 10 0 0 1 10 -19V0Z" fill={mixColors(color, '#FFF3D6', 0.66)} />
      <Path d="M-9.600 -21.500L-6.600 -14.500L-4.600 -26.600ZM4.600 -26.600L6.600 -14.500L9.600 -21.500Z" fill={color} stroke={color} strokeWidth={1} strokeLinejoin="round" />
      <Path d="M-3.800 -27H3.800L0 -19.500Z" fill={BRIGHT.cream} stroke={BRIGHT.cream} strokeWidth={1} strokeLinejoin="round" />
      <Path d="M-11.500 0V-19A11.500 11.500 0 0 1 11.500 -19V0" stroke={p.wood} strokeWidth={4} fill="none" />
      <Path d="M-12.700 -2V-19A12.700 12.700 0 0 1 1 -31.600" stroke={p.woodLight} strokeWidth={1.400} strokeLinecap="round" fill="none" />
      <Path d="M12.700 -2V-19A12.700 12.700 0 0 0 7 -29.600" stroke={p.woodShade} strokeWidth={1.400} strokeLinecap="round" fill="none" />
      <Rect x={-16} y={-3} width={32} height={8} rx={2.400} fill={p.woodShade} />
      <Rect x={-16} y={-3.500} width={32} height={6.600} rx={2.400} fill={p.board} />
    </G>
  );
}

/** A round striped tent with a pennant on top. */
function Tent({ x, y, s = 1, color, k }: { x: number; y: number; s?: number; color: string; k: Look }) {
  const { p, dark } = k;
  const shade = dark ? '#1F1A3A' : '#6B4423';
  const cream = dark ? '#E4D9C2' : BRIGHT.cream;
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-21 0L-18 -20H18L21 0Z" fill={cream} />
      <Path d="M-14.500 0L-12.500 -20H-7L-8 0ZM8 0L7 -20H12.500L14.500 0Z" fill={color} />
      <Path d="M-4.500 0C-4 -8 -2 -13 0 -17C2 -13 4 -8 4.500 0Z" fill={dark ? '#FFCF6E' : p.hole} />
      <Path d="M12 0L10.500 -20H18L21 0Z" fill={shade} opacity={dark ? 0.35 : 0.26} />
      <Path d="M-23 -19C-13 -24 -4 -32 0 -43C4 -32 13 -24 23 -19Z" fill={color} />
      <Path d="M-13 -19C-7 -25 -2 -33 0 -43C2 -33 7 -25 13 -19Z" fill={cream} />
      <Path d="M-5 -19C-2.500 -26 -1 -34 0 -43C1 -34 2.500 -26 5 -19Z" fill={color} />
      <Path d="M5 -19C2.500 -27 1 -35 0 -43C4 -32 13 -24 23 -19Z" fill={shade} opacity={dark ? 0.35 : 0.26} />
      <Path d="M-23 -19a3.800 3.800 0 0 0 7.600 0a3.800 3.800 0 0 0 7.600 0a3.800 3.800 0 0 0 7.600 0a3.800 3.800 0 0 0 7.600 0a3.800 3.800 0 0 0 7.600 0a3.800 3.800 0 0 0 7.600 0Z" fill={color} />
      <Path d="M0 -42V-54" stroke={p.trunk} strokeWidth={1.400} strokeLinecap="round" />
      <Path d="M0.500 -54L10 -51L0.500 -47.500Z" fill={BRIGHT.gold} />
    </G>
  );
}

/** The gate at the top of the path, a little open. What is behind it is light. */
function Gate({ x, y, k }: { x: number; y: number; k: Look }) {
  const { p, o, won } = k;
  // how far the two doors are from each other, at the top and at the foot
  const [at, by] = won ? [7, 7.600] : [2.400, 1.700];
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M-27 4.500H27V7.500H-27ZM-23.500 1.500H23.500V4.800H-23.500Z" fill={p.stone} stroke={p.stone} strokeWidth={1} strokeLinejoin="round" />
      <Path d="M-16 0V-50C-16 -66 -8 -75 0 -75C8 -75 16 -66 16 -50V0Z" fill={o.gate} />
      <Path d="M16 0V-50C16 -66 8 -75 0 -75C7 -70 11 -62 11 -50V0Z" fill={o.gateShade} />
      <Path d="M-10.500 0V-46C-10.500 -56 -5 -62 0 -62C5 -62 10.500 -56 10.500 -46V0Z" fill={o.quiet} />
      <Path d={`M-10.500 0V-46C-10.500 -54 -7 -59.500 ${-at} -61.400L${-by} -2.500Z`} fill={o.door} />
      <Path d={`M10.500 0V-46C10.500 -54 7 -59.500 ${at} -61.400L${by} -2.500Z`} fill={o.doorShade} />
      <Path d="M-10.800 -2V-46C-10.800 -56.500 -5.500 -62.600 0 -62.600C5.500 -62.600 10.800 -56.500 10.800 -46V-2" stroke={o.gateLight} strokeWidth={1.500} fill="none" />
      <Path d="M-22 1.500V-46H-15V1.500ZM-23 -49H-14V-45.500H-23Z" fill={o.gate} stroke={o.gate} strokeWidth={1} strokeLinejoin="round" />
      <Path d="M22 1.500V-46H15V1.500ZM23 -49H14V-45.500H23Z" fill={o.gateShade} stroke={o.gateShade} strokeWidth={1} strokeLinejoin="round" />
      <Circle cx={-18.5} cy={-52.5} r={3} fill={o.gateLight} />
      <Circle cx={18.5} cy={-52.5} r={3} fill={o.gateShade} />
      <Path d="M-20.5 -1V-43M-12.5 -62C-9.5 -69 -5 -73 0 -73.5" stroke={o.gateLight} strokeWidth={1.3} strokeLinecap="round" fill="none" />
      <Path d={dot(0, -68.500, 1.900)} fill={o.quiet} />
    </G>
  );
}

/** A lamp on a post. */
function Lamp({ x, y, s = 1, k }: { x: number; y: number; s?: number; k: Look }) {
  const { p, dark } = k;
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M0 0V-25" stroke={p.trunkShade} strokeWidth={1.800} strokeLinecap="round" />
      {dark ? <Circle cx={0} cy={-28} r={8} fill={BRIGHT.gold} opacity={0.22} /> : null}
      <Path d="M-3.400 -24.500L-2.800 -31.500H2.800L3.400 -24.500Z" fill={dark ? '#FFD98A' : '#FBEBC0'} />
      <Path d="M-4.400 -31.200L0 -34.800L4.400 -31.200ZM-4 -25H4V-23.600H-4Z" fill={p.trunkShade} />
    </G>
  );
}

const cypress = (x: number, y: number, h: number) => `M${x} ${y}C${x - h * 0.190} ${y - h * 0.200} ${x - h * 0.150} ${y - h * 0.700} ${x} ${y - h}C${x + h * 0.150} ${y - h * 0.700} ${x + h * 0.190} ${y - h * 0.200} ${x} ${y}Z`;
const pine = (x: number, y: number, h: number) => `M${x} ${y - h}L${x - h * 0.240} ${y - h * 0.500}H${x - h * 0.120}L${x - h * 0.330} ${y}H${x + h * 0.330}L${x + h * 0.120} ${y - h * 0.500}H${x + h * 0.240}Z`;
const bush = (x: number, y: number, r: number) => `M${x - r * 1.500} ${y}C${x - r * 2} ${y - r} ${x - r} ${y - r * 1.500} ${x - r * 0.600} ${y - r * 1.200}C${x - r * 0.400} ${y - r * 2} ${x + r * 0.600} ${y - r * 2} ${x + r * 0.700} ${y - r * 1.200}C${x + r * 1.200} ${y - r * 1.500} ${x + r * 2} ${y - r} ${x + r * 1.500} ${y}Z`;

/** The lamb in its boat, seen from behind the boat: it sits with its back to where it is going, as rowers do. */
function Rower({ x, y, s = 1, k }: { x: number; y: number; s?: number; k: Look }) {
  const { p, o } = k;
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      {/* the far end of the boat */}
      <Path d="M-27 -11C-24 -22 -10 -28 0 -29C10 -28 24 -22 27 -11Z" fill={p.woodLine} />
      <Path d="M-27 -11C-24 -22 -10 -28 0 -29C10 -28 24 -22 27 -11" stroke={p.woodLight} strokeWidth={3} fill="none" />
      {/* the lamb */}
      <G transform="translate(0 -32) scale(0.330) translate(-100 -118)">
        <G fill={o.wool}>
          <Circle cx={66} cy={122} r={26} />
          <Circle cx={100} cy={114} r={34} />
          <Circle cx={134} cy={122} r={26} />
          <Circle cx={82} cy={142} r={24} />
          <Circle cx={118} cy={142} r={24} />
        </G>
        <Ellipse cx={72} cy={80} rx={14} ry={7} fill="#E9D3BA" transform="rotate(-22 72 80)" />
        <Ellipse cx={128} cy={80} rx={14} ry={7} fill="#E9D3BA" transform="rotate(22 128 80)" />
        <Ellipse cx={100} cy={88} rx={25} ry={23} fill="#F1E2CC" />
        <G fill={o.wool}>
          <Circle cx={90} cy={66} r={9} />
          <Circle cx={100} cy={62} r={10} />
          <Circle cx={110} cy={66} r={9} />
        </G>
        <Circle cx={91} cy={88} r={4.400} fill={BRIGHT.ink} />
        <Circle cx={109} cy={88} r={4.400} fill={BRIGHT.ink} />
        <Circle cx={84} cy={98} r={4.500} fill={BRIGHT.coral} opacity={0.600} />
        <Circle cx={116} cy={98} r={4.500} fill={BRIGHT.coral} opacity={0.600} />
        <Path d="M96 99Q100 103 104 99" stroke={BRIGHT.ink} strokeWidth={2.400} fill="none" strokeLinecap="round" />
      </G>
      {/* the oars */}
      <Path d="M-7 -17L-44 1M7 -17L44 1" stroke={p.woodLight} strokeWidth={2.400} strokeLinecap="round" />
      <Path d="M-42 -2.500L-54 2.500C-57 4.500 -55 8 -51.500 7L-39.500 1.500ZM42 -2.500L54 2.500C57 4.500 55 8 51.500 7L39.500 1.500Z" fill={p.woodLight} />
      <Path d="M-10.5 -17.5L-6 -19M10.5 -17.5L6 -19" stroke={BRIGHT.hoof} strokeWidth={4} strokeLinecap="round" />
      {/* the near end */}
      <Path d="M-28 -12C-28 4 -16 11 0 11C16 11 28 4 28 -12C14 -8 -14 -8 -28 -12Z" fill={p.wood} />
      <Path d="M28 -12C28 4 16 11 0 11C10 8 16 0 17 -10C21 -10.500 25 -11 28 -12Z" fill={p.woodShade} />
      <Path d="M-26 -3C-14 1 14 1 26 -3" stroke={p.woodLine} strokeWidth={1.400} fill="none" opacity={0.600} />
      <Path d="M-28 -12C-14 -8 14 -8 28 -12" stroke={p.woodLight} strokeWidth={3.400} strokeLinecap="round" fill="none" />
      <Path d="M-34 8.5C-22 13.5 22 13.5 34 8.5M-42 14.5C-50 17 -60 18.500 -72 18.5M-24 18.5C-36 22 -50 24 -64 24" stroke={p.foam} strokeWidth={1.7} strokeLinecap="round" fill="none" opacity={0.7} />
    </G>
  );
}

const LIGHTS_A: Hung = { x0: 239, y0: -50, x1: 308, y1: -61, sag: 8 };
const LIGHTS_B: Hung = { x0: 308, y0: -61, x1: 380, y1: -46, sag: 8 };

/** A small friend by the fire, sitting with its back to us. */
function Friend({ x, y, kind, k }: { x: number; y: number; kind: 'lion' | 'rabbit' | 'dove'; k: Look }) {
  const { o } = k;
  const g = `translate(${x} ${y})`;
  if (kind === 'lion') {
    return (
      <G transform={g}>
        <Path d="M-6 1C-7.500 -5 -4.500 -9.500 0 -9.500C4.500 -9.500 7.500 -5 6 1Z" fill="#EDB565" />
        <Path d={dot(0, -13, 6.800)} fill="#C77A35" />
        <Path d={dot(-4.400, -17.600, 1.900) + dot(4.400, -17.600, 1.900)} fill="#EDB565" />
        <Path d="M5 0C9 0 10 -3 8.600 -6" stroke="#EDB565" strokeWidth={1.600} strokeLinecap="round" fill="none" />
      </G>
    );
  }
  if (kind === 'rabbit') {
    return (
      <G transform={g}>
        <Path d="M-2.800 -12C-6 -18 -4.800 -22 -3.200 -22C-1.400 -22 -0.800 -17 -0.600 -12ZM2.800 -12C6 -18 4.800 -22 3.200 -22C1.400 -22 0.800 -17 0.600 -12Z" fill="#B9AFA6" />
        <Path d="M-5 1C-6.400 -4 -4 -8 0 -8C4 -8 6.400 -4 5 1Z" fill="#CFC6BC" />
        <Path d={dot(0, -10.500, 4.800)} fill="#CFC6BC" />
        <Path d={dot(0, -1.200, 2)} fill={o.wool} />
      </G>
    );
  }
  return (
    <G transform={g}>
      <Path d="M-6 1C-8 -5 -5 -10 0 -10C5 -10 8 -5 6 1C3 2.500 -3 2.500 -6 1Z" fill={o.wool} />
      <Path d={dot(0, -11, 4.400)} fill={o.wool} />
      <Path d="M6 1C8 -5 5 -10 0 -10C3 -7 3.500 -3 2 1.800C3.500 1.800 5 1.500 6 1Z" fill="#DED7CA" />
    </G>
  );
}

/** A cloud with a flat foot, 100 wide and 26 tall, moved and stretched. */
function lowCloud(x: number, y: number, sx: number, sy: number): string {
  const at = (a: number, b: number) => `${r1(x + a * sx)} ${r1(y + b * sy)}`;
  return `M${at(6, 26)}C${at(-4, 26)} ${at(-2, 15)} ${at(8, 15)}C${at(10, 8)} ${at(22, 6)} ${at(28, 12)}C${at(34, 1)} ${at(54, 0)} ${at(60, 10)}C${at(68, 5)} ${at(80, 8)} ${at(80, 16)}C${at(92, 13)} ${at(104, 18)} ${at(96, 26)}Z`;
}

/** Tufts of grass: three blades each. */
const tuft = (x: number, y: number, h: number) => `M${x - h * 0.45} ${y}l${r1(-h * 0.25)} ${r1(-h * 0.7)}M${x} ${y}v${-h}M${x + h * 0.45} ${y}l${r1(h * 0.3)} ${r1(-h * 0.65)}`;

function Island({ k }: { k: Look }) {
  const { p, o, dark } = k;
  return (
    <>
      {/* the ridge behind */}
      <Path d={[pine(188, -68, 22), pine(229, -68, 30), pine(244, -64, 22), pine(290, -58, 22), pine(312, -58, 32), pine(326, -56, 24), pine(366, -46, 22)].join('')} fill={o.ridge} stroke={o.ridge} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M10 -22C20 -34 40 -50 66 -57C84 -62 96 -60 112 -66C134 -75 156 -76 178 -74C200 -72 226 -74 246 -67C276 -58 300 -62 326 -60C352 -56 384 -44 392 -22Z" fill={o.ridge} />
      <Path d="M10 -22C22 -32 44 -40 72 -46C104 -54 130 -50 160 -58C176 -62 190 -60 206 -56V-26H14Z" fill={o.ridgeNear} />
      {/* cloud, lying low behind the arches */}
      <Path d={lowCloud(-16, -62, 1.5, 0.95) + lowCloud(84, -69, 1.05, 0.8)} fill={o.mist} opacity={dark ? 0.13 : 0.6} />
      <Path d={lowCloud(20, -50, 1.3, 0.7) + lowCloud(112, -60, 0.95, 0.6)} fill={o.mist} opacity={dark ? 0.13 : 0.55} />
      {/* rock, earth and lawn */}
      <Path d="M8 -18C2 -14 2 -4 10 -1C50 16 120 25 200 25C282 25 350 16 390 0C398 -4 398 -14 393 -18Z" fill={o.rock} />
      <Path d="M10 -22C8 -16 9 -11 15 -7C56 9 124 15 200 15C280 15 346 8 387 -7C393 -11 394 -16 392 -22Z" fill={p.soil} />
      <Path d={[[24, -3], [58, 5], [98, 10], [136, 12], [172, 13], [242, 13], [284, 11], [326, 8], [362, 2]].map(([x, y], i) => dot(x, y, i % 2 ? 3.4 : 4.6, i % 2 ? 1.5 : 2)).join('')} fill={p.soilShade} />
      <Path d={`M${LEFT} -22A191 27 0 0 0 ${RIGHT} -22C392 -36 330 -48 207 -56C110 -52 ${LEFT} -38 ${LEFT} -22Z`} fill={p.grass} />
      <Path d={`M${LEFT} -22A191 27 0 0 0 170 4.600C180 -10 188 -30 186 -55C104 -51 ${LEFT} -38 ${LEFT} -22Z`} fill={o.lawnCool} />
      <Path d={`M232 4.600A191 27 0 0 0 ${RIGHT} -22C392 -35 340 -46 238 -54C250 -34 248 -12 232 4.600Z`} fill={o.lawnWarm} />
      <Path d={FRINGE} fill={p.grassNear} />
      <Path d={[[34, -12, 4], [50, -9, 5], [70, -9, 4], [86, -5, 5], [108, -12, 4], [128, -2, 5], [150, -8, 4], [172, -4, 5], [178, -15, 4], [236, -12, 4], [246, -18, 4], [378, -17, 4]].map(([x, y, h]) => tuft(x, y, h)).join('')} stroke={o.tuft} strokeWidth={1.1} strokeLinecap="round" fill="none" />
      {/* stepping stones along the arches */}
      <Path d={[[184, -25, 4.600, 1.700], [168, -24.500, 4.400, 1.600], [152, -24.500, 4.200, 1.500], [136, -24, 4, 1.500], [119, -23, 3.800, 1.400], [103, -21.500, 3.400, 1.300], [88, -20, 3.200, 1.200], [74, -18.500, 3, 1.100], [61, -17, 2.800, 1]].map(([x, y, a, b]) => dot(x, y, a, b)).join('')} fill={p.stone} opacity={0.700} />
      {/* the story's side */}
      <StoneArch x={42} y={-25} s={0.46} color="#8E6BB8" k={k} />
      <StoneArch x={64} y={-29} s={0.56} color="#C2455F" k={k} />
      <StoneArch x={92} y={-33} s={0.69} color="#5FA45A" k={k} />
      <StoneArch x={126} y={-36} s={0.84} color="#3F8FC0" k={k} />
      <StoneArch x={166} y={-38} s={1} color="#E0A03C" k={k} />
      <Path d={[cypress(23, -22, 24), cypress(78, -31, 28), cypress(146, -36, 38)].join('')} fill={o.cypress} stroke={o.cypress} strokeWidth={1.6} strokeLinejoin="round" />
      <Gate x={208} y={-37} k={k} />
      {/* the fair */}
      <Path d={[bush(306, -30, 8), bush(376, -18, 6)].join('')} fill={p.leaf} />
      <Path d={cypress(387, -17, 28)} fill={p.leafShade} stroke={p.leafShade} strokeWidth={1.6} strokeLinejoin="round" />
      <Tent x={270} y={-23} s={1.02} color={BRIGHT.red} k={k} />
      <Tent x={346} y={-24} s={0.84} color="#4B9BC4" k={k} />
      <WoodArch x={308} y={-22} s={0.8} color="#C2607E" k={k} />
      <Path d="M239 -2V-51M308 -50V-62M380 -13V-47" stroke={p.woodShade} strokeWidth={2} strokeLinecap="round" />
      <Path d={hang(LIGHTS_A) + hang(LIGHTS_B)} stroke={p.woodLine} strokeWidth={0.900} fill="none" />
      <Path d={bulbs(LIGHTS_A, 9, 1.800) + bulbs(LIGHTS_B, 9, 1.700)} fill={dark ? '#FFDB8C' : '#FFF0C0'} />
      {/* the fire, and who is sitting by it */}
      <Ellipse cx={326} cy={-6} rx={96} ry={62} fill={`url(#${k.id}-fire)`} />
      <G transform="translate(325 -6)">
        <Ellipse cx={0} cy={1} rx={12} ry={3} fill={p.shadow} />
        <Path d="M-8 1L7 -3M8 1L-7 -3" stroke={p.woodShade} strokeWidth={3} strokeLinecap="round" />
        <Path d="M0 0C-7 -1 -7 -8 -3.500 -12C-3.500 -9 -1.500 -8 -0.800 -10C0.500 -14 -1.500 -17 1 -21C4 -16 7.500 -12 6.500 -6C6 -1.500 3.500 0 0 0Z" fill="#E8873A" />
        <Path d="M0 0C-4 -1 -4 -5.500 -1.500 -9C-1 -6 1 -6 1 -8.500C3.500 -6 5 -3 3.800 -1.200C3 0 1.500 0 0 0Z" fill={BRIGHT.gold} />
      </G>
      <Friend x={309.500} y={-1} kind="rabbit" k={k} />
      <Friend x={341} y={-3} kind="lion" k={k} />
      <WoodArch x={255} y={1} s={1.06} color="#D9A441" k={k} />
      <WoodArch x={289} y={0} color="#4F9C7A" k={k} />
      <WoodArch x={366} y={-9} s={0.88} color="#4B9BC4" k={k} />
      <Lamp x={190} y={-1} s={0.95} k={k} />
      <Lamp x={227} y={-1} s={0.95} k={k} />
    </>
  );
}

/** A long cloud with a flat foot, 100 wide, and the shade along its foot. */
function Cloud({ x, y, s, flat = 1, k }: { x: number; y: number; s: number; flat?: number; k: Look }) {
  const { p, o } = k;
  return (
    <G transform={`translate(${x} ${y}) scale(${s} ${r1(s * flat)})`}>
      <Path d="M6 20C-4 20 -2 9 8 9C10 2 22 0 28 6C34 -5 54 -6 60 4C68 -1 80 2 80 10C92 7 104 12 96 20Z" fill={p.cloud} />
      <Path d="M6 20C-1 20 -2 15 2 12C8 16 16 12 24 14C34 18 46 12 56 15C68 18 78 13 99 15.500C100 17.500 99 20 96 20Z" fill={o.cloudShade} />
    </G>
  );
}

/** Everything, on a board 390 wide. `shore` is how far down the front of the island meets the water. */
function Painting({ height, shore, k }: { height: number; shore: number; k: Look }) {
  const { p, o, dark } = k;
  // (no star at the left below a third of the way down: that is where a page's title stands)
  const sky = (x: number, y: number, r: number) => dot(x, y * shore, r);
  const sun = Math.round(shore * 0.29);
  return (
    <>
      {dark ? <Path d={[sky(150, 0.2, 1.2), sky(188, 0.34, 1), sky(226, 0.14, 1.4), sky(258, 0.28, 1), sky(296, 0.1, 1.2), sky(360, 0.44, 1), sky(374, 0.14, 1.3), sky(100, 0.28, 1), sky(40, 0.16, 1.1), sky(286, 0.42, 1)].join('')} fill={p.star} /> : null}
      <Ellipse cx={318} cy={shore - 52} rx={330} ry={96} fill={`url(#${k.id}-low)`} />
      {dark ? null : <Circle cx={322} cy={sun} r={27} fill={p.light} opacity={0.3} />}
      {dark ? <Path transform={`translate(322 ${sun})`} d="M4 -14.500A15 15 0 1 0 13.500 6.500A12.500 12.500 0 0 1 4 -14.500Z" fill={p.light} /> : <Circle cx={322} cy={sun} r={16} fill={p.light} />}
      <G transform={`translate(0 ${shore})`}>
        <Cloud x={236} y={sun + 22 - shore} s={1.1} flat={0.75} k={k} />
        <Cloud x={352} y={-112} s={0.6} flat={0.7} k={k} />
        <Path d="M0 -62C40 -72 64 -76 104 -68C150 -78 220 -72 262 -66C310 -76 350 -70 390 -64V-40H0Z" fill={o.ridgeFar} />
        <Path d={`${waves(-58, 40, 1.5, 8)}V${height}H0Z`} fill={dark ? mixColors(p.waterFar, o.ridgeFar, 0.4) : p.waterFar} />
        <Path d={`${waves(-4, 64, 3, 20)}V${height}H0Z`} fill={p.water} />
        <Path d={`${waves(38, 86, 5, 50)}V${height}H0Z`} fill={p.waterDeep} />
        <Path d={`${waves(86, 128, 7, 70)}V${height}H0Z`} fill={mixColors(p.waterDeep, o.deep, dark ? 0.34 : 0.16)} />
        <Path d={strokes([[262, 74, 26], [284, 80, 14], [34, 84, 22], [330, 104, 30], [306, 110.5, 16], [72, 112, 30], [98, 118.5, 14], [196, 126, 24], [360, 140, 24], [30, 146, 26], [150, 152, 18]])} stroke={p.foam} strokeWidth={1.6} strokeLinecap="round" opacity={dark ? 0.26 : 0.5} />
        <Ellipse cx={201} cy={4} rx={206} ry={29} fill={p.waterDeep} opacity={0.5} />
        <Island k={k} />
        {/* stones in the shallows */}
        <Path d="M-4 8C-4 1 6 -2 12 2C18 3 20 7 19 10ZM26 15C26 11 33 10 36 15Z" fill={o.rock} />
        <Path d="M-3 6C-2 1 6 -2 11 1.500C9 4 2 4 -3 6Z" fill={o.rockLight} />
        {/* the jetty, and the gate's light all the way down it */}
        <Path d="M199 8H220L215 34H188Z" fill={p.wood} />
        <Path d="M197.500 14H219M195 20H218M192.500 26H216.800" stroke={p.woodLine} strokeWidth={1.100} opacity={0.700} />
        <Path d="M188 34H215V38H188Z" fill={p.woodShade} />
        <Path d="M189.500 30V44M213.500 30V44M198.500 7V14M220.500 7V16" stroke={p.trunk} strokeWidth={3} strokeLinecap="round" />
        <Path d="M206.400 -33H209.600L214 34H190Z" fill={o.quiet} opacity={dark ? 0.2 : 0.4} />
        <Path d="M207.200 -33H208.800L207.500 34H196.500Z" fill={o.quiet} opacity={dark ? 0.3 : 0.5} />
        <Path d={strokes([[200, 46, 20], [194, 52, 26], [186, 58.500, 20], [180, 65, 26]])} stroke={o.quiet} strokeWidth={2} strokeLinecap="round" opacity={dark ? 0.5 : 0.7} />
        <Path d={strokes([[252, 26, 20], [258, 31, 12], [288, 27, 22], [324, 23, 24], [328, 28.500, 34], [322, 34, 24], [330, 39.500, 14], [364, 17, 18], [360, 22, 10]])} stroke={BRIGHT.gold} strokeWidth={1.900} strokeLinecap="round" opacity={dark ? 0.6 : 0.45} />
        <Rower x={112} y={42} s={1.15} k={k} />
      </G>
    </>
  );
}

function Paints({ id, o, dark }: Look) {
  return (
    <Defs>
      <RadialGradient id={`${id}-fire`}>
        <Stop offset="0" stopColor="#F2A93B" stopOpacity={dark ? 0.6 : 0.34} />
        <Stop offset="0.45" stopColor="#F2A93B" stopOpacity={dark ? 0.2 : 0.1} />
        <Stop offset="1" stopColor="#F2A93B" stopOpacity={0} />
      </RadialGradient>
      <RadialGradient id={`${id}-low`}>
        <Stop offset="0" stopColor={o.low} stopOpacity={dark ? 0.62 : 0.95} />
        <Stop offset="0.5" stopColor={o.lowFar} stopOpacity={dark ? 0.4 : 0.6} />
        <Stop offset="1" stopColor={o.lowFar} stopOpacity={0} />
      </RadialGradient>
    </Defs>
  );
}

const SKY_DAY: [string, string] = ['#B8DAE8', '#F8EFDC'];
const SKY_NIGHT: [string, string] = ['#141F3D', '#22305A'];

/** Across the top of a page, melting into it. The boat and the jetty end about 70 below the shore, at 0.6 of `height`. */
export const IslandScene = memo(function IslandScene({ height = 300, mood = 'play' }: SceneProps) {
  return (
    <SceneFrame name="island" height={height} day={SKY_DAY} night={SKY_NIGHT} fade={0.28}>
      {({ dark }) => {
        const k = look('island', dark, mood === 'won');
        return (
          <>
            <Paints {...k} />
            <Painting height={height} shore={Math.round(height * 0.6)} k={k} />
          </>
        );
      }}
    </SceneFrame>
  );
});

/**
 * The same place as a picture by itself, for the card that tells people about it: always in the evening, because that card
 * is dark in every theme. It fills its box to the edges, with water right down to the foot, from 340 x 220 (the picture
 * it was made for) to taller than it is wide.
 */
export const IslandPicture = memo(function IslandPicture({ width = 340, height = Math.round((width * 220) / 340) }: { width?: number; height?: number }) {
  const tall = (390 * height) / width;
  const k = look('islandcard', true);
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width, height, overflow: 'hidden' }}>
      <Svg width={width} height={height} viewBox={`0 0 390 ${tall}`} preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id="islandcard-sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={SKY_NIGHT[0]} />
            <Stop offset="1" stopColor={SKY_NIGHT[1]} />
          </LinearGradient>
        </Defs>
        <Paints {...k} />
        <Rect width={390} height={tall} fill="url(#islandcard-sky)" />
        {/* (a low picture keeps the boat's wake in it, and gives up sky) */}
        <Painting height={tall} shore={Math.round(Math.max(tall * 0.62, Math.min(172, tall - 80)))} k={k} />
      </Svg>
    </View>
  );
});
