import { useFocusEffect } from 'expo-router';

import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { router } from '@/lib/nav';
import { takeDecorateAsk } from '@/components/pets/room/ask';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  PressableProps,
  ScrollView,
  StyleProp,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Mask, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { NookDecorator as Decorator } from '@/components/pets/NookDecorator';
import type { RoomOnMe as Roomy } from '@/components/pets/room/RoomOnMe';
import { useAppDisplay } from '@/components/saint/appDisplay';
import { SimpleHome } from '@/components/saint/SimpleHome';
import { Nook } from '@/components/pets/Nook';
import { prefetchNookImages } from '@/components/pets/NookImages';
import { InFront } from '@/components/pets/anim';
import { KeepsakeShelf } from '@/components/pets/KeepsakeShelf';
import { ALCOVE_SILL_H, MEDALLION_RISE, NookAlcove } from '@/components/pets/NookAlcove';
import {
  DEFAULT_NOOK,
  lightingForHour,
  migrateNook,
  NookState,
} from '@/components/pets/nookData';
import {
  ArrowIcon,
  BellIcon,
  HeartIcon,
  PenIcon,
  PrayingIcon,
  ShieldIcon,
  SparkleIcon,
  StarIcon,
} from '@/components/saint/Icons';
import { Squiggle } from '@/components/saint/Common';
import { LegalLinks } from '@/components/saint/LegalLinks';
import { HiddenPeopleRow } from '@/components/saint/HiddenPeopleRow';
import { PageAmbience } from '@/components/saint/PageAmbience';
import { authHaptic } from '@/components/saint/authHaptics';
import { setEffectsOn, setHapticsOn, setMusicOn, useSoundSettings } from '@/lib/sounds';
import { DURATION, EASE_OUT, enterUp } from '@/components/saint/motion';
import { FONTS, mixColors, Theme, useTheme, useThemedStyles } from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import { useAuth } from '@/lib/auth';
import { openReviewPage } from '@/lib/review';
import { saveToCloud, useCloudVersion } from '@/lib/cloudProgress';
import { isFresh, startLoad, type Load } from '@/lib/freshness';
import { afterLaunch } from '@/lib/launch';
import { LOCAL_KEYS, readForUser, readLocal, writeForUser, writeLocal } from '@/lib/localCache';
import { showPrayerStreakActivityControls } from '@/lib/prayerStreakActivity';
import { supabase } from '@/lib/supabase';
import { useAccountLevel, usePetProgress } from '@/lib/pet';
import { stripUnowned, useOwned } from '@/lib/store';
import { useTrinkets } from '@/lib/trinkets';
import { latestDropDay, patchNotesSeenDay } from '@/lib/drops';
import { useEvents } from '@/lib/winterEvent';
import { trinketsRoute, useFlag } from '@/experiments/flags';
import { ExperimentBoundary } from '@/experiments/safety';
import { GamesShelf, shelfHeight, useShelf } from '@/games/Shelf';
import { nookAbove } from '@/games/shelf/rules';

/** The page for decorating the nook. It is big, and read the first time it is opened, not when the tab is made. */
const NookDecorator = (props: React.ComponentProps<typeof Decorator>) => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const page = require('@/components/pets/NookDecorator') as typeof import('@/components/pets/NookDecorator');
  return React.createElement(page.NookDecorator, props);
};
/** The nook as a room you can look around in (flag nookRoom). Read when the switch is on, and not before. */
const RoomOnMe = (props: React.ComponentProps<typeof Roomy>) => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const page = require('@/components/pets/room/RoomOnMe') as typeof import('@/components/pets/room/RoomOnMe');
  return React.createElement(page.RoomOnMe, props);
};

const TAB_BAR_SPACE = 92;
/** Space between the header and the top of the medallion. */
const MEDALLION_TOP_GAP = 4;
const ARCH_TOP = MEDALLION_TOP_GAP + MEDALLION_RISE;
const PAGE_MARGIN = 24;
/** Room for an Inter button label, its icon, and padding before the actions stack. */
const ACTION_MIN_WIDTH = 156;
/** Height of the title row: its top padding and the gear. */
const HEADER_H = 52;
const ARCH_MARGIN = 30;
/** The arch's height for its width, about 400dp on a 390x844 screen. This shape shows the scene's full width. */
const ARCH_RATIO = 400 / 330;
/** Below this the arch stops shrinking and the page scrolls instead. */
const MIN_ARCH = 220;
/** Keepsakes and buttons, used until they have been measured. */
const BELOW_ESTIMATE = 186;
/** Between the buttons and the shelf from the games. */
const SHELF_GAP = 12;
const openGames = () => router.push('/games');
const TILE_PITCH = 18;
const TILES_W = 230;
const TILES_H = 380;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const CORNER_TILES_STYLE = { position: 'absolute', right: 0, bottom: 0 } as const;

/** Keep press feedback on the UI thread, just like the scene's pet animations. */
function NookButton({ children, style, disabled, ...props }: Omit<PressableProps, 'style' | 'children'> & {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reducedMotion = useReducedMotion();
  const pressed = useSharedValue(0);
  const feedback = useAnimatedStyle(() => ({
    opacity: 1 - pressed.get() * 0.22,
    transform: [{ scale: reducedMotion ? 1 : 1 - pressed.get() * 0.025 }],
  }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      disabled={disabled}
      accessibilityState={{ ...props.accessibilityState, disabled: !!disabled }}
      onPressIn={() => pressed.set(withTiming(1, { duration: reducedMotion ? 0 : DURATION.press, easing: EASE_OUT }))}
      onPress={e => {
        authHaptic('press');
        props.onPress?.(e);
      }}
      onPressOut={() => pressed.set(withTiming(0, { duration: reducedMotion ? 0 : 200, easing: EASE_OUT }))}
      style={[style, feedback, disabled && { opacity: 0.45 }]}>
      {children}
    </AnimatedPressable>
  );
}

function GearIcon({ size = 18, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Circle cx={12} cy={12} r={3} />
      <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
    </Svg>
  );
}

/** A quiet grid of soft tiles and one diagonal streak in the bottom right corner, fading out toward the page. */
function CornerTiles({ color }: { color: string }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={CORNER_TILES_STYLE}>
      <Svg width={TILES_W} height={TILES_H}>
        <Defs>
          <Pattern id="meTiles" width={TILE_PITCH} height={TILE_PITCH} patternUnits="userSpaceOnUse">
            <Rect x={3} y={3} width={TILE_PITCH - 6} height={TILE_PITCH - 6} rx={3} fill={color} fillOpacity={0.09} />
          </Pattern>
          <RadialGradient id="meTilesFade" cx="100%" cy="100%" r="100%">
            <Stop offset="0.35" stopColor="#fff" />
            <Stop offset="1" stopColor="#fff" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="meStreak" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity={0} />
            <Stop offset="0.5" stopColor={color} stopOpacity={0.2} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </LinearGradient>
          <Mask id="meTilesMask" maskUnits="userSpaceOnUse" x={0} y={0} width={TILES_W} height={TILES_H}>
            <Rect width={TILES_W} height={TILES_H} fill="url(#meTilesFade)" />
          </Mask>
        </Defs>
        <Rect width={TILES_W} height={TILES_H} fill="url(#meTiles)" mask="url(#meTilesMask)" />
        <Path d={`M${TILES_W + 4} 40 L${TILES_W - 130} ${TILES_H - 30}`} stroke="url(#meStreak)" strokeWidth={3} strokeLinecap="round" fill="none" />
      </Svg>
    </View>
  );
}

function StreakFlame({ size = 14 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 2c1 4 6 7 6 13a6 6 0 0 1-12 0c0-3 1.5-5 3-6.5 0 2 1 3 2 3 1-3-1-6 1-9.5Z" fill="#E8832E" />
      <Path d="M12 13c.6 1.6 2.6 2.6 2.6 4.6a2.6 2.6 0 0 1-5.2 0c0-1.6 1.6-2.6 2.6-4.6Z" fill="#F7C84A" />
    </Svg>
  );
}

type Stats = {
  offered: number;
  shared: number;
  sent: number;
  received: number;
};

/** Starts the screen over when progress (the nook, shelf picks) arrives from the account, e.g. on a new phone. */
export default function MeScreen() {
  const { simple } = useAppDisplay();
  const cloudVersion = useCloudVersion();
  return simple ? <SimpleHome /> : <MeContent key={cloudVersion} />;
}

async function countStats(userId: string): Promise<{ next: Stats; whole: boolean }> {
          const [offered, shared, sent, received] = await Promise.all([
            supabase
              .from('prayer_interactions')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', userId)
              .eq('action', 'prayed'),
            supabase
              .from('prayers')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', userId),
            supabase
              .from('reflections')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', userId),
            supabase
              .from('reflections')
              .select('id, prayers!inner(user_id)', { count: 'exact', head: true })
              .eq('prayers.user_id', userId),
          ]);
  return {
    next: { offered: offered.count ?? 0, shared: shared.count ?? 0, sent: sent.count ?? 0, received: received.count ?? 0 },
    whole: ![offered, shared, sent, received].some(r => r.error),
  };
}

function usePatchNew(settingsOpen: boolean, today: string, devToday: string | null, eventStates: ReturnType<typeof useEvents>['states']): boolean {
  const [patchNew, setPatchNew] = useState(false);
  useEffect(() => {
    if (!settingsOpen) return;
    let cancelled = false;
    Promise.all([latestDropDay(today, Object.values(eventStates), __DEV__ ? devToday : null), patchNotesSeenDay()])
      .then(([latest, seen]) => {
        if (!cancelled) setPatchNew(!!latest && (!seen || latest > seen));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // the events are read for their start dates only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsOpen, today, devToday]);
  return patchNew;
}

function MeContent() {
  const fontsLoaded = useSaintFonts();
  const { theme, name: themeName } = useTheme();
  const sound = useSoundSettings();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { session, isGuest, emailSignInCodes, setEmailSignInCodes, signOut } = useAuth();
  // The pictures in your own nook are made ready soon after the app starts, the decorator's when you first come here.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    return afterLaunch(() => {
      const saved = readLocal<NookState>(LOCAL_KEYS.nook);
      void prefetchNookImages(saved?.items ?? DEFAULT_NOOK.items).catch(() => {});
    });
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web') void prefetchNookImages().catch(() => {});
    }, []),
  );
  // Stats still feed the nook scene (web level) and the decorator.
  const [stats, setStats] = useState<Stats>(
    () => readForUser<Stats>(LOCAL_KEYS.nookStats, session?.user.id) ?? { offered: 0, shared: 0, sent: 0, received: 0 },
  );

  const lastLoad = useRef<Load | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!session) return;
      let cancelled = false;
      // The saved counts show first; the refresh waits until the app has settled after launch.
      const cancel = afterLaunch(async () => {
        try {
          const userId = session.user.id;
          if (isFresh(lastLoad.current, userId)) return;
          const load = startLoad(userId);
          const { next, whole } = await countStats(userId);
          if (cancelled) return;
          setStats(next);
          if (whole) lastLoad.current = load;
          writeForUser(LOCAL_KEYS.nookStats, userId, next);
        } catch (e) {
          console.warn('Me stats failed', e);
        }
      });
      return () => {
        cancel();
        cancelled = true;
      };
    }, [session]),
  );

  const { petId, name: petName, progress: petProgress } = usePetProgress();
  const { width: screenW, height: screenH, fontScale } = useWindowDimensions();
  const { trinkets, currentStreak } = useTrinkets();
  const accountLevel = useAccountLevel();
  const streakUserId = Platform.OS === 'ios' ? session?.user.id : undefined;
  // Labs: with the streak fire on, the chip opens the fireplace everywhere (it links on to the Live Activity on iOS).
  const streakFire = useFlag('streakFire');
  const StreakChip = streakUserId || streakFire ? Pressable : View;
  const pageW = Math.min(screenW, 500);
  const actionSizing = { flexBasis: ACTION_MIN_WIDTH * fontScale };
  const frameW = pageW - ARCH_MARGIN * 2;
  const [measuredH, setViewportH] = useState(0);
  // Sized from the screen until it's measured, so the arch is right on the first frame instead of popping in.
  const viewportH = measuredH || screenH - insets.top - HEADER_H;
  const [belowH, setBelowH] = useState(BELOW_ESTIMATE);
  // The arch gives up height first, so everything fits without scrolling for as long as it can.
  const room = viewportH - TAB_BAR_SPACE - ARCH_TOP - ALCOVE_SILL_H - belowH;
  const fullArch = Math.max(MIN_ARCH, Math.min(frameW * ARCH_RATIO, room));
  // What you have gathered in the games. Nothing until you have played one.
  const shelf = useShelf();
  const shelfW = pageW - PAGE_MARGIN * 2;
  const archH = shelf ? nookAbove(fullArch, room, SHELF_GAP + shelfHeight(shelfW, fontScale)) : fullArch;
  const [storedNook, setNook] = useState<NookState>(() => {
    const saved = readLocal(LOCAL_KEYS.nook);
    return saved ? migrateNook(saved) : DEFAULT_NOOK;
  });
  const lighting = useMemo(() => lightingForHour(new Date().getHours()), []);
  const { owned, loaded: ownedLoaded } = useOwned();
  const nook = useMemo(
    () => ownedLoaded ? stripUnowned(storedNook, owned, DEFAULT_NOOK) : storedNook,
    [storedNook, ownedLoaded, owned],
  );
  const [decorating, setDecorating] = useState(false);
  const asRoom = useFlag('nookRoom');
  // The shop's "Put it in your room" brings you back here with the room open for decorating.
  useFocusEffect(useCallback(() => { if (takeDecorateAsk()) setDecorating(true); }, []));
  const keepsakes = useMemo(() => trinkets.filter(t => t.earned).map(t => t.id as string), [trinkets]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // "NEW" on Patch notes when something has dropped since this phone last opened it.
  const { states: eventStates, today, devToday } = useEvents();
  const patchNew = usePatchNew(settingsOpen, today, devToday, eventStates);
  const [savingSignInCodes, setSavingSignInCodes] = useState(false);
  const [signInCodeError, setSignInCodeError] = useState<string | null>(null);
  const signInCodeSaveInFlight = useRef(false);
  const reducedMotion = useReducedMotion();
  // Wait for what you own to load before removing cosmetics whose ownership has expired.
  useEffect(() => {
    if (!ownedLoaded) return;
    if (JSON.stringify(nook) === JSON.stringify(storedNook)) return;
    saveToCloud('nook', nook);
    writeLocal(LOCAL_KEYS.nook, nook)
      .then(() => setNook(current => current === storedNook ? nook : current))
      .catch(() => {});
  }, [nook, storedNook, ownedLoaded]);
  const saveNook = async (next: NookState) => {
    await writeLocal(LOCAL_KEYS.nook, next);
    saveToCloud('nook', next);
    setNook(next);
  };

  const go = (path: Parameters<typeof router.push>[0]) => {
    setSettingsOpen(false);
    router.push(path);
  };

  const onSignOut = async () => {
    setSettingsOpen(false);
    await signOut();
    router.replace('/auth');
  };

  const onToggleSignInCodes = async (enabled: boolean) => {
    if (signInCodeSaveInFlight.current) return;
    signInCodeSaveInFlight.current = true;
    setSavingSignInCodes(true);
    setSignInCodeError(null);
    try {
      const { error } = await setEmailSignInCodes(enabled);
      setSignInCodeError(error);
    } catch {
      setSignInCodeError('Could not save this setting. Please try again.');
    }
    signInCodeSaveInFlight.current = false;
    setSavingSignInCodes(false);
  };

  // Deleting needs a code emailed to the account (checked by the delete-account function), so it has its own screen.
  const onDeleteAccount = () => go('/deleteAccount');

  if (!fontsLoaded) return <View style={styles.safe} />;

  return (
    // Padding from the insets, not a SafeAreaView: that one first draws under the status bar, then drops into place.
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      {/* laid over the corner of the page, so it can go while you're on another tab (it's a 230 by 380 drawing) */}
      <FocusedOnly><CornerTiles color={theme.ink} /></FocusedOnly>
      {decorating ? null : <FocusedOnly><PageAmbience name={themeName} /></FocusedOnly>}
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          {/* Hidden: a long press opens Labs, the overnight experiments (src/experiments/flags.ts). */}
          <Text accessibilityRole="header" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.title}
            onLongPress={() => router.push('/labs' as never)}>
            Saint <Text style={styles.titleAccent}>Central</Text>
          </Text>
          <Squiggle color={theme.accent} w={140} waves={11} />
        </View>
        <View style={styles.headerMeta}>
          <StreakChip style={styles.streak} {...(streakFire ? {
            accessibilityRole: 'button',
            accessibilityLabel: `${currentStreak}-day prayer streak`,
            accessibilityHint: 'Opens your streak fire',
            hitSlop: 8,
            onPress: () => router.push('/labs/fire' as never),
          } : streakUserId ? {
            accessibilityRole: 'button',
            accessibilityLabel: `${currentStreak}-day prayer streak`,
            accessibilityHint: 'Manage your prayer streak Live Activity',
            hitSlop: 8,
            onPress: () => showPrayerStreakActivityControls(streakUserId),
          } : {})}>
            <StreakFlame />
            <Text style={styles.metaText}>{currentStreak} day streak</Text>
            {streakUserId || streakFire ? <ArrowIcon size={9} color={theme.inkSoft} /> : null}
          </StreakChip>
          {/* The account's own level: everything earned with every companion, all together. */}
          {accountLevel ? (
            <View style={styles.levelRow} accessible accessibilityLabel={`Account level ${accountLevel.level}, ${accountLevel.xpInLevel} of ${accountLevel.xpForLevel} XP to the next`}>
              <Text style={styles.metaText}>Level {accountLevel.level}</Text>
              <View style={styles.levelTrack}>
                <View style={[styles.levelFill, { width: `${Math.min(100, (accountLevel.xpInLevel / accountLevel.xpForLevel) * 100)}%` }]} />
              </View>
            </View>
          ) : null}
        </View>
        <NookButton onPress={() => setSettingsOpen(true)} accessibilityLabel="Settings and account. Always anonymous."
          hitSlop={6} style={styles.gear}>
          <GearIcon size={20} color={theme.ink} />
        </NookButton>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} alwaysBounceVertical={false}
        onLayout={e => setViewportH(e.nativeEvent.layout.height)}>
        <View style={[styles.page, { width: pageW }]}>
          <NookAlcove frameWidth={frameW} archHeight={archH} screenWidth={screenW} cloudColor={mixColors(theme.surface, theme.accent, 0.25)}
            sparkleColor={theme.accent}
            greeting="Stay a while. Pray with me?" boxed={!asRoom}>
            {(sceneW, opening) => (
              // The nook's scene and decor are let go while you're on another tab for a while.
              <FocusedOnly>
                {asRoom ? (
                  <ExperimentBoundary flag="nookRoom" fallback={<Nook nook={nook} stats={stats} lighting={lighting} petId={petId} stage={petProgress.stage} width={sceneW} opening={opening} compact immersive />}>
                    <RoomOnMe nook={nook} userId={session?.user.id} owned={owned} keepsakes={keepsakes} width={sceneW} lighting={lighting} petId={petId} petName={petName}
                      stage={petProgress.stage} offered={stats.offered} decorate={decorating} onClosed={next => { setDecorating(false); setNook(next); }} />
                  </ExperimentBoundary>
                ) : (
                  <Nook nook={nook} stats={stats} lighting={lighting} petId={petId} stage={petProgress.stage} width={sceneW} opening={opening} compact immersive />
                )}
              </FocusedOnly>
            )}
          </NookAlcove>
          <View style={styles.below}>
            <Animated.View entering={reducedMotion ? undefined : enterUp(1)}
              onLayout={e => setBelowH(e.nativeEvent.layout.height)} style={styles.content}>
              <KeepsakeShelf trinkets={trinkets} onOpen={() => router.push(trinketsRoute())} />
              <View style={styles.actions}>
                <NookButton onPress={() => setDecorating(true)} disabled={!ownedLoaded}
                  accessibilityLabel="Make it yours. Decorate your Prayer Nook" style={[styles.action, actionSizing, styles.primaryAction]}>
                  <SparkleIcon size={17} color={theme.accent} />
                  <Text style={styles.primaryActionText}>Make it yours</Text>
                </NookButton>
                <NookButton onPress={() => router.push('/customization')} accessibilityRole="link"
                  accessibilityLabel="Customizations" style={[styles.action, actionSizing]}>
                  <Text style={styles.actionText}>Customizations</Text>
                </NookButton>
              </View>
            </Animated.View>
            {shelf ? (
              <Animated.View entering={reducedMotion ? undefined : enterUp(2)} style={styles.shelf}>
                <GamesShelf shelf={shelf} width={shelfW} pet={petId} onOpen={openGames} />
              </Animated.View>
            ) : null}
          </View>
        </View>
      </ScrollView>

      {/* the nook behind it stops while this is open, and carries on from there */}
      <InFront on={settingsOpen}>
      <Modal visible={settingsOpen} transparent animationType="slide" onRequestClose={() => setSettingsOpen(false)}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close settings" style={styles.backdrop} onPress={() => setSettingsOpen(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]} accessibilityViewIsModal>
          <View style={styles.grabber} />
          <View style={styles.sheetHeading}>
            <Text accessibilityRole="header" style={styles.sheetTitle}>Settings & account</Text>
            <NookButton onPress={() => setSettingsOpen(false)} accessibilityLabel="Close" style={styles.sheetClose}>
              <Text style={styles.sheetCloseText}>✕</Text>
            </NookButton>
          </View>
          <ScrollView style={styles.sheetContent} showsVerticalScrollIndicator={false}>
            {/* The store, up top and impossible to miss. */}
            <NookButton onPress={() => go('/store')} accessibilityRole="link" accessibilityLabel="Open the store: new scenes, decor and more"
              style={styles.storeCard}>
              <View style={styles.storeIcon}>
                <SparkleIcon size={22} color={theme.accent} />
              </View>
              <View style={styles.linkCopy}>
                <Text style={styles.storeKicker}>STORE</Text>
                <Text style={styles.storeTitle}>New scenes & decor</Text>
                <Text style={styles.storeNote}>Make your Prayer Nook your own. New pieces arrive every week.</Text>
              </View>
              <ArrowIcon size={18} color={theme.accentInk} />
            </NookButton>
            <NookButton onPress={() => go('/patchNotes')} accessibilityRole="link"
              accessibilityLabel={patchNew ? 'Patch notes, something new has dropped' : 'Patch notes'} style={styles.settingsRow}>
              <StarIcon size={18} color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <View style={styles.rowTitleLine}>
                  <Text style={styles.rowTitle}>Patch notes</Text>
                  {patchNew ? <View style={styles.newPill}><Text style={styles.newPillText}>NEW</Text></View> : null}
                </View>
                <Text style={styles.rowNote}>Everything that&apos;s dropped, week by week.</Text>
              </View>
              <ArrowIcon size={15} color={theme.inkSoft} />
            </NookButton>
            <NookButton onPress={() => go('/notificationSettings')} accessibilityRole="link" style={styles.settingsRow}>
              <BellIcon size={18} color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <Text style={styles.rowTitle}>Notifications</Text>
                <Text style={styles.rowNote}>Notes, updates, and your daily reminder.</Text>
              </View>
              <ArrowIcon size={15} color={theme.inkSoft} />
            </NookButton>
            <NookButton onPress={() => go('/appMode')} accessibilityRole="link" style={styles.settingsRow}>
              <GearIcon color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <Text style={styles.rowTitle}>Display</Text>
                <Text style={styles.rowNote}>Simple mode and appearance</Text>
              </View>
              <ArrowIcon size={15} color={theme.inkSoft} />
            </NookButton>
            <NookButton onPress={() => go('/myPrayers')} accessibilityRole="link" style={styles.settingsRow}>
              <PrayingIcon size={18} color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <Text style={styles.rowTitle}>Your prayer calendar</Text>
                <Text style={styles.rowNote}>{stats.offered} prayers offered · {stats.shared} shared</Text>
              </View>
              <ArrowIcon size={15} color={theme.inkSoft} />
            </NookButton>
            <NookButton onPress={() => go({ pathname: '/labs/postcards', params: { send: '1' } })} accessibilityRole="link" style={styles.settingsRow}>
              <PenIcon size={18} color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <Text style={styles.rowTitle}>Share the app with a postcard</Text>
                <Text style={styles.rowNote}>Make a postcard your own and send it to a friend.</Text>
              </View>
              <ArrowIcon size={15} color={theme.inkSoft} />
            </NookButton>
            {Platform.OS === 'ios' ? (
              <NookButton onPress={openReviewPage} accessibilityRole="link" style={styles.settingsRow}>
                <HeartIcon size={18} color={theme.inkSoft} />
                <View style={styles.linkCopy}>
                  <Text style={styles.rowTitle}>Rate Saint Central</Text>
                  <Text style={styles.rowNote}>A review helps other people find the app.</Text>
                </View>
                <ArrowIcon size={15} color={theme.inkSoft} />
              </NookButton>
            ) : null}
            {isGuest ? (
              <View style={styles.guestNotice}>
                <Text style={styles.guestNoticeText}>You&apos;re here anonymously. Create an account to keep your prayers and progress safe when you sign out.</Text>
                <NookButton onPress={() => go('/createAccount')} style={styles.guestButton}>
                  <Text style={styles.textLinkText}>Keep your little corner</Text>
                  <ArrowIcon size={14} color={theme.accent} />
                </NookButton>
              </View>
            ) : null}
            <View style={styles.settingsRow}>
              <SparkleIcon size={18} color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <Text style={styles.rowTitle}>Sound effects</Text>
                <Text style={styles.rowNote}>Soft sounds when you tap, pray and earn things.</Text>
              </View>
              <Switch accessibilityLabel="Sound effects" value={sound.effects} onValueChange={setEffectsOn} trackColor={{ true: theme.accent }} />
            </View>
            <View style={styles.settingsRow}>
              <StarIcon size={18} color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <Text style={styles.rowTitle}>Music</Text>
                <Text style={styles.rowNote}>Quiet music while the app is open. Some prayer screens have their own music button too.</Text>
              </View>
              <Switch accessibilityLabel="Music" value={sound.music} onValueChange={setMusicOn} trackColor={{ true: theme.accent }} />
            </View>
            <View style={styles.settingsRow}>
              <BellIcon size={18} color={theme.inkSoft} />
              <View style={styles.linkCopy}>
                <Text style={styles.rowTitle}>Haptics</Text>
                <Text style={styles.rowNote}>Small taps you can feel when you press, pray and move a bead.</Text>
              </View>
              <Switch accessibilityLabel="Haptics" value={sound.haptics} onValueChange={setHapticsOn} trackColor={{ true: theme.accent }} />
            </View>
            {!isGuest && session?.user.email ? (
              <View style={styles.settingsRow}>
                <ShieldIcon size={18} color={theme.inkSoft} />
                <View style={styles.linkCopy}>
                  <Text style={styles.rowTitle}>Email sign-in codes</Text>
                  <Text style={styles.rowNote}>Ask for an email code after your password.</Text>
                  {signInCodeError ? (
                    <Text accessibilityRole="alert" style={[styles.rowNote, styles.deleteText]}>{signInCodeError}</Text>
                  ) : null}
                </View>
                <Switch
                  accessibilityLabel="Email sign-in codes"
                  value={emailSignInCodes}
                  disabled={savingSignInCodes}
                  onValueChange={onToggleSignInCodes}
                  trackColor={{ true: theme.accent }}
                />
              </View>
            ) : null}
            <HiddenPeopleRow />
            <NookButton onPress={onSignOut} style={styles.accountButton}><Text style={styles.rowTitle}>Sign out</Text></NookButton>
            {session?.user?.email ? <Text style={styles.accountEmail}>Signed in as {session.user.email}</Text> : null}
            {!isGuest && session?.user?.email ? (
              <NookButton onPress={() => go('/changeEmail')} accessibilityRole="link" style={styles.accountButton}>
                <Text style={styles.textLinkText}>Change email</Text>
              </NookButton>
            ) : null}
            <NookButton onPress={onDeleteAccount} style={styles.accountButton}>
              <Text style={styles.deleteText}>Delete account</Text>
            </NookButton>
            <LegalLinks />
          </ScrollView>
        </View>
      </Modal>
      </InFront>

      {decorating && !asRoom ? (
        <NookDecorator petName={petName} nook={nook} owned={owned} stats={stats} lighting={lighting} petId={petId} stage={petProgress.stage}
          onSave={saveNook} onClose={() => setDecorating(false)}
          onBrowse={destination => { setDecorating(false); router.push(destination); }} />
      ) : null}
    </View>
  );
}

const makeStyles = (theme: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  scrollContent: { flexGrow: 1, alignItems: 'center', paddingBottom: TAB_BAR_SPACE },
  page: { flex: 1, alignSelf: 'center', paddingTop: ARCH_TOP },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 6, paddingLeft: PAGE_MARGIN, paddingRight: 16 },
  headerMeta: { flex: 1, minWidth: 0, gap: 1 },
  titleBlock: { flexShrink: 1, gap: 1, overflow: 'hidden' },
  title: { fontFamily: FONTS.display, fontSize: 26, lineHeight: 32, color: theme.ink },
  titleAccent: { color: theme.accent },
  metaText: { flexShrink: 1, fontFamily: FONTS.bodyBold, fontSize: 10.5, lineHeight: 15, letterSpacing: 1, textTransform: 'uppercase', fontVariant: ['lining-nums'], color: theme.inkSoft },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 3 },
  levelTrack: { flex: 1, maxWidth: 90, height: 4, borderRadius: 2, backgroundColor: theme.line, overflow: 'hidden' },
  levelFill: { height: '100%', borderRadius: 2, backgroundColor: theme.accent },
  gear: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.bgSoft, borderWidth: 1, borderColor: theme.line },
  below: { flex: 1, justifyContent: 'center' },
  content: { paddingHorizontal: PAGE_MARGIN, paddingTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 12 },
  shelf: { marginTop: SHELF_GAP, paddingHorizontal: PAGE_MARGIN },
  action: { flexGrow: 1, flexShrink: 1, minWidth: 0, minHeight: 54, paddingHorizontal: 12, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryAction: { backgroundColor: mixColors(theme.surface, theme.accent, 0.16) },
  primaryActionText: { fontFamily: FONTS.bodySemi, fontSize: 16, lineHeight: 22, textAlign: 'center', color: theme.ink, flexShrink: 1 },
  actionText: { fontFamily: FONTS.bodySemi, fontSize: 16, lineHeight: 22, textAlign: 'center', color: theme.ink, flexShrink: 1 },
  // Settings sheet
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '90%', paddingHorizontal: 22, paddingTop: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, backgroundColor: theme.surface },
  sheetContent: { flexGrow: 0, flexShrink: 1 },
  grabber: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: theme.line, marginBottom: 12 },
  sheetHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  sheetTitle: { flex: 1, fontFamily: FONTS.display, fontSize: 22, lineHeight: 28, color: theme.ink },
  sheetClose: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.bgSoft },
  sheetCloseText: { fontSize: 14, color: theme.ink },
  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.line },
  storeCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, marginTop: 4, marginBottom: 6, borderRadius: 20, backgroundColor: theme.accent },
  storeIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surface },
  storeKicker: { fontFamily: FONTS.bodyBold, fontSize: 10.5, letterSpacing: 1.6, color: theme.accentInk, opacity: 0.8 },
  storeTitle: { fontFamily: FONTS.displaySemi, fontSize: 19, lineHeight: 24, color: theme.accentInk },
  storeNote: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 17, color: theme.accentInk, opacity: 0.85, marginTop: 2 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  newPill: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999, backgroundColor: theme.accent },
  newPillText: { fontFamily: FONTS.bodyBold, fontSize: 9.5, letterSpacing: 1, color: theme.accentInk },
  linkCopy: { flex: 1 },
  rowTitle: { fontFamily: FONTS.bodySemi, fontSize: 13, lineHeight: 20, color: theme.ink },
  rowNote: { fontFamily: FONTS.body, fontSize: 11, lineHeight: 17, color: theme.inkSoft, marginTop: 3 },
  textLinkText: { fontFamily: FONTS.bodySemi, fontSize: 11, color: theme.accent },
  guestNotice: { marginTop: 12, padding: 16, backgroundColor: theme.bgSoft, borderRadius: 16 },
  guestNoticeText: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 19, color: theme.inkSoft },
  guestButton: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingTop: 8 },
  accountButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  accountEmail: { fontFamily: FONTS.body, fontSize: 10, lineHeight: 16, color: theme.inkSoft, textAlign: 'center' },
  deleteText: { fontFamily: FONTS.body, fontSize: 11, color: theme.isDark ? '#D8AA9E' : '#A8402F' },
});
