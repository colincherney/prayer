import { router } from '@/lib/nav';
import type { Session } from '@supabase/supabase-js';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from '@/components/saint/SafeArea';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useMotionEnabled } from '@/components/pets/anim';
import { ScreenPet } from '@/components/pets/ScreenPet';
import { useAppDisplay } from '@/components/saint/appDisplay';
import { BackIcon, CheckIcon, CloseIcon, HeartIcon } from '@/components/saint/Icons';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { EASE_OUT, SPRING_SNAP } from '@/components/saint/motion';
import { FONTS, Theme, useTheme } from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import { useAuth } from '@/lib/auth';
import {
  fetchPrayerFeedPage,
  fetchVigilHistory,
  recordSeenPrayer,
  startPrayerFeed,
  type PrayerRequest,
} from '@/lib/prayerFeed';
import { refreshPrayerStreakActivity } from '@/lib/prayerStreakActivity';
import { refreshPrayerStreakWidget } from '@/lib/prayerStreakWidget';
import { happyMoment } from '@/lib/review';
import { say, useSay, useSayStep } from '@/lib/say';
import { sendErrorWords } from '@/lib/sendError';
import { supabase } from '@/lib/supabase';
import { refreshAllEvents } from '@/lib/winterEvent';
import { PageLoader } from '@/components/saint/PageLoader';
import { ReportSheet } from '@/components/saint/ReportSheet';
import { isReportedContentHidden, type ReportTarget } from '@/lib/safety';

type NightPalette = {
  bg: string;
  surface: string;
  ink: string;
  inkSoft: string;
  muted: string;
  line: string;
  lineStrong: string;
  flame: string;
  flameSoft: string;
  ember: string;
};

// The vigil's warm candlelit palette follows the active theme/prayer room
// instead of a fixed night look, so this screen matches the rest of the app.
function nightPaletteFromTheme(THEME: Theme): NightPalette {
  return {
    bg: THEME.bg,
    surface: THEME.surface,
    ink: THEME.ink,
    inkSoft: THEME.inkSoft,
    muted: THEME.muted,
    line: THEME.line,
    lineStrong: THEME.line,
    flame: THEME.accent,
    flameSoft: THEME.accentSoft,
    ember: THEME.accentSoft,
  };
}

/** Encouragement can run long: room for a real letter, not just a line. */
const NOTE_MAX = 1120;

function HistoryIcon({ color, size = 16 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
      <Path d="M3 4v4h4" />
      <Path d="M12 8v4.5l3 2" />
    </Svg>
  );
}

/* -------------------- Vigil background (radial glow) -------------------- */
const VigilBackdrop: React.FC<{ night: NightPalette; glowIntensity: SharedValue<number> }> = ({
  night,
  glowIntensity,
}) => {
  const glowStyle = useAnimatedStyle(() => ({ opacity: glowIntensity.get() }));
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* base page color */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: night.bg }]} />
      {/* warm radial glow that pulses with the flame */}
      <Animated.View style={[StyleSheet.absoluteFill, glowStyle]}>
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="32%" rx="70%" ry="55%" fx="50%" fy="32%">
              <Stop offset="0%" stopColor={night.flameSoft} stopOpacity={0.4} />
              <Stop offset="35%" stopColor={night.flameSoft} stopOpacity={0.25} />
              <Stop offset="100%" stopColor={night.bg} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#glow)" />
        </Svg>
      </Animated.View>
    </View>
  );
};

/* -------------------- Candle -------------------- */
const Candle: React.FC<{
  night: NightPalette;
  styles: Styles;
  lit: boolean;
  flicker: SharedValue<number>;
  lightUp: SharedValue<number>;
}> = ({ night, styles, lit, flicker, lightUp }) => {
  // Flicker drives flame opacity (0.82 → 1) and scaleY (0.94 → 1.06);
  // lightUp drives the "ignite" reveal of the flame (0 → 1).
  const haloStyle = useAnimatedStyle(() => ({
    opacity: lightUp.get() * interpolate(flicker.get(), [0, 1], [0.55, 0.85]),
  }));
  const flameStyle = useAnimatedStyle(() => {
    const f = flicker.get();
    const ignite = lightUp.get();
    return {
      opacity: ignite * interpolate(f, [0, 1], [0.82, 1]),
      transform: [
        { scaleY: interpolate(ignite, [0, 1], [0.4, 1]) * interpolate(f, [0, 1], [0.94, 1.06]) },
        { scaleX: interpolate(f, [0, 1], [1.05, 0.96]) },
      ],
    };
  });

  return (
    <View style={styles.candleStage}>
      {/* halo */}
      {lit && (
        <Animated.View
          style={[styles.halo, haloStyle]}>
          <Svg width={220} height={220} viewBox="0 0 220 220">
            <Defs>
              <RadialGradient id="halo" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0%" stopColor={night.flame} stopOpacity={0.55} />
                <Stop offset="55%" stopColor={night.flameSoft} stopOpacity={0.18} />
                <Stop offset="100%" stopColor={night.flame} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect width="220" height="220" fill="url(#halo)" />
          </Svg>
        </Animated.View>
      )}

      {/* flame */}
      {lit && (
        <Animated.View
          style={[{ position: 'absolute', top: 8 }, flameStyle]}>
          <Svg width={36} height={56} viewBox="0 0 36 56">
            <Defs>
              <RadialGradient id="flame" cx="50%" cy="65%" rx="55%" ry="55%">
                <Stop offset="0%" stopColor="#FFF1C2" stopOpacity={1} />
                <Stop offset="45%" stopColor={night.flame} stopOpacity={1} />
                <Stop offset="85%" stopColor={night.flameSoft} stopOpacity={0.95} />
                <Stop offset="100%" stopColor={night.ember} stopOpacity={0.5} />
              </RadialGradient>
            </Defs>
            <Path
              d="M18 4 C 16 14, 8 20, 8 32 C 8 44, 12 52, 18 52 C 24 52, 28 44, 28 32 C 28 24, 24 22, 24 16 C 24 11, 18 9, 18 4 Z"
              fill="url(#flame)"
            />
            {/* inner blue base */}
            <Path
              d="M18 38 C 15 38, 13 42, 14 46 C 15 49, 18 50, 18 50 C 18 50, 21 49, 22 46 C 23 42, 21 38, 18 38 Z"
              fill="#5C7AB8"
              opacity={0.55}
            />
          </Svg>
        </Animated.View>
      )}

      {/* wick */}
      <View style={styles.wick} />

      {/* candle body */}
      <View style={styles.candleBody}>
        {/* subtle wax highlight */}
        <View style={styles.candleHighlight} />
      </View>

      {/* candle base/holder */}
      <View style={styles.candleBase} />
    </View>
  );
};

/* -------------------- Wall of lights (session progress) -------------------- */
const WallOfLights: React.FC<{
  night: NightPalette;
  styles: Styles;
  total: number;
  prayedIds: Set<string>;
  ids: string[];
  currentIndex: number;
  onJump: (i: number) => void;
}> = ({ night, styles, total, prayedIds, ids, currentIndex, onJump }) => (
  <View style={styles.wall}>
    <View style={styles.wallRow}>
      {ids.map((id, i) => {
        const lit = prayedIds.has(id);
        const isCurrent = i === currentIndex;
        return (
          <Pressable key={id} accessibilityRole="button" accessibilityLabel={`Prayer ${i + 1} of ${ids.length}${prayedIds.has(id) ? ', candle lit' : ''}`} accessibilityState={{ selected: i === currentIndex }} onPress={() => onJump(i)} style={styles.wallSlot} hitSlop={6}>
            {/* tiny candle */}
            <View
              style={[
                styles.tinyCandle,
                {
                  backgroundColor: isCurrent ? night.ink : night.line,
                  opacity: lit || isCurrent ? 1 : 0.55,
                },
              ]}
            />
            {/* tiny flame */}
            <View
              style={[
                styles.tinyFlame,
                {
                  backgroundColor: lit ? night.flame : 'transparent',
                  shadowColor: lit ? night.flame : 'transparent',
                  shadowOpacity: lit ? 0.8 : 0,
                  shadowRadius: lit ? 6 : 0,
                },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
    <Text style={styles.wallCount} accessibilityLabel={`${prayedIds.size} of ${total} candles lit`}>
      {prayedIds.size}/{total}
    </Text>
  </View>
);

/* -------------------- Screen -------------------- */
export default function PrayForOthersScreen() {
  const { session } = useAuth();
  return <PrayForOthersFeed key={session?.user.id} session={session} />;
}

function PrayForOthersFeed({ session }: { session: Session | null }) {
  const fontsLoaded = useSaintFonts();
  const { simple } = useAppDisplay();
  const reduce = useReducedMotion();
  const { theme: THEME } = useTheme();
  const NIGHT = useMemo(() => nightPaletteFromTheme(THEME), [THEME]);
  const styles = useMemo(() => makeStyles(NIGHT), [NIGHT]);
  const userId = session?.user.id;

  const [requests, setRequests] = useState<PrayerRequest[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const nextFeedPage = useRef<ReturnType<typeof startPrayerFeed> | null>(null);
  const activeFeedLoad = useRef<AbortController | null>(null);

  const [index, setIndex] = useState(0);
  const [prayedIds, setPrayedIds] = useState<Set<string>>(new Set());
  /** Prayers being lit right now, so two taps in the same frame can't record the same prayer twice. */
  const praying = useRef(new Set<string>());
  const [prayerErrorId, setPrayerErrorId] = useState<string | null>(null);
  const [notesSent, setNotesSent] = useState<Set<string>>(new Set());
  /** Every note sent this visit, so the companion hops for each one (you can send several per prayer). */
  const [notesSentCount, setNotesSentCount] = useState(0);
  /** 'history' walks back through prayers you've prayed for or swiped past. */
  const [mode, setMode] = useState<'feed' | 'history'>('feed');
  const [noteOpen, setNoteOpen] = useState(false);
  const [note, setNote] = useState('');
  const [noteSending, setNoteSending] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);
  useSay(noteError);
  const [reporting, setReporting] = useState<ReportTarget | null>(null);

  // Animations
  const flicker = useSharedValue(0.5);
  const lightUp = useSharedValue(0);
  const cardFade = useSharedValue(1);
  const cardLift = useSharedValue(0);
  const glowIntensity = useSharedValue(0.55);
  // The card follows your finger sideways, tilting a touch, when you swipe between requests.
  const { width: screenW } = useWindowDimensions();
  const dragX = useSharedValue(0);
  const swipeArmed = useSharedValue(0);
  const cardStyle = useAnimatedStyle(() => ({
    opacity: cardFade.get(),
    transform: [
      { translateX: dragX.get() },
      { translateY: cardLift.get() },
      { rotate: `${(dragX.get() / screenW) * 5}deg` },
    ],
  }));

  const loadFeed = useCallback(
    (cursor: ReturnType<typeof startPrayerFeed>) => {
      const controller = new AbortController();
      activeFeedLoad.current = controller;
      fetchPrayerFeedPage(cursor, userId, controller.signal)
        .then(({ requests, next }) => {
          if (controller.signal.aborted) return;
          nextFeedPage.current = next;
          setFeedError(null);
          setRequests(requests.filter(request => !isReportedContentHidden('prayer', request.id)));
          setIndex(0);
          setPrayedIds(new Set());
          setNotesSent(new Set());
          setNoteOpen(false);
          setNote('');
          setExhausted(next === null);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setFeedError('Check your connection and try again.');
          setRequests([]);
        })
        .finally(() => {
          if (activeFeedLoad.current === controller) {
            activeFeedLoad.current = null;
            setLoadingFeed(false);
          }
        });
    },
    [userId],
  );

  const loadHistory = useCallback(() => {
    if (!userId) return;
    const controller = new AbortController();
    activeFeedLoad.current = controller;
    fetchVigilHistory(userId, controller.signal)
      .then(({ requests, prayedIds }) => {
        if (controller.signal.aborted) return;
        nextFeedPage.current = null;
        setFeedError(null);
        // Counts here include your own prayer; the card adds yours back while lit, as in the feed.
        const visible = requests.filter(request => !isReportedContentHidden('prayer', request.id));
        setRequests(visible.map(r => (prayedIds.has(r.id) ? { ...r, prayedCount: Math.max(0, r.prayedCount - 1) } : r)));
        setIndex(0);
        setPrayedIds(new Set(visible.filter(r => prayedIds.has(r.id)).map(r => r.id)));
        setNotesSent(new Set());
        setNoteOpen(false);
        setNote('');
        setExhausted(true);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setFeedError('Check your connection and try again.');
        setRequests([]);
      })
      .finally(() => {
        if (activeFeedLoad.current === controller) {
          activeFeedLoad.current = null;
          setLoadingFeed(false);
        }
      });
  }, [userId]);

  useEffect(() => {
    activeFeedLoad.current?.abort();
    activeFeedLoad.current = null;
    setLoadingFeed(true);
    if (mode === 'history') {
      loadHistory();
    } else {
      const cursor = startPrayerFeed();
      nextFeedPage.current = cursor;
      loadFeed(cursor);
    }
    return () => {
      activeFeedLoad.current?.abort();
      activeFeedLoad.current = null;
    };
  }, [loadFeed, loadHistory, mode]);

  const onLoadMore = () => {
    if (activeFeedLoad.current) return;
    if (mode === 'history') {
      setLoadingFeed(true);
      loadHistory();
      return;
    }
    if (!nextFeedPage.current) return;
    setLoadingFeed(true);
    loadFeed(nextFeedPage.current);
  };

  const toggleHistory = () => {
    if (noteSending) return;
    softHaptic();
    setMode(m => (m === 'feed' ? 'history' : 'feed'));
  };

  const req = requests[index];
  const lit = req ? prayedIds.has(req.id) : false;

  // Remember each prayer you see in the vigil, so it waits for you in your history.
  const currentId = req?.id;
  // Every prayer is read out as it comes up: the button or candle that brought it stays where it is, and the card that has
  // changed is further up the page. (Not behind the report sheet: then once that is shut.)
  useSayStep(
    loadingFeed || reporting ? null
      : req ? `Prayer ${index + 1} of ${requests.length}. ${req.text}`
        : feedError ? 'Couldn’t load prayers.' : mode === 'history' ? 'No history yet.' : 'No requests are waiting right now.',
  );
  useEffect(() => {
    if (mode === 'feed' && userId && currentId) recordSeenPrayer(userId, currentId);
  }, [mode, userId, currentId]);

  // Flicker loop, only while there is a lit flame on show to see it on. Reduce Motion: a steady flame instead.
  const flickering = useMotionEnabled(lit && !simple);
  useEffect(() => {
    if (simple) return;
    if (reduce) {
      flicker.set(0.85);
      return;
    }
    if (!flickering) return;
    const easing = Easing.inOut(Easing.quad);
    flicker.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 220, easing }),
          withTiming(0.35, { duration: 180, easing }),
          withTiming(0.85, { duration: 280, easing }),
          withTiming(0.5, { duration: 200, easing }),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(flicker);
  }, [flicker, simple, reduce, flickering]);

  // When the current request becomes lit/unlit, animate the ignite reveal + glow
  useEffect(() => {
    if (simple) return;
    lightUp.set(
      withTiming(lit ? 1 : 0, {
        duration: lit ? 750 : 200,
        easing: EASE_OUT,
      }),
    );
    glowIntensity.set(
      withTiming(lit ? 1 : 0.5, { duration: 700, easing: EASE_OUT }),
    );
  }, [lit, lightUp, glowIntensity, simple]);

  // Second half of advance(): swap in the next card, then slide it up into place.
  const showNextCard = (next: number) => {
    setIndex(next);
    setNoteOpen(false);
    setNote('');
    setNoteError(null);
    softHaptic();
    if (simple) return;
    // The next card rises in from just below.
    cardLift.set(withSequence(withTiming(12, { duration: 0 }), withTiming(0, { duration: 300, easing: EASE_OUT })));
    cardFade.set(withTiming(1, { duration: 300, easing: EASE_OUT }));
  };

  const advance = (next: number) => {
    if (simple) {
      showNextCard(next);
      return;
    }
    // The current card lifts away quickly, so the next one isn't kept waiting.
    cardLift.set(withTiming(-12, { duration: 180, easing: EASE_OUT }));
    cardFade.set(
      withTiming(0, { duration: 180, easing: EASE_OUT }, () => {
        scheduleOnRN(showNextCard, next);
      }),
    );
  };

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: NIGHT.bg }} />;

  // A swiped card has already left to one side: the next one slides in from the other and settles.
  const showSwipedCard = (next: number, dir: number) => {
    setIndex(next);
    setNoteOpen(false);
    setNote('');
    setNoteError(null);
    softHaptic();
    dragX.set(withSequence(withTiming(dir * 56, { duration: 0 }), withSpring(0, SPRING_SNAP)));
    cardFade.set(withTiming(1, { duration: 240, easing: EASE_OUT }));
  };

  // Swipe left for the next request, right for the one before. Past the line you feel a tick; let go and it goes.
  const SWIPE_LINE = 90;
  const canPrev = index > 0;
  const canNext = index + 1 < requests.length;
  const swipe = Gesture.Pan()
    .enabled(!simple && !noteOpen && !noteSending && !!req)
    .activeOffsetX([-14, 14])
    .failOffsetY([-12, 12])
    .onUpdate(e => {
      const x = e.translationX;
      const blocked = (x > 0 && !canPrev) || (x < 0 && !canNext);
      // Nowhere to go that way: rising friction instead of a hard stop.
      dragX.set(blocked ? (x * 60) / (60 + Math.abs(x)) : x);
      const armed = !blocked && Math.abs(x) > SWIPE_LINE ? Math.sign(x) : 0;
      if (armed !== swipeArmed.get()) {
        swipeArmed.set(armed);
        if (armed !== 0) scheduleOnRN(authHaptic, 'select');
      }
    })
    .onEnd(e => {
      const x = e.translationX;
      const fling = Math.abs(e.velocityX) > 700 && Math.sign(e.velocityX) === Math.sign(x);
      const blocked = (x > 0 && !canPrev) || (x < 0 && !canNext);
      swipeArmed.set(0);
      if (!blocked && x !== 0 && (Math.abs(x) > SWIPE_LINE || fling)) {
        const dir = x < 0 ? 1 : -1;
        const target = index + dir;
        scheduleOnRN(authHaptic, 'press');
        dragX.set(withTiming(-dir * screenW * 0.7, { duration: 180, easing: EASE_OUT }));
        cardFade.set(withTiming(0, { duration: 160, easing: EASE_OUT }, finished => {
          if (finished) scheduleOnRN(showSwipedCard, target, dir);
        }));
      } else {
        dragX.set(withSpring(0, SPRING_SNAP));
      }
    });

  const onPray = async () => {
    if (!req || !session || praying.current.has(req.id) || prayedIds.has(req.id)) return;
    prayerHaptic();
    praying.current.add(req.id);
    setPrayerErrorId(null);
    // Optimistic light
    setPrayedIds(prev => {
      const next = new Set(prev);
      next.add(req.id);
      return next;
    });
    setRequests(prev =>
      prev.map(r => (r.id === req.id ? { ...r, prayedCount: r.prayedCount + 1 } : r)),
    );
    const { error } = await supabase.from('prayer_interactions').insert({
      prayer_id: req.id,
      user_id: session.user.id,
      action: 'prayed',
    });
    if (!error) {
      say(simple ? 'Prayer recorded.' : 'Your candle is lit.');
      refreshPrayerStreakActivity(session.user.id);
      refreshPrayerStreakWidget(session.user.id);
      refreshAllEvents(true).catch(() => {});
      // Having prayed for someone is a good moment: the App Store review box may be asked for (src/lib/review.ts).
      happyMoment();
    }
    if (error) {
      // Roll back on failure, and let them try again
      authHaptic('error');
      praying.current.delete(req.id);
      setPrayerErrorId(req.id);
      say('Couldn’t record your prayer. Try again.');
      setPrayedIds(prev => {
        const next = new Set(prev);
        next.delete(req.id);
        return next;
      });
      setRequests(prev =>
        prev.map(r =>
          r.id === req.id ? { ...r, prayedCount: Math.max(0, r.prayedCount - 1) } : r,
        ),
      );
    }
  };

  const onContinue = () => {
    const nextIdx = index + 1 < requests.length ? index + 1 : index;
    if (nextIdx === index) return; // last card — handled by completion CTA
    advance(nextIdx);
  };

  const onJump = (i: number) => {
    if (i === index) return;
    advance(i);
  };

  const onSendNote = async () => {
    if (!req || !note.trim() || !session || noteSending) return;
    Keyboard.dismiss();
    setNoteSending(true);
    setNoteError(null);
    const content = note.trim();
    const { data, error } = await supabase.functions.invoke('submit-reflection', {
      body: { prayer_id: req.id, content },
    });
    setNoteSending(false);
    if (error) {
      authHaptic('error');
      setNoteError(await sendErrorWords(error));
      return;
    }
    if (data?.ok === false) {
      authHaptic('error');
      setNoteError(
        data.reason === 'moderation_blocked'
          ? 'Couldn’t send — try rewording your note.'
          : 'Couldn’t send. Try again.',
      );
      return;
    }
    authHaptic('success');
    setNote('');
    setNotesSentCount(c => c + 1);
    setNotesSent(prev => {
      const next = new Set(prev);
      next.add(req.id);
      return next;
    });
    setNoteOpen(false);
    say('Your encouragement was delivered.');
  };

  const total = requests.length;
  const isLast = total > 0 && index === total - 1;
  const allDone = total > 0 && prayedIds.size === total;
  const noteSent = req ? notesSent.has(req.id) : false;
  const noteButtonInk = simple ? THEME.accentInk : '#1A130A';

  return (
    <View style={styles.root}>
      <StatusBar barStyle={simple && !THEME.isDark ? 'dark-content' : 'light-content'} />
      {!simple && <VigilBackdrop night={NIGHT} glowIntensity={glowIntensity} />}

      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={[styles.body, simple && styles.simpleColumn]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
            <BackIcon size={16} color={NIGHT.ink} />
          </Pressable>
          <View style={{ alignItems: 'center' }}>
            <Text accessibilityRole="header" style={simple ? styles.simpleTitle : styles.kicker}>
              {mode === 'history'
                ? simple ? 'Your history' : 'CANDLES YOU’VE PASSED'
                : simple ? 'Pray for others' : 'A QUIET VIGIL'}
            </Text>
            {(!simple || total > 0) && <Text style={styles.indexLabel} accessibilityLabel={`Prayer ${total > 0 ? index + 1 : 0} of ${total}`}>
              {total > 0 ? index + 1 : 0}{' '}
              <Text style={{ color: NIGHT.muted }}>/ {total}</Text>
            </Text>}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mode === 'history' ? 'Back to new prayers' : 'History: prayers you prayed for or passed'}
            onPress={toggleHistory}
            style={[styles.iconBtn, mode === 'history' && { borderColor: NIGHT.flame }]}
            hitSlop={8}>
            {mode === 'history'
              ? <CloseIcon size={14} color={NIGHT.flame} />
              : <HistoryIcon size={16} color={NIGHT.ink} />}
          </Pressable>
        </View>

        {loadingFeed ? (
          <View style={styles.centerFill}>
            <PageLoader color={NIGHT.flame} />
          </View>
        ) : !req ? (
          <View style={styles.centerFill}>
            <Text accessibilityRole="header" style={styles.emptyTitle}>
              {feedError
                ? 'Couldn’t load prayers'
                : mode === 'history'
                  ? 'No history yet'
                  : simple ? 'No requests right now' : 'Stillness tonight.'}
            </Text>
            {(!simple || feedError || mode === 'history') && <Text style={styles.emptyBody}>
              {feedError
                ? feedError
                : mode === 'history'
                  ? 'Prayers you pray for or swipe past will wait for you here, so you can come back to them.'
                  : 'No requests are waiting right now. Be the first to share what weighs on your heart.'}
            </Text>}
            {mode === 'history' && !feedError && (
              <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/myPrayers', params: { view: 'given' } })} style={styles.continueBtn}>
                <Text style={simple ? styles.simpleLink : styles.continueBtnText}>All you’ve prayed for</Text>
              </Pressable>
            )}
            {(feedError || (mode === 'feed' && !exhausted)) && (
              <Pressable accessibilityRole="button" onPress={onLoadMore} style={styles.continueBtn}>
                <Text style={simple ? styles.simpleLink : styles.continueBtnText}>{feedError ? 'Try again' : 'More requests'}</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
        {/* Body */}
        <GestureDetector gesture={swipe}>
        <Animated.View
          style={[styles.body, !simple && cardStyle]}>
          <ScrollView
            contentContainerStyle={styles.bodyScroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            {!simple && <View>
              <Candle night={NIGHT} styles={styles} lit={lit} flicker={flicker} lightUp={lightUp} />
              {/* Your companion keeps vigil beside the candle: warmed by the flame once it is lit, hopping when you light it or send encouragement. */}
              <View pointerEvents="box-none" style={{ position: 'absolute', right: '50%', marginRight: 42, bottom: 10 }}>
                <ScreenPet size={96} warm={lit} hop={(lit ? 1 : 0) + notesSentCount} scene="vigil" interactive />
              </View>
            </View>}

            <View style={simple && styles.simpleRequest}>
              {/* One thing to a screen reader, whose swipes never reach the card: the next prayer and the one before are its actions. */}
              <View
                accessible
                accessibilityLabel={`${req.category}. ${req.text}`}
                accessibilityActions={[...(canNext ? [{ name: 'next', label: 'Next prayer' }] : []), ...(canPrev ? [{ name: 'before', label: 'The prayer before' }] : [])]}
                onAccessibilityAction={e => {
                  const to = index + (e.nativeEvent.actionName === 'next' ? 1 : -1);
                  if (!noteSending && requests[to]) onJump(to);
                }}>
                <View style={styles.metaRow}>
                  <Text style={styles.metaText}>{req.category.toUpperCase()}</Text>
                </View>

                <Text style={[styles.prayer, simple && styles.simplePrayer]}>{simple ? req.text : `“${req.text}”`}</Text>
              </View>

              <View style={styles.companionRow}>
                <View style={styles.tinyDot} />
                <Text style={styles.companionText}>
                  <Text style={styles.companionStrong}>
                    {req.prayedCount + (!simple && lit ? 1 : 0)}
                  </Text>{' '}
                  {simple ? (req.prayedCount === 1 ? 'person prayed' : 'people prayed') : lit ? 'have lit a candle with you' : 'have lit a candle'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Report this prayer or hide posts from its author"
                onPress={() => setReporting({ type: 'prayer', id: req.id })}
                hitSlop={10}
                style={styles.reportLink}>
                <Text style={styles.reportLinkText}>Report</Text>
              </Pressable>
            </View>
          </ScrollView>
        </Animated.View>
        </GestureDetector>

        {/* Action area */}
        <View style={styles.actions}>
          {!lit ? (
            <>
              {prayerErrorId === req.id && <Text accessibilityRole="alert" style={styles.simpleError}>Couldn’t record your prayer. Try again.</Text>}
              <PressScale haptic={null} scaleTo={0.96} accessibilityRole="button" onPress={onPray} style={[styles.lightBtn, simple && styles.simpleButton]}>
                {!simple && <View style={styles.lightBtnDot} />}
                <Text style={simple ? [styles.simpleButtonText, { color: THEME.accentInk }] : styles.lightBtnText}>
                  {simple ? 'I prayed' : 'Light a candle'}
                </Text>
              </PressScale>
            </>
          ) : (
            <View style={{ gap: 12 }}>
              <View style={styles.litBanner}>
                <CheckIcon size={14} color={NIGHT.flame} />
                <Text style={styles.litBannerText}>{simple ? 'Prayer recorded' : 'Your candle is lit. Stay as long as you need.'}</Text>
              </View>

              {noteSent && !noteOpen && (
                <View style={styles.noteSent}>
                  <CheckIcon size={13} color={NIGHT.flame} />
                  <Text style={styles.noteSentText}>Your encouragement was delivered.</Text>
                </View>
              )}
              {!noteOpen && (
                <Pressable accessibilityRole="button" onPress={() => { setNoteError(null); setNoteOpen(true); }} style={styles.noteCta}>
                  <HeartIcon size={13} color={NIGHT.inkSoft} />
                  <Text style={styles.noteCtaText}>
                    {noteSent ? 'Send another encouragement' : 'Send anonymous encouragement'}
                  </Text>
                </Pressable>
              )}
              {noteOpen && (
                <View style={styles.noteBox}>
                  {/* Keep the prayer readable while the keyboard is up. */}
                  <ScrollView
                    style={styles.notePrayerScroll}
                    contentContainerStyle={{ paddingBottom: 8 }}
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}>
                    <Text style={styles.notePrayerText}>&ldquo;{req.text}&rdquo;</Text>
                  </ScrollView>
                  <TextInput
                    accessibilityLabel="A short word of hope. It is sent without your name."
                    value={note}
                    onChangeText={setNote}
                    placeholder="A short word of hope, anonymously…"
                    placeholderTextColor={NIGHT.muted}
                    keyboardAppearance={simple && THEME.isDark ? 'dark' : 'default'}
                    multiline
                    maxLength={NOTE_MAX}
                    style={styles.noteInput}
                    autoFocus
                  />
                  <View style={styles.noteFooter}>
                    <Pressable accessibilityRole="button" accessibilityLabel="Cancel" onPress={() => { setNoteOpen(false); setNoteError(null); }} hitSlop={8} disabled={noteSending}>
                      <Text style={styles.noteCounter}>Cancel · {note.length}/{NOTE_MAX}</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={noteSending ? 'Sending' : 'Send anonymously'}
                      accessibilityState={{ disabled: !note.trim() || noteSending, busy: noteSending }}
                      onPress={onSendNote}
                      disabled={!note.trim() || noteSending}
                      style={[
                        styles.sendNoteBtn,
                        {
                          backgroundColor:
                            note.trim() && !noteSending ? NIGHT.flame : NIGHT.line,
                        },
                      ]}>
                      {noteSending ? (
                        <ActivityIndicator size="small" color={noteButtonInk} />
                      ) : (
                        <Text
                          style={[
                            styles.sendNoteText,
                            { color: note.trim() ? noteButtonInk : NIGHT.muted },
                          ]}>
                          Send anonymously
                        </Text>
                      )}
                    </Pressable>
                  </View>
                  {noteError ? (
                    <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.noteErrorText}>{noteError}</Text>
                  ) : null}
                </View>
              )}

              {!simple && (!isLast ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Carry on to the next" onPress={onContinue} style={styles.continueBtn}>
                  <Text style={styles.continueBtnText}>Carry on to the next →</Text>
                </Pressable>
              ) : (
                <View style={styles.completeBox}>
                  <Text style={styles.completeKicker}>
                    {mode === 'history' ? 'END OF YOUR HISTORY' : allDone ? 'EVERY CANDLE LIT' : 'END OF THE ROW'}
                  </Text>
                  <Text style={styles.completeText}>
                    {mode === 'history'
                      ? 'Swipe back to any prayer to stay with it a little longer.'
                      : allDone
                      ? 'You held up every heart in this room tonight. Thank you.'
                      : `You lit ${prayedIds.size} of ${total}. Walk back through any candle below to stay longer.`}
                  </Text>
                  <Text style={styles.completeVerse}>
                    &ldquo;Bear ye one another&apos;s burdens, and so fulfil the law of Christ.&rdquo; — Galatians 6:2
                  </Text>
                  {!exhausted && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Show 10 more"
                      onPress={onLoadMore}
                      disabled={loadingFeed}
                      style={({ pressed }) => [
                        styles.loadMoreBtn,
                        (pressed || loadingFeed) && { opacity: 0.6 },
                      ]}>
                      {loadingFeed ? (
                        <ActivityIndicator size="small" color={NIGHT.flame} />
                      ) : (
                        <Text style={styles.loadMoreBtnText}>Show 10 more →</Text>
                      )}
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Wall of lights */}
        {simple || mode === 'history' ? (
          <View style={styles.simpleNavigation}>
            {mode === 'history' && (
              <Pressable accessibilityRole="link" accessibilityHint="Opens every prayer you have prayed for or written to"
                onPress={() => router.push({ pathname: '/myPrayers', params: { view: 'given' } })} disabled={noteSending} style={styles.continueBtn}>
                <Text style={styles.simpleLink}>All you’ve prayed for</Text>
              </Pressable>
            )}
            {index > 0 && (
              <Pressable accessibilityRole="button" onPress={() => onJump(index - 1)} disabled={noteSending} style={styles.continueBtn}>
                <Text style={styles.simpleLink}>Previous</Text>
              </Pressable>
            )}
            {(!isLast || !exhausted) && (
              <Pressable accessibilityRole="button" onPress={isLast ? onLoadMore : onContinue} disabled={noteSending} style={styles.continueBtn}>
                <Text style={styles.simpleLink}>{isLast ? 'More requests' : 'Next request'}</Text>
              </Pressable>
            )}
          </View>
        ) : <WallOfLights
          night={NIGHT}
          styles={styles}
          total={total}
          prayedIds={prayedIds}
          ids={requests.map(r => r.id)}
          currentIndex={index}
          onJump={onJump}
        />}
          </>
        )}
        </KeyboardAvoidingView>
      </SafeAreaView>
      <ReportSheet
        target={reporting}
        onClose={() => setReporting(null)}
        onDone={() => {
          // Whatever was reported or hidden leaves this vigil right away.
          const goneId = reporting?.id;
          if (!goneId) return;
          setNoteOpen(false);
          setNote('');
          setNoteError(null);
          setRequests(prev => {
            const next = prev.filter(r => r.id !== goneId);
            setIndex(i => Math.max(0, Math.min(i, next.length - 1)));
            return next;
          });
        }}
      />
    </View>
  );
}

const makeStyles = (NIGHT: NightPalette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: NIGHT.bg },
  simpleColumn: { width: '100%', maxWidth: 548, alignSelf: 'center' },
  simpleTitle: { color: NIGHT.ink, fontFamily: FONTS.bodySemi, fontSize: 17 },
  simpleRequest: {
    backgroundColor: NIGHT.surface, borderColor: NIGHT.line, borderWidth: 1,
    borderRadius: 16, paddingHorizontal: 18, paddingVertical: 25,
  },
  simplePrayer: { fontSize: 19, lineHeight: 29 },
  simpleButton: { backgroundColor: NIGHT.flame, borderRadius: 12, paddingVertical: 14 },
  simpleButtonText: { fontFamily: FONTS.bodySemi, fontSize: 15 },
  simpleNavigation: { flexDirection: 'row', justifyContent: 'space-evenly', paddingHorizontal: 24 },
  simpleLink: { fontFamily: FONTS.bodyMed, color: NIGHT.flame, fontSize: 14 },
  simpleError: { color: NIGHT.ink, fontFamily: FONTS.body, paddingBottom: 8 },

  /* Top bar */
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 4,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: NIGHT.line,
    backgroundColor: NIGHT.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarSpacer: {
    width: 40,
    height: 40,
  },
  kicker: {
    fontFamily: FONTS.bodySemi,
    fontSize: 10.5,
    letterSpacing: 2.4,
    color: NIGHT.muted,
  },
  indexLabel: {
    fontFamily: FONTS.display,
    fontSize: 16,
    color: NIGHT.ink,
    marginTop: 4,
    letterSpacing: 0.6,
  },

  /* Candle */
  candleStage: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 10,
  },
  halo: {
    position: 'absolute',
    top: -40,
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wick: {
    width: 2,
    height: 8,
    backgroundColor: '#3a2f22',
    marginBottom: -1,
  },
  candleBody: {
    width: 36,
    height: 130,
    backgroundColor: '#F2E6CC',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    overflow: 'hidden',
  },
  candleHighlight: {
    position: 'absolute',
    left: 5,
    top: 6,
    bottom: 6,
    width: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  candleBase: {
    width: 64,
    height: 8,
    backgroundColor: '#161A2A',
    borderRadius: 3,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: NIGHT.lineStrong,
  },

  /* Body */
  body: {
    flex: 1,
  },
  bodyScroll: {
    paddingHorizontal: 28,
    paddingTop: 28,
    paddingBottom: 8,
    flexGrow: 1,
  },
  reportLink: { alignSelf: 'center', marginTop: 14, minHeight: 32, justifyContent: 'center', paddingHorizontal: 8 },
  reportLinkText: { fontFamily: FONTS.body, fontSize: 12, color: NIGHT.muted, textDecorationLine: 'underline' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    marginBottom: 18,
  },
  metaText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 10,
    letterSpacing: 1.6,
    color: NIGHT.muted,
  },
  prayer: {
    fontFamily: FONTS.display,
    fontSize: 22,
    lineHeight: 30,
    color: NIGHT.ink,
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  centerFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontFamily: FONTS.display,
    fontSize: 22,
    color: NIGHT.ink,
    textAlign: 'center',
    marginBottom: 10,
  },
  emptyBody: {
    fontFamily: FONTS.display,
    fontSize: 14,
    lineHeight: 21,
    color: NIGHT.inkSoft,
    textAlign: 'center',
  },
  companionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
  },
  tinyDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: NIGHT.flame,
    opacity: 0.7,
  },
  companionText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: NIGHT.inkSoft,
  },
  companionStrong: {
    fontFamily: FONTS.bodySemi,
    color: NIGHT.ink,
  },

  /* Actions */
  actions: {
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  lightBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 18,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: NIGHT.flame,
    backgroundColor: 'rgba(245, 192, 101, 0.08)',
  },
  lightBtnDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: NIGHT.flame,
    shadowColor: NIGHT.flame,
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  lightBtnText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 14,
    letterSpacing: 1.2,
    color: NIGHT.flame,
    textTransform: 'uppercase',
  },
  litBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: 'rgba(245, 192, 101, 0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: NIGHT.line,
  },
  litBannerText: {
    fontFamily: FONTS.display,
    fontSize: 13,
    color: NIGHT.inkSoft,
  },
  noteCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: NIGHT.line,
    borderStyle: 'dashed',
  },
  noteCtaText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: NIGHT.inkSoft,
  },
  noteBox: {
    backgroundColor: 'rgba(241, 231, 210, 0.05)',
    borderRadius: 14,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: NIGHT.line,
  },
  notePrayerScroll: {
    maxHeight: 88,
    marginBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: NIGHT.line,
  },
  notePrayerText: {
    fontFamily: FONTS.display,
    fontSize: 14,
    lineHeight: 20,
    color: NIGHT.inkSoft,
  },
  noteInput: {
    minHeight: 56,
    maxHeight: 180,
    fontFamily: FONTS.display,
    fontSize: 14,
    color: NIGHT.ink,
    textAlignVertical: 'top',
  },
  noteFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  noteCounter: { fontSize: 11, color: NIGHT.muted, fontFamily: FONTS.body },
  sendNoteBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    minWidth: 132,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendNoteText: { fontFamily: FONTS.bodySemi, fontSize: 12 },
  noteErrorText: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: NIGHT.flameSoft,
    marginTop: 8,
  },
  noteSent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  noteSentText: {
    fontFamily: FONTS.display,
    fontSize: 12,
    color: NIGHT.inkSoft,
  },
  continueBtn: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtnText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 13,
    letterSpacing: 1.4,
    color: NIGHT.ink,
    textTransform: 'uppercase',
  },

  /* Completion */
  completeBox: {
    paddingTop: 8,
    paddingBottom: 4,
    alignItems: 'center',
  },
  completeKicker: {
    fontFamily: FONTS.bodySemi,
    fontSize: 10.5,
    letterSpacing: 2.4,
    color: NIGHT.flame,
    marginBottom: 8,
  },
  completeText: {
    fontFamily: FONTS.display,
    fontSize: 16,
    lineHeight: 24,
    color: NIGHT.ink,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  completeVerse: {
    fontFamily: FONTS.display,
    fontSize: 12.5,
    color: NIGHT.muted,
    textAlign: 'center',
    marginTop: 14,
  },

  /* Wall */
  wall: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: NIGHT.line,
    marginHorizontal: 22,
    alignItems: 'center',
  },
  wallRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 14,
  },
  wallSlot: {
    alignItems: 'center',
    width: 14,
  },
  tinyCandle: {
    width: 5,
    height: 18,
    borderRadius: 1.5,
  },
  tinyFlame: {
    position: 'absolute',
    top: -5,
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  wallCount: {
    marginTop: 8,
    fontFamily: FONTS.bodySemi,
    fontSize: 10,
    letterSpacing: 1.4,
    color: NIGHT.muted,
  },
  loadMoreBtn: {
    marginTop: 14,
    alignSelf: 'center',
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: NIGHT.flame,
    backgroundColor: 'rgba(245,192,101,0.10)',
  },
  loadMoreBtnText: {
    fontFamily: FONTS.bodySemi,
    fontSize: 12.5,
    letterSpacing: 0.6,
    color: NIGHT.flame,
  },
});

type Styles = ReturnType<typeof makeStyles>;
