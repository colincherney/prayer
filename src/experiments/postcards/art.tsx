// How a postcard is drawn: the six painted scenes, and the two faces of a card (the picture side and the writing
// side). Used by the postcards that arrive each day (src/app/labs/postcards.tsx) and by the one you make to send to
// a friend (Compose.tsx), so both look the same.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { hash01 } from '@/experiments/candles/service';
import { LF } from '@/experiments/ui';
import type { Scene } from '@/experiments/verses/postcards';

export const SCENES: readonly Scene[] = ['sea', 'hills', 'river', 'garden', 'desert', 'stars'];
export const SCENE_NAME: Record<Scene, string> = { sea: 'Sea', hills: 'Hills', river: 'River', garden: 'Garden', desert: 'Desert', stars: 'Starry night' };

/** Sky, middle ground and foreground of each scene. */
export const PALETTES: Record<Scene, [string, string, string]> = {
  sea: ['#F4C79A', '#7FB2C9', '#3E6E8E'],
  hills: ['#F6D7A7', '#9DBA7A', '#5E8550'],
  desert: ['#F7D9A0', '#E2B474', '#B9824B'],
  garden: ['#F0E1B8', '#8FB07B', '#4F7347'],
  river: ['#EBD9B0', '#8DB8A3', '#4E8A86'],
  stars: ['#1C2148', '#3A3F73', '#7D6A93'],
};

/** The proportions of a postcard: this much tall for each point of width. */
export const CARD_RATIO = 0.64;

export function SceneArt({ scene, w, h }: { scene: Scene; w: number; h: number }) {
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

/** The picture side: the scene, your companion in the corner, and where the card is from. */
export function CardFront({ scene, place, w, pet }: { scene: Scene; place: string; w: number; pet: React.ReactNode }) {
  const h = w * CARD_RATIO;
  return (
    <>
      <SceneArt scene={scene} w={w - 16} h={h - 16} />
      <View style={cardStyles.petOnCard}>{pet}</View>
      <Text style={[cardStyles.greeting, { color: scene === 'stars' ? '#FFF4DE' : '#3B2E22' }]}>Greetings from {place}</Text>
    </>
  );
}

/** The writing side: who it is to, the note, who it is from; the stamp, the verse and the postmark. */
export function CardBack({
  scene,
  to,
  note,
  from,
  verse,
  reference,
  postmark,
}: {
  scene: Scene;
  to: string;
  note: string;
  from: string;
  verse: string;
  reference: string;
  postmark: string;
}) {
  return (
    <>
      <View style={{ flex: 1.4, paddingRight: 10, borderRightWidth: 1, borderRightColor: 'rgba(59,46,34,0.18)' }}>
        <Text style={cardStyles.dear}>Dear {to},</Text>
        <Text style={cardStyles.note}>{note}</Text>
        <Text style={cardStyles.sign}>Love, {from}</Text>
      </View>
      <View style={{ flex: 1, paddingLeft: 10, justifyContent: 'space-between' }}>
        <View style={cardStyles.stamp}>
          <SceneArt scene={scene} w={44} h={52} />
        </View>
        <View>
          <Text style={cardStyles.verse}>{verse}</Text>
          <Text style={cardStyles.ref}>{reference}</Text>
          <Text style={cardStyles.postmark}>{postmark}</Text>
        </View>
      </View>
    </>
  );
}

export const cardStyles = StyleSheet.create({
  face: {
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
});
