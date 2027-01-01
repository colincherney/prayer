// Light in the room: the hour over everything, a pool on the floor and a halo in the air for each thing that burns, the
// shape of the window on the floor in front of it, and the one shadow everything stands on.
//
// Nothing here flickers or breathes: still light costs nothing once it is there (the flame itself is in the piece).
// A soft light is one tiny picture, drawn as big as needed: nobody can tell a blurred thing has been enlarged.

import React, { memo } from 'react';
import { StyleSheet, View as Box } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { Lighting, SceneId } from '../nookData';
import { Bit, Lean, type Camera } from './camera';
import { hourIn, isGlazed, wallsUp } from './shells';
import type { Glow, Place } from './sizes';
import { STAGE, scaleAt } from './space';

/** One thing that gives light, where its flame is: x across the room, y above the floor, z how far forward. r: how far it reaches. */
export type Light = { key: string; x: number; y: number; z: number; r: number; tone: Glow['tone'] };

type Props = Camera & { scene: SceneId; walls: boolean; lighting: Lighting; lights: readonly Light[] };

/* ------------------------------ the hour ------------------------------ */

/** What lies over the whole room, and how much a lamp can do against the daylight. */
const VEIL: Record<Lighting, { color: string; lamps: number }> = {
  morning: { color: 'rgba(255,206,120,0.06)', lamps: 0.2 },
  afternoon: { color: 'transparent', lamps: 0.16 },
  sunset: { color: 'rgba(226,120,70,0.10)', lamps: 0.55 },
  night: { color: 'rgba(22,22,74,0.25)', lamps: 1 },
};

const TONES: Record<Exclude<Glow['tone'], 'window' | 'glass'>, { heart: string; rim: string; halo: number; pool: number }> = {
  flame: { heart: '#FFCB78', rim: '#F39A40', halo: 0.6, pool: 0.5 },
  lamp: { heart: '#FFD58E', rim: '#F0A94F', halo: 0.58, pool: 0.5 },
  fire: { heart: '#FFBC6E', rim: '#EC7A38', halo: 0.64, pool: 0.62 },
  cool: { heart: '#F6F3E0', rim: '#CFE0EC', halo: 0.4, pool: 0.4 },
};
/** Six lights are as bright as it gets: with more, each gives a little less. */
const share = (n: number) => Math.min(1, Math.pow(6 / Math.max(1, n), 0.7));

/* ------------------------------ a soft round light ------------------------------ */

/** The size it is painted at. */
const SMALL = 48;
const HEART = [[0, 0.62, 1], [0.07, 0.66, 1], [0.17, 0.62, 1], [0.34, 0.44, 1], [0.54, 0.22, 0], [0.78, 0.07, 0], [1, 0, 0]];
/** A fire is large: its glow begins round it, or its flames would be lost in fog. */
const HEARTH = [[0, 0.24, 1], [0.08, 0.36, 1], [0.18, 0.6, 1], [0.34, 0.46, 1], [0.54, 0.22, 0], [0.78, 0.07, 0], [1, 0, 0]];
const EVEN = [[0, 0.72, 1], [0.35, 0.5, 1], [0.7, 0.18, 0], [1, 0, 0]];
/** In the air it has a heart; on the floor it is even, and only fades towards its edge. */
const Soft = memo(function Soft({ heart, rim, name, stops }: { heart: string; rim: string; name: string; stops: number[][] }) {
  return (
    <Svg width={SMALL} height={SMALL} viewBox="0 0 48 48">
      <Defs>
        <RadialGradient id={name} cx="24" cy="24" r="24" gradientUnits="userSpaceOnUse">
          {stops.map(([at, o, near]) => <Stop key={at} offset={at} stopColor={near ? heart : rim} stopOpacity={o} />)}
        </RadialGradient>
      </Defs>
      <Circle cx={24} cy={24} r={24} fill={`url(#${name})`} />
    </Svg>
  );
});

/** It slides with the thing that gives it. `flat`: lying on the floor. */
function Spot({ light, flat, strong, cam, view }: Camera & { light: Light; flat?: boolean; strong: number }) {
  const { px, top, w } = view;
  const f = scaleAt(light.z);
  const tone = TONES[light.tone as keyof typeof TONES];
  const r = light.r * f * px * (flat ? 1.05 : 1);
  const y = top + (STAGE.backY + light.z - (flat ? 0 : light.y * f)) * px;
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: w / 2 + (light.x - cam.get()) * f * px - SMALL / 2 }, { translateY: y - SMALL / 2 }, { scaleX: (r * 2) / SMALL }, { scaleY: ((r * 2) / SMALL) * (flat ? STAGE.tilt : 1) }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.soft, { opacity: (flat ? tone.pool : tone.halo) * strong }, style]}>
      <Soft heart={tone.heart} rim={tone.rim} name={`room-${light.tone}${flat ? '-floor' : ''}`} stops={flat ? EVEN : light.tone === 'fire' ? HEARTH : HEART} />
    </Animated.View>
  );
}
const burns = (l: Light) => l.tone in TONES;

/**
 * The light of one thing that burns, around (0, 0), for what is in the hand just now: it is carried along. `r` in points.
 */
export const Halo = memo(function Halo({ tone, r, scene, lighting }: { tone: Glow['tone']; r: number; scene: SceneId; lighting: Lighting }) {
  const light = TONES[tone as keyof typeof TONES];
  if (!light) return null;
  return (
    <Box pointerEvents="none" style={[styles.soft, { left: -SMALL / 2, top: -SMALL / 2, opacity: light.halo * VEIL[hourIn(scene, lighting)].lamps, transform: [{ scale: (r * 2) / SMALL }] }]}>
      <Soft heart={light.heart} rim={light.rim} name={`room-${tone}`} stops={tone === 'fire' ? HEARTH : HEART} />
    </Box>
  );
});

/* ------------------------------ the window's light on the floor ------------------------------ */

const SUN: Record<Lighting, { color: string; o: number; /** How far to the side it falls. */ slant: number; long: number }> = {
  morning: { color: '#FFE3A0', o: 0.42, slant: 74, long: 168 },
  afternoon: { color: '#FFF3CF', o: 0.34, slant: 34, long: 118 },
  sunset: { color: '#FFBE86', o: 0.44, slant: 112, long: 208 },
  night: { color: '#BFD2FF', o: 0.26, slant: 46, long: 132 },
};
/** How wide the light of the big window is on the floor. A smaller one says how wide it is itself (`r`, half of it). */
const PANE = 190;
/** The window again, lying on the floor: two panes by two, the round top furthest from the wall. */
function Patch({ light, lighting, glass, cam, view }: Camera & { light: Light; lighting: Lighting; glass: boolean }) {
  const { px, top, w } = view;
  const wider = light.r ? (light.r * 2) / PANE : 1;
  const sun = { ...SUN[lighting], long: SUN[lighting].long * (0.4 + 0.6 * wider) };
  const Z = 26;
  const f = scaleAt(Z);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (light.x - cam.get()) * f * px }] }));
  const away = useDerivedValue(() => light.x - cam.get());
  // across the floor: u along the window, v from the wall out
  const at = (u: number, v: number) => `${(u * PANE * wider * 0.5 * f * (1 + v * 0.14) + sun.slant * v * f).toFixed(1)} ${(sun.long * v).toFixed(1)}`;
  const pane = (u0: number, u1: number, v0: number, v1: number) => `M${at(u0, v0)}L${at(u1, v0)}L${at(u1, v1)}L${at(u0, v1)}Z`;
  const arch = (u0: number, u1: number, v0: number) => `M${at(u0, v0)}L${at(u1, v0)}L${at(u1, 0.66)}${u0 < 0 ? `C${at(u1, 0.8)} ${at(-0.05, 1)} ${at(-0.05, 1)}C${at(-0.6, 0.98)} ${at(-1, 0.84)} ${at(u0, 0.66)}` : `C${at(1, 0.84)} ${at(0.6, 0.98)} ${at(0.05, 1)}C${at(0.05, 1)} ${at(0.05, 0.8)} ${at(u0, 0.66)}`}Z`;
  const wide = PANE * wider * f * 0.6 + sun.slant + 12;
  return (
    <Animated.View pointerEvents="none" style={[styles.pin, { left: w / 2, top: top + (STAGE.backY + Z) * px }, slide]}>
      <Lean away={away}>
        {/* light has no sharp edges, so it can be painted small */}
        <Bit px={px} coarse={2.5} x={-wide} y={0} w={wide * 2} h={sun.long + 4}>
          <G fill={sun.color} opacity={glass ? sun.o + 0.1 : sun.o}>
            {glass
              ? GLASS.map(({ u, v, c }) => <Path key={`${u} ${v}`} d={`M${at(u, v - 0.1)}L${at(u + 0.2, v)}L${at(u, v + 0.1)}L${at(u - 0.2, v)}Z`} fill={c} />)
              : <Path d={`${pane(-1, -0.05, 0, 0.42)}${pane(0.05, 1, 0, 0.42)}${arch(-1, -0.05, 0.48)}${arch(0.05, 1, 0.48)}`} />}
          </G>
        </Bit>
      </Lean>
    </Animated.View>
  );
}
/** Coloured glass lies on the floor as it hangs in the window: pane by pane, on their points, in the shape of the arch. */
const GLASS = Array.from({ length: 9 }, (_, r) => Array.from({ length: 5 }, (_, c) => ({ u: (c - 2 + (r % 2 ? 0.5 : 0)) * 0.42, v: 0.1 + r * 0.1, c: ['#F2C462', '#F8E4B0', '#E8998A', '#8FC6A9', '#F2C462', '#8FB3CC', '#F8E4B0'][(r * 3 + c * 2) % 7] })))
  .flat()
  .filter(({ u, v }) => Math.abs(u) < (v < 0.6 ? 0.9 : 0.9 * Math.sqrt(1 - ((v - 0.6) / 0.45) ** 2)));

/* ------------------------------ put together ------------------------------ */

/** On the floor, under everything that stands there. */
export const RoomPools = memo(function RoomPools({ scene, walls, lighting, lights, cam, view }: Props) {
  const hour = hourIn(scene, lighting);
  const burning = lights.filter(burns);
  const strong = VEIL[hour].lamps * share(burning.length);
  return (
    <>
      {wallsUp(scene, walls) ? lights.filter(l => l.tone === 'window' || l.tone === 'glass').map(l => <Patch key={l.key} light={l} lighting={hour} glass={l.tone === 'glass' || isGlazed(scene)} cam={cam} view={view} />) : null}
      {burning.map(l => <Spot key={l.key} flat light={l} strong={strong} cam={cam} view={view} />)}
    </>
  );
});

/** Over everything: the hour, and then the lamps. */
export const RoomLight = memo(function RoomLight({ scene, lighting, lights, cam, view }: Props) {
  const hour = hourIn(scene, lighting);
  const burning = lights.filter(burns);
  const { color, lamps } = VEIL[hour];
  const strong = lamps * share(burning.length);
  return (
    <>
      {color === 'transparent' ? null : <Box pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: color }]} />}
      {burning.map(l => <Spot key={l.key} light={l} strong={strong} cam={cam} view={view} />)}
    </>
  );
});

/* ------------------------------ the shadow ------------------------------ */

/** Under whatever stands in the room: a flat oval, in points. Its middle is its own (0, 0), on the foot line's own middle. `w`: how wide the thing is on the floor, `d`: how deep. */
export const Shadow = memo(function Shadow({ w, d, dark }: { w: number; d: number; dark?: boolean }) {
  const wide = w * 1.1;
  const high = Math.max(w * 0.2, d * 1.15);
  return <Box pointerEvents="none" style={{ position: 'absolute', left: -wide / 2 + w * 0.02, top: -d * 0.5 - wide / 2, width: wide, height: wide, borderRadius: wide / 2, backgroundColor: dark ? 'rgba(14,10,34,0.30)' : 'rgba(60,40,20,0.17)', transform: [{ scaleY: high / wide }] }} />;
});

/* ------------------------------ the mark ------------------------------ */

/**
 * A thin ring of light: round what you have taken up, and where it will stand when you let go. It is the same ring, so
 * that one look tells both. On the floor an oval, for a rug its own outline, on the wall a soft frame. Around (0, 0) of the
 * thing (sizes.ts), everything in points.
 */
export const Mark = memo(function Mark({ place, w, h, d }: { place: Place; w: number; h: number; d: number }) {
  if (place === 'beam') return null;
  const flat = place === 'flat';
  const wall = place === 'wall';
  const [rx, ry] = wall ? [w / 2 + 8, h / 2 + 8] : flat ? [w / 2 + 7, h / 2 + 5] : [w * 0.62 + 4, Math.max(w * 0.14, d * 0.66) + 4];
  const y = wall || flat ? 0 : -d / 2;
  const box = { x: -rx - 3, y: y - ry - 3, w: rx * 2 + 6, h: ry * 2 + 6 };
  const look = { fill: '#FFFAEC', fillOpacity: wall ? 0.12 : 0.2, stroke: '#FFFAEC', strokeWidth: 2.6, strokeOpacity: 0.95 };
  return (
    <Svg pointerEvents="none" width={box.w} height={box.h} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} style={[styles.at, { left: box.x, top: box.y }]}>
      {wall ? <Rect x={-rx} y={-ry} width={rx * 2} height={ry * 2} rx={14} {...look} /> : <Ellipse cx={0} cy={y} rx={rx} ry={ry} {...look} />}
    </Svg>
  );
});

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] },
  soft: { position: 'absolute', left: 0, top: 0, width: SMALL, height: SMALL },
});
