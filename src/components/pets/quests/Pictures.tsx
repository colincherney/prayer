// The Quests page: the little picture at each place, so that you know what it is about before you read its sign. Each one
// stands on (0, 0), in points, and is drawn in two or three flat tones with the light from the upper left. `lit`: the
// quest here is done. Then the fire burns, the lamp is lit, the oven is hot.

import React from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { moved, spot } from './brush';
import type { Light } from './light';
import { Halo, Olive, Palm, Shade, Sheep } from './Nature';

type Art = (p: { c: Light; lit?: boolean }) => React.ReactElement;

/** A flame, its foot on (x, y). */
function Flame({ c, x = 0, y = 0, s = 1 }: { c: Light; x?: number; y?: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M-2 -52C4 -42 16 -36 19 -22C22 -9 14 0 1 0C-13 0 -21 -9 -18 -22C-16 -30 -10 -32 -9 -40C-5 -37 -3 -33 -3 -29C0 -36 1 -44 -2 -52Z" fill="#F0883A" />
      <Path d="M2 -37C6 -29 14 -26 14 -15C14 -6 8 0 0 0C-9 0 -14 -6 -13 -15C-12 -21 -8 -23 -7 -28C-4 -26 -3 -23 -2 -20C1 -25 3 -31 2 -37Z" fill={c.flame} />
      <Path d="M1 -21C4 -16 8 -13 7 -7C6 -2 3 0 0 0C-4 0 -7 -3 -6 -8C-5 -12 -1 -15 1 -21Z" fill={c.heart} />
    </G>
  );
}

/** A log lying down, its cut end toward us. */
function Log({ c, x, y, w, flip }: { c: Light; x: number; y: number; w: number; flip?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <Path d={`M0 -13H${w - 5}C${w} -13 ${w} 0 ${w - 5} 0H0Z`} fill={c.trunk} />
      <Path d={`M0 -5.5H${w - 2.5}C${w - 2.8} -2 ${w - 3.5} 0 ${w - 5} 0H0Z`} fill={c.trunkDark} />
      <Ellipse cx={0} cy={-6.5} rx={5} ry={6.5} fill={c.wood} />
      <Path d="M-2 -6.5a2 2.8 0 1 0 4 0a2 2.8 0 1 0 -4 0" stroke={c.woodEdge} strokeWidth={1.3} fill="none" />
    </G>
  );
}

const PEBBLE = 'M-8 0C-10 -7 -5 -12 1 -11C7 -11 10 -6 8 0Z';
const PEBBLE_DARK = 'M1 -11C7 -11 10 -6 8 0H2C5 -3 5 -8 1 -11Z';

/** Prayer: a ring of stones with the wood laid ready, and logs to sit on. Somebody has always been here before you. */
const Hearth: Art = ({ c, lit }) => (
  <G>
    <Shade c={c} x={-4} y={-4} rx={44} ry={10} />
    <Shade c={c} x={-44} y={-16} rx={22} ry={4} />
    <Shade c={c} x={50} y={-18} rx={22} ry={4} />
    <Log c={c} x={-60} y={-16} w={34} />
    <Log c={c} x={66} y={-18} w={36} flip />
    {lit ? <Halo c={c} y={-6} rx={74} ry={22} /> : null}
    {lit ? <Halo c={c} y={-34} rx={54} by={0.7} /> : null}
    {[[-20, -10], [0, -13], [20, -10]].map(([x, y]) => <Path key={x} d={moved(PEBBLE, x, y)} fill={c.stoneDark} />)}
    <Path d="M-19 -5L11 -40M19 -5L-10 -40M-2 -3L3 -43" stroke={c.trunkDark} strokeWidth={7.5} strokeLinecap="round" />
    <Path d="M-20 -6L9 -40M18 -6L-11 -40M-3.5 -4L1.5 -43" stroke={c.trunk} strokeWidth={5} strokeLinecap="round" />
    {lit ? <Flame c={c} x={0} y={-5} s={1.24} /> : null}
    {[[-31, -3, 1], [-16, 2, 0.95], [0, 4, 1.05], [16, 2, 0.95], [31, -3, 1]].map(([x, y, s]) => (
      <G key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <Path d={PEBBLE} fill={c.stone} />
        <Path d={PEBBLE_DARK} fill={c.stoneDark} />
        {lit ? <Path d="M-3 -10.6C0 -12 4 -11.6 6 -8.5" stroke={c.warm} strokeWidth={2} strokeLinecap="round" fill="none" /> : null}
      </G>
    ))}
  </G>
);

/** Scripture: the book, open on a stone, an oil lamp to read it by, and a jar with the older ones. */
const Lectern: Art = ({ c, lit }) => (
  <G>
    <Shade c={c} x={2} rx={62} ry={9} />
    {/* the jar */}
    <Path d="M-62 0C-70 -12 -68 -30 -59 -36V-42H-42V-36C-33 -30 -31 -12 -39 0Z" fill={c.clay} />
    <Path d="M-48 -42H-42V-36C-33 -30 -31 -12 -39 0H-50C-42 -12 -42 -30 -48 -37Z" fill={c.clayDark} />
    <Path d="M-62.5 -46C-62.5 -49 -60 -50 -50.5 -50C-41 -50 -38.5 -49 -38.5 -46V-42H-62.5Z" fill={c.clayDark} />
    <Path d="M-65 -24C-58 -21 -43 -21 -35.5 -24" stroke={c.breadLight} strokeWidth={2} strokeLinecap="round" fill="none" opacity={0.7} />
    {/* the stone it lies on */}
    <Path d="M-27 1C-30 -10 -25 -24 -21 -31H24C29 -22 32 -10 30 1Z" fill={c.stone} />
    <Path d="M10 -31H24C29 -22 32 -10 30 1H14C19 -10 17 -22 10 -31Z" fill={c.stoneDark} />
    <Path d="M-20 -24C-22 -18 -23 -13 -23 -8" stroke={c.stoneLight} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    {/* the book */}
    <Path d="M1 -35C-11 -40 -25 -40 -38 -36V-63C-25 -67 -11 -66 1 -61C13 -66 27 -67 40 -63V-36C27 -40 13 -40 1 -35Z" fill={c.dark ? '#7A5FA0' : '#8A6BB0'} />
    <Path d="M1 -38.5C-10 -43.5 -23 -43.5 -34.5 -40V-66C-23 -69.5 -10 -69 1 -63.5Z" fill={c.paper} />
    <Path d="M1 -38.5C12 -43.5 25 -43.5 36.5 -40V-66C25 -69.5 12 -69 1 -63.5Z" fill={c.paperDark} />
    <Path
      d="M-29 -60.5C-21 -62.5 -13 -61.8 -5 -58.6M-29 -55C-21 -57 -13 -56.3 -5 -53.1M-29 -49.5C-21 -51.5 -15 -51 -10 -49.4M31 -60.5C23 -62.5 15 -61.8 7 -58.6M31 -55C23 -57 15 -56.3 7 -53.1M31 -49.5C23 -51.5 15 -50.8 7 -47.6"
      stroke={c.woodGrain}
      strokeWidth={1.7}
      strokeLinecap="round"
      fill="none"
    />
    <Path d="M14 -67C15.5 -58 16 -48 14.5 -34L18 -37.5L21 -34C22 -48 21 -58 19.5 -67.5Z" fill={c.cloth} />
    {/* the lamp, on a little pillar of its own */}
    <Path d="M48 1L50.5 -24H63.5L66 1Z" fill={c.stone} />
    <Path d="M58.5 -24H63.5L66 1H59.5Z" fill={c.stoneDark} />
    <Path d="M46.5 -24H67.5V-29H46.5Z" fill={c.stoneLight} />
    {lit ? <Halo c={c} x={73} y={-44} rx={30} /> : null}
    <Path d="M48 -35C48 -40 54 -41.5 59 -40.5C64 -39.5 68 -40.5 73 -40.5C75.5 -40.5 75.5 -37 73 -36.5C69 -35.5 67.5 -29 58 -29C51.5 -29 48 -31.5 48 -35Z" fill={c.clay} />
    <Path d="M73 -36.5C69 -35.5 67.5 -29 58 -29C55 -29 52.5 -29.5 50.8 -30.5C60 -31 64 -35.5 74.5 -38C74.3 -37.2 73.8 -36.7 73 -36.5Z" fill={c.clayDark} />
    <Path d="M49 -36.5C43.5 -38 43 -30.5 49.5 -31.5" stroke={c.clayDark} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    {lit ? <Flame c={c} x={73} y={-39.5} s={0.36} /> : null}
  </G>
);

const LOAF = 'M-13 0C-15 -8 -8 -13 0 -13C8 -13 15 -8 13 0Z';
function Loaf({ c, x, y, s = 1 }: { c: Light; x: number; y: number; s?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d={LOAF} fill={c.bread} />
      <Path d="M5 -12.4C11 -11 14.5 -6.5 13 0H2C8 -2.5 9 -8 5 -12.4Z" fill={c.breadDark} />
      <Path d="M-7.5 -8.5L-4.5 -4.5M-1.5 -10.5L1.5 -6.5M4.5 -10L7 -6.5" stroke={c.breadLight} strokeWidth={1.9} strokeLinecap="round" />
    </G>
  );
}

/** Service: a bread oven, and a board with loaves for whoever comes by. */
const Oven: Art = ({ c, lit }) => (
  <G>
    <Shade c={c} x={0} rx={62} ry={9} />
    {lit ? <Path d="M-20 -76C-28 -84 -14 -90 -21 -99" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" fill="none" opacity={c.dark ? 0.3 : 0.7} /> : null}
    <Path d="M-30 -62C-30 -71 -10 -71 -10 -62V-52H-30Z" fill={c.clayDark} />
    <Path d="M-62 -6C-65 -40 -48 -61 -20 -61C8 -61 25 -40 22 -6Z" fill={c.clay} />
    <Path d="M-10 -60C12 -56 25 -38 22 -6H3C11 -24 9 -46 -10 -60Z" fill={c.clayDark} />
    <Path d="M-52 -30C-50 -42 -43 -49 -35 -52" stroke={c.breadLight} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.75} />
    {lit ? <Halo c={c} x={-25} y={-8} rx={46} ry={34} by={0.8} /> : null}
    <Path d="M-43 -6V-20C-43 -38 -7 -38 -7 -20V-6Z" fill={c.stoneDark} />
    <Path d="M-38 -6V-19C-38 -32.5 -12 -32.5 -12 -19V-6Z" fill={lit ? '#C4512B' : c.hole} />
    {lit ? <Path d="M-38 -6V-14C-34 -20 -31 -13 -28 -19C-25 -27 -21 -17 -19 -15C-16 -20 -14 -17 -12 -13V-6Z" fill={c.flame} /> : null}
    {lit ? <Path d="M-33 -6C-32 -11 -29 -9 -27 -13C-24 -17 -21 -10 -18 -9C-17 -8 -17 -7 -17 -6Z" fill={c.heart} /> : null}
    <Path d="M-66 1C-67 -5 -65 -8 -61 -8H21C25 -8 27 -5 26 1Z" fill={c.stone} />
    <Path d="M2 -8H21C25 -8 27 -5 26 1H6C8 -2 6 -6 2 -8Z" fill={c.stoneDark} />
    <Path d="M-41 -7.5V0.5M-17 -7.5V0.5" stroke={c.stoneDark} strokeWidth={1.8} />
    {/* the loaves, on a trestle */}
    <Path d="M36 -16L32 1M66 -16L70 1" stroke={c.woodDarker} strokeWidth={4} strokeLinecap="round" />
    <Path d="M29 -22H73V-15.5H29Z" fill={c.woodDark} />
    <Path d="M29 -18H73V-15.5H29Z" fill={c.woodDarker} />
    <Loaf c={c} x={40} y={-21.5} s={0.86} />
    <Loaf c={c} x={62} y={-21.5} s={0.86} />
    <Loaf c={c} x={51} y={-31} s={0.86} />
  </G>
);

/** Daily life: the well everybody comes to, with a jar that waits to be filled. */
const Well: Art = ({ c, lit }) => (
  <G>
    <Shade c={c} x={2} rx={56} ry={9} />
    <Path d="M-25 -28V-70M25 -28V-70" stroke={c.woodDarker} strokeWidth={6.5} strokeLinecap="round" />
    <Path d="M-26.5 -28V-70M23.5 -28V-70" stroke={c.woodDark} strokeWidth={3.5} strokeLinecap="round" />
    <Path d="M-25 -57H25" stroke={c.woodDarker} strokeWidth={5.5} strokeLinecap="round" />
    <Path d="M0 -56V-38" stroke={c.breadDark} strokeWidth={2} />
    <Path d="M-8 -40H8L6 -27H-6Z" fill={c.woodDark} />
    <Path d="M2 -40H8L6 -27H2.5Z" fill={c.woodDarker} />
    <Path d="M-8.5 -36H8.5" stroke={c.iron} strokeWidth={1.8} />
    {/* the roof */}
    <Path d="M-43 -66C-44 -68 -43 -70 -41 -71L-3 -93C-1 -94 1 -94 3 -93L41 -71C43 -70 44 -68 43 -66Z" fill={c.clay} />
    <Path d="M0 -93.7C1 -93.8 2 -93.6 3 -93L41 -71C43 -70 44 -68 43 -66H8C10 -76 7 -87 0 -93.7Z" fill={c.clayDark} />
    <Path d="M-31 -72L-27 -67M-19 -79L-12 -67M-7 -86L1 -67" stroke={c.clayDark} strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />
    {/* the ring of stone */}
    <Path d="M-33 -26H33V-7C33 5 -33 5 -33 -7Z" fill={c.stone} />
    <Path d="M11 -26H33V-7C33 -1 20 2 6 2C15 -6 16 -18 11 -26Z" fill={c.stoneDark} />
    <Path d="M-31 -13C-22 -10.5 -12 -9.5 -2 -9.5M-20 -24V-13M-8 -21V-10.5M-14 -10V0M1 -9.5V1.5" stroke={c.stoneDark} strokeWidth={1.7} strokeLinecap="round" fill="none" />
    <Ellipse cx={0} cy={-26} rx={33} ry={8} fill={c.stoneLight} />
    <Ellipse cx={0} cy={-26} rx={25.5} ry={5.4} fill={c.hole} />
    <Path d="M-25 -25C-22 -21.5 -12 -20.6 0 -20.6C12 -20.6 22 -21.5 25 -25C20 -27 11 -28 0 -28C-11 -28 -20 -27 -25 -25Z" fill={c.water} />
    <Path d="M-12 -24.6C-8 -25.6 -4 -25.6 0 -24.6" stroke={c.waterLight} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    {/* a lamp on the rim, for whoever comes late */}
    {lit ? <Halo c={c} x={31} y={-38} rx={32} /> : null}
    <Path d="M13 -29.500C13 -33 17 -34 21 -33.500C25 -33 28 -33.800 31 -33.600C32.800 -33.400 32.600 -31 31 -30.600C28 -30 27 -26.500 20.500 -26.500C16 -26.500 13 -27.500 13 -29.500Z" fill={c.clay} />
    <Path d="M31 -30.600C28 -30 27 -26.500 20.500 -26.500C18.500 -26.500 17 -26.700 15.700 -27.100C22 -27.500 25 -30.300 32.200 -31.700C32 -31.100 31.600 -30.700 31 -30.600Z" fill={c.clayDark} />
    {lit ? <Flame c={c} x={31} y={-33} s={0.3} /> : null}
    {/* the jar */}
    <Path d="M47 2C39 -5 40 -20 48 -24L46.5 -32H61.5L60 -24C68 -20 69 -5 61 2Z" fill={c.breadLight} />
    <Path d="M56.5 -32H61.5L60 -24C68 -20 69 -5 61 2H52C60 -4 61 -19 55.5 -24Z" fill={c.bread} />
    <Path d="M44.5 -33.5H63.5" stroke={c.bread} strokeWidth={3.6} strokeLinecap="round" />
    <Path d="M42.5 -14C48 -11.5 60 -11.5 65.5 -14" stroke={c.cloth} strokeWidth={2.4} strokeLinecap="round" fill="none" />
  </G>
);

/** The wild goat of the high rocks. He is very pleased with himself. His feet are on (0, 0). */
function Goat({ c }: { c: Light }) {
  const coat = c.dark ? '#BFA78C' : '#CDB08C';
  const dark = c.dark ? '#927B66' : '#A88A68';
  return (
    <G>
      <Path d="M-11 -14V-1M-5 -13V0M8 -13V0M13 -14V-1" stroke={dark} strokeWidth={3.8} strokeLinecap="round" />
      <Path d="M-12 -24C-4 -28 8 -28 15 -24C19 -20 18 -12 13 -11C4 -9.5 -6 -9.5 -12 -11C-17 -13 -17 -21 -12 -24Z" fill={coat} />
      <Path d="M6 -27C10 -26.6 13 -25.5 15 -24C19 -20 18 -12 13 -11C9 -10.3 5 -10 1 -10C10 -13 12 -21 6 -27Z" fill={dark} />
      <Path d="M16 -23C20 -25 20 -29 18 -30" stroke={coat} strokeWidth={3.4} strokeLinecap="round" fill="none" />
      <Path d="M-12 -17C-16 -24 -18 -28 -17 -33L-8 -34C-7 -28 -6 -24 -3 -20Z" fill={coat} />
      <Path d="M-10 -45C-4 -54 8 -56 13 -47M-14 -46C-10 -57 3 -61 10 -54" stroke={c.woodDarker} strokeWidth={3.6} strokeLinecap="round" fill="none" />
      <Path d="M-22 -40C-22 -47 -7 -48 -6 -40C-5.5 -33 -9 -27 -14 -27C-19 -27 -22.5 -33 -22 -40Z" fill={coat} />
      <Path d="M-18.5 -30C-18.5 -35 -9.5 -35 -9.5 -30C-9.5 -27 -11.5 -25.5 -14 -25.5C-16.5 -25.5 -18.5 -27 -18.5 -30Z" fill={c.paper} />
      <Path d="M-15.5 -26C-15 -22 -14.5 -20 -13.5 -18C-12.5 -20 -12 -23 -12 -26Z" fill={c.paper} />
      <Path d="M-6.5 -42C-2 -43 0 -40 -0.5 -38C-3 -37.5 -5.5 -38.5 -6.5 -42ZM-21.5 -42C-26 -43 -28 -40 -27.5 -38C-25 -37.5 -22.5 -38.5 -21.5 -42Z" fill={dark} />
      <Circle cx={-17.5} cy={-38} r={1.5} fill="#2B2420" />
      <Circle cx={-10.5} cy={-38} r={1.5} fill="#2B2420" />
      <Path d="M-15.8 -30.5Q-14 -29 -12.2 -30.5" stroke="#2B2420" strokeWidth={1.3} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** The harder road: up among the rocks, where somebody lives who finds it easy. */
const Heights: Art = ({ c, lit }) => (
  <G>
    <Shade c={c} x={2} rx={74} ry={10} />
    <Path d="M-70 1C-72 -16 -58 -24 -46 -27C-42 -46 -22 -56 -6 -50C6 -58 24 -52 28 -40C46 -42 60 -30 60 -17C72 -14 76 -6 74 1Z" fill={c.stoneDark} />
    <Path d="M-70 1C-72 -16 -58 -24 -46 -27C-42 -46 -22 -56 -6 -50C0 -44 2 -36 0 -27C-10 -26 -18 -20 -20 -11C-14 -8 -11 -4 -11 1Z" fill={c.stone} />
    <Path d="M0 -27C12 -34 24 -30 28 -22C38 -25 48 -19 49 -10C55 -8 58 -4 58 1H10C12 -10 9 -20 0 -27Z" fill={c.stone} />
    <Path d="M28 -22C38 -25 48 -19 49 -10C55 -8 58 -4 58 1H40C42 -8 38 -17 28 -22Z" fill={c.stoneDark} />
    <Path d="M-40 -30C-37 -40 -27 -46 -17 -46M-62 -8C-61 -14 -57 -18 -51 -20M6 -26C12 -29 18 -28 22 -25" stroke={c.stoneLight} strokeWidth={2.6} strokeLinecap="round" fill="none" />
    <Path d="M-31 -20C-34 -16 -35 -12 -34 -7M20 -14C22 -10 22 -6 21 -2" stroke={c.stoneDark} strokeWidth={2} strokeLinecap="round" fill="none" />
    <G transform="translate(-18 -49)"><Goat c={c} /></G>
    {/* a beacon on the lower rock */}
    {lit ? <Halo c={c} x={47} y={-44} rx={46} /> : null}
    <Path d="M36 -28L52 -37M58 -28L42 -37M47 -27V-39" stroke={c.trunk} strokeWidth={4.6} strokeLinecap="round" />
    {lit ? <Flame c={c} x={47} y={-30} s={0.66} /> : null}
  </G>
);

/** Sundays: nothing to do but sit under an old tree for a while. */
const Shelter: Art = ({ c, lit }) => (
  <G>
    <Olive c={c} x={-8} y={-10} s={1.06} />
    <Shade c={c} x={36} rx={34} ry={6} />
    <Path d="M14 -14V0M62 -14V0" stroke={c.stoneDark} strokeWidth={8} strokeLinecap="round" />
    <Path d="M6 -21C6 -23 7 -24 9 -24H67C69 -24 70 -23 70 -21V-15H6Z" fill={c.stoneLight} />
    <Path d="M6 -18.5H70V-15H6Z" fill={c.stoneDark} />
    {lit ? <Halo c={c} x={52} y={-42} rx={34} /> : null}
    <Path d="M47.5 -24V-38H56.5V-24Z" fill={c.paper} />
    <Path d="M53 -24V-38H56.5V-24Z" fill={c.paperDark} />
    <Path d="M44 -24H60" stroke={c.iron} strokeWidth={3} strokeLinecap="round" />
    {lit ? <Flame c={c} x={52} y={-37} s={0.34} /> : <Path d="M52 -38V-41.5" stroke={c.iron} strokeWidth={1.6} strokeLinecap="round" />}
    <Loaf c={c} x={27} y={-24} s={0.95} />
    <Sheep c={c} x={-46} y={6} s={0.95} asleep />
  </G>
);

const REED = 'M-2 2C-3 -14 -2 -26 1 -36M4 3C5 -10 7 -18 10 -26M-7 2C-9 -8 -11 -14 -14 -20';
/** Manna lies about like something somebody has spilled. */
const FLAKES = [[-46, 3], [-37, 9], [-22, 7], [-8, 10], [10, 8], [-56, 9], [26, 10], [-30, 1]].map(([x, y], i) => spot(x, y, i % 3 ? 3 : 3.8, i % 3 ? 1.9 : 2.3)).join('');

/** A rest on the way: a pool with palms, and a basket for what lies on the grass in the morning. */
const Pool: Art = ({ c }) => (
  <G>
    <Palm c={c} x={88} y={-26} s={0.84} />
    <Palm c={c} x={58} y={-30} s={0.66} flip />
    <Path d="M-4 -12C-8 -23 14 -31 44 -31C82 -33 124 -28 126 -14C127 -2 100 4 66 3C32 5 -1 0 -4 -12Z" fill={c.tuft} opacity={0.6} />
    <Path d="M2 -13C0 -22 20 -28 46 -28C80 -30 118 -25 120 -14C120 -5 96 0 66 -0.5C36 1 4 -3 2 -13Z" fill={c.waterDeep} />
    <Path d="M6 -14C6 -21 24 -26 48 -26C78 -27.5 112 -23.5 114 -14.5C108 -8 90 -6 66 -7C40 -5.5 12 -7 6 -14Z" fill={c.water} />
    <Path d="M28 -19C36 -21 44 -21 52 -19M64 -13C74 -15.5 84 -15.5 94 -13M40 -11.5C46 -13 52 -13 58 -11.5M80 -21C86 -22.5 92 -22.5 98 -21" stroke={c.waterLight} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    <Path d={moved(REED, 118, -6)} stroke={c.leafDark} strokeWidth={2.4} strokeLinecap="round" fill="none" />
    <Path d={spot(119, -43, 2.6, 6) + spot(128.5, -33, 2.4, 5.4)} fill={c.trunk} />
    <Sheep c={c} x={148} y={-3} s={0.9} asleep={c.part === 'night'} />
    {/* the basket, and what it is for */}
    <Shade c={c} x={-34} y={-1} rx={30} ry={6} />
    <Path d="M-52 -24C-52 -47 -16 -47 -16 -24" stroke={c.woodDarker} strokeWidth={4} strokeLinecap="round" fill="none" />
    <Path d={spot(-42, -26, 8, 5.5) + spot(-29, -28, 9, 6.5) + spot(-22, -25, 6, 4.5)} fill={c.paper} />
    <Path d="M-60 -25H-8L-13 -3C-14 1 -17 2 -20 2H-48C-51 2 -54 1 -55 -3Z" fill={c.woodDark} />
    <Path d="M-24 -25H-8L-13 -3C-14 1 -17 2 -20 2H-30C-24 -5 -22 -16 -24 -25Z" fill={c.woodDarker} />
    <Path d="M-57.5 -16H-25M-56 -8H-27M-48 -24V1M-36 -24V1" stroke={c.woodDarker} strokeWidth={1.7} strokeLinecap="round" opacity={0.75} />
    <Path d="M-61 -25H-7" stroke={c.wood} strokeWidth={4.6} strokeLinecap="round" />
    <Path d={FLAKES} fill={c.paper} />
  </G>
);

export type Kind = 'prayer' | 'scripture' | 'service' | 'daily' | 'bonus' | 'sabbath' | 'rest';
/** How much room each needs: to its left, to its right, and above the ground. */
export const PICTURES: Record<Kind, { Art: Art; left: number; right: number; up: number }> = {
  prayer: { Art: Hearth, left: 76, right: 76, up: 76 },
  scripture: { Art: Lectern, left: 78, right: 96, up: 74 },
  service: { Art: Oven, left: 82, right: 84, up: 102 },
  daily: { Art: Well, left: 76, right: 78, up: 98 },
  bonus: { Art: Heights, left: 86, right: 90, up: 112 },
  sabbath: { Art: Shelter, left: 84, right: 78, up: 90 },
  rest: { Art: Pool, left: 74, right: 176, up: 118 },
};
