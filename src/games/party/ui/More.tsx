// A part of a page that can be scrolled, and says so. As long as there is more under its edge, that edge fades away and a
// small arrow stands on it, which goes there when it is tapped. Where everything fits, it is a plain view to look at.

import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';

/** Less than this under the edge is only air, and not worth an arrow. */
const WORTH = 12;

export function More({ children, style, inside, onRoom }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; inside?: StyleProp<ViewStyle>; /** How high it turned out to be. */ onRoom?: (high: number) => void }) {
  const { theme } = useTheme();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const at = useRef({ y: 0, high: 0, all: 0 });
  const [more, setMore] = useState(false);
  // (a state that is set to what it was draws nothing again)
  const look = (now: Partial<{ y: number; high: number; all: number }>) => {
    const { y, high, all } = Object.assign(at.current, now);
    setMore(high > 0 && all - high - y > WORTH);
  };
  return (
    <View style={[{ flex: 1 }, style]}>
      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
        scrollEventThrottle={64}
        onScroll={e => look({ y: e.nativeEvent.contentOffset.y })}
        onLayout={e => {
          const high = e.nativeEvent.layout.height;
          look({ high });
          onRoom?.(high);
        }}
        onContentSizeChange={(_, all) => look({ all })}
        contentContainerStyle={inside}>
        {children}
      </ScrollView>
      {more ? (
        <View pointerEvents="box-none" style={styles.edge}>
          <LinearGradient pointerEvents="none" colors={[`${theme.bg}00`, theme.bg]} style={StyleSheet.absoluteFill} />
          {/* (a screen reader goes on to the next line by itself) */}
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
            <PressScale hitSlop={10} onPress={() => scroll.current?.scrollToEnd({ animated: true })} style={[styles.arrow, { backgroundColor: theme.surface, borderColor: theme.line }]}>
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
  edge: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 44, alignItems: 'center', justifyContent: 'flex-end' },
  arrow: { width: 32, height: 26, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
});
