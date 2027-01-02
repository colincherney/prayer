// Experiment: Sit with God (flag hourglass). Silent prayer with an hourglass. Pick how long, then turn the glass over
// (it flips) and the sand begins to fall: the top empties, a thin stream runs, the pile below grows. Now and then a
// gentle line fades in and out. A bell opens the sit and closes it, with a soft double tap and "Amen." The screen
// stays awake while the sand runs. Minutes are counted on the phone.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { useLoop, useMotionEnabled } from '@/components/pets/anim';
import { ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { readyBell, releaseBell, ringBell } from '@/experiments/bells/sound';
import { glassShape, levelFor } from '@/experiments/hourglass/sand';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { useSoundSettings } from '@/lib/sounds';

const APath = Animated.createAnimatedComponent(Path);
const MINUTES = [2, 5, 10, 20];
const KEY = 'saint.labs.hourglass.minutes';
const AWAKE = 'saint.labs.hourglass';
const SAND = '#E2B66B';
const LINES = [
  'You don’t need words.',
  'Just be here. God is.',
  'If your mind wanders, gently come back.',
  'Breathe slowly.',
  'Be still, and know.',
  'Nothing to fix. Nothing to earn.',
  'Rest in being loved.',
];

/** To the nearest pixel of a phone's screen. */
const px = (v: number) => {
  'worklet';
  return Math.round(v * 3) / 3;
};

export default function Hourglass() {
  const fonts = useLabFonts();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const reduced = useReducedMotion();
  const { effects: sound } = useSoundSettings();
  const [mins, setMins] = useState(5);
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [lineIx, setLineIx] = useState(-1);
  const [total, setTotal] = useState(0);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);

  const sand = useSharedValue(0); // 0 = all in the top, 1 = all fallen
  const flip = useSharedValue(0);
  const stream = useLoop(500, 0, useMotionEnabled(phase === 'running'));

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => setTotal(Number(v) || 0)).catch(() => {});
    readyBell();
    return () => {
      timers.current.forEach(clearInterval);
      releaseBell();
    };
  }, []);

  // The screen stays on while the sand runs, so a twenty-minute sit isn't cut short by the phone going to sleep.
  useEffect(() => {
    if (phase !== 'running') return;
    activateKeepAwakeAsync(AWAKE).catch(() => {});
    return () => {
      deactivateKeepAwake(AWAKE).catch(() => {});
    };
  }, [phase]);

  const gw = Math.min(W * 0.46, 190);
  const gh = gw * 1.7;
  const { inset, neckY, path: glass, ys, areas, total: bulb } = useMemo(() => glassShape(gw, gh), [gw, gh]);

  const finish = () => {
    timers.current.forEach(clearInterval);
    timers.current = [];
    setPhase('done');
    setLineIx(-1);
    // The bell closes the sit, so the candle's match sound stays out of it.
    prayerHaptic(!sound);
    if (sound) ringBell(0.7);
    setTotal(t => {
      const n = t + mins;
      AsyncStorage.setItem(KEY, String(n)).catch(() => {});
      return n;
    });
  };

  const start = () => {
    authHaptic('press', !sound);
    if (sound) ringBell(0.5);
    setPhase('running');
    sand.set(0);
    flip.set(0);
    flip.set(withTiming(1, { duration: reduced ? 0 : 900, easing: Easing.inOut(Easing.cubic) }));
    sand.set(withTiming(1, { duration: mins * 60000, easing: Easing.linear }, done => {
      if (done) scheduleOnRN(finish);
    }));
    let i = 0;
    timers.current.push(setInterval(() => {
      setLineIx(i % LINES.length);
      i++;
      setTimeout(() => setLineIx(-1), 9000);
    }, Math.max(30000, (mins * 60000) / 6)));
  };

  const stop = () => {
    timers.current.forEach(clearInterval);
    timers.current = [];
    cancelAnimation(sand);
    setPhase('ready');
    setLineIx(-1);
    sand.set(withTiming(0, { duration: 500 }));
  };

  // Before it's turned, the glass stands upside down, so the full bulb rests at the bottom; turning it brings the sand
  // to the top. The sand is clipped to the glass, and its level comes from how much glass there is at each height, so
  // it sinks slowly while the bulb is wide and quickly near the neck.
  // (to one pixel: the same place twice is not drawn again, and the sand sinks a pixel a second)
  const topProps = useAnimatedProps(() => {
    const s = sand.get();
    if (s >= 0.999) return { d: '' };
    const level = px(levelFor(ys, areas, (1 - s) * bulb));
    // The middle sinks first, like a funnel.
    const dip = px(6 * Math.min(1, s * 8) * Math.min(1, (1 - s) * 6));
    return { d: `M0 ${level - dip} Q${gw / 2} ${level + dip * 2} ${gw} ${level - dip} L${gw} ${neckY} L0 ${neckY} Z` };
  });
  // The fallen sand: a mound that rises from the floor of the bottom bulb, which is the top bulb upside down.
  const pileProps = useAnimatedProps(() => {
    const s = sand.get();
    if (s <= 0.001) return { d: '' };
    const surface = px(gh - levelFor(ys, areas, (1 - s) * bulb));
    const mound = px(7 * Math.min(1, s * 6) * Math.min(1, (1 - s) * 8));
    return { d: `M0 ${gh} L0 ${surface + mound} Q${gw / 2} ${surface - mound * 2} ${gw} ${surface + mound} L${gw} ${gh} Z` };
  });
  const streamStyle = useAnimatedStyle(() => ({
    opacity: phase === 'running' && sand.get() < 0.995 ? 0.9 : 0,
    transform: [{ scaleY: 0.92 + stream.get() * 0.08 }],
  }));
  const glassStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${180 + flip.get() * 180}deg` }] }));

  if (!fonts) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 18 }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View style={{ paddingHorizontal: 22 }}>
        <BackButton onPress={phase === 'running' ? stop : undefined} />
        {phase !== 'running' ? (
          <Animated.View entering={FadeIn}>
            <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>Sit with God</Text>
            <Text style={[styles.sub, { color: theme.inkSoft }]}>
              No words needed. Turn the glass and stay until the sand runs out.{total ? ` ${total} minutes so far.` : ''}
            </Text>
          </Animated.View>
        ) : null}
      </View>

      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
          <Animated.View style={[{ width: gw, height: gh }, glassStyle]}>
            <Svg width={gw} height={gh}>
              <Defs>
                <LinearGradient id="hgGlass" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#ffffff" stopOpacity={0.05} />
                  <Stop offset="0.3" stopColor="#ffffff" stopOpacity={0.3} />
                  <Stop offset="1" stopColor="#ffffff" stopOpacity={0.05} />
                </LinearGradient>
                <ClipPath id="hgSand">
                  <Path d={glass} />
                </ClipPath>
              </Defs>
              <G clipPath="url(#hgSand)">
                <APath animatedProps={topProps} fill={SAND} />
                <APath animatedProps={pileProps} fill={SAND} />
              </G>
              <Path d={glass} fill="url(#hgGlass)" stroke={theme.inkSoft} strokeOpacity={0.5} strokeWidth={2} />
              {/* the wooden caps and posts */}
              <Rect x={0} y={0} width={gw} height={inset} rx={4} fill="#7A5236" />
              <Rect x={0} y={gh - inset} width={gw} height={inset} rx={4} fill="#7A5236" />
              <Rect x={4} y={inset} width={5} height={gh - inset * 2} fill="#8E6444" />
              <Rect x={gw - 9} y={inset} width={5} height={gh - inset * 2} fill="#8E6444" />
            </Svg>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: gw / 2 - 1, top: neckY, width: 2, height: neckY - inset - 4, backgroundColor: SAND }, streamStyle]} />
          </Animated.View>
          <ScreenPet size={70} sleepy={phase === 'running'} interactive={phase !== 'running'} />
        </View>

        <View style={{ height: 80, justifyContent: 'center', paddingHorizontal: 30, marginTop: 20 }}>
          {phase === 'done' ? (
            <Animated.Text entering={FadeIn.duration(800)} style={[styles.line, { color: theme.ink, fontFamily: LF.semi, fontSize: 28 }]}>Amen.</Animated.Text>
          ) : lineIx >= 0 ? (
            <Animated.Text key={lineIx} entering={FadeIn.duration(1500)} exiting={FadeOut.duration(1500)} style={[styles.line, { color: theme.inkSoft }]}>
              {LINES[lineIx]}
            </Animated.Text>
          ) : null}
        </View>
      </View>

      <View style={{ paddingHorizontal: 22, gap: 12 }}>
        {phase === 'running' ? (
          <PressScale accessibilityRole="button" onPress={stop} style={[styles.choice, { borderColor: theme.line, alignSelf: 'center', paddingHorizontal: 28 }]}>
            <Text style={[styles.choiceText, { color: theme.inkSoft }]}>End early</Text>
          </PressScale>
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {MINUTES.map(m => (
                <PressScale key={m} haptic="select" accessibilityRole="radio" accessibilityLabel={`${m} minutes`} accessibilityState={{ selected: mins === m }}
                  onPress={() => setMins(m)} style={[styles.choice, { flex: 1, borderColor: mins === m ? theme.accent : theme.line }]}>
                  <Text style={[styles.choiceText, { color: mins === m ? theme.ink : theme.inkSoft }]}>{m} min</Text>
                </PressScale>
              ))}
            </View>
            <PressScale haptic={null} accessibilityRole="button" onPress={start} style={[styles.begin, { backgroundColor: theme.accent }]}>
              <Text style={[styles.beginText, { color: theme.accentInk }]}>{phase === 'done' ? 'Turn it again' : 'Turn the glass'}</Text>
            </PressScale>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 34, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, marginTop: 4 },
  line: { fontFamily: LF.medium, fontSize: 19, lineHeight: 27, textAlign: 'center' },
  choice: { borderWidth: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  choiceText: { fontFamily: LF.semi, fontSize: 14.5 },
  begin: { borderRadius: 999, paddingVertical: 17, alignItems: 'center' },
  beginText: { fontFamily: LF.semi, fontSize: 16 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
