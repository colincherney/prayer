import { router } from '@/lib/nav';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  View,
  ViewStyle,
} from 'react-native';
import { Pressable } from '@/components/saint/HapticPressable';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { EASE_OUT } from '@/components/saint/motion';
import { SafeAreaView } from '@/components/saint/SafeArea';

import { useOnShow } from '@/components/pets/anim';
import { lyingFeetOffset } from '@/components/pets/LyingPets';
import { ScreenPet } from '@/components/pets/ScreenPet';
import {
  Pill,
  PrimaryButton,
  ScreenHeader,
  SectionLabel,
  Squiggle,
} from '@/components/saint/Common';
import {
  ArrowIcon,
  HeartIcon,
  PrayingIcon,
  ShieldIcon,
  SparkleIcon,
  UserIcon,
} from '@/components/saint/Icons';
import { FONTS, Theme, useTheme, useThemedStyles } from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import { useAuth } from '@/lib/auth';
import { sendErrorWords } from '@/lib/sendError';
import { supabase } from '@/lib/supabase';
import { CrisisHelp } from '@/components/saint/CrisisHelp';
import { ReportSheet } from '@/components/saint/ReportSheet';
import { useSay, useSayStep } from '@/lib/say';

type Phase = 'intent' | 'searching' | 'paired' | 'praying' | 'blessing';

/**
 * Whose intention you pray for. Nobody is there at that moment: it is one that somebody left in the last 90 days, and yours
 * waits in the same way for whoever comes next. So nothing here may sound as if the two of you were praying at once.
 * id is null for one of our own starter intentions, when nobody's is waiting. It has to say that it is ours.
 */
type Partner = { id: string | null; body: string };

export default function PairingScreen() {
  const fontsLoaded = useSaintFonts();
  const { theme: THEME } = useTheme();
  const { session } = useAuth();
  const [phase, setPhase] = useState<Phase>('intent');
  const [intent, setIntent] = useState('');
  const [searchProgress, setSearchProgress] = useState(0);
  const [timer, setTimer] = useState(120);
  const [partner, setPartner] = useState<Partner | null>(null);
  const [intentError, setIntentError] = useState<string | null>(null);
  useSay(intentError);
  useSayStep(
    phase === 'searching' ? 'Finding someone to pray for.'
      : phase === 'paired' ? (partner?.id ? 'Somebody’s prayer is here. This one is yours to carry.' : 'Nobody is waiting right now. Here is one that we wrote.')
        : phase === 'praying' ? 'Two minutes to pray for them. You will hear when they are over.'
          : phase === 'blessing' ? 'Amen.' : null,
  );
  /** What they wrote sounds as if they were in danger (the server says so, for words it takes and for words it refuses). */
  const [inDanger, setInDanger] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Searching: smooth progress fill (0 → 100 over ~2.5s) running alongside the
  // network call. Transition to 'paired' only after BOTH the bar reaches 100
  // AND the call resolves — so the loader is never cut off mid-fill.
  useEffect(() => {
    if (phase !== 'searching') return;
    let cancelled = false;

    const fillDuration = 2500;
    const startedAt = Date.now();
    setSearchProgress(0);

    const tick = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - startedAt) / fillDuration) * 100);
      setSearchProgress(pct);
      if (pct >= 100) clearInterval(tick);
    }, 30);

    const callPromise = supabase.functions.invoke('submit-pair-intent', {
      body: { body: intent.trim() },
    });
    const fillPromise = new Promise<void>(resolve => setTimeout(resolve, fillDuration));

    Promise.all([callPromise, fillPromise]).then(async ([res]) => {
      if (cancelled) return;
      clearInterval(tick);
      setSearchProgress(100);

      const { data, error } = res;
      if (error) {
        const words = await sendErrorWords(error);
        if (cancelled) return;
        setIntentError(words);
        setSubmitting(false);
        setPhase('intent');
        return;
      }
      setInDanger(data?.sensitive === 'self-harm');
      if (data?.ok === false) {
        setIntentError(
          data.sensitive === 'self-harm'
            ? "We couldn't share this the way it's written. Please don't stay alone with it."
            : data.reason === 'moderation_blocked'
              ? "This intention doesn't fit our community guidelines. Try rewording it."
              : 'Something went wrong — please try again.',
        );
        setSubmitting(false);
        setPhase('intent');
        return;
      }
      const p = data?.partner;
      if (!p?.body) {
        setIntentError('No partner available right now. Try again in a moment.');
        setSubmitting(false);
        setPhase('intent');
        return;
      }
      setPartner({
        id: typeof p.id === 'string' ? p.id : null,
        body: p.body as string,
      });
      setSubmitting(false);
      setPhase('paired');
    }).catch(() => {
      // The request itself failed (offline, timed out): back to the intention instead of searching forever.
      if (cancelled) return;
      clearInterval(tick);
      setIntentError('Could not reach the server. Check your connection and try again.');
      setSubmitting(false);
      setPhase('intent');
    });

    return () => {
      cancelled = true;
      clearInterval(tick);
    };
  }, [phase, intent]);

  useEffect(() => {
    if (phase !== 'praying') return;
    const tick = setInterval(() => {
      setTimer(s => {
        if (s <= 1) {
          clearInterval(tick);
          setPhase('blessing');
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [phase]);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: THEME.bg }} />;

  const onFindPartner = () => {
    if (!intent.trim() || submitting) return;
    if (!session) {
      setIntentError('You must be signed in to be paired.');
      return;
    }
    setIntentError(null);
    setInDanger(false);
    setSubmitting(true);
    setPhase('searching');
  };

  if (phase === 'intent')
    return (
      <IntentPhase
        intent={intent}
        setIntent={setIntent}
        onNext={onFindPartner}
        error={intentError}
        inDanger={inDanger}
        submitting={submitting}
      />
    );
  if (phase === 'searching') return <SearchingPhase progress={searchProgress} />;
  if (phase === 'paired' && partner)
    return (
      <PairedPhase
        intent={intent}
        partner={partner}
        inDanger={inDanger}
        onBegin={() => {
          setTimer(120);
          setPhase('praying');
        }}
      />
    );
  if (phase === 'praying' && partner)
    return <PrayingPhase timer={timer} partner={partner} onEnd={() => setPhase('blessing')} />;
  return <BlessingPhase ours={partner?.id === null} onAgain={() => {
    setPartner(null);
    setInDanger(false);
    setIntent('');
    setPhase('intent');
  }} onDone={() => router.dismissAll()} />;
}

/* -------------------- Phase 1: write intent -------------------- */
const IntentPhase: React.FC<{
  intent: string;
  setIntent: (s: string) => void;
  onNext: () => void;
  error?: string | null;
  inDanger?: boolean;
  submitting?: boolean;
}> = ({ intent, setIntent, onNext, error, inDanger, submitting }) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
  <SafeAreaView style={styles.safe} edges={['top']}>
    <StatusBar barStyle="dark-content" />
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}>
    <ScrollView
      contentContainerStyle={{ paddingBottom: 140 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      <ScreenHeader
        title="Pray Right Now"
        subtitle="For somebody you'll never meet."
        onBack={() => router.back()}
      />
      <View style={{ paddingHorizontal: 22 }}>
        <View style={styles.howCard}>
          <SparkleIcon size={16} color={THEME.pillInk} />
          <View style={{ flex: 1 }}>
            <Text style={styles.howTitle}>HOW THIS WORKS</Text>
            <Text style={styles.howBody}>
              Write a short intention. You get somebody else’s, and pray for it for two minutes. Yours waits for the people who come after you, for up to 90 days. Nobody is told whose it is.
            </Text>
          </View>
        </View>

        <SectionLabel>What should they pray for?</SectionLabel>
        <View style={styles.intentCard}>
          <TextInput
            accessibilityLabel="What should they pray for?"
            value={intent}
            onChangeText={setIntent}
            placeholder="One or two sentences. They'll see only this — never your name."
            placeholderTextColor={THEME.muted}
            multiline
            maxLength={1000}
            style={styles.intentInput}
          />
          <View style={styles.intentFoot}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <ShieldIcon size={11} color={THEME.muted} />
              <Text style={styles.intentFootText}>Never shown with your name</Text>
            </View>
            <Text style={styles.intentFootText}>{intent.length}/1000</Text>
          </View>
        </View>

        {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.intentError}>{error}</Text> : null}
        {inDanger && error ? <CrisisHelp style={{ marginTop: 14 }} /> : null}
        {/* Your companion dozes on the button, wakes when you start typing, and watches while a partner is found. */}
        <View style={{ marginTop: 76 }}>
          <PrimaryButton
            label={submitting ? '' : 'Find someone to pray for'}
            rightIcon={
              submitting ? (
                <ActivityIndicator color={THEME.accentInk} />
              ) : (
                <ArrowIcon size={16} color={THEME.accentInk} />
              )
            }
            disabled={!intent.trim() || !!submitting}
            onPress={onNext}
          />
          <View pointerEvents="box-none" style={{ position: 'absolute', right: 22, top: 4 - lyingFeetOffset(132) }}>
            <ScreenPet
              size={132}
              pose="lie"
              sleepy={!intent.trim() && !submitting}
              watching={!!submitting}
              zAt={{ x: 44, y: -8 }}
              interactive
            />
          </View>
        </View>
        <Text style={styles.endVerse}>
          &ldquo;For where two or three are gathered together in my name, there am I in the midst of them.&rdquo; — Matthew 18:20
        </Text>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>
  );
};

/* -------------------- Phase 2: searching -------------------- */
// One expanding ring; each starts 800ms after the previous so they stagger.
const SearchRipple: React.FC<{ index: number; style: StyleProp<ViewStyle> }> = ({ index, style }) => {
  const reduce = useReducedMotion();
  const v = useSharedValue(0);
  const showing = useOnShow();

  useEffect(() => {
    if (!showing) return;
    v.set(0);
    v.set(
      withDelay(
        index * 800,
        withRepeat(withTiming(1, { duration: 2400, easing: EASE_OUT }), -1),
      ),
    );
    return () => cancelAnimation(v);
  }, [v, index, showing]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(v.get(), [0, 1], [0.6, 0]),
    // Reduce Motion: the rings pulse in place instead of spreading outwards.
    transform: [{ scale: reduce ? 1 : interpolate(v.get(), [0, 1], [0.6, 1.4]) }],
  }));

  return <Animated.View style={[style, animatedStyle]} />;
};

const SearchingPhase: React.FC<{ progress: number }> = ({ progress }) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.searchRoot}>
        <View style={styles.searchRippleWrap}>
          {[0, 1, 2].map(i => (
            <SearchRipple key={i} index={i} style={styles.searchRipple} />
          ))}
          <View style={styles.searchCore}>
            <PrayingIcon size={36} color={THEME.cardDarkInk} />
          </View>
        </View>
        <Text accessibilityRole="header" style={styles.searchTitle}>
          Finding someone to <Text style={styles.searchTitleItalic}>pray for</Text>…
        </Text>
        <Text style={styles.searchBody}>
          One moment. There is always someone who could use a prayer.
        </Text>
        <View style={styles.searchTrack}>
          <View style={[styles.searchFill, { width: `${progress}%` }]} />
        </View>
      </View>
    </SafeAreaView>
  );
};

/* -------------------- Phase 3: paired exchange -------------------- */
const PairedPhase: React.FC<{ intent: string; partner: Partner; inDanger: boolean; onBegin: () => void }> = ({
  intent,
  partner,
  inDanger,
  onBegin,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [reportOpen, setReportOpen] = useState(false);
  const [reported, setReported] = useState(false);
  return (
  <SafeAreaView style={styles.safe} edges={['top']}>
    <StatusBar barStyle="dark-content" />
    <ReportSheet
      target={reportOpen && partner.id ? { type: 'pair_intent', id: partner.id } : null}
      onClose={() => {
        setReportOpen(false);
        if (reported) router.back();
      }}
      onDone={() => setReported(true)}
    />
    <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <View style={{ paddingTop: 20, paddingHorizontal: 22, alignItems: 'center' }}>
        <Pill icon={<SparkleIcon size={11} color={THEME.pillInk} />}>{partner.id ? 'Paired anonymously' : 'Nobody is waiting right now'}</Pill>
        <Text accessibilityRole="header" style={styles.pairedTitle}>This one is{'\n'}yours to carry.</Text>
        <Text style={styles.pairedSubtitle}>
          {partner.id ? 'Read their heart. Then pray for them.' : 'So here is one that we wrote, for everyone who carries something like it. Yours is waiting for the next person.'}
        </Text>
      </View>

      <View style={{ paddingHorizontal: 22, gap: 14, marginTop: 4 }}>
        {inDanger ? <CrisisHelp /> : null}
        {/* Partner card */}
        <View style={styles.partnerCard}>
          <View style={styles.partnerHead}>
            <View style={styles.partnerAvatar}>
              <UserIcon size={20} color={THEME.muted} />
            </View>
            <View>
              <Text style={styles.partnerLabel}>{partner.id ? 'SOMEBODY WROTE' : 'WRITTEN BY SAINT CENTRAL'}</Text>
            </View>
          </View>
          <Text style={styles.partnerBody}>&ldquo;{partner.body}&rdquo;</Text>
          {partner.id ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Report this intention"
              hitSlop={8}
              onPress={() => setReportOpen(true)}
              style={{ alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center', marginTop: 6 }}>
              <Text style={{ fontFamily: FONTS.body, fontSize: 12, color: THEME.muted, textDecorationLine: 'underline' }}>Report</Text>
            </Pressable>
          ) : null}
        </View>

        {/* You card */}
        <View style={styles.youCard}>
          <View style={styles.partnerHead}>
            <View style={[styles.partnerAvatar, { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
              <HeartIcon size={18} color={THEME.cardDarkInk} />
            </View>
            <View>
              <Text style={[styles.partnerLoc, { color: THEME.cardDarkInk }]}>You</Text>
              <Text style={[styles.partnerLabel, { color: 'rgba(255,255,255,0.7)' }]}>SHARED ANONYMOUSLY</Text>
            </View>
          </View>
          <Text style={[styles.partnerBody, { color: THEME.cardDarkInk }]}>&ldquo;{intent}&rdquo;</Text>
        </View>

        <PrimaryButton
          label="Begin praying — 2 min"
          rightIcon={<ArrowIcon size={16} color={THEME.accentInk} />}
          onPress={onBegin}
          style={{ marginTop: 8 }}
        />
      </View>
    </ScrollView>
  </SafeAreaView>
  );
};

/* -------------------- Phase 4: praying together -------------------- */
const PrayingPhase: React.FC<{ timer: number; partner: Partner; onEnd: () => void }> = ({
  timer,
  partner,
  onEnd,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const reduce = useReducedMotion();
  const breathe = useSharedValue(0);
  const showing = useOnShow();

  useEffect(() => {
    if (!showing) return;
    breathe.set(0);
    breathe.set(
      withRepeat(withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.ease) }), -1, true),
    );
    return () => cancelAnimation(breathe);
  }, [breathe, showing]);

  const breatheStyle = useAnimatedStyle(() => ({
    opacity: interpolate(breathe.get(), [0, 1], [0.6, 1]),
    // Reduce Motion: the glow still brightens and dims with each breath, without swelling.
    transform: [{ scale: reduce ? 1 : interpolate(breathe.get(), [0, 1], [0.85, 1.1]) }],
  }));

  const mm = String(Math.floor(timer / 60));
  const ss = String(timer % 60).padStart(2, '0');
  const pct = (1 - timer / 120) * 100;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: THEME.cardDark }]} edges={['top']}>
      <StatusBar barStyle="light-content" />
      <View style={styles.prayingRoot}>
        <Animated.View
          style={[styles.breathe, breatheStyle]}
        />
        <View style={styles.prayingTop}>
          <Pill bg="rgba(255,255,255,0.1)" fg={THEME.cardDarkInk} icon={<SparkleIcon size={11} color={THEME.cardDarkInk} />}>
            Praying for them
          </Pill>
        </View>

        <View style={styles.prayingMid}>
          <Text style={styles.breatheText}>Breathe in. Hold them up.</Text>
          <Text accessibilityRole="timer" accessibilityLabel={`${mm} minutes and ${timer % 60} seconds left`} style={styles.timerText}>
            {mm}:{ss}
          </Text>
          <View style={styles.timerTrack}>
            <View style={[styles.timerFill, { width: `${pct}%` }]} />
          </View>
          <Text style={styles.partnerSnippet}>
            &ldquo;{partner.body.length > 80 ? `${partner.body.slice(0, 80)}…` : partner.body}&rdquo;
          </Text>
        </View>

        <Pressable accessibilityRole="button" onPress={onEnd} style={styles.endEarly}>
          <Text style={styles.endEarlyText}>End early — say amen</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

/* -------------------- Phase 5: blessing -------------------- */
const BlessingPhase: React.FC<{ ours: boolean; onAgain: () => void; onDone: () => void }> = ({ ours, onAgain, onDone }) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
  <SafeAreaView style={styles.safe} edges={['top']}>
    <StatusBar barStyle="dark-content" />
    <View style={styles.blessRoot}>
      <View style={styles.blessInner}>
        <View style={styles.blessIconWrap}>
          <HeartIcon size={38} color={THEME.pillInk} filled />
        </View>
        <Squiggle color={THEME.accent} w={56} />
        <Text accessibilityRole="header" style={styles.blessTitle}>
          <Text style={styles.confirmTitleItalic}>Amen</Text>.
        </Text>
        <Text style={styles.blessBody}>
          {ours
            ? "You've held up everyone who carries something like this. Yours is waiting for the next one who comes. The Lord knows every name."
            : "You've held a stranger up. Yours is waiting for the next one who comes. The Lord knows both your names."}
        </Text>
        <Text style={styles.blessVerse}>
          &ldquo;And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.&rdquo;
        </Text>
        <Text style={[styles.blessVerse, { fontSize: 11.5, marginTop: 4 }]}>— Philippians 4:7</Text>
      </View>
      <View style={styles.blessActions}>
        <Pressable accessibilityRole="button" onPress={onAgain} style={styles.blessSecondary}>
          <Text style={{ fontFamily: FONTS.bodySemi, fontSize: 14, color: THEME.ink }}>
            Pray with another
          </Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onDone} style={styles.blessPrimary}>
          <Text style={{ fontFamily: FONTS.bodySemi, fontSize: 14, color: THEME.cardDarkInk }}>
            Return home
          </Text>
        </Pressable>
      </View>
    </View>
  </SafeAreaView>
  );
};

const makeStyles = (THEME: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  howCard: {
    backgroundColor: THEME.pillBg,
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
  },
  howTitle: {
    fontFamily: FONTS.bodySemi,
    fontSize: 11,
    letterSpacing: 1.2,
    color: THEME.pillInk,
    marginBottom: 4,
  },
  howBody: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: THEME.pillInk },
  intentCard: {
    backgroundColor: THEME.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
  },
  intentInput: {
    minHeight: 110,
    fontFamily: FONTS.display,
    fontSize: 17,
    lineHeight: 25,
    color: THEME.ink,
    textAlignVertical: 'top',
  },
  intentFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: THEME.line,
  },
  intentFootText: { fontSize: 12, color: THEME.inkSoft, fontFamily: FONTS.body },
  intentError: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: THEME.accent,
    marginTop: 18,
    textAlign: 'center',
  },
  endVerse: {
    fontFamily: FONTS.display,
    fontSize: 12.5,
    color: THEME.muted,
    textAlign: 'center',
    marginTop: 14,
  },

  /* searching */
  searchRoot: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22 },
  searchRippleWrap: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  searchRipple: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: THEME.accent,
  },
  searchCore: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: THEME.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchTitle: {
    fontFamily: FONTS.display,
    fontSize: 30,
    color: THEME.ink,
    letterSpacing: -0.3,
    marginBottom: 8,
    textAlign: 'center',
  },
  searchTitleItalic: { fontFamily: FONTS.display, color: THEME.accent },
  searchBody: {
    fontFamily: FONTS.display,
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 21,
  },
  searchTrack: {
    marginTop: 28,
    width: 200,
    height: 3,
    backgroundColor: THEME.bgSoft,
    borderRadius: 2,
    overflow: 'hidden',
  },
  searchFill: { height: '100%', backgroundColor: THEME.accent },

  /* paired */
  pairedTitle: {
    fontFamily: FONTS.display,
    fontSize: 32,
    lineHeight: 34,
    color: THEME.ink,
    textAlign: 'center',
    marginTop: 18,
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  pairedSubtitle: {
    fontFamily: FONTS.display,
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
    marginBottom: 22,
  },
  partnerCard: {
    backgroundColor: THEME.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    shadowColor: '#1F2A44',
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  youCard: { backgroundColor: THEME.cardDark, borderRadius: 22, padding: 20 },
  partnerHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  partnerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.bgSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partnerLoc: { fontFamily: FONTS.display, fontSize: 16, color: THEME.ink },
  partnerLabel: { fontFamily: FONTS.bodySemi, fontSize: 11, letterSpacing: 1.2, color: THEME.muted },
  partnerBody: {
    fontFamily: FONTS.display,
    fontSize: 18,
    lineHeight: 26,
    color: THEME.ink,
  },

  /* praying */
  prayingRoot: { flex: 1, padding: 22, paddingBottom: 40 },
  breathe: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: 280,
    height: 280,
    marginLeft: -140,
    marginTop: -154,
    borderRadius: 140,
    backgroundColor: 'rgba(229,182,151,0.20)',
  },
  prayingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prayingMid: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  breatheText: {
    fontFamily: FONTS.display,
    fontSize: 14,
    color: THEME.cardDarkInk,
    opacity: 0.75,
    marginBottom: 14,
  },
  timerText: {
    fontFamily: FONTS.display,
    fontSize: 96,
    color: THEME.cardDarkInk,
    letterSpacing: -2,
    lineHeight: 96,
  },
  timerTrack: {
    marginTop: 24,
    width: 220,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 2,
  },
  timerFill: { height: '100%', backgroundColor: THEME.accent, borderRadius: 2 },
  partnerSnippet: {
    fontFamily: FONTS.display,
    fontSize: 16,
    lineHeight: 24,
    color: THEME.cardDarkInk,
    opacity: 0.85,
    marginTop: 40,
    maxWidth: 280,
    textAlign: 'center',
  },
  endEarly: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 9999,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  endEarlyText: { fontFamily: FONTS.body, color: THEME.cardDarkInk, fontSize: 13 },

  /* blessing */
  blessRoot: { flex: 1, justifyContent: 'space-between', paddingTop: 60, paddingHorizontal: 22, paddingBottom: 24 },
  blessInner: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  blessIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: THEME.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  blessTitle: {
    fontFamily: FONTS.display,
    fontSize: 38,
    color: THEME.ink,
    marginTop: 18,
    marginBottom: 12,
    letterSpacing: -0.4,
  },
  confirmTitleItalic: { fontFamily: FONTS.display, color: THEME.ink },
  blessBody: {
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 23,
    color: THEME.inkSoft,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: 24,
  },
  blessVerse: {
    fontFamily: FONTS.display,
    fontSize: 13,
    color: THEME.muted,
    textAlign: 'center',
    maxWidth: 280,
  },
  blessActions: { flexDirection: 'row', gap: 10 },
  blessSecondary: {
    flex: 1,
    backgroundColor: THEME.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    borderRadius: 9999,
    paddingVertical: 16,
    alignItems: 'center',
  },
  blessPrimary: {
    flex: 1,
    backgroundColor: THEME.cardDark,
    borderRadius: 9999,
    paddingVertical: 16,
    alignItems: 'center',
  },
});
