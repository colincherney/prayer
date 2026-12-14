// Experiment: Pilgrim's map (flag pilgrimMap). A redesign of Quests as a hand-drawn map. Today's four quests are
// milestones on a road winding up from a village to a chapel on the hill, with the hard bonus quest off on a side
// path. Your companion stands at the last milestone you reached and walks up the road to the next one when you
// finish a quest. Same quests, same accept / swap / complete (complete_quest RPC) as src/app/quests.tsx.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { ScreenPet, petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { BiblePassageReader } from '@/components/saint/BiblePassageReader';
import { TRINKET_INFO } from '@/components/pets/trinketArt';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { LabPage, LF } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { usePetProgress, XP_PER_LEVEL } from '@/lib/pet';
import { CATEGORY_INFO, DailyQuest, MAX_REROLLS, QUEST_XP, useQuests } from '@/lib/quests';
import { useTrinkets } from '@/lib/trinkets';

const PARCH = '#F1E4C6';
const PARCH_DARK = '#D9C49A';
const INK = '#4A3A28';
const PET = 58;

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

  const regular = q.quests.filter(x => x.slot !== 'bonus');
  const bonus = q.quests.find(x => x.slot === 'bonus');
  const done = regular.filter(x => q.statusOf(x) === 'done').length;

  const mapW = W - 32;
  const mapH = 560;
  // Milestones from the village (bottom) up to the chapel (top).
  const stops = useMemo(() => {
    const pts = [{ x: mapW * 0.5, y: mapH - 40 }];
    for (let i = 0; i < 4; i++) pts.push({ x: mapW * (i % 2 ? 0.7 : 0.3), y: mapH - 130 - i * 100 });
    pts.push({ x: mapW * 0.5, y: 46 });
    return pts;
  }, [mapW]);
  const road = useMemo(() => {
    let d = `M${stops[0].x} ${stops[0].y}`;
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1];
      const b = stops[i];
      d += ` C${a.x} ${(a.y + b.y) / 2} ${b.x} ${(a.y + b.y) / 2} ${b.x} ${b.y}`;
    }
    return d;
  }, [stops]);
  const bonusAt = { x: mapW * 0.86, y: stops[3].y - 20 };

  // Your companion walks to the milestone after the last finished quest.
  const at = Math.min(done, 4);
  const px = useSharedValue(stops[at].x);
  const py = useSharedValue(stops[at].y);
  const first = useRef(true);
  useEffect(() => {
    const target = stops[done >= 4 ? 5 : at];
    if (first.current) {
      px.set(target.x);
      py.set(target.y);
      first.current = false;
      return;
    }
    px.set(withSpring(target.x, { damping: 16, stiffness: 50 }));
    py.set(withSpring(target.y, { damping: 16, stiffness: 50 }));
  }, [at, done, stops, px, py]);
  const petStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: px.get() - PET / 2 }, { translateY: py.get() - petFeetOffset(PET) }],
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
    const keepsake = awarded?.length ? TRINKET_INFO[awarded[0]].name : null;
    if (after > before || keepsake) prayerHaptic(false);
    setLine(
      after > before
        ? `Level ${after}! ${name} grows on the road with you.${keepsake ? ` And the ${keepsake} is yours.` : ''}`
        : keepsake
          ? `The ${keepsake} is yours. It waits on your shelf.`
          : `+${res.xp} XP. ${name} walks on to the next milestone.`,
    );
  };

  const swap = async (quest: DailyQuest) => {
    const ok = await q.reroll(quest);
    setLine(ok ? 'A different road, then. Every path leads home.' : 'Let us keep to this road today.');
    if (ok) setSel(null);
  };

  const Milestone = ({ quest, x, y, i }: { quest: DailyQuest; x: number; y: number; i: number }) => {
    const info = CATEGORY_INFO[quest.category];
    const status = q.statusOf(quest);
    return (
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={`${info.ring} quest, ${status === 'done' ? 'done' : status === 'active' ? 'under way' : 'not started'}`}
        onPress={() => setSel(quest)}
        style={{ position: 'absolute', left: x - 22, top: y - 22 }}>
        <Svg width={44} height={44} viewBox="0 0 44 44">
          <Circle cx={22} cy={22} r={19} fill={status === 'done' ? info.color : PARCH} stroke={info.color} strokeWidth={3} strokeDasharray={status === 'new' ? '5 4' : undefined} />
          {status === 'done' ? (
            <Path d="M14 22l5 5 10-11" stroke="#fff" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ) : null}
        </Svg>
        {status !== 'done' ? <Text style={[styles.stopNum, { color: info.color }]}>{i + 1}</Text> : null}
      </PressScale>
    );
  };

  return (
    <LabPage title="Pilgrim's map" subtitle={`${done} of 4 milestones today. Tap one to see where the road goes.`}>
      <View style={[styles.map, { width: mapW, height: mapH, marginLeft: 16, marginTop: 16 }]}>
        <Svg width={mapW} height={mapH} style={StyleSheet.absoluteFill}>
          <Rect x={0} y={0} width={mapW} height={mapH} rx={18} fill={PARCH} />
          {/* hills and trees drawn in brown ink */}
          <Path d={`M0 ${mapH * 0.3} Q${mapW * 0.25} ${mapH * 0.18} ${mapW * 0.5} ${mapH * 0.26} T${mapW} ${mapH * 0.2}`} stroke={PARCH_DARK} strokeWidth={2} fill="none" />
          <Path d={`M0 ${mapH * 0.62} Q${mapW * 0.3} ${mapH * 0.52} ${mapW * 0.6} ${mapH * 0.6} T${mapW} ${mapH * 0.55}`} stroke={PARCH_DARK} strokeWidth={2} fill="none" />
          {[0.12, 0.85, 0.1, 0.9, 0.18].map((tx, k) => (
            <Path key={k} d={`M${mapW * tx} ${mapH * (0.16 + k * 0.17)} l-8 14 h16 z M${mapW * tx} ${mapH * (0.16 + k * 0.17) + 14} v6`} stroke={INK} strokeOpacity={0.45} strokeWidth={1.4} fill="none" />
          ))}
          {/* the road */}
          <Path d={road} stroke={PARCH_DARK} strokeWidth={16} fill="none" strokeLinecap="round" />
          <Path d={road} stroke={INK} strokeOpacity={0.5} strokeWidth={2} strokeDasharray="1 9" fill="none" strokeLinecap="round" />
          {/* side path to the bonus */}
          <Path d={`M${stops[3].x} ${stops[3].y} Q${mapW * 0.8} ${stops[3].y + 10} ${bonusAt.x} ${bonusAt.y}`} stroke={INK} strokeOpacity={0.4} strokeWidth={2} strokeDasharray="4 6" fill="none" />
          {/* village */}
          <Path d={`M${stops[0].x - 40} ${stops[0].y + 6} v-14 l8 -8 l8 8 v14 M${stops[0].x + 18} ${stops[0].y + 6} v-18 l10 -9 l10 9 v18`} stroke={INK} strokeWidth={1.6} fill="none" />
          {/* chapel on the hill */}
          <Path d={`M${stops[5].x - 16} ${stops[5].y + 16} v-18 l16 -14 l16 14 v18 z M${stops[5].x} ${stops[5].y - 16} v-12 M${stops[5].x - 5} ${stops[5].y - 23} h10`} stroke={INK} strokeWidth={1.8} fill={done >= 4 ? '#F2C46B' : 'none'} />
        </Svg>
        <Text style={[styles.place, { left: stops[0].x - 60, top: stops[0].y + 10 }]}>the village</Text>
        <Text style={[styles.place, { left: stops[5].x + 22, top: stops[5].y - 6 }]}>the chapel</Text>
        {regular.map((quest, i) => (
          <Milestone key={quest.id} quest={quest} x={stops[i + 1].x} y={stops[i + 1].y} i={i} />
        ))}
        {bonus ? (
          <PressScale accessibilityRole="button" accessibilityLabel="The bonus quest, a harder road" onPress={() => setSel(bonus)}
            style={{ position: 'absolute', left: bonusAt.x - 20, top: bonusAt.y - 20 }}>
            <Svg width={40} height={40} viewBox="0 0 24 24">
              <Path d="M12 2l2.6 6 6.4.6-4.8 4.3 1.4 6.3L12 16l-5.6 3.2 1.4-6.3L3 8.6 9.4 8z" fill={q.statusOf(bonus) === 'done' ? '#E0A640' : PARCH} stroke="#B07A1E" strokeWidth={1.4} strokeLinejoin="round" />
            </Svg>
          </PressScale>
        ) : null}
        <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, top: 0 }, petStyle]}>
          <ScreenPet size={PET} hop={hop} interactive />
        </Animated.View>
      </View>

      <View style={{ paddingHorizontal: 22, marginTop: 14, gap: 10 }}>
        {line ? <Animated.Text key={line} entering={FadeIn.duration(250)} style={[styles.line, { color: theme.inkSoft }]}>{line}</Animated.Text> : null}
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
    </LabPage>
  );
}

const styles = StyleSheet.create({
  map: { borderRadius: 18, borderWidth: 3, borderColor: PARCH_DARK, overflow: 'hidden' },
  place: { position: 'absolute', fontFamily: LF.semi, fontSize: 12, color: INK, opacity: 0.7, width: 120 },
  stopNum: { position: 'absolute', width: 44, top: 9, textAlign: 'center', fontFamily: LF.bold, fontSize: 18 },
  line: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 18, gap: 6 },
  cat: { fontFamily: LF.semi, fontSize: 13 },
  questText: { fontFamily: LF.medium, fontSize: 18, lineHeight: 26 },
  reading: { fontFamily: LF.medium, fontSize: 13.5 },
  btn: { borderRadius: 999, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center' },
  btnText: { fontFamily: LF.semi, fontSize: 15 },
  link: { fontFamily: LF.semi, fontSize: 13.5 },
});
