// The dishes on the table, drawn by hand. Each one stands on the point (0, 0) and is drawn upward from there, so that it
// can be put down anywhere on the cloth. There are five loaves and two fish, for those who count.

import React from 'react';
import { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';

type Spot = { x: number; y: number; s?: number };
const put = ({ x, y, s = 1 }: Spot): string => `translate(${x} ${y}) scale(${s})`;
const INK = '#2B2420';

function Shade({ rx, ry = rx * 0.24 }: { rx: number; ry?: number }) {
  return <Ellipse cx={0} cy={0} rx={rx} ry={ry} fill="#5A2338" opacity={0.2} />;
}

/** The stew, which is pleased to be here. */
export function Pot(at: Spot) {
  return (
    <G transform={put(at)}>
      <Shade rx={42} />
      <Path d="M-36 -26 C-48 -28 -48 -14 -36 -15 M36 -26 C48 -28 48 -14 36 -15" stroke="#2F6F94" strokeWidth={5} fill="none" strokeLinecap="round" />
      <Path d="M-37 -38 H37 V-16 C37 -5 29 2 17 2 H-17 C-29 2 -37 -5 -37 -16 Z" fill="#4B9BC4" />
      <Path d="M22 -38 H37 V-16 C37 -5 29 2 17 2 H10 C19 -2 23 -9 23 -18 Z" fill="#3C86AE" />
      <Path d="M-33 -44 C-31 -56 -17 -61 0 -61 C17 -61 31 -56 33 -44 Z" fill="#7DBBDA" />
      <Path d="M-22 -50 C-18 -54 -12 -56 -6 -56.500" stroke="#CDE8F4" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Circle cx={0} cy={-64} r={4.6} fill="#F2C462" />
      <Rect x={-41} y={-45} width={82} height={8} rx={4} fill="#CDE8F4" />
      <Circle cx={-10} cy={-22} r={2.7} fill={INK} />
      <Circle cx={10} cy={-22} r={2.7} fill={INK} />
      <Circle cx={-9.1} cy={-23} r={0.9} fill="#FFFFFF" />
      <Circle cx={10.9} cy={-23} r={0.9} fill="#FFFFFF" />
      <Circle cx={-17} cy={-17} r={3.2} fill="#F3B4A8" />
      <Circle cx={17} cy={-17} r={3.2} fill="#F3B4A8" />
      <Path d="M-4.500 -18 Q0 -13.500 4.500 -18" stroke={INK} strokeWidth={2.1} strokeLinecap="round" fill="none" />
    </G>
  );
}

function Loaf({ x, y, r = 11, tilt = 0, back }: { x: number; y: number; r?: number; tilt?: number; back?: boolean }) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <Ellipse cx={0} cy={0} rx={r} ry={r * 0.78} fill={back ? '#D59A4A' : '#E3A957'} />
      <Ellipse cx={-r * 0.12} cy={-r * 0.16} rx={r * 0.74} ry={r * 0.5} fill={back ? '#E0AC5F' : '#F0BE72'} />
      <Path d={`M${-r * 0.42} ${-r * 0.36} L${-r * 0.2} ${r * 0.1} M${r * 0.06} ${-r * 0.44} L${r * 0.26} ${r * 0.04}`} stroke="#FBE3B6" strokeWidth={1.9} strokeLinecap="round" />
    </G>
  );
}

/** Five loaves. */
export function Loaves(at: Spot) {
  return (
    <G transform={put(at)}>
      <Shade rx={34} />
      <Loaf x={-10} y={-30} back tilt={-8} />
      <Loaf x={11} y={-31} back tilt={10} />
      <Loaf x={-20} y={-21} tilt={-14} />
      <Loaf x={20} y={-21} tilt={14} />
      <Loaf x={0} y={-22} r={12} />
      <Path d="M-31 -15 H31 L27 0 C26.500 2 25 3 23 3 H-23 C-25 3 -26.500 2 -27 0 Z" fill="#A8743A" />
      <Path d="M-25 -7.500 H-17 M-11 -7.500 H-3 M3 -7.500 H11 M17 -7.500 H25 M-19 -2.500 H-11 M-5 -2.500 H5 M11 -2.500 H19" stroke="#CB9A5E" strokeWidth={2.4} strokeLinecap="round" />
      <Rect x={-34} y={-18} width={68} height={6} rx={3} fill="#CB9A5E" />
    </G>
  );
}

function OneFish({ x, y, flip, color, belly }: { x: number; y: number; flip?: boolean; color: string; belly: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <Path d="M13 0 C17 -5 21 -7 25 -7 C23 -3 23 2 25 6 C21 6 17 4 13 1 Z" fill={color} />
      <Path d="M-21 0 C-16 -9 4 -10 16 0 C4 9 -16 8 -21 0 Z" fill={color} />
      <Path d="M-20 1 C-12 5 4 5 15 0.500 C4 9 -16 8 -20 1 Z" fill={belly} />
      <Path d="M-9 -5 C-7 -2 -7 2 -9 4.500" stroke={belly} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Circle cx={-14} cy={-1.600} r={1.700} fill={INK} />
    </G>
  );
}

/** Two fish. */
export function Fish(at: Spot) {
  return (
    <G transform={put(at)}>
      <Shade rx={44} ry={9} />
      <Ellipse cx={0} cy={-3} rx={43} ry={11.500} fill="#DCCDB6" />
      <Ellipse cx={0} cy={-5} rx={43} ry={11.500} fill="#FFFBF2" />
      <Ellipse cx={0} cy={-5} rx={34} ry={8} fill="none" stroke="#9CC6DC" strokeWidth={1.600} />
      <OneFish x={3} y={-11} color="#7C9CB4" belly="#C9DAE4" />
      <OneFish x={-5} y={-5} flip color="#E08E73" belly="#F6CDB9" />
      <Circle cx={27} cy={-5} r={5} fill="#F2C462" />
      <Circle cx={27} cy={-5} r={3.500} fill="#FBE7A8" />
      <Path d="M27 -8.500 V-1.500 M23.500 -5 H30.500" stroke="#F2C462" strokeWidth={1} />
    </G>
  );
}

/** Grapes in a bowl. */
export function Grapes(at: Spot) {
  return (
    <G transform={put(at)}>
      <Shade rx={26} />
      {[
        [-14, -22], [14, -22], [-5, -27], [5, -28], [0, -35], [-9, -33], [10, -32],
      ].map(([x, y], i) => (
        <G key={i}>
          <Circle cx={x} cy={y} r={6.200} fill={i % 2 ? '#8A6BB0' : '#77599E'} />
          <Circle cx={x - 2} cy={y - 2} r={1.600} fill="#C3ADDD" />
        </G>
      ))}
      <Path d="M1 -40 C1 -45 3 -47 6 -49" stroke="#8A5C2C" strokeWidth={2.400} strokeLinecap="round" fill="none" />
      <Path d="M2 -42 C7 -49 15 -49 19 -44 C14 -39 7 -38 2 -42 Z" fill="#7FA03C" />
      <Path d="M-25 -19 H25 C25 -6 15 3 0 3 C-15 3 -25 -6 -25 -19 Z" fill="#8FC6A9" />
      <Path d="M13 -19 H25 C25 -6 15 3 0 3 C9 -2 13 -10 13 -19 Z" fill="#74B092" />
      <Rect x={-28} y={-22} width={56} height={6} rx={3} fill="#B4DCC6" />
    </G>
  );
}

/** Honey, and the locust who came with it. (John the Baptist sends his best.) */
export function Honey(at: Spot) {
  return (
    <G transform={put(at)}>
      <Shade rx={19} />
      <Line x1={6} y1={-34} x2={15} y2={-50} stroke="#A8743A" strokeWidth={3} strokeLinecap="round" />
      <Path d="M-15 -26 C-18 -20 -18 -5 -14 1 C-12 3 12 3 14 1 C18 -5 18 -20 15 -26 Z" fill="#F0B23E" />
      <Path d="M-13 -19 C-14.500 -14 -14.500 -9 -13 -5" stroke="#FBE3A0" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Path d="M7 -26 H15 C18 -20 18 -5 14 1 C12 2.500 6 3 2 3 C9 -3 9 -18 7 -26 Z" fill="#DB9A2C" />
      <Rect x={-16} y={-32} width={32} height={7} rx={3.500} fill="#FFF3DA" />
      <Path d="M-6 -12 L0 -15.500 L6 -12 V-5.500 L0 -2 L-6 -5.500 Z" fill="#FFF3DA" opacity={0.9} />
      <G transform="translate(-9 -33)">
        <Path d="M-8 -1 C-5 -6 3 -7 7 -4 C8.500 -2.500 7.500 -0.500 5 -0.500 H-7 Z" fill="#7FA03C" />
        <Path d="M-3 -1 L-7 -7 L-9 -0.500 M5.500 -4.500 C7 -8 9 -9 11 -9" stroke="#5F7D28" strokeWidth={1.500} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Circle cx={5} cy={-3.400} r={0.900} fill={INK} />
      </G>
    </G>
  );
}

/** A few figs, one of them cut open. */
export function Figs(at: Spot) {
  return (
    <G transform={put(at)}>
      <Shade rx={24} ry={6} />
      <Ellipse cx={0} cy={-2} rx={23} ry={6.500} fill="#DCCDB6" />
      <Ellipse cx={0} cy={-3.500} rx={23} ry={6.500} fill="#FFFBF2" />
      <Path d="M-9 -20 C-7 -16 -1 -13 -2 -8 C-3 -4 -16 -4 -17 -8 C-18 -13 -11 -16 -9 -20 Z" fill="#6D4A78" />
      <Path d="M-11.500 -13 C-13.500 -11.500 -14 -10 -14 -8.500" stroke="#A583B0" strokeWidth={1.600} strokeLinecap="round" fill="none" />
      <Ellipse cx={8} cy={-8.500} rx={8} ry={6} fill="#6D4A78" />
      <Ellipse cx={8} cy={-8.800} rx={6.300} ry={4.500} fill="#F3DCC4" />
      <Ellipse cx={8} cy={-8.800} rx={4.200} ry={2.800} fill="#D5697A" />
    </G>
  );
}
