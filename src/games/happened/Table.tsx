// A round being played: a stack of cards at the storyteller's corner, with your pal looking over the top of it, and the
// two answers underneath. Every answer goes into the saved round at once, so the game can be left at any card.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { PressScale } from '@/components/saint/GroupKit';
import { EASE_OUT, enterUp, SPRING_LAND } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { useSay } from '@/lib/say';

import type { Level } from '../level';
import { gameOf } from '../list';
import { Button, GamePage, GF } from '../ui';
import { Card, HIT_MS, LEAVE_MS, type Side, STAMP_MS, TURN_MS } from './Card';
import { Choose, LevelButton } from './Choose';
import { inkFor, padColor } from './paper';
import { FOOT, hasLine, layOut } from './place';
import { isLong, isOver, levelOf, missesLeft, type Round, rowAt } from './rules';
import { Onlooker, Street, usePhone } from './Street';
import { NO, toldWords, whichOne, YES } from './words';

const GAME = gameOf('happened')!;

export function Table({ round, first, level, onSay, onLevel, onDone }: {
  round: Round;
  /** What the next round will be played at. This one keeps its own. */
  level: Level;
  /** Another level was picked: for this round, or for the next one once this is over. */
  onLevel: (next: Level) => void;
  /** Nobody has finished a round on this phone yet: the first card says how it is done. */
  first: boolean;
  onSay: (yes: boolean) => void;
  /** The last card has been read and has left the table. */
  onDone: () => void;
}) {
  const { theme } = useTheme();
  const reduced = useReducedMotion();
  const ink = inkFor(theme);

  // The card on top is the last one answered while its back is showing, and the next one otherwise.
  const [told, setTold] = useState<'' | 'by hand' | 'by button'>('');
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState<Side>(0);
  const [hops, setHops] = useState(0);
  const [hearts, setHearts] = useState(0);
  const [stirs, setStirs] = useState(0);
  const [choosing, setChoosing] = useState(false);
  const [reading, setReading] = useState(false);
  const at = round.said.length - (told ? 1 : 0);
  const card = round.cards[at];
  const said = told ? round.said[at] : undefined;
  const right = said === card.yes;
  const last = told ? isOver(round) : at === round.cards.length - 1;
  const row = told ? rowAt(round, at) : 0;
  const [began] = useState(at);

  const front = useSharedValue(at);
  const pull = useSharedValue(0);
  const puzzled = useSharedValue(0);
  // The card answered last, so that two quick taps are one answer. And a button does nothing for a card that has only
  // just come up: that is the second half of a double tap on Next.
  const answered = useRef(at - 1);
  const justUp = useRef(true);
  useEffect(() => {
    justUp.current = true;
    const t = setTimeout(() => {
      justUp.current = false;
    }, 280);
    return () => clearTimeout(t);
  }, [at]);

  const say = (yes: boolean, byHand = false) => {
    if (told || (justUp.current && !byHand) || answered.current >= at) return;
    answered.current = at;
    if (!byHand) authHaptic('press');
    pull.set(withTiming(yes ? 1 : -1, { duration: 120 }));
    onSay(yes);
    setTold(byHand ? 'by hand' : 'by button');
  };
  const goOn = (side: Side, byButton = false) => {
    if (!told || !open || leaving) return;
    if (!byButton) softHaptic(); // the button is felt by itself
    setLeaving(side);
    front.set(reduced ? at + 1 : withTiming(at + 1, { duration: LEAVE_MS + 40, easing: EASE_OUT }));
    puzzled.set(withTiming(0, { duration: reduced ? 0 : 220 }));
  };
  // It leaves to the side it belongs on, unless a finger takes it somewhere else.
  const home: Side = card.yes ? 1 : -1;
  const pulled = (side: Side) => (told ? goOn(side) : say(side > 0, true));
  const lookUp = useCallback(() => setReading(true), []);
  // While a card's back is showing, a tap anywhere goes on: all but the last one, which takes the button, so that a stray
  // tap does not skip the end of it. Before it has been answered, a tap makes it stir, to show that it can be pulled.
  const tapped = () => {
    if (choosing) setChoosing(false);
    else if (told) {
      if (!last) goOn(home);
    } else if (!reduced && !justUp.current) {
      softHaptic();
      setStirs(n => n + 1);
    }
  };

  const pick = (to: Level) => {
    // (new cards: everything on the table begins again)
    if (!round.said.length) {
      answered.current = -1;
      pull.set(0);
      puzzled.set(0);
      front.set(0);
      setTold('');
      setOpen(false);
      setLeaving(0);
      setHearts(0);
      setStirs(0);
    }
    onLevel(to);
  };

  // The card can be sent on once its back has come round, and not before: a second tap on an answer must not skip what
  // really happened.
  useEffect(() => {
    if (!told) return;
    const t = setTimeout(() => setOpen(true), reduced ? 200 : STAMP_MS + TURN_MS * 0.6);
    return () => clearTimeout(t);
  }, [told, reduced]);
  // One beat: the stamp hits the card, it is felt, and the pal jumps, or puts its head on one side. Hearts are kept for
  // every third one right in a row, and for the last card.
  const cheers = right && (row % 3 === 0 || last);
  useEffect(() => {
    if (!told) return;
    const t = setTimeout(
      () => {
        authHaptic(right ? 'success' : 'error');
        if (right) setHops(n => n + 1);
        else puzzled.set(reduced ? 1 : withSpring(1, SPRING_LAND));
        if (cheers) setHearts(1);
      },
      reduced ? 200 : (told === 'by hand' ? 0 : STAMP_MS) + HIT_MS,
    );
    return () => clearTimeout(t);
  }, [told, right, cheers, reduced, puzzled]);
  const third = !!told && !right && levelOf(round) === 'hard' && missesLeft(round) <= 0;
  useSay(told && toldWords(card, right, at, row, third));

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(
      () => {
        if (last) return onDone();
        pull.set(0);
        // (again: somebody quick is gone before the pal has even heard)
        puzzled.set(withTiming(0, { duration: reduced ? 0 : 220 }));
        setLeaving(0);
        setOpen(false);
        setHearts(0);
        setStirs(0);
        setTold('');
      },
      reduced ? 0 : LEAVE_MS,
    );
    return () => clearTimeout(t);
  }, [leaving, last, onDone, pull, puzzled, reduced]);

  // The stack takes the room between the title and the answers; the pal looks out over the top of it. Worked out before
  // the page has been laid out, so that nothing jumps, and then put right by the page itself.
  const [page, setPage] = useState(0);
  const [room, setRoom] = useState(0);
  const phone = usePhone(page);
  const place = layOut(phone, room || undefined);
  const { w, h, left, top, peek } = place;
  const shown = [3, 2, 1, 0].map(k => at + k).filter(i => i < round.cards.length);

  const over = !!told && last;
  // (from here on a level that is picked is for the next round, and the cards on the table stay)
  const later = over || isLong(round);
  return (
    <>
      {/* (Screen readers have the button every time. This is never `disabled`: everything inside it would count as disabled too.) */}
      <Pressable style={{ flex: 1, cursor: 'auto' }} accessible={false} focusable={false} onPress={tapped} onLayout={e => setPage(Math.round(e.nativeEvent.layout.height))}>
        <GamePage
          title={GAME.name}
          subtitle={hasLine(phone.H) ? GAME.line : undefined}
          scroll={false}
          scene={<Street edge={place.edge} />}
          right={<LevelButton level={over ? level : levelOf(round)} open={choosing} onPress={() => setChoosing(c => !c)} />}
          footer={
            <View style={styles.foot}>
              {choosing ? (
                <Animated.View entering={reduced ? undefined : FadeIn.duration(160)}>
                  <Button label={round.said.length ? 'Back to the cards' : 'Play'} game="happened" onPress={() => setChoosing(false)} style={{ minHeight: FOOT }} />
                </Animated.View>
              ) : open ? (
                <Animated.View entering={reduced ? undefined : FadeIn.duration(160)}>
                  <Button label={last ? 'See how you did' : 'Next'} game="happened" onPress={() => goOn(home, true)} style={{ minHeight: FOOT }} />
                </Animated.View>
              ) : (
                <Animated.View style={styles.answers} entering={reduced || at === began ? undefined : FadeIn.duration(160)}>
                  <Answer yes={false} pull={pull} off={!!told} onPress={() => say(false)} />
                  <Answer yes pull={pull} off={!!told} onPress={() => say(true)} />
                </Animated.View>
              )}
            </View>
          }>
          <View style={{ flex: 1 }} onLayout={e => setRoom(Math.round(e.nativeEvent.layout.height))}>
            {room ? (
              <Animated.View style={{ flex: 1 }} entering={reduced ? undefined : enterUp()}>
                <Onlooker place={place} top={top} hop={hops} cheer={hearts} puzzled={puzzled} />
                <View pointerEvents="box-none" style={{ position: 'absolute', top: top + peek, left, width: w, height: h }}>
                  {shown.map(i => (
                    <Card
                      key={i}
                      card={round.cards[i]}
                      i={i}
                      which={whichOne(round, i)}
                      w={w}
                      h={h}
                      ink={ink}
                      front={front}
                      pull={pull}
                      top={i === at}
                      bare={i === at + 3}
                      covered={choosing}
                      pullable={i === at && !leaving && !choosing && (!told || open)}
                      said={i === at ? said : undefined}
                      byHand={i === at && told === 'by hand'}
                      row={i === at ? row : 0}
                      third={i === at && third}
                      leaving={i === at ? leaving : 0}
                      reduced={reduced}
                      hint={first && i === 0 ? (reduced ? 'Tap your answer below.' : 'Pull me to one side, or tap below.') : undefined}
                      stirs={i === at ? stirs : 0}
                      onLook={levelOf(round) === 'easy' ? lookUp : undefined}
                      onRead={i === at && open && !choosing ? lookUp : undefined}
                      onPull={i === at ? pulled : undefined}
                    />
                  ))}
                  {choosing ? <Choose level={later ? level : levelOf(round)} round={later ? undefined : round} onPick={pick} /> : null}
                </View>
              </Animated.View>
            ) : null}
          </View>
        </GamePage>
      </Pressable>
      {/* Easy is an open book: the place is looked up in the app's own Bible, over the table. Once a card has turned over
          that can be done at every level. */}
      {reading ? <BiblePassageReader references={[card.ref]} onClose={() => setReading(false)} backLabel="Back to the cards" /> : null}
    </>
  );
}

/** One of the two answers. Its arrow points the way the card would be pulled, and it lights up as the card comes. */
function Answer({ yes, pull, off, onPress }: { yes: boolean; pull: SharedValue<number>; off: boolean; onPress: () => void }) {
  const { theme } = useTheme();
  const color = padColor(yes, theme);
  const way = yes ? 1 : -1;
  const lit = useAnimatedStyle(() => ({ opacity: Math.max(0, pull.get() * way) }));
  // On the narrowest phones "It happened" and its arrow only just fit.
  const narrow = useWindowDimensions().width < 350;
  return (
    <PressScale
      haptic={null}
      accessibilityRole="button"
      accessibilityLabel={yes ? YES : NO}
      accessibilityState={{ disabled: off }}
      onPress={onPress}
      style={[styles.answer, { backgroundColor: theme.surface, borderColor: theme.line }, narrow ? { gap: 6, paddingHorizontal: 8 } : null]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.lit, { borderColor: color, backgroundColor: `${color}26` }, lit]} />
      {yes ? null : <Arrow color={color} way={way} />}
      <Text maxFontSizeMultiplier={1.25} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.answerText, { color: theme.ink, fontSize: narrow ? 16.5 : 17.5 }]}>{yes ? YES : NO}</Text>
      {yes ? <Arrow color={color} way={way} /> : null}
    </PressScale>
  );
}

function Arrow({ color, way }: { color: string; way: number }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" style={{ transform: [{ scaleX: way }] }}>
      <Path d="M4 12 H19.5 M13 5.5 L19.5 12 L13 18.5" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  foot: { height: FOOT, width: '100%', maxWidth: 480, alignSelf: 'center', justifyContent: 'center' },
  answers: { flexDirection: 'row', gap: 12 },
  answer: { flex: 1, height: FOOT, borderRadius: FOOT / 2, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingHorizontal: 10 },
  answerText: { flexShrink: 1, fontFamily: GF.semi },
  lit: { borderRadius: FOOT / 2, borderWidth: 2 },
});
