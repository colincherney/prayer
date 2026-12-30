// Experiment: Letter to heaven (flag letterShare). A redesign of "Share a prayer request". You write on a sheet of
// letter paper that already begins "Dear Lord," and ends unsigned. Sending folds the sheet in three (the bottom third
// up, the top third down over it), slides it into an envelope, closes the flap, stamps a wax seal on it, and lets it
// rise out of sight while your companion watches it go.
// It sends exactly what the current screen sends (the submit-prayer edge function, same moderation and crisis help).
// Where everything sits while it folds, and when, is in src/experiments/letter/fold.ts.

import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line } from 'react-native-svg';

import { ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { EnvelopeBack, EnvelopeFlap, EnvelopeFront, WaxSeal } from '@/experiments/letter/art';
import { type Box, FOLD, stageFor } from '@/experiments/letter/fold';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { useAuth } from '@/lib/auth';
import { router } from '@/lib/nav';
import { usePetChoice } from '@/lib/pet';
import { supabase } from '@/lib/supabase';

const TOPICS = ['family', 'health', 'work', 'grief', 'gratitude', 'faith', 'relationships', 'something else'] as const;
const TOPIC_LABEL: Record<(typeof TOPICS)[number], string> = {
  family: 'Family', health: 'Health', work: 'Work', grief: 'Grief', gratitude: 'Gratitude', faith: 'Faith',
  relationships: 'Relationships', 'something else': 'Other',
};
const RULE = 30;
const PAPER_INK = '#2B2433';
const SEAL = '#9E2B25';
const SEAL_SIZE = 44;

type Stage = 'write' | 'sealing' | 'sent';

/** The sheet of letter paper. The words go in as children: the box you type in, or a still copy of it for folding. */
function LetterPaper({ w, lines, paper, children }: { w: number; lines: number; paper: string; children: React.ReactNode }) {
  return (
    <View style={[styles.sheet, { width: w, backgroundColor: paper }]}>
      <Text style={[styles.dear, { color: PAPER_INK }]}>Dear Lord,</Text>
      <View>
        <Svg width={w - 48} height={RULE * lines} style={StyleSheet.absoluteFill} pointerEvents="none">
          {Array.from({ length: lines }, (_, i) => (
            <Line key={i} x1={0} x2={w - 48} y1={(i + 1) * RULE - 4} y2={(i + 1) * RULE - 4} stroke={PAPER_INK} strokeOpacity={0.12} />
          ))}
        </Svg>
        {children}
      </View>
      <Text style={[styles.signoff, { color: PAPER_INK }]}>Amen.</Text>
      <Text style={[styles.unsigned, { color: 'rgba(43,36,51,0.45)' }]}>Unsigned, always.</Text>
    </View>
  );
}

/** One third of the letter: a window `panel` tall onto the whole sheet. */
function Third({ index, box, panel, children }: { index: number; box: Box; panel: number; children: React.ReactNode }) {
  return (
    <View style={{ width: box.w, height: panel, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: 0, top: -index * panel, width: box.w, height: box.h }}>{children}</View>
    </View>
  );
}

export default function LetterShare() {
  const fonts = useLabFonts();
  const { theme } = useTheme();
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { name: petName } = usePetChoice();
  const { groupId, groupName } = useLocalSearchParams<{ groupId?: string; groupName?: string }>();

  const [text, setText] = useState('');
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('family');
  const [toGod, setToGod] = useState(false);
  const [stage, setStage] = useState<Stage>('write');
  const [error, setError] = useState<string | null>(null);
  const [sensitive, setSensitive] = useState<string | null>(null);
  const [inputH, setInputH] = useState(RULE * 5);
  // Where the sheet was on the screen when "Seal and send" was pressed. While this is set, a still copy of the letter
  // takes its place and does the folding.
  const [origin, setOrigin] = useState<Box | null>(null);

  const sheetRef = useRef<React.ComponentRef<typeof View>>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // Each runs 0 to 1: the letter comes to the middle, its bottom third folds up, its top third folds down, the
  // envelope arrives, the letter slides in, the flap closes, the seal lands, and it all lifts away.
  const arrive = useSharedValue(0);
  const lower = useSharedValue(0);
  const upper = useSharedValue(0);
  const envIn = useSharedValue(0);
  const tuck = useSharedValue(0);
  const flap = useSharedValue(0);
  const seal = useSharedValue(0);
  const lift = useSharedValue(0);
  const veil = useSharedValue(1);

  const paper = theme.isDark ? '#EFE6D2' : '#FFFBF2';
  const paperBack = theme.isDark ? '#E6DCC6' : '#F7F0E2';
  const sheetW = Math.min(W - 36, 420);
  const lines = Math.max(5, Math.ceil(inputH / RULE));

  const box: Box = origin ?? { x: (W - sheetW) / 2, y: insets.top + 74, w: sheetW, h: RULE * lines + 150 };
  const geo = stageFor(W, H, insets.top, box);
  const { panel, scale, restX, restY, tuckY } = geo;
  const fromX = box.x + box.w / 2;
  const fromY = box.y + box.h / 2;

  const veilStyle = useAnimatedStyle(() => ({ opacity: veil.get() }));
  const groundStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, arrive.get() * 1.6) }));
  const petStyle = useAnimatedStyle(() => ({ opacity: arrive.get() }));
  const carrierStyle = useAnimatedStyle(() => {
    const l = lift.get();
    if (reduced) return { opacity: 1 - l };
    return { opacity: 1 - l * 0.9, transform: [{ translateY: -l * H * 0.8 }, { rotate: `${l * -7}deg` }, { scale: 1 - l * 0.35 }] };
  });
  const letterStyle = useAnimatedStyle(() => {
    const a = arrive.get();
    const cx = fromX + (restX - fromX) * a;
    const cy = fromY + (restY - fromY) * a + (tuckY - restY) * tuck.get();
    return { transform: [{ translateX: cx - box.w / 2 }, { translateY: cy - box.h / 2 }, { scale: 1 + (scale - 1) * a }] };
  });
  const shadowStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, arrive.get() * 1.4) }));
  const lowerStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 1200 }, { rotateX: `${lower.get() * 180}deg` }] }));
  const lowerFront = useAnimatedStyle(() => ({ opacity: lower.get() < 0.5 ? 1 : 0 }));
  const lowerBack = useAnimatedStyle(() => ({ opacity: lower.get() < 0.5 ? 0 : 1 }));
  const lowerShade = useAnimatedStyle(() => ({ opacity: Math.sin(Math.min(1, Math.max(0, lower.get())) * Math.PI) * 0.16 }));
  const upperStyle = useAnimatedStyle(() => ({ transform: [{ perspective: 1200 }, { rotateX: `${-upper.get() * 180}deg` }] }));
  const upperFront = useAnimatedStyle(() => ({ opacity: upper.get() < 0.5 ? 1 : 0 }));
  const upperBack = useAnimatedStyle(() => ({ opacity: upper.get() < 0.5 ? 0 : 1 }));
  const upperShade = useAnimatedStyle(() => ({ opacity: Math.sin(Math.min(1, Math.max(0, upper.get())) * Math.PI) * 0.16 }));
  const envStyle = useAnimatedStyle(() => ({ opacity: envIn.get(), transform: [{ translateY: (1 - envIn.get()) * 22 }] }));
  // The flap is two pictures on one hinge: its inside, behind the letter, while it stands open, and its outside, in
  // front of everything, once it is past upright on the way down.
  const flapOpenStyle = useAnimatedStyle(() => {
    const angle = (1 - flap.get()) * 180;
    return { opacity: angle >= 90 ? envIn.get() : 0, transform: [{ perspective: 1200 }, { translateY: (1 - envIn.get()) * 22 }, { rotateX: `${angle}deg` }] };
  });
  const flapShutStyle = useAnimatedStyle(() => {
    const angle = (1 - flap.get()) * 180;
    return { opacity: angle < 90 ? 1 : 0, transform: [{ perspective: 1200 }, { rotateX: `${angle}deg` }] };
  });
  const sealStyle = useAnimatedStyle(() => ({
    opacity: seal.get() > 0 ? 1 : 0,
    transform: [{ scale: seal.get() === 0 ? 1.8 : 2.2 - seal.get() * 1.2 }],
  }));

  /** Where the sheet is on the screen right now. */
  const measure = () =>
    new Promise<Box>(resolve => {
      const fallback: Box = { x: (W - sheetW) / 2, y: insets.top + 74, w: sheetW, h: RULE * lines + 150 };
      const node = sheetRef.current;
      if (!node) {
        resolve(fallback);
        return;
      }
      node.measureInWindow((x, y, w, h) => resolve(w > 0 && h > 0 ? { x, y, w, h } : fallback));
    });

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (ms: number, f: () => void) => {
    timers.current.push(setTimeout(() => alive.current && f(), ms));
  };

  /** Folds the letter, puts it in the envelope and seals it. Done when the seal has set. */
  const foldAndSeal = () =>
    new Promise<void>(resolve => {
      for (const v of [arrive, lower, upper, envIn, tuck, flap, seal, lift]) v.set(0);
      veil.set(1);
      if (reduced) {
        arrive.set(withTiming(1, { duration: 200 }));
        for (const v of [lower, upper, envIn, tuck, flap, seal]) v.set(1);
        later(500, resolve);
        return;
      }
      const ease = Easing.inOut(Easing.cubic);
      arrive.set(withTiming(1, { duration: FOLD.arrive, easing: ease }));
      lower.set(withDelay(FOLD.lower[0], withTiming(1, { duration: FOLD.lower[1], easing: ease })));
      upper.set(withDelay(FOLD.upper[0], withTiming(1, { duration: FOLD.upper[1], easing: ease })));
      envIn.set(withDelay(FOLD.envelope[0], withTiming(1, { duration: FOLD.envelope[1], easing: Easing.out(Easing.cubic) })));
      tuck.set(withDelay(FOLD.tuck[0], withTiming(1, { duration: FOLD.tuck[1], easing: ease })));
      flap.set(withDelay(FOLD.flap[0], withTiming(1, { duration: FOLD.flap[1], easing: ease })));
      seal.set(withDelay(FOLD.seal, withSpring(1, { damping: 9, stiffness: 260, mass: 0.6 })));
      later(FOLD.lower[0] + FOLD.lower[1], softHaptic);
      later(FOLD.upper[0] + FOLD.upper[1], softHaptic);
      later(FOLD.flap[0] + FOLD.flap[1], softHaptic);
      later(FOLD.seal + 80, () => authHaptic('press'));
      setTimeout(resolve, FOLD.sealed);
    });

  const riseAway = () =>
    new Promise<void>(resolve => {
      const ms = reduced ? 300 : FOLD.lift;
      lift.set(withTiming(1, { duration: ms, easing: Easing.in(Easing.quad) }));
      setTimeout(resolve, ms + 50);
    });

  /** The letter could not be sent: the folding fades out and the sheet is back as it was, words and all. */
  const backToWriting = (message: string) => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    authHaptic('error');
    setError(message);
    veil.set(withTiming(0, { duration: 260 }));
    setTimeout(() => {
      setOrigin(null);
      setStage('write');
    }, 280);
  };

  const send = async () => {
    const body = text.trim();
    if (!body || stage !== 'write') return;
    if (!toGod && !session) {
      setError('You need to be signed in to share a prayer.');
      return;
    }
    setError(null);
    setStage('sealing');
    Keyboard.dismiss();
    AccessibilityInfo.announceForAccessibility('Sealing your letter.');
    setOrigin(await measure());

    if (toGod) {
      await foldAndSeal();
      await riseAway();
      prayerHaptic();
      setStage('sent');
      return;
    }
    const title = body.split('\n')[0].slice(0, 80);
    // The letter folds and seals while it sends. If the server says no, the folding stops there and then; it only
    // lifts away once the server has said yes.
    const folding = foldAndSeal();
    const { data, error: e } = await supabase.functions.invoke('submit-prayer', {
      body: { body, title, category: TOPIC_LABEL[topic], group_id: groupId ?? null },
    });
    if (e || data?.ok === false) {
      backToWriting(
        data?.reason === 'moderation_blocked'
          ? 'This prayer doesn’t fit our community guidelines. To keep everyone anonymous, avoid people’s names. Try "my friend" or "my brother" instead.'
          : e?.message ?? 'Something went wrong. Please try again.',
      );
      return;
    }
    setSensitive(typeof data?.sensitive === 'string' ? data.sensitive : null);
    await folding;
    await riseAway();
    prayerHaptic();
    setStage('sent');
  };

  if (!fonts) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;

  if (stage === 'sent') {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 26, justifyContent: 'center' }}>
          <Animated.View entering={FadeIn.duration(500)} style={{ alignItems: 'center' }}>
            <ScreenPet size={110} hop={1} watching interactive />
            <Text accessibilityRole="header" style={[styles.sentTitle, { color: theme.ink }]}>Sent.</Text>
            <Text style={[styles.sentBody, { color: theme.inkSoft }]}>
              {toGod
                ? 'Sealed and offered up. It stays between you and God.'
                : groupId
                  ? `It’s with ${groupName ?? 'your group'} now. They’ll pray for it without ever knowing it’s you.`
                  : 'It’s with the community now. People you’ll never meet will pray for it.'}
            </Text>
            <Text style={[styles.sentBody, { color: theme.muted, marginTop: 10 }]}>{petName} watched it all the way up.</Text>
          </Animated.View>
          {sensitive === 'self-harm' ? (
            <View style={[styles.crisis, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Text accessibilityRole="header" style={[styles.crisisTitle, { color: theme.ink }]}>You are not alone.</Text>
              <Text style={[styles.sentBody, { color: theme.inkSoft, textAlign: 'left' }]}>
                What you wrote sounds heavy. If you want to talk to someone right now, you don{'’'}t have to wait.
              </Text>
              <PressScale accessibilityRole="button" onPress={() => Linking.openURL('tel:988')} style={[styles.crisisBtn, { borderColor: theme.line }]}>
                <Text style={[styles.crisisBtnText, { color: theme.ink }]}>Call 988, Suicide & Crisis Lifeline</Text>
              </PressScale>
              <PressScale accessibilityRole="button" onPress={() => Linking.openURL('sms:741741?body=HOME')} style={[styles.crisisBtn, { borderColor: theme.line }]}>
                <Text style={[styles.crisisBtnText, { color: theme.ink }]}>Text HOME to 741741</Text>
              </PressScale>
            </View>
          ) : null}
        </ScrollView>
        <PressScale accessibilityRole="button" onPress={() => router.dismissAll()} style={[styles.send, { backgroundColor: theme.cardDark, marginHorizontal: 22 }]}>
          <Text style={[styles.sendText, { color: theme.cardDarkInk }]}>Return home</Text>
        </PressScale>
      </View>
    );
  }

  const sealing = stage === 'sealing';
  // The letter as it stood when it was sent, for folding. It is laid out exactly like the sheet you typed on.
  const copy = (
    <LetterPaper w={box.w} lines={lines} paper={paper}>
      <Text style={[styles.input, { color: PAPER_INK, minHeight: RULE * lines }]}>{text}</Text>
    </LetterPaper>
  );
  const face = StyleSheet.absoluteFill;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          scrollEnabled={!sealing}
          contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 30 }}>
          <View style={{ paddingHorizontal: 22, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <BackButton />
            <Text style={[styles.to, { color: theme.inkSoft }]}>
              {toGod ? 'Just to God' : groupId ? `To ${groupName ?? 'your group'}` : 'To the community'}
            </Text>
          </View>

          <View style={{ alignItems: 'center', marginTop: 22, marginBottom: 26 }}>
            <View ref={sheetRef} collapsable={false} style={[styles.sheetShadow, { backgroundColor: paper, opacity: origin ? 0 : 1 }]}>
              <LetterPaper w={sheetW} lines={lines} paper={paper}>
                <TextInput
                  accessibilityLabel="Your prayer"
                  value={text}
                  onChangeText={setText}
                  editable={!sealing}
                  multiline
                  maxLength={1000}
                  scrollEnabled={false}
                  placeholder="Write it the way you'd say it. No names needed."
                  placeholderTextColor="rgba(43,36,51,0.35)"
                  onContentSizeChange={e => setInputH(e.nativeEvent.contentSize.height)}
                  style={[styles.input, { color: PAPER_INK, minHeight: RULE * lines }]}
                />
              </LetterPaper>
            </View>
          </View>

          <View style={{ paddingHorizontal: 22, gap: 18 }}>
            <View>
              <Text style={[styles.label, { color: theme.muted }]}>It{'’'}s about</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 18, paddingVertical: 6 }}>
                {TOPICS.map(t => {
                  const on = topic === t;
                  return (
                    <PressScale key={t} haptic="select" accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setTopic(t)}>
                      <Text style={[styles.topic, { color: on ? theme.ink : theme.muted }]}>{t}</Text>
                      <View style={{ height: 2, borderRadius: 1, marginTop: 3, backgroundColor: on ? theme.accent : 'transparent' }} />
                    </PressScale>
                  );
                })}
              </ScrollView>
            </View>
            <View style={styles.row}>
              {[false, true].map(g => {
                const on = toGod === g;
                return (
                  <PressScale
                    key={String(g)}
                    haptic="select"
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    onPress={() => setToGod(g)}
                    style={[styles.where, { borderColor: on ? theme.accent : theme.line, backgroundColor: on ? theme.surface : 'transparent' }]}>
                    <Text style={[styles.whereTitle, { color: theme.ink }]}>
                      {g ? 'Just to God' : groupId ? groupName ?? 'Your group' : 'The community'}
                    </Text>
                    <Text style={[styles.whereSub, { color: theme.inkSoft }]}>
                      {g ? 'Sealed. No one else reads it.' : 'Others pray for it, never knowing it’s you.'}
                    </Text>
                  </PressScale>
                );
              })}
            </View>
            {error ? (
              <Text accessibilityLiveRegion="polite" style={[styles.error, { color: '#B4442E' }]}>
                {error}
              </Text>
            ) : null}
            <PressScale
              haptic={null}
              accessibilityRole="button"
              disabled={!text.trim() || sealing}
              onPress={send}
              style={[styles.send, { backgroundColor: theme.accent, opacity: text.trim() ? 1 : 0.45 }]}>
              <Text style={[styles.sendText, { color: theme.accentInk }]}>Seal and send</Text>
            </PressScale>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {origin ? (
        <Animated.View accessibilityViewIsModal style={[StyleSheet.absoluteFill, veilStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg }, groundStyle]} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: W / 2 - 132, bottom: insets.bottom + 26 }, petStyle]}>
            <ScreenPet size={84} watching />
          </Animated.View>

          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: `${W / 2}px ${geo.envTop + geo.envH / 2}px` }, carrierStyle]}>
            <Animated.View style={[{ position: 'absolute', left: geo.envLeft, top: geo.envTop }, envStyle]}>
              <EnvelopeBack w={geo.envW} />
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', left: geo.envLeft, top: geo.envTop, width: geo.envW, height: geo.flapH, transformOrigin: 'top' }, flapOpenStyle]}>
              <EnvelopeFlap w={geo.envW} inside />
            </Animated.View>

            <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: box.w, height: box.h }, letterStyle]}>
              <Animated.View style={[face, styles.sheetShadowOnly, { backgroundColor: paper }, shadowStyle]} />
              <View style={{ position: 'absolute', left: 0, top: panel }}>
                <Third index={1} box={box} panel={panel}>
                  {copy}
                </Third>
              </View>
              <Animated.View style={[{ position: 'absolute', left: 0, top: panel * 2, width: box.w, height: panel, transformOrigin: 'top' }, lowerStyle]}>
                <Animated.View style={[face, lowerFront]}>
                  <Third index={2} box={box} panel={panel}>
                    {copy}
                  </Third>
                </Animated.View>
                <Animated.View style={[face, { backgroundColor: paperBack, borderBottomLeftRadius: 6, borderBottomRightRadius: 6 }, lowerBack]} />
                <Animated.View style={[face, { backgroundColor: PAPER_INK }, lowerShade]} />
              </Animated.View>
              <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: box.w, height: panel, transformOrigin: 'bottom' }, upperStyle]}>
                <Animated.View style={[face, upperFront]}>
                  <Third index={0} box={box} panel={panel}>
                    {copy}
                  </Third>
                </Animated.View>
                <Animated.View style={[face, { backgroundColor: paperBack, borderTopLeftRadius: 6, borderTopRightRadius: 6 }, upperBack]}>
                  <View style={styles.crease} />
                </Animated.View>
                <Animated.View style={[face, { backgroundColor: PAPER_INK }, upperShade]} />
              </Animated.View>
            </Animated.View>

            <Animated.View style={[{ position: 'absolute', left: geo.envLeft, top: geo.envTop }, envStyle]}>
              <EnvelopeFront w={geo.envW} />
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', left: geo.envLeft, top: geo.envTop, width: geo.envW, height: geo.flapH, transformOrigin: 'top' }, flapShutStyle]}>
              <EnvelopeFlap w={geo.envW} />
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', left: W / 2 - SEAL_SIZE / 2, top: geo.envTop + geo.flapH - SEAL_SIZE * 0.6 }, sealStyle]}>
              <WaxSeal size={SEAL_SIZE} color={SEAL} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  to: { fontFamily: LF.semi, fontSize: 14 },
  sheet: { borderRadius: 6, paddingHorizontal: 24, paddingTop: 26, paddingBottom: 22 },
  sheetShadow: {
    borderRadius: 6,
    shadowColor: '#2B2433',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  // The same shadow without Android's elevation, which would lift it above the folding thirds.
  sheetShadowOnly: { borderRadius: 6, shadowColor: '#2B2433', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  crease: { position: 'absolute', left: 0, right: 0, top: 0, height: 1.5, backgroundColor: 'rgba(43,36,51,0.1)' },
  dear: { fontFamily: LF.semi, fontSize: 24, marginBottom: 10 },
  input: { fontFamily: LF.medium, fontSize: 18, lineHeight: RULE, paddingTop: 0, paddingBottom: 0, paddingLeft: 0, paddingRight: 0, textAlignVertical: 'top' },
  signoff: { fontFamily: LF.semi, fontSize: 20, marginTop: 14, textAlign: 'right' },
  unsigned: { fontFamily: LF.medium, fontSize: 12.5, textAlign: 'right', marginTop: 2 },
  label: { fontFamily: LF.semi, fontSize: 13, letterSpacing: 0.4 },
  topic: { fontFamily: LF.semi, fontSize: 17 },
  row: { flexDirection: 'row', gap: 10 },
  where: { flex: 1, borderWidth: 1, borderRadius: 18, padding: 14, gap: 4 },
  whereTitle: { fontFamily: LF.semi, fontSize: 15.5 },
  whereSub: { fontFamily: LF.medium, fontSize: 12.5, lineHeight: 17 },
  error: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20 },
  send: { borderRadius: 999, paddingVertical: 17, alignItems: 'center' },
  sendText: { fontFamily: LF.semi, fontSize: 16 },
  sentTitle: { fontFamily: LF.bold, fontSize: 40, marginTop: 16 },
  sentBody: { fontFamily: LF.medium, fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 8 },
  crisis: { marginTop: 26, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 8 },
  crisisTitle: { fontFamily: LF.semi, fontSize: 19 },
  crisisBtn: { borderWidth: 1, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14 },
  crisisBtnText: { fontFamily: LF.semi, fontSize: 14.5 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
