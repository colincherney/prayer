// A broken experiment must not take the app down with it.
// - ExperimentBoundary goes round a Labs page that has replaced one of the app's own (the new Home and Pray pages,
//   the More menu on the Pray tab). If the page fails while drawing, the app's own page is shown instead, the
//   experiment's switch is turned off, and what went wrong is kept for the Labs list.
// - LabsError is what a Labs screen shows instead of itself if it fails: every file in src/app/labs exports it as
//   its ErrorBoundary, the way the Story tab does. The rest of the app carries on.
// Neither can catch a crash on the animation thread; tests/labs-worklets.test.cjs is the guard for that.

import { type ErrorBoundaryProps, usePathname } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PressScale } from '@/components/saint/GroupKit';
import { NOOK } from '@/experiments/art';
import { EXPERIMENTS, isFlagOn, markBroken } from '@/experiments/flags';
import { LF, useLabFonts } from '@/experiments/ui';
import { router } from '@/lib/nav';

const words = (error: unknown): string => (error instanceof Error ? error.message : String(error)) || 'No message.';

type BoundaryProps = {
  /** The experiment's flag: it is switched off if the page fails. Leave out for a piece that belongs to no single one. */
  flag?: string;
  /** What to show instead: the app's own page. */
  fallback: React.ReactNode;
  children: React.ReactNode;
};

export class ExperimentBoundary extends React.Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    const message = words(error);
    console.warn(`[labs] ${this.props.flag ?? 'a Labs piece'} failed, and the app's own page is shown instead: ${message}`);
    if (this.props.flag) markBroken(this.props.flag, message);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** Shown in place of a Labs screen that failed. */
export function LabsError({ error, retry }: ErrorBoundaryProps) {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const experiment = EXPERIMENTS.find(x => x.route === path);
  const id = experiment?.id;
  const message = words(error);
  // If its switch was on, the app's own buttons were leading here: turn it off so they lead to the app's own page.
  const [wasOn] = useState(() => !!id && isFlagOn(id));
  useEffect(() => {
    console.warn(`[labs] ${path} failed: ${message}`);
    if (id) markBroken(id, message);
  }, [id, message, path]);

  const font = (family: string) => (fonts ? { fontFamily: family } : null);
  return (
    <View style={[styles.page, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <Text accessibilityRole="header" style={[styles.title, font(LF.semi)]}>This page hit a problem</Text>
      <Text style={[styles.body, font(LF.medium)]}>
        {wasOn ? 'Its switch has been turned off, so the app’s own page is back. Nothing else is affected.' : 'Nothing else in the app is affected.'}
      </Text>
      <Text selectable numberOfLines={5} style={[styles.detail, font(LF.medium)]}>{message}</Text>
      <View style={styles.buttons}>
        <PressScale
          accessibilityRole="button"
          onPress={() => {
            retry().catch(() => {});
          }}
          style={[styles.btn, { backgroundColor: NOOK.gold }]}>
          <Text style={[styles.btnText, font(LF.semi), { color: NOOK.ink }]}>Try again</Text>
        </PressScale>
        <PressScale accessibilityRole="button" onPress={() => router.back()} style={[styles.btn, styles.btnLine]}>
          <Text style={[styles.btnText, font(LF.semi), { color: NOOK.cream }]}>Go back</Text>
        </PressScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: NOOK.sky, paddingHorizontal: 28, justifyContent: 'center' },
  title: { fontSize: 24, lineHeight: 31, color: NOOK.cream },
  body: { fontSize: 15.5, lineHeight: 23, color: NOOK.cream, marginTop: 10 },
  detail: { fontSize: 13, lineHeight: 19, color: NOOK.creamSoft, marginTop: 18 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 28 },
  btn: { flex: 1, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  btnLine: { borderWidth: 1, borderColor: 'rgba(242,233,216,0.34)' },
  btnText: { fontSize: 15 },
});
