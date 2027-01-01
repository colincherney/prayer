// Quests: a road that runs down the page through the day. It begins at your pal's door, passes the day's four quests, a
// word to gather, a fork in a Bible story and a harder road for whoever wants it, and ends below the town that this
// week's journey is going to. Your pal walks it with you, and every quest you finish lights a lantern.
//
// This file only says what stands where. What the page knows and does is in src/lib/useQuestRoad.ts, its words are in
// src/lib/questRoad.ts, and the land, the signs, the town and the pal are painted in src/components/pets/quests.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, scrollTo, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Home, lightAt, Painted, partOf, Place, Plank, Rest, Road, Shelf, Town, type Walk } from '@/components/pets/quests';
import { TRINKET_INFO } from '@/components/pets/trinketArt';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { useTheme } from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import { cardWords, isOver, TRIES } from '@/games/manna/rules';
import { GF, useGameFonts } from '@/games/ui';
import { router } from '@/lib/nav';
import { bonusWords, buttonsFor, lanternLine, passagesOf, type QuestStop, rhythmWords, sideOf, spoken, STATE_WORDS, type StopId, wordsOf, worthWords } from '@/lib/questRoad';
import { useQuestRoad } from '@/lib/useQuestRoad';

/** The words below the road are no wider than this on a tablet. */
const COLUMN = 520;
/** Once the last thing has been laid out, this long until the page goes to where the pal is. */
const SETTLES_MS = 80;
/** The light changes four times a day, and not with every minute: all of the land would be painted again each time. */
const LIGHT_AT = { morning: 8, day: 13, evening: 19, night: 23 } as const;
/** When the page goes to a place, this much is left above it: the pal's slip of paper stands there, clear of the back button. */
const ABOVE = 76;

/** A verse with one of its words in bold: today's, once it has been gathered. */
function Lit({ text, word }: { text: string; word: string }) {
  return text.split(/([A-Za-z]+(?:\u2019[a-z]+)?)/).map((part, i) =>
    part.toLowerCase() === word ? <Text key={i} style={styles.lit}>{part}</Text> : part,
  );
}

export default function QuestsScreen() {
  const fonts = useSaintFonts();
  const signs = useGameFonts();
  const { theme } = useTheme();
  if (!fonts || !signs) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return <Quests />;
}

function Quests() {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const road = useQuestRoad();
  const { loaded, pal, at, walk, journey } = road;

  const page = useAnimatedRef<Animated.ScrollView>();
  const { scrolled, onScroll, hold, onWalk, onSpot } = useFollowing(page, { loaded, at, top: insets.top, height });

  // The phone's clock lies over the land, and then over the page below it.
  const hour = LIGHT_AT[partOf(road.hour)];
  const { dark } = lightAt(hour, theme.isDark, theme.bg);
  const landEnds = useSharedValue(Number.MAX_SAFE_INTEGER);
  const [below, setBelow] = useState(false);
  useAnimatedReaction(
    () => scrolled.get() > landEnds.get() - insets.top * 0.6,
    (now, was) => {
      if (now !== was && (now || was !== null)) scheduleOnRN(setBelow, now);
    },
  );
  const strip = useAnimatedStyle(() => ({ opacity: scrolled.get() > landEnds.get() - insets.top ? 1 : 0 }));

  const place = (stop: QuestStop) => {
    const quest = road.questAt(stop);
    if (!quest) return null;
    const status = road.status(stop);
    const bonus = stop === 'bonus';
    const { action, other, read } = buttonsFor(quest, status, road.swaps[stop] ?? 0);
    const words = wordsOf(quest);
    const passage = passagesOf(quest);
    const worth = worthWords(quest, road.keepsakeFor(quest));
    const does = { take: road.take, read: road.read, finish: road.finish };
    return (
      <Place
        key={stop}
        id={stop}
        kind={bonus ? (quest.tier === 'S' ? 'sabbath' : 'bonus') : stop}
        side={sideOf(stop)}
        state={loaded ? status : 'wait'}
        focus={road.next === stop}
        words={loaded ? words : undefined}
        passage={loaded ? passage : undefined}
        days={bonus ? 0 : (road.days[stop] ?? 0)}
        daysWords={!loaded ? undefined : bonus ? bonusWords(quest) : rhythmWords(stop, road.days[stop] ?? 0)}
        small={loaded ? worth : undefined}
        said={loaded ? spoken(words, passage, STATE_WORDS[status]) : 'Loading'}
        action={action && { label: action.label, said: action.said, busy: road.busy === quest.id, onPress: () => void does[action.does](quest) }}
        other={other && { label: other.label, note: other.note, said: other.said, onPress: () => void road.swap(quest) }}
        read={read && { label: read.label, said: read.said, onPress: () => road.read(quest) }}
      />
    );
  };

  const { manna, fork } = road;
  const word = cardWords(manna ?? null);
  const gathered = manna && isOver(manna) ? manna.item : null;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={(below ? theme.isDark : dark) ? 'light-content' : 'dark-content'} />
      <PressScale
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => router.back()}
        style={[styles.back, { top: insets.top + 8, backgroundColor: theme.surface, borderColor: theme.line }]}>
        <BackIcon size={16} color={theme.ink} />
      </PressScale>
      {/* What the pal says, for somebody who cannot see its slip of paper: near the top of the page, and read out as it
          changes (on an iPhone useSay does that). */}
      {road.says ? <Text accessibilityLiveRegion="polite" accessibilityLabel={`${pal.name} says: ${road.says}`} style={styles.heard}>{road.says}</Text> : null}

      <Animated.ScrollView
        ref={page}
        onScroll={onScroll}
        onScrollBeginDrag={hold}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        <Road
          width={width}
          tall={height}
          hour={hour}
          pal={pal.id}
          stage={pal.stage}
          at={loaded ? at : null}
          says={road.says}
          glad={road.glad}
          lit={road.status('bonus') === 'done' ? [...road.lit, 'bonus'] : road.lit}
          scroll={scrolled}
          onSpot={onSpot}
          onWalk={onWalk}>
          <Home
            title="Quests"
            line={loaded ? lanternLine(road.lit.length) : ' '}
            top={insets.top}
            level={pal.level}
            levelWords={`${pal.name}, level ${pal.level}`}
            xp={pal.xp}
            of={pal.of}
            xpWords={`${pal.grown}. ${pal.xp} of ${pal.of} XP.`}
          />
          {place('prayer')}
          {place('scripture')}
          <Rest
            id="rest"
            side={sideOf('rest')}
            ways={[
              {
                id: 'manna',
                words: gathered ? <Lit text={gathered.text} word={gathered.word} /> : 'Manna',
                small: gathered ? gathered.ref : manna === undefined ? undefined : word.line,
                button: word.button,
                crumbs: { used: manna?.rows.length ?? 0, of: TRIES },
                done: !!gathered,
                said: spoken('Today\u2019s Manna', gathered?.text, gathered ? gathered.ref : word.line, word.marks, word.button),
                onPress: () => router.push('/games/manna'),
              },
              {
                id: 'fork',
                words: fork?.words ?? ' ',
                small: fork?.line,
                button: fork?.button,
                done: fork?.walked,
                said: spoken('A fork in a Bible story', fork?.words, fork?.line, fork?.button),
                onPress: () => router.push(fork?.story ? { pathname: '/games/crossroads', params: { story: fork.story } } : '/games/crossroads'),
              },
            ]}
          />
          {place('service')}
          {place('daily')}
          {place('bonus')}
          <Town from={sideOf('town')} steps={walk.steps} label={spoken('The town this week\u2019s journey leads to, with five steps up to its gate', walk.so)} />
        </Road>

        <View onLayout={e => landEnds.set(e.nativeEvent.layout.y)} style={styles.below}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[styles.title, { color: theme.ink }]}>{`This week: ${journey.title}`}</Text>
          <Text maxFontSizeMultiplier={1.6} style={[styles.line, { color: theme.inkSoft }]}>{journey.blurb}</Text>
          <Text maxFontSizeMultiplier={1.6} style={[styles.line, { color: theme.inkSoft }]}>{`${journey.ref}. ${walk.so}`}</Text>
          {walk.prompt ? (
            <View style={{ marginTop: 18 }}>
              <Text maxFontSizeMultiplier={1.6} style={[styles.when, { color: theme.ink }]}>{walk.prompt.when}</Text>
              <Text maxFontSizeMultiplier={1.6} style={[styles.prompt, { color: theme.ink }]}>{walk.prompt.text}</Text>
            </View>
          ) : null}
          <View style={styles.pair}>
            <Painted label={walk.button.label} onPress={() => void road.reflect()} busy={road.busy === 'journey'} disabled={walk.button.off} style={styles.grow} />
            <Plank label={`Read ${walk.passage}`} onPress={() => road.open([walk.passage])} style={styles.grow} />
          </View>
          <Text maxFontSizeMultiplier={1.6} style={[styles.small, { color: theme.inkSoft }]}>
            {walk.reward}
            {road.ark ? ` Finishing it also earns the ${road.ark}.` : ''}
          </Text>
          <Link label="Write your reflection in your journal" onPress={() => router.push('/biography')} />

          {road.keepsakes.length ? (
            <View style={{ marginTop: 26 }}>
              <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={[styles.title, { color: theme.ink }]}>Keepsakes on the way</Text>
              <View style={{ marginTop: 12 }}>
                <Shelf keepsakes={road.keepsakes.map(t => ({ id: t.id, name: TRINKET_INFO[t.id].name, goal: TRINKET_INFO[t.id].goal, progress: t.progress }))} onOpen={() => router.push('/trinkets')} />
              </View>
              <Link label="See all keepsakes" onPress={() => router.push('/trinkets')} />
            </View>
          ) : null}

          <Text maxFontSizeMultiplier={1.5} style={[styles.small, { marginTop: 26, color: theme.inkSoft }]}>
            A flower grows by a sign for every day you came by this week. Missing a day never takes anything away.
          </Text>
          <Text maxFontSizeMultiplier={1.5} style={[styles.psalm, { color: theme.inkSoft }]}>{'\u201CThy word is a lamp unto my feet, and a light unto my path.\u201D\nPsalm 119:105'}</Text>
        </View>
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[styles.strip, { height: insets.top, backgroundColor: theme.bg }, strip]} />
      {road.reading ? <BiblePassageReader references={road.reading} onClose={road.close} /> : null}
    </View>
  );
}

/** A line of words that leads to another page. */
function Link({ label, onPress }: { label: string; onPress: () => void }) {
  const { theme } = useTheme();
  return (
    <PressScale accessibilityRole="link" accessibilityLabel={label} haptic="select" onPress={onPress} style={styles.link}>
      <Text maxFontSizeMultiplier={1.5} style={[styles.linkWords, { color: theme.accent }]}>{label}</Text>
    </PressScale>
  );
}

/**
 * The page goes where the pal goes. It opens at the place where your pal stands, and when it walks on to somewhere that
 * is out of sight, the page goes along at the same pace. Whoever touches the page has it: then it stays where it is put.
 * With a screen reader on it never moves by itself: somebody is reading it from the top, and is told what happens.
 */
function useFollowing(page: ReturnType<typeof useAnimatedRef<Animated.ScrollView>>, { loaded, at, top, height }: { loaded: boolean; at: StopId; top: number; height: number }) {
  const reduce = useReducedMotion();
  const scrolled = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    scrolled.set(e.contentOffset.y);
  });
  /** Where the page is being taken, while it is. */
  const taken = useSharedValue(-1);
  useAnimatedReaction(
    () => taken.get(),
    (to, was) => {
      if (to >= 0 && to !== was) scrollTo(page, 0, to, false);
    },
  );
  const held = useRef(false);
  const listened = useRef(false);
  useEffect(() => {
    // (a browser cannot tell, and says yes to everybody)
    if (Platform.OS === 'web') return;
    let here = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then(on => {
        if (here) listened.current = on;
      })
      .catch(() => {});
    const watch = AccessibilityInfo.addEventListener('screenReaderChanged', on => {
      listened.current = on;
    });
    return () => {
      here = false;
      watch.remove();
    };
  }, []);
  const hold = useCallback(() => {
    held.current = true;
    cancelAnimation(taken);
    taken.set(-1);
  }, [taken]);
  /** Off it goes, unless somebody has the page in hand. */
  const takeTo = useCallback(
    (to: number, duration: number) => {
      if (held.current || listened.current) return;
      taken.set(scrolled.get());
      taken.set(withTiming(to, { duration, easing: Easing.inOut(Easing.sin) }));
    },
    [scrolled, taken],
  );

  const spots = useRef<Partial<Record<StopId, number>>>({});
  const opened = useRef(false);
  const soon = useRef<ReturnType<typeof setTimeout> | null>(null);
  const now = useRef({ loaded, at, top, height, reduce });
  const openThere = useCallback(() => {
    if (soon.current) clearTimeout(soon.current);
    soon.current = setTimeout(() => {
      const { loaded: known, at: stop, top: bar, height: tall, reduce: still } = now.current;
      const y = spots.current[stop];
      if (opened.current || !known || y === undefined) return;
      opened.current = true;
      const to = Math.max(0, y - bar - ABOVE);
      // (the first place can be seen from the door)
      if (held.current || listened.current || y < tall * 0.45) return;
      if (still) page.current?.scrollTo({ y: to, animated: false });
      else takeTo(to, Math.min(1000, 420 + to * 0.3));
    }, SETTLES_MS);
  }, [page, takeTo]);
  useEffect(() => {
    now.current = { loaded, at, top, height, reduce };
    if (loaded && !opened.current) openThere();
  }, [loaded, at, top, height, reduce, openThere]);
  const leaves = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (soon.current) clearTimeout(soon.current);
      if (leaves.current) clearTimeout(leaves.current);
    },
    [],
  );
  const onSpot = useCallback(
    (stop: StopId, y: number) => {
      spots.current[stop] = y;
      if (!opened.current) openThere();
    },
    [openThere],
  );

  const onWalk = useCallback(
    ({ to, wait, ms }: Walk) => {
      held.current = false;
      if (leaves.current) clearTimeout(leaves.current);
      leaves.current = setTimeout(() => {
        const from = scrolled.get();
        const { top: bar, height: tall } = now.current;
        // (it gets there in sight anyway, and its words with it)
        if (to > from + bar + 170 && to < from + tall - 190) return;
        const place = Math.max(0, ...Object.values(spots.current).filter(y => y <= to));
        takeTo(Math.max(0, place - bar - ABOVE), ms);
      }, wait);
    },
    [scrolled, takeTo],
  );
  return { scrolled, onScroll, hold, onSpot, onWalk };
}

const styles = StyleSheet.create({
  back: { position: 'absolute', left: 20, width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  strip: { position: 'absolute', left: 0, right: 0, top: 0 },
  heard: { position: 'absolute', left: 72, top: 60, width: 1, height: 1, overflow: 'hidden', fontSize: 1, color: 'transparent' },
  lit: { fontFamily: GF.bold, textDecorationLine: 'underline' },
  below: { width: '100%', maxWidth: COLUMN, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 20 },
  title: { fontFamily: GF.semi, fontSize: 24, lineHeight: 31, letterSpacing: -0.2 },
  line: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22, marginTop: 4 },
  when: { fontFamily: GF.semi, fontSize: 15, lineHeight: 22 },
  prompt: { fontFamily: GF.medium, fontSize: 18.5, lineHeight: 27 },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16 },
  grow: { flexGrow: 1 },
  small: { fontFamily: GF.medium, fontSize: 14, lineHeight: 20, marginTop: 14 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkWords: { fontFamily: GF.semi, fontSize: 15, lineHeight: 21, textDecorationLine: 'underline' },
  psalm: { marginTop: 24, textAlign: 'center', fontFamily: GF.medium, fontSize: 14, lineHeight: 21 },
});
