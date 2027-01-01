// Small in-app dialogs that work the same on Android and iOS (Alert.prompt is iOS-only, and Android alerts hold at
// most three buttons). Cards sit in the upper-middle of the screen so the keyboard never covers them.

import React, { useState } from 'react';
import { Modal, StyleSheet, Text, TextInput, View } from 'react-native';

import { Pressable } from './HapticPressable';
import { FONTS, type Theme, useTheme, useThemedStyles } from './theme';

type DialogProps = { visible: boolean; onClose: () => void; children: React.ReactNode; label: string };

function Dialog({ visible, onClose, children, label }: DialogProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable haptic={null} accessibilityRole="button" accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View accessibilityViewIsModal onAccessibilityEscape={onClose} accessibilityLabel={label} style={styles.card}>
          {children}
        </View>
      </View>
    </Modal>
  );
}

type TextPromptProps = {
  visible: boolean;
  title: string;
  initialValue?: string;
  maxLength?: number;
  confirmLabel?: string;
  onCancel: () => void;
  onSubmit: (value: string) => void;
};

/** A one-line text prompt, like iOS's Alert.prompt. Each opening starts from initialValue. */
export function TextPrompt(props: TextPromptProps) {
  // A new body for every opening (fresh text), while the old one stays put during the fade-out.
  const [openings, setOpenings] = useState(0);
  const [wasVisible, setWasVisible] = useState(props.visible);
  if (props.visible !== wasVisible) {
    setWasVisible(props.visible);
    if (props.visible) setOpenings(n => n + 1);
  }
  return (
    <Dialog visible={props.visible} onClose={props.onCancel} label={props.title}>
      <TextPromptBody key={openings} {...props} />
    </Dialog>
  );
}

function TextPromptBody({ title, initialValue = '', maxLength, confirmLabel = 'Save', onCancel, onSubmit }: TextPromptProps) {
  const { theme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [value, setValue] = useState(initialValue);
  const submit = () => {
    if (value.trim()) onSubmit(value);
  };

  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <TextInput
        accessibilityLabel={title}
        value={value}
        onChangeText={setValue}
        autoFocus
        selectTextOnFocus
        maxLength={maxLength}
        returnKeyType="done"
        onSubmitEditing={submit}
        placeholderTextColor={theme.muted}
        keyboardAppearance={theme.isDark ? 'dark' : 'light'}
        style={styles.input}
      />
      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" onPress={onCancel} style={styles.button}>
          <Text style={styles.buttonText}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={!value.trim()}
          onPress={submit}
          style={[styles.button, styles.primary, !value.trim() && styles.disabled]}>
          <Text style={[styles.buttonText, styles.primaryText]}>{confirmLabel}</Text>
        </Pressable>
      </View>
    </>
  );
}

const makeStyles = (theme: Theme) => StyleSheet.create({
  backdrop: {
    flex: 1, justifyContent: 'flex-start', alignItems: 'center', paddingHorizontal: 20, paddingTop: '18%',
    backgroundColor: 'rgba(8, 10, 18, 0.55)',
  },
  card: {
    width: '100%', maxWidth: 420, borderRadius: 20, padding: 20, gap: 12,
    backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line,
  },
  title: { fontFamily: FONTS.displaySemi, fontSize: 20, lineHeight: 26, color: theme.ink },
  input: {
    minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: theme.line, paddingHorizontal: 14,
    fontFamily: FONTS.body, fontSize: 16, color: theme.ink, backgroundColor: theme.bg,
  },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  button: { minHeight: 44, minWidth: 88, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: FONTS.bodySemi, fontSize: 15, color: theme.accent },
  primary: { backgroundColor: theme.accent },
  primaryText: { color: theme.accentInk },
  disabled: { opacity: 0.45 },
});
