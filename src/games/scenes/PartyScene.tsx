// The clearing by the lake where a room gathers: pines, two tents, logs to sit on. The party's own screens light the
// fire in the middle and sit everybody round it, so the middle is left empty, and the ground is the colour of theirs.
//
// Nothing in it moves, on purpose: a firefly that blinked would have the phone paint the whole drawing again each time.

import React, { memo } from 'react';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { mixColors } from '@/components/saint/theme';

import { paintFor, type Paint } from '../paint';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  ground: '#CDD9AD',
  floor: '#ECE2C4',
  floorLight: '#F3EBD3',
  hillFar: '#D5DDC0',
  hill: '#BFCDA6',
  pineFar: '#A4B994',
  pine: '#84A077',
  pineShade: '#6F8D65',
  lake: '#BFDDDC',
  lakeNear: '#A8D0D3',
  lakeLight: '#F1F7F0',
  canvas: '#F0D5A4',
  canvasShade: '#DBB981',
  inside: '#8A6A48',
  rope: '#B08C5C',
  low: '#FBD9A0',
};
const NIGHT: typeof DAY = {
  ground: '#21494B',
  floor: '#345652',
  floorLight: '#3E625B',
  hillFar: '#2A4166',
  hill: '#1F3A55',
  pineFar: '#1A3A4E',
  pine: '#183949',
  pineShade: '#122E3D',
  lake: '#3A6784',
  lakeNear: '#2C5470',
  lakeLight: '#F4E3B5',
  canvas: '#C98F4E',
  canvasShade: '#7E5A3C',
  inside: '#FFD98A',
  rope: '#6B5A48',
  low: '#3E5C8A',
};
type Own = typeof DAY;
type Look = { p: Paint; o: Own; dark: boolean; won: boolean };

const r1 = (n: number) => Math.round(n * 10) / 10;
const dot = (x: number, y: number, r: number, ry = r) => `M${r1(x - r)} ${r1(y)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0`;
const strokes = (list: readonly (readonly [number, number, number])[]) => list.map(([x, y, w]) => `M${r1(x - w / 2)} ${y}h${w}`).join('');

/** A pine from its foot at (x, y), `h` tall: four skirts of branches. With `shade`, only the side away from the light. */
function pine(x: number, y: number, h: number, shade = false): string {
  const at = (a: number, b: number) => `${r1(x + a * h)} ${r1(y - b * h)}`;
  // each skirt: its foot, its top, and how far it reaches
  return [
    [0.07, 0.4, 0.26],
    [0.28, 0.6, 0.21],
    [0.49, 0.8, 0.155],
    [0.69, 0.985, 0.1],
  ]
    .map(([b, t, w]) => {
      const right = `C${at(w * 0.26, t - (t - b) * 0.5)} ${at(w * 0.6, b + 0.07)} ${at(w, b + 0.012)}C${at(w * 0.86, b - 0.022)} ${at(w * 0.62, b - 0.026)} ${at(w * 0.5, b)}C${at(w * 0.4, b - 0.03)} ${at(w * 0.14, b - 0.034)} ${at(0, b - 0.006)}`;
      if (shade) return `M${at(0, t)}${right}C${at(w * 0.34, b + 0.06)} ${at(w * 0.24, t - (t - b) * 0.45)} ${at(0, t)}Z`;
      return `M${at(0, t)}${right}C${at(-w * 0.14, b - 0.034)} ${at(-w * 0.4, b - 0.03)} ${at(-w * 0.5, b)}C${at(-w * 0.62, b - 0.026)} ${at(-w * 0.86, b - 0.022)} ${at(-w, b + 0.012)}C${at(-w * 0.6, b + 0.07)} ${at(-w * 0.26, t - (t - b) * 0.5)} ${at(0, t)}Z`;
    })
    .join('');
}

function Pine({ x, y, h, k }: { x: number; y: number; h: number; k: Look }) {
  const { p, o } = k;
  return (
    <>
      <Path d={`M${r1(x - h * 0.026)} ${y}L${r1(x - h * 0.018)} ${r1(y - h * 0.2)}H${r1(x + h * 0.018)}L${r1(x + h * 0.03)} ${y}Z`} fill={p.trunk} />
      <Path d={pine(x, y, h)} fill={o.pine} stroke={o.pine} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={pine(x, y, h, true)} fill={o.pineShade} stroke={o.pineShade} strokeWidth={1.2} strokeLinejoin="round" />
    </>
  );
}

/** A canvas tent with its door open, about 90 wide. At night somebody in there has a light on. */
function Tent({ x, y, s = 1, flip, who, k }: { x: number; y: number; s?: number; flip?: boolean; who?: 'rabbit' | 'lamb'; k: Look }) {
  const { p, o, dark } = k;
  return (
    <G transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <Ellipse cx={6} cy={1.5} rx={50} ry={5} fill={p.shadow} />
      <Path d="M-9 -48L-45 2.500M31 -42L54 1.500M44 -3L50 4" stroke={o.rope} strokeWidth={1} strokeLinecap="round" />
      <Path d="M-9 -47C4 -45.500 18 -44 31 -41C34 -28 39 -14 46 -1.500L17 1.500Z" fill={o.canvasShade} />
      <Path d="M-36 1.500C-27 -14 -17 -31 -9 -47C-2 -31 9 -14 17 1.500Z" fill={o.canvas} />
      <Path d="M31 -41C34 -28 39 -14 46 -1.500L40 -1C34 -14 28 -28 25 -42.400Z" fill={o.canvas} opacity={0.35} />
      <Path d="M-20 1.500C-15 -12 -11.500 -25 -9 -37C-6.500 -25 -3 -12 2 1.500Z" fill={o.inside} />
      {dark && who === 'rabbit' ? <Path d="M-14 1.500C-15 -5 -13 -9 -11 -10.500C-13 -17 -12.500 -20.500 -11.300 -20.500C-10 -20.500 -9.500 -16 -9.300 -11.300H-8.300C-8 -16 -7.300 -20.500 -6 -20.500C-4.800 -20.500 -4.800 -17 -6.600 -10.500C-4.600 -9 -3 -5 -4 1.500Z" fill={o.canvasShade} opacity={0.75} /> : null}
      {dark && who === 'lamb' ? <Path d="M-16 1.500C-17 -3 -14.500 -7 -12 -8C-16 -7.500 -17 -10 -14 -11.500C-12 -12.300 -11 -11.500 -10.500 -11C-11 -13.500 -9.600 -15 -8.500 -15C-7.400 -15 -6 -13.500 -6.500 -11C-6 -11.500 -5 -12.300 -3 -11.500C0 -10 -1 -7.500 -5 -8C-2.500 -7 -0.500 -3 -1.500 1.500Z" fill={o.canvasShade} opacity={0.75} /> : null}
      <Path d="M-9 -37C-6.500 -25 -3 -12 2 1.500H8C3 -12 -3 -26 -9 -37Z" fill={o.canvasShade} />
      <Path d="M-9 -37C-11.500 -25 -15 -12 -20 1.500H-24C-19 -12 -13 -26 -9 -37Z" fill={dark ? '#E5B26A' : '#F8E6C2'} />
      <Path d="M-9 -52V-45" stroke={p.trunk} strokeWidth={2.200} strokeLinecap="round" />
    </G>
  );
}

/** A log to sit on: `w` long, its cut end on the left (on the right, with `flip`). */
function Log({ x, y, w, turn = 0, flip, k }: { x: number; y: number; w: number; turn?: number; flip?: boolean; k: Look }) {
  const { p } = k;
  const r = r1(7 + w * 0.045);
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${flip ? -1 : 1} 1)`}>
      <Ellipse cx={2} cy={r * 0.95} rx={w * 0.55} ry={r * 0.5} fill={p.shadow} />
      <Path d={`M${-w / 2} ${-r}H${w / 2 - r * 0.6}C${w / 2 + r * 0.5} ${-r} ${w / 2 + r * 0.5} ${r} ${w / 2 - r * 0.6} ${r}H${-w / 2}Z`} fill={p.trunk} />
      <Path d={`M${-w / 2} ${r * 0.25}C${-w * 0.2} ${r * 0.5} ${w * 0.2} ${r * 0.1} ${w / 2 + r * 0.05} ${r * 0.3}C${w / 2} ${r * 0.8} ${w / 2 - r * 0.2} ${r} ${w / 2 - r * 0.6} ${r}H${-w / 2}Z`} fill={p.trunkShade} />
      <Path d={`M${-w * 0.34} ${-r * 0.5}H${-w * 0.08}M${w * 0.06} ${-r * 0.35}H${w * 0.3}`} stroke={p.woodLight} strokeWidth={1.3} strokeLinecap="round" opacity={0.5} />
      <Ellipse cx={-w / 2} cy={0} rx={r * 0.62} ry={r} fill={p.board} />
      <Ellipse cx={-w / 2} cy={0} rx={r * 0.32} ry={r * 0.54} fill="none" stroke={p.boardShade} strokeWidth={1.2} />
    </G>
  );
}

const tuft = (x: number, y: number, h: number) => `M${r1(x - h * 0.45)} ${y}l${r1(-h * 0.25)} ${r1(-h * 0.7)}M${x} ${y}v${-h}M${r1(x + h * 0.45)} ${y}l${r1(h * 0.3)} ${r1(-h * 0.65)}`;

/** The sky with its sun or moon, on a board 390 wide. `land`: how far down the grass begins. */
function Sky({ land, sunX, k }: { land: number; sunX: number; k: Look }) {
  const { p, dark } = k;
  const sky = (x: number, y: number, r: number) => dot(x, y * land, r);
  const sunY = Math.max(36, land - 104);
  return (
    <>
      {dark ? <Path d={[sky(28, 0.16, 1.1), sky(66, 0.42, 1), sky(104, 0.2, 1.3), sky(140, 0.46, 1), sky(176, 0.12, 1.1), sky(214, 0.34, 1.3), sky(250, 0.14, 1), sky(282, 0.44, 1), sky(304, 0.1, 1.2), sky(376, 0.14, 1.1), sky(232, 0.5, 0.9), sky(92, 0.56, 0.9)].join('')} fill={p.star} /> : null}
      <Ellipse cx={300} cy={land - 58} rx={250} ry={84} fill="url(#party-low)" />
      {dark ? null : <Circle cx={sunX} cy={sunY} r={27} fill={p.light} opacity={0.3} />}
      {dark ? <Path transform={`translate(${sunX} ${sunY})`} d="M4 -14.5A15 15 0 1 0 13.5 6.5A12.5 12.5 0 0 1 4 -14.5Z" fill={p.light} /> : <Circle cx={sunX} cy={sunY} r={16} fill={p.light} />}
    </>
  );
}

/** Hills, and the lake with their shadow and the light in it: everything beyond the grass, which begins at 0. */
function Lake({ sunX, k }: { sunX: number; k: Look }) {
  const { o, dark } = k;
  // the light lies on the water in pieces, narrow far off and wider toward us
  const lit = [[0, -44, 9], [3, -40.5, 15], [-3, -37, 11], [2, -33.5, 21], [-6, -29.5, 12], [5, -25.5, 25], [-3, -21, 17], [7, -17, 12], [-1, -12.5, 30]].map(([x, y, w]) => [sunX + x, y, w] as const);
  return (
    <>
      <Path d="M0 -66C34 -92 74 -96 118 -74C162 -100 226 -106 276 -78C312 -94 352 -92 390 -72V-36H0Z" fill={o.hillFar} />
      <Path d="M0 -54C50 -70 96 -68 150 -54C206 -72 270 -74 320 -58C346 -64 372 -62 390 -58V-36H0Z" fill={o.hill} />
      <Path d={[pine(60, -46, 15), pine(69, -46, 20), pine(146, -46, 16), pine(155, -46, 22), pine(165, -46, 15), pine(196, -47, 15), pine(204, -47, 20), pine(286, -47, 16), pine(295, -47, 21), pine(304, -47, 14)].join('')} fill={o.pineFar} stroke={o.pineFar} strokeWidth={1} strokeLinejoin="round" />
      <Path d="M0 -46C60 -49 120 -45 195 -47C270 -49 330 -45 390 -47V10H0Z" fill={o.lake} />
      <Path d="M0 -47C60 -49 120 -45 195 -47C270 -49 330 -45 390 -47V-40C352 -35 322 -41 292 -37C258 -33 226 -40 194 -37C162 -34 132 -40 100 -37C66 -34 34 -40 0 -37Z" fill={mixColors(o.lake, o.hill, dark ? 0.55 : 0.5)} />
      <Path d="M0 -28C60 -32 130 -26 200 -29C270 -32 330 -27 390 -30V10H0Z" fill={o.lakeNear} />
      <Path d={strokes([[40, -34, 16], [176, -32, 20], [212, -23, 26], [188, -16, 16], [84, -21, 22], [270, -19, 20]])} stroke={o.lakeLight} strokeWidth={1.4} strokeLinecap="round" opacity={dark ? 0.25 : 0.7} />
      <Path d={strokes(lit)} stroke={o.lakeLight} strokeWidth={1.9} strokeLinecap="round" opacity={dark ? 0.8 : 0.95} />
      {/* this side of it, with reeds */}
      <Path d="M0 -8C40 -14 90 -11 140 -7C196 -3 250 -9 300 -9C340 -8 370 -12 390 -10V20H0Z" fill={o.hill} />
      <Path d="M182 -6C183 -14 181 -20 184 -26M187 -5C187 -12 189 -17 188 -23M192 -5C193 -10 195 -14 194 -18" stroke={o.pine} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </>
  );
}

/** Where the two tents stand, and how big they are: [x, y, size]. The second one faces the other way. */
type Camp = readonly [readonly [number, number, number], readonly [number, number, number]];

/** The camp on the grass: trees at both sides, and the tents. `ground` is the grass itself, drawn between the two. */
function CampRow({ camp, ground, k }: { camp: Camp; ground: React.ReactNode; k: Look }) {
  const { o, dark, won } = k;
  const [[ax, ay, as], [bx, by, bs]] = camp;
  // a string of lights from the one tent pole to the other, for when somebody has won
  const [from, to] = [[ax - 9 * as, ay - 51 * as], [bx + 9 * bs, by - 51 * bs]];
  const dip = [(from[0] + to[0]) / 2, ay - 26];
  const hung = (t: number) => dot((1 - t) ** 2 * from[0] + 2 * t * (1 - t) * dip[0] + t * t * to[0], (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * dip[1] + t * t * to[1] + 2.2, 2.2);
  return (
    <>
      <Pine x={36} y={0} h={82} k={k} />
      <Pine x={368} y={2} h={86} k={k} />
      {ground}
      <Tent x={ax} y={ay} s={as} who="rabbit" k={k} />
      <Tent x={bx} y={by} s={bs} flip who="lamb" k={k} />
      {won ? (
        <>
          <Path d={`M${from.map(r1).join(' ')}Q${dip.map(r1).join(' ')} ${to.map(r1).join(' ')}`} stroke={o.rope} strokeWidth={1.1} fill="none" />
          <Path d={[0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8, 0.92].map(hung).join('')} fill={dark ? '#FFDB8C' : '#FFF0C0'} />
        </>
      ) : null}
      <Pine x={0} y={20} h={136} k={k} />
      <Pine x={398} y={24} h={158} k={k} />
    </>
  );
}

const fireflies = (list: readonly (readonly [number, number, number])[]) => <Path d={list.map(([x, y, r]) => dot(x, y, r)).join('')} fill="#FFE08A" />;

/** A round of trodden earth: not quite an ellipse, the way feet make one. */
function trodden(cx: number, cy: number, rx: number, ry: number): string {
  const at = (a: number, b: number) => `${r1(cx + a * rx)} ${r1(cy + b * ry)}`;
  return `M${at(-1, 0.04)}C${at(-1, -0.5)} ${at(-0.6, -0.94)} ${at(-0.14, -1)}C${at(0.44, -1.06)} ${at(1.02, -0.62)} ${at(1, 0)}C${at(0.98, 0.6)} ${at(0.52, 1.03)} ${at(-0.02, 0.99)}C${at(-0.56, 0.96)} ${at(-1, 0.58)} ${at(-1, 0.04)}Z`;
}

/** The floor of the clearing where nobody has sat down yet: logs to sit on, in a ring that is open toward us. */
function Logs({ deep, k }: { deep: number; k: Look }) {
  const { p, o, dark } = k;
  return (
    <>
      <Path d={`M-40 ${deep}C-36 ${r1(deep * 0.5)} 40 24 120 17C170 13 226 13 276 17C352 24 426 ${r1(deep * 0.5)} 430 ${deep}Z`} fill={o.floor} />
      <Path d={[[40, 30, 6], [62, 22, 5], [92, 20, 4], [176, 12, 4], [214, 12, 4], [316, 20, 5], [342, 28, 6], [20, 46, 7], [368, 44, 7]].map(([x, y, h]) => tuft(x, y, h)).join('')} stroke={p.blade} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      <Log x={142} y={26} w={56} turn={-5} k={k} />
      <Log x={252} y={25} w={52} turn={6} flip k={k} />
      <Log x={12} y={76} w={88} turn={15} flip k={k} />
      <Log x={382} y={80} w={92} turn={-14} k={k} />
      {dark ? fireflies([[64, 10, 1.6], [212, -6, 1.5], [322, 14, 1.7], [176, 40, 1.4]]) : null}
    </>
  );
}

/** The floor for the party's own fire and seats: a round of trodden earth with grass all about it, and nothing on it. */
function Floor({ deep, k }: { deep: number; k: Look }) {
  const { p, o, dark } = k;
  const [cy, ry] = [deep / 2 + 2, Math.max(12, deep / 2 - 20)];
  return (
    <>
      <Path d={trodden(195, cy, 218, ry)} fill={o.floor} />
      <Path d={trodden(199, cy + 3, 128, ry * 0.62)} fill={o.floorLight} opacity={0.6} />
      <Path d={[[44, 24, 6], [66, 18, 5], [330, 18, 5], [350, 25, 6], [14, 44, 7], [376, 42, 7], [16, deep - 74, 7], [375, deep - 72, 7]].map(([x, y, h]) => tuft(x, y, h)).join('')} stroke={p.blade} strokeWidth={1.4} strokeLinecap="round" fill="none" />
      {dark ? fireflies([[24, 30, 1.6], [226, -6, 1.5], [338, 2, 1.6], [374, 30, 1.5], [12, 84, 1.5]]) : null}
    </>
  );
}

/**
 * Across the top of a page, melting into it. The party's screens (src/games/party/ui/Clearing.tsx) say how far down the
 * grass begins, with `horizon`, and put their own fire, seats and edge of grass on top. For them there are no logs, and
 * the tents stand in the gaps between the three who sit at the back.
 */
export const PartyScene = memo(function PartyScene({ height = 300, mood = 'play', horizon, fade = 0.34 }: SceneProps & { horizon?: number; fade?: number }) {
  return (
    <SceneFrame name="party" height={height} day={['#F6E3C0', '#FBEFD6']} night={['#141F3D', '#22305A']} fade={fade}>
      {({ dark }) => {
        const k: Look = { p: paintFor(dark), o: dark ? NIGHT : DAY, dark, won: mood === 'won' };
        const seats = horizon !== undefined;
        const land = Math.round(horizon ?? height * 0.52);
        const deep = height - land;
        const sunX = seats ? 340 : 334;
        return (
          <>
            <Defs>
              <RadialGradient id="party-low">
                <Stop offset="0" stopColor={k.o.low} stopOpacity={dark ? 0.55 : 0.9} />
                <Stop offset="1" stopColor={k.o.low} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Sky land={land} sunX={sunX} k={k} />
            <G transform={`translate(0 ${land})`}>
              <Lake sunX={sunX} k={k} />
              <CampRow camp={seats ? [[140, 7, 0.94], [254, 6, 0.84]] : [[106, 8, 1.06], [262, 7, 0.8]]} ground={<Path d={`M0 6C90 -5 290 -5 390 6V${deep}H0Z`} fill={k.o.ground} />} k={k} />
              {seats ? <Floor deep={deep} k={k} /> : <Logs deep={deep} k={k} />}
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
});
