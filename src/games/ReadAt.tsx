// Where something is written ("Genesis 3:6"), to tap: it opens the app's own Bible there. For a card or a line that says
// so in small letters, where a button would be too much: "That can't be in there" is the best moment to go and look.
// What opens is the screen's own business (BiblePassageReader), so that one page has one reader.

import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { PressScale } from '@/components/saint/GroupKit';
import { parseBibleReference } from '@/lib/bibleReferences';

import { GF } from './ui';

type Look = { place: string; color: string; size?: number; /** False where the page works out by itself how large letters may be. */ grows?: boolean };

/** The place and a small arrow. By itself it is no button: for a row that is one as a whole. */
export function PlaceWords({ place, color, size = 14, grows = true }: Look) {
  return (
    <View style={styles.row}>
      <Text allowFontScaling={grows} maxFontSizeMultiplier={1.3} style={[styles.words, { color, fontSize: size, lineHeight: Math.round(size * 1.43) }]}>{place}</Text>
      {canOpen(place) ? (
        <Svg width={size * 0.45} height={size * 0.7} viewBox="0 0 9 14">
          <Path d="M1.5 1.5 L7 7 L1.5 12.5" stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      ) : null}
    </View>
  );
}

/** Whether the app's Bible can be opened there. */
export const canOpen = (place: string): boolean => parseBibleReference(place) !== null;

/** The same, to tap. Until there is an `onOpen` it is there to be read, and a tap on it does nothing. */
export function ReadAt({ onOpen, style, ...look }: Look & { onOpen?: () => void; style?: StyleProp<ViewStyle> }) {
  if (!canOpen(look.place)) return <View style={style}><PlaceWords {...look} /></View>;
  return (
    <PressScale
      haptic={onOpen ? 'select' : null}
      scaleTo={onOpen ? 0.97 : 1}
      hitSlop={{ top: 13, bottom: 13, left: 20, right: 20 }}
      accessibilityRole="button"
      accessibilityLabel={`Read ${look.place}`}
      accessibilityState={{ disabled: !onOpen }}
      onPress={onOpen}
      style={[styles.tap, style]}>
      <PlaceWords {...look} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  words: { fontFamily: GF.semi, fontVariant: ['lining-nums'] },
  tap: { alignSelf: 'flex-start' },
});
