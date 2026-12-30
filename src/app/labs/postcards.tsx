// Experiment: Postcards (flag postcards). While you're away your companion wanders, and each day you open the app a
// postcard is waiting from somewhere in Scripture: a painted scene on the front, a short note and a verse on the back.
// Tap to turn it over. Every card you've received is pinned on a corkboard. Made from the date, so nothing to store
// but which days arrived.
// "Send a postcard" opens a card you can make your own and share as a picture, with where to get the app printed
// under it (src/experiments/postcards/Compose.tsx). The Me tab's "Share the app with a postcard" opens straight there.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Pet } from '@/components/pets/registry';
import { prayerHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { hash01 } from '@/experiments/candles/service';
import { CARD_RATIO, CardBack, CardFront, cardStyles } from '@/experiments/postcards/art';
import { Compose } from '@/experiments/postcards/Compose';
import { parseSaved, savedDays } from '@/experiments/saved';
import { LabPage, LF } from '@/experiments/ui';
import { turnFor } from '@/experiments/verses/pick';
import { POSTCARDS } from '@/experiments/verses/postcards';
import { usePetProgress } from '@/lib/pet';
import { localDay } from '@/lib/quests';

const KEY = 'saint.labs.postcards';

const dayIndex = (day: string) => Math.floor(new Date(`${day}T12:00:00`).getTime() / 86400000);
// A card comes round once in as many days as there are cards, never sooner (experiments/verses/pick.ts).
const cardAt = (day: string) => turnFor(dayIndex(day), POSTCARDS.length, 3);
const cardFor = (day: string) => POSTCARDS[cardAt(day)] ?? POSTCARDS[0];

function Postcard({ day, w, petId, petName, stage }: { day: string; w: number; petId: Parameters<typeof Pet>[0]['id']; petName: string; stage: 1 | 2 | 3 }) {
  const c = cardFor(day);
  const h = w * CARD_RATIO;
  const flip = useSharedValue(0);
  const [back, setBack] = useState(false);
  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateY: `${interpolate(flip.get(), [0, 1], [0, 180])}deg` }],
    backfaceVisibility: 'hidden',
  }));
  const rear = useAnimatedStyle(() => ({
    transform: [{ perspective: 900 }, { rotateY: `${interpolate(flip.get(), [0, 1], [180, 360])}deg` }],
    backfaceVisibility: 'hidden',
  }));
  const date = new Date(`${day}T12:00:00`).toLocaleDateString('en', { month: 'long', day: 'numeric' });
  return (
    <PressScale
      haptic="select"
      accessibilityRole="button"
      accessibilityLabel={back ? `${c.note} ${c.verse} ${c.ref}` : `A postcard from ${c.place}. Tap to turn it over.`}
      onPress={() => {
        const to = back ? 0 : 1;
        setBack(!back);
        flip.set(withTiming(to, { duration: 520, easing: Easing.inOut(Easing.cubic) }));
      }}
      style={{ width: w, height: h }}>
      <Animated.View style={[cardStyles.face, styles.face, { width: w, height: h }, front]}>
        <CardFront scene={c.scene} place={c.place} w={w} pet={<Pet id={petId} stage={stage} size={w * 0.2} animated={false} />} />
      </Animated.View>
      <Animated.View style={[cardStyles.face, styles.face, cardStyles.backFace, { width: w, height: h }, rear]}>
        <CardBack scene={c.scene} to="friend" note={c.note} from={petName} verse={c.verse} reference={c.ref} postmark={date} />
      </Animated.View>
    </PressScale>
  );
}

export default function Postcards() {
  const { theme } = useTheme();
  const { width: W } = useWindowDimensions();
  const { petId, name, progress } = usePetProgress();
  const params = useLocalSearchParams<{ send?: string }>();
  const [days, setDays] = useState<string[] | null>(null);
  const [today] = useState(() => localDay());
  const [arrived, setArrived] = useState(false);
  // Making a card to send: open from the start when the Me tab's "Share the app with a postcard" brought you here.
  const [composing, setComposing] = useState(() => params?.send === '1');
  const slide = useSharedValue(-260);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => {
      const list = savedDays(parseSaved(v));
      const fresh = !list.includes(today);
      const next = fresh ? [today, ...list].slice(0, 120) : list;
      setDays(next);
      if (fresh) {
        AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
        setArrived(true);
        setTimeout(() => prayerHaptic(false), 500);
      }
      slide.set(withSpring(0, { damping: 14, stiffness: 90 }));
    }).catch(() => setDays([today]));
  }, [today, slide]);

  // Android's back button shuts the card you are making before it leaves the screen.
  useEffect(() => {
    if (!composing) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setComposing(false);
      return true;
    });
    return () => sub.remove();
  }, [composing]);

  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slide.get() }, { rotate: `${slide.get() / 40}deg` }] }));
  const older = useMemo(() => (days ?? []).filter(d => d !== today), [days, today]);
  const cardW = Math.min(W - 44, 380);
  const pinW = (W - 44 - 14) / 2;

  return (
    <View style={{ flex: 1 }}>
      <LabPage title="Postcards" subtitle={`${name} has been wandering. ${arrived ? 'Something came for you today.' : 'Today’s card is here.'}`}>
        {days ? (
          <>
            <View style={{ alignItems: 'center', marginTop: 20 }}>
              {/* the mail slot it came through */}
              <View style={[styles.slot, { width: cardW * 0.7, backgroundColor: theme.ink }]} />
              <Animated.View style={[{ marginTop: -4 }, slideStyle]}>
                <Postcard day={today} w={cardW} petId={petId} petName={name} stage={progress.stage} />
              </Animated.View>
              <Text style={[styles.tap, { color: theme.muted }]}>Tap the card to turn it over.</Text>
              <PressScale
                accessibilityRole="button"
                accessibilityLabel="Send a postcard to a friend"
                onPress={() => setComposing(true)}
                style={[styles.send, { backgroundColor: theme.accent }]}>
                <Text style={[styles.sendText, { color: theme.accentInk }]}>Send a postcard to a friend</Text>
              </PressScale>
              <Text style={[styles.tap, { color: theme.muted, marginTop: 8, paddingHorizontal: 30 }]}>
                Change the picture and the words, then share it.
              </Text>
            </View>
            {older.length ? (
              <View style={{ marginTop: 26 }}>
                <Text accessibilityRole="header" style={[styles.section, { color: theme.ink }]}>The corkboard</Text>
                <View style={styles.cork}>
                  {older.map((d, i) => (
                    <Animated.View key={d} entering={FadeIn.delay(i * 40)} style={{ transform: [{ rotate: `${(hash01(i * 2.3) - 0.5) * 6}deg` }] }}>
                      <View style={styles.pin} />
                      <Postcard day={d} w={pinW} petId={petId} petName={name} stage={progress.stage} />
                    </Animated.View>
                  ))}
                </View>
              </View>
            ) : (
              <Text style={[styles.tap, { color: theme.muted, marginTop: 24, paddingHorizontal: 30 }]}>
                Come back tomorrow. {name} will have gone somewhere new, and this one will be pinned on the corkboard.
              </Text>
            )}
          </>
        ) : null}
      </LabPage>
      {composing ? (
        <Compose start={cardAt(today)} width={W} petId={petId} petName={name} stage={progress.stage} onClose={() => setComposing(false)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  // the two sides lie on top of each other, and one is turned away
  face: { position: 'absolute', left: 0, top: 0 },
  slot: { height: 8, borderRadius: 4, opacity: 0.8, zIndex: 2 },
  tap: { fontFamily: LF.medium, fontSize: 13.5, textAlign: 'center', marginTop: 14 },
  send: { borderRadius: 999, paddingVertical: 14, paddingHorizontal: 22, marginTop: 18 },
  sendText: { fontFamily: LF.semi, fontSize: 15.5 },
  section: { fontFamily: LF.semi, fontSize: 21, paddingHorizontal: 22, marginBottom: 12 },
  cork: { marginHorizontal: 14, padding: 14, gap: 14, borderRadius: 16, backgroundColor: '#B98B5E', flexDirection: 'row', flexWrap: 'wrap' },
  pin: { position: 'absolute', top: -4, alignSelf: 'center', left: '48%', width: 10, height: 10, borderRadius: 5, backgroundColor: '#C2493A', zIndex: 5 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
