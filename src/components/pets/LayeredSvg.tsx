import React, { useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Image, Line, Path, Polygon, Polyline, Rect, type SvgProps, Text, Use } from 'react-native-svg';

import { SmoothMotion, keyframe, linearKeyframe, stillStretches, useLoop, useMotionEnabled, type Pace } from './anim';
import { OnItsGround, PetMotion } from './petMotion';
import { markShapes, open, parked, splitDrawing, usesDefs, viewBoxMatrix, type Box, type Layer } from './svgSplit';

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
 * and animates inside its own small Svg. With motion off (thumbnails, Reduce Motion) nothing in it is set up to move:
 * it is a plain drawing in its resting pose, no bigger than what is drawn.
 */
export function LayeredSvg({ children, ...rest }: Props) {
  const grounded = useContext(OnItsGround);
  const props: Props = { ...rest, children: useMemo(() => (grounded ? open(children, true) : children), [grounded, children]) };
  const moving = useContext(PetMotion);
  const still = useReducedMotion();
  // Once it has moved it stays cut up. Told to hold still for a moment (the nook behind the decorator), it only stops
  // its clock, instead of being taken apart and painted all over again on the way there and on the way back.
  const [cut, setCut] = useState(false);
  if (moving && !cut) setCut(true);
  const { width: w, height: h } = props;
  if (!CUT_UP) return <Whole {...props} />;
  if (still || !(moving || cut)) return typeof w === 'number' && typeof h === 'number' && w * h > BIG ? <Cropped {...props} w={w} h={h} /> : <Parked {...props} />;
  if (typeof w === 'number' && typeof h === 'number') return <Layered {...props} w={w} h={h} />;
  return <Measured {...props} />;
}

function Whole({ viewBox, width, height, slice, style, children, ...rest }: Props) {
  return (
    <Svg viewBox={viewBox} width={width} height={height} preserveAspectRatio={slice ? 'xMidYMid slice' : undefined} style={style} {...rest}>
      {children}
    </Svg>
  );
}

/** A drawing that holds still, without the clocks and animated parts its loops would bring along. */
function Parked({ children, ...props }: Props) {
  const still = useMemo(() => parked(children), [children]);
  return <Whole {...props}>{still}</Whole>;
}

/** From here on a still drawing is worth cutting down to what is drawn (about 200 x 200 dp, 1.4 MB on a 3x phone). */
const BIG = 40000;
/** A big one: a piece of decor is drawn on a frame the size of the nook, and a picture takes memory for all of it. */
function Cropped({ children, ...props }: Props & { w: number; h: number }) {
  const still = useMemo(() => parked(children), [children]);
  return <Layered {...props}>{still}</Layered>;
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

/* ------------------------------ the layers ------------------------------ */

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
      case 'window': {
        const { x, y, w, h } = layer.box;
        return (
          <View key={layer.key} pointerEvents="none" style={{ position: 'absolute', left: x, top: y, width: w, height: h, borderRadius: layer.radius, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: -x, top: -y, width: frame.w, height: frame.h }}>
              <Layers list={layer.layers} {...frame} />
            </View>
          </View>
        );
      }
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

/**
 * A picture that hangs far out of its frame (the rays that turn behind everything) is painted at half size and shown
 * twice as large: a quarter of the memory, and the largest one is 54 MB on a 3x phone otherwise.
 */
const COARSE: ViewStyle = { transform: [{ scale: 2 }], transformOrigin: [0, 0, 0] };

function Picture({ layer, defs, w, h }: Frame & { layer: Extract<Layer, { kind: 'still' | 'live' }> }) {
  const box = snapped(layer.box, layer.free, w, h);
  if (!box) return null;
  const coarse = box.w * box.h > 3 * w * h;
  return (
    <Svg
      pointerEvents="none"
      width={coarse ? box.w / 2 : box.w}
      height={coarse ? box.h / 2 : box.h}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      style={[{ position: 'absolute', left: box.x, top: box.y }, coarse && COARSE]}>
      {defs.length && (layer.kind === 'live' || usesDefs(layer.nodes)) ? defs.map((d, i) => React.cloneElement(d, { key: i })) : null}
      {layer.nodes}
    </Svg>
  );
}

// Phones give every moving view a picture of its own. A browser only does if it's told to (the web preview).
const OWN_LAYER = Platform.OS === 'web' ? ({ willChange: 'transform, opacity' } as unknown as ViewStyle) : null;

type MoveLayer = Extract<Layer, { kind: 'move' }>;
/** What a loop changes, ready to be read off on every tick. */
function tracksOf({ mover: { preset }, lin, turn }: MoveLayer) {
  const track = (key: string, usual: number) =>
    preset.poses.some(pose => pose[key] !== undefined) ? preset.poses.map(pose => pose[key] ?? usual) : null;
  return {
    o: track('o', 1), tx: track('tx', 0), ty: track('ty', 0), rot: track('rot', 0), s: track('s', 1), sx: track('sx', 1), sy: track('sy', 1),
    stops: preset.stops, linear: !!preset.linear, lin, turn,
  };
}

type Pose = { opacity?: number; transform?: ({ translateX: number } | { translateY: number } | { rotate: string } | { scaleX: number } | { scaleY: number })[] };
/** Only what the loop really changes: each thing named here is handed to the phone again on every tick. */
function poseAt(tracks: ReturnType<typeof tracksOf>, at: number): Pose {
  'worklet';
  const { stops, lin } = tracks;
  const read = (vals: number[] | null, usual: number) => (vals ? (tracks.linear ? linearKeyframe(at, stops, vals) : keyframe(at, stops, vals)) : usual);
  const out: Pose = {};
  if (tracks.o) out.opacity = read(tracks.o, 1);
  const transform: NonNullable<Pose['transform']> = [];
  if (tracks.tx || tracks.ty) {
    const x = read(tracks.tx, 0);
    const y = read(tracks.ty, 0);
    transform.push({ translateX: lin[0] * x + lin[2] * y }, { translateY: lin[1] * x + lin[3] * y });
  }
  if (tracks.rot) transform.push({ rotate: `${tracks.turn * read(tracks.rot, 0)}deg` });
  if (tracks.s || tracks.sx || tracks.sy) {
    const s = read(tracks.s, 1);
    transform.push({ scaleX: read(tracks.sx, s) }, { scaleY: read(tracks.sy, s) });
  }
  if (transform.length) out.transform = transform;
  return out;
}

/** A breath, a twinkle, a glow: what 15 moves a second are enough for is not moved 30 or 60 times (pace, in svgSplit.ts). */
const enough = (hz: number, smooth: boolean): Pace => (hz <= 15 ? 15 : hz <= 30 || !smooth ? 30 : 60);

/** One loop and the views it moves: usually one, or several that turn in step about points of their own. */
function Moving({ layer, ...frame }: Frame & { layer: MoveLayer }) {
  const { mover: { preset, dur, delay }, hz = Infinity } = layer;
  const tracks = useMemo(() => tracksOf(layer), [layer]);
  // A blink or a flick of an ear is still for most of its round, and then its view isn't touched.
  const still = useMemo(() => stillStretches(preset), [preset]);
  const p = useLoop(dur ?? preset.dur, delay, useMotionEnabled(useContext(PetMotion)), preset.rest, enough(hz, useContext(SmoothMotion)), still);
  const style = useAnimatedStyle(() => poseAt(tracks, p.get()));
  // Numbers, not text: rounding can leave an origin of 1.4e-14, which React Native misreads in a string and crashes on.
  return [layer, ...(layer.twins ?? [])].map(({ key, origin, layers }) => (
    <Animated.View key={key} pointerEvents="none" style={[StyleSheet.absoluteFill, OWN_LAYER, { transformOrigin: [origin[0], origin[1], 0] }, style]}>
      <Layers list={layers} {...frame} />
    </Animated.View>
  ));
}
