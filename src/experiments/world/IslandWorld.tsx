// Island tab (flag islandTab): the island that takes the Story tab's place. One long island you scroll down, with a
// building for every part of the app and every Labs feature, each with its name under it: chapel hill at the top,
// then the village, the garden and the shore. The story is the ship moored at the foot of it, and its button never
// leaves the bottom of the screen, so it is one tap away from anywhere.
// Tap a building to see what it is; tap it again, or its card, to go. The names across the top jump to a district
// and follow you as you scroll. Your companion walks the stepping stones to whatever you are looking at.
// Places that keep a day (quests, bell, camp, jar, Advent, slow reading, postcards) show a gold mark while they
// wait and a tick once done; a district's name has a dot under it while anything in it waits (today.ts).
// The island slides with the phone's own scrolling (nothing here runs on the animation thread).
// What stands where, and every size: src/experiments/world/map.ts. The drawing: src/experiments/world/art.tsx.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useIsFocused } from 'expo-router';
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, type NativeScrollEvent, type NativeSyntheticEvent, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { softHaptic } from '@/components/saint/authHaptics';
import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { PressScale } from '@/components/saint/GroupKit';
import { NOOK, Stars } from '@/experiments/art';
import { dayKey, hourAt, type Kept, readKept } from '@/experiments/bells/hours';
import { EventChip } from '@/experiments/EventChip';
import { groupsRoute, othersRoute, questsRoute, shareRoute, trinketsRoute } from '@/experiments/flags';
import { HOME, PlacePicture, PlaceSprite, ScenerySprite, SPRITE } from '@/experiments/home/art';
import { campFor, type PlaceId } from '@/experiments/home/places';
import { MORNING_KEY, readMornings } from '@/experiments/morning/offering';
import { KEPT_KEY, readKeptWords, readToday } from '@/experiments/reading/lectio';
import { parseSaved, savedDays, savedList, savedNumbers } from '@/experiments/saved';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { localDay, useQuests } from '@/lib/quests';
import { useTrinkets } from '@/lib/trinkets';

import { boxOf, LandmarkPicture, LandmarkSprite, WorldGround } from './art';
import { setStoryOpen } from './door';
import {
  CARD_H,
  centreOn,
  CHUNKS,
  depthOf,
  type DistrictId,
  districtInView,
  DISTRICTS,
  districtTop,
  hitBox,
  middleOf,
  nameBox,
  nearestStand,
  PATH,
  PLACE,
  PLACES,
  SCENERY,
  STORY_H,
  STORY_ROUTE,
  TABS_H,
  tileXY,
  type WorldPlace,
  worldView,
} from './map';
import { type Day, markOf, standFor, waitingIn } from './today';

const CREAM_SOFT = 'rgba(242,233,216,0.72)';
const SKY_CLEAR = 'rgba(20,27,46,0)';
const INK = '#2B2420';

/** A building. It gives a small jump when it is picked. */
const Building = memo(function Building({ place, k, picked }: { place: WorldPlace; k: number; picked: boolean }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (picked) scale.set(withSequence(withTiming(1.12, { duration: 110 }), withSpring(1, { damping: 9, stiffness: 190 })));
  }, [picked, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const { x, y } = tileXY(place.r, place.c);
  const box = place.art === 'home' ? SPRITE : boxOf(place.id);
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: (x - box.left) * k, top: (y - box.top) * k, zIndex: depthOf(place.r, place.c), transformOrigin: `50% ${Math.round((box.top / box.h) * 100)}%` }, style]}>
      {place.art === 'home' ? <PlaceSprite id={place.id as PlaceId} k={k} /> : <LandmarkSprite id={place.id} k={k} />}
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

/**
 * Your companion, on the stepping stone nearest what you are looking at. It walks there when you tap a place or
 * scroll to another district, and only ever stands where it covers no building and no name.
 */
function Walker({ k, stone }: { k: number; stone: number }) {
  const size = 40 * k;
  const start = tileXY(PATH[stone].r, PATH[stone].c);
  const x = useSharedValue(start.x);
  const y = useSharedValue(start.y);

  useEffect(() => {
    const to = tileXY(PATH[stone].r, PATH[stone].c);
    x.set(withTiming(to.x, { duration: 1400 }));
    y.set(withTiming(to.y, { duration: 1400 }));
  }, [stone, x, y]);

  const feet = petFeetOffset(size);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() * k - size / 2 }, { translateY: y.get() * k - feet }] }));
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, top: 0, zIndex: depthOf(PATH[stone].r, PATH[stone].c) + 1 }, style]}>
      <ScreenPet size={size} interactive />
    </Animated.View>
  );
}

/** What this phone has saved about today. Kept by the screens themselves; only read here. */
type Saved = { mornings: string[]; nights: string[]; bells: Kept; stars: number; doorOpen: boolean; read: boolean; postcard: boolean };
const NOTHING_SAVED: Saved = { mornings: [], nights: [], bells: {}, stars: 0, doorOpen: false, read: false, postcard: false };
async function readSaved(at: Date): Promise<Saved> {
  const rows = await AsyncStorage.multiGet([MORNING_KEY, 'saint.labs.night', 'saint.labs.bells.kept', 'saint.labs.jar', `saint.labs.advent.${at.getFullYear()}`, KEPT_KEY, 'saint.labs.postcards']);
  const [m, n, b, j, a, r, p] = rows.map(row => parseSaved(row[1]));
  const date = at.toDateString();
  const day = localDay(at);
  return {
    mornings: readMornings(m).days,
    nights: savedDays(n),
    bells: readKept(b),
    stars: savedList<{ at: number }>(j, s => typeof s.at === 'number' && Number.isFinite(s.at)).filter(s => new Date(s.at).toDateString() === date).length,
    doorOpen: savedNumbers(a).includes(at.getDate()),
    read: readToday(readKeptWords(r), day),
    postcard: savedDays(p).includes(day),
  };
}

/**
 * `preview` is the page opened from Labs: it has a back button and no tab bar under it. `onStory` opens the story;
 * the Story tab passes its own, and from Labs the tab is opened with the story already showing.
 */
export function IslandWorld({ preview = false, onStory }: { preview?: boolean; onStory?: () => void }) {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { width: W, height: screenH } = useWindowDimensions();
  // How tall the page really is. On Android the tab ends above the tab bar, so it is shorter than the screen.
  const [pageH, setPageH] = useState(0);
  const H = pageH || screenH;
  const { currentStreak } = useTrinkets();
  const quests = useQuests();
  const [picked, setPicked] = useState<string | null>(null);
  const [district, setDistrict] = useState<DistrictId>('hill');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const yNow = useRef(0);
  const districtNow = useRef<DistrictId>('hill');

  // What has been done today, read again each time you come back to the island (you may just have done it).
  const [saved, setSaved] = useState<Saved>(NOTHING_SAVED);
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const at = new Date();
      readSaved(at)
        .then(s => {
          if (!live) return;
          setSaved(s);
          setNow(at);
        })
        .catch(() => {});
      return () => {
        live = false;
      };
    }, []),
  );

  if (!fonts) return <View style={{ flex: 1, backgroundColor: HOME.sky }} />;

  const questsDone = quests.quests.filter(q => q.slot !== 'bonus' && quests.statusOf(q) === 'done').length;
  const hour = now.getHours();
  const bellHour = hourAt(now);
  const today: Day = {
    day: localDay(now),
    hour,
    month: now.getMonth(),
    date: now.getDate(),
    questsDone,
    mornings: saved.mornings,
    nights: saved.nights,
    bellHour,
    bellRung: !!bellHour && saved.bells[dayKey(now)]?.[bellHour] != null,
    stars: saved.stars,
    doorOpen: saved.doorOpen,
    read: saved.read,
    postcard: saved.postcard,
  };
  /** Whether something is waiting at a place today, or has been done there. Null for a place that keeps no day. */
  const waiting = (id: string) => markOf(id, today);

  // What a place is called and where it leads, with today's numbers in it.
  const about = (id: string): { name: string; line: string; route: string } => {
    const p = PLACE[id];
    const line = waiting(id)?.line;
    if (id === 'camp') {
      const camp = campFor(hour, {}, true);
      return { ...camp, line: line ?? camp.line };
    }
    if (id === 'quests') return { name: p.name, line: line ?? p.line, route: questsRoute() };
    if (id === 'bell') return { ...p, line: line ?? p.line };
    if (id === 'fire' && currentStreak > 0) return { name: p.name, line: `${currentStreak}-day streak. Keep it lit.`, route: p.route };
    if (id === 'share') return { ...p, route: shareRoute() };
    if (id === 'others') return { ...p, route: othersRoute() };
    if (id === 'groups') return { ...p, route: groupsRoute() };
    if (id === 'keepsakes') return { ...p, route: trinketsRoute() };
    return line ? { ...p, line } : p;
  };
  const story = () => {
    softHaptic();
    if (onStory) onStory();
    else {
      // from Labs: leave Labs for the Story tab, with the story already open in it
      setStoryOpen(true);
      if (router.canDismiss()) router.dismissAll();
      router.navigate(STORY_ROUTE as never);
    }
  };
  const go = (id: string) => {
    if (id === 'ship') story();
    else router.push(about(id).route as never);
  };

  // Sizes. Under the story's button: the tab bar (iOS draws it over the page), or the bottom edge from Labs.
  const bottomPad = preview ? insets.bottom + 12 : Platform.OS === 'android' ? 12 : 92;
  const L = worldView({ w: W, h: H, top: insets.top, bottomPad });
  const k = L.k;
  const foot = H - bottomPad - STORY_H - 10 - CARD_H - 10;

  const slideTo = (y: number) => scroll.current?.scrollTo({ y, animated: true });
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    yNow.current = y;
    const here = districtInView(L, y).id;
    if (here !== districtNow.current) {
      districtNow.current = here;
      setDistrict(here);
    }
  };
  const tap = (id: string) => {
    if (picked === id) {
      go(id);
      return;
    }
    softHaptic();
    setPicked(id);
    // bring it up between the district names and its card, unless it is already there
    const p = PLACE[id];
    const b = hitBox(p);
    const n = nameBox(p);
    const top = L.stageY + b.top * k - yNow.current;
    const bottom = L.stageY + (n.top + n.height) * k - yNow.current;
    if (top < L.headH + 4 || bottom > foot - 4) slideTo(centreOn(L, middleOf(p)));
  };
  const jump = (id: DistrictId) => {
    softHaptic();
    setPicked(null);
    slideTo(districtTop(L, id));
  };

  const info = picked ? about(picked) : null;
  const fs = Math.max(11, Math.min(14, Math.round(9.4 * k * 2) / 2));
  // your companion goes to what you picked, or else stands by the first thing waiting in the district on show
  const stone = picked ? nearestStand(PLACE[picked]) : standFor(district, today);

  return (
    <View
      style={{ flex: 1, backgroundColor: HOME.sea }}
      onLayout={e => {
        const h = Math.round(e.nativeEvent.layout.height);
        if (h > 0 && h !== pageH) setPageH(h);
      }}>
      {/* only while this tab is the one on show: every tab is made when the app starts, and the others have their own */}
      {focused ? <StatusBar barStyle="light-content" /> : null}

      <ScrollView
        ref={scroll}
        style={StyleSheet.absoluteFill}
        contentContainerStyle={{ height: L.contentH }}
        onScroll={onScroll}
        scrollEventThrottle={32}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        showsVerticalScrollIndicator={false}>
        <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={() => setPicked(null)} />
        <View style={{ position: 'absolute', left: L.stageX, top: L.stageY, width: L.stageW, height: L.stageH }}>
          <FocusedOnly>
            {CHUNKS.map(c => (
              <View key={c.y0} pointerEvents="none" style={{ position: 'absolute', left: 0, top: c.y0 * k }}>
                <WorldGround k={k} y0={c.y0} y1={c.y1} />
              </View>
            ))}
            {SCENERY.map(s => (
              <Scenery key={`${s.r},${s.c}`} piece={s.piece} r={s.r} c={s.c} k={k} />
            ))}
            {PLACES.map(p => (
              <Building key={p.id} place={p} k={k} picked={picked === p.id} />
            ))}
            <Walker k={k} stone={stone} />
          </FocusedOnly>

          {/* the name under each building, with a mark beside it when something is waiting there today */}
          {PLACES.map(p => {
            const n = nameBox(p);
            const a = about(p.id);
            const mark = picked === p.id ? null : waiting(p.id);
            const on = picked === p.id;
            return (
              <View key={p.id} pointerEvents="none" style={{ position: 'absolute', left: (n.left + n.width / 2) * k - 90, width: 180, top: n.top * k, alignItems: 'center', zIndex: 300 }}>
                <View style={[styles.name, { height: fs + 9 }, on ? styles.nameOn : null]}>
                  <Text numberOfLines={1} style={[styles.nameText, { fontSize: fs, lineHeight: fs + 5 }, on ? { color: INK } : null]}>
                    {p.id === 'camp' ? a.name : p.name}
                  </Text>
                  {mark?.waiting ? <View style={styles.mark}>{mark.n ? <Text style={styles.markNum}>{mark.n}</Text> : null}</View> : null}
                  {mark && !mark.waiting ? (
                    <Svg width={11} height={11} viewBox="0 0 24 24" style={{ marginRight: -1 }}>
                      <Path d="M4 12.6l5.2 5.2L20 6.6" stroke={NOOK.gold} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  ) : null}
                </View>
              </View>
            );
          })}

          {/* what takes a tap: one area per place, its building and its name, the nearer ones on top */}
          {PLACES.map(p => {
            const b = hitBox(p);
            const n = nameBox(p);
            const a = about(p.id);
            const left = Math.min(b.left, n.left);
            const right = Math.max(b.left + b.width, n.left + n.width);
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`${a.name}. ${a.line}`}
                accessibilityState={{ selected: picked === p.id }}
                onPress={() => tap(p.id)}
                style={{ position: 'absolute', left: left * k, top: b.top * k, width: (right - left) * k, height: (n.top + n.height + 4 - b.top) * k, zIndex: 400 + depthOf(p.r, p.c) }}
              />
            );
          })}
        </View>
      </ScrollView>

      {/* the night sky over the top of the page, so whatever slides up there goes behind the district names */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: L.headH + 34 }}>
        <LinearGradient colors={[HOME.sky, HOME.sky, SKY_CLEAR]} locations={[0, (L.headH - 4) / (L.headH + 34), 1]} style={StyleSheet.absoluteFill} />
        <Svg width={W} height={L.headH}>
          <Stars w={W} h={L.headH} count={26} seed={5} />
        </Svg>
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: 0, paddingTop: insets.top + 6 }}>
        <View style={styles.top}>
          {preview ? <BackButton bg="rgba(242,233,216,0.1)" color={NOOK.cream} /> : null}
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>Your island</Text>
          <EventChip style={{ maxWidth: Math.min(180, W - 190), flexShrink: 1 }} />
        </View>
        <View accessibilityRole="tablist" style={styles.tabs}>
          {DISTRICTS.map(d => {
            const on = d.id === district;
            const left = waitingIn(d.id, today).length;
            return (
              <Pressable
                key={d.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={d.name}
                accessibilityHint={left ? `${left} waiting today` : undefined}
                onPress={() => jump(d.id)}
                style={styles.tab}>
                <Text numberOfLines={1} style={[styles.tabText, on ? { color: NOOK.cream } : null]}>{d.name}</Text>
                {/* the district on show is underlined; another with something waiting in it has a dot */}
                {on || !left ? <View style={[styles.tabLine, on ? { backgroundColor: NOOK.gold } : null]} /> : <View style={styles.tabDot} />}
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* at the foot, always: the story. Over it, the place you picked. */}
      <LinearGradient pointerEvents="none" colors={[SKY_CLEAR, 'rgba(20,27,46,0.86)', HOME.sky]} locations={[0, 0.45, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bottomPad + STORY_H + 54 }} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: bottomPad, gap: 10 }}>
        {picked && info ? (
          <Animated.View key={picked} entering={FadeInDown.duration(160)}>
            <PressScale accessibilityRole="button" accessibilityLabel={`Go to ${info.name}. ${info.line}`} onPress={() => go(picked)} style={styles.card}>
              {PLACE[picked].art === 'home' ? <PlacePicture id={picked as PlaceId} size={54} fit /> : <LandmarkPicture id={picked} size={54} />}
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.cardName}>{info.name}</Text>
                <Text numberOfLines={2} style={styles.cardLine}>{info.line}</Text>
              </View>
              <View style={styles.arrow}>
                <Svg width={16} height={16} viewBox="0 0 24 24">
                  <Path d="M5 12h13 M12 6l6 6-6 6" stroke={INK} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </Svg>
              </View>
            </PressScale>
          </Animated.View>
        ) : null}
        <PressScale accessibilityRole="button" accessibilityLabel="Play the story, The Long Way Home" onPress={story} style={styles.story}>
          <View style={styles.storyShip}>
            <LandmarkPicture id="ship" size={40} />
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={styles.storyName}>Play the story</Text>
            <Text numberOfLines={1} style={styles.storyLine}>The Long Way Home</Text>
          </View>
          <Svg width={18} height={18} viewBox="0 0 24 24">
            <Path d="M9 5l7 7-7 7" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </PressScale>
      </View>
    </View>
  );
}

/**
 * The slim bar over the story while the island has its tab: the way back to the island. On Android, Back does the
 * same. (The story screen leaves it out while the game is in full screen.)
 */
export function IslandBar() {
  const fonts = useLabFonts();
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setStoryOpen(false);
      return true;
    });
    return () => sub.remove();
  }, []);
  if (!fonts) return <View style={{ height: 40 }} />;
  return (
    <View style={styles.bar}>
      <PressScale accessibilityRole="button" accessibilityLabel="Back to the island" onPress={() => setStoryOpen(false)} style={styles.barBack}>
        <Svg width={16} height={16} viewBox="0 0 24 24">
          <Path d="M15 5l-7 7 7 7" stroke={NOOK.cream} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <Text style={styles.barText}>Island</Text>
      </PressScale>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 },
  title: { flex: 1, fontFamily: LF.semi, fontSize: 25, lineHeight: 32, color: NOOK.cream, letterSpacing: -0.3 },
  tabs: { height: TABS_H, flexDirection: 'row', paddingHorizontal: 10 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontFamily: LF.semi, fontSize: 14.5, lineHeight: 20, color: 'rgba(242,233,216,0.56)' },
  tabLine: { marginTop: 3, width: 22, height: 2.5, borderRadius: 2, backgroundColor: 'transparent' },
  tabDot: { marginTop: 1.5, marginBottom: -1.5, width: 5, height: 5, borderRadius: 2.5, backgroundColor: NOOK.gold },
  name: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 8, paddingHorizontal: 7, backgroundColor: 'rgba(10,17,28,0.66)' },
  nameOn: { backgroundColor: NOOK.cream },
  nameText: { fontFamily: LF.semi, color: NOOK.cream },
  mark: { minWidth: 15, height: 15, borderRadius: 8, paddingHorizontal: 3, backgroundColor: NOOK.gold, alignItems: 'center', justifyContent: 'center', marginRight: -2 },
  markNum: { fontFamily: LF.bold, fontSize: 10.5, lineHeight: 14, color: INK },
  card: { height: CARD_H, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: NOOK.card, paddingLeft: 12, paddingRight: 14, borderWidth: 1, borderColor: 'rgba(242,233,216,0.12)' },
  cardName: { fontFamily: LF.semi, fontSize: 18, lineHeight: 24, color: NOOK.cream },
  cardLine: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 18, color: CREAM_SOFT },
  arrow: { width: 38, height: 38, borderRadius: 19, backgroundColor: NOOK.gold, alignItems: 'center', justifyContent: 'center' },
  story: { height: STORY_H, flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, backgroundColor: NOOK.gold, paddingLeft: 8, paddingRight: 16 },
  storyShip: { width: 42, height: 42, borderRadius: 14, backgroundColor: HOME.sea, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  storyName: { fontFamily: LF.bold, fontSize: 17, lineHeight: 22, color: INK },
  storyLine: { fontFamily: LF.medium, fontSize: 13, lineHeight: 17, color: 'rgba(43,36,32,0.78)' },
  bar: { height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  barBack: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingLeft: 8, paddingRight: 14, borderRadius: 17, backgroundColor: 'rgba(242,233,216,0.1)' },
  barText: { fontFamily: LF.semi, fontSize: 15, color: NOOK.cream },
});
