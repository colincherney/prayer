// Experiment: Postcards (flag postcards). While you're away your companion wanders, and each day you open the app a
// postcard is waiting from somewhere in Scripture: a painted scene on the front, a short note and a verse on the back.
// Tap to turn it over. Every card you've received is pinned on a corkboard. Made from the date, so nothing to store
// but which days arrived.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Pet } from '@/components/pets/registry';
import { prayerHaptic } from '@/components/saint/authHaptics';
import { PressScale } from '@/components/saint/GroupKit';
import { useTheme } from '@/components/saint/theme';
import { hash01 } from '@/experiments/candles/service';
import { parseSaved, savedDays } from '@/experiments/saved';
import { LabPage, LF } from '@/experiments/ui';
import { usePetProgress } from '@/lib/pet';
import { localDay } from '@/lib/quests';

type Scene = 'sea' | 'hills' | 'desert' | 'garden' | 'river' | 'stars';
const PLACES: { place: string; scene: Scene; note: string; verse: string; ref: string }[] = [
  { place: 'the Sea of Galilee', scene: 'sea', note: 'The fishermen were mending nets at dawn. The water was so still I could hear them laughing from the shore.', verse: 'Follow me, and I will make you fishers of men.', ref: 'Matthew 4:19' },
  { place: 'the fields of Bethlehem', scene: 'hills', note: 'I sat with some sheep tonight. The sky was enormous. I thought about the shepherds who heard the angels right here.', verse: 'Glory to God in the highest, and on earth peace.', ref: 'Luke 2:14' },
  { place: 'the Jordan', scene: 'river', note: 'I put my paws in the river. It was cold! The reeds whispered the whole afternoon.', verse: 'This is my beloved Son, in whom I am well pleased.', ref: 'Matthew 3:17' },
  { place: 'the Mount of Olives', scene: 'garden', note: 'Old, twisted olive trees, and a quiet that felt like prayer. I stayed until the lamps came on in the city.', verse: 'Not my will, but thine, be done.', ref: 'Luke 22:42' },
  { place: 'the wilderness', scene: 'desert', note: 'Sand as far as I could see, and one small flower growing out of a rock. I thought of you.', verse: 'The desert shall rejoice, and blossom as the rose.', ref: 'Isaiah 35:1' },
  { place: 'a hillside in Galilee', scene: 'hills', note: 'A breezy hill where crowds once sat to listen. I counted the lilies. I lost count.', verse: 'Consider the lilies of the field, how they grow.', ref: 'Matthew 6:28' },
  { place: 'the road to Emmaus', scene: 'hills', note: 'Two travelers shared their bread with me at sunset. My heart felt warm the whole way home.', verse: 'Did not our heart burn within us?', ref: 'Luke 24:32' },
  { place: 'a starlit desert', scene: 'stars', note: 'The stars out here are so bright they make shadows. I looked for the one the wise men followed.', verse: 'We have seen his star in the east.', ref: 'Matthew 2:2' },
  { place: 'a quiet garden', scene: 'garden', note: 'Early morning, dew on everything, and a stone rolled away. I keep coming back to this place.', verse: 'He is not here: for he is risen.', ref: 'Matthew 28:6' },
  { place: 'the shore at dawn', scene: 'sea', note: 'Someone had made a little fire of coals on the beach and was cooking fish. It smelled wonderful.', verse: 'Come and dine.', ref: 'John 21:12' },
  { place: 'the still waters', scene: 'river', note: 'A green meadow by a slow river. I lay down and did absolutely nothing, and it was lovely.', verse: 'He leadeth me beside the still waters.', ref: 'Psalm 23:2' },
  { place: 'Mount Sinai', scene: 'desert', note: 'A long climb. At the top the wind was loud and then, all at once, very quiet.', verse: 'Be still, and know that I am God.', ref: 'Psalm 46:10' },
  { place: 'the well at Sychar', scene: 'desert', note: 'I rested by an old well in the heat of the day. A stranger shared a cup of water with me.', verse: 'Whosoever drinketh of the water that I shall give him shall never thirst.', ref: 'John 4:14' },
  { place: 'a vineyard on a hill', scene: 'garden', note: 'Rows and rows of vines, heavy with grapes. The keeper let me walk between them till sunset.', verse: 'I am the vine, ye are the branches.', ref: 'John 15:5' },
  { place: 'Cana', scene: 'hills', note: 'There was a wedding in the village! Music, lanterns, and so much laughing. I danced a little.', verse: 'Thou hast kept the good wine until now.', ref: 'John 2:10' },
  { place: 'the Pool of Siloam', scene: 'river', note: 'Cool steps down to the water, and people sitting in the shade. Someone was singing.', verse: 'One thing I know, that, whereas I was blind, now I see.', ref: 'John 9:25' },
  { place: 'the hills of Judea', scene: 'hills', note: 'I helped look for a lost lamb today. We found it in the brambles, and everyone cheered.', verse: 'Rejoice with me; for I have found my sheep which was lost.', ref: 'Luke 15:6' },
  { place: 'a fishing boat', scene: 'sea', note: 'The wind came up and the waves got big. Then, very suddenly, everything was calm again.', verse: 'Peace, be still.', ref: 'Mark 4:39' },
  { place: 'a night by the fire', scene: 'stars', note: 'Shepherds let me sit by their fire. They told old stories until the stars went pale.', verse: 'The heavens declare the glory of God.', ref: 'Psalm 19:1' },
  { place: 'an olive grove', scene: 'garden', note: 'The trees here are hundreds of years old. I think they have seen a great many prayers.', verse: 'Watch and pray.', ref: 'Matthew 26:41' },
  { place: 'the river bank', scene: 'river', note: 'A tree planted right by the water, green even in the dry season. I napped under it.', verse: 'He shall be like a tree planted by the rivers of water.', ref: 'Psalm 1:3' },
  { place: 'a mountaintop', scene: 'stars', note: 'Up above the clouds the light was so bright I had to squint. I never want to forget it.', verse: 'Lord, it is good for us to be here.', ref: 'Matthew 17:4' },
  { place: 'a small village', scene: 'hills', note: 'A woman was sweeping her whole house for one lost coin. She found it! She threw a party.', verse: 'There is joy in the presence of the angels of God.', ref: 'Luke 15:10' },
  { place: 'the edge of the sea', scene: 'sea', note: 'I wrote your worries in the sand, and the tide carried every one of them away.', verse: 'Cast thy burden upon the LORD, and he shall sustain thee.', ref: 'Psalm 55:22' },
];
const KEY = 'saint.labs.postcards';
const PALETTES: Record<Scene, [string, string, string]> = {
  sea: ['#F4C79A', '#7FB2C9', '#3E6E8E'],
  hills: ['#F6D7A7', '#9DBA7A', '#5E8550'],
  desert: ['#F7D9A0', '#E2B474', '#B9824B'],
  garden: ['#F0E1B8', '#8FB07B', '#4F7347'],
  river: ['#EBD9B0', '#8DB8A3', '#4E8A86'],
  stars: ['#1C2148', '#3A3F73', '#7D6A93'],
};

const dayIndex = (day: string) => Math.floor(new Date(`${day}T12:00:00`).getTime() / 86400000);
const cardFor = (day: string) => PLACES[Math.floor(hash01(dayIndex(day) * 1.37) * PLACES.length)] ?? PLACES[0];

function SceneArt({ scene, w, h }: { scene: Scene; w: number; h: number }) {
  const [sky, mid, low] = PALETTES[scene];
  const id = `sc${scene}${Math.round(w)}`;
  return (
    <Svg width={w} height={h} viewBox="0 0 300 190" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={sky} />
          <Stop offset="1" stopColor={scene === 'stars' ? '#2B2D5A' : '#FFF4DE'} />
        </LinearGradient>
      </Defs>
      <Rect width={300} height={190} fill={`url(#${id})`} />
      {scene === 'stars'
        ? Array.from({ length: 26 }, (_, i) => <Circle key={i} cx={hash01(i * 3.3) * 300} cy={hash01(i * 7.1) * 110} r={hash01(i) * 1.4 + 0.4} fill="#fff" />)
        : <Circle cx={230} cy={52} r={22} fill="#FFF0C8" opacity={0.9} />}
      {scene === 'stars' ? <Path d="M70 30 l3 7 7 1 -5 5 1 7 -6-3 -6 3 1-7 -5-5 7-1z" fill="#FFE9A8" /> : null}
      {scene === 'sea' || scene === 'river' ? (
        <>
          <Path d="M0 120 Q80 100 160 116 T300 108 V190 H0Z" fill={mid} />
          <Path d={scene === 'river' ? 'M120 190 Q150 150 140 130 Q135 118 170 112 L190 112 Q160 122 168 136 Q180 160 160 190Z' : 'M0 140 H300 V190 H0Z'} fill={low} opacity={0.9} />
          {[150, 160, 172].map((y, i) => <Path key={i} d={`M${30 + i * 60} ${y} q10 -4 20 0`} stroke="#fff" strokeOpacity={0.5} strokeWidth={1.5} fill="none" />)}
          {scene === 'sea' ? <Path d="M200 138 l20 0 l-4 6 h-12z M210 138 v-16 l10 12z" fill="#6B4A34" /> : null}
        </>
      ) : scene === 'desert' ? (
        <>
          <Path d="M0 130 Q70 100 140 125 T300 115 V190 H0Z" fill={mid} />
          <Path d="M0 160 Q100 140 200 158 T300 150 V190 H0Z" fill={low} />
          <Path d="M60 160 v-20 M60 148 h-6 v-8 M60 145 h6 v-6" stroke="#5E7A4A" strokeWidth={4} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <Path d="M0 120 Q60 90 130 112 T300 100 V190 H0Z" fill={mid} />
          <Path d="M0 150 Q90 125 180 148 T300 140 V190 H0Z" fill={low} />
          {scene === 'garden'
            ? [40, 90, 250].map((x, i) => <Path key={i} d={`M${x} 150 v-24 M${x} 128 c-12 -2 -14 -16 0 -18 c14 2 12 16 0 18`} stroke="#3F5A36" strokeWidth={3} fill="#6E8F5C" />)
            : [50, 70, 220].map((x, i) => <Circle key={i} cx={x} cy={160 - i * 4} r={5} fill="#F7F3EA" />)}
        </>
      )}
    </Svg>
  );
}

function Postcard({ day, w, petId, petName, stage }: { day: string; w: number; petId: Parameters<typeof Pet>[0]['id']; petName: string; stage: 1 | 2 | 3 }) {
  const c = cardFor(day);
  const h = w * 0.64;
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
      <Animated.View style={[styles.face, { width: w, height: h }, front]}>
        <SceneArt scene={c.scene} w={w - 16} h={h - 16} />
        <View style={styles.petOnCard}>
          <Pet id={petId} stage={stage} size={w * 0.2} animated={false} />
        </View>
        <Text style={[styles.greeting, { color: c.scene === 'stars' ? '#FFF4DE' : '#3B2E22' }]}>Greetings from {c.place}</Text>
      </Animated.View>
      <Animated.View style={[styles.face, styles.backFace, { width: w, height: h }, rear]}>
        <View style={{ flex: 1.4, paddingRight: 10, borderRightWidth: 1, borderRightColor: 'rgba(59,46,34,0.18)' }}>
          <Text style={styles.dear}>Dear friend,</Text>
          <Text style={styles.note}>{c.note}</Text>
          <Text style={styles.sign}>Love, {petName}</Text>
        </View>
        <View style={{ flex: 1, paddingLeft: 10, justifyContent: 'space-between' }}>
          <View style={styles.stamp}>
            <SceneArt scene={c.scene} w={44} h={52} />
          </View>
          <View>
            <Text style={styles.verse}>{c.verse}</Text>
            <Text style={styles.ref}>{c.ref}</Text>
            <Text style={styles.postmark}>{date}</Text>
          </View>
        </View>
      </Animated.View>
    </PressScale>
  );
}

export default function Postcards() {
  const { theme } = useTheme();
  const { width: W } = useWindowDimensions();
  const { petId, name, progress } = usePetProgress();
  const [days, setDays] = useState<string[] | null>(null);
  const [today] = useState(() => localDay());
  const [arrived, setArrived] = useState(false);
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

  const slideStyle = useAnimatedStyle(() => ({ transform: [{ translateY: slide.get() }, { rotate: `${slide.get() / 40}deg` }] }));
  const older = useMemo(() => (days ?? []).filter(d => d !== today), [days, today]);
  const cardW = Math.min(W - 44, 380);
  const pinW = (W - 44 - 14) / 2;

  return (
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
          </View>
          {older.length ? (
            <View style={{ marginTop: 26 }}>
              <Text style={[styles.section, { color: theme.ink }]}>The corkboard</Text>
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
  );
}

const styles = StyleSheet.create({
  face: {
    position: 'absolute',
    left: 0,
    top: 0,
    backgroundColor: '#FBF5E8',
    borderRadius: 8,
    padding: 8,
    shadowColor: '#3B2E22',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
    overflow: 'hidden',
  },
  backFace: { flexDirection: 'row', padding: 14 },
  petOnCard: { position: 'absolute', right: 18, bottom: 12 },
  greeting: { position: 'absolute', left: 18, top: 14, fontFamily: LF.bold, fontSize: 15, maxWidth: '70%' },
  dear: { fontFamily: LF.semi, fontSize: 14, color: '#3B2E22' },
  note: { fontFamily: LF.medium, fontSize: 11.5, lineHeight: 16, color: '#3B2E22', marginTop: 4 },
  sign: { fontFamily: LF.semi, fontSize: 12.5, color: '#3B2E22', marginTop: 6 },
  stamp: { alignSelf: 'flex-end', width: 48, height: 56, padding: 2, backgroundColor: '#fff', borderWidth: 1, borderColor: 'rgba(59,46,34,0.25)', borderStyle: 'dashed', overflow: 'hidden' },
  verse: { fontFamily: LF.semi, fontSize: 11.5, lineHeight: 15, color: '#6B4A34' },
  ref: { fontFamily: LF.medium, fontSize: 10.5, color: '#8A7058', marginTop: 2 },
  postmark: { fontFamily: LF.semi, fontSize: 10, color: '#A0453A', marginTop: 6, opacity: 0.8 },
  slot: { height: 8, borderRadius: 4, opacity: 0.8, zIndex: 2 },
  tap: { fontFamily: LF.medium, fontSize: 13.5, textAlign: 'center', marginTop: 14 },
  section: { fontFamily: LF.semi, fontSize: 21, paddingHorizontal: 22, marginBottom: 12 },
  cork: { marginHorizontal: 14, padding: 14, gap: 14, borderRadius: 16, backgroundColor: '#B98B5E', flexDirection: 'row', flexWrap: 'wrap' },
  pin: { position: 'absolute', top: -4, alignSelf: 'center', left: '48%', width: 10, height: 10, borderRadius: 5, backgroundColor: '#C2493A', zIndex: 5 },
});

// If this screen fails, the failure stays on this screen (src/experiments/safety.tsx).
export { LabsError as ErrorBoundary } from '@/experiments/safety';
