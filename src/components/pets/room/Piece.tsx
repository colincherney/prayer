// The picture of one piece, around its own (0, 0): the middle of its front foot line, the middle of what hangs on the wall
// or lies on the floor, the end of the cord of what hangs from the beam. Where that point is in the room is not decided
// here (Room.tsx), nor what it may stand on (model.ts).
//
// The artists' drawings are in pieces/. A piece that has none yet is shown as it looks in the old nook, in the same box,
// so nothing anybody owns is ever missing.

import React, { memo } from 'react';
import { View, type ViewStyle } from 'react-native';
import { Ellipse, Path, Rect } from 'react-native-svg';

import { collectionDecor } from '../collectionDecor';
import { COLLECTION_DECOR_ART } from '../collectionDecorArt';
import { ITEM_META } from '../nookData';
import { hasNookImage, NookImage } from '../NookImages';
import { ItemArt, NookScale, NOOK_W, PrayerWeb } from '../NookScene';
import { LayeredSvg } from '../LayeredSvg';
import { TRINKET_ART, type TrinketId } from '../trinketArt';
import { KEEP, type Shape } from './model';
import { artOf } from './pieces';
import { scaleAt, STAGE } from './space';

/** A little room round every drawing, in its own units, so that no flame and no leaf is cut off. */
const ROUND = 8;

/** How big a piece is drawn, for each unit: as big as it will ever be seen, so that it is only ever made smaller. */
export const drawnAt = (place: Shape['place']): number => (place === 'wall' ? STAGE.far : place === 'beam' ? scaleAt(STAGE.beamZ) : 1);

/** How far above its (0, 0) the picture begins. */
export const above = (shape: Pick<Shape, 'place' | 'h'>): number => (shape.place === 'ground' ? shape.h : shape.place === 'beam' ? 0 : shape.h / 2);

type Props = {
  id: string;
  shape: Shape;
  lit: boolean;
  /** Points a unit, as it is drawn. */
  px: number;
  /** How far the great web has grown. */
  web?: 1 | 2 | 3 | 4;
  /** Only what comes in front of whoever lies in it. */
  over?: boolean;
};

export const hasOver = (id: string): boolean => !!artOf(id)?.over;

export const PieceDrawing = memo(function PieceDrawing({ id, shape, lit, px, web = 1, over }: Props) {
  const art = artOf(id);
  const { w, h, side, flip } = shape;
  const top = above(shape);
  const mirrored: ViewStyle | null = flip ? { transform: [{ scaleX: -1 }] } : null;
  const at = (x: number, y: number, wide: number, high: number): ViewStyle => ({ position: 'absolute', left: x * px, top: y * px, width: wide * px, height: high * px });
  if (art) {
    const Draw = (over ? art.over : side === 'back' ? art.back : side === 'side' ? art.side : undefined) ?? (over ? null : art.front);
    if (!Draw) return null;
    const [x, y, wide, high] = [-w / 2 - ROUND, -top - ROUND, w + ROUND * 2, h + ROUND * 2];
    return (
      <View pointerEvents="none" style={[at(x, y, wide, high), mirrored]}>
        <LayeredSvg pointerEvents="none" width={wide * px} height={high * px} viewBox={`${x} ${y} ${wide} ${high}`}>
          <Draw lit={lit} web={web} />
        </LayeredSvg>
      </View>
    );
  }
  if (over) return null;
  const meta = ITEM_META[id];
  const keepsake = id.startsWith(KEEP) ? (id.slice(KEEP.length) as TrinketId) : undefined;
  const own = collectionDecor(id);
  // (a collection piece is drawn on a tile of its own: where in it the piece is, follows from the box it can be held by)
  const hit = own ? { x: (own.hit.x - own.x) / (own.s * 2), y: (own.hit.y - own.y) / (own.s * 2), w: own.hit.w / (own.s * 2), h: own.hit.h / (own.s * 2) }
    : meta?.hit ?? { x: 0, y: 0, w: 120, h: 120 };
  const fit = Math.min(w / hit.w, h / hit.h);
  const [wide, high] = [hit.w * fit, hit.h * fit];
  const y = shape.place === 'ground' ? -high : shape.place === 'beam' ? 0 : -high / 2;
  const box = [at(-wide / 2, y, wide, high), mirrored];
  if (keepsake) {
    const Art = TRINKET_ART[keepsake];
    if (!Art) return null;
    return (
      <View pointerEvents="none" style={box}>
        <LayeredSvg pointerEvents="none" width={wide * px} height={high * px} viewBox="8 8 104 104"><Art /></LayeredSvg>
      </View>
    );
  }
  if (id === 'greatweb' || id === 'prayerlights') {
    const scale = (w * px) / NOOK_W;
    return (
      <View pointerEvents="none" style={at(-w / 2, -top - h * 0.14, w, h)}>
        <NookScale.Provider value={scale}><PrayerWeb level={web} web={id === 'greatweb'} lights={id === 'prayerlights'} /></NookScale.Provider>
      </View>
    );
  }
  if (meta && hasNookImage(id)) return <View pointerEvents="none" style={box}><NookImage id={id} style={{ width: wide * px, height: high * px }} /></View>;
  if (meta) {
    const Tile = own ? COLLECTION_DECOR_ART[id] : undefined;
    return (
      <View pointerEvents="none" style={box}>
        <LayeredSvg pointerEvents="none" width={wide * px} height={high * px} viewBox={`${hit.x} ${hit.y} ${hit.w} ${hit.h}`}>
          {Tile ? <Tile /> : <ItemArt id={id} lanternBright={false} leafOn={false} hangFast={false} />}
        </LayeredSvg>
      </View>
    );
  }
  return <View pointerEvents="none" style={at(-w / 2, -top, w, h)}><PlainBox shape={shape} px={px} /></View>;
});

/** A plain box in the right size, until somebody draws the piece. */
function PlainBox({ shape: { place, w, h, d }, px }: { shape: Shape; px: number }) {
  return (
    <LayeredSvg pointerEvents="none" width={w * px} height={h * px} viewBox={`0 0 ${w} ${h}`}>
      {place === 'ground' ? (
        <>
          <Rect x={0} y={d} width={w} height={h - d} rx={8} fill="#B98149" />
          <Path d={`M${w * 0.84} ${d} H${w - 8} Q${w} ${d} ${w} ${d + 8} V${h - 8} Q${w} ${h} ${w - 8} ${h} H${w * 0.9} Q${w * 0.8} ${h * 0.6} ${w * 0.84} ${d} Z`} fill="#A8743A" />
          <Path d={`M${w * 0.04} 0 H${w * 0.96} L${w} ${d + 3} H0 Z`} fill="#DDB27A" />
        </>
      ) : place === 'flat' ? (
        <Ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} fill="#C9614F" />
      ) : (
        <Rect x={0} y={0} width={w} height={h} rx={10} fill="#DDB27A" />
      )}
    </LayeredSvg>
  );
}
