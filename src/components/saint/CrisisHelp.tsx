import * as WebBrowser from 'expo-web-browser';
import React, { useEffect } from 'react';
import { Linking, Platform, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Pressable } from '@/components/saint/HapticPressable';
import { FONTS, type Theme, useTheme, useThemedStyles } from '@/components/saint/theme';
import { say } from '@/lib/say';

/** Opens a text to the Crisis Text Line with the word already in it. (The iPhone wants an & before the words, Android a ?.) */
export const TEXT_HOME = Platform.OS === 'ios' ? 'sms:741741&body=HOME' : 'sms:741741?body=HOME';

const call = () => void Linking.openURL('tel:988').catch(() => {});
const text = () => void Linking.openURL(TEXT_HOME).catch(() => {});
const find = () => void WebBrowser.openBrowserAsync('https://findahelpline.com').catch(() => {});

/**
 * Who to talk to tonight. For somebody whose own words sound as if they were in danger: after a prayer, an intention or an
 * update, and just as much when those words could not be posted (the server says when: "sensitive": "self-harm").
 *
 * It offers help and promises nothing. Nobody at Saint Central sees this happen, and nobody is sent, so it must never sound
 * as if somebody were.
 */
export function CrisisHelp({ style }: { style?: StyleProp<ViewStyle> }) {
  const { theme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  // Somebody who can't see would never know that this had come up.
  useEffect(() => say('You are not alone. If you’d like to talk to someone right now, this page has three ways to do it.'), []);
  return (
    <View style={[styles.panel, style]}>
      <Text accessibilityRole="header" style={styles.heading}>You are not alone.</Text>
      <Text style={styles.body}>
        What you wrote sounds heavy. If you’d like to talk to someone right now, you don’t have to wait.
      </Text>
      <View style={styles.list}>
        {([
          ['Call 988', 'Suicide & Crisis Lifeline', call],
          ['Text HOME to 741741', 'Crisis Text Line', text],
          ['Find a helpline', 'In another country, or if someone is hurting you', find],
        ] as const).map(([label, who, go]) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={`${label}. ${who}`}
            onPress={go}
            style={({ pressed }) => [styles.button, pressed && { opacity: 0.7 }]}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.who}>{who}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[styles.who, { color: theme.ink, marginTop: 12 }]}>
        In danger this minute? Call 911, or the emergency number where you are.
      </Text>
    </View>
  );
}

const makeStyles = (theme: Theme) => StyleSheet.create({
  panel: {
    width: '100%',
    backgroundColor: theme.pillBg,
    borderRadius: 18,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },
  heading: { fontFamily: FONTS.display, fontSize: 18, color: theme.pillInk, textAlign: 'center' },
  body: { fontFamily: FONTS.body, fontSize: 13, lineHeight: 19, color: theme.ink, textAlign: 'center', marginTop: 6 },
  list: { gap: 8, marginTop: 14 },
  button: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.surface,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },
  label: { fontFamily: FONTS.bodySemi, fontSize: 14, color: theme.ink, textAlign: 'center' },
  who: { fontFamily: FONTS.body, fontSize: 12, lineHeight: 16, color: theme.inkSoft, textAlign: 'center', marginTop: 2 },
});
