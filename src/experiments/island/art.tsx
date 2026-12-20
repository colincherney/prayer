// Prayer island: everything that is drawn. The shapes and colors are the "Prayer Island v2" design's, moved over to
// react-native-svg: a checkered island floating on a dark sea, pieces built from a few flat shapes with a lighter left
// face and a darker right one, a soft shadow under each, and a warm glow round every flame.
// Pieces are drawn around (0, 0), the middle of the tile they stand on.

import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';

import { TRINKET_ART, type TrinketId } from '@/components/pets/trinketArt';

import { DEPTH, type Ground, pos, type Sky, type Standing, TILE_H, TILE_W, VIEW_H, VIEW_W } from './model';

const W = TILE_W;
const H = TILE_H;
const D = DEPTH;
const GLOW = '#ffcf6e';
const CREAM = '#efe6d2';
const STONE = '#e4dccb';
const TRUNK = '#6b4a34';
const DARK = '#3b2f2a';

/** The same scatter the design uses, so the sky looks the same every time. */
export const rand = (i: number) => (((Math.sin(i * 12.9898) * 43758.5453) % 1) + 1) % 1;

const Sh = ({ x = 0, y = 0, rx = 10 }: { x?: number; y?: number; rx?: number }) => <Ellipse cx={x} cy={y} rx={rx} ry={rx / 2.2} fill="#000000" opacity={0.28} />;

/** A warm glow: three flat discs, brightest in the middle. */
const Halo = ({ x = 0, y, r }: { x?: number; y: number; r: number }) => (
  <>
    <Circle cx={x} cy={y} r={r} fill={GLOW} opacity={0.09} />
    <Circle cx={x} cy={y} r={r * 0.64} fill={GLOW} opacity={0.13} />
    <Circle cx={x} cy={y} r={r * 0.34} fill={GLOW} opacity={0.2} />
  </>
);

/** A box seen from the corner: a wide by b deep by h tall, lighter on the left. */
const Box = ({ x = 0, y = 0, a, b, h, l, r }: { x?: number; y?: number; a: number; b: number; h: number; l: string; r: string }) => (
  <>
    <Polygon points={`${x - a},${y} ${x},${y + b} ${x},${y + b - h} ${x - a},${y - h}`} fill={l} />
    <Polygon points={`${x},${y + b} ${x + a},${y} ${x + a},${y - h} ${x},${y + b - h}`} fill={r} />
  </>
);

const Candle = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <>
    <Rect x={x - 2.5} y={y - h} width={5} height={h} rx={1} fill={CREAM} />
    <Ellipse cx={x} cy={y - h - 4} rx={2} ry={3.6} fill="#ffb547" />
  </>
);

const Flowers = ({ cols }: { cols: string[] }) => (
  <>
    <Ellipse cx={0} cy={0} rx={15} ry={6.5} fill="#3e6638" />
    {[
      [-8, -1],
      [-2, -4],
      [5, -2],
      [9, 1],
      [0, 2],
      [-6, 3],
    ].map(([a, b], i) => (
      <Circle key={i} cx={a} cy={b - 2} r={2.4} fill={cols[i % cols.length]} />
    ))}
  </>
);

const Rug = ({ fill, edge, star }: { fill: string; edge: string; star?: boolean }) => (
  <>
    <Polygon points={`0,${-H * 0.38} ${W * 0.38},0 0,${H * 0.38} ${-W * 0.38},0`} fill={fill} stroke={edge} strokeWidth={1.2} />
    {star ? <Path d="M0 -4.4 L1.6 -0.8 L8 0 L1.6 0.8 L0 4.4 L-1.6 0.8 L-8 0 L-1.6 -0.8 Z" fill={edge} /> : null}
  </>
);

const PIECES: Record<string, () => React.ReactNode> = {
  candles: () => (
    <>
      <Halo y={-14} r={16} />
      <Sh rx={11} />
      <Candle x={-5} y={-1} h={11} />
      <Candle x={4} y={1} h={15} />
      <Candle x={1} y={4} h={8} />
    </>
  ),
  lantern: () => (
    <>
      <Halo y={-33} r={17} />
      <Sh rx={6} />
      <Rect x={-1.5} y={-28} width={3} height={28} fill={DARK} />
      <Rect x={-5.5} y={-40} width={11} height={12} rx={2} fill="#ffd27a" stroke={DARK} strokeWidth={1.5} />
      <Polygon points="-7,-40 7,-40 0,-46" fill={DARK} />
    </>
  ),
  cross: () => (
    <>
      <Halo y={-22} r={15} />
      <Sh rx={12} />
      <Box a={11} b={5.5} h={7} l="#9a948a" r="#7f7a72" />
      <Rect x={-1.6} y={-30} width={3.2} height={24} fill={STONE} />
      <Rect x={-7} y={-24} width={14} height={3.2} fill={STONE} />
    </>
  ),
  treeR: () => (
    <>
      <Sh rx={11} />
      <Rect x={-2} y={-8} width={4} height={8} fill={TRUNK} />
      <Polygon points="-12,-8 12,-8 0,-26" fill="#3f6a48" />
      <Polygon points="-9,-20 9,-20 0,-38" fill="#4a7a52" />
      <Polygon points="-6,-31 6,-31 0,-46" fill="#568a5c" />
    </>
  ),
  tallolive: () => (
    <>
      <Sh rx={13} />
      <Rect x={-2.5} y={-16} width={5} height={16} fill={TRUNK} />
      <Circle cx={-7} cy={-23} r={9} fill="#5f8152" />
      <Circle cx={7} cy={-25} r={9} fill="#6f9160" />
      <Circle cx={0} cy={-33} r={10} fill="#7a9c69" />
      <Circle cx={-3} cy={-36} r={3} fill="#93b37f" />
    </>
  ),
  cypress: () => (
    <>
      <Sh rx={8} />
      <Ellipse cx={0} cy={-24} rx={7} ry={22} fill="#3d5f3f" />
      <Ellipse cx={-2} cy={-28} rx={3} ry={14} fill="#4d7350" />
    </>
  ),
  palm: () => (
    <>
      <Sh rx={10} />
      <Path d="M0 0 Q4 -18 1 -34" stroke={TRUNK} strokeWidth={3.5} fill="none" />
      {[
        [-14, -2],
        [14, -4],
        [-9, 6],
        [10, 7],
        [0, -10],
      ].map(([dx, dy], i) => {
        const cx = 1 + dx / 1.6;
        const cy = -34 + dy / 2.4;
        return <Ellipse key={i} cx={cx} cy={cy} rx={10} ry={3.2} fill="#5d8a4e" transform={`rotate(${dx * 2} ${cx} ${cy})`} />;
      })}
    </>
  ),
  plant: () => (
    <>
      <Sh rx={8} />
      <Polygon points="-6,-10 6,-10 4,0 -4,0" fill="#a0634a" />
      <Circle cx={-4} cy={-15} r={5} fill="#5f8152" />
      <Circle cx={4} cy={-16} r={5} fill="#6f9160" />
      <Circle cx={0} cy={-21} r={5} fill="#7a9c69" />
    </>
  ),
  lily: () => <Flowers cols={['#ffffff', '#f6efe0', '#f3d36b']} />,
  rose: () => <Flowers cols={['#d9485f', '#e88aa0', '#ffffff']} />,
  sunflowers: () => <Flowers cols={['#f3c13a', '#e8a92a', '#5a3d22']} />,
  bench: () => (
    <>
      <Sh rx={12} />
      <Rect x={-10} y={-8} width={2} height={8} fill="#5a3a26" />
      <Rect x={8} y={-8} width={2} height={8} fill="#5a3a26" />
      <Rect x={-12} y={-10} width={24} height={4} rx={1} fill="#9a6844" />
      <Rect x={-12} y={-19} width={24} height={3} rx={1} fill="#8a5a3a" />
      <Rect x={-12} y={-16} width={24} height={2} fill="#8a5a3a" />
    </>
  ),
  kneeler: () => (
    <>
      <Sh rx={10} />
      <Box a={10} b={5} h={5} l="#7a3b33" r="#632e28" />
    </>
  ),
  pillar: () => (
    <>
      <Sh rx={9} />
      <Rect x={-5} y={-30} width={10} height={30} fill="#c9c1b2" />
      <Rect x={-7} y={-33} width={14} height={4} fill={STONE} />
      <Rect x={-7} y={-3} width={14} height={3} fill={STONE} />
    </>
  ),
  hay: () => (
    <>
      <Sh rx={13} />
      <Box a={12} b={6} h={8} l="#8a5a3a" r="#6e4630" />
      <Ellipse cx={0} cy={-8} rx={11} ry={4.5} fill="#e3c26a" />
      <Ellipse cx={-3} cy={-10} rx={5} ry={2} fill="#f0d688" />
    </>
  ),
  firepit: () => (
    <>
      <Halo y={-8} r={20} />
      <Ellipse cx={0} cy={0} rx={12} ry={6} fill="#6f6a62" />
      <Ellipse cx={0} cy={-1} rx={8} ry={4} fill="#2b2420" />
      <Ellipse cx={0} cy={-6} rx={4} ry={7} fill="#ffb547" />
      <Ellipse cx={0} cy={-5} rx={2} ry={4} fill="#ffe2a0" />
    </>
  ),
  dove: () => (
    <>
      <Sh rx={6} />
      <Rect x={-1} y={-14} width={2} height={14} fill="#5a3a26" />
      <Ellipse cx={0} cy={-17} rx={6} ry={3.5} fill="#f4f1ea" />
      <Ellipse cx={-3} cy={-20} rx={4} ry={2} fill="#e6e1d6" />
      <Circle cx={5} cy={-18} r={2.2} fill="#f4f1ea" />
    </>
  ),
  fountain: () => (
    <>
      <Ellipse cx={0} cy={0} rx={17} ry={8.5} fill="#8f8a82" />
      <Ellipse cx={0} cy={-2} rx={14} ry={6.5} fill="#4b7fa8" />
      <Ellipse cx={0} cy={-2} rx={9} ry={4} fill="#a9d3f0" opacity={0.7} />
      <Rect x={-2} y={-16} width={4} height={14} fill="#a39d94" />
      <Ellipse cx={0} cy={-16} rx={6} ry={2.5} fill="#a39d94" />
    </>
  ),
  chapel: () => {
    const a = 16;
    const b = 8;
    const t = -20;
    return (
      <>
        <Sh y={2} rx={18} />
        <Box a={a} b={b} h={20} l="#d6cab3" r="#b3a690" />
        <Polygon points={`${-a - 2},${t} 0,${t + b + 1} 0,${t - 15}`} fill="#7a3b33" />
        <Polygon points={`0,${t + b + 1} ${a + 2},${t} 0,${t - 15}`} fill="#632e28" />
        <Polygon points="-10,3 -5,5.5 -5,-5.5 -10,-8" fill="#4a2f22" />
        <Polygon points="5,-4 10,-6.5 10,-13 5,-10.5" fill={GLOW} />
        <Rect x={-1} y={t - 24} width={2} height={10} fill={STONE} />
        <Rect x={-3.5} y={t - 21} width={7} height={2} fill={STONE} />
      </>
    );
  },
  bluerug: () => <Rug fill="#3f5f8f" edge="#2c4670" />,
  starrug: () => <Rug fill="#2f3d6b" edge="#e3c26a" star />,
  reedmat: () => <Rug fill="#b39a6a" edge="#8a744c" />,
  mossbed: () => <Rug fill="#5d7d46" edge="#46633a" />,
  flagstones: () => (
    <>
      {[
        [-7, -2],
        [5, -3],
        [-1, 4],
        [8, 3],
      ].map(([a, b], i) => (
        <Ellipse key={i} cx={a} cy={b} rx={5} ry={2.6} fill="#a59c88" />
      ))}
    </>
  ),
};

/** A piece, drawn around the middle of its tile. */
export function PieceArt({ id }: { id: string }) {
  return <>{PIECES[id]?.()}</>;
}

/** A keepsake on its stone pedestal, drawn around the middle of its tile. The keepsake is the app's own art, small. */
export function PedestalArt({ trinket }: { trinket: string }) {
  const Art = (TRINKET_ART as Record<string, React.ComponentType | undefined>)[trinket as TrinketId];
  return (
    <>
      <Halo y={-18} r={15} />
      <Sh rx={9} />
      <Box a={8} b={4} h={12} l="#9a948a" r="#7f7a72" />
      <Polygon points="-8,-12 0,-8 8,-12 0,-16" fill="#b4aea4" />
      {/* keepsake art is drawn in a 120 x 120 box, standing at about y = 112 */}
      <G transform="translate(-10.2 -31) scale(0.17)">{Art ? <Art /> : null}</G>
    </>
  );
}

/** Each standing thing is its own small picture, so the companion can walk in front of it and behind it. */
export const SPRITE = { left: 30, top: 54, w: 60, h: 68 };

export function PieceSprite({ id, trinket, k }: { id?: string; trinket?: string; k: number }) {
  return (
    <Svg width={SPRITE.w * k} height={SPRITE.h * k} viewBox={`${-SPRITE.left} ${-SPRITE.top} ${SPRITE.w} ${SPRITE.h}`}>
      {trinket ? <PedestalArt trinket={trinket} /> : id ? <PieceArt id={id} /> : null}
    </Svg>
  );
}

/** The small picture of a piece in the trays. */
export function PieceIcon({ id, trinket, size = 48 }: { id?: string; trinket?: string; size?: number }) {
  return (
    <Svg width={size} height={(size * 62) / 60} viewBox="-30 -50 60 62">
      {trinket ? <PedestalArt trinket={trinket} /> : id ? <PieceArt id={id} /> : null}
    </Svg>
  );
}

const SKY_COLOR: Record<string, string> = {
  lights: '#ffd27a',
  prayerweb: '#f4e9c8',
  fireflies: '#e9f59a',
  snowfall: '#ffffff',
  mist: '#c9d3e0',
  petals: '#f2b8c6',
  driedgarland: '#6b7a3e',
  flagbunting: '#d9485f',
  shooting: '#ffffff',
};

/** The tray picture of a sky piece: five dots on a hanging line, in its color. */
export function SkyIcon({ id, size = 48 }: { id: string; size?: number }) {
  return (
    <Svg width={size} height={(size * 62) / 60} viewBox="0 0 60 62">
      <Path d="M6 22 Q30 48 54 22" stroke={SKY_COLOR[id] ?? '#ffffff'} strokeOpacity={0.35} strokeWidth={1} fill="none" />
      {[0, 1, 2, 3, 4].map(i => (
        <Circle key={i} cx={10 + i * 10} cy={24 + Math.sin((i / 4) * Math.PI) * 11} r={3.2} fill={SKY_COLOR[id] ?? '#ffffff'} />
      ))}
    </Svg>
  );
}

const seaAt = (n: number) => ({ cx: VIEW_W / 2, cy: VIEW_H / 2 + n * 1.5 + 18, rx: (n * W) / 2 + 34, ry: (n * H) / 2 + 22 });

/** The sky and the sea: everything behind the island. */
export function Backdrop({ n, sky, k }: { n: number; sky: Sky; k: number }) {
  const sea = seaAt(n);
  return (
    <Svg width={VIEW_W * k} height={VIEW_H * k} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      <Rect x={0} y={0} width={VIEW_W} height={VIEW_H} fill={sky.sky} />
      {sky.stars
        ? Array.from({ length: 34 }, (_, i) => <Circle key={i} cx={(i * 97) % 360} cy={(i * 53) % 110} r={i % 5 ? 0.8 : 1.4} fill="#e8e2cf" opacity={0.55 + rand(i) * 0.45} />)
        : null}
      {sky.aurora
        ? [0, 1, 2].map(i => (
            <Path
              key={i}
              d={`M-20 ${50 + i * 14} Q90 ${10 + i * 12} 180 ${45 + i * 10} T380 ${30 + i * 14}`}
              stroke={sky.aurora}
              strokeWidth={10 - i * 3}
              opacity={0.2 + i * 0.07}
              fill="none"
            />
          ))
        : null}
      {sky.moon ? (
        <>
          <Circle cx={310} cy={42} r={14} fill="#efe6cf" />
          <Circle cx={316} cy={38} r={13} fill={sky.sky} />
        </>
      ) : null}
      <Ellipse cx={sea.cx} cy={sea.cy} rx={sea.rx} ry={sea.ry} fill={sky.sea} />
    </Svg>
  );
}

/** Rings on the water round the island. */
export function Ripples({ n, k }: { n: number; k: number }) {
  const sea = seaAt(n);
  return (
    <Svg width={VIEW_W * k} height={VIEW_H * k} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      {[0, 1, 2].map(i => (
        <Ellipse key={i} cx={sea.cx} cy={sea.cy} rx={(n * W) / 2 + 14 + i * 12} ry={(n * H) / 2 + 10 + i * 6} fill="none" stroke="#5b7ea6" strokeWidth={0.8} opacity={0.75 - i * 0.2} />
      ))}
    </Svg>
  );
}

const GROUNDS: Record<Ground, { a: string; b: string; line: string }> = {
  grass: { a: '#56824f', b: '#4f7a4a', line: '#466d41' },
  // A little bluer than the design's snow: it is night, and cream candles and stone need to show against it.
  snow: { a: '#d5dfea', b: '#cad6e3', line: '#b6c4d3' },
  sand: { a: '#d3b47c', b: '#caa970', line: '#b99a63' },
};

/** The island itself: its checkered top, its earth and stone sides, and the flat pieces lying on it. */
export function Land({ n, ground, flat, k }: { n: number; ground: Ground; flat: Standing[]; k: number }) {
  const g = GROUNDS[ground];
  const tiles: React.ReactNode[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const { x, y } = pos(n, r, c);
      if (r === n - 1) {
        tiles.push(
          <Polygon key={`l${c}`} points={`${x - W / 2},${y} ${x},${y + H / 2} ${x},${y + H / 2 + D} ${x - W / 2},${y + D}`} fill="#6b4a34" />,
          <Polygon key={`ls${c}`} points={`${x - W / 2},${y + D * 0.55} ${x},${y + H / 2 + D * 0.55} ${x},${y + H / 2 + D} ${x - W / 2},${y + D}`} fill="#57606b" />,
        );
      }
      if (c === n - 1) {
        tiles.push(
          <Polygon key={`r${r}`} points={`${x},${y + H / 2} ${x + W / 2},${y} ${x + W / 2},${y + D} ${x},${y + H / 2 + D}`} fill="#573a28" />,
          <Polygon key={`rs${r}`} points={`${x},${y + H / 2 + D * 0.55} ${x + W / 2},${y + D * 0.55} ${x + W / 2},${y + D} ${x},${y + H / 2 + D}`} fill="#474f59" />,
        );
      }
      tiles.push(
        <Polygon key={`t${r},${c}`} points={`${x},${y - H / 2} ${x + W / 2},${y} ${x},${y + H / 2} ${x - W / 2},${y}`} fill={(r + c) % 2 ? g.b : g.a} stroke={g.line} strokeWidth={0.5} />,
      );
    }
  }
  return (
    <Svg width={VIEW_W * k} height={VIEW_H * k} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      {tiles}
      {flat.map(f => {
        const { x, y } = pos(n, f.r, f.c);
        return (
          <G key={f.key} transform={`translate(${x} ${y})`}>
            <PieceArt id={f.item ?? ''} />
          </G>
        );
      })}
    </Svg>
  );
}

/** Where the string over the island hangs from. A bigger island pushes it up, but never off the top. */
const atmoTop = (n: number) => Math.max(8, VIEW_H / 2 - (n - 1) * H - 20);
const hasAny = (on: string[], ...ids: string[]) => ids.some(id => on.includes(id));

/** The still parts of the sky pieces: the string and its flags, the web's lines, mist, a shooting star. */
export function AtmoStill({ n, on, k }: { n: number; on: string[]; k: number }) {
  const top = atmoTop(n);
  const green = on.includes('driedgarland');
  const bunt = on.includes('flagbunting');
  const lights = on.includes('lights');
  return (
    <Svg width={VIEW_W * k} height={VIEW_H * k} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      {on.includes('mist') ? [0, 1, 2].map(i => <Ellipse key={i} cx={120 + i * 60} cy={195 + i * 8} rx={90} ry={14} fill="#c9d3e0" opacity={0.13} />) : null}
      {green || bunt || lights ? (
        <>
          <Path d={`M70 ${top + 10} Q180 ${top + 62} 290 ${top + 10}`} stroke={green ? '#6b7a3e' : DARK} strokeWidth={green ? 3 : 1} fill="none" />
          {Array.from({ length: 13 }, (_, i) => {
            const u = i / 12;
            const x = 70 + u * 220;
            const y = top + 10 + Math.sin(u * Math.PI) * 26;
            if (bunt) return <Polygon key={i} points={`${x - 4},${y} ${x + 4},${y} ${x},${y + 8}`} fill={['#d9485f', '#e3c26a', '#5b7ea6'][i % 3]} />;
            if (green && !lights) return <Circle key={i} cx={x} cy={y + 2} r={1.6} fill="#c46a4a" />;
            return null;
          })}
        </>
      ) : null}
      {on.includes('prayerweb') ? (
        <Path d={`M110 ${top + 50} L180 ${top + 20} L250 ${top + 50} M180 ${top + 20} L180 ${top + 80}`} stroke="#f4e9c8" strokeWidth={0.6} opacity={0.45} fill="none" />
      ) : null}
      {on.includes('shooting') ? (
        <>
          <Line x1={240} y1={18} x2={292} y2={44} stroke="#ffffff" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
          <Circle cx={292} cy={44} r={1.6} fill="#ffffff" />
        </>
      ) : null}
    </Svg>
  );
}

/** The parts that twinkle: the bulbs on the string and the fireflies. Two halves, so they can glow out of step. */
export function AtmoTwinkle({ n, on, half, k }: { n: number; on: string[]; half: 0 | 1; k: number }) {
  const top = atmoTop(n);
  const bunt = on.includes('flagbunting');
  return (
    <Svg width={VIEW_W * k} height={VIEW_H * k} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      {on.includes('lights')
        ? Array.from({ length: 13 }, (_, i) => {
            if (i % 2 !== half) return null;
            const u = i / 12;
            const x = 70 + u * 220;
            const y = top + 10 + Math.sin(u * Math.PI) * 26 + (bunt ? 10 : 2);
            return (
              <React.Fragment key={i}>
                <Circle cx={x} cy={y} r={5.5} fill={GLOW} opacity={0.16} />
                <Circle cx={x} cy={y} r={2.2} fill="#ffd27a" />
              </React.Fragment>
            );
          })
        : null}
      {hasAny(on, 'fireflies', 'prayerweb')
        ? Array.from({ length: 18 }, (_, i) =>
            i % 2 === half ? (
              <Circle key={i} cx={60 + rand(i) * 240} cy={top + 40 + rand(i + 50) * 150} r={1.5} fill={on.includes('prayerweb') && i % 2 ? '#f4e9c8' : '#e9f59a'} />
            ) : null,
          )
        : null}
    </Svg>
  );
}

export type FallKind = 'snow' | 'petals' | 'rain';
/** One screenful of things that fall. Two of these, one above the other, slide down for ever. */
export function Falling({ kind, k }: { kind: FallKind; k: number }) {
  return (
    <Svg width={VIEW_W * k} height={VIEW_H * k} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      {kind === 'snow' ? Array.from({ length: 46 }, (_, i) => <Circle key={i} cx={rand(i + 7) * 360} cy={rand(i + 90) * 300} r={rand(i) > 0.7 ? 1.6 : 1} fill="#ffffff" opacity={0.85} />) : null}
      {kind === 'petals'
        ? Array.from({ length: 16 }, (_, i) => {
            const cx = rand(i + 3) * 360;
            const cy = rand(i + 40) * 300;
            return <Ellipse key={i} cx={cx} cy={cy} rx={2} ry={1.2} fill="#f2b8c6" transform={`rotate(${rand(i + 11) * 180} ${cx} ${cy})`} />;
          })
        : null}
      {kind === 'rain'
        ? Array.from({ length: 40 }, (_, i) => {
            const x = rand(i) * 380;
            const y = rand(i + 9) * 300;
            return <Line key={i} x1={x} y1={y} x2={x - 3} y2={y + 8} stroke="#9fb3c8" strokeWidth={0.7} opacity={0.5} />;
          })
        : null}
    </Svg>
  );
}

/** A scene's small picture: its sky over its sea, with its moon, snow or lights. The screen clips it to a circle. */
export function SceneSwatch({ sky, size = 44 }: { sky: Sky; size?: number }) {
  const g = GROUNDS[sky.ground];
  return (
    <Svg width={size} height={size} viewBox="0 0 44 44">
      <Rect x={0} y={0} width={44} height={44} fill={sky.sky} />
      {sky.stars ? [0, 1, 2, 3].map(i => <Circle key={i} cx={8 + i * 8 + (i % 2) * 2} cy={9 + ((i * 5) % 9)} r={0.9} fill="#e8e2cf" />) : null}
      {sky.aurora ? <Path d="M2 18 Q14 6 24 15 T44 12" stroke={sky.aurora} strokeWidth={3.4} opacity={0.5} fill="none" /> : null}
      {sky.rain ? [0, 1, 2, 3].map(i => <Line key={i} x1={10 + i * 8} y1={8 + (i % 2) * 4} x2={8.6 + i * 8} y2={13 + (i % 2) * 4} stroke="#9fb3c8" strokeWidth={0.9} />) : null}
      {sky.moon ? (
        <>
          <Circle cx={31} cy={12} r={4.6} fill="#efe6cf" />
          <Circle cx={33} cy={10.6} r={4.2} fill={sky.sky} />
        </>
      ) : null}
      <Rect x={0} y={27} width={44} height={17} fill={sky.sea} />
      <Polygon points="22,22 34,28 22,34 10,28" fill={g.a} />
      <Polygon points="10,28 22,34 22,38 10,32" fill="#6b4a34" />
      <Polygon points="22,34 34,28 34,32 22,38" fill="#573a28" />
    </Svg>
  );
}
