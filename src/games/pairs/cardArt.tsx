// What a card looks like: a cream edge, with a little ark on the waves on its back and an animal on its face. And the
// hollow it leaves in the sand, with the tracks of whoever went aboard.
// A board has up to thirty of these, so each is made of as few shapes as it can be.

import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Animal, ROOTED } from './animals';
import type { Spot } from './layout';
import type { AnimalId } from './rules';

/** The cards keep their own colours on every theme, so that every animal shows up on them (the white ones too). */
const CARD = { edge: '#FFFBF2', ground: '#DCEEE7', sky: '#3F8C8C', sea: '#357878', foam: '#A9D5CF', ark: '#E9F4EE' };

const edgeOf = (w: number) => Math.max(2.5, w * 0.05);
const roundOf = (w: number, h: number) => Math.min(w, h) * 0.2;

/** How big the animal on a card of this size is. */
export const artOf = (w: number, h: number): number => Math.max(1, Math.min(w, h) - edgeOf(w) * 2 - 2);
/** The middle of the animal on a card whose top left corner is at (x, y), and how big it is. */
export function artAt(id: AnimalId, x: number, y: number, w: number, h: number): Spot {
  const s = artOf(w, h);
  return { x: x + w / 2, y: ROOTED.has(id) ? y + h - edgeOf(w) - s / 2 : y + h / 2, s };
}

function Sheet({ w, h, color, foot, children }: { w: number; h: number; color: string; foot?: boolean; children?: React.ReactNode }) {
  const edge = edgeOf(w);
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: roundOf(w, h), backgroundColor: CARD.edge, padding: edge }]}>
      <View style={{ flex: 1, borderRadius: Math.max(0, roundOf(w, h) - edge), backgroundColor: color, overflow: 'hidden', alignItems: 'center', justifyContent: foot ? 'flex-end' : 'center' }}>{children}</View>
    </View>
  );
}

const BOAT = 'M-17 0 C-16 9 -10 13 -4 13 H4 C10 13 16 9 17 0 Q0 4 -17 0 Z M-9 1.7 V-7 H9 V1.7 Q0 2.7 -9 1.7 Z M-12 -7.4 L-6.6 -13 H6.6 L12 -7.4 Z';
const WINDOWS = 'M-6 -2.8 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z M2 -2.8 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z';

/** A wave line across `w`, starting `from` to the left of it. */
function wave(w: number, y: number, long: number, from: number): string {
  let d = `M${-from} ${y}`;
  for (let x = -from; x < w; x += long) d += ` q${long / 4} -5 ${long / 2} 0 t${long / 2} 0`;
  return d;
}

export const CardBack = React.memo(function CardBack({ w, h }: { w: number; h: number }) {
  const edge = edgeOf(w);
  const iw = Math.max(1, w - edge * 2);
  const ih = Math.max(1, h - edge * 2);
  const sea = ih * 0.6;
  const long = Math.max(15, iw / 4);
  const lines = [0, 1, 2, 3].map(n => wave(iw, sea + n * Math.max(9, ih * 0.11), long, n % 2 ? long / 2 : 0));
  const afloat = `translate(${iw / 2} ${sea - iw * 0.155}) scale(${iw / 62})`;
  return (
    <Sheet w={w} h={h} color={CARD.sky}>
      <Svg width={iw} height={ih}>
        <Path d={BOAT} transform={afloat} fill={CARD.ark} />
        <Path d={WINDOWS} transform={afloat} fill={CARD.sky} />
        <Path d={`${lines[0]} V${ih} H0 Z`} fill={CARD.sea} />
        <Path d={lines.join(' ')} stroke={CARD.foam} strokeWidth={1.4} strokeLinecap="round" opacity={0.85} fill="none" />
      </Svg>
    </Sheet>
  );
});

/** `empty` once the animal has set off. */
export const CardFace = React.memo(function CardFace({ id, w, h, empty }: { id: AnimalId; w: number; h: number; empty: boolean }) {
  return (
    <Sheet w={w} h={h} color={CARD.ground} foot={ROOTED.has(id)}>
      {empty ? null : <Animal id={id} size={artOf(w, h)} />}
    </Sheet>
  );
});

const TOE = (x: number, y: number) => `M${x - 2} ${y} a2 2.3 0 1 0 4 0 a2 2.3 0 1 0 -4 0 Z`;
const PAW = `M-5.4 3.4 C-5.4 -1 -2.4 -3 0 -3 C2.4 -3 5.4 -1 5.4 3.4 C5.4 6.6 2.4 6.8 0 5.6 C-2.4 6.8 -5.4 6.6 -5.4 3.4 Z ${TOE(-6.6, -3.6)} ${TOE(-2.4, -7)} ${TOE(2.4, -7)} ${TOE(6.6, -3.6)}`;

/** Where each card lies: a hollow in the sand, just seen under the card, and its tracks once it has gone. */
export const Hollows = React.memo(function Hollows({ places, w, h, color, ink }: { places: readonly { x: number; y: number }[]; w: number; h: number; color: string; ink: string }) {
  const k = Math.min(w, h) / 58;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {places.map(({ x, y }) => (
        <View key={`${x} ${y}`} style={{ position: 'absolute', left: x, top: y + 2, width: w, height: h, borderRadius: roundOf(w, h), backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={36 * k} height={40 * k} viewBox="-18 -20 36 40">
            <Path d={PAW} transform="translate(-8 8) rotate(-8) scale(0.92)" fill={ink} />
            <Path d={PAW} transform="translate(8 -8) rotate(10) scale(0.92)" fill={ink} />
          </Svg>
        </View>
      ))}
    </View>
  );
});
