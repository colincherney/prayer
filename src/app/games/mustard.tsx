// Mustard Seed. Swipe, and everything in the garden slides; two of a kind that meet grow into something bigger: a seed, a
// sprout, a bush, and in the end the great tree of the parable with birds living in it. It is a kind garden: a move can
// be taken back, as often as you like, and so can a whole new garden. It is saved after every move.
// Easy has a bigger bed, and Hard a stone in it. Each of the three has its own garden, which waits while you are in another.
// The rules are in src/games/mustard/rules.ts, the drawings in plants.tsx, the bed in Bed.tsx, the row and the words under
// it in Under.tsx, the choice of a level in Choose.tsx, the endings in Endings.tsx. The picture at the top is in
// src/games/scenes/MustardScene.tsx.

import { Stack } from 'expo-router';
import React, { memo, useCallback, useEffect, useState } from 'react';
import { AccessibilityInfo, type AccessibilityActionEvent, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeOut, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useOnShow } from '@/components/pets/anim';
import { petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { EASE_OUT, enterFade, SPRING_SNAP } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { type Level, LEVEL_NAMES } from '@/games/level';
import { gameOf } from '@/games/list';
import { GLAD_MS, LEAVE } from '@/games/motion';
import { Bed, bedOf, MEET } from '@/games/mustard/Bed';
import { Choose, LevelButton } from '@/games/mustard/Choose';
import { BirdsCome, GardenFull } from '@/games/mustard/Endings';
import { biggest, type Dir, DIRS, isFull, type Play, sideOf, STAGES, TOP } from '@/games/mustard/rules';
import { type Said, Under, underHeight } from '@/games/mustard/Under';
import { useBeats } from '@/games/mustard/useBeats';
import { useGardens } from '@/games/mustard/useGarden';
import { EASE, gardenSaid, inTwo, LEVEL_SAYS, told } from '@/games/mustard/words';
import { markPlayed } from '@/games/saved';
import { MustardScene } from '@/games/scenes/MustardScene';
import { Button, GamePage, Pal } from '@/games/ui';

const GAME = gameOf('mustard')!;
/** The walled garden behind the bed. It is big, and nothing that happens in the bed draws it again. */
const Yard = memo(MustardScene);

// A finger has to travel this far before its swipe has a direction. A quick flick counts even when it was shorter.
const SWIPE = 18;
const FLICK = { far: 9, fast: 320 };
// The strip along the left edge of the screen is never the garden's: it is where a phone is swiped to go back.
const EDGE = 24;
// How wide "Mustard Seed" is at the top of the page, for keeping the pal off it on a narrow phone. Where there is no room
// for a pal this big, there is none.
const TITLE = 196;
const LEAST = 48;

/** Which way a finger went. */
function wayOf(dx: number, dy: number): Dir {
  'worklet';
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

const NUDGE: Record<Dir, { x: number; y: number }> = { left: { x: -5, y: 0 }, right: { x: 5, y: 0 }, up: { x: 0, y: -5 }, down: { x: 0, y: 5 } };

const PLANTED: Said = ['A fresh garden. Want the old one?', 'Just take it back.'];

export default function MustardGame() {
  const { theme } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { level, play, ready, show, pick, slide, back, again, ease } = useGardens();
  const [choosing, setChoosing] = useState(false);
  const later = useBeats();
  const onShow = useOnShow();
  const [room, setRoom] = useState(0);
  const [foot, setFoot] = useState(0);
  const [hop, setHop] = useState(0);
  const [cheer, setCheer] = useState(0);
  // what to say about a garden that has just taken the place of another
  const [fresh, setFresh] = useState<Said | null>(null);
  const [birds, setBirds] = useState<'no' | 'soon' | 'here'>('no');
  // the full garden that has been looked at for long enough
  const [seen, setSeen] = useState<Play['now'] | null>(null);

  const nx = useSharedValue(0);
  const ny = useSharedValue(0);
  const busy = birds !== 'no';
  const slideTo = useCallback(
    (dir: Dir) => {
      if (!ready || busy) return;
      const step = slide(dir);
      if (!step) {
        // nothing can go that way: the bed gives a little and comes back
        const by = NUDGE[dir];
        nx.set(withSequence(withTiming(by.x, { duration: 60, easing: EASE_OUT }), withSpring(0, SPRING_SNAP)));
        ny.set(withSequence(withTiming(by.y, { duration: 60, easing: EASE_OUT }), withSpring(0, SPRING_SNAP)));
        authHaptic('select', false);
        AccessibilityInfo.announceForAccessibility(`Nothing can slide ${dir}.`);
        return;
      }
      setFresh(null);
      setChoosing(false);
      const full = isFull(step.play.now);
      const last = step.first && step.play.best === TOP;
      if (last) setBirds('soon');
      // all in one beat, as they meet and not as the finger leaves: what the hand feels, and the pal's hop
      later(MEET, () => {
        if (last) prayerHaptic();
        else if (step.first) authHaptic('success');
        else if (step.made.length) softHaptic();
        if (step.grew) setHop(n => n + 1);
        if (step.first) setCheer(n => n + 1);
      });
      if (step.first || full) markPlayed(GAME.id);
      AccessibilityInfo.announceForAccessibility(told(step, dir));
    },
    [ready, busy, slide, later, nx, ny],
  );
  // the pal that comes back when a sheet has gone has nothing to be glad about yet
  const calm = () => {
    setHop(0);
    setCheer(0);
  };
  // another garden comes into view: there is time to look at it, whatever state it is in
  const turn = () => {
    calm();
    setFresh(null);
    setSeen(null);
  };
  const takeItBack = () => {
    if (!back()) return;
    calm();
    setChoosing(false);
    setFresh(null);
    AccessibilityInfo.announceForAccessibility('Taken back.');
  };
  const startAgain = () => {
    if (!again()) return;
    calm();
    setChoosing(false);
    setFresh(PLANTED);
    AccessibilityInfo.announceForAccessibility('A new garden, with two seeds in it.');
  };
  const pickLevel = (next: Level) => {
    turn();
    pick(next);
    AccessibilityInfo.announceForAccessibility(`${LEVEL_NAMES[next]}. ${LEVEL_SAYS[next]}`);
  };
  const makeItEasier = () => {
    const done = EASE[level]?.done;
    const step = done ? ease() : null;
    if (!done || !step) return;
    turn();
    // (it has taken the place of the garden at that level, if there was one: that can be had back)
    setFresh([done, step.play.past.length > 1 ? 'The garden that was here? Just take it back.' : 'Two of a kind join and grow.']);
    setChoosing(false);
    AccessibilityInfo.announceForAccessibility(done);
  };
  const onAct = useCallback(
    (e: AccessibilityActionEvent) => {
      const dir = DIRS.find(d => d === e.nativeEvent.actionName);
      if (dir) slideTo(dir);
    },
    [slideTo],
  );

  // A full garden is there to be looked at before anything is said about it, and so is the tree before its birds come.
  const full = ready && isFull(play.now);
  useEffect(() => {
    if (!full) return;
    const timer = setTimeout(() => setSeen(play.now), GLAD_MS);
    return () => clearTimeout(timer);
  }, [full, play.now]);
  useEffect(() => {
    if (birds !== 'soon') return;
    const timer = setTimeout(() => setBirds('here'), GLAD_MS);
    return () => clearTimeout(timer);
  }, [birds]);
  const ended = full && seen === play.now && !busy;
  const covered = ended || birds === 'here';

  // On the web, the arrow keys.
  useEffect(() => {
    if (Platform.OS !== 'web' || covered || !onShow) return;
    const down = (e: KeyboardEvent) => {
      const dir = DIRS.find(d => e.key.toLowerCase() === `arrow${d}`);
      if (!dir || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      if (!e.repeat) slideTo(dir);
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [covered, onShow, slideTo]);

  /* ------------------------------ where everything goes ------------------------------ */

  const small = height < 700;
  const pad = width < 360 ? 16 : 20;
  const scale = Math.min(fontScale, 1.3);
  // The bed is as big as the page is wide, unless the page is too short for that and everything under it.
  const wide = Math.min(width - pad * 2, 470);
  const chip = Math.floor((wide - 34) / STAGES.length);
  const under = underHeight(chip, small, scale);
  const side = sideOf(play.now);
  const most = Math.max(120, Math.min(wide, room - under - 24));
  const bed = bedOf(most, side);
  // (the same for every level, or the page would stir a little when another one is picked)
  const tall = bedOf(most).height;
  const spare = Math.max(0, room - tall - under);
  const gap = (share: number, most: number) => Math.round(Math.min(most, Math.max(6, spare * share)));
  // (on an iPad the picture is drawn larger, and needs more room over the bed: the title would lie across its wall)
  const [over, above, between] = [gap(0.26, width >= 700 ? 110 : 30), gap(0.26, 28), gap(0.14, 14)];
  // The pal stands on the far corner of the bed, as large as the room beside the title lets it be.
  const inset = small ? 5 : 12;
  const pal = Math.min(small ? 62 : 98, (width + bed.width) / 2 - inset - 28 - TITLE * scale);
  // In the picture, the foot of the wall is a little under the top of the bed. Where the words come down close to the bed
  // the wall ducks behind it: there is a brown gate in it, and dark words cannot be read on that. (The picture is drawn
  // for a page 390 wide.)
  const ground = Math.round((height - insets.bottom - 22 - foot - room + over + (over < 22 ? 40 : 11)) / Math.max(1, width / 390));
  // On the narrowest phones with the largest letters the title would run into the trunk of the tree: no picture then.
  const clear = 20 + TITLE * scale <= width / 2 + 88;

  /* ------------------------------ the swipe ------------------------------ */

  const x0 = useSharedValue(0);
  const y0 = useSharedValue(0);
  const spent = useSharedValue(0);
  const swipe = Gesture.Pan()
    .enabled(ready && !busy && !covered)
    .maxPointers(1)
    .minDistance(FLICK.far)
    .hitSlop({ left: -EDGE })
    .onBegin(e => {
      x0.set(e.absoluteX);
      y0.set(e.absoluteY);
      spent.set(0);
    })
    .onUpdate(e => {
      // one move for each swipe, as soon as it is clear which way it goes
      if (spent.get() === 1) return;
      const dx = e.absoluteX - x0.get();
      const dy = e.absoluteY - y0.get();
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return;
      spent.set(1);
      scheduleOnRN(slideTo, wayOf(dx, dy));
    })
    .onEnd(e => {
      if (spent.get() === 1) return;
      const dx = e.absoluteX - x0.get();
      const dy = e.absoluteY - y0.get();
      if (Math.max(Math.abs(dx), Math.abs(dy)) < FLICK.far || Math.max(Math.abs(e.velocityX), Math.abs(e.velocityY)) < FLICK.fast) return;
      spent.set(1);
      scheduleOnRN(slideTo, wayOf(dx, dy));
    });
  const nudge = useAnimatedStyle(() => ({ transform: [{ translateX: nx.get() }, { translateY: ny.get() }] }));

  const now = biggest(play.now);
  return (
    <View style={{ flex: 1 }}>
      {/* From iOS 26 on a swipe to the right from anywhere on a page goes back. Here it slides the garden instead; from
          the edge of the screen it still goes back. */}
      <Stack.Screen options={{ fullScreenGestureEnabled: false }} />
      <View style={{ flex: 1 }} accessibilityElementsHidden={covered} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} aria-hidden={covered}>
        <GamePage
          title={GAME.name}
          subtitle={small ? undefined : inTwo(GAME.line)}
          scroll={false}
          right={<LevelButton level={level} open={choosing} disabled={!ready || busy} onPress={() => setChoosing(c => !c)} />}
          scene={clear && room > 0 && foot > 0 ? <Yard ground={ground} height={ground + 70} mood={now === TOP && birds !== 'soon' ? 'won' : 'play'} /> : null}
          footer={
            <View style={styles.buttons} onLayout={e => setFoot(e.nativeEvent.layout.height)}>
              <Button label="Take it back" kind="quiet" disabled={!ready || !play.past.length || busy} onPress={takeItBack} style={[styles.button, small && styles.low]} />
              <Button label="Plant again" kind="quiet" disabled={!ready || busy} onPress={startAgain} style={[styles.button, small && styles.low]} />
            </View>
          }>
          <View style={{ flex: 1 }} onLayout={e => setRoom(Math.floor(e.nativeEvent.layout.height))}>
            {ready && room > 0 ? (
              <GestureDetector gesture={swipe}>
                <View collapsable={false} style={{ flex: 1, alignItems: 'center', paddingTop: over }}>
                  <Animated.View style={[{ width: bed.width, height: tall }, nudge]}>
                    <Animated.View key={level} entering={enterFade()} exiting={FadeOut.duration(LEAVE.duration)}>
                      <Bed width={most} side={side} stone={play.now.stone} dark={theme.isDark} show={show} label={gardenSaid(play.now)} onAct={onAct} />
                    </Animated.View>
                    {/* (under a sheet it is not here: it has gone to look at what you grew) */}
                    {pal >= LEAST && !covered ? (
                      <Animated.View
                        entering={enterFade()}
                        exiting={FadeOut.duration(LEAVE.duration)}
                        pointerEvents="box-none"
                        style={{ position: 'absolute', right: inset, top: 5 - petFeetOffset(pal) }}>
                        <Pal size={pal} hop={hop} cheer={cheer} bare />
                      </Animated.View>
                    ) : null}
                  </Animated.View>
                  {choosing ? (
                    <Choose level={level} small={small} width={wide} height={above + under + between} onPick={pickLevel} />
                  ) : (
                    <Under
                      key={level}
                      level={level}
                      now={now}
                      best={play.best}
                      fresh={fresh}
                      small={small}
                      scale={scale}
                      chip={Math.min(chip, Math.floor((bed.width - 20) / STAGES.length))}
                      width={bed.width}
                      wide={wide}
                      above={above}
                      between={between}
                    />
                  )}
                </View>
              </GestureDetector>
            ) : null}
          </View>
        </GamePage>
      </View>
      <GardenFull open={ended} level={level} stage={now} record={play.record && now === play.best} onAgain={startAgain} onBack={play.past.length ? takeItBack : undefined} onEase={makeItEasier} />
      <BirdsCome
        open={birds === 'here'}
        level={level}
        onClose={() => {
          calm();
          setBirds('no');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { width: '100%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row', gap: 12 },
  button: { flex: 1, paddingHorizontal: 4 },
  low: { minHeight: 44 },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
