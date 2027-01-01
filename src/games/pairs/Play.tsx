// A round of Two by Two: the ark at the top, the cards under it, and what Noah has to say at the foot. When everyone is
// aboard, the board makes way for your pal and a few kind words. Once things have settled, nothing here moves or ticks.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useOnShow } from '@/components/pets/anim';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { enterFade, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { say } from '@/lib/say';

import { LEVEL_NAMES, levelWord, type Level } from '../level';
import { LEAVE } from '../motion';
import { Button, GF, Pal, Panel, useGameFonts } from '../ui';
import { Ark, HOP_MS, IN_WINDOW, LANDED_MS } from './Ark';
import { Noah, skyOf } from './arkArt';
import { Card, Hop, SEEN_MS } from './Card';
import { artAt, Hollows } from './cardArt';
import { berthOf, cardAt, HEAD, marginOf, plan, spotAt, type Plan } from './layout';
import { noahSays, verseFor } from './lines';
import { early, isBegun, isDone, isGone, isPair, settle, sizeOf, turn, TWO_OF, type AnimalId, type Round, type SizeId } from './rules';

/** How long a pair is looked at before they set off, and how long two that are not a pair stay up. */
const PAIR_MS = SEEN_MS + 360;
const LOOK_MS = 1300;
/** The last two land, and the rainbow starts over the boat. Then the empty board goes, and then your pal comes. */
const BOARD_GOES_MS = LANDED_MS + 300;
const CLEARED_MS = BOARD_GOES_MS + LEAVE.duration;
/** When your pal is there, and the rainbow is nearly over: a hop, and hearts. */
const GLAD_AT_MS = 300;

export const turnsIn = (n: number): string => (n === 1 ? '1 turn' : `${n} turns`);
const named = (a: AnimalId) => a[0].toUpperCase() + a.slice(1);

/** How this round went, next to the best one at this level before it. Never a word of blame. */
function verdict(turns: number, level: Level, before: number | null): string {
  const went = `${turnsIn(turns)}${levelWord(level)}.`;
  if (before === null) return `${went} That is the one to beat.`;
  if (turns < before) return `${went} Your best yet.`;
  if (turns === before) return `${went} As good as your best.`;
  return `${went} Your best is ${before}.`;
}

export function Play({
  start,
  fresh,
  before,
  onKeep,
  onBack,
  onAgain,
}: {
  /** The round as it was when this page opened. */
  start: Round;
  /** It has just been dealt, rather than carried on with. */
  fresh: boolean;
  /** The best at this level before this round. */
  before: number | null;
  /** Called with the round each time it changes. */
  onKeep: (round: Round) => void;
  onBack: () => void;
  onAgain: () => void;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  const reduce = useReducedMotion();
  const showing = useOnShow();
  const fonts = useGameFonts();
  const [round, setRound] = useState(start);
  const [asking, setAsking] = useState(false);
  const [cleared, setCleared] = useState(false);

  // the page's own size, which on some Android phones is not quite the window's
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const w = box?.w ?? win.width;
  const h = box?.h ?? win.height;
  const p = useMemo(() => plan(start.size, { w, h, top: insets.top, bottom: insets.bottom, type: win.fontScale }), [start.size, w, h, insets.top, insets.bottom, win.fontScale]);

  const over = isDone(round);
  const two = round.up.length === 2;
  const pair = isPair(round);
  const { pairs, name, level } = sizeOf(round.size);
  const sky = skyOf(theme.isDark);

  useEffect(() => onKeep(round), [round, onKeep]);

  // two cards are showing: a moment to look at them, and then they go aboard, or turn back. (With the app put away, or
  // another page on top, they wait until there is somebody to look.)
  useEffect(() => {
    if (!two || !showing) return;
    const t = setTimeout(() => setRound(settle), pair ? PAIR_MS : LOOK_MS);
    return () => clearTimeout(t);
  }, [round, two, pair, showing]);

  // what is said to those who listen rather than look, and what is felt when the two of them see each other
  useEffect(() => {
    if (round === start || !round.up.length) return;
    const shown = round.cards[round.up[round.up.length - 1]];
    say(!two ? named(shown) : pair ? `${named(shown)}. A pair of ${TWO_OF[shown]}. ${round.aboard.length + 1} of ${pairs} pairs aboard.` : `${named(shown)}. Not a pair.`);
    if (!pair) return;
    const t = setTimeout(() => authHaptic('success'), reduce ? 0 : SEEN_MS);
    return () => clearTimeout(t);
  }, [round, start, two, pair, pairs, reduce]);

  // the boat feels them land, and so does the hand
  const landing = round.aboard.length > start.aboard.length && !over && !reduce;
  useEffect(() => {
    if (!landing) return;
    const t = setTimeout(softHaptic, HOP_MS);
    return () => clearTimeout(t);
  }, [landing, round.aboard.length]);

  // everyone is aboard: the last two land, the rainbow comes over, and the cards make way
  const result = verdict(round.turns, level, before);
  useEffect(() => {
    if (!over) return;
    const land = setTimeout(() => {
      prayerHaptic();
      say(`Everyone is aboard. ${result}`);
    }, reduce ? 0 : LANDED_MS);
    const clear = setTimeout(() => setCleared(true), reduce ? 0 : CLEARED_MS);
    return () => {
      clearTimeout(land);
      clearTimeout(clear);
    };
  }, [over, reduce, result]);

  const onTurn = useCallback((i: number) => {
    setAsking(false);
    setRound(r => turn(r, i));
  }, []);

  // the words go as the last two set off: the rainbow needs the sky. What Noah was saying goes with them, unchanged.
  const line = noahSays(round);
  const [said, setSaid] = useState(line);
  if (!over && said !== line) setSaid(line);
  const words = useSharedValue(1);
  useEffect(() => {
    if (over) words.set(reduce ? 0 : withTiming(0, LEAVE));
  }, [over, reduce, words]);
  const going = useAnimatedStyle(() => ({ opacity: words.get() }));

  return (
    <View
      style={{ flex: 1, backgroundColor: theme.bg }}
      onLayout={e => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0 && (Math.abs(width - w) > 1 || Math.abs(height - h) > 1)) setBox({ w: width, h: height });
      }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.scene}>
        <Ark size={round.size} w={w} at={p} aboard={round.aboard} first={early(round)} done={over} bow={p.head + 8} dark={theme.isDark} sand={theme.bg} />
      </View>

      {cleared ? null : <Board round={round} p={p} fresh={fresh} paired={pair} leaving={over} onTurn={onTurn} color={theme.bgSoft} ink={theme.line} />}
      {reduce ? null : <Hops size={round.size} cards={round.cards} aboard={round.aboard} from={start.aboard.length} p={p} />}

      <View style={[styles.head, { top: p.head, left: marginOf(w), right: marginOf(w) }]} pointerEvents="box-none">
        <PressScale accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={[styles.round, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <BackIcon size={16} color={theme.ink} />
        </PressScale>
        {fonts && !cleared ? (
          <Animated.View style={[styles.title, going]} accessible accessibilityRole="header" accessibilityLabel={`${name}, ${LEVEL_NAMES[level]}. ${turnsIn(round.turns)} so far. ${round.aboard.length} of ${pairs} pairs aboard.`}>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.name, { color: sky.ink }]}>{name}</Text>
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.turns, { color: sky.soft }]}>{round.turns ? turnsIn(round.turns) : 'Turn over two cards'}</Text>
          </Animated.View>
        ) : null}
        {cleared ? null : (
          <Animated.View style={going} pointerEvents={over ? 'none' : 'auto'} accessibilityElementsHidden={over} importantForAccessibility={over ? 'no-hide-descendants' : 'auto'}>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel="New round"
              onPress={() => (isBegun(round) ? setAsking(a => !a) : onAgain())}
              style={[styles.round, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Svg width={19} height={19} viewBox="0 0 24 24">
                <Path d="M19.4 12 a7.4 7.4 0 1 1 -2.3 -5.35 M17.5 2.9 V7.1 H13.3" stroke={theme.ink} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
            </PressScale>
          </Animated.View>
        )}
      </View>

      {!fonts ? null : cleared ? (
        <Finish round={round} result={result} top={p.shore} foot={Math.max(insets.bottom, 10)} tall={h - p.shore} side={marginOf(w)} onAgain={onAgain} onBack={onBack} />
      ) : asking ? (
        <Animated.View entering={reduce ? undefined : enterFade()} style={[styles.ask, { left: p.line.x, top: p.line.y, width: p.line.w, height: p.line.h }]}>
          <Button label="Start over" game="pairs" onPress={onAgain} style={styles.half} />
          <Button label="Keep going" kind="quiet" onPress={() => setAsking(false)} style={styles.half} />
        </Animated.View>
      ) : (
        <Animated.View style={[{ position: 'absolute', left: p.line.x, top: p.line.y, width: p.line.w, height: p.line.h }, going]}>
          <NoahSays text={said} />
        </Animated.View>
      )}
    </View>
  );
}

/* ------------------------------ the board ------------------------------ */

const Board = React.memo(function Board({ round, p, fresh, paired, leaving, onTurn, color, ink }: { round: Round; p: Plan; fresh: boolean; paired: boolean; leaving: boolean; onTurn: (i: number) => void; color: string; ink: string }) {
  const reduce = useReducedMotion();
  const places = useMemo(() => round.cards.map((_, i) => cardAt(p, i)), [round.cards, p]);
  const shown = useSharedValue(1);
  useEffect(() => {
    // (not before the last two have landed: until then it is the beach they all came from)
    if (leaving) shown.set(reduce ? 0 : withDelay(BOARD_GOES_MS, withTiming(0, LEAVE)));
  }, [leaving, reduce, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.get() }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="box-none">
      <Hollows places={places} w={p.card.w} h={p.card.h} color={color} ink={ink} />
      {round.cards.map((animal, i) => {
        const up = round.up.includes(i);
        // dealt like a wave coming up the sand, from the top left
        const wait = fresh ? 60 + ((i % p.cols) + Math.floor(i / p.cols)) * 34 : 0;
        return <Card key={i} i={i} animal={animal} up={up} gone={isGone(round, i)} paired={paired && up} x={places[i].x} y={places[i].y} w={p.card.w} h={p.card.h} wait={wait} onTurn={onTurn} />;
      })}
    </Animated.View>
  );
});

/** Everyone who has been found since this page opened, hopping aboard. */
const Hops = React.memo(function Hops({ size, cards, aboard, from, p }: { size: SizeId; cards: readonly AnimalId[]; aboard: readonly AnimalId[]; from: number; p: Plan }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {aboard.slice(from).flatMap((id, n) => {
        const berth = berthOf(size, from + n);
        // whoever is further left takes the place on the left
        const two = [cards.indexOf(id), cards.lastIndexOf(id)].map(i => cardAt(p, i)).sort((a, b) => a.x - b.x);
        return two.map((at, k) => {
          const spot = spotAt(p, berth.spots[k]);
          return <Hop key={`${id}${k}`} id={id} from={artAt(id, at.x, at.y, p.card.w, p.card.h)} to={berth.at === 'hole' ? { ...spot, s: spot.s * IN_WINDOW } : spot} second={k === 1} />;
        });
      })}
    </View>
  );
});

/** Noah, and the line he is saying. */
export function NoahSays({ text }: { text: string }) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  return (
    <View accessible accessibilityLabel={`Noah says: ${text}`} style={styles.says}>
      <Noah size={38} />
      <Animated.View key={text} entering={reduce ? undefined : FadeIn.duration(260)} style={{ flex: 1 }}>
        <Text maxFontSizeMultiplier={1.25} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.saying, { color: theme.inkSoft }]}>{text}</Text>
      </Animated.View>
    </View>
  );
}

/* ------------------------------ everyone is aboard ------------------------------ */

function Finish({ round, result, top, foot, tall, side, onAgain, onBack }: { round: Round; result: string; top: number; foot: number; tall: number; side: number; onAgain: () => void; onBack: () => void }) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const [hop, setHop] = useState(0);
  // the pal is glad once, as the rainbow comes down on the other side
  useEffect(() => {
    const t = setTimeout(() => setHop(1), GLAD_AT_MS);
    return () => clearTimeout(t);
  }, []);
  const enter = (n: number) => (reduce ? undefined : enterUp(n));
  const verse = verseFor(round);
  // a small phone has room for the pal, the words and the buttons; a taller one for a card round Noah, and a verse
  const size = tall > 540 ? 136 : tall > 400 ? 118 : 96;
  return (
    <View style={[styles.finish, { top: top - size * 0.2 + 8, paddingHorizontal: side, paddingBottom: foot + 2 }]}>
      <Animated.View entering={enter(0)}>
        <Pal size={size} hop={hop} cheer={hop} />
      </Animated.View>
      <Animated.View entering={enter(1)} style={{ marginTop: 6 }}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={[styles.done, { color: theme.ink }]}>Everyone is aboard.</Text>
        <Text maxFontSizeMultiplier={1.25} style={[styles.verdict, { color: theme.inkSoft }]}>{result}</Text>
      </Animated.View>
      <View style={{ flex: 1, justifyContent: 'space-evenly' }}>
        <Animated.View entering={enter(2)} style={styles.column}>
          {tall > 400 ? (
            <Panel style={styles.card}>
              <NoahSays text={noahSays(round)} />
            </Panel>
          ) : (
            <NoahSays text={noahSays(round)} />
          )}
        </Animated.View>
        {tall > 540 ? (
          <Animated.View entering={enter(3)} style={[styles.column, styles.measure]} accessible>
            <Text maxFontSizeMultiplier={1.2} style={[styles.verse, { color: theme.inkSoft }]}>{verse.text}</Text>
            <Text maxFontSizeMultiplier={1.2} style={[styles.ref, { color: theme.inkSoft }]}>{verse.ref}</Text>
          </Animated.View>
        ) : null}
      </View>
      <Animated.View entering={enter(4)} style={styles.column}>
        <Button label="Play again" game="pairs" onPress={onAgain} />
        <Button label="Choose another level" kind="plain" onPress={onBack} style={{ minHeight: 46, marginTop: 2 }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { position: 'absolute', left: 0, top: 0 },
  head: { position: 'absolute', height: HEAD, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  round: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, alignItems: 'center' },
  name: { fontFamily: GF.semi, fontSize: 19, lineHeight: 24 },
  turns: { fontFamily: GF.medium, fontSize: 14, lineHeight: 18, fontVariant: ['lining-nums'] },
  ask: { position: 'absolute', flexDirection: 'row', gap: 10 },
  half: { flex: 1, minHeight: 44, paddingHorizontal: 10 },
  says: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  saying: { fontFamily: GF.medium, fontSize: 15, lineHeight: 20 },
  finish: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  done: { fontFamily: GF.bold, fontSize: 26, lineHeight: 33, textAlign: 'center' },
  verdict: { fontFamily: GF.medium, fontSize: 16.5, lineHeight: 24, textAlign: 'center', marginTop: 2, fontVariant: ['lining-nums'] },
  column: { width: '100%', maxWidth: 460, alignSelf: 'center' },
  card: { paddingVertical: 11, paddingHorizontal: 14 },
  // (narrow enough that no verse leaves one word alone on its last line)
  measure: { maxWidth: 312 },
  verse: { fontFamily: GF.medium, fontSize: 15.5, lineHeight: 23, textAlign: 'center' },
  ref: { fontFamily: GF.semi, fontSize: 13.5, textAlign: 'center', marginTop: 6, fontVariant: ['lining-nums'] },
});
