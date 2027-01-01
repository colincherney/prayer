// A place outside (places.tsx) where the room needs it: in the window of the wall (WindowPiece), all round when the walls
// are down (Outside, Ground, Edge, and what grows on the beam: Vine), and as a little window to choose it by (PlaceThumb).

import { LinearGradient } from 'expo-linear-gradient';
import React, { memo } from 'react';
import { StyleSheet, View as Box, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient as Gradient, Path, Rect, Stop } from 'react-native-svg';

import { stream } from '@/games/day';
import { patch, put, spot } from '@/games/scenes/brush';

import type { Lighting, SceneId } from '../nookData';
import { Bit, Slide, type Camera } from './camera';
import { FloorLines } from './floor';
import { FAR, Layer, NEAR, type Opening, Seen, SKY } from './layers';
import { WOOD } from './paint';
import { PAINTINGS, type Earth } from './places';
import { Clouds, DAY_SKY, GREENS, Lights } from './scenery';
import { hourIn, placeOf } from './shells';
import { sizeOf } from './sizes';
import { STAGE, scaleAt } from './space';
import { AIR, blend, inAir, inRoom } from './tone';

/* ------------------------------ one place, seen through a window or from inside it ------------------------------ */

export const Outside = memo(function Outside({ scene, lighting, cam, view, at }: Camera & { scene: SceneId; lighting: Lighting; at?: Opening }) {
  const hour = hourIn(scene, lighting);
  const painting = PAINTINGS[scene] ?? PAINTINGS.grove;
  const { px } = view;
  const { far } = STAGE;
  if (painting.glass) return at ? <Glass kind={painting.glass} at={at} px={px} hour={hour} /> : null;
  const sky = painting.sky?.[hour] ?? DAY_SKY[hour];
  const air = painting.ownHour ? null : AIR[hour];
  // from a line of the stage down, as it lies in the window or on the screen
  const box = (from: number, high: number) =>
    at ? { left: 0, top: (from - STAGE.backY + (at.y + at.h / 2) * far) * px, width: at.w * far * px, height: high * px } : { left: 0, top: view.top + from * px, width: view.w, height: high * px };
  const layer = { at, cam, view };
  return (
    <>
      {/* above the top of the picture there is only more of the same sky */}
      {at ? null : <Box pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: sky[0] }]} />}
      <LinearGradient pointerEvents="none" colors={sky} locations={[0, 0.66, 1]} style={[styles.at, box(70, 260)]} />
      <Box pointerEvents="none" style={[styles.at, box(329, 180), { backgroundColor: sky[2] }]} />
      <Layer f={SKY} {...layer}>{painting.above ? painting.above(hour) : <><Lights hour={hour} /><Clouds hour={hour} /></>}</Layer>
      <Layer f={FAR} air={air} {...layer}>{painting.far(hour)}</Layer>
      <Layer f={NEAR} air={air} {...layer}>{painting.near(hour)}</Layer>
      {painting.shines && hour === 'night' ? <Layer f={FAR} {...layer}>{painting.shines}</Layer> : null}
    </>
  );
});

/** A place as a little window, to choose it by: `width` in points, a quarter taller than wide, all in one small picture. */
export const PlaceThumb = memo(function PlaceThumb({ scene, lighting, width }: { scene: SceneId; lighting: Lighting; width: number }) {
  const hour = hourIn(scene, lighting);
  const painting = PAINTINGS[scene] ?? PAINTINGS.grove;
  const sky = painting.sky?.[hour] ?? DAY_SKY[hour];
  const air = painting.ownHour || painting.glass ? null : AIR[hour];
  const wood = WOOD[placeOf(scene).beam];
  // (the thing you came for stands at 100 across)
  const [x, y, w, h] = [34, 202 + (HIGHER[scene] ?? 0), 140, 175];
  const id = `thumb-${scene}-${hour}`;
  return (
    <Box style={{ width, height: width * 1.25, borderTopLeftRadius: width / 2, borderTopRightRadius: width / 2, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, overflow: 'hidden', backgroundColor: sky[1] }}>
      <Svg pointerEvents="none" width={width} height={width * 1.25} viewBox={`${x} ${y} ${w} ${h}`}>
        <Defs>
          <Gradient id={id} x1="0" y1="0" x2="0" y2="1">
            {sky.map((c, i) => <Stop key={i} offset={[0, 0.5, 0.78][i]} stopColor={c} />)}
          </Gradient>
        </Defs>
        <Rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} />
        {painting.glass ? <G transform={`translate(${x - 2} ${y - 2}) scale(0.55)`}><Panes kind={painting.glass} w={262} h={322} hour={hour} /></G> : (
          <Seen.Provider value={FLAT}>
            {painting.above ? painting.above(hour) : <><Lights hour={hour} /><Clouds hour={hour} /></>}
            <Seen.Provider value={{ ...FLAT, air }}>
              {painting.far(hour)}
              {painting.near(hour)}
            </Seen.Provider>
            {hour === 'night' ? painting.shines : null}
          </Seen.Provider>
        )}
      </Svg>
      <Box pointerEvents="none" style={[StyleSheet.absoluteFill, { borderTopLeftRadius: width / 2, borderTopRightRadius: width / 2, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderWidth: 3, borderColor: wood.top }]} />
    </Box>
  );
});
const FLAT = { px: 1, from: 26, to: 182, flat: true };
/** Some places are looked at a little further up or down. */
const HIGHER: Partial<Record<SceneId, number>> = { night: -16, shepherds: -22, aurora: -40, northernlights: -28, blossom: 20, lilymeadow: 34, advent: -8, alpine: 6, desert: -6, heaven: -8 };

/* ------------------------------ coloured glass ------------------------------ */

const LEADED = {
  honey: ['#F8E7BC', '#F3D48F', '#F8E7BC', '#F6DDA4', '#E9A08C', '#F3D48F', '#A9CFAE', '#F8E7BC', '#9CC0D4', '#F6DDA4'],
  blue: ['#A9C6E8', '#7FA6D8', '#C3D6EE', '#8E9ADB', '#E5A3A0', '#7FA6D8', '#F0CE86', '#A9C6E8', '#93C7C6', '#8E9ADB'],
};
function Glass({ kind, at, px, hour }: { kind: 'honey' | 'blue'; at: Opening; px: number; hour: Lighting }) {
  return <Bit px={px * STAGE.far} x={0} y={0} w={at.w} h={at.h}><Panes kind={kind} w={at.w} h={at.h} hour={hour} /></Bit>;
}
/** Small panes in lead, set on their points, with a cross of clear light in the middle. */
function Panes({ kind, w, h, hour }: { kind: 'honey' | 'blue'; w: number; h: number; hour: Lighting }) {
  const [a, b] = [22, 30];
  const panes = new Map<string, string>();
  let lead = '';
  for (let r = -1; r * b < h + b; r++) {
    for (let c = -1; c < w / a; c++) {
      const [x, y] = [c * a * 2 + (r % 2 ? a : 0) + w / 2 - a * 8, r * b];
      const color = LEADED[kind][(((c * 3 + r * 7) % 10) + 10) % 10];
      const d = `M${x} ${y - b}L${x + a} ${y}L${x} ${y + b}L${x - a} ${y}Z`;
      panes.set(color, (panes.get(color) ?? '') + d);
      lead += `M${x - a} ${y}L${x} ${y - b}L${x + a} ${y}`;
    }
  }
  const cross = `M${w / 2 - 17} 84H${w / 2 + 17}V132H${w / 2 + 62}V166H${w / 2 + 17}V276H${w / 2 - 17}V166H${w / 2 - 62}V132H${w / 2 - 17}Z`;
  const glow = { morning: '#FFF3CF', afternoon: '#FFFBEE', sunset: '#FFDDAE', night: '#C6D0EE' }[hour];
  return (
    <>
      {[...panes].map(([color, d]) => <Path key={color} d={d} fill={color} />)}
      {hour === 'night' ? <Rect width={w} height={h} fill="#2A3068" opacity={0.42} /> : null}
      <Path d={lead} stroke="#6A5646" strokeWidth={2.6} fill="none" />
      <Path d={cross} fill={glow} stroke="#6A5646" strokeWidth={3.4} strokeLinejoin="round" />
    </>
  );
}

/* ------------------------------ the ground outside ------------------------------ */

const TUFT = 'M-7 0 C-6 -4 -7 -7 -9 -9 C-5 -8 -4 -4 -4 0 Z M-3 0 C-2 -6 -2 -10 -3 -13 C1 -10 1 -5 1 0 Z M2 0 C3 -4 5 -7 8 -8 C6 -5 6 -3 5 0 Z';
const PEBBLE = 'M-5 0 C-6 -4 -2 -5 1 -5 C5 -5 6 -1 4 0 Z';
const DRIFT = 'M-16 0 C-10 -4 4 -5 16 -1 C6 -2 -6 -1 -16 0 Z';
/** Where things grow: across the room, how far forward, how big, and which of them. None in a row, none alone in the middle. */
const SCATTER = (() => {
  const next = stream(77);
  return Array.from({ length: 30 }, (_, i) => ({ x: Math.round(-486 + ((i * 173 + next() * 60) % 972)), z: Math.round(10 + ((i * 89 + next() * 30) % 322)), s: 0.85 + next() * 0.5, k: i % 6 }));
})();
/** Soft patches where the ground is lighter or darker. */
const DAPPLES = (() => {
  const next = stream(19);
  return [[-380, 60, 96, 1], [-170, 34, 74, 0], [96, 74, 104, 1], [330, 40, 84, 0], [-276, 168, 120, 0], [30, 190, 96, 0], [268, 150, 110, 1], [-90, 268, 128, 1], [190, 292, 118, 0], [430, 240, 100, 0], [-420, 300, 110, 1]].map(([x, z, r, k]) => ({ x, z, r, far: !!k, d: patch(0, 0, r, r * 0.2, next, 11) }));
})();

export const Ground = memo(function Ground({ scene, lighting, cam, view }: Camera & { scene: SceneId; lighting: Lighting }) {
  const painting = PAINTINGS[scene] ?? PAINTINGS.grove;
  const hour = hourIn(scene, lighting);
  const e = painting.ownHour ? painting.ground : inAir(painting.ground, hour);
  const { px, top, w, h } = view;
  const y = top + STAGE.backY * px;
  const soft = e.grow !== 'tiles';
  return (
    <>
      <Box pointerEvents="none" style={[styles.at, { left: 0, top: y, width: w, height: h - y, backgroundColor: e.face }]} />
      {soft ? (
        <Slide f={STAGE.far} cam={cam} view={view}>
          <Bit px={px} coarse={1.5} x={-410} y={484} w={820} h={30}>
            <Path d="M-410 514 V499 Q-330 485 -240 495 T-40 493 T150 497 T320 491 T410 497 V508 Q330 502 240 508 T40 506 T-160 509 T-320 503 T-410 510 Z" fill={e.far} />
            <Path d="M-410 514 V509 Q-320 502 -160 508 T40 505 T240 507 T410 507 V514 Z" fill={e.face} />
          </Bit>
        </Slide>
      ) : <FloorLines kind="tiles" color={e.blade} cam={cam} view={view} />}
      {soft ? ROWS.map(([z0, z1]) => <Row key={z0} z0={z0} z1={z1} e={e} cam={cam} view={view} />) : null}
    </>
  );
});

/** What is on the ground, in rows from back to front: each row slides as one. */
const ROWS = [[0, 60], [60, 130], [130, 210], [210, 345]] as const;
const Row = memo(function Row({ z0, z1, e, cam, view }: Camera & { z0: number; z1: number; e: Earth }) {
  const { px } = view;
  const f = scaleAt((z0 + z1) / 2);
  const here = <T extends { z: number }>(list: T[]) => list.filter(s => s.z >= z0 && s.z < z1);
  return (
    <Slide f={f} cam={cam} view={view}>
      {here(DAPPLES).map(({ x, z, r, far, d }) => (
        <Bit key={`${x} ${z}`} px={px} coarse={2} x={(x - r * 1.2) * f} y={STAGE.backY + z - r * 0.25 * f} w={r * 2.4 * f} h={r * 0.5 * f}>
          <G transform={`translate(${x * f} ${STAGE.backY + z}) scale(${f})`}><Path d={d} fill={far ? e.far : e.near} opacity={0.62} /></G>
        </Bit>
      ))}
      {here(SCATTER).map(({ x, z, s, k }) => {
        const [X, Y, size] = [x * f, STAGE.backY + z, s * f];
        const bright = e.bright?.[k % (e.bright.length || 1)];
        return (
          <Bit key={`${x} ${z}`} px={px} x={X - 20 * size} y={Y - 17 * size} w={40 * size} h={21 * size}>
            <G transform={`translate(${X} ${Y}) scale(${size})`}>{growing(e, k, bright)}</G>
          </Bit>
        );
      })}
    </Slide>
  );
});

/** One small thing on the ground of its kind. `k` is which of six. */
function growing(e: Earth, k: number, bright?: string): React.ReactNode {
  const tuft = <Path d={TUFT} fill={e.blade} />;
  switch (e.grow) {
    case 'flowers':
      return k % 3 === 2 ? tuft : (
        <>
          <Path d="M-6 0 V-9 M1 0 V-13 M8 0 V-7" stroke={e.blade} strokeWidth={1.700} strokeLinecap="round" />
          <Path d={`${spot(-6, -10, 3)}${spot(1, -14, 3.400)}${spot(8, -8, 2.800)}`} fill={bright} />
        </>
      );
    case 'leaves':
      return k === 5 ? tuft : <Path d={`${put('M-5 0 Q0 4 5 0 Q0 -4 -5 0 Z', -7, -4, k * 31)}${put('M-5 0 Q0 4 5 0 Q0 -4 -5 0 Z', 7, -2, k * 57 + 40)}`} fill={bright} />;
    case 'sand':
      return k % 3 === 0 ? <Path d="M-15 -4 C-8 -8 -2 -2 4 -5 S13 -7 17 -4" stroke={e.blade} strokeWidth={2} strokeLinecap="round" fill="none" /> : k === 1 && bright ? <Path d="M0 0 C-7 -1 -7 -9 0 -10 C7 -9 7 -1 0 0 Z" fill={bright} /> : <Path d={`${PEBBLE}${put(PEBBLE, 11, 1, 0, 0.6)}`} fill={e.blade} />;
    case 'snow':
    case 'cloud':
      return k % 2 ? <Path d={DRIFT} fill={e.far} /> : <Path d={DRIFT} fill={e.blade} opacity={0.55} />;
    default:
      return k === 4 && bright ? (
        <>
          {tuft}
          <Path d={`${spot(-2, -14, 2.600)}${spot(6, -11, 2.200)}`} fill={bright} />
        </>
      ) : tuft;
  }
}

/* ------------------------------ near things: what is on the beam, and the front edge ------------------------------ */

/** Leaves climbing along a stem, from (0, 0) down. */
function sprig(seed: number, long: number): { stem: string; leaf: string } {
  const next = stream(seed);
  const sway = (next() - 0.5) * 22;
  let leaf = '';
  for (let i = 1; i * 8 <= long; i++) {
    const t = (i * 8) / long;
    const x = sway * t * t;
    leaf += put(LEAF_LONG, x, i * 8, i % 2 ? 28 + next() * 16 : 152 - next() * 16, (1.15 - t * 0.5) * (0.9 + next() * 0.25));
  }
  return { stem: `M0 0Q0 ${long * 0.5} ${sway.toFixed(1)} ${long}`, leaf };
}
const LEAF_LONG = 'M0 0 C4 -5 10 -5 14 0 C10 4 4 4 0 0 Z';
const SPRIGS = [[-372, 54], [-356, 30], [-300, 22], [-118, 34], [-98, 62], [-84, 26], [154, 26], [250, 44], [266, 24], [352, 66], [370, 36]].map(([x, long], i) => ({ x, long, ...sprig(200 + i, long) }));

/** On the beam of the pergola: leaves hanging from it, snow lying on it, or a string of small lamps. */
export function Vine({ px, half, scene, lighting }: { px: number; half: number; scene: SceneId; lighting: Lighting }) {
  const painting = PAINTINGS[scene] ?? PAINTINGS.grove;
  const hour = hourIn(scene, lighting);
  const kind = painting.ground.beam;
  if (!kind) return null;
  const y = STAGE.beamY - 34;
  if (kind === 'snow') {
    const snow = inRoom('#FAFCFE', hour);
    return [-300, -120, 60, 240].map((x, i) => (
      <Bit key={x} px={px} x={x - 96} y={y - 9} w={192} h={20}>
        <Path d={`M${x - 92} ${y + 4}C${x - 90} ${y - 5} ${x - 60} ${y - 8 + i} ${x - 30} ${y - 6}C${x} ${y - 9} ${x + 40} ${y - 7} ${x + 66} ${y - 5}C${x + 84} ${y - 4} ${x + 92} ${y} ${x + 92} ${y + 4}C${x + 80} ${y + 9} ${x + 60} ${y + 5} ${x + 40} ${y + 7}C${x + 20} ${y + 10} ${x - 10} ${y + 4} ${x - 40} ${y + 8}C${x - 60} ${y + 9} ${x - 80} ${y + 8} ${x - 92} ${y + 4}Z`} fill={snow} />
      </Bit>
    ));
  }
  if (kind === 'lamps') {
    const foot = STAGE.beamY - 2;
    return [-3, -2, -1, 0, 1, 2].map(i => {
      const [l, r] = [(i / 3) * (half - 20), ((i + 1) / 3) * (half - 20)];
      const at = (t: number): [number, number] => [l + (r - l) * t, foot + 30 * 4 * t * (1 - t)];
      return (
        <Bit key={i} px={px} x={l - 6} y={foot - 2} w={r - l + 12} h={46}>
          <Path d={`M${l} ${foot}Q${(l + r) / 2} ${foot + 60} ${r} ${foot}`} stroke="#4B3A4E" strokeWidth={1.600} fill="none" />
          {[0.14, 0.38, 0.62, 0.86].map(t => <Circle key={t} cx={at(t)[0]} cy={at(t)[1] + 5} r={4.200} fill="#FFDB94" />)}
        </Bit>
      );
    });
  }
  const c = { autumn: GREENS.gold, night: GREENS.dusk, harvest: GREENS.rust, aurora: GREENS.dusk, blossom: GREENS.pink, shepherds: GREENS.dusk }[scene as string] ?? GREENS.leaf;
  const { face, shade } = painting.ownHour ? c : inRoom(c, hour);
  return SPRIGS.map(({ x, long, stem, leaf }, i) => (
    <Bit key={x} px={px} x={x - 24} y={STAGE.beamY - 5} w={48} h={long + 12}>
      <G transform={`translate(${x} ${STAGE.beamY - 3})`}>
        <Path d={stem} stroke={shade} strokeWidth={1.800} strokeLinecap="round" fill="none" />
        <Path d={leaf} fill={i % 3 === 1 ? shade : face} />
      </G>
    </Bit>
  ));
}

const BLADES = (() => {
  const next = stream(303);
  const clump = (n: number, high: number) => Array.from({ length: n }, (_, i) => {
    const x = (i - n / 2) * 7 + next() * 5;
    const [h, lean] = [high * (0.5 + next() * 0.6), (i - n / 2) * 2.4 + (next() - 0.5) * 10];
    return `M${(x - 3).toFixed(1)} 4C${(x - 2).toFixed(1)} ${(-h * 0.4).toFixed(1)} ${(x + lean * 0.5).toFixed(1)} ${(-h * 0.8).toFixed(1)} ${(x + lean).toFixed(1)} ${(-h).toFixed(1)}C${(x + lean * 0.5 + 3).toFixed(1)} ${(-h * 0.6).toFixed(1)} ${(x + 3.5).toFixed(1)} ${(-h * 0.3).toFixed(1)} ${(x + 3).toFixed(1)} 4Z`;
  }).join('');
  return [[-470, 11, 46], [-392, 7, 30], [-214, 6, 24], [-40, 5, 20], [140, 6, 26], [330, 8, 34], [442, 12, 50]].map(([x, n, high]) => ({ x, half: n * 4 + 22, high, d: clump(n, high) }));
})();

/** What leans into the picture at the very front, nearer than anything you can put down, and so the fastest of all. */
export const Edge = memo(function Edge({ scene, lighting, cam, view }: Camera & { scene: SceneId; lighting: Lighting }) {
  const painting = PAINTINGS[scene] ?? PAINTINGS.grove;
  const e = painting.ownHour ? painting.ground : inAir(painting.ground, hourIn(scene, lighting));
  const { px } = view;
  const foot = STAGE.h;
  if (e.grow === 'tiles') return null;
  const f = 1.12;
  const soft = e.grow === 'snow' || e.grow === 'cloud' || e.grow === 'sand';
  return (
    <Slide f={f} cam={cam} view={view}>
      {soft ? (
        [-430, -140, 170, 440].map((x, i) => (
          <Bit key={x} px={px} x={x * f - 150} y={foot - 30} w={300} h={32}>
            <Path d={`M${x * f - 150} ${foot + 2}C${x * f - 90} ${foot - 12 - i * 3} ${x * f - 40} ${foot - 28} ${x * f + 10} ${foot - 26}C${x * f + 70} ${foot - 24} ${x * f + 110} ${foot - 8} ${x * f + 150} ${foot + 2}Z`} fill={i % 2 ? e.far : e.near} />
          </Bit>
        ))
      ) : BLADES.map(({ x, half, high, d }, i) => (
        <Bit key={x} px={px} x={x * f - half} y={foot - high - 6} w={half * 2} h={high + 8}>
          <G transform={`translate(${x * f} ${foot})`}><Path d={d} fill={i % 2 ? e.blade : blend(e.blade, e.near, 0.4)} /></G>
        </Bit>
      ))}
    </Slide>
  );
});

/* ------------------------------ the window ------------------------------ */

const WIN = sizeOf('window');
/**
 * The big window of the room: a wall thing like the others, in the box that sizes.ts gives it, drawn around its middle.
 * `x` and `y` are where it hangs, in room units, because that decides what is to be seen in it.
 */
export const WindowPiece = memo(function WindowPiece({ scene, lighting, x, y, cam, view }: Camera & { scene: SceneId; lighting: Lighting; x: number; y: number }) {
  const s = STAGE.far * view.px;
  const hour = hourIn(scene, lighting);
  const place = placeOf(scene);
  const stone = place.wall.kind === 'stone';
  const wood = inRoom(stone ? { top: place.wall.trim, face: place.wall.shade, low: place.wall.shade } : WOOD[place.beam], hour);
  const glass = !!(PAINTINGS[scene] ?? PAINTINGS.grove).glass;
  const { w, h } = WIN;
  // the frame takes 12 all round and the sill 22 at the foot, of the box
  const [W, H] = [w - 24, h - 34];
  const at = (l: number, t: number, wide: number, high: number, r = 0): ViewStyle => ({ position: 'absolute', left: l * s, top: t * s, width: wide * s, height: high * s, borderTopLeftRadius: r * s, borderTopRightRadius: r * s });
  return (
    <Box pointerEvents="none" style={at(-w / 2, -h / 2, w, h)}>
      <Box style={[at(0, 0, w, h - 18, w / 2), { backgroundColor: wood.top }]} />
      <Box style={[at(12, 12, W, H, W / 2), { overflow: 'hidden', backgroundColor: wood.face }]}>
        <Outside scene={scene} lighting={lighting} cam={cam} view={view} at={{ x, y: y + (h / 2 - 12 - H / 2), w: W, h: H }} />
        {glass ? null : <Box style={[at(W / 2 - 4, 0, 8, H), { backgroundColor: wood.top }]} />}
        {glass ? null : <Box style={[at(0, 142, W, 8), { backgroundColor: wood.top }]} />}
        {/* the wall is thick: its edge shades the glass */}
        <Box style={[at(0, 0, W, H + 10, W / 2), { borderWidth: 5 * s, borderColor: 'rgba(56,36,20,0.16)' }]} />
      </Box>
      <Box style={[at(-10, h - 20, w + 20, 20), { borderRadius: 5 * s, backgroundColor: wood.face }]} />
      <Box style={[at(-10, h - 24, w + 20, 13), { borderRadius: 5 * s, backgroundColor: wood.top }]} />
    </Box>
  );
});

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] },
});
