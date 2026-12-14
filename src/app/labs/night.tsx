// Experiment: Night prayer (flag nightPrayer). A short examen at bedtime in a dim room with your companion. Five
// steps: be still, give thanks, notice, let go, rest. At the end you switch off the lamp and the room goes dark while
// your companion falls asleep. A row of moons counts the nights you've prayed this month. All kept on this phone.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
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
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { intentInSentence, intentOn, MORNING_KEY, readMornings } from '@/experiments/morning/offering';
import { parseSaved, savedDays } from '@/experiments/saved';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { localDay } from '@/lib/quests';

const ROOM = '#16131F';
const CREAM = '#F3E7D0';
const CREAM_SOFT = 'rgba(243,231,208,0.66)';
const LAMP = '#F6C46E';
const KEY = 'saint.labs.night';

type Step = { id: string; title: string; prompt: string; input?: string };
const STEPS: Step[] = [
  { id: 'still', title: 'Be still', prompt: 'Let the day settle. Breathe slowly three times. God is here, in this room, with you.' },
  { id: 'thanks', title: 'Give thanks', prompt: 'What was good today, even something small?', input: 'Today I’m glad for…' },
  { id: 'notice', title: 'Notice', prompt: 'Where did you feel close to God today? Where did you feel far away?', input: 'A moment I noticed…' },
  { id: 'release', title: 'Let go', prompt: 'Is there anything you’re still carrying? Name it, then set it down. It doesn’t have to come to bed with you.', input: 'I’m setting down…' },
  { id: 'rest', title: 'Rest', prompt: '“I will both lay me down in peace, and sleep: for thou, LORD, only makest me dwell in safety.” Psalm 4:8' },
];

function Room({ w, h, lampOn }: { w: number; h: number; lampOn: boolean }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id="lampGlow" cx="78%" cy="58%" r="55%">
          <Stop offset="0" stopColor={LAMP} stopOpacity={lampOn ? 0.28 : 0} />
          <Stop offset="1" stopColor={LAMP} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#C9D6F2" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#C9D6F2" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={w} height={h} fill={ROOM} />
      {/* a small window with the moon */}
      <Circle cx={w * 0.24} cy={h * 0.2} r={70} fill="url(#moonGlow)" />
      <Rect x={w * 0.24 - 46} y={h * 0.2 - 56} width={92} height={112} rx={46} fill="#1F2742" stroke="#0E0B14" strokeWidth={5} />
      <Path d={`M${w * 0.24} ${h * 0.2 - 54} V${h * 0.2 + 56} M${w * 0.24 - 46} ${h * 0.2 + 6} H${w * 0.24 + 46}`} stroke="#0E0B14" strokeWidth={4} />
      <Circle cx={w * 0.24 + 16} cy={h * 0.2 - 22} r={11} fill="#E9EEF8" />
      <Circle cx={w * 0.24 + 21} cy={h * 0.2 - 26} r={10} fill="#1F2742" />
      <Rect width={w} height={h} fill="url(#lampGlow)" />
      {/* floorboards */}
      <Rect x={0} y={h * 0.62} width={w} height={h * 0.38} fill="#1C1724" />
      {Array.from({ length: 6 }, (_, i) => (
        <Rect key={i} x={0} y={h * 0.62 + i * 22} width={w} height={1} fill="#fff" opacity={0.03} />
      ))}
    </Svg>
  );
}

function Lamp({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <PressScale accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel="The lamp" onPress={onPress} haptic={null}>
      <Svg width={70} height={110} viewBox="0 0 70 110">
        {on ? <Circle cx={35} cy={30} r={34} fill={LAMP} opacity={0.18} /> : null}
        <Path d="M14 42 L24 10 H46 L56 42 Z" fill={on ? '#F2D9A5' : '#4A4152'} />
        <Path d="M33 42 V92 M22 94 H48" stroke="#5B4A3E" strokeWidth={5} strokeLinecap="round" />
        {on ? <Circle cx={35} cy={36} r={6} fill="#FFF4D6" /> : null}
      </Svg>
    </PressScale>
  );
}

function Moons({ nights, now }: { nights: string[]; now: Date }) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const prefix = localDay(now).slice(0, 8);
  const have = new Set(nights.filter(n => n.startsWith(prefix)).map(n => Number(n.slice(8))));
  return (
    <View style={styles.moons} accessible accessibilityLabel={`${have.size} nights prayed this month`}>
      {Array.from({ length: daysInMonth }, (_, i) => {
        const on = have.has(i + 1);
        return (
          <Svg key={i} width={9} height={9} viewBox="0 0 10 10">
            <Circle cx={5} cy={5} r={4} fill={on ? '#E9EEF8' : 'transparent'} stroke="#E9EEF8" strokeOpacity={on ? 0 : 0.25} />
          </Svg>
        );
      })}
    </View>
  );
}

export default function NightPrayer() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [step, setStep] = useState(-1);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lampOn, setLampOn] = useState(true);
  const [released, setReleased] = useState(false);
  const [nights, setNights] = useState<string[]>([]);
  const [now] = useState(() => new Date());
  // While the keyboard is up the writing needs the room; your companion and the lamp step out of the way.
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const dark = useSharedValue(0);
  const breathe = useSharedValue(0);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => setNights(savedDays(parseSaved(v)))).catch(() => {});
  }, []);

  // What this morning's offering said today was for (flag morningOffering), read back at "Notice". Today's only.
  const [morning, setMorning] = useState('');
  useEffect(() => {
    AsyncStorage.getItem(MORNING_KEY)
      .then(v => setMorning(intentInSentence(intentOn(readMornings(parseSaved(v)), localDay(now)))))
      .catch(() => {});
  }, [now]);

  useEffect(() => {
    if (step !== 0 || reduced) return;
    breathe.set(withRepeat(withSequence(
      withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: 5000, easing: Easing.inOut(Easing.sin) }),
    ), 3, false));
  }, [step, reduced, breathe]);

  const darkStyle = useAnimatedStyle(() => ({ opacity: dark.get() }));
  const breatheStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.8 + breathe.get() * 0.35 }], opacity: 0.2 + breathe.get() * 0.4 }));

  const next = () => {
    softHaptic();
    setReleased(false);
    setStep(s => Math.min(STEPS.length - 1, s + 1));
  };

  const lightsOut = () => {
    if (!lampOn) return;
    authHaptic('press');
    setLampOn(false);
    dark.set(withTiming(0.82, { duration: reduced ? 0 : 2600, easing: Easing.inOut(Easing.quad) }));
    setTimeout(() => prayerHaptic(false), 600);
    const day = localDay(now);
    if (!nights.includes(day)) {
      const n = [...nights, day].slice(-120);
      setNights(n);
      AsyncStorage.setItem(KEY, JSON.stringify(n)).catch(() => {});
    }
  };

  const s = step >= 0 ? STEPS[step] : null;
  const last = step === STEPS.length - 1;

  if (!fonts) return <View style={{ flex: 1, backgroundColor: ROOM }} />;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: ROOM }}>
      <StatusBar barStyle="light-content" />
      <Room w={W} h={H} lampOn={lampOn} />

      {/* your companion, dozing off by the lamp */}
      <View pointerEvents="box-none" style={{ position: 'absolute', right: 26, top: H * 0.62 - 96, flexDirection: 'row', alignItems: 'flex-end', gap: 6, opacity: typing ? 0 : 1 }}>
        <ScreenPet size={92} pose="lie" sleepy={!lampOn || step >= 3} warm={lampOn} interactive zAt={{ x: 60, y: -10 }} />
        <Lamp on={lampOn} onPress={last ? lightsOut : () => setLampOn(o => !o)} />
      </View>

      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 22 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <BackButton bg="rgba(243,231,208,0.08)" color={CREAM} />
          {step >= 0 ? (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {STEPS.map((_, i) => (
                <View key={i} style={{ width: 18, height: 3, borderRadius: 2, backgroundColor: i <= step ? LAMP : 'rgba(243,231,208,0.18)' }} />
              ))}
            </View>
          ) : null}
        </View>
      </View>

      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 22, paddingBottom: insets.bottom + 18 }}>
        {step === -1 ? (
          <Animated.View entering={FadeIn.duration(400)} style={{ gap: 10 }}>
            <Text accessibilityRole="header" style={styles.title}>Night prayer</Text>
            <Text style={styles.body}>Five quiet minutes before sleep. Look back over the day with God, then rest.</Text>
            <Moons nights={nights} now={now} />
            <PressScale haptic={null} accessibilityRole="button" onPress={next} style={styles.primary}>
              <Text style={styles.primaryText}>Begin</Text>
            </PressScale>
          </Animated.View>
        ) : s ? (
          <Animated.View key={s.id} entering={FadeInDown.duration(380)} exiting={FadeOut.duration(150)} style={{ gap: 12 }}>
            {s.id === 'still' ? (
              <View style={{ alignItems: 'center', marginBottom: 10 }}>
                <Animated.View style={[styles.breath, breatheStyle]} />
              </View>
            ) : null}
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.body}>{s.prompt}</Text>
            {s.id === 'notice' && morning ? <Text style={[styles.body, { color: LAMP }]}>This morning you gave the day for {morning}.</Text> : null}
            {s.input ? (
              s.id === 'release' && released ? (
                <Animated.Text entering={FadeIn.duration(600)} style={[styles.body, { color: LAMP }]}>
                  Set down. It{'’'}s in God{'’'}s hands tonight.
                </Animated.Text>
              ) : (
                <TextInput
                  value={answers[s.id] ?? ''}
                  onChangeText={t => setAnswers(a => ({ ...a, [s.id]: t }))}
                  placeholder={s.input}
                  placeholderTextColor="rgba(243,231,208,0.35)"
                  keyboardAppearance="dark"
                  multiline
                  maxLength={200}
                  style={styles.input}
                />
              )
            ) : null}
            {last ? (
              lampOn ? (
                <PressScale haptic={null} accessibilityRole="button" onPress={lightsOut} style={styles.primary}>
                  <Text style={styles.primaryText}>Turn off the lamp</Text>
                </PressScale>
              ) : (
                <Animated.Text entering={FadeIn.delay(1200).duration(900)} style={[styles.body, { textAlign: 'center' }]}>
                  Goodnight. Amen.
                </Animated.Text>
              )
            ) : s.id === 'release' && (answers.release ?? '').trim() && !released ? (
              <PressScale haptic={null} accessibilityRole="button" onPress={() => { prayerHaptic(false); setReleased(true); setAnswers(a => ({ ...a, release: '' })); }} style={styles.primary}>
                <Text style={styles.primaryText}>Set it down</Text>
              </PressScale>
            ) : (
              <PressScale haptic={null} accessibilityRole="button" onPress={next} style={styles.primary}>
                <Text style={styles.primaryText}>{s.input && !(answers[s.id] ?? '').trim() && !(s.id === 'release' && released) ? 'Skip' : 'Next'}</Text>
              </PressScale>
            )}
          </Animated.View>
        ) : null}
      </View>

      {/* the room going dark once the lamp is off; taps still reach the lamp and Back */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#05040A' }, darkStyle]} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: CREAM, letterSpacing: -0.3 },
  body: { fontFamily: LF.medium, fontSize: 17, lineHeight: 26, color: CREAM_SOFT },
  primary: { marginTop: 6, backgroundColor: 'rgba(246,196,110,0.92)', borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  primaryText: { fontFamily: LF.semi, fontSize: 16, color: ROOM },
  input: {
    minHeight: 80,
    borderRadius: 16,
    padding: 14,
    paddingTop: 14,
    backgroundColor: 'rgba(243,231,208,0.06)',
    color: CREAM,
    fontFamily: LF.medium,
    fontSize: 16,
    lineHeight: 23,
    textAlignVertical: 'top',
  },
  breath: { width: 120, height: 120, borderRadius: 60, backgroundColor: LAMP },
  moons: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginVertical: 6 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
