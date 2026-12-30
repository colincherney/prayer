import React, { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Image, Line, Path, Polygon, Polyline, Rect, type SvgProps, Text, Use } from 'react-native-svg';

import { keyframe, linearKeyframe, useLoop, useMotionEnabled } from './anim';
import { PetMotion } from './petMotion';
import { markShapes, splitDrawing, usesDefs, viewBoxMatrix, type Box, type Layer } from './svgSplit';

markShapes({ Circle, Defs, Ellipse, G, Image, Line, Path, Polygon, Polyline, Rect, Text, Use });

/** Set to false and every illustration is one ordinary Svg again, as before 2026-12-30 (to compare on a real phone). */
const CUT_UP: boolean = true;

type Props = Pick<SvgProps, 'accessibilityLabel' | 'accessibilityRole' | 'pointerEvents'> & {
  viewBox: string;
  /** In dp, or "100%" to fill the box it sits in. */
  width: number | '100%';
  height: number | '100%';
  /** Cover the frame and crop, like preserveAspectRatio="xMidYMid slice". Otherwise the drawing fits inside it. */
  slice?: boolean;
  style?: ViewStyle;
  children: React.ReactNode;
};

/**
 * An <Svg> for art with loops in it (Fx). It looks the same as an <Svg>, but each still part of the drawing is painted
 * once and each moving part becomes a view that the graphics chip slides, turns or fades. An ordinary <Svg> repaints
 * the whole drawing on every tick of any loop inside it, which was most of what the app did while just sitting there.
 *
 * Art components it should look inside must be marked with markArt (svgSplit.ts); anything it doesn't know still works
 * and animates inside its own small Svg. With motion off (thumbnails, Reduce Motion) it is one ordinary Svg, which
 * takes the least memory.
 */
export function LayeredSvg(props: Props) {
  const moving = useContext(PetMotion);
  const still = useReducedMotion();
  if (!CUT_UP || !moving || still) return <Whole {...props} />;
  if (typeof props.width === 'number' && typeof props.height === 'number') return <Layered {...props} w={props.width} h={props.height} />;
  return <Measured {...props} />;
}

function Whole({ viewBox, width, height, slice, style, children, ...rest }: Props) {
  return (
    <Svg viewBox={viewBox} width={width} height={height} preserveAspectRatio={slice ? 'xMidYMid slice' : undefined} style={style} {...rest}>
      {children}
    </Svg>
  );
}

/** Finds out how big "100%" is before the first frame is shown, so the art never pops in. */
function Measured(props: Props) {
  const box = useRef<React.ComponentRef<typeof View>>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const fit = (w: number, h: number) => {
    if (w > 0 && h > 0) setSize(prev => (prev && Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5 ? prev : { w, h }));
  };
  useLayoutEffect(() => {
    const at = (box.current as unknown as { getBoundingClientRect?: () => { width: number; height: number } } | null)?.getBoundingClientRect?.();
    if (at) fit(at.width, at.height);
  }, []);
  const onLayout = (e: LayoutChangeEvent) => fit(e.nativeEvent.layout.width, e.nativeEvent.layout.height);
  return (
    <View ref={box} onLayout={onLayout} style={[{ width: '100%', height: '100%' }, props.style]} pointerEvents={props.pointerEvents === 'none' ? 'none' : 'auto'}>
      {size ? <Layered {...props} style={undefined} w={size.w} h={size.h} /> : null}
    </View>
  );
}

function Layered({ w, h, viewBox, slice, style, children, accessibilityLabel, accessibilityRole, pointerEvents, ...rest }: Props & { w: number; h: number }) {
  const parts = useMemo(() => splitDrawing(children, viewBoxMatrix(viewBox, w, h, !!slice), w, h), [children, viewBox, w, h, slice]);
  if (!parts) {
    return (
      <Whole {...rest} viewBox={viewBox} slice={slice} style={style} accessibilityLabel={accessibilityLabel} accessibilityRole={accessibilityRole} pointerEvents={pointerEvents}>
        {children}
      </Whole>
    );
  }
  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      pointerEvents={pointerEvents === 'none' ? 'none' : 'auto'}
      style={[style, { width: w, height: h, overflow: 'hidden' }]}>
      <Layers list={parts.layers} defs={parts.defs} w={w} h={h} />
    </View>
  );
}

type Frame = { defs: React.ReactElement[]; w: number; h: number };

function Layers({ list, ...frame }: Frame & { list: Layer[] }) {
  return list.map(layer => {
    switch (layer.kind) {
      case 'move':
        return <Moving key={layer.key} layer={layer} {...frame} />;
      case 'fade':
        return (
          <View key={layer.key} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: layer.opacity }]}>
            <Layers list={layer.layers} {...frame} />
          </View>
        );
      default:
        return <Picture key={layer.key} layer={layer} {...frame} />;
    }
  });
}

/** Whole dp, with a little room for soft edges, so the picture lands on the phone's pixels and stays sharp. */
function snapped(box: Box | null, free: boolean, w: number, h: number): Box | null {
  let [x0, y0, x1, y1] = box ? [box.x - 1, box.y - 1, box.x + box.w + 1, box.y + box.h + 1] : [0, 0, w, h];
  if (!free || !box) {
    x0 = Math.max(x0, 0);
    y0 = Math.max(y0, 0);
    x1 = Math.min(x1, w);
    y1 = Math.min(y1, h);
  }
  x0 = Math.floor(x0);
  y0 = Math.floor(y0);
  const out = { x: x0, y: y0, w: Math.ceil(x1) - x0, h: Math.ceil(y1) - y0 };
  return out.w > 0 && out.h > 0 ? out : null;
}

function Picture({ layer, defs, w, h }: Frame & { layer: Extract<Layer, { kind: 'still' | 'live' }> }) {
  const box = snapped(layer.box, layer.free, w, h);
  if (!box) return null;
  return (
    <Svg
      pointerEvents="none"
      width={box.w}
      height={box.h}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      style={{ position: 'absolute', left: box.x, top: box.y }}>
      {defs.length && (layer.kind === 'live' || usesDefs(layer.nodes)) ? defs.map((d, i) => React.cloneElement(d, { key: i })) : null}
      {layer.nodes}
    </Svg>
  );
}

// Phones give every moving view a picture of its own. A browser only does if it's told to (the web preview).
const OWN_LAYER = Platform.OS === 'web' ? ({ willChange: 'transform, opacity' } as unknown as ViewStyle) : null;

function Moving({ layer, ...frame }: Frame & { layer: Extract<Layer, { kind: 'move' }> }) {
  const { mover, origin, lin, turn } = layer;
  const { preset } = mover;
  const enabled = useMotionEnabled(useContext(PetMotion));
  const p = useLoop(mover.dur ?? preset.dur, mover.delay, enabled, preset.rest);
  const { stops, linear } = preset;
  const tracks = useMemo(() => {
    const track = (key: string, rest: number) =>
      preset.poses.some(pose => pose[key] !== undefined) ? preset.poses.map(pose => pose[key] ?? rest) : null;
    return { o: track('o', 1), tx: track('tx', 0), ty: track('ty', 0), rot: track('rot', 0), s: track('s', 1), sx: track('sx', 1), sy: track('sy', 1) };
  }, [preset]);
  const style = useAnimatedStyle(() => {
    const at = p.get();
    const read = (vals: number[] | null, rest: number) => (vals ? (linear ? linearKeyframe(at, stops, vals) : keyframe(at, stops, vals)) : rest);
    const x = read(tracks.tx, 0);
    const y = read(tracks.ty, 0);
    const s = read(tracks.s, 1);
    return {
      opacity: read(tracks.o, 1),
      transform: [
        { translateX: lin[0] * x + lin[2] * y },
        { translateY: lin[1] * x + lin[3] * y },
        { rotate: `${turn * read(tracks.rot, 0)}deg` },
        { scaleX: read(tracks.sx, s) },
        { scaleY: read(tracks.sy, s) },
      ],
    };
  });
  // Numbers, not text: rounding can leave an origin of 1.4e-14, which React Native misreads in a string and crashes on.
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, OWN_LAYER, { transformOrigin: [origin[0], origin[1], 0] }, style]}>
      <Layers list={layer.layers} {...frame} />
    </Animated.View>
  );
}
