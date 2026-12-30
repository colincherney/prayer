import { useLocalSearchParams } from 'expo-router';
import { router } from '@/lib/nav';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from '@/components/saint/SafeArea';

import { PopHearts, ScreenPet, petFeetOffset } from '@/components/pets/ScreenPet';
import { authHaptic, prayerHaptic } from '@/components/saint/authHaptics';
import { useAppDisplay } from '@/components/saint/appDisplay';
import { PrimaryButton, SectionLabel, Squiggle } from '@/components/saint/Common';
import {
  ArrowIcon,
  BackIcon,
  GlobeIcon,
  LockIcon,
  PrayingIcon,
  ShieldIcon,
  UsersIcon,
} from '@/components/saint/Icons';
import { FONTS, Theme, useTheme, useThemedStyles } from '@/components/saint/theme';
import { useSaintFonts } from '@/components/saint/useFonts';
import { useAuth } from '@/lib/auth';
import { usePetChoice } from '@/lib/pet';
import { supabase } from '@/lib/supabase';
import { useSay } from '@/lib/say';

const CATEGORIES = [
  { id: 'health', label: 'Health' },
  { id: 'family', label: 'Family' },
  { id: 'work', label: 'Work' },
  { id: 'grief', label: 'Grief' },
  { id: 'gratitude', label: 'Gratitude' },
  { id: 'faith', label: 'Faith' },
  { id: 'relationships', label: 'Relationships' },
  { id: 'other', label: 'Other' },
];

const URGENCY_LABELS = ['No urgency', 'Gentle', 'Heavy', 'Urgent'];

export default function SubmitPrayerScreen() {
  const fontsLoaded = useSaintFonts();
  const { simple } = useAppDisplay();
  const { session } = useAuth();
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(makeStyles);
  // Arriving from a group screen swaps "The community" for that group.
  const { groupId, groupName } = useLocalSearchParams<{
    groupId?: string;
    groupName?: string;
  }>();
  const [step, setStep] = useState<'compose' | 'confirm'>('compose');
  const [text, setText] = useState('');
  const [category, setCategory] = useState(simple ? '' : 'family');
  const [urgency, setUrgency] = useState(1);
  const [share, setShare] = useState<'public' | 'private'>('public');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useSay(error);
  useSay(step === 'confirm' && (share === 'private' ? 'Your prayer is offered.' : 'Your prayer was shared.'));
  const [sensitive, setSensitive] = useState<string | null>(null);
  // The companion on the prayer box: hops when you lift a prayer, pops a heart when you pick a category.
  const { name: petName } = usePetChoice();
  const [hopTick, setHopTick] = useState(0);
  const [heartTick, setHeartTick] = useState(0);

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: THEME.bg }} />;

  const onSubmit = async () => {
    if (!text.trim() || busy) return;
    setError(null);
    if (!simple) {
      setHopTick(t => t + 1);
      setHeartTick(t => t + 1);
    }

    if (share === 'private') {
      prayerHaptic();
      setStep('confirm');
      return;
    }
    if (!session) {
      setError('You must be signed in to share a prayer.');
      return;
    }

    setBusy(true);
    const body = text.trim();
    const title = body.split('\n')[0].slice(0, 80);
    const categoryLabel = CATEGORIES.find(c => c.id === category)?.label ?? null;
    const { data, error: e } = await supabase.functions.invoke('submit-prayer', {
      body: { body, title, category: categoryLabel, group_id: groupId ?? null },
    });
    setBusy(false);
    if (e) {
      authHaptic('error');
      setError(e.message);
      return;
    }
    if (data?.ok === false) {
      authHaptic('error');
      setError(
        data.reason === 'moderation_blocked'
          ? "This prayer doesn't fit our community guidelines. To keep everyone anonymous, avoid using people's names — try \"my friend\" or \"my brother\" instead."
          : 'Something went wrong — please try again.',
      );
      return;
    }
    setSensitive(typeof data?.sensitive === 'string' ? data.sensitive : null);
    prayerHaptic();
    setStep('confirm');
  };

  if (step === 'confirm') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <StatusBar barStyle={simple && THEME.isDark ? 'light-content' : 'dark-content'} />
        <ScrollView contentContainerStyle={[styles.confirmRoot, simple && styles.simpleColumn]} bounces={false}>
          <View style={styles.confirmInner}>
            {!simple && <View style={{ alignItems: 'center', marginBottom: 6 }}>
              <ScreenPet size={104} hop={1} interactive />
              <PopHearts trigger={1} style={{ right: -4, top: 0 }} />
            </View>}
            <View style={styles.confirmIconWrap}>
              <PrayingIcon size={40} color={THEME.pillInk} />
            </View>
            {!simple && <Squiggle color={THEME.accent} w={56} />}
            <Text accessibilityRole="header" style={styles.confirmTitle}>
              {simple ? (share === 'private' ? 'Prayer offered' : 'Request shared') : (
                <>Your prayer is <Text style={styles.confirmTitleItalic}>held</Text>.</>
              )}
            </Text>
            <Text style={styles.confirmBody}>
              {share === 'private'
                ? 'It has been offered up — held only between you and God.'
                : groupId
                  ? `It rests with ${groupName ?? 'your group'} now. Your circle will lift it up — without ever knowing it's you.`
                  : "It has been placed gently before the community. Hearts you'll never meet will lift it up."}
            </Text>
            {!simple && <>
              <Text style={[styles.confirmVerse, { marginTop: 14 }]}>{petName} is praying with you.</Text>
              <View style={{ marginTop: 24 }}>
                <Text style={styles.confirmVerse}>
                  &ldquo;Be still, and know that I am God.&rdquo;
                </Text>
                <Text style={[styles.confirmVerse, { fontSize: 12, marginTop: 4 }]}>— Psalm 46:10</Text>
              </View>
            </>}

            {sensitive === 'self-harm' && (
              <View style={styles.crisisPanel}>
                <Text accessibilityRole="header" style={styles.crisisHeading}>You are not alone.</Text>
                <Text style={styles.crisisBody}>
                  What you shared sounds heavy. If you&apos;d like to speak with
                  someone right now, you don&apos;t have to wait.
                </Text>
                <View style={{ gap: 8, marginTop: 14 }}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => Linking.openURL('tel:988')}
                    style={({ pressed }) => [
                      styles.crisisBtn,
                      pressed && { opacity: 0.7 },
                    ]}>
                    <Text style={styles.crisisBtnLabel}>Call 988</Text>
                    <Text style={styles.crisisBtnSub}>
                      Suicide &amp; Crisis Lifeline
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => Linking.openURL('sms:741741?body=HOME')}
                    style={({ pressed }) => [
                      styles.crisisBtn,
                      pressed && { opacity: 0.7 },
                    ]}>
                    <Text style={styles.crisisBtnLabel}>
                      Text HOME to 741741
                    </Text>
                    <Text style={styles.crisisBtnSub}>Crisis Text Line</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
          <PrimaryButton
            label="Return home"
            bg={THEME.cardDark}
            fg={THEME.cardDarkInk}
            onPress={() => router.dismissAll()}
            style={{ marginHorizontal: 22, marginBottom: 20 }}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const submittable = text.trim().length > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle={simple && THEME.isDark ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={[{ paddingBottom: simple ? 42 : 140 }, simple && styles.simpleColumn]}
        showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: 22, paddingTop: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={styles.backBtn}>
            <BackIcon size={16} color={THEME.ink} />
          </Pressable>
          <Text accessibilityRole="header" style={styles.title}>
            {simple ? 'Request prayer' : <>Share your <Text style={styles.titleItalic}>prayer</Text></>}
          </Text>
          {!simple && <Text style={styles.subtitle}>What weighs on your heart today?</Text>}
        </View>

        <View style={{ paddingHorizontal: 22 }}>
          {/* Textarea, with your companion sitting on its top corner */}
          <View style={{ marginTop: simple ? 18 : 64 }}>
          <View style={styles.textareaCard}>
            <TextInput
              accessibilityLabel="Prayer request"
              value={text}
              onChangeText={setText}
              placeholder={
                simple ? 'What would you like prayer for?' : 'Write freely. No name, no judgment — only the open ear of heaven and the prayers of strangers who care.'
              }
              placeholderTextColor={THEME.muted}
              keyboardAppearance={simple && THEME.isDark ? 'dark' : 'default'}
              multiline
              maxLength={1000}
              style={styles.textarea}
            />
            <View style={styles.textareaFoot}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <ShieldIcon size={11} color={THEME.muted} />
                <Text style={styles.textareaFootText}>Always anonymous</Text>
              </View>
              <Text style={styles.textareaFootText}>{text.length}/1000</Text>
            </View>
          </View>
          {!simple && <>
            <View pointerEvents="box-none" style={{ position: 'absolute', right: 20, top: 4 - petFeetOffset(92) }}>
              <ScreenPet size={92} lean={text.trim().length > 0} hop={hopTick} scene="perch" interactive />
            </View>
            <PopHearts trigger={heartTick} style={{ right: 4, top: -66 }} />
          </>}
          </View>

          <SectionLabel>
            Category <Text style={{ fontFamily: FONTS.body }}>(optional)</Text>
          </SectionLabel>
          <View style={styles.chipsWrap}>
            {CATEGORIES.map(c => {
              const active = category === c.id;
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setCategory(simple && active ? '' : c.id);
                    if (!simple) setHeartTick(t => t + 1);
                  }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? THEME.cardDark : THEME.surface,
                      borderColor: active ? THEME.cardDark : THEME.line,
                    },
                  ]}>
                  <Text
                    style={{
                      fontFamily: FONTS.bodyMed,
                      fontSize: 13,
                      color: active ? THEME.cardDarkInk : THEME.inkSoft,
                    }}>
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {!simple && <>
          <SectionLabel>Weight on your heart</SectionLabel>
          <View style={styles.urgencyCard}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[0, 1, 2, 3].map(i => (
                <Pressable
                  key={i}
                  accessibilityRole="radio"
                  accessibilityLabel={URGENCY_LABELS[i]}
                  accessibilityState={{ selected: i === urgency }}
                  onPress={() => setUrgency(i)}
                  style={[
                    styles.urgencyBlock,
                    {
                      backgroundColor: i <= urgency ? THEME.accent : THEME.bgSoft,
                      opacity: i <= urgency ? 0.4 + 0.2 * i : 1,
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={styles.urgencyLabel}>{URGENCY_LABELS[urgency]}</Text>
          </View>
          </>}

          <SectionLabel>Who receives this prayer?</SectionLabel>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(
              [
                groupId
                  ? {
                      id: 'public' as const,
                      Icon: UsersIcon,
                      title: groupName ?? 'Your group',
                      desc: 'Only your circle sees it — still anonymous',
                    }
                  : {
                      id: 'public' as const,
                      Icon: GlobeIcon,
                      title: 'The community',
                      desc: 'Strangers will lift it up',
                    },
                { id: 'private' as const, Icon: LockIcon, title: 'Just to God', desc: 'Held only between you two' },
              ] as const
            ).map(opt => {
              const active = share === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  onPress={() => setShare(opt.id)}
                  style={[
                    styles.shareCard,
                    {
                      backgroundColor: active ? THEME.cardDark : THEME.surface,
                      borderColor: active ? THEME.cardDark : THEME.line,
                    },
                  ]}>
                  <opt.Icon size={16} color={active ? THEME.cardDarkInk : THEME.ink} />
                  <Text
                    style={[
                      styles.shareTitle,
                      { color: active ? THEME.cardDarkInk : THEME.ink },
                    ]}>
                    {opt.title}
                  </Text>
                  <Text
                    style={[
                      styles.shareDesc,
                      { color: active ? THEME.cardDarkInk : THEME.inkSoft, opacity: 0.75 },
                    ]}>
                    {opt.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <PrimaryButton
            label={busy ? '' : simple && share === 'public' ? 'Share request' : 'Offer this prayer'}
            disabled={!submittable || busy}
            onPress={onSubmit}
            rightIcon={
              busy ? (
                <ActivityIndicator color={THEME.accentInk} />
              ) : (
                <ArrowIcon size={16} color={THEME.accentInk} />
              )
            }
            style={{ marginTop: 28 }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (THEME: Theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.bg },
  simpleColumn: { width: '100%', maxWidth: 548, alignSelf: 'center' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.display,
    fontSize: 36,
    color: THEME.ink,
    marginTop: 14,
    letterSpacing: -0.4,
  },
  titleItalic: { fontFamily: FONTS.display, color: THEME.accent },
  subtitle: {
    fontFamily: FONTS.display,
    fontSize: 13,
    color: THEME.muted,
    marginTop: 12,
    marginBottom: 22,
  },
  textareaCard: {
    backgroundColor: THEME.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
  },
  textarea: {
    minHeight: 140,
    fontFamily: FONTS.display,
    fontSize: 18,
    lineHeight: 27,
    color: THEME.ink,
    textAlignVertical: 'top',
  },
  textareaFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: THEME.line,
  },
  textareaFootText: { fontSize: 11.5, color: THEME.muted, fontFamily: FONTS.body },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 9999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  urgencyCard: {
    backgroundColor: THEME.surface,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
  },
  urgencyBlock: { flex: 1, height: 36, borderRadius: 12 },
  urgencyLabel: {
    fontFamily: FONTS.display,
    fontSize: 14,
    color: THEME.ink,
    marginTop: 12,
  },
  shareCard: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  shareTitle: { fontFamily: FONTS.display, fontSize: 18, marginTop: 8, marginBottom: 4 },
  shareDesc: { fontFamily: FONTS.body, fontSize: 11.5, lineHeight: 16 },
  errorText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: THEME.accent,
    marginTop: 18,
    textAlign: 'center',
  },
  crisisPanel: {
    marginTop: 28,
    width: '100%',
    backgroundColor: THEME.pillBg,
    borderRadius: 18,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
  },
  crisisHeading: {
    fontFamily: FONTS.display,
    fontSize: 18,
    color: THEME.pillInk,
    textAlign: 'center',
  },
  crisisBody: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 19,
    color: THEME.inkSoft,
    textAlign: 'center',
    marginTop: 6,
  },
  crisisBtn: {
    backgroundColor: THEME.surface,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: THEME.line,
    alignItems: 'center',
  },
  crisisBtnLabel: {
    fontFamily: FONTS.bodySemi,
    fontSize: 14,
    color: THEME.ink,
  },
  crisisBtnSub: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: THEME.muted,
    marginTop: 2,
  },
  confirmRoot: { flexGrow: 1, justifyContent: 'space-between', paddingTop: 60 },
  confirmInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 24,
  },
  confirmIconWrap: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: THEME.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  confirmTitle: {
    fontFamily: FONTS.display,
    fontSize: 40,
    lineHeight: 42,
    color: THEME.ink,
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 14,
    letterSpacing: -0.4,
  },
  confirmTitleItalic: {
    fontFamily: FONTS.display,
    color: THEME.accent,
  },
  confirmBody: {
    fontFamily: FONTS.body,
    fontSize: 15,
    lineHeight: 23,
    color: THEME.inkSoft,
    textAlign: 'center',
    maxWidth: 280,
  },
  confirmVerse: {
    fontFamily: FONTS.display,
    fontSize: 14,
    color: THEME.muted,
    textAlign: 'center',
  },
});
