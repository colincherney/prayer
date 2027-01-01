// The Quests page: what grows along the road, and who grazes there. Everything stands on (0, 0), in points.

import React from 'react';
import { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { caps, leaves, masses, moved, spot, type Masses } from './brush';
import type { Light } from './light';

export type At = { c: Light; x?: number; y?: number; s?: number; flip?: boolean };
const stand = ({ x = 0, y = 0, s = 1, flip }: Omit<At, 'c'>) => `translate(${x} ${y}) scale(${flip ? -s : s} ${s})`;

/** What a thing throws on the ground: a flat oval, longer and to one side when the light is low. */
export function Shade({ c, rx, ry = rx * 0.17, x = 0, y = 0 }: { c: Light; rx: number; ry?: number; x?: number; y?: number }) {
  const long = 1 + Math.abs(c.slant) * 0.22;
  return <Ellipse cx={x + c.slant * rx * 0.3} cy={y} rx={rx * long} ry={ry} fill={c.shadow} />;
}

/** Lamplight and firelight: the only soft thing in all of these pictures. */
export function Halo({ c, x = 0, y = 0, rx, ry = rx, by = 1 }: { c: Light; x?: number; y?: number; rx: number; ry?: number; by?: number }) {
  return (
    <>
      <Defs>
        <RadialGradient id="questHalo" cx="50%" cy="50%" r="50%">
          <Stop offset={0} stopColor={c.warm} stopOpacity={0.8} />
          <Stop offset={0.35} stopColor={c.warm} stopOpacity={0.4} />
          <Stop offset={1} stopColor={c.warm} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#questHalo)" opacity={by * (0.45 + 0.5 * c.glow)} />
    </>
  );
}

/* ------------------------------ trees ------------------------------ */

const ROUND: Masses = [[-22, -62, 17], [-8, -80, 19], [14, -82, 18], [27, -64, 17], [4, -58, 20], [-10, -52, 13], [18, -50, 13]];
const ROUND_LIT: Masses = [[-24, -66, 13], [-11, -84, 15], [10, -87, 14], [20, -69, 12], [-2, -66, 15]];
const ROUND_TREE = { shade: masses(ROUND) + leaves(ROUND, 3, 7, 0.1, 3.4), face: masses(ROUND_LIT) + leaves(ROUND_LIT, 9, 7, 0, 6.2), light: caps(ROUND_LIT) + leaves(ROUND_LIT, 12, 3, 3.2, 5) };

/** A round green tree, about 100 tall. */
export function Tree({ c, ...at }: At) {
  return (
    <G transform={stand(at)}>
      <Shade c={c} rx={34} />
      <Path d="M-7 0C-3 -12 -5 -24 -4 -44H7C6 -24 5 -12 10 0C4 -1.5 -1 -1.5 -7 0Z" fill={c.trunk} />
      <Path d="M3 -44H7C6 -24 5 -12 10 0C7 -0.8 5 -1.1 3 -1.2C4 -14 2 -28 3 -44Z" fill={c.trunkDark} />
      <Path d="M0 -40C-6 -46 -10 -48 -14 -50M3 -42C8 -48 12 -50 17 -52" stroke={c.trunk} strokeWidth={3.4} strokeLinecap="round" fill="none" />
      <Path d={ROUND_TREE.shade} fill={c.leafDark} />
      <Path d={ROUND_TREE.face} fill={c.leaf} />
      <Path d={ROUND_TREE.light} fill={c.leafLight} />
    </G>
  );
}

const OLIVE: Masses = [[-27, -50, 13], [-14, -61, 14], [4, -66, 14], [21, -58, 14], [31, -47, 11], [-6, -50, 13], [12, -48, 13]];
const OLIVE_LIT: Masses = [[-29, -53, 10], [-16, -65, 11], [1, -70, 11], [17, -62, 10], [-7, -55, 10], [27, -50, 8]];
const OLIVE_TREE = { shade: masses(OLIVE) + leaves(OLIVE, 5, 8, 0, 6.2, 0.9), face: masses(OLIVE_LIT) + leaves(OLIVE_LIT, 6, 8, 0, 6.2, 0.9), light: caps(OLIVE_LIT, 0.78) + leaves(OLIVE_LIT, 8, 4, 3, 5.2, 0.9) };

/** An old olive tree with a twisted trunk, about 80 tall. */
export function Olive({ c, ...at }: At) {
  return (
    <G transform={stand(at)}>
      <Shade c={c} rx={34} />
      <Path d="M-11 0C-4 -8 -11 -16 -6 -26C-4 -32 -10 -36 -14 -41L-9 -43C-5 -39 -1 -37 1 -41L5 -41C7 -36 11 -38 15 -43L19 -40C13 -34 9 -30 9 -24C9 -15 14 -8 13 0C5 -2 -3 -2 -11 0Z" fill={c.trunk} />
      <Path d="M3 -40C7 -36 11 -38 15 -43L19 -40C13 -34 9 -30 9 -24C9 -15 14 -8 13 0C10 -0.7 7 -1.2 4 -1.4C7 -10 1 -18 3 -27C4 -32 4 -35 3 -40Z" fill={c.trunkDark} />
      <Path d={OLIVE_TREE.shade} fill={c.oliveDark} />
      <Path d={OLIVE_TREE.face} fill={c.olive} />
      <Path d={OLIVE_TREE.light} fill={c.leafLight} opacity={0.9} />
    </G>
  );
}

/** A cypress, like a candle in the distance. About 90 tall. */
export function Cypress({ c, ...at }: At) {
  return (
    <G transform={stand(at)}>
      <Shade c={c} rx={13} />
      <Path d="M-2.5 -8H2.5V0H-2.5Z" fill={c.trunk} />
      <Path d="M0 -92C10 -72 15 -36 9 -12C6 -5 -6 -5 -9 -12C-15 -36 -10 -72 0 -92Z" fill={c.leaf} />
      <Path d="M0 -92C10 -72 15 -36 9 -12C7 -6.5 1 -5.6 -2 -6.8C8 -24 8 -60 0 -92Z" fill={c.leafDark} />
      <Path d="M-5 -62C-7 -52 -8 -42 -8 -32" stroke={c.leafLight} strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </G>
  );
}

// a palm's crown: each leaf is an arched blade, the far ones first
const FROND = 'M0 0C10 -13 27 -15 41 -2C32 -5 25 -5 19 -1C12 -3 6 -2 0 0Z';
const FRONDS = {
  back: moved(FROND, 0, 0, -68, 0.86) + moved(FROND, 0, 0, -118, 0.84) + moved(FROND, 0, 0, 168, 0.95),
  face: moved(FROND, 0, 0, -28) + moved(FROND, 0, 0, 200, 0.98) + moved(FROND, 0, 0, -152, 0.9),
  near: moved(FROND, 0, 0, 24, 0.94) + moved(FROND, 0, 0, 142, 0.9),
};

/** A date palm, about 110 tall, leaning a little. */
export function Palm({ c, ...at }: At) {
  return (
    <G transform={stand(at)}>
      <Shade c={c} rx={24} />
      <Path d="M-6 0C-3 -26 2 -52 10 -78L15 -76C11 -52 7 -26 6 0C2 -1.5 -2 -1.5 -6 0Z" fill={c.trunk} />
      <Path d="M12 -77L15 -76C11 -52 7 -26 6 0C4.5 -0.6 3 -0.9 1.5 -1C3 -28 7 -54 12 -77Z" fill={c.trunkDark} />
      <Path d="M-4.5 -12L5.5 -14M-3 -26L7 -28M-0.5 -40L8.5 -42M3 -54L10.5 -56M7 -66L13 -68" stroke={c.trunkDark} strokeWidth={1.5} strokeLinecap="round" />
      <G transform="translate(13 -78)">
        <Path d={FRONDS.back} fill={c.leafDark} />
        <Path d={FRONDS.face} fill={c.leaf} />
        <Path d={FRONDS.near} fill={c.leafDark} />
        <Path d={spot(-4, 6, 3.4) + spot(2, 9, 3.4) + spot(7, 5, 3.4)} fill={c.breadDark} />
        <Path d={spot(-5, 5, 1.8) + spot(1, 8, 1.8) + spot(6, 4, 1.8)} fill={c.bread} />
      </G>
    </G>
  );
}

const BUSH: Masses = [[-15, -9, 10], [-3, -15, 12], [11, -12, 11], [20, -6, 7], [2, -6, 9]];
const BUSH_LIT: Masses = [[-17, -11, 7.5], [-6, -18, 9], [7, -15, 8]];
const BUSHES = { shade: masses(BUSH) + leaves(BUSH, 2, 6, 3.2, 6.2, 0.9), face: masses(BUSH_LIT) + leaves(BUSH_LIT, 4, 6, 0, 6.2, 0.9), light: caps(BUSH_LIT, 0.76) };

/** A bush, 50 wide. */
export function Bush({ c, ...at }: At) {
  return (
    <G transform={stand(at)}>
      <Shade c={c} rx={27} ry={5} />
      <Path d={BUSHES.shade} fill={c.leafDark} />
      <Path d={BUSHES.face} fill={c.leaf} />
      <Path d={BUSHES.light} fill={c.leafLight} />
    </G>
  );
}

/** Two or three stones in the grass. */
export function Stones({ c, ...at }: At) {
  return (
    <G transform={stand(at)}>
      <Shade c={c} rx={18} ry={3.6} />
      <Path d="M-16 0C-19 -8 -12 -15 -4 -13C2 -15 8 -8 6 0Z" fill={c.stone} />
      <Path d="M-4 -13C2 -15 8 -8 6 0H-3C2 -4 1 -10 -4 -13Z" fill={c.stoneDark} />
      <Path d="M-12 -8C-10 -11 -7 -12 -4.5 -11.5" stroke={c.stoneLight} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      <Path d="M7 0C6 -6 10 -9.5 14 -7.5C18 -7 19 -3 17.5 0Z" fill={c.stone} />
      <Path d="M14 -7.5C18 -7 19 -3 17.5 0H13C15.5 -2 16 -5 14 -7.5Z" fill={c.stoneDark} />
    </G>
  );
}

/* ------------------------------ sheep ------------------------------ */

/** They are on every road, and they have opinions about all of it. At night they lie down and sleep. About 46 wide. */
export function Sheep({ c, asleep, ...at }: At & { asleep?: boolean }) {
  return (
    <G transform={stand(at)}>
      <Shade c={c} rx={22} ry={4} />
      {asleep ? null : <Path d="M-9 -11V-1.5M-3 -10V0M7 -10V0M12 -11V-1.5" stroke={c.face} strokeWidth={3.4} strokeLinecap="round" />}
      <G transform={`translate(0 ${asleep ? 7 : 0})`}>
        <Path d="M-15 -11C-23 -14 -20 -26 -12 -25C-10 -33 1 -33 3 -28C10 -33 20 -28 17.5 -21.5C25 -18 20 -8 13.5 -9.5C10 -3.5 0 -5 -1.5 -7.5C-6.5 -4.5 -13.5 -6 -15 -11Z" fill={c.wool} />
        <Path d="M13.5 -27.8C18.5 -27 19 -24 17.5 -21.5C25 -18 20 -8 13.5 -9.5C10 -3.5 0 -5 -1.5 -7.5C8 -10 15 -16.5 13.5 -27.8Z" fill={c.woolShade} />
        <Path d="M-8 -21C-7 -23 -5 -24 -3 -23.5M4 -22C5.5 -24 8 -24.5 10 -23.5M-4 -14C-2 -12.5 0 -12.5 2 -14" stroke={c.woolShade} strokeWidth={1.5} strokeLinecap="round" fill="none" />
        <Path d="M-25 -23C-25 -30 -15 -31 -14 -24C-13.3 -17.5 -15.6 -12.6 -19.6 -12.6C-23.3 -12.6 -25.3 -17.5 -25 -23Z" fill={c.face} />
        <Path d="M-14.6 -25C-10.6 -26.6 -8.3 -24.3 -9 -22C-11 -21 -13.3 -21.6 -14.6 -25Z" fill={c.face} />
        <Path d="M-24.3 -26.6C-24.3 -33.3 -14 -34.3 -13.3 -27.3C-16.6 -29.3 -21 -29 -24.3 -26.6Z" fill={c.wool} />
        {asleep ? (
          <Path d="M-22.6 -21Q-21.3 -19.8 -20 -21" stroke={c.wool} strokeWidth={1.3} strokeLinecap="round" fill="none" />
        ) : (
          <Circle cx={-21.3} cy={-21.5} r={1.5} fill={c.wool} />
        )}
      </G>
    </G>
  );
}
