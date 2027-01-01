// The table, with a checked cloth on it and the pals along its far side. The game's own page sets it with food; while
// a dish is being chosen it is set with a plate for each person, and their cards arrive on it face down.

import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Ellipse, G, Path, Rect } from 'react-native-svg';

import { keyframe, useLoop, useMotionEnabled } from '@/components/pets/anim';
import { Pet, type PetId } from '@/components/pets/registry';
import { softHaptic } from '@/components/saint/authHaptics';
import { EASE_OUT, SPRING_LAND } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';

import { arcOver, HOP, NEXT } from '../motion';
import { TINTS } from '../party/types';
import { CHAIR, cutCloth, FLAT, headOf, layTable, type Place, type Seat, type Setting } from './cloth';

/** Somebody at the table: their pal, and their place in TINTS. Their chair stays when they have gone. */
export type Guest = { id: string; pal: string; tint: number; gone?: boolean };

export const tintOf = (tint: number): string => (TINTS[tint] ?? TINTS[0]).color;

/** The cloth's colors by day, and by lamplight on the dark themes. */
export const linen = (dark: boolean) =>
  dark
    ? { cloth: '#EADCC8', check: '#B4527A', shade: '#1B1430', line: '#FFF6E6', wood: '#7A5330' }
    : { cloth: '#FFF7EA', check: '#C2607E', shade: '#6B2A42', line: '#FFFFFF', wood: '#A8743A' };

/** How long a card waits before it is thrown: yours until the table has come up, and of several at once each a little longer. */
const waitFor = (i: number, mine: boolean): number => (mine ? 120 : i * NEXT);

export function Table({
  width,
  guests,
  laid,
  me,
  food,
  over,
}: {
  width: number;
  /** From left to right. */
  guests: readonly Guest[];
  /** Who has laid their card. Left out, there are no plates. */
  laid?: readonly string[];
  /**
   * Your own id. Your card comes from your hand, and everybody else's from their pal. And of all the pals only yours
   * blinks and breathes: the rest sit still, which saves the phone a lot of drawing.
   */
  me?: string;
  /** What else is on the table, drawn on the same board as the cloth. */
  food?: (set: Setting) => React.ReactNode;
  /** What moves above it. */
  over?: (set: Setting) => React.ReactNode;
}) {
  const { theme } = useTheme();
  const c = linen(theme.isDark);
  const pals = guests.map(g => g.pal).join(' ');
  const set = useMemo(() => layTable(width, pals.split(' ')), [width, pals]);
  const cloth = useMemo(() => cutCloth(set), [set]);
  const { cx, cy, rx, ry, drop, check } = set;
  const floor = cy + ry + drop + check * 0.85;
  return (
    <View style={{ width, height: set.height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width={width} height={set.height} style={StyleSheet.absoluteFill}>
        {guests.map((g, i) => (
          <Chair key={g.id} seat={set.seats[i]} color={tintOf(g.tint)} />
        ))}
      </Svg>
      {guests.map((g, i) =>
        g.gone ? null : (
          <Sitter key={g.id} seat={set.seats[i]} pal={g.pal} mine={g.id === me} glad={!!laid?.includes(g.id)} wait={waitFor(i, g.id === me) + HOP.duration} />
        ),
      )}
      <Svg width={width} height={set.height} style={[StyleSheet.absoluteFill, { zIndex: 1000 }]} pointerEvents="none">
        <Ellipse cx={cx} cy={floor} rx={rx * 0.66} ry={ry * 0.2} fill={theme.isDark ? '#000000' : c.shade} opacity={theme.isDark ? 0.3 : 0.12} />
        {[-1, 1].map(side => (
          <Path key={side} d={`M${cx + side * rx * 0.5 - 5} ${cy + ry} h10 L${cx + side * rx * 0.52 + 3} ${floor + 1} h-6 Z`} fill={mixColors(c.wood, '#000000', 0.18)} />
        ))}
        <Path d={cloth.skirt} fill={c.cloth} />
        <Path d={cloth.skirtDown} fill={c.check} opacity={0.42} />
        <Path d={cloth.skirtAcross} fill={c.check} opacity={0.42} />
        <Path d={cloth.skirt} fill={c.shade} opacity={0.12} />
        <Path d={cloth.folds} fill={c.shade} opacity={0.1} />
        <Path d={cloth.top} fill={c.cloth} />
        <Path d={cloth.topDown} fill={c.check} opacity={0.42} />
        <Path d={cloth.topAcross} fill={c.check} opacity={0.42} />
        <Path d={cloth.edge} stroke={c.line} strokeWidth={1.6} strokeOpacity={0.75} fill="none" />
        {laid ? guests.map((g, i) => <Plate key={g.id} at={set.places[i]} color={tintOf(g.tint)} />) : null}
        {food?.(set)}
      </Svg>
      {laid ? (
        <View style={[StyleSheet.absoluteFill, { zIndex: 1001 }]} pointerEvents="none">
          {guests.map((g, i) => (
            <LaidCard key={g.id} at={set.places[i]} seat={set.seats[i]} down={laid.includes(g.id)} mine={g.id === me} wait={waitFor(i, g.id === me)} below={set.height} />
          ))}
        </View>
      ) : null}
      {over ? <View style={[StyleSheet.absoluteFill, { zIndex: 1002 }]} pointerEvents="none">{over(set)}</View> : null}
    </View>
  );
}

/**
 * Steam off a hot dish at (x, y): three wisps, one after another. Each rises twice more, and then hangs where it can be
 * seen best: a page that is only being looked at must not keep the phone busy.
 */
export function Steam({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <>
      {[-14, 2, 17].map((dx, i) => (
        <Wisp key={dx} x={x + dx * s} y={y - (i === 1 ? 8 * s : 0)} s={s} delay={i * 1150} />
      ))}
    </>
  );
}
const RISE = 3450;
/** How far a wisp has risen when it can be seen best. */
const SEEN = 0.3;
function Wisp({ x, y, s, delay }: { x: number; y: number; s: number; delay: number }) {
  const [rising, setRising] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setRising(false), delay + RISE * (2 + SEEN));
    return () => clearTimeout(t);
  }, [delay]);
  const p = useLoop(RISE, delay, useMotionEnabled(rising), SEEN);
  const style = useAnimatedStyle(() => ({ opacity: keyframe(p.get(), [0, 0.3, 1], [0, 0.9, 0]), transform: [{ translateY: keyframe(p.get(), [0, 1], [6, -10]) }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - 8 * s, top: y - 24 * s }, style]}>
      <Svg width={16 * s} height={24 * s} viewBox="0 0 16 24">
        <Path d="M8 22 C2 17 14 13 8 8 C5.500 5.800 6 4 7.500 2" stroke="#E6D3BE" strokeWidth={3.4} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** A round-backed chair in the person's own color: how you tell the blue lamb from the green one. */
function Chair({ seat, color }: { seat: Seat; color: string }) {
  const { x, top, size } = seat;
  const tall = (size * 260) / 240;
  const w = size * CHAIR;
  const up = top + tall * 0.3;
  const down = top + tall * 0.95;
  return (
    <G>
      <Rect x={x - w / 2} y={up} width={w} height={down - up} rx={w * 0.34} fill={mixColors(color, '#000000', 0.2)} />
      <Rect x={x - w / 2 + 3.5} y={up + 3.5} width={w - 7} height={down - up} rx={w * 0.3} fill={color} />
    </G>
  );
}

/**
 * Somebody by themselves, in front of the back of their chair: the pal as it is seen at the table, in a small square.
 * Say who it is in words next to it.
 */
export function Portrait({ pal, tint, size }: { pal: string; tint: number; size: number }) {
  const color = tintOf(tint);
  const head = headOf(pal);
  // as large as it can be drawn with its head and its feet both inside
  const tall = size / (0.98 - head);
  const wide = (tall * 240) / 260;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: color, borderWidth: 2.5, borderColor: mixColors(color, '#000000', 0.2), overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: (size - wide) / 2 - 2.5, top: -tall * head - 2.5 }}>
        <Pet id={pal as PetId} stage={1} size={wide} animated={false} />
      </View>
    </View>
  );
}

function Plate({ at, color }: { at: Place; color: string }) {
  const rx = at.width * 0.78;
  const ry = rx * 0.46;
  return (
    <G>
      <Ellipse cx={at.x} cy={at.y + 2} rx={rx} ry={ry} fill="#5A2338" opacity={0.22} />
      <Ellipse cx={at.x} cy={at.y} rx={rx} ry={ry} fill={color} />
      <Ellipse cx={at.x} cy={at.y} rx={rx * 0.78} ry={ry * 0.74} fill="#FFFBF2" />
    </G>
  );
}

/** A pal at the table. It hops because its card has come down on its plate, `wait` after it was thrown. */
function Sitter({ seat, pal, mine, glad, wait }: { seat: Seat; pal: string; mine: boolean; glad: boolean; wait: number }) {
  const reduce = useReducedMotion();
  // (those whose cards were down before you sat down have had their hop)
  const [had] = useState(glad && !mine);
  // (as it was at first: when somebody leaves and the others move up, nobody has a reason to hop)
  const [until] = useState(wait);
  const y = useSharedValue(0);
  useEffect(() => {
    if (!glad || had || reduce) return;
    y.set(withDelay(until, withSequence(withTiming(-12, { duration: 200, easing: EASE_OUT }), withSpring(0, SPRING_LAND))));
  }, [glad, had, reduce, until, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: seat.x - seat.size / 2, top: seat.top, zIndex: seat.near }, style]}>
      <Pet id={pal as PetId} stage={1} size={seat.size} animated={mine} />
    </Animated.View>
  );
}

/** The back of a card, with a heart on it. It fills the box it is in. */
export function CardBack({ heart, edge = 2, radius = 6 }: { heart: number; edge?: number; radius?: number }) {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1, borderRadius: radius, backgroundColor: linen(theme.isDark).cloth, padding: edge }}>
      <View style={{ flex: 1, borderRadius: Math.max(0, radius - edge), backgroundColor: '#A54B68', alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={heart} height={heart} viewBox="0 0 24 24">
          <Path d="M12 21 C5 15 2 11.5 2 8.5 A5 5 0 0 1 12 6 A5 5 0 0 1 22 8.5 C22 11.5 19 15 12 21 Z" fill="#F1C0CC" />
        </Svg>
      </View>
    </View>
  );
}

/** A card in the air, on its way to its plate: it comes down on it from above. Yours comes from your hand, at the foot of the screen. */
function LaidCard({ at, seat, down, mine, wait, below }: { at: Place; seat: Seat; down: boolean; mine: boolean; wait: number; below: number }) {
  const reduce = useReducedMotion();
  // what was on the table when you sat down is simply there
  const [there] = useState(down && !mine);
  const [until] = useState(wait);
  const p = useSharedValue(there ? 1 : 0);
  useEffect(() => {
    if (!down) p.set(0);
    else p.set(reduce || there ? 1 : withDelay(until, withTiming(1, HOP)));
  }, [down, reduce, there, until, p]);
  // you feel your own card land
  useEffect(() => {
    if (!down || !mine) return;
    const t = setTimeout(softHaptic, reduce ? 0 : until + HOP.duration);
    return () => clearTimeout(t);
  }, [down, mine, reduce, until]);
  const from = mine ? { x: at.x, y: below + 40, scale: 2.2 } : { x: seat.x, y: seat.near - seat.size * 0.2, scale: 0.5 };
  const dx = from.x - at.x;
  const dy = from.y - at.y;
  const over = 4 * arcOver(dy, 18);
  const { scale } = from;
  const { turn } = at;
  const style = useAnimatedStyle(() => {
    const k = p.get();
    const away = 1 - k;
    return {
      opacity: Math.min(1, k * 4),
      transform: [{ translateX: dx * away }, { translateY: dy * away - over * k * away }, { scale: 1 + (scale - 1) * away }, { scaleY: 1 - (1 - FLAT) * k }, { rotate: `${turn * k}deg` }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: at.x - at.width / 2, top: at.y - at.height / 2 - 2, width: at.width, height: at.height }, style]}>
      <CardBack heart={at.width * 0.44} />
    </Animated.View>
  );
}
