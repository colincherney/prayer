// Experiment: Prayer beads (flag prayerBeads). A strand of wooden beads hangs down the screen. Swipe up to pull the
// next bead through your fingers: it clicks (a haptic) and the prayer for that bead appears below. A full rosary with
// the day's mysteries, or a simple strand of 33 for one short prayer. Your place is kept for the day.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { authHaptic, prayerHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { Bead, mysteriesFor, PRAYERS, PrayerKey, rosary, simpleBeads } from '@/experiments/beads/prayers';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { localDay } from '@/lib/quests';

const APath = Animated.createAnimatedComponent(Path);
const SPRING = { damping: 18, stiffness: 180, mass: 0.7 } as const;
const SIMPLE_PRAYERS: PrayerKey[] = ['jesus', 'trust', 'thanks'];
const VISIBLE = 7;

type Mode = 'rosary' | 'simple';

function sizeOf(b: Bead) {
  return b.kind === 'small' ? 20 : b.kind === 'large' ? 28 : b.kind === 'medal' ? 30 : 40;
}

/** Where bead i sits when the strand has been pulled to `offset`. Shared by the beads and the cord. */
function beadXY(i: number, offset: number, cx: number, cy: number, sp: number) {
  'worklet';
  const d = i - offset;
  return { x: cx + Math.sin(d * 0.42) * 34, y: cy + d * sp, d };
}

function BeadView({
  i,
  bead,
  offset,
  cx,
  cy,
  sp,
  wood,
}: {
  i: number;
  bead: Bead;
  offset: SharedValue<number>;
  cx: number;
  cy: number;
  sp: number;
  wood: string;
}) {
  const size = sizeOf(bead);
  const style = useAnimatedStyle(() => {
    const { x, y, d } = beadXY(i, offset.get(), cx, cy, sp);
    const near = Math.max(0, 1 - Math.abs(d));
    return {
      opacity: Math.max(0, 1 - Math.max(0, Math.abs(d) - VISIBLE + 2) / 2),
      transform: [{ translateX: x - size / 2 }, { translateY: y - size / 2 }, { scale: 1 + near * 0.32 }],
    };
  });
  const id = `b${i}`;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Defs>
          <RadialGradient id={id} cx="38%" cy="32%" r="70%">
            <Stop offset="0" stopColor="#E3B488" />
            <Stop offset="0.5" stopColor={wood} />
            <Stop offset="1" stopColor="#3E2416" />
          </RadialGradient>
        </Defs>
        {bead.kind === 'cross' ? (
          <>
            <Rect x={16.5} y={2} width={7} height={36} rx={2} fill={`url(#${id})`} />
            <Rect x={7} y={10} width={26} height={7} rx={2} fill={`url(#${id})`} />
          </>
        ) : bead.kind === 'medal' ? (
          <>
            <Ellipse cx={20} cy={20} rx={14} ry={18} fill="#B9B2A4" stroke="#7D766A" strokeWidth={2} />
            <Path d="M20 10 V30 M14 17 H26" stroke="#7D766A" strokeWidth={2.2} strokeLinecap="round" />
          </>
        ) : (
          <>
            <Circle cx={20} cy={20} r={19} fill={`url(#${id})`} />
            <Ellipse cx={14} cy={12} rx={5} ry={3} fill="#fff" opacity={0.28} />
          </>
        )}
      </Svg>
    </Animated.View>
  );
}

function Cord({ count, offset, cx, cy, sp, color, w, h }: {
  count: number; offset: SharedValue<number>; cx: number; cy: number; sp: number; color: string; w: number; h: number;
}) {
  const props = useAnimatedProps(() => {
    const o = offset.get();
    const from = Math.max(0, Math.floor(o) - VISIBLE - 1);
    const to = Math.min(count - 1, Math.ceil(o) + VISIBLE + 1);
    let d = '';
    for (let k = from * 4; k <= to * 4; k++) {
      const p = beadXY(k / 4, o, cx, cy, sp);
      d += `${k === from * 4 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
    }
    return { d };
  });
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <APath animatedProps={props} stroke={color} strokeWidth={1.6} fill="none" strokeOpacity={0.55} />
    </Svg>
  );
}

export default function PrayerBeads() {
  const fonts = useLabFonts();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const reduced = useReducedMotion();

  const [mode, setMode] = useState<Mode>('rosary');
  const [simplePrayer, setSimplePrayer] = useState<PrayerKey>('jesus');
  const set = mysteriesFor(new Date().getDay());
  const beads = useMemo(() => (mode === 'rosary' ? rosary(set) : simpleBeads(simplePrayer)), [mode, set, simplePrayer]);
  const [rawIndex, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const offset = useSharedValue(0);
  const start = useSharedValue(0);

  const storeKey = `saint.labs.beads.${mode}.${localDay()}`;
  const quiet = useRef(false);

  // Pick up where you left off today.
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(storeKey).then(v => {
      if (!live) return;
      const i = Math.min(beads.length - 1, Math.max(0, Number(v) || 0));
      // Restoring your place isn't a bead passing through your fingers: no click for this one.
      quiet.current = i !== Math.round(offset.get());
      offset.set(i);
      setIndex(i);
      setFinished(false);
    }).catch(() => {});
    return () => {
      live = false;
    };
  }, [storeKey, beads.length, offset]);

  const onBead = useCallback((i: number) => {
    setIndex(i);
    if (quiet.current) {
      quiet.current = false;
      return;
    }
    const b = beads[i];
    if (b?.kind === 'small') softHaptic();
    else authHaptic('press');
    AsyncStorage.setItem(storeKey, String(i)).catch(() => {});
  }, [beads, storeKey]);

  useAnimatedReaction(
    () => Math.round(offset.get()),
    (cur, prev) => {
      if (prev !== null && cur !== prev) scheduleOnRN(onBead, cur);
    },
  );

  const chainH = H * 0.5;
  const cy = chainH * 0.5;
  const sp = 46;
  const cx = W / 2;
  const last = beads.length - 1;
  // Switching strands can leave the old place past the end of the new one for a frame.
  const index = Math.min(rawIndex, last);

  const pan = Gesture.Pan()
    .onBegin(() => {
      start.set(offset.get());
    })
    .onUpdate(e => {
      const raw = start.get() - e.translationY / sp;
      // Past either end: rising friction instead of a hard stop.
      const over = raw < 0 ? raw : raw > last ? raw - last : 0;
      offset.set(raw - over + over * 0.25);
    })
    .onEnd(e => {
      const target = Math.round(Math.min(last, Math.max(0, offset.get() - e.velocityY / sp / 12)));
      // One flick moves at most two beads, the way fingers really move them.
      const from = Math.round(start.get());
      const t = Math.max(from - 2, Math.min(from + 2, target));
      offset.set(withSpring(t, SPRING));
    });

  const step = (n: number) => {
    const t = Math.min(last, Math.max(0, Math.round(offset.get()) + n));
    offset.set(reduced ? t : withSpring(t, SPRING));
  };

  const finish = () => {
    prayerHaptic();
    setFinished(true);
    AsyncStorage.removeItem(storeKey).catch(() => {});
  };

  const restart = () => {
    setFinished(false);
    offset.set(withSpring(0, SPRING));
  };

  const bead = beads[index];
  const prayer = PRAYERS[bead.prayer];
  const wood = theme.isDark ? '#A8754F' : '#8A5A3C';

  if (!fonts) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <BackButton />
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 16 }}>
          {(['rosary', 'simple'] as const).map(m => (
            <PressScale key={m} haptic="select" accessibilityRole="tab" accessibilityState={{ selected: mode === m }} onPress={() => setMode(m)}>
              <Text style={[styles.tab, { color: mode === m ? theme.ink : theme.muted }]}>{m === 'rosary' ? 'Rosary' : 'Simple beads'}</Text>
              <View style={{ height: 2, marginTop: 3, borderRadius: 1, backgroundColor: mode === m ? theme.accent : 'transparent' }} />
            </PressScale>
          ))}
        </View>
      </View>

      <GestureDetector gesture={pan}>
        <View style={{ height: chainH, overflow: 'hidden' }} accessibilityLabel="Swipe up for the next bead">
          {/* where your fingers hold the strand */}
          <View style={[styles.hold, { top: cy - 30, backgroundColor: theme.accent, opacity: theme.isDark ? 0.16 : 0.1 }]} />
          <Cord count={beads.length} offset={offset} cx={cx} cy={cy} sp={sp} color={theme.ink} w={W} h={chainH} />
          {beads.map((b, i) =>
            Math.abs(i - index) <= VISIBLE + 2 ? (
              <BeadView key={`${mode}${i}`} i={i} bead={b} offset={offset} cx={cx} cy={cy} sp={sp} wood={wood} />
            ) : null,
          )}
          <Text style={[styles.mysteryTag, { color: theme.muted, top: 10 }]}>
            {mode === 'rosary' ? `${set} Mysteries, for ${new Date().toLocaleDateString('en', { weekday: 'long' })}` : 'Swipe up, one bead at a time'}
          </Text>
        </View>
      </GestureDetector>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, marginBottom: insets.bottom + 14 }]}>
        {finished ? (
          <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 }}>
            <Text style={[styles.amen, { color: theme.ink }]}>Amen.</Text>
            <Text style={[styles.place, { color: theme.inkSoft, textAlign: 'center' }]}>
              {mode === 'rosary' ? 'The whole rosary, prayed.' : `${beads.length - 2} times, prayed.`}
            </Text>
            <PressScale accessibilityRole="button" onPress={restart} style={[styles.btn, { borderColor: theme.line, marginTop: 10 }]}>
              <Text style={[styles.btnText, { color: theme.ink }]}>Begin again</Text>
            </PressScale>
          </Animated.View>
        ) : (
          <>
            <Animated.View key={`${mode}${index}`} entering={FadeIn.duration(220)} style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                <Text style={[styles.prayerName, { color: theme.ink }]}>{prayer.name}</Text>
                {bead.count ? <Text style={[styles.count, { color: theme.accent }]}>{bead.count}</Text> : null}
              </View>
              <Text style={[styles.place, { color: theme.inkSoft }]}>{bead.place}</Text>
              <ScrollView style={{ marginTop: 10 }} showsVerticalScrollIndicator={false}>
                <Text style={[styles.text, { color: theme.ink }]}>{prayer.text}</Text>
              </ScrollView>
            </Animated.View>
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <PressScale accessibilityRole="button" accessibilityLabel="Previous bead" disabled={index === 0} onPress={() => step(-1)}
                style={[styles.btn, { borderColor: theme.line, opacity: index === 0 ? 0.4 : 1 }]}>
                <Text style={[styles.btnText, { color: theme.inkSoft }]}>Back</Text>
              </PressScale>
              {index === last ? (
                <PressScale accessibilityRole="button" onPress={finish} style={[styles.btn, { flex: 1, backgroundColor: theme.accent, borderColor: theme.accent }]}>
                  <Text style={[styles.btnText, { color: theme.accentInk }]}>Amen</Text>
                </PressScale>
              ) : (
                <PressScale accessibilityRole="button" accessibilityLabel="Next bead" onPress={() => step(1)}
                  style={[styles.btn, { flex: 1, borderColor: theme.line }]}>
                  <Text style={[styles.btnText, { color: theme.ink }]}>Next bead</Text>
                </PressScale>
              )}
              {mode === 'simple' && index === 0 ? (
                <PressScale
                  accessibilityRole="button"
                  accessibilityLabel="Change the prayer"
                  onPress={() => setSimplePrayer(p => SIMPLE_PRAYERS[(SIMPLE_PRAYERS.indexOf(p) + 1) % SIMPLE_PRAYERS.length])}
                  style={[styles.btn, { borderColor: theme.line }]}>
                  <Text style={[styles.btnText, { color: theme.inkSoft }]}>Change</Text>
                </PressScale>
              ) : null}
            </View>
            {mode === 'simple' && index === 0 ? (
              <Text style={[styles.place, { color: theme.muted, marginTop: 8 }]}>On each bead: {PRAYERS[simplePrayer].text}</Text>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { fontFamily: LF.semi, fontSize: 15 },
  hold: { position: 'absolute', left: 0, right: 0, height: 60 },
  mysteryTag: { position: 'absolute', left: 22, right: 22, fontFamily: LF.medium, fontSize: 13, textAlign: 'center' },
  card: { flex: 1, marginHorizontal: 16, borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, padding: 20 },
  prayerName: { fontFamily: LF.semi, fontSize: 22, flexShrink: 1 },
  count: { fontFamily: LF.bold, fontSize: 15 },
  place: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  text: { fontFamily: LF.medium, fontSize: 17, lineHeight: 27 },
  amen: { fontFamily: LF.bold, fontSize: 38 },
  btn: { borderWidth: 1, borderRadius: 999, paddingVertical: 13, paddingHorizontal: 18, alignItems: 'center' },
  btnText: { fontFamily: LF.semi, fontSize: 15 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
