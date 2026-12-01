// Small in-app dialogs that work the same on Android and iOS (Alert.prompt is iOS-only, and Android alerts hold at
// most three buttons). Cards sit in the upper-middle of the screen so the keyboard never covers them.

import React, { useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TextInput, View } from 'react-native';

import { REPORT_REASONS, type ReportableKind, type ReportReason } from '@/lib/reports';
import { Pressable } from './HapticPressable';
import { FONTS, type Theme, useTheme, useThemedStyles } from './theme';

type DialogProps = { visible: boolean; onClose: () => void; children: React.ReactNode; label: string };

function Dialog({ visible, onClose, children, label }: DialogProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable haptic={null} accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View accessibilityViewIsModal accessibilityLabel={label} style={styles.card}>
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

type ReportDialogProps = {
  /** What is being reported; null hides the dialog. */
  target: { kind: ReportableKind; id: string } | null;
  onClose: () => void;
  onReport: (reason: ReportReason) => Promise<{ error: string | null }>;
};

/** Asks why, sends the report, and confirms. Reporting never reveals who reported or who wrote the item. */
export function ReportDialog({ target, onClose, onReport }: ReportDialogProps) {
  // Keep showing the last item while the dialog fades out.
  const [shown, setShown] = useState(target);
  if (target && target !== shown) setShown(target);
  const noun = shown?.kind === 'note' ? 'note' : 'prayer';
  return (
    <Dialog visible={target !== null} onClose={onClose} label={`Report this ${noun}`}>
      {/* Keyed by the item, so each report starts fresh. */}
      {shown ? <ReportBody key={`${shown.kind}:${shown.id}`} noun={noun} onClose={onClose} onReport={onReport} /> : null}
    </Dialog>
  );
}

function ReportBody({ noun, onClose, onReport }: Omit<ReportDialogProps, 'target'> & { noun: string }) {
  const { theme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [sending, setSending] = useState<ReportReason | null>(null);
  const [done, setDone] = useState<{ reason: ReportReason; error: string | null } | null>(null);

  const choose = async (reason: ReportReason) => {
    if (sending) return;
    setSending(reason);
    const result = await onReport(reason);
    setSending(null);
    setDone({ reason, error: result.error });
  };

  return (
    <>
      {done ? (
        <>
          <Text accessibilityRole="header" style={styles.title}>{done.error ? 'Hidden for you' : 'Thank you for telling us'}</Text>
          <Text style={styles.body}>
            {done.error ?? `This ${noun} is hidden for you, and we'll review it. No one will know you reported it.`}
          </Text>
          {done.reason === 'self_harm' ? (
            <Text style={styles.body}>
              If someone is in immediate danger, please contact your local emergency number.
            </Text>
          ) : null}
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" onPress={onClose} style={[styles.button, styles.primary]}>
              <Text style={[styles.buttonText, styles.primaryText]}>Done</Text>
            </Pressable>
          </View>
        </>
      ) : (
        <>
          <Text accessibilityRole="header" style={styles.title}>Report this {noun}</Text>
          <Text style={styles.body}>What&apos;s wrong with it? Your report is anonymous.</Text>
          <View style={styles.reasons}>
            {REPORT_REASONS.map(({ reason, label }) => (
              <Pressable
                key={reason}
                accessibilityRole="button"
                disabled={sending !== null}
                onPress={() => choose(reason)}
                style={({ pressed }) => [styles.reason, pressed && styles.pressed, sending && sending !== reason && styles.disabled]}>
                <Text style={styles.reasonText}>{label}</Text>
                {sending === reason ? <ActivityIndicator size="small" color={theme.accent} /> : null}
              </Pressable>
            ))}
          </View>
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.button}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
          </View>
        </>
      )}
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
  body: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: theme.inkSoft },
  input: {
    minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: theme.line, paddingHorizontal: 14,
    fontFamily: FONTS.body, fontSize: 16, color: theme.ink, backgroundColor: theme.bg,
  },
  reasons: { gap: 8 },
  reason: {
    minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: theme.line, paddingHorizontal: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: theme.bg,
  },
  reasonText: { fontFamily: FONTS.bodyMed, fontSize: 15, color: theme.ink },
  buttons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  button: { minHeight: 44, minWidth: 88, paddingHorizontal: 16, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontFamily: FONTS.bodySemi, fontSize: 15, color: theme.accent },
  primary: { backgroundColor: theme.accent },
  primaryText: { color: theme.accentInk },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.45 },
});
