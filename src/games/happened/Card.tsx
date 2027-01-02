// One card on the stack: the line on its front, and on its back what really happened.
//
// The one on top can be pulled to a side with a finger, right for "It happened" and left for "Tall tale". It leans as it
// goes, the stamp comes down on it, and past the line it is an answer: the card swings home and turns over. Once it has
// been read it can be pulled away too. All of that is worked out on the UI thread from a few numbers, and nothing moves
// while nobody is touching it.

import React, { memo, useEffect, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { authHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { EASE_OUT, SPRING_LAND } from '@/components/saint/motion';

import { canSayWrong } from '../content/store';
import { Wrong } from '../content/Wrong';
import { TURN } from '../motion';
import { ReadAt } from '../ReadAt';
import type { FactItem } from '../types';
import { GF } from '../ui';
import { type Ink, Paper, Stamp } from './paper';
import { evenWidth, fitSize, toldWords, verdict } from './words';

/** -1 is the left (Tall tale), 1 is the right (It happened). */
export type Side = -1 | 0 | 1;

/** How long the card takes to turn over, and to leave. */
export const TURN_MS = TURN.duration;
export const LEAVE_MS = 260;
/** How long a card answered by a button leans to its side and is stamped, before it turns. */
export const STAMP_MS = 210;
/** When the stamp hits the back, counted from when the card starts to turn. What is felt and heard comes with it. */
export const HIT_MS = TURN_MS + 40;
/**
 * The strip along each side of a card where a pull cannot begin. Cards come to 20 from the edge of the screen, and a
 * swipe that starts nearer to it than this is the phone's own "go back".
 */
const EDGE = 14;
const HOME = { damping: 17, stiffness: 190, mass: 0.8 } as const;
/** A card that stirs, to show that it can be pulled: `by` points to each side. */
const stir = (by: number) => {
  const to = (x: number, duration: number) => withTiming(x, { duration, easing: Easing.inOut(Easing.quad) });
  return withSequence(to(by, 11 * by), to(-by, 19 * by), to(0, 12 * by));
};
/** How the cards underneath lie: never quite straight. */
const LEAN = [-1.7, 1.3, -0.8, 1.9, -1.2];

type Props = {
  card: FactItem;
  /** Its place in the round, and the same in words ("3 of 10"), for the foot of its front. */
  i: number;
  which: string;
  w: number;
  h: number;
  ink: Ink;
  /** The place of the card on top. It glides from one to the next, and the whole stack moves up with it. */
  front: SharedValue<number>;
  /** How far the top card is pulled, -1 to 1. The two buttons light up with it. */
  pull: SharedValue<number>;
  top: boolean;
  /** Too deep in the stack to be seen: it goes without the grain of its paper, which is a picture as big as the card. */
  bare: boolean;
  /** Something lies over the whole stack: screen readers pass it by. */
  covered: boolean;
  /** A finger can take it. Not while it is turning over or leaving: a pull is always an answer, or a goodbye. */
  pullable: boolean;
  /** What was said to it. Undefined: it has not been answered, and shows its front. */
  said?: boolean;
  /** It was pulled to its answer, so it has its stamp already and turns at once. */
  byHand: boolean;
  /** How many have been right in a row, with this one. */
  row: number;
  /** The third one to fool somebody at Hard, which ends the round. */
  third: boolean;
  leaving: Side;
  reduced: boolean;
  /** A few words at the foot of somebody's very first card, where the others have their number. */
  hint?: string;
  /** It stirs each time this goes up. */
  stirs: number;
  /** At Easy the front says where to look, and this opens the place. */
  onLook?: () => void;
  /** The back says where it is written, and this opens the place, for anybody who can't believe it. Once it has turned. */
  onRead?: () => void;
  /** It was pulled past the line and let go. Only the top one is told what to do then, so that a tap draws one card again and not the stack. */
  onPull?: (side: Side) => void;
};

export const Card = memo(function Card({ card, i, which, w, h, ink, front, pull, top, bare, covered, pullable, said, byHand, row, third, leaving, reduced, hint, stirs, onLook, onRead, onPull }: Props) {
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const from = useSharedValue(0);
  const grip = useSharedValue(1);
  const held = useSharedValue(false);
  const armed = useSharedValue(0);
  const stamp = useSharedValue(0);
  const turn = useSharedValue(0);
  const land = useSharedValue(0);

  // Answered: it swings home and turns over. Answered by a button, it leans to that side first and is stamped.
  useEffect(() => {
    if (said === undefined) return;
    if (reduced) {
      turn.set(withTiming(1, { duration: 160 }));
      land.set(1);
      return;
    }
    const side = said ? 1 : -1;
    const wait = byHand ? 0 : STAMP_MS;
    stamp.set(withTiming(side, { duration: 120, easing: EASE_OUT }));
    x.set(byHand ? withSpring(0, HOME) : withSequence(withTiming(side * 38, { duration: STAMP_MS - 30, easing: EASE_OUT }), withSpring(0, HOME)));
    y.set(withSpring(0, HOME));
    turn.set(withDelay(wait, withTiming(1, TURN)));
    land.set(withDelay(wait + TURN_MS - 40, withSpring(1, SPRING_LAND)));
  }, [said, byHand, reduced, x, y, stamp, turn, land]);

  // Read: off it goes, to the side it belongs on.
  useEffect(() => {
    if (!leaving || reduced) return;
    const go = { duration: LEAVE_MS, easing: Easing.out(Easing.quad) };
    x.set(withTiming(leaving * (w + 110), go));
    y.set(withTiming(26, go));
  }, [leaving, reduced, w, x, y]);

  // Somebody's very first card stirs once by itself. After that, a card stirs when it is tapped.
  const shows = !!hint && top && !reduced;
  useEffect(() => {
    if (!shows) return;
    x.set(withDelay(1100, stir(22)));
    return () => cancelAnimation(x);
  }, [shows, x]);
  useEffect(() => {
    if (stirs) x.set(stir(12));
  }, [stirs, x]);

  // How far is far enough. Short of it the stamp is only faint; at the line it takes, and letting go is an answer.
  const line = Math.min(100, w * 0.27);
  const goHome = () => {
    'worklet';
    x.set(withSpring(0, HOME));
    y.set(withSpring(0, HOME));
    stamp.set(withTiming(0, { duration: 160 }));
    pull.set(withTiming(0, { duration: 160 }));
  };
  const pan = Gesture.Pan()
    .enabled(pullable && !reduced)
    .maxPointers(1)
    .activeOffsetX([-8, 8])
    .hitSlop({ left: -EDGE, right: -EDGE })
    .onStart(e => {
      cancelAnimation(x);
      cancelAnimation(y);
      held.set(true);
      from.set(x.get() - e.translationX);
      // Held by its lower half, a card leans the other way.
      grip.set(e.y < h * 0.6 ? 1 : -1);
    })
    .onUpdate(e => {
      const dx = from.get() + e.translationX;
      x.set(dx);
      y.set(e.translationY * 0.3);
      if (turn.get() > 0) return;
      const faint = Math.min(1, Math.max(0, (Math.abs(dx) - 12) / (line - 12))) * Math.sign(dx) * 0.55;
      const now = Math.abs(dx) > line ? Math.sign(dx) : 0;
      if (now !== armed.get()) {
        armed.set(now);
        stamp.set(withTiming(now === 0 ? faint : now, { duration: 90 }));
        pull.set(withTiming(now === 0 ? faint : now, { duration: 90 }));
        if (now !== 0) scheduleOnRN(authHaptic, 'select');
      } else if (now === 0) {
        stamp.set(faint);
        pull.set(faint);
      }
    })
    .onEnd((e, done) => {
      if (!done) return; // taken away half-way: see below
      const dx = x.get();
      const thrown = Math.abs(e.velocityX) > 650 && Math.sign(e.velocityX) === Math.sign(dx) && Math.abs(dx) > 24;
      if (onPull && (Math.abs(dx) > line || thrown)) scheduleOnRN(onPull, dx > 0 ? 1 : -1);
      else goHome();
    })
    .onFinalize((_e, done) => {
      // The phone took the finger away half-way (a call, the back swipe).
      if (held.get() && !done) goHome();
      held.set(false);
      armed.set(0);
    });

  const lean = LEAN[i % LEAN.length];
  const drop = 7 + h * 0.015;
  const place = useAnimatedStyle(() => {
    const deep = Math.max(0, i - front.get());
    const lift = Math.sin(Math.PI * turn.get());
    return {
      opacity: Math.min(1, Math.max(0, 3 - deep)),
      transform: [
        { translateX: x.get() },
        { translateY: y.get() + deep * drop - lift * 10 },
        { rotate: `${(x.get() / w) * 11 * grip.get() + lean * Math.min(1, deep)}deg` },
        { scale: 1 - deep * 0.03 + lift * 0.03 },
      ],
    };
  });
  // The card underneath is blank until it is its turn: its words come up with it.
  const words = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, 1 - (i - front.get()) * 1.6)) }));
  const way = said === false ? -1 : 1;
  const face = useAnimatedStyle(() => {
    const t = turn.get();
    return reduced ? { opacity: 1 - t } : { opacity: t < 0.5 ? 1 : 0, transform: [{ perspective: 1100 }, { rotateY: `${t * 180 * way}deg` }] };
  });
  const back = useAnimatedStyle(() => {
    const t = turn.get();
    return reduced ? { opacity: t } : { opacity: t < 0.5 ? 0 : 1, transform: [{ perspective: 1100 }, { rotateY: `${(t - 1) * 180 * way}deg` }] };
  });
  const yesMark = useAnimatedStyle(() => {
    const p = Math.max(0, stamp.get());
    return { opacity: p, transform: [{ rotate: '-9deg' }, { scale: 1.3 - 0.3 * p }] };
  });
  const noMark = useAnimatedStyle(() => {
    const p = Math.max(0, -stamp.get());
    return { opacity: p, transform: [{ rotate: '9deg' }, { scale: 1.3 - 0.3 * p }] };
  });

  const grown = Math.min(useWindowDimensions().fontScale, 1.3);
  const small = w < 310;
  const side = small ? 22 : 30;
  const foot = small ? 32 : 42;
  const size = fitSize(card.say, w - side * 2, h - foot * 2 - (onLook ? 68 : 24), 32 * grown, 16);
  const answered = said !== undefined;
  // Under what really happened, a quiet way to say that it is not so.
  const doubt = useMemo(() => answered && canSayWrong('fact', card), [answered, card]);
  const aloud = `${which.startsWith('Card') ? which : `Card ${which}`}. ${card.say}`;
  const sheet = [styles.sheet, { backgroundColor: ink.paper, boxShadow: SHADOW }];

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[{ position: 'absolute', width: w, height: h }, place]}
        accessibilityElementsHidden={!top || covered}
        importantForAccessibility={top && !covered ? 'auto' : 'no-hide-descendants'}
        aria-hidden={!top || covered}>
        <Animated.View
          style={[sheet, face]}
          // (with something to tap on it, the card is not one thing to a screen reader: then its words speak for themselves)
          accessible={top && !answered && !onLook}
          accessibilityRole="text"
          accessibilityLabel={aloud}
          accessibilityElementsHidden={answered}
          importantForAccessibility={answered ? 'no-hide-descendants' : 'auto'}
          aria-hidden={answered}>
          <Paper ink={ink} i={i} small={small} bare={bare}>
            <Animated.View style={[styles.front, { paddingHorizontal: side, paddingTop: foot, paddingBottom: onLook ? foot + 44 : foot }, words]}>
              <Text allowFontScaling={false} accessibilityLabel={aloud} style={{ maxWidth: evenWidth(card.say, size, w - side * 2), fontFamily: GF.semi, fontSize: size, lineHeight: size * 1.34, color: ink.words, textAlign: 'center' }}>{card.say}</Text>
              <Text maxFontSizeMultiplier={1.2} style={[styles.foot, { color: ink.soft, bottom: small ? 20 : 26 }]}>{hint ?? which}</Text>
              {onLook ? (
                <PressScale haptic="select" disabled={!top || answered} accessibilityRole="button" accessibilityLabel={`Look it up: ${card.ref}`} onPress={onLook} style={[styles.look, { bottom: small ? 40 : 52 }]}>
                  <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.lookText, { color: ink.yes }]}>{`Look in ${card.ref}`}</Text>
                </PressScale>
              ) : null}
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.mark, { left: small ? 16 : 22 }, yesMark]}>
              <Stamp yes size={small ? 20 : 24} ink={ink} />
            </Animated.View>
            <Animated.View pointerEvents="none" style={[styles.mark, { right: small ? 16 : 22 }, noMark]}>
              <Stamp yes={false} size={small ? 20 : 24} ink={ink} />
            </Animated.View>
          </Paper>
        </Animated.View>
        {answered ? (
          <Animated.View style={[sheet, back]}>
            <Paper ink={ink} i={i + 1} plain>
              <Told card={card} right={said === card.yes} i={i} row={row} third={third} ink={ink} land={land} small={small} w={w - side * 2} h={h - (small ? 40 : 60) - (doubt ? 40 : 0)} onRead={onRead} />
              {doubt ? <Wrong kind="fact" item={card} color={ink.soft} style={[styles.doubt, { bottom: small ? 8 : 14 }]} /> : null}
            </Paper>
          </Animated.View>
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
});

/**
 * The back of a card: were you right, did it happen, what really happened, and where to read it. The words grow with the
 * phone's own text size as far as the card has room for them, and no further.
 */
function Told({ card, right, i, row, third, ink, land, small, w, h, onRead }: { card: FactItem; right: boolean; i: number; row: number; third: boolean; ink: Ink; land: SharedValue<number>; small: boolean; w: number; h: number; onRead?: () => void }) {
  const grown = Math.min(useWindowDimensions().fontScale, 1.3);
  const mark = useAnimatedStyle(() => ({ opacity: Math.min(1, land.get() * 3), transform: [{ rotate: '-4deg' }, { scale: 1.45 - 0.45 * land.get() }] }));
  const head = Math.min((small ? 24 : 32) * grown, w / 8.1);
  const stamp = small ? 17 : 21;
  const ref = (small ? 14 : 15) * grown;
  const said = verdict(right, i, row, third);
  const more = said.more ? (small ? 16 : 19) * grown : 0;
  const gaps = small ? [8, 10, 8] : [14, 18, 14];
  // What is left for the sentence once the rest has its place.
  const room = h - head * 1.25 - more * 1.35 - (stamp * 1.56 + 12) - ref * 1.35 - gaps[0] - gaps[1] - gaps[2];
  const size = fitSize(card.why, w, room, 21 * grown, 14, 1.42);
  const words = { fontFamily: GF.medium, textAlign: 'center' } as const;
  return (
    <View style={styles.back}>
      <View style={styles.told} accessible accessibilityRole="text" accessibilityLabel={toldWords(card, right, i, row, third)} accessibilityLiveRegion="polite">
        <Text allowFontScaling={false} numberOfLines={1} style={[words, { fontFamily: GF.bold, fontSize: head, lineHeight: head * 1.25, color: right ? ink.right : ink.wrong }]}>{said.head}</Text>
        {said.more ? <Text allowFontScaling={false} style={[words, { fontFamily: GF.semi, fontSize: more, lineHeight: more * 1.35, color: ink.right }]}>{said.more}</Text> : null}
        <Animated.View style={[{ marginTop: gaps[0], marginBottom: gaps[1] }, mark]}>
          <Stamp yes={card.yes} size={stamp} ink={ink} />
        </Animated.View>
        <Text allowFontScaling={false} style={[words, { maxWidth: evenWidth(card.why, size, w), fontSize: size, lineHeight: size * 1.42, color: ink.words }]}>{card.why}</Text>
      </View>
      <ReadAt place={card.ref} color={ink.soft} size={ref} grows={false} onOpen={onRead} style={{ alignSelf: 'center', marginTop: gaps[2] }} />
    </View>
  );
}

/** Paper lying on something. */
export const SHADOW = '0px 1px 2px rgba(50, 34, 16, 0.16), 0px 8px 20px rgba(50, 34, 16, 0.14)';

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 20 },
  front: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  foot: { position: 'absolute', left: 30, right: 30, fontFamily: GF.semi, fontSize: 14, lineHeight: 20, textAlign: 'center', fontVariant: ['lining-nums'] },
  look: { position: 'absolute', alignSelf: 'center', minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' },
  lookText: { fontFamily: GF.semi, fontSize: 15.5, lineHeight: 22, textDecorationLine: 'underline', fontVariant: ['lining-nums'] },
  doubt: { position: 'absolute', alignSelf: 'center' },
  mark: { position: 'absolute', top: 26 },
  back: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  told: { alignItems: 'center' },
});
