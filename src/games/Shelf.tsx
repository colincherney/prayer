// The one thing on the Me tab that comes from the games: a small shelf, of the same wood as the nook above it, with what
// you have gathered standing on it. All of it is one link to the Games page. Nothing at all for somebody who has never
// played. What stands there, how big it is and what is said about it is decided in shelf/rules.ts.
//
// It is read when the tab comes to the front, and then it stands still: nothing here ticks, loops or listens. The one
// thing that moves is whatever has grown since you last looked. It hops, once.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { EASE_OUT, SPRING_LAND } from '@/components/saint/motion';
import { FONTS, useTheme } from '@/components/saint/theme';
import { parseSaved } from '@/experiments/saved';
import { afterLaunch } from '@/lib/launch';

import { fit, type Gathered, KEYS, LEDGE, look, placesOf, readGathered, readSeen, sayOf, SEEN, type Seen, standing, tell, type Thing, THINGS, WORDS } from './shelf/rules';
import { Ark, Book, Bundle, Jar, Plant } from './shelf/things';

export type OnShelf = {
  gathered: Gathered;
  /** The thing the board speaks of. */
  says: Thing;
  /** What has grown since the last look. */
  grew: readonly Thing[];
};

/** What was read last. The tab can be made anew (when progress arrives from the account), and the shelf must not blink. */
let known: OnShelf | null = null;

async function readShelf(): Promise<{ shelf: OnShelf | null; seen: Seen | null }> {
  const rows = await AsyncStorage.multiGet([...THINGS.map(t => KEYS[t]), SEEN]);
  const saved = new Map(rows);
  const at = (key: string) => parseSaved(saved.get(key));
  const gathered = readGathered(Object.fromEntries(THINGS.map(t => [t, at(KEYS[t])])));
  const seen = readSeen(at(SEEN));
  const now = look(seen, gathered);
  return { shelf: now && { gathered, ...now }, seen };
}

/** What stands on the shelf, or null when there is nothing to put on one. */
export function useShelf(): OnShelf | null {
  const [shelf, setShelf] = useState(known);
  const show = useCallback((next: OnShelf | null) => {
    // (the very same thing again is not drawn again)
    if (JSON.stringify(next) !== JSON.stringify(known)) known = next;
    setShelf(known);
  }, []);
  // Every tab is made when the app starts. Reading it once before the tab is opened means it opens with the shelf in it.
  useEffect(() => {
    let live = true;
    const cancel = afterLaunch(() => {
      if (known) return;
      readShelf()
        .then(({ shelf: next }) => live && !known && show(next && { ...next, grew: [] }))
        .catch(() => {});
    });
    return () => {
      live = false;
      cancel();
    };
  }, [show]);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      readShelf()
        .then(({ shelf: next, seen }) => {
          if (!live) return;
          show(next);
          // now it has been seen
          const told: Seen | null = next && { n: next.gathered.n, last: next.says };
          if (told && JSON.stringify(told) !== JSON.stringify(seen)) AsyncStorage.setItem(SEEN, JSON.stringify(told)).catch(() => {});
        })
        .catch(() => {});
      return () => {
        live = false;
      };
    }, [show]),
  );
  return shelf;
}

/** How high the shelf is on a page this wide. */
export const shelfHeight = (width: number, fontScale: number): number => fit(width, fontScale).height;

/* ------------------------------ the drawing ------------------------------ */

/** The nook's own walnut (src/components/pets/NookAlcove.tsx), by day and by night. */
const WOOD = { top: '#8A6044', back: '#6E4A33', edge: '#6E4C37', face: '#4A3222', grain: '#3E291B', words: '#F6EAD3' } as const;

const Board = memo(function Board({ width: w, face }: { width: number; face: number }) {
  const grain = (y: number, x: number, bow: number) => `M${x} ${y} Q${w * 0.32} ${y - bow} ${w * 0.56} ${y + bow / 3} T${w - x} ${y - bow / 3}`;
  return (
    <Svg width={w} height={LEDGE + face} viewBox={`0 0 ${w} ${LEDGE + face}`}>
      <Path d={`M6 0 H${w - 6} L${w} ${LEDGE} H0 Z`} fill={WOOD.top} />
      <Path d={`M6 0 H${w - 6} L${w - 5} 1.2 H5 Z`} fill={WOOD.back} />
      <Rect x={0} y={LEDGE} width={w} height={face} rx={3.5} fill={WOOD.face} />
      <Path d={`${grain(LEDGE + 7.5, 12, 2.4)} ${grain(LEDGE + face - 4.5, 20, -2.4)}`} stroke={WOOD.grain} strokeWidth={1} strokeLinecap="round" fill="none" />
      <Rect x={0} y={LEDGE} width={w} height={3.4} rx={1.7} fill={WOOD.edge} />
    </Svg>
  );
});

/** One thing in its place. `hop` is how big it has grown, when it has grown since the last look, and 0 when it has not. */
function Stand({ x, hop, children }: { x: number; hop: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    // (once the tab has come to rest)
    if (hop && !reduce) y.set(withDelay(360, withSequence(withTiming(-9, { duration: 150, easing: EASE_OUT }), withSpring(0, SPRING_LAND))));
  }, [hop, reduce, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={[styles.thing, { left: x }, style]}>{children}</Animated.View>;
}

/** `width` is the room there is for it. `pet` is your own pal, which goes aboard the ark first. */
export const GamesShelf = memo(function GamesShelf({ shelf, width, pet, onOpen }: { shelf: OnShelf; width: number; pet: string; onOpen: () => void }) {
  const { theme } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { gathered, says, grew } = shelf;
  const { n, grid, who } = gathered;
  const { k, board, face, height } = fit(width, fontScale);
  const up = useMemo(() => standing(gathered), [gathered]);
  const places = placesOf(up, width, k);
  const draw = (thing: Thing) => {
    const same = { n: n[thing], k, dark: theme.isDark };
    if (thing === 'manna') return <Jar {...same} />;
    if (thing === 'crossword') return <Bundle {...same} grid={grid} />;
    if (thing === 'mustard') return <Plant {...same} />;
    if (thing === 'whoami') return <Book {...same} who={who} />;
    return <Ark {...same} pet={pet} />;
  };
  return (
    <PressScale
      accessibilityRole="link"
      accessibilityLabel={tell(gathered)}
      accessibilityHint="Opens the games"
      scaleTo={0.985}
      onPress={onOpen}
      style={{ width, height }}>
      <View style={{ position: 'absolute', left: 0, top: board }}>
        <Board width={width} face={face} />
      </View>
      {up.map((thing, i) => (
        <Stand key={thing} x={places[i]} hop={grew.includes(thing) ? n[thing] : 0}>
          {draw(thing)}
        </Stand>
      ))}
      <View style={[styles.words, { height: face - 2 }]}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={WORDS.most} style={styles.says}>{sayOf(says, n[says])}</Text>
        <Svg width={7} height={12} viewBox="0 0 7 12">
          <Path d="M1 1 L6 6 L1 11" stroke={WOOD.words} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </Svg>
      </View>
    </PressScale>
  );
});

const styles = StyleSheet.create({
  thing: { position: 'absolute', top: 0 },
  words: { position: 'absolute', left: 12, right: 12, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  says: { flexShrink: 1, fontFamily: FONTS.displaySemi, fontSize: WORDS.size, lineHeight: WORDS.line, fontVariant: ['lining-nums'], color: WOOD.words },
});
