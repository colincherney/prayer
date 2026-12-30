import React, { useState } from 'react';
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authHaptic } from '@/components/saint/authHaptics';
import { Pressable } from '@/components/saint/HapticPressable';
import { FONTS, type Theme, useTheme, useThemedStyles } from '@/components/saint/theme';
import { REPORT_REASONS, reportContent, type ReportReason, type ReportTarget } from '@/lib/safety';
import { say, useSay } from '@/lib/say';

const NOUN: Record<ReportTarget['type'], string> = {
  prayer: 'prayer',
  note: 'note',
  pair_intent: 'intention',
  group: 'group',
};

type Props = {
  /** What's being reported; null keeps the sheet closed. */
  target: ReportTarget | null;
  onClose: () => void;
  /** Called after a report or hide went through. `hidden` is true when the author's posts are now hidden. */
  onDone?: (result: { hidden: boolean }) => void;
};

/**
 * Report something, hide everything from the person who wrote it, or both. Reports are anonymous and the author is
 * never shown: the server works out who wrote it.
 */
export function ReportSheet(props: Props) {
  // A fresh sheet (no leftover reason or error) for each thing reported.
  return <ReportBody key={props.target ? `${props.target.type}:${props.target.id}` : 'closed'} {...props} />;
}

function ReportBody({ target, onClose, onDone }: Props) {
  const { theme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [hide, setHide] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useSay(error);
  const [sent, setSent] = useState(false);

  const noun = target ? NOUN[target.type] : 'post';

  const submit = async (onlyHide: boolean) => {
    if (!target || busy) return;
    if (!onlyHide && !reason) return;
    setBusy(true);
    setError(null);
    const message = await reportContent(target, onlyHide ? null : reason, onlyHide || hide);
    setBusy(false);
    if (message) {
      authHaptic('error');
      setError(message);
      return;
    }
    authHaptic('success');
    setSent(true);
    say('Sent. Thank you.');
    onDone?.({ hidden: onlyHide || hide });
  };

  return (
    <Modal visible={target !== null} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable accessible={false} onPress={onClose} style={styles.scrim}>
        <View
          onStartShouldSetResponder={() => true}
          style={[styles.sheet, { paddingBottom: insets.bottom + 18 }]}
          accessibilityViewIsModal>
          {sent ? (
            <>
              <Text accessibilityRole="header" style={styles.title}>Thank you</Text>
              <Text style={styles.body}>
                {reason
                  ? 'Your report is anonymous. We review reports and remove anything that breaks our guidelines.'
                  : `You won’t see posts from the person who wrote this ${noun} anymore. They aren’t told.`}
                {reason === 'self_harm'
                  ? ' If someone is in immediate danger, call 911. For a crisis, call or text 988.'
                  : ''}
              </Text>
              <Pressable accessibilityRole="button" onPress={onClose} style={styles.primary}>
                <Text style={styles.primaryText}>Done</Text>
              </Pressable>
            </>
          ) : (
            <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
              <Text accessibilityRole="header" style={styles.title}>Report this {noun}</Text>
              <Text style={styles.body}>Reports are anonymous. What’s wrong with it?</Text>
              <View style={styles.reasons} accessibilityRole="radiogroup">
                {REPORT_REASONS.map(r => {
                  const selected = reason === r.key;
                  return (
                    <Pressable
                      key={r.key}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      onPress={() => setReason(r.key)}
                      style={[styles.reason, selected && styles.reasonSelected]}>
                      <Text style={[styles.reasonText, selected && { color: theme.pillInk }]}>{r.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
              {reason === 'copyright' ? (
                <Text style={styles.body}>
                  Reports are anonymous, so we can’t write back about this one. To ask us formally to remove your work, email saintcentral59@gmail.com with the subject “DMCA”: section 10 of the Terms says what to include.
                </Text>
              ) : null}
              <View style={styles.hideRow}>
                <Text style={styles.hideText}>Also hide everything from whoever wrote this</Text>
                <Switch
                  accessibilityLabel="Also hide everything from whoever wrote this"
                  value={hide}
                  onValueChange={setHide}
                  trackColor={{ true: theme.accent }}
                />
              </View>
              {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
              <Pressable
                accessibilityRole="button"
                disabled={!reason || busy}
                onPress={() => submit(false)}
                style={[styles.primary, (!reason || busy) && { opacity: 0.5 }]}>
                {busy ? <ActivityIndicator color={theme.accentInk} /> : <Text style={styles.primaryText}>Send report</Text>}
              </Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => submit(true)} style={styles.secondary}>
                <Text style={styles.secondaryText}>Just hide posts from this person</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={onClose} style={styles.secondary}>
                <Text style={[styles.secondaryText, { color: theme.muted }]}>Cancel</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </Pressable>
    </Modal>
  );
}

const makeStyles = (theme: Theme) => StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '88%',
    backgroundColor: theme.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 22,
  },
  title: { fontFamily: FONTS.displaySemi, fontSize: 24, color: theme.ink },
  body: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 20, color: theme.inkSoft, marginTop: 6, marginBottom: 14 },
  reasons: { gap: 8 },
  reason: {
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: theme.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.line,
  },
  reasonSelected: { backgroundColor: theme.pillBg, borderColor: theme.accent },
  reasonText: { fontFamily: FONTS.bodyMed, fontSize: 15, color: theme.ink },
  hideRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  hideText: { flex: 1, fontFamily: FONTS.body, fontSize: 14, lineHeight: 19, color: theme.ink },
  error: { fontFamily: FONTS.body, fontSize: 13, color: '#B3402A', marginTop: 12 },
  primary: {
    marginTop: 18,
    height: 52,
    borderRadius: 999,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: FONTS.bodyBold, fontSize: 15, color: theme.accentInk },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  secondaryText: { fontFamily: FONTS.bodySemi, fontSize: 14, color: theme.accent },
});
