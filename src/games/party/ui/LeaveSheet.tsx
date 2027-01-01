// Asked once, before somebody walks out on a game that is going on.

import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/components/saint/theme';

import { Button, GF } from '../../ui';

export function LeaveSheet({ open, title, words, stay, onStay, onLeave }: { open: boolean; title: string; words: string; stay: string; onStay: () => void; onLeave: () => void }) {
  const { theme } = useTheme();
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={onStay}>
      <View style={styles.shade}>
        <Pressable accessibilityRole="button" accessibilityLabel={stay} style={StyleSheet.absoluteFill} onPress={onStay} />
        <View accessibilityViewIsModal style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.ink }]}>{title}</Text>
          <Text maxFontSizeMultiplier={1.4} style={[styles.words, { color: theme.inkSoft }]}>{words}</Text>
          <View style={{ gap: 6, marginTop: 18 }}>
            <Button label={stay} onPress={onStay} />
            <Button label="Leave" kind="plain" onPress={onLeave} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: 'rgba(8,10,18,0.55)' },
  card: { width: '100%', maxWidth: 360, borderRadius: 26, borderWidth: StyleSheet.hairlineWidth, paddingTop: 24, paddingHorizontal: 22, paddingBottom: 12 },
  title: { fontFamily: GF.semi, fontSize: 23, lineHeight: 30, textAlign: 'center' },
  words: { fontFamily: GF.medium, fontSize: 16, lineHeight: 23, textAlign: 'center', marginTop: 6 },
});
