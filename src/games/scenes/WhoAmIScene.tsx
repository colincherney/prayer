// Who Am I?: a courtyard at dusk, where a guest is about to be met. A plastered house with an arch and a curtain, a stone
// bench with a jug on it, lanterns on a line, and a fig tree leaning in over the garden wall, where the cat sleeps. The
// guest stands on the rug before the arch and is drawn by the game, so the middle is left calm. Won: the curtain is drawn
// back and supper is on the table, every lantern is lit, and the cat has woken up to see who it is.

import React, { memo } from 'react';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { stream } from '../day';
import { BRIGHT, paintFor, type Paint } from '../paint';
import { put, spot } from './brush';
import { SceneFrame, type SceneProps } from './Scene';

const DAY = {
  // (the page carries this color on above the picture, for when it is pulled down: whoami/Courtyard.tsx)
  skyTop: '#F3DFBD',
  skyFoot: '#FBE3C4',
  rose: '#F2A98A',
  hill: '#DDB9A2',
  hillNear: '#CFA78E',
  tree: '#A3A57C',
  town: '#EACFB2',
  townLit: '#F8E6CC',
  townShade: '#D3B096',
  pane: '#F6BE5E',
  wall: '#F7ECD8',
  wallTop: '#FFF8EA',
  wallShade: '#DCC8A2',
  brick: '#EBD8B6',
  garden: '#E4CDA5',
  gardenTop: '#F4E4C4',
  gardenJoint: '#CFB386',
  ring: '#E3CCA2',
  ringShade: '#D2B686',
  soffit: '#B59166',
  soffitLit: '#EAD5AE',
  curtain: '#CF8D72',
  curtainLit: '#DDA489',
  fold: '#B5755B',
  hem: '#F3DCAE',
  within: '#FCE7B8',
  withinFar: '#EFBF78',
  cloth: '#FFFBF2',
  clothShade: '#E3D3B9',
  bread: '#D9A25C',
  breadLit: '#EBC184',
  bench: '#F1E4C9',
  benchFace: '#DCC9A3',
  benchShade: '#C3AC80',
  cushion: '#8FC6A9',
  cushionShade: '#72AC8E',
  floor: '#EBD6AE',
  slab: '#E1C798',
  slabLit: '#F3E3C2',
  seam: '#CFB282',
  rug: '#C9755A',
  rugBand: '#F0D5A4',
  leafA: '#76944F',
  leafB: '#8AA860',
  leafC: '#A9B982',
  fig: '#7A6386',
  glass: '#F9E3B0',
  metal: '#6E4B33',
  rope: '#8A5F3C',
  cat: '#EDB565',
  catShade: '#CF8F45',
};
const NIGHT: typeof DAY = {
  skyTop: '#1E2750',
  skyFoot: '#3B3A70',
  rose: '#A5617C',
  hill: '#3F3866',
  hillNear: '#322F5B',
  tree: '#25304F',
  town: '#4B4273',
  townLit: '#5D5284',
  townShade: '#39325F',
  pane: '#FFCF6E',
  wall: '#2E3969',
  wallTop: '#4C598F',
  wallShade: '#202A54',
  brick: '#38447A',
  garden: '#333D6E',
  gardenTop: '#4D5A8E',
  gardenJoint: '#262F5A',
  ring: '#46538A',
  ringShade: '#374377',
  soffit: '#171E40',
  soffitLit: '#4A4A78',
  curtain: '#6B4560',
  curtainLit: '#80556B',
  fold: '#553650',
  hem: '#C79A6B',
  within: '#F7C372',
  withinFar: '#C97A3C',
  cloth: '#F4E3C2',
  clothShade: '#C9A877',
  bread: '#B9793F',
  breadLit: '#DDA65F',
  bench: '#56639A',
  benchFace: '#414D80',
  benchShade: '#2D3766',
  cushion: '#5D9488',
  cushionShade: '#47766F',
  floor: '#2B3564',
  slab: '#25305B',
  slabLit: '#333E70',
  seam: '#1E274E',
  rug: '#7F4450',
  rugBand: '#B98D69',
  leafA: '#264850',
  leafB: '#33605F',
  leafC: '#487875',
  fig: '#6A5A86',
  glass: '#FFCF6E',
  metal: '#2E2433',
  rope: '#6B5A68',
  cat: '#C48F58',
  catShade: '#96683F',
};
type Tones = typeof DAY;

/* ------------------------------ the fig tree ------------------------------ */

// A leaf with five soft fingers, its stalk at 0, pointing to the right.
const FIG = 'M0 0 C3 -4 4 -10 9 -12 C12 -13 13 -10 12 -7 C15 -11 20 -14 23 -12 C25 -10 22 -7 19 -4 C23 -4 29 -3 29 0 C29 3 23 4 19 4 C22 7 25 10 23 12 C20 14 15 11 12 7 C13 10 12 13 9 12 C4 10 3 4 0 0 Z';
const VEINS = 'M2 0 L24 0 M6 -1 L12 -8 M6 1 L12 8';
type Leaf = readonly [x: number, y: number, deg: number, s: number];
const DEEP: readonly Leaf[] = [[330, 40, 150, 1], [352, 62, 140, 1.05], [372, 84, 160, 1], [318, 22, 170, 0.95], [384, 110, 150, 0.9], [342, 20, 120, 1], [362, 40, 110, 1], [388, 64, 130, 1], [336, -4, 150, 1], [366, 2, 120, 1], [392, 22, 120, 1]];
const MID: readonly Leaf[] = [[322, 52, 128, 0.95], [344, 78, 120, 1], [366, 104, 130, 1], [310, 30, 140, 0.9], [338, 48, 90, 0.95], [360, 72, 84, 1], [382, 96, 90, 0.95], [330, 12, 110, 0.9], [356, 20, 80, 0.95], [380, 42, 84, 1], [348, -8, 100, 0.9], [384, 6, 90, 0.95]];
const LIT: readonly Leaf[] = [[316, 44, 100, 0.8], [338, 70, 96, 0.85], [360, 98, 100, 0.85], [350, 42, 60, 0.85], [374, 70, 60, 0.85], [322, 20, 84, 0.75], [368, 14, 60, 0.8]];
const leaves = (list: readonly Leaf[], d = FIG) => list.map(([x, y, a, s]) => put(d, x, y, a, s)).join('');
const FIGS_DEEP = leaves(DEEP);
const FIGS_MID = leaves(MID);
const FIGS_LIT = leaves(LIT);
const FIGS_VEINS = leaves(MID, VEINS);
/** The figs themselves, on short stalks under the leaves. */
const FRUIT = ([[333, 82], [353, 109], [376, 126]] as const).map(([x, y]) => `M${x} ${y - 4} C${x + 1.6} ${y - 1} ${x + 4.4} ${y + 1} ${x + 4.4} ${y + 4.4} A4.4 4.4 0 0 1 ${x - 4.4} ${y + 4.4} C${x - 4.4} ${y + 1} ${x - 1.6} ${y - 1} ${x} ${y - 4} Z`).join('');

/* ------------------------------ stone ------------------------------ */

const n1 = (v: number) => Math.round(v * 10) / 10;
/** The garden wall: courses of rough stones, no two the same length. A few have caught the light. */
function masonry(): { joints: string; lit: string; shade: string } {
  const next = stream(7);
  const rows = [203, 222, 243, 262, 282, 302];
  const out = { joints: '', lit: '', shade: '' };
  for (let r = 0; r < rows.length - 1; r++) {
    const [top, foot] = [rows[r], rows[r + 1]];
    if (r) out.joints += `M290 ${top} C320 ${n1(top + next() * 2 - 1)} 360 ${n1(top + next() * 2 - 1)} 400 ${top}`;
    for (let x = 290 + next() * 14; x < 396; ) {
      const wide = 20 + next() * 16;
      out.joints += `M${n1(x)} ${top + 2} V${foot - 2}`;
      const tint = next();
      const d = `M${n1(x + 3.5)} ${top + 3} H${n1(x + wide - 3.5)} a2 2 0 0 1 2 2 V${foot - 5} a2 2 0 0 1 -2 2 H${n1(x + 3.5)} a2 2 0 0 1 -2 -2 V${top + 5} a2 2 0 0 1 2 -2 Z`;
      if (tint < 0.3) out.lit += d;
      else if (tint > 0.78) out.shade += d;
      x += wide;
    }
  }
  return out;
}
const STONES = masonry();

/** The floor: flagstones, wider the nearer they lie. Across is counted from the middle, where you stand. */
function paving(): { seams: string; lit: string; shade: string } {
  const next = stream(23);
  const rows = [301, 313, 331, 356, 390, 436];
  const at = (across: number, y: number) => `${n1(195 + across * (1 + (y - 300) * 0.0042))} ${y}`;
  const out = { seams: '', lit: '', shade: '' };
  for (let r = 0; r < rows.length - 1; r++) {
    const [top, foot] = [rows[r], rows[r + 1]];
    if (r) out.seams += `M-10 ${top} H400`;
    for (let x = -240 + next() * 30; x < 220; ) {
      const wide = 38 + next() * 26;
      out.seams += `M${at(x, top)} L${at(x, foot)}`;
      const tint = next();
      const d = `M${at(x, top)} L${at(x + wide, top)} L${at(x + wide, foot)} L${at(x, foot)} Z`;
      if (tint < 0.24) out.lit += d;
      else if (tint > 0.74) out.shade += d;
      x += wide;
    }
  }
  return out;
}
const FLOOR = paving();

/** Where the plaster has come off the house, and its bricks look out: across, down, how long. */
const BRICKS = ([[226, 97, 13], [241.5, 97, 15], [234, 104.5, 14], [271, 196, 9], [266, 203.5, 14], [271, 211, 9], [86, 236, 14], [102.5, 236, 10], [94, 243.5, 13]] as const)
  .map(([x, y, w]) => `M${x + 1.6} ${y} H${n1(x + w - 1.6)} a1.6 1.6 0 0 1 1.6 1.6 V${n1(y + 4.2)} a1.6 1.6 0 0 1 -1.6 1.6 H${n1(x + 1.6)} a1.6 1.6 0 0 1 -1.6 -1.6 V${n1(y + 1.6)} a1.6 1.6 0 0 1 1.6 -1.6 Z`)
  .join('');

/* ------------------------------ the curtain ------------------------------ */

/** A fold of the cloth: narrow where it hangs, wider at the floor. `side` is how far its soft edge lies from its sharp one. */
const fold = (x: number, side: number) => {
  const t = 196 + (x - 196) * 0.76;
  const top = n1(254 - Math.sqrt(Math.max(0, 61 * 61 - (t - 196) ** 2)) + 2);
  return `M${n1(t)} ${top} C${n1(t + (x - t) * 0.5)} ${n1(top + 30)} ${x} 262 ${x} 302 H${n1(x + side)} C${n1(x + side * 0.9)} 262 ${n1(t + side * 0.55)} ${n1(top + 34)} ${n1(t)} ${top} Z`;
};
const FOLDS = [143, 163, 183, 205, 227, 248].map(x => fold(x, 9)).join('');
const FOLDS_LIT = [154, 174, 195, 217, 238].map(x => fold(x, -6)).join('');

/* ------------------------------ the lanterns ------------------------------ */

/** A little lantern, hanging from (x, y). */
function Lantern({ x, y, s = 1, c, lit }: { x: number; y: number; s?: number; c: Tones; lit: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      {lit ? <Ellipse cx={0} cy={16} rx={38} ry={38} fill="url(#whoami-lamp)" /> : null}
      <Path d="M0 0 V6" stroke={c.metal} strokeWidth={1.4} strokeLinecap="round" />
      <Path d="M-6 9.5 C-5 6.5 -2.5 5 0 5 C2.5 5 5 6.5 6 9.5 Z" fill={c.metal} />
      <Path d="M-6.5 10 H6.5 L5 23 H-5 Z" fill={lit ? '#FFD98C' : c.glass} />
      {lit ? <Path d="M0 12 C2.4 15 3.2 16.8 3.2 18.4 A3.2 3.2 0 0 1 -3.2 18.4 C-3.2 16.8 -2.4 15 0 12 Z" fill="#FFF6DC" /> : null}
      <Path d="M-6.5 10 L-5 23 M6.5 10 L5 23 M0 10 V12" stroke={c.metal} strokeWidth={1.3} strokeLinecap="round" />
      <Path d="M-7 9 H7 a1 1 0 0 1 0 2 H-7 a1 1 0 0 1 0 -2 Z M-6 22.3 H6 a1.2 1.2 0 0 1 0 2.4 H-6 a1.2 1.2 0 0 1 0 -2.4 Z" fill={c.metal} />
    </G>
  );
}

/** The cat on the garden wall: curled up asleep, or sitting up to see who it is. Its tail hangs over the edge. */
function Cat({ x, y, awake, c }: { x: number; y: number; awake: boolean; c: Tones }) {
  const line = { stroke: BRIGHT.ink, strokeWidth: 1.1, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M13 -3 C19 -2 20 4 18.5 9 C17.8 12 20 14 22 12.5" stroke={c.catShade} strokeWidth={3.4} strokeLinecap="round" fill="none" />
      {awake ? (
        <>
          <Path d="M-5 0 C-8 -7 -6.5 -17 0 -20 C8 -20 15.5 -10 15 0 Z" fill={c.cat} />
          <Path d="M2 0 C9 -3 11 -10 8 -17.5 C12.5 -13.5 15.3 -6.5 15 0 Z" fill={c.catShade} />
          <Path d="M-4 0 V-8 M1 0 V-7" stroke={c.cat} strokeWidth={3.6} strokeLinecap="round" />
        </>
      ) : (
        <>
          <Path d="M-15 0 C-16 -5 -13 -9 -7 -10 C-2 -14.5 8 -14.5 13 -9 C16.5 -5 16 -1.5 14.5 0 Z" fill={c.cat} />
          <Path d="M2 0 C9 -1 13 -5 11.5 -10.3 C16.5 -6.5 16.3 -2 14.5 0 Z" fill={c.catShade} />
        </>
      )}
      <G transform={awake ? 'translate(-2 -24)' : 'translate(-11 -7)'}>
        <Path d="M-7.5 -2 C-8.5 -6.5 -8 -9.5 -6.8 -10 C-5.5 -10 -3.5 -8 -2.5 -6.5 C-1 -7 1 -7 2.5 -6.5 C3.5 -8 5.5 -10 6.8 -10 C8 -9.5 8.5 -6.5 7.5 -2 C8.3 3 4.5 6 0 6 C-4.5 6 -8.3 3 -7.5 -2 Z" fill={c.cat} />
        <Path d="M-6.4 -4.5 C-6.9 -6.8 -6.7 -8 -6.3 -8.3 C-5.5 -8 -4.5 -6.9 -4 -6 Z M6.4 -4.5 C6.9 -6.8 6.7 -8 6.3 -8.3 C5.5 -8 4.5 -6.9 4 -6 Z" fill="#EDBCAB" />
        {awake ? <Path d={spot(-3, -0.8, 1.05) + spot(3, -0.8, 1.05)} fill={BRIGHT.ink} /> : <Path d="M-4.4 -0.5 q1.3 1.2 2.6 0 M1.8 -0.5 q1.3 1.2 2.6 0" {...line} />}
        <Path d="M-1.3 2.3 q1.3 1.1 2.6 0" {...line} />
        <Circle cx={-5} cy={1.8} r={1.3} fill={BRIGHT.coral} opacity={0.6} />
        <Circle cx={5} cy={1.8} r={1.3} fill={BRIGHT.coral} opacity={0.6} />
      </G>
    </G>
  );
}

function Jug({ x, y, s = 1, p }: { x: number; y: number; s?: number; p: Paint }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${s})`}>
      <Path d="M6 -24 C14 -25 16 -15 9.5 -12" stroke={p.roofShade} strokeWidth={2.8} strokeLinecap="round" fill="none" />
      <Path d="M-4.5 -27 H5.5 C4.5 -23 5 -20 8 -17 C12 -13 11.5 -6 8.5 -2.5 Q6.5 0 3 0 H-3.5 Q-7 0 -9 -2.5 C-12 -6 -12 -13 -8 -17 C-5 -20 -4 -23 -4.5 -27 Z" fill={p.roof} />
      <Path d="M1.5 -27 H5.5 C4.5 -23 5 -20 8 -17 C12 -13 11.5 -6 8.5 -2.5 Q6.5 0 3 0 H-0.5 C5 -3 6.5 -9 4.5 -14 C3 -18 0.5 -21 1.5 -27 Z" fill={p.roofShade} />
      <Path d="M-5.3 -28.8 H6.3 a1.5 1.5 0 0 1 0 3 H-5.3 a1.5 1.5 0 0 1 0 -3 Z" fill={p.roofLight} />
      <Path d="M-10.4 -11 C-5 -9 5 -9 10 -11" stroke={p.wall} strokeWidth={1.5} strokeLinecap="round" fill="none" />
      <Path d="M-7.2 -8 C-7.2 -6 -6.6 -4.5 -5.6 -3.5" stroke={p.roofLight} strokeWidth={1.6} strokeLinecap="round" fill="none" />
    </G>
  );
}

// A broad leaf standing up out of its pot.
const BLADE = 'M0 0 C5 -5 16 -7 29 -1 C30.5 0 30.5 0.8 29 1.5 C17 6 6 4 0 0 Z';
const PLANT_BACK = ([[-128, 0.95], [-104, 1.2], [-78, 1.25], [-52, 1], [-150, 0.7], [-28, 0.72]] as const).map(([a, s]) => put(BLADE, 306, 276, a, s)).join('');
const PLANT_FRONT = ([[-140, 0.8], [-116, 1.02], [-90, 1.06], [-65, 0.96], [-40, 0.82]] as const).map(([a, s]) => put(BLADE, 306, 277, a, s)).join('');

const STARS = [[24, 40, 1.1], [70, 22, 1], [112, 54, 1.2], [156, 30, 0.9], [196, 60, 1.2], [232, 26, 1], [268, 62, 1.3], [300, 74, 1], [330, 150, 1]] as const;
const WALL = 'M-10 84 H290 V302 H-10 Z M128 302 V251 A67 67 0 0 1 262 251 V302 Z';

export const WhoAmIScene = memo(function WhoAmIScene({ height = 300, mood = 'play' }: SceneProps) {
  const won = mood === 'won';
  return (
    <SceneFrame name="whoami" height={height} day={[DAY.skyTop, DAY.skyFoot]} night={[NIGHT.skyTop, NIGHT.skyFoot]} fade={0.25}>
      {({ dark }) => {
        const c = dark ? NIGHT : DAY;
        const p = paintFor(dark);
        const lit = dark || won;
        // Painted for a height of 380: the arch begins at 168, the floor at 301, the step ends at 309 and the rug at 349.
        // The game stands its guest by these numbers (whoami/layout.ts), so they do not move.
        const dy = (height - 380) * 0.44;
        return (
          <>
            <Defs>
              <RadialGradient id="whoami-rose" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.rose} stopOpacity={dark ? 0.75 : 0.8} />
                <Stop offset="1" stopColor={c.rose} stopOpacity={0} />
              </RadialGradient>
              <RadialGradient id="whoami-lamp" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFC76B" stopOpacity={dark ? 0.75 : 0.45} />
                <Stop offset="0.45" stopColor="#F2A04C" stopOpacity={dark ? 0.24 : 0.12} />
                <Stop offset="1" stopColor="#F2A04C" stopOpacity={0} />
              </RadialGradient>
              <LinearGradient id="whoami-in" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.withinFar} />
                <Stop offset="0.6" stopColor={c.within} />
              </LinearGradient>
            </Defs>
            <G transform={`translate(0 ${dy})`}>
              {/* over the walls: the last of the evening, a hill, and the roofs of the town */}
              <Ellipse cx={352} cy={178} rx={170} ry={104} fill="url(#whoami-rose)" />
              {dark ? (
                <>
                  <Path d={STARS.map(([x, y, r]) => spot(x, y, r)).join('')} fill={p.star} opacity={0.8} />
                  <Path d="M303.5 97 A9.5 9.5 0 1 0 311.5 113 A8 8 0 0 1 303.5 97 Z" fill={p.light} />
                </>
              ) : (
                <>
                  <Circle cx={352} cy={156} r={20} fill={p.light} opacity={0.3} />
                  <Circle cx={352} cy={156} r={12.5} fill={p.light} />
                </>
              )}
              <Path d="M280 178 C300 160 318 156 338 163 C356 169 372 158 400 154 V210 H280 Z" fill={c.hill} />
              <Path d="M280 190 C306 176 326 178 346 181 C366 184 384 176 400 174 V210 H280 Z" fill={c.hillNear} />
              <Path d="M298.5 192 C295.5 184 296 175 298.5 170 C301 175 301.5 184 298.5 192 Z M386 192 C383.5 185 384 177 386 173 C388 177 388.5 185 386 192 Z M380 192 C378 187 378.2 181 380 178 C381.8 181 382 187 380 192 Z" fill={c.tree} />
              <Path d="M304 194 V180 H316 V194 Z M322 194 V175 H330 a8.5 8.5 0 0 1 17 0 H350 V194 Z M358 194 V178 H372 V194 Z" fill={c.town} />
              <Path d="M312 194 V180 H316 V194 Z M341 168 C345 169.5 347 172 347 175 H350 V194 H344 V175 C344 172.5 343 170 341 168 Z M368 194 V178 H372 V194 Z" fill={c.townShade} />
              <Path d="M312 196 V185 H325 V196 Z M346 196 V183 H360 V196 Z" fill={c.townLit} />
              <Path d="M315 187.5 h2.4 v3 h-2.4 Z M333 181 h2.4 v3.4 h-2.4 Z M351 187.5 h2.4 v3.2 h-2.4 Z M362.5 182.5 h2.4 v3 h-2.4 Z" fill={lit ? c.pane : c.townShade} />

              {/* behind the curtain: a room with supper on the table */}
              <Path d="M122 302 V180 H268 V302 Z" fill={won ? 'url(#whoami-in)' : c.curtain} />
              {won ? (
                <>
                  <Path d="M150 302 L154 274 H238 L242 302 Z" fill={c.cloth} />
                  <Path d="M222 274 H238 L242 302 H224 Z M168 276 L166 302 H170 L171 276 Z M198 276 V302 H202 L201 276 Z" fill={c.clothShade} />
                  <Path d="M152 271.5 H240 a2 2 0 0 1 0 4.5 H152 a2 2 0 0 1 0 -4.5 Z" fill={c.clothShade} />
                  <Path d="M158 271.5 C157 264 163 261.5 169.5 261.5 C176.5 261.5 182 264.5 181 271.5 Z" fill={c.bread} />
                  <Path d="M160.5 267 C161.5 263.8 166 262.8 170 263.2 C167 264.3 164 265.5 160.5 267 Z M166 263.5 L164.5 266.5 M171.5 263.2 L170.5 266.5 M176.5 264.5 L176 267" fill={c.breadLit} stroke={c.breadLit} strokeWidth={1.3} strokeLinecap="round" />
                  <Jug x={222} y={271.5} s={0.72} p={p} />
                  <Ellipse cx={196} cy={256} rx={40} ry={36} fill="url(#whoami-lamp)" />
                  <Path d="M187 268 C187 265.5 191 264.5 197 264.5 C201 264.5 205.5 265 208 263.5 C208 268 203.5 271.5 197 271.5 C191 271.5 187 270.5 187 268 Z" fill={p.roof} />
                  <Path d="M207.5 264 C204.5 261 205.5 258 208.3 254.5 C211 258 211.5 261.5 207.5 264 Z" fill="#FFF1C9" />
                </>
              ) : (
                <>
                  <Path d={FOLDS} fill={c.fold} />
                  <Path d={FOLDS_LIT} fill={c.curtainLit} />
                  <Path d="M136 282 C142 284 148 280 154 282 C160 284 166 280 174 282 C180 284 186 280 194 282 C202 284 208 280 216 282 C222 284 230 280 236 282 C244 284 250 280 258 282" stroke={c.hem} strokeWidth={2.4} strokeLinecap="round" fill="none" />
                </>
              )}
              {won ? (
                <>
                  <Path d="M118 302 V178 H178 C180 212 170 244 143 264 C150 274 151 288 149 302 Z M272 302 V178 H214 C212 212 222 244 249 264 C242 274 241 288 243 302 Z" fill={c.curtain} />
                  <Path d="M166 190 C166 218 156 244 140 260 C150 240 156 216 156 190 Z M226 190 C226 218 236 244 252 260 C242 240 236 216 236 190 Z M141 268 C145 280 145 292 143.5 302 H138 C140 290 140 280 138 268 Z M251 268 C247 280 247 292 248.5 302 H254 C252 290 252 280 254 268 Z" fill={c.fold} />
                  <Path d="M178 178 C180 212 170 244 143 264 C163 243 172 214 172 178 Z M214 178 C212 212 222 244 249 264 C229 243 220 214 220 178 Z" fill={c.curtainLit} />
                  <Path d="M134 262 L145 264.5 M258 262 L247 264.5" stroke={BRIGHT.gold} strokeWidth={3.6} strokeLinecap="round" />
                </>
              ) : null}
              {/* how thick the wall is: the side toward the light lies in shade, the far side has caught it */}
              <Path d="M128 302 V251 A67 67 0 0 1 242.4 203.6 A70 70 0 0 0 137 256 V302 Z" fill={c.soffit} />
              <Path d="M262 302 V251 A67 67 0 0 0 242.4 203.6 C251 214 256.5 228 257 254 V302 Z" fill={c.soffitLit} />

              {/* the house: old plaster, worn in places */}
              <Path d={WALL} fillRule="evenodd" fill={c.wall} />
              <Path d={BRICKS} fill={c.brick} />
              <Path d="M283 88 H290 V302 H283 Z" fill={c.wallShade} />
              <Path d="M-10 88 H290 V91.5 H-10 Z" fill={c.wallShade} opacity={0.75} />
              <Path d="M-10 79 H293 a2.5 2.5 0 0 1 2.5 2.5 V86.5 a2 2 0 0 1 -2 2 H-10 Z" fill={c.wallTop} />

              {/* the stones of the arch */}
              <Path d="M122 302 V251 A73 73 0 0 1 268 251 V302" stroke={c.ring} strokeWidth={13} fill="none" />
              <Path d="M246.6 199.4 A73 73 0 0 1 268 251 V302" stroke={c.ringShade} strokeWidth={13} fill="none" opacity={0.55} />
              <Path d="M115 284 H128 M115 262 H128 M117 239 L130 242 M123.5 218 L135 224.5 M136 199 L145 208.5 M153 185 L159.5 197 M173 176.5 L176.5 189.5 M217 176.5 L213.5 189.5 M237 185 L230.5 197 M254 199 L245 208.5 M266.5 218 L255 224.5 M273 239 L260 242 M275 262 H262 M275 284 H262" stroke={c.wall} strokeWidth={2} strokeLinecap="round" />
              <Path d="M186.5 189.5 L183.5 169.5 a1.5 1.5 0 0 1 1.5 -1.8 H205 a1.5 1.5 0 0 1 1.5 1.8 L203.5 189.5 Z" fill={c.ring} />
              <Path d="M198 167.7 H205 a1.5 1.5 0 0 1 1.5 1.8 L203.5 189.5 H197.5 Z" fill={c.ringShade} opacity={0.55} />

              {/* the garden wall */}
              <Path d="M290 200 H400 V302 H290 Z" fill={c.garden} />
              <Path d={STONES.lit} fill={c.gardenTop} opacity={dark ? 0.35 : 0.6} />
              <Path d={STONES.shade} fill={c.gardenJoint} opacity={0.4} />
              <Path d={STONES.joints} stroke={c.gardenJoint} strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.8} />
              <Path d="M290 200 H400 V204 H290 Z" fill={c.gardenJoint} opacity={0.7} />
              <Path d="M290 192 H400 V201 H290 Z" fill={c.gardenTop} />
              <Path d="M318 193.5 V199.5 M349 193.5 V199.5 M377 193.5 V199.5" stroke={c.gardenJoint} strokeWidth={1.4} strokeLinecap="round" />
              <Cat x={330} y={192.5} awake={won} c={c} />

              {/* the floor, the step, and the rug where the guest stands */}
              <Path d="M-10 301 H400 V560 H-10 Z" fill={c.floor} />
              <Path d={FLOOR.lit} fill={c.slabLit} opacity={0.7} />
              <Path d={FLOOR.shade} fill={c.slab} opacity={0.8} />
              <Path d={FLOOR.seams} stroke={c.seam} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
              {won ? <Path d="M134 303 H256 L292 384 H98 Z" fill="#FFE2A0" opacity={dark ? 0.3 : 0.5} /> : null}
              <Path d="M114 297 H276 L281 303 H109 Z" fill={c.bench} />
              <Path d="M109 303 H281 V307.5 a1.5 1.5 0 0 1 -1.5 1.5 H110.5 a1.5 1.5 0 0 1 -1.5 -1.5 Z" fill={c.benchFace} />
              <Path d="M146 321 H244 L262 349 H128 Z" fill={c.rug} />
              <Path d="M143 325.5 H247 M133.5 340.5 H256.5" stroke={c.rugBand} strokeWidth={2.2} strokeLinecap="round" />
              <Path d="M146 333 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l4 3" stroke={c.rugBand} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.8} />

              {/* the bench, with a jug and a cushion */}
              <Ellipse cx={61} cy={303} rx={58} ry={4.5} fill={p.shadow} />
              <Path d="M34 274 H88 V302 H34 Z" fill={c.benchShade} opacity={dark ? 0.7 : 0.5} />
              <Path d="M16 273 H36 V302.5 H16 Z M86 273 H106 V302.5 H86 Z" fill={c.benchFace} />
              <Path d="M28 273 H36 V302.5 H28 Z M98 273 H106 V302.5 H98 Z" fill={c.benchShade} />
              <Path d="M12 262 H110 L115 267 H7 Z" fill={c.bench} />
              <Path d="M7 267 H115 V272.5 a1.5 1.5 0 0 1 -1.5 1.5 H8.5 a1.5 1.5 0 0 1 -1.5 -1.5 Z" fill={c.benchFace} />
              <Jug x={51} y={265} s={0.95} p={p} />
              <Path d="M68 260.5 a5 5 0 0 1 5 -5 H102 a5 5 0 0 1 0 10 H73 a5 5 0 0 1 -5 -5 Z" fill={c.cushion} />
              <Path d="M71 264.8 C82 263 97 263 106 257.5 a5 5 0 0 1 -4 8 H73 Z" fill={c.cushionShade} />

              {/* a broad-leaved plant by the corner */}
              <Ellipse cx={307} cy={302.5} rx={17} ry={3.2} fill={p.shadow} />
              <Path d={PLANT_BACK} fill={c.leafA} />
              <Path d={PLANT_FRONT} fill={c.leafB} />
              <Path d="M291.5 273.5 H320.5 C320.5 283 318.5 293 315 299 Q313.8 302 310 302 H302 Q298.2 302 297 299 C293.5 293 291.5 283 291.5 273.5 Z" fill={p.roof} />
              <Path d="M310 273.5 H320.5 C320.5 283 318.5 293 315 299 Q313.8 302 310 302 H304 C311 295 312.5 284 310 273.5 Z" fill={p.roofShade} />
              <Path d="M290.5 271.5 H321.5 a2.3 2.3 0 0 1 0 4.6 H290.5 a2.3 2.3 0 0 1 0 -4.6 Z" fill={p.roofLight} />

              {/* the fig tree leans in over the wall */}
              <Path d="M388 192 C380 170 388 146 378 120 C372 100 356 92 352 62 M378 122 C386 104 384 76 372 44 M352 62 C346 50 334 48 318 46 M372 44 C362 26 346 22 322 16 M376 110 C368 106 360 108 352 104" stroke={p.trunkShade} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Path d="M396 194 C384 172 392 146 378 120" stroke={p.trunk} strokeWidth={7.5} strokeLinecap="round" fill="none" />
              <Path d={FIGS_DEEP} fill={c.leafA} />
              <Path d={FIGS_MID} fill={c.leafB} />
              <Path d={FIGS_VEINS} stroke={c.leafC} strokeWidth={1} strokeLinecap="round" opacity={0.7} />
              <Path d={FRUIT} fill={c.fig} />
              <Path d={FIGS_LIT} fill={c.leafC} />

              {/* lanterns on a line, from a peg in the house to the tree */}
              <Path d="M212 117 C248 140 300 146 350 124" stroke={c.rope} strokeWidth={1.5} strokeLinecap="round" fill="none" />
              <Path d="M212 113 V118" stroke={c.metal} strokeWidth={3} strokeLinecap="round" />
              <Lantern x={236} y={129} s={0.9} c={c} lit={lit} />
              <Lantern x={272} y={137} s={1} c={c} lit={lit} />
              <Lantern x={312} y={135.5} s={0.9} c={c} lit={lit} />
            </G>
          </>
        );
      }}
    </SceneFrame>
  );
});
