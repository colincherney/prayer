// The table in Four Baskets: the baskets at the top and the cloth with the loaves under them. Where each thing lies is
// worked out beforehand (fit.ts); here it gets there.
//
// When a basket is filled, things happen one after another, so that there is always one thing to watch: a low basket
// grows tall and pushes the cloth down, the four loaves hop in, and only then do the rows on the cloth close up. When
// it was the last one, all four baskets give a hop, one after another.

import React, { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { PressScale } from '@/components/saint/GroupKit';
import { DURATION, EASE_OUT, enterFade, SPRING_LAND, SPRING_SNAP } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { arcOver, EACH, HOP, LEAVE, NEXT, shakeHead } from '../motion';
import { BRIGHT, paintFor } from '../paint';
import type { Basket, BasketsItem } from '../types';
import { Button, GF } from '../ui';
import { Food, Front, Handle, LABEL_INK, Loaf } from './art';
import { type Label, type Plan, type Seat, seatsFor, spotsFor, TOOLS, toolsFor } from './fit';
import { LINE } from './letters';
import { basketOf, easier, wordAt } from './rules';
import { clothOn, fullOn, type Table } from './table';
import { spoken } from './words';

/** A basket growing tall, and everything below it making way. */
const GROW = { duration: 220, easing: EASE_OUT };
/** When the first loaf sets off. */
const FIRST = 40;
/** From the moment the basket is chosen until the last of its four loaves is in. */
export const LAST_IN = FIRST + 3 * NEXT + HOP.duration;
/** When the rows close up: the last loaf has just left. */
const TIDY = FIRST + 3 * NEXT + 110;
/** How high above its landing place a loaf goes before it drops, and how deep behind the rim it ends. */
const OVER = 34;
const DEEP = 14;
/** How long a loaf shakes its head before it drops back on the cloth. */
const SHAKE = 275;
/** How far a picked loaf is lifted. */
const UP = 7;

/**
 * A number that glides to each new value. `late` has it wait first, and `via` is where it is pushed to in the meantime.
 * With Reduce Motion on it is simply there.
 */
function useGlide(to: number, still: boolean, late = 0, via?: number) {
  const v = useSharedValue(to);
  useEffect(() => {
    if (still) v.set(to);
    else if (!late) v.set(withSpring(to, SPRING_SNAP));
    else if (via === undefined) v.set(withDelay(late, withSpring(to, SPRING_SNAP)));
    else v.set(withSequence(withTiming(via, GROW), withDelay(late - GROW.duration, withSpring(to, SPRING_SNAP))));
  }, [to, still, late, via, v]);
  return v;
}

/** A number that is pushed along by a growing basket. */
function usePush(to: number, still: boolean) {
  const v = useSharedValue(to);
  useEffect(() => {
    v.set(still ? to : withTiming(to, GROW));
  }, [to, still, v]);
  return v;
}

/* ------------------------------ a loaf on the cloth ------------------------------ */

type TileProps = Omit<Seat, 'lines'> & {
  at: number;
  word: string;
  lines: string;
  h: number;
  picked: boolean;
  /** Goes up each time this loaf has to shake its head. 0 when it need not. */
  shake: number;
  /** Its place in the line when the loaves are first laid out. */
  turn: number;
  still: boolean;
  /** After a basket has been filled: how long to wait before closing up, and where the cloth has carried it by then. */
  late: number;
  via?: number;
  onTap: (at: number) => void;
};

/** One word. It is drawn again only when something about it has changed, not at every tap on the cloth. */
const Tile = memo(function Tile({ at, word, lines, x, y, w, h, size, picked, shake, turn, still, late, via, onTap }: TileProps) {
  const { theme } = useTheme();
  const left = useGlide(x, still, late);
  const top = useGlide(y, still, late, via);
  const wide = useGlide(w, still, late);
  const up = useSharedValue(picked ? 1 : 0);
  const sway = useSharedValue(0);
  useEffect(() => {
    if (shake && !still) sway.set(shakeHead(1));
  }, [shake, still, sway]);
  useEffect(() => {
    const to = picked ? 1 : 0;
    if (still) up.set(to);
    else if (shake && !picked) up.set(withDelay(SHAKE, withSpring(to, SPRING_LAND)));
    else up.set(withSpring(to, SPRING_LAND));
  }, [picked, shake, still, up]);

  const place = useAnimatedStyle(() => ({ width: wide.get(), transform: [{ translateX: left.get() }, { translateY: top.get() }] }));
  const body = useAnimatedStyle(() => ({ transform: [{ translateX: sway.get() * 6 }, { translateY: up.get() * -UP }, { rotate: `${sway.get() * 3}deg` }] }));
  const shade = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, up.get())) }));
  return (
    <Animated.View entering={FadeIn.duration(DURATION.enter).delay(turn * 18)} style={[styles.at, { height: h, zIndex: picked ? 2 : 1 }, place]}>
      <Animated.View pointerEvents="none" style={[styles.shade, { backgroundColor: paintFor(theme.isDark).shadow }, shade]} />
      <Animated.View style={body}>
        <PressScale
          haptic="select"
          accessibilityRole="button"
          accessibilityLabel={picked ? `${word}, picked` : word}
          accessibilityState={{ selected: picked }}
          onPress={() => onTap(at)}>
          <Loaf h={h} lines={lines.split('\n')} size={size} picked={picked} />
        </PressScale>
      </Animated.View>
    </Animated.View>
  );
});

/* ------------------------------ a loaf on its way ------------------------------ */

/** The four loaves on their way into a basket: where each lay, and how far the cloth is pushed down under them. */
type Hop = { seats: Seat[]; h: number; push: number; picked: boolean };

/**
 * One of them, placed as seen from its basket. Each is drawn twice and seen once: going up in front of the basket, and
 * from the top of its hop coming down behind the rim.
 */
function Hopper({ hop, turn, plan, x, y, coming }: { hop: Hop; turn: number; plan: Plan; x: number; y: number; coming: 'up' | 'down' }) {
  const [inside, setInside] = useState(false);
  const p = useSharedValue(0);
  const ride = useSharedValue(0);
  useEffect(() => {
    const landed = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(setInside, true);
    };
    ride.set(withTiming(1, GROW));
    p.set(withDelay(FIRST + turn * NEXT, withTiming(1, HOP, landed)));
  }, [p, ride, turn]);

  const { push } = hop;
  const seat = hop.seats[turn];
  const from = seat.y - y - (hop.picked ? UP : 0);
  const to = plan.basket.rim + DEEP - hop.h / 2;
  const across = x + plan.basket.w / 2 + (turn - 1.5) * 13 - (seat.x + seat.w / 2);
  // how far the path bends, so that its highest point is OVER above the landing place, and when the loaf is up there
  const climb = Math.max(0, from + push - to);
  const bend = arcOver(climb, OVER);
  const peak = (climb + 4 * bend) / (8 * bend);
  const lean = (turn - 1.5) * 9;
  const rising = coming === 'up';
  const style = useAnimatedStyle(() => {
    const t = p.get();
    const start = from + push * ride.get();
    return {
      opacity: (t < peak) === rising ? 1 : 0,
      transform: [{ translateX: across * t }, { translateY: start + (to - start) * t - 4 * bend * t * (1 - t) }, { rotate: `${lean * t}deg` }, { scale: 1 - 0.64 * t * t }],
    };
  });
  if (inside) return null;
  return (
    <Animated.View style={[styles.at, { left: seat.x - x, width: seat.w, height: hop.h }, style]}>
      <Loaf h={hop.h} lines={seat.lines} size={seat.size} picked={hop.picked} />
    </Animated.View>
  );
}

/* ------------------------------ the baskets ------------------------------ */

/**
 * A full basket. While its four loaves are on their way (`hop`) it grows out of the low one that stood there, dips as
 * each of them lands, and then shows what it is. `first`: it is the first in its row. `glad`: when it is its turn to
 * hop, because the player has filled them all. 0 when it is not.
 */
const Full = memo(function Full({ kind, basket, label, plan, x, y, first, hop, glad }: { kind: number; basket: Basket; label: Label; plan: Plan; x: number; y: number; first: boolean; hop: Hop | null; glad: number }) {
  const { w, h, rim, band, low, label: edge } = plan.basket;
  const fresh = hop !== null;
  const grown = useSharedValue(fresh ? low / h : 1);
  const full = useSharedValue(fresh ? 0 : 1);
  const dip = useSharedValue(0);
  const leap = useSharedValue(0);
  useEffect(() => {
    if (glad) leap.set(withDelay(glad, withSequence(withTiming(1, { duration: 120, easing: EASE_OUT }), withSpring(0, SPRING_LAND))));
  }, [glad, leap]);
  useEffect(() => {
    if (!fresh) return;
    const land = () => withSequence(withTiming(1, { duration: 30 }), withTiming(0, { duration: NEXT - 30 }));
    grown.set(withTiming(1, GROW));
    dip.set(withDelay(FIRST + HOP.duration - 30, withSequence(land(), land(), land(), land())));
    full.set(withDelay(LAST_IN, withSpring(1, SPRING_LAND)));
  }, [fresh, grown, full, dip]);
  const stand = useAnimatedStyle(() => ({ transform: [{ translateY: dip.get() * 3 - leap.get() * 9 }, { scaleY: grown.get() }] }));
  const food = useAnimatedStyle(() => ({ opacity: full.get() > 0.02 ? 1 : 0, transform: [{ translateY: (1 - full.get()) * rim }] }));
  const words = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, full.get())) }));
  // the first in a row pushes the table down with its foot; the second already stands on it, and grows upwards
  const grows = { transformOrigin: first ? '50% 0%' : '50% 100%' };
  const loaves = (coming: 'up' | 'down') => hop?.seats.map((_, i) => <Hopper key={i} hop={hop} turn={i} plan={plan} x={x} y={y} coming={coming} />);
  return (
    <View accessible accessibilityLabel={`${spoken(basket.name)}: ${basket.words.join(', ')}`} style={[styles.at, { left: x, top: y, width: w, height: h, zIndex: fresh ? 3 : 1 }]}>
      <Animated.View style={[StyleSheet.absoluteFill, grows, stand]}>
        <Handle tone={kind} w={w} top={rim} />
        <Animated.View style={[StyleSheet.absoluteFill, food]}>
          <Food kind={kind} w={w} top={rim} />
        </Animated.View>
      </Animated.View>
      {loaves('down')}
      <Animated.View style={[StyleSheet.absoluteFill, grows, stand]}>
        <Front tone={kind} w={w} h={h} top={rim} band={band} label={edge} />
        <Animated.View style={[styles.label, { left: edge.side, right: edge.side, top: rim + band + edge.above, bottom: edge.below }, words]}>
          <Text allowFontScaling={false} style={[styles.name, { fontSize: label.nameSize, lineHeight: label.nameSize * LINE }]}>{label.name.join('\n')}</Text>
          <Text allowFontScaling={false} style={[styles.words, { fontSize: label.wordSize, lineHeight: label.wordSize * LINE }]}>{label.words.join('\n')}</Text>
        </Animated.View>
      </Animated.View>
      {loaves('up')}
    </View>
  );
});

/** A basket nobody has filled yet. */
const Waiting = memo(function Waiting({ plan, x, y, still }: { plan: Plan; x: number; y: number; still: boolean }) {
  const { w, low, band } = plan.basket;
  const top = usePush(y, still);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: top.get() }] }));
  return (
    <Animated.View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.at, { left: x, width: w, height: low }, style]}>
      <Front tone={0} w={w} h={low} top={0} band={band} />
    </Animated.View>
  );
});

/* ------------------------------ the cloth ------------------------------ */

/** Linen, lying on the page, with a broad stripe and a narrow one sewn along each end. */
function Cloth({ plan, y, h, late, still }: { plan: Plan; y: number; h: number; late: number; still: boolean }) {
  const { theme } = useTheme();
  const top = usePush(y, still);
  const tall = useGlide(h, still, late);
  // as the last loaves leave it the cloth folds up, and is gone before it is a line
  const style = useAnimatedStyle(() => ({ height: Math.max(0, tall.get()), opacity: Math.min(1, Math.max(0, tall.get() / 50)), transform: [{ translateY: top.get() }] }));
  const stripes = plan.cloth.pad > 10 ? [{ from: 3, thick: 3 }, { from: 8.5, thick: 1.5 }] : [{ from: 1.5, thick: 2 }, { from: 5, thick: 1 }];
  const look = { left: plan.cloth.x, width: plan.cloth.w, backgroundColor: theme.surface, boxShadow: theme.isDark ? undefined : SOFT };
  return (
    <Animated.View pointerEvents="none" style={[styles.at, styles.cloth, look, style]}>
      {stripes.map(({ from, thick }) => (
        <React.Fragment key={from}>
          <View style={[styles.stripe, { top: from, height: thick, opacity: theme.isDark ? 0.45 : 0.55 }]} />
          <View style={[styles.stripe, { bottom: from, height: thick, opacity: theme.isDark ? 0.45 : 0.55 }]} />
        </React.Fragment>
      ))}
    </Animated.View>
  );
}

/** The row under the cloth: "Shuffle", "Put them back" and, after a spill, "Make it easier". */
function Tools({ plan, y, gap, late, via, still, children }: { plan: Plan; y: number; gap: number; late: number; via?: number; still: boolean; children: React.ReactNode }) {
  const top = useGlide(y, still, late, via);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: top.get() }] }));
  return (
    <Animated.View entering={enterFade()} exiting={FadeOut.duration(LEAVE.duration)} style={[styles.at, styles.tools, { width: plan.wide, gap }, style]}>
      {children}
    </Animated.View>
  );
}

/* ------------------------------ all of it ------------------------------ */

export function Board({
  plan,
  item,
  table,
  still,
  over,
  choice,
  onTap,
  onShuffle,
  onPutBack,
  onEase,
}: {
  plan: Plan;
  item: BasketsItem;
  table: Table;
  /** Reduce Motion is on: nothing flies about. */
  still: boolean;
  over: boolean;
  /** Easy, Medium or Hard: it stands under the cloth, in the place of the small buttons, until the first loaf is picked. */
  choice: React.ReactNode;
  onTap: (at: number) => void;
  onShuffle: () => void;
  onPutBack: () => void;
  onEase: () => void;
}) {
  const full = fullOn(table);
  const cloth = clothOn(table);
  const spots = spotsFor(plan, full.length);
  const seats = seatsFor(plan, item, cloth);
  // The loaves are always drawn in the order they were first laid out in, wherever they lie now. A screen reader may
  // go by that order, and it must not give the baskets away.
  const [laid] = useState(cloth);

  const hop = still ? null : table.hop;
  const before = hop ? spotsFor(plan, full.length - 1) : null;
  const push = before ? spots.cloth.y - before.cloth.y : 0;
  const from = useMemo(() => (hop ? seatsFor(plan, item, hop.before) : null), [hop, plan, item]);
  const hopping = useMemo<Hop | null>(
    () => (hop && from ? { seats: hop.before.filter(at => basketOf(at) === hop.basket).map(at => from.get(at)!), h: plan.loaf.h, push, picked: hop.picked } : null),
    [hop, from, plan, push],
  );
  // While the loaves that are left still lie in the order the hop left them in, they close up late. Once they have been
  // shuffled they do not.
  const left = hop?.before.filter(at => basketOf(at) !== hop.basket);
  const tidying = !!left && left.length === cloth.length && left.every((at, i) => at === cloth[i]);
  const late = tidying ? TIDY : 0;
  // the player has filled the last one: as its last loaf lands, all of them are glad
  const won = full.length === 4 && !!hop?.picked;
  const canEase = table.game.spilled.length > 0 && easier(table.game) !== null;
  const row = toolsFor(plan.wide, Math.min(1.3, Math.max(1, useWindowDimensions().fontScale)), canEase);
  const tool = [styles.tool, { paddingHorizontal: row.pad }];
  return (
    <View style={{ width: plan.wide, height: spots.height, marginLeft: plan.left, marginTop: plan.air }}>
      <Cloth plan={plan} y={spots.cloth.y} h={spots.cloth.h} late={late} still={still} />
      {spots.baskets.map((spot, i) =>
        i < full.length ? (
          <Full key={`full${full[i]}`} kind={full[i]} basket={item.baskets[full[i]]} label={plan.labels[full[i]]} plan={plan} x={spot.x} y={spot.y} first={i % 2 === 0} hop={hop?.basket === full[i] ? hopping : null} glad={won ? LAST_IN + i * EACH : 0} />
        ) : spot.shown ? (
          <Waiting key={`waiting${i}`} plan={plan} x={spot.x} y={spot.y} still={still} />
        ) : null,
      )}
      {laid.map((at, i) => {
        const seat = seats.get(at);
        const was = tidying ? from?.get(at) : undefined;
        return seat ? (
          <Tile
            key={at}
            at={at}
            word={wordAt(item, at)}
            lines={seat.lines.join('\n')}
            x={seat.x}
            y={seat.y}
            w={seat.w}
            h={plan.loaf.h}
            size={seat.size}
            picked={table.picked.includes(at)}
            shake={table.shake.loaves.includes(at) ? table.shake.turn : 0}
            turn={i}
            still={still}
            late={late}
            via={was && was.y + push}
            onTap={onTap}
          />
        ) : null;
      })}
      {choice ? (
        <Animated.View key="choice" entering={enterFade()} exiting={FadeOut.duration(LEAVE.duration)} style={[styles.at, { left: 20, width: plan.wide - 40, top: spots.tools + 10 }]}>
          {choice}
        </Animated.View>
      ) : full.length < 3 ? (
        <Tools key="tools" plan={plan} y={spots.tools} gap={row.gap} late={late} via={tidying && before ? before.tools + push : undefined} still={still}>
          <Button kind="plain" label="Shuffle" disabled={over} onPress={onShuffle} style={tool} />
          <Button kind="plain" label="Put them back" disabled={over || !table.picked.length} onPress={onPutBack} style={tool} />
          {canEase ? <Button kind="plain" label={row.easier} onPress={onEase} style={tool} /> : null}
        </Tools>
      ) : null}
    </View>
  );
}

/** The shadow of something thin that lies on a light page. (On a dark page it could not be seen.) */
const SOFT = '0px 6px 14px rgba(60, 40, 20, 0.14)';
const CORNER = 18;

const styles = StyleSheet.create({
  at: { position: 'absolute', left: 0, top: 0 },
  shade: { position: 'absolute', left: 7, right: 7, bottom: -4, height: 18, borderRadius: 9 },
  cloth: { borderRadius: CORNER },
  // (they end where the corners begin, so that no corner cuts them off)
  stripe: { position: 'absolute', left: CORNER, right: CORNER, borderRadius: 2, backgroundColor: BRIGHT.red },
  label: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: GF.bold, color: LABEL_INK, textAlign: 'center', fontVariant: ['lining-nums'] },
  words: { fontFamily: GF.medium, color: LABEL_INK, textAlign: 'center', marginTop: 2 },
  tools: { height: TOOLS - 2, flexDirection: 'row', justifyContent: 'center' },
  tool: { minHeight: 44 },
});
