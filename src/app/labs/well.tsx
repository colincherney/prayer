// Experiment: The well (flag theWell). "Casting all your care upon him; for he careth for you." You write what is
// weighing on you and it becomes a stone, heavier the more you wrote. You carry the stone to the well and let go: it
// falls, the water rings, the bucket goes down and comes back up with a verse.
// The words are never saved or sent anywhere. Only a count of stones is kept, on this phone (AsyncStorage).
// The rules are in src/experiments/well/cares.ts and the drawings in src/experiments/well/art.tsx.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Keyboard, KeyboardAvoidingView, Linking, Platform, StatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { TEXT_HOME } from '@/components/saint/CrisisHelp';
import { PressScale } from '@/components/saint/GroupKit';
import { Moon, NOOK, Stars } from '@/experiments/art';
import { parseSaved } from '@/experiments/saved';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { Bucket, StoneArt, WELL, WellBack, WellFront } from '@/experiments/well/art';
import { addStone, CARE_MAX, type Comfort, comfortFor, overWell, readTally, STONE_SIZE, type Tally, tallyLine, weigh, type Weight } from '@/experiments/well/cares';
import { router } from '@/lib/nav';

const KEY = 'saint.labs.well.tally';
const CREAM_SOFT = 'rgba(242,233,216,0.72)';
const ROPE = '#C9B48E';
// How far outside the rim a stone can be let go and still fall in.
const REACH = 26;

type Phase = 'write' | 'hold' | 'falling' | 'given';

/** The night, the moon and the grass the well stands on. */
function Backdrop({ w, h, groundY, moonY }: { w: number; h: number; groundY: number; moonY: number }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="wellSky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={NOOK.skyTop} />
          <Stop offset="0.6" stopColor={NOOK.skyMid} />
          <Stop offset="1" stopColor={NOOK.skyLow} />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={w} height={groundY + 20} fill="url(#wellSky)" />
      <Stars w={w} h={groundY - 40} count={40} seed={5} />
      <Moon cx={w - 52} cy={moonY} r={13} sky={NOOK.skyTop} />
      <Path
        d={`M0 ${groundY - 34} C${w * 0.2} ${groundY - 62} ${w * 0.36} ${groundY - 20} ${w * 0.56} ${groundY - 40} C${w * 0.74} ${groundY - 58} ${w * 0.88} ${groundY - 30} ${w} ${groundY - 44} L${w} ${h} L0 ${h} Z`}
        fill={NOOK.hillFar}
      />
      <Path d={`M0 ${groundY - 6} C${w * 0.22} ${groundY - 20} ${w * 0.44} ${groundY - 16} ${w * 0.62} ${groundY - 8} C${w * 0.8} ${groundY} ${w * 0.92} ${groundY - 10} ${w} ${groundY - 6} L${w} ${h} L0 ${h} Z`} fill={NOOK.hillNear} />
    </Svg>
  );
}

export default function TheWell() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();

  const [phase, setPhase] = useState<Phase>('write');
  const [text, setText] = useState('');
  // How heavy the stone in hand is. Kept apart from the words, which are dropped the moment it is let go.
  const [carried, setCarried] = useState<Weight>('pebble');
  const [tally, setTally] = useState<Tally | null>(null);
  const [comfort, setComfort] = useState<Comfort | null>(null);
  const [full, setFull] = useState(false);
  const [hop, setHop] = useState(0);
  const [help, setHelp] = useState(false);
  // Whether the stone was sent by a tap, and so glides to the well before it falls.
  const [glide, setGlide] = useState(false);

  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(KEY)
      .then(v => live && setTally(readTally(parseSaved(v))))
      .catch(() => live && setTally({ total: 0 }));
    return () => {
      live = false;
    };
  }, []);

  // The well takes the room between the heading and the panel at the bottom.
  const zoneTop = insets.top + 140;
  const zoneH = Math.max(170, H - insets.bottom - 270 - zoneTop);
  const wellW = Math.max(150, Math.min(W * 0.68, 280, zoneH / (WELL.h / WELL.w)));
  const k = wellW / WELL.w;
  const wellH = WELL.h * k;
  const wellLeft = (W - wellW) / 2;
  const wellTop = zoneTop + Math.max(0, (zoneH - wellH) / 2);
  const groundY = wellTop + 196 * k;
  const mouth = { cx: wellLeft + WELL.mouth.cx * k, cy: wellTop + WELL.mouth.cy * k, rx: WELL.rim.rx * k, ry: WELL.rim.ry * k };
  const water = { x: wellLeft + WELL.water.cx * k, y: wellTop + WELL.water.cy * k };

  const stone = STONE_SIZE[carried];
  const homeX = W / 2;
  const homeY = H - insets.bottom - 196;

  // The stone, as an offset from the hand it starts in.
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);
  const sScale = useSharedValue(1);
  const sOpacity = useSharedValue(1);
  const lifted = useSharedValue(0);
  const locked = useSharedValue(0);
  // The bucket: 0 hanging in sight, 1 lowered into the well. And the rings on the water.
  const bucket = useSharedValue(0);
  const ripple = useSharedValue(0);

  const stoneStyle = useAnimatedStyle(() => ({
    opacity: sOpacity.get(),
    transform: [{ translateX: sx.get() }, { translateY: sy.get() }, { scale: sScale.get() * (1 + lifted.get() * 0.08) }],
  }));
  const span = WELL.bucketDown - WELL.bucketUp;
  const bucketStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bucket.get() * span * k }] }));
  const ropeStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: (WELL.bucketUp + 3 + bucket.get() * span - WELL.winchY) / (WELL.bucketDown + 3 - WELL.winchY) }],
  }));
  const ringA = useAnimatedStyle(() => {
    const r = ripple.get();
    return { opacity: r <= 0 || r >= 1 ? 0 : (1 - r) * 0.7, transform: [{ scaleX: 0.15 + r * 0.85 }, { scaleY: (0.15 + r * 0.85) * 0.17 }] };
  });
  const ringB = useAnimatedStyle(() => {
    const r = Math.max(0, (ripple.get() - 0.3) / 0.7);
    return { opacity: r <= 0 || r >= 1 ? 0 : (1 - r) * 0.5, transform: [{ scaleX: 0.15 + r * 0.6 }, { scaleY: (0.15 + r * 0.6) * 0.17 }] };
  });

  // What happens once the stone is let go: it falls, the water rings, the bucket goes down empty and comes up full.
  const dropX = water.x - homeX;
  const dropY = water.y - homeY;
  const hoverY = mouth.cy - 46 - homeY;
  useEffect(() => {
    if (phase !== 'falling') return;
    locked.set(1);
    const ids: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, f: () => void) => ids.push(setTimeout(f, ms));
    const given = () => {
      setPhase('given');
      setHop(n => n + 1);
      authHaptic('success');
    };
    if (reduced) {
      sOpacity.set(withTiming(0, { duration: 250 }));
      later(300, () => setFull(true));
      later(700, given);
      return () => ids.forEach(clearTimeout);
    }
    // Sent by a tap, the stone first glides to just above the well.
    const wait = glide ? 640 : 0;
    const fall = Easing.in(Easing.quad);
    if (glide) {
      sx.set(withTiming(dropX, { duration: 620, easing: Easing.inOut(Easing.quad) }));
      sy.set(withSequence(withTiming(hoverY, { duration: 620, easing: Easing.out(Easing.cubic) }), withDelay(20, withTiming(dropY, { duration: 380, easing: fall }))));
    } else {
      sx.set(withTiming(dropX, { duration: 380, easing: Easing.out(Easing.quad) }));
      sy.set(withTiming(dropY, { duration: 380, easing: fall }));
    }
    sScale.set(withDelay(wait, withTiming(0.3, { duration: 380, easing: fall })));
    sOpacity.set(withDelay(wait + 260, withTiming(0, { duration: 130 })));
    later(wait + 390, () => {
      prayerHaptic(false);
      ripple.set(0);
      ripple.set(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }));
    });
    // The bucket goes down empty, and while it is out of sight it is filled.
    const slow = Easing.inOut(Easing.quad);
    bucket.set(withDelay(wait + 750, withSequence(withTiming(1, { duration: 700, easing: slow }), withDelay(250, withTiming(0, { duration: 950, easing: slow })))));
    later(wait + 1550, () => setFull(true));
    later(wait + 1700, softHaptic);
    later(wait + 2700, given);
    return () => ids.forEach(clearTimeout);
  }, [phase, glide, reduced, dropX, dropY, hoverY, sx, sy, sScale, sOpacity, locked, ripple, bucket]);

  const makeStone = () => {
    if (!text.trim() || phase !== 'write') return;
    Keyboard.dismiss();
    authHaptic('press');
    sx.set(0);
    sy.set(0);
    sScale.set(1);
    sOpacity.set(1);
    locked.set(0);
    setHelp(false);
    setCarried(weigh(text));
    setPhase('hold');
    AccessibilityInfo.announceForAccessibility('It is a stone now. Carry it to the well and let go.');
  };

  /** The stone is let go of, and so are the words: nothing of them is kept. `byItself` is the tap, not the drag. */
  const letGo = (byItself: boolean) => {
    if (phase !== 'hold') return;
    const next = addStone(tally ?? { total: 0 });
    setTally(next);
    setComfort(comfortFor(next.total));
    setText('');
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
    setGlide(byItself);
    setPhase('falling');
  };

  /** A stone let go at (x, y): into the well if it is over it, back to the hand if not. */
  const released = (x: number, y: number) => {
    if (overWell(x, y, mouth, REACH)) {
      letGo(false);
      return;
    }
    softHaptic();
    sx.set(withSpring(0, { damping: 16, stiffness: 160 }));
    sy.set(withSpring(0, { damping: 16, stiffness: 160 }));
  };

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin(() => {
      if (locked.get() === 0) lifted.set(withTiming(1, { duration: 120 }));
    })
    .onChange(e => {
      if (locked.get() === 1) return;
      sx.set(sx.get() + e.changeX);
      sy.set(sy.get() + e.changeY);
    })
    .onFinalize(() => {
      lifted.set(withTiming(0, { duration: 160 }));
      if (locked.get() === 1) return;
      scheduleOnRN(released, homeX + sx.get(), homeY + sy.get());
    });

  const again = () => {
    authHaptic('select');
    setFull(false);
    setComfort(null);
    setHelp(false);
    setPhase('write');
  };

  if (!fonts || !tally) return <View style={{ flex: 1, backgroundColor: NOOK.skyTop }} />;

  const pet = Math.min(78, Math.max(56, wellW * 0.3));
  const ringSize = 92 * k;
  const ropeLen = (WELL.bucketDown + 3 - WELL.winchY) * k;
  const bucketSize = 40 * k;
  const sub =
    phase === 'write'
      ? 'Write what is weighing on you. It becomes a stone you can let go of.'
      : phase === 'hold'
        ? 'Carry it to the well and let go.'
        : phase === 'falling'
          ? 'Let it fall.'
          : 'The bucket came up with this.';

  return (
    <View style={{ flex: 1, backgroundColor: NOOK.hillNear }}>
      <StatusBar barStyle="light-content" />
      <Backdrop w={W} h={H} groundY={groundY} moonY={insets.top + 46} />

      <View pointerEvents="none" style={{ position: 'absolute', left: wellLeft, top: wellTop }}>
        <WellBack w={wellW} />
      </View>
      <Animated.View pointerEvents="none" style={[styles.ring, { left: water.x - ringSize / 2, top: water.y - ringSize / 2, width: ringSize, height: ringSize, borderRadius: ringSize / 2 }, ringA]} />
      <Animated.View pointerEvents="none" style={[styles.ring, { left: water.x - ringSize / 2, top: water.y - ringSize / 2, width: ringSize, height: ringSize, borderRadius: ringSize / 2 }, ringB]} />
      <Animated.View
        pointerEvents="none"
        style={[{ position: 'absolute', left: wellLeft + 100 * k - 1, top: wellTop + WELL.winchY * k, width: 2, height: ropeLen, backgroundColor: ROPE, transformOrigin: 'top' }, ropeStyle]}
      />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: wellLeft + 100 * k - bucketSize / 2, top: wellTop + WELL.bucketUp * k }, bucketStyle]}>
        <Bucket size={bucketSize} full={full} />
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: wellLeft, top: wellTop }}>
        <WellFront w={wellW} />
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: Math.max(4, wellLeft - pet * 0.66), top: groundY + 6 - petFeetOffset(pet) }}>
        <ScreenPet size={pet} hop={hop} watching={phase === 'hold' || phase === 'falling'} interactive />
      </View>

      <View style={{ position: 'absolute', left: 22, right: 22, top: insets.top + 8 }} pointerEvents="box-none">
        <BackButton bg="rgba(242,233,216,0.1)" color={NOOK.cream} />
        <Text accessibilityRole="header" style={styles.title}>
          The well
        </Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: 'flex-end' }]}>
        <View pointerEvents="box-none" style={{ paddingHorizontal: 22, paddingBottom: insets.bottom + 14 }}>
          {help ? (
            <Animated.View entering={FadeIn.duration(220)} style={styles.panel}>
              <Text style={styles.helpTitle}>You are not alone.</Text>
              <Text style={styles.helpBody}>Some things are too heavy to carry by yourself. If you want to talk to someone right now, you don{'’'}t have to wait.</Text>
              <PressScale accessibilityRole="button" onPress={() => Linking.openURL('tel:988')} style={styles.helpBtn}>
                <Text style={styles.helpBtnText}>Call 988, Suicide & Crisis Lifeline</Text>
              </PressScale>
              <PressScale accessibilityRole="button" onPress={() => Linking.openURL(TEXT_HOME)} style={styles.helpBtn}>
                <Text style={styles.helpBtnText}>Text HOME to 741741</Text>
              </PressScale>
              <PressScale accessibilityRole="button" haptic="select" onPress={() => setHelp(false)} hitSlop={8} style={styles.linkHit}>
                <Text style={styles.link}>Back to the well</Text>
              </PressScale>
            </Animated.View>
          ) : phase === 'write' ? (
            <Animated.View entering={FadeIn.duration(260)}>
              <View style={styles.paper}>
                <TextInput
                  accessibilityLabel="What is weighing on you"
                  value={text}
                  onChangeText={setText}
                  multiline
                  maxLength={CARE_MAX}
                  keyboardAppearance="dark"
                  placeholder="What is weighing on you?"
                  placeholderTextColor="rgba(242,233,216,0.4)"
                  style={styles.input}
                />
                {text.length > CARE_MAX - 40 ? <Text style={styles.count}>{CARE_MAX - text.length} left</Text> : null}
              </View>
              <PressScale haptic={null} accessibilityRole="button" disabled={!text.trim()} onPress={makeStone} style={[styles.primary, !text.trim() && { opacity: 0.45 }]}>
                <Text style={styles.primaryText}>Make it a stone</Text>
              </PressScale>
              <Text style={styles.private}>Not saved and not sent. It stays between you and God.</Text>
              <PressScale accessibilityRole="button" haptic="select" onPress={() => setHelp(true)} hitSlop={8} style={[styles.linkHit, { alignSelf: 'center' }]}>
                <Text style={styles.link}>Too heavy to carry alone?</Text>
              </PressScale>
            </Animated.View>
          ) : phase === 'hold' ? (
            <Animated.View entering={FadeIn.delay(200).duration(300)} exiting={FadeOut.duration(150)} style={{ alignItems: 'center' }}>
              <Text numberOfLines={2} style={styles.echo}>
                {text.trim()}
              </Text>
              <PressScale accessibilityRole="button" haptic="select" onPress={() => letGo(true)} hitSlop={8} style={styles.linkHit}>
                <Text style={styles.link}>Or tap here and it will go by itself</Text>
              </PressScale>
            </Animated.View>
          ) : phase === 'given' && comfort ? (
            <Animated.View entering={reduced ? FadeIn.duration(300) : FadeInDown.duration(520)} style={styles.panel}>
              <Text accessibilityLiveRegion="polite" style={styles.verse}>
                {comfort.verse}
              </Text>
              <Text style={styles.ref}>{comfort.ref}</Text>
              <Text style={styles.tally}>{tallyLine(tally.total)}</Text>
              <View style={styles.row}>
                <PressScale accessibilityRole="button" haptic={null} onPress={again} style={styles.second}>
                  <Text style={styles.secondText}>Set down another</Text>
                </PressScale>
                <PressScale accessibilityRole="button" onPress={() => router.back()} style={[styles.primary, { flex: 1, marginTop: 0 }]}>
                  <Text style={styles.primaryText}>Amen</Text>
                </PressScale>
              </View>
              <PressScale accessibilityRole="button" haptic="select" onPress={() => setHelp(true)} hitSlop={8} style={[styles.linkHit, { alignSelf: 'center' }]}>
                <Text style={styles.link}>Still too heavy to carry alone?</Text>
              </PressScale>
            </Animated.View>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      {phase === 'hold' || phase === 'falling' ? (
        <GestureDetector gesture={pan}>
          <Animated.View
            accessible
            accessibilityRole="button"
            accessibilityLabel="Your care, as a stone"
            accessibilityHint="Drag it to the well and let go, or double tap to send it there"
            accessibilityActions={[{ name: 'activate' }]}
            onAccessibilityAction={() => letGo(true)}
            style={[{ position: 'absolute', left: homeX - 48, top: homeY - 48, width: 96, height: 96 }, stoneStyle]}>
            <Animated.View entering={reduced ? FadeIn.duration(200) : ZoomIn.duration(320)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <View style={styles.stoneShadow} />
              <StoneArt size={stone} weight={carried} />
            </Animated.View>
          </Animated.View>
        </GestureDetector>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: NOOK.cream, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4, maxWidth: 320 },
  ring: { position: 'absolute', borderWidth: 2, borderColor: NOOK.cream },
  paper: { borderRadius: 20, backgroundColor: 'rgba(10,17,28,0.72)', borderWidth: 1, borderColor: 'rgba(242,233,216,0.14)', paddingHorizontal: 16, paddingVertical: 12 },
  input: { fontFamily: LF.medium, fontSize: 17, lineHeight: 25, color: NOOK.cream, minHeight: 76, maxHeight: 130, paddingTop: 0, paddingBottom: 0, textAlignVertical: 'top' },
  count: { fontFamily: LF.medium, fontSize: 12.5, color: CREAM_SOFT, textAlign: 'right', marginTop: 4 },
  primary: { marginTop: 12, borderRadius: 999, paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center', backgroundColor: NOOK.gold },
  primaryText: { fontFamily: LF.semi, fontSize: 16, color: '#2B2420' },
  private: { fontFamily: LF.medium, fontSize: 13, lineHeight: 19, color: CREAM_SOFT, textAlign: 'center', marginTop: 10 },
  echo: { fontFamily: LF.medium, fontSize: 14.5, lineHeight: 21, color: CREAM_SOFT, textAlign: 'center', maxWidth: 300, marginBottom: 6 },
  linkHit: { minHeight: 40, justifyContent: 'center', marginTop: 2 },
  link: { fontFamily: LF.semi, fontSize: 14, color: NOOK.cream, textDecorationLine: 'underline', textAlign: 'center' },
  panel: { borderRadius: 24, backgroundColor: 'rgba(10,17,28,0.82)', borderWidth: 1, borderColor: 'rgba(242,233,216,0.14)', padding: 20 },
  verse: { fontFamily: LF.medium, fontSize: 19, lineHeight: 28, color: NOOK.cream },
  ref: { fontFamily: LF.semi, fontSize: 14, color: NOOK.gold, marginTop: 8 },
  tally: { fontFamily: LF.medium, fontSize: 13.5, color: CREAM_SOFT, marginTop: 14 },
  row: { flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'stretch' },
  second: { flex: 1.25, borderRadius: 999, paddingVertical: 16, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(242,233,216,0.3)' },
  secondText: { fontFamily: LF.semi, fontSize: 15, color: NOOK.cream },
  helpTitle: { fontFamily: LF.semi, fontSize: 20, color: NOOK.cream },
  helpBody: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 6, marginBottom: 6 },
  helpBtn: { borderWidth: 1, borderColor: 'rgba(242,233,216,0.3)', borderRadius: 14, paddingVertical: 13, paddingHorizontal: 14, marginTop: 8 },
  helpBtnText: { fontFamily: LF.semi, fontSize: 15, color: NOOK.cream },
  stoneShadow: { position: 'absolute', bottom: 12, width: 54, height: 12, borderRadius: 6, backgroundColor: '#000000', opacity: 0.22 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
