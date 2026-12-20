// Experiment: Pilgrim's map (flag pilgrimMap). A redesign of Quests as a map of hill country at night. Today's four
// quests are milestones on a road winding up from a village to a chapel on the hill, with the hard bonus quest at a
// shrine off a side path. Your companion stands at the last milestone you reached and walks up the road when you
// finish a quest; after all four it stands by the chapel and the windows light. A new level or a new keepsake gets
// its own moment. Same quests, same accept / swap / complete (complete_quest RPC) as src/app/quests.tsx.
// The road is laid out in src/experiments/pilgrim/road.ts and drawn in src/experiments/pilgrim/art.tsx.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { ScreenPet, petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { TRINKET_ART, TRINKET_INFO, type TrinketId } from '@/components/pets/trinketArt';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { NOOK, Twinkle } from '@/experiments/art';
import { MapScene, Shrine, Waystone } from '@/experiments/pilgrim/art';
import { MAP_H, roadFor, standPoint } from '@/experiments/pilgrim/road';
import { LabPage, LF } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { usePetProgress, XP_PER_LEVEL } from '@/lib/pet';
import { CATEGORY_INFO, DailyQuest, MAX_REROLLS, QUEST_XP, useQuests } from '@/lib/quests';
import { useTrinkets } from '@/lib/trinkets';

const PET = 58;
// Worked out once, here: the companion's position is animated, and an animation may not call an ordinary function.
const PET_FEET = petFeetOffset(PET);
const CREAM_SOFT = 'rgba(242,233,216,0.72)';

/** Something worth stopping for: a new level, a new keepsake, or both at once. */
type Won = { level: number | null; trinket: TrinketId | null };

function Reward({ won, petName, onClose, onShelf }: { won: Won | null; petName: string; onClose: () => void; onShelf: () => void }) {
  const trinket = won?.trinket ?? null;
  const info = trinket ? TRINKET_INFO[trinket] : null;
  const Art = trinket ? (TRINKET_ART as Record<string, React.ComponentType | undefined>)[trinket] : undefined;
  return (
    <Modal transparent visible={!!won} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.scrim}>
        {won ? (
          <View accessibilityViewIsModal style={styles.reward}>
            <View style={styles.prize}>
              <Svg width={160} height={160} style={StyleSheet.absoluteFill}>
                <Circle cx={80} cy={80} r={76} fill={NOOK.glow} opacity={0.07} />
                <Circle cx={80} cy={80} r={56} fill={NOOK.glow} opacity={0.1} />
              </Svg>
              {Art ? (
                <Svg width={120} height={120} viewBox="0 0 120 120">
                  <Art />
                </Svg>
              ) : (
                <ScreenPet size={96} hop={1} />
              )}
              <Twinkle size={18} style={{ position: 'absolute', left: 8, top: 20 }} />
              <Twinkle size={14} delay={400} color={NOOK.goldSoft} style={{ position: 'absolute', right: 12, top: 36 }} />
              <Twinkle size={12} delay={800} style={{ position: 'absolute', right: 28, bottom: 16 }} />
              <Twinkle size={13} delay={1100} color={NOOK.goldSoft} style={{ position: 'absolute', left: 22, bottom: 24 }} />
            </View>
            <Text accessibilityRole="header" style={styles.rewardTitle}>
              {info ? `The ${info.name} is yours` : `Level ${won.level}`}
            </Text>
            <Text style={styles.rewardBody}>
              {info
                ? `It waits on your shelf.${won.level ? ` And ${petName} reached Level ${won.level} on the way.` : ''}`
                : `${petName} has grown on the road with you.`}
            </Text>
            {info ? <Text style={styles.rewardGoal}>{info.goal}</Text> : null}
            <PressScale accessibilityRole="button" onPress={onClose} style={styles.rewardBtn}>
              <Text style={styles.rewardBtnText}>Walk on</Text>
            </PressScale>
            {info ? (
              <PressScale accessibilityRole="link" haptic="select" onPress={onShelf} hitSlop={8} style={styles.rewardLinkHit}>
                <Text style={styles.rewardLink}>See it on your shelf</Text>
              </PressScale>
            ) : null}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

export default function PilgrimMap() {
  const { theme } = useTheme();
  const { width: W } = useWindowDimensions();
  const { name, progress, reload } = usePetProgress();
  const [reading, setReading] = useState<readonly string[] | null>(null);
  const [hop, setHop] = useState(0);
  const { reload: reloadTrinkets } = useTrinkets();
  const q = useQuests();
  const [sel, setSel] = useState<DailyQuest | null>(null);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const [won, setWon] = useState<Won | null>(null);

  const regular = q.quests.filter(x => x.slot !== 'bonus');
  const bonus = q.quests.find(x => x.slot === 'bonus');
  const done = regular.filter(x => q.statusOf(x) === 'done').length;

  const mapW = W - 32;
  const mapH = MAP_H;
  const road = useMemo(() => roadFor(mapW, mapH), [mapW, mapH]);
  const { stops } = road;

  // Your companion walks to the last milestone reached, and to the chapel when all four are done.
  const stand = standPoint(road, done);
  const px = useSharedValue(stand.x);
  const py = useSharedValue(stand.y);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      px.set(stand.x);
      py.set(stand.y);
      first.current = false;
      return;
    }
    px.set(withSpring(stand.x, { damping: 16, stiffness: 50 }));
    py.set(withSpring(stand.y, { damping: 16, stiffness: 50 }));
  }, [stand.x, stand.y, px, py]);
  const petStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: px.get() - PET / 2 }, { translateY: py.get() - PET_FEET }],
  }));

  const act = async (quest: DailyQuest) => {
    const status = q.statusOf(quest);
    if (status === 'done' || busy) return;
    if (status === 'new') {
      await q.accept(quest);
      authHaptic('press');
      setLine(`${name} sets off down this road with you.`);
      return;
    }
    setBusy(true);
    const res = await q.complete(quest);
    setBusy(false);
    if (!res.ok) {
      authHaptic('error');
      setLine(res.message);
      return;
    }
    authHaptic('success');
    setSel(null);
    setHop(h => h + 1);
    const before = progress.level;
    const after = 1 + Math.floor((progress.xp + res.xp) / XP_PER_LEVEL);
    const [, awarded] = await Promise.all([reload(), reloadTrinkets()]);
    const trinket = awarded?.length ? awarded[0] : null;
    const last = quest.slot !== 'bonus' && done + 1 >= 4;
    setLine(last ? `+${res.xp} XP. The chapel is lit. ${name} is home for today.` : `+${res.xp} XP. ${name} walks on to the next milestone.`);
    if (after > before || trinket) {
      prayerHaptic(false);
      // Let the walk up the road be seen first.
      setTimeout(() => setWon({ level: after > before ? after : null, trinket }), 900);
    }
  };

  const swap = async (quest: DailyQuest) => {
    const ok = await q.reroll(quest);
    setLine(ok ? 'A different road, then. Every path leads home.' : 'Let us keep to this road today.');
    if (ok) setSel(null);
  };

  // One milestone on the road (called as a function, not used as a component, so it is not rebuilt on every draw).
  const milestone = (quest: DailyQuest, i: number) => {
    const info = CATEGORY_INFO[quest.category];
    const status = q.statusOf(quest);
    const { x, y } = stops[i + 1];
    return (
      <PressScale
        key={quest.id}
        accessibilityRole="button"
        accessibilityLabel={`${info.ring} quest, ${status === 'done' ? 'done' : status === 'active' ? 'under way' : 'not started'}`}
        onPress={() => setSel(quest)}
        style={{ position: 'absolute', left: x - 24, top: y - 24 }}>
        <Waystone color={info.color} status={status} />
        {status !== 'done' ? <Text style={[styles.stopNum, { color: status === 'new' ? NOOK.creamSoft : NOOK.cream }]}>{i + 1}</Text> : null}
      </PressScale>
    );
  };

  return (
    <LabPage title="Pilgrim's map" subtitle={`${done} of 4 milestones today. Tap one to see where the road goes.`}>
      <View style={[styles.map, { width: mapW, height: mapH, marginLeft: 16, marginTop: 16 }]}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <MapScene w={mapW} h={mapH} road={road} done={done} />
        </View>
        <Text style={[styles.place, { left: stops[0].x - 150, top: stops[0].y + 14, textAlign: 'right' }]}>the village</Text>
        <Text style={[styles.place, { left: stops[5].x - 152, top: stops[5].y - 30, textAlign: 'right' }]}>the chapel</Text>
        {regular.slice(0, 4).map(milestone)}
        {bonus ? (
          <PressScale
            accessibilityRole="button"
            accessibilityLabel={`The bonus quest, a harder road${q.statusOf(bonus) === 'done' ? ', done' : ''}`}
            onPress={() => setSel(bonus)}
            style={{ position: 'absolute', left: road.bonus.x - 24, top: road.bonus.y - 24 }}>
            <Shrine status={q.statusOf(bonus)} />
          </PressScale>
        ) : null}
        <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, top: 0 }, petStyle]}>
          <ScreenPet size={PET} hop={hop} interactive />
        </Animated.View>
      </View>

      <View style={{ paddingHorizontal: 22, marginTop: 14, gap: 10 }}>
        {line ? (
          <Animated.Text key={line} entering={FadeIn.duration(250)} accessibilityLiveRegion="polite" style={[styles.line, { color: theme.inkSoft }]}>
            {line}
          </Animated.Text>
        ) : null}
        {sel ? (
          <Animated.View key={sel.id} entering={FadeInDown.duration(240)} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <Text style={[styles.cat, { color: CATEGORY_INFO[sel.category].color }]}>
              {sel.slot === 'bonus' ? 'The harder road' : CATEGORY_INFO[sel.category].label} · +{QUEST_XP[sel.tier]} XP
            </Text>
            <Text style={[styles.questText, { color: theme.ink }]}>{sel.text}</Text>
            {sel.reading?.length ? (
              <PressScale accessibilityRole="button" onPress={() => setReading(sel.reading ?? null)} style={{ alignSelf: 'flex-start' }}>
                <Text style={[styles.reading, { color: theme.accent }]}>Read {sel.reading.join(', ')}</Text>
              </PressScale>
            ) : null}
            {q.statusOf(sel) === 'done' ? (
              <Text style={[styles.reading, { color: theme.inkSoft }]}>Walked today.</Text>
            ) : (
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <PressScale haptic={null} accessibilityRole="button" disabled={busy} onPress={() => act(sel)} style={[styles.btn, { flex: 1, backgroundColor: theme.accent }]}>
                  <Text style={[styles.btnText, { color: theme.accentInk }]}>{q.statusOf(sel) === 'new' ? 'Take this road' : busy ? 'Walking…' : 'I walked it'}</Text>
                </PressScale>
                {q.statusOf(sel) === 'new' && (q.rerolls[sel.slot] ?? 0) < MAX_REROLLS ? (
                  <PressScale accessibilityRole="button" onPress={() => swap(sel)} style={[styles.btn, { borderWidth: 1, borderColor: theme.line }]}>
                    <Text style={[styles.btnText, { color: theme.inkSoft }]}>Another road</Text>
                  </PressScale>
                ) : null}
              </View>
            )}
          </Animated.View>
        ) : null}
        <PressScale accessibilityRole="link" onPress={() => router.push('/quests')} style={{ alignSelf: 'center', padding: 8 }}>
          <Text style={[styles.link, { color: theme.muted }]}>The full quest book, with this week{'’'}s journey</Text>
        </PressScale>
      </View>
      {reading ? <BiblePassageReader references={reading} onClose={() => setReading(null)} backLabel="Back to the map" /> : null}
      <Reward
        won={won}
        petName={name}
        onClose={() => setWon(null)}
        onShelf={() => {
          setWon(null);
          router.push('/trinkets');
        }}
      />
    </LabPage>
  );
}

const styles = StyleSheet.create({
  map: { borderRadius: 22, overflow: 'hidden', backgroundColor: NOOK.skyTop },
  place: { position: 'absolute', fontFamily: LF.semi, fontSize: 12.5, color: CREAM_SOFT, width: 100 },
  stopNum: { position: 'absolute', width: 48, top: 11, textAlign: 'center', fontFamily: LF.bold, fontSize: 18 },
  line: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 6 },
  cat: { fontFamily: LF.semi, fontSize: 13 },
  questText: { fontFamily: LF.medium, fontSize: 18, lineHeight: 26 },
  reading: { fontFamily: LF.medium, fontSize: 13.5 },
  btn: { borderRadius: 999, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center' },
  btnText: { fontFamily: LF.semi, fontSize: 15 },
  link: { fontFamily: LF.semi, fontSize: 13.5 },
  scrim: { flex: 1, backgroundColor: 'rgba(6,9,18,0.72)', alignItems: 'center', justifyContent: 'center', padding: 26 },
  reward: { width: '100%', maxWidth: 360, borderRadius: 28, backgroundColor: NOOK.card, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 18, alignItems: 'center' },
  prize: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center' },
  rewardTitle: { fontFamily: LF.bold, fontSize: 25, lineHeight: 32, color: NOOK.cream, textAlign: 'center', marginTop: 4 },
  rewardBody: { fontFamily: LF.medium, fontSize: 16, lineHeight: 24, color: NOOK.cream, textAlign: 'center', marginTop: 8 },
  rewardGoal: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, color: CREAM_SOFT, textAlign: 'center', marginTop: 8 },
  rewardBtn: { alignSelf: 'stretch', marginTop: 18, borderRadius: 999, paddingVertical: 16, alignItems: 'center', backgroundColor: NOOK.gold },
  rewardBtnText: { fontFamily: LF.semi, fontSize: 16, color: '#2B2420' },
  rewardLinkHit: { minHeight: 40, justifyContent: 'center', marginTop: 4 },
  rewardLink: { fontFamily: LF.semi, fontSize: 14.5, color: NOOK.cream, textDecorationLine: 'underline' },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
