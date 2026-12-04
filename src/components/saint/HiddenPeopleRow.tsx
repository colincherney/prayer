import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Pressable } from '@/components/saint/HapticPressable';
import { FONTS, type Theme, useThemedStyles } from '@/components/saint/theme';
import { hiddenAuthorCount, unhideAllAuthors } from '@/lib/safety';

/** Settings row: how many people you've hidden (never who), with a way to undo it. */
export function HiddenPeopleRow() {
  const styles = useThemedStyles(makeStyles);
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    hiddenAuthorCount().then(n => { if (live) setCount(n); });
    return () => { live = false; };
  }, []);

  if (!count) return null;
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>Hidden people</Text>
        <Text style={styles.note}>
          You’ve hidden posts from {count} {count === 1 ? 'person' : 'people'}. They aren’t told.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={async () => {
          setBusy(true);
          if (await unhideAllAuthors()) setCount(0);
          setBusy(false);
        }}
        style={[styles.button, busy && { opacity: 0.5 }]}>
        <Text style={styles.buttonText}>Show all again</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (theme: Theme) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  title: { fontFamily: FONTS.bodySemi, fontSize: 15, color: theme.ink },
  note: { fontFamily: FONTS.body, fontSize: 12.5, lineHeight: 18, color: theme.muted, marginTop: 2 },
  button: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  buttonText: { fontFamily: FONTS.bodySemi, fontSize: 13, color: theme.accent },
});
