// All the games on one page, set out like toys on a shelf: for anyone who would rather not walk across the island, and
// for VoiceOver (the island is pictures only). The three with something new today come first, then the ones to take
// down whenever you like, then the ones for a room full of friends. Once today's three are done they stand together on
// one shelf, so that the day looks as finished as it is, and the other games come up to where the thumb is.

import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { useOnShow } from '@/components/pets/anim';
import { petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { readable } from '@/components/saint/contrast';
import { DURATION, EASE_OUT, SPRING_LAND } from '@/components/saint/motion';
import { mixColors, useTheme } from '@/components/saint/theme';
import { isDay } from '@/experiments/saved';
import { GameArt, GROUND } from '@/games/art';
import { localDay } from '@/games/day';
import { GAMES, type Game } from '@/games/list';
import { BRIGHT } from '@/games/paint';
import { ROOM_MAX } from '@/games/party/types';
import { keyOf, usePlayed, useSaved } from '@/games/saved';
import { IslandScene } from '@/games/scenes/IslandScene';
import { leftToday, MORE_SOON, THREE_DONE, TODAYS } from '@/games/today';
import { Button, GamePage, GF, Pal, RIGHT, useGameColors } from '@/games/ui';
import { router } from '@/lib/nav';

/** Made for a room, even where you can also play it by yourself (Crossroads). */
const FRIENDS = GAMES.filter(g => !g.daily && (!g.alone || g.id === 'crossroads'));
const ALONE = GAMES.filter(g => !g.daily && !FRIENDS.includes(g));

const PAL = 96;
const ART = 84;
/** Today's three are bigger, except on a phone too narrow for that and the words beside it (an iPhone SE). */
const BIG = 92;
const BIG_NARROW = 80;
/** The back of a shelf, from its top down to the board the toy stands on. */
const WALL = ART + 18;
const BOARD = 11;
/** How far a board sticks out past the wall on each side. */
const LIP = 6;
/** A picture is let down this far, so that its feet are on the board and not a hair above it. */
const sunk = (size: number) => -size * (1 - GROUND) - 1;

const WOOD = {
  light: { top: '#DDB27A', front: '#C28B50', under: '#A8743A' },
  dark: { top: '#A97C4E', front: '#8A6038', under: '#6B4828' },
} as const;

// Words that belong together stay on one line (\u00a0), and so does a short last word with the one before it, so that it
// is not left on a line of its own. (Not a long one: the two of them could be wider than a narrow shelf.)
const EITHER = 'On\u00a0your\u00a0own or\u00a0together';
const ROOM_FIRST = 'Together or on\u00a0your\u00a0own';
const tidy = (line: string) => line.replace(/ (\S{1,6})$/, '\u00a0$1');

/** A game in one breath, for VoiceOver. Its name may end in a question mark of its own. */
const said = (g: Game, ...more: (string | undefined)[]) =>
  [`${g.name}${/[.?!]$/.test(g.name) ? '' : '.'}`, g.line, ...more.filter(Boolean).map(m => `${m}.`)].join(' ').replace(/\u00a0/g, ' ');

/** How many of today's are left, in words. */
function tally(left: number): string {
  if (!left) return `${THREE_DONE}\n${MORE_SOON}`;
  if (left === 1) return 'Two down, one to go.';
  if (left === 2) return 'One down, two to go.';
  return 'Three new ones every\u00a0morning.';
}
const DONE = 'Done for\u00a0today';

/** The board of a shelf: a lit top edge, the front, and the dark underneath. */
function Board({ style }: { style?: StyleProp<ViewStyle> }) {
  const { theme } = useTheme();
  const wood = theme.isDark ? WOOD.dark : WOOD.light;
  return (
    <View style={[styles.board, { backgroundColor: wood.front }, style]}>
      <View style={{ height: 3, backgroundColor: wood.top }} />
      <View style={{ flexGrow: 1 }} />
      <View style={{ height: 2, backgroundColor: wood.under }} />
    </View>
  );
}

function Tick({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18">
      <Circle cx={9} cy={9} r={9} fill={RIGHT} />
      <Path d="M5 9.4 L8 12.2 L13 6.4" stroke="#FFFDF7" strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A game to tap. Its toy comes up off the shelf a little as you reach for it, and drops back when you let go. */
function useReach(game: Game) {
  const reduce = useReducedMotion();
  const up = useSharedValue(0);
  const lifted = useAnimatedStyle(() => ({ transform: [{ translateY: -8 * up.get() }, { rotate: `${-4 * up.get()}deg` }] }));
  const touch = {
    accessibilityRole: 'button' as const,
    onPressIn: () => {
      if (!reduce) up.set(withTiming(1, { duration: DURATION.press, easing: EASE_OUT }));
    },
    onPressOut: () => {
      if (!reduce) up.set(withSpring(0, SPRING_LAND));
    },
    onPress: () => {
      authHaptic('press');
      router.push(game.route);
    },
  };
  return { touch, lifted };
}

/** One of today's three: a shelf of its own, with what you do written beside the toy (above it, on a tablet). */
function Daily({ game, done, size, wide }: { game: Game; done: boolean; size: number; wide: boolean }) {
  const { theme } = useTheme();
  const { touch, lifted } = useReach(game);
  const either = game.party ? EITHER : undefined;
  // The wall is the game's colour, thinned. The words on it stay as near to their own colours as can still be read there,
  // in every theme and prayer room.
  const wall = mixColors(theme.bg, game.color, 0x22 / 255);
  const soft = readable(theme.inkSoft, theme.ink, [wall]);
  return (
    <Pressable {...touch} accessibilityLabel={said(game, either, done ? DONE : undefined)} style={wide ? styles.third : null}>
      <View style={[styles.niche, wide ? styles.nicheTall : styles.nicheLong, { backgroundColor: wall }]}>
        <Animated.View style={[wide ? styles.middle : styles.foot, { marginBottom: sunk(size) }, lifted]}>
          <GameArt id={game.id} size={size} />
        </Animated.View>
        <View style={wide ? styles.wordsAbove : styles.wordsBeside}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.dailyName, { color: theme.ink }]}>{game.name}</Text>
          {/* what you do in it, until you have done it */}
          {done ? (
            <View style={styles.state}>
              <Tick size={18} />
              <Text maxFontSizeMultiplier={1.3} style={[styles.stateText, { color: theme.ink }]}>{DONE}</Text>
            </View>
          ) : (
            <Text maxFontSizeMultiplier={1.3} style={[styles.dailyLine, { color: soft }]}>{either ? `${game.line} ${either}.` : tidy(game.line)}</Text>
          )}
        </View>
      </View>
      <Board />
    </Pressable>
  );
}

/** How long after the one before it each of today's three hops, and how long it takes to get up there. */
const HOP_NEXT = 170;
const HOP_UP = 180;
/** From the first hop until all three are back on the shelf: then it is your pal's turn. */
const HOPPED = HOP_NEXT * TODAYS.length + HOP_UP;

/** One of today's three, done: on the shelf they share, with a tick on the wood under it. It hops when `hop` goes up. */
function Stands({ game, i, hop, narrow }: { game: Game; i: number; hop: number; narrow: boolean }) {
  const { theme } = useTheme();
  const { touch, lifted } = useReach(game);
  const reduce = useReducedMotion();
  const up = useSharedValue(0);
  useEffect(() => {
    if (!hop || reduce) return;
    up.set(withDelay(i * HOP_NEXT, withSequence(withTiming(1, { duration: HOP_UP, easing: EASE_OUT }), withSpring(0, SPRING_LAND))));
    const landed = setTimeout(softHaptic, i * HOP_NEXT + HOP_UP + 90);
    return () => clearTimeout(landed);
  }, [hop, i, reduce, up]);
  const hopping = useAnimatedStyle(() => ({ transform: [{ translateY: -20 * up.get() }] }));
  return (
    <Pressable {...touch} accessibilityLabel={said(game, DONE)} style={styles.stands}>
      <View style={styles.standsWall}>
        <Animated.View style={[{ marginBottom: sunk(ART) }, hopping]}>
          <Animated.View style={lifted}>
            <GameArt id={game.id} size={ART} />
          </Animated.View>
        </Animated.View>
      </View>
      <View style={styles.tickOn}>
        <Tick size={22} />
      </View>
      <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={[styles.standsName, narrow && { fontSize: 15 }, { color: theme.ink }]}>{game.name}</Text>
    </Pressable>
  );
}

/** Today's three once they are all done: together, on one shelf in the light. */
function Together({ hop, narrow }: { hop: number; narrow: boolean }) {
  const { theme } = useTheme();
  return (
    <View style={styles.together}>
      <View style={[styles.togetherWall, { backgroundColor: mixColors(theme.bg, BRIGHT.gold, theme.isDark ? 0.14 : 0.26) }]} />
      <Board style={styles.longBoard} />
      {TODAYS.map((g, i) => <Stands key={g.id} game={g} i={i} hop={hop} narrow={narrow} />)}
    </View>
  );
}

/** A toy on a shelf it shares, with its name under it. */
function Toy({ game, note, narrow }: { game: Game; note?: string; narrow: boolean }) {
  const { theme } = useTheme();
  const c = useGameColors(game.id);
  const { touch, lifted } = useReach(game);
  return (
    <Pressable {...touch} accessibilityLabel={said(game, note)} style={styles.toy}>
      <View style={[styles.wall, { backgroundColor: c.wash }]}>
        <Animated.View style={[{ marginBottom: sunk(ART) }, lifted]}>
          <GameArt id={game.id} size={ART} />
        </Animated.View>
      </View>
      <Text maxFontSizeMultiplier={1.3} style={[styles.toyName, narrow && { fontSize: 15.5 }, { color: theme.ink }]}>{game.name}</Text>
      <Text maxFontSizeMultiplier={1.3} style={[styles.toyLine, { color: theme.inkSoft }]}>{tidy(game.line)}</Text>
      {note ? <Text maxFontSizeMultiplier={1.3} style={[styles.toyNote, { color: theme.ink }]}>{note}</Text> : null}
    </Pressable>
  );
}

/** Toys side by side, with one long board under each row of them. */
function Shelves({ games, across, narrow, note }: { games: readonly Game[]; across: number; narrow: boolean; note: (g: Game) => string | undefined }) {
  const rows = Array.from({ length: Math.ceil(games.length / across) }, (_, i) => games.slice(i * across, (i + 1) * across));
  return (
    <View style={{ gap: 26 }}>
      {rows.map(row => (
        <View key={row[0].id} style={styles.row}>
          <Board style={styles.longBoard} />
          {row.map(g => <Toy key={g.id} game={g} note={note(g)} narrow={narrow} />)}
          {/* a toy that stands alone stays the size of the others */}
          {Array.from({ length: across - row.length }, (_, i) => <View key={i} style={styles.toy} />)}
        </View>
      ))}
    </View>
  );
}

function Heading({ title, text }: { title: string; text: string }) {
  const { theme } = useTheme();
  return (
    <>
      <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.heading, { color: theme.ink }]}>{title}</Text>
      <Text maxFontSizeMultiplier={1.3} style={[styles.under, { color: theme.inkSoft }]}>{tidy(text)}</Text>
    </>
  );
}

const readDay = (raw: unknown): string => (isDay(raw) ? raw : '');

export default function GamesList() {
  const { width, fontScale } = useWindowDimensions();
  const showing = useOnShow();
  const played = usePlayed();
  // The day is read again each time you come back to the page: it can stay open past midnight.
  const [day, setDay] = useState(() => localDay());
  useFocusEffect(useCallback(() => setDay(localDay()), []));

  const wide = width >= 700; // a tablet
  const narrow = width < 350;
  // The island across the top. It is as tall as it takes for the title to stand in its sky, clear of the stone arches,
  // under any phone's clock and with letters of any size. The page begins where the boat's wake ends.
  const { top } = useSafeAreaInsets();
  const title = top + 62 + 40 * Math.min(fontScale, 1.3); // where the title ends (GamePage, src/games/ui.tsx)
  const island = wide ? 232 : title + 238;
  const wake = (island * 0.6 + 72) * Math.max(1, width / 390); // the shore is at 0.6 of it, and it grows with a wide screen
  const water = Math.max(0, Math.round(wake - title));
  const left = leftToday(played, day).length;

  // The first time the page is seen with all three done they hop, and your pal after them. Once a day, however you get
  // here and however often. (That the day is done was said already, after the last puzzle: here it is only shown.)
  const { value: hopped, ready, save } = useSaved(keyOf('played', 'hopped'), readDay);
  const [hop, setHop] = useState(0);
  const [glad, setGlad] = useState(0);
  const due = !left && showing && ready && hopped !== day;
  useEffect(() => {
    if (!due) return;
    const first = setTimeout(() => setHop(n => n + 1), 420);
    const then = setTimeout(() => {
      setGlad(n => n + 1);
      save(day);
    }, 420 + HOPPED);
    return () => {
      clearTimeout(first);
      clearTimeout(then);
    };
  }, [due, day, save]);
  return (
    // (once today's three are done the gate on the island stands open)
    <GamePage title="Games" scene={<IslandScene height={island} mood={left ? 'play' : 'won'} />}>
      <View style={[styles.page, { paddingTop: water }]}>
        {/* Your pal sits on top of the first shelf. */}
        <View style={styles.hello}>
          <View style={styles.helloWords}>
            <Heading title="Today" text={tally(left)} />
          </View>
          <View style={styles.pal}>
            <Pal size={PAL} hop={glad} cheer={glad} />
          </View>
        </View>
        {left ? (
          <View style={wide ? styles.threeAcross : styles.threeDown}>
            {TODAYS.map(g => <Daily key={g.id} game={g} done={played[g.id] === day} size={narrow ? BIG_NARROW : BIG} wide={wide} />)}
          </View>
        ) : (
          <Together hop={hop} narrow={narrow} />
        )}

        <View style={styles.part}>
          <Heading title="On your own" text="Take one down whenever you like." />
        </View>
        <Shelves games={ALONE} across={wide ? 3 : 2} narrow={narrow} note={g => (g.party ? EITHER : undefined)} />

        <View style={styles.part}>
          <Heading title="With friends" text={`Up to ${ROOM_MAX} of you in one room, each on your own phone. Nobody needs a name.`} />
        </View>
        <Shelves games={FRIENDS} across={2} narrow={narrow} note={g => (g.alone ? ROOM_FIRST : undefined)} />
        <Button label="Join a room" onPress={() => router.push('/games/party')} style={styles.join} />
      </View>
    </GamePage>
  );
}

export { GameError as ErrorBoundary } from '@/games/GameError';

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20 },
  part: { marginTop: 34, marginBottom: 14 },
  heading: { fontFamily: GF.semi, fontSize: 23, lineHeight: 30 },
  under: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21, marginTop: 1 },

  // the pal's feet are on the foot of this row, which is the top of the first shelf
  hello: { flexDirection: 'row', alignItems: 'flex-end', minHeight: petFeetOffset(PAL), zIndex: 1 },
  helloWords: { flex: 1, paddingTop: 8, paddingRight: 8, paddingBottom: 12 },
  pal: { height: petFeetOffset(PAL), marginRight: 4 },

  threeDown: { gap: 16 },
  threeAcross: { flexDirection: 'row', gap: 18 },
  third: { flex: 1 },
  niche: { flexGrow: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  nicheLong: { flexDirection: 'row', minHeight: BIG + 22, paddingHorizontal: 11 },
  nicheTall: { flexDirection: 'column-reverse', justifyContent: 'space-between', paddingHorizontal: 18 },
  foot: { alignSelf: 'flex-end' },
  middle: { alignSelf: 'center' },
  wordsBeside: { flex: 1, justifyContent: 'center', paddingLeft: 13, paddingVertical: 14 },
  wordsAbove: { paddingTop: 16, paddingBottom: 18 },
  dailyName: { fontFamily: GF.semi, fontSize: 20, lineHeight: 26 },
  dailyLine: { fontFamily: GF.medium, fontSize: 15, lineHeight: 21, marginTop: 1 },
  state: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 7 },
  stateText: { flexShrink: 1, fontFamily: GF.semi, fontSize: 15, lineHeight: 20 },

  together: { flexDirection: 'row', paddingHorizontal: 6 },
  togetherWall: { position: 'absolute', left: 0, right: 0, top: 0, height: WALL, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  stands: { flex: 1, alignItems: 'center' },
  standsWall: { height: WALL, justifyContent: 'flex-end' },
  // on the front of the board, like a stamp
  tickOn: { position: 'absolute', top: WALL + BOARD / 2 - 11 },
  standsName: { fontFamily: GF.semi, fontSize: 16.5, lineHeight: 22, marginTop: BOARD + 13 },

  row: { flexDirection: 'row', gap: 12 },
  toy: { flex: 1 },
  wall: { height: WALL, borderTopLeftRadius: 18, borderTopRightRadius: 18, alignItems: 'center', justifyContent: 'flex-end' },
  toyName: { fontFamily: GF.semi, fontSize: 17, lineHeight: 23, marginTop: BOARD + 9 },
  toyLine: { fontFamily: GF.medium, fontSize: 14, lineHeight: 20, marginTop: 1 },
  toyNote: { fontFamily: GF.semi, fontSize: 13.5, lineHeight: 19, marginTop: 4 },

  board: { height: BOARD, borderRadius: 4, marginHorizontal: -LIP, overflow: 'hidden' },
  longBoard: { position: 'absolute', top: WALL, left: -LIP, right: -LIP, marginHorizontal: 0 },

  join: { marginTop: 24, width: '100%', maxWidth: 420, alignSelf: 'center' },
});
