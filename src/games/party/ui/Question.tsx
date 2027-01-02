// The middle of a question: what is asked, and then what the answer was. Each game keeps the thing it is known by when
// you play it alone: the paper card that turns over, the somebody under a cloth with five candles, and the little puppet
// theatre. It takes up all the room that is left between the clock line and the answers, and where that is
// not enough it scrolls, and says so.

import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';

import { DURATION, EASE_IN_OUT, EASE_OUT, enterFade } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';

import { places, ROOM } from '../../emoji/place';
import type { Mark } from '../../emoji/rules';
import { split } from '../../emoji/split';
import { SHUT_MS, Stage as Theatre } from '../../emoji/Stage';
import { inkFor, Paper, Stamp } from '../../happened/paper';
import { evenWidth, fitSize } from '../../happened/words';
import { GF, type GameColors } from '../../ui';
import type { Ask } from '../types';
import { More } from './More';
import { useRoomSize } from './RoomFrame';
import { UnderTheCloth } from './UnderTheCloth';
import { toYou } from './words';

/** Room for what the theatre is followed by: the longest sentence there is, where to read about it, and the air round it. */
const UNDER = 108;
/** The air over and under what is in the middle, and the shelf the theatre stands on. */
const AIR = 22;

export type Shown = {
  ask: Ask;
  round: number;
  rounds: number;
  /** The answer is out. */
  out: boolean;
  /** What I chose, if I chose. */
  mine: number | undefined;
  /** How I did in each round so far, for the lamps of the theatre. */
  marks: readonly (Mark | null)[];
  color: GameColors;
  /** How high the middle is, as far as can be told before it is drawn. */
  middle: number;
  /** Who had it right, where the page has no line of its own for that. */
  news?: string;
};

export function Question(q: Shown) {
  if (q.ask.show === 'words') return <Card {...q} />;
  if (q.ask.show === 'clues') return <UnderTheCloth ask={q.ask} round={q.round} out={q.out} color={q.color} middle={q.middle} news={q.news} />;
  return (
    <More inside={[styles.middle, { justifyContent: 'center' }]}>
      <Pictures {...q} />
    </More>
  );
}

/** The sentence with the answer, and where to read about it. */
function Why({ ask, late = 0 }: { ask: Ask; late?: number }) {
  const { theme } = useTheme();
  const { width, small, big } = useRoomSize();
  return (
    <Animated.View entering={FadeInDown.duration(DURATION.enter).delay(late).easing(EASE_OUT)} style={{ alignItems: 'center' }}>
      {ask.why ? <Text maxFontSizeMultiplier={1.3} style={[styles.why, small && styles.whySmall, { color: theme.ink, maxWidth: evenWidth(ask.why, (small ? 14 : 16.5) * Math.min(big, 1.3), width) }]}>{ask.why}</Text> : null}
      {ask.ref ? <Text maxFontSizeMultiplier={1.3} style={[styles.ref, small && styles.refSmall, { color: theme.inkSoft }]}>{ask.ref}</Text> : null}
    </Animated.View>
  );
}

/* ------------------------------ Did That Happen? ------------------------------ */

/** The card of this round on the cards still to come. */
function Card(q: Shown) {
  const { theme } = useTheme();
  const { small } = useRoomSize();
  const ink = inkFor(theme);
  return (
    <View style={[styles.stack, { marginTop: small ? 9 : 16, marginBottom: small ? 17 : 26 }]}>
      {[2, 1].map(n => (q.round + n <= q.rounds ? <View key={n} style={[StyleSheet.absoluteFill, { top: 8 * n, bottom: -5 * n, left: 5 * n, right: 5 * n, transform: [{ rotate: `${n === 1 ? 0.9 : -1.1}deg` }] }]}><Paper ink={ink} i={q.round + n} plain>{null}</Paper></View> : null))}
      {/* (a new card for each round: it comes up with its line on it, and the last one does not turn back first) */}
      <Turning key={q.round} {...q} />
    </View>
  );
}

/** A paper card with the line on its front. It turns over, and on its back is what really happened. */
function Turning({ ask, round, out, mine }: Shown) {
  const { theme } = useTheme();
  const { width, clear, small, big } = useRoomSize();
  const reduce = useReducedMotion();
  const ink = inkFor(theme);
  const turn = useSharedValue(out ? 1 : 0);
  useEffect(() => {
    turn.set(withTiming(out ? 1 : 0, { duration: reduce ? 0 : 460, easing: EASE_IN_OUT }));
  }, [out, reduce, turn]);
  const front = useAnimatedStyle(() => ({ opacity: turn.get() < 0.5 ? 1 : 0, transform: [{ perspective: 1200 }, { rotateY: `${turn.get() * 180}deg` }] }));
  const back = useAnimatedStyle(() => ({ opacity: turn.get() < 0.5 ? 0 : 1, transform: [{ perspective: 1200 }, { rotateY: `${turn.get() * 180 - 180}deg` }] }));
  const size = fitSize(ask.text, width - 76, small ? 140 : Math.min(300, clear - 480), 31, 18);
  const right = ask.answer !== undefined && mine === ask.answer;
  // Both sides are in a box of their own, with nothing else in it. Without `collapsable={false}` an iPhone leaves the box
  // out and puts them among the answers and everything else on the page, where it draws what turns in depth, and what is
  // near it, in the wrong order (facebook/react-native#43763). The box fades in, and the sides do not: two animations of
  // one opacity work against each other.
  return (
    <Animated.View collapsable={false} entering={enterFade(DURATION.enter)} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, front]} accessibilityElementsHidden={out} importantForAccessibility={out ? 'no-hide-descendants' : 'auto'} aria-hidden={out}>
        <Paper ink={ink} i={round} small={small}>
          <View style={styles.face}>
            <Text accessibilityRole="header" allowFontScaling={false} style={[styles.line, { color: ink.words, fontSize: size, lineHeight: size * 1.34, maxWidth: evenWidth(ask.text, size, width - 76) }]}>{ask.text}</Text>
          </View>
        </Paper>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, back]} accessibilityElementsHidden={!out} importantForAccessibility={out ? 'auto' : 'no-hide-descendants'} aria-hidden={!out}>
        <Paper ink={ink} i={round} plain>
          {out ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.face, { flexGrow: 1, flex: undefined, gap: small ? 7 : 14, paddingVertical: small ? 16 : 24 }]}>
              {mine === undefined ? null : <Text maxFontSizeMultiplier={1.2} style={[styles.verdict, small && styles.verdictSmall, { color: right ? ink.right : ink.wrong }]}>{toYou(right, round)}</Text>}
              <View style={{ transform: [{ rotate: '-3deg' }] }}>
                <Stamp yes={ask.answer === 0} size={small ? 15 : 19} ink={ink} />
              </View>
              <Text maxFontSizeMultiplier={1.25} style={[styles.why, small && styles.whySmall, { color: ink.words, maxWidth: evenWidth(ask.why ?? '', (small ? 14 : 16.5) * Math.min(big, 1.25), width - 56) }]}>{ask.why}</Text>
              <Text maxFontSizeMultiplier={1.25} style={[styles.ref, { color: ink.soft, marginTop: small ? -3 : -6 }]}>{ask.ref}</Text>
            </ScrollView>
          ) : null}
        </Paper>
      </Animated.View>
    </Animated.View>
  );
}

/* ------------------------------ Emoji Stories ------------------------------ */

/** The pictures, in the puppet theatre where there is room for one, and on the page itself on a short phone. */
function Pictures({ ask, round, out, marks, middle }: Shown) {
  const { theme } = useTheme();
  const { width, small, big } = useRoomSize();
  const under = Math.round(UNDER * Math.min(big, 1.3));
  const room = middle - AIR - under;
  const theatre = room >= 120;
  const list = split(ask.text);
  const told = `${list.length} little pictures: ${list.join(' ')}`;
  return (
    <>
      {theatre ? (
        <Curtain round={round} text={ask.text} label={told} lit={out} marks={marks} w={width} h={Math.min(236, room)} />
      ) : (
        <Loose key={round} list={list} label={told} w={width - 8} h={small ? 62 : 84} />
      )}
      {/* both sentences take the same place, so that the pictures keep theirs */}
      <View style={{ minHeight: theatre ? under - 12 : undefined, justifyContent: 'center', marginTop: theatre ? 6 : 4 }}>
        {out ? <Why ask={ask} late={160} /> : <Text maxFontSizeMultiplier={1.3} style={[styles.hint, { color: theme.inkSoft }]}>Which story is this?</Text>}
      </View>
    </>
  );
}

/** The theatre stays where it is from one story to the next: the curtain shuts, and opens on other puppets. */
function Curtain({ round, text, label, lit, marks, w, h }: { round: number; text: string; label: string; lit: boolean; marks: readonly (Mark | null)[]; w: number; h: number }) {
  const [on, setOn] = useState({ round, text, open: false });
  const ready = on.round === round && on.open;
  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setOn({ round, text, open: true }), SHUT_MS);
    return () => clearTimeout(t);
  }, [ready, round, text]);
  const list = split(on.text);
  return <Theatre w={w} h={h} story={String(on.round)} pictures={list} out={ready ? list.length : on.round === round ? 0 : list.length} lit={ready && lit} shut={!ready} lamps={marks} label={ready ? label : 'The curtain is shut'} />;
}

/** The pictures by themselves, popping up one after another. */
function Loose({ list, label, w, h }: { list: readonly string[]; label: string; w: number; h: number }) {
  const { size, spots } = places(list.length, w, h);
  const box = size * ROOM;
  const top = Math.min(...spots.map(s => s.y)) - box / 2;
  const tall = Math.max(...spots.map(s => s.y)) + box / 2 - top;
  return (
    <View accessible accessibilityLabel={label} style={{ width: w, height: Math.max(0, tall), alignSelf: 'center' }}>
      {list.map((picture, i) => (
        <Animated.View key={i} entering={ZoomIn.springify().damping(13).delay(80 + i * 90)} style={{ position: 'absolute', left: spots[i].x - box / 2, top: spots[i].y - box / 2 - top, width: box, height: box }}>
          <Text allowFontScaling={false} style={{ width: box, height: box, fontSize: size, lineHeight: box, textAlign: 'center' }}>{picture}</Text>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  middle: { flexGrow: 1, paddingTop: 7, paddingBottom: 7 },
  stack: { flex: 1, maxHeight: 420, alignSelf: 'stretch' },
  face: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26 },
  line: { fontFamily: GF.semi, textAlign: 'center' },
  verdict: { fontFamily: GF.bold, fontSize: 27, lineHeight: 36, textAlign: 'center' },
  verdictSmall: { fontSize: 21, lineHeight: 28 },
  why: { fontFamily: GF.medium, fontSize: 16.5, lineHeight: 24, textAlign: 'center' },
  whySmall: { fontSize: 14, lineHeight: 19 },
  ref: { fontFamily: GF.semi, fontSize: 14.5, lineHeight: 20, textAlign: 'center', marginTop: 4 },
  refSmall: { fontSize: 13.5, lineHeight: 18, marginTop: 1 },
  hint: { fontFamily: GF.medium, fontSize: 16, lineHeight: 22, textAlign: 'center' },
});
