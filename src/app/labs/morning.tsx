// Experiment: Morning offering (flag morningOffering). The pair to Night prayer, in the same bedroom at the other
// end of the day. The shutters are closed and your companion is asleep. Open them (tap, or pull them apart) and the
// light comes in: at dawn the sun climbs over the hills, later in the day the window shows the hour it is. Then a
// short offering, a line at a time, and one line of your own if you want: what today is for. That line stays on
// this phone, for today only; Night prayer reads it back to you at bedtime. A row of suns counts the mornings
// given this month. Logic: src/experiments/morning/offering.ts. Art: src/experiments/morning/art.tsx.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import {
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
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { lyingFeetOffset } from '@/components/pets/LyingPets';
import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { NOOK } from '@/experiments/art';
import { frameT, LightPatch, ROOM, RoomBack, Shutter, skyTop, Sun, sunSpot, WindowFrame, WindowLand, WindowSky } from '@/experiments/morning/art';
import {
  dayPart,
  givenOn,
  INTENT_MAX,
  intentInSentence,
  intentOn,
  invitation,
  monthLine,
  monthOf,
  MORNING_KEY,
  type Mornings,
  OFFERING,
  offer,
  readMornings,
  verseFor,
} from '@/experiments/morning/offering';
import { parseSaved } from '@/experiments/saved';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { localDay } from '@/lib/quests';

type Phase = 'shut' | 'pray' | 'intent' | 'given';

const CREAM_SOFT = 'rgba(242,233,216,0.74)';

/** One small sun for each day of the month, filled for the mornings given. */
function Suns({ month, today }: { month: boolean[]; today: number }) {
  return (
    <View style={styles.suns} accessible accessibilityLabel={monthLine(month.filter(Boolean).length)}>
      {month.map((on, i) => (
        <Svg key={i} width={10} height={10} viewBox="0 0 10 10">
          <Circle cx={5} cy={5} r={on ? 4 : 3.4} fill={on ? NOOK.gold : 'transparent'} stroke={NOOK.cream} strokeOpacity={on ? 0 : i + 1 === today ? 0.75 : 0.25} strokeWidth={1} />
        </Svg>
      ))}
    </View>
  );
}

export default function MorningOffering() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [now] = useState(() => new Date());
  const day = localDay(now);
  const part = dayPart(now.getHours());
  const [mornings, setMornings] = useState<Mornings | null>(null);
  const [phase, setPhase] = useState<Phase>('shut');
  const [line, setLine] = useState(0);
  const [intent, setIntent] = useState('');
  const [hop, setHop] = useState(0);

  // 0 shut, 1 folded back against the wall.
  const open = useSharedValue(0);
  // 0 dim room, 1 lit.
  const light = useSharedValue(0);
  // 0 the sun behind the hills, 1 risen. Only dawn has a sunrise to watch.
  const rise = useSharedValue(part === 'dawn' ? 0 : 1);

  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(MORNING_KEY)
      .then(v => {
        if (!alive) return;
        const m = readMornings(parseSaved(v));
        setMornings(m);
        if (givenOn(m, day)) {
          // Already given today: the room is as you left it.
          setIntent(intentOn(m, day));
          setPhase('given');
          open.set(1);
          light.set(1);
          rise.set(1);
        }
      })
      .catch(() => {
        if (alive) setMornings(readMornings(null));
      });
    return () => {
      alive = false;
    };
  }, [day, open, light, rise]);

  // The scene is sized to leave room for the words underneath, down to the smallest phones.
  const winTop = insets.top + 164;
  const winH = Math.max(110, Math.min(200, H - insets.bottom - 372 - winTop));
  const winW = Math.min(winH / 1.2, W * 0.44);
  const winLeft = (W - winW) / 2;
  const t = frameT(winW);
  const shutW = winW / 2 + t / 2;
  const shutH = winH + t;
  const floorY = winTop + winH + 58;
  const pet = H < 700 ? 62 : 82;
  const lying = pet * 1.55;
  const feetY = floorY + 40;
  const spot = sunSpot(part);
  const patchW = winW * 1.9;
  const dimmest = part === 'night' ? 0.58 : 0.5;
  const dimFloor = part === 'night' ? 0.22 : 0;

  const openUp = () => {
    if (phase !== 'shut') return;
    const ms = (n: number) => (reduced ? 0 : n);
    authHaptic('press');
    setPhase('pray');
    setLine(0);
    setHop(h => h + 1);
    open.set(withTiming(1, { duration: ms(900), easing: Easing.out(Easing.cubic) }));
    light.set(withDelay(ms(200), withTiming(1, { duration: ms(1800), easing: Easing.out(Easing.quad) })));
    if (part === 'dawn') rise.set(withDelay(ms(300), withTiming(1, { duration: ms(3600), easing: Easing.out(Easing.cubic) })));
  };

  // Pull the shutters apart with a finger; past a third of the way they swing open by themselves.
  const half = winW / 2;
  const pull = Gesture.Pan()
    .enabled(phase === 'shut')
    .activeOffsetX([-10, 10])
    .onUpdate(e => {
      open.set(Math.min(1, Math.abs(e.translationX) / half));
    })
    .onEnd(() => {
      if (open.get() > 0.3) scheduleOnRN(openUp);
      else open.set(withTiming(0, { duration: 220 }));
    });

  const next = () => {
    softHaptic();
    if (line < OFFERING.length - 1) setLine(line + 1);
    else setPhase('intent');
  };

  const give = () => {
    const after = offer(mornings ?? readMornings(null), day, intent);
    setMornings(after);
    setIntent(intentOn(after, day));
    AsyncStorage.setItem(MORNING_KEY, JSON.stringify(after)).catch(() => {});
    Keyboard.dismiss();
    prayerHaptic(false);
    setHop(h => h + 1);
    setPhase('given');
  };

  const again = () => {
    softHaptic();
    setLine(0);
    setPhase('pray');
  };

  // A shutter turning on its hinge, seen straight on: it narrows to nothing, then widens the other way.
  const swing = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.cos(open.get() * Math.PI) }] }));
  const shade = useAnimatedStyle(() => ({ opacity: Math.sin(open.get() * Math.PI) * 0.45 }));
  const seam = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - open.get() * 4) }));
  const sunStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - rise.get()) * winH * 0.36 }] }));
  const dim = useAnimatedStyle(() => ({ opacity: dimFloor + (1 - light.get()) * (dimmest - dimFloor) }));
  const patch = useAnimatedStyle(() => ({ opacity: light.get() }));

  if (!fonts) return <View style={{ flex: 1, backgroundColor: ROOM.wall }} />;

  const awake = phase !== 'shut' && part !== 'night';
  const month = mornings ? monthOf(mornings, day) : [];
  const count = month.filter(Boolean).length;
  const verse = verseFor(day);
  const said = intentInSentence(intent);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: ROOM.wall }}>
      <StatusBar barStyle="light-content" />

      {/* the room */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <RoomBack w={W} h={H} floorY={floorY} bedX={W / 2} bedY={feetY + 2} bedR={lying * 0.56} />
        </View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (W - patchW) / 2, top: floorY + 4 }, patch]}>
          <LightPatch w={patchW} h={Math.min(96, H - floorY - 8)} cool={part === 'night'} />
        </Animated.View>

        {/* outside, through the glass */}
        <View pointerEvents="none" style={{ position: 'absolute', left: winLeft, top: winTop, width: winW, height: winH, overflow: 'hidden', backgroundColor: skyTop(part) }}>
          <WindowSky w={winW} h={winH} part={part} />
          {spot ? (
            <Animated.View style={[{ position: 'absolute', left: winW * spot.x - (winW * spot.size) / 2, top: winH * spot.y - (winW * spot.size) / 2 }, sunStyle]}>
              <Sun size={winW * spot.size} part={part} />
            </Animated.View>
          ) : null}
          <View style={StyleSheet.absoluteFill}>
            <WindowLand w={winW} h={winH} part={part} />
          </View>
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: winLeft - 2 * t, top: winTop - t }}>
          <WindowFrame w={winW} h={winH} />
        </View>

        {/* the shutters, hinged on the outer edges of the frame */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: winLeft - t / 2, top: winTop - t / 2, width: shutW, height: shutH, transformOrigin: 'left center' }, swing]}>
          <Shutter w={shutW} h={shutH} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000', borderRadius: 3 }, shade]} />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: winLeft + winW / 2, top: winTop - t / 2, width: shutW, height: shutH, transformOrigin: 'right center' }, swing]}>
          <Shutter w={shutW} h={shutH} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000', borderRadius: 3 }, shade]} />
        </Animated.View>
        {/* light leaking between them while they are shut */}
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', left: W / 2 - 1, top: winTop + 2, width: 2, height: winH - 4, borderRadius: 1, backgroundColor: part === 'night' ? ROOM.moonlight : ROOM.light }, seam]}
        />

        {/* your companion, asleep on its cushion until the light comes in */}
        <View
          pointerEvents="box-none"
          style={
            awake
              ? { position: 'absolute', left: W / 2 - pet / 2, top: feetY - petFeetOffset(pet) }
              : { position: 'absolute', left: W / 2 - lying / 2, top: feetY - lyingFeetOffset(lying) }
          }>
          <ScreenPet size={awake ? pet : lying} pose={awake ? 'sit' : 'lie'} sleepy={!awake} warm={awake} hop={hop} interactive />
        </View>

        {/* the room before the light: everything a little dimmer */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: NOOK.night }, dim]} />

        {phase === 'shut' ? (
          <GestureDetector gesture={pull}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open the shutters"
              onPress={openUp}
              style={{ position: 'absolute', left: winLeft - t, top: winTop - t, width: winW + 2 * t, height: winH + 2 * t }}
            />
          </GestureDetector>
        ) : null}
      </View>

      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 22 }} pointerEvents="box-none">
        <BackButton bg="rgba(242,233,216,0.1)" color={NOOK.cream} />
        <Text accessibilityRole="header" style={styles.title}>Morning offering</Text>
        <Text style={styles.sub}>
          {phase === 'shut' ? invitation(part) : phase === 'given' ? 'The shutters are open. Go well.' : 'Say it slowly, a line at a time.'}
        </Text>
      </View>

      <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: insets.bottom + 12 }} pointerEvents="box-none">
        <ScrollView
          style={[styles.card, { maxHeight: Math.max(200, H - insets.bottom - 12 - (feetY + 22)) }]}
          contentContainerStyle={styles.cardIn}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}>
          {phase === 'shut' ? (
            <>
              {mornings ? (
                <>
                  <Suns month={month} today={Number(day.slice(8))} />
                  <Text style={styles.small}>{monthLine(count)}</Text>
                </>
              ) : null}
              <PressScale haptic={null} accessibilityRole="button" onPress={openUp} style={styles.primary}>
                <Text style={styles.primaryText}>Open the shutters</Text>
              </PressScale>
            </>
          ) : phase === 'pray' ? (
            <>
              <Animated.View key={line} entering={FadeIn.duration(reduced ? 0 : 500)} style={styles.lineBox}>
                <Text accessibilityLiveRegion="polite" style={styles.line}>{OFFERING[line]}</Text>
              </Animated.View>
              <View style={styles.steps}>
                {OFFERING.map((_, i) => (
                  <View key={i} style={[styles.step, { backgroundColor: i <= line ? NOOK.gold : 'rgba(242,233,216,0.2)' }]} />
                ))}
              </View>
              <PressScale haptic={null} accessibilityRole="button" onPress={next} style={styles.primary}>
                <Text style={styles.primaryText}>{line < OFFERING.length - 1 ? 'Go on' : 'Amen'}</Text>
              </PressScale>
            </>
          ) : phase === 'intent' ? (
            <Animated.View entering={FadeInDown.duration(reduced ? 0 : 320)} style={{ gap: 10 }}>
              <Text style={styles.ask}>Is there one thing today is for?</Text>
              <Text style={styles.small}>A word or a name is enough. It stays on this phone, and Night prayer will ask you about it.</Text>
              <TextInput
                value={intent}
                onChangeText={setIntent}
                placeholder="Today is for…"
                placeholderTextColor="rgba(242,233,216,0.38)"
                keyboardAppearance="dark"
                maxLength={INTENT_MAX}
                returnKeyType="done"
                onSubmitEditing={give}
                accessibilityLabel="What today is for"
                style={styles.input}
              />
              <PressScale haptic={null} accessibilityRole="button" onPress={give} style={styles.primary}>
                <Text style={styles.primaryText}>Give the day</Text>
              </PressScale>
            </Animated.View>
          ) : (
            <Animated.View entering={FadeInDown.duration(reduced ? 0 : 320)} style={{ gap: 8 }}>
              <Text accessibilityLiveRegion="polite" style={styles.given}>The day is given.</Text>
              {said ? <Text style={styles.body}>Today is for {said}.</Text> : null}
              <Text style={styles.verse}>{verse.verse}</Text>
              <Text style={styles.ref}>{verse.ref}</Text>
              <Suns month={month} today={Number(day.slice(8))} />
              <View style={styles.foot}>
                <Text style={[styles.small, { flex: 1 }]}>{monthLine(count)}</Text>
                <PressScale accessibilityRole="button" haptic={null} onPress={again} hitSlop={10} style={styles.linkHit}>
                  <Text style={styles.link}>Offer it again</Text>
                </PressScale>
              </View>
            </Animated.View>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 30, lineHeight: 38, color: NOOK.cream, marginTop: 12, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4 },
  card: { flexGrow: 0, borderRadius: 24, backgroundColor: 'rgba(10,17,28,0.78)' },
  cardIn: { padding: 18, gap: 10 },
  suns: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  small: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, color: CREAM_SOFT },
  primary: { marginTop: 4, backgroundColor: NOOK.gold, borderRadius: 999, paddingVertical: 16, alignItems: 'center' },
  primaryText: { fontFamily: LF.semi, fontSize: 16, color: '#2B2420' },
  lineBox: { minHeight: 62, justifyContent: 'center' },
  line: { fontFamily: LF.medium, fontSize: 21, lineHeight: 31, color: NOOK.cream },
  steps: { flexDirection: 'row', gap: 6 },
  step: { width: 22, height: 3, borderRadius: 2 },
  ask: { fontFamily: LF.semi, fontSize: 20, lineHeight: 27, color: NOOK.cream },
  input: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: 'rgba(242,233,216,0.08)',
    color: NOOK.cream,
    fontFamily: LF.medium,
    fontSize: 17,
  },
  given: { fontFamily: LF.semi, fontSize: 24, lineHeight: 31, color: NOOK.cream },
  body: { fontFamily: LF.medium, fontSize: 16.5, lineHeight: 24, color: NOOK.cream },
  verse: { fontFamily: LF.medium, fontSize: 15.5, lineHeight: 23, color: CREAM_SOFT, marginTop: 2 },
  ref: { fontFamily: LF.semi, fontSize: 13.5, color: NOOK.gold, marginBottom: 4 },
  foot: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  linkHit: { minHeight: 36, justifyContent: 'center' },
  link: { fontFamily: LF.semi, fontSize: 14, color: NOOK.cream, textDecorationLine: 'underline' },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
