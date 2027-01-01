import { Image } from 'expo-image';
import React from 'react';
import { Image as NativeImage, type ImageStyle, type StyleProp } from 'react-native';

const NOOK_IMAGES = {
  candles: {
    source: require('@/assets/images/customization-icons/optimized/candle.png'),
    thumbnail: require('@/assets/images/customization-icons/optimized/candle-thumb.png'),
  },
  bluerug: {
    source: require('@/assets/images/customization-icons/optimized/blue-carpet.png'),
    thumbnail: require('@/assets/images/customization-icons/optimized/blue-carpet-thumb.png'),
  },
  rug: {
    source: require('@/assets/images/customization-icons/optimized/red-carpet.png'),
    thumbnail: require('@/assets/images/customization-icons/optimized/red-carpet-thumb.png'),
  },
  lily: {
    source: require('@/assets/images/customization-icons/optimized/potted-flower.png'),
    thumbnail: require('@/assets/images/customization-icons/optimized/potted-flower-thumb.png'),
  },
} as const;

type NookImageId = keyof typeof NOOK_IMAGES;

export function hasNookImage(id: string): id is NookImageId {
  return Object.prototype.hasOwnProperty.call(NOOK_IMAGES, id);
}

let allReady = false;
/**
 * Gets pictures ready before they are shown, so that nothing pops in. It never holds anything up. Given the pieces in
 * somebody's nook, only theirs; given nothing, all of them, small and large, for the decorator. (Unpacked they take some
 * 2 MB of memory between them, so they are not for somebody who only came to pray.)
 */
export function prefetchNookImages(placed?: readonly string[]) {
  if (!placed && allReady) return Promise.resolve(true);
  allReady ||= !placed;
  const pictures = placed
    ? placed.filter(hasNookImage).map(id => NOOK_IMAGES[id].source)
    : Object.values(NOOK_IMAGES).flatMap(art => [art.source, art.thumbnail]);
  if (!pictures.length) return Promise.resolve(true);
  const urls = pictures
    .map(source => NativeImage.resolveAssetSource(source)?.uri)
    .filter((uri): uri is string => !!uri);
  return Image.prefetch(urls, 'memory-disk');
}

/** Bitmap decorations use the native image cache rather than being decoded inside SVG layers. */
export function NookImage({ id, thumbnail = false, style }: {
  id: NookImageId;
  thumbnail?: boolean;
  style: StyleProp<ImageStyle>;
}) {
  const artwork = NOOK_IMAGES[id];
  return (
    <Image
      source={thumbnail ? artwork.thumbnail : artwork.source}
      style={style}
      contentFit="contain"
      cachePolicy="memory-disk"
      transition={0}
      loading="eager"
      pointerEvents="none"
    />
  );
}
