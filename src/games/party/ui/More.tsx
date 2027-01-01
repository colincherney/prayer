// A part of a page that can be scrolled, and says so. As long as there is more under its edge, that edge fades away and a
// small arrow stands on it, which goes there when it is tapped. Where everything fits, it is a plain view to look at.

import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';

/** Less than this under the edge is only air, and not worth an arrow. */
const AIR = 12;

export function More({
  children,
  style,
  inside,
  onRoom,
  showing,
  air = AIR,
  foot = 0,
  head,
  bounces,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  inside?: StyleProp<ViewStyle>;
  /** How high it turned out to be. */
  onRoom?: (high: number) => void;
  /** How far down something is that should be in view now. Once there is nothing any more, it goes back to the top. */
  showing?: number;
  /** How much of what is at the foot of it is only air. */
  air?: number;
  /** What the phone's home bar covers of it. */
  foot?: number;
  /** What has gone out at the top fades away there too. */
  head?: boolean;
  bounces?: boolean;
}) {
  const { theme } = useTheme();
  const reduce = useReducedMotion();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const at = useRef({ y: 0, high: 0, all: 0 });
  const [tall, setTall] = useState(0);
  const [edges, setEdges] = useState({ over: false, under: false });
  const look = (now: Partial<{ y: number; high: number; all: number }>) => {
    const { y, high, all } = Object.assign(at.current, now);
    const next = { over: !!head && y > AIR, under: high > 0 && all - high - y > air };
    setEdges(was => (was.over === next.over && was.under === next.under ? was : next));
  };
  // (`went` is where it was brought last: a page that never had to move is left where its reader has it)
  const went = useRef(0);
  const y = showing === undefined || !tall ? 0 : Math.max(0, showing - tall);
  useEffect(() => {
    if (y === went.current) return;
    went.current = y;
    scroll.current?.scrollTo({ y, animated: !reduce });
  }, [y, reduce]);
  return (
    <View style={[{ flex: 1 }, style]}>
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={bounces}
        alwaysBounceVertical={false}
        scrollEventThrottle={64}
        onScroll={e => look({ y: e.nativeEvent.contentOffset.y })}
        onLayout={e => {
          const high = e.nativeEvent.layout.height;
          look({ high });
          setTall(high);
          onRoom?.(high);
        }}
        onContentSizeChange={(_, all) => look({ all })}
        contentContainerStyle={inside}>
        {children}
      </ScrollView>
      {edges.over ? <LinearGradient pointerEvents="none" colors={[theme.bg, `${theme.bg}00`]} style={styles.head} /> : null}
      {edges.under ? (
        <View pointerEvents="box-none" style={[styles.edge, { height: 44 + foot, paddingBottom: foot }]}>
          <LinearGradient pointerEvents="none" colors={[`${theme.bg}00`, theme.bg]} style={StyleSheet.absoluteFill} />
          {/* (a screen reader goes on to the next line by itself) */}
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
            <PressScale accessibilityRole="button" accessibilityLabel="There is more below" hitSlop={10} onPress={() => scroll.current?.scrollToEnd({ animated: !reduce })} style={[styles.arrow, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Svg width={14} height={14} viewBox="0 0 14 14">
                <Path d="M2.5 5 L7 9.5 L11.5 5" stroke={theme.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </Svg>
            </PressScale>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  head: { position: 'absolute', left: 0, right: 0, top: 0, height: 18 },
  edge: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'flex-end' },
  arrow: { width: 32, height: 26, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
});
