// The row across the top of the new Home pages: your companion's level, your streak, and today's quests.
// Each piece sits on its own dark ground, so the row reads over any sky.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { NOOK } from '@/experiments/art';
import { BackButton, LF } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { XP_PER_LEVEL } from '@/lib/pet';

const CREAM_SOFT = 'rgba(242,233,216,0.72)';

/** Your level, with a ring that fills as the XP for the next one comes in. */
function LevelRing({ level, pct }: { level: number; pct: number }) {
  const r = 18;
  const round = 2 * Math.PI * r;
  return (
    <View style={styles.ring}>
      <Svg width={44} height={44} viewBox="0 0 44 44" style={StyleSheet.absoluteFill}>
        <Circle cx={22} cy={22} r={22} fill={NOOK.card} />
        <Circle cx={22} cy={22} r={r} stroke="rgba(242,233,216,0.16)" strokeWidth={3} fill="none" />
        <Circle cx={22} cy={22} r={r} stroke={NOOK.gold} strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray={`${round * Math.max(0.02, Math.min(1, pct))} ${round}`} transform="rotate(-90 22 22)" />
      </Svg>
      <Text style={styles.ringNum}>{level}</Text>
    </View>
  );
}

export function HomeHud({
  top,
  back,
  showName,
  name,
  level,
  xpInLevel,
  streak,
  questsDone,
  onQuests,
}: {
  /** The safe area at the top of the screen. */
  top: number;
  /** A back button first, for the page opened from Labs. */
  back: boolean;
  /** The companion's name and XP beside the ring. Only over a dark sky: the words have no ground of their own. */
  showName: boolean;
  name: string;
  level: number;
  xpInLevel: number;
  streak: number;
  questsDone: number;
  onQuests: () => void;
}) {
  return (
    <View pointerEvents="box-none" style={[styles.hud, { paddingTop: top + 8 }]}>
      {back ? <BackButton bg="rgba(242,233,216,0.1)" color={NOOK.cream} /> : null}
      <PressScale
        accessibilityRole="button"
        accessibilityLabel={`${name}, level ${level}. ${xpInLevel} of ${XP_PER_LEVEL} XP to the next level.`}
        onPress={() => router.push('/pets')}
        style={styles.who}>
        <LevelRing level={level} pct={xpInLevel / XP_PER_LEVEL} />
        {showName ? (
          <View>
            <Text numberOfLines={1} style={styles.petName}>{name}</Text>
            <Text style={styles.petXp}>{xpInLevel} / {XP_PER_LEVEL} XP</Text>
          </View>
        ) : null}
      </PressScale>
      <View style={{ flex: 1 }} />
      <View accessible accessibilityLabel={`${streak}-day prayer streak`} style={styles.count}>
        <Svg width={15} height={15} viewBox="0 0 24 24">
          <Path d="M12 2.5 C15 6.5 18.5 9.5 18.5 14.5 A6.5 6.5 0 0 1 5.5 14.5 C5.5 11.5 7.5 10 8.5 7.5 C10 9 11.5 6 12 2.5 Z" fill="#F4B860" />
        </Svg>
        <Text style={styles.countText}>{streak}</Text>
      </View>
      <PressScale accessibilityRole="button" accessibilityLabel={`Quests, ${questsDone} of 4 done today`} onPress={onQuests} style={styles.count}>
        <Svg width={15} height={15} viewBox="0 0 24 24">
          <Path d="M6 3h11a2 2 0 0 1 2 2v12H8a2 2 0 0 0 0 4h11 M8 21a2 2 0 0 1-2-2V5 M10 8h6 M10 12h4" stroke={NOOK.gold} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        <Text style={styles.countText}>{questsDone}/4</Text>
      </PressScale>
    </View>
  );
}

const styles = StyleSheet.create({
  hud: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, zIndex: 2 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ring: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ringNum: { fontFamily: LF.bold, fontSize: 16, color: NOOK.cream },
  petName: { fontFamily: LF.semi, fontSize: 16, color: NOOK.cream, maxWidth: 130 },
  petXp: { fontFamily: LF.medium, fontSize: 12.5, color: CREAM_SOFT, marginTop: 1 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 12, borderRadius: 18, backgroundColor: NOOK.card },
  countText: { fontFamily: LF.bold, fontSize: 14.5, color: NOOK.cream },
});
