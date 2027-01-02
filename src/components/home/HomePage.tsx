// The Home page: the room itself, seen whole, with your pal in it. The day and its verse stand in the sky, and everything
// there is to do stands on the ledge at the foot of the page (Ledge.tsx). It is one page for every room and every theme:
// what differs is the picture and the colors (look.ts).
//
// It fits one screen. With bigger text the ledge grows downward and the whole page, room and all, scrolls.

import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import { Platform, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomePet, type HomePetVariant, spotOnPage } from '@/components/pets/HomePet';
import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { EASE_OUT } from '@/components/saint/motion';
import { FONTS } from '@/components/saint/theme';
import { saintWidgetFontDesign } from '@/components/saint/useFonts';
import { useEventOnHome } from '@/components/winter/winterUi';

import { Ledge, ledgeHeight, ledgeSizes, type Sizes } from './Ledge';
import type { HomeLook } from './look';
import { PalTag } from './PalTag';
import type { Hanging } from './rooms';
import { useArrival, useGlide } from './motion';
import { type Face, fitted, inTheSky, linesIn, reach, REF } from './sky';
import { useDay } from './today';
import { useNow } from './useNow';
import { dayLine, plateLines, type RoomWords, skyLine, verseFor } from './words';

/** The native tab bar lies over the foot of the page. (On Android the page ends where it begins.) */
const TAB_BAR = Platform.OS === 'android' ? 80 : 49;
/** What is seen of the shade between the ledge and the tab bar. */
const BREATH = 15;
/** Air for your pal's name, under its feet. */
const TAG = 46;

export function HomePage({ variant, look, words, scene, hanging }: {
  variant: HomePetVariant;
  look: HomeLook;
  words: RoomWords;
  /** The picture, which fills whatever box it is put in. */
  scene: React.ReactNode;
  hanging: Hanging;
}) {
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const event = useEventOnHome();
  const arrival = useArrival();
  const reduce = useReducedMotion();
  const [tagged, setTagged] = useState(false);
  const day = useDay(now);
  const face: Face = saintWidgetFontDesign();
  const lines = plateLines(day.prayed, width < 350);

  const whole = ledgeSizes(width, height, fontScale, [lines.others, lines.paired], face);
  const { t, roomy, tablet } = whole;
  const tied = event !== null;
  const edge = Math.round(22 * t);
  const skyTop = insets.top + 6;

  // The picture fills the page.
  const page = { width, height: Math.round(height * hanging.zoom) };
  const spot = spotOnPage(variant, page);
  // (inside the tab itself the phone counts the bar as part of the inset)
  const bar = insets.bottom < TAB_BAR ? TAB_BAR + insets.bottom : insets.bottom;
  const free = height - bar - BREATH;
  // (in the middle of the room your pal leaves no column of words beside it)
  const beside = spot.x - spot.size * 0.42 - edge;
  const middle = beside < 120 * t;
  // There is a line of words over whatever comes up into the sky, even if your pal has to stand closer to the board: in the middle
  // it may stand between the things on it.
  const sky = hanging.sky ? skyTop + 78 * t - spot.art.top - hanging.sky * spot.art.height : middle ? skyTop + 86 - spot.top : -height;
  // (on a tablet, which is wider, the top of the picture is off the page: it comes down until your pal is under the words)
  const low = tablet ? Math.min(-spot.art.top, Math.max(height * 0.2 - spot.top, sky)) : height * hanging.low;
  const place = (sizes: Sizes, air: number) => {
    // Where the board begins: as low as it goes with all of the ledge over the tab bar. With bigger text that would leave too
    // little of the room, and it goes lower: but both ways to pray, and the top of what comes after them, are still to be seen,
    // as long as that leaves room for the day and your pal.
    const all = free - ledgeHeight(sizes, tied);
    const both = free - sizes.top - sizes.beam - 30;
    const board = roomy ? Math.max(all, height * 0.4, Math.min(both, spot.feet + air + sizes.above)) : all;
    const clear = board - sizes.above;
    // Where the ledge would come up to your pal's feet, the picture is hung higher.
    const room = clear - spot.feet;
    return { sizes, board, clear, hung: Math.round(Math.min(low, Math.max(room - air, Math.min(room + (middle ? 40 : -10), sky)))) };
  };
  let placed = place(whole, TAG);
  // (words as large as they go leave no room for the things on the board as well)
  if (roomy && spot.top + placed.hung < skyTop) placed = place({ ...whole, thing: 0, above: 0 }, 8);
  const { sizes, board, clear, hung } = placed;
  const art = { top: Math.round(spot.art.top) + hung, height: Math.ceil(spot.art.height) };
  const settling = useGlide(hung);
  const head = spot.top + hung;

  // The day stands over it all: on one line, or on two with the date on the second, and beside your pal where that comes down so far.
  const across = width - edge * 2;
  const grown = t * Math.min(fontScale, 2.2);
  const date = dayLine(now);
  const line = 19 * grown;
  let size = fitted(date, 14 * grown, across, face, 0.88);
  const today = reach(date, size, face) > across ? date.replace(', ', ',\n') : date;
  const dayWide = skyTop + linesIn(today, across, size, face).length * line <= head ? across : beside;
  // (in a narrow column no word may be longer than the column)
  for (const word of date.split(' ')) size = fitted(word, size, dayWide * 0.96, face, 0.5);
  const verse = verseFor(words.verses, now);
  const season = sizes.stacked ? null : skyLine(words, event?.state.event.title, verse.text, day.kept);
  const over = skyTop + (linesIn(today, dayWide, size, face).length + (season ? linesIn(season, dayWide, size, face).length : 0)) * line + 10 * t;

  // (large as it is, it grows half as fast as the words round it)
  const swell = 1 + Math.max(0, fontScale - 1) / 2;
  const quote = verse.text.replace(/'/g, '\u2019');
  const floor = hanging.sky ? art.top + hanging.sky * art.height : clear;
  const sentence = inTheSky(quote, verse.ref, {
    top: over, head, beside, face, floor,
    width: Math.min(across, 262 * t, width * (hanging.across ?? 1) - edge), must: !roomy,
    k: (tablet ? t : Math.max(0.86, Math.min(1.1, sizes.k))) * swell, small: t * fontScale,
  });
  // (on a small screen they may have to lie over what comes up into it, which is then veiled)
  const veil = Math.max(hanging.veil ?? 0, (sentence?.foot ?? over) > floor ? 0.8 : 0);
  const inSky = (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(620).easing(EASE_OUT)} pointerEvents="none" style={[styles.sky, { top: skyTop, left: edge, right: edge }]}>
      <Text accessibilityRole="header" style={[styles.day, { maxWidth: dayWide, color: look.ink, fontSize: size / fontScale, lineHeight: line / fontScale }]}>{today}</Text>
      {season ? <Text style={[styles.season, { maxWidth: dayWide, color: look.accent, fontSize: size / fontScale, lineHeight: line / fontScale }]}>{season}</Text> : null}
      {/* (where bigger text leaves no room for it up here, the verse comes after the ledge) */}
      {sentence ? (
        <View accessible accessibilityLabel={`${quote}. ${verse.ref}`} style={{ marginTop: 10 * t }}>
          <Text style={[styles.verse, { color: look.ink, fontSize: sentence.size / fontScale, lineHeight: sentence.line / fontScale, textShadowColor: look.ground }]}>{sentence.lines.join('\n')}</Text>
          <Text style={[styles.ref, { color: look.inkSoft, fontSize: REF.size * t, lineHeight: REF.line * t }]}>{verse.ref}</Text>
        </View>
      ) : null}
    </Animated.View>
  );

  const foot = bar + BREATH;
  const body = (
    <>
      <Animated.View pointerEvents="none" style={[styles.across, art, settling]}>
        {/* The scene is the heaviest thing in the app; it's let go while you're elsewhere for a while. */}
        <FocusedOnly>{scene}</FocusedOnly>
      </Animated.View>
      {veil ? <Veil color={look.ground} strength={veil} foot={sentence?.foot ?? over} /> : null}
      {inSky}
      <Animated.View style={[styles.across, { top: hung, height: page.height }, settling]} pointerEvents="box-none">
        <HomePet variant={variant} page={page} shadow={look.wood} onTap={() => setTagged(true)} />
        {tagged ? <PalTag look={look} x={spot.x} y={spot.feet} width={width} /> : null}
      </Animated.View>
      <View style={{ height: clear }} pointerEvents="none" />
      <Animated.View style={[{ flexGrow: 1 }, arrival]} pointerEvents="box-none">
        <Ledge look={look} sizes={sizes} lines={lines} doors={day.doors} event={event} crumbs={day.crumbs} lit={day.lit} board={board} foot={sentence ? foot : 0} />
        {sentence ? null : (
          <View style={[styles.after, { backgroundColor: look.wood, paddingBottom: foot + 24 }]}>
            <Text style={[styles.verse, { color: look.woodInk, fontSize: (21 * swell) / fontScale, lineHeight: (27 * swell) / fontScale }]}>{quote}</Text>
            <Text style={[styles.ref, { color: look.woodSoft }]}>{verse.ref}</Text>
          </View>
        )}
      </Animated.View>
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: look.ground, overflow: 'hidden' }}>
      <StatusBar barStyle={look.statusBar} />
      {roomy || !sentence ? <ScrollView contentContainerStyle={{ flexGrow: 1, overflow: 'hidden' }} showsVerticalScrollIndicator={false}>{body}</ScrollView> : body}
    </View>
  );
}

/** In a room with a lively sky it is made calmer behind the words: by its own color, right across, which is gone well above the land. */
const Veil = React.memo(function Veil({ color, strength, foot }: { color: string; strength: number; foot: number }) {
  const at = (share: number) => `${color}${Math.round(255 * strength * share).toString(16).padStart(2, '0')}`;
  const height = foot * 1.5;
  return <LinearGradient pointerEvents="none" colors={[at(1), at(1), at(0.45), at(0)]} locations={[0, 0.66, 0.82, 1]} style={[styles.across, { top: 0, height }]} />;
});

const styles = StyleSheet.create({
  across: { position: 'absolute', left: 0, right: 0 },
  sky: { position: 'absolute' },
  day: { fontFamily: FONTS.bodySemi },
  season: { fontFamily: FONTS.bodyMed },
  verse: { fontFamily: FONTS.displaySemi, letterSpacing: -0.5, textShadowRadius: 10, textShadowOffset: { width: 0, height: 0 } },
  ref: { fontFamily: FONTS.body, fontSize: REF.size, lineHeight: REF.line, marginTop: REF.air },
  after: { paddingHorizontal: 22, paddingTop: 22 },
});
