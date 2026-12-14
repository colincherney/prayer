// Experiment: Letter to heaven (flag letterShare). A redesign of "Share a prayer request". You write on a sheet of
// letter paper that already begins "Dear Lord," and ends unsigned. Sending folds it into an envelope, a wax seal
// stamps it shut, and it rises out of sight while your companion watches it go.
// It sends exactly what the current screen sends (the submit-prayer edge function, same moderation and crisis help).

import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import {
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
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { mixColors, useTheme } from '@/components/saint/theme';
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

type Stage = 'write' | 'sealing' | 'sent';

/** The envelope, drawn at its final size. The flap is drawn closed. */
function Envelope({ w, paper, ink, seal }: { w: number; paper: string; ink: string; seal: string }) {
  const h = w * 0.62;
  return (
    <Svg width={w} height={h}>
      <Rect x={1} y={1} width={w - 2} height={h - 2} rx={6} fill={paper} stroke={ink} strokeOpacity={0.18} />
      <Path d={`M1 ${h - 1} L${w / 2} ${h * 0.5} L${w - 1} ${h - 1}`} fill="none" stroke={ink} strokeOpacity={0.14} />
      <Path d={`M1 1 L${w / 2} ${h * 0.56} L${w - 1} 1 Z`} fill={mixColors(paper, ink, 0.06)} stroke={ink} strokeOpacity={0.18} />
    </Svg>
  );
}

function WaxSeal({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Path
        d="M20 2 C25 3 27 1 30 4 C33 7 36 7 37 11 C38 15 40 17 38 21 C36 25 38 28 35 31 C32 34 31 37 27 38 C23 39 21 40 17 38 C13 36 10 38 7 35 C4 32 2 30 2 26 C2 22 0 19 2 15 C4 11 3 8 6 5 C9 2 12 3 15 2 C17 1 18 2 20 2 Z"
        fill={color}
      />
      <Circle cx={20} cy={20} r={12} fill="none" stroke="#000" strokeOpacity={0.18} strokeWidth={1.4} />
      {/* a small cross pressed into the wax */}
      <Path d="M20 13 V27 M14.5 18 H25.5" stroke="#000" strokeOpacity={0.28} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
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

  // 0 = the open letter, 1 = folded into the envelope; then the seal stamps and it all lifts away.
  const fold = useSharedValue(0);
  const seal = useSharedValue(0);
  const lift = useSharedValue(0);

  const paper = theme.isDark ? '#EFE6D2' : '#FFFBF2';
  const paperInk = '#2B2433';
  const sealColor = '#9E2B25';
  const sheetW = Math.min(W - 36, 420);
  const envW = sheetW * 0.78;

  const letterStyle = useAnimatedStyle(() => ({
    opacity: 1 - fold.get(),
    transform: [{ translateY: fold.get() * 60 }, { scaleY: 1 - fold.get() * 0.55 }, { scaleX: 1 - fold.get() * 0.2 }],
  }));
  const envStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, fold.get() * 1.6) * (1 - lift.get() * 0.9),
    transform: [
      { translateY: -lift.get() * (H * 0.75) },
      { rotate: `${lift.get() * -7}deg` },
      { scale: 0.9 + fold.get() * 0.1 - lift.get() * 0.35 },
    ],
  }));
  const sealStyle = useAnimatedStyle(() => ({
    opacity: seal.get() > 0 ? 1 : 0,
    transform: [{ scale: seal.get() === 0 ? 1.8 : 2.2 - seal.get() * 1.2 }],
  }));

  const animateSend = () =>
    new Promise<void>(resolve => {
      if (reduced) {
        fold.set(1);
        seal.set(1);
        lift.set(1);
        setTimeout(resolve, 400);
        return;
      }
      fold.set(withTiming(1, { duration: 520, easing: Easing.inOut(Easing.cubic) }));
      seal.set(withDelay(620, withSpring(1, { damping: 9, stiffness: 260, mass: 0.6 })));
      setTimeout(() => authHaptic('press'), 700);
      lift.set(withDelay(1500, withTiming(1, { duration: 1100, easing: Easing.in(Easing.quad) })));
      setTimeout(resolve, 2650);
    });

  const unfold = () => {
    lift.set(0);
    seal.set(0);
    fold.set(withTiming(0, { duration: 380, easing: Easing.out(Easing.cubic) }));
  };

  const send = async () => {
    const body = text.trim();
    if (!body || stage !== 'write') return;
    setError(null);
    setStage('sealing');

    if (toGod) {
      await animateSend();
      prayerHaptic();
      setStage('sent');
      return;
    }
    if (!session) {
      setStage('write');
      setError('You need to be signed in to share a prayer.');
      return;
    }
    const title = body.split('\n')[0].slice(0, 80);
    const [result] = await Promise.all([
      supabase.functions.invoke('submit-prayer', {
        body: { body, title, category: TOPIC_LABEL[topic], group_id: groupId ?? null },
      }),
      // The letter folds and seals while it sends; it only lifts away once the server has said yes.
      new Promise<void>(resolve => {
        fold.set(withTiming(1, { duration: reduced ? 0 : 520, easing: Easing.inOut(Easing.cubic) }));
        seal.set(withDelay(reduced ? 0 : 620, withSpring(1, { damping: 9, stiffness: 260, mass: 0.6 })));
        setTimeout(() => authHaptic('press'), 700);
        setTimeout(resolve, reduced ? 0 : 1300);
      }),
    ]);
    const { data, error: e } = result;
    if (e || data?.ok === false) {
      authHaptic('error');
      unfold();
      setStage('write');
      setError(
        data?.reason === 'moderation_blocked'
          ? 'This prayer doesn’t fit our community guidelines. To keep everyone anonymous, avoid people’s names. Try "my friend" or "my brother" instead.'
          : e?.message ?? 'Something went wrong. Please try again.',
      );
      return;
    }
    setSensitive(typeof data?.sensitive === 'string' ? data.sensitive : null);
    lift.set(withTiming(1, { duration: reduced ? 0 : 1100, easing: Easing.in(Easing.quad) }));
    await new Promise(r => setTimeout(r, reduced ? 200 : 1150));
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
            <Text style={[styles.sentTitle, { color: theme.ink }]}>Sent.</Text>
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
              <Text style={[styles.crisisTitle, { color: theme.ink }]}>You are not alone.</Text>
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
  const lines = Math.max(5, Math.ceil(inputH / RULE));

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.bg }}>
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

        <View style={{ alignItems: 'center', marginTop: 22, minHeight: RULE * lines + 150 }}>
          {/* the envelope sits behind the letter, waiting */}
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 70, alignItems: 'center' }, envStyle]}>
            <Envelope w={envW} paper={paper} ink={paperInk} seal={sealColor} />
            <Animated.View style={[{ position: 'absolute', top: envW * 0.62 * 0.56 - 22 }, sealStyle]}>
              <WaxSeal size={44} color={sealColor} />
            </Animated.View>
          </Animated.View>

          <Animated.View style={[styles.sheet, { width: sheetW, backgroundColor: paper }, letterStyle]}>
            <Text style={[styles.dear, { color: paperInk }]}>Dear Lord,</Text>
            <View>
              <Svg width={sheetW - 48} height={RULE * lines} style={StyleSheet.absoluteFill} pointerEvents="none">
                {Array.from({ length: lines }, (_, i) => (
                  <Line key={i} x1={0} x2={sheetW - 48} y1={(i + 1) * RULE - 4} y2={(i + 1) * RULE - 4} stroke={paperInk} strokeOpacity={0.12} />
                ))}
              </Svg>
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
                style={[styles.input, { color: paperInk, minHeight: RULE * lines }]}
              />
            </View>
            <Text style={[styles.signoff, { color: paperInk }]}>Amen.</Text>
            <Text style={[styles.unsigned, { color: 'rgba(43,36,51,0.45)' }]}>Unsigned, always.</Text>
          </Animated.View>
        </View>

        {!sealing ? (
          <Animated.View entering={FadeInDown.duration(260)} style={{ paddingHorizontal: 22, gap: 18 }}>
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
            {error ? <Text style={[styles.error, { color: '#B4442E' }]}>{error}</Text> : null}
            <PressScale
              haptic={null}
              accessibilityRole="button"
              disabled={!text.trim()}
              onPress={send}
              style={[styles.send, { backgroundColor: theme.accent, opacity: text.trim() ? 1 : 0.45 }]}>
              <Text style={[styles.sendText, { color: theme.accentInk }]}>Seal and send</Text>
            </PressScale>
          </Animated.View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  to: { fontFamily: LF.semi, fontSize: 14 },
  sheet: {
    borderRadius: 6,
    paddingHorizontal: 24,
    paddingTop: 26,
    paddingBottom: 22,
    shadowColor: '#2B2433',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  dear: { fontFamily: LF.semi, fontSize: 24, marginBottom: 10 },
  input: { fontFamily: LF.medium, fontSize: 18, lineHeight: RULE, paddingTop: 0, paddingBottom: 0, textAlignVertical: 'top' },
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
