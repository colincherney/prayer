// Experiment: Candle wall (flag candleWall). A votive stand in a dark chapel. Light a candle for an intention; it
// burns down over a day beside everyone else's, and anyone can stop to pray at one. Anonymous: a candle shows only
// what it's for and how long ago it was lit.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import {
  BURN_MS,
  Candle,
  hash01,
  Intention,
  INTENTIONS,
  localCandles,
  MAX_MINE,
  timeAgo,
  timeLeft,
} from '@/experiments/candles/service';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';

const NIGHT = '#17111F';
const NIGHT_LOW = '#2B1D1C';
const CREAM = '#F6EBD6';
const CREAM_SOFT = 'rgba(246,235,214,0.68)';
const FLAME = '#F4B860';
const IRON = '#3B2C2A';
const IRON_HI = '#5A443C';
const FRAME = '#120C16';
const TIERS = [6, 7, 8];
const PET = 64;
const EMBERS = 7;

/* ---------------------------------------------- one candle ---------------------------------------------- */

function CandleView({
  candle,
  x,
  shelfY,
  w,
  maxH,
  now,
  selected,
  flare,
  fresh,
  onPress,
}: {
  candle: Candle;
  x: number;
  shelfY: number;
  w: number;
  maxH: number;
  now: number;
  selected: boolean;
  flare: number;
  fresh: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const left = Math.max(0, 1 - (now - candle.litAt) / BURN_MS);
  const bodyH = maxH * (0.22 + 0.78 * left);
  const flameW = w * 0.62;
  const flameH = w * 1.15;
  const seed = hash01(candle.litAt % 100000);

  const flicker = useSharedValue(0.5);
  const lit = useSharedValue(fresh ? 0 : 1);
  const boost = useSharedValue(0);

  useEffect(() => {
    if (reduced) return;
    flicker.set(withRepeat(withTiming(1, { duration: 1300 + seed * 1100, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(flicker);
  }, [reduced, seed, flicker]);

  useEffect(() => {
    if (fresh) lit.set(withSpring(1, { damping: 7, stiffness: 120, mass: 0.8 }));
  }, [fresh, lit]);

  const firstFlare = useRef(flare);
  useEffect(() => {
    if (flare === firstFlare.current) return;
    boost.set(withSequence(withTiming(1, { duration: 260, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 1400 })));
  }, [flare, boost]);

  const flameStyle = useAnimatedStyle(() => {
    const f = flicker.get();
    return {
      transform: [
        { translateY: flameH / 2 },
        { scaleY: lit.get() * (0.9 + f * 0.16 + boost.get() * 0.45) },
        { scaleX: lit.get() * (1.04 - f * 0.08 + boost.get() * 0.15) },
        { rotate: `${(f - 0.5) * (5 + seed * 4)}deg` },
        { translateY: -flameH / 2 },
      ],
    };
  });
  const glowStyle = useAnimatedStyle(() => ({
    opacity: lit.get() * (0.55 + flicker.get() * 0.2 + boost.get() * 0.3),
    transform: [{ scale: 0.92 + flicker.get() * 0.1 + boost.get() * 0.35 }],
  }));

  const glow = w * (selected ? 4.4 : 3.2);
  const top = shelfY - bodyH - flameH;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: x - glow / 2, top: top - glow / 2 + flameH * 0.55, width: glow, height: glow + bodyH + flameH * 0.4 }}>
      {/* the halo: three flat discs of light, as round every flame in the newer art */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: glow, height: glow, alignItems: 'center', justifyContent: 'center' }, glowStyle]}>
        {[1, 0.64, 0.36].map((part, i) => (
          <View key={i} style={{ position: 'absolute', width: glow * part, height: glow * part, borderRadius: glow, backgroundColor: i === 0 ? '#E0763A' : FLAME, opacity: (selected ? [0.1, 0.16, 0.22] : [0.07, 0.11, 0.15])[i] }} />
        ))}
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: glow / 2 - w / 2, top: glow / 2 - flameH * 0.55, width: w }}>
        <Animated.View style={[{ width: flameW, height: flameH, alignSelf: 'center' }, flameStyle]}>
          <Svg width={flameW} height={flameH} viewBox="0 0 20 34">
            <Path d="M10 1 C14 9 18 14 18 22 C18 29 14.4 33 10 33 C5.6 33 2 29 2 22 C2 14 6 9 10 1 Z" fill={FLAME} />
            <Path d="M10 12 C12.4 17 14 19.5 14 24 C14 28 12.2 30.5 10 30.5 C7.8 30.5 6 28 6 24 C6 19.5 7.6 17 10 12 Z" fill="#FFF1C9" />
          </Svg>
        </Animated.View>
        <View style={{ width: 1.6, height: 4, backgroundColor: '#2A1A14', alignSelf: 'center', marginTop: -2 }} />
        <Svg width={w} height={bodyH}>
          {/* wax in two flat tones: lit on the left, in shade on the right */}
          <Rect x={0} y={2} width={w} height={bodyH - 2} rx={w * 0.18} fill="#FBF2DF" />
          <Path
            d={`M${w * 0.6} 2 H${w - w * 0.18} Q${w} 2 ${w} ${2 + w * 0.18} V${bodyH - w * 0.18} Q${w} ${bodyH} ${w - w * 0.18} ${bodyH} H${w * 0.6} Z`}
            fill="#D8C59F"
          />
          {/* the melted pool on top, lit from the flame */}
          <Ellipse cx={w / 2} cy={4} rx={w / 2 - 0.5} ry={3.4} fill="#FFE7B5" />
          {/* a drip or two, placed by the candle's own seed */}
          <Path
            d={`M${w * (0.18 + seed * 0.3)} 4 q2 ${6 + seed * 10} 0 ${10 + seed * 12} q-2 -4 -2 -10 Z`}
            fill="#FBF2DF"
            opacity={0.9}
          />
          {candle.mine ? (
            <Rect x={w * 0.2} y={bodyH - 7} width={w * 0.6} height={2} rx={1} fill="#C8643C" opacity={0.85} />
          ) : null}
        </Svg>
      </View>
      {/* Only the candle itself takes taps; the glows overlap their neighbours. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`A candle lit ${candle.intent}, ${timeAgo(now - candle.litAt)}${candle.mine ? ', yours' : ''}`}
        onPress={onPress}
        style={{ position: 'absolute', left: glow / 2 - w * 0.72, top: glow / 2 - flameH * 0.55, width: w * 1.44, height: flameH + bodyH + 4 }}
      />
    </View>
  );
}

/* ---------------------------------------------- embers ---------------------------------------------- */

/** One spark lifting off the candles and fading as it climbs. */
function Ember({ i, w, top, bottom }: { i: number; w: number; top: number; bottom: number }) {
  const reduced = useReducedMotion();
  const p = useSharedValue(0);
  const x0 = w * (0.2 + hash01(i * 5.3) * 0.6);
  const drift = (hash01(i * 9.1) - 0.5) * 50;
  useEffect(() => {
    if (reduced) return;
    const dur = 5200 + hash01(i * 2.7) * 3800;
    p.set(withDelay(hash01(i * 4.4) * 4000, withRepeat(withTiming(1, { duration: dur, easing: Easing.out(Easing.quad) }), -1, false)));
    return () => cancelAnimation(p);
  }, [reduced, i, p]);
  const style = useAnimatedStyle(() => {
    const t = p.get();
    return {
      opacity: t < 0.1 ? t * 8 : (1 - t) * 0.9,
      transform: [{ translateX: x0 + Math.sin(t * 6 + i) * 8 + drift * t }, { translateY: bottom - (bottom - top + 80) * t }],
    };
  });
  if (reduced) return null;
  return <Animated.View pointerEvents="none" style={[styles.ember, style]} />;
}

function Embers({ w, top, bottom }: { w: number; top: number; bottom: number }) {
  return (
    <>
      {Array.from({ length: EMBERS }, (_, i) => (
        <Ember key={i} i={i} w={w} top={top} bottom={bottom} />
      ))}
    </>
  );
}

/* ---------------------------------------------- the chapel ---------------------------------------------- */

function Chapel({ w, h }: { w: number; h: number }) {
  const winW = Math.min(150, w * 0.38);
  const winH = winW * 1.55;
  const wx = (w - winW) / 2;
  const wy = h * 0.09;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={NIGHT} />
          <Stop offset="0.65" stopColor="#22171F" />
          <Stop offset="1" stopColor={NIGHT_LOW} />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#sky)" />
      {/* stone courses, barely there */}
      {Array.from({ length: Math.ceil(h / 46) }, (_, i) => (
        <Rect key={i} x={0} y={i * 46} width={w} height={1} fill="#ffffff" opacity={0.025} />
      ))}
      {/* the tall window, moonlit: flat panes in a dark stone frame, two discs of moonlight round it */}
      <Circle cx={w / 2} cy={wy + winH * 0.35} r={winW * 1.1} fill="#9FB0D8" opacity={0.05} />
      <Circle cx={w / 2} cy={wy + winH * 0.35} r={winW * 0.78} fill="#9FB0D8" opacity={0.06} />
      <Path
        d={`M${wx - 3} ${wy + winH} V${wy + winW / 2} A${winW / 2 + 3} ${winW / 2 + 3} 0 0 1 ${wx + winW + 3} ${wy + winW / 2} V${wy + winH} Z`}
        fill={FRAME}
      />
      <Path d={`M${wx + 3} ${wy + winH} V${wy + winW / 2} A${winW / 2 - 3} ${winW / 2 - 3} 0 0 1 ${wx + winW - 3} ${wy + winW / 2} V${wy + winH} Z`} fill="#2E3A66" />
      <Rect x={wx + 3} y={wy + winH * 0.62} width={winW - 6} height={winH * 0.38} fill="#3B3760" />
      <Circle cx={w / 2} cy={wy + winW * 0.48} r={winW * 0.16 + 1.5} fill={FRAME} />
      <Circle cx={w / 2} cy={wy + winW * 0.48} r={winW * 0.16 - 1.5} fill="#4A5A8E" />
      <Rect x={w / 2 - 2} y={wy + winW * 0.64 + 1.5} width={4} height={winH - winW * 0.64 - 1.5} fill={FRAME} />
      <Rect x={w / 2 - 2} y={wy} width={4} height={winW * 0.32 - 1.5} fill={FRAME} />
      <Rect x={wx} y={wy + winH * 0.62 - 2} width={winW} height={4} fill={FRAME} />
      <Rect x={wx - 10} y={wy + winH} width={winW + 20} height={8} rx={2} fill="#2A1F26" />
    </Svg>
  );
}

function Stand({ w, shelves, cw }: { w: number; shelves: number[]; cw: number }) {
  const bottom = shelves[shelves.length - 1] + 40;
  return (
    <Svg width={w} height={bottom + 20} style={StyleSheet.absoluteFill} pointerEvents="none">
      {shelves.map((y, i) => {
        const n = TIERS[i];
        const span = n * cw * 1.55 + cw;
        const x0 = (w - span) / 2;
        return (
          <React.Fragment key={i}>
            {/* sand tray */}
            <Rect x={x0} y={y - 3} width={span} height={10} rx={3} fill={IRON} />
            <Rect x={x0} y={y - 3} width={span} height={5} rx={2.5} fill={IRON_HI} />
            <Rect x={x0 + 3} y={y - 4} width={span - 6} height={3} rx={1.5} fill="#8A6A4E" opacity={0.6} />
            <Rect x={x0 + 8} y={y + 7} width={4} height={(shelves[i + 1] ?? bottom) - y} fill={IRON} />
            <Rect x={x0 + span - 12} y={y + 7} width={4} height={(shelves[i + 1] ?? bottom) - y} fill={IRON} />
          </React.Fragment>
        );
      })}
      <Rect x={w * 0.1} y={bottom} width={w * 0.8} height={12} rx={4} fill={IRON} />
    </Svg>
  );
}

/* ---------------------------------------------- light-a-candle sheet ---------------------------------------------- */

function LightSheet({
  visible,
  onClose,
  onLight,
}: {
  visible: boolean;
  onClose: () => void;
  onLight: (intent: Intention, note: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const [intent, setIntent] = useState<Intention | null>(null);
  const [note, setNote] = useState('');
  const hold = useSharedValue(0);

  const finish = useCallback(() => {
    if (!intent) return;
    authHaptic('success');
    onLight(intent, note);
  }, [intent, note, onLight]);

  const fill = useAnimatedStyle(() => ({ width: `${hold.get() * 100}%` }));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.sheetWrap} pointerEvents="box-none">
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}>
          <View style={styles.grabber} />
          <Text style={styles.sheetTitle}>Light a candle</Text>
          <Text style={styles.sheetSub}>Who is it for? Only this shows on the wall.</Text>
          <View style={styles.intentGrid}>
            {INTENTIONS.map(i => {
              const on = intent === i;
              return (
                <PressScale
                  key={i}
                  haptic="select"
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setIntent(i)}
                  style={[styles.intent, on && styles.intentOn]}>
                  <Text style={[styles.intentText, on && { color: CREAM }]}>{i}</Text>
                </PressScale>
              );
            })}
          </View>
          <TextInput
            value={note}
            onChangeText={setNote}
            maxLength={80}
            placeholder="A few words, if you like"
            placeholderTextColor="rgba(246,235,214,0.38)"
            style={styles.note}
          />
          <Text style={styles.noteHint}>Your words stay on this phone. No one else ever sees them.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hold to light the candle"
            accessibilityState={{ disabled: !intent }}
            disabled={!intent}
            onPressIn={() => {
              authHaptic('press');
              hold.set(
                withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }, done => {
                  if (done) scheduleOnRN(finish);
                }),
              );
            }}
            onPressOut={() => {
              if (hold.get() < 1) hold.set(withTiming(0, { duration: 260 }));
            }}
            style={[styles.holdBtn, !intent && { opacity: 0.4 }]}>
            <Animated.View style={[styles.holdFill, fill]} />
            <Text style={styles.holdText}>{intent ? 'Hold to light' : 'Choose who it’s for'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ---------------------------------------------- screen ---------------------------------------------- */

export default function CandleWall() {
  const fonts = useLabFonts();
  useTheme();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const [now, setNow] = useState(() => Date.now());
  const [candles, setCandles] = useState<Candle[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [sheet, setSheet] = useState(false);
  // A fresh sheet (no choice, no words) each time it opens.
  const [sheetKey, setSheetKey] = useState(0);
  const [fresh, setFresh] = useState<string | null>(null);
  const [flares, setFlares] = useState<Record<string, number>>({});
  const [petHop, setPetHop] = useState(0);

  const refresh = useCallback(async () => {
    const t = Date.now();
    const list = await localCandles.list(t);
    setNow(t);
    setCandles(list);
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, 60000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [refresh]);

  const standTop = Math.max(insets.top + 250, H * 0.36);
  // Fit the stand across the width and between the title and the button (with room for your companion below it).
  const roomBelow = H - insets.bottom - 16 - 56 - 70;
  const cw = Math.min(26, (W - 60) / (TIERS[2] * 1.55 + 1), (roomBelow - standTop - 40) / 12.2);
  const maxH = cw * 2.6;
  const gap = maxH + cw * 1.6;
  const shelves = TIERS.map((_, i) => standTop + maxH + cw * 1.2 + i * gap);

  // Seats on the stand. Yours go front and center; everyone else's take the rest by age, newest at the front.
  const placed = useMemo(() => {
    const seats: { x: number; y: number; tier: number }[] = [];
    [2, 1, 0].forEach(t => {
      const n = TIERS[t];
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2));
      order.forEach(i => seats.push({ x: W / 2 + (i - (n - 1) / 2) * cw * 1.55, y: shelves[t], tier: t }));
    });
    const sorted = [...candles].sort((a, b) => (a.mine === b.mine ? b.litAt - a.litAt : a.mine ? -1 : 1));
    return sorted.slice(0, seats.length).map((c, i) => ({ candle: c, ...seats[i] })).sort((a, b) => a.tier - b.tier);
  }, [candles, W, cw, shelves]);

  const mine = candles.filter(c => c.mine).length;
  const sel = candles.find(c => c.id === selected) ?? null;

  const light = useCallback(async (intent: Intention, note: string) => {
    setSheet(false);
    const c = await localCandles.light(intent, note, Date.now());
    setFresh(c.id);
    setPetHop(h => h + 1);
    setSelected(c.id);
    await refresh();
  }, [refresh]);

  const prayAt = useCallback(async (c: Candle) => {
    if (c.prayedByMe) return;
    authHaptic('success');
    setFlares(f => ({ ...f, [c.id]: (f[c.id] ?? 0) + 1 }));
    setPetHop(h => h + 1);
    await localCandles.prayAt(c.id);
    await refresh();
  }, [refresh]);

  return (
    <View style={{ flex: 1, backgroundColor: NIGHT }}>
      <StatusBar barStyle="light-content" />
      <Chapel w={W} h={H} />
      <Stand w={W} shelves={shelves} cw={cw} />
      <Embers w={W} top={standTop} bottom={shelves[2]} />
      <Pressable accessibilityElementsHidden importantForAccessibility="no" style={StyleSheet.absoluteFill} onPress={() => setSelected(null)} />
      {placed.map(p => (
        <CandleView
          key={p.candle.id}
          candle={p.candle}
          x={p.x}
          shelfY={p.y}
          w={cw}
          maxH={maxH}
          now={now}
          selected={selected === p.candle.id}
          flare={flares[p.candle.id] ?? 0}
          fresh={fresh === p.candle.id}
          onPress={() => {
            authHaptic('select');
            setSelected(s => (s === p.candle.id ? null : p.candle.id));
          }}
        />
      ))}
      {/* your companion keeps watch on the floor by the stand, warmed by the candles */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, top: shelves[2] + 52 - petFeetOffset(PET) }}>
        <ScreenPet size={PET} warm hop={petHop} interactive />
      </View>

      <View style={{ position: 'absolute', left: 22, right: 22, top: insets.top + 8 }} pointerEvents="box-none">
        <BackButton bg="rgba(246,235,214,0.1)" color={CREAM} />
        {fonts ? (
          <>
            <Text accessibilityRole="header" style={styles.title}>Candle wall</Text>
            <Text style={styles.sub}>
              {candles.length} {candles.length === 1 ? 'candle is' : 'candles are'} burning tonight. Tap one to see what it{'’'}s for.
            </Text>
          </>
        ) : null}
      </View>

      {fonts ? (
        <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]} pointerEvents="box-none">
          {sel ? (
            <Animated.View key={sel.id} entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)} style={styles.caption}>
              <Text style={styles.capTitle}>A candle {sel.intent}</Text>
              <Text style={styles.capMeta}>
                {sel.mine ? 'Yours. ' : ''}Lit {timeAgo(now - sel.litAt)}, {timeLeft(BURN_MS - (now - sel.litAt))}.
              </Text>
              {sel.mine && sel.note ? <Text style={styles.capNote}>{sel.note}</Text> : null}
              <Text style={styles.capMeta}>
                {sel.prayers === 0
                  ? 'No one has stopped here yet.'
                  : `${sel.prayers} ${sel.prayers === 1 ? 'person has' : 'people have'} stopped to pray here.`}
              </Text>
              {!sel.mine ? (
                <PressScale
                  haptic={null}
                  accessibilityRole="button"
                  onPress={() => prayAt(sel)}
                  style={[styles.prayBtn, sel.prayedByMe && styles.prayBtnDone]}>
                  <Text style={[styles.prayText, sel.prayedByMe && { color: FLAME }]}>
                    {sel.prayedByMe ? 'You prayed here' : 'Stop and pray'}
                  </Text>
                </PressScale>
              ) : null}
            </Animated.View>
          ) : (
            <PressScale
              accessibilityRole="button"
              disabled={mine >= MAX_MINE}
              onPress={() => {
                setSheetKey(k => k + 1);
                setSheet(true);
              }}
              style={[styles.lightBtn, mine >= MAX_MINE && { opacity: 0.5 }]}>
              <Text style={styles.lightText}>
                {mine >= MAX_MINE ? 'Your three candles are still burning' : 'Light a candle'}
              </Text>
            </PressScale>
          )}
        </View>
      ) : null}

      <LightSheet key={sheetKey} visible={sheet} onClose={() => setSheet(false)} onLight={light} />
    </View>
  );
}

const styles = StyleSheet.create({
  ember: { position: 'absolute', left: 0, top: 0, width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#FFD9A0' },
  title: { fontFamily: LF.semi, fontSize: 34, color: CREAM, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 14.5, lineHeight: 21, color: CREAM_SOFT, marginTop: 4, maxWidth: 300 },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 0 },
  lightBtn: {
    backgroundColor: '#C8643C',
    borderRadius: 999,
    paddingVertical: 17,
    alignItems: 'center',
  },
  lightText: { fontFamily: LF.semi, fontSize: 16, color: CREAM },
  caption: {
    backgroundColor: 'rgba(23,17,31,0.92)',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(244,184,96,0.35)',
    padding: 20,
    gap: 6,
  },
  capTitle: { fontFamily: LF.semi, fontSize: 21, color: CREAM },
  capMeta: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, color: CREAM_SOFT },
  capNote: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM, marginVertical: 4 },
  prayBtn: {
    marginTop: 8,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: 'rgba(244,184,96,0.16)',
  },
  prayBtnDone: { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(244,184,96,0.4)' },
  prayText: { fontFamily: LF.semi, fontSize: 15, color: CREAM },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#211827',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(246,235,214,0.25)', alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontFamily: LF.semi, fontSize: 26, color: CREAM },
  sheetSub: { fontFamily: LF.medium, fontSize: 14, color: CREAM_SOFT, marginTop: 4, marginBottom: 14 },
  intentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  intent: {
    width: '48.5%',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(246,235,214,0.14)',
  },
  intentOn: { borderColor: FLAME, backgroundColor: 'rgba(244,184,96,0.12)' },
  intentText: { fontFamily: LF.medium, fontSize: 14.5, color: CREAM_SOFT },
  note: {
    marginTop: 16,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    backgroundColor: 'rgba(246,235,214,0.06)',
    color: CREAM,
    fontFamily: LF.medium,
    fontSize: 15,
  },
  noteHint: { fontFamily: LF.medium, fontSize: 12, color: 'rgba(246,235,214,0.45)', marginTop: 6 },
  holdBtn: {
    marginTop: 18,
    borderRadius: 999,
    height: 56,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(200,100,60,0.35)',
  },
  holdFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: '#C8643C' },
  holdText: { fontFamily: LF.semi, fontSize: 16, color: CREAM },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
