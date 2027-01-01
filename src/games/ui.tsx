// The pieces every game is built from, so that they all look like one family and like the rest of the app: the page,
// the buttons, an answer to tap, a verse with a word lit up, and your pal watching.
// Playfair Display only (Medium, SemiBold, Bold), never italic. No little gold labels.

import { PlayfairDisplay_500Medium } from '@expo-google-fonts/playfair-display/500Medium';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { PlayfairDisplay_700Bold } from '@expo-google-fonts/playfair-display/700Bold';
import { useFonts } from 'expo-font';
import React, { useEffect, useRef } from 'react';
import { ScrollView, Share, StatusBar, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PopHearts, ScreenPet } from '@/components/pets/ScreenPet';
import { PressScale } from '@/components/saint/GroupKit';
import { BackIcon } from '@/components/saint/Icons';
import { contrast } from '@/components/saint/contrast';
import { mixColors, useTheme, type Theme } from '@/components/saint/theme';
import { router } from '@/lib/nav';

import { gameOf, type GameId } from './list';
import { shakeHead, swell } from './motion';

export const GF = {
  medium: 'PlayfairDisplay_500Medium',
  semi: 'PlayfairDisplay_600SemiBold',
  bold: 'PlayfairDisplay_700Bold',
} as const;

export function useGameFonts(): boolean {
  const [loaded, error] = useFonts({ PlayfairDisplay_500Medium, PlayfairDisplay_600SemiBold, PlayfairDisplay_700Bold });
  return loaded || error != null;
}

/** Right, and not right. Mid-tones, so that they read on the light and the dark themes. */
export const RIGHT = '#4F9C7A';
export const WRONG = '#C9655A';

export type GameColors = {
  /** The game's own colour, deep enough for `on` to be read on it: buttons and filled shapes. */
  main: string;
  /** Words on top of `main`. */
  on: string;
  /** A wash of it, for a card. */
  wash: string;
  /** It as ink on the page: dark enough (or light enough) to read. */
  ink: string;
};
const DARK_INK = '#2A2118';
const LIGHT_INK = '#FFFDF7';
/** A game's colour, fitted to the theme the app is in. */
export function gameColors(game: GameId, theme: Theme): GameColors {
  const own = gameOf(game)?.color ?? theme.accent;
  // Gold takes dark words. Every other colour takes light ones, and is deepened a little until they can be read on it.
  const on = contrast(DARK_INK, own) >= 6 ? DARK_INK : LIGHT_INK;
  let main = own;
  for (let i = 0; i < 12 && contrast(on, main) < 4.5; i++) main = mixColors(main, '#000000', 0.06);
  let ink = own;
  const wash = `${own}22`;
  // (read on the page, and on a card washed with the same colour, which is the harder of the two)
  const washed = mixColors(theme.bg, own, 0x22 / 0xff);
  const hard = (c: string) => Math.min(contrast(c, theme.bg), contrast(c, washed));
  for (let i = 0; i < 12 && hard(ink) < 4.5; i++) ink = mixColors(ink, theme.isDark ? '#ffffff' : '#000000', 0.1);
  return { main, on, wash, ink };
}
export function useGameColors(game: GameId): GameColors {
  const { theme } = useTheme();
  return gameColors(game, theme);
}

/**
 * A page with a back button and a title. `footer` stays at the foot of the screen while the rest scrolls.
 * `scene` is the picture across the top, behind the title (src/games/scenes): it scrolls away with the page.
 */
export function GamePage({
  title,
  subtitle,
  right,
  footer,
  scroll = true,
  onBack,
  scene,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  footer?: React.ReactNode;
  /** False for a game that fills the screen and must not scroll under the finger. */
  scroll?: boolean;
  onBack?: () => void;
  scene?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const fonts = useGameFonts();
  const head = (
    <View style={{ paddingHorizontal: 20, paddingTop: insets.top + 8 }}>
      <View style={styles.top}>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack ?? (() => router.back())}
          style={[styles.back, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <BackIcon size={16} color={theme.ink} />
        </PressScale>
        {right ?? <View />}
      </View>
      {fonts ? (
        <>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>{title}</Text>
          {subtitle ? <Text maxFontSizeMultiplier={1.4} style={[styles.subtitle, { color: theme.inkSoft }]}>{subtitle}</Text> : null}
        </>
      ) : null}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      {scroll ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: footer ? 20 : insets.bottom + 32 }}>
          {scene}
          {head}
          {fonts ? children : null}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          {scene}
          {head}
          <View style={{ flex: 1, paddingBottom: footer ? 0 : insets.bottom }}>{fonts ? children : null}</View>
        </View>
      )}
      {footer && fonts ? <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: insets.bottom + 12 }}>{footer}</View> : null}
    </View>
  );
}

/** main: filled with the game's colour. quiet: an outline. plain: words alone. */
export function Button({
  label,
  onPress,
  kind = 'main',
  game,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'main' | 'quiet' | 'plain';
  game?: GameId;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useTheme();
  const c = game ? gameColors(game, theme) : { main: theme.accent, on: theme.accentInk };
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        kind === 'main' ? { backgroundColor: c.main } : kind === 'quiet' ? { borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface } : null,
        style as ViewStyle,
      ]}>
      <Text maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.buttonText, { color: kind === 'main' ? c.on : kind === 'quiet' ? theme.ink : theme.inkSoft }]}>{label}</Text>
    </PressScale>
  );
}

/** One answer to tap. Once the answer is out, the right one turns green, and a wrong pick shakes and turns red. */
export function Choice({
  label,
  onPress,
  state = 'open',
  disabled,
  note,
}: {
  label: string;
  onPress: () => void;
  /** open: can be tapped. picked: yours, before the answer is out. right / wrong: the answer is out. dim: neither. */
  state?: 'open' | 'picked' | 'right' | 'wrong' | 'dim';
  disabled?: boolean;
  /** A few words at the right-hand end ("3 votes"). */
  note?: string;
}) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const x = useSharedValue(0);
  const big = useSharedValue(1);
  // "Not this" shakes its head, and "yes" answers just as clearly. Not when it is already drawn that way the first time.
  const before = useRef(state);
  useEffect(() => {
    if (state === before.current) return;
    before.current = state;
    if (reduce) return;
    if (state === 'wrong') x.set(shakeHead());
    if (state === 'right') big.set(swell(1.03));
  }, [state, reduce, x, big]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { scale: big.get() }] }));
  const open = state === 'open' && !disabled;
  const edge = state === 'right' ? RIGHT : state === 'wrong' ? WRONG : state === 'picked' ? theme.accent : theme.line;
  return (
    <Animated.View style={style}>
      <PressScale
        haptic={open ? 'select' : null}
        scaleTo={open ? 0.97 : 1}
        accessibilityRole="button"
        accessibilityLabel={state === 'right' ? `${label}, right` : state === 'wrong' ? `${label}, not this one` : label}
        accessibilityState={{ selected: state === 'picked', disabled: !open }}
        // (once the answer is out it is not `disabled`, which would fade it just when it should be read)
        disabled={disabled && state === 'open'}
        onPress={() => {
          if (open) onPress();
        }}
        style={[
          styles.choice,
          { borderColor: edge, borderWidth: state === 'open' || state === 'dim' ? 1 : 2, backgroundColor: state === 'right' ? `${RIGHT}26` : state === 'wrong' ? `${WRONG}22` : theme.surface, opacity: state === 'dim' ? 0.55 : 1 },
        ]}>
        <Text maxFontSizeMultiplier={1.3} style={[styles.choiceText, { color: theme.ink }]}>{label}</Text>
        {note ? <Text maxFontSizeMultiplier={1.3} style={[styles.note, { color: theme.inkSoft }]}>{note}</Text> : null}
      </PressScale>
    </Animated.View>
  );
}

/** A plain card on the page. */
export function Panel({ children, style, tint }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; tint?: string }) {
  const { theme } = useTheme();
  return <View style={[styles.panel, { backgroundColor: tint ?? theme.surface, borderColor: theme.line }, style]}>{children}</View>;
}

/** A verse, with one of its words lit up. */
export function Verse({ text, place, lit, color }: { text: string; place: string; lit?: string; color?: string }) {
  const { theme } = useTheme();
  const want = lit?.toLowerCase();
  const parts = want ? text.split(/([A-Za-z]+(?:\u2019[a-z]+)?)/) : [text];
  return (
    <View>
      <Text maxFontSizeMultiplier={1.4} style={[styles.verse, { color: theme.ink }]}>
        {parts.map((p, i) =>
          want && p.toLowerCase() === want ? (
            <Text key={i} style={{ fontFamily: GF.bold, color: color ?? theme.accent, backgroundColor: `${color ?? theme.accent}22` }}>{p}</Text>
          ) : (
            p
          ),
        )}
      </Text>
      <Text maxFontSizeMultiplier={1.4} style={[styles.place, { color: theme.inkSoft }]}>{place}</Text>
    </View>
  );
}

/**
 * Your own pal, watching. It hops each time `hop` changes, and hearts pop when `cheer` does.
 * On a pale page it has a soft round patch of green behind it: a cream lamb on cream paper can hardly be seen.
 * `bare` leaves that out, for a pal standing in a scene that already has colour behind it.
 */
export function Pal({ size = 84, hop = 0, cheer = 0, sleepy, watching, bare }: { size?: number; hop?: number; cheer?: number; sleepy?: boolean; watching?: boolean; bare?: boolean }) {
  const { theme } = useTheme();
  return (
    <View style={{ width: size, alignSelf: 'center' }}>
      {theme.isDark || bare ? null : (
        <View pointerEvents="none" style={{ position: 'absolute', left: size * 0.1, top: size * 0.2, width: size * 0.8, height: size * 0.8, borderRadius: size * 0.4, backgroundColor: mixColors(theme.bg, '#8FC6A9', 0.42) }} />
      )}
      <ScreenPet size={size} hop={hop} sleepy={sleepy} watching={watching} interactive />
      <PopHearts trigger={cheer} style={{ top: -8, right: -6 }} />
    </View>
  );
}

/** How far along: `n` of `of` filled. */
export function Dots({ n, of, color }: { n: number; of: number; color: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`${n} of ${of}`}>
      {Array.from({ length: of }, (_, k) => (
        <View key={k} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: k < n ? color : theme.line }} />
      ))}
    </View>
  );
}

/** Hands a few words to another app. Never holds an answer, a name, or anything about the person. */
export function shareWords(message: string): void {
  Share.share({ message }).catch(() => {});
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 40 },
  back: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: GF.semi, fontSize: 32, lineHeight: 40, marginTop: 10, letterSpacing: -0.3 },
  subtitle: { fontFamily: GF.medium, fontSize: 15, lineHeight: 22, marginTop: 2 },
  button: { minHeight: 50, borderRadius: 999, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: GF.semi, fontSize: 16.5 },
  choice: { minHeight: 54, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  choiceText: { flex: 1, fontFamily: GF.semi, fontSize: 16.5, lineHeight: 22 },
  note: { fontFamily: GF.medium, fontSize: 13.5 },
  panel: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, padding: 18 },
  verse: { fontFamily: GF.medium, fontSize: 18, lineHeight: 27 },
  place: { fontFamily: GF.semi, fontSize: 14, marginTop: 8 },
});
