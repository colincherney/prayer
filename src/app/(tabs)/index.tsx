import { router } from '@/lib/nav';
import React from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Pressable } from '@/components/saint/HapticPressable';
import { SafeAreaView } from '@/components/saint/SafeArea';

import { useAppearanceMode } from '@/components/saint/appearanceMode';
import { useAppDisplay } from '@/components/saint/appDisplay';
import { SimpleHome } from '@/components/saint/SimpleHome';
import { DustMotes } from '@/components/saint/DustMotes';
import { HeroIllustration } from '@/components/saint/Hero';
import {
  ArrowIcon,
  PenIcon,
  PrayingIcon,
  ShieldIcon,
  SparkleIcon,
  StarIcon,
} from '@/components/saint/Icons';
import { HomePet } from '@/components/pets/HomePet';
import { ChristmasScene } from '@/components/saint/ChristmasScene';
import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { MONTHLY_ROOMS, MonthlyRoomName } from '@/components/saint/monthlyRooms';
import { MONTHLY_SCENES } from '@/components/saint/monthlyScenes';
import { HalloweenScene } from '@/components/saint/HalloweenScene';
import { LamplitScene } from '@/components/saint/LamplitScene';
import { RainforestVigilScene } from '@/components/saint/RainforestVigilScene';
import { StarlitGardenScene } from '@/components/saint/StarlitGardenScene';
import { ThanksgivingScene } from '@/components/saint/ThanksgivingScene';
import { WindowSeatScene } from '@/components/saint/WindowSeatScene';
import { BelovedScene } from '@/components/saint/BelovedScene';
import { SwampKingScene } from '@/components/saint/SwampKingScene';
import { SwordScene } from '@/components/saint/SwordScene';
import { WinterLordScene } from '@/components/saint/WinterLordScene';
import { WinterBanner } from '@/components/winter/winterUi';
import {
  Pill,
  RoundIcon,
  ScriptureTicker,
  Squiggle,
} from '@/components/saint/Common';
import {
  FONTS,
  Theme,
  useTheme,
  useThemedStyles,
  CHRISTMAS_VERSES,
  HALLOWEEN_VERSES,
  THANKSGIVING_VERSES,
  BELOVED_VERSES,
  SWAMP_VERSES,
  SWORD_VERSES,
  VERSES,
  WINTER_VERSES,
} from '@/components/saint/theme';
import { PrayerRoomName, usePrayerRoom } from '@/components/saint/prayerRoom';
import { useSaintFonts } from '@/components/saint/useFonts';
import { useFlag } from '@/experiments/flags';
import { ExperimentBoundary } from '@/experiments/safety';
import { TodayLine } from '@/games/TodayLine';

/* eslint-disable @typescript-eslint/no-require-imports */
// The two Labs pages that can stand in for this one. They are only read when their switch is on: everything this file
// brings with it is read before the app's first picture, and those two bring twenty files nobody else needs.
const hoursPage = () => require('@/experiments/home/HoursHome') as typeof import('@/experiments/home/HoursHome');
const islandPage = () => require('@/experiments/home/IslandHome') as typeof import('@/experiments/home/IslandHome');
/* eslint-enable @typescript-eslint/no-require-imports */
const HoursHome = () => React.createElement(hoursPage().HoursHome);
const IslandHome = () => React.createElement(islandPage().IslandHome);

/** The card's own words in the order they matter: as drawn, it would begin with "1 Pet 5:7" and only then say what it does. */
const PRAY_NOW = 'Pray right now. Share what’s on your heart, paired anonymously.';

/** Text this much bigger than usual (the phone's text-size setting) no longer fits the page, so the page scrolls. */
const BIG_TEXT = 1.15;
/** Bigger still, a half-width card can't hold a word like "anonymously": the two cards go one under the other. */
const HUGE_TEXT = 1.6;

/** The page as designed, which fits one screen; with bigger text, the same page in a scroll view. */
function FitPage({ children }: { children: React.ReactNode }) {
  const { fontScale } = useWindowDimensions();
  if (fontScale <= BIG_TEXT) return <>{children}</>;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

/** How the two cards are sized: they fill the page, or with bigger text are as tall as their words need. */
function useCardFit() {
  const { fontScale } = useWindowDimensions();
  if (fontScale <= BIG_TEXT) return { row: null, card: null };
  const asTallAsNeeded = { flexGrow: 1, flexShrink: 0, flexBasis: 'auto' } as const;
  return fontScale <= HUGE_TEXT
    ? { row: asTallAsNeeded, card: { gap: 14 } }
    : { row: { ...asTallAsNeeded, flexDirection: 'column' } as const, card: { ...asTallAsNeeded, gap: 14 } };
}

export default function HomeScreen() {
  const { simple } = useAppDisplay();
  const { mode } = useAppearanceMode();
  // Labs: another layout of this page, when its flag is on (src/experiments/flags.ts; only one can be on).
  // Simple display keeps its own page.
  const islandHome = useFlag('islandHome');
  const hoursHome = useFlag('hoursHome');
  if (simple) return <SimpleHome />;
  const own = mode === 'theme' ? <ThemeHomeScreen /> : <RoomHomeScreen />;
  // If a Labs page fails, this tab shows its own page again and the switch goes off.
  if (hoursHome) return <ExperimentBoundary key="hoursHome" flag="hoursHome" fallback={own}><HoursHome /></ExperimentBoundary>;
  if (islandHome) return <ExperimentBoundary key="islandHome" flag="islandHome" fallback={own}><IslandHome /></ExperimentBoundary>;
  return own;
}

// Theme mode — flat color palette, the same design across every page. No
// prayer-room scene, so a theme pick never overlaps with the room art.
function ThemeHomeScreen() {
  const fontsLoaded = useSaintFonts();
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeThemeStyles);
  const fit = useCardFit();

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: THEME.bg }} />;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <FitPage>

      {/* Top scripture ticker */}
      <View style={{ marginTop: 8, marginBottom: 14 }}>
        <ScriptureTicker verses={VERSES.slice(0, 3)} speed={26} />
      </View>

      {/* Anonymous Prayer pill */}
      <View style={styles.pillRow}>
        <Pill icon={<ShieldIcon size={11} color={THEME.pillInk} />}>
          Anonymous Prayer
        </Pill>
        <View style={styles.sparkles}>
          <SparkleIcon size={10} color={THEME.muted} />
          <SparkleIcon size={7} color={THEME.muted} />
        </View>
      </View>

      {/* Hero — title + illustration. flex:1 absorbs remaining vertical space */}
      <View style={styles.hero}>
        <View style={styles.heroLeft}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={styles.heroTitle}>Saint{'\n'}Central</Text>
          <View style={{ marginTop: 12 }}>
            <Squiggle color={THEME.accent} w={68} />
          </View>
          <Text style={styles.heroSubtitle}>
            Pray anonymously.{'\n'}
            Lift others. Find <Text style={styles.heroHope}>hope</Text>.
          </Text>
          <TodayLine ink={THEME.ink} ground={THEME.bg} narrow={410} />
        </View>
        <View style={styles.heroIllustration} pointerEvents="none">
          <HeroIllustration width={200} height={220} />
        </View>
        <HomePet variant="theme" accent={THEME.accent} />
      </View>

      {/* Mid scripture ticker */}
      <View style={{ marginTop: 14, marginBottom: 14 }}>
        <ScriptureTicker verses={VERSES.slice(1, 4)} speed={22} />
      </View>

      {/* Two cards */}
      <View style={[styles.cardsRow, fit.row]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pray for others. Lift someone up today."
          onPress={() => router.push('/explore')}
          style={[styles.card, styles.cardDark, fit.card]}>
          <View style={styles.cardLightChip}>
            <PrayingIcon size={22} color={THEME.cardDark} />
          </View>
          <View>
            <Text style={[styles.cardTitle, { color: THEME.cardDarkInk }]}>
              Pray for{'\n'}Others
            </Text>
            <Text style={[styles.cardBody, { color: THEME.cardDarkInk, opacity: 0.85 }]}>
              Lift someone up today
            </Text>
            <Text style={[styles.cardVerse, { color: THEME.cardDarkInk, opacity: 0.7 }]}>
              Gal 6:2 · Bear ye one another{"'"}s burdens
            </Text>
          </View>
          <View style={styles.cardFooterRow}>
            <View style={styles.cardSparkles}>
              <SparkleIcon size={8} color={THEME.cardDarkInk} />
              <SparkleIcon size={6} color={THEME.cardDarkInk} />
            </View>
            <RoundIcon bg={THEME.accent} size={36}>
              <ArrowIcon size={16} color="#FFF" />
            </RoundIcon>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={PRAY_NOW}
          onPress={() => router.push('/pair')}
          style={[styles.card, styles.cardLight, fit.card]}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardSoftChip}>
              <PenIcon size={18} color={THEME.ink} />
            </View>
            <View style={{ opacity: 0.5 }}>
              <StarIcon size={16} color={THEME.muted} />
            </View>
          </View>
          <View>
            <Text style={styles.cardCite}>1 Pet 5:7 · He careth for you</Text>
            <Text style={[styles.cardTitle, { color: THEME.ink }]}>
              Pray{'\n'}Right Now
            </Text>
            <Text style={[styles.cardBody, { color: THEME.inkSoft }]}>
              Share what{"'"}s on your heart
            </Text>
          </View>
          <Pill
            icon={<SparkleIcon size={10} color={THEME.pillInk} />}
            bg={THEME.pillBg}
            fg={THEME.pillInk}
            lines={2}
            // The half-width card is narrower than the label: two lines ("PAIRED" over "ANONYMOUSLY"), and the pill
            // reaches into the card's padding so "ANONYMOUSLY" fits on its line.
            style={styles.pairedPill}
            textStyle={styles.pairedPillText}>
            {'Paired\nanonymously'}
          </Pill>
        </Pressable>
      </View>

      {/* Bottom scripture ticker — sits right under the cards */}
      <View style={{ marginTop: 14 }}>
        <ScriptureTicker verses={VERSES.slice(2, 5)} speed={24} />
      </View>
      </FitPage>
    </SafeAreaView>
  );
}

const makeThemeStyles = (THEME: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg, paddingBottom: 90 },
  pillRow: {
    paddingHorizontal: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sparkles: { flexDirection: 'row', alignItems: 'center', gap: 4, opacity: 0.4 },
  hero: {
    paddingHorizontal: 22,
    paddingTop: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 220,
  },
  heroLeft: { flex: 1, paddingRight: 4, zIndex: 2, justifyContent: 'flex-start' },
  heroTitle: {
    fontFamily: FONTS.displaySemi,
    fontSize: 46,
    lineHeight: 46,
    letterSpacing: -1,
    color: THEME.ink,
  },
  heroSubtitle: {
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 21,
    color: THEME.inkSoft,
    marginTop: 14,
    maxWidth: 220,
  },
  heroHope: {
    fontFamily: FONTS.display,
    color: THEME.accent,
  },
  heroIllustration: {
    position: 'absolute',
    right: -6,
    top: 8,
    width: 200,
    height: 220,
  },
  cardsRow: {
    flex: 1,
    paddingHorizontal: 22,
    flexDirection: 'row',
    gap: 12,
  },
  pairedPill: { alignSelf: 'center', marginHorizontal: -10, paddingHorizontal: 10 },
  pairedPillText: { textAlign: 'left', lineHeight: 14 },
  card: {
    flex: 1,
    borderRadius: 22,
    padding: 16,
    minHeight: 210,
    justifyContent: 'space-between',
  },
  cardDark: {
    backgroundColor: THEME.cardDark,
    shadowColor: '#1F2A44',
    shadowOpacity: 0.18,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  cardLight: {
    backgroundColor: THEME.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    shadowColor: '#1F2A44',
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardLightChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardSoftChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitle: {
    fontFamily: FONTS.display,
    fontSize: 24,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  cardBody: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  cardVerse: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    marginTop: 8,
  },
  cardCite: {
    fontFamily: FONTS.display,
    fontSize: 10.5,
    color: THEME.muted,
    marginBottom: 6,
  },
  cardFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  cardSparkles: { flexDirection: 'row', alignItems: 'center', gap: 3, opacity: 0.4 },
});

// Room mode — the illustrated scene design.
function RoomHomeScreen() {
  const fontsLoaded = useSaintFonts();
  const { name: roomName, palette: ROOM } = usePrayerRoom();
  const fit = useCardFit();

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: ROOM.bg }} />;
  }

  const SceneComponent =
    roomName === 'window'
      ? WindowSeatScene
      : roomName === 'stars'
        ? StarlitGardenScene
        : roomName === 'jungle'
          ? RainforestVigilScene
          : roomName === 'halloween'
            ? HalloweenScene
            : roomName === 'thanksgiving'
              ? ThanksgivingScene
              : roomName === 'christmas'
                ? ChristmasScene
                : roomName === 'winter'
                  ? WinterLordScene
                  : roomName === 'beloved'
                  ? BelovedScene
                  : roomName === 'swamp'
                  ? SwampKingScene
                  : roomName === 'sword'
                  ? SwordScene
                  : roomName in MONTHLY_SCENES
                  ? MONTHLY_SCENES[roomName as MonthlyRoomName]
                  : LamplitScene;
  // Seasonal and monthly rooms have their own verses, pill and tagline word.
  const seasonal = seasonalCopy(roomName);
  const topVerses = seasonal ? seasonal.top : VERSES.slice(0, 3);
  const midVerses = seasonal ? seasonal.mid : VERSES.slice(1, 4);
  const lowVerses = seasonal ? seasonal.low : VERSES.slice(2, 5);

  return (
    <View style={[styles.root, { backgroundColor: ROOM.bg }]}>
      {/* The scene is the heaviest thing in the app; it's let go while you're elsewhere for a while. */}
      <FocusedOnly>
        <SceneComponent />
        {/* The event scenes have their own snow, mist and wisps, so they skip the warm dust (less to animate). */}
        {roomName === 'winter' || roomName === 'swamp' || roomName === 'beloved' || roomName === 'sword' ? null : <DustMotes count={26} />}
      </FocusedOnly>

      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar barStyle={ROOM.statusBar} />
        <FitPage>

        {/* Top scripture ticker */}
        <View style={{ marginTop: 8, marginBottom: 14 }}>
          <ScriptureTicker
            verses={topVerses}
            speed={26}
            theme={{ ...EMPTY_THEME, muted: ROOM.muted }}
          />
        </View>

        {/* Anonymous Prayer pill */}
        <View style={styles.pillRow}>
          <Pill
            bg={ROOM.pillBg}
            fg={ROOM.pillInk}
            icon={<ShieldIcon size={11} color={ROOM.accent} />}>
            {seasonal ? seasonal.pill : 'Anonymous Prayer'}
          </Pill>
          <View style={styles.sparkles}>
            <SparkleIcon size={10} color={ROOM.muted} />
            <SparkleIcon size={7} color={ROOM.muted} />
          </View>
        </View>

        {/* Hero — title + tagline. The room IS the illustration. */}
        <View style={styles.hero}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.2}
            style={[
              styles.heroTitle,
              {
                color: ROOM.ink,
                textShadowColor:
                  roomName === 'window' ? 'rgba(244,234,213,0.4)' : 'rgba(0,0,0,0.35)',
              },
            ]}>
            Saint{'\n'}Central
          </Text>
          <View style={{ marginTop: 12 }}>
            <Squiggle color={ROOM.accent} w={68} />
          </View>
          <Text style={[styles.heroSubtitle, { color: ROOM.inkSoft }]}>
            Pray anonymously.{'\n'}
            Lift others. Find{' '}
            <Text style={[styles.heroHope, { color: ROOM.accent }]}>{seasonal ? seasonal.word : 'hope'}</Text>.
          </Text>
          <TodayLine ink={ROOM.ink} ground={ROOM.bg} narrow={360} />
          <HomePet variant={roomName} accent={ROOM.accent} />
        </View>

        {/* Mid scripture ticker — bracketed by hairline dividers like the
            mock's mid marquee. */}
        <View style={[styles.midTickerWrap, { borderColor: ROOM.divider }]}>
          <ScriptureTicker
            verses={midVerses}
            speed={22}
            theme={{ ...EMPTY_THEME, muted: ROOM.muted }}
          />
        </View>

        {/* The Long Winter: only while the event is on (and switched on in the database), dismissible for the day. */}
        <WinterBanner style={{ marginHorizontal: 22, marginTop: 12 }} />

        {/* Two cards */}
        <View style={[styles.cardsRow, fit.row]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Pray for others. Lift someone up today."
            onPress={() => router.push('/explore')}
            style={[styles.card, styles.cardDark, { backgroundColor: ROOM.cardDark }, fit.card]}>
            <View style={styles.cardLightChip}>
              <PrayingIcon size={22} color="#1f2a3a" />
            </View>
            <View>
              <Text style={[styles.cardTitle, { color: ROOM.cardDarkInk }]}>
                Pray for{'\n'}Others
              </Text>
              <Text style={[styles.cardBody, { color: ROOM.cardDarkInk, opacity: 0.85 }]}>
                Lift someone up today
              </Text>
              <Text
                style={[styles.cardVerse, { color: ROOM.cardDarkInk, opacity: 0.7 }]}>
                Gal 6:2 · Bear ye one another{"'"}s burdens
              </Text>
            </View>
            <View style={styles.cardFooterRow}>
              <View style={styles.cardSparkles}>
                <SparkleIcon size={8} color={ROOM.cardDarkInk} />
                <SparkleIcon size={6} color={ROOM.cardDarkInk} />
              </View>
              <RoundIcon bg="#c25a36" size={36}>
                <ArrowIcon size={16} color="#FFF" />
              </RoundIcon>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={PRAY_NOW}
            onPress={() => router.push('/pair')}
            style={[styles.card, styles.cardLight, { backgroundColor: ROOM.cardLight }, fit.card]}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardSoftChip}>
                <PenIcon size={18} color={ROOM.cardLightInk} />
              </View>
              <View style={{ opacity: 0.5 }}>
                <StarIcon size={16} color={ROOM.cardLightInkSoft} />
              </View>
            </View>
            <View>
              <Text style={[styles.cardCite, { color: ROOM.cardLightInkSoft }]}>
                1 Pet 5:7 · He careth for you
              </Text>
              <Text style={[styles.cardTitle, { color: ROOM.cardLightInk }]}>
                Pray{'\n'}Right Now
              </Text>
              <Text style={[styles.cardBody, { color: ROOM.cardLightInkSoft }]}>
                Share what{"'"}s on your heart
              </Text>
            </View>
            <Pill
              icon={<SparkleIcon size={10} color={ROOM.cardLightPillInk} />}
              bg={ROOM.cardLightPillBg}
              fg={ROOM.cardLightPillInk}
              lines={2}
              style={styles.pairedPill}
              textStyle={styles.pairedPillText}>
              {'Paired\nanonymously'}
            </Pill>
          </Pressable>
        </View>

        {/* Bottom scripture ticker */}
        <View style={{ marginTop: 14 }}>
          <ScriptureTicker
            verses={lowVerses}
            speed={24}
            theme={{ ...EMPTY_THEME, muted: ROOM.lowMuted ?? ROOM.muted }}
          />
        </View>
        </FitPage>
      </SafeAreaView>
    </View>
  );
}

type Verse = { text: string; ref: string };
type SeasonalCopy = { top: Verse[]; mid: Verse[]; low: Verse[]; pill: string; word: string };

/** Three verses for the top ticker, two each for the middle and bottom. */
const split = (v: Verse[]) => ({ top: v.slice(0, 3), mid: v.slice(3, 5), low: v.slice(5, 7) });

/** The seasonal rooms' verses, the pill over the title, and the last word of "Find ___." */
const SEASONAL_COPY: Partial<Record<PrayerRoomName, SeasonalCopy>> = {
  halloween: { ...split(HALLOWEEN_VERSES), pill: "All Hallows' Eve", word: 'light' },
  thanksgiving: { ...split(THANKSGIVING_VERSES), pill: 'Give Thanks', word: 'gratitude' },
  christmas: { ...split(CHRISTMAS_VERSES), pill: 'God With Us', word: 'joy' },
  winter: { ...split(WINTER_VERSES), pill: 'The Long Winter', word: 'light' },
  beloved: { ...split(BELOVED_VERSES), pill: 'The Beloved', word: 'love' },
  swamp: { ...split(SWAMP_VERSES), pill: 'The Swamp King', word: 'hope' },
  sword: { ...split(SWORD_VERSES), pill: 'The Sword of the Spirit', word: 'strength' },
};

function seasonalCopy(room: PrayerRoomName): SeasonalCopy | undefined {
  if (room in MONTHLY_ROOMS) {
    const m = MONTHLY_ROOMS[room as MonthlyRoomName];
    return { ...m.verses, pill: m.banner, word: m.word };
  }
  return SEASONAL_COPY[room];
}

// Stub theme passed to ScriptureTicker — only `muted` is read for color.
const EMPTY_THEME = {
  name: '',
  isDark: false,
  bg: '',
  bgSoft: '',
  surface: '',
  ink: '',
  inkSoft: '',
  muted: '',
  line: '',
  cardDark: '',
  cardDarkInk: '',
  accent: '',
  accentInk: '',
  accentSoft: '',
  pillBg: '',
  pillInk: '',
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, paddingBottom: 90 },
  pillRow: {
    paddingHorizontal: 22,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sparkles: { flexDirection: 'row', alignItems: 'center', gap: 4, opacity: 0.6 },
  hero: {
    paddingHorizontal: 22,
    paddingTop: 14,
    minHeight: 220,
  },
  heroTitle: {
    fontFamily: FONTS.displaySemi,
    fontSize: 56,
    lineHeight: 54,
    letterSpacing: -1,
    textShadowRadius: 14,
    textShadowOffset: { width: 0, height: 2 },
  },
  heroSubtitle: {
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 14,
    maxWidth: 240,
  },
  heroHope: {
    fontFamily: FONTS.display,
  },
  midTickerWrap: {
    marginTop: 14,
    marginBottom: 14,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cardsRow: {
    flex: 1,
    paddingHorizontal: 22,
    flexDirection: 'row',
    gap: 12,
  },
  pairedPill: { alignSelf: 'center', marginHorizontal: -10, paddingHorizontal: 10 },
  pairedPillText: { textAlign: 'left', lineHeight: 14 },
  card: {
    flex: 1,
    borderRadius: 26,
    padding: 18,
    minHeight: 230,
    justifyContent: 'space-between',
  },
  cardDark: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(244,234,213,0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 8,
  },
  cardLight: {
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  cardLightChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(244,234,213,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardSoftChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(31,42,58,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontFamily: FONTS.display,
    fontSize: 26,
    lineHeight: 28,
    letterSpacing: -0.4,
  },
  cardBody: {
    fontFamily: FONTS.body,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 8,
  },
  cardVerse: {
    fontFamily: FONTS.display,
    fontSize: 11,
    marginTop: 8,
  },
  cardCite: {
    fontFamily: FONTS.display,
    fontSize: 11,
    marginBottom: 6,
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cardSparkles: { flexDirection: 'row', alignItems: 'center', gap: 3, opacity: 0.5 },
});
