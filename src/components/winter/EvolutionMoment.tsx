import * as Haptics from 'expo-haptics';

import { hapticsAllowed, playSound } from '@/lib/sounds';
import React, { useEffect, useMemo } from 'react';
import { Modal, Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EASE_OUT } from '@/components/saint/motion';

import { Palette, StageImage, useSkin, WF, useWinterFonts } from './winterUi';

// An event's full-screen moments, from its skin: the first stage arriving, the second at four challenges, and the final
// stage crowned when all ten are done (Snowcap, the Frost Mage, the Frost Lord; Vesper, the Fen Warden, the Old King).
// Shown once each (the account remembers, user_event_progress.stage_seen).

const ART_SPACE = 340;

export function EvolutionMoment({ stage, visible, onDone }: { stage: number; visible: boolean; onDone: () => void }) {
  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={onDone}>
      {visible && stage >= 1 ? <MomentBody stage={Math.min(3, stage) as 1 | 2 | 3} onDone={onDone} /> : null}
    </Modal>
  );
}

function MomentBody({ stage, onDone }: { stage: 1 | 2 | 3; onDone: () => void }) {
  const fontsLoaded = useWinterFonts();
  const insets = useSafeAreaInsets();
  const skin = useSkin();
  const styles = useMemo(() => makeStyles(skin.palette), [skin.palette]);
  const Backdrop = skin.Backdrop;
  const rise = useSharedValue(0);
  const glow = useSharedValue(0);
  const text = useSharedValue(0);

  const reduce = useReducedMotion();
  useEffect(() => {
    // Reduce Motion: the companion and the words fade in where they stand, and the glow holds steady.
    rise.set(withDelay(250, reduce ? withTiming(1, { duration: 400, easing: EASE_OUT }) : withSpring(1, { damping: 11, stiffness: 90 })));
    if (reduce) glow.set(withDelay(150, withTiming(0.8, { duration: 600, easing: EASE_OUT })));
    else glow.set(withDelay(150, withRepeat(withSequence(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.sin) }), withTiming(0.55, { duration: 1600, easing: Easing.inOut(Easing.sin) })), -1)));
    text.set(withDelay(700, withTiming(1, { duration: 600, easing: EASE_OUT })));
    if (Platform.OS !== 'web' && hapticsAllowed()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    playSound('reward');
    return () => cancelAnimation(glow);
  }, [rise, glow, text, reduce]);

  const artStyle = useAnimatedStyle(() => ({ opacity: Math.min(rise.get(), 1), transform: reduce ? [] : [{ translateY: (1 - rise.get()) * 60 }, { scale: 0.7 + 0.3 * rise.get() }] }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.25 + 0.45 * glow.get(), transform: reduce ? [] : [{ scale: 0.9 + 0.15 * glow.get() }] }));
  const textStyle = useAnimatedStyle(() => ({ opacity: text.get(), transform: reduce ? [] : [{ translateY: (1 - text.get()) * 12 }] }));
  const m = skin.moments[stage];
  // As big as fits: the whole picture (including an extended hat) stays inside the art space.
  const f = skin.frames[stage];
  const figureH = Math.min(300, Math.round((ART_SPACE * f.body) / f.h));

  return (
    <View style={styles.root}>
      <StatusBar barStyle={skin.palette.light ? 'dark-content' : 'light-content'} />
      <Backdrop hills />
      <View style={[styles.center, { paddingTop: insets.top + 40 }]}>
        <View style={styles.artWrap}>
          <Animated.View style={[styles.glow, glowStyle]} />
          <Animated.View style={artStyle}>
            <StageImage stage={stage} height={figureH} />
          </Animated.View>
        </View>
        {fontsLoaded ? (
          <Animated.View style={[styles.copy, textStyle]}>
            <Text style={styles.kicker}>{m.kicker}</Text>
            <Text accessibilityRole="header" style={styles.title}>{m.title}</Text>
            <Text style={styles.body}>{m.body}</Text>
            <Text style={styles.verse}>{m.verse}</Text>
          </Animated.View>
        ) : null}
      </View>
      {fontsLoaded ? (
        <Pressable onPress={onDone} accessibilityRole="button" style={({ pressed }) => [styles.cta, { marginBottom: insets.bottom + 32 }, pressed && { opacity: 0.88 }]}>
          <Text style={styles.ctaText}>{stage === 3 ? 'Amen' : 'Continue'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const makeStyles = (W: Palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: W.navyDeep, justifyContent: 'space-between' },
  center: { alignItems: 'center', paddingHorizontal: 28 },
  artWrap: { alignItems: 'center', justifyContent: 'flex-end', height: ART_SPACE + 20 },
  glow: { position: 'absolute', bottom: 40, width: 280, height: 280, borderRadius: 140, backgroundColor: W.teal, opacity: 0.28 },
  copy: { alignItems: 'center', marginTop: 18, gap: 8 },
  kicker: { fontFamily: WF.semi, fontSize: 12, letterSpacing: 2.4, color: W.ice },
  title: { fontFamily: WF.bold, fontSize: 32, lineHeight: 38, color: W.cream, textAlign: 'center' },
  body: { fontFamily: WF.regular, fontSize: 16, lineHeight: 23, color: W.muted, textAlign: 'center' },
  verse: { fontFamily: WF.medium, fontSize: 13, lineHeight: 19, color: W.gold, textAlign: 'center', marginTop: 4 },
  cta: { marginHorizontal: 24, height: 54, borderRadius: 27, backgroundColor: W.gold, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontFamily: WF.bold, fontSize: 18, color: W.navy },
});
