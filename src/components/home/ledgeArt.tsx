// The things that stand on the ledge: the box of letters (other people's prayers), the two candles (you, and whoever you
// are paired with), and the four small ones under the board. All of it is lit by the candle: it stands right of the
// middle, so what is left of it has its light on the right.

import React from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { mixColors } from '@/components/saint/theme';

import type { HomeLook } from './look';

type Art = { look: HomeLook; size: number };

/** Fire is the same color in every room. */
const FIRE = '#F5A33A';
const HEART = '#FFE7A3';
/** The light of a candle on what is near it. */
export const LIGHT = '#FFD58A';
const BRASS = ['#F0CB82', '#C9954A', '#7E5524'] as const;

/* ------------------------------ the box of letters ------------------------------ */

export const LETTERS = { w: 124, h: 88 };

function Envelope({ x, y, w, h, turn, paper, line }: { x: number; y: number; w: number; h: number; turn: number; paper: string; line: string }) {
  return (
    <G transform={`rotate(${turn} ${x + w / 2} ${y + h})`}>
      <Rect x={x} y={y} width={w} height={h} rx={2.5} fill={paper} />
      <Path d={`M${x + 1.5} ${y + 2} L${x + w / 2} ${y + h * 0.52} L${x + w - 1.5} ${y + 2}`} stroke={line} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
    </G>
  );
}

/** The inside of the box, and the letters at the back of it. */
export const LettersBehind = React.memo(function LettersBehind({ look, size }: Art) {
  const line = mixColors(look.plateShade, look.plateInk, 0.12);
  const far = mixColors(look.plate, look.wood, 0.3);
  const mid = mixColors(look.plate, look.wood, 0.17);
  return (
    <Svg width={size} height={(size * LETTERS.h) / LETTERS.w} viewBox={`0 0 ${LETTERS.w} ${LETTERS.h}`}>
      <Path d="M17 44 L107 44 L112 52 L12 52 Z" fill={look.woodDeep} />
      <Envelope x={22} y={17} w={50} h={44} turn={-9} paper={far} line={line} />
      <G transform="rotate(7 80 60)">
        <Rect x={60} y={11} width={42} height={52} rx={2} fill={mid} />
        <Path d="M66 19 H95 M66 25 H97 M66 31 H88" stroke={line} strokeWidth={1.4} strokeLinecap="round" opacity={0.7} />
      </G>
    </Svg>
  );
});

/** The letter that comes up out of the box when you reach for it. */
export const Letter = React.memo(function Letter({ look, size }: Art) {
  const line = mixColors(look.plateShade, look.plateInk, 0.1);
  return (
    <Svg width={size} height={(size * LETTERS.h) / LETTERS.w} viewBox={`0 0 ${LETTERS.w} ${LETTERS.h}`}>
      <Envelope x={36} y={25} w={56} h={42} turn={-2} paper={look.plate} line={line} />
      <Circle cx={63.4} cy={46.4} r={6.6} fill={look.wax} />
      <Path d="M63.4 50 C61 48 59.9 46.9 59.9 45.5 A1.9 1.9 0 0 1 63.4 44.7 A1.9 1.9 0 0 1 66.9 45.5 C66.9 46.9 65.8 48 63.4 50 Z" fill={look.plate} opacity={0.85} />
    </Svg>
  );
});

/** The front of the box, which the letters stand behind. */
export const LettersFront = React.memo(function LettersFront({ look, size }: Art) {
  const [front, lit] = [mixColors(look.woodTop, BRASS[1], 0.34), mixColors(look.woodEdge, BRASS[0], 0.34)];
  return (
    <Svg width={size} height={(size * LETTERS.h) / LETTERS.w} viewBox={`0 0 ${LETTERS.w} ${LETTERS.h}`}>
      <Defs>
        <LinearGradient id="boxFront" x1="0" y1="0" x2="1" y2="0.25">
          <Stop offset="0" stopColor={mixColors(front, look.woodDeep, 0.34)} />
          <Stop offset="0.75" stopColor={front} />
          <Stop offset="1" stopColor={lit} />
        </LinearGradient>
      </Defs>
      <Path d="M12 52 L112 52 L107 84 Q107 86 105 86 L19 86 Q17 86 17 84 Z" fill="url(#boxFront)" />
      <Path d="M12 52 L112 52 L111.5 55.4 L12.5 55.4 Z" fill={lit} />
      <Path d="M14.6 68.6 H109.4" stroke={look.woodDeep} strokeWidth={1.1} opacity={0.5} />
      <Path d="M14.8 69.9 H109.2" stroke={lit} strokeWidth={0.8} opacity={0.5} />
      {/* a heart cut out of the wood, to lift it by */}
      <Path d="M62 76.5 C56.6 72 54.4 69.8 54.4 66.8 A4 4 0 0 1 62 65.2 A4 4 0 0 1 69.6 66.8 C69.6 69.8 67.4 72 62 76.5 Z" fill={look.woodDeep} />
      <Path d="M54.5 67.6 C55 70 57 72.3 62 76.5 C67 72.3 69 70 69.5 67.6" stroke={lit} strokeWidth={0.9} fill="none" opacity={0.55} />
    </Svg>
  );
});

/* ------------------------------ the two candles ------------------------------ */

export const CANDLES = { w: 124, h: 104 };
/** Where the two wicks end, on the drawing. */
export const WICKS = [{ x: 47, y: 35 }, { x: 77, y: 49 }] as const;

function Wax({ x, top, foot, w, lit, side, body, shadeTo }: { x: number; top: number; foot: number; w: number; lit: boolean; side: string; body: string; shadeTo: string }) {
  const r = w / 2;
  const id = `wax${side}`;
  return (
    <G>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={mixColors(body, shadeTo, 0.34)} />
          <Stop offset="0.32" stopColor={body} />
          <Stop offset="1" stopColor={mixColors(body, shadeTo, 0.24)} />
        </LinearGradient>
        <LinearGradient id={`${id}Glow`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={FIRE} stopOpacity={lit ? 0.62 : 0.1} />
          <Stop offset="0.6" stopColor={FIRE} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={`M${x - r} ${top} V${foot} A${r} 3.4 0 0 0 ${x + r} ${foot} V${top} Z`} fill={`url(#${id})`} />
      <Path d={`M${x - r} ${top} V${foot} A${r} 3.4 0 0 0 ${x + r} ${foot} V${top} Z`} fill={`url(#${id}Glow)`} />
      <Ellipse cx={x} cy={top} rx={r} ry={3.4} fill={lit ? mixColors(body, HEART, 0.7) : mixColors(body, shadeTo, 0.1)} />
      <Ellipse cx={x} cy={top + 0.4} rx={r * 0.62} ry={1.9} fill={lit ? '#FFF6DA' : mixColors(body, shadeTo, 0.2)} />
      {lit ? <Path d={`M${x + r - 3.6} ${top + 1} q1.9 1 1.9 4 v9 a1.7 1.7 0 0 1 -3.4 0 v-7 Z`} fill={mixColors(body, HEART, 0.45)} /> : null}
    </G>
  );
}

/** One of them burns. The other is for whoever you are paired with, and waits. */
export const Candles = React.memo(function Candles({ look, size }: Art) {
  const body = mixColors(look.plate, '#FFF1D2', 0.5);
  return (
    <Svg width={size} height={(size * CANDLES.h) / CANDLES.w} viewBox={`0 0 ${CANDLES.w} ${CANDLES.h}`}>
      <Defs>
        <LinearGradient id="dish" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={BRASS[2]} />
          <Stop offset="0.42" stopColor={BRASS[0]} />
          <Stop offset="1" stopColor={BRASS[2]} />
        </LinearGradient>
      </Defs>
      <Path d="M17 90 Q62 109 107 90 L104 94 Q62 110 20 94 Z" fill={BRASS[2]} />
      <Ellipse cx={62} cy={90} rx={45} ry={8.6} fill="url(#dish)" />
      <Ellipse cx={62} cy={89.4} rx={39} ry={6.4} fill={mixColors(BRASS[1], BRASS[2], 0.4)} />
      <Ellipse cx={50} cy={89.4} rx={22} ry={3.6} fill={HEART} opacity={0.3} />
      <Wax side="R" x={77} top={57} foot={89} w={22} lit={false} body={body} shadeTo={look.plateShade} />
      <Wax side="L" x={47} top={43} foot={89} w={22} lit body={body} shadeTo={look.plateShade} />
      <Path d="M47 43 Q46.4 39 47 35.4 M77 57 Q77.8 53 77 49.6" stroke="#3A2A1C" strokeWidth={1.7} strokeLinecap="round" fill="none" />
    </Svg>
  );
});

export const FLAME = { w: 22, h: 34 };
/** A flame, which stands on its foot: it grows out of the middle of its lower edge. */
export const Flame = React.memo(function Flame({ k }: { k: number }) {
  return (
    <Svg width={FLAME.w * k} height={FLAME.h * k} viewBox={`0 0 ${FLAME.w} ${FLAME.h}`}>
      <Path d="M11 1.5 C15.4 9.6 19 14.6 19 21.6 C19 28.4 15.6 32.4 11 32.4 C6.4 32.4 3 28.4 3 21.6 C3 14.6 8 9.8 11 1.5 Z" fill={FIRE} />
      <Path d="M11 9 C13.6 14.6 16 18.2 16 23 C16 28 13.8 31 11 31 C8.2 31 6 28 6 23 C6 18.2 9 14.8 11 9 Z" fill="#FFCB62" />
      <Path d="M11 17 C12.6 20.2 13.8 22.2 13.8 25 C13.8 28.4 12.6 30.2 11 30.2 C9.4 30.2 8.2 28.4 8.2 25 C8.2 22.2 9.8 20.4 11 17 Z" fill="#FFF4CF" />
    </Svg>
  );
});

/** The light round a flame. By day it is paler and there is less of it: a yellow one over a blue sky would be a muddy disc. */
export const Glow = React.memo(function Glow({ look, size, strength }: Art & { strength: number }) {
  const color = mixColors('#FFFFFF', '#FFC772', look.glow);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="candleGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={mixColors(color, '#FFFFFF', 0.3)} stopOpacity={strength * look.glow} />
          <Stop offset="0.3" stopColor={color} stopOpacity={strength * look.glow * 0.46} />
          <Stop offset="0.65" stopColor={color} stopOpacity={strength * look.glow * 0.12} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill="url(#candleGlow)" />
    </Svg>
  );
});

/* ------------------------------ the small ones, under the board ------------------------------ */

const SMALL = 40;
const Small = ({ size, children }: { size: number; children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox={`0 0 ${SMALL} ${SMALL}`}>{children}</Svg>
);

const CRUST = '#EBBC6A';
const ROW = [[10.5, 24.5], [17.6, 26.4], [25, 24.7], [30.6, 27.4], [13.4, 29.6], [22.4, 30.4]] as const;
const HEAP = [[12, 28.6], [19.4, 29.4], [27, 28.6], [15.6, 23.4], [23, 23.2], [19.4, 18.4]] as const;

/** Today's Manna: six crumbs in a bowl, one for each try. What is used is golden, and when it is over they lie in a heap. */
export const Bowl = React.memo(function Bowl({ look, size, crumbs }: Art & { crumbs: number | 'heap' }) {
  const heap = crumbs === 'heap';
  const clay = mixColors(look.woodEdge, BRASS[1], 0.35);
  return (
    <Small size={size}>
      <Ellipse cx={20} cy={37} rx={13} ry={2} fill="#000" opacity={0.35} />
      <Ellipse cx={20} cy={27} rx={17} ry={6.4} fill={mixColors(clay, look.woodDeep, 0.55)} />
      {(heap ? HEAP : ROW).map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx={4} ry={3.3} transform={`rotate(${(i * 47) % 60 - 30} ${x} ${y})`}
          fill={heap || i < crumbs ? CRUST : mixColors(CRUST, look.woodDeep, 0.72)} stroke={CRUST} strokeWidth={1.1} />
      ))}
      <Path d="M3 27 C4 34 10 38 20 38 C30 38 36 34 37 27 C35 31 28 33.4 20 33.4 C12 33.4 5 31 3 27 Z" fill={clay} />
      <Path d="M3 27 C5 31 12 33.4 20 33.4 C28 33.4 35 31 37 27" stroke={mixColors(clay, '#FFFFFF', 0.3)} strokeWidth={1} fill="none" />
    </Small>
  );
});

/** The day's four quests, as four little lights on a stand: as many burn as are done. */
export const Lights = React.memo(function Lights({ look, size, lit }: Art & { lit: number }) {
  return (
    <Small size={size}>
      <Defs>
        <RadialGradient id="smallGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={LIGHT} stopOpacity={0.6} />
          <Stop offset="1" stopColor={LIGHT} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={20} cy={37} rx={17} ry={1.8} fill="#000" opacity={0.35} />
      {[0, 1, 2, 3].map(i => {
        const x = 7.4 + i * 8.4;
        const on = i < lit;
        const wax = mixColors(look.plate, '#FFF1D2', 0.5);
        return (
          <G key={i}>
            {/* (no wider than the distance to the edge of the picture, or it would be cut off there) */}
            {on ? <Circle cx={x} cy={14} r={7.4} fill="url(#smallGlow)" /> : null}
            <Rect x={x - 2.9} y={20} width={5.8} height={14} rx={1.1} fill={on ? mixColors(wax, HEART, 0.5) : mixColors(wax, look.wood, 0.08)} />
            <Rect x={x - 2.9} y={20} width={1.8} height={14} rx={0.9} fill={look.woodDeep} opacity={0.16} />
            <Path d={`M${x} 20 V17`} stroke={on ? '#3A2A1C' : mixColors(wax, look.wood, 0.45)} strokeWidth={1.2} strokeLinecap="round" />
            {on ? <Path d={`M${x} 7 C${x + 2.4} 11.4 ${x + 3.3} 13 ${x + 3.3} 15 A3.3 3.5 0 0 1 ${x - 3.3} 15 C${x - 3.3} 13 ${x - 1.4} 11 ${x} 7 Z`} fill="#FFCB62" /> : null}
          </G>
        );
      })}
      <Rect x={1.4} y={33.4} width={37.2} height={3.6} rx={1.4} fill={BRASS[1]} />
      <Rect x={1.4} y={33.4} width={37.2} height={1.2} rx={0.6} fill={BRASS[0]} />
    </Small>
  );
});

export const Scripture = React.memo(function Scripture({ look, size }: Art) {
  const cover = mixColors(look.wax, look.woodDeep, 0.22);
  return (
    <Small size={size}>
      <Ellipse cx={21} cy={37} rx={14} ry={1.8} fill="#000" opacity={0.35} />
      <Path d="M31 7.6 L35 9.4 V36.4 L31 37 Z" fill={mixColors(look.plate, look.wood, 0.25)} />
      <Path d="M32.3 8.4 V36.6 M33.7 9 V36.4" stroke={look.plateShade} strokeWidth={0.6} />
      <Rect x={8} y={5} width={23.4} height={32} rx={2} fill={cover} />
      <Rect x={8} y={5} width={4} height={32} rx={1.6} fill={mixColors(cover, '#000000', 0.28)} />
      <Path d="M21.8 12.6 V26 M17.4 17 H26.2" stroke={BRASS[0]} strokeWidth={2} strokeLinecap="round" />
    </Small>
  );
});

export const Notebook = React.memo(function Notebook({ look, size }: Art) {
  const cover = mixColors(look.woodEdge, BRASS[0], 0.3);
  return (
    <Small size={size}>
      <Ellipse cx={19} cy={37} rx={15} ry={1.8} fill="#000" opacity={0.35} />
      <G transform="translate(-1.5 0) rotate(-5 18 37)">
        <Rect x={6} y={9} width={24} height={28} rx={2.4} fill={mixColors(look.plate, look.wood, 0.28)} />
        <Rect x={4.6} y={8} width={23.6} height={28.6} rx={2.4} fill={cover} />
        <Path d="M9.4 15.4 H23 M9.4 19.6 H19" stroke={look.woodDeep} strokeWidth={1.5} strokeLinecap="round" opacity={0.65} />
        <Path d="M25 8 V36.6" stroke={look.woodDeep} strokeWidth={1.5} opacity={0.5} />
      </G>
      {/* the pencil leaning on it */}
      <G transform="translate(-1.6 0) rotate(13 32 37)">
        <Rect x={29.6} y={12} width={4.4} height={20} fill={BRASS[0]} />
        <Rect x={29.6} y={12} width={1.6} height={20} fill={BRASS[1]} />
        <Path d="M29.6 32 L31.8 37.4 L34 32 Z" fill={look.plate} />
        <Rect x={29.6} y={9} width={4.4} height={3.4} rx={1} fill={look.wax} />
      </G>
    </Small>
  );
});
