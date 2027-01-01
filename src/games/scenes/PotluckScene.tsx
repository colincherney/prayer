// Potluck: supper under the big tree beside the little church, as the day ends. A long table with a dish for everybody and
// not two chairs alike, an urn that is always on, flags from the tower, and a string of lights that somebody has begun to
// switch on. Won: the plates are empty, the chairs are pushed back, every light is lit, and one of us has fallen asleep.
//
// The game sets its own table in front, so this one stands well back, above the middle, and the lawn before it is clear.
// `ground` is where the words on that lawn begin (the line under the title), for a page that knows: the chairs stand just
// above them.

import React from 'react';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { BRIGHT, paintFor, type Paint } from '../paint';
import { spot } from './brush';
import { caps, leaves, masses, type Masses } from './foliage';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  low: '#FBC78C',
  haze: '#EFE0BE',
  far: '#DEDDB6',
  hill: '#CDD5A3',
  lawn: '#C6D09C',
  lawnLight: '#D5DBAE',
  lawnShade: '#B0BE85',
  path: '#F0DFB6',
  wall: '#FBF2E0',
  wallShade: '#E4D2B2',
  pane: '#FFD584',
  cypress: '#7E9A62',
  cloth: '#FFF9EC',
  clothShade: '#E8D8BE',
  check: '#C2607E',
  steel: '#DCE3E4',
  steelShade: '#B3BFC3',
  bulb: '#FFFBEA',
  bulbShade: '#E0C48C',
  lit: '#FFD36E',
  wire: '#8A6A48',
  steam: '#FFFFFF',
  blue: '#6BA3BE',
  daisy: '#FFFDF4',
};
const NIGHT: typeof DAY = {
  low: '#9A6379',
  haze: '#2C3A66',
  far: '#253761',
  hill: '#213A58',
  lawn: '#22445A',
  lawnLight: '#2B5063',
  lawnShade: '#1A374C',
  path: '#3C5A6A',
  wall: '#A39DB2',
  wallShade: '#6F6C8E',
  pane: '#FFCF6E',
  cypress: '#16304A',
  cloth: '#E6DCCB',
  clothShade: '#A99FA3',
  check: '#B4527A',
  steel: '#9DA9BC',
  steelShade: '#6F7C95',
  bulb: '#8C8FA8',
  bulbShade: '#5F6685',
  lit: '#FFDB8C',
  wire: '#4B4256',
  steam: '#C9D2E8',
  blue: '#4F86A4',
  daisy: '#8FA6C4',
};
type Tones = typeof DAY;

const n1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ strings of things ------------------------------ */

type Hung = { x0: number; y0: number; x1: number; y1: number; sag: number };
const hang = ({ x0, y0, x1, y1, sag }: Hung) => `M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}`;
function along({ x0, y0, x1, y1, sag }: Hung, t: number): [number, number] {
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2 + sag * 2];
  return [(1 - t) ** 2 * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * t * (1 - t) * cy + t * t * y1];
}
const LIGHTS: readonly (Hung & { n: number })[] = [
  { x0: 167, y0: 76, x1: 284, y1: 72, sag: 15, n: 11 },
  { x0: 284, y0: 72, x1: 349, y1: 84, sag: 10, n: 7 },
  { x0: 349, y0: 84, x1: 412, y1: 78, sag: 9, n: 5 },
];
const BULBS = LIGHTS.flatMap(h => Array.from({ length: h.n }, (_, i) => along(h, (i + 1) / (h.n + 1))));
/** Every other one is on already; in the end all of them are. */
const bulbs = (on: (i: number) => boolean, r: number, dy = 3) => BULBS.map(([x, y], i) => (on(i) ? spot(x, y + dy, r, r * 1.1) : '')).join('');
const FLAGS: Hung = { x0: 168, y0: 58, x1: 262, y1: 50, sag: 7 };
const flags = (k: number) =>
  Array.from({ length: 9 }, (_, i) => i)
    .filter(i => i % 3 === k)
    .map(i => {
      const [x0, y0] = along(FLAGS, (i + 0.12) / 9);
      const [x1, y1] = along(FLAGS, (i + 0.88) / 9);
      return `M${n1(x0)} ${n1(y0)}L${n1(x1)} ${n1(y1)}L${n1((x0 + x1) / 2)} ${n1((y0 + y1) / 2 + 8.5)}Z`;
    })
    .join('');

/* ------------------------------ the big tree ------------------------------ */

const CROWN: Masses = [[238, 64, 13], [256, 52, 21], [282, 36, 27], [314, 24, 31], [350, 18, 33], [386, 28, 32], [410, 52, 28], [300, 60, 20], [334, 54, 27], [370, 58, 27], [398, 76, 17]];
const FACE: Masses = [[252, 47, 16], [278, 30, 21], [310, 17, 25], [346, 11, 26], [381, 21, 25], [296, 55, 14], [329, 46, 20], [365, 50, 20], [404, 46, 20]];
const TREE = { shade: masses(CROWN) + leaves(CROWN, 3, 7, 0.2, 3.6), face: masses(FACE) + leaves(FACE, 9, 7, 0, 3.4), light: caps(FACE) + leaves(FACE, 12, 3, 3.2, 5) };

/* ------------------------------ the church ------------------------------ */

const arch = (x: number, y: number, w: number, h: number) => `M${x - w / 2} ${y}V${n1(y - h + w / 2)}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${n1(y - h + w / 2)}V${y}Z`;
function Church({ c, p, won }: { c: Tones; p: Paint; won: boolean }) {
  return (
    <>
      <Path d="M168 126V97H220V126Z" fill={c.wallShade} />
      <Path d="M163 99L172 80H215L225 99Z" fill={p.roof} />
      <Path d="M171.200 81.800L172 80H215L216 81.800Z" fill={p.roofLight} />
      <Path d="M169 93.500H222M171 87.500H219" stroke={p.roofShade} strokeWidth={1.300} strokeLinecap="round" />
      <Path d={arch(181, 118, 7, 14) + arch(196, 118, 7, 14) + arch(211, 118, 7, 14)} fill={c.pane} />
      <Path d="M181 104.500V118M196 104.500V118M211 104.500V118" stroke={c.wallShade} strokeWidth={1.100} />
      <Path d="M149 126V72H169V126Z" fill={c.wall} />
      <Path d="M163.500 126V72H169V126Z" fill={c.wallShade} />
      <Path d="M145.500 74Q145 73 145.700 72L158 44.500Q159 42.800 160 44.500L172.300 72Q173 73 172.500 74Z" fill={p.roof} />
      <Path d="M159 43.500Q159.600 43.700 160 44.500L172.300 72Q173 73 172.500 74H164.500C164 62 161 52 159 43.500Z" fill={p.roofShade} />
      <Path d="M159 44V32M155 36H163" stroke={p.woodLight} strokeWidth={2} strokeLinecap="round" />
      <Path d={arch(158, 90, 8, 12)} fill={p.hole} />
      <Path d="M155.500 88.500C156.800 87 156.400 82.500 158 82.500C159.600 82.500 159.200 87 160.500 88.500Z" fill={BRIGHT.gold} />
      <Path d={arch(158, 126, 11, 21)} fill={won ? c.pane : p.wood} />
      {won ? null : <Path d="M158 105.500V126" stroke={p.woodLine} strokeWidth={1.200} />}
      <Path d="M150 126H168V128.500H150Z" fill={p.stone} />
    </>
  );
}

/* ------------------------------ the table, and all the chairs there were ------------------------------ */

type Kind = 'ladder' | 'round' | 'plank' | 'stool' | 'folding';
/** A chair seen from behind (or from the front, across the table: then only its back shows). Its feet are on (0, 0). */
function Chair({ x, y, kind, color, shade, turn = 0, s = 1 }: { x: number; y: number; kind: Kind; color: string; shade: string; turn?: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <Path d="M-6 -12L-7 0M6 -12L7 0" stroke={shade} strokeWidth={2.200} strokeLinecap="round" />
      {kind === 'ladder' ? <Path d="M-6 -12V-31M6 -12V-31M-6 -28H6M-6 -22.500H6M-6 -17H6" stroke={color} strokeWidth={2.400} strokeLinecap="round" /> : null}
      {kind === 'round' ? (
        <>
          <Path d="M-7 -12V-22A7 8 0 0 1 7 -22V-12Z" fill={color} />
          <Path d="M3 -29.200A7 8 0 0 1 7 -22V-12H3.500Z" fill={shade} />
          <Path d="M0 -24.200C1.200 -25.800 3.300 -24.600 2.300 -22.800L0 -20.300L-2.300 -22.800C-3.300 -24.600 -1.200 -25.800 0 -24.200Z" fill={shade} />
        </>
      ) : null}
      {kind === 'plank' ? (
        <>
          <Path d="M-5.500 -12V-27M5.500 -12V-27" stroke={shade} strokeWidth={2.200} strokeLinecap="round" />
          <Path d="M-7.500 -30Q0 -32.500 7.500 -30V-23.500Q0 -25.500 -7.500 -23.500Z" fill={color} stroke={color} strokeWidth={1} strokeLinejoin="round" />
        </>
      ) : null}
      {kind === 'folding' ? <Path d="M-5.500 -12L-5 -29Q-5 -30.500 -3.500 -30.500H3.500Q5 -30.500 5 -29L5.500 -12M-5 -25H5M-5 -20H5" stroke={color} strokeWidth={2.300} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
      <Path d="M-8 -14H8V-10.500H-8Z" fill={kind === 'stool' ? color : shade} stroke={kind === 'stool' ? color : shade} strokeWidth={1.200} strokeLinejoin="round" />
    </G>
  );
}

const TOP = { l: 186, r: 342, back: 127, front: 133, hem: 147 };
/** Stripes of the cloth, and its edge in little scallops, as on the big table in front. */
const CLOTH = (() => {
  const n = 20;
  const w = (TOP.r - TOP.l) / n;
  let hem = `M${TOP.l} ${TOP.front}V${TOP.hem}`;
  let down = '';
  let over = '';
  for (let i = 0; i < n; i++) {
    const x = TOP.l + i * w;
    hem += `Q${n1(x + w / 2)} ${TOP.hem + 4} ${n1(x + w)} ${TOP.hem}`;
    if (i % 2) continue;
    down += `M${n1(x)} ${TOP.front}H${n1(x + w)}V${TOP.hem}Q${n1(x + w / 2)} ${TOP.hem + 4} ${n1(x)} ${TOP.hem}Z`;
    const in0 = TOP.l + 6 + ((TOP.r - TOP.l - 12) * i) / n;
    over += `M${n1(in0)} ${TOP.back}H${n1(in0 + w - 0.6)}L${n1(x + w)} ${TOP.front}H${n1(x)}Z`;
  }
  return { hem: `${hem}V${TOP.front}Z`, down, over, top: `M${TOP.l + 6} ${TOP.back}H${TOP.r - 6}L${TOP.r} ${TOP.front}H${TOP.l}Z` };
})();

/** One dish each, all with their lids on. */
function Dishes({ c, p }: { c: Tones; p: Paint }) {
  return (
    <>
      {/* a loaf in a cloth */}
      <Path d="M196 124C195 118 199 115 204 115C209 115 214 118 213 124Z" fill="#E3A957" />
      <Path d="M200 119L203 116.500M205 119.500L208 117" stroke="#FBE3B6" strokeWidth={1.400} strokeLinecap="round" />
      <Path d="M193 122Q204.500 126 216 122L213.500 130Q204.500 132 195.500 130Z" fill={p.woodLight} />
      <Path d="M209 123.700Q213 123.200 216 122L213.500 130Q210 131 206.500 131.200Q209.500 128 209 123.700Z" fill={p.wood} />
      {/* something hot, with a lid on it */}
      <Path d="M223 123.500H245V127Q245 131 240 131H228Q223 131 223 127Z" fill={p.roof} />
      <Path d="M239 123.500H245V127Q245 131 240 131H234Q239 129 239 123.500Z" fill={p.roofShade} />
      <Path d="M224 122.500C225 117 230 115.500 234 115.500C238 115.500 243 117 244 122.500Z" fill={p.roofLight} />
      <Path d={`${spot(234, 114.3, 1.9)}M220 125H223M245 125H248`} fill={BRIGHT.gold} stroke={p.roof} strokeWidth={0} />
      {/* a silver cover, so nobody knows */}
      <Path d="M254 128C254 118 260 113.500 266 113.500C272 113.500 278 118 278 128Z" fill={c.steel} />
      <Path d="M270 114.300C275 116.500 278 121 278 128H270.500C272.500 123 272.500 118 270 114.300Z" fill={c.steelShade} />
      <Path d="M258.500 122.500C259.300 119.800 260.600 118.200 262.300 117.200" stroke={BRIGHT.cream} strokeWidth={1.700} strokeLinecap="round" fill="none" />
      <Path d={spot(266, 112.2, 1.7)} fill={c.steelShade} />
      <Path d="M250.500 128H281.500Q281.500 131 277 131H255Q250.500 131 250.500 128Z" fill={c.steel} />
      {/* a pie, a jug of flowers */}
      <Path d="M286 125Q295 117.500 304 125Z" fill="#E9B25C" />
      <Path d="M292 123L293.500 120.800M296.500 123L298 120.800" stroke="#A8743A" strokeWidth={1.200} strokeLinecap="round" />
      <Path d="M284.500 125H305.500L303 131H287Z" fill={BRIGHT.mint} />
    </>
  );
}

/** What is left of it. */
function Empties({ c }: { c: Tones }) {
  const plates = [[201, 130], [227, 130.5], [252, 130], [279, 130.5], [303, 130]] as const;
  return (
    <>
      <Path d={plates.map(([x, y]) => spot(x, y + 1, 9.5, 2.6)).join('')} fill={c.clothShade} />
      <Path d={plates.map(([x, y]) => spot(x, y, 9.5, 2.6)).join('')} fill={BRIGHT.cream} />
      <Path d={plates.map(([x, y]) => spot(x, y, 6, 1.5)).join('')} fill={c.clothShade} opacity={0.6} />
      <Path d={[[199, 129.6], [203, 130.4], [226, 130.2], [253, 129.6], [281, 130.6], [277, 130], [303, 129.8]].map(([x, y]) => spot(x, y, 0.8, 0.6)).join('')} fill="#C98F4A" />
      <Path d="M213 130L219 128.600M239 130.400L245 129M264.500 130L271 128.800M290.500 130.400L296 129" stroke={c.steelShade} strokeWidth={1.300} strokeLinecap="round" />
    </>
  );
}

/** The urn at the end of the table. It has been on since the morning. */
function Urn({ c, p }: { c: Tones; p: Paint }) {
  return (
    <>
      <Path d="M322.500 99C320 94 326 92 323 86.500C321.500 83.500 323 81.500 324.500 80M329 97C327.500 93.500 331.500 91.500 329.800 87.500" stroke={c.steam} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.8} />
      <Path d="M315 108H334L333 127H316Z" fill={c.steel} />
      <Path d="M327.500 108H334L333 127H326.500Z" fill={c.steelShade} />
      <Path d="M316 107C317 102.500 321 101.500 324.500 101.500C328 101.500 332 102.500 333 107Z" fill={c.steel} />
      <Path d={spot(324.5, 100.6, 1.7)} fill={p.trunkShade} />
      <Path d="M313.500 107H335.500V109.500H313.500Z M314 127H335V130.500H314Z" fill={c.steelShade} />
      <Path d="M318.800 112V121" stroke={BRIGHT.cream} strokeWidth={1.700} strokeLinecap="round" />
      <Path d="M316 122H311.500V125" stroke={p.trunkShade} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  );
}

/** A lamb that had seconds, and thirds. */
function Asleep({ p }: { p: Paint }) {
  return (
    <G transform="translate(366 158) scale(0.9)">
      <Ellipse cx={1} cy={0} rx={19} ry={3} fill={p.shadow} />
      <Path d="M-8 -3C-12 -6 -10 -13 -5 -13C-4 -18 3 -19.500 6 -16.500C10 -19 16 -16 16 -11.500C20 -9.500 19.500 -2.500 15 -1.500C12 0.500 8 0 6 -0.500C2 1 -2 0.500 -4 -0.600C-6 -0.300 -7.500 -1.300 -8 -3Z" fill={BRIGHT.cream} />
      <Path d="M16.800 -10.600C19.600 -8.500 19 -2.500 15 -1.500C12 0.500 8 0 6 -0.500C2 1 -2 0.500 -4 -0.600C-5 -0.450 -5.900 -0.700 -6.600 -1.200C2 -2.500 13 -3.500 16.800 -10.600Z" fill={BRIGHT.creamShade} />
      <Path d="M-17 -7.600C-20 -9.500 -21 -12 -20 -13.400C-17.500 -14.200 -14.500 -12 -14 -10ZM-3.500 -12C-0.500 -14.400 2 -14 2.600 -12.600C2 -10 -1 -8.400 -3.600 -8.600Z" fill="#E9D3BA" />
      <Ellipse cx={-9} cy={-8} rx={6.800} ry={6.300} fill="#F1E2CC" />
      <Path d="M-14 -11.500C-15 -15 -11.500 -16.500 -10 -15C-9 -17.500 -5 -17 -5 -14.500C-2.500 -14.500 -2.500 -11.500 -4.500 -11C-7.500 -12.500 -11 -12.500 -14 -11.500Z" fill={BRIGHT.cream} />
      <Path d="M-13 -8q1.300 1.200 2.600 0M-7.600 -8q1.300 1.200 2.600 0M-10.200 -4.800q1.100 1 2.200 0" stroke={BRIGHT.ink} strokeWidth={1.200} strokeLinecap="round" fill="none" />
      <Path d={spot(-13.300, -5.400, 1.500) + spot(-4.700, -5.400, 1.500)} fill={BRIGHT.coral} opacity={0.600} />
    </G>
  );
}

const DAISIES = [[40, 226], [66, 244], [118, 214], [140, 238], [30, 262], [232, 224], [262, 248], [300, 218], [338, 236], [372, 220], [356, 262], [210, 266], [96, 272], [384, 246]].map(([x, y], i) => spot(x, y, 1.5 + (i % 3) * 0.3, 1.1 + (i % 3) * 0.2)).join('');
const TUFTS = [[22, 214, 5], [84, 224, 5], [156, 220, 5], [248, 210, 5], [320, 204, 5], [368, 236, 6], [52, 250, 6], [288, 240, 6]].map(([x, y, h]) => `M${n1(x - h * 0.45)} ${y}l${n1(-h * 0.25)} ${n1(-h * 0.7)}M${x} ${y}v${-h}M${n1(x + h * 0.45)} ${y}l${n1(h * 0.3)} ${n1(-h * 0.65)}`).join('');
const STARS = [[22, 32, 1.1], [84, 20, 1.2], [112, 48, 1], [136, 26, 1.1], [188, 18, 1.2], [214, 34, 1], [236, 16, 0.9], [72, 74, 0.9], [18, 92, 1], [116, 88, 1], [196, 62, 0.9], [226, 66, 1]] as const;

export const PotluckScene = React.memo(function PotluckScene({ height = 300, mood = 'play', ground }: SceneProps & { ground?: number }) {
  const won = mood === 'won';
  return (
    <SceneFrame name="potluck" height={height} day={['#F6E3C0', '#FBEFD6']} night={['#141F3D', '#2A3260']}>
      {({ dark }) => {
        const c = dark ? NIGHT : DAY;
        const p = paintFor(dark);
        const dy = ground === undefined ? (height - 300) * 0.24 - 4 : ground - 161;
        const on = (i: number) => won || i % 2 === 0;
        return (
          <>
            <Defs>
              <RadialGradient id="potluck-low" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.low} stopOpacity={0.8} />
                <Stop offset="1" stopColor={c.low} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="potluck-lamps" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFC873" stopOpacity={dark ? (won ? 0.62 : 0.42) : won ? 0.4 : 0.2} />
                <Stop offset="1" stopColor="#FFC873" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {dark ? <Path d={STARS.map(([x, y, r]) => spot(x, y + dy * 0.5, r)).join('')} fill={p.star} opacity={0.8} /> : null}
            <G transform={`translate(0 ${n1(dy)})`}>
              <Ellipse cx={110} cy={122} rx={230} ry={82} fill="url(#potluck-low)" />
              {dark ? null : (
                <>
                  <Circle cx={112} cy={102} r={24} fill={p.light} opacity={0.3} />
                  <Circle cx={112} cy={102} r={15} fill={p.light} />
                </>
              )}
              <Path d="M-10 520V112C20 100 54 98 86 108C120 117 150 106 190 104C250 100 330 110 400 102V520Z" fill={c.haze} />
              <Path d="M-10 520V130C34 118 80 120 124 122C190 126 260 112 400 116V520Z" fill={c.far} />
              <Path d="M141 127C137 117 137.500 104 141 96C144.500 104 145 117 141 127ZM229 127C225.500 118 226 108 229 101C232 108 232.500 118 229 127ZM237 127C234.500 120.500 235 113 237 108C239 113 239.500 120.500 237 127Z" fill={c.cypress} />
              <Church c={c} p={p} won={won} />
              <Path d="M-10 520V140C50 128 110 124 160 125C240 127 320 124 400 128V520Z" fill={c.lawn} />
              <Path d="M-10 520V176C70 158 160 154 230 158C300 161 360 156 400 152V520Z" fill={c.lawnLight} />
              <Path d="M153 126.500H163C170 142 158 158 150 176C142 196 150 240 128 320L96 520H262L226 320C214 250 196 212 192 186C188 164 178 146 163 126.500Z" fill={c.path} />
              <Ellipse cx={318} cy={154} rx={112} ry={10} fill={c.lawnShade} opacity={0.8} />
              <Path d={TUFTS} stroke={p.blade} strokeWidth={1.300} strokeLinecap="round" fill="none" />
              <Path d={DAISIES} fill={c.daisy} />
              {/* the tree: its trunk behind the table, its leaves over it */}
              <Path d="M340 154C348 150 350 140 349 126C348 112 341 101 329 93C312 84 296 78 282 64L287 58C300 70 316 76 329 83C333 76 334 66 334 54H342C342 66 343 78 348 88C354 80 362 72 374 66L378 71C366 80 361 92 362 108C363 128 364 144 374 154C366 156 360 155 356 152C351 156 346 156 340 154Z" fill={p.trunk} />
              <Path d="M348 88C354 80 362 72 374 66L378 71C366 80 361 92 362 108C363 128 364 144 374 154C366 156 360 155 356 152C358 140 356 120 355 108C354 98 352 92 348 88Z" fill={p.trunkShade} />
              <Path d={hang(FLAGS)} stroke={c.wire} strokeWidth={0.900} fill="none" />
              <Path d={flags(0)} fill={BRIGHT.red} />
              <Path d={flags(1)} fill={BRIGHT.gold} />
              <Path d={flags(2)} fill={c.blue} />
              <Path d={TREE.shade} fill={p.leafShade} />
              <Path d={TREE.face} fill={p.leaf} />
              <Path d={TREE.light} fill={p.leafLight} stroke={p.leafLight} strokeWidth={1.200} strokeLinejoin="round" />
              <Ellipse cx={268} cy={110} rx={150} ry={66} fill="url(#potluck-lamps)" />
              {/* far side of the table */}
              <Chair x={219} y={141} kind="folding" color={c.blue} shade={p.woodShade} />
              <Chair x={281} y={141} kind="round" color={BRIGHT.mint} shade="#6FA98B" />
              <Path d={CLOTH.hem} fill={c.cloth} />
              <Path d={CLOTH.down} fill={c.check} opacity={0.42} />
              <Path d={CLOTH.hem} fill={c.check} opacity={0.14} />
              <Path d={CLOTH.top} fill={c.cloth} />
              <Path d={CLOTH.over} fill={c.check} opacity={0.34} />
              {won ? <Empties c={c} /> : <Dishes c={c} p={p} />}
              <Urn c={c} p={p} />
              {/* this side of it */}
              <Chair x={won ? 182 : 189} y={won ? 159 : 156} kind="round" color={BRIGHT.red} shade="#B9573F" turn={won ? -5 : 0} />
              <Chair x={won ? 254 : 250} y={won ? 160 : 156} kind="plank" color={p.woodLight} shade={p.wood} turn={won ? 7 : 0} />
              <Chair x={281} y={156} kind="stool" color={BRIGHT.gold} shade={p.woodShade} />
              <Chair x={won ? 306 : 311} y={won ? 159 : 156} kind="ladder" color={dark ? '#CFC6D6' : '#FFFBF2'} shade={p.boardShade} turn={won ? -8 : 0} />
              {won ? <Asleep p={p} /> : null}
              {/* the lights */}
              <Path d={LIGHTS.map(hang).join('')} stroke={c.wire} strokeWidth={1} fill="none" />
              <Path d={bulbs(on, 7)} fill={c.lit} opacity={dark ? 0.3 : 0.24} />
              {won ? null : <Path d={bulbs(i => !on(i), 2.5)} fill={c.bulb} stroke={c.bulbShade} strokeWidth={0.800} />}
              <Path d={bulbs(on, 2.7)} fill={dark ? '#FFF0C4' : c.lit} />
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
});
