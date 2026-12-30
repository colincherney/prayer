// Experiment: Prayer island (flag prayerIsland). The "Prayer Island v2" design as a real screen: a small island on a
// dark sea, decorated with the pieces you have in your Prayer Nook. Pick a piece, tap a tile. Standing pieces go on a
// tile and your companion walks around them; rugs and stones lie on the grass; lights, snow and mist fill the sky;
// keepsakes you've earned stand on stone pedestals. The island is 5 by 5 and grows as a companion levels up.
// The room setup of the nook is never touched. Kept on this phone for now (src/experiments/island/service.ts).

import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMotionEnabled, useOnShow } from '@/components/pets/anim';
import { DEFAULT_NOOK, migrateNook, ROWS, SCENES } from '@/components/pets/nookData';
import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic, softHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { NOOK } from '@/experiments/art';
import { AtmoStill, AtmoTwinkle, Backdrop, Falling, type FallKind, Land, PieceIcon, PieceSprite, Ripples, SceneSwatch, SkyIcon, SPRITE } from '@/experiments/island/art';
import {
  applyTool,
  flats,
  type Island,
  ITEM,
  ITEMS,
  type IslandItem,
  nextGrowth,
  pos,
  type Role,
  settlePet,
  sizeForLevel,
  SKIES,
  skyFor,
  type Spot,
  standing,
  startIsland,
  stepPet,
  tileAt,
  tileKey,
  toggleSky,
  type Tool,
  trinketTool,
  VIEW_H,
  VIEW_W,
} from '@/experiments/island/model';
import { loadIsland, saveIsland } from '@/experiments/island/service';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { LOCAL_KEYS, readLocal } from '@/lib/localCache';
import { petProgressFromXp, usePetProgress } from '@/lib/pet';
import { useReleases } from '@/lib/releases';
import { itemProductId, owns, sceneProductId, useOwned } from '@/lib/store';
import { useTrinkets } from '@/lib/trinkets';

const NOOK_ITEMS = ROWS.flatMap(row => row.items);
const CREAM_SOFT = 'rgba(242,233,216,0.72)';
const CREAM_FAINT = 'rgba(242,233,216,0.22)';
const TABS: { id: Role | 'keepsake'; label: string }[] = [
  { id: 'tile', label: 'Ground' },
  { id: 'flat', label: 'Grass' },
  { id: 'sky', label: 'Sky' },
  { id: 'keepsake', label: 'Keepsakes' },
];

/** One standing thing, at its tile. It pops up from its base when it is set down. */
const Sprite = memo(function Sprite({ id, trinket, x, y, k, z, delay }: { id?: string; trinket?: string; x: number; y: number; k: number; z: number; delay: number }) {
  return (
    <Animated.View
      entering={ZoomIn.delay(delay).springify().damping(13).stiffness(190)}
      exiting={ZoomOut.duration(150)}
      style={{ position: 'absolute', left: (x - SPRITE.left) * k, top: (y - SPRITE.top) * k, zIndex: z, transformOrigin: ['50%', '79%', 0] }}>
      <PieceSprite id={id} trinket={trinket} k={k} />
    </Animated.View>
  );
});

/** Bulbs and fireflies, in two halves that glow out of step. */
const Twinkles = memo(function Twinkles({ n, on, k, still }: { n: number; on: string[]; k: number; still: boolean }) {
  const t = useSharedValue(0.5);
  useEffect(() => {
    if (still) return;
    t.set(0.5);
    t.set(withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(t);
  }, [still, t]);
  const a = useAnimatedStyle(() => ({ opacity: 0.4 + 0.6 * t.get() }));
  const b = useAnimatedStyle(() => ({ opacity: 1 - 0.6 * t.get() }));
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, a]}>
        <AtmoTwinkle n={n} on={on} half={0} k={k} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, b]}>
        <AtmoTwinkle n={n} on={on} half={1} k={k} />
      </Animated.View>
    </>
  );
});

const FALL_MS: Record<FallKind, number> = { snow: 9000, petals: 12000, rain: 1100 };
/** Snow, petals or rain: one screenful drawn twice, sliding down without end. */
const Fall = memo(function Fall({ kind, k, still }: { kind: FallKind; k: number; still: boolean }) {
  const f = useSharedValue(0);
  const h = VIEW_H * k;
  useEffect(() => {
    if (still) return;
    f.set(0);
    f.set(withRepeat(withTiming(1, { duration: FALL_MS[kind], easing: Easing.linear }), -1, false));
    return () => cancelAnimation(f);
  }, [kind, still, f]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateY: f.get() * h }] }));
  const b = useAnimatedStyle(() => ({ transform: [{ translateY: (f.get() - 1) * h }] }));
  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, a]}>
        <Falling kind={kind} k={k} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, b]}>
        <Falling kind={kind} k={k} />
      </Animated.View>
    </>
  );
});

const Water = memo(function Water({ n, k, still }: { n: number; k: number; still: boolean }) {
  const t = useSharedValue(0.6);
  useEffect(() => {
    if (still) return;
    t.set(0.6);
    t.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(t);
  }, [still, t]);
  const style = useAnimatedStyle(() => ({ opacity: 0.25 + 0.6 * t.get() }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Ripples n={n} k={k} />
    </Animated.View>
  );
});

const Sea = memo(Backdrop);
const Ground = memo(Land);
const Still = memo(AtmoStill);

/** One piece in a tray. */
function TrayTile({ label, picked, lit, locked, mark, onPress, children }: { label: string; picked?: boolean; lit?: boolean; locked?: boolean; mark?: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <PressScale
      haptic={null}
      accessibilityRole="button"
      accessibilityState={{ selected: !!picked || !!lit }}
      accessibilityLabel={`${label}${locked ? ', not yours yet' : mark ? ', on the island' : ''}`}
      onPress={onPress}
      style={[styles.tile, (picked || lit) && styles.tileOn, locked && { opacity: 0.38 }]}>
      {children}
      <Text numberOfLines={2} style={styles.tileLabel}>
        {label}
      </Text>
      {mark ? <View style={styles.tileMark} /> : null}
    </PressScale>
  );
}

export default function PrayerIsland() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const reduced = useReducedMotion();
  const showing = useOnShow();
  const moving = useMotionEnabled(true);
  const { owned } = useOwned();
  const { isAvailable, isDev } = useReleases();
  const { trinkets, info } = useTrinkets();
  const { xpByPet } = usePetProgress();

  // undefined while the saved island is read, null when there is none.
  const [saved, setSaved] = useState<Island | null | undefined>(undefined);
  const [edited, setEdited] = useState<Island | null>(null);
  const [petAt, setPetAt] = useState<Spot | null>(null);
  const [left, setLeft] = useState(false);
  const [tool, setTool] = useState<Tool | null>('candles');
  const [tab, setTab] = useState<Role | 'keepsake'>('tile');
  const [msg, setMsg] = useState('Pick something from your nook, then tap a tile.');
  const [hop, setHop] = useState(0);
  const [sureClear, setSureClear] = useState(false);
  const [reader, setReader] = useState(false);
  const [dealt, setDealt] = useState(false);

  useEffect(() => {
    let live = true;
    loadIsland().then(v => live && setSaved(v));
    AccessibilityInfo.isScreenReaderEnabled()
      .then(v => live && setReader(v))
      .catch(() => {});
    const t = setTimeout(() => setDealt(true), 1200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, []);

  const level = useMemo(() => Math.max(1, ...Object.values(xpByPet).map(xp => petProgressFromXp(xp ?? 0).level)), [xpByPet]);
  const n = sizeForLevel(level);
  const grows = nextGrowth(level);

  const has = useMemo(() => {
    return (id: string) => {
      const it = ITEM[id];
      if (!it) return false;
      if (it.gate === 'island') return true;
      if (typeof it.gate === 'number') return n >= it.gate;
      const def = NOOK_ITEMS.find(d => d.id === id);
      return isDev || (!!def && !def.locked) || owns(owned, itemProductId(id));
    };
  }, [n, owned, isDev]);
  const earned = useMemo(() => new Set<string>(trinkets.filter(t => t.earned).map(t => t.id)), [trinkets]);
  const hasTrinket = useMemo(() => (id: string) => earned.has(id), [earned]);
  const hasScene = (id: string) => isDev || !SCENES.find(s => s.id === id)?.locked || owns(owned, sceneProductId(id));

  // A new island starts under the same sky as the nook, when the island knows that scene.
  const start = useMemo(() => {
    const raw = readLocal(LOCAL_KEYS.nook);
    const scene = (raw ? migrateNook(raw) : DEFAULT_NOOK).scene;
    return startIsland(has, hasTrinket, scene);
  }, [has, hasTrinket]);
  const base = edited ?? (saved === undefined ? null : (saved ?? start));
  const island = useMemo(() => (base ? settlePet({ ...base, pet: petAt ?? base.pet }, n) : null), [base, petAt, n]);

  const stageW = Math.min(screenW, 460);
  const k = stageW / VIEW_W;
  const sky = skyFor(island?.scene ?? 'night');
  const on = useMemo(() => (island?.sky ?? []).filter(has), [island?.sky, has]);
  const stood = useMemo(() => (island ? standing(island, n, has, hasTrinket) : []), [island, n, has, hasTrinket]);
  const flat = useMemo(() => (island ? flats(island, n, has) : []), [island, n, has]);

  // The companion wanders one tile at a time.
  const latest = useRef({ island, n });
  useEffect(() => {
    latest.current = { island, n };
  }, [island, n]);
  useEffect(() => {
    if (!showing) return;
    const t = setInterval(() => {
      const cur = latest.current;
      if (!cur.island) return;
      const step = stepPet(cur.island, cur.n, Math.random());
      if (!step) return;
      setLeft(step.left);
      setPetAt(step.pet);
    }, 2800);
    return () => clearInterval(t);
  }, [showing]);

  const petSize = 36 * k;
  const px = useSharedValue(0);
  const py = useSharedValue(0);
  const bob = useSharedValue(0);
  const placed = useSharedValue(0);
  const pr = island?.pet.r ?? 2;
  const pc = island?.pet.c ?? 2;
  useEffect(() => {
    const to = pos(n, pr, pc);
    const x = to.x * k - petSize / 2;
    const y = (to.y + 2) * k - petFeetOffset(petSize);
    if (placed.get() === 0 || reduced) {
      px.set(x);
      py.set(y);
      placed.set(1);
      return;
    }
    const walk = { duration: 1100, easing: Easing.inOut(Easing.quad) };
    px.set(withTiming(x, walk));
    py.set(withTiming(y, walk));
    const up = { duration: 180, easing: Easing.out(Easing.quad) };
    const down = { duration: 180, easing: Easing.in(Easing.quad) };
    bob.set(withSequence(withTiming(-4 * k, up), withTiming(0, down), withTiming(-4 * k, up), withTiming(0, down), withTiming(-3 * k, up), withTiming(0, down)));
  }, [n, pr, pc, k, petSize, reduced, px, py, bob, placed]);
  const petStyle = useAnimatedStyle(() => ({ transform: [{ translateX: px.get() }, { translateY: py.get() + bob.get() }] }));

  if (!fonts || !island) return <View style={{ flex: 1, backgroundColor: NOOK.sky }} />;

  const commit = (next: Island) => {
    setEdited(next);
    setPetAt(next.pet);
    saveIsland(next);
  };

  const nameOf = (t: Tool) => (t.startsWith('t:') ? (info as Record<string, { name: string }>)[t.slice(2)]?.name ?? 'Keepsake' : ITEM[t]?.name ?? 'Piece');

  const tapTile = (r: number, c: number) => {
    setSureClear(false);
    if (!tool) {
      setMsg('Pick something below, then tap a tile.');
      return;
    }
    const key = tileKey(r, c);
    // Tapping a piece with the same piece in hand takes it away again.
    const same = tool !== 'erase' && (tool.startsWith('t:') ? island.trinkets[key] === tool.slice(2) : island.tiles[key] === tool && !island.trinkets[key]);
    const out = applyTool(island, n, same ? 'erase' : tool, r, c);
    if (out.result === 'placed') {
      authHaptic('select');
      setHop(h => h + 1);
      commit(out.island);
      setMsg(tool.startsWith('t:') ? `${nameOf(tool)} set on a pedestal. Tap it again to take it down.` : `${nameOf(tool)} placed. Tap it again to take it away.`);
    } else if (out.result === 'removed') {
      softHaptic();
      commit(out.island);
      setMsg('Back in your nook.');
    } else if (out.result === 'petInTheWay') {
      authHaptic('error');
      setMsg('Your pal is standing there and has nowhere to step. Try another tile.');
    } else {
      setMsg('Nothing there to take away.');
    }
  };

  const pick = (it: IslandItem) => {
    setSureClear(false);
    if (!has(it.id)) {
      softHaptic();
      setMsg(typeof it.gate === 'number' ? `The ${it.name.toLowerCase()} comes when your island is ${it.gate} by ${it.gate}.` : `${it.name} isn't in your nook yet.`);
      return;
    }
    authHaptic('select');
    if (it.role === 'sky') {
      const turnedOn = !island.sky.includes(it.id);
      commit(toggleSky(island, it.id));
      setMsg(turnedOn ? `${it.name} over the island.` : `${it.name} taken down.`);
      return;
    }
    setTool(it.id);
    setMsg(`Tap a tile to place: ${it.name.toLowerCase()}.`);
  };

  const shownItems = (role: Role) => {
    const list = ITEMS.filter(it => it.role === role && (has(it.id) || typeof it.gate === 'number' || isAvailable(itemProductId(it.id))));
    return [...list.filter(it => has(it.id)), ...list.filter(it => !has(it.id))];
  };
  const scenes = SKIES.filter(s => hasScene(s.id) || isAvailable(sceneProductId(s.id)));
  const keepsakes = trinkets.filter(t => t.earned);
  const fall: FallKind[] = [...(sky.rain ? (['rain'] as const) : []), ...(on.includes('snowfall') ? (['snow'] as const) : []), ...(on.includes('petals') ? (['petals'] as const) : [])];
  const still = !moving;
  const count = stood.length + flat.length;

  return (
    <View style={{ flex: 1, backgroundColor: sky.sky }}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 22 }}>
          <BackButton bg="rgba(242,233,216,0.1)" color={NOOK.cream} />
          <Text accessibilityRole="header" style={styles.title}>
            Prayer island
          </Text>
          <Text style={styles.sub}>Your nook, out in the open air.</Text>
        </View>

        <Pressable
          accessible={!reader}
          accessibilityRole="image"
          accessibilityLabel={`Your island, ${n} by ${n}, with ${count} ${count === 1 ? 'piece' : 'pieces'} on it`}
          onPress={e => {
            const at = tileAt(n, e.nativeEvent.locationX / k, e.nativeEvent.locationY / k);
            if (at) tapTile(at.r, at.c);
            else setMsg('Tap a tile on the island.');
          }}
          style={{ width: stageW, height: VIEW_H * k, alignSelf: 'center' }}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Sea n={n} sky={sky} k={k} />
            <Water n={n} k={k} still={still} />
            <View style={StyleSheet.absoluteFill}>
              <Ground n={n} ground={sky.ground} flat={flat} k={k} />
            </View>
            {stood.map(s => {
              const at = pos(n, s.r, s.c);
              return <Sprite key={`${s.key}:${s.trinket ?? s.item}`} id={s.item} trinket={s.trinket} x={at.x} y={at.y} k={k} z={(s.r + s.c) * 2 + 1} delay={dealt ? 0 : 150 + (s.r + s.c) * 55} />;
            })}
            <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: petSize, zIndex: (pr + pc) * 2 + 2 }, petStyle]}>
              <View style={{ transform: [{ scaleX: left ? -1 : 1 }] }}>
                <View style={{ position: 'absolute', left: petSize * 0.2, top: petFeetOffset(petSize) - 4 * k, width: petSize * 0.6, height: 8 * k, borderRadius: 4 * k, backgroundColor: '#000000', opacity: 0.28 }} />
                <ScreenPet size={petSize} hop={hop} />
              </View>
            </Animated.View>
            <View style={[StyleSheet.absoluteFill, { zIndex: 100 }]}>
              <Still n={n} on={on} k={k} />
              <Twinkles n={n} on={on} k={k} still={still} />
              {fall.map(kind => (
                <Fall key={kind} kind={kind} k={k} still={still} />
              ))}
            </View>
          </View>
          {reader
            ? Array.from({ length: n * n }, (_, i) => {
                const r = Math.floor(i / n);
                const c = i % n;
                const at = pos(n, r, c);
                const key = tileKey(r, c);
                const what = island.trinkets[key] ? nameOf(trinketTool(island.trinkets[key])) : island.tiles[key] ? ITEM[island.tiles[key]]?.name : 'empty';
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    accessibilityLabel={`Row ${r + 1}, column ${c + 1}, ${what}`}
                    onPress={() => tapTile(r, c)}
                    style={{ position: 'absolute', left: (at.x - 14) * k, top: (at.y - 9) * k, width: 28 * k, height: 18 * k }}
                  />
                );
              })
            : null}
        </Pressable>

        <View style={[styles.panel, { paddingBottom: insets.bottom + 28 }]}>
          <Text accessibilityLiveRegion="polite" style={styles.msg}>
            {msg}
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sceneRow}>
            {scenes.map(s => {
              const mine = hasScene(s.id);
              const picked = s.id === island.scene;
              return (
                <PressScale
                  key={s.id}
                  haptic={null}
                  accessibilityRole="button"
                  accessibilityState={{ selected: picked }}
                  accessibilityLabel={`${s.name} scene${mine ? '' : ', not yours yet'}`}
                  onPress={() => {
                    setSureClear(false);
                    if (!mine) {
                      softHaptic();
                      setMsg(`${s.name} isn't one of your scenes yet.`);
                      return;
                    }
                    authHaptic('select');
                    commit({ ...island, scene: s.id });
                    setMsg(`Scene: ${s.name.toLowerCase()}.`);
                  }}
                  style={[styles.scene, !mine && { opacity: 0.38 }]}>
                  <View style={[styles.sceneRing, picked && { borderColor: NOOK.cream }]}>
                    <View style={styles.sceneDisc}>
                      <SceneSwatch sky={s} size={44} />
                    </View>
                  </View>
                  <Text numberOfLines={1} style={[styles.sceneName, picked && { color: NOOK.cream, fontFamily: LF.semi }]}>
                    {s.name}
                  </Text>
                </PressScale>
              );
            })}
          </ScrollView>

          <View accessibilityRole="tablist" style={styles.tabs}>
            {TABS.map(t => (
              <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} onPress={() => setTab(t.id)} hitSlop={6} style={styles.tab}>
                <Text style={[styles.tabText, tab === t.id && { color: NOOK.cream, fontFamily: LF.semi }]}>{t.label}</Text>
                <View style={[styles.tabLine, tab === t.id && { backgroundColor: NOOK.gold }]} />
              </Pressable>
            ))}
          </View>

          {tab === 'keepsake' ? (
            keepsakes.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tray}>
                {keepsakes.map(t => (
                  <TrayTile
                    key={t.id}
                    label={info[t.id].name}
                    picked={tool === trinketTool(t.id)}
                    mark={Object.values(island.trinkets).includes(t.id)}
                    onPress={() => {
                      setSureClear(false);
                      authHaptic('select');
                      setTool(trinketTool(t.id));
                      setMsg(`Tap a tile to set it on a pedestal: ${info[t.id].name.toLowerCase()}.`);
                    }}>
                    <PieceIcon trinket={t.id} />
                  </TrayTile>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.empty}>Keepsakes you earn can stand here on stone pedestals.</Text>
            )
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tray}>
              {shownItems(tab).map(it => (
                <TrayTile
                  key={it.id}
                  label={it.name}
                  locked={!has(it.id)}
                  picked={it.role !== 'sky' && tool === it.id}
                  lit={it.role === 'sky' && island.sky.includes(it.id) && has(it.id)}
                  onPress={() => pick(it)}>
                  {it.role === 'sky' ? <SkyIcon id={it.id} /> : <PieceIcon id={it.id} />}
                </TrayTile>
              ))}
            </ScrollView>
          )}

          <View style={styles.actions}>
            <PressScale
              haptic="select"
              accessibilityRole="button"
              accessibilityState={{ selected: tool === 'erase' }}
              onPress={() => {
                setSureClear(false);
                setTool(tool === 'erase' ? null : 'erase');
                setMsg(tool === 'erase' ? 'Pick something below, then tap a tile.' : 'Tap something to put it back in your nook.');
              }}
              style={[styles.action, tool === 'erase' && { borderColor: NOOK.cream, backgroundColor: 'rgba(242,233,216,0.1)' }]}>
              <Text style={styles.actionText}>Take away</Text>
            </PressScale>
            <PressScale
              haptic="select"
              accessibilityRole="button"
              onPress={() => {
                if (!sureClear) {
                  setSureClear(true);
                  setMsg('Tap again to clear the whole island.');
                  return;
                }
                setSureClear(false);
                const empty: Island = { scene: island.scene, tiles: {}, trinkets: {}, sky: [], pet: { r: 2, c: 2 } };
                commit(empty);
                setMsg('Island cleared. Everything is back in your nook.');
              }}
              style={[styles.action, sureClear && { borderColor: '#E8998A' }]}>
              <Text style={[styles.actionText, sureClear && { color: '#F0B5A8' }]}>{sureClear ? 'Tap again to clear' : 'Clear island'}</Text>
            </PressScale>
          </View>

          <Text style={styles.size}>
            {grows
              ? `Your island is ${n} by ${n}. It grows to ${grows.size} by ${grows.size} when a companion reaches level ${grows.level}.`
              : `Your island is full size, ${n} by ${n}.`}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: NOOK.cream, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, marginTop: 4 },
  panel: { backgroundColor: NOOK.night, borderTopLeftRadius: 26, borderTopRightRadius: 26, marginTop: -6, paddingTop: 18 },
  msg: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: NOOK.cream, textAlign: 'center', paddingHorizontal: 24, minHeight: 44 },
  sceneRow: { paddingHorizontal: 18, gap: 6, paddingTop: 10 },
  scene: { width: 68, alignItems: 'center' },
  sceneRing: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  sceneDisc: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden' },
  sceneName: { fontFamily: LF.medium, fontSize: 12.5, color: CREAM_SOFT, marginTop: 4 },
  tabs: { flexDirection: 'row', gap: 22, paddingHorizontal: 24, marginTop: 22 },
  tab: { paddingTop: 4, minHeight: 44, justifyContent: 'center' },
  tabText: { fontFamily: LF.medium, fontSize: 16, color: CREAM_SOFT },
  tabLine: { height: 2, borderRadius: 1, marginTop: 5, backgroundColor: 'transparent' },
  tray: { paddingHorizontal: 18, gap: 8, paddingTop: 8 },
  tile: { width: 76, height: 104, borderRadius: 16, backgroundColor: NOOK.card, borderWidth: 1.5, borderColor: 'transparent', alignItems: 'center', paddingTop: 8 },
  tileOn: { borderColor: NOOK.cream, backgroundColor: NOOK.line },
  tileLabel: { fontFamily: LF.medium, fontSize: 12.5, lineHeight: 15, color: NOOK.cream, textAlign: 'center', paddingHorizontal: 4, marginTop: 2 },
  tileMark: { position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: 3.5, backgroundColor: NOOK.gold },
  empty: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT, paddingHorizontal: 24, paddingTop: 14, minHeight: 112 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 22, marginTop: 20 },
  action: { flex: 1, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: CREAM_FAINT, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontFamily: LF.semi, fontSize: 15, color: NOOK.cream },
  size: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 20, color: CREAM_SOFT, textAlign: 'center', paddingHorizontal: 30, marginTop: 18 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
