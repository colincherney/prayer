// The box the nook is: its floor and its walls, drawn over the far end of the scene and under everything that stands in
// it, and the shadow under each piece. Where everything goes is worked out in nookDepth.ts.
//
// All of it holds still, so it is painted once. And all of it is soft, so it is painted at half size and shown twice as
// large, which takes a quarter of the memory.

import React, { memo, useContext } from 'react';
import type { ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { castBounds, DEEP, EYE, farEnd, floorOf, rowAt, WHOLE, type Cast, type Floor, type Opening } from './nookDepth';
import type { SceneId } from './nookData';
import { NookScale } from './nookScale';

const SOFT: ViewStyle = { position: 'absolute', transform: [{ scale: 2 }], transformOrigin: [0, 0, 0] };
const WALNUT = { front: '#553824', deep: '#22150C', seam: '#1A0F08', edge: '#8C6242' };

const f = (v: number) => +v.toFixed(1);
/** Where a point of the front edge is at the far end of the box. */
function deep(o: Opening) {
  const s = farEnd(o);
  return { s, at: (x: number, y: number): [number, number] => [f(EYE.x + (x - EYE.x) * s), f(EYE.y + (y - EYE.y) * s)] };
}

/** What is drawn on the floor: one path of thin lines, one of darker patches and one of lighter ones. */
function floorLines(floor: Floor, o: Opening): { line: string; dark: string; lit: string } {
  const foot = o.y + o.h;
  const right = o.x + o.w;
  const top = floor.back + 1;
  const at = (x: number, y: number) => `${f(EYE.x + ((x - EYE.x) * (y - EYE.y)) / (440 - EYE.y))} ${f(y)}`;
  const tile = (x0: number, x1: number, y0: number, y1: number) => `M${at(x0, y0)}L${at(x1, y0)}L${at(x1, y1)}L${at(x0, y1)}Z`;
  let line = '', dark = '', lit = '';
  if (floor.kind === 'boards') {
    const wide = 30;
    for (let n = -9; n < 9; n++) {
      const x = EYE.x + n * wide;
      // one joint in every board, never next to each other
      const joint = rowAt([0.12, 0.42, 0.27, 0.05, 0.36][(n + 10) % 5]);
      line += `M${at(x, top)}L${at(x, foot)}M${at(x, joint)}L${at(x + wide, joint)}`;
      if (n % 3 === 0) dark += tile(x, x + wide, top, joint);
      if (n % 4 === 1) lit += tile(x, x + wide, joint, foot);
    }
  } else if (floor.kind === 'slabs') {
    const wide = 58;
    const rows = [foot, ...[0.02, 0.2, 0.38, 0.58, 0.8].map(a => rowAt(a)).filter(y => y > top + 3), top];
    for (const y of rows.slice(1, -1)) line += `M${f(o.x - 2)} ${f(y)}H${f(right + 2)}`;
    for (let n = -5; n < 5; n++) {
      for (let r = 0; r < rows.length - 1; r++) {
        const x = EYE.x + (n + (r % 2 ? 0.5 : 0)) * wide;
        line += `M${at(x, rows[r])}L${at(x, rows[r + 1])}`;
        if ((n + 7 + r * 3) % 5 === 0) dark += tile(x, x + wide, rows[r], rows[r + 1]);
        if ((n + 8 + r * 2) % 6 === 2) lit += tile(x, x + wide, rows[r], rows[r + 1]);
      }
    }
  } else if (floor.kind !== 'own') {
    // soft ground: low swells, flatter and closer together the further off they are
    const rows = floor.kind === 'ground' ? [0.1, 0.3, 0.52] : [0.03, 0.15, 0.28, 0.42, 0.58];
    rows.forEach((a, i) => {
      const y = rowAt(a);
      if (y < top + 8) return;
      const near = (y - EYE.y) / (440 - EYE.y);
      const wave = (floor.kind === 'ground' ? 64 : 48) * near;
      const high = (floor.kind === 'ground' ? 4.4 : 3.2) * near;
      for (let x = o.x - wave + ((i * 37) % 50); x < right; x += wave * 2.3) {
        dark += `M${f(x)} ${f(y)}q${f(wave / 2)} ${f(high)} ${f(wave)} 0q${f(-wave / 2)} ${f(high * 2.1)} ${f(-wave)} 0Z`;
        lit += `M${f(x + wave * 0.1)} ${f(y - 1)}q${f(wave / 2)} ${f(high * 0.6)} ${f(wave * 0.9)} -0.6q${f(-wave / 2)} ${f(-high * 0.7)} ${f(-wave * 0.9)} 0.6Z`;
      }
    });
  }
  return { line, dark, lit };
}

/** The edge where the walls and the ceiling meet the far end, the walls themselves, and the joints between their boards. */
function wallLines(back: number, o: Opening): { edge: string; walls: string; seams: string } {
  const { s, at } = deep(o);
  const right = o.x + o.w;
  const [l, t] = at(o.x, o.y);
  const [r] = at(right, o.y);
  const R = f(o.round * s);
  // the foot of each wall runs forward to the front edge
  const out = f(EYE.y + (back - EYE.y) / s);
  const top = R ? `L${l} ${f(t + R)}A${R} ${R} 0 0 1 ${f(l + R)} ${t}H${f(r - R)}A${R} ${R} 0 0 1 ${r} ${f(t + R)}` : `L${l} ${t}L${r} ${t}`;
  const edge = `M${f(o.x)} ${out}L${l} ${back}${top}L${r} ${back}L${f(right)} ${out}`;
  const walls = `M${f(o.x - 4)} ${f(o.y - 4)}H${f(right + 4)}V${out}L${f(right)} ${out}L${r} ${back}L${r} ${f(t + R)}${R ? `A${R} ${R} 0 0 0 ${f(r - R)} ${t}` : ''}H${f(l + R)}${R ? `A${R} ${R} 0 0 0 ${l} ${f(t + R)}` : ''}L${l} ${back}L${f(o.x)} ${out}H${f(o.x - 4)}Z`;
  let seams = '';
  const seam = (x: number, y: number) => {
    seams += `M${f(x)} ${f(y)}L${at(x, y).join(' ')}`;
  };
  for (let y = o.y + o.round + 30; y < back - 10; y += 46) {
    seam(o.x, y);
    seam(right, y);
  }
  // round the arch they stand like the stones of a vault
  if (o.round > 60) for (let i = 1; i < 10; i++) seam(o.x + o.w / 2 - o.round * Math.cos((i * Math.PI) / 10), o.y + o.round - o.round * Math.sin((i * Math.PI) / 10));
  else for (let x = o.x + o.round + 24; x < right - o.round; x += 60) seam(x, o.y);
  return { edge, walls, seams };
}

/**
 * The floor and the walls, and the shadows that fall on them (`casts`, see shadowsOf). `opening`: how much of the nook can
 * be seen, so the walls stand at the edges of it.
 */
export const NookBox = memo(function NookBox({ scene, opening: o = WHOLE, casts, lamps = 1 }: { scene: SceneId; opening?: Opening; casts?: readonly Cast[]; lamps?: number }) {
  const px = useContext(NookScale);
  return (
    <Svg pointerEvents="none" width={(o.w * px) / 2} height={(o.h * px) / 2} viewBox={`${o.x} ${o.y} ${o.w} ${o.h}`} style={[SOFT, { left: o.x * px, top: o.y * px }]}>
      <BoxArt floor={floorOf(scene)} opening={o} />
      {casts?.length ? <ShadeArt casts={casts} floor={floorOf(scene)} lamps={lamps} /> : null}
    </Svg>
  );
});

export function BoxArt({ floor, opening: o }: { floor: Floor; opening: Opening }) {
  const { back, light, shade } = floor;
  const { line, dark, lit } = floorLines(floor, o);
  const { edge, walls, seams } = wallLines(back, o);
  const foot = o.y + o.h;
  const bright = floor.dark < 0.4;
  const hard = floor.kind === 'boards' || floor.kind === 'slabs' || floor.kind === 'own';
  const side = DEEP / o.w;
  return (
    <>
      <Defs>
        <LinearGradient id="nookBack" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade} stopOpacity={0.55} />
          <Stop offset="1" stopColor={shade} stopOpacity={0} />
        </LinearGradient>
        <LinearGradient id="nookFront" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade} stopOpacity={0} />
          <Stop offset="1" stopColor={shade} stopOpacity={bright ? 0.3 : 0.45} />
        </LinearGradient>
        <RadialGradient id="nookPool" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={light} stopOpacity={bright ? 0.5 : 0.26} />
          <Stop offset="0.55" stopColor={light} stopOpacity={bright ? 0.2 : 0.11} />
          <Stop offset="1" stopColor={light} stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id="nookWalls" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={WALNUT.front} />
          <Stop offset={side} stopColor={WALNUT.deep} />
          <Stop offset={1 - side * 1.1} stopColor="#2E1D11" />
          <Stop offset="1" stopColor="#65432B" />
        </LinearGradient>
      </Defs>
      {floor.laid ? <Path d={`M${f(o.x - 2)} ${back + 4}Q171 ${back - 14} ${f(o.x + o.w + 2)} ${back + 4}V${f(foot + 2)}H${f(o.x - 2)}Z`} fill={floor.ground} /> : null}
      {dark ? <Path d={dark} fill={shade} opacity={bright ? 0.07 : 0.16} /> : null}
      {lit ? <Path d={lit} fill={light} opacity={bright ? 0.25 : 0.06} /> : null}
      {line ? <Path d={line} stroke={shade} strokeWidth={1.1} fill="none" opacity={0.42} /> : null}
      <Ellipse cx={176} cy={366} rx={168} ry={58} fill="url(#nookPool)" />
      {hard ? <Rect x={o.x - 2} y={back} width={o.w + 4} height={22} fill="url(#nookBack)" /> : null}
      <Rect x={o.x - 2} y={378} width={o.w + 4} height={Math.max(0, foot - 376)} fill="url(#nookFront)" />
      {/* the corners are darker, a little more with every step nearer to the edge */}
      {[56, 48, 40, 32, 25, 18, 12, 6].map(wide => <Path key={wide} d={edge} stroke={shade} strokeWidth={wide} fill="none" opacity={bright ? 0.028 : 0.06} />)}
      <Path d={walls} fill="url(#nookWalls)" />
      <Path d={seams} stroke={WALNUT.seam} strokeWidth={1.2} opacity={0.75} />
      <Path d={edge} stroke="#0E0704" strokeWidth={3} fill="none" opacity={0.5} />
      <Path d={edge} stroke={WALNUT.edge} strokeWidth={1} fill="none" opacity={0.7} />
    </>
  );
}

/* ------------------------------ the shadows ------------------------------ */

function crossPath(x: number, y: number, w: number, h: number) {
  const [half, arm, top] = [w * 0.09, y - h * 0.16, y - h * 0.46];
  return `M${f(x - half)} ${f(top)}H${f(x + half)}V${f(arm - half)}H${f(x + w * 0.44)}V${f(arm + half)}H${f(x + half)}V${f(y + h * 0.46)}H${f(x - half)}V${f(arm + half)}H${f(x - w * 0.44)}V${f(arm - half)}H${f(x - half)}Z`;
}

/** The drawing of some shadows, in the nook's own units. Soft by a gradient, not by a blur, which a phone has to work for. */
export function ShadeArt({ casts, floor, lamps }: { casts: readonly Cast[]; floor: Floor; lamps: number }) {
  const { shade } = floor;
  return (
    <>
      <Defs>
        {casts.some(c => c.kind === 'soft') ? (
          <RadialGradient id="nookShade" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={shade} stopOpacity={0.95} />
            <Stop offset="0.45" stopColor={shade} stopOpacity={0.62} />
            <Stop offset="0.78" stopColor={shade} stopOpacity={0.18} />
            <Stop offset="1" stopColor={shade} stopOpacity={0} />
          </RadialGradient>
        ) : null}
        {casts.some(c => c.kind === 'warm') ? (
          <RadialGradient id="nookWarm" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFC06A" stopOpacity={0.6} />
            <Stop offset="0.5" stopColor="#FFB05A" stopOpacity={0.24} />
            <Stop offset="1" stopColor="#FFA04A" stopOpacity={0} />
          </RadialGradient>
        ) : null}
      </Defs>
      {casts.map((c, i) => {
        if (c.kind === 'warm') return <Ellipse key={i} cx={c.x} cy={c.y} rx={c.rx} ry={c.ry} fill="url(#nookWarm)" opacity={c.o * lamps} />;
        if (c.kind === 'soft') return <Ellipse key={i} cx={c.x} cy={c.y} rx={c.rx} ry={c.ry} transform={c.turn ? `rotate(${c.turn} ${c.x} ${c.y})` : undefined} fill="url(#nookShade)" opacity={+Math.min(1, c.o * floor.dark * 2).toFixed(3)} />;
        const o = +(c.o * floor.dark * 1.3).toFixed(3);
        const [l, t] = [c.x - c.w / 2, c.y - c.h / 2];
        if (c.kind === 'oval') return <Ellipse key={i} cx={c.x} cy={c.y} rx={c.w / 2} ry={c.h / 2} fill={shade} opacity={o} />;
        if (c.kind === 'ring') return <Circle key={i} cx={c.x} cy={c.y} r={c.w * 0.42} fill="none" stroke={shade} strokeWidth={c.w * 0.15} opacity={o} />;
        if (c.kind === 'cross') return <Path key={i} d={crossPath(c.x, c.y, c.w, c.h)} fill={shade} stroke={shade} strokeWidth={2} strokeLinejoin="round" opacity={o} />;
        if (c.kind === 'arch') return <Path key={i} d={`M${f(l)} ${f(t + c.h)}V${f(t + c.w / 2)}A${f(c.w / 2)} ${f(c.w / 2)} 0 0 1 ${f(l + c.w)} ${f(t + c.w / 2)}V${f(t + c.h)}Z`} fill={shade} opacity={o} />;
        return <Rect key={i} x={f(l)} y={f(t)} width={c.w} height={c.h} rx={4} fill={shade} opacity={o} />;
      })}
    </>
  );
}

/** Shadows as a small picture of their own: on a rug, or under a piece that can be moved, and then it goes where the piece goes. `x`, `y`: where the piece is in the nook, as the shadows were worked out. */
export const NookShade = memo(function NookShade({ casts, floor, lamps, x = 0, y = 0 }: { casts: readonly Cast[]; floor: Floor; lamps: number; x?: number; y?: number }) {
  const px = useContext(NookScale);
  if (!casts.length) return null;
  const b = castBounds(casts);
  return (
    <Svg pointerEvents="none" width={(b.w * px) / 2} height={(b.h * px) / 2} viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} style={[SOFT, { left: (b.x - x) * px, top: (b.y - y) * px }]}>
      <ShadeArt casts={casts} floor={floor} lamps={lamps} />
    </Svg>
  );
});
