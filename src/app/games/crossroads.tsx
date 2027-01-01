// Crossroads, played alone: a Bible story that stops at three places and asks what happens next. You choose, something
// comes of it, and at the end you hear how it really went.
//
// Three pages with one picture over all of them: the door (which story is next), the walk (the story as it grows), and
// the end (the whole road, and the truth). The picture never goes away in between: it looks closer, or from farther
// off, and the pal walks on in it. At the last stop, where there is little left to read, it opens up as far as the sign
// that was tapped. What is kept: which stories have been read, and the one that is being walked, so that it can be put
// down anywhere. The rules are in src/games/crossroads/rules.ts.
//
// Easy, Medium and Hard: two signs at each crossroads, or all of them, or all of them with only one that tells the truth.
// On Hard a wrong turn is a look down a road that peters out, and back: that sign stays behind with your footprints on it,
// so nobody is ever stuck, and the story goes on when the true one is followed.

import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { EASE_OUT, enterFade, enterUp } from '@/components/saint/motion';
import { useTheme } from '@/components/saint/theme';
import { usePool } from '@/games/content/store';
import { AT_BOOK, POST_TOP, ramp } from '@/games/crossroads/road';
import { RoadPicture, WALK_MS, wholeHeight } from '@/games/crossroads/Picture';
import {
  allRead,
  changeLevel,
  doorSky,
  idOf,
  inWords,
  isOver,
  isShort,
  lastSky,
  leadsBack,
  levelFor,
  LINE,
  nextStory,
  readSaved,
  SAYS,
  setOff,
  shareText,
  shutLevels,
  storiesFor,
  storySoFar,
  strayed,
  strayWords,
  take,
  tell,
  underWay,
  walkable,
  type Saved,
} from '@/games/crossroads/rules';
import { Signs } from '@/games/crossroads/Signs';
import { columnFor, LastStop, Question, StoryPage, StoryTitle, Truth, Turns } from '@/games/crossroads/Story';
import { Levels, useLevel, type Level } from '@/games/levels';
import { gameOf } from '@/games/list';
import { keyOf, markPlayed, useSaved } from '@/games/saved';
import type { RoadItem } from '@/games/types';
import { Button, GamePage, GF, Panel, shareWords, useGameFonts } from '@/games/ui';
import { downloadUrl } from '@/lib/appLinks';
import { router } from '@/lib/nav';
import { usePetProgress } from '@/lib/pet';
import { say, useSay } from '@/lib/say';

const GAME = gameOf('crossroads')!;
/** How long the sign that was tapped rocks before the story goes on, in milliseconds. */
const ROCKS = 560;
/** The pal sets off this long after the tap. The next question comes as it gets there. */
const SETS_OFF = 300;
const NOT_HARD: readonly Level[] = ['hard'];
/** How much of the top of the page the back button takes up. */
const BAR = 60;

const playWithFriends = () => router.push({ pathname: '/games/party', params: { game: 'crossroads' } });

export default function CrossroadsGame() {
  const { theme } = useTheme();
  const fonts = useGameFonts();
  const { items, ready } = usePool('road');
  const { value, ready: read, save } = useSaved(keyOf('crossroads'), readSaved);
  const { level, ready: chosen, setLevel } = useLevel('crossroads');
  // (the fork on the Quests road has a story's name on its sign: `story` is that one's idOf)
  const { story } = useLocalSearchParams<{ story?: string }>();
  if (!fonts || !ready || !read || !chosen) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return <Crossroads items={items} saved={value} save={save} level={level} setLevel={setLevel} sent={story} />;
}

function Crossroads({
  items,
  saved,
  save,
  level,
  setLevel,
  sent,
}: {
  items: readonly RoadItem[];
  saved: Saved;
  save: (next: Saved) => void;
  /** For the next story. One that is under way has a level of its own. */
  level: Level;
  setLevel: (next: Level) => void;
  /** The story whose name somebody read on a sign elsewhere and came for. It is behind the door until it has been read. */
  sent?: string;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const { width, height, fontScale } = useWindowDimensions();
  const { petId, progress } = usePetProgress();
  const column = columnFor(width);

  const [page, setPage] = useState<'door' | 'walk' | 'end'>('door');
  /** The story that is being walked, with the signs it has at its level. It stays the same one whatever else changes. */
  const [walked, setWalked] = useState<RoadItem | null>(null);
  /** Counts the walks, so that each begins at the top of its page. */
  const [walk, setWalk] = useState(0);
  /** The sign that was just tapped. It is still rocking. */
  const [tapped, setTapped] = useState<number | null>(null);
  /** The question at the newest crossroads, and its signs, are there. */
  const [asked, setAsked] = useState(true);
  const places = useRef<Record<number, number>>({});
  const [glide, setGlide] = useState(0);
  /** Where on the screen the last sign was when it was tapped. */
  const [spot, setSpot] = useState<number | null>(null);
  /** On Hard: the wrong way that the pal is having a look at. */
  const [astray, setAstray] = useState<number | null>(null);

  const left = underWay(items, saved);
  const pool = storiesFor(items, level);
  const next = items.find(x => idOf(x) === sent && !saved.read.includes(sent)) ?? nextStory(pool, saved.read);
  const atDoor = next ? levelFor(next, level) : level;
  const item = page === 'door' ? (left ?? (next && walkable(next, atDoor))) : walked;
  const now = page === 'door' && !left ? null : saved.now;
  const picks = now?.picks ?? [];
  const wrong = tapped !== null && !!item && leadsBack(saved, item, tapped);
  const taken = tapped === null || wrong ? picks : [...picks, tapped];
  const out = wrong ? tapped : astray;
  const ways = item?.steps.map(s => s.options.length) ?? [];
  const at = page === 'door' && !left ? 0 : Math.min(AT_BOOK, taken.length + 1);
  const over = !!item && isOver(item, picks);
  /** How many wrong turns, and how many signs have been followed in all. */
  const strays = now ? strayed(saved) : 0;
  const steps = picks.length + strays;
  /** The last way has been chosen: from that tap on, the picture opens up. */
  const lastWay = item && page === 'walk' && isOver(item, taken) ? storySoFar(item, taken)[taken.length] : null;

  // the sign has rocked: the story goes on
  useEffect(() => {
    if (tapped === null || !walked) return;
    const t = setTimeout(
      () => {
        setGlide(places.current[tapped] ?? 0);
        // (on Hard it is only now that you hear whether that was the one)
        if (leadsBack(saved, walked, tapped)) {
          setAstray(tapped);
          setSpot(null);
          softHaptic();
        } else if (saved.now?.level === 'hard') authHaptic('success');
        save(take(saved, walked, tapped));
        setTapped(null);
        setAsked(false);
      },
      reduce ? 0 : ROCKS,
    );
    return () => clearTimeout(t);
  }, [tapped, walked, saved, save, reduce]);
  // the next question, or the way out, as the pal gets there
  useEffect(() => {
    if (asked || page !== 'walk') return;
    const t = setTimeout(
      () => {
        setAsked(true);
        setAstray(null);
        softHaptic();
      },
      reduce ? 0 : SETS_OFF + WALK_MS - (steps ? ROCKS : 0),
    );
    return () => clearTimeout(t);
  }, [asked, page, steps, reduce]);

  const stretches = item ? storySoFar(item, picks, now?.strays) : [];
  const step = item?.steps[picks.length];
  // read out as it comes, for somebody who cannot see it come
  const newest = stretches[stretches.length - 1];
  const went = now?.level === 'hard' && page === 'end' ? strayWords(strays) : null;
  useSay(
    !item || page === 'door'
      ? null
      : page === 'end'
        ? `${went ? `${went} ` : ''}How it really went. ${item.truth}`
        : asked
          ? (step?.ask ?? 'That is the end of the road. All that is left is how it really went.')
          : `${newest.text}${newest.back ? ` ${newest.back}` : ''}`,
  );

  const begin = (story: RoadItem) => {
    const to = levelFor(story, level);
    save(setOff(saved, story, to));
    setWalked(walkable(story, to));
    setWalk(n => n + 1);
    setTapped(null);
    setSpot(null);
    setAstray(null);
    setAsked(false);
    setPage('walk');
  };
  const again = () => begin(items.find(x => !!walked && idOf(x) === idOf(walked)) ?? walked ?? items[0]);
  // (only this story: what was picked at the door stays for the next one)
  const easier = () => {
    if (!walked) return;
    save(changeLevel(saved, walked, 'medium'));
    say('From here on, every sign leads on.');
  };
  const pickLevel = (to: Level) => {
    setLevel(to);
    if (left) save(changeLevel(saved, left, to));
  };
  const carryOn = () => {
    setSpot(null);
    setAstray(null);
    setWalked(item);
    setAsked(true);
    setPage('walk');
  };
  const hearIt = () => {
    save(tell(saved));
    markPlayed('crossroads');
    prayerHaptic();
    setPage('end');
  };
  const onPlace = useCallback((option: number, y: number) => {
    places.current[option] = y;
  }, []);

  // the picture is larger at the door and at the last stop, and at the end all of the land is in it
  const phone = { width, height, top: insets.top, bottom: insets.bottom, fontScale };
  const large = Math.max(1, width / 440);
  const short = isShort(height);
  const words = doorWords(left !== null, picks.length, allRead(pool, saved.read), short);
  const walkSky = insets.top + Math.round(Math.min(190, Math.max(128, height * 0.2)) * large);
  const sky = {
    door: doorSky(phone, column, item?.title ?? '', words),
    walk: lastWay ? lastSky(phone, column, lastWay, walkSky, spot) : walkSky,
    end: wholeHeight(width),
  };
  // (on the narrowest phones, with large words, two buttons do not fit side by side)
  const stacked = width < 82 + 202 * Math.min(1.3, fontScale);

  // at the end the picture is part of the page, and moves with it
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    scrolled.set(e.contentOffset.y);
  });
  const atEnd = page === 'end';
  const moves = useAnimatedStyle(() => ({ transform: [{ translateY: -scrolled.get() }] }));
  // once the picture has gone up, the words pass behind a plain strip and not behind the back button
  const pictureEnds = sky.end - insets.top - BAR;
  const strip = useAnimatedStyle(() => ({ opacity: ramp(scrolled.get(), pictureEnds - 24, pictureEnds + 4) }));
  // and when the next walk begins it comes down again
  const settle = () => scrolled.set(reduce ? 0 : withTiming(0, { duration: 420, easing: EASE_OUT }));

  if (!item) {
    return (
      <GamePage title={GAME.name} subtitle={GAME.line}>
        <Text style={[styles.line, { color: theme.inkSoft, margin: 20 }]}>The stories are still on their way. Look in again in a little while.</Text>
      </GamePage>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      {page === 'door' ? (
        <Animated.View key="door" entering={enterFade(300)} style={{ flex: 1 }}>
          <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: sky.door, paddingBottom: insets.bottom + 16 }}>
            <View style={{ width: column, alignSelf: 'center', flexGrow: 1 }}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.name, { color: theme.ink }]}>{GAME.name}</Text>
              {short ? null : <Text maxFontSizeMultiplier={1.4} style={[styles.line, { color: theme.inkSoft }]}>{LINE}</Text>}
              <Panel style={{ marginTop: short ? 12 : 18 }}>
                <Animated.View key={item.title} entering={enterFade()}>
                  <Text maxFontSizeMultiplier={1.3} style={[styles.next, { color: theme.ink }]}>{item.title}</Text>
                  {words ? <Text maxFontSizeMultiplier={1.4} style={[styles.line, { color: theme.inkSoft, marginTop: 4 }]}>{words}</Text> : null}
                </Animated.View>
              </Panel>
              <Levels game="crossroads" level={now?.level ?? atDoor} onPick={pickLevel} says={SAYS} off={left ? shutLevels(saved) : next && levelFor(next, 'hard') !== 'hard' ? NOT_HARD : undefined} style={{ marginTop: 14 }} />
              <View style={{ flex: 1, minHeight: 14, maxHeight: 36 }} />
              <Button label={left ? 'Carry on' : 'Start'} game="crossroads" onPress={left ? carryOn : () => next && begin(next)} />
              <Button label="Play with friends" kind="quiet" onPress={playWithFriends} style={{ marginTop: 10 }} />
            </View>
          </ScrollView>
        </Animated.View>
      ) : page === 'walk' && over ? (
        // (after a tap it takes the place of the page before it without anybody noticing: the sign is where it was)
        <Animated.View key={`last${walk}`} entering={spot === null ? enterFade(260) : undefined} style={{ flex: 1, paddingTop: sky.walk }}>
          <LastStop stretch={stretches[stretches.length - 1]} column={column} glide={spot === null ? 0 : Math.max(0, spot - sky.walk - POST_TOP)} fresh={spot !== null} foot={insets.bottom + 16}>
            <View style={{ minHeight: 50 }}>
              {asked ? (
                <Animated.View entering={reduce || spot === null ? undefined : enterUp(0)}>
                  <Button label="How did it really go?" game="crossroads" onPress={hearIt} />
                </Animated.View>
              ) : null}
            </View>
          </LastStop>
        </Animated.View>
      ) : page === 'walk' ? (
        <Animated.View key={`walk${walk}`} entering={enterFade(260)} style={{ flex: 1, paddingTop: walkSky }}>
          <StoryPage title={item.title} stretches={stretches} column={column} asked={asked} glide={glide} foot={insets.bottom}>
            {!asked || !step ? null : (
              <>
                <Question key={`ask${steps}`}>{step.ask}</Question>
                <Signs
                  key={steps}
                  options={step.options.map(o => o.say)}
                  width={column}
                  taken={tapped}
                  low={height < 640}
                  been={now?.level === 'hard' ? undefined : now?.tried[picks.length]}
                  shut={now?.level === 'hard' ? now.strays[picks.length] : undefined}
                  onPlace={onPlace}
                  onSpot={picks.length === item.steps.length - 1 ? setSpot : undefined}
                  onChoose={option => {
                    if (tapped === null) setTapped(option);
                  }}
                />
                {now?.level === 'hard' && strays > 1 && tapped === null ? <Button label="Make it easier" kind="plain" onPress={easier} style={{ marginTop: -10 }} /> : null}
              </>
            )}
          </StoryPage>
        </Animated.View>
      ) : (
        <Animated.ScrollView
          key="end"
          bounces={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          entering={enterFade(500)}
          contentContainerStyle={{ width: column, alignSelf: 'center', paddingTop: sky.end, paddingBottom: insets.bottom + 20 }}>
          <StoryTitle>{item.title}</StoryTitle>
          {went ? <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={[styles.went, { color: theme.inkSoft }]}>{went}</Text> : null}
          <Truth truth={item.truth} place={item.ref} />
          <Turns heading={went ? 'The true way' : 'The way you went'} says={picks.map((pick, i) => item.steps[i].options[pick].say)} />
          <Button
            label="Another story"
            game="crossroads"
            onPress={() => {
              settle();
              if (next) begin(next);
            }}
            style={{ marginTop: 24 }}
          />
          <View style={[styles.pair, stacked && styles.stacked]}>
            <Button
              label="Walk it again"
              kind="quiet"
              onPress={() => {
                settle();
                again();
              }}
              style={stacked ? null : styles.half}
            />
            <Button label="Share" kind="quiet" onPress={() => shareWords(shareText(item, picks, downloadUrl(), now?.level, now?.strays))} style={stacked ? null : styles.half} />
          </View>
          <Button label="Play with friends" kind="plain" onPress={playWithFriends} style={{ marginTop: 4 }} />
        </Animated.ScrollView>
      )}
      <Animated.View pointerEvents="none" style={[styles.picture, moves]}>
        <RoadPicture
          width={width}
          height={sky[page]}
          top={insets.top}
          ways={ways}
          taken={ways.map((_, i) => taken[i] ?? (i === picks.length ? out : null))}
          strays={strays + (wrong ? 1 : 0)}
          shut={now?.level === 'hard' ? now.strays : undefined}
          at={at}
          whole={atEnd}
          wait={SETS_OFF}
          walkers={[{ key: 'me', pal: petId, stage: progress.stage }]}
          label={inWords('Your pal', at, ways, taken, atEnd)}
        />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.strip, { height: insets.top + BAR, backgroundColor: theme.bg }, strip]} />
      <PressScale
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => router.back()}
        style={[styles.back, { top: insets.top + 8, backgroundColor: theme.surface, borderColor: theme.line }]}>
        <BackIcon size={16} color={theme.ink} />
      </PressScale>
    </View>
  );
}

/** What the door says about the story behind it. On a short phone only what you would not know otherwise. */
function doorWords(started: boolean, turns: number, everyOne: boolean, short: boolean): string {
  if (started) return turns >= 3 ? 'You have walked it to the end. All that is left is how it really went.' : `You stopped at the ${['first', 'second', 'third'][turns]} crossroads. They are all still standing there.`;
  if (everyOne) return 'You have walked every road there is. This is the one you walked the longest ago.';
  return short ? '' : 'Three crossroads, about two minutes.';
}

const styles = StyleSheet.create({
  picture: { position: 'absolute', left: 0, top: 0 },
  strip: { position: 'absolute', left: 0, right: 0, top: 0 },
  back: { position: 'absolute', left: 20, width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: GF.semi, fontSize: 32, lineHeight: 40, marginTop: 10, letterSpacing: -0.3 },
  line: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22 },
  next: { fontFamily: GF.bold, fontSize: 21, lineHeight: 28 },
  went: { fontFamily: GF.semi, fontSize: 17, lineHeight: 24, marginTop: 4 },
  pair: { flexDirection: 'row', gap: 10, marginTop: 10 },
  stacked: { flexDirection: 'column' },
  half: { flex: 1, paddingHorizontal: 8 },
});

// If this screen fails, the failure stays on this screen.
export { GameError as ErrorBoundary } from '@/games/GameError';
