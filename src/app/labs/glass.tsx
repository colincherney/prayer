// Experiment: Chapel window (flag stainedGlass). Every person you pray for sets one piece of glass in a pointed
// chapel window: the light closes in from the edges until the medallion in the middle is lit last. A finished window
// shows its verse and goes into the row of finished windows, and a new one in different colors begins.
// Pieces set since your last visit light up one by one. Tap a piece to see the day it was set.
// Reads the prayers you've offered (fetchOfferedPrayerHistory), the same history the streak uses. Geometry and
// themes are in src/experiments/glass/window.ts.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { ScreenPet, petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { othersRoute } from '@/experiments/flags';
import {
  ARCH_PATH,
  MEDALLION,
  MEDAL_PATH,
  PANES,
  SLIVERS,
  SYMBOLS,
  TOTAL,
  VH,
  VW,
  orderFor,
  paneColor,
  themeFor,
  unlitColor,
} from '@/experiments/glass/window';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { useAuth } from '@/lib/auth';
import { router } from '@/lib/nav';
import { fetchOfferedPrayerHistory } from '@/lib/prayerHistory';

const APath = Animated.createAnimatedComponent(Path);

const WALL = '#19161D';
const FLOOR = '#211D27';
const LEAD = '#121016';
const STONE = '#5E5862';
const CREAM = '#F3E8D6';
const CREAM_SOFT = 'rgba(243,232,214,0.66)';
const KEY = 'saint.labs.glass.seen';
/** The window's viewBox, with room for the stone frame and the sill. */
const BOX_W = VW + 20;
const BOX_H = VH + 24;
const THUMB = 58;

const { cx: MX, cy: MY, r: MR } = MEDALLION;

type PieceProps = { d: string; color: string; dark: string; lit: boolean; stroke?: number; onPress?: () => void };

function Piece({ d, color, dark, lit, stroke = 2.5, onPress }: PieceProps) {
  return <Path d={d} fill={lit ? color : dark} stroke={LEAD} strokeWidth={stroke} onPress={onPress} />;
}

/** A piece that was set since your last visit: dark first, then the light comes through. */
function NewPiece({ d, color, dark, stroke = 2.5, delay, onPress }: PieceProps & { delay: number }) {
  const reduced = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withDelay(reduced ? 0 : delay, withTiming(1, { duration: reduced ? 0 : 700 })));
  }, [delay, reduced, v]);
  const props = useAnimatedProps(() => ({ fillOpacity: v.get() }));
  return (
    <>
      <Path d={d} fill={dark} stroke={LEAD} strokeWidth={stroke} />
      <APath d={d} fill={color} stroke={LEAD} strokeWidth={stroke} animatedProps={props} onPress={onPress} />
    </>
  );
}

type WindowProps = {
  /** Which window: picks its colors, symbol and the order its pieces are set in. */
  w: number;
  /** How many pieces are set, 0 to TOTAL. */
  lit: number;
  width: number;
  /** Pieces from this place in the order onward light up one after another. */
  animateFrom?: number | null;
  /** Called with the piece's place in the order. */
  onPiece?: (place: number) => void;
};

const GlassWindow = memo(function GlassWindow({ w, lit, width, animateFrom, onPiece }: WindowProps) {
  const theme = themeFor(w);
  // place[i] = when pane i is set (the medallion is index PANES.length, always last).
  const place = useMemo(() => {
    const out: number[] = new Array(TOTAL).fill(0);
    orderFor(w).forEach((pane, i) => (out[pane] = i));
    return out;
  }, [w]);

  const piece = (key: string, d: string, at: number, color: string, dark: string, stroke?: number) => {
    const isLit = at < lit;
    const press = onPiece ? () => onPiece(at) : undefined;
    return isLit && animateFrom != null && at >= animateFrom ? (
      <NewPiece key={key} d={d} color={color} dark={dark} lit stroke={stroke} delay={350 + (at - animateFrom) * 110} onPress={press} />
    ) : (
      <Piece key={key} d={d} color={color} dark={dark} lit={isLit} stroke={stroke} onPress={press} />
    );
  };

  const last = TOTAL - 1;
  const symbolSize = MR * 1.36;
  return (
    <Svg width={width} height={(width * BOX_H) / BOX_W} viewBox={`-10 -10 ${BOX_W} ${BOX_H}`}>
      <Defs>
        <ClipPath id="glassArch">
          <Path d={ARCH_PATH} />
        </ClipPath>
        <LinearGradient id="glassSheen" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.2} />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <G clipPath="url(#glassArch)">
        <Rect x={0} y={0} width={VW} height={VH} fill="#25222C" />
        {SLIVERS.map((s, i) => piece(`s${i}`, s.d, place[s.owner], paneColor(theme, PANES[s.owner]), unlitColor(PANES[s.owner])))}
        {PANES.map((p, i) => piece(`p${i}`, p.d, place[i], paneColor(theme, p), unlitColor(p)))}
        {piece('medal', MEDAL_PATH, last, theme.medal, '#1F1C25', 3.5)}
        <G transform={`translate(${MX - symbolSize / 2} ${MY - symbolSize / 2}) scale(${symbolSize / 40})`}>
          {piece('symbol', SYMBOLS[theme.symbol], last, theme.symbolColor, '#34303C', 0)}
        </G>
        <Path d={ARCH_PATH} fill="url(#glassSheen)" pointerEvents="none" />
      </G>
      {/* the stone around it, and the sill */}
      <Path d={ARCH_PATH} fill="none" stroke={STONE} strokeWidth={12} strokeLinejoin="round" />
      <Path d={ARCH_PATH} fill="none" stroke="#3A353F" strokeWidth={1.5} />
      <Rect x={-10} y={VH + 3} width={BOX_W} height={10} rx={3} fill="#6A636E" />
    </Svg>
  );
});

/** The colors the window throws on the floor: the lit pieces again, laid flat and slanted. */
const FloorLight = memo(function FloorLight({ w, lit, scale }: { w: number; lit: number; scale: number }) {
  const theme = themeFor(w);
  const order = useMemo(() => orderFor(w), [w]);
  const panes = order.slice(0, lit).filter(i => i < PANES.length);
  return (
    <Svg width={(VW + 60) * scale} height={132 * scale} viewBox={`-60 0 ${VW + 60} 132`} pointerEvents="none">
      <Defs>
        <ClipPath id="glassFloor">
          <Path d={ARCH_PATH} />
        </ClipPath>
      </Defs>
      <G transform={`skewX(-22) scale(1, -0.33) translate(0, ${-VH})`} opacity={0.22}>
        <G clipPath="url(#glassFloor)">
          {panes.map(i => (
            <Path key={i} d={PANES[i].d} fill={paneColor(theme, PANES[i])} />
          ))}
          {lit >= TOTAL ? <Path d={MEDAL_PATH} fill={theme.medal} /> : null}
        </G>
      </G>
    </Svg>
  );
});

const fmtDay = (ms: number) => new Date(ms).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });

export default function ChapelWindow() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const { session } = useAuth();
  const userId = session?.user.id;

  // When each prayer was offered, oldest first. One prayer, one piece.
  const [stamps, setStamps] = useState<number[] | null>(null);
  // How many pieces had been set the last time the window was looked at.
  const [before, setBefore] = useState(0);
  const shown = useRef<number | null>(null);
  // A finished window being looked at, or null for the one in progress.
  const [viewing, setViewing] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let live = true;
      (async () => {
        const [stored, res] = await Promise.all([
          shown.current == null ? AsyncStorage.getItem(KEY).catch(() => null) : null,
          fetchOfferedPrayerHistory(userId),
        ]);
        if (!live || res.error) return;
        const list = (res.data ?? []).map(r => new Date(r.created_at as string).getTime()).reverse();
        const was = Math.min(shown.current ?? (Number(stored) || 0), list.length);
        if (shown.current === list.length) return;
        shown.current = list.length;
        AsyncStorage.setItem(KEY, String(list.length)).catch(() => {});
        setBefore(was);
        setStamps(list);
        const finishedNow = Math.floor(list.length / TOTAL);
        if (was > 0 && Math.floor(was / TOTAL) < finishedNow) {
          // A window was finished since the last look: show it first.
          setViewing(finishedNow - 1);
          setNote('Finished. A new window has begun beside it.');
          authHaptic('success');
        } else if (list.length > was) {
          softHaptic();
        }
      })();
      return () => {
        live = false;
      };
    }, [userId]),
  );

  const count = stamps?.length ?? 0;
  const done = Math.floor(count / TOTAL);
  const w = viewing ?? done;
  const start = w * TOTAL;
  const lit = Math.max(0, Math.min(TOTAL, count - start));
  const theme = themeFor(w);
  // Only the windows touched since the last look light up piece by piece.
  const animateFrom = w >= Math.floor(before / TOTAL) && w >= done - 1 && before - start < lit ? Math.max(0, before - start) : null;

  const onPiece = useCallback(
    (place: number) => {
      softHaptic();
      const at = stamps?.[start + place];
      if (place < lit && at != null) setNote(`This piece was set on ${fmtDay(at)}.`);
      else if (place === lit) setNote('This piece is next. It waits for the next person you pray for.');
      else setNote('Still dark. One prayer sets one piece.');
    },
    [stamps, start, lit],
  );

  const finished = useMemo(() => Array.from({ length: done }, (_, i) => done - 1 - i), [done]);

  if (!fonts) return <View style={{ flex: 1, backgroundColor: WALL }} />;

  const ww = Math.min(W * 0.62, 260, (H * 0.43 * BOX_W) / BOX_H);
  const scale = ww / BOX_W;
  const floorH = 136 * scale;
  const pet = Math.min(66, ww * 0.3);
  const full = lit >= TOTAL;

  return (
    <View style={{ flex: 1, backgroundColor: FLOOR }}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} showsVerticalScrollIndicator={false}>
        {/* the wall, with the window set in it */}
        <View style={{ backgroundColor: WALL, paddingTop: insets.top + 8, paddingBottom: 20 * scale }}>
          <View style={styles.aboveWall} />
          <View style={{ paddingHorizontal: 22 }}>
            <BackButton bg="rgba(243,232,214,0.08)" color={CREAM} />
            <Text accessibilityRole="header" style={styles.title}>The chapel window</Text>
            <Text style={styles.sub}>Every person you pray for sets one piece of glass.</Text>
          </View>
          <View
            accessible
            accessibilityRole="image"
            accessibilityLabel={`${theme.name}, a stained glass window. ${lit} of ${TOTAL} pieces set.`}
            style={{ alignSelf: 'center', marginTop: 18 }}>
            <GlassWindow key={w} w={w} lit={lit} width={ww} animateFrom={animateFrom} onPiece={onPiece} />
          </View>
        </View>

        {/* the floor, where its colors fall */}
        <View style={{ width: ww, height: floorH, alignSelf: 'center' }}>
          <View pointerEvents="none" style={{ position: 'absolute', left: -50 * scale, top: 0 }}>
            <FloorLight w={w} lit={lit} scale={scale} />
          </View>
          <View pointerEvents="box-none" style={{ position: 'absolute', left: ww * 0.74, top: floorH * 0.55 - petFeetOffset(pet) }}>
            <ScreenPet size={pet} watching={!full} warm={lit > 0} interactive />
          </View>
        </View>

        <View style={{ paddingHorizontal: 26, alignItems: 'center' }}>
          <Text style={styles.name}>{theme.name}</Text>
          {full ? (
            <>
              <Text style={styles.verse}>{theme.verse}</Text>
              <Text style={styles.ref}>
                {theme.ref}
                {stamps?.[start + TOTAL - 1] != null ? `. Finished ${fmtDay(stamps[start + TOTAL - 1])}.` : ''}
              </Text>
            </>
          ) : (
            <Text style={styles.verse}>
              {!userId || (stamps && count === 0)
                ? 'The glass is dark for now. Pray for someone and the first piece lights.'
                : `${lit} of ${TOTAL} pieces set. The middle is lit last.`}
            </Text>
          )}
          <Text accessibilityLiveRegion="polite" style={styles.note}>{note ?? ' '}</Text>
        </View>

        {viewing != null ? (
          <PressScale
            accessibilityRole="button"
            onPress={() => {
              setViewing(null);
              setNote(null);
            }}
            style={styles.btn}>
            <Text style={styles.btnText}>See the window in progress</Text>
          </PressScale>
        ) : (
          <PressScale accessibilityRole="button" onPress={() => router.push(othersRoute())} style={styles.btn}>
            <Text style={styles.btnText}>Pray for someone</Text>
          </PressScale>
        )}

        {finished.length ? (
          <View style={{ marginTop: 26 }}>
            <Text style={styles.section}>
              {done === 1 ? 'One finished window' : `${done} finished windows`}
            </Text>
            <FlatList
              horizontal
              data={finished}
              keyExtractor={i => String(i)}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 22, gap: 14, paddingTop: 12 }}
              initialNumToRender={5}
              windowSize={3}
              renderItem={({ item }) => (
                <PressScale
                  haptic="select"
                  accessibilityRole="button"
                  accessibilityLabel={`${themeFor(item).name}, finished`}
                  accessibilityState={{ selected: viewing === item }}
                  onPress={() => {
                    setViewing(item);
                    setNote(null);
                  }}
                  style={{ alignItems: 'center', opacity: viewing == null || viewing === item ? 1 : 0.55 }}>
                  <GlassWindow w={item} lit={TOTAL} width={THUMB} />
                </PressScale>
              )}
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: CREAM, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4 },
  // Keeps the wall color above the page when it is pulled down.
  aboveWall: { position: 'absolute', left: 0, right: 0, top: -800, height: 800, backgroundColor: WALL },
  name: { fontFamily: LF.semi, fontSize: 22, color: CREAM, textAlign: 'center' },
  verse: { fontFamily: LF.medium, fontSize: 15.5, lineHeight: 23, color: CREAM_SOFT, textAlign: 'center', marginTop: 6 },
  ref: { fontFamily: LF.semi, fontSize: 13.5, color: CREAM_SOFT, textAlign: 'center', marginTop: 6 },
  note: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20, color: CREAM, textAlign: 'center', marginTop: 10, minHeight: 20 },
  section: { fontFamily: LF.semi, fontSize: 16, color: CREAM, paddingHorizontal: 22 },
  btn: { marginHorizontal: 22, marginTop: 12, borderRadius: 999, paddingVertical: 16, alignItems: 'center', backgroundColor: '#E9B95C' },
  btnText: { fontFamily: LF.semi, fontSize: 16, color: '#231A12' },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
