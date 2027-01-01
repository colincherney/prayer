// Emoji Stories: a village square made ready for a puppet show. Strings of paper lanterns from roof to roof, benches
// carried out, a well, toys left on the steps, an almond tree in flower, and hills beyond. The middle is left open: the
// game puts its little theatre there.
// Won: every lantern is lit, and there are petals in the air.

import React from 'react';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mixColors } from '@/components/saint/theme';

import { stream } from '../day';
import { BRIGHT, paintFor, type Paint } from '../paint';
import { patch, put, spot } from './brush';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  glow: '#FCDCA2',
  hillFar: '#E3E2C2',
  hill: '#D2DAB0',
  hillShade: '#BFCB97',
  tree: '#9FB27C',
  treeShade: '#8AA069',
  path: '#F4E6C6',
  plaster: '#F8EEDC',
  plasterShade: '#E8D6B6',
  sand: '#F1D9AC',
  sandShade: '#E0C290',
  rose: '#E4AE8E',
  roseShade: '#CF9374',
  square: '#F0DEBB',
  squareNear: '#EBD4A9',
  ring: '#F8ECD2',
  ringShade: '#DCC399',
  mint: '#8DB8A5',
  mintShade: '#6E9C88',
  blue: '#7FA8B8',
  blueShade: '#638E9F',
  pane: '#7B5A44',
  bough: '#8A6248',
  petal: '#F6C8BD',
  petalShade: '#E8A697',
  petalLight: '#FFF1EA',
  rope: '#9A7448',
};
const NIGHT: typeof DAY = {
  glow: '#4F5F9C',
  hillFar: '#26355F',
  hill: '#22335A',
  hillShade: '#1C2B4F',
  tree: '#274A56',
  treeShade: '#1F3C4B',
  path: '#33416C',
  plaster: '#3E4A78',
  plasterShade: '#303B67',
  sand: '#38436F',
  sandShade: '#2B3660',
  rose: '#6B4C67',
  roseShade: '#523B5A',
  square: '#303C67',
  squareNear: '#2C375F',
  ring: '#3D4976',
  ringShade: '#232D54',
  mint: '#4C7A78',
  mintShade: '#385F64',
  blue: '#45698A',
  blueShade: '#355473',
  pane: '#FFCF6E',
  bough: '#4A3A45',
  petal: '#B98AA0',
  petalShade: '#8E6586',
  petalLight: '#E3C6CF',
  rope: '#86694F',
};
type Tones = typeof DAY;

const n1 = (v: number) => Math.round(v * 10) / 10;

/* ------------------------------ the lanterns ------------------------------ */

/** Coral, gold, mint and blue paper: how each looks with no light in it, its shade side, and with a light in it. */
const PAPER = [
  { face: '#E8917F', shade: '#CC7463', lit: '#FFB592', glow: '#FFDCB8' },
  { face: '#F2C462', shade: '#D6A444', lit: '#FFDC86', glow: '#FFF3C4' },
  { face: '#8FC6A9', shade: '#70A98B', lit: '#CBE9B4', glow: '#F4FBD8' },
  { face: '#7FB2CB', shade: '#6093AE', lit: '#B9E0E8', glow: '#EFFBF4' },
];
type Lantern = { x: number; y: number; r: number; paper: number; i: number };

/** A rope that sags from `a` to `b` by way of `c`, with `n` lanterns on it. */
function strand(a: [number, number], c: [number, number], b: [number, number], n: number, r: number, first: number, begin = 0.7) {
  const list: Lantern[] = Array.from({ length: n }, (_, i) => {
    const t = (i + begin) / (n + 0.4);
    const at = (k: 0 | 1) => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * c[k] + t * t * b[k];
    return { x: n1(at(0)), y: n1(at(1) + r + 3.4), r, paper: (i + first) % 4, i };
  });
  return { rope: `M${a.join(' ')}Q${c.join(' ')} ${b.join(' ')}`, list };
}
const STRANDS = [strand([-12, 26], [150, 66], [402, 6], 9, 5.6, 1), strand([34, 58], [176, 112], [306, 60], 6, 8.4, 0, 0.95)];
const LANTERNS = STRANDS.flatMap(s => s.list);
const paper = {
  body: (l: Lantern) => spot(l.x, l.y, l.r, l.r * 0.88),
  shade: ({ x, y, r }: Lantern) => `M${n1(x + r * 0.15)} ${n1(y - r * 0.87)}C${n1(x + r * 1.28)} ${n1(y - r * 0.8)} ${n1(x + r * 1.28)} ${n1(y + r * 0.8)} ${n1(x + r * 0.15)} ${n1(y + r * 0.87)}C${n1(x + r * 0.78)} ${n1(y + r * 0.4)} ${n1(x + r * 0.78)} ${n1(y - r * 0.4)} ${n1(x + r * 0.15)} ${n1(y - r * 0.87)}Z`,
  core: (l: Lantern) => spot(l.x, l.y + l.r * 0.1, l.r * 0.5, l.r * 0.52),
  // the ribs of the paper
  ribs: ({ x, y, r }: Lantern) => [-0.36, 0.06, 0.46].map(k => `M${n1(x - r * 0.92 * Math.sqrt(1 - k * k))} ${n1(y + r * k)}q${n1(r * 0.92 * Math.sqrt(1 - k * k))} ${n1(r * 0.24)} ${n1(r * 1.84 * Math.sqrt(1 - k * k))} 0`).join(''),
  caps: ({ x, y, r }: Lantern) => `M${n1(x - r * 0.42)} ${n1(y - r * 0.98)}h${n1(r * 0.84)}v${n1(r * 0.24)}h${n1(-r * 0.84)}ZM${n1(x - r * 0.36)} ${n1(y + r * 0.76)}h${n1(r * 0.72)}v${n1(r * 0.24)}h${n1(-r * 0.72)}Z`,
  strings: ({ x, y, r }: Lantern) => `M${x} ${n1(y - r - 3.6)}V${n1(y - r * 0.9)}M${x} ${n1(y + r)}v${n1(r * 0.55)}`,
};
const all = (make: (l: Lantern) => string, which: (l: Lantern) => boolean = () => true) => LANTERNS.filter(which).map(make).join('');
const FIXED = { ribs: all(paper.ribs), caps: all(paper.caps), strings: all(paper.strings) };

/* ------------------------------ the almond tree ------------------------------ */

/** Its bough comes in from the right, over the roof. Flowers in three tones, thickest at the ends of the twigs. */
const BOUGH = 'M404 40 C384 38 366 30 350 20 C340 14 326 12 312 14 C327 9 341 9 353 15 C358 8 360 2 361 -8 L365 -8 C365 2 363 9 359 18 C372 26 388 31 404 31 Z M376 30 C370 36 362 40 352 42 C362 37 368 33 372 27 Z M336 12 C330 18 326 22 318 26 C326 20 330 16 332 11 Z';
function blossom(seed: number) {
  const next = stream(seed);
  const out = { light: '', face: '', shade: '' };
  const tips = [[313, 13, 9], [319, 25, 7], [332, 10, 8], [345, 18, 8], [353, 41, 9], [360, 2, 10], [366, 27, 9], [378, 36, 10], [390, 22, 11], [342, 2, 7], [384, 4, 11], [398, 38, 9]];
  for (const [cx, cy, reach] of tips) {
    for (let i = 0; i < 9; i++) {
      const a = next() * 6.283;
      const d = Math.sqrt(next()) * reach;
      const r = 1.9 + next() * 1.7;
      const at: [number, number] = [cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8];
      if (i < 3) out.shade += spot(at[0] + 0.8, at[1] + 1.2, r + 0.5);
      else if (i < 7) out.face += spot(...at, r);
      else out.light += spot(...at, r * 0.7);
    }
  }
  return out;
}
const BLOSSOM = blossom(12);
/** Petals on the wind, when there is something to cheer about. */
const PETALS = (() => {
  const next = stream(4);
  const petal = 'M0 -2.8 C2 -1.6 2 1.2 0 2.8 C-2 1.2 -2 -1.6 0 -2.8 Z';
  const out = ['', ''];
  for (let i = 0; i < 40; i++) {
    const t = next();
    const x = 372 - t * 372 + (next() - 0.5) * 50;
    const y = 30 + t * 96 + (next() - 0.35) * 96;
    out[i % 2] += put(petal, x, y, next() * 360, 0.8 + next() * 0.55);
  }
  return out;
})();

/* ------------------------------ the houses ------------------------------ */

/** Rows of round tiles on a roof: short curves, a few left out. */
function tiles(x0: number, x1: number, y0: number, y1: number, lean: number, step: number, seed: number): string {
  const next = stream(seed);
  let d = '';
  const rows = Math.max(2, Math.round((y1 - y0) / 9));
  for (let r = 0; r < rows; r++) {
    const k = (r + 0.7) / rows;
    const y = y0 + (y1 - y0) * k;
    for (let x = x0 + lean * (1 - k) + (r % 2) * step * 0.5 + 3; x < x1 - lean * (1 - k) - step; x += step) if (next() > 0.34) d += `M${n1(x)} ${n1(y)}q${n1(step / 2)} ${n1(step * 0.42)} ${n1(step)} 0`;
  }
  return d;
}
const TILES = { near: tiles(290, 402, 54, 92, 12, 11, 3), left: tiles(86, 146, 96, 114, 8, 8, 5), right: tiles(244, 300, 98, 116, 8, 8, 8) };

/** A window with its shutters folded back. Its sill is at the bottom; (x, y) is the top left corner of the glass. */
function Window({ x, y, w, h, pane, frame, shutter, shade }: { x: number; y: number; w: number; h: number; pane: string; frame: string; shutter: string; shade: string }) {
  const leaf = n1(w * 0.52);
  return (
    <>
      <Path d={`M${n1(x - leaf - 1)} ${y}h${leaf}v${h}h${-leaf}Z`} fill={shutter} />
      <Path d={`M${n1(x + w + 1)} ${y}h${leaf}v${h}h${-leaf}Z`} fill={shade} />
      <Path d={`M${x} ${y + 2} q${n1(w / 2)} -5 ${w} 0 v${h - 2} h${-w} Z`} fill={pane} />
      <Path d={`M${n1(x + w / 2)} ${y - 0.5} v${h + 0.5} M${x} ${n1(y + h * 0.5)} h${w}`} stroke={frame} strokeWidth={1.500} />
      <Path d={`M${n1(x - 2)} ${y + h}h${w + 4}v3h${-w - 4}Z`} fill={frame} />
    </>
  );
}

/** A box of flowers under a window. */
const BOXES = [[309, 140.5], [359, 140.5]].map(([x, y]) => ({ x, y }));
const BLOOMS = BOXES.map(({ x, y }, k) => Array.from({ length: 7 }, (_, i) => spot(x + 2 + i * 3.7, y - 1.4 - ((i + k) % 3) * 1.3, 1.9)).join('')).join('');
const GREENS = BOXES.map(({ x, y }) => patch(x + 13, y - 0.6, 15, 4, stream(x), 11)).join('');

/** A rose that climbs the corner of the house on the left. */
const ROSE = (() => {
  const next = stream(21);
  const out = { back: '', front: '', bloom: '' };
  for (let y = 206, i = 0; y > 112; y -= 7.5, i++) {
    const x = 1 + Math.sin(i * 1.15) * 4;
    const r = 8.5 - (206 - y) * 0.035;
    out.back += patch(x + 1.5, y + 1.5, r, r * 0.8, next, 8);
    out.front += patch(x - 1.5, y - 1, r * 0.72, r * 0.56, next, 8);
    if (i % 2 === 0) out.bloom += spot(x - 3 + next() * 9, y - 2 + next() * 5, 2.2) + spot(x - 5 + next() * 8, y + 1 + next() * 4, 1.6);
  }
  return out;
})();

/* ------------------------------ what is in the square ------------------------------ */

function Well({ x, y, p, c, dark }: { x: number; y: number; p: Paint; c: Tones; dark: boolean }) {
  const [stone, stoneShade] = dark ? [p.stone, p.stoneShade] : ['#DCCFB6', '#C0B08F'];
  return (
    <G transform={`translate(${x} ${y})`}>
      <Ellipse cx={4} cy={0} rx={33} ry={6.500} fill={p.shadow} />
      <Path d="M-18 -22 V-54 M18 -22 V-54" stroke={p.wood} strokeWidth={4} />
      <Path d="M-20 -46 H20" stroke={p.woodShade} strokeWidth={3} strokeLinecap="round" />
      <Path d="M0 -46 V-31" stroke={p.woodLine} strokeWidth={1.500} />
      <Ellipse cx={0} cy={-22} rx={26} ry={6.500} fill={stone} />
      <Ellipse cx={0} cy={-22} rx={19} ry={4.200} fill={p.hole} />
      <Path d="M-6 -33 H6 L4.800 -23 C3 -21.800 -3 -21.800 -4.800 -23 Z" fill={p.woodLight} />
      <Path d="M1.500 -33 H6 L4.800 -23 C4 -22.400 2.500 -22.100 1 -22.100 Z" fill={p.wood} />
      <Path d="M-26 -22 C-26 -13.500 26 -13.500 26 -22 L24.500 -3 C23 3.500 -23 3.500 -24.500 -3 Z" fill={stone} />
      <Path d="M11 -16.300 C19 -17.300 26 -19 26 -22 L24.500 -3 C23.800 0 16 1.700 7 2 C10 -4 11.500 -10 11 -16.300 Z" fill={stoneShade} />
      <Path d="M-25.300 -12 C-16 -7.500 14 -7.500 25.200 -12 M-14 -15.600 L-13.600 -9 M4 -14.900 L4 -8.200 M-5 -8 L-4.600 1.600 M-18.500 -9.400 L-17.800 0 M13 -8.600 L12.400 1" stroke={stoneShade} strokeWidth={1.500} strokeLinecap="round" fill="none" />
      <Path d="M-28 -52 L-16 -69 H16 L28 -52 Z" fill={p.roof} />
      <Path d="M8 -69 H16 L28 -52 H12 Z" fill={p.roofShade} />
      <Rect x={-29.500} y={-54} width={59} height={4.600} rx={2.300} fill={p.roofLight} />
      <Path d="M-14 -62 q4 3 8 0 M-2 -62 q4 3 8 0 M-20 -57.500 q4 3 8 0 M-8 -57.500 q4 3 8 0" stroke={p.roofShade} strokeWidth={1.300} strokeLinecap="round" fill="none" />
      {/* a little moss where it is wet */}
      <Path d="M-24 -3.500 C-19 -7 -13 -4.500 -10 0.800 C-16 1.200 -22 -0.500 -24 -3.500 Z" fill={c.tree} />
    </G>
  );
}

const Bench = ({ x, y, turn, p }: { x: number; y: number; turn: number; p: Paint }) => (
  <G transform={`translate(${x} ${y}) rotate(${turn})`}>
    <Ellipse cx={2} cy={11.500} rx={34} ry={3.400} fill={p.shadow} />
    <Path d="M-24 2 L-26 11 M24 2 L26 11" stroke={p.woodShade} strokeWidth={4} strokeLinecap="round" />
    <Rect x={-32} y={-4.500} width={64} height={5} rx={2.500} fill={p.woodLight} />
    <Path d="M-32 -1.500 H32 V0.500 A2.500 2.500 0 0 1 29.500 3 H-29.500 A2.500 2.500 0 0 1 -32 0.500 Z" fill={p.wood} />
  </G>
);

/** A lamb on wheels to pull along, a ball, two blocks and a spinning top, left where somebody was playing. */
function Toys({ p }: { p: Paint }) {
  return (
    <>
      <G transform="translate(73 205)">
        <Ellipse cx={1} cy={0} rx={12} ry={2} fill={p.shadow} />
        <Path d="M10 -3.500 C16 -3 17 1 22 3.500" stroke={BRIGHT.red} strokeWidth={1.300} strokeLinecap="round" fill="none" />
        <Path d="M-4.500 -8 V-3 M4.500 -8 V-3" stroke={BRIGHT.hoof} strokeWidth={2} />
        <Path d="M-8 -11 C-9 -15 -5 -17.500 -2 -16 C0 -18.500 5 -18 6 -15 C9 -14.500 9 -9 6 -8 C4 -6.500 -4 -6.500 -6 -8 C-7.500 -8.500 -8 -9.500 -8 -11 Z" fill={BRIGHT.cream} />
        <Path d="M8 -13 C8.600 -10.500 7.800 -8.600 6 -8 C4 -6.500 -4 -6.500 -6 -8 C-1 -8 5 -9 8 -13 Z" fill={BRIGHT.creamShade} />
        <Ellipse cx={9} cy={-15} rx={4} ry={3.600} fill="#F1E2CC" />
        <Circle cx={10.300} cy={-15.300} r={0.800} fill={BRIGHT.ink} />
        <Rect x={-9} y={-4.500} width={18} height={2.600} rx={1.300} fill={p.woodLight} />
        <Path d={spot(-5.500, -1.600, 2.200) + spot(5.500, -1.600, 2.200)} fill={BRIGHT.red} />
      </G>
      <G transform="translate(23 214)">
        <Ellipse cx={1} cy={0} rx={8} ry={1.700} fill={p.shadow} />
        <Circle cx={0} cy={-7} r={7} fill={BRIGHT.red} />
        <Path d="M-6.800 -8.600 C-3 -5.600 3 -5.600 6.800 -8.600 C7.200 -6.600 7 -5.200 6.400 -4 C2.500 -1.600 -2.500 -1.600 -6.400 -4 C-7 -5.200 -7.200 -6.600 -6.800 -8.600 Z" fill={BRIGHT.cream} />
        <Path d="M3 -13.300 C8 -11 8.500 -4 4.500 -1.600 C3 -0.600 1 0 -1 0 C4 -3 5 -8.500 3 -13.300 Z" fill="#8E4A38" opacity={0.28} />
      </G>
      <G transform="translate(96 224)">
        <Ellipse cx={4} cy={0} rx={13} ry={2} fill={p.shadow} />
        <Path d="M-7 -9 H1 A1 1 0 0 1 2 -8 V0 H-7 Z" fill={BRIGHT.gold} />
        <Path d="M4 -9 H12 A1 1 0 0 1 13 -8 V0 H4 Z" fill={BRIGHT.mint} />
        <Path d="M-1.500 -18 H6.500 A1 1 0 0 1 7.500 -17 V-9 H-1.500 Z" fill={BRIGHT.coral} />
        <Path d="M-0.500 -9 H2 V0 H-0.500 Z M10.500 -9 H13 V0 H10.500 Z M5 -18 H7.500 V-9 H5 Z" fill="#5B4130" opacity={0.18} />
      </G>
    </>
  );
}

/** Stones laid in rings round the middle of the square, where the theatre goes. */
const RINGS = (() => {
  const next = stream(9);
  const out = { top: '', under: '' };
  for (const [rx, n] of [[178, 34], [140, 28], [104, 22]] as const) {
    for (let i = 0; i < n; i++) {
      if (next() < 0.16) continue;
      const a = (i / n) * 6.283;
      const x = 195 + Math.cos(a) * rx;
      const y = 226 + Math.sin(a) * rx * 0.24;
      const r = (5.4 + next() * 2.4) * (0.84 + Math.sin(a) * 0.2);
      out.under += spot(x + 0.6, y + 1.3, r, r * 0.36);
      out.top += spot(x, y, r, r * 0.36);
    }
  }
  return out;
})();

const STARS = [[20, 46, 1.1], [64, 20, 1], [108, 32, 1.3], [150, 14, 0.9], [188, 30, 1.1], [236, 18, 1.2], [272, 40, 0.9], [226, 78, 0.9], [128, 74, 1], [84, 82, 0.9], [200, 116, 0.9], [298, 30, 0.9]].map(([x, y, r]) => spot(x, y, r)).join('');

export function EmojiScene({ height = 300, mood = 'play' }: SceneProps) {
  const won = mood === 'won';
  return (
    <SceneFrame name="emoji" height={height} fade={0.28} day={['#F6E3C0', '#FBEFD6']} night={['#141F3D', '#22305A']}>
      {({ dark }) => {
        const c: Tones = dark ? NIGHT : DAY;
        const p = paintFor(dark);
        const dy = (height - 300) * 0.5;
        const air = (color: string, k: number) => mixColors(color, dark ? '#2B3965' : '#F9ECCF', k);
        // in the evening every other lantern has been lit already
        const lit = (l: Lantern) => won || (dark && l.i % 2 === 0);
        return (
          <>
            <Defs>
              <RadialGradient id="emoji-glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.glow} stopOpacity={0.9} />
                <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="emoji-light" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFCB7C" stopOpacity={dark ? 0.55 : 0.5} />
                <Stop offset="1" stopColor="#FFCB7C" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {dark ? (
              <>
                <Path d={STARS} fill={p.star} opacity={0.85} />
                <Path d="M116 8 A10 10 0 1 0 126 22.500 A8.400 8.400 0 0 1 116 8 Z" fill={p.light} />
              </>
            ) : null}
            <G transform={`translate(0 ${dy})`}>
              <Ellipse cx={196} cy={158} rx={180} ry={92} fill="url(#emoji-glow)" />
              {/* the hills beyond, and the road that comes down from them */}
              <Path d="M100 190 V142 C122 128 146 120 168 126 C186 131 196 122 214 116 C236 109 262 118 290 132 V190 Z" fill={c.hillFar} />
              <Path d="M100 190 V156 C130 146 156 140 184 148 C204 154 226 140 250 138 C268 137 282 142 296 148 V190 Z" fill={c.hill} />
              <Path d="M206 149 C222 146 232 139.500 250 138 C268 137 282 142 296 148 V190 H214 C230 178 222 160 206 149 Z" fill={c.hillShade} />
              <Path d="M194 190 C196 178 212 172 208 163 C205 157 196 156 198 151 L200.500 151.500 C200 155 212 157 214.500 163 C217.500 172 208 180 212 190 Z" fill={c.path} />
              <Path d="M182 166 C178.500 156 180 146 183.500 139 C187 146 188.500 156 185 166 Z M190 168 C187.500 160 188.500 153 191 148 C193.500 153 194.500 160 192 168 Z M222 164 C219 155 220.500 146 223.500 140 C226.500 146 228 155 225 164 Z" fill={c.tree} />
              <Path d="M183.800 139.600 C187 146 188.500 156 185 166 H183.600 C185.500 157 185.200 147 183.800 139.600 Z M223.800 140.600 C226.500 146 228 155 225 164 H223.600 C225.400 156 225 148 223.800 140.600 Z" fill={c.treeShade} />
              {/* the far end of the square: small houses, paler for being farther away */}
              <Path d="M142 190 V138 H172 V190 Z" fill={air(c.plaster, 0.35)} />
              <Path d="M166 138 H172 V190 H166 Z" fill={air(c.plasterShade, 0.35)} />
              <Path d="M138 139 L145 127 H170 L176 139 Z" fill={air(p.roof, 0.5)} />
              <Path d="M226 190 V142 H252 V190 Z" fill={air(c.sand, 0.35)} />
              <Path d="M222 143 L228 132 H250 L255 143 Z" fill={air(p.roof, 0.5)} />
              <Path d="M151 150 h6 v9 h-6 Z M234 152 h6 v8 h-6 Z M236 190 V176 C236 169 246 169 246 176 V190 Z" fill={dark ? c.pane : air(c.pane, 0.5)} opacity={dark ? 0.6 : 1} />
              {/* the middle houses */}
              <Path d="M92 194 V112 H142 V194 Z" fill={c.sand} />
              <Path d="M133 112 H142 V194 H133 Z" fill={c.sandShade} />
              <Path d="M84 116 L94 95 H140 L149 116 C149 118 148 119 146.500 119 H86.500 C85 119 84 118 84 116 Z" fill={air(p.roof, 0.22)} />
              <Path d="M84 116 H149 C149 118 148 119 146.500 119 H86.500 C85 119 84 118 84 116 Z" fill={air(p.roofShade, 0.2)} />
              <Path d={TILES.left} stroke={air(p.roofShade, 0.15)} strokeWidth={1.300} strokeLinecap="round" fill="none" />
              <Path d="M250 194 V114 H302 V194 Z" fill={c.plaster} />
              <Path d="M290 114 H302 V194 H290 Z" fill={c.plasterShade} />
              <Path d="M242 118 L252 97 H302 V121 H244.500 C243 121 242 120 242 118 Z" fill={air(p.roof, 0.22)} />
              <Path d="M242 118 H302 V121 H244.500 C243 121 242 120 242 118 Z" fill={air(p.roofShade, 0.2)} />
              <Path d={TILES.right} stroke={air(p.roofShade, 0.15)} strokeWidth={1.300} strokeLinecap="round" fill="none" />
              <Window x={112} y={161} w={12} h={15} pane={c.pane} frame={c.sandShade} shutter={c.mint} shade={c.mintShade} />
              <Window x={264} y={136} w={12} h={16} pane={c.pane} frame={c.plasterShade} shutter={c.blue} shade={c.blueShade} />
              <Path d="M262 194 V174 C262 162 280 162 280 174 V194 Z" fill={c.mint} />
              <Path d="M271 165 C277 165 280 169 280 174 V194 H271 Z" fill={c.mintShade} />
              {/* the square */}
              <Path d="M-10 196 C60 188 130 186 196 186 C262 186 330 188 400 196 V520 H-10 Z" fill={c.square} />
              <Path d="M-10 216 C60 206 130 203 196 203 C262 203 330 206 400 216 V520 H-10 Z" fill={c.squareNear} />
              <Path d={RINGS.under} fill={c.ringShade} opacity={0.7} />
              <Path d={RINGS.top} fill={c.ring} />
              {/* the house on the right, rose-washed, with the almond tree behind it */}
              <Path d="M302 206 V90 H400 V210 Z" fill={c.rose} />
              <Path d="M302 90 H400 V104 C370 98 332 98 302 103 Z" fill={c.roseShade} />
              <Path d="M334 54 V34 H348 V54 Z" fill={c.rose} />
              <Path d="M342 36 H348 V54 H342 Z" fill={c.roseShade} />
              <Rect x={331.500} y={31} width={19} height={5} rx={2} fill={p.roofLight} />
              <Path d="M290 91 L304 52 H402 V95 H293 C291 95 289.500 93 290 91 Z" fill={p.roof} />
              <Path d="M304 52 H402 V56.500 H302.400 Z" fill={p.roofLight} />
              <Path d="M290 90 H402 V95 H293 C291 95 289.500 93 290 90 Z" fill={p.roofShade} />
              <Path d={TILES.near} stroke={p.roofShade} strokeWidth={1.600} strokeLinecap="round" fill="none" />
              <Window x={313} y={112} w={18} h={24} pane={c.pane} frame={c.plaster} shutter={c.mint} shade={c.mintShade} />
              <Window x={363} y={112} w={18} h={24} pane={c.pane} frame={c.plaster} shutter={c.mint} shade={c.mintShade} />
              {dark ? <Ellipse cx={372} cy={126} rx={40} ry={34} fill="url(#emoji-light)" opacity={0.7} /> : null}
              <Path d={GREENS} fill={p.leaf} />
              <Path d={BLOOMS} fill={BRIGHT.coral} />
              <Path d="M308 142 H336 L334 148 H310 Z M358 142 H386 L384 148 H360 Z" fill={p.wood} />
              {/* the house on the left, where the steps are */}
              <Path d="M-12 210 V100 L34 62 L84 100 V204 Z" fill={c.plaster} />
              <Path d="M75 94 L84 100 V204 L75 205 Z" fill={c.plasterShade} />
              <Path d="M-20 107 L34 62 L92 107 L86 109 L34 70 L-14 109 Z" fill={c.plasterShade} />
              <Path d="M-26 103 L31 55.500 C33 54 35.500 54 37.500 55.500 L97 103 C98.500 104.500 97.500 107 95.500 107 H91 L34.500 63 L-20 108 Z" fill={p.roof} />
              <Path d="M37.500 55.500 L97 103 C98.500 104.500 97.500 107 95.500 107 H91 L34.500 63 V54.400 C35.600 54.400 36.700 54.900 37.500 55.500 Z" fill={p.roofShade} />
              <Circle cx={34} cy={86} r={6} fill={c.plasterShade} />
              <Circle cx={34} cy={86} r={4.200} fill={c.pane} opacity={dark ? 0.9 : 0.55} />
              <Path d={ROSE.back} fill={p.leafShade} />
              <Path d={ROSE.front} fill={p.leaf} />
              <Path d={ROSE.bloom} fill={BRIGHT.coral} />
              <Path d="M26 198 V170 C26 152 58 152 58 170 V198 Z" fill={c.plasterShade} />
              <Path d="M29 198 V171 C29 156.500 55 156.500 55 171 V198 Z" fill={c.blue} />
              <Path d="M42 160 C50 160 55 164 55 171 V198 H42 Z" fill={c.blueShade} />
              <Path d="M35.500 163.500 V198 M48.500 163.500 V198" stroke={c.blueShade} strokeWidth={1.300} />
              <Circle cx={45.500} cy={182} r={1.700} fill={BRIGHT.gold} />
              <Path d="M16 198 H68 V206 H16 Z" fill={c.ring} />
              <Path d="M16 203 H68 V207 H16 Z M6 212 H80 V216 H6 Z M-4 221 H92 V225 H-4 Z" fill={c.ringShade} />
              <Path d="M6 207 H80 V212.500 H6 Z M-4 216 H92 V221.500 H-4 Z" fill={c.ring} />
              <Toys p={p} />
              <Well x={342} y={228} p={p} c={c} dark={dark} />
              <Bench x={134} y={232} turn={-3} p={p} />
              <Bench x={258} y={234} turn={3} p={p} />
              {/* the almond bough over the roof */}
              <Path d={BOUGH} fill={c.bough} />
              <Path d={BLOSSOM.shade} fill={c.petalShade} />
              <Path d={BLOSSOM.face} fill={c.petal} />
              <Path d={BLOSSOM.light} fill={c.petalLight} />
              {/* the lanterns */}
              <Path d={STRANDS[0].rope} stroke={c.rope} strokeWidth={1.200} fill="none" opacity={0.8} />
              <Path d={STRANDS[1].rope} stroke={c.rope} strokeWidth={1.600} fill="none" />
              <Path d={FIXED.strings} stroke={c.rope} strokeWidth={1.200} strokeLinecap="round" />
              {LANTERNS.filter(lit).map(l => <Circle key={`${l.x}`} cx={l.x} cy={l.y} r={l.r * 3.1} fill="url(#emoji-light)" />)}
              {PAPER.map((k, n) => {
                const on = all(paper.body, l => l.paper === n && lit(l));
                const off = all(paper.body, l => l.paper === n && !lit(l));
                return (
                  <React.Fragment key={k.face}>
                    {off ? <Path d={off} fill={dark ? mixColors(k.face, '#2B3965', 0.32) : k.face} /> : null}
                    {off ? <Path d={all(paper.shade, l => l.paper === n && !lit(l))} fill={dark ? mixColors(k.shade, '#2B3965', 0.32) : k.shade} /> : null}
                    {on ? <Path d={on} fill={k.lit} /> : null}
                    {on ? <Path d={all(paper.core, l => l.paper === n && lit(l))} fill={k.glow} /> : null}
                  </React.Fragment>
                );
              })}
              <Path d={FIXED.ribs} stroke="#8A4B33" strokeWidth={0.900} strokeLinecap="round" fill="none" opacity={0.28} />
              <Path d={FIXED.caps} fill={p.woodShade} />
              {won ? (
                <>
                  <Path d={PETALS[0]} fill={c.petalShade} />
                  <Path d={PETALS[1]} fill={dark ? c.petalLight : '#F2B6A8'} />
                </>
              ) : null}
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
}
