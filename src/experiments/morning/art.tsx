// Morning offering (flag morningOffering): the bedroom, its window and what is outside it.
// Flat fills, no outlines, in the manner of the night hill scenes. The view outside changes with the time of day.

import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { Moon, NOOK, Stars } from '@/experiments/art';

import type { DayPart } from './offering';

export const ROOM = {
  wall: '#2B2A50',
  wallLow: '#262548',
  rail: '#1F1E42',
  floor: '#4A3340',
  board: '#3E2A36',
  cushion: '#7A3B33',
  cushionTop: '#96493E',
  shutter: '#4F7A6A',
  shutterLight: '#63907E',
  shutterDark: '#3D6154',
  light: '#FFD27A',
  moonlight: '#C9D6F2',
};

/** Sky colours from the top of the window down to the horizon. */
export const SKY: Record<DayPart, string[]> = {
  dawn: ['#4B4A8F', '#8C6BA8', '#E48C9A', '#F6B47B', '#FBD591'],
  day: ['#6FAEDD', '#8CC3E8', '#AED7F0', '#CDE7F5'],
  dusk: ['#2F2A5C', '#5E3F7A', '#B4557A', '#EE8F5F', '#F7BE73'],
  night: [NOOK.skyTop, NOOK.skyMid, NOOK.skyLow],
};
/** Far hill, near hill, and the trees on it. */
export const LAND: Record<DayPart, [string, string, string]> = {
  dawn: ['#6B5E9C', '#3F4A78', '#2F3960'],
  day: ['#6FA884', '#4C8A68', '#3A7054'],
  dusk: ['#4A3F78', '#2E2B58', '#232246'],
  night: [NOOK.hillFar, NOOK.hillNear, '#1A1E40'],
};

export const skyTop = (part: DayPart) => SKY[part][0];

/** How thick the window frame is for a pane this wide. */
export const frameT = (w: number) => Math.max(6, Math.round(w * 0.05));

/**
 * The sky through the glass. The sun is a separate piece, so it can rise between the sky and the hills.
 * `from` (a share of the height) keeps the top colour that far down, with the other bands gathered under it: the
 * day home uses it to keep one colour behind its greeting. `bare` leaves out the moon, stars and clouds.
 */
export function WindowSky({ w, h, part, from = 0, bare = false }: { w: number; h: number; part: DayPart; from?: number; bare?: boolean }) {
  const bands = SKY[part];
  const start = Math.max(0, Math.min(0.6, from));
  return (
    <Svg width={w} height={h}>
      <Rect width={w} height={h} fill={bands[0]} />
      {bands.slice(1).map((c, i) => {
        const y = h * start + (h * (0.74 - start) * (i + 1)) / bands.length;
        const dip = (i % 2 ? -1 : 1) * h * 0.03;
        return <Path key={c} d={`M0 ${y} Q${w / 2} ${y + dip} ${w} ${y} V${h} H0 Z`} fill={c} />;
      })}
      {part === 'night' && !bare ? (
        <>
          <Stars w={w} h={h * 0.62} count={16} seed={5} />
          <Moon cx={w * 0.7} cy={h * 0.13} r={w * 0.08} sky={bands[0]} />
        </>
      ) : null}
      {part === 'day' && !bare ? (
        <G fill="#FFFFFF" opacity={0.92}>
          <Ellipse cx={w * 0.26} cy={h * 0.26} rx={w * 0.13} ry={h * 0.035} />
          <Circle cx={w * 0.22} cy={h * 0.24} r={w * 0.055} />
          <Circle cx={w * 0.3} cy={h * 0.225} r={w * 0.07} />
          <Ellipse cx={w * 0.62} cy={h * 0.44} rx={w * 0.1} ry={h * 0.026} />
          <Circle cx={w * 0.6} cy={h * 0.425} r={w * 0.045} />
        </G>
      ) : null}
    </Svg>
  );
}

/** The sun, with two flat rings of light round it. */
export function Sun({ size, part }: { size: number; part: DayPart }) {
  const core = part === 'dusk' ? '#FFB36B' : part === 'day' ? '#FFF3C4' : '#FFE9A8';
  const glow = part === 'dusk' ? '#FF9A5C' : NOOK.glow;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={50} fill={glow} opacity={0.18} />
      <Circle cx={50} cy={50} r={36} fill={glow} opacity={0.3} />
      <Circle cx={50} cy={50} r={23} fill={core} />
    </Svg>
  );
}

/** Where the sun rests in the window (as a share of its width and height), and how big it is (share of the width). */
export function sunSpot(part: DayPart): { x: number; y: number; size: number } | null {
  if (part === 'dawn') return { x: 0.57, y: 0.47, size: 0.56 };
  if (part === 'day') return { x: 0.72, y: 0.2, size: 0.4 };
  if (part === 'dusk') return { x: 0.3, y: 0.5, size: 0.56 };
  return null;
}

const BIRD = 'M0 0 Q3 -3.4 6 0 Q9 -3.4 12 0 Q9 -1.4 6 1.4 Q3 -1.4 0 0 Z';
const CHAPEL_SPOT = { x: 0.2, y: 0.632 };

/**
 * The hills outside, a far chapel, trees, and birds when it is light (unless `birds` is false).
 * `chapel` says where the chapel stands on the far hill, as shares of the width and height.
 */
export function WindowLand({ w, h, part, birds = true, chapel = CHAPEL_SPOT }: { w: number; h: number; part: DayPart; birds?: boolean; chapel?: { x: number; y: number } }) {
  const [far, near, tree] = LAND[part];
  const y = (k: number) => h * k;
  const s = w / 170;
  const chapelLit = part === 'dawn' || part === 'dusk' || part === 'night';
  return (
    <Svg width={w} height={h}>
      <Path
        d={`M0 ${y(0.7)} C${w * 0.2} ${y(0.6)} ${w * 0.42} ${y(0.62)} ${w * 0.62} ${y(0.69)} C${w * 0.78} ${y(0.74)} ${w * 0.9} ${y(0.71)} ${w} ${y(0.66)} V${h} H0 Z`}
        fill={far}
      />
      {/* the chapel from the pilgrim's map, a long way off */}
      <G transform={`translate(${w * chapel.x} ${y(chapel.y)}) scale(${s})`}>
        <Rect x={-6} y={-9} width={12} height={10} fill={near} />
        <Path d="M-8 -9 L0 -16 L8 -9 Z" fill={tree} />
        <Rect x={-1.6} y={-23} width={3.2} height={9} fill={near} />
        <Path d="M-3 -22 L0 -28 L3 -22 Z" fill={tree} />
        {chapelLit ? <Rect x={-1.5} y={-6} width={3} height={5} rx={1.5} fill={NOOK.glow} /> : null}
      </G>
      <Path
        d={`M0 ${y(0.86)} C${w * 0.25} ${y(0.75)} ${w * 0.5} ${y(0.81)} ${w * 0.7} ${y(0.85)} C${w * 0.85} ${y(0.88)} ${w * 0.95} ${y(0.84)} ${w} ${y(0.81)} V${h} H0 Z`}
        fill={near}
      />
      <G fill={tree}>
        <Rect x={w * 0.8 - 1.2 * s} y={y(0.8)} width={2.4 * s} height={9 * s} />
        <Circle cx={w * 0.8} cy={y(0.78)} r={8 * s} />
        <Rect x={w * 0.9 - 1 * s} y={y(0.8)} width={2 * s} height={7 * s} />
        <Circle cx={w * 0.9} cy={y(0.785)} r={5.6 * s} />
        <Path d={`M${w * 0.1} ${y(0.86)} l${7 * s} ${-20 * s} l${7 * s} ${20 * s} Z`} />
      </G>
      {birds && (part === 'dawn' || part === 'day') ? (
        <G fill={part === 'day' ? '#3F5F86' : '#3A3560'}>
          <Path d={BIRD} transform={`translate(${w * 0.2} ${y(0.3)}) scale(${s})`} />
          <Path d={BIRD} transform={`translate(${w * 0.32} ${y(0.22)}) scale(${s * 0.75})`} />
        </G>
      ) : null}
    </Svg>
  );
}

/**
 * The wooden frame round a pane of w by h, with its glazing bars and the sill.
 * It is drawn in a box 2t wider on each side and t taller at the top (t = frameT(w)), so place it at
 * (paneLeft - 2t, paneTop - t).
 */
export function WindowFrame({ w, h }: { w: number; h: number }) {
  const t = frameT(w);
  const fw = w + 2 * t;
  const fh = h + 2 * t;
  const sill = Math.round(t * 1.6);
  return (
    <Svg width={fw + 2 * t} height={fh + sill + 2}>
      <G transform={`translate(${t} 0)`}>
        <Rect x={0} y={0} width={fw} height={t} fill={NOOK.woodLight} />
        <Rect x={0} y={0} width={t} height={fh} fill={NOOK.woodLight} />
        <Rect x={fw - t} y={0} width={t} height={fh} fill={NOOK.wood} />
        <Rect x={0} y={fh - t} width={fw} height={t} fill={NOOK.wood} />
        <Rect x={fw / 2 - t * 0.3} y={t} width={t * 0.6} height={h} fill={NOOK.woodLight} />
        <Rect x={t} y={t + h * 0.46 - t * 0.3} width={w} height={t * 0.6} fill={NOOK.woodLight} />
      </G>
      <Rect x={0} y={fh} width={fw + 2 * t} height={sill * 0.55} rx={2} fill={NOOK.woodLight} />
      <Rect x={t * 0.6} y={fh + sill * 0.55} width={fw + 2 * t - t * 1.2} height={sill * 0.45} fill={NOOK.woodDark} />
    </Svg>
  );
}

/** One louvred shutter. */
export function Shutter({ w, h }: { w: number; h: number }) {
  const pad = Math.max(4, w * 0.1);
  const slat = 6;
  const gap = 4;
  const n = Math.max(3, Math.floor((h - pad * 2 + gap) / (slat + gap)));
  const top = (h - (n * (slat + gap) - gap)) / 2;
  const rail = Math.floor(n / 2);
  return (
    <Svg width={w} height={h}>
      <Rect width={w} height={h} rx={3} fill={ROOM.shutter} />
      {Array.from({ length: n }, (_, i) =>
        i === rail ? null : (
          <G key={i}>
            <Rect x={pad} y={top + i * (slat + gap)} width={w - pad * 2} height={slat} rx={1.5} fill={ROOM.shutterLight} />
            <Rect x={pad} y={top + i * (slat + gap) + slat - 1.6} width={w - pad * 2} height={1.6} fill={ROOM.shutterDark} />
          </G>
        ),
      )}
    </Svg>
  );
}

/** The wall, the floor and the cushion your companion sleeps on. */
export function RoomBack({ w, h, floorY, bedX, bedY, bedR }: { w: number; h: number; floorY: number; bedX: number; bedY: number; bedR: number }) {
  const boards: number[] = [];
  for (let y = floorY + 18, step = 22; y < h; y += step, step *= 1.35) boards.push(y);
  return (
    <Svg width={w} height={h}>
      <Rect width={w} height={floorY} fill={ROOM.wall} />
      <Rect y={floorY - 54} width={w} height={54} fill={ROOM.wallLow} />
      <Rect y={floorY - 58} width={w} height={4} fill={ROOM.rail} />
      <Rect y={floorY - 9} width={w} height={9} fill={ROOM.rail} />
      <Rect y={floorY} width={w} height={h - floorY} fill={ROOM.floor} />
      {boards.map(y => (
        <Rect key={y} y={y} width={w} height={1.5} fill={ROOM.board} />
      ))}
      <Ellipse cx={bedX} cy={bedY + bedR * 0.07} rx={bedR * 1.05} ry={bedR * 0.25} fill="#000000" opacity={0.22} />
      <Ellipse cx={bedX} cy={bedY} rx={bedR} ry={bedR * 0.25} fill={ROOM.cushion} />
      <Ellipse cx={bedX} cy={bedY - bedR * 0.035} rx={bedR * 0.86} ry={bedR * 0.18} fill={ROOM.cushionTop} />
    </Svg>
  );
}

/** Light from the window lying on the floor: four panes, wider towards you. */
export function LightPatch({ w, h, cool }: { w: number; h: number; cool?: boolean }) {
  const x = (u: number, v: number) => w * (0.2 * (1 - v) + u * (1 - 0.4 * (1 - v)));
  const pane = (u0: number, u1: number, v0: number, v1: number) =>
    `M${x(u0, v0)} ${h * v0} L${x(u1, v0)} ${h * v0} L${x(u1, v1)} ${h * v1} L${x(u0, v1)} ${h * v1} Z`;
  const panes: [number, number, number, number][] = [
    [0, 0.48, 0, 0.42],
    [0.52, 1, 0, 0.42],
    [0, 0.48, 0.5, 1],
    [0.52, 1, 0.5, 1],
  ];
  return (
    <Svg width={w} height={h}>
      {panes.map((p, i) => (
        <Path key={i} d={pane(...p)} fill={cool ? ROOM.moonlight : ROOM.light} opacity={cool ? 0.1 : 0.2} />
      ))}
    </Svg>
  );
}
