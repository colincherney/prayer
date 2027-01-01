// The layers a place outside is painted on, and the small pictures they are made of. A layer slides as fast as its depth
// says, all round you or behind a window in the wall, and everything on it is painted in the air of the hour.

import React, { createContext, useContext } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { G, Rect } from 'react-native-svg';

import { Bit, Slab, Slide, type Camera } from './camera';
import { STAGE } from './space';
import { blend } from './tone';

/** How fast each layer slides (the back wall of the room is 0.66, the front of the floor 1). */
export const SKY = 0.4;
export const FAR = 0.48;
export const NEAR = 0.56;

/** The air of the hour, and how much of it lies between you and the land (tone.ts). */
type Air = readonly [string, number] | null;
/**
 * What of a layer can be seen from here, in its own units. `air`: the hour, mixed into every colour in it. `flat`: all of
 * it goes into one small picture (PlaceThumb).
 */
export const Seen = createContext<{ px: number; from: number; to: number; air?: Air; flat?: boolean }>({ px: 1, from: -400, to: 400 });

const mixed = new Map<string, string>();
/** A colour in the air of the hour. */
function dim(color: string, [air, k]: readonly [string, number]): string {
  const key = `${color}${air}${k}`;
  let c = mixed.get(key);
  if (!c) mixed.set(key, (c = blend(color, air, k)));
  return c;
}
type Painted = { fill?: unknown; stroke?: unknown; children?: React.ReactNode };
const HEX = /^#[0-9a-f]{6}$/i;
/** Shapes painted in daylight, as they look at another hour: the same shapes, every colour mixed with the air. */
function inHour(shapes: React.ReactNode, air: Air | undefined): React.ReactNode {
  if (!air) return shapes;
  return React.Children.map(shapes, shape => {
    if (!React.isValidElement<Painted>(shape)) return shape;
    const { fill, stroke, children } = shape.props;
    const next: Painted = {};
    if (typeof fill === 'string' && HEX.test(fill)) next.fill = dim(fill, air);
    if (typeof stroke === 'string' && HEX.test(stroke)) next.stroke = dim(stroke, air);
    if (children) next.children = inHour(children, air);
    return React.cloneElement(shape, next);
  });
}

/** The window the place is seen through, in the back wall: its middle (x across the wall, y up from the floor) and its size, in room units. */
export type Opening = { x: number; y: number; w: number; h: number };

export function Layer({ f, at, air, cam, view, children }: Camera & { f: number; at?: Opening; air?: Air; children: React.ReactNode }) {
  const { px } = view;
  if (!at) {
    return (
      <Seen.Provider value={{ px, from: -410, to: 410, air }}>
        <Slide f={f} cam={cam} view={view}>{children}</Slide>
      </Seen.Provider>
    );
  }
  return <Behind f={f} at={at} air={air} cam={cam} view={view}>{children}</Behind>;
}

/** A layer behind a window: it slides against the wall it is in, and only the part that can come past is painted. */
function Behind({ f, at, air, cam, view, children }: Camera & { f: number; at: Opening; air?: Air; children: React.ReactNode }) {
  const { px } = view;
  const { far } = STAGE;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (cam.get() * (far - f) - at.x * far) * px }] }));
  // you can look from -CAM to CAM; the part of the layer that passes behind the opening
  const CAM = STAGE.w / 2 - Math.min(195, view.w / 2 / px) + 10;
  const half = (at.w / 2) * far + CAM * (far - f) + 2;
  return (
    <Seen.Provider value={{ px, from: at.x * far - half, to: at.x * far + half, air }}>
      <Animated.View pointerEvents="none" style={[styles.pin, { left: (at.w / 2) * far * px, top: -(STAGE.backY - (at.y + at.h / 2) * far) * px }, style]}>{children}</Animated.View>
    </Seen.Provider>
  );
}

/** One small thing in a layer, in its own box. Left out when the window cannot show it. */
export function B({ x, y, w, h, coarse, children }: { x: number; y: number; w: number; h: number; coarse?: number; children: React.ReactNode }) {
  const { px, from, to, air, flat } = useContext(Seen);
  const l = Math.max(x, from);
  const r = Math.min(x + w, to);
  if (r - l <= 1) return null;
  return flat ? <G>{inHour(children, air)}</G> : <Bit px={px} x={l} y={y} w={r - l} h={h} coarse={coarse}>{inHour(children, air)}</Bit>;
}
/** Something that goes right across. */
export const Band = ({ y, h, coarse = 1.5, children }: { y: number; h: number; coarse?: number; children: React.ReactNode }) => <B x={-410} y={y} w={820} h={h} coarse={coarse}>{children}</B>;
/** A flat piece of colour. */
export function S({ x = -410, y, w = 820, h, color, r, o }: { x?: number; y: number; w?: number; h: number; color: string; r?: number; o?: number }) {
  const { px, from, to, air, flat } = useContext(Seen);
  if (x > to || x + w < from) return null;
  const c = air ? dim(color, air) : color;
  return flat ? <Rect x={x} y={y} width={w} height={h} rx={r} fill={c} opacity={o} /> : <Slab px={px} x={x} y={y} w={w} h={h} color={c} r={r} o={o} />;
}
/** A thing drawn around (0, 0), its foot, put down at (x, y). `box` is what it covers: left, top, right, foot. */
export function Put({ x, y, s = 1, flip, box, children }: { x: number; y: number; s?: number; flip?: boolean; box: readonly [number, number, number, number]; children: React.ReactNode }) {
  const [l, t, r, b] = flip ? [-box[2], box[1], -box[0], box[3]] : box;
  return (
    <B x={x + l * s} y={y + t * s} w={(r - l) * s} h={(b - t) * s}>
      <G transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>{children}</G>
    </B>
  );
}

const styles = StyleSheet.create({ pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] } });
