// Island home (flag islandHome): the Home tab as one small island, with a building for each part of the app.
// The chapel at the back is "Pray right now"; the lantern line is praying for others; the post box takes a request;
// there is a lectern for the Bible, cottages for groups, a signpost for the day's quests, a desk for the journal, a
// house for the pals and a hut for the Prayer Nook. Labs features that are switched on get a place of their own
// (the bell, the well, the fire, the garden, the telescope, the tent, the candles); the rest are behind "More".
// Tap a place to see what it is; tap it again, its name, or the card underneath, to go. With nothing picked, the
// card points at the one thing that suits the hour. Your companion walks the stepping stones.
// The island is drawn larger than the screen and you drag it about to look around (the phone's own scrolling, so
// nothing here runs on the animation thread); the round button at its foot shows the whole island at once instead.
// What stands where, and every size: src/experiments/home/places.ts. The drawing: src/experiments/home/art.tsx.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { softHaptic } from '@/components/saint/authHaptics';
import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { PressScale } from '@/components/saint/GroupKit';
import { Moon, NOOK, Stars, Twinkle } from '@/experiments/art';
import { dayKey, hourAt, type Kept, readKept } from '@/experiments/bells/hours';
import { EventChip } from '@/experiments/EventChip';
import { EXPERIMENTS, groupsRoute, othersRoute, questsRoute, shareRoute, useFlags } from '@/experiments/flags';
import { HOME, Land, PlacePicture, PlaceSprite, ScenerySprite, Sea, SEA_PAD, SPRITE } from '@/experiments/home/art';
import { HomeHud } from '@/experiments/home/HomeHud';
import {
  BTN_H,
  campFor,
  CARD_H,
  centreOn,
  depthOf,
  greeting,
  hitBox,
  type IslandView,
  islandView,
  middleOf,
  PLACE,
  type PlaceId,
  PLACES,
  type Pt,
  SCENERY,
  standing,
  statusOf,
  suggest,
  tileXY,
  WALK,
} from '@/experiments/home/places';
import { LabPicture } from '@/experiments/labPictures';
import { MORNING_KEY, readMornings } from '@/experiments/morning/offering';
import { parseSaved, savedDays } from '@/experiments/saved';
import { LF, useLabFonts } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { usePetProgress } from '@/lib/pet';
import { localDay, useQuests } from '@/lib/quests';
import { useTrinkets } from '@/lib/trinkets';

const CREAM_SOFT = 'rgba(242,233,216,0.72)';
const SKY_CLEAR = 'rgba(20,27,46,0)';
/** Which view the island was left in: 'close' or 'whole'. */
const VIEW_KEY = 'saint.labs.island.view';
/** Labs features with a building of their own; every other one that is switched on goes under "More". */
const PLACED = new Set(PLACES.flatMap(p => p.flags ?? []));

/** A building. It gives a small jump when it is picked. */
const Building = memo(function Building({ id, k, picked }: { id: PlaceId; k: number; picked: boolean }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (picked) scale.set(withSequence(withTiming(1.14, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 190 })));
  }, [picked, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const place = PLACE[id];
  const { x, y } = tileXY(place.r, place.c);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: (x - SPRITE.left) * k, top: (y - SPRITE.top) * k, zIndex: depthOf(place.r, place.c), transformOrigin: '50% 81%' }, style]}>
      <PlaceSprite id={id} k={k} />
    </Animated.View>
  );
});

const Scenery = memo(function Scenery({ piece, r, c, k }: { piece: string; r: number; c: number; k: number }) {
  const { x, y } = tileXY(r, c);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: (x - SPRITE.left) * k, top: (y - SPRITE.top) * k, zIndex: depthOf(r, c) }}>
      <ScenerySprite piece={piece} k={k} />
    </View>
  );
});

/** The mark over a roof when something is waiting there today: how many, for the quests; otherwise a small light. */
function Mark({ id, n, k }: { id: PlaceId; n?: number; k: number }) {
  const reduced = useReducedMotion();
  const bob = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    bob.set(withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [reduced, bob]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -3 * bob.get() }] }));
  const place = PLACE[id];
  const { x, y } = tileXY(place.r, place.c);
  return (
    <Animated.View pointerEvents="none" style={[styles.mark, { left: (x + 15) * k - 11, top: (y - place.tall) * k - 12 }, style]}>
      {n ? <Text style={styles.markNum}>{n}</Text> : <View style={styles.markDot} />}
    </Animated.View>
  );
}

/** What this phone has saved about today's offering, night prayer and bell. Kept by those screens; only read here. */
type Saved = { mornings: string[]; nights: string[]; bells: Kept };
const NOTHING_SAVED: Saved = { mornings: [], nights: [], bells: {} };
const KEYS = [MORNING_KEY, 'saint.labs.night', 'saint.labs.bells.kept', VIEW_KEY];

type Scroller = React.RefObject<React.ComponentRef<typeof ScrollView> | null>;

/**
 * The window onto the island. Close up, what is inside is larger than the window and slides under your finger: on
 * iOS one scroll view moves both ways at once; Android needs one inside another, and slides one way at a time.
 * It opens with `at` in the middle. After that it moves only when you move it, or when a place is tapped.
 */
function IslandWindow({ L, w, at, v, h, children }: { L: IslandView; w: number; at: Pt; v: Scroller; h: Scroller; children: React.ReactNode }) {
  const [start] = useState(() => centreOn(L, w, at));
  const content = { width: L.contentW, height: L.contentH };
  if (Platform.OS === 'ios' || !L.close) {
    return (
      <ScrollView
        ref={v}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={content}
        contentOffset={start}
        scrollEnabled={L.close}
        scrollsToTop={false}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}>
        {children}
      </ScrollView>
    );
  }
  return (
    <ScrollView ref={h} horizontal style={StyleSheet.absoluteFill} contentOffset={{ x: start.x, y: 0 }} showsHorizontalScrollIndicator={false} overScrollMode="never">
      <ScrollView ref={v} nestedScrollEnabled style={{ width: L.contentW }} contentContainerStyle={content} contentOffset={{ x: 0, y: start.y }} showsVerticalScrollIndicator={false} overScrollMode="never">
        {children}
      </ScrollView>
    </ScrollView>
  );
}

/** Your companion, walking from one stepping stone to the next every few seconds. */
function Walker({ k }: { k: number }) {
  const reduced = useReducedMotion();
  const size = 42 * k;
  const [at, setAt] = useState(0);
  const start = tileXY(WALK[0].r, WALK[0].c);
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);

  useEffect(() => {
    if (reduced) return;
    const timer = setInterval(() => {
      setAt(now => {
        let next = Math.floor(Math.random() * WALK.length);
        if (next === now) next = (next + 1) % WALK.length;
        return next;
      });
    }, 7000);
    return () => clearInterval(timer);
  }, [reduced]);

  useEffect(() => {
    const to = tileXY(WALK[at].r, WALK[at].c);
    x.set(withTiming(to.x, { duration: 1600 }));
    y.set(withTiming(to.y, { duration: 1600 }));
  }, [at, x, y]);

  const feet = petFeetOffset(size);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * k - size / 2 }, { translateY: y.get() * k - feet }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, top: 0, zIndex: depthOf(WALK[at].r, WALK[at].c) + 1 }, style]}>
      <ScreenPet size={size} interactive />
    </Animated.View>
  );
}

export function IslandHome({ preview = false }: { preview?: boolean }) {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const flags = useFlags();
  const { name, progress } = usePetProgress();
  const { currentStreak } = useTrinkets();
  const quests = useQuests();
  const [picked, setPicked] = useState<PlaceId | null>(null);
  const [more, setMore] = useState(false);
  // Close up or the whole island: how it was left last time ('unset' if never chosen). Not known until the phone
  // has answered, so the island waits for that.
  const [view, setView] = useState<'close' | 'whole' | 'unset' | null>(null);
  const scrollV = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollH = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // What has been done today, read again each time you come back to the island (you may just have done it).
  const [saved, setSaved] = useState<Saved>(NOTHING_SAVED);
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      let live = true;
      AsyncStorage.multiGet(KEYS)
        .then(rows => {
          if (!live) return;
          const [m, n, b] = rows.map(r => parseSaved(r[1]));
          setSaved({ mornings: readMornings(m).days, nights: savedDays(n), bells: readKept(b) });
          setNow(new Date());
          const left = rows[3]?.[1];
          setView(was => was ?? (left === 'close' || left === 'whole' ? left : 'unset'));
        })
        .catch(() => setView(was => was ?? 'unset'));
      return () => {
        live = false;
      };
    }, []),
  );

  if (!fonts) return <View style={{ flex: 1, backgroundColor: HOME.sky }} />;

  const questsDone = quests.quests.filter(q => q.slot !== 'bonus' && quests.statusOf(q) === 'done').length;
  const hour = now.getHours();
  const bellHour = hourAt(now);
  const today = {
    day: localDay(now),
    hour,
    questsDone,
    mornings: saved.mornings,
    nights: saved.nights,
    bellHour,
    bellRung: !!bellHour && saved.bells[dayKey(now)]?.[bellHour] != null,
  };
  const up = PLACES.filter(p => standing(p, flags, preview));
  const lots = PLACES.filter(p => !standing(p, flags, preview) && p.lot);
  const extras = EXPERIMENTS.filter(x => x.kind === 'new' && !PLACED.has(x.id) && (preview || flags[x.id]));

  // What a place is called and where it leads, with today's numbers in it.
  const about = (id: PlaceId): { name: string; line: string; route: string } => {
    const p = PLACE[id];
    const line = statusOf(id, today, flags, preview)?.line;
    if (id === 'camp') {
      const camp = campFor(hour, flags, preview);
      return { ...camp, line: line ?? camp.line };
    }
    if (id === 'quests') return { name: p.name, line: line ?? p.line, route: questsRoute() };
    if (id === 'bell') return { ...p, line: line ?? p.line };
    if (id === 'fire' && currentStreak > 0) return { name: p.name, line: `${currentStreak}-day streak. Keep it lit.`, route: p.route };
    if (id === 'share') return { ...p, route: shareRoute() };
    if (id === 'others') return { ...p, route: othersRoute() };
    if (id === 'groups') return { ...p, route: groupsRoute() };
    return p;
  };
  const go = (id: PlaceId) => router.push(about(id).route as never);

  // Sizes. Close up, the island is larger than its window; in the whole view it fits (smaller on a short phone).
  const screen = { w: W, h: H, top: insets.top, bottom: insets.bottom, preview };
  const L = islandView({ ...screen, close: view === 'close' || (view !== 'whole' && islandView({ ...screen, close: true }).roomy) });
  const k = L.k;

  const tap = (id: PlaceId) => {
    if (picked === id) {
      go(id);
      return;
    }
    softHaptic();
    setPicked(id);
    if (!L.close) return;
    // bring it to the middle of the window
    const to = centreOn(L, W, middleOf(PLACE[id]));
    if (Platform.OS === 'ios') scrollV.current?.scrollTo({ x: to.x, y: to.y, animated: true });
    else {
      scrollH.current?.scrollTo({ x: to.x, animated: true });
      scrollV.current?.scrollTo({ y: to.y, animated: true });
    }
  };
  const flip = () => {
    softHaptic();
    const next = L.close ? 'whole' : 'close';
    setView(next);
    AsyncStorage.setItem(VIEW_KEY, next).catch(() => {});
  };

  const shown = picked ?? suggest(hour, questsDone, flags, preview, today);
  const info = about(shown);
  const tagAt = picked ? tileXY(PLACE[picked].r, PLACE[picked].c) : null;
  // the name over a roof stays inside what the window can reach
  const tagX = tagAt ? Math.max(92 - L.stageX, Math.min(L.contentW - 92 - L.stageX, tagAt.x * k)) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: HOME.sky }}>
      <StatusBar barStyle="light-content" />

      {/* the window onto the island: sea from edge to edge, from the top of the page down to the card */}
      <View style={{ position: 'absolute', left: 0, top: 0, width: W, height: L.viewH, backgroundColor: HOME.sea, overflow: 'hidden' }}>
        {view === null ? null : (
          <IslandWindow key={L.close ? 'close' : 'whole'} L={L} w={W} at={middleOf(PLACE[shown])} v={scrollV} h={scrollH}>
            <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => setPicked(null)} />
            <View style={{ position: 'absolute', left: L.stageX, top: L.stageY, width: L.stageW, height: L.stageH }}>
              <FocusedOnly>
                <View style={{ position: 'absolute', left: -SEA_PAD * k, top: 0 }} pointerEvents="none">
                  <Sea k={k} />
                </View>
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                  <Land k={k} />
                </View>
                {lots.map(p => (
                  <Scenery key={p.id} piece={p.lot} r={p.r} c={p.c} k={k} />
                ))}
                {SCENERY.map(s => (
                  <Scenery key={`${s.r},${s.c}`} piece={s.piece} r={s.r} c={s.c} k={k} />
                ))}
                {up.map(p => (
                  <Building key={p.id} id={p.id} k={k} picked={picked === p.id} />
                ))}
                {up.map(p => {
                  const s = picked === p.id ? null : statusOf(p.id, today, flags, preview);
                  return s?.waiting ? <Mark key={p.id} id={p.id} n={s.n} k={k} /> : null;
                })}
                <Walker k={k} />
                <Twinkle size={11 * k} delay={300} style={{ position: 'absolute', left: (tileXY(0, 0).x + 18) * k, top: (tileXY(0, 0).y - 58) * k, zIndex: 90 }} />
                <Twinkle size={9 * k} delay={1500} color={NOOK.goldSoft} style={{ position: 'absolute', left: (tileXY(4, 6).x - 20) * k, top: (tileXY(4, 6).y - 44) * k, zIndex: 90 }} />
              </FocusedOnly>

              {/* what takes a tap: one area per building, the nearer ones on top */}
              {up.map(p => {
                const b = hitBox(p);
                const a = about(p.id);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${a.name}. ${a.line}`}
                    accessibilityState={{ selected: picked === p.id }}
                    onPress={() => tap(p.id)}
                    style={{ position: 'absolute', left: b.left * k, top: b.top * k, width: b.width * k, height: b.height * k, zIndex: 200 + depthOf(p.r, p.c) }}
                  />
                );
              })}

              {/* the name of the place you picked, over its roof */}
              {picked && tagAt ? (
                <Animated.View
                  key={picked}
                  entering={FadeIn.duration(140)}
                  pointerEvents="box-none"
                  style={{ position: 'absolute', left: tagX - 90, width: 180, top: (tagAt.y - PLACE[picked].tall) * k - 34, alignItems: 'center', zIndex: 400 }}>
                  <PressScale accessibilityRole="button" accessibilityLabel={`Go to ${info.name}`} onPress={() => go(picked)} style={styles.tag}>
                    <Text numberOfLines={1} style={styles.tagText}>{info.name}</Text>
                  </PressScale>
                </Animated.View>
              ) : null}
            </View>
          </IslandWindow>
        )}

        {/* the night sky over the top of the window, so whatever slides up there goes behind the greeting */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: L.headH + 44 }}>
          <LinearGradient colors={[HOME.sky, HOME.sky, SKY_CLEAR]} locations={[0, (L.headH - 12) / (L.headH + 44), 1]} style={StyleSheet.absoluteFill} />
          <Svg width={W} height={L.headH + 44}>
            <Stars w={W} h={L.headH + 16} count={36} seed={9} />
            {L.greet ? <Moon cx={W - 46} cy={insets.top + 84} r={13} sky={HOME.sky} /> : null}
          </Svg>
        </View>
        <LinearGradient pointerEvents="none" colors={[SKY_CLEAR, HOME.sky]} style={{ position: 'absolute', left: 0, top: L.viewH - 36, width: W, height: 36 }} />

        {/* at the island's foot: how close you are looking, the features with no building, and the season's event */}
        <View pointerEvents="box-none" style={[styles.controls, { top: L.viewH - 48 }]}>
          <PressScale accessibilityRole="button" accessibilityLabel={L.close ? 'See the whole island' : 'Look closer'} onPress={flip} style={styles.round}>
            <Svg width={19} height={19} viewBox="0 0 24 24">
              <Path d={L.close ? 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13 M15.4 15.4L20 20 M7.6 10.5h5.8' : 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13 M15.4 15.4L20 20 M7.6 10.5h5.8 M10.5 7.6v5.8'} stroke={NOOK.cream} strokeWidth={2.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </PressScale>
          {extras.length ? (
            <PressScale accessibilityRole="button" accessibilityLabel={`More, ${extras.length} other things to do`} onPress={() => setMore(true)} style={styles.more}>
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path d="M5 5h5v5H5z M14 5h5v5h-5z M5 14h5v5H5z M14 14h5v5h-5z" fill={NOOK.cream} />
              </Svg>
              <Text style={styles.moreText}>More</Text>
            </PressScale>
          ) : null}
          <View style={{ flex: 1 }} pointerEvents="none" />
          <EventChip style={{ maxWidth: Math.min(190, W - 32 - 38 - 8 - 86 - 10), flexShrink: 1 }} />
        </View>
      </View>

      {/* who you are walking with, today's numbers, and a greeting when the screen is tall enough for one */}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0 }}>
        <HomeHud top={insets.top} back={preview} showName={!preview} name={name} level={progress.level} xpInLevel={progress.xpInLevel} streak={currentStreak} questsDone={questsDone} onQuests={() => go('quests')} />
        {L.greet ? (
          <View pointerEvents="none" style={styles.hello}>
            <Text accessibilityRole="header" style={styles.helloText}>{greeting(hour)}</Text>
            <Text style={styles.helloSub}>{L.close ? 'Drag to look around. Tap a place.' : 'Tap a place on your island.'}</Text>
          </View>
        ) : null}
      </View>

      {/* under the island: the place you picked, or the one that suits the hour, and the two things the app is for */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: L.viewH, paddingHorizontal: 16, paddingTop: 10, gap: 10 }}>
        <PressScale accessibilityRole="button" accessibilityLabel={`${picked ? '' : 'Right now: '}${info.name}. ${info.line}`} onPress={() => go(shown)} style={styles.card}>
          <PlacePicture id={shown} size={60} />
          <View style={{ flex: 1 }}>
            {picked ? null : <Text style={styles.now}>Right now</Text>}
            <Text numberOfLines={1} style={styles.cardName}>{info.name}</Text>
            <Text numberOfLines={picked ? 2 : 1} style={styles.cardLine}>{info.line}</Text>
          </View>
          <View style={styles.arrow}>
            <Svg width={16} height={16} viewBox="0 0 24 24">
              <Path d="M5 12h13 M12 6l6 6-6 6" stroke="#2B2420" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
        </PressScale>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <PressScale accessibilityRole="button" onPress={() => go('chapel')} style={[styles.btn, { backgroundColor: NOOK.gold }]}>
            <Text style={[styles.btnText, { color: '#2B2420' }]}>Pray right now</Text>
          </PressScale>
          <PressScale accessibilityRole="button" onPress={() => go('others')} style={[styles.btn, styles.btnLine]}>
            <Text style={[styles.btnText, { color: NOOK.cream }]}>Pray for others</Text>
          </PressScale>
        </View>
      </View>

      {/* the Labs features that have no building yet */}
      <Modal visible={more} transparent animationType="slide" onRequestClose={() => setMore(false)}>
        <Pressable accessibilityLabel="Close" style={styles.scrim} onPress={() => setMore(false)} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16, maxHeight: H * 0.7 }]}>
          <Text accessibilityRole="header" style={styles.sheetTitle}>More to do</Text>
          <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
            {extras.map(x => (
              <PressScale
                key={x.id}
                accessibilityRole="button"
                accessibilityLabel={x.name}
                onPress={() => {
                  setMore(false);
                  router.push(x.route as never);
                }}
                style={{ width: (W - 44 - 24) / 3, alignItems: 'center', gap: 6 }}>
                <LabPicture id={x.id} size={(W - 44 - 24) / 3} />
                <Text numberOfLines={2} style={styles.gridName}>{x.name}</Text>
              </PressScale>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  hello: { paddingHorizontal: 22, marginTop: 8, height: 52 },
  helloText: { fontFamily: LF.semi, fontSize: 26, lineHeight: 32, color: NOOK.cream, letterSpacing: -0.3 },
  helloSub: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20, color: CREAM_SOFT },
  mark: { position: 'absolute', width: 22, height: 22, borderRadius: 11, backgroundColor: NOOK.gold, alignItems: 'center', justifyContent: 'center', zIndex: 150, borderWidth: 1.5, borderColor: '#141b2e' },
  markNum: { fontFamily: LF.bold, fontSize: 12.5, lineHeight: 16, color: '#2B2420' },
  markDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#2B2420' },
  tag: { borderRadius: 12, backgroundColor: 'rgba(10,17,28,0.92)', paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: 'rgba(242,233,216,0.18)' },
  tagText: { fontFamily: LF.semi, fontSize: 13.5, color: NOOK.cream },
  controls: { position: 'absolute', left: 16, right: 16, height: 38, flexDirection: 'row', alignItems: 'center', gap: 8 },
  round: { width: 38, height: 38, borderRadius: 19, backgroundColor: NOOK.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(242,233,216,0.14)' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 38, paddingHorizontal: 13, borderRadius: 19, backgroundColor: NOOK.card, borderWidth: 1, borderColor: 'rgba(242,233,216,0.14)' },
  moreText: { fontFamily: LF.semi, fontSize: 14, color: NOOK.cream },
  card: { height: CARD_H, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 22, backgroundColor: NOOK.card, paddingLeft: 12, paddingRight: 14, borderWidth: 1, borderColor: 'rgba(242,233,216,0.08)' },
  now: { fontFamily: LF.semi, fontSize: 12.5, color: NOOK.gold, marginBottom: 1 },
  cardName: { fontFamily: LF.semi, fontSize: 19, lineHeight: 25, color: NOOK.cream },
  cardLine: { fontFamily: LF.medium, fontSize: 14, lineHeight: 19, color: CREAM_SOFT },
  arrow: { width: 38, height: 38, borderRadius: 19, backgroundColor: NOOK.gold, alignItems: 'center', justifyContent: 'center' },
  btn: { flex: 1, height: BTN_H, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  btnLine: { borderWidth: 1, borderColor: 'rgba(242,233,216,0.34)' },
  btnText: { fontFamily: LF.semi, fontSize: 15 },
  scrim: { flex: 1, backgroundColor: 'rgba(6,9,18,0.6)' },
  sheet: { backgroundColor: NOOK.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingTop: 18, paddingHorizontal: 22 },
  sheetTitle: { fontFamily: LF.semi, fontSize: 22, color: NOOK.cream, marginBottom: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 8 },
  gridName: { fontFamily: LF.medium, fontSize: 13, lineHeight: 17, color: NOOK.cream, textAlign: 'center' },
});
