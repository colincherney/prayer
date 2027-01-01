import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Pressable } from '@/components/saint/HapticPressable';
import { CheckIcon } from '@/components/saint/Icons';
import { SafeAreaView } from '@/components/saint/SafeArea';
import { FONTS, type Theme, useTheme, useThemedStyles } from '@/components/saint/theme';
import { useAuth } from '@/lib/auth';
import {
  acceptLegal,
  ageRangeFromMonthYear,
  type AgeBand,
  CHILD_AGE,
  type AgeSource,
  isAccepted,
  markUnderMinimum,
  MINIMUM_AGE,
  recheckOsAge,
  requestOsAgeRange,
  syncLegalAcceptance,
  tellBigChange,
  useLegalRecord,
} from '@/lib/legal';
import { supabase } from '@/lib/supabase';
import { useSay, useSayStep } from '@/lib/say';

export const LEGAL_URLS = {
  terms: 'https://saintcentral.app/terms',
  privacy: 'https://saintcentral.app/privacy',
  health: 'https://saintcentral.app/health-data',
} as const;

const open = (url: string) => WebBrowser.openBrowserAsync(url).catch(() => {});

type Step = 'checking' | 'age' | 'consent';

/**
 * How long the spinner waits on the OS for an age range before offering another way on. The OS isn't cut off: it may
 * be showing its own sheet, and its answer is still used whenever it comes while this gate is open. But a request that
 * never answers must not leave someone on a spinner with no way into the app.
 *
 * On iOS the birthday question never opens by itself behind Apple's sheet: it comes only once Apple's check has ended
 * with no usable answer, or when the person taps the button that shows up after this wait. Elsewhere it opens by
 * itself after the wait.
 */
const OS_AGE_WAIT_MS = Platform.OS === 'ios' ? 8000 : 3000;

/**
 * Shown over everything until this phone has an age band and the current Terms + health-data consent, and forever
 * (with nothing behind it) for someone under 18. Also copies the acceptance to each account that signs in.
 */
export function LegalGate() {
  const record = useLegalRecord();
  const { session } = useAuth();
  const accepted = isAccepted(record);
  const userId = session?.user?.id;

  useEffect(() => {
    if (accepted && userId) syncLegalAcceptance(userId).catch(() => {});
  }, [accepted, userId]);
  // Somebody who is in already: where an age law applies to them, the phone is asked once too, and Apple tells them of a
  // big change to the app. Anywhere else nothing is shown.
  useEffect(() => {
    if (accepted) recheckOsAge().catch(() => {}).then(tellBigChange).catch(() => {});
  }, [accepted]);

  // (not when the app opens on it: then the phone reads the page itself)
  useSayStep(record.underMinimum && `Sorry, not yet. Saint Central is for people ${MINIMUM_AGE} and older.`);

  if (accepted) return null;
  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={() => {}}>
      {record.underMinimum ? <TooYoung /> : <GateFlow />}
    </Modal>
  );
}

function GateFlow() {
  const styles = useThemedStyles(makeStyles);
  // Somebody who agreed to an older version has told us that they are 18: they see the papers again, not the birthday question.
  const before = useLegalRecord();
  const again = before.ageBand === '18_plus';
  const [step, setStep] = useState<Step>(again ? 'consent' : 'checking');
  const [band, setBand] = useState<AgeBand | null>(again ? '18_plus' : null);
  const [source, setSource] = useState<AgeSource>((again && before.ageSource) || 'self');
  const [slow, setSlow] = useState(false);
  const asked = useRef(again);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Ask the OS first; fall back to asking the person, when it has no answer or hasn't given one in time.
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    // Only ever moves on from the spinner: someone already answering for themselves is left where they are.
    const askPerson = () => {
      if (mounted.current) setStep(current => (current === 'checking' ? 'age' : current));
    };
    setTimeout(() => {
      if (Platform.OS !== 'ios') askPerson();
      else if (mounted.current) setSlow(true);
    }, OS_AGE_WAIT_MS);
    requestOsAgeRange()
      .catch(() => null)
      .then(result => {
        // Under 18 locks the app whenever the OS says so, even if this gate has closed in the meantime.
        if (result?.band === 'under') {
          markUnderMinimum(!!result.child);
          return;
        }
        if (!mounted.current) return;
        if (result) {
          // The OS's answer stands in for (or replaces) the person's own.
          setBand(result.band);
          setSource(result.source);
          setStep('consent');
        } else {
          askPerson();
        }
      });
  }, []);

  useSayStep(step === 'age' ? 'Welcome to Saint Central. Before you start, when were you born?' : step === 'consent' && 'A few things first. Two boxes to agree to.');

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {step === 'checking' ? (
        <View style={styles.center}>
          <ActivityIndicator accessibilityLabel="One moment" />
          {slow ? (
            <Pressable accessibilityRole="button" onPress={() => setStep('age')} style={styles.skip}>
              <Text style={styles.link}>Continue without sharing</Text>
            </Pressable>
          ) : null}
        </View>
      ) : step === 'age' ? (
        <AgeStep onDone={b => { setBand(b); setSource('self'); setStep('consent'); }} />
      ) : (
        <ConsentStep again={again} onAccept={() => band && acceptLegal(band, source)} />
      )}
    </SafeAreaView>
  );
}

function AgeStep({ onDone }: { onDone: (band: AgeBand) => void }) {
  const { theme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [error, setError] = useState<string | null>(null);
  useSay(error);

  const submit = () => {
    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    const thisYear = new Date().getFullYear();
    if (!(m >= 1 && m <= 12) || !(y >= thisYear - 120 && y <= thisYear)) {
      setError('Please enter a real month (1–12) and a four-digit year.');
      return;
    }
    const { min, max } = ageRangeFromMonthYear(m, y);
    if (max < MINIMUM_AGE) {
      markUnderMinimum(max < CHILD_AGE);
      return;
    }
    onDone('18_plus');
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={styles.title}>Welcome to Saint Central</Text>
      <Text style={styles.body}>Before you start, when were you born?</Text>
      <View style={styles.dateRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Month</Text>
          <TextInput
            value={month}
            onChangeText={t => setMonth(t.replace(/\D/g, '').slice(0, 2))}
            placeholder="MM"
            placeholderTextColor={theme.muted}
            keyboardType="number-pad"
            accessibilityLabel="Birth month, 1 to 12"
            style={styles.input}
          />
        </View>
        <View style={{ flex: 1.6 }}>
          <Text style={styles.label}>Year</Text>
          <TextInput
            value={year}
            onChangeText={t => setYear(t.replace(/\D/g, '').slice(0, 4))}
            placeholder="YYYY"
            placeholderTextColor={theme.muted}
            keyboardType="number-pad"
            accessibilityLabel="Birth year"
            style={styles.input}
          />
        </View>
      </View>
      {error ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}
      <Text style={styles.small}>We only keep your age range, not your birthday.</Text>
      <Pressable
        accessibilityRole="button"
        disabled={!month || year.length !== 4}
        onPress={submit}
        style={[styles.primary, (!month || year.length !== 4) && { opacity: 0.5 }]}>
        <Text style={styles.primaryText}>Continue</Text>
      </Pressable>
    </ScrollView>
  );
}

function Check({ checked, onToggle, label, links, children }: {
  checked: boolean;
  onToggle: () => void;
  /** Every word beside the box, because VoiceOver and TalkBack read this in its place. Nobody can agree to what they never hear. */
  label: string;
  /** The links among those words. A screen reader can't get at them inside the box, so it offers them as actions. */
  links: { name: string; url: string }[];
  children: React.ReactNode;
}) {
  const { theme } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      accessibilityActions={links.map(link => ({ name: link.url, label: `Open the ${link.name}` }))}
      onAccessibilityAction={event => open(event.nativeEvent.actionName)}
      onPress={onToggle}
      style={styles.checkRow}>
      <View style={[styles.box, checked && { backgroundColor: theme.accent, borderColor: theme.accent }]}>
        {checked ? <CheckIcon size={14} color={theme.accentInk} /> : null}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

function ConsentStep({ again, onAccept }: { again: boolean; onAccept: () => void }) {
  const styles = useThemedStyles(makeStyles);
  const [terms, setTerms] = useState(false);
  const [health, setHealth] = useState(false);
  const ready = terms && health;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text accessibilityRole="header" style={styles.title}>{again ? 'Our papers have changed' : 'A few things first'}</Text>
      <Text style={styles.body}>
        {again ? 'Please have a look at them, and agree once more to go on. ' : null}
        Saint Central is anonymous: we never ask your name, and nobody in the app can see who wrote a prayer or a note.
        To run it, we store what you share. Here is what you&apos;re agreeing to.
      </Text>

      <Check
        checked={terms}
        onToggle={() => setTerms(v => !v)}
        label="I am 18 or older, and I agree to the Terms of Use and have read the Privacy Policy."
        links={[{ name: 'Terms of Use', url: LEGAL_URLS.terms }, { name: 'Privacy Policy', url: LEGAL_URLS.privacy }]}>
        <Text style={styles.checkText}>
          I am 18 or older, and I agree to the{' '}
          <Text style={styles.link} onPress={() => open(LEGAL_URLS.terms)}>Terms of Use</Text>
          {' '}and have read the{' '}
          <Text style={styles.link} onPress={() => open(LEGAL_URLS.privacy)}>Privacy Policy</Text>.
        </Text>
      </Check>

      <Check
        checked={health}
        onToggle={() => setHealth(v => !v)}
        label="My prayers may mention health, faith or other sensitive things. I consent to Saint Central storing and processing that information only to show my prayers to the people I choose, keep the community safe (an AI service from another company, OpenAI, reads what I post before others see it), and send me the notifications I turn on, as described in the Consumer Health Data Privacy Policy. It’s never sold or used for ads. I can withdraw this consent anytime by deleting my account."
        links={[{ name: 'Consumer Health Data Privacy Policy', url: LEGAL_URLS.health }]}>
        <Text style={styles.checkText}>
          My prayers may mention health, faith or other sensitive things. I consent to Saint Central storing and
          processing that information only to show my prayers to the people I choose, keep the community safe (an AI
          service from another company, OpenAI, reads what I post before others see it), and send me the notifications I
          turn on, as described in the{' '}
          <Text style={styles.link} onPress={() => open(LEGAL_URLS.health)}>Consumer Health Data Privacy Policy</Text>.
          It’s never sold or used for ads. I can withdraw this consent anytime by deleting my account.
        </Text>
      </Check>

      <Pressable
        accessibilityRole="button"
        disabled={!ready}
        onPress={onAccept}
        style={[styles.primary, !ready && { opacity: 0.5 }]}>
        <Text style={styles.primaryText}>Agree and continue</Text>
      </Pressable>
      <Text style={styles.small}>
        If you&apos;re in danger or thinking about suicide, call or text 988 (US), or call 911. Saint Central isn&apos;t an
        emergency service.
      </Text>
    </ScrollView>
  );
}

/** Under 18: nothing else in the app is reachable. Under 13, a guest's data on this phone is also deleted. */
function TooYoung() {
  const styles = useThemedStyles(makeStyles);
  const { session, isGuest, signOut } = useAuth();
  const { child } = useLegalRecord();
  const cleaned = useRef(false);

  useEffect(() => {
    if (cleaned.current || !session) return;
    cleaned.current = true;
    (async () => {
      if (isGuest && child) await supabase.functions.invoke('delete-account', { body: {} }).catch(() => {});
      await signOut();
    })().catch(() => {});
  }, [session, isGuest, child, signOut]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={[styles.page, styles.center]}>
        <Text accessibilityRole="header" style={[styles.title, { textAlign: 'center' }]}>Sorry, not yet</Text>
        <Text style={[styles.body, { textAlign: 'center' }]}>
          Saint Central is for people {MINIMUM_AGE} and older.
        </Text>
        <Text style={[styles.small, { textAlign: 'center' }]}>
          If you had an account, or you&apos;re a parent and think your child shared something with us, email
          saintcentral59@gmail.com and we&apos;ll delete it. A subscription is cancelled in your phone&apos;s
          subscription settings.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (theme: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  skip: { marginTop: 20, paddingHorizontal: 20, paddingVertical: 14 },
  page: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 40, paddingBottom: 32, gap: 14 },
  title: { fontFamily: FONTS.displaySemi, fontSize: 30, lineHeight: 36, color: theme.ink },
  body: { fontFamily: FONTS.body, fontSize: 15, lineHeight: 22, color: theme.inkSoft },
  small: { fontFamily: FONTS.body, fontSize: 12.5, lineHeight: 18, color: theme.muted },
  label: { fontFamily: FONTS.bodySemi, fontSize: 12, color: theme.muted, marginBottom: 6 },
  dateRow: { flexDirection: 'row', gap: 12, marginTop: 6 },
  input: {
    height: 52,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.line,
    color: theme.ink,
    fontFamily: FONTS.bodyMed,
    fontSize: 18,
  },
  error: { fontFamily: FONTS.body, fontSize: 13, color: '#B3402A' },
  checkRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 6 },
  box: {
    width: 24,
    height: 24,
    marginTop: 1,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: theme.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { fontFamily: FONTS.body, fontSize: 14, lineHeight: 21, color: theme.ink },
  link: { color: theme.accent, textDecorationLine: 'underline', fontFamily: FONTS.bodySemi },
  primary: {
    marginTop: 8,
    height: 54,
    borderRadius: 999,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontFamily: FONTS.bodyBold, fontSize: 16, color: theme.accentInk },
});
