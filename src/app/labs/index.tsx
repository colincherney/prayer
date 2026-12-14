// Labs: every overnight-loop experiment in one list. Hidden: long-press "Saint Central" on the Me tab.

import React from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { PressScale } from '@/components/saint/GroupKit';
import { ArrowIcon } from '@/components/saint/Icons';
import { useTheme } from '@/components/saint/theme';
import { EXPERIMENTS, setAllFlags, setFlag, useFlags } from '@/experiments/flags';
import { LabPage, LF } from '@/experiments/ui';
import { router } from '@/lib/nav';

export default function Labs() {
  const { theme } = useTheme();
  const flags = useFlags();
  const anyOn = EXPERIMENTS.some(x => flags[x.id]);
  return (
    <LabPage
      title="Labs"
      subtitle="Unfinished ideas, tried overnight. Open any of them. The switch also shows it in the real app."
      right={
        <PressScale accessibilityRole="button" onPress={() => setAllFlags(!anyOn)} style={[styles.all, { borderColor: theme.line }]}>
          <Text style={[styles.allText, { color: theme.ink }]}>{anyOn ? 'All off' : 'All on'}</Text>
        </PressScale>
      }>
      {(['new', 'redesign'] as const).map(kind => (
      <View key={kind} style={{ paddingHorizontal: 22, marginTop: 22, gap: 14 }}>
        <Text style={[styles.section, { color: theme.ink }]}>{kind === 'new' ? 'New ideas' : 'Redesigns of screens you have'}</Text>
        {EXPERIMENTS.filter(x => x.kind === kind).map(x => (
          <View key={x.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <PressScale
              accessibilityRole="link"
              accessibilityLabel={`Open ${x.name}`}
              onPress={() => router.push(x.route as never)}
              style={styles.cardTop}>
              <Text style={[styles.num, { color: theme.accent }]}>{String(EXPERIMENTS.length - EXPERIMENTS.indexOf(x)).padStart(2, '0')}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: theme.ink }]}>{x.name}</Text>
                <Text style={[styles.blurb, { color: theme.inkSoft }]}>{x.blurb}</Text>
              </View>
              <ArrowIcon size={16} color={theme.inkSoft} />
            </PressScale>
            <View style={[styles.flagRow, { borderTopColor: theme.line }]}>
              <Text style={[styles.flagText, { color: theme.muted }]}>
                {x.whenOn ?? 'Only opens from Labs.'}
              </Text>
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
      ))}
    </LabPage>
  );
}

const styles = StyleSheet.create({
  section: { fontFamily: LF.semi, fontSize: 20 },
  all: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  allText: { fontFamily: LF.semi, fontSize: 13 },
  card: { borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18 },
  num: { fontFamily: LF.bold, fontSize: 22, width: 32 },
  name: { fontFamily: LF.semi, fontSize: 19 },
  blurb: { fontFamily: LF.medium, fontSize: 13.5, lineHeight: 19, marginTop: 3 },
  flagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  flagText: { flex: 1, fontFamily: LF.medium, fontSize: 12.5, lineHeight: 17 },
});
