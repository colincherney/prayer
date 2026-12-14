// The day home (flag hoursHome): the Home tab as the day you are in.
// The top of the page is the sky outside as it is now (dawn, day, dusk or night), with your companion standing on
// the hill. Under it are only the few things that belong to this part of the day: the morning offering and the
// morning bell early, the well and the gratitude jar at dusk, night prayer and the stars late. The other three
// parts of the day are one tap away, and anything this phone knows you have done today is ticked.
// "Pray right now" and "Pray for others" stay at the foot of the page whatever the hour.
// What goes where: src/experiments/home/hours.ts. The sky is the one from the morning offering's window.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { petFeetOffset, ScreenPet } from '@/components/pets/ScreenPet';
import { softHaptic } from '@/components/saint/authHaptics';
import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { Moon, NOOK, Stars } from '@/experiments/art';
import { dayKey, hourAt, readKept } from '@/experiments/bells/hours';
import { EventChip } from '@/experiments/EventChip';
import { EXPERIMENTS, groupsRoute, othersRoute, questsRoute, shareRoute, useFlags } from '@/experiments/flags';
import { HomeHud } from '@/experiments/home/HomeHud';
import { type BellHour, type DayState, heading, hoursLayout, type Part, PART_NAME, partAt, PARTS, type Row, rowsFor, tally } from '@/experiments/home/hours';
import { PLACE } from '@/experiments/home/places';
import { LAND, SKY, Sun, WindowLand, WindowSky } from '@/experiments/morning/art';
import { MORNING_KEY, readMornings } from '@/experiments/morning/offering';
import { Framed, nightEdge } from '@/experiments/pray/Framed';
import { parseSaved, savedDays, savedList, savedNumbers } from '@/experiments/saved';
import { LF, useLabFonts } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { usePetProgress } from '@/lib/pet';
import { localDay, useQuests } from '@/lib/quests';
import { useTrinkets } from '@/lib/trinkets';

const NAVY = '#1F2A44';
const INK = '#2B2420';
/** Where the far chapel stands in this page's sky: right of the companion, clear of the trees. */
const CHAPEL = { x: 0.66, y: 0.695 };

type Saved = { mornings: string[]; nights: string[]; bells: Partial<Record<BellHour, number>>; stars: number; doorOpen: boolean };
const NOTHING_SAVED: Saved = { mornings: [], nights: [], bells: {}, stars: 0, doorOpen: false };

/** What this phone has kept about today, read from the screens that keep it. */
async function readToday(now: Date): Promise<Saved> {
  const keys = [MORNING_KEY, 'saint.labs.night', 'saint.labs.bells.kept', 'saint.labs.jar', `saint.labs.advent.${now.getFullYear()}`];
  const rows = await AsyncStorage.multiGet(keys);
  const [m, n, b, j, a] = rows.map(r => parseSaved(r[1]));
  const today = now.toDateString();
  return {
    mornings: readMornings(m).days,
    nights: savedDays(n),
    bells: readKept(b)[dayKey(now)] ?? {},
    stars: savedList<{ at: number }>(j, s => typeof s.at === 'number' && Number.isFinite(s.at)).filter(s => new Date(s.at).toDateString() === today).length,
    doorOpen: savedNumbers(a).includes(now.getDate()),
  };
}

/** A part of the day as a small round picture: its sky, a hill, and the sun or moon where it would be. */
function PartGlyph({ part, size }: { part: Part; size: number }) {
  const sky = part === 'night' ? SKY.night[1] : part === 'day' ? SKY.day[1] : part === 'dawn' ? SKY.dawn[3] : SKY.dusk[2];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 26 26">
        <Rect width={26} height={26} fill={sky} />
        {part === 'dawn' ? <Circle cx={13} cy={18} r={6.4} fill="#FFE9A8" /> : null}
        {part === 'day' ? <Circle cx={13} cy={9.6} r={5} fill="#FFF3C4" /> : null}
        {part === 'dusk' ? <Circle cx={17.4} cy={16.4} r={5.4} fill="#FFB36B" /> : null}
        {part === 'night' ? (
          <>
            <Circle cx={13.6} cy={9.6} r={5} fill={NOOK.moon} />
            <Circle cx={15.8} cy={8.2} r={4.4} fill={sky} />
            <Circle cx={5.6} cy={7} r={0.9} fill={NOOK.cream} />
            <Circle cx={20.6} cy={13.6} r={0.7} fill={NOOK.cream} />
          </>
        ) : null}
        <Path d="M0 19.4 Q7.5 15 14 18.2 T26 17.2 V26 H0 Z" fill={LAND[part][1]} />
      </Svg>
    </View>
  );
}

/** What is in the sky besides its colours: the sun near the horizon early and late, clouds by day, the moon at night. */
function SkyThings({ part, w, h, headH }: { part: Part; w: number; h: number; headH: number }) {
  if (part === 'night') {
    return (
      <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
        <Stars w={w} h={h * 0.6} count={34} seed={11} />
        <Moon cx={w - 54} cy={headH - 2} r={17} sky={SKY.night[0]} />
      </Svg>
    );
  }
  if (part === 'day') {
    const sun = 92;
    return (
      <>
        <View style={{ position: 'absolute', left: w - 58 - sun / 2, top: headH - 6 - sun / 2 }}>
          <Sun size={sun} part="day" />
        </View>
        <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
          <G fill="#FFFFFF" opacity={0.92}>
            {/* between the companion and the sun, so it is not behind anyone's head */}
            <Ellipse cx={w * 0.58} cy={headH + 30} rx={30} ry={8} />
            <Circle cx={w * 0.58 - 11} cy={headH + 25} r={11.5} />
            <Circle cx={w * 0.58 + 8} cy={headH + 21} r={15} />
            <Ellipse cx={w * 0.82} cy={headH + 74} rx={24} ry={6.5} />
            <Circle cx={w * 0.82 - 6} cy={headH + 69} r={10} />
          </G>
        </Svg>
      </>
    );
  }
  // Dawn and dusk: the sun sits on the far hills, on the east side in the morning and behind the chapel at evening.
  const sun = Math.min(170, w * 0.44);
  const cx = part === 'dawn' ? w * 0.16 : w * 0.76;
  return (
    <View style={{ position: 'absolute', left: cx - sun / 2, top: h * 0.655 - sun / 2 }}>
      <Sun size={sun} part={part} />
    </View>
  );
}

export function HoursHome({ preview = false }: { preview?: boolean }) {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const { theme } = useTheme();
  const flags = useFlags();
  const { name, progress } = usePetProgress();
  const { currentStreak } = useTrinkets();
  const quests = useQuests();
  /** The part of the day being looked at; null follows the clock. */
  const [picked, setPicked] = useState<Part | null>(null);

  // What has been done today, read again each time you come back (you may just have done it), and the time kept
  // up to date while the page is open, so the sky turns when the hour does.
  const [saved, setSaved] = useState<Saved>(NOTHING_SAVED);
  const [now, setNow] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      let live = true;
      const load = () => {
        const at = new Date();
        readToday(at)
          .then(s => {
            if (!live) return;
            setSaved(s);
            setNow(at);
          })
          .catch(() => live && setNow(at));
      };
      load();
      const timer = setInterval(load, 60000);
      return () => {
        live = false;
        clearInterval(timer);
      };
    }, []),
  );

  if (!fonts) return <View style={{ flex: 1, backgroundColor: SKY[partAt(now.getHours())][0] }} />;

  const hour = now.getHours();
  const nowPart = partAt(hour);
  const part = picked ?? nowPart;
  const L = hoursLayout({ w: W, h: H, top: insets.top, bottom: insets.bottom, preview });
  const questsDone = quests.quests.filter(q => q.slot !== 'bonus' && quests.statusOf(q) === 'done').length;
  const today: DayState = {
    day: localDay(now),
    hour,
    month: now.getMonth(),
    date: now.getDate(),
    questsDone,
    streak: currentStreak,
    mornings: saved.mornings,
    nights: saved.nights,
    bells: saved.bells,
    bellOpen: hourAt(now),
    stars: saved.stars,
    doorOpen: saved.doorOpen,
  };
  const routes = { quests: questsRoute(), share: shareRoute(), groups: groupsRoute() };
  const rowsOf = (p: Part): Row[] => rowsFor(p, EXPERIMENTS, flags, preview, today, routes);
  const rows = rowsOf(part);
  const head = heading(part, hour);
  // The top of the sky is dark at every hour but the middle of the day.
  const skyInk = part === 'day' ? NAVY : NOOK.cream;
  const skyInkSoft = part === 'day' ? 'rgba(31,42,68,0.78)' : 'rgba(242,233,216,0.78)';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar barStyle={part === 'day' ? 'dark-content' : 'light-content'} />

      {/* the sky at this part of the day, and who you are walking through it with */}
      <View style={{ height: L.sceneH, overflow: 'hidden', backgroundColor: SKY[part][0] }}>
        <Animated.View key={part} entering={FadeIn.duration(260)} style={StyleSheet.absoluteFill} pointerEvents="none">
          <View style={StyleSheet.absoluteFill}>
            <WindowSky w={W} h={L.sceneH} part={part} from={(L.headH + 10) / L.sceneH} bare />
          </View>
          <SkyThings part={part} w={W} h={L.sceneH} headH={L.headH} />
          <View style={StyleSheet.absoluteFill}>
            <WindowLand w={W} h={L.sceneH} part={part} birds={false} chapel={CHAPEL} />
          </View>
        </Animated.View>

        <FocusedOnly>
          <View pointerEvents="box-none" style={{ position: 'absolute', left: L.petX - L.pet / 2, top: L.feetY - petFeetOffset(L.pet) }}>
            <ScreenPet size={L.pet} interactive sleepy={part === 'night' && nowPart === 'night'} />
          </View>
        </FocusedOnly>

        <HomeHud top={insets.top} back={preview} showName={false} name={name} level={progress.level} xpInLevel={progress.xpInLevel} streak={currentStreak} questsDone={questsDone} onQuests={() => router.push(routes.quests as never)} />
        <View style={styles.hello}>
          <Text accessibilityRole="header" numberOfLines={1} style={[styles.helloText, { color: skyInk }]}>{head.title}</Text>
          {L.compact ? null : <Text numberOfLines={1} style={[styles.helloSub, { color: skyInkSoft }]}>{head.line}</Text>}
        </View>

        {/* beside the companion, never over it: on a narrow screen the event's name takes two lines */}
        <EventChip lines={L.compact ? 2 : 1} style={{ position: 'absolute', right: 14, bottom: L.overlap + 10, maxWidth: Math.min(190, W - 14 - L.petX - L.pet / 2 - 4) }} />
      </View>

      {/* the day itself: four parts, and what belongs to the one you are looking at */}
      <View style={[styles.sheet, { marginTop: -L.overlap, backgroundColor: theme.bg, paddingBottom: L.bottomPad }]}>
        <View accessibilityRole="tablist" style={[styles.tabs, { height: L.tabsH }]}>
          {PARTS.map(p => {
            const selected = p === part;
            const isNow = p === nowPart;
            const t = tally(rowsOf(p));
            const allDone = t.of > 0 && t.done === t.of;
            return (
              <PressScale
                key={p}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={`${PART_NAME[p]}${isNow ? ', now' : ''}${t.of ? `, ${t.done} of ${t.of} done` : ''}`}
                onPress={() => {
                  softHaptic();
                  setPicked(isNow ? null : p);
                }}
                style={styles.tab}>
                <View>
                  <View style={{ opacity: selected ? 1 : 0.62 }}>
                    <PartGlyph part={p} size={26} />
                  </View>
                  {allDone ? (
                    <View style={[styles.tabDone, { backgroundColor: theme.accent, borderColor: theme.bg }]}>
                      <Svg width={8} height={8} viewBox="0 0 24 24">
                        <Path d="M5 12.5l4.5 4.5L19 7.5" stroke={theme.accentInk} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    </View>
                  ) : null}
                </View>
                <Text style={{ fontFamily: selected ? LF.bold : LF.medium, fontSize: 13.5, lineHeight: 18, color: selected ? theme.ink : theme.muted }}>{PART_NAME[p]}</Text>
                {selected ? <View style={[styles.tabBar, { backgroundColor: theme.accent }]} /> : isNow ? <View style={[styles.tabNow, { backgroundColor: theme.accent }]} /> : <View style={styles.tabBar} />}
              </PressScale>
            );
          })}
        </View>

        <ScrollView key={part} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 18 }} showsVerticalScrollIndicator={false}>
          {rows.map((r, i) => (
            <PressScale
              key={r.key}
              accessibilityRole="button"
              accessibilityLabel={`${r.name}. ${r.line}${r.done ? ' Done.' : ''}`}
              onPress={() => router.push(r.route as never)}
              style={[styles.row, { height: L.rowH, borderBottomColor: theme.line, borderBottomWidth: i < rows.length - 1 ? StyleSheet.hairlineWidth : 0 }]}>
              <Framed picture={r.picture} size={50} edge={nightEdge(theme.isDark)} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={[styles.rowName, { color: theme.ink }]}>{r.name}</Text>
                <Text numberOfLines={2} style={[styles.rowLine, { color: r.done ? theme.muted : theme.inkSoft }]}>{r.line}</Text>
              </View>
              <Svg width={20} height={20} viewBox="0 0 24 24">
                {r.done ? (
                  <Path d="M4.5 12.5l5 5L19.5 7" stroke={theme.accent} strokeWidth={2.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <Path d="M9 5.5l6.5 6.5L9 18.5" stroke={theme.muted} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                )}
              </Svg>
            </PressScale>
          ))}
        </ScrollView>

        {/* the two things the app is for, whatever the hour */}
        <View style={[styles.buttons, { height: L.buttonsH }]}>
          <PressScale accessibilityRole="button" onPress={() => router.push(PLACE.chapel.route as never)} style={[styles.btn, { backgroundColor: NOOK.gold }]}>
            <Text style={[styles.btnText, { color: INK }]}>Pray right now</Text>
          </PressScale>
          <PressScale accessibilityRole="button" onPress={() => router.push(othersRoute() as never)} style={[styles.btn, { borderWidth: 1, borderColor: theme.isDark ? 'rgba(234,239,250,0.3)' : 'rgba(31,42,68,0.28)' }]}>
            <Text style={[styles.btnText, { color: theme.ink }]}>Pray for others</Text>
          </PressScale>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hello: { paddingHorizontal: 22, marginTop: 8, zIndex: 2 },
  helloText: { fontFamily: LF.semi, fontSize: 26, lineHeight: 32, letterSpacing: -0.3 },
  helloSub: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20 },
  sheet: { flex: 1, borderTopLeftRadius: 26, borderTopRightRadius: 26 },
  tabs: { flexDirection: 'row', paddingHorizontal: 10, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabBar: { width: 18, height: 3, borderRadius: 2 },
  tabNow: { width: 5, height: 5, borderRadius: 3, marginBottom: -2 },
  tabDone: { position: 'absolute', right: -5, bottom: -3, width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  rowName: { fontFamily: LF.semi, fontSize: 16.5, lineHeight: 22 },
  rowLine: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19 },
  buttons: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 10 },
  btn: { flex: 1, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: LF.semi, fontSize: 15 },
});
