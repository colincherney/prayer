// Pray drawer (flag prayDrawer): the Pray tab with your companion kept big and everything else in a drawer.
// Shut, the drawer shows only the four ways of praying, so the page is the pet, its level and four pictures.
// Pull the handle up (or tap it) and the drawer rises over the pet with every other feature in it, sorted the
// same way as the shelves layout: Today, Quiet places, Yours to tend, Close at hand.
// Sizes: drawerLayout in src/experiments/pray/shelves.ts.

import React, { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { petStageName } from "@/components/pets/registry";
import { ScreenPet } from "@/components/pets/ScreenPet";
import { authHaptic, softHaptic } from "@/components/saint/authHaptics";
import { FocusedOnly } from "@/components/saint/FocusedOnly";
import { PressScale } from "@/components/saint/GroupKit";
import { useTheme } from "@/components/saint/theme";
import { EventChip } from "@/experiments/EventChip";
import {
  EXPERIMENTS,
  groupsRoute,
  othersRoute,
  questsRoute,
  shareRoute,
  useFlags,
} from "@/experiments/flags";
import { Framed, nightEdge } from "@/experiments/pray/Framed";
import {
  drawerLayout,
  MAIN,
  type MainId,
  questsLine,
  shelvesFor,
} from "@/experiments/pray/shelves";
import { BackButton, LF, useLabFonts } from "@/experiments/ui";
import { router } from "@/lib/nav";
import { usePetProgress, XP_PER_LEVEL } from "@/lib/pet";
import { useQuests } from "@/lib/quests";

const SPRING = { damping: 24, stiffness: 230 };

export function PrayDrawer({ preview = false }: { preview?: boolean }) {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const { theme: T } = useTheme();
  const flags = useFlags();
  const reduced = useReducedMotion();
  const { name, progress, petId, leveledUp } = usePetProgress();
  const quests = useQuests();
  const [hour] = useState(() => new Date().getHours());
  const [open, setOpen] = useState(false);

  // A new level: your companion jumps for it.
  const [hops, setHops] = useState(0);
  const [wasUp, setWasUp] = useState(false);
  if (leveledUp !== wasUp) {
    setWasUp(leveledUp);
    if (leveledUp) setHops(hops + 1);
  }
  useEffect(() => {
    if (leveledUp) authHaptic("success");
  }, [leveledUp]);

  // The drawer: 0 is shut (only the row of four shows), 1 is open.
  const L = drawerLayout({
    w: W,
    h: H,
    top: insets.top,
    bottom: insets.bottom,
    preview,
  });
  const travel = L.travel;
  const p = useSharedValue(0);
  const settle = (to: boolean) => {
    softHaptic();
    setOpen(to);
    p.set(reduced ? (to ? 1 : 0) : withSpring(to ? 1 : 0, SPRING));
  };
  const drag = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onChange((e) => {
      p.set(Math.min(1, Math.max(0, p.get() - e.changeY / travel)));
    })
    .onEnd((e) => {
      const to =
        e.velocityY < -500 ? true : e.velocityY > 500 ? false : p.get() > 0.5;
      p.set(withSpring(to ? 1 : 0, SPRING));
      scheduleOnRN(setOpen, to);
    });
  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - p.get()) * travel }],
  }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: p.get() * 0.5 }));
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${p.get() * 180}deg` }],
  }));
  // What is lower in the drawer comes into view as it opens; shut, nothing of it shows behind the tab bar.
  const restStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.get() * 2.5),
  }));

  if (!fonts) return <View style={{ flex: 1, backgroundColor: T.bg }} />;

  const questsDone = quests.quests.filter(
    (q) => q.slot !== "bonus" && quests.statusOf(q) === "done",
  ).length;
  const shelves = shelvesFor(EXPERIMENTS, flags, preview, hour);
  const routeOf: Record<MainId, string> = {
    chapel: "/pair",
    others: othersRoute(),
    share: shareRoute(),
    groups: groupsRoute(),
  };
  const go = (route: string) => router.push(route as never);
  const edge = nightEdge(T.isDark);
  // On a narrow phone the quests button drops its word (the dots stay), so the event's name has room beside it.
  const narrow = W < 360;

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <StatusBar barStyle={T.isDark ? "light-content" : "dark-content"} />

      {/* the page behind the drawer: the title, today's quests and the event, and your companion */}
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: L.side }}>
        {preview ? (
          <View style={{ height: 50 }}>
            <BackButton />
          </View>
        ) : null}
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[styles.title, { color: T.ink }]}
        >
          How will you pray?
        </Text>
        <Text numberOfLines={1} style={[styles.sub, { color: T.inkSoft }]}>
          Choose where your heart is right now.
        </Text>
        <View style={styles.chips}>
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={`Quests. ${questsLine(questsDone)}.`}
            onPress={() => go(questsRoute())}
            style={[
              styles.chip,
              { backgroundColor: T.surface, borderColor: T.line },
            ]}
          >
            <Svg width={17} height={17} viewBox="0 0 24 24">
              <Path
                d="M6 3h11a2 2 0 0 1 2 2v12H8a2 2 0 0 0 0 4h11 M8 21a2 2 0 0 1-2-2V5 M10 8h6 M10 12h4"
                stroke={T.accent}
                strokeWidth={1.9}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            {narrow ? null : (
              <Text style={[styles.chipText, { color: T.ink }]}>Quests</Text>
            )}
            <View style={{ flexDirection: "row", gap: 4 }}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    borderWidth: 1.5,
                    borderColor: T.accent,
                    backgroundColor: i < questsDone ? T.accent : "transparent",
                  }}
                />
              ))}
            </View>
          </PressScale>
          <View style={{ flex: 1 }} />
          <EventChip
            style={{ maxWidth: W - L.side * 2 - (narrow ? 96 : 158) - 8 }}
          />
        </View>
      </View>
      <View
        style={{
          height: L.zoneH,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: L.beside ? "row" : "column",
          gap: L.beside ? 14 : 0,
        }}
      >
        <View style={{ width: L.pet, height: L.pet * 1.08 }}>
          <FocusedOnly>
            <ScreenPet size={L.pet} interactive hop={hops} />
          </FocusedOnly>
        </View>
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={`${name}, level ${progress.level}. ${progress.xpInLevel} of ${XP_PER_LEVEL} XP to the next level. Meet the pals.`}
          onPress={() => go("/pets")}
          style={
            L.beside
              ? { width: W - L.side * 2 - L.pet - 14 }
              : { alignItems: "center", marginTop: 4 }
          }
        >
          <Text numberOfLines={1} style={[styles.petName, { color: T.ink }]}>
            {name}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.petLevel, { color: T.inkSoft }]}
          >
            Level {progress.level}, {petStageName(petId, progress.stage)}
          </Text>
          <View
            style={[
              styles.track,
              { backgroundColor: T.line },
              L.beside ? { width: "100%" } : null,
            ]}
          >
            <View
              style={{
                width: `${Math.max(3, Math.round((progress.xpInLevel / XP_PER_LEVEL) * 100))}%`,
                height: 8,
                borderRadius: 4,
                backgroundColor: T.accent,
              }}
            />
          </View>
          <Text style={[styles.petXp, { color: T.muted }]}>
            {progress.xpInLevel} / {XP_PER_LEVEL} XP
          </Text>
        </PressScale>
      </View>

      {/* dims the page while the drawer is open; tap it to shut the drawer */}
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: "#05070D" },
          scrimStyle,
        ]}
      >
        <Pressable
          accessibilityLabel="Close the drawer"
          style={StyleSheet.absoluteFill}
          onPress={() => settle(false)}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          {
            top: L.sheetTop,
            height: L.sheetH,
            backgroundColor: T.surface,
            borderColor: T.line,
          },
          sheetStyle,
        ]}
      >
        {/* the handle: drag it, or tap it */}
        <GestureDetector gesture={drag}>
          <View style={{ height: L.handle }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                open ? "Close the drawer" : "More ways to pray"
              }
              accessibilityState={{ expanded: open }}
              onPress={() => settle(!open)}
              style={styles.handle}
            >
              <View style={[styles.grab, { backgroundColor: T.muted }]} />
              <View style={styles.handleRow}>
                <Text style={[styles.handleText, { color: T.inkSoft }]}>
                  {open ? "Close" : "More ways to pray"}
                </Text>
                <Animated.View style={chevronStyle}>
                  <Svg width={14} height={14} viewBox="0 0 24 24">
                    <Path
                      d="M5 15l7-7 7 7"
                      stroke={T.inkSoft}
                      strokeWidth={2.4}
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                </Animated.View>
              </View>
            </Pressable>
          </View>
        </GestureDetector>

        {/* the four ways of praying: all that shows while the drawer is shut */}
        <View
          style={{
            flexDirection: "row",
            gap: L.gap,
            paddingHorizontal: L.side,
            height: L.row,
          }}
        >
          {MAIN.map((m) => (
            <PressScale
              key={m.id}
              accessibilityRole="button"
              accessibilityLabel={`${m.name}. ${m.line}`}
              onPress={() => go(routeOf[m.id])}
              style={{ width: L.col, alignItems: "center" }}
            >
              <Framed
                picture={{ kind: "place", id: m.id }}
                size={L.col}
                edge={edge}
              />
              <Text
                numberOfLines={2}
                style={[styles.mainName, { color: T.ink }]}
              >
                {m.name}
              </Text>
            </PressScale>
          ))}
        </View>

        {/* everything else, reached by opening the drawer */}
        <Animated.View
          pointerEvents={open ? "auto" : "none"}
          style={[{ flex: 1 }, restStyle]}
        >
          <ScrollView
            scrollEnabled={open}
            showsVerticalScrollIndicator={false}
            accessibilityElementsHidden={!open}
            importantForAccessibility={open ? "auto" : "no-hide-descendants"}
            contentContainerStyle={{
              paddingHorizontal: L.side,
              paddingTop: 14,
              paddingBottom: L.bottomPad + 24,
            }}
          >
            {shelves.map((shelf) => (
              <View key={shelf.id} style={{ marginBottom: 20 }}>
                <Text
                  accessibilityRole="header"
                  style={[styles.shelfTitle, { color: T.ink }]}
                >
                  {shelf.title}
                </Text>
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    columnGap: L.gap,
                    rowGap: 14,
                  }}
                >
                  {shelf.tiles.map((t) => (
                    <PressScale
                      key={t.key}
                      accessibilityRole="button"
                      accessibilityLabel={t.name}
                      onPress={() => go(t.route)}
                      style={{ width: L.col, alignItems: "center" }}
                    >
                      <Framed picture={t.picture} size={L.col} edge={edge} />
                      <Text
                        numberOfLines={2}
                        style={[styles.tileName, { color: T.ink }]}
                      >
                        {t.name}
                      </Text>
                    </PressScale>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: LF.semi,
    fontSize: 29,
    lineHeight: 36,
    letterSpacing: -0.3,
  },
  sub: { fontFamily: LF.medium, fontSize: 14.5, lineHeight: 20, marginTop: 1 },
  chips: {
    flexDirection: "row",
    alignItems: "center",
    height: 38,
    marginTop: 10,
    marginBottom: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 19,
    borderWidth: 1,
  },
  chipText: { fontFamily: LF.semi, fontSize: 14.5 },
  petName: { fontFamily: LF.semi, fontSize: 22, lineHeight: 28 },
  petLevel: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20 },
  track: {
    width: 190,
    height: 8,
    borderRadius: 4,
    marginTop: 9,
    overflow: "hidden",
  },
  petXp: {
    fontFamily: LF.medium,
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 5,
  },
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    shadowColor: "#000",
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  handle: { flex: 1, alignItems: "center", paddingTop: 8 },
  grab: { width: 38, height: 4, borderRadius: 2, opacity: 0.5 },
  handleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 7,
  },
  handleText: { fontFamily: LF.semi, fontSize: 13.5, lineHeight: 18 },
  mainName: {
    fontFamily: LF.semi,
    fontSize: 13,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 6,
  },
  shelfTitle: {
    fontFamily: LF.semi,
    fontSize: 19,
    lineHeight: 25,
    marginBottom: 10,
  },
  tileName: {
    fontFamily: LF.medium,
    fontSize: 12.5,
    lineHeight: 16.5,
    textAlign: "center",
    marginTop: 6,
  },
});
