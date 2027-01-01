// Manna: the camp in the wilderness at first light. Low tents under a great mountain, one thread of smoke, a jar and a
// basket set out, and all over the ground the small white flakes, like frost. At night the same camp sleeps under the
// stars, the last embers are red, and the flakes have begun to glow. Won: the sun comes up, the basket is full, and a few
// sleepy animals have come out to eat.

import React, { memo } from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { stream } from '../day';
import { BRIGHT, paintFor, type Paint } from '../paint';
import { patch, spot } from './brush';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  glow: '#F8C995',
  far: '#EFD8C0',
  mount: '#E6C3A9',
  mountMid: '#DAB097',
  mountShade: '#CC9C86',
  sandFar: '#EFDAB6',
  sand: '#E9D0A6',
  sandShade: '#DABB8E',
  sandNear: '#EFDBB5',
  hair: '#8E6140',
  hairLight: '#A67650',
  hairShade: '#6F4A31',
  linen: '#F8EEDB',
  linenShade: '#DECBA9',
  leafLight: '#B4BE8C',
  leaf: '#9CAA74',
  leafShade: '#83935E',
  flake: '#FFFDF6',
  flakeShade: '#DCC7A2',
  frost: '#FFFAEE',
  smoke: '#FFF6E6',
  inside: '#5B4130',
  rug: '#B25A3D',
  bedA: '#B98554',
  bedB: '#D9B98C',
};
type Tones = typeof DAY;
/** The sun is up. */
const DAY_WON: Tones = {
  ...DAY,
  glow: '#FFD688',
  mount: '#F2CDA4',
  mountMid: '#E5B791',
  mountShade: '#D5A180',
  sandFar: '#F6E1B2',
  sand: '#F0D6A2',
  sandShade: '#DFBD86',
  sandNear: '#F6E0B2',
};
const NIGHT: Tones = {
  glow: '#41558F',
  far: '#25355F',
  mount: '#34467B',
  mountMid: '#2B3B6C',
  mountShade: '#22305C',
  sandFar: '#33456F',
  sand: '#2C3C66',
  sandShade: '#22315A',
  sandNear: '#30426E',
  hair: '#4A3B45',
  hairLight: '#665063',
  hairShade: '#332A3A',
  linen: '#8E88A0',
  linenShade: '#6B6785',
  leafLight: '#4C7272',
  leaf: '#3B6063',
  leafShade: '#2C4C55',
  flake: '#FFF3D2',
  flakeShade: '#8A8BA6',
  frost: '#9FB0DC',
  smoke: '#A3AED2',
  inside: '#E39A4C',
  rug: '#9C5440',
  bedA: '#A85F38',
  bedB: '#C07A45',
};
/** The first red of the morning, still dark enough to read by. */
const NIGHT_WON: Tones = {
  ...NIGHT,
  glow: '#E88F6B',
  far: '#3C3767',
  mount: '#5D4E83',
  mountMid: '#4B4174',
  mountShade: '#3A3566',
  sandFar: '#53497B',
  sand: '#473F70',
  sandShade: '#352F5C',
  sandNear: '#4D4476',
  smoke: '#C7B4CC',
};

/* ------------------------------ the ground ------------------------------ */

/** Where the flakes lie thickest: across, down, and how far they reach. */
const DRIFTS = [[138, 170, 40], [60, 178, 40], [18, 186, 34], [250, 190, 48], [322, 184, 40], [384, 180, 30], [120, 200, 54], [196, 204, 50], [34, 214, 50], [300, 206, 56], [366, 214, 44], [110, 232, 64], [214, 232, 66], [330, 240, 62], [30, 252, 60], [150, 268, 74], [270, 272, 74], [370, 280, 56], [70, 296, 70], [210, 312, 80], [330, 318, 70]] as const;

/** Flakes in drifts, like frost: one path for each size, and one for the white breath under them. */
function manna(seed: number): { frost: string; far: string; near: string; under: string; glow: string } {
  const next = stream(seed);
  const out = { frost: '', far: '', near: '', under: '', glow: '' };
  for (const [cx, cy, reach] of DRIFTS) {
    const deep = (cy - 146) / 110;
    out.frost += patch(cx, cy, reach * 0.95, 2.6 + deep * 7, next);
    for (let i = 0; i < 17; i++) {
      // most of them near the middle of the drift
      const a = next() * 6.283;
      const d = Math.pow(next(), 0.8);
      const x = cx + Math.cos(a) * d * reach * 1.1;
      const y = cy + Math.sin(a) * d * (4 + deep * 15);
      const r = (0.7 + deep * 1.9) * (0.55 + next() * next() * 1.1);
      // (none behind the title)
      if (x < 152 && y < 184) continue;
      if (r < 1.5) out.far += spot(x, y, r, r * 0.74);
      else {
        out.under += spot(x + r * 0.18, y + r * 0.32, r, r * 0.76);
        out.near += spot(x, y, r, r * 0.76);
        out.glow += spot(x, y, r * 2.3, r * 1.8);
      }
    }
  }
  return out;
}
const MANNA = manna(11);

/* ------------------------------ the camp ------------------------------ */

type At = { x: number; y: number; s: number; flip?: boolean };
const at = ({ x, y, s, flip }: At) => `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;

/** A long low tent of woven cloth on three poles, open at the front. It stands on (x, y), its middle. */
function Tent({ light, face, shade, band, c, lamp, ...place }: At & { light: string; face: string; shade: string; band: string; c: Tones; lamp: boolean }) {
  return (
    <G transform={at(place)}>
      <Path d="M-62 -14 L-79 1 M66 -13 L85 1 M-30 -41 L-31 -46 M6 -47 L6.5 -52 M38 -40 L39 -45" stroke={shade} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M-34 -27 L-28 0 H33 L39 -26 Z" fill={c.inside} />
      {lamp ? <Path d="M-34 -27 L-28 0 H33 L39 -26 Z" fill="url(#manna-lamp)" /> : null}
      <Path d="M-27 0 L-24 -3.6 H29 L32 0 Z" fill={c.rug} />
      <Path d="M14 -3 a2.8 2.8 0 0 1 0 -5.6 H26 a2.8 2.8 0 0 1 0 5.6 Z" fill={c.bedA} />
      <Path d="M15.5 -8.6 a2.4 2.4 0 0 1 0 -4.8 H24 a2.4 2.4 0 0 1 0 4.8 Z" fill={c.bedB} />
      <Path d="M-62 -14 C-52 -16 -40 -21 -31 -26 C-31 -16 -28 -8 -22 0 H-67 C-65 -5 -63 -9 -62 -14 Z" fill={face} />
      <Path d="M66 -13 C58 -15 46 -20 37 -25 C37 -16 34 -8 28 0 H72 C69 -5 67 -9 66 -13 Z" fill={shade} />
      <Path d="M-44 -18 C-42 -11 -41 -5 -41 0 M50 -17 C51 -11 53 -5 54 0" stroke={band} strokeWidth={1.2} strokeLinecap="round" opacity={0.3} fill="none" />
      <Path d="M-62 -14 C-52 -20 -40 -32 -30 -41 C-20 -36 -8 -38 6 -47 C16 -38 28 -36 38 -40 C48 -32 58 -20 66 -13 C58 -15 46 -20 37 -25 C28 -20 16 -20 5 -27 C-8 -20 -20 -20 -31 -26 C-40 -21 -52 -16 -62 -14 Z" fill={light} />
      <Path d="M6 -47 C16 -38 28 -36 38 -40 C48 -32 58 -20 66 -13 C58 -15 46 -20 37 -25 C36 -30 37 -34 36 -38 C26 -35 14 -38 6 -47 Z" fill={face} />
      <Path d="M-55 -17.8 C-47 -21 -38 -27 -30.5 -32 C-20 -26.5 -8 -26.5 5.3 -33.5 C16 -26.5 28 -26.5 37.4 -31 C46 -25 53 -20 59 -16.8" stroke={band} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M5 -26.5 V0" stroke={band} strokeWidth={1.6} />
    </G>
  );
}

/** The rest of the camp, far off: across, and how big. */
const FAR_TENTS = [[146, 0.7], [160, 0.95], [176, 0.75], [300, 0.9], [318, 0.7], [368, 0.8], [384, 1]] as const;
const n1 = (v: number) => Math.round(v * 10) / 10;
const farTents = (door: boolean) => FAR_TENTS.map(([x, s]) => (door ? `M${n1(x - 2 * s)} 152 L${x} ${n1(152 - 5.5 * s)} L${n1(x + 2 * s)} 152 Z` : `M${n1(x - 9 * s)} 152 Q${n1(x - 3 * s)} ${n1(152 - 4 * s)} ${x} ${n1(152 - 9.5 * s)} Q${n1(x + 3.4 * s)} ${n1(152 - 4 * s)} ${n1(x + 9 * s)} 152 Z`)).join(' ');
const FAR_CAMP = farTents(false);
const FAR_DOORS = farTents(true);

function Acacia({ c, p, ...place }: At & { c: Tones; p: Paint }) {
  return (
    <G transform={at(place)}>
      <Ellipse cx={4} cy={0} rx={30} ry={3.6} fill={p.shadow} />
      <Path d="M-5 1 C-3 -14 -5 -30 -15 -46 C-20 -54 -27 -60 -34 -64 L-32 -66 C-24 -63 -16 -57 -10 -48 C-7 -43 -4 -38 -2 -33 C-1 -44 3 -56 11 -66 L14.5 -65 C8 -54 5 -44 4.5 -34 C10 -42 19 -51 30 -58 L32 -55.5 C21 -47 11 -36 7 -24 C5 -16 5 -8 6.5 1 Z" fill={p.trunk} />
      <Path d="M1 1 C2 -12 1 -24 4.5 -34 C10 -42 19 -51 30 -58 L32 -55.5 C21 -47 11 -36 7 -24 C5 -16 5 -8 6.5 1 Z" fill={p.trunkShade} />
      <Path d="M-52 -63 C-56 -67 -52 -73 -45 -73 C-44 -79 -34 -82 -28 -79 C-24 -87 -10 -90 -2 -86 C5 -93 20 -92 26 -85 C34 -88 45 -84 46 -77 C54 -77 59 -70 55 -65 C52 -60 42 -59 34 -61 C24 -57 12 -58 6 -61 C-2 -58 -14 -58 -20 -62 C-30 -58 -46 -58 -52 -63 Z" fill={c.leaf} />
      <Path d="M-52 -63 C-44 -66 -32 -64 -22 -67 C-12 -64 0 -64 8 -67 C18 -64 32 -65 40 -68 C46 -66 52 -67 56 -69 C57 -67 56.5 -66 55 -65 C52 -60 42 -59 34 -61 C24 -57 12 -58 6 -61 C-2 -58 -14 -58 -20 -62 C-30 -58 -46 -58 -52 -63 Z" fill={c.leafShade} />
      <Path d="M-46 -71 C-43 -77 -34 -79 -28 -76 C-25 -83 -12 -87 -3 -83 C-10 -82 -18 -79 -22 -73 C-30 -75 -40 -74 -46 -71 Z M0 -83 C7 -90 19 -89 25 -83 C17 -84 8 -83 4 -79 C3 -81 2 -82 0 -83 Z" fill={c.leafLight} />
    </G>
  );
}

/** A broom bush, with the dew still on it. */
function Broom({ c, dew, ...place }: At & { c: Tones; dew: string }) {
  return (
    <G transform={at(place)}>
      <Path d="M-2 0 C-6 -6 -10 -10 -15 -12 M-1 0 C-4 -8 -7 -14 -9 -20 M0 0 C-1 -9 -1 -17 1 -25 M1 0 C3 -8 6 -14 10 -19 M2 0 C6 -5 10 -8 16 -10" stroke={c.leafShade} strokeWidth={1.7} strokeLinecap="round" fill="none" />
      <Path d="M-5.5 -11 L-10 -14 M-0.8 -14 L-4.5 -19 M-0.8 -11 L4 -17 M4.5 -10.5 L9 -12" stroke={c.leaf} strokeWidth={1.5} strokeLinecap="round" />
      <Path d={spot(-15.3, -12.3, 1.5) + spot(-9, -20.5, 1.5) + spot(1.2, -25.5, 1.6) + spot(10.3, -19.5, 1.5) + spot(16.3, -10.2, 1.5) + spot(4.3, -17.3, 1.2)} fill={dew} />
    </G>
  );
}

function Jar({ p, ...place }: At & { p: Paint }) {
  return (
    <G transform={at(place)}>
      <Path d="M-5 -24 H5 C4.6 -21 5 -19.5 7.5 -18 C12 -15 13 -11 12.4 -7.5 C11.8 -3 8.6 0 5 0 H-5 C-8.6 0 -11.8 -3 -12.4 -7.5 C-13 -11 -12 -15 -7.5 -18 C-5 -19.5 -4.6 -21 -5 -24 Z" fill={p.roof} />
      <Path d="M1 -24 H5 C4.6 -21 5 -19.5 7.5 -18 C12 -15 13 -11 12.4 -7.5 C11.8 -3 8.6 0 5 0 H-2 C3.6 -2 6.6 -6 6.4 -10.5 C6.2 -15 1.6 -17 1 -24 Z" fill={p.roofShade} />
      <Rect x={-7} y={-26.4} width={14} height={3.8} rx={1.9} fill={p.roofLight} />
      <Path d="M-12 -12.5 C-6 -10.5 6 -10.5 12 -12.5" stroke={p.wall} strokeWidth={1.5} fill="none" strokeLinecap="round" />
      <Path d="M-8.4 -9 C-8.2 -6 -7.4 -4.2 -6 -3" stroke={p.roofLight} strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </G>
  );
}

function Basket({ p, full, ...place }: At & { p: Paint; full: boolean }) {
  return (
    <G transform={at(place)}>
      <Ellipse cx={0} cy={-13} rx={14} ry={3.4} fill={p.hole} />
      {full ? <Path d="M-13.4 -12.5 C-14 -17 -10 -18.5 -8 -18 C-7 -22 -1 -23 1 -20.5 C4 -22.5 8.5 -21 8.5 -17.5 C12 -18 14 -15.5 13.4 -12.5 C10 -9.5 -10 -9.5 -13.4 -12.5 Z" fill={BRIGHT.cream} /> : null}
      <Path d="M-14 -13 C-10 -9.6 10 -9.6 14 -13 L11.4 -2.4 C11 -0.8 9.6 0 8 0 H-8 C-9.6 0 -11 -0.8 -11.4 -2.4 Z" fill={p.woodLight} />
      <Path d="M5 -10.7 C9 -11.2 12.4 -12 14 -13 L11.4 -2.4 C11 -0.8 9.6 0 8 0 H2 C5 -3 6 -7 5 -10.7 Z" fill={p.wood} />
      <Path d="M-12.8 -7.8 C-7 -5.4 7 -5.4 12.8 -7.8 M-12 -4 C-6 -1.8 6 -1.8 12 -4" stroke={p.woodLine} strokeWidth={1.1} fill="none" opacity={0.6} />
      <Path d="M-14.4 -13 C-10 -9 10 -9 14.4 -13" stroke={p.board} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    </G>
  );
}

/* ------------------------------ who has come out to eat ------------------------------ */

const COAT = { donkey: '#A39182', donkeyShade: '#8F7D6F', muzzle: '#EAD8BF', mane: '#5C4A3F', ear: '#EDBCAB', face: '#F1E2CC', lambEar: '#E9D3BA', quail: '#A8743A', quailShade: '#8A5C2C' };

/** All of them are still half asleep: their eyes are shut. */
function Animals({ p }: { p: Paint }) {
  const shut = { stroke: BRIGHT.ink, strokeWidth: 1.2, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <>
      {/* a donkey with its nose in the basket, and a quail asleep on its back */}
      <G transform="translate(169 190)">
        <Ellipse cx={-2} cy={0} rx={25} ry={3.4} fill={p.shadow} />
        <Path d="M-20 -25 C-25 -23 -25.5 -17 -24.5 -12" stroke={COAT.donkeyShade} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <Path d="M-26.6 -13 C-26 -15 -23 -15 -22.6 -13 C-22.6 -10 -23.6 -7.6 -24.6 -6.6 C-25.8 -7.6 -26.8 -10 -26.6 -13 Z" fill={COAT.mane} />
        <Path d="M-10.5 -14 V-2.5 M10 -14 V-2.5" stroke={COAT.donkeyShade} strokeWidth={4.4} strokeLinecap="round" />
        <Path d="M-12.7 -2.8 H-8.3 V-2 A1.5 1.5 0 0 1 -9.8 -0.5 H-11.2 A1.5 1.5 0 0 1 -12.7 -2 Z M7.8 -2.8 H12.2 V-2 A1.5 1.5 0 0 1 10.7 -0.5 H9.3 A1.5 1.5 0 0 1 7.8 -2 Z" fill={COAT.mane} />
        <Path d="M21 -31 C16.5 -37 14.5 -45 16.5 -48.5 C21 -47 25.5 -39 25.5 -32 Z" fill={COAT.donkeyShade} />
        <Path d="M-19 -13 C-23.5 -18 -22.5 -29 -14 -31 C-6 -32.5 2 -29.5 9 -32 C15 -36 22 -35 26.5 -29.5 C31 -25 35 -19 36.5 -14 C37.5 -9.5 32.5 -7 29 -10 C25 -13 20 -17 17.5 -18.5 C16.5 -13.5 13 -11 9 -11.8 C3 -9.5 -6 -9.3 -12 -11.6 C-16 -11 -18 -12 -19 -13 Z" fill={COAT.donkey} />
        <Path d="M-19 -13 C-20.5 -14.7 -21.3 -17 -21.4 -19.4 C-14 -16.5 6 -16 17.5 -18.5 C16.5 -13.5 13 -11 9 -11.8 C3 -9.5 -6 -9.3 -12 -11.6 C-16 -11 -18 -12 -19 -13 Z" fill={COAT.donkeyShade} />
        <Path d="M-16.5 -14 V-2 M14.5 -14 V-2" stroke={COAT.donkey} strokeWidth={4.8} strokeLinecap="round" />
        <Path d="M-18.9 -2.4 H-14.1 V-1.6 A1.6 1.6 0 0 1 -15.7 0 H-17.3 A1.6 1.6 0 0 1 -18.9 -1.6 Z M12.1 -2.4 H16.9 V-1.6 A1.6 1.6 0 0 1 15.3 0 H13.7 A1.6 1.6 0 0 1 12.1 -1.6 Z" fill={BRIGHT.hoof} />
        <Path d="M7 -32 C13 -37 20 -36.5 24 -33" stroke={COAT.mane} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Path d="M30 -18 C34 -20 36.5 -17 37 -13.5 C37.6 -9 32.5 -6.5 29 -9.6 C26.5 -12 27 -16.5 30 -18 Z" fill={COAT.muzzle} />
        <Path d="M25 -30.5 C28 -37 35 -41.5 39.5 -41 C39.5 -36 34 -29.5 28.5 -27 Z" fill={COAT.donkey} />
        <Path d="M27.5 -31 C30 -35.5 34 -38.5 37 -38.8 C36.5 -35.5 33 -31.5 29.5 -29.4 Z" fill={COAT.ear} />
        <Path d="M25.6 -22.6 q2 1.8 4 -0.4" {...shut} />
        <Circle cx={25.4} cy={-18} r={2} fill={BRIGHT.coral} opacity={0.6} />
      </G>
      <G transform="translate(159 159.5)">
        <Path d="M-7.5 -4 C-8.5 -9.5 -3 -12.5 1.5 -11.5 C3.5 -14 8.5 -13.5 8.8 -9.8 C9 -7.6 7.6 -7 7.2 -5.4 C6 -1 1.5 0 -2 0 C-5.5 0 -7 -1.5 -7.5 -4 Z" fill={COAT.quail} />
        <Path d="M6.8 -5 C5 -1 1.5 0 -2 0 C-3.5 0 -4.8 -0.3 -5.8 -0.9 C-1 -2 3 -4.5 4.6 -7.6 Z" fill={p.wall} />
        <Path d="M4.6 -12.8 C4.5 -15.4 6 -16.6 7.6 -16.2" stroke={COAT.quailShade} strokeWidth={1.3} strokeLinecap="round" fill="none" />
        <Path d="M8.6 -10.6 L11 -9.4 L8.5 -8.6 Z" fill={BRIGHT.beak} />
        <Path d="M4.8 -9.8 q1.1 1 2.2 0" {...shut} strokeWidth={1} />
      </G>
      {/* a lamb, lying down to breakfast */}
      <G transform="translate(273 191)">
        <Ellipse cx={1} cy={0} rx={19} ry={3} fill={p.shadow} />
        <Path d="M-8 -3 C-12 -6 -10 -13 -5 -13 C-4 -18 3 -19.5 6 -16.5 C10 -19 16 -16 16 -11.5 C20 -9.5 19.5 -2.5 15 -1.5 C12 0.5 8 0 6 -0.5 C2 1 -2 0.5 -4 -0.6 C-6 -0.3 -7.5 -1.3 -8 -3 Z" fill={BRIGHT.cream} />
        <Path d="M16.8 -10.6 C19.6 -8.5 19 -2.5 15 -1.5 C12 0.5 8 0 6 -0.5 C2 1 -2 0.5 -4 -0.6 C-5 -0.45 -5.9 -0.7 -6.6 -1.2 C2 -2.5 13 -3.5 16.8 -10.6 Z" fill={BRIGHT.creamShade} />
        <Path d="M-17 -7.6 C-20 -9.5 -21 -12 -20 -13.4 C-17.5 -14.2 -14.5 -12 -14 -10 Z M-3.5 -12 C-0.5 -14.4 2 -14 2.6 -12.6 C2 -10 -1 -8.4 -3.6 -8.6 Z" fill={COAT.lambEar} />
        <Ellipse cx={-9} cy={-8} rx={6.8} ry={6.3} fill={COAT.face} />
        <Path d="M-14 -11.5 C-15 -15 -11.5 -16.5 -10 -15 C-9 -17.5 -5 -17 -5 -14.5 C-2.5 -14.5 -2.5 -11.5 -4.5 -11 C-7.5 -12.5 -11 -12.5 -14 -11.5 Z" fill={BRIGHT.cream} />
        <Path d="M-13 -8 q1.3 1.2 2.6 0 M-7.6 -8 q1.3 1.2 2.6 0 M-10.2 -4.8 q1.1 1 2.2 0" {...shut} />
        <Circle cx={-13.3} cy={-5.4} r={1.5} fill={BRIGHT.coral} opacity={0.6} />
        <Circle cx={-4.7} cy={-5.4} r={1.5} fill={BRIGHT.coral} opacity={0.6} />
      </G>
    </>
  );
}

/** Across, down and how big. */
const STARS = [[24, 30, 1.2], [96, 22, 1], [128, 52, 1.4], [150, 84, 0.9], [74, 104, 0.9], [176, 22, 1.1], [232, 30, 1.3], [272, 16, 0.9], [300, 44, 1.2], [344, 26, 1.4], [374, 54, 1], [318, 78, 0.9], [108, 96, 1.1], [14, 92, 1], [196, 92, 0.9], [284, 70, 1], [388, 92, 1.1], [60, 48, 0.9]] as const;

export const MannaScene = memo(function MannaScene({ height = 300, mood = 'play' }: SceneProps) {
  const won = mood === 'won';
  return (
    <SceneFrame name="manna" height={height} day={['#F6E3C0', '#FBEFD6']} night={won ? ['#1D2450', '#43386A'] : ['#141F3D', '#22305A']}>
      {({ dark }) => {
        const c = dark ? (won ? NIGHT_WON : NIGHT) : won ? DAY_WON : DAY;
        const p = paintFor(dark);
        const dy = (height - 300) * 0.44;
        return (
          <>
            <Defs>
              <RadialGradient id="manna-glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.glow} stopOpacity={0.9} />
                <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="manna-fire" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#F2A04C" stopOpacity={dark ? 0.55 : 0.28} />
                <Stop offset="1" stopColor="#F2A04C" stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="manna-lamp" cx="46%" cy="78%" r="62%">
                <Stop offset="0" stopColor="#FFE3A4" stopOpacity={1} />
                <Stop offset="0.45" stopColor="#F7BE68" stopOpacity={1} />
                <Stop offset="1" stopColor="#C97A3C" stopOpacity={1} />
              </RadialGradient>
              <LinearGradient id="manna-haze" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.sandFar} stopOpacity={0} />
                <Stop offset="1" stopColor={c.sandFar} stopOpacity={0.75} />
              </LinearGradient>
            </Defs>
            <Ellipse cx={178} cy={150 + dy} rx={200} ry={won ? 110 : 92} fill="url(#manna-glow)" />
            {dark ? (
              <G transform={`translate(0 ${dy * 0.5})`}>
                <Path d={STARS.map(([x, y, r]) => spot(x, y, r, r)).join('')} fill={p.star} opacity={won ? 0.35 : 0.85} />
                <Path d="M201 52 A15 15 0 1 0 212 77 A12.5 12.5 0 0 1 201 52 Z" fill={p.light} opacity={won ? 0.5 : 1} />
              </G>
            ) : null}
            <G transform={`translate(0 ${dy})`}>
              {won ? (
                <>
                  <Circle cx={170} cy={dark ? 124 : 112} r={dark ? 26 : 29} fill={dark ? '#F4B27C' : p.light} opacity={0.3} />
                  <Circle cx={170} cy={dark ? 124 : 112} r={18} fill={dark ? '#F7C08A' : p.light} />
                </>
              ) : null}
              {/* far ranges, and the mountain: every ridge has a side that looks to the morning, and one that does not */}
              <Path d="M-10 170 V138 C4 132 16 128 30 131 C44 134 54 124 70 122 C84 121 92 130 106 129 C118 128 126 119 140 120 C152 121 156 129 168 128 C184 127 190 118 204 120 V170 Z" fill={c.far} />
              <G strokeWidth={5} strokeLinejoin="round" strokeLinecap="round">
                <Path d="M268 166 L286 142 L297 128 L308 122 L317 111 L327 107 L338 114 L347 126 L360 131 L373 143 L389 147 L404 152 V166 Z" fill={c.mountMid} stroke={c.mountMid} />
                <Path d="M327 108 L323 120 L332 132 L327 146 L336 166 H404 V152 L389 147 L373 143 L360 131 L347 126 L338 114 Z" fill={c.mountShade} stroke={c.mountShade} />
                <Path d="M146 166 L160 149 L171 143 L178 129 L190 120 L195 106 L206 97 L215 95 L220 80 L229 73 L234 63 L242 59.5 L249 61 L256 55 L266 58 L272 70 L281 75 L286 89 L298 97 L304 113 L317 123 L324 140 L338 152 L348 166 Z" fill={c.mount} stroke={c.mount} />
                <Path d="M259 56 C251 68 264 79 257 94 C250 108 266 116 262 132 C260 146 268 156 272 166 H348 L338 152 L324 140 L317 123 L304 113 L298 97 L286 89 L281 75 L272 70 L266 58 Z" fill={c.mountShade} stroke={c.mountShade} />
                <Path d="M282 80 C275 92 286 102 282 116 C279 130 290 142 294 166 H308 C304 146 296 134 300 120 C302 110 292 104 287 91 Z" fill={c.mountMid} stroke={c.mountMid} strokeWidth={2.5} />
                <Path d="M215 97 C208 110 219 119 214 132 C210 145 221 154 224 166 H238 C234 152 226 142 230 129 C233 117 222 110 219 99 Z M190 122 C184 133 193 140 191 152 L194 166 H202 C201 152 196 144 197 135 Z" fill={c.mountMid} stroke={c.mountMid} strokeWidth={2} />
              </G>
              <Rect x={-10} y={112} width={420} height={44} fill="url(#manna-haze)" />
              {/* the plain, and the rest of the camp far off */}
              <Path d="M-10 152 C40 143 92 142 150 149 C210 156 280 150 400 148 V520 H-10 Z" fill={c.sandFar} />
              <Path d={FAR_CAMP} fill={c.hair} opacity={dark ? 0.9 : 0.55} />
              <Path d={FAR_DOORS} fill={c.inside} opacity={dark ? 0.9 : 0.5} />
              <Path d="M-10 180 C40 168 96 168 150 168 C210 168 330 161 400 163 V520 H-10 Z" fill={c.sand} />
              {/* a dune coming down toward you: one side has the light, and one does not */}
              <Path d="M-10 174 C14 162 40 156 64 157 C92 158 128 168 148 188 C164 204 172 228 166 256 C170 282 206 306 262 336 L330 520 H-10 Z" fill={c.sandNear} />
              <Path d="M64 157 C92 158 128 168 148 188 C164 204 172 228 166 256 C158 240 140 234 122 220 C100 202 96 186 90 175 C85 166 76 159 64 157 Z" fill={c.sandShade} opacity={0.8} />
              <Path d={MANNA.frost} fill={c.frost} opacity={dark ? 0.1 : 0.42} />
              {dark ? <Path d={MANNA.glow} fill={c.flake} opacity={0.12} /> : null}
              <Path d={MANNA.under} fill={c.flakeShade} opacity={dark ? 0.5 : 0.8} />
              <Path d={MANNA.far + MANNA.near} fill={c.flake} />
              <Tent x={184} y={165} s={0.55} flip light={c.linen} face={c.linenShade} shade={c.linenShade} band={p.roof} c={c} lamp={dark} />
              {dark ? <Ellipse cx={247} cy={172} rx={60} ry={9} fill="#F2A04C" opacity={0.16} /> : null}
              <Ellipse cx={249} cy={171} rx={60} ry={5} fill={p.shadow} />
              <Tent x={245} y={171} s={0.92} light={c.hairLight} face={c.hair} shade={c.hairShade} band={p.wall} c={c} lamp={dark} />
              <Acacia x={351} y={170} s={0.96} c={c} p={p} />
              {/* the fire, and its thread of smoke */}
              <Ellipse cx={302} cy={181} rx={46} ry={22} fill="url(#manna-fire)" />
              <Path d="M300.5 179 C296 165 305.5 157 302 143 C298.5 129 288 122 291.5 107 C294 96 305 91 302.5 78 C301 70 295 66 295 58 C298 65 305.5 69.5 307 78 C309 92 297.5 97 295.5 108 C293 122 304 129 306 143 C308 157 300.5 165 303 179 Z" fill={c.smoke} opacity={dark ? 0.5 : 0.85} />
              <Path d="M295 180 L310 178 M296 177.5 L309 181" stroke={p.trunkShade} strokeWidth={2.6} strokeLinecap="round" />
              <Path d={spot(301, 179, 2.2, 1.6) + spot(305.6, 180, 1.8, 1.3)} fill="#F08A3E" />
              <Path d={spot(293.5, 181.6, 3.4, 2.4) + spot(299.6, 183.4, 3.8, 2.6) + spot(306.6, 183.2, 3.6, 2.4) + spot(312, 181, 3, 2.1)} fill={p.stone} />
              <Path d="M291 183 a3.4 2.4 0 0 0 5.8 -0.6 a5 3 0 0 1 -5.8 0.6 Z M297 185.3 a3.8 2.6 0 0 0 6.3 -1 a5.4 3.4 0 0 1 -6.3 1 Z M304 185 a3.6 2.4 0 0 0 6.1 -1 a5 3 0 0 1 -6.1 1 Z" fill={p.stoneShade} />
              <Broom x={352} y={214} s={0.9} c={c} dew={dark ? '#CFE0F2' : '#FFFFFF'} />
              <Broom x={57} y={203} s={0.62} flip c={c} dew={dark ? '#CFE0F2' : '#FFFFFF'} />
              {/* the jar and the basket */}
              <Ellipse cx={223} cy={190} rx={34} ry={4} fill={p.shadow} />
              <Jar x={236} y={190} s={1} p={p} />
              <Basket x={207} y={191} s={1} p={p} full={won} />
              {won ? <Animals p={p} /> : null}
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
});
