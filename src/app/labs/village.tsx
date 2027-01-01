// Experiment: The lane (flag groupVillage). A redesign of the Groups screen as a lane at dusk. Each of your circles is a
// cottage with its windows lit, one for each person praying there, smoke rising from the chimney. Open circles are
// the cottages further down the lane; knock to join. Have a code? Type it on the brass plate at the gate.
// Same data and the same join_group RPC as src/app/groups.tsx.

import { useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
  cancelAnimation,
  Easing,
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useMotionEnabled } from '@/components/pets/anim';
import { authHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { hash01 } from '@/experiments/candles/service';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { useAuth } from '@/lib/auth';
import { LOCAL_KEYS, readForUser, writeForUser } from '@/lib/localCache';
import { router } from '@/lib/nav';
import { supabase } from '@/lib/supabase';

type GroupRow = { id: string; name: string; description: string | null; is_public: boolean; memberCount: number };

const DUSK = '#1B1830';
const DUSK_LOW = '#2E2540';
const CREAM = '#F6EBD6';
const CREAM_SOFT = 'rgba(246,235,214,0.66)';
const WINDOW = '#F7C66A';
const BRASS = '#C9A253';
const OPEN_STEP = 6;

/* ---------------------------------------------- data ---------------------------------------------- */

function useGroupLists() {
  const { session } = useAuth();
  const me = session?.user.id;
  const [saved] = useState(() => readForUser<{ mine: GroupRow[]; pub: GroupRow[] }>(LOCAL_KEYS.groupsList, me));
  const [mine, setMine] = useState<GroupRow[]>(saved?.mine ?? []);
  const [pub, setPub] = useState<GroupRow[]>(saved?.pub ?? []);
  const [loading, setLoading] = useState(!saved);

  const load = useCallback(async () => {
    if (!me) return;
    const [m, p] = await Promise.all([
      supabase.from('group_members').select('group_id, groups(id, name, description, is_public, group_members(count))').eq('user_id', me),
      supabase.from('groups').select('id, name, description, is_public, group_members(count)').eq('is_public', true)
        .order('created_at', { ascending: false }).limit(50),
    ]);
    if (m.error || p.error) {
      setLoading(false);
      return;
    }
    type G = { id: string; name: string; description: string | null; is_public: boolean; group_members: { count: number }[] };
    const toRow = (g: G): GroupRow => ({ id: g.id, name: g.name, description: g.description, is_public: g.is_public, memberCount: g.group_members?.[0]?.count ?? 0 });
    const mineRows = (m.data ?? []).map(r => r.groups as unknown as G | null).filter((g): g is G => !!g).map(toRow);
    const ids = new Set(mineRows.map(g => g.id));
    const pubRows = ((p.data ?? []) as unknown as G[]).map(toRow).filter(g => !ids.has(g.id));
    setMine(mineRows);
    setPub(pubRows);
    setLoading(false);
    writeForUser(LOCAL_KEYS.groupsList, me, { mine: mineRows, pub: pubRows });
  }, [me]);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  return { mine, pub, loading };
}

/* ---------------------------------------------- art ---------------------------------------------- */

function Smoke({ x, y, seed }: { x: number; y: number; seed: number }) {
  const reduced = useReducedMotion();
  const moving = useMotionEnabled(true);
  const puffs = [0, 1, 2];
  return (
    <>
      {puffs.map(i => (
        <Puff key={i} x={x} y={y} delay={i * 1300 + seed * 900} reduced={reduced} moving={moving} />
      ))}
    </>
  );
}

function Puff({ x, y, delay, reduced, moving }: { x: number; y: number; delay: number; reduced: boolean; moving: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => {
    if (!moving) return;
    p.set(0);
    p.set(withDelay(delay, withRepeat(withTiming(1, { duration: 3900, easing: Easing.out(Easing.quad) }), -1, false)));
    return () => cancelAnimation(p);
  }, [moving, delay, p]);
  const style = useAnimatedStyle(() => ({
    opacity: (1 - p.get()) * 0.35,
    transform: [{ translateX: x - 6 + p.get() * 16 }, { translateY: y - p.get() * 46 }, { scale: 0.6 + p.get() * 1.4 }],
  }));
  if (reduced) return null;
  return <Animated.View pointerEvents="none" style={[styles.puff, style]} />;
}

/** A cottage. Lit windows = people praying there (up to six); a keyhole on the door if it's private. */
function Cottage({ w, lit, privateDoor, seed, dim }: { w: number; lit: number; privateDoor: boolean; seed: number; dim?: boolean }) {
  const h = w * 0.9;
  const wall = seed > 0.5 ? '#E7D7BC' : '#D9C3A0';
  const roof = seed > 0.33 ? (seed > 0.66 ? '#7A4E3A' : '#5B4A6B') : '#4F6152';
  const wins = [
    [0.2, 0.52], [0.7, 0.52], [0.2, 0.74], [0.7, 0.74], [0.45, 0.36], [0.8, 0.36],
  ].slice(0, 6);
  return (
    <Svg width={w} height={h} viewBox="0 0 100 90" opacity={dim ? 0.82 : 1}>
      <Defs>
        <LinearGradient id={`r${seed}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={roof} />
          <Stop offset="1" stopColor="#2A2232" />
        </LinearGradient>
      </Defs>
      {/* chimney */}
      <Rect x={66} y={8} width={9} height={20} fill="#6B5A50" />
      {/* walls */}
      <Rect x={10} y={38} width={80} height={50} fill={wall} />
      <Rect x={10} y={84} width={80} height={4} fill="#000" opacity={0.15} />
      {/* roof */}
      <Path d="M3 42 L50 8 L97 42 Z" fill={`url(#r${seed})`} />
      {/* windows */}
      {wins.map(([wx, wy], i) => {
        if (i >= 4) return null;
        const on = i < lit;
        return (
          <React.Fragment key={i}>
            <Rect x={wx * 100 - 7} y={wy * 100 - 9 + (wy > 0.6 ? -6 : 0)} width={14} height={12} rx={1.5} fill={on ? WINDOW : '#3A3346'} />
            {on ? <Rect x={wx * 100 - 7} y={wy * 100 - 9 + (wy > 0.6 ? -6 : 0)} width={14} height={12} rx={1.5} fill="#FFF3C4" opacity={0.35} /> : null}
            <Path d={`M${wx * 100} ${wy * 100 - 9 + (wy > 0.6 ? -6 : 0)} v12`} stroke="#4A3B32" strokeWidth={1} />
          </React.Fragment>
        );
      })}
      {/* attic window shows when more than four are praying */}
      <Circle cx={50} cy={29} r={5} fill={lit > 4 ? WINDOW : '#3A3346'} />
      {/* door */}
      <Path d="M42 88 V70 a8 8 0 0 1 16 0 V88 Z" fill="#6A4630" />
      {privateDoor ? <Circle cx={54} cy={78} r={1.6} fill={BRASS} /> : <Rect x={53} y={77} width={3} height={2} fill={BRASS} />}
    </Svg>
  );
}

function Sky({ w, h }: { w: number; h: number }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#141226" />
          <Stop offset="0.4" stopColor={DUSK} />
          <Stop offset="1" stopColor={DUSK_LOW} />
        </LinearGradient>
      </Defs>
      <Rect width={w} height={h} fill="url(#dusk)" />
      {Array.from({ length: 40 }, (_, i) => (
        <Circle key={i} cx={hash01(i * 1.3) * w} cy={hash01(i * 2.9) * Math.min(h, 900) * 0.5} r={hash01(i * 5.1) * 1.2 + 0.4} fill="#fff" opacity={0.25 + hash01(i * 7.7) * 0.5} />
      ))}
    </Svg>
  );
}

/** The winding path down the lane, behind the cottages. */
function Path_({ w, rows, rowH, top }: { w: number; rows: number; rowH: number; top: number }) {
  if (rows <= 0) return null;
  let d = `M${w / 2} ${top}`;
  for (let i = 0; i < rows; i++) {
    const y = top + (i + 1) * rowH;
    const x = i % 2 === 0 ? w * 0.68 : w * 0.32;
    d += ` Q${x} ${y - rowH / 2} ${w / 2} ${y}`;
  }
  return (
    <Svg width={w} height={top + rows * rowH + 20} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
      <Path d={d} stroke="#4A3F55" strokeWidth={26} fill="none" strokeLinecap="round" />
      <Path d={d} stroke="#5A4E62" strokeWidth={2} strokeDasharray="2 10" fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/* ---------------------------------------------- screen ---------------------------------------------- */

export default function Lane() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const { mine, pub, loading } = useGroupLists();
  const [code, setCode] = useState('');
  const [joining, setJoining] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [knocking, setKnocking] = useState<string | null>(null);
  // The lane stays walkable: a handful of open circles, then more on request.
  const [openShown, setOpenShown] = useState(OPEN_STEP);

  const onCode = (t: string) => {
    const upper = t.toUpperCase();
    const fromMessage = upper.match(/CODE\s*:?\s*([A-Z0-9]{4,8})/);
    const first = upper.match(/^\s*([A-Z0-9]{6})\s/); // as in src/app/groups.tsx
    setCode((fromMessage?.[1] ?? first?.[1] ?? upper).replace(/[^A-Z0-9]/g, '').slice(0, 8));
  };

  const join = async (opts: { code?: string; groupId?: string }) => {
    if (joining) return;
    setError(null);
    setJoining(opts.groupId ?? 'code');
    const { data, error: e } = await supabase.rpc('join_group', opts.code ? { p_code: opts.code } : { p_group_id: opts.groupId });
    setJoining(null);
    authHaptic(e ? 'error' : 'success');
    if (e) {
      setError(e.message.includes('invalid_code')
        ? 'No door opens to that code. Check it with whoever shared it.'
        : e.hint?.startsWith('too_many') ? e.message : 'That door wouldn’t open. Check your connection and try again.');
      return;
    }
    setCode('');
    router.push({ pathname: '/group/[id]', params: { id: (opts.groupId ?? data) as string } });
  };

  const cw = Math.min(150, W * 0.38);
  const rowH = cw * 1.25 + 30;

  const lane = (groups: GroupRow[], kind: 'mine' | 'open') =>
    groups.map((g, i) => {
      const left = i % 2 === 0;
      const seed = hash01(g.id.length * 13 + g.id.charCodeAt(0) + (g.id.charCodeAt(1) || 0));
      const lit = Math.min(5, Math.max(1, g.memberCount));
      return (
        <View key={g.id} style={{ height: rowH, flexDirection: left ? 'row' : 'row-reverse', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={kind === 'mine' ? `Open ${g.name}` : `${g.name}, ${g.memberCount} praying. Knock to join.`}
            onPress={() => {
              if (kind === 'mine') router.push({ pathname: '/group/[id]', params: { id: g.id } });
              else setKnocking(k => (k === g.id ? null : g.id));
            }}>
            <View>
              <Smoke x={cw * 0.705} y={cw * 0.08} seed={seed} />
              <Cottage w={cw} lit={lit} privateDoor={!g.is_public} seed={seed} dim={kind === 'open'} />
            </View>
          </PressScale>
          <View style={{ flex: 1, alignItems: left ? 'flex-start' : 'flex-end' }}>
            <View style={styles.sign}>
              <Text numberOfLines={2} style={[styles.signText, { textAlign: left ? 'left' : 'right' }]}>{g.name}</Text>
            </View>
            <Text style={[styles.meta, { textAlign: left ? 'left' : 'right' }]}>
              {g.memberCount} praying here{g.is_public ? '' : ', by code'}
            </Text>
            {kind === 'open' && knocking === g.id ? (
              <Animated.View entering={FadeIn.duration(180)}>
                <PressScale accessibilityRole="button" onPress={() => join({ groupId: g.id })} style={styles.knock}>
                  {joining === g.id ? <ActivityIndicator color={DUSK} /> : <Text style={styles.knockText}>Knock and join</Text>}
                </PressScale>
              </Animated.View>
            ) : null}
          </View>
        </View>
      );
    });

  if (!fonts) return <View style={{ flex: 1, backgroundColor: DUSK }} />;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: DUSK }}>
      <StatusBar barStyle="light-content" />
      <Sky w={W} h={H} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40 }}>
        <View style={{ paddingHorizontal: 22 }}>
          <BackButton bg="rgba(246,235,214,0.1)" color={CREAM} />
          <Text accessibilityRole="header" style={styles.title}>The lane</Text>
          <Text style={styles.sub}>Every lit window is someone praying. No names on any door.</Text>
        </View>

        {/* the gate: a brass plate for a code */}
        <View style={styles.gate}>
          <Text style={styles.gateLabel}>Have a code?</Text>
          <View style={styles.plate}>
            <TextInput
              value={code}
              onChangeText={onCode}
              autoCapitalize="characters"
              autoCorrect={false}
              accessibilityLabel="Village code"
                    placeholder="K7DM3P"
              placeholderTextColor="rgba(60,40,10,0.35)"
              style={styles.plateInput}
              returnKeyType="go"
              onSubmitEditing={() => code.length >= 4 && join({ code })}
            />
            <PressScale accessibilityRole="button" disabled={code.length < 4} onPress={() => join({ code })}
              style={[styles.plateBtn, code.length < 4 && { opacity: 0.45 }]}>
              {joining === 'code' ? <ActivityIndicator color={CREAM} /> : <Text style={styles.plateBtnText}>Knock</Text>}
            </PressScale>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>

        <Text style={styles.section}>Your circles</Text>
        {loading && !mine.length ? <ActivityIndicator color={CREAM} style={{ marginVertical: 30 }} /> : null}
        {!loading && !mine.length ? (
          <Text style={[styles.meta, { paddingHorizontal: 22, marginBottom: 10 }]}>No cottage of your own yet. Knock on one below, or build one.</Text>
        ) : null}
        <View>
          <Path_ w={W} rows={mine.length} rowH={rowH} top={0} />
          {lane(mine, 'mine')}
        </View>

        <PressScale accessibilityRole="button" onPress={() => router.push('/createGroup')} style={styles.build}>
          <Text style={styles.buildText}>Build a cottage of your own</Text>
        </PressScale>

        {pub.length ? (
          <>
            <Text style={styles.section}>Further down the lane</Text>
            <Text style={[styles.meta, { paddingHorizontal: 22, marginBottom: 8 }]}>Open circles anyone can join. Tap a cottage to knock.</Text>
            <View>
              <Path_ w={W} rows={Math.min(openShown, pub.length)} rowH={rowH} top={0} />
              {lane(pub.slice(0, openShown), 'open')}
            </View>
            {pub.length > openShown ? (
              <PressScale accessibilityRole="button" onPress={() => setOpenShown(n => n + OPEN_STEP)} style={styles.build}>
                <Text style={styles.buildText}>Walk further ({pub.length - openShown} more)</Text>
              </PressScale>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 34, color: CREAM, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4 },
  gate: { marginHorizontal: 22, marginTop: 22, gap: 8 },
  gateLabel: { fontFamily: LF.semi, fontSize: 14, color: CREAM_SOFT },
  plate: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BRASS,
    borderRadius: 14,
    padding: 6,
    paddingLeft: 16,
    borderWidth: 2,
    borderColor: '#A07F3A',
  },
  plateInput: { flex: 1, fontFamily: LF.bold, fontSize: 22, letterSpacing: 6, color: '#3C280A', paddingVertical: 8 },
  plateBtn: { backgroundColor: '#3C280A', borderRadius: 10, paddingHorizontal: 18, paddingVertical: 12, minWidth: 84, alignItems: 'center' },
  plateBtnText: { fontFamily: LF.semi, fontSize: 15, color: CREAM },
  error: { fontFamily: LF.medium, fontSize: 13.5, color: '#F2A58E' },
  section: { fontFamily: LF.semi, fontSize: 22, color: CREAM, marginTop: 30, marginBottom: 6, paddingHorizontal: 22 },
  sign: { backgroundColor: '#6A4A33', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: '#4A3222', maxWidth: '100%' },
  signText: { fontFamily: LF.semi, fontSize: 15.5, color: CREAM },
  meta: { fontFamily: LF.medium, fontSize: 13, color: CREAM_SOFT, marginTop: 6 },
  knock: { marginTop: 10, backgroundColor: WINDOW, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 18, alignItems: 'center' },
  knockText: { fontFamily: LF.semi, fontSize: 14, color: DUSK },
  build: { marginHorizontal: 22, marginTop: 8, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(246,235,214,0.3)', paddingVertical: 15, alignItems: 'center' },
  buildText: { fontFamily: LF.semi, fontSize: 15, color: CREAM },
  puff: { position: 'absolute', left: 0, top: 0, width: 12, height: 12, borderRadius: 6, backgroundColor: '#CFC6D8' },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
