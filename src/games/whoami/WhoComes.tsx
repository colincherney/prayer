// The second choice of Who Am I?: everybody, or only the Bible. It looks after itself (only.ts), so it can stand anywhere:
// with the levels on the game's own page (Choices, below), and in the waiting room of a room with friends. It is made to
// look like the levels (../levels.tsx), so that the two read as one.

import React from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';

import type { Level } from '../level';
import { LEVEL_NAMES, Levels, LEVELS } from '../levels';
import { GF, useGameColors } from '../ui';
import { chooseOnlyBible, useOnlyBible } from './only';
import { SAYS } from './rules';

const BOTH = [
  { only: false, label: 'Everybody', said: 'Everybody: the Bible and the saints' },
  { only: true, label: 'Only the Bible', said: 'Only the Bible' },
] as const;

export function WhoComes({ onPicked, style }: { onPicked?: (only: boolean) => void; style?: StyleProp<ViewStyle> }) {
  const { theme } = useTheme();
  const c = useGameColors('whoami');
  const { only, ready } = useOnlyBible();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Who may come" style={[styles.row, { borderColor: theme.line, backgroundColor: theme.surface }, style]}>
      {BOTH.map(one => {
        const on = ready && one.only === only;
        return (
          <PressScale
            key={one.label}
            haptic={on ? null : 'select'}
            accessibilityRole="radio"
            accessibilityLabel={one.said}
            accessibilityState={{ checked: on }}
            onPress={
              on || !ready
                ? undefined
                : () => {
                    chooseOnlyBible(one.only);
                    onPicked?.(one.only);
                  }
            }
            style={[styles.one, on ? { backgroundColor: c.main } : null]}>
            <Text maxFontSizeMultiplier={1.3} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.name, { color: on ? c.on : theme.ink }]}>{one.label}</Text>
          </PressScale>
        );
      })}
    </View>
  );
}

/** How hard it is, and who may come: one small group. A game that has `begun` can only get easier. */
export function Choices({ level, begun, onLevel, onWho }: { level: Level; begun?: boolean; onLevel: (next: Level) => void; onWho?: (only: boolean) => void }) {
  return (
    <View style={styles.both}>
      <Levels game="whoami" level={level} onPick={onLevel} says={SAYS} off={begun ? LEVELS.slice(LEVELS.indexOf(level) + 1) : undefined} />
      <WhoComes onPicked={onWho} />
    </View>
  );
}

/** What the choices are now, in a few words at the top of the page. A tap opens them. */
export function ChoicesButton({ level, open, onPress, style }: { level: Level; open: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const { only } = useOnlyBible();
  const words = `${LEVEL_NAMES[level]}, ${only ? 'only the Bible' : 'everybody'}`;
  return <TopButton label={words} said={`How hard, and who may come. Now: ${words}`} open={open} onPress={onPress} style={style} />;
}

/** A quiet button in the top right corner. With `open`, it has an arrow that says which way it goes. */
export function TopButton({ label, said, open, onPress, style }: { label: string; said?: string; open?: boolean; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const { theme } = useTheme();
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={said ?? label}
      accessibilityState={open === undefined ? undefined : { expanded: open }}
      onPress={onPress}
      style={[styles.top, { backgroundColor: theme.surface, borderColor: theme.line }, style]}>
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.topText, { color: theme.ink }]}>{label}</Text>
      {open === undefined ? null : (
        <Svg width={11} height={7} viewBox="0 0 11 7" style={open ? { transform: [{ rotate: '180deg' }] } : undefined}>
          <Path d="M1.2 1.2 L5.5 5.4 L9.8 1.2" stroke={theme.inkSoft} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  both: { gap: 12 },
  // (as in ../levels.tsx)
  row: { flexDirection: 'row', borderWidth: 1, borderRadius: 16, padding: 3 },
  one: { flex: 1, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  name: { fontFamily: GF.semi, fontSize: 16 },
  top: { minHeight: 44, flexShrink: 1, marginLeft: 12, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 },
  topText: { flexShrink: 1, fontFamily: GF.semi, fontSize: 15 },
});
