// Experiment: Curio cabinet (flag curioCabinet). A redesign of the keepsakes gallery as a tall wooden cabinet with glass
// shelves. Earned keepsakes stand in their own little pool of light; the ones still to earn are dim shapes behind the
// glass. Tap one to take it out and look at it closely, alive and animated, with how to earn it.
// Same data and claim as src/app/trinkets.tsx (useTrinkets). Only the keepsake in your hand animates.

import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { RARITY_COLOR, TapTrinket, TrinketArt } from '@/components/pets/Trinket';
import { TRINKET_INFO } from '@/components/pets/trinketArt';
import { authHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { BackButton, LF, useLabFonts } from '@/experiments/ui';
import { router } from '@/lib/nav';
import { TrinketStatus, useTrinkets } from '@/lib/trinkets';

const WOOD = '#3A2418';
const WOOD_LIGHT = '#5A3A26';
const BACKING = '#1E1511';
const CREAM = '#F3E6CF';
const CREAM_SOFT = 'rgba(243,230,207,0.66)';
const PER_SHELF = 3;
const RANK = { legendary: 0, epic: 1, rare: 2, common: 3 } as const;

function Spot({ w, h, color }: { w: number; h: number; color: string }) {
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <RadialGradient id={`spot${color}`} cx="50%" cy="80%" r="60%">
          <Stop offset="0" stopColor={color} stopOpacity={0.3} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={w / 2} cy={h * 0.7} rx={w * 0.5} ry={h * 0.5} fill={`url(#spot${color})`} />
    </Svg>
  );
}

export default function CurioCabinet() {
  const fonts = useLabFonts();
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const { trinkets: unsorted, claim } = useTrinkets();
  const [held, setHeld] = useState<TrinketStatus | null>(null);

  const trinkets = useMemo(
    () => [...unsorted].sort((a, b) => Number(b.earned) - Number(a.earned) || RANK[TRINKET_INFO[a.id].rarity] - RANK[TRINKET_INFO[b.id].rarity]),
    [unsorted],
  );
  const shelves = useMemo(() => {
    const out: TrinketStatus[][] = [];
    for (let i = 0; i < trinkets.length; i += PER_SHELF) out.push(trinkets.slice(i, i + PER_SHELF));
    return out;
  }, [trinkets]);
  const earned = trinkets.filter(t => t.earned).length;

  const cabinetW = W - 28;
  const slotW = (cabinetW - 36) / PER_SHELF;
  const art = Math.min(84, slotW * 0.78);
  const shelfH = art + 46;

  const renderShelf = useCallback(({ item }: { item: TrinketStatus[] }) => (
    <View style={{ height: shelfH, flexDirection: 'row', paddingHorizontal: 12, alignItems: 'flex-end' }}>
      {item.map(t => {
        const info = TRINKET_INFO[t.id];
        return (
          <PressScale
            key={t.id}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel={t.earned ? `${info.name}, on your shelf` : `${info.name}, not earned yet`}
            onPress={() => setHeld(t)}
            style={{ width: slotW, height: shelfH - 8, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 }}>
            {t.earned ? <Spot w={slotW} h={shelfH - 8} color={RARITY_COLOR[info.rarity]} /> : null}
            <TrinketArt id={t.id} size={art} dim={!t.earned} animated={false} />
          </PressScale>
        );
      })}
      {/* the glass shelf */}
      <View style={styles.glass} />
    </View>
  ), [shelfH, slotW, art]);

  if (!fonts) return <View style={{ flex: 1, backgroundColor: WOOD }} />;

  const info = held ? TRINKET_INFO[held.id] : null;

  return (
    <View style={{ flex: 1, backgroundColor: '#2A1A12' }}>
      <StatusBar barStyle="light-content" />
      <FlatList
        data={shelves}
        keyExtractor={row => row.map(t => t.id).join('|')}
        renderItem={renderShelf}
        initialNumToRender={6}
        windowSize={5}
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 22, paddingBottom: 18 }}>
            <BackButton bg="rgba(243,230,207,0.1)" color={CREAM} />
            <Text accessibilityRole="header" style={styles.title}>The curio cabinet</Text>
            <Text style={styles.sub}>{earned} of {trinkets.length} keepsakes found. Tap one to take it out.</Text>
            {/* the cabinet's crown molding */}
            <View style={[styles.crown, { width: cabinetW }]} />
          </View>
        }
        style={{ backgroundColor: 'transparent' }}
        CellRendererComponent={({ children, style, ...rest }) => (
          <View {...rest} style={[style, { marginHorizontal: 14, backgroundColor: BACKING, borderLeftWidth: 10, borderRightWidth: 10, borderColor: WOOD }]}>
            {children}
          </View>
        )}
        ListFooterComponent={<View style={[styles.base, { width: cabinetW }]} />}
      />

      <Modal visible={!!held} transparent animationType="fade" onRequestClose={() => setHeld(null)}>
        <Pressable accessibilityRole="button" accessibilityLabel="Put it back" style={styles.scrim} onPress={() => setHeld(null)} />
        {held && info ? (
          <View style={styles.inspect} pointerEvents="box-none">
            <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.inHand}>
              <Spot w={220} h={220} color={RARITY_COLOR[info.rarity]} />
              {held.earned ? (
                <TapTrinket id={held.id} size={170}>
                  <TrinketArt id={held.id} size={170} animated />
                </TapTrinket>
              ) : (
                <TrinketArt id={held.id} size={170} dim />
              )}
            </Animated.View>
            <Animated.View entering={FadeIn.delay(120)} style={[styles.card, { paddingBottom: insets.bottom + 18 }]}>
              <Text style={[styles.rarity, { color: RARITY_COLOR[info.rarity] }]}>
                {info.rarity[0].toUpperCase() + info.rarity.slice(1)}
              </Text>
              <Text style={styles.name}>{info.name}</Text>
              <Text style={styles.goal}>{info.goal}</Text>
              {held.earned ? (
                <Text style={[styles.goal, { color: RARITY_COLOR[info.rarity], marginTop: 8 }]}>Yours, for good. Tap it to see what it does.</Text>
              ) : held.honor ? (
                <PressScale
                  haptic={null}
                  accessibilityRole="button"
                  onPress={() => {
                    authHaptic('success');
                    claim(held.id);
                    setHeld(null);
                  }}
                  style={styles.btn}>
                  <Text style={styles.btnText}>I did this</Text>
                </PressScale>
              ) : held.progress ? (
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${(held.progress[0] / held.progress[1]) * 100}%`, backgroundColor: RARITY_COLOR[info.rarity] }]} />
                  <Text style={styles.trackText}>{held.progress[0]} of {held.progress[1]}</Text>
                </View>
              ) : null}
              {held.quest && !held.earned ? (
                <PressScale accessibilityRole="link" onPress={() => { setHeld(null); router.push('/quests'); }} style={{ marginTop: 10 }}>
                  <Text style={[styles.goal, { color: CREAM }]}>Earned on quests. Go to quests</Text>
                </PressScale>
              ) : null}
            </Animated.View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: LF.semi, fontSize: 32, color: CREAM, marginTop: 14, letterSpacing: -0.3 },
  sub: { fontFamily: LF.medium, fontSize: 15, color: CREAM_SOFT, marginTop: 4 },
  crown: { height: 22, marginTop: 22, marginLeft: -8, borderTopLeftRadius: 10, borderTopRightRadius: 10, backgroundColor: WOOD_LIGHT, borderBottomWidth: 6, borderBottomColor: WOOD },
  base: { height: 26, marginLeft: 14, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, backgroundColor: WOOD_LIGHT },
  glass: { position: 'absolute', left: 6, right: 6, bottom: 0, height: 4, borderRadius: 2, backgroundColor: 'rgba(200,225,235,0.28)' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(10,6,4,0.78)' },
  inspect: { flex: 1, justifyContent: 'flex-end' },
  inHand: { alignSelf: 'center', width: 220, height: 220, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  card: { backgroundColor: '#2A1C15', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 22, gap: 4 },
  rarity: { fontFamily: LF.semi, fontSize: 13.5 },
  name: { fontFamily: LF.semi, fontSize: 26, color: CREAM },
  goal: { fontFamily: LF.medium, fontSize: 15, lineHeight: 22, color: CREAM_SOFT },
  btn: { marginTop: 12, borderRadius: 999, paddingVertical: 15, alignItems: 'center', backgroundColor: '#E2B65E' },
  btnText: { fontFamily: LF.semi, fontSize: 16, color: '#2A1C15' },
  track: { marginTop: 12, height: 26, borderRadius: 13, backgroundColor: 'rgba(243,230,207,0.1)', overflow: 'hidden', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.6 },
  trackText: { fontFamily: LF.semi, fontSize: 13, color: CREAM, textAlign: 'center' },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
