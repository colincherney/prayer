// Pray shelves (flag prayShelves): the Pray tab as a page that shows everything there is to do.
// Your companion sits at the top with its level. Under it: today's quests (and the season's event, when one is
// running), the four ways of praying with "Pray right now" the biggest, then shelves you slide sideways. Every
// Labs feature that is switched on has a picture on a shelf, sorted by what it is for; the Bible, the journal, the
// pals and the Nook are on the last one. The page scrolls, so nothing has to be squeezed.
// What goes on which shelf: src/experiments/pray/shelves.ts.

import React, { useEffect, useState } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { petStageName } from '@/components/pets/registry';
import { ScreenPet } from '@/components/pets/ScreenPet';
import { authHaptic } from '@/components/saint/authHaptics';
import { FocusedOnly } from '@/components/saint/FocusedOnly';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { ADVENT_NIGHT } from '@/experiments/advent/pictures';
import { NOOK, Stars } from '@/experiments/art';
import { EventChip } from '@/experiments/EventChip';
import { EXPERIMENTS, groupsRoute, othersRoute, questsRoute, shareRoute, useFlags } from '@/experiments/flags';
import { PlacePicture } from '@/experiments/home/art';
import type { PlaceId } from '@/experiments/home/places';
import { LabPicture } from '@/experiments/labPictures';
import { MAIN, type MainId, type Picture, questsLine, shelvesFor } from '@/experiments/pray/shelves';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { usePetProgress, XP, XP_PER_LEVEL } from '@/lib/pet';
import { useQuests } from '@/lib/quests';
import { useEvents } from '@/lib/winterEvent';

const TAB_BAR_SPACE = 92;
const SIDE = 18;
const CREAM_SOFT = 'rgba(242,233,216,0.74)';

/** A picture on a rounded square of night sky, the way Labs shows them. On a dark theme it gets a thin edge, so the square still shows. */
function Framed({ picture, size, edge }: { picture: Picture; size: number; edge?: string }) {
  const inner = edge ? size - 2 : size;
  const art =
    picture.kind === 'lab' ? (
      <LabPicture id={picture.id} size={inner} />
    ) : (
      <View style={{ width: inner, height: inner, borderRadius: inner * 0.26, backgroundColor: ADVENT_NIGHT, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <PlacePicture id={picture.id as PlaceId} size={inner * 0.92} fit />
      </View>
    );
  if (!edge) return art;
  return <View style={{ width: size, height: size, borderRadius: size * 0.26, borderWidth: 1, borderColor: edge }}>{art}</View>;
}

export function PrayShelves({ preview = false }: { preview?: boolean }) {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const { theme: T } = useTheme();
  const flags = useFlags();
  const { name, progress, petId, leveledUp } = usePetProgress();
  const quests = useQuests();
  const { liveId } = useEvents();
  const [hour] = useState(() => new Date().getHours());
  // A new level: your companion jumps for it.
  const [hops, setHops] = useState(0);
  const [wasUp, setWasUp] = useState(false);
  if (leveledUp !== wasUp) {
    setWasUp(leveledUp);
    if (leveledUp) setHops(hops + 1);
  }
  useEffect(() => {
    if (leveledUp) authHaptic('success');
  }, [leveledUp]);

  if (!fonts) return <View style={{ flex: 1, backgroundColor: T.bg }} />;

  const questsDone = quests.quests.filter(q => q.slot !== 'bonus' && quests.statusOf(q) === 'done').length;
  const shelves = shelvesFor(EXPERIMENTS, flags, preview, hour);
  const routeOf: Record<MainId, string> = { chapel: '/pair', others: othersRoute(), share: shareRoute(), groups: groupsRoute() };
  const go = (route: string) => router.push(route as never);
  const [first, ...rest] = MAIN;
  const third = (W - SIDE * 2 - 24) / 3;
  const tile = Math.min(104, Math.max(84, (W - SIDE - 3 * 12) / 3.45));
  const pet = Math.min(118, W * 0.29);
  const edge = T.isDark ? 'rgba(234,239,250,0.16)' : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: preview ? insets.bottom + 28 : TAB_BAR_SPACE + 20 }}>
        {preview ? (
          <View style={{ paddingHorizontal: SIDE, marginBottom: 6 }}>
            <BackButton />
          </View>
        ) : null}
        <View style={{ paddingHorizontal: SIDE }}>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.title, { color: T.ink }]}>
            How will you pray?
          </Text>
          <Text numberOfLines={1} style={[styles.sub, { color: T.inkSoft }]}>Choose where your heart is right now.</Text>
        </View>

        {/* your companion, and how far it has come */}
        <View style={styles.hero}>
          <View style={{ width: pet, height: pet * 1.08 }}>
            <FocusedOnly>
              <ScreenPet size={pet} interactive hop={hops} />
            </FocusedOnly>
          </View>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={`${name}, level ${progress.level}. ${progress.xpInLevel} of ${XP_PER_LEVEL} XP to the next level. Meet the pals.`}
            onPress={() => go('/pets')}
            style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[styles.petName, { color: T.ink }]}>{name}</Text>
            <Text numberOfLines={1} style={[styles.petLevel, { color: T.inkSoft }]}>Level {progress.level}, {petStageName(petId, progress.stage)}</Text>
            <View style={[styles.track, { backgroundColor: T.line }]}>
              <View style={{ width: `${Math.max(3, Math.round((progress.xpInLevel / XP_PER_LEVEL) * 100))}%`, height: 8, borderRadius: 4, backgroundColor: T.accent }} />
            </View>
            <Text style={[styles.petXp, { color: T.muted }]}>{progress.xpInLevel} / {XP_PER_LEVEL} XP</Text>
          </PressScale>
        </View>

        {/* today: the four quests, and the season's event when one is running */}
        <View style={styles.todayRow}>
          <PressScale accessibilityRole="button" accessibilityLabel={`Quests. ${questsLine(questsDone)}.`} onPress={() => go(questsRoute())} style={[styles.quests, { backgroundColor: T.surface, borderColor: T.line }]}>
            <Framed picture={{ kind: 'place', id: 'quests' }} size={44} edge={edge} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={[styles.questsName, { color: T.ink }]}>Quests</Text>
              {/* a dot for each of the day's four */}
              <View style={{ flexDirection: 'row', gap: 5, marginTop: 5 }}>
                {[0, 1, 2, 3].map(i => (
                  <View key={i} style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: T.accent, backgroundColor: i < questsDone ? T.accent : 'transparent' }} />
                ))}
              </View>
            </View>
            {/* the count in words too, when the event is not taking half the row */}
            {liveId ? null : <Text numberOfLines={1} style={[styles.questsLine, { color: T.inkSoft }]}>{questsLine(questsDone)}</Text>}
          </PressScale>
          <EventChip lines={2} style={styles.event} />
        </View>

        {/* the four ways of praying: the first is the big one */}
        <View style={{ paddingHorizontal: SIDE, marginTop: 14 }}>
          <PressScale accessibilityRole="button" accessibilityLabel={`${first.name}. ${first.line}`} onPress={() => go(routeOf[first.id])} style={[styles.banner, edge ? { borderWidth: 1, borderColor: edge } : null]}>
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Svg width={W - SIDE * 2} height={132}>
                <Stars w={W - SIDE * 2} h={70} count={16} seed={4} />
              </Svg>
            </View>
            <PlacePicture id="chapel" size={124} />
            <View style={{ flex: 1, paddingRight: 14 }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.bannerName}>{first.name}</Text>
              <Text numberOfLines={3} style={styles.bannerLine}>{first.line}</Text>
            </View>
            <View style={styles.arrow}>
              <Svg width={16} height={16} viewBox="0 0 24 24">
                <Path d="M5 12h13 M12 6l6 6-6 6" stroke="#2B2420" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          </PressScale>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
            {rest.map(m => (
              <PressScale key={m.id} accessibilityRole="button" accessibilityLabel={`${m.name}. ${m.line}${m.xp ? ` Plus ${XP[m.xp]} XP.` : ''}`} onPress={() => go(routeOf[m.id])} style={{ width: third, alignItems: 'center' }}>
                <Framed picture={{ kind: 'place', id: m.id }} size={third} edge={edge} />
                <Text numberOfLines={2} style={[styles.mainName, { color: T.ink }]}>{m.name}</Text>
                {m.xp ? <Text style={[styles.mainXp, { color: T.muted }]}>+{XP[m.xp]} XP</Text> : null}
              </PressScale>
            ))}
          </View>
        </View>

        {/* everything else, a shelf for each kind of thing */}
        {shelves.map(shelf => (
          <View key={shelf.id} style={{ marginTop: 26 }}>
            <Text accessibilityRole="header" style={[styles.shelfTitle, { color: T.ink }]}>{shelf.title}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: SIDE, gap: 12 }}>
              {shelf.tiles.map(t => (
                <PressScale key={t.key} accessibilityRole="button" accessibilityLabel={t.name} onPress={() => go(t.route)} style={{ width: tile, alignItems: 'center' }}>
                  <Framed picture={t.picture} size={tile} edge={edge} />
                  <Text numberOfLines={2} style={[styles.tileName, { color: T.ink }]}>{t.name}</Text>
                </PressScale>
              ))}
            </ScrollView>
            <View style={[styles.board, { backgroundColor: T.line }]} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 29, lineHeight: 36, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 14.5, lineHeight: 20, marginTop: 1 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: SIDE, marginTop: 10 },
  petName: { fontFamily: LF.semi, fontSize: 22, lineHeight: 28 },
  petLevel: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20 },
  track: { height: 8, borderRadius: 4, marginTop: 10, overflow: 'hidden' },
  petXp: { fontFamily: LF.medium, fontSize: 12.5, lineHeight: 17, marginTop: 5 },
  todayRow: { flexDirection: 'row', gap: 10, paddingHorizontal: SIDE, marginTop: 12 },
  quests: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 20, borderWidth: 1, padding: 9, paddingRight: 13 },
  questsName: { fontFamily: LF.semi, fontSize: 15.5, lineHeight: 20 },
  questsLine: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 18 },
  event: { flex: 1.15, borderRadius: 20, minHeight: 62 },
  banner: { flexDirection: 'row', alignItems: 'center', height: 132, borderRadius: 24, backgroundColor: ADVENT_NIGHT, overflow: 'hidden' },
  bannerName: { fontFamily: LF.semi, fontSize: 21, lineHeight: 27, color: NOOK.cream },
  bannerLine: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 18.5, color: CREAM_SOFT, marginTop: 2, paddingRight: 34 },
  arrow: { position: 'absolute', right: 12, bottom: 12, width: 36, height: 36, borderRadius: 18, backgroundColor: NOOK.gold, alignItems: 'center', justifyContent: 'center' },
  mainName: { fontFamily: LF.semi, fontSize: 14.5, lineHeight: 19, textAlign: 'center', marginTop: 7 },
  mainXp: { fontFamily: LF.medium, fontSize: 12.5, lineHeight: 17, marginTop: 1 },
  shelfTitle: { fontFamily: LF.semi, fontSize: 19, lineHeight: 25, paddingHorizontal: SIDE, marginBottom: 10 },
  tileName: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 18, textAlign: 'center', marginTop: 6 },
  board: { height: 1, marginTop: 14, marginHorizontal: SIDE },
});
