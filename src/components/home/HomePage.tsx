// The Home page: the room itself, seen whole, with your pal in it. The day and its verse stand in the sky, and everything
// there is to do stands on the ledge at the foot of the page (Ledge.tsx). It is one page for every room and every theme:
// what differs is the picture and the colors (look.ts).
//
// It fits one screen. With bigger text the ledge grows downward and the whole page, room and all, scrolls.

import React, { useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { HomePet, type HomePetVariant, spotOnPage } from '@/components/pets/HomePet';
import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { EASE_OUT } from '@/components/saint/motion';
import { FONTS } from '@/components/saint/theme';
import { saintWidgetFontDesign } from '@/components/saint/useFonts';
import { useEventOnHome } from '@/components/winter/winterUi';

import { BIG_TEXT, type Door, Ledge, ledgeHeight, ledgeSizes } from './Ledge';
import type { HomeLook } from './look';
import { PalTag } from './PalTag';
import type { Hanging } from './rooms';
import { useArrival, useGlide } from './motion';
import { bibleWords, lastPlace, mannaWords, questWords, useLit, useManna } from './today';
import { useNow } from './useNow';
import { dayLine, inTheSky, type RoomWords, verseFor } from './words';

/** The native tab bar lies over the foot of the page. */
const TAB_BAR = 90;
const SIDE = 22;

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
  const arrival = useArrival(event !== undefined);
  const reduce = useReducedMotion();
  const [tagged, setTagged] = useState(false);

  const manna = useManna(now);
  const lit = useLit(now);
  const place = lastPlace(now);
  const doors: Door[] = [
    { ...mannaWords(manna), said: manna.say, route: manna.route as '/games/manna', art: 'manna' },
    { name: 'Quests', line: questWords(lit), said: `Quests. ${questWords(lit)}.`, route: '/quests', art: 'quests' },
    { name: 'Bible', line: bibleWords(place), said: place ? `Bible. Read on from ${place}.` : 'Bible. Open it.', route: '/bible', art: 'bible' },
    { name: 'Journal', line: 'Write', said: 'Journal. Write something down.', route: '/biography', art: 'journal' },
  ];

  const roomy = fontScale > BIG_TEXT;
  const sizes = ledgeSizes(width, height, fontScale);
  // where the board begins, and where the things on it reach up to
  // (for the moment that it isn't known whether the event was put away, its place is kept)
  const tied = event !== null;
  const board = height - TAB_BAR - ledgeHeight(sizes, tied);
  const clear = board - sizes.above;
  // The picture fills the page. Where the ledge would come up to your pal's feet, the picture is hung higher.
  const page = { width, height: Math.round(height * hanging.zoom) };
  const spot = spotOnPage(variant, page);
  const hung = Math.round(Math.min(height * hanging.low, clear - spot.feet - (hanging.sky ? 4 : 30 * sizes.k)));
  const art = { top: Math.round(spot.art.top) + hung, height: Math.ceil(spot.art.height) };
  const settling = useGlide(hung);
  const head = spot.top + hung;

  const verse = verseFor(words.verses, now);
  const quote = verse.text.replace(/'/g, '\u2019');
  const season = words.season && words.season !== event?.state.event.title ? words.season : null;
  const skyTop = insets.top + 6;
  const room = {
    top: skyTop + 10 + (season ? 38 : 19) * Math.max(1, fontScale), width: Math.min(width - SIDE * 2, 330), letter: saintWidgetFontDesign() === 'serif' ? 0.44 : 0.525,
    k: Math.max(0.86, Math.min(1.1, sizes.k)) * Math.max(1, fontScale),
  };
  const beside = spot.x - spot.size * 0.42 - SIDE;
  // (in some rooms something else of the picture comes up higher than your pal; if the words cannot end above that, they lie over it)
  const sentence = (hanging.sky && inTheSky(quote, { ...room, width: Math.min(room.width, width * (hanging.across ?? 1)), head: art.top + hanging.sky * art.height, beside: 0 })) || inTheSky(quote, { ...room, head, beside });
  const sky = (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(620).easing(EASE_OUT)} pointerEvents="none" style={[styles.sky, { top: skyTop }]}>
      <Text accessibilityRole="header" style={[styles.day, { color: look.ink }]}>{dayLine(now)}</Text>
      {season ? <Text style={[styles.season, { color: look.accent }]}>{season}</Text> : null}
      {/* (where bigger text leaves no room for it up here, the verse comes after the ledge) */}
      {sentence ? (
        <View accessible accessibilityLabel={`${quote}. ${verse.ref}`} style={{ marginTop: 10 }}>
          <Text style={[styles.verse, { maxWidth: sentence.width, color: look.ink, fontSize: sentence.size / fontScale, lineHeight: sentence.line / fontScale, textShadowColor: look.ground }]}>{quote}</Text>
          <Text style={[styles.ref, { color: look.inkSoft }]}>{verse.ref}</Text>
        </View>
      ) : null}
    </Animated.View>
  );

  const all = (
    <>
      <Animated.View pointerEvents="none" style={[styles.across, art, settling]}>
        {/* The scene is the heaviest thing in the app; it's let go while you're elsewhere for a while. */}
        <FocusedOnly>{scene}</FocusedOnly>
      </Animated.View>
      {hanging.plain ? null : <Calm color={look.ground} width={width} foot={sentence?.foot ?? skyTop + 40} across={sentence?.long ?? 200} />}
      {sky}
      <Animated.View style={[styles.across, { top: hung, height: page.height }, settling]} pointerEvents="box-none">
        <HomePet variant={variant} page={page} shadow={look.wood} onTap={() => setTagged(true)} />
        {tagged ? <PalTag look={look} x={spot.x} y={spot.feet} width={width} /> : null}
      </Animated.View>
      <View style={{ height: clear }} pointerEvents="none" />
      <Animated.View style={[{ flexGrow: 1 }, arrival]} pointerEvents="box-none">
        <Ledge look={look} sizes={sizes} fontScale={fontScale} word={words.word} doors={doors} event={event ?? null} tied={tied} crumbs={manna.crumbs} lit={lit ?? 0} foot={roomy && !sentence ? 0 : TAB_BAR} />
        {roomy && !sentence ? (
          <View style={[styles.after, { backgroundColor: look.wood, paddingBottom: TAB_BAR + 24 }]}>
            <Text style={[styles.verse, { color: look.woodInk, fontSize: 21, lineHeight: 27 }]}>{quote}</Text>
            <Text style={[styles.ref, { color: look.woodSoft }]}>{verse.ref}</Text>
          </View>
        ) : null}
      </Animated.View>
    </>
  );

  return (
    <View style={{ flex: 1, backgroundColor: look.ground, overflow: 'hidden' }}>
      <StatusBar barStyle={look.statusBar} />
      {roomy ? <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>{all}</ScrollView> : all}
    </View>
  );
}

/** The sky is a little calmer where the words are: a patch of its own color, which fades out on every side. */
const Calm = React.memo(function Calm({ color, width, foot, across }: { color: string; width: number; foot: number; across: number }) {
  const height = Math.round(foot + 80);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="calm" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.76} />
            <Stop offset="0.5" stopColor={color} stopOpacity={0.62} />
            <Stop offset="0.75" stopColor={color} stopOpacity={0.26} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={SIDE + across / 2 - 10} cy={foot * 0.46} rx={across / 2 + 105} ry={foot * 0.54 + 75} fill="url(#calm)" />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  across: { position: 'absolute', left: 0, right: 0 },
  sky: { position: 'absolute', left: SIDE, right: SIDE },
  day: { fontFamily: FONTS.bodySemi, fontSize: 14, lineHeight: 19 },
  season: { fontFamily: FONTS.bodyMed, fontSize: 14, lineHeight: 19 },
  verse: { fontFamily: FONTS.displaySemi, letterSpacing: -0.5, textShadowRadius: 10, textShadowOffset: { width: 0, height: 0 } },
  ref: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 6 },
  after: { paddingHorizontal: SIDE, paddingTop: 22 },
});
