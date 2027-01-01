// Ark Stack: the dove swings the pals over a little boat one at a time, you tap to let go, and the pile gets taller and
// wobblier until everybody goes for a swim. One thumb, no timer, and nobody is ever hurt.
//
// The rules are in src/games/ark/rules.ts, everything that moves is in world.ts, and Scene.tsx draws it. This file is
// the page round it: the title, the score, what is said, and how a game ends.
// It does not use GamePage, because the sky goes all the way up behind the title; it is laid out to match.

import { Stack } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeOut, type SharedValue, useAnimatedStyle, useFrameCallback, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { useOnShow } from '@/components/pets/anim';
import { getPet, type PetId } from '@/components/pets/registry';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { DURATION, EASE_OUT, enterFade, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { sceneryFor } from '@/games/ark/art';
import type { Crew } from '@/games/ark/bodies';
import { type Landing, readBests, SWIMMERS } from '@/games/ark/rules';
import { Scene } from '@/games/ark/Scene';
import { useCrew } from '@/games/ark/useCrew';
import { aboardWords, endingLine, GUST_WORDS, hangingWords, LANDED_WORDS, leanWords, levelSays, onLevel, shareLine, SWIM_WORDS } from '@/games/ark/words';
import { type News, newWorld, refit, rouse, type Setting, step, tap, wander, type World } from '@/games/ark/world';
import { type Level, Levels, useLevel } from '@/games/levels';
import { gameOf } from '@/games/list';
import { LEAVE, swell } from '@/games/motion';
import { BRIGHT } from '@/games/paint';
import { keyOf, markPlayed, useSaved } from '@/games/saved';
import { Button, GF, Panel, shareWords, useGameFonts } from '@/games/ui';
import { downloadUrl } from '@/lib/appLinks';
import { router } from '@/lib/nav';
import { usePetChoice } from '@/lib/pet';

const GAME = gameOf('ark')!;

/** The shortest time between two frames. Sixty a second is plenty: a screen that can do twice as many would only get warm. */
const FRAME_MS = 14;

// These run on the UI thread, where the game is played: a pal falls from just where it was seen.
function letGo(world: SharedValue<World>) {
  'worklet';
  world.set(tap(world.get()));
}
function moveOver(world: SharedValue<World>) {
  'worklet';
  world.set(wander(world.get()));
}
function wakeUp(world: SharedValue<World>) {
  'worklet';
  world.set(rouse(world.get()));
}
function fit(world: SharedValue<World>, setting: Setting) {
  'worklet';
  world.set(refit(world.get(), setting));
}

const launch = (setting: Setting, crew: Crew, seed: number): World => newWorld(setting, crew.all.map(p => ({ rise: p.rise, half: p.half })), crew.order, seed);

/** Whether a screen reader is on, for as long as the page is in front. (A browser always says yes, so there it is not asked.) */
function useScreenReader(showing: boolean): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!showing || Platform.OS === 'web') return;
    let live = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then(v => live && setOn(v))
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setOn);
    return () => {
      live = false;
      sub.remove();
    };
  }, [showing]);
  return on;
}

/** Swells for a moment, and springs back, each time `n` goes up: a little, or more when it is worth it. */
function Swelling({ n, more, children }: { n: number; more?: boolean; children: React.ReactNode }) {
  const calm = useReducedMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (n && !calm) scale.set(swell(more ? 1.25 : 1.12));
  }, [n, more, calm, scale]);
  const size = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return <Animated.View style={size}>{children}</Animated.View>;
}

/** Two short sentences stand better one under the other than with a lone word on the second line. */
const twoLines = (words: string) => words.replace('. ', '.\n');

/** Three swim rings: one is taken each time somebody goes in. */
function Rings({ used, ink }: { used: number; ink: string }) {
  return (
    <View accessible accessibilityLabel={`${used} of ${SWIMMERS} in the water`} style={{ flexDirection: 'row', gap: 5 }}>
      {Array.from({ length: SWIMMERS }, (_, i) => (
        <Swelling key={i} n={i < used ? 1 : 0} more>
          <Svg width={22} height={22} viewBox="0 0 22 22">
            {i < used ? (
              <>
                <Circle cx={11} cy={11} r={7.4} fill="none" stroke={BRIGHT.red} strokeWidth={6} />
                <Circle cx={11} cy={11} r={7.4} fill="none" stroke={BRIGHT.cream} strokeWidth={6} strokeDasharray="5.8 5.82" />
              </>
            ) : (
              <Circle cx={11} cy={11} r={7.4} fill="none" stroke={ink} strokeOpacity={0.66} strokeWidth={2.4} />
            )}
          </Svg>
        </Swelling>
      ))}
    </View>
  );
}

/** What React keeps of a game: enough to draw who is where. All the moving is in the shared world. */
type Play = {
  id: number;
  crew: Crew;
  turn: number;
  afloat: Readonly<Record<number, number>>;
  aboard: number;
  swimming: number;
  /** How the last one came down, and how many snug ones there have been in a row. */
  how: Landing['how'] | null;
  run: number;
  /** How many tens have just been reached: something lovely is going by. */
  tens: number;
};
const fresh = (id: number, crew: Crew): Play => ({ id, crew, turn: 0, afloat: {}, aboard: 0, swimming: 0, how: null, run: 0, tens: 0 });

export default function ArkGame() {
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const fonts = useGameFonts();
  const calm = useReducedMotion();
  const showing = useOnShow();
  const steady = useScreenReader(showing);
  const { petId } = usePetChoice();
  const makeCrew = useCrew(petId);
  const { level, setLevel } = useLevel('ark');
  const { value: bests, ready, save } = useSaved(keyOf('ark'), readBests);
  const best = bests[level];

  // One unit of the game is this many dp, so that every phone plays the same game.
  const k = Math.min(width / 310, height / 620);
  const tall = height / k;
  const top = insets.top + 8;
  // At first the dove flies under the title, and once the game is going, just under the score.
  const hangFirst = Math.max((top + 184) / k + 120, tall - 384);
  const hangPlay = (top + 58) / k + 110;
  // (a little less of it on the smallest phones, where the card needs the room)
  const sea = Math.min(300, Math.max(206, tall - 414));
  const setting = useMemo<Setting>(() => ({ tall, hangFirst, hangPlay, sea, calm, steady, level }), [tall, hangFirst, hangPlay, sea, calm, steady, level]);
  const scenery = useMemo(() => sceneryFor(theme), [theme]);

  /**
   * ready: the title is up. ending: it has gone wrong, and everybody is on the way in. over: the card is up.
   * leaving: the old picture fades, before a new game comes in.
   */
  const [stage, setStage] = useState<'ready' | 'play' | 'ending' | 'over' | 'leaving'>('ready');
  const [game, setGame] = useState<Play>(() => fresh(0, makeCrew(Date.now())));
  const [record, setRecord] = useState(false);
  const [say, setSay] = useState('');
  const [hangs, setHangs] = useState<{ off: number; snug: boolean; stuck: boolean } | null>(null);
  /** Nothing moves: nobody has tapped for a good while, or everybody has finished waving. */
  const [asleep, setAsleep] = useState(false);
  const [still, setStill] = useState(false);

  const [first] = useState(() => launch(setting, game.crew, 1));
  const world = useSharedValue<World>(first);
  useEffect(() => {
    scheduleOnUI(fit, world, setting);
  }, [world, setting]);

  const before = useRef(bests);
  useEffect(() => {
    before.current = bests;
  }, [bests]);
  /** This game has gone past the best there was. */
  const beaten = useRef(false);
  const warned = useRef(false);
  const blown = useRef(false);

  /** What the moving world has to tell, as it happens. */
  const hear = useCallback(
    (news: News[]) => {
      for (const n of news) {
        if (n.kind === 'begun') setStage('play');
        else if (n.kind === 'next') setGame(g => ({ ...g, turn: n.turn }));
        else if (n.kind === 'plop') {
          authHaptic('press');
          setGame(g => ({ ...g, afloat: { ...g.afloat, [n.k]: n.spot } }));
        } else if (n.kind === 'landed') {
          const { pile, how } = n;
          const ten = how !== 'slid' && pile.aboard % 10 === 0;
          if (ten) prayerHaptic();
          else if (how === 'snug') authHaptic('select');
          else softHaptic();
          // written down as it happens: whoever leaves in the middle keeps it
          if (how !== 'slid' && pile.aboard > before.current[n.level]) {
            beaten.current = true;
            before.current = { ...before.current, [n.level]: pile.aboard };
            save(before.current);
          }
          if (pile.over) {
            setStage('ending');
            setSay('');
          } else if (how === 'slid') setSay(SWIM_WORDS[pile.swimming] ?? '');
          else if (how === 'held' && Math.abs(pile.lean) > 0.6 && !warned.current) {
            warned.current = true;
            setSay(leanWords(pile.lean));
          }
          setGame(g => ({ ...g, how, aboard: pile.aboard, swimming: pile.swimming, run: pile.run || g.run, tens: ten ? pile.aboard / 10 : g.tens }));
        } else if (n.kind === 'hangs') setHangs({ off: n.off, snug: n.snug, stuck: n.stuck });
        else if (n.kind === 'gust') {
          if (!blown.current) setSay(GUST_WORDS);
          blown.current = true;
        } else if (n.kind === 'asleep') setAsleep(true);
        else if (n.kind === 'still') setStill(true);
        else if (n.kind === 'over') {
          markPlayed('ark');
          if (beaten.current) authHaptic('success');
          setRecord(beaten.current);
          setStill(false);
          setStage('over');
        }
      }
    },
    [save],
  );

  // The one thing that runs every frame, and only while there is something to see: not on another page or with the app
  // put away, not once everybody has finished waving, and not when nobody has been playing for a while.
  const frame = useFrameCallback(info => {
    'worklet';
    const since = info.timestamp - world.get().clock;
    if (since >= 0 && since < FRAME_MS) return;
    const next = step(world.get(), info.timestamp);
    world.set(next);
    if (next.news.length) scheduleOnRN(hear, next.news);
  }, false);
  // (Everybody can only have finished waving once a game is over: the last word of one can still come in when the next has
  // begun, and must not stop that.)
  const running = fonts && ready && showing && !asleep && !(still && (stage === 'over' || stage === 'leaving'));
  useEffect(() => {
    frame.setActive(running);
  }, [frame, running]);

  // What is said goes away by itself.
  useEffect(() => {
    if (!say) return;
    const timer = setTimeout(() => setSay(''), 3400);
    return () => clearTimeout(timer);
  }, [say]);

  const wake = useCallback(() => setAsleep(false), []);
  const gone = useCallback(() => setGame(g => ({ ...g, tens: 0 })), []);

  // Again: the old picture fades away first, and then the new game comes in.
  const shown = useSharedValue(1);
  const sight = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const again = () => {
    setStage('leaving');
    shown.set(withTiming(0, LEAVE));
  };
  useEffect(() => {
    if (stage !== 'leaving') return;
    const timer = setTimeout(() => {
      const now = Date.now();
      const crew = makeCrew(now);
      beaten.current = false;
      warned.current = false;
      world.set(launch(setting, crew, now));
      setGame(g => fresh(g.id + 1, crew));
      setStage('ready');
      setSay('');
      setHangs(null);
      setStill(false);
      shown.set(withTiming(1, { duration: DURATION.enter, easing: EASE_OUT }));
    }, LEAVE.duration);
    return () => clearTimeout(timer);
  }, [stage, makeCrew, setting, world, shown]);

  // The finger coming down is what counts, not the finger going up.
  const touch = Gesture.Tap()
    .maxDuration(60000)
    .onBegin(() => {
      if (asleep) {
        wakeUp(world);
        scheduleOnRN(wake);
      } else letGo(world);
    });

  const who = game.crew.all[game.crew.order[game.turn % game.crew.order.length]];
  const playing = stage === 'ready' || stage === 'play';
  const ending = stage === 'over' ? endingLine(game.aboard, game.id + game.turn) : '';
  // With a screen reader on, the page says how the last one landed, where the next one hangs, and how it all ended.
  const last = game.how ? `${LANDED_WORDS[game.how]} ${aboardWords(game.aboard)}. ` : '';
  const spoken = !steady ? '' : ending ? `${aboardWords(game.aboard)}. ${ending}` : playing && hangs ? `${last}${hangingWords(getPet(who.pet as PetId).species, hangs.off, hangs.snug, hangs.stuck)}` : '';
  useEffect(() => {
    if (spoken) AccessibilityInfo.announceForAccessibility(spoken);
  }, [spoken]);
  const byButton = (act: (w: SharedValue<World>) => void) => () => {
    setAsleep(false);
    scheduleOnUI(act, world);
  };
  // How hard it is: chosen before the first one is let go. A game is over in a minute or two, and then the choice is back.
  const pick = (next: Level) => {
    setLevel(next);
    setAsleep(false);
  };
  const choice = <Levels game="ark" level={level} onPick={pick} says={levelSays(calm, steady)} />;
  const resting = 'The dove is having a rest. Tap to carry on.';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* On newer iPhones a swipe anywhere on a page can go back, and a thumb that slides while it taps would end the
          game. Here only the edge of the screen does. */}
      <Stack.Screen options={{ fullScreenGestureEnabled: false }} />
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <Animated.View style={[StyleSheet.absoluteFill, sight]}>
        <Scene
          key={game.id}
          world={world}
          width={width}
          height={height}
          k={k}
          crew={game.crew}
          scenery={scenery}
          night={theme.isDark}
          turn={game.turn}
          afloat={game.afloat}
          run={game.run}
          tens={game.tens}
          onGone={gone}
          cap={GAME.color}
          ink={theme.ink}
        />
      </Animated.View>
      <GestureDetector gesture={touch}>
        {/* With a screen reader on it is a picture, and two buttons let go and move over. For a voice ("tap let go") or a switch it is the button. */}
        <View
          accessible
          accessibilityRole={playing && !steady ? 'button' : 'image'}
          accessibilityLabel={playing && !steady ? 'Let go' : `A little ark on the water. ${aboardWords(game.aboard)}.`}
          style={StyleSheet.absoluteFill}
          collapsable={false}
        />
      </GestureDetector>

      <View pointerEvents="box-none" style={{ paddingHorizontal: 20, paddingTop: top }}>
        <View pointerEvents="box-none" style={styles.row}>
          <View style={styles.side}>
            <PressScale accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={[styles.back, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <BackIcon size={16} color={theme.ink} />
            </PressScale>
          </View>
          {fonts && (stage === 'play' || stage === 'ending') ? (
            <>
              <Animated.View entering={enterFade()} exiting={FadeOut.duration(LEAVE.duration)}>
                <Swelling n={game.aboard} more={game.aboard % 10 === 0}>
                  <Text accessibilityLabel={aboardWords(game.aboard)} maxFontSizeMultiplier={1.2} style={[styles.score, { color: theme.ink }]}>{game.aboard}</Text>
                </Swelling>
              </Animated.View>
              <Animated.View entering={enterFade()} exiting={FadeOut.duration(LEAVE.duration)} style={[styles.side, { alignItems: 'flex-end' }]}>
                <Rings used={game.swimming} ink={theme.ink} />
              </Animated.View>
            </>
          ) : null}
        </View>
        {fonts && stage === 'ready' ? (
          <Animated.View entering={enterFade()} exiting={FadeOut.duration(LEAVE.duration)} pointerEvents="none">
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>{GAME.name}</Text>
            <Text maxFontSizeMultiplier={1.3} style={[styles.line, { color: theme.ink }]}>{GAME.line}</Text>
            {best ? <Text maxFontSizeMultiplier={1.3} style={[styles.best, { color: theme.ink }]}>{`Your best${onLevel(level)} is ${best}.`}</Text> : null}
          </Animated.View>
        ) : null}
      </View>

      {/* in the sky, under whoever is about to be let go: that is where you are looking */}
      {fonts && stage === 'ready' && !steady ? (
        <Animated.View key={asleep ? 'rest' : 'tap'} entering={enterFade()} exiting={FadeOut.duration(DURATION.quick)} pointerEvents="none" style={[styles.middle, { top: hangFirst * k + 20 }]}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.hint, { color: theme.ink }]}>{asleep ? twoLines(resting) : 'Tap anywhere to let go.'}</Text>
        </Animated.View>
      ) : null}

      {fonts && stage === 'over' ? (
        <View pointerEvents="box-none" style={[styles.middle, { top: top + 52, bottom: (sea + 104) * k }]}>
          <Animated.View entering={enterUp()} exiting={FadeOut.duration(LEAVE.duration)} style={styles.card}>
            <Panel style={styles.end}>
              <View style={styles.result}>
                <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={[styles.aboard, { color: theme.ink }]}>{aboardWords(game.aboard)}</Text>
                <Text maxFontSizeMultiplier={1.2} style={[styles.record, { color: theme.inkSoft }]}>{record ? `Your best yet${onLevel(level)}` : `Best${onLevel(level)} ${best}`}</Text>
              </View>
              <Text maxFontSizeMultiplier={1.3} style={[styles.ending, { color: theme.inkSoft }]}>{ending}</Text>
              <View style={styles.buttons}>
                <Button label="Again" game="ark" onPress={again} style={{ flex: 1 }} />
                <Button label="Share" kind="quiet" onPress={() => shareWords(`${shareLine(game.aboard, level)} ${downloadUrl()}`)} style={{ flex: 1 }} />
              </View>
            </Panel>
          </Animated.View>
        </View>
      ) : null}

      {fonts && playing ? (
        <View pointerEvents="box-none" style={[styles.foot, { paddingBottom: insets.bottom + 8 }]}>
          {steady ? (
            <Panel style={{ alignSelf: 'stretch' }}>
              <Text maxFontSizeMultiplier={1.4} style={[styles.hint, { color: theme.ink }]}>{spoken}</Text>
              <View style={styles.buttons}>
                <Button label="Let go" game="ark" onPress={byButton(letGo)} style={{ flex: 1 }} />
                <Button label="Move over" kind="quiet" disabled={!!hangs?.stuck} onPress={byButton(moveOver)} style={{ flex: 1, opacity: hangs?.stuck ? 0.45 : 1 }} />
              </View>
              {stage === 'ready' ? <View style={{ marginTop: 16 }}>{choice}</View> : null}
            </Panel>
          ) : stage === 'ready' ? (
            <Animated.View entering={enterUp(2)} exiting={FadeOut.duration(DURATION.quick)} style={[styles.choice, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              {choice}
            </Animated.View>
          ) : asleep || say ? (
            <Animated.View key={say} entering={enterFade()} exiting={FadeOut.duration(DURATION.quick)} pointerEvents="none" style={[styles.said, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={[styles.hint, { color: theme.ink }]}>{twoLines(asleep ? resting : say)}</Text>
            </Animated.View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 44 },
  side: { width: 80, alignItems: 'flex-start' },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  score: { fontFamily: GF.bold, fontSize: 42, lineHeight: 52, minWidth: 80, textAlign: 'center', fontVariant: ['lining-nums'] },
  title: { fontFamily: GF.semi, fontSize: 32, lineHeight: 40, marginTop: 10, letterSpacing: -0.3 },
  line: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22, marginTop: 2 },
  best: { fontFamily: GF.semi, fontSize: 15, lineHeight: 22, marginTop: 2, fontVariant: ['lining-nums'] },
  middle: { position: 'absolute', left: 20, right: 20, alignItems: 'center', justifyContent: 'center' },
  card: { width: '100%', maxWidth: 420 },
  end: { paddingTop: 13, paddingBottom: 16 },
  result: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 12 },
  aboard: { fontFamily: GF.bold, fontSize: 27, lineHeight: 34, fontVariant: ['lining-nums'] },
  record: { fontFamily: GF.semi, fontSize: 15, lineHeight: 22, fontVariant: ['lining-nums'] },
  ending: { fontFamily: GF.medium, fontSize: 17, lineHeight: 25, marginTop: 6 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  foot: { position: 'absolute', left: 20, right: 20, bottom: 0, alignItems: 'center' },
  choice: { alignSelf: 'stretch', borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 10 },
  said: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingVertical: 9, paddingHorizontal: 16 },
  hint: { fontFamily: GF.semi, fontSize: 15.5, lineHeight: 22, textAlign: 'center' },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
