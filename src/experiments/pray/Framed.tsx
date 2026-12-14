// A feature's picture on a rounded square of night sky, the way Labs shows them. Used by the new Pray layouts.
// On a dark theme pass `edge` (a line colour) so the square still shows against the page.

import React from 'react';
import { View } from 'react-native';

import { ADVENT_NIGHT } from '@/experiments/advent/pictures';
import { PlacePicture } from '@/experiments/home/art';
import type { PlaceId } from '@/experiments/home/places';
import { LabPicture } from '@/experiments/labPictures';
import type { Picture } from '@/experiments/pray/shelves';

export function Framed({ picture, size, edge }: { picture: Picture; size: number; edge?: string }) {
  const inner = edge ? size - 2 : size;
  const art =
    picture.kind === 'lab' ? (
      <LabPicture id={picture.id} size={inner} />
    ) : (
      <View style={{ width: inner, height: inner, borderRadius: inner * 0.26, backgroundColor: ADVENT_NIGHT, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <PlacePicture id={picture.id as PlaceId} size={inner * 0.92} fit />
      </View>
    );
  if (!edge) return art;
  return <View style={{ width: size, height: size, borderRadius: size * 0.26, borderWidth: 1, borderColor: edge }}>{art}</View>;
}

/** The edge colour for night pictures on a dark theme; nothing on a light one. */
export const nightEdge = (isDark: boolean): string | undefined => (isDark ? 'rgba(234,239,250,0.16)' : undefined);
