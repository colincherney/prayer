'use no memo'; // so LayeredSvg can look inside this art (see svgSplit.ts)

// The collection, what hangs from the beam. (0, 0) is where its cord ends, or the underside of the beam itself for what
// is tied to it from end to end (300 wide and more).

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { put, spot } from '@/games/scenes/brush';

import { markArt } from '../../svgSplit';
import { P } from '../paint';
import type { PieceArt } from './art';
import { Flames, many, soft, Wax } from './b-kit';

const n1 = (v: number) => Math.round(v * 10) / 10;
/** A line that sags from one end of the beam to the other: how far down it is at x, and how it slopes there (in degrees). */
const sag = (half: number, deep: number, top = 3) => ({
  y: (x: number) => top + deep * (1 - (x / half) ** 2),
  turn: (x: number) => (Math.atan((-2 * deep * x) / (half * half)) * 180) / Math.PI,
  d: `M${-half} ${top}Q0 ${top + deep * 2} ${half} ${top}`,
});

/* ------------------------------ the curtain of little lights ------------------------------ */

const WIRE = sag(238, 9, 2);
const BULB = 'M0 -5 C3.4 -2 4 2.6 0 5.400 C-4 2.600 -3.400 -2 0 -5 Z';
const STRINGS = Array.from({ length: 11 }, (_, i) => {
  const x = -225 + i * 45;
  // short in the middle, long at the sides: it has been drawn aside
  const long = Math.round(118 + 205 * Math.pow(Math.abs(x) / 225, 1.25) + (i % 2 ? 0 : 16));
  return { x, top: WIRE.y(x), long, n: Math.floor(long / 30) };
});
const STRING_LINES = STRINGS.map(s => `M${s.x} ${n1(s.top)}q3 ${n1(s.long / 4)} 0 ${n1(s.long / 2)}t0 ${n1(s.long / 2 - 4)}`).join('');
const BULBS = STRINGS.flatMap((s, i) => Array.from({ length: s.n }, (_, k) => {
  const t = (k + (i % 2 ? 0.7 : 1)) / s.n;
  const bend = Math.sin(Math.PI * 2 * t) * 1.5;
  return [s.x + bend + (k % 2 ? 3.6 : -3.6), n1(s.top + t * s.long), k % 2 ? -22 : 22] as const;
}));
const BULBS_LIT = many(BULB, BULBS.map(([x, y, turn]) => [x, y, turn, 1.25]));
/** The fitting of each, up to its string. */
const BULB_CAPS = many('M-1.8 -4.4 L-1.4 -9.4 L1.4 -9.4 L1.8 -4.4 Z', BULBS.map(([x, y, turn]) => [x, y, turn, 1]));
const BULB_HEARTS = BULBS.map(([x, y]) => spot(x - 0.4, y + 1.2, 2.1, 2.7)).join('');
function FairyCurtain({ lit }: { lit?: boolean }) {
  return (
    <>
      <Path d={STRING_LINES} stroke={P.leafShade} strokeWidth={1.500} strokeLinecap="round" fill="none" opacity={0.85} />
      <Path d={WIRE.d} stroke={P.leafShade} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d={BULB_CAPS} fill={P.leafShade} />
      <Path d={BULBS_LIT} fill={lit ? '#F9C667' : '#D8D2C0'} />
      <Path d={BULB_HEARTS} fill={lit ? '#FFF6D8' : '#F1EDE0'} />
      <Path d="M-238 0 H-226 V9 H-238 Z M226 0 H238 V9 H226 Z M-6 2 H6 V14 H-6 Z" fill={P.brass} />
    </>
  );
}

/* ------------------------------ three paper lanterns ------------------------------ */

type Paper = { paper: string; shade: string; glow: string; heart: string };
function PaperLantern({ x, y, rx, ry, lit, paper, shade, glow, heart }: Paper & { x: number; y: number; rx: number; ry: number; lit?: boolean }) {
  const ribs = [-0.62, -0.25, 0.14, 0.52].map(k => {
    const w = rx * Math.sqrt(1 - k * k) * 0.98;
    return `M${n1(-w)} ${n1(ry * k)}Q0 ${n1(ry * k + ry * 0.26)} ${n1(w)} ${n1(ry * k)}`;
  }).join('');
  return (
    <G transform={`translate(${x} ${y})`}>
      <Ellipse cx={0} cy={0} rx={rx} ry={ry} fill={lit ? glow : paper} />
      <Path d={`M${rx * 0.34} ${-ry * 0.94} A${rx} ${ry} 0 0 1 ${-rx * 0.2} ${ry * 0.98} C${rx * 0.5} ${ry * 0.7} ${rx * 0.72} ${-ry * 0.2} ${rx * 0.34} ${-ry * 0.94} Z`} fill={shade} opacity={lit ? 0.42 : 1} />
      {lit ? <Ellipse cx={-rx * 0.08} cy={ry * 0.1} rx={rx * 0.52} ry={ry * 0.6} fill={heart} /> : null}
      <Path d={ribs} stroke={shade} strokeWidth={1.600} strokeLinecap="round" fill="none" opacity={lit ? 0.7 : 0.9} />
      <Path d={`M${-rx * 0.4} ${-ry - 3} H${rx * 0.4} V${-ry + 4} H${-rx * 0.4} Z M${-rx * 0.34} ${ry - 4} H${rx * 0.34} V${ry + 3} H${-rx * 0.34} Z`} fill={P.walnut} />
    </G>
  );
}
function LanternTrio({ lit }: { lit?: boolean }) {
  return (
    <>
      <Path d="M0 0 L-78 20 M0 0 L78 20 M-74 20 V42 M0 20 V36 M74 20 V34" stroke={P.linenShade} strokeWidth={2} strokeLinecap="round" />
      <Path d="M-88 21 H88" stroke={P.woodShade} strokeWidth={7} strokeLinecap="round" />
      <Path d="M-88 19.700 H88" stroke={P.woodLight} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={0} cy={1} r={3.600} fill={P.brass} />
      <PaperLantern x={-74} y={72} rx={33} ry={28} lit={lit} paper={P.roseLight} shade={P.rose} glow="#F7C09A" heart="#FFE6BC" />
      <PaperLantern x={74} y={66} rx={33} ry={28} lit={lit} paper={P.sageLight} shade={P.sage} glow="#DCD896" heart="#FBF1C2" />
      <PaperLantern x={0} y={75} rx={38} ry={35} lit={lit} paper={P.linen} shade={P.linenShade} glow="#FBD58A" heart="#FFF1C9" />
      <Path d="M0 112 V118 M-3.500 120 L-5 133 M0 120 V134 M3.500 120 L5 133" stroke={P.redCloth} strokeWidth={2.400} strokeLinecap="round" />
      <Circle cx={0} cy={118.500} r={3.600} fill={P.redCloth} />
      {/* somebody has painted a fish on this one */}
      <Path d="M-16 84 C-10 77 2 77 8 84 C2 91 -10 91 -16 84 Z M6 84 L15 78.500 V89.500 Z" fill={P.redCloth} opacity={0.72} />
    </>
  );
}

/* ------------------------------ plants in knotted cord ------------------------------ */

const BEAD = 'M0 0 C-5 -2 -7 -7 -4 -10 C-2 -12 0 -10.500 0 -9 C0 -10.500 2 -12 4 -10 C7 -7 5 -2 0 0 Z';
/** A pot in its knotted net: (0, 0) is where it is tied to the bar, `long` how far down the pot's rim is. */
function Net({ long, rx, h, pot, shade, rim }: { long: number; rx: number; h: number; pot: string; shade: string; rim: string }) {
  const foot = long + h;
  return (
    <>
      <Path d={`M${-rx} ${long} L${-rx * 0.72} ${foot - 4} Q${-rx * 0.68} ${foot} ${-rx * 0.5} ${foot} H${rx * 0.5} Q${rx * 0.68} ${foot} ${rx * 0.72} ${foot - 4} L${rx} ${long} Z`} fill={pot} />
      <Path d={`M${rx * 0.42} ${long} H${rx} L${rx * 0.72} ${foot - 4} Q${rx * 0.68} ${foot} ${rx * 0.5} ${foot} H${rx * 0.08} C${rx * 0.42} ${foot - h * 0.3} ${rx * 0.52} ${long + h * 0.3} ${rx * 0.42} ${long} Z`} fill={shade} />
      <Ellipse cx={0} cy={long} rx={rx} ry={rx * 0.3} fill={rim} />
      <Ellipse cx={0} cy={long} rx={rx * 0.8} ry={rx * 0.21} fill={P.soilShade} />
    </>
  );
}
const Cords = ({ long, rx, h }: { long: number; rx: number; h: number }) => {
  const foot = long + h;
  return (
    <>
      <Path d={`M0 16 C${-rx * 0.5} ${long * 0.5} ${-rx * 1.06} ${long * 0.74} ${-rx * 1.02} ${long + 2} L${-rx * 0.5} ${foot - h * 0.32} L0 ${foot + 7} L${rx * 0.5} ${foot - h * 0.32} L${rx * 1.02} ${long + 2} C${rx * 1.06} ${long * 0.74} ${rx * 0.5} ${long * 0.5} 0 16 M0 ${long + rx * 0.3} L${-rx * 0.5} ${foot - h * 0.32} M0 ${long + rx * 0.3} L${rx * 0.5} ${foot - h * 0.32}`} stroke={P.linen} strokeWidth={2.800} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={`M0 16 V30 M-5 ${foot + 12} L-7 ${foot + 27} M-1.500 ${foot + 12} L-2 ${foot + 29} M2 ${foot + 12} V${foot + 29} M5 ${foot + 12} L7 ${foot + 26}`} stroke={P.linen} strokeWidth={2.600} strokeLinecap="round" />
      <Path d={spot(0, 30, 4.4, 5) + spot(0, foot + 9, 5, 5) + spot(-rx * 0.5, foot - h * 0.32, 3) + spot(rx * 0.5, foot - h * 0.32, 3) + spot(0, long + rx * 0.3, 3)} fill={P.linenShade} />
    </>
  );
};
const HEARTS_L = [[-16, 78, 30], [-20, 90, -24], [-17, 102, 24], [-22, 114, -20], [-19, 126, 20], [-23, 137, -10], [14, 76, -30], [18, 88, 26], [16, 100, -22], [20, 111, 14]] as const;
function Macrame() {
  return (
    <>
      <Path d="M0 0 L-70 20 M0 0 L70 20" stroke={P.linenShade} strokeWidth={2.200} strokeLinecap="round" />
      <Circle cx={0} cy={1} r={3.600} fill={P.brass} />
      <G transform="translate(-54 0)">
        <Path d="M-4 90 C-14 82 -22 92 -19 112 C-17 126 -24 140 -22 150 M6 90 C14 82 20 92 17 106 C15 116 21 122 20 128" stroke={P.leafShade} strokeWidth={2} strokeLinecap="round" fill="none" transform="translate(0 8)" />
        <Net long={100} rx={25} h={36} pot={P.clay} shade={P.clayShade} rim={P.clayLight} />
        <Path d={many(BEAD, [[-12, 99, -50, 1.3], [-2, 100, -8, 1.45], [10, 99, 42, 1.35], [3, 92, 20, 1.2], [-7, 91, -24, 1.2]])} fill={P.leafShade} />
        <Path d={many(BEAD, [[-16, 101, -30, 1.1], [5, 101, 12, 1.3], [15, 101, 50, 1.15], [-5, 101, -20, 1.2]])} fill={P.leaf} />
        <Cords long={100} rx={25} h={36} />
        <Path d={many(BEAD, HEARTS_L.map(([x, y, t]) => [x, y + 34, t, 1]))} fill={P.leaf} />
        <Path d={many(BEAD, HEARTS_L.filter((_, i) => i % 2).map(([x, y, t]) => [x + 3, y + 37, t + 30, 0.9]))} fill={P.leafShade} />
      </G>
      <G transform="translate(52 0)">
        <G transform="translate(0 16)">
          <Path d={FERN_RIBS} stroke={P.leafShade} strokeWidth={2.400} strokeLinecap="round" fill="none" />
          <Path d={FERN} fill={P.leaf} />
          <Path d={FERN_LOW} fill={P.leafShade} />
        </G>
        <Net long={82} rx={25} h={36} pot={P.blue} shade={P.blueShade} rim={P.blueLight} />
        <Path d={many(BEAD, [[-10, 82, -46, 1.2], [0, 83, 0, 1.3], [11, 82, 44, 1.2]])} fill={P.leaf} />
        <Cords long={82} rx={25} h={36} />
      </G>
      <Path d="M-82 20 H82" stroke={P.woodShade} strokeWidth={8} strokeLinecap="round" />
      <Path d="M-82 18.500 H82" stroke={P.woodLight} strokeWidth={4.500} strokeLinecap="round" />
      <Path d="M-58 14 V25 M-54 14 V25 M-50 14 V25 M48 14 V25 M52 14 V25 M56 14 V25" stroke={P.linen} strokeWidth={3} strokeLinecap="round" />
    </>
  );
}
/** Little leaves on both sides of each frond of the fern. */
const FRONDS = [[0, 64, -18, 40, -38, 47], [0, 64, -10, 34, -26, 25], [0, 64, 4, 38, 2, 20], [0, 64, 14, 34, 30, 29], [0, 64, 20, 42, 38, 51]] as const;
const ferns = (way: number) => FRONDS.map(([x0, y0, cx, cy, x1, y1]) => Array.from({ length: 7 }, (_, i) => {
  const t = 0.28 + i * 0.115;
  const u = 1 - t;
  const along = (Math.atan2(2 * u * (cy - y0) + 2 * t * (y1 - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx)) * 180) / Math.PI;
  return put('M0 1.6 C3 3 9 2 12 0 C9 -2.400 3 -2.600 0 -1.600 Z', u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1, along + way * 52, 1 - 0.55 * Math.abs(t - 0.45));
}).join('')).join('');
const FERN_RIBS = FRONDS.map(([x0, y0, cx, cy, x1, y1]) => `M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}`).join('');
const FERN = ferns(-1);
const FERN_LOW = ferns(1);

/* ------------------------------ the chandelier ------------------------------ */

const WHEEL = { y: 116, rx: 98, ry: 31 };
const rim = (x: number, back: boolean) => WHEEL.y + (back ? -1 : 1) * WHEEL.ry * Math.sqrt(1 - (x / WHEEL.rx) ** 2);
const BACK_ROW = [-50, 0, 50];
const FRONT_ROW = [-56, 0, 56];
/** A candle in its little iron dish, standing on the wheel. */
const Stuck = ({ at, y }: { at: readonly number[]; y: number }) => (
  <>
    {at.map(x => <Wax key={x} x={x} y={y - 3} h={19} w={9.500} />)}
    <Path d={at.map(x => `M${x - 9} ${y - 6}H${x + 9}C${x + 8} ${y} ${x + 4} ${y + 2} ${x} ${y + 2}C${x - 4} ${y + 2} ${x - 8} ${y} ${x - 9} ${y - 6}Z`).join('')} fill={P.iron} />
    <Path d={at.map(x => `M${x - 9} ${y - 6.500}H${x + 9}`).join('')} stroke={P.ironLight} strokeWidth={2} strokeLinecap="round" />
  </>
);
function Chandelier({ lit }: { lit?: boolean }) {
  const [back, front] = [90, 144];
  return (
    <>
      <Path d="M0 8 L-88 106 M0 8 L88 106 M0 8 L-36 88 M0 8 L36 88" stroke={P.ironLight} strokeWidth={2.400} strokeDasharray="5 2.600" strokeLinecap="round" />
      <Stuck at={BACK_ROW} y={back} />
      {lit ? <Flames at={BACK_ROW} y={back - 25.500} s={0.72} /> : null}
      {/* the wheel, its near side lower down */}
      <Path d={`M${-WHEEL.rx} ${WHEEL.y} A${WHEEL.rx} ${WHEEL.ry} 0 0 1 ${WHEEL.rx} ${WHEEL.y} V${WHEEL.y + 5} A${WHEEL.rx} ${WHEEL.ry} 0 0 0 ${-WHEEL.rx} ${WHEEL.y + 5} Z`} fill={P.ironShade} />
      <Path d="M-96 118 H96 M0 86 V147" stroke={P.iron} strokeWidth={6} />
      <Path d="M-96 116.500 H96" stroke={P.ironLight} strokeWidth={2} />
      <Path d="M-9 112 H9 V126 C9 134 -9 134 -9 126 Z" fill={P.iron} />
      <Ellipse cx={0} cy={112} rx={9} ry={3.400} fill={P.ironLight} />
      <Path d={`M${-WHEEL.rx - 3} ${WHEEL.y - 2} A${WHEEL.rx + 3} ${WHEEL.ry + 3} 0 0 0 ${WHEEL.rx + 3} ${WHEEL.y - 2} V${WHEEL.y + 9} A${WHEEL.rx + 3} ${WHEEL.ry + 3} 0 0 1 ${-WHEEL.rx - 3} ${WHEEL.y + 9} Z`} fill={P.iron} />
      <Path d="M46 142.500 C78 137 101 127 101 114 V125 C101 138 78 148.500 44 153.700 C47 150 47.500 146 46 142.500 Z" fill={P.ironShade} />
      <Path d={`M${-WHEEL.rx - 2} ${WHEEL.y} A${WHEEL.rx + 2} ${WHEEL.ry + 2} 0 0 0 ${WHEEL.rx + 2} ${WHEEL.y}`} stroke={P.ironLight} strokeWidth={2.600} fill="none" strokeLinecap="round" />
      <Path d={[-82, -28, 28, 82].map(x => spot(x, rim(x, false) + 6, 2.6)).join('')} fill={P.brass} />
      <Stuck at={[-97, 97]} y={WHEEL.y + 1} />
      {lit ? <Flames at={[-97, 97]} y={WHEEL.y - 24.500} s={0.76} /> : null}
      <Stuck at={FRONT_ROW} y={front} />
      {lit ? <Flames at={FRONT_ROW} y={front - 25.500} s={0.8} /> : null}
      <Path d="M0 0 C-5 0 -5 9 0 9 C5 9 5 0 0 0 Z" fill="none" stroke={P.iron} strokeWidth={2.600} />
      {/* wax that has run over the edge */}
      <Path d="M52 148 C52 154 53.500 160 55 160 C57 160 57 154 58 148 Z" fill={P.wax} />
    </>
  );
}

/* ------------------------------ bunting ------------------------------ */

const ROPE = sag(236, 56);
const FLAG = soft([[-19, 0], [19, 0], [0, 54]], 3.5);
const FLAG_SHADE = 'M8 0 L15.5 0 Q19 0 17.8 3.3 L1.2 50.7 Q0.6 52.3 0 52.300 C4.500 36 9 16 8 0 Z';
const FLAGS = Array.from({ length: 11 }, (_, i) => {
  const x = -205 + i * 41;
  return { x, y: ROPE.y(x), turn: ROPE.turn(x) * 0.9, kind: i % 5 };
});
const FLAG_CLOTH = [[P.rose, P.roseShade], [P.linenLight, P.linenShade], [P.blue, P.blueShade], [P.brassLight, P.brass], [P.sage, P.sageShade]] as const;
const on = (kind: number, d: string) => FLAGS.filter(f => f.kind === kind).map(f => put(d, f.x, f.y, f.turn)).join('');
function FlagBunting() {
  return (
    <>
      {FLAG_CLOTH.map(([face, shade], k) => (
        <G key={k}>
          <Path d={on(k, FLAG)} fill={face} />
          <Path d={on(k, FLAG_SHADE)} fill={shade} opacity={k === 1 ? 1 : 0.85} />
        </G>
      ))}
      {/* dots, stripes and hearts, as the cloth was */}
      <Path d={[[-9, 13], [3, 13], [-3, 24], [-1, 36]].map(([x, y]) => FLAGS.filter(f => f.kind === 2).map(f => { const t = (f.turn * Math.PI) / 180; return spot(f.x + x * Math.cos(t) - y * Math.sin(t), f.y + x * Math.sin(t) + y * Math.cos(t), 2.5); }).join('')).join('')} fill={P.linenLight} />
      <Path d={on(1, 'M-15 11 L13 11 M-11.5 21 L9.5 21 M-8 31 L6 31')} stroke={P.redCloth} strokeWidth={3} strokeLinecap="round" />
      <Path d={on(0, 'M-1 30 C-7 25 -10 20 -7 16.500 C-5 14 -2 15.500 -1 18 C0 15.500 3 14 5 16.500 C8 20 5 25 -1 30 Z')} fill={P.linenLight} />
      <Path d={ROPE.d} stroke={P.linenShade} strokeWidth={7} strokeLinecap="round" fill="none" />
      <Path d={ROPE.d} stroke={P.linen} strokeWidth={4.600} strokeLinecap="round" fill="none" transform="translate(0 -1)" />
      <Path d="M-236 3 C-242 12 -240 22 -236 28 M-236 3 C-230 12 -228 20 -230 26 M236 3 C242 12 240 22 236 28 M236 3 C230 12 228 20 230 26" stroke={P.linen} strokeWidth={3.400} strokeLinecap="round" fill="none" />
      <Circle cx={-236} cy={4} r={4.600} fill={P.brass} />
      <Circle cx={236} cy={4} r={4.600} fill={P.brass} />
    </>
  );
}

/* ------------------------------ the starry canopy ------------------------------ */

const SKY = { face: '#46608F', shade: '#374E78', light: '#5D7AAC', in: '#2C3F63' };
const TAIL = 'M-238 0 H-150 C-166 40 -176 78 -190 108 C-194 118 -194 124 -190 132 C-178 168 -172 210 -172 248 C-192 257 -220 257 -240 248 C-242 160 -240 80 -238 0 Z';
const TAIL_SHADE = 'M-172 0 H-150 C-166 40 -176 78 -190 108 C-194 118 -194 124 -190 132 C-178 168 -172 210 -172 248 C-181 252 -192 254 -203 254.600 C-200 208 -204 164 -210 128 C-196 84 -180 44 -172 0 Z';
const GOLD_STAR = 'M0 -8 C1.200 -2.400 2.400 -1.200 8 0 C2.400 1.200 1.200 2.400 0 8 C-1.200 2.400 -2.400 1.200 -8 0 C-2.400 -1.200 -1.200 -2.400 0 -8 Z';
const Tail = () => (
  <>
    <Path d={TAIL} fill={SKY.face} />
    <Path d={TAIL_SHADE} fill={SKY.shade} />
    <Path d="M-222 8 C-222 50 -218 84 -212 112 M-200 8 C-202 44 -206 84 -206 112 M-226 142 C-228 180 -228 214 -226 244 M-210 142 C-206 176 -206 210 -208 246" stroke={SKY.shade} strokeWidth={2.600} strokeLinecap="round" fill="none" />
    <Path d={many(GOLD_STAR, [[-226, 60, 0, 0.7], [-188, 52, 0, 0.9], [-220, 186, 0, 0.9], [-188, 212, 0, 0.7]]) + spot(-212, 30, 2) + spot(-194, 88, 2) + spot(-198, 168, 2) + spot(-216, 222, 2)} fill={P.brassLight} />
    <Path d="M-242 236 C-220 246 -192 246 -172 236 L-172 248 C-192 257 -220 257 -240 248 Z" fill={P.brass} />
    <Path d="M-243 116 C-226 128 -206 129 -188 118" stroke={P.brassLight} strokeWidth={6} strokeLinecap="round" fill="none" />
    <Path d="M-194 121 C-190 132 -192 142 -195 152 M-191 120 C-184 130 -184 138 -186 147" stroke={P.brass} strokeWidth={3} strokeLinecap="round" fill="none" />
  </>
);
function Canopy() {
  return (
    <>
      <Path d="M-176 0 H176 C140 66 70 84 0 84 C-70 84 -140 66 -176 0 Z" fill={SKY.face} />
      <Path d="M70 0 H176 C140 66 70 84 0 84 C44 74 74 40 70 0 Z" fill={SKY.shade} />
      <Path d="M-150 2 C-110 46 -56 58 -6 58 M-112 2 C-84 30 -46 38 -8 38 M-70 2 C-52 14 -30 19 -10 19 M150 2 C110 46 56 58 6 58 M112 2 C84 30 46 38 8 38 M70 2 C52 14 30 19 10 19" stroke={SKY.light} strokeWidth={2.400} strokeLinecap="round" fill="none" opacity={0.6} />
      <Path d={many(GOLD_STAR, [[-96, 44, 0, 1], [-40, 48, 0, 0.8], [18, 68, 0, 1], [72, 52, 0, 0.9], [-66, 18, 0, 0.7], [44, 24, 0, 0.9], [112, 22, 0, 0.7], [-6, 28, 0, 0.6]]) + spot(-122, 20, 2.200) + spot(-70, 62, 2.200) + spot(-22, 66, 2) + spot(46, 66, 2) + spot(94, 36, 2) + spot(12, 46, 1.800) + spot(74, 14, 1.800) + spot(-34, 8, 1.800)} fill={P.brassLight} />
      <Path d="M-176 0 C-140 66 -70 84 0 84 C70 84 140 66 176 0 L164 0 C130 56 66 74 0 74 C-66 74 -130 56 -164 0 Z" fill={P.brass} />
      <Path d="M-176 0 C-140 66 -70 84 0 84 C70 84 140 66 176 0" stroke={P.brassLight} strokeWidth={2.600} strokeDasharray="0.100 7" strokeLinecap="round" fill="none" transform="translate(0 2)" />
      <Tail />
      <G transform="scale(-1 1)"><Tail /></G>
      <Path d="M-240 -2 H240 V5 H-240 Z" fill={SKY.in} />
      {/* one star hangs lower than the others */}
      <Path d="M0 84 V116" stroke={P.brassLight} strokeWidth={1.500} />
      <Path d={put(GOLD_STAR, 0, 132, 0, 2)} fill={P.brassLight} />
      <Path d={put('M0 -8 C1.200 -2.400 2.400 -1.200 8 0 C2.400 1.200 1.200 2.400 0 8 Z', 0, 132, 0, 2)} fill={P.brass} />
    </>
  );
}

/* ------------------------------ dried flowers ------------------------------ */

const TWINE = sag(236, 40);
const STALKS = [-2, -1, 0, 1, 2];
/** A bunch upside down: its stalks up to the twine at (0, 0), its heads 60 to 95 further down. Fanned out a little. */
const fan = (i: number, long: number, wide = 7.5) => [i * wide, long - Math.abs(i) * 5] as const;
const GRAIN = 'M0 0 C-3.400 -2 -3.600 -6 0 -9 C3.600 -6 3.400 -2 0 0 Z';
type Bunch = { stalk: string; heads: readonly (readonly [d: string, color: string])[] };
const stalks = (long: number, wide?: number) => STALKS.map(i => { const [x, y] = fan(i, long, wide); return `M${n1(-i * 2.2)} 2C${n1(-i * 0.6)} 14 ${n1(i * 1.2)} 20 ${n1(x)} ${n1(y)}`; }).join('');
const LAVENDER: Bunch = { stalk: stalks(62), heads: [
  [STALKS.map(i => { const [x, y] = fan(i, 58); return [0, 1, 2, 3, 4, 5].map(k => spot(x + i * k * 0.7 + (k % 2 ? 2.400 : -2.400), y + k * 5.4, 3.3, 3)).join(''); }).join(''), P.plum],
  [STALKS.map(i => { const [x, y] = fan(i, 58); return [0, 2, 4, 6].map(k => spot(x + i * k * 0.7, y + k * 5 - 1, 2.7, 3.2)).join(''); }).join(''), P.plumLight],
] };
const WHEAT: Bunch = { stalk: stalks(60, 8), heads: [
  [STALKS.map(i => { const [x, y] = fan(i, 56, 8); return [0, 1, 2, 3].map(k => put(GRAIN, x + i * k * 1.1 - 3, y + k * 7.5 + 10, 200 - i * 6, 1) + put(GRAIN, x + i * k * 1.1 + 3, y + k * 7.5 + 10, 160 - i * 6, 1)).join(''); }).join(''), P.brass],
  [STALKS.map(i => { const [x, y] = fan(i, 56, 8); return [0, 1, 2, 3, 4].map(k => put(GRAIN, x + i * k * 1.1, y + k * 7.5 + 9, 180 - i * 6, 0.9)).join(''); }).join(''), P.brassLight],
] };
const ROSES_AT = [[-15, 60, 9.5], [12, 58, 10], [-2, 74, 11.5], [20, 76, 8.5], [-20, 78, 8]] as const;
const ROSES: Bunch = { stalk: stalks(54, 7), heads: [
  [many('M0 0 C-5 -3 -6 -10 0 -15 C6 -10 5 -3 0 0 Z', [[-8, 52, 130, 1], [8, 50, 230, 1], [-22, 66, 110, 1], [24, 64, 250, 1]]), P.sageShade],
  [ROSES_AT.map(([x, y, r]) => spot(x, y, r, r * 0.95)).join(''), P.roseShade],
  [ROSES_AT.map(([x, y, r]) => spot(x - r * 0.12, y - r * 0.14, r * 0.8, r * 0.76)).join(''), P.rose],
  [ROSES_AT.map(([x, y, r]) => put('M-3 1 C-3 -4 4 -4 4 0 C4 3 -1 4 -1 1 C-1 -1 2 -1 2 0.500 C1 2 0.500 1 0 1 C-1 3 -2 3 -3 1 Z', x - 1, y - 1, 0, r / 9)).join(''), P.roseShade],
] };
const EUCALYPTUS: Bunch = { stalk: stalks(66, 6), heads: [
  [STALKS.map(i => [1, 2, 3, 4, 5].map(k => { const t = 0.3 + k * 0.17; const [x, y] = fan(i, 78, 8); return spot(x * t - 4.5, y * t + 2, 5, 3.8); }).join('')).join(''), P.sageShade],
  [STALKS.map(i => [1, 2, 3, 4, 5].map(k => { const t = 0.34 + k * 0.17; const [x, y] = fan(i, 78, 8); return spot(x * t + 4, y * t, 5, 3.8); }).join('')).join(''), P.sage],
] };
const BUNCHES = [LAVENDER, WHEAT, ROSES, EUCALYPTUS, LAVENDER, WHEAT, ROSES];
function DriedGarland() {
  return (
    <>
      {BUNCHES.map((b, i) => {
        const x = -192 + i * 64;
        return (
          <G key={x} transform={`translate(${x} ${n1(TWINE.y(x))}) rotate(${n1(-TWINE.turn(x) * 0.25)})`}>
            <Path d={b.stalk} stroke={b === ROSES || b === EUCALYPTUS ? P.sageShade : '#B39A5A'} strokeWidth={2} strokeLinecap="round" fill="none" />
            {b.heads.map(([d, color]) => <Path key={color + d.length} d={d} fill={color} />)}
            <Path d="M-6.500 15 Q0 18.500 6.500 15 M-6 18.500 Q0 22 6 18.500" stroke={i % 2 ? P.linen : P.redCloth} strokeWidth={2.800} strokeLinecap="round" fill="none" />
          </G>
        );
      })}
      <Path d={TWINE.d} stroke={P.boardShade} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d={TWINE.d} stroke={P.boardLight} strokeWidth={4} strokeDasharray="4 5" fill="none" opacity={0.6} />
      {/* a knot at each end, and a card with a heart, on a peg */}
      <Path d="M-236 3 C-241 14 -238 24 -232 30 M236 3 C241 14 238 24 232 30" stroke={P.boardShade} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M-170 36 L-153 33 L-149 53 L-166 56 Z" fill={P.linenLight} />
      <Path d={put('M0 5 C-5 1 -6 -3 -3.500 -4.500 C-2 -5.200 -0.500 -4 0 -2.500 C0.500 -4 2 -5.200 3.500 -4.500 C6 -3 5 1 0 5 Z', -159.500, 46, -10, 1)} fill={P.redLight} />
      <Path d="M-164 20 h7 v18 l-3.500 3 l-3.500 -3 Z" fill={P.woodLight} />
      <Path d="M-159.500 20 h2.500 v18 l-3.500 3 Z M-164 27 h7 v2 h-7 Z" fill={P.wood} />
    </>
  );
}

/* ------------------------------ the sunbeam skylight ------------------------------ */

function Skylight({ lit }: { lit?: boolean }) {
  return (
    <>
      {/* the light that falls in: broad, and still */}
      {lit ? <Path d="M-116 84 H-30 L-4 290 H-100 Z M-16 84 H44 L78 290 H10 Z M58 84 H114 L156 290 H92 Z" fill="#FFF4CF" opacity={0.26} /> : null}
      <Path d="M-128 2 H128 L150 84 H-150 Z" fill={P.wood} />
      <Path d="M-128 2 H128 L131 13 H-131 Z" fill={P.woodLight} />
      <Path d="M-117 13 H-4 V72 H-132 Z M4 13 H117 L132 72 H4 Z" fill={lit ? '#BFE0EE' : P.paneShade} />
      <Path d="M-132 72 L-129 60 C-108 52 -92 62 -76 58 C-60 52 -44 60 -4 56 V72 Z M4 62 C24 54 44 64 66 58 C88 54 108 62 129 60 L132 72 H4 Z" fill={lit ? '#D9EEF4' : P.pane} />
      {lit ? <Circle cx={70} cy={34} r={13} fill={P.light} /> : null}
      <Path d={spot(-78, 36, 17, 7) + spot(-64, 31, 12, 8) + spot(-52, 37, 12, 6)} fill={P.cloud} />
      <Path d="M-60 13 L-68 72 M60 13 L68 72" stroke={P.wood} strokeWidth={5} />
      <Path d="M-117 13 H117 M4 13 V72 M-131 69 L-117 13" stroke={P.ink} strokeWidth={2} opacity={0.1} />
      <Path d="M-132 72 H132 L150 84 V88 Q150 92 146 92 H-146 Q-150 92 -150 88 V84 Z" fill={P.woodShade} />
      <Path d="M-132 72 H132 L150 84 H-150 Z" fill={P.woodLight} />
      {/* somebody who came to look in */}
      <Path d={put('M-9 0 C-9 -8 0 -12 6 -8 C9 -12 15 -11 15 -7 C15 -2 10 3 3 4 C-2 5 -7 4 -9 0 Z', 30, 66, 0, 0.9)} fill={P.cream} />
      <Path d={put('M-1 -3 C4 -6 9 -3 8 1 C4 4 -1 2 -1 -3 Z M-9 0 L-16 2 L-8 3 Z', 30, 66, 0, 0.9)} fill={P.creamShade} />
      <Path d="M43 59.500 L48 61 L43.200 62.500 Z" fill={P.beak} />
      <Circle cx={40.500} cy={59.500} r={1.200} fill={P.ink} />
      <Path d="M30 69.500 V73 M34 69.500 V73" stroke={P.beak} strokeWidth={1.500} strokeLinecap="round" />
    </>
  );
}

markArt(FairyCurtain, PaperLantern, LanternTrio, Net, Cords, Macrame, Stuck, Chandelier, FlagBunting, Tail, Canopy, DriedGarland, Skylight);

export const BEAM: Record<string, PieceArt> = {
  fairycurtain: { front: FairyCurtain },
  lanterntrio: { front: LanternTrio },
  macrame: { front: Macrame },
  chandelier: { front: Chandelier },
  flagbunting: { front: FlagBunting },
  canopy: { front: Canopy },
  driedgarland: { front: DriedGarland },
  skylight: { front: Skylight },
};
