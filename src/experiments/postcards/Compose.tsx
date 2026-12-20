// Making a postcard of your own to send to a friend. It starts as one of your companion's cards; you can change the
// painting, who it is to, the words and who it is from, or move on to another card. What you see is what goes out:
// both sides of the card with "Saint Central" and where to get the app printed underneath, as one picture, handed
// to the phone's share sheet together with a link (share.ts).
// Nothing typed here is kept or sent anywhere by the app: it leaves only through the share sheet, when you say so.

import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pet } from '@/components/pets/registry';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { CARD_RATIO, CardBack, CardFront, cardStyles, PALETTES, SCENE_NAME, SCENES } from '@/experiments/postcards/art';
import { draftFrom, finished, FROM_MAX, NOTE_MAX, onCard, shareMessage, TO_MAX, type Draft } from '@/experiments/postcards/draft';
import { sharePicture } from '@/experiments/postcards/share';
import { LF } from '@/experiments/ui';
import { turnFor } from '@/experiments/verses/pick';
import { POSTCARDS } from '@/experiments/verses/postcards';
import { downloadUrl, SITE_NAME } from '@/lib/appLinks';

type PetId = Parameters<typeof Pet>[0]['id'];

export function Compose({
  start,
  width,
  petId,
  petName,
  stage,
  onClose,
}: {
  /** The card to begin from: today's. */
  start: number;
  /** The screen's width. */
  width: number;
  petId: PetId;
  petName: string;
  stage: 1 | 2 | 3;
  onClose: () => void;
}) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<Draft>(() => draftFrom(POSTCARDS, start, petName));
  // "Another card" walks the whole pack in an order of its own before any card comes round again.
  const [walk] = useState(() => ({ seed: Math.floor(Math.random() * 0xffff) }));
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const shot = useRef<React.ComponentRef<typeof View>>(null);

  const card = POSTCARDS[draft.card];
  const shown = finished(POSTCARDS, draft);
  const w = Math.min(width - 44 - 28, 360);
  const h = w * CARD_RATIO;
  const postmark = new Date().toLocaleDateString('en', { month: 'long', day: 'numeric' });
  const ownWords = draft.note !== card.note;

  const another = () => {
    let next = step + 1;
    // skip the card already showing
    if (turnFor(next, POSTCARDS.length, walk.seed) === draft.card) next += 1;
    setStep(next);
    setDraft(d => onCard(POSTCARDS, d, turnFor(next, POSTCARDS.length, walk.seed)));
  };

  const send = async () => {
    if (busy) return;
    setBusy(true);
    setSaid('');
    const sent = await sharePicture(shot, shareMessage(POSTCARDS, draft, downloadUrl()));
    setBusy(false);
    if (sent === 'words') setSaid('Sent as words and a link. The picture needs the newest version of the app.');
    if (sent === 'nothing') setSaid('The share sheet would not open. Try once more.');
  };

  const field = [styles.field, { color: theme.ink, borderColor: theme.line, backgroundColor: theme.surface }];

  return (
    <Animated.View entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, paddingTop: insets.top + 8 }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.head}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>Send a postcard</Text>
          <PressScale accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={[styles.btn, { borderColor: theme.line, paddingVertical: 9 }]}>
            <Text style={[styles.btnText, { color: theme.ink }]}>Done</Text>
          </PressScale>
        </View>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 24 }}>
          <Text style={[styles.lead, { color: theme.inkSoft }]}>
            Make it yours, then send it to someone. It goes out as a picture, with where to get Saint Central underneath.
          </Text>

          {/* Exactly this is turned into the picture. Its colours are its own, so it looks the same from any phone. */}
          <View style={{ alignItems: 'center', marginTop: 16 }}>
            <View ref={shot} collapsable={false} style={styles.sheet}>
              <View style={[cardStyles.face, { width: w, height: h }]}>
                <CardFront scene={draft.scene} place={card.place} w={w} pet={<Pet id={petId} stage={stage} size={w * 0.2} animated={false} />} />
              </View>
              <View style={[cardStyles.face, cardStyles.backFace, { width: w, height: h }]}>
                <CardBack scene={draft.scene} to={shown.to} note={shown.note} from={shown.from} verse={card.verse} reference={card.ref} postmark={postmark} />
              </View>
              <View style={{ alignItems: 'center', width: w }}>
                <Text style={styles.sentName}>Saint Central</Text>
                <Text style={styles.sentLine}>Pray together, with a companion who grows as you pray.</Text>
                <Text style={styles.sentLink}>Get the app at {SITE_NAME}</Text>
              </View>
            </View>
          </View>

          <Text style={[styles.label, { color: theme.muted }]}>THE PICTURE</Text>
          <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
            {SCENES.map(s => {
              const on = s === draft.scene;
              return (
                <PressScale
                  key={s}
                  haptic="select"
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${SCENE_NAME[s]} picture`}
                  onPress={() => setDraft(d => ({ ...d, scene: s }))}
                  style={[styles.swatch, { borderColor: on ? theme.accent : theme.line }]}>
                  <View style={{ flex: 1, borderRadius: 16, overflow: 'hidden' }}>
                    <View style={{ flex: 1, backgroundColor: PALETTES[s][0] }} />
                    <View style={{ flex: 1, backgroundColor: PALETTES[s][1] }} />
                    <View style={{ flex: 1, backgroundColor: PALETTES[s][2] }} />
                  </View>
                </PressScale>
              );
            })}
          </View>

          <Text style={[styles.label, { color: theme.muted }]}>TO</Text>
          <TextInput
            accessibilityLabel="Who the postcard is to"
            value={draft.to}
            onChangeText={to => setDraft(d => ({ ...d, to }))}
            maxLength={TO_MAX}
            placeholder="friend"
            placeholderTextColor={theme.muted}
            autoCapitalize="words"
            returnKeyType="done"
            style={field}
          />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Text style={[styles.label, { color: theme.muted }]}>THE WORDS</Text>
            <Text style={[styles.count, { color: theme.muted }]}>{draft.note.length} of {NOTE_MAX}</Text>
          </View>
          <TextInput
            accessibilityLabel="The words on the postcard"
            value={draft.note}
            onChangeText={note => setDraft(d => ({ ...d, note }))}
            maxLength={NOTE_MAX}
            multiline
            placeholder={card.note}
            placeholderTextColor={theme.muted}
            style={[field, { minHeight: 92, textAlignVertical: 'top' }]}
          />
          {ownWords ? (
            <PressScale
              haptic="select"
              accessibilityRole="button"
              onPress={() => setDraft(d => ({ ...d, note: card.note }))}
              style={{ alignSelf: 'flex-start', paddingVertical: 10 }}>
              <Text style={[styles.link, { color: theme.accent }]}>Put {petName}’s words back</Text>
            </PressScale>
          ) : null}

          <Text style={[styles.label, { color: theme.muted }]}>FROM</Text>
          <TextInput
            accessibilityLabel="Who the postcard is from"
            value={draft.from}
            onChangeText={from => setDraft(d => ({ ...d, from }))}
            maxLength={FROM_MAX}
            placeholder={petName}
            placeholderTextColor={theme.muted}
            autoCapitalize="words"
            returnKeyType="done"
            style={field}
          />

          <PressScale
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel="Another card: a different place and verse"
            onPress={another}
            style={[styles.btn, { borderColor: theme.line, marginTop: 22 }]}>
            <Text style={[styles.btnText, { color: theme.ink }]}>Another card</Text>
          </PressScale>
          <Text style={[styles.hint, { color: theme.muted }]}>
            {card.place[0].toUpperCase() + card.place.slice(1)}, with {card.ref}. There are {POSTCARDS.length} cards in the pack.
          </Text>
        </ScrollView>

        <View style={[styles.foot, { borderColor: theme.line, backgroundColor: theme.bg, paddingBottom: insets.bottom + 12 }]}>
          {said ? <Text style={[styles.hint, { color: theme.inkSoft, marginTop: 0, marginBottom: 10 }]}>{said}</Text> : null}
          <PressScale
            accessibilityRole="button"
            accessibilityLabel="Share the postcard"
            disabled={busy}
            onPress={send}
            style={[styles.btn, { backgroundColor: theme.accent, borderColor: theme.accent, opacity: busy ? 0.6 : 1 }]}>
            <Text style={[styles.btnText, { color: theme.accentInk }]}>{busy ? 'Getting it ready' : 'Share it'}</Text>
          </PressScale>
        </View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 22 },
  title: { fontFamily: LF.semi, fontSize: 26, flexShrink: 1 },
  lead: { fontFamily: LF.medium, fontSize: 14.5, lineHeight: 21, marginTop: 8 },
  sheet: { backgroundColor: '#EADFC8', borderRadius: 16, padding: 14, gap: 12, alignItems: 'center' },
  sentName: { fontFamily: LF.bold, fontSize: 17, color: '#3B2E22', marginTop: 2 },
  sentLine: { fontFamily: LF.medium, fontSize: 12, lineHeight: 17, color: '#6B5A48', textAlign: 'center', marginTop: 2 },
  sentLink: { fontFamily: LF.semi, fontSize: 13, color: '#A0453A', marginTop: 4 },
  label: { fontFamily: LF.semi, fontSize: 12, letterSpacing: 0.8, marginTop: 22, marginBottom: 8 },
  count: { fontFamily: LF.medium, fontSize: 12, marginBottom: 8 },
  // 44 across: easy to hit with a thumb
  swatch: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, padding: 3 },
  field: { fontFamily: LF.medium, fontSize: 16, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 },
  link: { fontFamily: LF.semi, fontSize: 14 },
  hint: { fontFamily: LF.medium, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 10 },
  foot: { paddingHorizontal: 22, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  btn: { borderWidth: 1, borderRadius: 999, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center' },
  btnText: { fontFamily: LF.semi, fontSize: 15.5 },
});
