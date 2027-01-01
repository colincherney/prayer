// One thing standing in the room: where it is drawn, how it follows when you look around, how it rises when it is picked
// up and glides when it is moved for you. One moving view a thing, and it only moves while you look around or carry.

import React, { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent, type AccessibilityActionInfo } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';

import { SPRING_LAND } from '@/components/saint/motion';

import { Lean } from './camera';
import type { Carry } from './hand';
import { Mark, Shadow } from './light';
import { PAL_KEY, type Shape } from './model';
import type { PalBody } from './PalInRoom';
import { above, drawnAt, PieceDrawing } from './Piece';
import { scaleAt, STAGE, type View as RoomView } from './space';
import { Cord } from './stage';

type Props = {
  id: string;
  shape: Shape;
  /** Its pose in the picture (model.ts). */
  X: number;
  Y: number;
  s: number;
  dx: number;
  dy: number;
  /** Its place from the back to the front. */
  order: number;
  view: RoomView;
  cam: SharedValue<number>;
  carry?: Carry;
  /** Part of what the finger carries now, and how far it is from the foot of that, in units. */
  carried?: boolean;
  ox?: number;
  oy?: number;
  /** Taken up, waiting for the finger. */
  up?: boolean;
  lit: boolean;
  dark: boolean;
  /** How long its cord is, for what hangs from the beam, or from the rail outside (from the middle of the thing up). */
  cord?: number;
  web?: 1 | 2 | 3 | 4;
  /** Only the part of it that comes in front of whoever lies in it. */
  over?: boolean;
  reduce: boolean;
  /** What it is and where, for somebody who listens, and what they can do with it. */
  label?: string;
  hint?: string;
  actions?: readonly AccessibilityActionInfo[];
  onAct?: (key: string, action: string) => void;
  /** The light it carries with it while it is in the hand, where its flame is. */
  halo?: React.ReactNode;
  /** Somebody who walks about by themselves: where they are now. */
  body?: PalBody;
  /** Something else than a piece from the drawers: the pal, the window on the place outside. Around (0, 0), in points. */
  children?: React.ReactNode;
};

/** How far a thing that is taken up rises, in units. */
const UP = 14;
const GLIDE = { duration: 320, easing: Easing.inOut(Easing.quad) };

export const ThingView = memo(function ThingView({ id, shape, X, Y, s, dx, dy, order, view, cam, carry, carried, ox = 0, oy = 0, up, lit, dark, cord = 0, web, over, reduce, label, hint, actions, onAct, halo, body, children }: Props) {
  const { px, top, w: wide } = view;
  const drawn = drawnAt(shape.place);
  const was = useRef({ X, Y, s, dx, dy, carried: !!carried });
  const from = useSharedValue({ X, Y, s, dx, dy });
  const to = useSharedValue({ X, Y, s, dx, dy });
  const way = useSharedValue(1);
  // (before the style below, so that the new place is known before the finger lets go of it)
  useEffect(() => {
    const before = was.current;
    was.current = { X, Y, s, dx, dy, carried: !!carried };
    if (before.X === X && before.Y === Y && before.s === s && before.dx === dx && before.dy === dy) return;
    const next = { X, Y, s, dx, dy };
    if (before.carried || reduce) {
      from.set(next);
      to.set(next);
      way.set(1);
      return;
    }
    from.set({ X: before.X, Y: before.Y, s: before.s, dx: before.dx, dy: before.dy });
    to.set(next);
    way.set(0);
    way.set(withTiming(1, GLIDE));
  }, [X, Y, s, dx, dy, carried, reduce, from, to, way]);

  const style = useAnimatedStyle(() => {
    if (carried && carry) {
      const k = carry.s.get() * px;
      return { transform: [{ translateX: carry.x.get() + ox * k }, { translateY: carry.y.get() - oy * k }, { scale: carry.s.get() / drawn }] };
    }
    if (body) {
      const z = body.z.get();
      const small = scaleAt(z);
      const k = small * px;
      return { transform: [{ translateX: wide / 2 + (body.x.get() - cam.get()) * k }, { translateY: top + (STAGE.backY + z) * px - body.up.get() * k }, { scale: small / drawn }] };
    }
    const t = way.get();
    const a = from.get();
    const b = to.get();
    const mid = (p: number, q: number) => p + (q - p) * t;
    const size = mid(a.s, b.s);
    const k = size * px;
    return {
      transform: [
        { translateX: wide / 2 + (mid(a.X, b.X) - cam.get() + mid(a.dx, b.dx)) * k },
        { translateY: top + mid(a.Y, b.Y) * px - mid(a.dy, b.dy) * k },
        { scale: size / drawn },
      ],
    };
  });

  const lift = useSharedValue(0);
  useEffect(() => {
    const high = up && !carried ? 1 : 0;
    lift.set(reduce ? high : high ? withSpring(1, SPRING_LAND) : withTiming(0, { duration: 160 }));
  }, [up, carried, reduce, lift]);
  const raised = useAnimatedStyle(() => ({ transform: [{ translateY: -UP * drawn * px * lift.get() }] }));
  const under = useAnimatedStyle(() => ({ opacity: 1 - 0.45 * lift.get(), transform: [{ scale: 1 - 0.13 * lift.get() }] }));
  const ring = useAnimatedStyle(() => ({ opacity: lift.get() }));
  // (the ring is only there while it is needed, and a moment longer, to fade)
  const [ringed, setRinged] = useState(false);
  if (up && !carried && !ringed) setRinged(true);
  useEffect(() => {
    if (!ringed || (up && !carried)) return;
    const timer = setTimeout(() => setRinged(false), 220);
    return () => clearTimeout(timer);
  }, [ringed, up, carried]);

  const unit = drawn * px;
  const art = children ?? <PieceDrawing id={id} shape={shape} lit={lit} px={unit} web={web} over={over} />;
  return (
    <Animated.View style={[styles.pin, { zIndex: order }, style]}>
      {shape.place === 'ground' && !carried && !over && id !== PAL_KEY ? (
        <Animated.View style={[styles.pin, under]}><Shadow w={shape.foot * unit} d={shape.d * unit} dark={dark} /></Animated.View>
      ) : null}
      {ringed && !over ? (
        <Animated.View pointerEvents="none" style={[styles.pin, ring]}><Mark place={shape.place} w={(shape.place === 'ground' ? shape.foot : shape.w) * unit} h={shape.h * unit} d={shape.d * unit} /></Animated.View>
      ) : null}
      <Animated.View style={[styles.pin, raised]}>
        {cord > 0 ? <Cords shape={shape} long={cord} px={unit} /> : null}
        {shape.place === 'flat' ? <Leaning X={X} cam={cam} carry={carried ? carry : undefined}>{art}</Leaning> : art}
        {halo}
        {label ? (
          <View
            accessible
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={hint}
            accessibilityState={{ selected: !!up }}
            accessibilityActions={actions}
            onAccessibilityAction={onAct ? (e: AccessibilityActionEvent) => onAct(id, e.nativeEvent.actionName) : undefined}
            style={{ position: 'absolute', left: (-shape.w / 2) * unit, top: -above(shape) * unit, width: shape.w * unit, height: shape.h * unit }}
          />
        ) : null}
      </Animated.View>
    </Animated.View>
  );
});

/** A thing under the beam hangs on one cord. On the rail outside a wide one hangs on two. */
function Cords({ shape: { place, w, h }, long, px }: { shape: Shape; long: number; px: number }) {
  if (place !== 'wall') return <Cord long={long} px={px} />;
  const from = h / 2 - 4;
  return (w > 140 ? [-w * 0.32, w * 0.32] : [0]).map(x => <Cord key={x} x={x} from={from} long={long - from} px={px} />);
}

/** What lies on the floor leans with the boards. */
function Leaning({ X, cam, carry, children }: { X: number; cam: SharedValue<number>; carry?: Carry; children: React.ReactNode }) {
  const away = useDerivedValue(() => (carry?.spot.get()?.X ?? X) - cam.get());
  return <Lean away={away}>{children}</Lean>;
}

const styles = StyleSheet.create({
  pin: { position: 'absolute', left: 0, top: 0, width: 1, height: 1, transformOrigin: [0, 0, 0] },
});
