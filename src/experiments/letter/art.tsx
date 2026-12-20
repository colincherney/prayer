// Letter to heaven (flag letterShare): the envelope, in pieces so the folded letter can slide in between its back and
// its front, and the wax seal. Flat fills, no outlines.

import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { ENV_RATIO, FLAP_REACH } from '@/experiments/letter/fold';

export const ENVELOPE = {
  inside: '#BDA87B',
  flapInside: '#CBB78D',
  side: '#DAC89F',
  bottom: '#E3D3AD',
  flap: '#EADCB9',
};

// Corners are softened by a round-joined stroke in the fill's own colour.
const SOFT = 3;
const IN = SOFT / 2;

function Piece({ d, fill }: { d: string; fill: string }) {
  return <Path d={d} fill={fill} stroke={fill} strokeWidth={SOFT} strokeLinejoin="round" />;
}

/** The back of the envelope: what shows inside its open mouth. */
export function EnvelopeBack({ w }: { w: number }) {
  const h = w * ENV_RATIO;
  return (
    <Svg width={w} height={h + 6}>
      <Path d={`M${IN} ${IN + 4} H${w - IN} V${h - IN + 4} H${IN} Z`} fill="#000000" opacity={0.12} stroke="#000000" strokeOpacity={0.12} strokeWidth={SOFT} strokeLinejoin="round" />
      <Piece d={`M${IN} ${IN} H${w - IN} V${h - IN} H${IN} Z`} fill={ENVELOPE.inside} />
    </Svg>
  );
}

/** The pocket: two side folds and the bottom fold over them. The letter goes behind this. */
export function EnvelopeFront({ w }: { w: number }) {
  const h = w * ENV_RATIO;
  const tip = h * FLAP_REACH;
  return (
    <Svg width={w} height={h}>
      <Piece d={`M${IN} ${IN} L${w / 2} ${tip} L${IN} ${h - IN} Z`} fill={ENVELOPE.side} />
      <Piece d={`M${w - IN} ${IN} L${w / 2} ${tip} L${w - IN} ${h - IN} Z`} fill={ENVELOPE.side} />
      <Piece d={`M${IN} ${h - IN} L${w / 2} ${h * 0.42} L${w - IN} ${h - IN} Z`} fill={ENVELOPE.bottom} />
    </Svg>
  );
}

/** The flap, drawn closed (pointing down) and hinged along its top edge. `inside` is its gummed side, seen when open. */
export function EnvelopeFlap({ w, inside = false }: { w: number; inside?: boolean }) {
  const tip = w * ENV_RATIO * FLAP_REACH;
  const d = `M${IN} ${IN} H${w - IN} L${w / 2 + 12} ${tip - 8} Q${w / 2} ${tip} ${w / 2 - 12} ${tip - 8} Z`;
  return (
    <Svg width={w} height={tip + 6}>
      {inside ? null : <Path d={d} fill="#000000" opacity={0.1} transform="translate(0 2.5)" />}
      <Piece d={d} fill={inside ? ENVELOPE.flapInside : ENVELOPE.flap} />
    </Svg>
  );
}

export function WaxSeal({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path
        d="M20 2 C25 3 27 1 30 4 C33 7 36 7 37 11 C38 15 40 17 38 21 C36 25 38 28 35 31 C32 34 31 37 27 38 C23 39 21 40 17 38 C13 36 10 38 7 35 C4 32 2 30 2 26 C2 22 0 19 2 15 C4 11 3 8 6 5 C9 2 12 3 15 2 C17 1 18 2 20 2 Z"
        fill={color}
      />
      <Circle cx={20} cy={20} r={12} fill="#000000" opacity={0.14} />
      <Circle cx={20} cy={19.2} r={11} fill={color} />
      {/* a small cross pressed into the wax */}
      <Path d="M20 13 V27 M14.5 18 H25.5" stroke="#000000" strokeOpacity={0.3} strokeWidth={2.4} strokeLinecap="round" />
      <Circle cx={12.5} cy={11} r={2.2} fill="#FFFFFF" opacity={0.22} />
    </Svg>
  );
}
