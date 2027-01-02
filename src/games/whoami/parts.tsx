// What stands under the stage: the clues on their notes, the six names, the page at the end, and the people met so far.

import React, { useEffect, useRef, useState } from 'react';
import { type StyleProp, StyleSheet, Text, type TextStyle, View } from 'react-native';
import Animated, { FadeIn, FadeInUp, LinearTransition, type SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { readable } from '@/components/saint/contrast';
import { PressScale } from '@/components/saint/GroupKit';
import { CheckIcon } from '@/components/saint/Icons';
import { DURATION, EASE_OUT, enterUp, SPRING_LAND } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { LEAVE, TURN } from '../motion';
import { Button, GF, Panel, RIGHT, useGameColors, WRONG } from '../ui';
import { Somebody, widthOf } from './Drawing';
import { metLine, type Met, namesIn, type Play } from './rules';
import { LIFTED_MS } from './Stage';

/* ------------------------------ going ------------------------------ */

/** 0 while somebody is guessing. Once it is over it goes to 1, just before the last page comes in. */
function useLeaving(ended: boolean): SharedValue<number> {
  const reduce = useReducedMotion();
  const away = useSharedValue(0);
  useEffect(() => {
    if (ended && !reduce) away.set(withDelay(LIFTED_MS - LEAVE.duration, withTiming(1, LEAVE)));
  }, [ended, reduce, away]);
  return away;
}

/** What is not needed any more once it is over. It fades away, instead of being gone in a blink. */
export function Leaving({ ended, children }: { ended: boolean; children: React.ReactNode }) {
  const away = useLeaving(ended);
  const style = useAnimatedStyle(() => ({ opacity: 1 - away.get() }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/* ------------------------------ the clues ------------------------------ */

/** The clues that are out, the newest on top. Each slides out from under the stage and the others make room. */
export function Notes({ play }: { play: Play }) {
  const { theme } = useTheme();
  const c = useGameColors('whoami');
  const lit = readable(c.ink, theme.ink, [theme.surface]);
  // the ones that were out when the page opened come in together; the rest come one at a time
  const [start] = useState(play.out);
  const out = play.who.clues.slice(0, play.out).map((text, i) => ({ text, n: i + 1 }));
  return (
    <View style={{ gap: 8 }}>
      {out.reverse().map(({ text, n }) => {
        const newest = n === play.out;
        return (
          <Animated.View
            key={n}
            // (the others make room first, and the candle is lit)
            entering={n <= start ? enterUp(play.out - n) : FadeInUp.duration(DURATION.enter).delay(120).easing(EASE_OUT)}
            layout={LinearTransition.duration(DURATION.enter).easing(EASE_OUT)}
            accessible
            accessibilityLabel={`Clue ${n}. ${text}`}
            accessibilityLiveRegion={newest && n > start ? 'polite' : 'none'}
            style={[styles.note, { backgroundColor: theme.surface, borderColor: newest ? lit : theme.line }]}>
            <Text maxFontSizeMultiplier={1.4} style={[styles.noteN, { color: newest ? lit : theme.inkSoft }]}>{n}</Text>
            <Text maxFontSizeMultiplier={1.4} style={[styles.noteText, { color: newest ? theme.ink : theme.inkSoft }]}>{text}</Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

/* ------------------------------ the names ------------------------------ */

/** open: can be tapped. missed: crossed out. right: it is them. rest: it is over, and this was not the one. */
type NameState = 'open' | 'missed' | 'right' | 'rest';

/** The middle of something, in the window. */
export type Spot = { x: number; y: number };

/** Once, when it turns out to be the one. */
function useStamp(right: boolean, reduce: boolean, stamp: SharedValue<number>, words: React.RefObject<React.ComponentRef<typeof View> | null>, onPlace: (at: Spot) => void) {
  useEffect(() => {
    if (!right) return;
    stamp.set(reduce ? 1 : withSpring(1, SPRING_LAND));
    // where it is now is where it flies from (see Flight)
    words.current?.measureInWindow?.((x, y, w, h) => {
      if (w > 0 && h > 0) onPlace({ x: x + w / 2, y: y + h / 2 });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [right]);
}

function Name({ name, state, tight, away, onPress, onPlace }: { name: string; state: NameState; tight: boolean; away: SharedValue<number>; onPress: () => void; onPlace: (at: Spot) => void }) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const gone = state === 'missed';
  const right = state === 'right';
  const cross = useSharedValue(gone ? 1 : 0);
  const stamp = useSharedValue(0);
  const words = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    cross.set(reduce ? (gone ? 1 : 0) : withTiming(gone ? 1 : 0, { duration: 240, easing: EASE_OUT }));
  }, [gone, reduce, cross]);
  useStamp(right, reduce, stamp, words, onPlace);
  const line = useAnimatedStyle(() => ({ opacity: cross.get() > 0 ? 1 : 0, transform: [{ rotate: '-2.5deg' }, { scaleX: cross.get() }] }));
  const tick = useAnimatedStyle(() => ({ opacity: Math.min(1, stamp.get() * 2) * (1 - away.get()), transform: [{ scale: stamp.get() }] }));
  // the card goes with the others. The name on it stays, if it is the one
  const card = useAnimatedStyle(() => ({ opacity: 1 - away.get() }));
  const said = useAnimatedStyle(() => ({ opacity: right ? 1 : 1 - away.get() }));
  // "Nebuchadnezzar" and "The boy with the loaves and fishes" have to fit as well
  const long = name.length > 22 || Math.max(...name.split(' ').map(w => w.length)) > 12;
  return (
    <PressScale
      haptic={null}
      accessibilityRole="button"
      accessibilityLabel={gone ? `${name}, not this one` : right ? `${name}, right` : name}
      accessibilityState={{ disabled: state !== 'open' }}
      onPress={state === 'open' ? onPress : undefined}
      style={[styles.name, { minHeight: tight ? 44 : 52 }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.card, { backgroundColor: theme.surface, borderColor: theme.line }, card]}>
        {right ? <View style={[StyleSheet.absoluteFill, styles.right, { backgroundColor: `${RIGHT}26`, borderColor: RIGHT }]} /> : null}
      </Animated.View>
      <Animated.View style={[styles.nameIn, said]}>
        <View ref={words} collapsable={false}>
          <Text maxFontSizeMultiplier={1.2} numberOfLines={3} style={[styles.nameText, { color: state === 'open' || right ? theme.ink : theme.inkSoft, fontSize: (tight ? 15.5 : 16.5) - (long ? 1.5 : 0) }]}>{name}</Text>
        </View>
        <Animated.View pointerEvents="none" style={[styles.cross, { backgroundColor: WRONG, transformOrigin: '0% 50%' }, line]} />
      </Animated.View>
      {right ? (
        <Animated.View pointerEvents="none" style={[styles.tick, { backgroundColor: RIGHT }, tick]}>
          <CheckIcon size={13} color="#FFFFFF" />
        </Animated.View>
      ) : null}
    </PressScale>
  );
}

/** The names, two by two. They never move, so a name is always where your thumb left it (but for when some go home). */
export function Names({ play, tight, onName, onPlace }: { play: Play; tight: boolean; onName: (name: string) => void; onPlace: (at: Spot) => void }) {
  const names = namesIn(play);
  const away = useLeaving(!!play.end);
  const stateOf = (name: string): NameState => (play.missed.includes(name) ? 'missed' : !play.end ? 'open' : name === play.who.name ? 'right' : 'rest');
  return (
    <View style={[styles.names, { marginVertical: tight ? -3 : -4 }]}>
      {names.map(name => (
        <Animated.View key={name} layout={LinearTransition.duration(DURATION.enter).easing(EASE_OUT)} style={[styles.cell, { paddingVertical: tight ? 3 : 4 }]}>
          <Name name={name} state={stateOf(name)} tight={tight} away={away} onPress={() => onName(name)} onPlace={onPlace} />
        </Animated.View>
      ))}
    </View>
  );
}

/** How big the name is where it starts from, next to how big it is on the last page. */
const SMALL = 0.55;

/**
 * The name that was under the cloth goes up from among the six and becomes the name on the last page. It waits where it
 * is until that page says where the name goes. Both places are in the window, and so is this, wherever it is put.
 */
export function Flight({ name, from, to, wide, style, onDown }: { name: string; from: Spot; to: Spot | null; wide: number; style: StyleProp<TextStyle>; onDown: () => void }) {
  const p = useSharedValue(0);
  const done = useRef(onDown);
  useEffect(() => {
    done.current = onDown;
  }, [onDown]);
  useEffect(() => {
    if (to) p.set(withTiming(1, TURN));
    // (if that page never says it, the name is not kept from it)
    const t = setTimeout(() => done.current(), to ? TURN.duration + 40 : 600);
    return () => clearTimeout(t);
  }, [to, p]);
  const dx = to ? to.x - from.x : 0;
  const dy = to ? to.y - from.y : 0;
  const fly = useAnimatedStyle(() => ({ transform: [{ translateX: dx * p.get() }, { translateY: dy * p.get() }, { scale: SMALL + (1 - SMALL) * p.get() }] }));
  return (
    <Animated.View style={[styles.flight, { left: from.x - wide / 2, top: from.y - 80, width: wide }, fly]}>
      <Text maxFontSizeMultiplier={1.3} style={style}>{name}</Text>
    </Animated.View>
  );
}

/* ------------------------------ the end ------------------------------ */

/** All five clues again, now that you know. The ones that never came out stand apart. */
export function AllClues({ play }: { play: Play }) {
  const { theme } = useTheme();
  const row = (text: string, i: number) => (
    <View key={i} style={styles.row} accessible accessibilityLabel={`Clue ${i + 1}. ${text}`}>
      <Text maxFontSizeMultiplier={1.4} style={[styles.rowN, { color: theme.inkSoft }]}>{i + 1}</Text>
      <Text maxFontSizeMultiplier={1.4} style={[styles.rowText, { color: theme.ink }]}>{text}</Text>
    </View>
  );
  const { clues } = play.who;
  return (
    <Panel style={{ gap: 9 }}>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.heading, { color: theme.ink }]}>{play.out === clues.length ? 'The five clues' : play.out === 1 ? 'The clue you had' : 'The clues you had'}</Text>
      {clues.slice(0, play.out).map(row)}
      {play.out < clues.length ? (
        <>
          <Text maxFontSizeMultiplier={1.3} style={[styles.heading, { color: theme.ink, marginTop: 8 }]}>{play.end === 'told' ? 'What was still to come' : clues.length - play.out === 1 ? 'You did not even need this one' : 'You did not even need these'}</Text>
          {clues.slice(play.out).map((text, i) => row(text, play.out + i))}
        </>
      ) : null}
    </Panel>
  );
}

/** How many of them are shown at first, and how many more each time. */
const FIRST = 4;
const MORE = 12;

/**
 * Everybody you have met, the newest first, each as the little figure from under the cloth. Not before there are two:
 * the first one is on the same page already, with the same words.
 */
export function People({ met }: { met: readonly Met[] }) {
  const { theme } = useTheme();
  const [shown, setShown] = useState(FIRST);
  if (met.length < 2) return null;
  const tall = 66;
  return (
    <View>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>People you have met</Text>
      <Text maxFontSizeMultiplier={1.4} style={[styles.count, { color: theme.inkSoft }]}>{metLine(met)}</Text>
      <View style={{ marginTop: 6 }}>
        {met.slice(0, shown).map((m, i) => (
          <Animated.View
            key={m.name}
            entering={i < FIRST ? undefined : FadeIn.duration(DURATION.enter).delay(Math.min(i - shown + MORE, 6) * 40)}
            accessible
            accessibilityLabel={`${m.name}. ${m.about}`}
            style={[styles.person, { borderTopColor: theme.line, borderTopWidth: i ? StyleSheet.hairlineWidth : 0 }]}>
            <View style={{ width: widthOf(tall), height: tall }}>
              <Somebody name={m.name} height={tall} />
            </View>
            <View style={{ flex: 1 }}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.personName, { color: theme.ink }]}>{m.name}</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.personAbout, { color: theme.inkSoft }]}>{m.about}</Text>
            </View>
          </Animated.View>
        ))}
      </View>
      {met.length > shown ? <Button kind="quiet" label={met.length - shown > MORE ? 'Show more' : 'Show everybody'} onPress={() => setShown(n => n + MORE)} style={{ marginTop: 10 }} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', gap: 10, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
  noteN: { fontFamily: GF.bold, fontSize: 16, lineHeight: 23, minWidth: 11 },
  noteText: { flex: 1, fontFamily: GF.medium, fontSize: 16.5, lineHeight: 23 },
  names: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: { width: '50%', paddingHorizontal: 4 },
  name: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 11, paddingVertical: 5 },
  card: { borderRadius: 16, borderWidth: 1 },
  // (over the card, and as big as it with its edge)
  right: { margin: -1, borderRadius: 16, borderWidth: 2 },
  tick: { position: 'absolute', top: -6, right: -5, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  nameIn: { maxWidth: '100%', justifyContent: 'center' },
  flight: { position: 'absolute', height: 160, justifyContent: 'center' },
  nameText: { fontFamily: GF.semi, lineHeight: 19, textAlign: 'center' },
  cross: { position: 'absolute', left: -6, right: -6, height: 2, borderRadius: 1 },
  heading: { fontFamily: GF.semi, fontSize: 17, lineHeight: 23 },
  row: { flexDirection: 'row', gap: 10 },
  rowN: { fontFamily: GF.semi, fontSize: 15.5, lineHeight: 22, minWidth: 11 },
  rowText: { flex: 1, fontFamily: GF.medium, fontSize: 15.5, lineHeight: 22 },
  title: { fontFamily: GF.semi, fontSize: 22, lineHeight: 29 },
  count: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22, marginTop: 2 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  personName: { fontFamily: GF.semi, fontSize: 17, lineHeight: 23 },
  personAbout: { fontFamily: GF.medium, fontSize: 14.5, lineHeight: 21, marginTop: 1 },
});
