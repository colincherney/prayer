// Labs: every overnight-loop experiment in one list. Hidden: long-press "Saint Central" on the Me tab.
// A few to start with across the top, then every new idea and every redesign, each with its own small picture, what
// is still rough about it, and the switch that puts it in the real app.

import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { PressScale } from '@/components/saint/GroupKit';
import { ArrowIcon } from '@/components/saint/Icons';
import { useTheme } from '@/components/saint/theme';
import { EXPERIMENTS, type Experiment, setAllFlags, setFlag, useBroken, useFlags } from '@/experiments/flags';
import { LabPicture } from '@/experiments/labPictures';
import { LabPage, LF } from '@/experiments/ui';
import { router } from '@/lib/nav';

/** The ones to open first, with a few words on why. The Advent calendar only belongs here in December. */
const FIRST: { id: string; why: string; december?: boolean }[] = [
  { id: 'islandTab', why: 'Everything on one island' },
  { id: 'hoursHome', why: 'A new Home tab' },
  { id: 'islandHome', why: 'Or this Home tab' },
  { id: 'prayShelves', why: 'A new Pray tab' },
  { id: 'prayDrawer', why: 'Or this Pray tab' },
  { id: 'theWell', why: 'Set a worry down' },
  { id: 'nightSky', why: 'Tonight\u2019s shape in the stars' },
  { id: 'adventCalendar', why: 'Today has a door to open', december: true },
  { id: 'pilgrimMap', why: 'Quests as a road at night' },
  { id: 'letterShare', why: 'Watch the letter fold' },
  { id: 'prayerIsland', why: 'Your island design, built' },
  { id: 'hillBell', why: 'Ring it three times a day' },
  { id: 'stainedGlass', why: 'A piece of glass for each prayer' },
];
const SECTIONS: { kind: Experiment['kind']; title: string; about: string }[] = [
  { kind: 'new', title: 'New ideas', about: 'Things the app does not have yet.' },
  { kind: 'redesign', title: 'Redesigns', about: 'Another way to do a screen you already have. The switch swaps it in.' },
];

export default function Labs() {
  const { theme } = useTheme();
  const flags = useFlags();
  const broken = useBroken();
  const [december] = useState(() => new Date().getMonth() === 11);
  const anyOn = EXPERIMENTS.some(x => flags[x.id]);
  const onCount = EXPERIMENTS.filter(x => x.whenOn && flags[x.id]).length;
  const first = FIRST.filter(f => !f.december || december)
    .map(f => ({ ...f, x: EXPERIMENTS.find(e => e.id === f.id) }))
    .filter((f): f is typeof f & { x: Experiment } => !!f.x)
    .slice(0, 6);
  const open = (x: Experiment) => router.push(x.route as never);

  return (
    <LabPage
      title="Labs"
      subtitle="Ideas tried overnight. Open any of them. The switch on each one also puts it in the real app."
      right={
        <PressScale accessibilityRole="button" onPress={() => setAllFlags(!anyOn)} style={[styles.all, { borderColor: theme.line }]}>
          <Text style={[styles.allText, { color: theme.ink }]}>{anyOn ? 'All off' : 'All on'}</Text>
        </PressScale>
      }>
      <Text style={[styles.count, { color: theme.muted }]}>
        {EXPERIMENTS.length} experiments. {onCount === 0 ? 'None are showing in the app yet.' : onCount === 1 ? 'One is showing in the app.' : `${onCount} are showing in the app.`}
      </Text>

      <Text accessibilityRole="header" style={[styles.section, { color: theme.ink, paddingHorizontal: 22, marginTop: 24 }]}>
        Start here
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.firstRow}>
        {first.map(f => (
          <PressScale key={f.id} accessibilityRole="link" accessibilityLabel={`Open ${f.x.name}. ${f.why}.`} onPress={() => open(f.x)} style={styles.first}>
            <LabPicture id={f.id} size={132} />
            <Text numberOfLines={1} style={[styles.firstName, { color: theme.ink }]}>
              {f.x.name}
            </Text>
            <Text numberOfLines={2} style={[styles.firstWhy, { color: theme.inkSoft }]}>
              {f.why}
            </Text>
          </PressScale>
        ))}
      </ScrollView>

      {SECTIONS.map(sec => (
        <View key={sec.kind} style={{ paddingHorizontal: 22, marginTop: 30 }}>
          <Text accessibilityRole="header" style={[styles.section, { color: theme.ink }]}>
            {sec.title}
          </Text>
          <Text style={[styles.about, { color: theme.inkSoft }]}>{sec.about}</Text>
          <View style={{ gap: 12, marginTop: 14 }}>
            {EXPERIMENTS.filter(x => x.kind === sec.kind).map(x => (
              <View key={x.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                <PressScale accessibilityRole="link" accessibilityLabel={`Open ${x.name}`} onPress={() => open(x)} style={styles.cardTop}>
                  <LabPicture id={x.id} size={58} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: theme.ink }]}>{x.name}</Text>
                    <Text style={[styles.blurb, { color: theme.inkSoft }]}>{x.blurb}</Text>
                  </View>
                  <ArrowIcon size={16} color={theme.inkSoft} />
                </PressScale>
                {broken[x.id] ? (
                  <Text style={[styles.rough, { color: theme.inkSoft }]}>
                    <Text style={{ fontFamily: LF.semi, color: theme.ink }}>{x.whenOn ? 'It failed, so its switch was turned off. ' : 'It failed the last time it ran. '}</Text>
                    {broken[x.id]}
                  </Text>
                ) : null}
                {x.rough ? (
                  <Text style={[styles.rough, { color: theme.inkSoft }]}>
                    <Text style={{ fontFamily: LF.semi, color: theme.ink }}>Still rough. </Text>
                    {x.rough}
                  </Text>
                ) : null}
                <View style={[styles.flagRow, { borderTopColor: theme.line }]}>
                  <Text style={[styles.flagText, { color: theme.muted }]}>{x.whenOn ?? 'Only opens from Labs.'}</Text>
                  {x.whenOn ? (
                    <Switch
                      accessibilityLabel={`Show ${x.name} in the app`}
                      value={!!flags[x.id]}
                      onValueChange={on => setFlag(x.id, on)}
                      trackColor={{ true: theme.accent, false: theme.line }}
                    />
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </View>
      ))}
    </LabPage>
  );
}

const styles = StyleSheet.create({
  count: { fontFamily: LF.medium, fontSize: 13.5, paddingHorizontal: 22, marginTop: 10 },
  section: { fontFamily: LF.semi, fontSize: 22, letterSpacing: -0.2 },
  about: { fontFamily: LF.medium, fontSize: 14, lineHeight: 20, marginTop: 3 },
  all: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  allText: { fontFamily: LF.semi, fontSize: 14 },
  firstRow: { paddingHorizontal: 22, gap: 14, paddingTop: 14 },
  first: { width: 132 },
  firstName: { fontFamily: LF.semi, fontSize: 16.5, marginTop: 10 },
  firstWhy: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, marginTop: 2 },
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  name: { fontFamily: LF.semi, fontSize: 19 },
  blurb: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  rough: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, paddingHorizontal: 16, paddingBottom: 14, marginTop: -4 },
  flagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  flagText: { flex: 1, fontFamily: LF.medium, fontSize: 13, lineHeight: 18 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
